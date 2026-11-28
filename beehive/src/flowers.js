/* Bloomhollow Apiary — flowers.js
 * ---------------------------------------------------------------------------
 * BH.Flowers — the plants the bees live on.
 *
 *   species      13 botanically inspired species: look, nectar/pollen stats,
 *                opening hours, bloom-cycle length, inspector blurb, plurals.
 *   plants       one drawable clump per plant (several heads + foliage). The
 *                main head is drawn at (x + swayX, y − z): that is where bees land.
 *                Clump-type species come in three forms: wild (airy), garden
 *                (cultivated beds: fuller, on a leafy cushion) and hedge (rows:
 *                wide mounds that knit into continuous bands).
 *   beds         each bed gets its original sparse "anchor" planting, then is
 *                filled in with companions of the neighbouring species (even
 *                cover in cultivated beds, little drifts in meadows); every plant
 *                carries an equal share of the bed's unchanged nectar budget.
 *   bloom cycle  bud → full bloom → fading → seed heads → regrow, on a
 *                multi-day cycle phased per patch, so the nectar landscape
 *                shifts over days and scouting matters. The four beds round
 *                the hive share one cycle and take turns, with a few
 *                straggler clumps half a cycle out of step (RING_*).
 *   nectar       secretion = species rate × light × temperature × time of day ×
 *                bloom stage; heavy rain pauses it and dilutes what is there;
 *                refills overnight from stored sugars.
 *   rendering    each clump is a cached sprite per (species, variant, look,
 *                zoom bucket) and is blitted with ONE affine transform that
 *                carries sway (shear), bee-landing dip and rain droop (squash).
 *                Zoomed out, plants are pre-composited into per-patch depth
 *                strips; cast shadows live in small per-patch canvases.
 *   queries      spatial hash: query / findNearest / pick / harvest, patches
 *                (per bed and per planted cluster), cached stats.
 *   planting     plant(x, y, species) grows a small cluster from buds.
 *   overlay      nectar availability map (honey halos cached in a layer +
 *                patch labels) and ambient falling petals.
 *   stats        cached totals incl. nearFraction (the beds round the hive).
 *
 * Time bases: dynamics integrate in-game hours read from the clock
 * (BH.Clock.totalHours), so clock jumps are caught up consistently; motion uses
 * view.time; bee-landing reactions use sim.time (the bees live in sim time).
 */
(function () {
  'use strict';
  const BH = window.BH;
  const M = BH.math, G = BH.geom, TAU = BH.TAU;
  const clamp = M.clamp, lerp = M.lerp, smooth = M.smoothstep;
  const shade = BH.color.shade, mix = BH.color.mix, rgba = BH.color.rgba;
  const sim = BH.sim;

  // ======================================================================
  // Tuning
  // ======================================================================

  // ---- population ------------------------------------------------------
  const DENSITY_SCALE = 2.0;        // layout density (plants / 1000 u²) × this = plants placed (wild beds)
  const DENSITY_SOIL = 3.3;         // cultivated soil beds are packed fuller
  const BORDER_MIN = 3;             // a cottage border always gets at least this many plants
  const PLACE_TRIES = 16;           // dart-throwing attempts per wanted plant
  const SPACING_K = 0.82;           // min distance between clumps = mean footprint × this
  const VARIANTS = 6;               // structural / colour variants per species (sprites are shared)
  const PLANT_SCALE = [0.86, 1.12]; // per-plant size jitter
  const HASH_CELL = 64;
  /* Lush beds: every bed is first planted with its original sparse "anchor" layout
   * (the nectar economy is calibrated against it), then filled in with companion
   * plants that take the species of their nearest neighbour, so drifts of one
   * species grow into solid masses of colour. Each plant in the bed then carries
   * an equal share of the bed's unchanged nectar and pollen budget (nectarScale). */
  const LUSH = { cluster: 1.45, border: 1.5, drift: 1.9, scatter: 1.35, rows: 1 }; // plants per anchor
  const COMPANION_K_SAME = 0.56;    // companion spacing next to its own species (× SPACING_K × mean footprint)…
  const COMPANION_K_OTHER = 0.8;    // …and next to another species (keeps each drift a distinct clump)
  const BEST_OF = 7;                // candidates per companion in filled beds (the roomiest wins: even cover)
  const FRONT_SPILL = 4;            // world units fill-ins may stand in front of a rectangular bed
  const CLUMP = [3, 6];             // meadows: companions gathered round an anchor (drifts of 4–7+)
  const COMPANION_SALT = 0x6c8e9cf5; // companions draw from their own stream: anchors stay exactly as before
  // structural forms of the clump-type species (variant = base variant + form × VARIANTS)
  const FORM_WILD = 0, FORM_HEDGE = 1, FORM_GARDEN = 2;
  // rows: each plant is a wide hedge-like mound, so a row reads as one continuous band
  const HEDGE = { heads: 2.6, spread: 1.7, leaves: 1.3, base: 2.6, mound: [1.85, 3.1], low: 0.5 };
  // cultivated beds: fuller clumps on a leafy cushion (wild plants stay airy)
  const GARDEN = { heads: 1.3, spread: 1.12, leaves: 1.6, base: 1.5, len: 1.12, cushion: [0.44, 0.27] };

  // ---- bloom cycle: fraction of a species' cycle at which each stage begins ----
  const REGROW = 0, BUD = 1, BLOOM = 2, FADE = 3, SEED = 4;
  const STAGE_NAMES = ['Regrowing', 'In bud', 'In bloom', 'Fading', 'Gone to seed'];
  const CYCLE_BLOOM = 0.1, CYCLE_FADE = 0.72, CYCLE_SEED = 0.84, CYCLE_REGROW = 0.94;
  const PHASE_JITTER = 0.05;        // per-plant spread around its patch's phase (in cycles)
  /* The four beds round the hive are the home view's foreground. They share one bloom cycle
   * and take turns: each goes to seed only once the one before it is flowering again, so at
   * most one of them is between blooms at a time, and RING_STRAGGLERS of every ring bed's
   * clumps (picked by a position hash) run half a cycle out of step: late blooms while the
   * rest set seed and regrow, a few buds and seed heads among the full bloom. Only phases
   * change: every plant still spends the same share of its cycle in flower on the same budget.
   * RING_BEDS is the order they go to seed in, front and back beds in turn; the first is just
   * coming back into flower at the start, so the first turns fall on day 2 (a back bed) and
   * day 3 (the other front bed), and the story opens with all four in flower. */
  const RING_BEDS = ['hive_sw', 'hive_ne', 'hive_se', 'hive_nw'];
  const RING_CYCLE_DAYS = 6;
  const RING_PHASE = [0.12, 0.78, 0.56, 0.34]; // each bed's cycle position at the start (same order)
  const RING_JITTER = 0.09;         // per-plant spread round a ring bed's phase (softer turns)
  const RING_STRAGGLERS = 0.3;
  const PLANT_GROW_HOURS = 1;       // a freshly planted cluster: buds → bloom in about an hour
  const FRESH_LEAF = 0.32;          // regrowing plants: their leaf greens move this far towards the light tone…
  const REGROW_SIZE = 0.88;         // …and their foliage is this much smaller (on top of stageGrow)
  const SPROUT_SCALE = 0.42;        // size a planted cluster starts at
  const PLANT_MERGE_R = 46;         // a new cluster of the same species this close joins the earlier one

  // ---- nectar & pollen -------------------------------------------------
  const NIGHT_SECRETION = 0.6;      // secretion from stored sugars without light (overnight refill)
  const REABSORB_RATE = 0.6;        // 1/h: nectar reabsorbed once a plant stops flowering
  const RAIN_DILUTE = 1.2;          // dilution gained per hour of full rain on an open head
  const DRY_RATE = 0.35;            // dilution lost per hour (+ more in sunshine)
  const DILUTE_SUGAR = 0.55;        // fully diluted nectar keeps (1 − this) of its sugar
  const WASHOUT = 0.25;             // 1/h of nectar lost from open cups in heavy rain
  const POLLEN_REGEN = 0.32;        // fraction of pollenMax presented per hour (anthers open)
  const PALE_ON = 0.3, PALE_OFF = 0.45; // stamens look stripped below / restored above (fraction)
  const CATCHUP_STEP_H = 0.25;      // integration step when the clock jumped (in-game hours)
  const VISIT_GAP = 1.0;            // sim s without harvesting before a landing counts as a new visit

  // ---- opening -----------------------------------------------------------
  const OPEN_RAMP_H = 0.6;          // hours to open/close around openHour/closeHour
  const HOUR_JITTER_H = 0.35;       // per-plant offset of opening times (beds open gradually)
  const OPEN_THRESHOLD = 0.5;       // findNearest: a plant counts as open above this

  // ---- motion -------------------------------------------------------------
  const SWAY_BASE = 0.012, SWAY_WIND = 0.05, SWAY_GUST = 0.075, LEAN_WIND = 0.07;
  const SWAY_WAVE = 0.021;          // phase per world unit along the wind: gusts travel as waves
  const DIP_MAX = 1.1;              // world units a head dips under a landing bee
  const RAIN_DROOP = 0.06;          // vertical squash of flexible plants in heavy rain

  // ---- rendering -----------------------------------------------------------
  // Budgets count work rather than time: Chrome rasterizes offscreen canvases
  // lazily, so timing the drawing calls would not measure what they cost.
  const SPRITE_PAINTS_PER_FRAME = 8;  // new sprites painted per frame (old ones stand in meanwhile)
  const SPRITE_OVERSCALE = 1.1;     // render sprites a little denser than the zoom (plants scale ≤ 1.12)
  const STRIP_ZOOM = [1.0, 1.0, 1.6]; // below this zoom plants are drawn from cached per-patch strips (by quality level)
  const STRIP_H = 24;               // depth of a strip (world units of base y)
  const STRIP_MAX_RES = 1.5;        // px per world unit cap for strip canvases (memory at dpr 2)
  const STRIP_PLANTS_PER_FRAME = 300; // plants re-composited into stale strips per frame…
  const STRIP_SPRITE_CAP = 28;      // …and no further strips once this many new sprites were painted
  const STRIP_MIN_INTERVAL = 0.5;   // real s between re-composites of one strip (coalesces changes)
  const STRIP_GROW_EPS = 0.025;     // re-composite when a plant's size changed this much
  const SHADOW_RGB = '32,52,24';
  const SHADOW_ALPHA = 0.24;        // strength of plant shadows (× Env.sun.shadowAlpha)
  const SHADOW_HEIGHT = 0.85;       // effective shadow-casting height (clumps are airy at the top)
  const SHADOW_RES = [0.35, 0.5, 0.75, 1, 1.5]; // px / world unit of the cached shadow canvases
  const SHADOW_QUANT = 0.04;        // re-render when the shadow vector moved this much (× speed/2)
  const SHADOW_PLANTS_PER_FRAME = 300; // plant shadows re-rendered into stale canvases per frame
  const SHADOW_MIN_INTERVAL = 0.5;  // real s between sun-driven re-renders of one patch's shadows
  const SHADOW_REFRESH_S = 12;      // periodic refresh (slow regrowth changes shadow sizes)
  const GLOW_ZOOM = 1.1;            // open evening primroses glow softly at night when zoomed in this far
  const GLOW_MAX = 48;              // at most this many flower lights per frame
  const GLOW_COLOR = '#fff1a6';

  // ---- falling petals ----------------------------------------------------------
  const PETAL_MAX = 90;
  const PETAL_MIN_ZOOM = 0.8;       // falling petals are invisible below this zoom

  // ---- nectar overlay, patches & the event log -----------------------------------
  const HALO_CELL = 26;             // overlay: grid cell (world units) plants are pooled into…
  const HALO_PLANT_ZOOM = 1.5;      // …below this zoom; above it every plant gets its own glow
  const OVERLAY_MARGIN = 0.12;      // extra view fraction the cached glow layer covers round the edges (small pans just shift it)
  const OVERLAY_DROP_S = 8;         // real s after the map was switched off that its layer is freed
  const OVERLAY_REFRESH_S = 0.4;    // real s between refreshes while time runs
  const OVERLAY_REZOOM = 1.25;      // re-render once the zoom drifted this far from the layer's
  const DRAINED = 0.12;             // below this nectar fraction a plant (or patch) counts as drained
  const NEAR_HIVE = [400, 600];     // stats().nearFraction: patches this far from the hive count fully … not at all
  const REFRESH_S = 0.5;            // patch totals and stats are refreshed this often (sim s)
  const NOTICE_MIN_PLANTS = 12;     // only patches this big make the event log…
  const NOTICE_QUIET_S = 30;        // …and not during the first sim seconds (initial state)
  const NOTICE_REPEAT_H = 12;       // the same notice (e.g. two beds sharing a name) at most this often
  const LABEL_FONT = '600 11.5px ui-rounded, "SF Pro Rounded", Nunito, "Segoe UI", system-ui, sans-serif';
  const LABEL_SMALL = '700 10px ui-rounded, "SF Pro Rounded", Nunito, "Segoe UI", system-ui, sans-serif';

  // ======================================================================
  // Species
  // ======================================================================
  /* Stats: nectarMax mg (what a plant holds), nectarRegen mg per in-game hour
   * at full secretion (→ refill time ≈ nectarMax / nectarRegen ≈ 3–5 h),
   * pollenMax mg, sugar 0..1 (nectar sugar concentration), z head height,
   * openHour/closeHour (wrapping midnight is fine), peakHour/peakAmp (when
   * secretion peaks), cycleDays (bloom cycle), attract 0..1 (bee preference),
   * rainClose 0..1 (how much rain shuts the heads), flex 0..1 (how much the
   * stems sway/droop), sheds (drops petals in the breeze), footprint (clump
   * diameter, world units), showsPollen (stamens visibly pale when stripped). */
  const SPECIES_DEFS = [
    {
      id: 'lavender', name: 'Lavender', color: '#9b7fd1',
      description: 'Fragrant purple spikes on a silvery clump — a steady, all-day favourite of honeybees.',
      nectarMax: 10, nectarRegen: 2.6, pollenMax: 3, pollenColor: '#e8d9a8', sugar: 0.52, z: 14,
      openHour: 6.5, closeHour: 20.5, peakHour: 11, peakAmp: 0.12, cycleDays: 6, attract: 1, rainClose: 0.1,
      flex: 0.75, sheds: false, footprint: 15, showsPollen: false,
      pal: { petal: '#9b7fd1', petalDark: '#6c55a6', petalLight: '#cbb8f2', leaf: '#8ea688', leafDark: '#62795f', leafLight: '#b9cbb0', stem: '#8aa07e', bud: '#8f88a8', fade: '#a69fb4', seed: '#8d8274' },
      variants: ['#9b7fd1', '#8f73cc', '#a88cdb', '#8a6fc6', '#a184d8', '#9478cf'],
      art: { form: 'clump', head: 'spike', heads: [7, 11], headR: 1.15, spikeLen: 5.2, whorls: 7, spread: 8, minH: 0.72, baseSpread: 0.25, bend: 1.2, stemW: 0.4, leafStyle: 'grass', leafN: [10, 14], leafLen: 6, leafWid: 0.6, leafSpread: 0.45, leafBase: 3, leafCurl: 0.6, mound: [6, 4.2] },
    },
    {
      id: 'sunflower', name: 'Sunflower', color: '#f6c431',
      description: 'Towering golden faces that follow the sun across the sky; generous with pollen.',
      nectarMax: 14, nectarRegen: 3.0, pollenMax: 12, pollenColor: '#f2b51c', sugar: 0.4, z: 34,
      openHour: 6, closeHour: 20.5, peakHour: 10, peakAmp: 0.25, cycleDays: 7, attract: 0.75, rainClose: 0,
      flex: 0.35, sheds: false, footprint: 17, showsPollen: true,
      pal: { petal: '#f6c431', petalDark: '#d99a1c', petalLight: '#ffe481', center: '#6b3f1f', centerDark: '#3a2111', stamen: '#d38f22', stamenPale: '#a3866a', leaf: '#5f9445', leafDark: '#3f6e31', leafLight: '#8cbc5e', stem: '#6c9a45', bud: '#7da24f', fade: '#c89c45', seed: '#4a2e18' },
      variants: ['#f6c431', '#f7b928', '#f9cf3f', '#f2b023', '#f6c431', '#fbd24a'],
      art: { form: 'sunflower', headR: 7 },
    },
    {
      id: 'poppy', name: 'Poppy', color: '#e8453c',
      description: 'Papery scarlet cups that open at dawn and close by evening; little nectar but heaps of dark pollen.',
      nectarMax: 2.5, nectarRegen: 0.6, pollenMax: 14, pollenColor: '#2e2440', sugar: 0.2, z: 13,
      openHour: 5.5, closeHour: 19, peakHour: 8, peakAmp: 0.3, cycleDays: 3, attract: 0.55, rainClose: 0.8,
      flex: 1, sheds: true, footprint: 13, showsPollen: true,
      pal: { petal: '#e8453c', petalDark: '#b3242a', petalLight: '#ff8d6c', center: '#2a1420', stamen: '#3b2a4a', stamenPale: '#9a8c94', ovary: '#93a383', leaf: '#88a37a', leafDark: '#5f7d55', leafLight: '#b0c49f', stem: '#6a8a58', bud: '#8ea27a', fade: '#c4644f', seed: '#9aa58a' },
      variants: ['#e8453c', '#e33b35', '#ee5340', '#e0403a', '#f0613f', '#e8453c'],
      art: { form: 'clump', head: 'poppy', heads: [2, 4], headR: 4.3, spread: 6.5, minH: 0.66, baseSpread: 0.3, bend: 2.6, stemW: 0.48, leafStyle: 'lobed', leafN: [4, 6], leafLen: 5, leafWid: 1.5, leafSpread: 0.25, leafBase: 1.5, leafCurl: 0.5 },
    },
    {
      id: 'daisy', name: 'Ox-eye daisy', color: '#fbfbf3',
      description: 'Cheerful white rays around a golden button; folds up at night and in the rain.',
      nectarMax: 5, nectarRegen: 1.4, pollenMax: 4, pollenColor: '#f2c230', sugar: 0.35, z: 9,
      openHour: 7, closeHour: 18.5, peakHour: 10.5, peakAmp: 0.2, cycleDays: 4, attract: 0.6, rainClose: 0.85,
      flex: 0.8, sheds: true, footprint: 11, showsPollen: true,
      pal: { petal: '#fbfbf3', petalDark: '#d9d9cc', petalLight: '#ffffff', center: '#f2c230', centerDark: '#cf8f14', stamen: '#f6d24a', stamenPale: '#d8cc9a', tip: '#efb5c6', leaf: '#6e9c4e', leafDark: '#4b7536', leafLight: '#97c06f', stem: '#7aa457', bud: '#9bb87a', fade: '#e4dcc4', seed: '#a08a4a' },
      variants: ['#fbfbf3', '#fdfcf6', '#f7f6ec', '#fbfbf3', '#fffef8', '#f9f8ef'],
      art: { form: 'clump', head: 'daisy', heads: [4, 7], headR: 2.9, spread: 5, minH: 0.62, baseSpread: 0.25, bend: 1.4, stemW: 0.32, leafStyle: 'spoon', leafN: [5, 7], leafLen: 3.6, leafWid: 1.1, leafSpread: 0.2, leafBase: 1.2, leafCurl: 0.3 },
    },
    {
      id: 'cornflower', name: 'Cornflower', color: '#4f7fd9',
      description: 'Frilly electric-blue heads on wiry grey stems; a reliable nectar source.',
      nectarMax: 8, nectarRegen: 2.2, pollenMax: 3, pollenColor: '#e9e4f2', sugar: 0.45, z: 12,
      openHour: 6.5, closeHour: 19.5, peakHour: 10, peakAmp: 0.18, cycleDays: 4, attract: 0.8, rainClose: 0.15,
      flex: 0.9, sheds: true, footprint: 11, showsPollen: true,
      pal: { petal: '#4f7fd9', petalDark: '#2d4fa6', petalLight: '#93b5f4', center: '#3a2f6b', stamen: '#d9d2ec', stamenPale: '#8f88a8', involucre: '#8ea08a', leaf: '#8aa58a', leafDark: '#647f66', leafLight: '#b0c7ab', stem: '#87a284', bud: '#90a08a', fade: '#9ba1c6', seed: '#b8a77a' },
      variants: ['#4f7fd9', '#4870d4', '#5d8ce2', '#3f69cf', '#6a76dc', '#4f7fd9'],
      art: { form: 'clump', head: 'cornflower', heads: [4, 7], headR: 3.3, spread: 6, minH: 0.62, baseSpread: 0.25, bend: 1.8, stemW: 0.36, leafStyle: 'narrow', leafN: [5, 7], leafLen: 5.5, leafWid: 0.6, leafSpread: 0.4, leafBase: 1.6, leafCurl: 0.8, stemLeaves: true },
    },
    {
      id: 'clover', name: 'Clover', color: '#e6a6c9',
      description: 'Low pink and white puffs in the grass that refill quickly — humble but busy.',
      nectarMax: 6, nectarRegen: 2.0, pollenMax: 3, pollenColor: '#a8763c', sugar: 0.45, z: 5,
      openHour: 6, closeHour: 20, peakHour: 11, peakAmp: 0.15, cycleDays: 3, attract: 0.75, rainClose: 0.1,
      flex: 0.4, sheds: false, footprint: 12, showsPollen: false,
      pal: { petal: '#e6a6c9', petalDark: '#bd6f9a', petalLight: '#f8d8e9', leaf: '#5f9a47', leafDark: '#3f7a33', leafLight: '#88bc6b', chevron: '#cfe5bf', stem: '#6e9f50', bud: '#b7c98f', fade: '#b89a7a', seed: '#8a6a48' },
      variants: ['#e6a6c9', '#f2ece8', '#d679aa', '#ebb5d1', '#f4eef0', '#dd8fba'],
      art: { form: 'clover', headR: 2.4 },
    },
    {
      id: 'foxglove', name: 'Foxglove', color: '#c06bc6',
      description: 'Tall spires of speckled bells — bees disappear right inside them.',
      nectarMax: 12, nectarRegen: 2.6, pollenMax: 4, pollenColor: '#e7d8c2', sugar: 0.35, z: 26,
      openHour: 6, closeHour: 20.5, peakHour: 11, peakAmp: 0.15, cycleDays: 6, attract: 0.65, rainClose: 0,
      flex: 0.5, sheds: false, footprint: 15, showsPollen: false,
      pal: { petal: '#c06bc6', petalDark: '#8b3d96', petalLight: '#e5a8e8', throat: '#f7e8f1', speckle: '#6a2a64', leaf: '#7c9a6c', leafDark: '#57744b', leafLight: '#a5be95', stem: '#6d8c5b', bud: '#a9b98a', fade: '#c7a2c4', seed: '#8a7a5a' },
      variants: ['#c06bc6', '#d38bcb', '#b157bb', '#efe5ee', '#c87ad0', '#df98c8'],
      art: { form: 'foxglove', headR: 2.1 },
    },
    {
      id: 'rose', name: 'Rose', color: '#f07fa6',
      description: 'Layered cottage-garden blooms; beautiful and fragrant, but stingy with nectar.',
      nectarMax: 3, nectarRegen: 0.7, pollenMax: 6, pollenColor: '#f4cf5a', sugar: 0.25, z: 16,
      openHour: 6, closeHour: 20.5, peakHour: 10, peakAmp: 0.15, cycleDays: 5, attract: 0.4, rainClose: 0.1,
      flex: 0.3, sheds: true, footprint: 16, showsPollen: true,
      pal: { petal: '#f07fa6', center: '#b83d66', stamen: '#f4cf5a', stamenPale: '#d6c7a0', leaf: '#4f7d3d', leafDark: '#33592a', leafLight: '#73a058', stem: '#5f6b36', bud: '#6d8f4a', fade: '#efc9c9', seed: '#d9572c' },
      variants: ['#f07fa6', '#d94f7a', '#f4a581', '#f5e2c8', '#f6afc7', '#e24f66'],
      art: { form: 'bush', head: 'rose', heads: [2, 4], headR: 3.8, spread: 6.5, minH: 0.72, moundRX: 8.2, moundRY: 9.5, leafN: [30, 38], leafLen: 2.6, leafWid: 1.2 },
    },
    {
      id: 'tulip', name: 'Tulip', color: '#f05a7e',
      description: 'Glossy cups on broad blue-green leaves; showy for us, almost nothing in them for bees.',
      nectarMax: 1.5, nectarRegen: 0.35, pollenMax: 5, pollenColor: '#4b3b2b', sugar: 0.15, z: 14,
      openHour: 8, closeHour: 18, peakHour: 12, peakAmp: 0.1, cycleDays: 5, attract: 0.3, rainClose: 0.7,
      flex: 0.45, sheds: true, footprint: 12, showsPollen: true,
      pal: { petal: '#f05a7e', center: '#3b2a2a', stamen: '#4b3b2b', stamenPale: '#a59a8c', leaf: '#7fa88a', leafDark: '#587f66', leafLight: '#a9cab0', stem: '#7aa07f', bud: '#a5bf8a', fade: '#e8b0a8', seed: '#8fa070' },
      variants: ['#f05a7e', '#e0413c', '#f5c83a', '#f5ede0', '#9a5bc0', '#f0863a'],
      art: { form: 'clump', head: 'tulip', heads: [2, 4], headR: 3.2, spread: 4.2, minH: 0.72, baseSpread: 0.35, bend: 0.7, stemW: 0.5, leafStyle: 'broad', leafN: [3, 4], leafLen: 8, leafWid: 1.9, leafSpread: 0.55, leafBase: 1.6, leafCurl: 1.2 },
    },
    {
      id: 'marigold', name: 'Marigold', color: '#f39a2b',
      description: 'Ruffled orange pompoms over ferny leaves; they half-close in the cool of the night.',
      nectarMax: 5, nectarRegen: 1.3, pollenMax: 4, pollenColor: '#f5a623', sugar: 0.3, z: 10,
      openHour: 7, closeHour: 19, peakHour: 11, peakAmp: 0.15, cycleDays: 5, attract: 0.45, rainClose: 0.3,
      flex: 0.35, sheds: false, footprint: 13, showsPollen: false,
      pal: { petal: '#f39a2b', center: '#a8450f', leaf: '#4f7a3a', leafDark: '#33572a', leafLight: '#72a152', stem: '#5b7d3f', bud: '#7a9a4a', fade: '#b8803e', seed: '#8a6a3a' },
      variants: ['#f39a2b', '#f6c12b', '#ec7a24', '#f2ab32', '#f39a2b', '#c4472a'],
      art: { form: 'bush', head: 'marigold', heads: [3, 6], headR: 3.1, spread: 6, minH: 0.7, moundRX: 7.2, moundRY: 7, leafN: [40, 50], leafLen: 2.3, leafWid: 0.55 },
    },
    {
      id: 'borage', name: 'Borage', color: '#5d8de8',
      description: '"Bee bread": nodding blue stars that refill faster than anything else in the garden.',
      nectarMax: 9, nectarRegen: 3.6, pollenMax: 5, pollenColor: '#d8d4e8', sugar: 0.42, z: 15,
      openHour: 5.5, closeHour: 20.5, peakHour: 9.5, peakAmp: 0.2, cycleDays: 3, attract: 0.95, rainClose: 0.05,
      flex: 0.7, sheds: false, footprint: 14, showsPollen: true,
      pal: { petal: '#4d7fe6', petalDark: '#2f52b8', petalLight: '#9fbcf7', center: '#eef0fb', cone: '#241c2a', stamenPale: '#8d8798', leaf: '#7f9c78', leafDark: '#5a7656', leafLight: '#a9c1a1', hair: 'rgba(240,248,236,0.75)', stem: '#8aa585', bud: '#e39ac0', fade: '#c79ad3', seed: '#7e9a6e' },
      variants: ['#4d7fe6', '#4577e2', '#5a8bec', '#4d7fe6', '#3f72df', '#6390ea'],
      art: { form: 'clump', head: 'borage', heads: [3, 5], headR: 3.1, spread: 6.5, minH: 0.64, baseSpread: 0.3, bend: 2.2, stemW: 0.6, leafStyle: 'broad', leafN: [4, 6], leafLen: 6.5, leafWid: 2.6, leafSpread: 0.15, leafBase: 2, leafCurl: 0.6 },
    },
    {
      id: 'salvia', name: 'Salvia', color: '#7a5bc4',
      description: 'Violet spikes of hooded florets — rich nectar for the long-tongued visitor.',
      nectarMax: 11, nectarRegen: 2.8, pollenMax: 3, pollenColor: '#efe3c8', sugar: 0.5, z: 15,
      openHour: 6.5, closeHour: 20, peakHour: 10.5, peakAmp: 0.15, cycleDays: 5, attract: 0.85, rainClose: 0.1,
      flex: 0.6, sheds: false, footprint: 13, showsPollen: false,
      pal: { petal: '#7a5bc4', petalDark: '#4d3390', petalLight: '#ab8fe8', calyx: '#5a3a86', leaf: '#6f9a52', leafDark: '#4d7339', leafLight: '#97bd77', stem: '#5f6a4a', bud: '#6d5c8c', fade: '#9b92b6', seed: '#7d6a5a' },
      variants: ['#7a5bc4', '#6a4fc0', '#8a5cca', '#5f58c4', '#7a5bc4', '#9366cb'],
      art: { form: 'clump', head: 'spike', salvia: true, heads: [4, 6], headR: 1.4, spikeLen: 6.5, whorls: 6, spread: 5.5, minH: 0.72, baseSpread: 0.3, bend: 0.8, stemW: 0.5, leafStyle: 'broad', leafN: [4, 6], leafLen: 4.6, leafWid: 1.6, leafSpread: 0.3, leafBase: 1.8, leafCurl: 0.5 },
    },
    {
      id: 'primrose', name: 'Evening primrose', color: '#f7e463',
      description: 'Lemon saucers that unfurl at dusk and glow into the night, closing again by mid-morning.',
      nectarMax: 8, nectarRegen: 2.2, pollenMax: 6, pollenColor: '#f4dc52', sugar: 0.4, z: 12,
      openHour: 17, closeHour: 9, peakHour: 20, peakAmp: 0.25, cycleDays: 3, attract: 0.6, rainClose: 0.4,
      flex: 0.7, sheds: true, footprint: 12, showsPollen: true, nocturnal: true, openRate: 4, nightGlow: true,
      pal: { petal: '#f7e463', petalDark: '#dcbd35', petalLight: '#fff7b8', center: '#e9ef9c', stamen: '#f2d34a', stamenPale: '#e6e0b8', budStreak: '#c4613c', leaf: '#6e9a50', leafDark: '#4a7438', leafLight: '#95be72', stem: '#83894a', bud: '#a9b56a', fade: '#f0a35e', seed: '#7d7a48' },
      variants: ['#f7e463', '#f9e96e', '#f5dd55', '#f7e463', '#fbec7c', '#f3da50'],
      art: { form: 'clump', head: 'primrose', heads: [2, 4], headR: 3.6, spread: 5, minH: 0.7, baseSpread: 0.3, bend: 1.2, stemW: 0.45, leafStyle: 'lance', leafN: [4, 6], leafLen: 4.5, leafWid: 0.9, leafSpread: 0.3, leafBase: 1.4, leafCurl: 0.5, stemLeaves: true },
    },
  ];

  /** Counting species in a sentence: "8 tulips", "9 clover plants" (mass nouns). */
  const PLURALS = { lavender: 'lavender plants', sunflower: 'sunflowers', poppy: 'poppies', daisy: 'ox-eye daisies', cornflower: 'cornflowers', clover: 'clover plants',
    foxglove: 'foxgloves', rose: 'roses', tulip: 'tulips', marigold: 'marigolds', borage: 'borage plants', salvia: 'salvia plants', primrose: 'evening primroses' };
  const MASS_NOUNS = new Set(['lavender', 'clover', 'borage', 'salvia']);

  const species = Object.create(null);
  const speciesList = [];
  for (const d of SPECIES_DEFS) {
    const sp = Object.assign({ openRate: 2.2, nocturnal: false }, d);
    sp.mass = MASS_NOUNS.has(sp.id);  // "the clover is…" rather than "the clovers are…"
    sp.singular = sp.name.toLowerCase() + (sp.mass ? ' plant' : '');
    sp.plural = PLURALS[sp.id] || sp.name.toLowerCase() + 's';
    sp.refillHours = sp.nectarMax / sp.nectarRegen;
    sp.hours = BH.Clock.format(sp.openHour) + '–' + BH.Clock.format(sp.closeHour);
    sp.struct = [];                 // built lazily: one structure per variant
    species[sp.id] = sp;
    speciesList.push(sp);
  }

  // ======================================================================
  // Small helpers
  // ======================================================================
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  /** Flowering stages: heads that can open, hold nectar and count towards capacity. */
  const isFlowering = (stage) => stage === BLOOM || stage === FADE;
  /** Hours from a to b going forward round the clock face. */
  const hoursAfter = (a, b) => { let d = b - a; d -= Math.floor(d / 24) * 24; return d; };
  /** Smooth 0..1 opening window between openHour and closeHour (wraps midnight). */
  function hourWindow(sp, hour) {
    const since = hoursAfter(sp.openHour, hour), len = hoursAfter(sp.openHour, sp.closeHour);
    return smooth(0, OPEN_RAMP_H, since) * (1 - smooth(len - OPEN_RAMP_H, len, since));
  }
  /** Daylight estimate for hours we skipped over (clock jumps). */
  function estLight(hour) {
    const sr = (BH.Env && BH.Env.sunrise) || 5.75, ss = (BH.Env && BH.Env.sunset) || 20.25;
    return smooth(sr - 0.4, sr + 1.6, hour) * (1 - smooth(ss - 1.6, ss + 0.4, hour));
  }
  const estTemp = (hour) => 12 + 11 * Math.max(0, Math.sin(((hour - 8) / 14) * Math.PI));

  // ======================================================================
  // State
  // ======================================================================
  const list = [];
  const patches = [];
  const hash = new BH.SpatialHash(HASH_CELL);
  const scratch = [];               // reusable query buffer (findNearest / pick)
  let nextId = 1;
  let rngSim = null;                // simulation randomness (seeded)
  let statsCache = null;
  let refreshAt = 0;                // sim time of the next patch/stats refresh
  let plantedCount = 0;
  let harvestedToday = 0, pollenToday = 0;
  const env = { light: 1, temp: 18, rain: 0, sunAlt: 0.5, sunDirX: 0 };   // conditions read once per step

  // ======================================================================
  // Structures (per species × variant): where the heads, stems and leaves are
  // ======================================================================
  /* A structure is in sprite space: origin at the plant's base, y up negative.
   * heads[]: {bx, by (stem base), x, y (head), r, bend, main, t}; the main
   * head is always LAST (drawn on top) and sits at (0, −z). */
  function newStruct(sp, vi, rng) {
    const pal = Object.assign({}, sp.pal);
    const petal = sp.variants[vi % sp.variants.length];
    pal.petal = petal;
    if (!sp.pal.petalDark || petal !== sp.color) pal.petalDark = shade(petal, -0.28);
    if (!sp.pal.petalLight || petal !== sp.color) pal.petalLight = shade(petal, 0.42);
    // pale variants (white foxglove / cream rose / white clover) need a warm grey shade to read
    const rgb = BH.color.parse(petal);
    if (rgb[0] + rgb[1] + rgb[2] > 690) pal.petalDark = mix(petal, '#b9a7b4', 0.6);
    return { heads: [], leaves: [], mound: null, minX: -3, maxX: 3, minY: -3, maxY: 2.5, seed: (rng() * 4294967296) >>> 0, pal, aoR: sp.footprint * 0.5, width: 0 };
  }
  function ext(st, x, y, pad) {
    if (x - pad < st.minX) st.minX = x - pad;
    if (x + pad > st.maxX) st.maxX = x + pad;
    if (y - pad < st.minY) st.minY = y - pad;
    if (y + pad > st.maxY) st.maxY = y + pad;
  }
  function leafExt(st, l) { ext(st, l.x, l.y, l.wid + 0.5); ext(st, l.x + Math.cos(l.ang) * l.len, l.y + Math.sin(l.ang) * l.len, l.wid + 0.8); }

  /** Generic clump: flowering stems fanning from a small base over a basal rosette.
   *  Hedge variants (rows) are a wide mound with stems rising all along its top;
   *  garden variants (cultivated beds) are fuller clumps on a leafy cushion. */
  function buildClump(sp, st, rng) {
    const a = sp.art, wide = st.wide, K = wide ? HEDGE : st.lush ? GARDEN : null;
    const n = Math.round(rng.int(a.heads[0], a.heads[1]) * (K ? K.heads : 1));
    const spread = a.spread * (K ? K.spread : 1);
    for (let i = 1; i < n; i++) {
      let x, bx;
      if (wide) {
        // evenly along the mound, a little jittered, so neighbours knit into one band
        x = lerp(-1, 1, (i - 0.5 + rng.range(-0.35, 0.35)) / (n - 1)) * spread;
        bx = x * 0.62 + rng.range(-0.6, 0.6);
      } else {
        x = (i % 2 ? -1 : 1) * rng.range(0.3, 1) * spread;
        bx = x * a.baseSpread + rng.range(-0.7, 0.7);
      }
      // hedges: spikes rise all over the dome's upper face (lower towards its ends), so the
      // top of a row reads as one purple band over the silvery foliage
      const u = x / spread;
      const y = wide ? -sp.z * rng.range(HEDGE.low, 1) * (1 - 0.22 * u * u) : -sp.z * rng.range(a.minH, 0.97);
      st.heads.push({ bx, by: rng.range(-0.4, 0.4), x, y, r: a.headR * rng.range(0.74, 0.95), bend: rng.range(-1, 1) * a.bend, main: false, t: rng() });
    }
    st.heads.sort((p, q) => p.y - q.y);   // taller (further back in the clump) first
    st.heads.push({ bx: rng.range(-0.5, 0.5), by: 0, x: 0, y: -sp.z, r: a.headR, bend: rng.range(-1, 1) * a.bend * 0.6, main: true, t: rng() });
    for (const h of st.heads) { ext(st, h.x, h.y, h.r * 2 + (a.spikeLen || 0)); ext(st, h.bx, h.by, 1); }
    if (wide) {
      st.aoR = sp.footprint * 0.5 * HEDGE.spread;
      if (a.mound) st.mound = [a.mound[0] * HEDGE.mound[0], a.mound[1] * HEDGE.mound[1]];
    } else if (st.lush) {
      st.aoR = sp.footprint * 0.5 * GARDEN.spread;
      if (a.mound) st.mound = [a.mound[0] * GARDEN.spread, a.mound[1] * GARDEN.spread];
      // a low cushion of foliage the stems rise out of, in three soft lobes
      else st.cushion = { rx: sp.footprint * GARDEN.cushion[0], ry: sp.footprint * GARDEN.cushion[1], tilt: rng.range(-0.25, 0.25) };
    }
    if (st.mound) { ext(st, -st.mound[0], -st.mound[1], 0.5); ext(st, st.mound[0], 0, 0.5); }
    if (st.cushion) { ext(st, -st.cushion.rx * 1.2, -st.cushion.ry * 2, 0.5); ext(st, st.cushion.rx * 1.2, 0, 0.5); }
    addRosette(sp, st, rng);
  }

  function addRosette(sp, st, rng) {
    const a = sp.art, K = st.wide ? HEDGE : st.lush ? GARDEN : null;
    const nl = Math.round(rng.int(a.leafN[0], a.leafN[1]) * (K ? K.leaves : 1));
    const base = a.leafBase * (K ? K.base : 1), lenK = K && K.len ? K.len : 1;
    for (let i = 0; i < nl; i++) {
      const u = nl > 1 ? i / (nl - 1) : 0.5;
      // fan from up-left to up-right; outer leaves lie flatter
      const ang = lerp(-Math.PI + a.leafSpread, -a.leafSpread, u) + rng.range(-0.2, 0.2);
      const l = { x: rng.range(-1, 1) * base, y: rng.range(-0.4, 0.7), ang, len: a.leafLen * lenK * rng.range(0.72, 1.12), wid: a.leafWid * rng.range(0.8, 1.15), tone: rng(), curl: rng.range(-1, 1) * a.leafCurl };
      st.leaves.push(l); leafExt(st, l);
    }
    st.leaves.sort((p, q) => p.tone - q.tone);
  }

  /** Bush: heads resting on a dome of small leaves (rose, marigold). */
  function buildBush(sp, st, rng) {
    const a = sp.art, K = st.lush ? GARDEN : null;
    // garden bushes (cultivated beds) are a little broader and leafier, with more blooms
    const rx = a.moundRX * (K ? K.spread * 1.04 : 1), ry = a.moundRY * (K ? K.spread * 0.96 : 1);
    st.mound = { rx, ry };
    const nl = Math.round(rng.int(a.leafN[0], a.leafN[1]) * (K ? 1.3 : 1));
    for (let i = 0; i < nl; i++) {
      // leaves scattered over the dome's visible face, denser near its outline
      const u = rng.range(-1, 1), v = Math.sqrt(rng());
      const x = u * rx * Math.sqrt(1 - v * v * 0.4), y = -ry * v * Math.sqrt(Math.max(0, 1 - u * u)) - 0.6;
      const ang = Math.atan2(y + ry * 0.2, x) + rng.range(-0.7, 0.7);
      const l = { x, y, ang, len: a.leafLen * rng.range(0.75, 1.2), wid: a.leafWid * rng.range(0.8, 1.2), tone: (1 - v) * 0.5 + rng() * 0.5, curl: rng.range(-0.3, 0.3) };
      st.leaves.push(l); leafExt(st, l);
    }
    st.leaves.sort((p, q) => p.tone - q.tone);
    const n = Math.round(rng.int(a.heads[0], a.heads[1]) * (K ? 1.25 : 1));
    const spread = a.spread * (K ? K.spread : 1);
    for (let i = 1; i < n; i++) {
      const side = (i % 2 ? -1 : 1) * rng.range(0.35, 1);
      const x = side * spread, y = -sp.z * rng.range(a.minH, 0.95);
      st.heads.push({ bx: x * 0.4, by: -1, x, y, r: a.headR * rng.range(0.72, 0.92), bend: rng.range(-1, 1), main: false, t: rng() });
    }
    st.heads.sort((p, q) => p.y - q.y);
    st.heads.push({ bx: 0, by: -1, x: 0, y: -sp.z, r: a.headR, bend: rng.range(-0.6, 0.6), main: true, t: rng() });
    for (const h of st.heads) ext(st, h.x, h.y, h.r * 1.9);
    ext(st, -rx, 0, 1); ext(st, rx, 0, 1); ext(st, 0, -ry, 1);
    if (K) st.aoR = sp.footprint * 0.5 * K.spread;
  }

  /** Sunflower: one stout stem with heart leaves, sometimes a younger side stem. */
  function buildSunflower(sp, st, rng) {
    const R = sp.art.headR;
    const twin = rng() < 0.45;
    if (twin) {
      const s = rng.sign();
      st.heads.push({ bx: s * 1.8, by: 0.3, x: s * rng.range(7, 9), y: -sp.z * rng.range(0.62, 0.72), r: R * 0.64, bend: s * 1.5, main: false, t: rng() });
    }
    st.heads.push({ bx: 0, by: 0, x: 0, y: -sp.z, r: R, bend: rng.range(-1.6, 1.6), main: true, t: rng() });
    // heart leaves alternating up each stem, smaller towards the top
    let side = rng.sign();
    for (const h of st.heads) {
      const pairs = h.main ? 4 : 2;
      for (let i = 0; i < pairs; i++) {
        const t = lerp(0.14, 0.72, i / Math.max(1, pairs - 1)) + rng.range(-0.04, 0.04);
        const p = stemPoint(h, t, { x: 0, y: 0 });
        const len = (h.main ? 9.5 : 6.5) * (1 - t * 0.45) * rng.range(0.9, 1.1);
        const ang = side > 0 ? rng.range(0.05, 0.45) : Math.PI - rng.range(0.05, 0.45);
        const l = { x: p.x, y: p.y, ang, len, wid: len * 0.48, tone: 0.3 + t * 0.6 + rng.range(-0.1, 0.1), curl: rng.range(0.6, 1.6), stemLeaf: true };
        st.leaves.push(l); leafExt(st, l);
        side = -side;
      }
      ext(st, h.x, h.y, h.r * 1.5);
    }
    if (st.lush) {
      // garden sunflowers: broad leaves sprawl at the foot of the stem and hide the soil
      for (let i = 0; i < 3; i++) {
        const s = i === 2 ? rng.sign() : i ? 1 : -1, len = rng.range(7.5, 9.5);
        const ang = s > 0 ? rng.range(-0.35, 0.05) : Math.PI + rng.range(-0.05, 0.35);
        const l = { x: s * rng.range(0.3, 1.2), y: rng.range(-1.2, 0.2), ang, len, wid: len * 0.5, tone: i === 2 ? 0.62 : rng.range(0.1, 0.35), curl: rng.range(0.4, 1.2), stemLeaf: true };
        st.leaves.push(l); leafExt(st, l);
      }
      st.leaves.sort((p, q) => p.tone - q.tone);
    }
    st.aoR = st.lush ? 10 : 8;
  }

  /** Clover: a low mat of trefoils with round heads on short stalks. */
  function buildClover(sp, st, rng) {
    const R = sp.art.headR;
    const n = rng.int(4, 7);
    for (let i = 1; i < n; i++) {
      const x = rng.range(-6, 6), y = -sp.z * rng.range(0.6, 0.95) + rng.range(-0.5, 1.5);
      st.heads.push({ bx: x * 0.6, by: rng.range(-0.5, 1), x, y, r: R * rng.range(0.78, 0.95), bend: rng.range(-1, 1), main: false, t: rng() });
    }
    st.heads.sort((p, q) => p.y - q.y);
    st.heads.push({ bx: rng.range(-0.6, 0.6), by: 0.5, x: 0, y: -sp.z, r: R, bend: rng.range(-0.6, 0.6), main: true, t: rng() });
    const nl = rng.int(13, 18);
    for (let i = 0; i < nl; i++) {
      const x = rng.range(-7.5, 7.5), y = rng.range(-3.2, 1.2) * (1 - Math.abs(x) / 12);
      st.leaves.push({ x, y, ang: rng.angle(), len: rng.range(1.05, 1.35), wid: 0, tone: (y + 3.2) / 4.4 * 0.6 + rng() * 0.4, curl: 0 });
      ext(st, x, y, 2.6);
    }
    st.leaves.sort((p, q) => p.y - q.y);
    for (const h of st.heads) ext(st, h.x, h.y, h.r * 1.4);
    st.aoR = 8;
  }

  /** Foxglove: a basal rosette of soft broad leaves and 1–3 spires of bells. */
  function buildFoxglove(sp, st, rng) {
    const R = sp.art.headR;
    const n = rng.int(1, 3);
    for (let i = 1; i < n; i++) {
      const s = i % 2 ? -1 : 1;
      st.heads.push({ bx: s * rng.range(1.2, 2.2), by: rng.range(-0.3, 0.3), x: s * rng.range(4, 6.5), y: -sp.z * rng.range(0.72, 0.86), r: R * 0.85, bend: s * rng.range(0.5, 1.5), main: false, t: rng() });
    }
    st.heads.push({ bx: 0, by: 0, x: 0, y: -sp.z, r: R, bend: rng.range(-0.8, 0.8), main: true, t: rng() });
    // each spire: bells hang from the stem between 40 % and 100 % of the head height, buds above
    for (const h of st.heads) {
      const bells = [];
      const nb = rng.int(7, 10);
      for (let i = 0; i < nb; i++) {
        const t = lerp(0.46, 1.04, i / (nb - 1));
        const s = rng() < 0.2 ? 0 : i % 2 ? -1 : 1;
        bells.push({ t, side: s, r: R * lerp(1.12, 0.72, i / (nb - 1)) * rng.range(0.9, 1.05) });
      }
      // the bell at the main head height faces the viewer (bees land there)
      if (h.main) { let best = bells[0]; for (const b of bells) if (Math.abs(b.t - 1) < Math.abs(best.t - 1)) best = b; best.side = 0; best.t = 1; best.r = R; }
      h.bells = bells;
      h.tipY = h.y - 6.5;
      ext(st, h.x, h.tipY, 2); ext(st, h.x - 4, h.y + 2, 2); ext(st, h.x + 4, h.y + 2, 2);
    }
    const nl = rng.int(5, 7);
    for (let i = 0; i < nl; i++) {
      const u = i / (nl - 1);
      const l = { x: rng.range(-1.5, 1.5), y: rng.range(-0.3, 0.6), ang: lerp(-Math.PI + 0.12, -0.12, u) + rng.range(-0.15, 0.15), len: rng.range(6.5, 8.5), wid: rng.range(2.2, 2.9), tone: rng(), curl: rng.range(0.4, 1.4) };
      st.leaves.push(l); leafExt(st, l);
    }
    st.leaves.sort((p, q) => p.tone - q.tone);
    st.aoR = 8;
  }

  const BUILDERS = { clump: buildClump, bush: buildBush, sunflower: buildSunflower, clover: buildClover, foxglove: buildFoxglove };

  function getStruct(sp, vi) {
    let st = sp.struct[vi];
    if (st) return st;
    const rng = BH.makeRng(hashStr(sp.id) ^ Math.imul(vi + 1, 0x9e3779b1));
    st = newStruct(sp, vi, rng);
    const form = Math.floor(vi / VARIANTS);
    st.wide = form === FORM_HEDGE; st.lush = form === FORM_GARDEN;
    BUILDERS[sp.art.form](sp, st, rng);
    ext(st, -st.aoR, 0, 0.5); ext(st, st.aoR, 0, 0.5); ext(st, 0, st.aoR * 0.4, 0.5);
    st.minX -= 1; st.maxX += 1; st.minY -= 1; st.maxY += 0.5;
    st.width = st.maxX - st.minX;
    sp.struct[vi] = st;
    return st;
  }

  // ======================================================================
  // Painting toolkit (sprite space: origin at the plant's base, y up < 0)
  // ======================================================================
  function ellipsePath(c, x, y, rx, ry, rot) {
    c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU);
  }
  function fillEllipse(c, x, y, rx, ry, rot, col) { c.fillStyle = col; ellipsePath(c, x, y, rx, ry, rot); c.fill(); }
  function fillCircle(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0.01, r), 0, TAU); c.fill(); }

  /** Soft ball lit from the upper-left. */
  function shadedBall(c, x, y, rx, ry, base, light, dark) {
    const r = Math.max(rx, ry);
    const g = c.createRadialGradient(x - rx * 0.38, y - ry * 0.42, r * 0.06, x, y, r * 1.04);
    g.addColorStop(0, light); g.addColorStop(0.55, base); g.addColorStop(1, dark);
    c.fillStyle = g; ellipsePath(c, x, y, rx, ry, 0); c.fill();
  }

  function stem(c, x0, y0, x1, y1, bend, w, col) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0);
    c.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2, x1, y1);
    c.stroke();
  }
  /** Point on a head's quadratic stem at t ∈ [0, 1]. */
  function stemPoint(h, t, out) {
    const cx = (h.bx + h.x) / 2 + h.bend, cy = (h.by + h.y) / 2, u = 1 - t;
    out.x = u * u * h.bx + 2 * u * t * cx + t * t * h.x;
    out.y = u * u * h.by + 2 * u * t * cy + t * t * h.y;
    return out;
  }
  const tmpPt = { x: 0, y: 0 };

  /** A soft leaf from (x, y) along `ang`. shape 0 lance, 1 ovate, 2 heart, 3 spoon.
   *  The half facing the upper-left light is painted lighter. */
  function leaf(c, x, y, ang, len, wid, col, light, vein, curl, shape) {
    const k = curl || 0;
    const a = shape === 2 ? 0.08 : shape === 3 ? 0.55 : shape === 1 ? 0.28 : 0.35;
    const b = shape === 2 ? 0.5 : shape === 3 ? 0.95 : 0.74;
    const wa = shape === 2 ? 1.25 : shape === 3 ? 0.45 : 1, wb = shape === 3 ? 1.1 : 0.82;
    c.save(); c.translate(x, y); c.rotate(ang);
    c.beginPath(); c.moveTo(0, 0);
    c.bezierCurveTo(len * a, -wid * wa, len * b, -wid * wb + k, len, k);
    c.bezierCurveTo(len * b, wid * wb + k, len * a, wid * wa, 0, 0);
    c.fillStyle = col; c.fill();
    if (light) {
      // local −y points (sin a, −cos a) in sprite space; the light comes from (−0.6, −0.8)
      const s = -0.6 * Math.sin(ang) + 0.8 * Math.cos(ang) >= 0 ? -1 : 1;
      c.beginPath(); c.moveTo(0, 0);
      c.bezierCurveTo(len * a, s * wid * wa * 0.92, len * b, s * wid * wb * 0.9 + k, len * 0.98, k);
      c.quadraticCurveTo(len * 0.5, k * 0.45, 0, 0);
      c.fillStyle = light; c.fill();
    }
    if (vein) {
      c.strokeStyle = vein; c.lineWidth = Math.max(0.12, wid * 0.1); c.lineCap = 'round';
      c.beginPath(); c.moveTo(len * 0.04, 0); c.quadraticCurveTo(len * 0.5, k * 0.45, len * 0.88, k * 0.88); c.stroke();
    }
    c.restore();
  }

  /** Soft contact shadow under the clump (ambient occlusion, baked into the sprite). */
  function groundShade(c, r) {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(26,42,16,0.42)'); g.addColorStop(0.6, 'rgba(26,42,16,0.16)'); g.addColorStop(1, 'rgba(26,42,16,0)');
    c.save(); c.scale(1, 0.38); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore();
  }

  function leafTone(pal, t) { return mix(pal.leafDark, pal.leaf, clamp(0.25 + t * 0.95, 0, 1)); }

  /** Leaves of the basal rosette (front = tone > 0.62 drawn after the stems). */
  function paintRosette(c, sp, st, L, front) {
    const pal = st.pal, style = sp.art.leafStyle;
    const young = L.stage === REGROW;
    for (const l of st.leaves) {
      if (l.stemLeaf || (l.tone > 0.62) !== front) continue;
      const len = l.len * (young ? REGROW_SIZE : 1);
      const col = leafTone(pal, l.tone);
      const light = L.detail ? mix(col, pal.leafLight, 0.55) : null;
      const vein = L.detail > 1 ? rgba(pal.leafLight, 0.55) : null;
      if (style === 'grass') {
        // narrow grey-green blades: a curved stroke with a lighter edge
        c.strokeStyle = col; c.lineWidth = l.wid * 1.6; c.lineCap = 'round';
        const ex = l.x + Math.cos(l.ang) * len, ey = l.y + Math.sin(l.ang) * len;
        c.beginPath(); c.moveTo(l.x, l.y); c.quadraticCurveTo(lerp(l.x, ex, 0.5) + l.curl, lerp(l.y, ey, 0.5), ex, ey); c.stroke();
        if (L.detail) { c.strokeStyle = rgba(pal.leafLight, 0.6); c.lineWidth = l.wid * 0.5; c.stroke(); }
      } else if (style === 'lobed') {
        // poppy: deeply lobed grey-green leaves (a lance leaf with notched lobes)
        leaf(c, l.x, l.y, l.ang, len, l.wid, col, light, vein, l.curl, 0);
        for (let k = 1; k <= 3; k++) {
          const t = k / 4.2, px = l.x + Math.cos(l.ang) * len * t, py = l.y + Math.sin(l.ang) * len * t;
          leaf(c, px, py, l.ang - 0.9, len * 0.28, l.wid * 0.45, col, null, null, 0, 0);
          leaf(c, px, py, l.ang + 0.9, len * 0.28, l.wid * 0.45, col, null, null, 0, 0);
        }
      } else {
        const shape = style === 'spoon' ? 3 : style === 'broad' ? 1 : 0;
        leaf(c, l.x, l.y, l.ang, len, l.wid, col, light, vein, l.curl, shape);
        if (style === 'broad' && sp.id === 'borage' && L.detail > 1) hairs(c, l, len, pal.hair);
      }
    }
  }
  /** Borage's bristly leaves: a sprinkle of pale hairs. */
  function hairs(c, l, len, col) {
    c.fillStyle = col;
    for (let i = 0; i < 7; i++) {
      const t = 0.15 + i * 0.11, w = l.wid * 0.55 * Math.sin(t * Math.PI) * (i % 2 ? 1 : -1);
      const px = l.x + Math.cos(l.ang) * len * t - Math.sin(l.ang) * w, py = l.y + Math.sin(l.ang) * len * t + Math.cos(l.ang) * w;
      c.beginPath(); c.arc(px, py, 0.13, 0, TAU); c.fill();
    }
  }

  function paintStems(c, sp, st, L) {
    const a = sp.art, pal = st.pal;
    const young = L.stage === REGROW;
    for (const h of st.heads) {
      if (young) {
        // young shoots: short, each tipped with a tight new bud
        const tx = lerp(h.bx, h.x, 0.35), ty = h.y * 0.38, r = Math.max(0.55, (a.headR || 2) * 0.24);
        stem(c, h.bx, h.by, tx, ty, h.bend * 0.4, a.stemW || 0.4, pal.stem);
        shadedBall(c, tx, ty - r * 0.6, r * 0.8, r, pal.bud, shade(pal.bud, 0.3), shade(pal.bud, -0.3));
        continue;
      }
      const top = a.head === 'spike' ? a.spikeLen * 0.5 : 0;
      stem(c, h.bx, h.by, h.x, h.y + top, h.bend, (a.stemW || 0.4) * (h.main ? 1.1 : 1), pal.stem);
      if (a.stemLeaves) {
        // primrose: small alternate leaves up the stem
        for (let i = 1; i <= 3; i++) {
          const p = stemPoint(h, 0.2 + i * 0.17, tmpPt), s = i % 2 ? -1 : 1;
          leaf(c, p.x, p.y, s > 0 ? -0.5 : -Math.PI + 0.5, a.leafLen * 0.5, a.leafWid * 0.6, leafTone(pal, 0.6), null, null, 0.3, 0);
        }
      }
    }
  }

  /** Generic painter: rosette (back) → stems → rosette (front) → heads (main last). */
  function paintClump(c, sp, st, L, rng) {
    const m = st.mound || sp.art.mound;
    if (m) {
      // lavender: a rounded cushion of silvery foliage under the blades
      const k = L.stage === REGROW ? REGROW_SIZE : 1, pal = st.pal;
      shadedBall(c, 0, -m[1] * 0.45 * k, m[0] * k, m[1] * 0.6 * k, pal.leaf, pal.leafLight, pal.leafDark);
    }
    const cu = st.cushion;
    if (cu) {
      // garden clumps: three overlapping lobes of foliage, back pair darker
      const k = L.stage === REGROW ? REGROW_SIZE : 1, pal = st.pal, rx = cu.rx * k, ry = cu.ry * k;
      const mid = leafTone(pal, 0.45), back = leafTone(pal, 0.15);
      for (let s = -1; s <= 1; s += 2) shadedBall(c, s * rx * 0.5, -ry * (0.95 + 0.25 * s * cu.tilt), rx * 0.62, ry * 0.78, back, mix(back, pal.leafLight, 0.35), shade(pal.leafDark, -0.15));
      shadedBall(c, 0, -ry * 0.6, rx * 0.78, ry * 0.72, mid, mix(mid, pal.leafLight, 0.5), pal.leafDark);
    }
    paintRosette(c, sp, st, L, false);
    paintStems(c, sp, st, L);
    paintRosette(c, sp, st, L, true);
    if (L.stage === REGROW) return;
    const head = HEADS[sp.art.head];
    for (const h of st.heads) head(c, h, L, st.pal, rng, sp, st);
  }

  /** Bushes: dark interior, leaves over a dome, canes, then the blooms on top. */
  function paintBush(c, sp, st, L, rng) {
    const pal = st.pal, m = st.mound;
    const k = L.stage === REGROW ? REGROW_SIZE : 1;
    c.save(); c.scale(k, k);
    shadedBall(c, 0, -m.ry * 0.48, m.rx * 0.95, m.ry * 0.6, pal.leafDark, pal.leaf, shade(pal.leafDark, -0.25));
    if (sp.id === 'rose') {
      c.strokeStyle = pal.stem; c.lineWidth = 0.45; c.lineCap = 'round';
      for (const h of st.heads) { c.beginPath(); c.moveTo(h.bx * 0.5, -0.5); c.quadraticCurveTo(h.x * 0.6 + h.bend * 2, h.y * 0.55, h.x, h.y + h.r * 0.3); c.stroke(); }
    }
    for (const l of st.leaves) {
      const col = leafTone(pal, l.tone);
      if (sp.id === 'marigold') {
        // ferny: a fine midrib with tiny leaflets
        leaf(c, l.x, l.y, l.ang, l.len, l.wid, col, null, null, l.curl, 0);
        if (L.detail) for (let i = 1; i <= 2; i++) {
          const t = i / 3, px = l.x + Math.cos(l.ang) * l.len * t, py = l.y + Math.sin(l.ang) * l.len * t;
          leaf(c, px, py, l.ang - 0.8, l.len * 0.35, l.wid * 0.6, col, null, null, 0, 0);
          leaf(c, px, py, l.ang + 0.8, l.len * 0.35, l.wid * 0.6, col, null, null, 0, 0);
        }
      } else {
        // rose: leaflets in threes, a little serrated sheen
        leaf(c, l.x, l.y, l.ang, l.len, l.wid, col, L.detail ? mix(col, pal.leafLight, 0.5) : null, L.detail > 1 ? rgba(pal.leafDark, 0.6) : null, l.curl, 1);
      }
    }
    if (L.stage !== REGROW) {
      const head = HEADS[sp.art.head];
      for (const h of st.heads) head(c, h, L, pal, rng, sp, st);
    } else {
      // new shoots coming through: a few tight buds over the fresh leaves
      for (const h of st.heads) {
        const r = h.r * 0.24;
        shadedBall(c, h.x * 0.9, h.y * 0.85, r * 0.8, r, pal.bud, shade(pal.bud, 0.3), shade(pal.bud, -0.3));
      }
    }
    c.restore();
  }

  // ---------------------------------------------------------------- heads
  /** Colour of the petals for the current look (fading / closing at night). */
  function petalCols(pal, L, out) {
    if (L.stage === FADE) { out.base = mix(pal.petal, pal.fade, 0.6); out.dark = shade(out.base, -0.22); out.light = mix(out.base, '#ffffff', 0.3); }
    else { out.base = pal.petal; out.dark = pal.petalDark; out.light = pal.petalLight; }
    return out;
  }
  const PC = { base: '', dark: '', light: '' };

  /** Lavender & salvia: whorls of florets stacked along a spike. */
  function headSpike(c, h, L, pal, rng, sp) {
    const a = sp.art;
    const len = a.spikeLen * (h.main ? 1 : 0.86) * (L.stage === BUD ? 0.8 : 1);
    // the spike continues the stem's direction at its tip
    const dx = h.x - ((h.bx + h.x) / 2 + h.bend), dy = h.y - (h.by + h.y) / 2, dl = Math.hypot(dx, dy) || 1;
    const x0 = h.x - (dx / dl) * len, y0 = h.y - (dy / dl) * len;
    let base, dark, light;
    if (L.stage === BUD) { base = pal.bud; dark = shade(pal.bud, -0.25); light = shade(pal.bud, 0.3); }
    else if (L.stage === SEED) { base = pal.seed; dark = shade(pal.seed, -0.25); light = shade(pal.seed, 0.25); }
    else {
      petalCols(pal, L, PC); base = PC.base; dark = PC.dark; light = PC.light;
      if (L.open < 1) { const k = (1 - L.open) * 0.3; base = mix(base, dark, k); light = mix(light, base, k); }
    }
    const thin = L.stage === BUD || L.stage === SEED ? 0.62 : 1;
    const n = a.whorls;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      // lavender whorls are spaced apart low on the spike and crowd at the tip
      const tt = a.salvia ? t : 1 - (1 - t) * (1 - t) * 0.9 - 0.1 * (1 - t);
      const x = lerp(x0, h.x, tt), y = lerp(y0, h.y, tt), r = h.r * thin * (1 - 0.42 * t);
      if (a.salvia && L.detail && L.stage !== BUD && L.stage !== SEED) {
        // hooded florets jut out left and right from a purple calyx
        fillEllipse(c, x, y + r * 0.2, r * 0.75, r * 0.7, 0, pal.calyx);
        for (let s = -1; s <= 1; s += 2) {
          fillEllipse(c, x + s * r * 0.85, y - r * 0.05, r * 0.72, r * 0.42, s * 0.5, dark);
          fillEllipse(c, x + s * r * 0.8, y - r * 0.2, r * 0.55, r * 0.3, s * 0.5, base);
        }
        fillEllipse(c, x - r * 0.1, y - r * 0.25, r * 0.4, r * 0.32, 0, light);
      } else {
        fillEllipse(c, x + r * 0.1, y + r * 0.14, r * 1.05, r * 0.84, 0, dark);
        fillEllipse(c, x - r * 0.12, y - r * 0.1, r * 0.82, r * 0.64, 0, base);
        if (L.detail) fillEllipse(c, x - r * 0.38, y - r * 0.3, r * 0.34, r * 0.26, 0, light);
        if (L.detail > 1 && !a.salvia && L.stage === BLOOM) {
          // individual florets peeking out of the whorl
          c.fillStyle = light;
          for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x + (k - 1) * r * 0.7, y - r * 0.45 + (k === 1 ? -r * 0.15 : 0), r * 0.18, 0, TAU); c.fill(); }
        }
      }
    }
  }

  /** Poppy: a papery four-petal cup; closed it is a folded red egg. */
  function headPoppy(c, h, L, pal, rng) {
    const r = h.r, x = h.x, y = h.y;
    if (L.stage === BUD) {
      // nodding hairy bud: the stem hooks over at the top
      fillEllipse(c, x + 0.7, y + 1.2, r * 0.36, r * 0.5, 0.35, pal.bud);
      fillEllipse(c, x + 0.5, y + 0.9, r * 0.18, r * 0.3, 0.35, shade(pal.bud, 0.25));
      if (L.detail) fillEllipse(c, x + 0.9, y + 1.6, r * 0.12, r * 0.22, 0.35, rgba(pal.petal, 0.6));
      return;
    }
    if (L.stage === SEED) {
      // pepper-pot capsule with a flat ridged crown
      shadedBall(c, x, y + r * 0.15, r * 0.38, r * 0.42, pal.seed, shade(pal.seed, 0.3), shade(pal.seed, -0.3));
      fillEllipse(c, x, y - r * 0.24, r * 0.42, r * 0.13, 0, shade(pal.seed, -0.35));
      if (L.detail) { c.strokeStyle = shade(pal.seed, 0.35); c.lineWidth = 0.15; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x, y - r * 0.24); c.lineTo(x + k * r * 0.16, y - r * 0.33); c.stroke(); } }
      return;
    }
    petalCols(pal, L, PC);
    const o = L.stage === FADE ? Math.max(L.open, 0.6) : L.open;
    if (o < 0.2) {
      // closed for the night: petals folded into a crumpled red egg
      shadedBall(c, x, y, r * 0.46, r * 0.56, PC.base, PC.light, PC.dark);
      c.strokeStyle = rgba(PC.dark, 0.7); c.lineWidth = 0.25;
      c.beginPath(); c.moveTo(x - r * 0.05, y - r * 0.54); c.quadraticCurveTo(x + r * 0.15, y, x, y + r * 0.54); c.stroke();
      return;
    }
    const k = smooth(0.2, 1, o);
    const fade = L.stage === FADE;
    c.save(); c.translate(x, y); c.scale(1, 0.8);
    // four broad papery petals, back pair first: a cup when half open, a saucer when fully open
    const d = r * (0.16 + 0.28 * k), pr = r * (0.4 + 0.18 * k);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < 4; i++) {
        if (fade && i === 2) continue;   // fading: a petal has already fallen
        const a = h.t * TAU + (i * Math.PI) / 2;
        const back = Math.sin(a) < 0;
        if (back !== (pass === 0)) continue;
        const px = Math.cos(a) * d, py = Math.sin(a) * d * (0.55 + 0.45 * k);
        shadedBall(c, px, py, pr, pr * 0.9, back ? mix(PC.base, PC.dark, 0.3) : PC.base, PC.light, PC.dark);
        if (L.detail) {
          // crinkled, translucent rim
          c.strokeStyle = rgba(PC.light, 0.5); c.lineWidth = 0.2;
          c.beginPath(); c.arc(px, py, pr * 0.82, a - 0.9, a + 0.9); c.stroke();
        }
      }
    }
    // the black basal blotches, a ring of dark stamens and the green-grey ovary with its stigma rays
    fillCircle(c, 0, 0, r * (0.18 + 0.2 * k), pal.center);
    const stam = L.pale ? pal.stamenPale : pal.stamen;
    const n = L.detail ? 16 : 9;
    c.fillStyle = stam;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; c.beginPath(); c.arc(Math.cos(a) * r * 0.25 * k, Math.sin(a) * r * 0.25 * k, r * 0.06 + 0.1, 0, TAU); c.fill(); }
    shadedBall(c, 0, -r * 0.02, r * 0.15, r * 0.13, pal.ovary, shade(pal.ovary, 0.35), shade(pal.ovary, -0.3));
    if (L.detail > 1) {
      c.strokeStyle = rgba('#3a3048', 0.8); c.lineWidth = 0.11;
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + 0.3; c.beginPath(); c.moveTo(-Math.cos(a) * r * 0.13, -Math.sin(a) * r * 0.11); c.lineTo(Math.cos(a) * r * 0.13, Math.sin(a) * r * 0.11); c.stroke(); }
    }
    c.restore();
  }

  /** Ox-eye daisy: white rays round a golden dome; folded rays when closed. */
  function headDaisy(c, h, L, pal, rng) {
    const r = h.r, x = h.x, y = h.y;
    if (L.stage === BUD) { shadedBall(c, x, y, r * 0.34, r * 0.3, pal.bud, shade(pal.bud, 0.3), shade(pal.bud, -0.3)); fillCircle(c, x - r * 0.05, y - r * 0.12, r * 0.15, rgba('#ffffff', 0.8)); return; }
    if (L.stage === SEED) { shadedBall(c, x, y, r * 0.3, r * 0.26, pal.seed, shade(pal.seed, 0.3), shade(pal.seed, -0.3)); return; }
    const fade = L.stage === FADE;
    petalCols(pal, L, PC);
    const o = L.open;
    c.save(); c.translate(x, y); c.scale(1, 0.78);
    if (o > 0.3) {
      const k = smooth(0.3, 1, o);
      const n = L.detail ? 18 : 12;
      const rl = r * (0.25 + 0.3 * k);
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < n; i++) {
          if (fade && (i * 7) % 5 === 0) continue;  // fading: rays dropping out
          const a = ((i + pass * 0.5) / n) * TAU + (rng() - 0.5) * 0.15;
          const behind = Math.sin(a) < 0;
          if ((pass === 0) !== behind) continue;
          c.save(); c.rotate(a);
          const droop = fade ? 0.82 : 1;
          fillEllipse(c, r * 0.3 + rl * droop, 0, rl * droop, r * 0.12 * (0.7 + 0.3 * k), 0, behind ? PC.dark : PC.base);
          c.restore();
        }
      }
    } else {
      // folded up for the night: rays bunched upward, pink undersides showing
      for (let i = -3; i <= 3; i++) {
        c.save(); c.rotate(-Math.PI / 2 + i * 0.2);
        fillEllipse(c, r * 0.42, 0, r * 0.42, r * 0.1, 0, i % 2 ? PC.dark : PC.base);
        fillEllipse(c, r * 0.76, 0, r * 0.1, r * 0.08, 0, pal.tip);
        c.restore();
      }
    }
    const dr = r * (fade ? 0.38 : 0.32);
    const disc = fade ? mix(pal.center, '#a07a30', 0.5) : pal.center;
    shadedBall(c, 0, 0, dr, dr, disc, L.pale ? pal.stamenPale : shade(disc, 0.35), pal.centerDark);
    if (L.detail > 1 && o > 0.3) {
      c.fillStyle = rgba(pal.centerDark, 0.5);
      for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = dr * 0.7 * Math.sqrt((i + 0.5) / 9); c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr, 0.14, 0, TAU); c.fill(); }
    }
    c.restore();
  }

  /** Cornflower: a frilly ring of toothed funnel florets over a scaly cup. */
  function headCornflower(c, h, L, pal, rng) {
    const r = h.r, x = h.x, y = h.y;
    // scaly involucre (the green-grey cup the florets sit in)
    const cupR = r * (L.stage === BUD ? 0.4 : 0.34);
    shadedBall(c, x, y + r * 0.32, cupR, cupR * 1.05, pal.involucre, shade(pal.involucre, 0.3), shade(pal.involucre, -0.35));
    if (L.detail && L.stage !== SEED) { c.strokeStyle = rgba('#3d4a3a', 0.45); c.lineWidth = 0.14; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x, y + r * 0.22 + i * r * 0.14, cupR * 0.8, 0.3, Math.PI - 0.3); c.stroke(); } }
    if (L.stage === BUD) { fillEllipse(c, x, y + r * 0.08, cupR * 0.6, cupR * 0.35, 0, rgba(pal.petal, 0.8)); return; }
    if (L.stage === SEED) { fillEllipse(c, x, y + r * 0.05, cupR * 0.75, cupR * 0.4, 0, pal.seed); return; }
    petalCols(pal, L, PC);
    const o = 0.55 + 0.45 * L.open;
    const n = L.detail ? 9 : 7;
    c.save(); c.translate(x, y); c.scale(1, 0.82);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.37 * pass) / n) * TAU + (rng() - 0.5) * 0.2;
        if ((Math.sin(a) < 0) !== (pass === 0)) continue;
        c.save(); c.rotate(a);
        const r0 = r * 0.25, r1 = r * 0.92 * o, w0 = r * 0.09, w1 = r * 0.27, t = r * 0.16;
        c.beginPath(); c.moveTo(r0, -w0); c.lineTo(r1, -w1);
        c.lineTo(r1 + t, -w1 * 0.62); c.lineTo(r1 - t * 0.2, -w1 * 0.22);
        c.lineTo(r1 + t, 0); c.lineTo(r1 - t * 0.2, w1 * 0.22);
        c.lineTo(r1 + t, w1 * 0.62); c.lineTo(r1, w1); c.lineTo(r0, w0); c.closePath();
        c.fillStyle = pass === 0 ? PC.dark : PC.base; c.fill();
        if (L.detail && pass === 1) fillEllipse(c, r1 * 0.75, -w1 * 0.3, r1 * 0.22, w1 * 0.25, 0, rgba(PC.light, 0.7));
        c.restore();
      }
    }
    fillCircle(c, 0, 0, r * 0.3, pal.center);
    if (L.detail) {
      c.fillStyle = L.pale ? pal.stamenPale : pal.stamen;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.beginPath(); c.arc(Math.cos(a) * r * 0.16, Math.sin(a) * r * 0.16, r * 0.055 + 0.05, 0, TAU); c.fill(); }
    }
    c.restore();
  }

  /** Tulip: a glossy egg of petals that flares into a star when warm and sunny. */
  function headTulip(c, h, L, pal, rng) {
    const r = h.r, x = h.x, y = h.y;
    if (L.stage === SEED) {
      // upright three-sided capsule
      shadedBall(c, x, y - r * 0.1, r * 0.3, r * 0.55, pal.seed, shade(pal.seed, 0.3), shade(pal.seed, -0.3));
      c.strokeStyle = shade(pal.seed, -0.3); c.lineWidth = 0.18; c.beginPath(); c.moveTo(x, y - r * 0.6); c.lineTo(x, y + r * 0.4); c.stroke();
      return;
    }
    let base, dark, light;
    if (L.stage === BUD) { base = mix(pal.bud, pal.petal, 0.35); dark = shade(base, -0.25); light = shade(base, 0.3); }
    else { petalCols(pal, L, PC); base = PC.base; dark = PC.dark; light = PC.light; }
    const o = L.stage === BUD ? 0 : L.stage === FADE ? Math.max(0.7, L.open) : L.open;
    const s = L.stage === BUD ? 0.75 : 1;
    // back petal and the inside of the cup
    shadedBall(c, x, y - r * 0.25 * s, r * (0.48 + 0.2 * o) * s, r * (0.72 - 0.12 * o) * s, dark, base, shade(dark, -0.2));
    if (o > 0.45) {
      const k = smooth(0.45, 1, o);
      fillEllipse(c, x, y - r * 0.42, r * 0.44 * k, r * 0.22 * k, 0, mix(pal.center, dark, 0.35));
      if (L.detail) { c.fillStyle = L.pale ? pal.stamenPale : pal.stamen; for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(x + i * r * 0.13 * k, y - r * 0.44, 0.22, 0, TAU); c.fill(); } }
    }
    // side petals splay with openness; the front petal stays upright
    for (let sd = -1; sd <= 1; sd += 2) {
      c.save(); c.translate(x + sd * r * (0.24 + 0.32 * o) * s, y - r * 0.05 * s); c.rotate(sd * (0.12 + 0.55 * o));
      shadedBall(c, 0, 0, r * 0.38 * s, r * 0.7 * s, base, light, dark);
      c.restore();
    }
    c.save(); c.translate(x, y + r * 0.02 * s);
    shadedBall(c, 0, 0, r * 0.4 * s, r * (0.72 - 0.08 * o) * s, base, light, dark);
    if (L.detail) fillEllipse(c, -r * 0.13 * s, -r * 0.22 * s, r * 0.08 * s, r * 0.36 * s, 0, rgba('#ffffff', 0.35));  // glossy streak
    c.restore();
  }

  /** Rose: layered rings of petals around a cupped, spiralled heart. */
  function headRose(c, h, L, pal, rng) {
    const r = h.r, x = h.x, y = h.y;
    if (L.stage === SEED) {
      // rose hips
      for (let i = -1; i <= 1; i += 2) shadedBall(c, x + i * r * 0.22, y + Math.abs(i) * r * 0.08, r * 0.24, r * 0.3, pal.seed, shade(pal.seed, 0.35), shade(pal.seed, -0.3));
      return;
    }
    if (L.stage === BUD) {
      for (let s = -1; s <= 1; s += 2) fillEllipse(c, x + s * r * 0.2, y + r * 0.12, r * 0.1, r * 0.35, s * 0.6, pal.bud);
      shadedBall(c, x, y - r * 0.05, r * 0.24, r * 0.36, mix(pal.petal, pal.bud, 0.25), shade(pal.petal, 0.3), shade(pal.petal, -0.3));
      return;
    }
    const fade = L.stage === FADE;
    const base = fade ? mix(pal.petal, pal.fade, 0.6) : pal.petal;
    const dark = shade(base, -0.24), deep = shade(base, -0.42), light = mix(base, '#ffffff', 0.45);
    const o = 0.7 + 0.3 * L.open;
    const blown = fade ? 1.12 : 1;
    c.save(); c.translate(x, y); c.scale(1, 0.86);
    // outer ring: five broad petals
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + h.t * TAU;
      shadedBall(c, Math.cos(a) * r * 0.46 * o * blown, Math.sin(a) * r * 0.44 * o * blown, r * 0.5 * o, r * 0.44 * o, base, light, dark);
    }
    // middle ring, rotated half a petal
    for (let i = 0; i < 5; i++) {
      const a = ((i + 0.5) / 5) * TAU + h.t * TAU;
      shadedBall(c, Math.cos(a) * r * 0.26 * o, Math.sin(a) * r * 0.24 * o, r * 0.34 * o, r * 0.3 * o, mix(base, dark, 0.3), light, deep);
    }
    if (fade) {
      // blown open: the golden stamens show
      fillCircle(c, 0, 0, r * 0.22, L.pale ? pal.stamenPale : pal.stamen);
    } else {
      // cupped heart with a spiral of furled petals
      shadedBall(c, 0, 0, r * 0.28, r * 0.26, dark, base, deep);
      if (L.detail) {
        c.strokeStyle = rgba(deep, 0.8); c.lineWidth = 0.22; c.lineCap = 'round';
        c.beginPath();
        for (let i = 0; i <= 18; i++) { const a = i * 0.62, rr = r * 0.03 + i * r * 0.012; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
        c.stroke();
      }
    }
    c.restore();
  }

  /** Marigold: a ruffled pompom of frilled petals in concentric rings. */
  function headMarigold(c, h, L, pal) {
    const r = h.r * (0.82 + 0.18 * L.open), x = h.x, y = h.y;
    if (L.stage === BUD) {
      shadedBall(c, x, y + r * 0.1, r * 0.28, r * 0.4, pal.bud, shade(pal.bud, 0.3), shade(pal.bud, -0.3));
      fillEllipse(c, x, y - r * 0.28, r * 0.16, r * 0.12, 0, pal.petal);
      return;
    }
    if (L.stage === SEED) {
      // dried heads: a straw-brown tuft of spent florets in a green-brown cup
      for (let i = -3; i <= 3; i++) fillEllipse(c, x + i * r * 0.11, y - r * 0.25, r * 0.09, r * 0.34, i * 0.16, i % 2 ? pal.seed : shade(pal.seed, 0.25));
      shadedBall(c, x, y + r * 0.08, r * 0.36, r * 0.3, mix(pal.seed, pal.leafDark, 0.4), shade(pal.seed, 0.2), shade(pal.seed, -0.35));
      return;
    }
    const fade = L.stage === FADE;
    const bicolor = pal.petal === '#c4472a';
    const base = fade ? mix(pal.petal, pal.fade, 0.55) : pal.petal;
    const dark = shade(base, -0.25), light = bicolor ? '#f6b83a' : mix(base, '#fff3c0', 0.4);
    c.save(); c.translate(x, y); c.scale(1, 0.84);
    fillCircle(c, 0.15, 0.25, r * 1.02, shade(dark, -0.15));
    const rings = L.detail ? 3 : 2;
    for (let k = 0; k < rings; k++) {
      const rr = r * (1 - k * 0.3);
      const n = L.detail ? 12 - k * 2 : 8;
      for (let i = 0; i < n; i++) {
        const a = ((i + k * 0.5) / n) * TAU;
        const fx = Math.cos(a) * rr * 0.68, fy = Math.sin(a) * rr * 0.68;
        fillCircle(c, fx, fy, rr * 0.36, (i + k) % 2 ? dark : base);
        if (L.detail) fillCircle(c, fx - rr * 0.08, fy - rr * 0.1, rr * 0.2, light);
      }
    }
    fillCircle(c, 0, 0, r * 0.22, mix(pal.center, base, 0.3));
    if (fade && L.detail) { c.strokeStyle = rgba('#7a4a22', 0.5); c.lineWidth = 0.3; c.beginPath(); c.arc(0, 0, r * 0.95, 0, TAU); c.stroke(); }
    c.restore();
  }

  /** Borage: a nodding cyme of five-pointed blue stars with black anther cones, pink buds. */
  function headBorage(c, h, L, pal, rng) {
    const r = h.r, x = h.x, y = h.y;
    const buds = L.stage === BUD ? 4 : 2;
    // pink buds hang in a little cluster above the stars
    for (let i = 0; i < buds; i++) {
      const bx = x + (i - (buds - 1) / 2) * r * 0.55, by = y - r * 0.55 + (i % 2) * r * 0.25;
      fillEllipse(c, bx, by, r * 0.2, r * 0.26, 0, L.stage === SEED ? pal.seed : pal.bud);
      fillEllipse(c, bx, by - r * 0.2, r * 0.18, r * 0.08, 0, pal.stem);
    }
    if (L.stage === BUD) return;
    if (L.stage === SEED) {
      for (let i = -1; i <= 1; i++) { c.save(); c.translate(x + i * r * 0.6, y + Math.abs(i) * r * 0.25); c.scale(1, 0.7); star(c, r * 0.55, 5, pal.leaf, shade(pal.leaf, -0.25), 0.38); c.restore(); }
      return;
    }
    const fade = L.stage === FADE;
    const base = fade ? pal.fade : pal.petal, dark = shade(base, -0.28), light = mix(base, '#ffffff', 0.45);
    const o = 0.75 + 0.25 * L.open;
    const stars = h.main ? 3 : 2;
    for (let i = 0; i < stars; i++) {
      const main = i === stars - 1;
      const sx = main ? x : x + (i ? 1 : -1) * r * 0.75, sy = main ? y : y - r * 0.1 + r * 0.15 * i;
      const sr = r * (main ? 1.1 : 0.85) * o;
      c.save(); c.translate(sx, sy); c.scale(1, 0.84);
      star(c, sr, 5, base, dark, 0.52);
      if (L.detail) fillEllipse(c, -sr * 0.3, -sr * 0.32, sr * 0.28, sr * 0.14, -0.6, rgba(light, 0.75));
      fillCircle(c, 0, 0, sr * 0.17, pal.center);
      c.restore();
      // the anther cone points down and out (the flower nods)
      c.fillStyle = L.pale ? pal.stamenPale : pal.cone;
      c.beginPath(); c.moveTo(sx - sr * 0.13, sy - sr * 0.02); c.lineTo(sx + sr * 0.13, sy - sr * 0.02); c.lineTo(sx + sr * 0.03, sy + sr * 0.42); c.closePath(); c.fill();
    }
  }
  /** n-pointed star; `inner` is the notch radius as a fraction of r (broad petals ≈ 0.5). */
  function star(c, r, n, fill, edge, inner) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU - Math.PI / 2, rr = i % 2 ? r * inner : r;
      if (i) c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath(); c.fillStyle = fill; c.fill();
    if (edge) { c.strokeStyle = rgba(edge, 0.6); c.lineWidth = Math.max(0.12, r * 0.06); c.lineJoin = 'round'; c.stroke(); }
  }

  /** Evening primrose: four broad lemon petals and a cross-shaped stigma; pointed buds above. */
  function headPrimrose(c, h, L, pal, rng) {
    const r = h.r, x = h.x, y = h.y;
    // a fan of long pointed buds (red-streaked) stands above every flower
    const nb = L.stage === BUD ? 3 : 2;
    for (let i = 0; i < nb; i++) {
      const a = -Math.PI / 2 + (i - (nb - 1) / 2) * 0.45;
      const bx = x + Math.cos(a) * r * 0.55, by = y - r * 0.35 + Math.sin(a) * r * 0.55;
      c.save(); c.translate(bx, by); c.rotate(a + Math.PI / 2);
      fillEllipse(c, 0, -r * 0.2, r * 0.12, r * 0.38, 0, L.stage === SEED ? pal.seed : pal.bud);
      if (L.detail && L.stage !== SEED) { c.strokeStyle = rgba(pal.budStreak, 0.7); c.lineWidth = 0.14; c.beginPath(); c.moveTo(0.04, 0); c.lineTo(0.02, -r * 0.5); c.stroke(); }
      c.restore();
    }
    if (L.stage === BUD) return;
    if (L.stage === SEED) {
      for (let i = -1; i <= 1; i += 2) fillEllipse(c, x + i * r * 0.18, y + r * 0.2, r * 0.1, r * 0.5, i * 0.12, pal.seed);
      return;
    }
    petalCols(pal, L, PC);
    const o = L.open;
    if (o < 0.25) {
      // furled for the day: a twisted cone of yellow inside its sepals
      c.save(); c.translate(x, y); c.rotate(0.15);
      fillEllipse(c, 0, 0, r * 0.22, r * 0.55, 0, PC.dark);
      fillEllipse(c, -r * 0.05, -r * 0.05, r * 0.13, r * 0.45, -0.1, PC.base);
      c.restore();
      return;
    }
    const k = smooth(0.25, 1, o);
    c.save(); c.translate(x, y); c.scale(1, 0.8);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + Math.PI / 4 + h.t;
      const behind = Math.sin(a) < 0;
      c.save(); c.rotate(a);
      // heart-shaped petal: two lobes at the outer edge
      const pr = r * 0.52 * k, d = r * 0.42 * k;
      fillEllipse(c, d, -pr * 0.32, pr * 0.62, pr * 0.58, 0, behind ? PC.dark : PC.base);
      fillEllipse(c, d, pr * 0.32, pr * 0.62, pr * 0.58, 0, behind ? PC.dark : PC.base);
      if (L.detail && !behind) fillEllipse(c, d * 0.8, -pr * 0.2, pr * 0.35, pr * 0.3, 0, rgba(PC.light, 0.7));
      c.restore();
    }
    // glowing throat, stamens and the cross-shaped stigma
    fillCircle(c, 0, 0, r * 0.22 * k, pal.center);
    if (L.detail) {
      c.fillStyle = L.pale ? pal.stamenPale : pal.stamen;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.beginPath(); c.arc(Math.cos(a) * r * 0.2 * k, Math.sin(a) * r * 0.2 * k, 0.16, 0, TAU); c.fill(); }
      c.strokeStyle = mix(pal.center, '#9aa04a', 0.5); c.lineWidth = 0.18;
      c.beginPath(); c.moveTo(-r * 0.15, 0); c.lineTo(r * 0.15, 0); c.moveTo(0, -r * 0.15); c.lineTo(0, r * 0.15); c.stroke();
    }
    c.restore();
  }

  const HEADS = { spike: headSpike, poppy: headPoppy, daisy: headDaisy, cornflower: headCornflower, tulip: headTulip, rose: headRose, marigold: headMarigold, borage: headBorage, primrose: headPrimrose };

  // ---------------------------------------------------- whole-plant painters
  /** Sunflower: a stout stem, big heart leaves and a face that follows the sun. */
  function paintSunflower(c, sp, st, L, rng) {
    const pal = st.pal;
    const young = L.stage === REGROW;
    for (const l of st.leaves) if (l.tone < 0.5) sunLeaf(c, l, pal, L, young);
    for (const h of st.heads) {
      const top = young ? 0.45 : 1;
      const grad = c.createLinearGradient(h.bx - 1, 0, h.bx + 1, 0);
      grad.addColorStop(0, shade(pal.stem, 0.18)); grad.addColorStop(1, shade(pal.stem, -0.2));
      stem(c, h.bx, h.by, lerp(h.bx, h.x, top), h.y * top, h.bend * top, h.main ? 1.25 : 0.9, grad);
    }
    for (const l of st.leaves) if (l.tone >= 0.5) sunLeaf(c, l, pal, L, young);
    if (young) return;
    for (const h of st.heads) sunHead(c, h, L, pal, rng);
  }
  function sunLeaf(c, l, pal, L, young) {
    if (young && l.y < -14) return;   // young plants have only their lower leaves
    const col = leafTone(pal, l.tone);
    // leaves wilt a little once the plant has set seed
    const droop = L.stage === SEED ? 0.35 : 0;
    const ang = l.ang + (Math.cos(l.ang) > 0 ? droop : -droop);
    leaf(c, l.x, l.y, ang, l.len, l.wid, col, L.detail ? mix(col, pal.leafLight, 0.5) : null, L.detail ? rgba(pal.leafDark, 0.55) : null, l.curl, 2);
  }
  function sunHead(c, h, L, pal, rng) {
    const r = h.r;
    if (L.stage === BUD) {
      const br = r * 0.5;
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; fillEllipse(c, h.x + Math.cos(a) * br * 0.85, h.y + Math.sin(a) * br * 0.8, br * 0.42, br * 0.2, a, pal.leafDark); }
      shadedBall(c, h.x, h.y, br, br * 0.92, pal.bud, shade(pal.bud, 0.3), shade(pal.bud, -0.3));
      if (L.detail) fillEllipse(c, h.x - br * 0.15, h.y - br * 0.3, br * 0.4, br * 0.18, 0, rgba(pal.petal, 0.8));
      return;
    }
    const seed = L.stage === SEED, fade = L.stage === FADE;
    // heads hang as they age; at night they nod a little
    const droop = seed ? 0.55 : fade ? 0.25 : (1 - L.open) * 0.22;
    const f = clamp(L.facing, -1, 1) * (seed ? 0.3 : 1);
    const sx = 1 - 0.42 * Math.abs(f), sy = 0.92 - droop * 0.5;
    c.save(); c.translate(h.x + f * r * 0.1, h.y + droop * r * 0.45); c.scale(sx, sy);
    // the green back of the head shows on the side turned away from the sun
    fillCircle(c, -f * r * 0.24, r * 0.06, r * 0.9, pal.leafDark);
    const nb = L.detail ? 16 : 10;
    for (let i = 0; i < nb; i++) { const a = (i / nb) * TAU; fillEllipse(c, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.22, r * 0.1, a, mix(pal.leafDark, pal.leaf, 0.4)); }
    if (!seed) {
      const n = L.detail ? 21 : 14;
      const len = r * (fade ? 0.38 : 0.54), wid = r * (L.detail ? 0.14 : 0.18);
      const col = fade ? pal.fade : pal.petal, dark = fade ? shade(pal.fade, -0.2) : pal.petalDark;
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < n; i++) {
          if (fade && (i * 5 + pass) % 3 === 0) continue;   // fading: petals falling out
          const a = ((i + pass * 0.5) / n) * TAU + (rng() - 0.5) * 0.08;
          c.save(); c.rotate(a);
          fillEllipse(c, r * 0.44 + len * 0.55, 0, len * 0.58, wid, 0, pass ? col : dark);
          if (L.detail && pass) fillEllipse(c, r * 0.44 + len * 0.5, -wid * 0.3, len * 0.35, wid * 0.4, 0, rgba(pal.petalLight, 0.7));
          c.restore();
        }
      }
    }
    // the disc: dark seeds ringed by pollen-bearing florets
    const dr = r * (seed ? 0.6 : 0.46);
    shadedBall(c, f * r * 0.06, 0, dr, dr, seed ? pal.seed : pal.center, shade(seed ? pal.seed : pal.center, 0.25), pal.centerDark);
    if (!seed) {
      c.strokeStyle = L.pale ? pal.stamenPale : pal.stamen; c.lineWidth = dr * 0.2;
      c.beginPath(); c.arc(f * r * 0.06, 0, dr * 0.86, 0, TAU); c.stroke();
    }
    if (L.detail > 1) {
      // Fibonacci seed spiral
      c.fillStyle = rgba(seed ? '#2a1a0e' : '#2f1b0d', 0.55);
      const ns = 60;
      for (let i = 0; i < ns; i++) { const a = i * 2.39996, rr = dr * 0.78 * Math.sqrt((i + 0.5) / ns); c.beginPath(); c.arc(f * r * 0.06 + Math.cos(a) * rr, Math.sin(a) * rr, dr * 0.045, 0, TAU); c.fill(); }
    }
    c.restore();
  }

  /** Clover: a mat of trefoil leaves with round heads of tiny florets. */
  function paintClover(c, sp, st, L, rng) {
    const pal = st.pal;
    for (const l of st.leaves) {
      const col = leafTone(pal, l.tone), lr = l.len;
      for (let i = 0; i < 3; i++) {
        const a = l.ang + (i / 3) * TAU;
        const px = l.x + Math.cos(a) * lr * 0.85, py = l.y + Math.sin(a) * lr * 0.6;
        fillEllipse(c, px, py, lr, lr * 0.72, a, col);
        if (L.detail > 1) fillEllipse(c, px + Math.cos(a) * lr * 0.1, py + Math.sin(a) * lr * 0.07, lr * 0.45, lr * 0.2, a, rgba(pal.chevron, 0.55));
      }
      if (L.detail) fillCircle(c, l.x - 0.3, l.y - 0.3, lr * 0.4, rgba(pal.leafLight, 0.45));
    }
    if (L.stage === REGROW) return;
    for (const h of st.heads) {
      stem(c, h.bx, h.by, h.x, h.y + h.r * 0.6, h.bend, 0.32, pal.stem);
      cloverHead(c, h, L, pal);
    }
  }
  function cloverHead(c, h, L, pal) {
    const r = h.r * (L.stage === BUD ? 0.55 : 1), x = h.x, y = h.y;
    if (L.stage === SEED) { shadedBall(c, x, y + r * 0.2, r * 0.75, r * 0.65, pal.seed, shade(pal.seed, 0.3), shade(pal.seed, -0.3)); return; }
    const base = L.stage === BUD ? pal.bud : L.stage === FADE ? mix(pal.petal, pal.fade, 0.5) : pal.petal;
    const dark = L.stage === BLOOM ? pal.petalDark : shade(base, -0.25), light = mix(base, '#ffffff', 0.5);
    // older florets at the bottom of the head turn brown and droop
    fillEllipse(c, x, y + r * 0.45, r * 0.85, r * 0.4, 0, L.stage === FADE ? pal.fade : mix(dark, pal.fade, 0.3));
    shadedBall(c, x, y, r, r * 0.9, base, light, dark);
    if (L.detail && L.stage !== BUD) {
      // tufted florets
      for (let i = 0; i < 11; i++) {
        const a = -Math.PI + (i / 10) * Math.PI, rr = r * 0.82;
        fillEllipse(c, x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.85, r * 0.2, r * 0.12, a, i % 2 ? light : dark);
      }
      fillCircle(c, x - r * 0.25, y - r * 0.3, r * 0.25, rgba(light, 0.8));
    }
  }

  /** Foxglove: a spire of speckled bells hanging off one stem, buds at the tip. */
  function paintFoxglove(c, sp, st, L, rng) {
    const pal = st.pal;
    const young = L.stage === REGROW;
    for (const l of st.leaves) {
      const col = leafTone(pal, l.tone);
      leaf(c, l.x, l.y, l.ang, l.len * (young ? 0.8 : 1), l.wid, col, L.detail ? mix(col, pal.leafLight, 0.5) : null, L.detail ? rgba(pal.leafLight, 0.6) : null, l.curl, 1);
      if (L.detail > 1) {
        // the soft, crinkled texture: side veins
        c.save(); c.translate(l.x, l.y); c.rotate(l.ang); c.strokeStyle = rgba(pal.leafDark, 0.35); c.lineWidth = 0.12;
        for (let i = 1; i < 5; i++) { const t = i / 5.5 * l.len; c.beginPath(); c.moveTo(t, 0); c.lineTo(t + 1.2, -l.wid * 0.6); c.moveTo(t, 0); c.lineTo(t + 1.2, l.wid * 0.6); c.stroke(); }
        c.restore();
      }
    }
    if (young) return;
    for (const h of st.heads) {
      const sw = h.main ? 0.75 : 0.6;
      stem(c, h.bx, h.by, h.x, h.y, h.bend, sw, pal.stem);
      stem(c, h.x, h.y, h.x, h.tipY, 0, sw * 0.8, pal.stem);
      // the spire tapers to a cluster of green-pink buds
      for (let i = 0; i < 4; i++) fillEllipse(c, h.x + (i % 2 ? 0.5 : -0.5), h.tipY + 1 + i * 1.3, 0.55 + i * 0.12, 0.75 + i * 0.12, 0, mix(pal.bud, pal.petal, 0.12 * i));
      const bells = h.bells;
      for (let i = bells.length - 1; i >= 0; i--) {
        const b = bells[i];
        const p = stemPoint(h, Math.min(1, b.t), tmpPt);
        const by = b.t > 1 ? p.y - (b.t - 1) * (h.y - h.by) : p.y;
        foxBell(c, p.x, by, b, L, pal, i, bells.length);
      }
    }
  }
  function foxBell(c, x, y, b, L, pal, i, n) {
    const r = b.r;
    const stage = L.stage;
    // which bells are open: buds open from the bottom up; fading drops the lowest
    const u = i / (n - 1);
    if (stage === BUD || (stage === FADE && u < 0.35) || stage === SEED) {
      const col = stage === SEED || (stage === FADE && u < 0.35) ? pal.seed : mix(pal.bud, pal.petal, 0.25);
      fillEllipse(c, x + b.side * r * 0.35, y + r * 0.25, r * 0.32, r * 0.48, b.side * 0.3, col);
      return;
    }
    const base = stage === FADE ? mix(pal.petal, pal.fade, 0.6) : pal.petal;
    const dark = shade(base, -0.3), light = mix(base, '#ffffff', 0.4);
    const s = b.side;
    if (s === 0) {
      // facing the viewer: a tube seen end-on, the speckled throat inside
      shadedBall(c, x, y + r * 0.35, r * 0.78, r * 0.85, base, light, dark);
      fillEllipse(c, x, y + r * 0.55, r * 0.52, r * 0.5, 0, pal.throat);
      if (L.detail) {
        c.fillStyle = pal.speckle;
        for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + (k - 2) * r * 0.17, y + r * 0.5 + (k % 2) * r * 0.16, r * 0.06 + 0.04, 0, TAU); c.fill(); }
      }
      fillEllipse(c, x, y + r * 0.95, r * 0.55, r * 0.18, 0, rgba(dark, 0.6));
    } else {
      c.save(); c.translate(x + s * r * 0.55, y + r * 0.35); c.rotate(-s * 0.55);
      shadedBall(c, 0, 0, r * 0.6, r * 1.05, base, light, dark);
      fillEllipse(c, 0, r * 0.78, r * 0.48, r * 0.26, 0, pal.throat);
      if (L.detail > 1) { c.fillStyle = pal.speckle; for (let k = -1; k <= 1; k++) { c.beginPath(); c.arc(k * r * 0.18, r * 0.78, 0.1, 0, TAU); c.fill(); } }
      c.restore();
    }
  }

  const PAINTERS = { clump: paintClump, bush: paintBush, sunflower: paintSunflower, clover: paintClover, foxglove: paintFoxglove };

  // ======================================================================
  // Sprites: one cached canvas per (species, variant, look, zoom bucket)
  // ======================================================================
  /* lookCode packs everything that changes the picture:
   *   bits 0-3  look: 0 regrow, 1 bud, 2..6 bloom with openness 0..4 quarters,
   *             7..9 fading with openness 0, ½, 1, 10 seed heads
   *   bit  4    stamens stripped of pollen (paler)
   *   bits 5-7  sunflower facing, 0..6 = −1..1 in thirds
   * Openness, pollen and facing are quantised with hysteresis, so a plant
   * hovering around a threshold does not flicker between sprites. */
  const LOOK = { stage: BLOOM, open: 1, pale: false, facing: 0, detail: 1 };
  const LOOK_STAGE = [REGROW, BUD, BLOOM, BLOOM, BLOOM, BLOOM, BLOOM, FADE, FADE, FADE, SEED];
  const LOOK_OPEN = [0, 0, 0, 0.25, 0.5, 0.75, 1, 0, 0.5, 1, 0];
  const job = { sp: null, st: null };
  const knownSprites = new Set();   // sprite keys already in the cache (hits never count against the budget)
  let spritePaints = 0;             // sprites painted this frame
  let frameBucket = 1, frameBucketBits = 0, frameScale = 1;
  let wS = 1, wE = 0, wF = 0;       // the world transform of this frame (scale, offsets)

  function paintJob(c) {
    const sp = job.sp, st = job.st, pal = st.pal;
    spritePaints++;
    groundShade(c, st.aoR);
    // regrowth is fresh young foliage: lighter, livelier greens, not a dark stub on bare soil
    if (LOOK.stage === REGROW) st.pal = st.palFresh || (st.palFresh = freshPalette(pal));
    try { PAINTERS[sp.art.form](c, sp, st, LOOK, BH.makeRng(st.seed)); } finally { st.pal = pal; }
  }
  function freshPalette(pal) {
    const f = Object.assign({}, pal);
    f.leaf = mix(pal.leaf, pal.leafLight, FRESH_LEAF); f.leafDark = mix(pal.leafDark, pal.leaf, FRESH_LEAF);
    f.stem = mix(pal.stem, pal.leafLight, FRESH_LEAF * 0.6);
    return f;
  }

  function refreshSprite(p, code) {
    const st = p.st;
    const key = 'fl:' + p.species.id + ':' + p.variant + ':' + (code & 255);
    const known = key + '@' + frameBucket;
    // over this frame's painting budget: keep showing the old sprite (any bucket) for now
    // (a cache with eviction can answer for itself; otherwise remember what was painted)
    if (p.spr && spritePaints >= SPRITE_PAINTS_PER_FRAME && !(typeof BH.sprites.has === 'function' ? BH.sprites.has(key, frameScale) : knownSprites.has(known))) return;
    const look = code & 15;
    LOOK.stage = LOOK_STAGE[look]; LOOK.open = LOOK_OPEN[look];
    LOOK.pale = !!((code >> 4) & 1);
    LOOK.facing = (((code >> 5) & 7) - 3) / 3;
    LOOK.detail = frameBucket < 1 ? 0 : frameBucket < 2 ? 1 : 2;
    job.sp = p.species; job.st = st;
    const s = BH.sprites.get(key, st.maxX - st.minX, st.maxY - st.minY, -st.minX, -st.minY, frameScale, paintJob);
    knownSprites.add(known);
    if (s.lw === undefined) {
      // destination rect in sprite (world-unit) space, accounting for the cache's padding
      s.lx = -(s.ox * s.scale + s.pad) / s.scale; s.ly = -(s.oy * s.scale + s.pad) / s.scale;
      s.lw = s.canvas.width / s.scale; s.lh = s.canvas.height / s.scale;
    }
    p.spr = s; p.sprCode = code;
  }

  // ======================================================================
  // Plant
  // ======================================================================
  function Plant(x, y, sp, patch, rng, th, form) {
    this.id = nextId++;
    this.kind = 'flower';
    this.x = x; this.y = y;
    this.species = sp;
    this.patch = patch;
    // clumps have hedge and garden forms; bushes and sunflowers a garden form; the rest one form
    const fm = sp.art.form === 'clump' ? form || FORM_WILD : (sp.art.form === 'bush' || sp.art.form === 'sunflower') && form ? FORM_GARDEN : FORM_WILD;
    this.variant = rng.int(0, VARIANTS - 1) + fm * VARIANTS;
    this.st = getStruct(sp, this.variant);
    this.scale = rng.range(PLANT_SCALE[0], PLANT_SCALE[1]);
    this.grow = 1;                          // continuous size factor (regrowth / sprouting)
    this.baseZ = sp.z * this.scale;         // head height when fully grown
    this.z = this.baseZ;                    // current head height (baseZ × grow)
    this.w = this.st.width * this.scale;
    this.vigor = rng.range(0.85, 1.15);
    this.companion = false;                 // planted to fill a bed in (see densify)
    this.nectarScale = 1;                   // this plant's share of its bed's nectar budget
    this.nectarMax = sp.nectarMax * this.vigor;
    this.nectarRegen = sp.nectarRegen * this.vigor;   // mg per in-game hour at full secretion
    this.pollenMax = sp.pollenMax * this.vigor;
    this.nectar = 0; this.pollen = 0;
    this.sugar = sp.sugar; this.dilution = 0;
    this.open = 0;
    this.stage = BLOOM; this.stageName = STAGE_NAMES[BLOOM];
    this.phase = 0;                         // bloom-cycle phase (cycles)
    this.cycleDays = sp.cycleDays;          // bloom-cycle length (the hive ring beds share one)
    this.hourJitter = rng.range(-1, 1) * HOUR_JITTER_H;
    this.growUntil = -1;                    // planted clusters: in-game hour their sprouting ends
    this.facing = 1;                        // sunflowers: −1 west … 1 east
    this.visits = 0; this.lastVisit = -1e9; this.visitStart = -1e9;
    this.swayX = 0; this.sway = 0; this.dip = 0;
    this.swayPhase = rng() * TAU;
    this.swayFreq = (1.1 + 0.9 * sp.flex) * rng.range(0.85, 1.15);
    this.openQ = 0; this.facingQ = 6; this.pale = 0; this.lookCode = 0;
    this.spr = null; this.sprCode = -1;
    this.strip = null; this.stripGrow = 1;  // far-view strip this plant is composited into
    this.lastH = th;
  }

  /** Draw: one transform (scale · sway shear · dip/droop squash) and one blit. */
  Plant.prototype.draw = function (ctx) {
    const code = this.lookCode | frameBucketBits;
    if (code !== this.sprCode) refreshSprite(this, code);
    const s = this.spr;
    if (!s) return;
    const sc = this.scale * this.grow;
    const sy = 1 - this.dip / Math.max(4, this.z) - droopNow * this.species.flex;
    const a = wS * sc;
    ctx.setTransform(a, 0, -a * this.sway, a * sy, wS * this.x + wE, wS * this.y + wF);
    ctx.drawImage(s.canvas, s.lx, s.ly, s.lw, s.lh);
    ctx.setTransform(wS, 0, 0, wS, wE, wF);
  };

  // ======================================================================
  // Bloom cycle & dynamics
  // ======================================================================
  function cyclePos(p, th) {
    const c = th / 24 / p.cycleDays + p.phase;
    return c - Math.floor(c);
  }
  function stageAt(pos) {
    return pos < CYCLE_BLOOM ? BUD : pos < CYCLE_FADE ? BLOOM : pos < CYCLE_SEED ? FADE : pos < CYCLE_REGROW ? SEED : REGROW;
  }
  /** In-game hours until the plant's heads open into full bloom again (0 while flowering). */
  function bloomsIn(p) {
    const th = BH.Clock.totalHours();
    if (p.growUntil > th) return p.growUntil - th;      // a planted cluster blooms as it finishes growing
    if (isFlowering(p.stage)) return 0;
    const pos = cyclePos(p, th);
    return (pos < CYCLE_BLOOM ? CYCLE_BLOOM - pos : 1 - pos + CYCLE_BLOOM) * p.cycleDays * 24;
  }
  /** Set the phase so the plant is at cycle position `pos` at in-game hour `th`. */
  function setCyclePos(p, pos, th) {
    const c = pos - th / 24 / p.cycleDays;
    p.phase = c - Math.floor(c);
  }

  /** Relative secretion by bloom stage: ramps up as flowers open, tails off when fading. */
  function stageSecretion(stage, pos) {
    if (stage === BLOOM) return (0.55 + 0.45 * smooth(CYCLE_BLOOM, CYCLE_BLOOM + 0.05, pos)) * (1 - 0.2 * smooth(0.55, CYCLE_FADE, pos));
    if (stage === FADE) return 0.32;
    return 0;
  }

  /** Continuous size through the cycle: cut back after seeding, regrowing through bud. */
  function stageGrow(stage, pos) {
    if (stage === SEED) return lerp(1, 0.84, (pos - CYCLE_SEED) / (CYCLE_REGROW - CYCLE_SEED));
    if (stage === REGROW) return lerp(0.84, 0.9, (pos - CYCLE_REGROW) / (1 - CYCLE_REGROW));
    if (stage === BUD) return lerp(0.9, 1, pos / CYCLE_BLOOM);
    return 1;
  }

  /** How open the heads want to be: species hours × daylight (diurnal species) × rain × stage. */
  function openTarget(p, hour, e) {
    const sp = p.species;
    let h = hour + p.hourJitter;
    if (h < 0) h += 24; else if (h >= 24) h -= 24;
    let target = hourWindow(sp, h);
    if (!sp.nocturnal) target *= smooth(0.06, 0.28, e.light);
    target *= 1 - sp.rainClose * smooth(0.3, 0.75, e.rain);
    return target * (p.stage === BLOOM ? 1 : p.stage === FADE ? 0.85 : 0);
  }

  /** Integrate one plant over dtH in-game hours ending at th, with conditions e. */
  function integrate(p, th, dtH, e) {
    const sp = p.species;
    const hour = th - Math.floor(th / 24) * 24;
    let pos = cyclePos(p, th), stage = stageAt(pos), grow = stageGrow(stage, pos);
    if (p.growUntil > th) {
      // freshly planted: buds swelling while the little plants grow in
      const k = 1 - (p.growUntil - th) / PLANT_GROW_HOURS;
      stage = BUD; grow = lerp(SPROUT_SCALE, 1, M.easeOut(clamp(k, 0, 1))); pos = 0;
    }
    p.stage = stage; p.grow = grow; p.z = p.baseZ * grow; p.cycle = pos;

    // ---- opening
    p.open = M.approach(p.open, openTarget(p, hour, e), sp.openRate, dtH);
    if (p.open < 0.002) p.open = 0;

    // ---- nectar: secretion follows photosynthesis, warmth, the time of day and the bloom stage
    const flowering = isFlowering(stage);
    if (flowering) {
      let dh = Math.abs(hour - sp.peakHour); if (dh > 12) dh = 24 - dh;
      const tod = 1 + sp.peakAmp * Math.exp(-(dh * dh) / 6.5) - (sp.nocturnal ? 0 : 0.12 * Math.exp(-((hour - 15.5) * (hour - 15.5)) / 4));
      const lightF = NIGHT_SECRETION + (1 - NIGHT_SECRETION) * smooth(0.05, 0.6, sp.nocturnal ? 1 - e.light * 0.5 : e.light);
      const tempF = smooth(5, 15, e.temp) * (1 - 0.6 * smooth(29, 37, e.temp));
      const rainF = 1 - smooth(0.35, 0.8, e.rain);       // heavy rain: secretion pauses
      const rate = p.nectarRegen * tod * lightF * tempF * rainF * stageSecretion(stage, pos);
      p.nectar = Math.min(p.nectarMax, p.nectar + rate * dtH);
      // rain on open heads dilutes the nectar and washes a little out
      if (e.rain > 0.05) {
        p.dilution = Math.min(1, p.dilution + e.rain * p.open * RAIN_DILUTE * dtH);
        p.nectar -= p.nectar * e.rain * e.rain * p.open * WASHOUT * dtH;
      } else if (p.dilution > 0) {
        p.dilution = Math.max(0, p.dilution - (DRY_RATE + 0.5 * e.light) * dtH);
      }
      // pollen: anthers present it mostly in the morning while the head is open
      const morning = 1 + 0.6 * Math.exp(-((hour - 8) * (hour - 8)) / 6);
      const pr = p.pollenMax * POLLEN_REGEN * (stage === BLOOM ? 1 : 0.4) * morning * (p.open > 0.2 ? 1 : 0.25) * (1 - e.rain);
      p.pollen = Math.min(p.pollenMax, p.pollen + pr * dtH - p.pollen * e.rain * p.open * 0.2 * dtH);
    } else {
      // not flowering: what is left is reabsorbed
      const k = Math.exp(-REABSORB_RATE * dtH);
      p.nectar *= k; p.pollen *= k;
      if (p.nectar < 0.01) p.nectar = 0;
      if (p.pollen < 0.01) p.pollen = 0;
      p.dilution = 0;
    }
    p.sugar = sp.sugar * (1 - DILUTE_SUGAR * p.dilution);

    // ---- sunflowers track the sun by day and swing back east at night
    if (sp.id === 'sunflower') {
      const tgt = e.sunAlt > 0.02 ? clamp(e.sunDirX * 1.1, -1, 1) : 1;
      p.facing = M.approach(p.facing, tgt, e.sunAlt > 0.02 ? 1.5 : 0.45, dtH);
    }
  }

  /** Re-quantise what the plant looks like (with hysteresis) → lookCode. */
  function updateLook(p) {
    const sp = p.species;
    let look;
    if (p.stage === REGROW) look = 0;
    else if (p.stage === BUD) look = 1;
    else if (p.stage === SEED) look = 10;
    else {
      const steps = p.stage === BLOOM ? 4 : 2;
      const v = p.open * steps;
      // keep the old step until we are well past the midpoint to the next one
      if (p.openQ > steps || Math.abs(v - p.openQ) > 0.62) p.openQ = Math.round(v);
      p.openQ = clamp(p.openQ, 0, steps);
      look = (p.stage === BLOOM ? 2 : 7) + p.openQ;
    }
    if (sp.showsPollen && p.stage === BLOOM && p.open > 0.4) {
      const f = p.pollen / p.pollenMax;
      if (f < PALE_ON) p.pale = 1; else if (f > PALE_OFF) p.pale = 0;
    } else p.pale = 0;
    let facing = 0;
    if (sp.id === 'sunflower') {
      const v = (p.facing + 1) * 3;
      if (Math.abs(v - p.facingQ) > 0.62) p.facingQ = clamp(Math.round(v), 0, 6);
      facing = p.facingQ;
    }
    const code = look | (p.pale << 4) | (facing << 5);
    if (p.strip && (code !== p.lookCode || Math.abs(p.grow - p.stripGrow) > STRIP_GROW_EPS)) p.strip.dirty = true;
    p.lookCode = code;
    p.stageName = STAGE_NAMES[p.stage];
  }

  /** Bring a plant up to `th`, sub-stepping long gaps (clock jumps) with estimated conditions.
   *  `estimate`: the live Env is stale (it has not caught up with a jump yet), so don't use it. */
  function advance(p, th, estimate) {
    const dtH = th - p.lastH;
    if (dtH <= 0) return;
    if (dtH > CATCHUP_STEP_H || estimate) {
      const n = Math.ceil(dtH / CATCHUP_STEP_H), step = dtH / n;
      for (let i = 1; i <= n; i++) {
        const t = p.lastH + step * i, hour = t - Math.floor(t / 24) * 24;
        estEnv.light = estLight(hour); estEnv.temp = estTemp(hour);
        estEnv.sunAlt = estEnv.light > 0.05 ? 0.3 : -0.2; estEnv.sunDirX = clamp((13 - hour) / 7, -1, 1);
        integrate(p, t, step, estEnv);
      }
    } else integrate(p, th, dtH, env);
    p.lastH = th;
    updateLook(p);
  }
  const estEnv = { light: 1, temp: 18, rain: 0, sunAlt: 0.5, sunDirX: 0 };   // skipped hours: assume dry

  function readEnv() {
    const E = BH.Env;
    if (!E) { env.light = estLight(sim.hour); env.temp = estTemp(sim.hour); env.rain = 0; env.sunAlt = env.light > 0.05 ? 0.4 : -0.2; env.sunDirX = clamp((13 - sim.hour) / 7, -1, 1); return; }
    env.light = E.light; env.temp = E.temperature; env.rain = E.rain || 0;
    env.sunAlt = E.sun ? E.sun.altitude : 0.4; env.sunDirX = E.sun ? E.sun.dirX : 0;
  }

  // ======================================================================
  // Patches & stats
  // ======================================================================
  function makePatch(id, name, x, y, r, bed) {
    const p = { id, name, x, y, r, bed: bed || null, flowers: [], nectar: 0, capacity: 0, fraction: 0, open: 0, blooming: 0, speciesId: null, color: '#f4a72b', planted: !bed, nectarScale: 1, pollenScale: 1, hiveW: 0,
      minX: x, maxX: x, minY: y, maxY: y, maxZ: 0, strips: null, shadow: null, growing: false, growSpecies: null, inBloom: false, highToday: 0, depletedDay: 0, phase0: 0, labelPct: -1, pctText: '', nameW: 0, labelW: 0 };
    patches.push(p);
    return p;
  }
  function addToPatch(patch, f) {
    patch.flowers.push(f);
    if (patch.flowers.length === 1) { patch.minX = patch.maxX = f.x; patch.minY = patch.maxY = f.y; }
    const hw = f.w * 0.6;
    if (f.x - hw < patch.minX) patch.minX = f.x - hw;
    if (f.x + hw > patch.maxX) patch.maxX = f.x + hw;
    if (f.y < patch.minY) patch.minY = f.y;
    if (f.y + 3 > patch.maxY) patch.maxY = f.y + 3;
    if (f.baseZ * 1.4 > patch.maxZ) patch.maxZ = f.baseZ * 1.4;
  }
  /** Dominant species and its colour (for labels / UI). */
  function patchSpecies(patch) {
    const counts = Object.create(null);
    let best = null, bc = 0;
    for (const f of patch.flowers) { const n = (counts[f.species.id] = (counts[f.species.id] || 0) + 1); if (n > bc) { bc = n; best = f.species.id; } }
    patch.speciesId = best;
    patch.color = best ? species[best].color : '#f4a72b';
  }

  /** ~2 Hz: patch totals, the cached stats object, bloom-wave and depletion notices. */
  function refreshPatches() {
    let total = 0, open = 0, nectar = 0, cap = 0, blooming = 0, budding = 0, seeding = 0, regrowing = 0, pollen = 0;
    let nearN = 0, nearC = 0;
    const counts = {};
    for (const sp of speciesList) counts[sp.id] = 0;
    const H = BH.Hive && Number.isFinite(BH.Hive.x) ? BH.Hive : BH.layout && BH.layout.hive;
    for (const pt of patches) {
      let pn = 0, pc = 0, po = 0, pb = 0;
      const fl = pt.flowers;
      for (let i = 0; i < fl.length; i++) {
        const f = fl[i];
        counts[f.species.id]++;
        if (f.open >= OPEN_THRESHOLD) po++;
        if (isFlowering(f.stage)) { pb++; pn += f.nectar; pc += f.nectarMax; pollen += f.pollen; }
        else if (f.stage === BUD) budding++;
        else if (f.stage === SEED) seeding++;
        else regrowing++;
      }
      pt.nectar = pn; pt.capacity = pc; pt.fraction = pc > 0 ? pn / pc : 0; pt.open = po; pt.blooming = pb;
      total += fl.length; open += po; nectar += pn; cap += pc; blooming += pb;
      // the beds the bees actually work: weight by closeness to the hive (big beds count from nearer their edge)
      pt.hiveW = H ? 1 - smooth(NEAR_HIVE[0], NEAR_HIVE[1], Math.hypot(pt.x - H.x, pt.y - H.y) - pt.r * 0.5) : 0;
      nearN += pn * pt.hiveW; nearC += pc * pt.hiveW;
      patchNotices(pt);
    }
    statsCache = { total, open, nectar, capacity: cap, fraction: cap > 0 ? nectar / cap : 0, species: counts,
      nearNectar: nearN, nearCapacity: nearC, nearFraction: nearC > 0 ? nearN / nearC : 0,
      blooming, budding, seeding, regrowing, pollen, patches: patches.length, planted: plantedCount, harvestedToday, pollenToday };
  }

  /** A patch's name mid-sentence: "the lavender bed", "your tulip patch". */
  const theName = (pt) => (pt.planted ? pt.name : 'the ' + pt.name.toLowerCase());
  const capFirst = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
  /** "1 tulip", "8 tulips", "9 clover plants". */
  function countText(sp, n) { n = Math.round(n); return n + ' ' + (n === 1 ? sp.singular : sp.plural); }

  const noticeAt = new Map();       // notice text → in-game hour it was last emitted
  function notice(kind, pt, text) {
    const last = noticeAt.get(text);
    if (last !== undefined && lastTh - last < NOTICE_REPEAT_H) return;
    noticeAt.set(text, lastTh);
    BH.events.emit('milestone', { kind, value: pt.id, text });
  }

  /** Storytelling for the event log: a bed bursting into bloom or going to seed, or
   *  drained by the colony (only if it was well stocked earlier that day). */
  function patchNotices(pt) {
    const n = pt.flowers.length;
    if (!n) return;
    if (pt.fraction > pt.highToday) pt.highToday = pt.fraction;
    if (pt.growing) {
      let grown = true;
      for (let i = 0; i < n; i++) if (pt.flowers[i].growUntil > lastTh) { grown = false; break; }
      if (grown) {
        pt.growing = false;
        pt.inBloom = true;
        const sp = pt.growSpecies || pt.flowers[0].species;
        const where = pt.planted ? '' : ' in ' + theName(pt);
        notice('planted-bloom', pt, sp.mass ? 'The ' + sp.name.toLowerCase() + ' you planted' + where + ' is in bloom'
          : 'The ' + sp.plural + ' you planted' + where + ' are in bloom');
      }
      return;
    }
    const big = n >= NOTICE_MIN_PLANTS && sim.time > NOTICE_QUIET_S;
    const frac = pt.blooming / n;
    if (!pt.inBloom && frac > 0.62) {
      pt.inBloom = true;
      if (big && !pt.planted) notice('bloom', pt, capFirst(theName(pt)) + ' is in full bloom');
    } else if (pt.inBloom && frac < 0.3) {
      pt.inBloom = false;
      if (big && !pt.planted) notice('seed', pt, capFirst(theName(pt)) + ' is going to seed');
    }
    // drained during the foraging day (not merely closed for the night, nor freshly planted)
    if (big && pt.capacity > 0 && pt.fraction < DRAINED && pt.highToday > 0.5 && env.light > 0.4 && pt.depletedDay !== sim.day) {
      pt.depletedDay = sim.day;
      notice('depleted', pt, 'The bees have drained ' + theName(pt) + ' — foragers range further');
    }
  }

  // ======================================================================
  // Populating beds
  // ======================================================================
  function canPlantHere(x, y) {
    if (x < 6 || y < 6 || x > BH.WORLD_W - 6 || y > BH.WORLD_H - 6) return false;
    const W = BH.World;
    return !(W && typeof W.canPlant === 'function') || W.canPlant(x, y);
  }
  /** Enough room for a clump of `sp` at (x, y)? (k scales the spacing) */
  function roomFor(x, y, sp, k) {
    scratch.length = 0;
    hash.query(x, y, 24, scratch);
    for (let i = 0; i < scratch.length; i++) {
      const o = scratch[i];
      const d = (o.species.footprint + sp.footprint) * 0.5 * SPACING_K * k;
      if (M.dist2(x, y, o.x, o.y) < d * d) return false;
    }
    return true;
  }
  /** How roomy (x, y) is for a companion of `sp`: nearest neighbour distance over the
   *  allowed spacing (≥ 1 fits; bigger is roomier). Same-species neighbours may crowd closer.
   *  `reuse`: scratch already holds the neighbours (neighbourSpecies just queried a wider radius). */
  function roomScore(x, y, sp, reuse) {
    if (!reuse) { scratch.length = 0; hash.query(x, y, 24, scratch); }
    let best = Infinity;
    for (let i = 0; i < scratch.length; i++) {
      const o = scratch[i];
      const d = (o.species.footprint + sp.footprint) * 0.5 * SPACING_K * (o.species === sp ? COMPANION_K_SAME : COMPANION_K_OTHER);
      const s = Math.sqrt(M.dist2(x, y, o.x, o.y)) / d;
      if (s < best) best = s;
    }
    scratch.length = 0;
    return best;
  }
  /** Species of the plant nearest to (x, y) in this patch, so fill-ins extend the drifts.
   *  Leaves the neighbours in scratch for roomScore(…, true). */
  function neighbourSpecies(x, y, patch) {
    scratch.length = 0;
    hash.query(x, y, 40, scratch);
    let best = null, bd = Infinity;
    for (let i = 0; i < scratch.length; i++) {
      const o = scratch[i];
      if (o.patch !== patch) continue;
      const d = M.dist2(x, y, o.x, o.y);
      if (d < bd) { bd = d; best = o.species; }
    }
    return best;
  }
  /** Rows grow hedges, cultivated (soil) beds grow full garden clumps, the wild stay airy. */
  const bedForm = (bed) => (bed.style === 'rows' ? FORM_HEDGE : bed.soil ? FORM_GARDEN : FORM_WILD);
  function addPlant(x, y, sp, patch, rng, th, form) {
    const f = new Plant(x, y, sp, patch, rng, th, form);
    list.push(f); hash.insert(f); addToPatch(patch, f);
    return f;
  }

  /** Drift seeds: neighbouring plants share a species, giving natural drifts and clumps.
   *  Seeds get species in proportion to the bed's weights (largest remainder), so a
   *  "Lavender bed" really is mostly lavender even with only a handful of drifts. */
  function makeDrifts(bed, rng, n) {
    const k = Math.max(3, Math.round(n / 7));
    const ids = Object.keys(bed.species).filter((id) => species[id]);
    if (!ids.length) ids.push('daisy');
    let total = 0;
    for (const id of ids) total += bed.species[id] || 1;
    const quota = ids.map((id) => ({ id, q: (k * (bed.species[id] || 1)) / total }));
    const picks = [];
    for (const e of quota) for (let i = 1; i <= e.q; i++) picks.push(e.id);
    quota.sort((a, b) => (b.q % 1) - (a.q % 1));
    for (let i = 0; picks.length < k; i++) picks.push(quota[i % quota.length].id);
    rng.shuffle(picks);
    const seeds = [];
    for (const id of picks) { const p = G.randomPointInShape(bed.shape, rng); seeds.push({ x: p.x, y: p.y, sp: species[id] }); }
    return seeds;
  }
  function driftSpecies(seeds, x, y, bed, rng) {
    if (rng() < 0.14) return species[rng.weighted(bed.species)] || species.daisy;
    let best = seeds[0], bd = Infinity;
    for (const s of seeds) { const d = M.dist2(x, y, s.x, s.y); if (d < bd) { bd = d; best = s; } }
    return best.sp;
  }

  function populateBed(bed, patch, rng, th) {
    const area = G.shapeArea(bed.shape);
    let n = Math.round((area / 1000) * bed.density * (bed.soil ? DENSITY_SOIL : DENSITY_SCALE));
    if (bed.style === 'border') n = Math.max(BORDER_MIN, n);
    const b = G.shapeBounds(bed.shape);
    const pick = () => species[rng.weighted(bed.species)] || species.daisy;
    if (bed.style === 'rows' || bed.style === 'border') {
      // formal planting: rows along the bed's long axis, evenly spaced and slightly staggered
      const horizontal = b.w >= b.h;
      const short = horizontal ? b.h : b.w;
      const rows = bed.style === 'border' ? (short > 28 ? 2 : 1) : Math.max(1, Math.round(short / 22));
      const perRow = Math.max(1, Math.round(n / rows));
      for (let r = 0; r < rows; r++) {
        const v = (r + 0.5) / rows;
        for (let i = 0; i < perRow; i++) {
          const u = (i + 0.5 + (r % 2) * 0.25) / perRow;
          let x = horizontal ? b.x + u * b.w : b.x + v * b.w, y = horizontal ? b.y + v * b.h : b.y + u * b.h;
          x += rng.range(-1.5, 1.5); y += rng.range(-1, 1);
          if (!G.shapeContains(bed.shape, x, y) || !canPlantHere(x, y)) continue;
          const sp = pick();
          if (!roomFor(x, y, sp, 0.7)) continue;
          addPlant(x, y, sp, patch, rng, th, bedForm(bed));
        }
      }
      return;
    }
    // natural planting: dart throwing with spacing; drifts make species clump, and
    // meadows ('drift') leave grassy gaps where low-frequency noise says so
    const seeds = makeDrifts(bed, rng, n);
    let placed = 0;
    const noiseOff = rng() * 1000;
    for (let tries = 0; placed < n && tries < n * PLACE_TRIES; tries++) {
      const p = G.randomPointInShape(bed.shape, rng);
      if (bed.style === 'drift') {
        const v = BH.noise(p.x / 95 + noiseOff, p.y / 95);
        if (rng() > smooth(-0.45, 0.35, v)) continue;
      }
      const sp = bed.style === 'scatter' ? pick() : driftSpecies(seeds, p.x, p.y, bed, rng);
      if (!canPlantHere(p.x, p.y) || !roomFor(p.x, p.y, sp, bed.style === 'scatter' ? 1.1 : 1)) continue;
      addPlant(p.x, p.y, sp, patch, rng, th, bedForm(bed));
      placed++;
    }
  }

  /** Fill a bed in with companions (after every bed has its anchors, so the anchors
   *  never see another bed's companions). Cultivated beds and borders are filled
   *  evenly (best of several candidates: the roomiest spot wins), meadows grow
   *  little drifts round some of their plants, leaving grassy gaps elsewhere. */
  function densify(bed, patch, rng, th) {
    const anchors = patch.flowers.length;
    const want = Math.round(anchors * ((LUSH[bed.style] || 1) - 1));
    if (!anchors || want <= 0) return;
    let added = 0;
    if (bed.style === 'drift' || bed.style === 'scatter') {
      const hearts = rng.shuffle(patch.flowers.slice());
      for (let h = 0; h < hearts.length && added < want; h++) {
        const a = hearts[h], sp = a.species;
        const n = rng.int(CLUMP[0], CLUMP[1]);
        for (let j = 0, got = 0; got < n && added < want && j < n * 5; j++) {
          const ang = rng.angle(), d = sp.footprint * (0.5 + 0.55 * Math.sqrt(rng()));
          const x = a.x + Math.cos(ang) * d, y = a.y + Math.sin(ang) * d * 0.75;
          if (!G.shapeContains(bed.shape, x, y) || roomScore(x, y, sp) < 1 || !canPlantHere(x, y)) continue;
          addPlant(x, y, sp, patch, rng, th, bedForm(bed)).companion = true;
          got++; added++;
        }
      }
      return;
    }
    // plants stand up from their base, so the front rim would show bare soil: let the
    // fill-ins spill a little over the front edging (overflowing, cottage-garden style)
    const sh = bed.shape, area = sh.type === 'ellipse' ? { type: 'ellipse', x: sh.x, y: sh.y + sh.ry * 0.05, rx: sh.rx * 1.02, ry: sh.ry * 1.08 }
      : sh.type === 'rect' ? { type: 'rect', x: sh.x, y: sh.y, w: sh.w, h: sh.h + FRONT_SPILL } : sh;
    for (let misses = 0; added < want && misses < 12;) {
      // score every candidate (cheap hash look-ups), then ask the world, roomiest first
      let nc = 0;
      for (let j = 0; j < BEST_OF; j++) {
        const p = G.randomPointInShape(area, rng);
        const near = neighbourSpecies(p.x, p.y, patch);
        const sp = (rng() < 0.08 ? species[rng.weighted(bed.species)] : null) || near || species.daisy;
        const s = roomScore(p.x, p.y, sp, true);
        if (s < 1) continue;
        const c = cand[nc++]; c.x = p.x; c.y = p.y; c.sp = sp; c.s = s;
      }
      let pick = null;
      while (!pick) {
        let bi = -1;
        for (let j = 0; j < nc; j++) if (cand[j].s > 0 && (bi < 0 || cand[j].s > cand[bi].s)) bi = j;
        if (bi < 0) break;
        if (canPlantHere(cand[bi].x, cand[bi].y)) pick = cand[bi]; else cand[bi].s = 0;
      }
      if (!pick) { misses++; continue; }
      addPlant(pick.x, pick.y, pick.sp, patch, rng, th, bedForm(bed)).companion = true;
      added++;
    }
  }
  const cand = [];
  for (let i = 0; i < BEST_OF; i++) cand.push({ x: 0, y: 0, sp: null, s: 0 });

  /** Share the bed's original nectar and pollen budget (what its anchors carried)
   *  equally among all its plants, so a fuller bed doesn't feed the colony more. */
  function shareBudget(patch) {
    let nA = 0, nAll = 0, pA = 0, pAll = 0;
    for (const f of patch.flowers) {
      nAll += f.nectarMax; pAll += f.pollenMax;
      if (!f.companion) { nA += f.nectarMax; pA += f.pollenMax; }
    }
    const kn = nAll > 0 ? nA / nAll : 1, kp = pAll > 0 ? pA / pAll : 1;
    patch.nectarScale = kn; patch.pollenScale = kp;
    if (kn === 1 && kp === 1) return;
    for (const f of patch.flowers) scaleBudget(f, kn, kp);
  }
  function scaleBudget(f, kn, kp) {
    f.nectarScale = kn;
    f.nectarMax *= kn; f.nectarRegen *= kn; f.pollenMax *= kp;
  }

  /** Initial bloom phases: the cultivated beds open the story in prime bloom; the wild
   *  patches mostly too, but a few are still budding or already past their best. The hive
   *  ring beds take turns instead (RING_*). Companions draw their jitter from their own
   *  stream (rngC); the ring beds draw exactly as many numbers as before, so every other
   *  bed keeps its phases. */
  function seedPhases(rng, rngC, th) {
    for (const pt of patches) {
      const u = rng();
      pt.phase0 = pt.bed && pt.bed.soil ? rng.range(0.15, 0.4)
        : u < 0.7 ? rng.range(0.14, 0.55) : u < 0.85 ? rng.range(0.0, 0.07) : rng.range(0.6, 0.7);
      const ring = pt.planted ? -1 : RING_BEDS.indexOf(pt.id);
      if (ring >= 0) { seedRingPhases(pt, ring, rng, rngC, th); continue; }
      for (const f of pt.flowers) setCyclePos(f, pt.phase0 + (f.companion ? rngC : rng).range(-PHASE_JITTER, PHASE_JITTER), th);
    }
  }
  /** A hive ring bed: the shared cycle, its turn in the round, and its stragglers. */
  function seedRingPhases(pt, ring, rng, rngC, th) {
    pt.phase0 = RING_PHASE[ring];
    const fl = pt.flowers, n = fl.length;
    // stragglers: an exact share, picked by a hash of the position (no random stream is touched)
    const rank = fl.map((f) => M.hash2(Math.round(f.x * 8), Math.round(f.y * 8))).sort((a, b) => a - b);
    const cut = n ? rank[Math.min(n - 1, Math.round(n * RING_STRAGGLERS))] : 0;
    for (const f of fl) {
      f.cycleDays = RING_CYCLE_DAYS;
      const late = M.hash2(Math.round(f.x * 8), Math.round(f.y * 8)) < cut ? 0.5 : 0;
      setCyclePos(f, pt.phase0 + late + (f.companion ? rngC : rng).range(-PHASE_JITTER, PHASE_JITTER) * (RING_JITTER / PHASE_JITTER), th);
    }
  }

  // ======================================================================
  // Sway (per frame, cheap; also exposes swayX for the bees)
  // ======================================================================
  let swayLean = 0, swayAmp = 0, swayDirX = 1, swayDirY = 0, droopNow = 0;
  function prepareSway() {
    const W = BH.Env && BH.Env.wind;
    const s = W ? W.strength : 0.2, g = W ? W.gust : 0;
    const wx = W ? W.x : 4, wy = W ? W.y : 1, wl = Math.hypot(wx, wy) || 1;
    swayDirX = wx / wl; swayDirY = wy / wl;
    swayLean = swayDirX * LEAN_WIND * smooth(0.05, 0.8, s);
    swayAmp = SWAY_BASE + SWAY_WIND * s + SWAY_GUST * g;
    droopNow = RAIN_DROOP * smooth(0.3, 0.9, BH.Env ? BH.Env.rain || 0 : 0);
  }
  function computeSway(p, t) {
    const sp = p.species;
    // waves travel downwind: phase advances along the wind direction
    const ph = (p.x * swayDirX + p.y * swayDirY) * SWAY_WAVE;
    const k = sp.flex * (swayLean + swayAmp * (Math.sin(t * p.swayFreq - ph + p.swayPhase) * 0.75 + Math.sin(t * p.swayFreq * 2.3 - ph * 1.7) * 0.25));
    p.sway = k;
    p.swayX = k * p.z;
    p.dip = headDip(p);
  }
  /** Spring-damped dip of the head while a bee sits on it, with a wobble when it leaves. */
  function headDip(p) {
    const since = sim.time - p.lastVisit;
    if (since > 3) return 0;
    const amp = DIP_MAX * (0.4 + 0.6 * p.species.flex);
    if (since < 0.25) { const ts = sim.time - p.visitStart; return amp * (1 - Math.exp(-7 * ts) * Math.cos(13 * ts)); }
    const tr = since - 0.25;
    return amp * Math.exp(-4 * tr) * Math.cos(11 * tr);
  }

  // ======================================================================
  // Far view: plants pre-composited into cached per-patch depth strips
  // ======================================================================
  /* Zoomed out, ~900 individual blits dominate the frame while sway and bee
   * dips are sub-pixel. So each patch is cut into strips STRIP_H deep (by base
   * y); a strip composites its plants back to front into one canvas and is
   * itself a drawable at its front edge, so depth sorting against trees, houses
   * and villagers stays right to within one strip. A strip re-composites only
   * when one of its plants changes look (opening, bloom stage, pollen, sunflower
   * facing) or size, rain droop changes, or the zoom bucket changes — within a
   * per-frame budget; stale strips keep showing meanwhile. */
  function Strip(patch, y0) {
    this.kind = 'flower-strip';
    this.patch = patch;
    this.y = y0;                      // depth: the front-most plant base in the strip
    this.y0 = y0;
    this.plants = [];
    this.x0 = Infinity; this.x1 = -Infinity; this.top = Infinity; this.bottom = -Infinity;
    this.canvas = null; this.ctx = null; this.cw = 0; this.ch = 0; this.w = 0; this.h = 0;
    this.bucket = 0; this.droop = -1; this.dirty = true; this.renderedAt = -1e9;
  }
  Strip.prototype.draw = function (ctx) {
    if (this.canvas) ctx.drawImage(this.canvas, 0, 0, this.cw, this.ch, this.x0, this.top, this.w, this.h);
  };
  const byBaseY = (a, b) => a.y - b.y;

  function buildStrips(pt) {
    const fl = pt.flowers.slice().sort(byBaseY);
    const strips = [];
    let s = null;
    for (const f of fl) {
      if (!s || f.y >= s.y0 + STRIP_H) { s = new Strip(pt, f.y); strips.push(s); }
      s.plants.push(f);
      f.strip = s; f.stripGrow = f.grow;
      const st = f.st, k = f.scale;
      if (f.x + st.minX * k < s.x0) s.x0 = f.x + st.minX * k;
      if (f.x + st.maxX * k > s.x1) s.x1 = f.x + st.maxX * k;
      if (f.y + st.minY * k < s.top) s.top = f.y + st.minY * k;
      if (f.y + st.maxY * k > s.bottom) s.bottom = f.y + st.maxY * k;
      if (f.y > s.y) s.y = f.y;
    }
    for (const q of strips) { q.x0 -= 1; q.x1 += 1; q.top -= 1; q.bottom += 1; }
    pt.strips = strips;
  }

  function renderStrip(s, droopQ) {
    const res = Math.min(STRIP_MAX_RES, frameBucket);
    const cw = Math.ceil((s.x1 - s.x0) * res), ch = Math.ceil((s.bottom - s.top) * res);
    if (!s.canvas || s.canvas.width < cw || s.canvas.height < ch) {
      s.canvas = BH.makeCanvas(Math.max(cw, s.canvas ? s.canvas.width : 0), Math.max(ch, s.canvas ? s.canvas.height : 0));
      s.ctx = s.canvas.getContext('2d');
    }
    const c = s.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, Math.max(cw, s.cw), Math.max(ch, s.ch));
    let complete = true;
    const pl = s.plants;
    for (let i = 0; i < pl.length; i++) {
      const f = pl[i];
      const code = f.lookCode | frameBucketBits;
      if (code !== f.sprCode) refreshSprite(f, code);
      if (code !== f.sprCode) complete = false;   // sprite budget ran out: try again next frame
      const spr = f.spr;
      f.stripGrow = f.grow;
      if (!spr) continue;
      const k = f.scale * f.grow * res;
      c.setTransform(k, 0, 0, k * (1 - droopQ * f.species.flex), (f.x - s.x0) * res, (f.y - s.top) * res);
      c.drawImage(spr.canvas, spr.lx, spr.ly, spr.lw, spr.lh);
    }
    s.cw = cw; s.ch = ch; s.w = cw / res; s.h = ch / res;
    s.bucket = frameBucket; s.droop = droopQ; s.dirty = !complete;
  }

  // ======================================================================
  // Falling petals (ambient, cosmetic)
  // ======================================================================
  const petals = [];
  /** A petal on the breeze: falls at vz (u/s) while fluttering (flip) and spinning, then fades on the ground. */
  function Petal() { this.kind = 'petal'; this.active = false; this.x = 0; this.y = 0; this.z = 0; this.vz = 0; this.rot = 0; this.spin = 0; this.size = 1; this.color = '#fff'; this.life = 0; this.flip = 0; }
  Petal.prototype.draw = function (ctx) {
    const a = this.life < 1 ? this.life : 1;
    ctx.globalAlpha = a;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.ellipse(this.x, this.y - this.z, this.size, Math.max(0.15, this.size * 0.55 * Math.abs(Math.cos(this.flip))), this.rot, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  for (let i = 0; i < PETAL_MAX; i++) petals.push(new Petal());
  let petalsActive = 0;

  function spawnPetal(f) {
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      if (p.active) continue;
      p.active = true; petalsActive++;
      p.x = f.x + f.swayX + (Math.random() - 0.5) * 3; p.y = f.y + Math.random() * 2; p.z = f.z;
      p.vz = -(2 + Math.random() * 2);
      p.rot = Math.random() * TAU; p.spin = (Math.random() - 0.5) * 5; p.flip = Math.random() * TAU;
      p.size = f.species.art.headR * (0.22 + Math.random() * 0.14);
      p.color = f.stage === FADE ? mix(f.st.pal.petal, f.st.pal.fade, 0.5) : f.st.pal.petal;
      p.life = 5 + Math.random() * 3;
      return;
    }
  }
  function animatePetals(view, out) {
    const dt = view.dtAnim;
    const W = BH.Env && BH.Env.wind;
    const wx = W ? W.x : 3, wy = W ? W.y : 1;
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      if (!p.active) continue;
      if (dt > 0) {
        p.life -= dt;
        if (p.life <= 0) { p.active = false; petalsActive--; continue; }
        if (p.z > 0) {
          p.flip += dt * 6; p.rot += p.spin * dt;
          p.x += (wx * 0.55 + Math.sin(p.flip * 0.7) * 3) * dt;
          p.y += wy * 0.4 * dt;
          p.z = Math.max(0, p.z + (p.vz + Math.sin(p.flip) * 1.2) * dt);
        } else if (p.life > 1.5) p.life = 1.5;   // landed: fade away on the ground
      }
      if (view.inView(p.x, p.y, 20)) out.push(p);
    }
  }

  // ======================================================================
  // Cast shadows: cached per patch at low resolution
  // ======================================================================
  /* One path of ellipses per patch (nonzero fill: overlapping shadows don't
   * double-darken), rendered into a small canvas at ~0.35–1.5 px per world unit
   * so bilinear upscaling gives soft edges for free. A patch re-renders when the
   * sun's shadow vector has moved, its plants changed, or every few sim seconds
   * (slow regrowth), within a per-frame time budget. */
  function shadowRes(scale) {
    const want = scale * 0.5;
    let r = SHADOW_RES[0];
    for (let i = 0; i < SHADOW_RES.length; i++) if (SHADOW_RES[i] <= want) r = SHADOW_RES[i];
    return r;
  }
  function renderPatchShadow(pt, sx, sy, res) {
    const fl = pt.flowers;
    const hz = (pt.maxZ / 1.4) * SHADOW_HEIGHT;
    const dx = sx * hz, dy = sy * hz;
    const x0 = Math.min(pt.minX, pt.minX + dx) - 14, x1 = Math.max(pt.maxX, pt.maxX + dx) + 14;
    const y0 = Math.min(pt.minY, pt.minY + dy) - 10, y1 = Math.max(pt.maxY, pt.maxY + dy) + 10;
    const cw = Math.ceil((x1 - x0) * res), ch = Math.ceil((y1 - y0) * res);
    let sh = pt.shadow;
    if (!sh) sh = pt.shadow = { canvas: null, ctx: null, x0: 0, y0: 0, w: 0, h: 0, cw: 0, ch: 0, res: 0, sx: 0, sy: 0, n: 0, until: 0, renderedAt: -1e9 };
    if (!sh.canvas || sh.canvas.width < cw || sh.canvas.height < ch) {
      sh.canvas = BH.makeCanvas(Math.max(cw, sh.canvas ? sh.canvas.width : 0), Math.max(ch, sh.canvas ? sh.canvas.height : 0));
      sh.ctx = sh.canvas.getContext('2d');
    }
    const c = sh.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, Math.max(cw, sh.cw), Math.max(ch, sh.ch));
    c.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
    const len = Math.hypot(sx, sy), ang = Math.atan2(sy, sx), ca = Math.cos(ang), sa = Math.sin(ang);
    // penumbra (half strength), then the core
    for (let pass = 0; pass < 2; pass++) {
      const pad = pass === 0 ? 1.8 : 0;
      c.beginPath();
      for (let i = 0; i < fl.length; i++) {
        const f = fl[i];
        const L = f.z * SHADOW_HEIGHT * len * 0.5;
        const rx = L + f.w * 0.3 * f.grow + pad, ry = f.w * 0.22 * f.grow + pad * 0.6;
        const cx = f.x + ca * L, cy = f.y + sa * L;
        c.moveTo(cx + ca * rx, cy + sa * rx);
        c.ellipse(cx, cy, rx, ry, ang, 0, TAU);
      }
      c.fillStyle = pass === 0 ? 'rgba(' + SHADOW_RGB + ',0.5)' : 'rgb(' + SHADOW_RGB + ')';
      c.fill();
    }
    sh.x0 = x0; sh.y0 = y0; sh.w = cw / res; sh.h = ch / res; sh.cw = cw; sh.ch = ch;
    sh.res = res; sh.sx = sx; sh.sy = sy; sh.n = fl.length;
    sh.until = sim.time + SHADOW_REFRESH_S * (0.8 + 0.4 * Math.random());
  }

  // ======================================================================
  // Overlay: nectar availability map
  // ======================================================================
  let glowSprite = null;
  function getGlow() {
    if (glowSprite) return glowSprite;
    const S = 64, c = BH.makeCanvas(S, S), g = c.getContext('2d');
    const grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    grad.addColorStop(0, 'rgba(255,212,92,1)');
    grad.addColorStop(0.35, 'rgba(250,180,52,0.72)');
    grad.addColorStop(0.7, 'rgba(236,146,30,0.24)');
    grad.addColorStop(1, 'rgba(232,140,24,0)');
    g.fillStyle = grad; g.fillRect(0, 0, S, S);
    glowSprite = c;
    return c;
  }
  // zoomed out, plants are pooled into grid cells so the map draws a few hundred glows
  const GRID_W = Math.ceil(BH.WORLD_W / HALO_CELL), GRID_H = Math.ceil(BH.WORLD_H / HALO_CELL);
  const cellNectar = new Float32Array(GRID_W * GRID_H), cellCap = new Float32Array(GRID_W * GRID_H);
  const cellOpen = new Float32Array(GRID_W * GRID_H), cellX = new Float32Array(GRID_W * GRID_H), cellY = new Float32Array(GRID_W * GRID_H);
  const cellList = new Int32Array(GRID_W * GRID_H);
  const labelRects = [];
  for (let i = 0; i < 64; i++) labelRects.push({ x0: 0, y0: 0, x1: 0, y1: 0 });
  const labelOrder = [];

  /* Honey glows sized and brightened by how full each plant (or grid cell) is,
   * dimmer while the heads are closed; drained plants get small violet rings.
   * Glows light the garden up (and glow at night) while the plants underneath
   * stay visible, and dense beds saturate to warm gold rather than white.
   * Nectar levels change over minutes, so the glows are cached: they are drawn
   * into a half-resolution layer covering the view plus a margin, refreshed a few
   * times a second while time runs (or when the view leaves the layer or the zoom
   * drifts), and the frame gets ONE 'screen' blit of it. The drained rings stay
   * crisp: their positions are cached and stroked per frame. */
  const ov = { canvas: null, ctx: null, x0: 0, y0: 0, x1: 0, y1: 0, cw: 0, ch: 0, zoom: 0, dpr: 0, pooled: false, at: -1e9, simT: -1,
    bx0: 0, by0: 0, bx1: 0, by1: 0,           // world bounds of what the layer holds
    used: 0,                                  // real time the overlay was last drawn
    rings: new Float32Array(3 * 256), nRings: 0 };

  function drawNectarOverlay(ctx, view, opts) {
    const z = view.zoom, pooled = z < HALO_PLANT_ZOOM;
    ov.used = view.realTime;
    const due = view.realTime - ov.at >= OVERLAY_REFRESH_S;
    const stale = !ov.canvas || pooled !== ov.pooled || view.dpr !== ov.dpr || z > ov.zoom * OVERLAY_REZOOM || z < ov.zoom / OVERLAY_REZOOM ||
      view.left < ov.x0 || view.right > ov.x1 || view.top < ov.y0 || view.bottom > ov.y1 ||
      (due && (sim.time !== ov.simT || z !== ov.zoom));      // nectar moved on, or the zoom settled elsewhere
    if (stale) renderOverlay(view, pooled);
    ctx.save();
    // blit only where the layer has glows and the view can see them (the blend costs per pixel)
    const bx0 = Math.max(ov.bx0, view.left), by0 = Math.max(ov.by0, view.top), bx1 = Math.min(ov.bx1, view.right), by1 = Math.min(ov.by1, view.bottom);
    if (bx1 > bx0 && by1 > by0) {
      const res = ov.cw / (ov.x1 - ov.x0);              // layer px per world unit
      const sx = Math.max(0, Math.floor((bx0 - ov.x0) * res)), sy = Math.max(0, Math.floor((by0 - ov.y0) * res));
      const sw = Math.min(ov.cw, Math.ceil((bx1 - ov.x0) * res)) - sx, sh = Math.min(ov.ch, Math.ceil((by1 - ov.y0) * res)) - sy;
      ctx.globalCompositeOperation = 'screen';
      if (sw > 0 && sh > 0) {
        if (z === ov.zoom) {
          // same zoom: a whole-pixel blit in device space, no filtering (the soft glows may sit
          // up to half a pixel off while the camera pans, and 2×2 blocks of a glow at least
          // 20 px wide are invisible, so nobody can tell; resampling would cost ~4× more)
          const k = Math.round(view.scale / res);
          ctx.imageSmoothingEnabled = false;
          const ex = view.dpr * (view.w / 2 - view.cx * z), ey = view.dpr * (view.h / 2 - view.cy * z);   // the world transform's offsets
          const dx = Math.round(view.scale * ov.x0 + ex), dy = Math.round(view.scale * ov.y0 + ey);
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.drawImage(ov.canvas, sx, sy, sw, sh, dx + sx * k, dy + sy * k, sw * k, sh * k);
          ctx.setTransform(view.scale, 0, 0, view.scale, ex, ey);
        } else ctx.drawImage(ov.canvas, sx, sy, sw, sh, ov.x0 + sx / res, ov.y0 + sy / res, sw / res, sh / res);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    if (ov.nRings) {
      const R = ov.rings;
      ctx.beginPath();
      for (let i = 0, n = ov.nRings * 3; i < n; i += 3) { ctx.moveTo(R[i] + R[i + 2], R[i + 1]); ctx.arc(R[i], R[i + 1], R[i + 2], 0, TAU); }
      ctx.strokeStyle = 'rgba(62,52,86,0.6)'; ctx.lineWidth = 1.2 / z;
      ctx.stroke();
    }
    ctx.restore();
    // patch labels (screen space) for pages without the UI; BH.UI passes {labels: false}: it labels the beds itself
    if (!opts || opts.labels !== false) drawPatchLabels(ctx, view);
  }

  function addRing(x, y, r) {
    if ((ov.nRings + 1) * 3 > ov.rings.length) { const a = new Float32Array(ov.rings.length * 2); a.set(ov.rings); ov.rings = a; }
    const i = ov.nRings++ * 3;
    ov.rings[i] = x; ov.rings[i + 1] = y; ov.rings[i + 2] = r;
  }

  function grow(x, y, r) {
    if (x - r < ov.bx0) ov.bx0 = x - r;
    if (x + r > ov.bx1) ov.bx1 = x + r;
    if (y - r < ov.by0) ov.by0 = y - r;
    if (y + r > ov.by1) ov.by1 = y + r;
  }
  function renderOverlay(view, pooled) {
    const glow = getGlow();
    const mx = (view.right - view.left) * OVERLAY_MARGIN, my = (view.bottom - view.top) * OVERLAY_MARGIN;
    const x0 = view.left - mx, y0 = view.top - my, x1 = view.right + mx, y1 = view.bottom + my;
    // device resolution, so the blit is 1:1; half of it when zoomed in (the plant glows are
    // big and soft there, and filling them is the expensive part) or on high-DPR screens
    const res = view.scale / (view.dpr > 1.25 || !pooled ? 2 : 1);   // layer px per world unit
    const cw = Math.ceil((x1 - x0) * res), ch = Math.ceil((y1 - y0) * res);
    if (!ov.canvas || ov.canvas.width < cw || ov.canvas.height < ch) {
      ov.canvas = BH.makeCanvas(Math.max(cw, ov.canvas ? ov.canvas.width : 0), Math.max(ch, ov.canvas ? ov.canvas.height : 0));
      ov.ctx = ov.canvas.getContext('2d');
    }
    const c = ov.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, Math.max(cw, ov.cw), Math.max(ch, ov.ch));
    c.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
    c.globalCompositeOperation = 'screen';
    ov.nRings = 0;
    ov.bx0 = ov.by0 = Infinity; ov.bx1 = ov.by1 = -Infinity;
    let nCells = 0;
    for (let pi = 0; pi < patches.length; pi++) {
      const pt = patches[pi];
      if (pt.maxX < x0 - 20 || pt.minX > x1 + 20 || pt.maxY < y0 - 20 || pt.minY - pt.maxZ > y1 + 20) continue;
      const fl = pt.flowers;
      for (let i = 0; i < fl.length; i++) {
        const f = fl[i];
        if (!isFlowering(f.stage)) continue;
        if (f.x < x0 - 30 || f.x > x1 + 30 || f.y < y0 - 30 || f.y > y1 + 30) continue;
        const cy = f.y - f.z * 0.45;
        if (pooled) {
          const k = ((cy / HALO_CELL) | 0) * GRID_W + ((f.x / HALO_CELL) | 0);
          if (k < 0 || k >= cellCap.length) continue;
          if (cellCap[k] === 0) cellList[nCells++] = k;
          cellCap[k] += f.nectarMax; cellNectar[k] += f.nectar; cellOpen[k] += f.open * f.nectarMax;
          cellX[k] += f.x * f.nectarMax; cellY[k] += cy * f.nectarMax;
          continue;
        }
        const fr = f.nectar / f.nectarMax;
        if (fr < DRAINED) { addRing(f.x, cy, Math.min(3.2, f.w * 0.18)); continue; }
        const r = f.w * (0.3 + 0.45 * fr) + 3;
        // filled-in beds have more, smaller plants: keep their glow as bright as before, not brighter
        c.globalAlpha = (0.16 + 0.42 * fr) * (0.5 + 0.5 * f.open) * (0.55 + 0.45 * f.nectarScale);
        c.drawImage(glow, f.x - r, cy - r, r * 2, r * 2);
        grow(f.x, cy, r);
      }
    }
    for (let i = 0; i < nCells; i++) {
      const k = cellList[i], cap = cellCap[k];
      const fr = cellNectar[k] / cap, x = cellX[k] / cap, y = cellY[k] / cap;
      if (fr < DRAINED) addRing(x, y, 4);
      else {
        const r = HALO_CELL * (0.6 + 0.55 * fr);
        c.globalAlpha = (0.2 + 0.5 * fr) * (0.5 + 0.5 * cellOpen[k] / cap);
        c.drawImage(glow, x - r, y - r, r * 2, r * 2);
        grow(x, y, r);
      }
      cellCap[k] = 0; cellNectar[k] = 0; cellOpen[k] = 0; cellX[k] = 0; cellY[k] = 0;
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    ov.x0 = x0; ov.y0 = y0; ov.x1 = x0 + cw / res; ov.y1 = y0 + ch / res; ov.cw = cw; ov.ch = ch;
    ov.zoom = view.zoom; ov.dpr = view.dpr; ov.pooled = pooled; ov.at = view.realTime; ov.simT = sim.time;
  }

  function patchInView(pt, view) {
    return pt.maxX >= view.left - 20 && pt.minX <= view.right + 20 && pt.maxY >= view.top - 20 && pt.minY - pt.maxZ <= view.bottom + 20;
  }

  /** Patch labels in screen space: name, % of capacity and a little honey bar. */
  function drawPatchLabels(ctx, view) {
    const z = view.zoom;
    // small patches only when zoomed in; biggest first so they win overlaps
    const minPlants = z < 0.9 ? 18 : z < 1.6 ? 8 : 3;
    labelOrder.length = 0;
    for (const pt of patches) if (pt.flowers.length >= minPlants && pt.capacity > 0 && patchInView(pt, view)) labelOrder.push(pt);
    if (!labelOrder.length) return;
    labelOrder.sort(byPlantsDesc);
    ctx.save();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.font = LABEL_FONT;
    ctx.textBaseline = 'middle';
    // keep wholly inside the area the HUD leaves free (the whole canvas without a UI), never cut by an edge
    const sr = BH.UI && typeof BH.UI.safeRect === 'function' ? BH.UI.safeRect() : null;
    const L = (sr ? sr.left : 0) + 4, T = (sr ? sr.top : 0) + 4, Rt = (sr ? sr.right : view.w) - 4, B = (sr ? sr.bottom : view.h) - 4;
    let nRects = 0;
    for (const pt of labelOrder) {
      const pct = Math.round(pt.fraction * 100);
      if (!pt.nameW) { ctx.font = LABEL_FONT; pt.title = capFirst(pt.name); pt.nameW = ctx.measureText(pt.title).width; }
      if (pct !== pt.labelPct) { pt.labelPct = pct; pt.pctText = pct + '%'; ctx.font = LABEL_SMALL; pt.labelW = pt.nameW + ctx.measureText(pt.pctText).width + 34; }
      const sx = ((pt.minX + pt.maxX) / 2 - view.cx) * z + view.w / 2;
      const sy = (pt.minY - pt.maxZ * 0.6 - view.cy) * z + view.h / 2 - 12;
      const w = pt.labelW, h = 22, x0 = sx - w / 2, y0 = sy - h / 2;
      let clash = false;
      for (let i = 0; i < nRects; i++) { const r = labelRects[i]; if (x0 < r.x1 && x0 + w > r.x0 && y0 < r.y1 && y0 + h > r.y0) { clash = true; break; } }
      if (clash || x0 < L || x0 + w > Rt || y0 < T || y0 + h > B) continue;
      if (nRects < labelRects.length) { const r = labelRects[nRects++]; r.x0 = x0 - 4; r.y0 = y0 - 3; r.x1 = x0 + w + 4; r.y1 = y0 + h + 3; }
      // pill
      ctx.fillStyle = 'rgba(255,250,238,0.9)';
      roundRect(ctx, x0, y0, w, h, 11); ctx.fill();
      ctx.strokeStyle = 'rgba(120,90,40,0.22)'; ctx.lineWidth = 1; ctx.stroke();
      // species dot
      ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(x0 + 11, sy, 4, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(60,40,20,0.25)'; ctx.stroke();
      ctx.fillStyle = '#3b2f22'; ctx.font = LABEL_FONT;
      ctx.fillText(pt.title, x0 + 20, sy - 1.5);
      // nectar bar under the text + percentage
      const bx = x0 + 20, bw = pt.nameW, by = sy + 6;
      ctx.fillStyle = 'rgba(120,90,40,0.16)'; ctx.fillRect(bx, by, bw, 2.5);
      ctx.fillStyle = pt.fraction < 0.2 ? '#c9624a' : '#e89a1e'; ctx.fillRect(bx, by, bw * clamp(pt.fraction, 0, 1), 2.5);
      ctx.font = LABEL_SMALL; ctx.fillStyle = pt.fraction < 0.2 ? '#a84a34' : '#b8700f';
      ctx.fillText(pt.pctText, x0 + 26 + pt.nameW, sy);
    }
    ctx.restore();
  }
  const byPlantsDesc = (a, b) => b.flowers.length - a.flowers.length;
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // ======================================================================
  // Public API
  // ======================================================================
  let lastTh = 0;
  let sliceIdx = 0;
  const SLICES = 6;                 // plants are integrated in 6 interleaved slices (dynamics are slow)
  const visible = [];               // shedding plants in view this frame (petal sources)
  let stripMode = false;            // drawing from far-view strips (no sway)
  let quality = 0;                  // BH.quality level: 0 full, 1 (no change here), 2 minimal (strips to mid zoom, no petals)

  const Flowers = (BH.Flowers = {
    species, speciesList, list, patches,
    plantable: speciesList.map((s) => s.id),
    STAGES: STAGE_NAMES.slice(),
    OPEN_THRESHOLD,

    init() {
      list.length = 0; patches.length = 0; hash.clear();
      plantedCount = 0; harvestedToday = 0; pollenToday = 0;
      rngSim = BH.rng.fork(11);
      const rng = BH.rng.fork(17);
      const th = BH.Clock.totalHours();
      lastTh = th;
      readEnv();
      // companions use a stream of their own (not a fork: that would shift BH.rng for
      // every later module), so the anchor planting is exactly the original garden
      const rngC = BH.makeRng((BH.seed ^ COMPANION_SALT) >>> 0);
      const beds = (BH.layout && BH.layout.beds) || [];
      for (const bed of beds) {
        const c = G.shapeCenter(bed.shape);
        const patch = makePatch(bed.id, bed.name || 'Flower bed', c.x, c.y, Math.sqrt(G.shapeArea(bed.shape) / Math.PI), bed);
        populateBed(bed, patch, rng, th);
      }
      for (const pt of patches) { densify(pt.bed, pt, rngC, th); shareBudget(pt); patchSpecies(pt); }
      for (let i = patches.length - 1; i >= 0; i--) if (!patches[i].flowers.length) patches.splice(i, 1);
      seedPhases(rng, rngC, th);
      // start the story with the garden as the night left it: settled stage, full of nectar
      for (const f of list) {
        const r = f.companion ? rngC : rng;
        f.lastH = th - 0.01;
        advance(f, th);
        f.open = openTarget(f, sim.hour, env);
        if (isFlowering(f.stage)) {
          f.nectar = f.nectarMax * r.range(0.82, 1);
          f.pollen = f.pollenMax * r.range(0.7, 1);
        }
        updateLook(f);
      }
      for (const pt of patches) pt.inBloom = pt.blooming / Math.max(1, pt.flowers.length) > 0.62;
      refreshPatches();
      refreshAt = sim.time + REFRESH_S;
      if (!this._wired) {
        this._wired = true;
        // a clock jump should land in a consistent garden: catch everyone up at once
        BH.events.on('timeJump', () => { const t = BH.Clock.totalHours(); for (const f of list) advance(f, t, true); lastTh = t; refreshPatches(); });
        BH.events.on('newDay', () => { harvestedToday = 0; pollenToday = 0; for (const pt of patches) pt.highToday = pt.fraction; });
      }
    },

    update(dt, s) {
      readEnv();
      const th = BH.Clock.totalHours();
      lastTh = th;
      for (let i = sliceIdx; i < list.length; i += SLICES) advance(list[i], th);
      sliceIdx = (sliceIdx + 1) % SLICES;
      if (s.time >= refreshAt) { refreshAt = s.time + REFRESH_S; refreshPatches(); }
    },

    collect(out, view) {
      wS = view.scale;
      wE = view.dpr * (view.w / 2 - view.cx * view.zoom);
      wF = view.dpr * (view.h / 2 - view.cy * view.zoom);
      frameScale = view.scale * SPRITE_OVERSCALE;
      frameBucket = BH.sprites.bucket(frameScale);
      frameBucketBits = Math.round(frameBucket * 4) << 8;
      spritePaints = 0;
      if (ov.canvas && view.realTime - ov.used > OVERLAY_DROP_S) { ov.canvas = null; ov.ctx = null; ov.cw = ov.ch = 0; }   // nectar map switched off
      prepareSway();
      const t = view.time;
      const strips = view.zoom < STRIP_ZOOM[quality];
      if (strips && !stripMode) for (let i = 0; i < list.length; i++) { list[i].sway = 0; list[i].swayX = 0; list[i].dip = 0; }
      stripMode = strips;
      const droopQ = Math.round(droopNow * 100) / 100;
      const petalsOn = view.zoom >= PETAL_MIN_ZOOM && view.dtAnim > 0 && quality < 2;
      let budget = STRIP_PLANTS_PER_FRAME;
      // pale evening primroses catch the moonlight: register a few soft lights
      const E = BH.Env;
      const glowK = !strips && view.zoom >= GLOW_ZOOM && E && E.addLight ? smooth(0.3, 0.7, E.darkness) : 0;
      let nGlow = 0;
      visible.length = 0;
      for (let pi = 0; pi < patches.length; pi++) {
        const pt = patches[pi];
        if (!patchInView(pt, view)) continue;
        if (strips) {
          // far view: one cached strip per STRIP_H of depth (sway and dips are sub-pixel here)
          if (!pt.strips) buildStrips(pt);
          for (let i = 0; i < pt.strips.length; i++) {
            const s = pt.strips[i];
            if (s.x1 < view.left || s.x0 > view.right || s.bottom < view.top || s.top > view.bottom) continue;
            // a new zoom bucket re-renders first; look changes are coalesced (STRIP_MIN_INTERVAL).
            // All within the per-frame budget: on the very first frames the beds fill in over a
            // few frames (behind the fading loader) instead of stalling one long frame
            const due = !s.canvas || s.bucket !== frameBucket || ((s.dirty || s.droop !== droopQ) && view.realTime - s.renderedAt >= STRIP_MIN_INTERVAL);
            if (due && budget > 0 && spritePaints < STRIP_SPRITE_CAP) {
              renderStrip(s, droopQ);
              s.renderedAt = view.realTime;
              budget -= s.plants.length;
            }
            if (!s.canvas) continue;
            out.push(s);
            if (petalsOn) for (let j = 0; j < s.plants.length; j++) { const f = s.plants[j]; if (f.species.sheds && f.open > 0.4) visible.push(f); }
          }
          continue;
        }
        const fl = pt.flowers;
        for (let i = 0; i < fl.length; i++) {
          const f = fl[i];
          if (!view.inView(f.x, f.y - f.z * 0.5, f.z + 10)) continue;
          computeSway(f, t);
          out.push(f);
          if (petalsOn && f.species.sheds && f.open > 0.4) visible.push(f);
          if (glowK > 0 && f.species.nightGlow && f.open > 0.5 && nGlow < GLOW_MAX) {
            E.addLight(f.x + f.swayX, f.y - f.z, 9 * f.scale, GLOW_COLOR, 0.3 * f.open * glowK);
            nGlow++;
          }
        }
      }
      // ambient petals: a few drift off in the breeze, more in gusts and showers
      if (petalsOn && visible.length) {
        const W = BH.Env && BH.Env.wind, R = BH.Env ? BH.Env.rain || 0 : 0;
        const rate = (0.3 + 3 * (W ? W.gust : 0) + 1.2 * (W ? W.strength : 0.2) + 1.5 * R) * Math.min(1, visible.length / 25);
        if (Math.random() < rate * view.dtAnim) spawnPetal(visible[(Math.random() * visible.length) | 0]);
      }
      if (petalsActive) animatePetals(view, out);
    },

    drawShadows(ctx, view) {
      const sun = BH.Env && BH.Env.sun;
      if (!sun || !(sun.shadowAlpha > 0.02)) return;
      // each patch's shadows live in a small cached canvas (see renderPatchShadow)
      const res = shadowRes(view.scale);
      const quant = SHADOW_QUANT * Math.max(1, sim.speed / 2);
      const t = view.realTime;
      let budget = SHADOW_PLANTS_PER_FRAME;
      ctx.globalAlpha = SHADOW_ALPHA * sun.shadowAlpha;
      for (let i = 0; i < patches.length; i++) {
        const pt = patches[i];
        const sh = pt.shadow;
        if (!patchInView(pt, view) && !(sh && sh.x0 <= view.right && sh.x0 + sh.w >= view.left && sh.y0 <= view.bottom && sh.y0 + sh.h >= view.top)) continue;
        // the sun's movement is measured relative to the shadow length (long dawn shadows swing fast)
        const moved = sh && t - sh.renderedAt >= SHADOW_MIN_INTERVAL &&
          (Math.abs(sh.sx - sun.shadowX) + Math.abs(sh.sy - sun.shadowY) > quant * (1 + Math.hypot(sun.shadowX, sun.shadowY)) || sim.time > sh.until);
        const stale = !sh || sh.res !== res || sh.n !== pt.flowers.length || moved;
        if (stale && budget > 0) {
          renderPatchShadow(pt, sun.shadowX, sun.shadowY, res);
          pt.shadow.renderedAt = t;
          budget -= pt.flowers.length;
        }
        const s = pt.shadow;
        if (!s) continue;                 // not rendered yet (first frames): next frame
        ctx.drawImage(s.canvas, 0, 0, s.cw, s.ch, s.x0, s.y0, s.w, s.h);
      }
      ctx.globalAlpha = 1;
    },

    /** Plants whose base is within r of (x, y). */
    query(x, y, r, out) { return hash.query(x, y, r, out || []); },

    /** Nearest open plant with nectar ≥ minNectar within r (exclude: Set or predicate). */
    findNearest(x, y, r, minNectar = 0, exclude = null) {
      scratch.length = 0;
      hash.query(x, y, r, scratch);
      const fn = typeof exclude === 'function' ? exclude : null, set = exclude && !fn ? exclude : null;
      let best = null, bd = Infinity;
      for (let i = 0; i < scratch.length; i++) {
        const f = scratch[i];
        if (f.open < OPEN_THRESHOLD || f.nectar < minNectar) continue;
        if (set && set.has(f)) continue;
        if (fn && fn(f)) continue;
        const d = M.dist2(x, y, f.x, f.y);
        if (d < bd) { bd = d; best = f; }
      }
      scratch.length = 0;
      return best;
    },

    /** Take up to mg of nectar; counts a new visit when the bee has just landed. */
    harvest(f, mg) {
      if (!f || !(mg > 0)) return 0;
      const t = sim.time;
      if (t - f.lastVisit > VISIT_GAP) { f.visits++; f.visitStart = t; }
      f.lastVisit = t;
      const take = Math.min(mg, f.nectar);
      f.nectar -= take;
      harvestedToday += take;
      return take;
    },
    harvestPollen(f, mg) {
      if (!f || !(mg > 0)) return 0;
      const take = Math.min(mg, f.pollen);
      f.pollen -= take;
      pollenToday += take;
      if (f.lastVisit < sim.time - VISIT_GAP) { f.visits++; f.visitStart = sim.time; }
      f.lastVisit = sim.time;
      return take;
    },

    /** Plant whose head is near (x, y); falls back to the front-most clump under the point. */
    pick(x, y, r = 10) {
      scratch.length = 0;
      hash.query(x, y + 22, r + 46, scratch);
      let best = null, bd = r * r, front = null;
      for (let i = 0; i < scratch.length; i++) {
        const f = scratch[i];
        const hx = f.x + f.swayX, hy = f.y - f.z;
        const d = M.dist2(x, y, hx, hy);
        if (d < bd) { bd = d; best = f; }
        if (!best && Math.abs(x - f.x) < f.w * 0.4 && y <= f.y + 2 && y >= f.y - f.z - 3 && (!front || f.y > front.y)) front = f;
      }
      scratch.length = 0;
      return best || front;
    },

    /** Plant a small cluster of `speciesId` around (x, y). Returns how many took root. */
    plant(x, y, speciesId) {
      const sp = species[speciesId];
      if (!sp || !canPlantHere(x, y)) return 0;
      const rng = rngSim;
      const th = BH.Clock.totalHours();
      const want = rng.int(5, 9);
      const placedPts = [];
      for (let i = 0; placedPts.length < want && i < 70; i++) {
        // a loose sunflower-seed spiral around the click, jittered
        const a = i * 2.39996 + rng.range(-0.3, 0.3), d = i === 0 ? 0 : sp.footprint * 0.6 * Math.sqrt(i) * rng.range(0.85, 1.15);
        const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.75;
        if (!canPlantHere(px, py) || !roomFor(px, py, sp, 0.85)) continue;
        // keep the points we accepted this call apart too (they are not in the hash yet)
        let ok = true;
        for (const q of placedPts) if (M.dist2(px, py, q[0], q[1]) < (sp.footprint * 0.7) ** 2) { ok = false; break; }
        if (ok) placedPts.push([px, py]);
      }
      if (!placedPts.length) return 0;
      // join the bed we planted into, or a nearby planted cluster, or start a new patch
      let patch = null;
      for (const pt of patches) if (pt.bed && G.shapeContains(pt.bed.shape, x, y)) { patch = pt; break; }
      if (!patch) for (const pt of patches) if (pt.planted && pt.speciesId === sp.id && Math.hypot(pt.x - x, pt.y - y) < PLANT_MERGE_R) { patch = pt; break; }
      if (!patch) {
        plantedCount++;
        patch = makePatch('planted-' + plantedCount, 'your ' + sp.name.toLowerCase() + ' patch', x, y, 20, null);
      }
      for (const q of placedPts) {
        const f = addPlant(q[0], q[1], sp, patch, rng, th, patch.bed ? bedForm(patch.bed) : FORM_GARDEN);
        // planted into a filled-in bed: the same share of nectar per plant as its neighbours
        if (patch.nectarScale !== 1 || patch.pollenScale !== 1) scaleBudget(f, patch.nectarScale, patch.pollenScale);
        f.growUntil = th + PLANT_GROW_HOURS * rng.range(0.85, 1.15);
        setCyclePos(f, CYCLE_BLOOM + 0.002, f.growUntil);
        f.lastH = th - 0.001;
        advance(f, th);
      }
      if (patch.planted) {
        let sx = 0, sy = 0;
        for (const f of patch.flowers) { sx += f.x; sy += f.y; }
        patch.x = sx / patch.flowers.length; patch.y = sy / patch.flowers.length;
        patch.r = Math.max(14, Math.hypot(patch.maxX - patch.minX, patch.maxY - patch.minY) / 2);
      }
      patchSpecies(patch);
      patch.growing = true;
      patch.growSpecies = sp;
      patch.strips = null;              // re-cut the far-view strips with the new plants
      refreshPatches();
      BH.events.emit('planted', { x, y, speciesId, count: placedPts.length });
      return placedPts.length;
    },

    /** Would a plant take root here? (for the UI's planting cursor) */
    canPlantAt(x, y) { return canPlantHere(x, y); },

    stats() {
      if (!statsCache) refreshPatches();
      return statsCache;
    },

    drawNectarOverlay,

    /** Quality governor hook (main): 2 = minimal — plants come from the cached strips up to
     *  mid zoom (no sway there) and no falling petals; 0/1 = full. */
    setQuality(level) { quality = level >= 2 ? 2 : level >= 1 ? 1 : 0; },

    // ---- additive helpers -------------------------------------------------
    /** Forage value 0..1 of a plant right now (nectar on offer × sugar × bee preference). */
    quality(f) {
      if (!f || f.open < OPEN_THRESHOLD) return 0;
      return clamp((f.nectar / 8) * (0.4 + f.sugar * 1.2) * (0.6 + 0.4 * f.species.attract), 0, 1);
    },
    /** Patch containing / nearest to (x, y) within r. */
    patchAt(x, y, r = 30) {
      let best = null, bd = Infinity;
      for (const pt of patches) {
        if (pt.bed && G.shapeContains(pt.bed.shape, x, y)) return pt;
        const d = Math.hypot(pt.x - x, pt.y - y) - pt.r;
        if (d < r && d < bd) { bd = d; best = pt; }
      }
      return best;
    },
    /** Inspector-friendly description of a plant. Plants that are not flowering (in bud,
     *  gone to seed, regrowing) have bloomsInHours (> 0) and refillHours null; flowering
     *  ones have bloomsInHours 0. `place` is the patch name mid-sentence ("the lavender bed"). */
    info(f) {
      if (!f) return null;
      const sp = f.species, flowering = isFlowering(f.stage);
      return {
        name: sp.name, description: sp.description, color: sp.color, stage: STAGE_NAMES[f.stage],
        open: f.open >= OPEN_THRESHOLD, openness: f.open, hours: sp.hours, flowering,
        nectar: f.nectar, nectarMax: f.nectarMax, pollen: f.pollen, pollenMax: f.pollenMax, pollenColor: sp.pollenColor,
        sugar: f.sugar, diluted: f.dilution > 0.25, visits: f.visits, patch: f.patch ? f.patch.name : '', place: f.patch ? theName(f.patch) : '',
        quality: Flowers.quality(f), refillHours: flowering ? sp.refillHours : null, bloomsInHours: bloomsIn(f),
      };
    },
    /** "1 tulip", "8 tulips", "9 clover plants" (species object or id). */
    countText(spOrId, n) { const sp = typeof spOrId === 'string' ? species[spOrId] : spOrId; return sp ? countText(sp, n) : String(n); },
    stageName(f) { return f ? STAGE_NAMES[f.stage] : ''; },
  });
})();
