/* Bloomhollow Apiary — hive.js
 * ---------------------------------------------------------------------------
 * BH.Hive — the colony, the hive in the world, and the view inside it.
 *
 *   COLONY MODEL  A hex comb spread over the frames of one brood box and up to
 *                 three honey supers, stored struct-of-arrays (one slot per
 *                 cell). Cells move through real states:
 *                   foundation → wax under construction → empty → …
 *                   … egg → larva → capped brood → (bee emerges) → empty
 *                   … nectar → ripe honey → capped honey
 *                   … packed pollen (keeps the forager's pollen colour)
 *                 Foragers deposit; house bees spread nectar near the honey
 *                 arch, ripen it by evaporation, cap it, draw new comb (paid
 *                 for in honey), feed larvae pollen + honey; the queen lays;
 *                 everyone eats. Masses are mg internally, grams in stats().
 *                 The colony advances in fixed ticks of in-game time, so its
 *                 cost does not depend on frame rate or sim speed.
 *   WORLD HIVE    A painted wooden hive on a stand: brood box with a glass
 *                 observation window and entrance slot, honey supers that are
 *                 added as the comb fills, a gabled shingle roof. Windows show
 *                 the live comb. Landing-board walkers, guards and fanners; a
 *                 warm glow at night; a sun-cast shadow.
 *   COMB VIEW     renderComb(): one frame of comb inside the hive. Cells come
 *                 from a cached layer in which only changed cells are repainted
 *                 (from cached tiles); house bees, the queen with her retinue
 *                 and waggle dancers with followers are animated on top.
 *
 * Additions beyond the contract are listed above the export at the end.
 */
(function () {
  'use strict';
  const BH = window.BH;
  const M = BH.math, TAU = BH.TAU, C = BH.color;
  const clamp = M.clamp, lerp = M.lerp, smooth = M.smoothstep;
  const SQ3 = Math.sqrt(3);
  const HOUR = BH.SECONDS_PER_HOUR;

  // =====================================================================
  // Tuning
  // =====================================================================
  // ---- clock
  const TICK = 0.5;                 // sim s between colony ticks (= 3 in-game minutes)
  const MAX_TICKS_PER_UPDATE = 400; // guards against a huge dt

  // ---- comb geometry (stylised: one cell here stands for many real ones)
  const COLS = 20;
  const BROOD_ROWS = 13, SUPER_ROWS = 10;
  const BROOD_FRAMES = 3, SUPER_FRAMES = 3, MAX_SUPERS = 3;
  const MAX_CELLS = COLS * (BROOD_FRAMES * BROOD_ROWS + MAX_SUPERS * SUPER_FRAMES * SUPER_ROWS);
  const INITIAL_BUILT = 0.7;        // share of the brood box already drawn out at the start
  const ARCH = [0.9, 0.96, 0.99];   // starting honey arch: capped · ripening · fresh nectar (shares of the drawn store cells)
  const CELL_R_CU = 1 / SQ3;        // hex radius in comb units (1 cu = one cell width)
  const ROW_CU = 1.5 / SQ3;         // row pitch in comb units

  // ---- cell states & zones
  const S_UNBUILT = 0, S_BUILDING = 1, S_EMPTY = 2, S_EGG = 3, S_LARVA = 4, S_PUPA = 5,
    S_NECTAR = 6, S_CAPPED = 7, S_POLLEN = 8;
  const Z_HONEY = 0, Z_POLLEN = 1, Z_BROOD = 2;

  // ---- stores (mg)
  // A storage cell stands for many real ones, sized so that a summer flow of
  // ~10–15 g of nectar a day visibly fills comb: a few forager loads per cell.
  const CELL_HONEY_MG = 16;          // ripe honey in a full storage cell
  const NECTAR_TO_HONEY = 0.4;       // evaporation leaves ~40 % of the nectar mass as honey
  const SUGAR_REF = 0.42;            // nectar sugar share that ripens at NECTAR_TO_HONEY…
  const SUGAR_GAIN = [0.3, 1.3];     // …richer nectar yields more honey per mg, watery nectar less
  const CELL_NECTAR_MG = CELL_HONEY_MG / NECTAR_TO_HONEY; // fresh nectar a cell holds (receivers pre-thicken it)
  const SPREAD_FRACTION = 0.4;       // one load never fills more than this share of a cell…
  const SPREAD_CANDIDATES = 6;       // …it is spread over the first few cells with room
  const POLLEN_CELL_MG = 15;
  const POLLEN_MAX_DAYS = 4;         // nurses stop accepting pollen beyond ~4 days of brood demand
  const POLLEN_REACH = 1.38;         // pollen is packed no further than this from the brood nest (nest radii)
  const RIPEN_RATE = 0.22;           // share of a cell's nectar evaporated per in-game hour (warm, dry)
  const RIPEN_FLOOR_MG_H = 0.6;      // linear floor so the last traces finish
  const RIPE = 0.985;                // honey fraction at which a cell counts as ripe
  const CAP_FILL = 0.94;             // ripe cells at least this full are sealed…
  const CAP_DELAY_H = 1.5;           // …after this long
  const WAX_PER_CELL_MG = 0.64;      // stays proportional to the cell's size
  const HONEY_PER_WAX = 6;           // mg of honey burnt to secrete 1 mg of wax
  const CAP_WAX_MG = 0.25;

  // ---- brood (in-game hours; compressed from 3 + 6 + 12 days)
  const EGG_H = 12, LARVA_H = 24, PUPA_H = 36;
  const CLEAN_H = 1;                 // a vacated cell is polished before the queen re-uses it
  const LAY_PER_DAY = 46;
  const CENTRAL_FRAME = 1;           // the warm middle frame of the brood box
  const QUEEN_RETURN_CELLS = 14;     // she returns to it once this many cells are ready
  const LARVA_HONEY_MG_H = 0.12, LARVA_POLLEN_MG_H = 0.16, NURSE_POLLEN_MG_H = 0.02; // nurses eat pollen to make brood food

  // ---- adults
  const INITIAL_HOUSE_BEES = 90, INITIAL_FORAGERS = 60;
  const HOUSE_DAYS = 2;              // emergence → foraging (shortened when foragers are scarce)
  const ADULT_REST_MG_H = 0.08;      // honey an adult burns at rest…
  const FLIGHT_MG_H = 0.14;          // …plus this for a forager flying in good conditions
  const NIGHT_EXTRA = 0.35, COLD_TEMP = 14, COLD_EXTRA_PER_DEG = 0.06; // shivering to keep the nest at 35 °C
  const HOUSE_DEATH_PER_DAY = 0.012, ABSTRACT_DEATH_PER_DAY = 0.28, STARVE_DEATH_MULT = 8;
  const DEFAULT_MAX_ENTITIES = 240;

  // ---- comb building
  const BUILD_H = 2.5;               // hours to draw out one cell (±30 % per cell: a working front, not a block)
  const BUILDERS_PER_CELL = 3;       // house bees per cell under construction
  const MAX_BUILDING = 45;           // a strong flow can draw ~400 cells a day
  const MIN_BUILDING = 4;            // even short of house bees, a few young foragers help out
  const BUILD_STARTS_PER_TICK = 4;   // new cells started per colony tick (builders join gradually)
  const STORE_HEADROOM_CELLS = 60;   // keep at least this much free storage while nectar flows…
  const HEADROOM_KEEP = 1.6;         // …and, once building, carry on until there is this much more
  const BUILD_RESERVE_MG = 1000;     // never burn the last of the honey on wax
  const FLOW_MIN_MG_H = 15;          // building starts only during a nectar flow (honey-eq mg/h)

  // ---- supers: added like a beekeeper in a good flow would — the first once the
  // brood box is drawn out and filling, the next when the top super is about half drawn
  const SUPER_DRAWN = [0.92, 0.55, 0.5];// share of the top box's cells drawn (brood box, super 1, super 2)…
  const SUPER_USED = 0.6;            // …and share of its drawn storage cells in use
  const SUPER_HONEY_G = [7, 12, 18]; // or simply once the stores pass this (per next super)
  const HARVEST_FREE_CELLS = 140;    // harvestReady(): little room left…
  const HARVEST_CAPPED = 0.7;        // …and this share of the super cells is sealed honey
  const BOUND_FREE = [24, 120];      // honey-bound below this many free storage cells, until there are this many

  // ---- dances
  const MAX_DANCES = 16;
  const DANCE_MIN_PROFIT = 0.16;
  // Foragers fly short trips and dance often, so each dance is brief: an ordinary find gets
  // DANCE_MIN_S…DANCE_ORD_S; only rich finds (profit share above DANCE_RICH) dance on toward DANCE_MAX_S.
  const DANCE_MIN_S = 2.2, DANCE_ORD_S = 4.6, DANCE_MAX_S = 11, DANCE_RICH = 0.8;
  const FAR_DIST = 1300;             // world units at which a patch is "far"
  const WAGGLE_UNITS_PER_S = 520;    // waggle-run duration encodes distance

  // ---- milestones
  // roughly one honey milestone every 1–2 days of a good summer, up to a full hive (~40 g); the
  // rungs are closer where the stores grow slowly (days 3–7 while super 2's foundation waits,
  // days 9–12 before super 3), so there is no 3-day gap
  const HONEY_MILESTONES = [5, 6.5, 8, 9, 10, 12, 14, 16, 18, 20, 22.5, 25, 27.5, 30, 33, 36, 40, 45];
  const HARVEST_RUNG_MARGIN = 1.0;      // g: after a harvest, the ladder restarts above (honey left + this)
  const POP_MILESTONES = [150, 200, 250, 300];

  // =====================================================================
  // Small helpers
  // =====================================================================
  const HEX_X = [0, 0.8660254, 0.8660254, 0, -0.8660254, -0.8660254];
  const HEX_Y = [-1, -0.5, 0.5, 1, 0.5, -0.5];
  /** Pointy-top hexagon sub-path (no beginPath — lets callers batch). */
  function hexSub(c, x, y, r) {
    c.moveTo(x, y - r);
    for (let k = 1; k < 6; k++) c.lineTo(x + HEX_X[k] * r, y + HEX_Y[k] * r);
    c.closePath();
  }
  function hexPath(c, x, y, r) { c.beginPath(); hexSub(c, x, y, r); }
  const rand = (a, b) => a + (b - a) * Math.random();   // cosmetic randomness only
  const env = () => BH.Env || null;
  function ambientTemp() { const e = env(); return e && Number.isFinite(e.temperature) ? e.temperature : 18; }

  // =====================================================================
  // Comb storage — struct of arrays, one slot per cell over every box
  // =====================================================================
  const st = new Uint8Array(MAX_CELLS);       // state
  const zone = new Uint8Array(MAX_CELLS);
  const tint = new Uint8Array(MAX_CELLS);     // wax colour: 0 fresh white, 1 golden, 2 brood-darkened
  const fOf = new Uint8Array(MAX_CELLS);      // frame index
  const cCol = new Uint8Array(MAX_CELLS), cRow = new Uint8Array(MAX_CELLS);
  const nec = new Float32Array(MAX_CELLS);    // unripe nectar (mg)
  const hon = new Float32Array(MAX_CELLS);    // ripened honey (mg)
  const pol = new Float32Array(MAX_CELLS);    // packed pollen (mg)
  const pcol = new Uint8Array(MAX_CELLS);     // pollen colour index
  const timer = new Float32Array(MAX_CELLS);  // hours in stage · build progress 0..1 · capping wait
  const since = new Float64Array(MAX_CELLS);  // sim time the cell entered its state
  const vari = new Uint8Array(MAX_CELLS);     // cosmetic variant
  const bd = new Float32Array(MAX_CELLS);     // distance from the brood-nest centre (nest radii)
  const storeKey = new Float32Array(MAX_CELLS), eatKey = new Float32Array(MAX_CELLS), buildKey = new Float32Array(MAX_CELLS);
  let cellCount = 0;

  const frames = [];
  let honeyOrder = [], overflowOrder = [], eatOrder = [], pollenOrder = [], buildQueue = [];
  const layOrders = [];          // per brood frame: nest cells, centre-out
  let buildPtr = 0, honeyHint = 0;
  let supers = 0;
  let rng = Math.random;         // replaced by a seeded stream in init()

  const cellU = (i) => cCol[i] + 0.5 + (cRow[i] & 1) * 0.5;      // comb units from the comb's left edge
  const cellV = (i) => CELL_R_CU + cRow[i] * ROW_CU;              // comb units from the comb's top edge
  const fillOf = (i) => (hon[i] + nec[i] * NECTAR_TO_HONEY) / CELL_HONEY_MG;
  function ripenessOf(i) { const eq = hon[i] + nec[i] * NECTAR_TO_HONEY; return eq > 0 ? hon[i] / eq : 0; }
  const roomFor = (i) => (CELL_HONEY_MG - hon[i] - nec[i] * NECTAR_TO_HONEY) / NECTAR_TO_HONEY; // fresh-nectar mg

  // ---- pollen colours (index 0 = generic gold)
  const pollenColors = [{ color: '#e8c45a', speciesId: null }];
  const pollenIndex = new Map([['#e8c45a', 0]]);
  function pollenColorIndex(color, speciesId) {
    if (typeof color !== 'string' || !color) return 0;
    let k = pollenIndex.get(color);
    if (k === undefined) {
      if (pollenColors.length >= 64) return 0;
      k = pollenColors.length;
      pollenColors.push({ color, speciesId: speciesId || null });
      pollenIndex.set(color, k);
    } else if (!pollenColors[k].speciesId && speciesId) pollenColors[k].speciesId = speciesId;
    return k;
  }
  function speciesOf(bee) {
    if (!bee) return null;
    if (bee.target && bee.target.species) return bee.target.species.id;
    return bee.memory ? bee.memory.speciesId || null : null;
  }
  function speciesName(id) {
    const F = BH.Flowers, sp = F && F.species && id ? F.species[id] : null;
    return sp ? sp.name : null;
  }

  // =====================================================================
  // Frames, zones and fill orders
  // =====================================================================
  /** Add one frame of comb. Zones follow a real colony: brood nest centre-low,
   *  a ring of pollen around it, the honey arch above and to the sides. */
  function addFrame(box, slot, rows) {
    const f = {
      index: frames.length, box, slot, kind: box === 0 ? 'brood' : 'super',
      name: box === 0 ? 'Brood frame ' + (slot + 1) : 'Super ' + box + ' · frame ' + (slot + 1),
      short: box === 0 ? 'B' + (slot + 1) : 'S' + box + '·' + (slot + 1),
      cols: COLS, rows, start: cellCount, count: COLS * rows,
      wCU: COLS + 0.5, hCU: rows * ROW_CU + (2 * CELL_R_CU - ROW_CU),
      built: 0, honey: 0, nectar: 0, brood: 0, pollen: 0, empty: 0, building: 0,
      capped: 0, storeCells: 0, storeBuilt: 0, storeUsed: 0,   // sealed honey cells; storage (non-nest) cells: all, drawn, in use
    };
    const noise = BH.noise;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < COLS; col++) {
        const i = cellCount++;
        fOf[i] = f.index; cCol[i] = col; cRow[i] = row;
        st[i] = S_UNBUILT; nec[i] = hon[i] = pol[i] = 0; timer[i] = 0; since[i] = 0;
        vari[i] = (M.hash(i * 7919 + 13) * 256) | 0;
        const nx = cellU(i) / f.wCU, ny = cellV(i) / f.hCU;
        const n1 = noise(nx * 3.1 + f.index * 7.3, ny * 3.1 + 1.7);
        const n2 = noise(nx * 5.3 + 11 + f.index, ny * 5.3 - 4);
        if (box === 0) {
          const central = slot === 1;
          const rx = central ? 0.37 : 0.25, ry = central ? 0.4 : 0.29;
          const d = Math.hypot((nx - 0.5) / rx, (ny - 0.6) / ry) + n1 * 0.1;
          bd[i] = d;
          zone[i] = d < 1 ? Z_BROOD : d < 1.32 ? Z_POLLEN : Z_HONEY;
          tint[i] = zone[i] === Z_BROOD ? 2 : 1;
          // honey goes in from the top and the outside first, working toward the nest
          storeKey[i] = -(d * 0.7 + (1 - ny) * 0.8) + n2 * 0.06;
          eatKey[i] = d + n2 * 0.05;                       // bees eat what is nearest the nest
          // comb is drawn centre-out from where the cluster hangs
          buildKey[i] = Math.hypot((nx - 0.5) / 0.5, (ny - 0.42) / 0.58) * (central ? 1 : 1.12) + n1 * 0.08;
        } else {
          bd[i] = 9; zone[i] = Z_HONEY; tint[i] = 0;
          // supers interleave with the lower honey arch: bees move up once there is room
          storeKey[i] = -1.4 + (box - 1) * 0.5 + ny * 0.6 + Math.abs(nx - 0.5) * 0.4 + n2 * 0.05;
          eatKey[i] = 10 * box + (1 - ny) + Math.abs(nx - 0.5) * 0.3;
          // drawn top-down from the centre, in parallel with the brood box's last corners
          buildKey[i] = 0.9 + (box - 1) * 0.7 + 0.6 * Math.hypot((nx - 0.5) * 1.3, ny * 0.9) + (slot === 1 ? 0 : 0.05) + n1 * 0.04;
        }
      }
    }
    for (let i = f.start; i < f.start + f.count; i++) if (zone[i] !== Z_BROOD) f.storeCells++;
    frames.push(f);
    return f;
  }

  function sortedBy(list, key) { return list.sort((a, b) => key[a] - key[b]); }

  /** (Re)build the fill/eat/build orders. Called at init and when a super is added. */
  function rebuildOrders() {
    const honey = [], ring = [], all = [], pollenL = [], unbuilt = [];
    for (let i = 0; i < cellCount; i++) {
      all.push(i);
      if (zone[i] === Z_HONEY) honey.push(i);
      else if (zone[i] === Z_POLLEN) ring.push(i);
      if (fOf[i] < BROOD_FRAMES && zone[i] !== Z_BROOD && bd[i] < POLLEN_REACH) pollenL.push(i);
      if (st[i] === S_UNBUILT) unbuilt.push(i);
    }
    honeyOrder = sortedBy(honey, storeKey);
    // overflow goes into the pollen ring, never the brood nest: when that is
    // full too, receivers refuse loads and the foragers idle (needs → low)
    overflowOrder = sortedBy(ring, storeKey);
    eatOrder = sortedBy(all, eatKey);
    pollenOrder = sortedBy(pollenL, bd);
    buildQueue = sortedBy(unbuilt, buildKey);
    buildPtr = 0; honeyHint = 0;
    layOrders.length = 0;
    for (let fi = 0; fi < BROOD_FRAMES; fi++) {
      const f = frames[fi], list = [];
      for (let i = f.start; i < f.start + f.count; i++) if (zone[i] === Z_BROOD) list.push(i);
      layOrders.push(sortedBy(list, bd));
    }
  }

  // =====================================================================
  // Colony state
  // =====================================================================
  const colony = {
    houseQ: [], houseHead: 0,       // emergence times of house bees, oldest first
    abstractForagers: 0,            // foragers beyond the entity cap
    wax: 0, waxDebt: 0,
    layAcc: 0, houseDeathAcc: 0, abstractDeathAcc: 0, larvaLossAcc: 0,
    spaceLimited: false, honeyShort: 0, larvaFed: 1, buildSpeed: 1, drawing: false,
    incomeEma: 0,                   // honey-equivalent income, mg per in-game hour
    perForagerMgS: 0,               // nectar per entity forager per sim s (drives abstract foragers)
    depositEq: 0, entityDeposit: 0, arrivals: 0, traffic: 0,
    nectarToday: 0, honeyToday: 0, pollenToday: 0, bornToday: 0, diedToday: 0,
    bornTotal: 0, storesDays: 0, tickAcc: 0, version: 0, lastSim: 0, starveWarned: false,
    bound: false, cellsDrawn: 0, firstLoadDay: 0,
  };
  const cnt = {
    honey: 0, nectar: 0, pollen: 0, built: 0, building: 0, eggs: 0, larvae: 0, pupae: 0,
    cHoney: 0, cCapped: 0, cNectar: 0, cPollen: 0, used: 0, freeStore: 0,
  };
  const queen = { alive: true, laying: false, frame: 1, cell: -1, eggsLaid: 0, rate: 0 };
  const needsState = { nectar: 0.7, pollen: 0.4 };
  // honeyPeak: the most honey (g) the stores have ever held; harvestPeak: that peak when the last
  // harvest was taken (honey milestones at or below it are 'back up to' rungs, not new records)
  const milestones = { honey: 0, pop: 0, firstCapped: false, firstBorn: false, fullTold: false, comb: Object.create(null), honeyPeak: 0, harvestPeak: 0 };
  const dances = [];
  let danceId = 1;
  let statsCache = null, statsVersion = -1;
  let warnedSpawn = false;

  const houseBees = () => colony.houseQ.length - colony.houseHead;
  function entityForagers() { const B = BH.Bees; return B && B.list ? B.list.length : 0; }
  const foragerCount = () => entityForagers() + Math.floor(colony.abstractForagers);
  const honeyEq = () => cnt.honey + cnt.nectar * NECTAR_TO_HONEY;

  // =====================================================================
  // Lived-in starting colony
  // =====================================================================
  function seedColony(now) {
    // drawn comb: the most central share of the brood box
    const box0 = [];
    for (let i = 0; i < cellCount; i++) if (fOf[i] < BROOD_FRAMES) box0.push(i);
    sortedBy(box0, buildKey);
    const nBuilt = Math.round(box0.length * INITIAL_BUILT);
    for (let k = 0; k < nBuilt; k++) { const i = box0[k]; st[i] = S_EMPTY; since[i] = now - rng() * HOUR * 96; }
    colony.wax = nBuilt * WAX_PER_CELL_MG;

    // brood: the queen has been laying centre-out, so the oldest brood sits in the middle
    for (const i of box0) {
      if (st[i] !== S_EMPTY || zone[i] !== Z_BROOD || rng() < 0.12) continue;
      const d = bd[i] / (frames[fOf[i]].slot === 1 ? 1 : 0.85);
      if (d < 0.45) { st[i] = S_PUPA; timer[i] = rng() * PUPA_H; }
      else if (d < 0.7) { st[i] = S_LARVA; timer[i] = rng() * LARVA_H; }
      else if (d < 0.86) { st[i] = S_EGG; timer[i] = rng() * EGG_H; }
    }
    // pollen ring: a colourful mosaic from the garden's species
    const sp = BH.Flowers && BH.Flowers.species ? Object.keys(BH.Flowers.species) : [];
    for (const i of box0) {
      if (st[i] !== S_EMPTY || zone[i] !== Z_POLLEN || rng() > 0.55) continue;
      const id = sp.length ? sp[(rng() * sp.length) | 0] : null;
      const color = id ? BH.Flowers.species[id].pollenColor : null;
      st[i] = S_POLLEN; pcol[i] = pollenColorIndex(color, id); pol[i] = POLLEN_CELL_MG * (0.35 + 0.65 * rng());
    }
    // …with sealed honey tucked in between the pollen cells (a little reserve close to the brood)
    for (const i of box0) {
      if (st[i] !== S_EMPTY || zone[i] !== Z_POLLEN || rng() > 0.6) continue;
      st[i] = S_CAPPED; hon[i] = CELL_HONEY_MG; since[i] = now - (1 + rng() * 40) * HOUR;
    }
    // honey arch: sealed honey at the top, ripening and fresh nectar below it.
    // The drawn comb is nearly full, so the colony sets about drawing more.
    const store = honeyOrder.filter((i) => st[i] === S_EMPTY);
    const n = store.length;
    for (let k = 0; k < n; k++) {
      const i = store[k], f = k / n;
      if (f < ARCH[0]) { st[i] = S_CAPPED; hon[i] = CELL_HONEY_MG; since[i] = now - (1 + rng() * 60) * HOUR; }
      else if (f < ARCH[1]) { st[i] = S_NECTAR; hon[i] = CELL_HONEY_MG * (0.5 + 0.4 * rng()); since[i] = now - rng() * 20 * HOUR; }
      else if (f < ARCH[2]) { st[i] = S_NECTAR; nec[i] = CELL_NECTAR_MG * (0.2 + 0.5 * rng()); hon[i] = nec[i] * 0.2; since[i] = now - rng() * 8 * HOUR; }
    }
    // house bees of every age, oldest first
    const span = HOUSE_DAYS * 24 * HOUR * 0.95;
    for (let k = 0; k < INITIAL_HOUSE_BEES; k++) colony.houseQ.push(now - span * (1 - k / INITIAL_HOUSE_BEES));
  }

  // =====================================================================
  // Storing and taking stores
  // =====================================================================
  const cand = new Int32Array(SPREAD_CANDIDATES);

  /** House bees take a load from a returning forager and spread it over the
   *  first few cells with room (in fill-preference order), topping up cells
   *  that already hold nectar more often than starting new ones. */
  function spreadNectar(order, left, now, useHint) {
    const chunkMax = CELL_NECTAR_MG * SPREAD_FRACTION;
    for (let guard = 0; left > 0.01 && guard < 64; guard++) {
      let n = 0, first = -1;
      for (let k = useHint ? honeyHint : 0; k < order.length && n < SPREAD_CANDIDATES; k++) {
        const i = order[k], s = st[i];
        if (s !== S_EMPTY && s !== S_NECTAR) continue;
        if (roomFor(i) < 0.5) continue;
        if (first < 0) first = k;
        cand[n++] = i;
      }
      if (useHint && first > honeyHint) honeyHint = first; // everything before is full or not drawn yet
      if (!n) break;
      let pick = cand[(rng() * n) | 0];
      for (let j = 0; j < n; j++) if (st[cand[j]] === S_NECTAR && rng() < 0.55) { pick = cand[j]; break; }
      const put = Math.min(left, roomFor(pick), chunkMax);
      if (st[pick] === S_EMPTY) { st[pick] = S_NECTAR; since[pick] = now; }
      nec[pick] += put; timer[pick] = 0;
      left -= put;
    }
    return left;
  }
  function storeNectar(mg, now) {
    let left = spreadNectar(honeyOrder, mg, now, true);
    if (left > 0.01) left = spreadNectar(overflowOrder, left, now, false);
    return mg - left;
  }

  /** Pollen is packed in the ring next to the brood. Loads of one colour go on
   *  top of the same colour where possible, so the ring becomes a mosaic. */
  function storePollen(mg, ci, now) {
    let left = mg;
    for (let guard = 0; left > 0.01 && guard < 8; guard++) {
      let same = -1, empty = -1;
      for (let k = 0; k < pollenOrder.length; k++) {
        const i = pollenOrder[k], s = st[i];
        if (s === S_POLLEN) { if (pcol[i] === ci && pol[i] < POLLEN_CELL_MG - 0.05) { same = i; break; } }
        else if (s === S_EMPTY && empty < 0) empty = i;
      }
      const i = same >= 0 ? same : empty;
      if (i < 0) break;
      if (st[i] === S_EMPTY) { st[i] = S_POLLEN; pcol[i] = ci; pol[i] = 0; since[i] = now; }
      const put = Math.min(left, POLLEN_CELL_MG - pol[i]);
      pol[i] += put; left -= put;
    }
    return mg - left;
  }

  /** Colony food: open cells nearest the nest first (fresh nectar, then the
   *  honey in them), uncapping sealed honey only when nothing open is left. */
  function withdrawHoney(want, now) {
    if (want <= 0) return 0;
    for (let pass = 0; pass < 2 && want > 1e-6; pass++) {
      const need = pass === 0 ? S_NECTAR : S_CAPPED;
      for (let k = 0; k < eatOrder.length && want > 1e-6; k++) {
        const i = eatOrder[k];
        if (st[i] !== need) continue;
        if (need === S_CAPPED) { st[i] = S_NECTAR; since[i] = now; timer[i] = 0; }
        const nTake = Math.min(nec[i], want / NECTAR_TO_HONEY);
        nec[i] -= nTake; want -= nTake * NECTAR_TO_HONEY;
        const h = Math.min(hon[i], want);
        hon[i] -= h; want -= h;
        if (nec[i] + hon[i] < 0.02) { st[i] = S_EMPTY; nec[i] = hon[i] = 0; since[i] = now; }
      }
    }
    honeyHint = 0;
    return Math.max(0, want);
  }
  function withdrawPollen(want, now) {
    for (let k = 0; k < pollenOrder.length && want > 1e-6; k++) {
      const i = pollenOrder[k];
      if (st[i] !== S_POLLEN) continue;
      const t = Math.min(pol[i], want);
      pol[i] -= t; want -= t;
      if (pol[i] < 0.02) { st[i] = S_EMPTY; pol[i] = 0; since[i] = now; }
    }
    return Math.max(0, want);
  }

  // =====================================================================
  // Colony tick
  // =====================================================================
  const events = { built: 0, capped: 0, emerged: 0 };

  /** One pass over every cell: development, ripening, capping, construction,
   *  and the tallies everything else reads. */
  function scanCells(dtH, now, ripenK, warmth) {
    let honey = 0, nectar = 0, pollen = 0, built = 0, building = 0, eggs = 0, larvae = 0, pupae = 0;
    let cHoney = 0, cCapped = 0, cNectar = 0, cPollen = 0, used = 0, freeStore = 0, ripened = 0;
    for (let f = 0; f < frames.length; f++) {
      const fr = frames[f];
      fr.built = fr.honey = fr.nectar = fr.brood = fr.pollen = fr.empty = fr.building = fr.capped = fr.storeBuilt = fr.storeUsed = 0;
    }
    const feed = colony.larvaFed;
    for (let i = 0; i < cellCount; i++) {
      let s = st[i];
      if (s === S_UNBUILT) continue;
      // ---- advance
      switch (s) {
        case S_BUILDING:
          // each cell's builders work at their own pace, so a front of comb is drawn, not a block
          timer[i] += (dtH / BUILD_H) * colony.buildSpeed * (0.7 + vari[i] / 425);
          if (timer[i] >= 1) { s = st[i] = S_EMPTY; timer[i] = 0; since[i] = now; colony.wax += WAX_PER_CELL_MG; events.built++; }
          break;
        case S_EGG:
          timer[i] += dtH * warmth;
          if (timer[i] >= EGG_H) { s = st[i] = S_LARVA; timer[i] = 0; since[i] = now; }
          break;
        case S_LARVA:
          timer[i] += dtH * warmth * feed;   // hungry larvae grow slowly
          if (timer[i] >= LARVA_H) { s = st[i] = S_PUPA; timer[i] = 0; since[i] = now; colony.waxDebt += CAP_WAX_MG * HONEY_PER_WAX; }
          break;
        case S_PUPA:
          timer[i] += dtH * warmth;
          if (timer[i] >= PUPA_H) { s = st[i] = S_EMPTY; timer[i] = 0; since[i] = now; events.emerged++; }
          break;
        case S_NECTAR: {
          const n = nec[i];
          if (n > 0) {
            // evaporation: exponential in the remaining water, plus a floor to finish
            let conv = (n * ripenK + RIPEN_FLOOR_MG_H) * dtH;
            if (conv >= n || n < 0.05) conv = n;
            nec[i] = n - conv;
            const gained = conv * NECTAR_TO_HONEY;
            hon[i] += gained; ripened += gained;
            timer[i] = 0;
          } else if (hon[i] >= CELL_HONEY_MG * CAP_FILL) {
            timer[i] += dtH;
            if (timer[i] >= CAP_DELAY_H) {
              s = st[i] = S_CAPPED; since[i] = now; timer[i] = 0;
              colony.wax += CAP_WAX_MG; colony.waxDebt += CAP_WAX_MG * HONEY_PER_WAX; events.capped++;
            }
          }
          break;
        }
      }
      // ---- tally
      const fr = frames[fOf[i]];
      if (s >= S_EMPTY) { built++; fr.built++; if (zone[i] !== Z_BROOD) fr.storeBuilt++; }
      switch (s) {
        case S_BUILDING: building++; fr.building++; break;
        case S_EMPTY:
          fr.empty++;
          if (zone[i] !== Z_BROOD) freeStore += 1;
          break;
        case S_EGG: eggs++; fr.brood++; used++; break;
        case S_LARVA: larvae++; fr.brood++; used++; break;
        case S_PUPA: pupae++; fr.brood++; used++; break;
        case S_NECTAR: {
          honey += hon[i]; nectar += nec[i];
          const fl = (hon[i] + nec[i] * NECTAR_TO_HONEY) / CELL_HONEY_MG;
          if (zone[i] !== Z_BROOD) freeStore += Math.max(0, 1 - fl);
          if (fl >= 0.5) { used++; if (zone[i] !== Z_BROOD) fr.storeUsed++; }
          if (nec[i] * NECTAR_TO_HONEY <= (1 - RIPE) * (hon[i] + nec[i] * NECTAR_TO_HONEY)) { cHoney++; fr.honey++; } else { cNectar++; fr.nectar++; }
          break;
        }
        case S_CAPPED: honey += hon[i]; cHoney++; cCapped++; fr.honey++; fr.capped++; fr.storeUsed++; used++; break;
        case S_POLLEN: pollen += pol[i]; cPollen++; fr.pollen++; fr.storeUsed++; used++; break;
      }
    }
    cnt.honey = honey; cnt.nectar = nectar; cnt.pollen = pollen; cnt.built = built; cnt.building = building;
    cnt.eggs = eggs; cnt.larvae = larvae; cnt.pupae = pupae; cnt.cHoney = cHoney; cnt.cCapped = cCapped;
    cnt.cNectar = cNectar; cnt.cPollen = cPollen; cnt.used = used; cnt.freeStore = freeStore;
    colony.honeyToday += ripened;
    if (events.built) honeyHint = 0;
  }

  /** The colony eats: adults (more at night and in the cold, when they shiver
   *  to keep the nest warm), larvae, and the honey burnt to secrete wax. */
  function consume(dtH, now, temp, night) {
    const e = env(), flying = e && Number.isFinite(e.forage) ? e.forage : 0.5;
    const extra = (night ? NIGHT_EXTRA : 0) + Math.max(0, COLD_TEMP - temp) * COLD_EXTRA_PER_DEG;
    const adults = houseBees() * ADULT_REST_MG_H + foragerCount() * (ADULT_REST_MG_H + FLIGHT_MG_H * flying);
    const waxBurn = cnt.building * (WAX_PER_CELL_MG * HONEY_PER_WAX / BUILD_H) * colony.buildSpeed;
    const want = (adults * (1 + extra) + cnt.larvae * LARVA_HONEY_MG_H + waxBurn) * dtH + colony.waxDebt;
    colony.waxDebt = 0;
    const unmet = withdrawHoney(want, now);
    colony.honeyShort = M.approach(colony.honeyShort, unmet > want * 0.05 ? 1 : 0, 0.6, dtH);
    if (colony.honeyShort > 0.5 && !colony.starveWarned) {
      colony.starveWarned = true;
      milestone('starving', 0, 'The colony is starving — it needs a nectar flow');
    } else if (colony.honeyShort < 0.05 && colony.storesDays > 1.5) colony.starveWarned = false;
    const pWant = (cnt.larvae * LARVA_POLLEN_MG_H + houseBees() * NURSE_POLLEN_MG_H) * dtH;
    const pUnmet = withdrawPollen(pWant, now);
    const fed = (pUnmet > pWant * 0.3 ? 0.35 : 1) * (1 - 0.5 * colony.honeyShort);
    colony.larvaFed = M.approach(colony.larvaFed, fed, 0.8, dtH);
  }

  /** The queen lays centre-out in polished nest cells. Her rate follows the
   *  stores, the pollen supply, the warmth and how many nurses there are. */
  function lay(dtH, now, temp) {
    if (!queen.alive) { queen.laying = false; return; }
    const open = cnt.eggs + cnt.larvae;
    // a colony short of stores (or without a nectar flow for days) rears less brood
    const f = smooth(0.5, 3.5, colony.storesDays) * (0.55 + 0.45 * smooth(0, 3, colony.storesDays + colony.incomeEma / 40))
      * (0.25 + 0.75 * smooth(30, 200, cnt.pollen))
      * smooth(6, 14, temp)
      * clamp(houseBees() / (1 + open * 0.6), 0.25, 1)
      * (1 - colony.honeyShort);
    queen.rate = LAY_PER_DAY * f;
    colony.layAcc += (queen.rate * dtH) / 24;
    colony.spaceLimited = false;
    while (colony.layAcc >= 1) {
      const i = findLayCell(now);
      if (i < 0) { colony.spaceLimited = true; colony.layAcc = 0.999; break; }
      st[i] = S_EGG; timer[i] = 0; since[i] = now;
      queen.cell = i; queen.frame = fOf[i]; queen.eggsLaid++;
      colony.layAcc -= 1;
    }
    queen.laying = queen.rate > 2 && !colony.spaceLimited;
  }
  /** Up to `cap` polished, empty nest cells on a brood frame. */
  function cleanNestCells(fi, now, cap) {
    const order = layOrders[fi], cleanS = CLEAN_H * HOUR;
    let n = 0;
    for (let k = 0; k < order.length && n < cap; k++) if (st[order[k]] === S_EMPTY && now - since[order[k]] >= cleanS) n++;
    return n;
  }
  /** The queen works one frame at a time, centre-out, and favours the warm
   *  central frame: she returns to it as soon as it has room again. */
  /** One of the first few ready cells, centre-out, on a frame (or -1). */
  function pickNestCell(fi, now) {
    const order = layOrders[fi], cleanS = CLEAN_H * HOUR;
    let n = 0;
    for (let k = 0; k < order.length && n < 3; k++) {
      const i = order[k];
      if (st[i] === S_EMPTY && now - since[i] >= cleanS) cand[n++] = i;
    }
    return n ? cand[(rng() * n) | 0] : -1;
  }
  function findLayCell(now) {
    if (queen.frame !== CENTRAL_FRAME && cleanNestCells(CENTRAL_FRAME, now, QUEEN_RETURN_CELLS) >= QUEEN_RETURN_CELLS) queen.frame = CENTRAL_FRAME;
    const i = pickNestCell(queen.frame, now);
    if (i >= 0) return i;
    let best = -1, bestScore = 0;
    for (let fi = 0; fi < BROOD_FRAMES; fi++) {
      if (fi === queen.frame) continue;
      const score = cleanNestCells(fi, now, 999) * (fi === CENTRAL_FRAME ? 1.5 : 1);
      if (score > bestScore) { bestScore = score; best = fi; }
    }
    if (best < 0) return -1;
    queen.frame = best;
    return pickNestCell(best, now);
  }

  /** Comb is drawn when storage runs short during a nectar flow, or when the
   *  queen has nowhere to lay. Builders are house bees; wax costs honey. Once
   *  started, the work carries on (into the night, as real colonies do) until
   *  there is comfortable room again; builders join a few cells at a time, so
   *  the comb grows as a working front. */
  function build(now) {
    const stores = honeyEq();
    colony.buildSpeed = stores > BUILD_RESERVE_MG ? 1 : 0.25;
    if (buildPtr >= buildQueue.length) { colony.drawing = false; return; }
    const headroom = Math.max(STORE_HEADROOM_CELLS, (colony.incomeEma * 14) / CELL_HONEY_MG * 0.6);
    if (stores < BUILD_RESERVE_MG) colony.drawing = false;
    else if (colony.drawing) colony.drawing = cnt.freeStore < headroom * HEADROOM_KEEP;
    else colony.drawing = cnt.freeStore < headroom && colony.incomeEma > FLOW_MIN_MG_H;
    if (!(colony.drawing || colony.spaceLimited) || stores < BUILD_RESERVE_MG) return;
    const maxBuilding = clamp(Math.floor(houseBees() / BUILDERS_PER_CELL), MIN_BUILDING, MAX_BUILDING);
    let active = cnt.building, started = 0;
    while (active < maxBuilding && started < BUILD_STARTS_PER_TICK && buildPtr < buildQueue.length) {
      const i = buildQueue[buildPtr++];
      if (st[i] !== S_UNBUILT) continue;
      st[i] = S_BUILDING; timer[i] = 0; since[i] = now; active++; started++;
    }
    cnt.building = active;
  }

  /** Emergence, house-bee maturation into foragers, and mortality. House bees
   *  mature sooner when foragers are scarce (as real colonies re-balance). */
  function population(dtH, now) {
    const B = BH.Bees;
    for (let k = 0; k < events.emerged; k++) {
      colony.houseQ.push(now);
      colony.bornToday++; colony.bornTotal++;
      BH.events.emit('beeBorn', { house: true });
    }
    if (events.emerged && !milestones.firstBorn) {
      milestones.firstBorn = true;
      milestone('firstBorn', 1, 'A new bee chewed her way out of her cell');
    }
    const pop = houseBees() + foragerCount();
    const share = foragerCount() / Math.max(1, pop);
    // many foragers (their pheromone) hold the young back as nurses and builders, so a colony
    // that lost its brood in a long rain keeps enough house bees to recover
    const adj = share < 0.3 ? 0.7 : 1 + 0.35 * smooth(0.5, 0.62, share) + 3 * smooth(0.62, 0.8, share);
    const matureS = HOUSE_DAYS * 24 * HOUR * adj;
    const q = colony.houseQ;
    while (colony.houseHead < q.length && now - q[colony.houseHead] >= matureS) becomeForager(now - q[colony.houseHead++]);
    // natural losses (much higher when starving); starving colonies also drop brood
    const starve = 1 + STARVE_DEATH_MULT * colony.honeyShort;
    colony.houseDeathAcc += houseBees() * HOUSE_DEATH_PER_DAY * starve * dtH / 24;
    while (colony.houseDeathAcc >= 1 && colony.houseHead < q.length) { colony.houseHead++; colony.houseDeathAcc -= 1; colony.diedToday++; }
    if (colony.abstractForagers > 0) {
      colony.abstractDeathAcc += colony.abstractForagers * ABSTRACT_DEATH_PER_DAY * dtH / 24;
      while (colony.abstractDeathAcc >= 1 && colony.abstractForagers >= 1) { colony.abstractForagers--; colony.abstractDeathAcc -= 1; colony.diedToday++; }
    }
    if (colony.honeyShort > 0.6 && cnt.larvae > 0) {
      colony.larvaLossAcc += cnt.larvae * 0.15 * dtH;
      for (let fi = 0; fi < BROOD_FRAMES && colony.larvaLossAcc >= 1; fi++) {
        const order = layOrders[fi];
        for (let k = order.length - 1; k >= 0 && colony.larvaLossAcc >= 1; k--) {
          const i = order[k];
          if (st[i] === S_LARVA) { st[i] = S_EMPTY; timer[i] = 0; since[i] = now; colony.larvaLossAcc -= 1; }
        }
      }
    }
    if (colony.houseHead > 512) { q.splice(0, colony.houseHead); colony.houseHead = 0; }
    // foragers beyond the entity cap become entities again when there is room
    if (B && colony.abstractForagers >= 1 && B.list && B.list.length < maxEntities()) {
      colony.abstractForagers--; spawnForager(HOUSE_DAYS * 24 * HOUR + rng() * 48 * HOUR);
    }
  }
  function maxEntities() { const B = BH.Bees; return B && Number.isFinite(B.maxEntities) ? B.maxEntities : DEFAULT_MAX_ENTITIES; }
  function spawnForager(ageS) {
    const B = BH.Bees;
    if (!B || typeof B.spawn !== 'function' || !B.list || B.list.length >= maxEntities()) return false;
    try { B.spawn({ age: ageS }); return true; } catch (err) {
      if (!warnedSpawn) { warnedSpawn = true; console.warn('[BH] Hive: Bees.spawn failed; keeping foragers abstract', err); }
      return false;
    }
  }
  function becomeForager(ageS) { if (!spawnForager(ageS)) colony.abstractForagers++; }

  /** Foragers beyond the entity cap still forage: they bring nectar at the
   *  rate the visible foragers are achieving right now. */
  function abstractIncome(dtS, now) {
    const n = Math.floor(colony.abstractForagers);
    if (n < 1 || colony.perForagerMgS <= 0) return;
    const e = env(), forage = e && Number.isFinite(e.forage) ? e.forage : 1;
    const got = storeNectar(n * colony.perForagerMgS * dtS * forage, now);
    colony.nectarToday += got; colony.depositEq += got * NECTAR_TO_HONEY;
  }

  function pollenDailyNeed() { return cnt.larvae * LARVA_POLLEN_MG_H * 24 + houseBees() * NURSE_POLLEN_MG_H * 24 + 20; }
  function computeNeeds() {
    const daily = (houseBees() * ADULT_REST_MG_H + foragerCount() * (ADULT_REST_MG_H + FLIGHT_MG_H * 0.5)) * 24 * 1.15
      + cnt.larvae * LARVA_HONEY_MG_H * 24 + 1;
    colony.storesDays = honeyEq() / daily;
    // colonies keep hoarding while there is room; the urgency only eases with big stores
    let nectar = clamp(1.05 - colony.storesDays / 30, 0.55, 1);
    // room to store it: free cells, plus comb under construction (a colony short of builders fills up)
    if (canGrow()) nectar *= 0.15 + 0.85 * smooth(0, 30, cnt.freeStore + cnt.building * 2);
    else nectar *= smooth(BOUND_FREE[0] * 0.4, BOUND_FREE[1] * 0.7, cnt.freeStore); // (nearly) honey-bound: forage only to fill what frees up
    needsState.nectar = nectar;
    needsState.pollen = clamp(1.1 - cnt.pollen / pollenDailyNeed() / 3, 0.08, 1);
  }

  // =====================================================================
  // Supers & milestones
  // =====================================================================
  function milestone(kind, value, text, extra) { BH.events.emit('milestone', extra ? Object.assign({ kind, value, text }, extra) : { kind, value, text }); }

  function addSuper() {
    if (supers >= MAX_SUPERS) return false;
    supers++;
    Hive.supers = supers;
    for (let s = 0; s < SUPER_FRAMES; s++) addFrame(supers, s, SUPER_ROWS);
    rebuildOrders();
    tallyBoxes();
    world.superAnim = 0;
    statsVersion = -1;
    milestone('super', supers, supers === 1
      ? 'A honey super was added to the hive — room for the surplus!'
      : 'Honey super #' + supers + ' was added — the hive now stands ' + (supers + 1) + ' boxes tall');
    return true;
  }
  /** Per-box totals of the frames' tallies (box 0 = brood box). */
  const boxes = [];
  function tallyBoxes() {
    for (let b = 0; b <= supers; b++) {
      const r = boxes[b] || (boxes[b] = { name: b === 0 ? 'Brood box' : 'Super ' + b, kind: b === 0 ? 'brood' : 'super', built: 0, count: 0, honey: 0, capped: 0, storeCells: 0, storeBuilt: 0, storeUsed: 0 });
      r.built = r.count = r.honey = r.capped = r.storeCells = r.storeBuilt = r.storeUsed = 0;
    }
    boxes.length = supers + 1;
    for (let k = 0; k < frames.length; k++) {
      const f = frames[k], r = boxes[f.box];
      r.built += f.built; r.count += f.count; r.honey += f.honey; r.capped += f.capped;
      r.storeCells += f.storeCells; r.storeBuilt += f.storeBuilt; r.storeUsed += f.storeUsed;
    }
  }
  /** Can the comb still grow: foundation left to draw, or a super still to come? */
  function canGrow() { return buildPtr < buildQueue.length || cnt.building > 0 || supers < MAX_SUPERS; }
  /** Like a beekeeper: a new super goes on once the top box is drawn out and
   *  filling up (or simply once the stores have grown past the next mark). */
  function checkSupers() {
    if (supers >= MAX_SUPERS) return;
    const top = boxes[supers];
    if ((top.built >= top.count * SUPER_DRAWN[supers] && top.storeUsed >= top.storeBuilt * SUPER_USED) || cnt.honey >= SUPER_HONEY_G[supers] * 1000) addSuper();
  }
  /** Honey-bound: every cell drawn and nearly every one full. Told once per
   *  episode, so the viewer knows to harvest (or the beekeeper will). */
  function checkBound() {
    if (!colony.bound && !canGrow() && cnt.freeStore < BOUND_FREE[0]) {
      colony.bound = true;
      if (!milestones.fullTold) { milestones.fullTold = true; milestone('full', supers, 'Honey-bound — harvest the supers to make room'); }
    } else if (colony.bound && (canGrow() || cnt.freeStore > BOUND_FREE[1])) colony.bound = false;
    if (milestones.fullTold && cnt.freeStore > BOUND_FREE[1] * 4) milestones.fullTold = false;   // re-arm once there is real room again
  }
  function supersCapped() {
    let cells = 0, capped = 0;
    for (let b = 1; b < boxes.length; b++) { cells += boxes[b].count; capped += boxes[b].capped; }
    return cells ? capped / cells : 0;
  }
  /** The supers are mostly sealed honey and the colony is (nearly) out of room. */
  function harvestReady() {
    return supers >= MAX_SUPERS && !canGrow() && cnt.freeStore < HARVEST_FREE_CELLS && supersCapped() >= HARVEST_CAPPED;
  }
  function checkMilestones() {
    const g = cnt.honey / 1000;
    while (milestones.honey < HONEY_MILESTONES.length && g >= HONEY_MILESTONES[milestones.honey]) {
      const v = HONEY_MILESTONES[milestones.honey++];
      // after a harvest the stores climb the same rungs again: say so, rather than a new record
      if (v <= milestones.harvestPeak) milestone('honey', v, 'Honey stores are back up to ' + v + ' g since the harvest', { afterHarvest: true });
      else milestone('honey', v, 'Honey stores reached ' + v + ' g');
    }
    if (g > milestones.honeyPeak) milestones.honeyPeak = g;
    const pop = houseBees() + foragerCount();
    while (milestones.pop < POP_MILESTONES.length && pop >= POP_MILESTONES[milestones.pop]) {
      const v = POP_MILESTONES[milestones.pop++];
      milestone('population', v, 'The colony has grown to ' + v + ' bees');
    }
    if (events.capped && !milestones.firstCapped) {
      milestones.firstCapped = true;
      milestone('firstCapped', 1, 'The first new honey cell has been sealed with wax');
    }
    for (let b = 0; b <= supers; b++) {
      const fr = boxes[b].built / boxes[b].count, label = b === 0 ? 'The brood box' : 'Super ' + b;
      for (const step of [0.5, 1]) {
        const key = b + ':' + step;
        if (milestones.comb[key] || fr < step) continue;
        milestones.comb[key] = true;
        milestone('comb', step, step < 1 ? label + ' comb is half drawn out' : label + ' comb is completely drawn out');
      }
    }
  }
  /** Mark milestones the starting colony already satisfies as done (silently). */
  function primeMilestones() {
    const g = cnt.honey / 1000, pop = houseBees() + foragerCount() + INITIAL_FORAGERS * (entityForagers() ? 0 : 1);
    while (milestones.honey < HONEY_MILESTONES.length && g >= HONEY_MILESTONES[milestones.honey]) milestones.honey++;
    while (milestones.pop < POP_MILESTONES.length && pop >= POP_MILESTONES[milestones.pop]) milestones.pop++;
    milestones.honeyPeak = Math.max(milestones.honeyPeak, g);
    const fr = frames[0].built + frames[1].built + frames[2].built;
    const tot = frames[0].count + frames[1].count + frames[2].count;
    if (fr / tot >= 0.5) milestones.comb['0:0.5'] = true;
  }

  // =====================================================================
  // Dances, recruitment, needs
  // =====================================================================
  /** Compass bearing (radians clockwise from north) of a world vector; y is south. */
  const bearing = (dx, dy) => Math.atan2(dx, -dy);
  function sunAzimuth() {
    const s = env() && env().sun;
    return s && (s.dirX || s.dirY) ? bearing(s.dirX, s.dirY) : Math.PI;   // default: due south
  }
  function pruneDances(now) {
    for (let k = dances.length - 1; k >= 0; k--) if (dances[k].until < now) dances.splice(k, 1);
  }

  function shiftTime(delta) {
    if (!(delta > 0)) return;
    const q = colony.houseQ;
    for (let k = colony.houseHead; k < q.length; k++) q[k] += delta;
    for (let i = 0; i < cellCount; i++) since[i] += delta;
    for (const d of dances) { d.start += delta; d.until += delta; }
    colony.lastSim = BH.sim.time;
  }

  // =====================================================================
  // Simulation entry points
  // =====================================================================
  function tick(dtS, now) {
    const dtH = dtS / HOUR;
    const e = env();
    const temp = ambientTemp(), night = e ? !!e.isNight : false, rain = e ? e.rain || 0 : 0;
    const fanning = smooth(21, 27, temp);
    const ripenK = RIPEN_RATE * (0.7 + 0.5 * smooth(10, 26, temp)) * (1 - 0.3 * rain) * (1 + 0.4 * fanning);
    const warmth = 0.75 + 0.25 * smooth(8, 16, temp);   // a chilled nest develops brood more slowly
    events.built = events.capped = events.emerged = 0;

    // income bookkeeping (EMA over ~3 in-game hours) and traffic
    const a = 1 - Math.exp(-dtH / 3);
    colony.incomeEma += (colony.depositEq / dtH - colony.incomeEma) * a;
    const ent = entityForagers();
    if (ent > 0) colony.perForagerMgS += (colony.entityDeposit / ent / dtS - colony.perForagerMgS) * a;
    colony.traffic += (colony.arrivals / dtS - colony.traffic) * (1 - Math.exp(-dtS / 4));
    colony.depositEq = colony.entityDeposit = colony.arrivals = 0;

    abstractIncome(dtS, now);
    scanCells(dtH, now, ripenK, warmth);
    tallyBoxes();
    consume(dtH, now, temp, night);
    lay(dtH, now, temp);
    build(now);
    population(dtH, now);
    computeNeeds();
    checkSupers();
    checkBound();
    checkMilestones();
    pruneDances(now);
    if (events.built) BH.events.emit('cellBuilt', { count: events.built });
    if (events.capped) BH.events.emit('cellCapped', { count: events.capped });
    colony.version++;
  }

  function buildStats() {
    const hb = houseBees(), fo = foragerCount();
    const brood = cnt.eggs + cnt.larvae + cnt.pupae;
    if (cnt.built > colony.cellsDrawn) colony.cellsDrawn = cnt.built;
    const bx = boxes.map((b) => ({ name: b.name, kind: b.kind, built: b.built, count: b.count, honey: b.honey, capped: b.capped }));
    return {
      honey: cnt.honey / 1000, nectarStored: cnt.nectar / 1000, pollen: cnt.pollen / 1000, wax: colony.wax / 1000,
      cellsBuilt: cnt.built, cellsTotal: cellCount, cellsHoney: cnt.cHoney, cellsCapped: cnt.cCapped,
      cellsNectar: cnt.cNectar, cellsPollen: cnt.cPollen, cellsBrood: brood,
      eggs: cnt.eggs, larvae: cnt.larvae, pupae: cnt.pupae, brood,
      population: hb + fo, houseBees: hb, foragers: fo,
      nectarToday: colony.nectarToday / 1000, depositedTodayG: colony.nectarToday / 1000, honeyToday: colony.honeyToday / 1000,
      queen: { alive: queen.alive, laying: queen.laying, frame: queen.frame, eggsLaid: queen.eggsLaid, rate: queen.rate },
      // against every cell the hive can ever hold, so it never drops when a super goes on
      combProgress: cnt.built / MAX_CELLS,
      cellsDrawn: colony.cellsDrawn, boxes: bx, honeyBound: colony.bound,
      // the most honey the stores have held (g), and that peak when the last harvest was taken (0 = none yet)
      honeyPeak: Math.max(milestones.honeyPeak, cnt.honey / 1000), honeyPeakAtHarvest: milestones.harvestPeak,
      // additions
      supers, cellsBuilding: cnt.building, abstractForagers: Math.floor(colony.abstractForagers),
      pollenToday: colony.pollenToday / 1000, bornToday: colony.bornToday, diedToday: colony.diedToday,
      bornTotal: colony.bornTotal, storesDays: colony.storesDays, traffic: colony.traffic,
      dances: dances.length, needs: { nectar: needsState.nectar, pollen: needsState.pollen },
      capacity: (cellCount * CELL_HONEY_MG) / 1000, status: statusText(),
    };
  }

  function statusText() {
    const e = env();
    if (colony.honeyShort > 0.5) return 'Hungry — the stores are almost gone';
    if (colony.bound) return 'Honey-bound — harvest the supers to make room';
    if (e && e.isNight) return cnt.nectar > 500 ? 'Clustered for the night, ripening nectar' : 'Clustered for the night';
    if (e && e.rain > 0.3) return 'Waiting out the rain';
    if (e && e.forage > 0.4 && colony.nectarToday <= 0 && BH.sim.hour < 12) {   // (a clock jump into the afternoon is not 'the first loads')
      const B = BH.Bees, c = B && typeof B.counts === 'function' ? B.counts() : null;
      if (c && c.outside > 0) return 'Foragers are out — the first loads are on their way';
    }
    if (needsState.pollen > 0.75 && cnt.larvae > 10) return 'Short of pollen for the brood';
    if (ambientTemp() > 25) return 'Fanning hard to cool the hive';
    if (cnt.building > 4) return 'Drawing out new comb';
    if (e && e.forage > 0.4) return 'Busy foraging';
    return 'Tending the brood';
  }

  // =====================================================================
  // The hive in the world
  // =====================================================================
  // Everything below is drawn in "hive units" around the front-base centre and
  // scaled by HIVE_SCALE, so the hero of the garden has some presence.
  const HIVE_SCALE = 1.45;
  // Where the bees meet the hive, in hive units above the base line: they touch
  // down on the landing board's front lip and walk up into the entrance slot.
  // Hive.entrance is derived from these, so it follows the scale.
  const BOARD_LIP_H = 2.1, SLOT_H = 9.6;
  const BOX_HW = 23;                 // half width of a box
  const STAND_H = 10;                // brood box bottom above the ground
  const BROOD_BOX_H = 24, SUPER_BOX_H = 12;
  const FASCIA_H = 4, GABLE_H = 8, ROOF_DEPTH = 12, ROOF_OVER = 3.5;
  const FOOT_DEPTH = 14;             // depth of the ground footprint (shadow)
  const BOX_PAINT = ['#f2d27a', '#b9d6b1', '#a9c9e2', '#f0bfae'];
  const ROOF_RED = '#c8553d';
  const WOOD = '#9c6b3f', WOOD_DARK = '#6e4527', WOOD_LIGHT = '#c0905e';
  const SHADOW_COLOR = '#203418', SHADOW_ALPHA = 0.3, MAX_SHADOW_LEN = 1.8;
  // observation windows: glass rect (box-local) and the comb crop they show
  const WIN_BROOD = { x: -13, y: -21.5, w: 26, h: 12, frameSlot: 1, c0: 3, cols: 14, r0: 2, rows: 7 };
  const WIN_SUPER = { x: -12.5, y: -9, w: 25, h: 6, frameSlot: 1, c0: 3, cols: 14, r0: 1, rows: 3 };
  const BEE_WORLD_LEN = 6.7 / HIVE_SCALE; // hive units: the board's walkers match the flying bees
  const paintWorldBeeWalk = (c) => paintBee(c, BEE_WORLD_LEN, 'walk');
  const paintWorldBeeFan = (c) => paintBee(c, BEE_WORLD_LEN, 'fan');
  const BOX_KEYS = ['hive.box.0', 'hive.box.1', 'hive.box.2', 'hive.box.3'];
  const boxPainters = [];            // one sprite painter per box (0 = brood box)
  function boxPainter(b) {
    return boxPainters[b] || (boxPainters[b] = b === 0
      ? (c) => paintBox(c, BROOD_BOX_H, BOX_PAINT[0], true, 11)
      : (c) => paintBox(c, SUPER_BOX_H, BOX_PAINT[b], false, 11 + b * 7));
  }

  const world = {
    superAnim: 1,                    // 0..1 progress of the "new super" animation (1 = idle)
    walkers: [], spawnAcc: 0,
    windows: [],                     // per box: cached comb texture
  };
  for (let k = 0; k < 10; k++) world.walkers.push({ on: false, x: 0, y: 0, a: 0, tx: 0, ty: 0, v: 0, out: false, fade: 1 });

  function stackTop(sup) { return STAND_H + BROOD_BOX_H + SUPER_BOX_H * sup; }
  function hiveHeight() { return stackTop(supers) + FASCIA_H + GABLE_H + ROOF_DEPTH; }

  // ---------------------------------------------------------------- art
  function woodGrain(c, x0, y0, w, h, color, seed, n) {
    c.strokeStyle = color; c.lineWidth = 0.25;
    for (let k = 0; k < n; k++) {
      const y = y0 + h * M.hash(seed + k * 31), x = x0 + w * M.hash(seed + k * 17) * 0.7, len = w * (0.2 + 0.5 * M.hash(seed + k * 7));
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + len * 0.5, y + 0.4 * (M.hash(seed + k) - 0.5), x + len, y); c.stroke();
    }
  }

  function paintStand(c) {
    // back legs peek out beside the box; bricks keep the feet dry
    c.fillStyle = WOOD_DARK;
    c.fillRect(-21, -15, 2.6, 7); c.fillRect(18.4, -15, 2.6, 7);
    for (const sx of [-1, 1]) {
      const x = sx * 19.5;
      c.fillStyle = '#a65a43'; c.fillRect(x - 3.2, -1.6, 6.4, 2.6);
      c.fillStyle = '#c47458'; c.fillRect(x - 3.2, -1.6, 6.4, 0.8);
      c.fillStyle = 'rgba(60,30,20,0.35)'; c.fillRect(x - 0.2, -1.6, 0.4, 2.6);
      const g = c.createLinearGradient(x - 1.6, 0, x + 1.6, 0);
      g.addColorStop(0, WOOD_LIGHT); g.addColorStop(1, WOOD_DARK);
      c.fillStyle = g; c.fillRect(x - 1.6, -9, 3.2, 7.6);
    }
    const rg = c.createLinearGradient(0, -10, 0, -7.2);
    rg.addColorStop(0, '#a87547'); rg.addColorStop(1, '#6e4527');
    c.fillStyle = rg; c.fillRect(-25.5, -10, 51, 2.8);
    c.fillStyle = 'rgba(255,230,190,0.35)'; c.fillRect(-25.5, -10, 51, 0.5);
    c.fillStyle = 'rgba(40,20,10,0.5)';
    for (const x of [-24, 24]) { c.beginPath(); c.arc(x, -8.6, 0.35, 0, TAU); c.fill(); }
  }

  function paintBoard(c) {
    // the landing board: a worn, honey-stained slope up to the entrance
    c.beginPath(); c.moveTo(-15.5, -10); c.lineTo(15.5, -10); c.lineTo(18.5, -3); c.lineTo(-18.5, -3); c.closePath();
    const g = c.createLinearGradient(0, -10, 0, -3);
    g.addColorStop(0, '#b8875a'); g.addColorStop(1, '#d6ad78');
    c.fillStyle = g; c.fill();
    c.save(); c.clip();
    woodGrain(c, -18, -9.6, 36, 6.4, 'rgba(110,70,40,0.35)', 51, 9);
    const st2 = c.createRadialGradient(0, -9.6, 0.5, 0, -9.6, 9);
    st2.addColorStop(0, 'rgba(150,95,30,0.5)'); st2.addColorStop(1, 'rgba(150,95,30,0)');
    c.fillStyle = st2; c.fillRect(-12, -10, 24, 7);
    c.restore();
    c.fillStyle = '#8a5a33'; c.beginPath(); c.moveTo(-18.5, -3); c.lineTo(18.5, -3); c.lineTo(18.5, -1.4); c.lineTo(-18.5, -1.4); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,235,200,0.4)'; c.fillRect(-18.5, -3.2, 37, 0.45);
  }

  function paintDaisy(c, x, y, s) {
    c.fillStyle = 'rgba(255,253,245,0.92)';
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU;
      c.beginPath(); c.ellipse(x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.75, s * 0.36, a, 0, TAU); c.fill();
    }
    c.fillStyle = '#e9a92b'; c.beginPath(); c.arc(x, y, s * 0.55, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(90,140,60,0.8)'; c.lineWidth = 0.45;
    c.beginPath(); c.moveTo(x, y + s * 1.6); c.quadraticCurveTo(x - s * 0.4, y + s * 3, x + s * 0.2, y + s * 4.2); c.stroke();
    c.fillStyle = 'rgba(100,150,70,0.85)';
    c.beginPath(); c.ellipse(x - s * 0.8, y + s * 3, s * 0.8, s * 0.35, -0.6, 0, TAU); c.fill();
  }

  /** A painted box face (origin: bottom-centre of the front face). */
  function paintBox(c, h, paint, isBrood, seed) {
    const x0 = -BOX_HW, w = BOX_HW * 2, y0 = -h;
    const g = c.createLinearGradient(x0, y0, BOX_HW, 0);
    g.addColorStop(0, C.shade(paint, 0.2)); g.addColorStop(0.55, paint); g.addColorStop(1, C.shade(paint, -0.14));
    c.fillStyle = g; c.fillRect(x0, y0, w, h);
    // brush texture
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
    for (let k = 0; k < 26; k++) {
      const yy = y0 + h * M.hash(seed + k * 13), xx = x0 + w * M.hash(seed + k * 29) - 4;
      c.strokeStyle = M.hash(seed + k) < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(90,60,20,0.07)';
      c.lineWidth = 0.35 + M.hash(seed + k * 3) * 0.4;
      c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + 6 + 10 * M.hash(seed + k * 5), yy + 0.2); c.stroke();
    }
    // plank seams
    c.strokeStyle = 'rgba(80,50,20,0.22)'; c.lineWidth = 0.35;
    const seams = isBrood ? [-h * 0.5] : [];
    for (const yy of seams) { c.beginPath(); c.moveTo(x0, yy); c.lineTo(BOX_HW, yy); c.stroke(); }
    // finger joints at the corners
    const jh = h / Math.max(2, Math.round(h / 4));
    for (let yy = y0, k = 0; yy < -0.01; yy += jh, k++) {
      if (k % 2) continue;
      c.fillStyle = 'rgba(120,80,40,0.16)';
      c.fillRect(x0, yy, 1.8, jh); c.fillRect(BOX_HW - 1.8, yy, 1.8, jh);
    }
    // chipped paint showing bare wood
    for (let k = 0; k < 4; k++) {
      const xx = x0 + 2 + (w - 4) * M.hash(seed * 3 + k * 11), yy = y0 + 1 + (h - 2) * M.hash(seed * 5 + k * 19);
      c.fillStyle = 'rgba(176,130,82,0.5)';
      c.beginPath(); c.ellipse(xx, yy, 0.5 + M.hash(seed + k * 23) * 0.7, 0.3, 0.3, 0, TAU); c.fill();
    }
    c.restore();
    // rim highlight and the dark gap at the bottom
    c.fillStyle = 'rgba(255,250,235,0.5)'; c.fillRect(x0, y0, w, 0.7);
    c.fillStyle = 'rgba(60,35,15,0.45)'; c.fillRect(x0, -0.6, w, 0.6);
    c.fillStyle = 'rgba(60,35,15,0.25)'; c.fillRect(BOX_HW - 0.6, y0, 0.6, h);
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x0, y0, 0.5, h);
    // observation window frame (the glass itself is drawn live)
    const win = isBrood ? WIN_BROOD : WIN_SUPER;
    const t = 1.3;
    c.fillStyle = 'rgba(70,40,15,0.3)'; c.fillRect(win.x - t + 0.4, win.y - t + 0.5, win.w + t * 2, win.h + t * 2);
    c.fillStyle = WOOD_LIGHT; c.fillRect(win.x - t, win.y - t, win.w + t * 2, win.h + t * 2);
    c.fillStyle = 'rgba(255,240,210,0.5)'; c.fillRect(win.x - t, win.y - t, win.w + t * 2, 0.4);
    c.fillStyle = 'rgba(90,55,25,0.45)'; c.fillRect(win.x - t, win.y + win.h + t - 0.4, win.w + t * 2, 0.4);
    c.fillStyle = '#3d2614'; c.fillRect(win.x, win.y, win.w, win.h);
    c.fillStyle = 'rgba(50,30,10,0.5)';
    for (const [xx, yy] of [[win.x - t * 0.5, win.y - t * 0.5], [win.x + win.w + t * 0.5, win.y - t * 0.5], [win.x - t * 0.5, win.y + win.h + t * 0.5], [win.x + win.w + t * 0.5, win.y + win.h + t * 0.5]]) {
      c.beginPath(); c.arc(xx, yy, 0.28, 0, TAU); c.fill();
    }
    if (isBrood) {
      // folk-art daisies flanking the window, and the entrance slot
      paintDaisy(c, -18.2, -17.5, 1.25);
      paintDaisy(c, 18.2, -15.8, 1.05);
      c.fillStyle = 'rgba(255,253,245,0.85)';
      for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(-19 + k * 0.9, -5.5 - (k % 2) * 0.6, 0.32, 0, TAU); c.fill(); }
      const eg = c.createLinearGradient(0, -2.8, 0, 0);
      eg.addColorStop(0, '#0f0904'); eg.addColorStop(1, '#2e1b0d');
      c.fillStyle = 'rgba(255,240,200,0.45)'; c.fillRect(-9.6, -3.4, 19.2, 0.5);
      c.fillStyle = eg;
      c.beginPath(); c.moveTo(-9, -2.8); c.lineTo(9, -2.8); c.lineTo(9, 0); c.lineTo(-9, 0); c.closePath(); c.fill();
    }
  }

  function paintRoof(c) {
    const ex = BOX_HW + ROOF_OVER, yF = -FASCIA_H, yA = yF - GABLE_H, D = ROOF_DEPTH;
    // two roof planes receding behind the gable: lit from the upper left
    const plane = (sx, base, dark) => {
      c.beginPath(); c.moveTo(sx * ex, yF); c.lineTo(0, yA); c.lineTo(0, yA - D); c.lineTo(sx * ex, yF - D); c.closePath();
      const g = c.createLinearGradient(sx * ex, yF - D, 0, yA - D * 0.5);
      g.addColorStop(0, C.shade(base, dark ? -0.25 : -0.05)); g.addColorStop(1, C.shade(base, dark ? -0.1 : 0.12));
      c.fillStyle = g; c.fill();
      c.save(); c.clip();
      // fish-scale shingles. Courses run front-to-back (parallel to the eaves)
      // and are laid from the eave up, each course's rounded butts lapping
      // over the course below.
      const courses = 6, tiles = 4;
      for (let k = 0; k < courses; k++) {
        const u0 = k / courses, u1 = (k + 1) / courses;
        const xa = sx * ex * (1 - u0), xb = sx * ex * (1 - u1);
        const yfa = lerp(yF, yA, u0), yfb = lerp(yF, yA, u1);
        const bulge = (xa - xb) * 0.55, off = (k % 2) * 0.5;
        for (let j = -1; j <= tiles; j++) {
          const v0 = ((j + off) / tiles) * D, v1 = ((j + 1 + off) / tiles) * D;
          const ym = yfa - (v0 + v1) / 2;
          const tile = () => {
            c.beginPath();
            c.moveTo(xb, yfb - v0); c.lineTo(xa, yfa - v0);
            c.quadraticCurveTo(xa + bulge, ym, xa, yfa - v1);
            c.lineTo(xb, yfb - v1); c.closePath();
          };
          // the shadow each butt casts on the course below
          c.save(); c.translate(sx * 0.45, 0.35); tile(); c.fillStyle = 'rgba(70,18,8,0.3)'; c.fill(); c.restore();
          const tone = M.hash(k * 37 + j * 11 + (sx > 0 ? 500 : 0));
          tile(); c.fillStyle = C.shade(base, (dark ? -0.2 : 0.04) + (tone - 0.5) * 0.18 + u0 * 0.06); c.fill();
          c.strokeStyle = dark ? 'rgba(255,170,140,0.18)' : 'rgba(255,205,170,0.4)'; c.lineWidth = 0.35;
          c.beginPath(); c.moveTo(xa, yfa - v0); c.quadraticCurveTo(xa + bulge, ym, xa, yfa - v1); c.stroke();
        }
      }
      // a little moss by the eave
      for (let k = 0; k < 5; k++) {
        c.fillStyle = 'rgba(110,140,60,' + (0.35 + 0.3 * M.hash(k * 3 + (sx > 0 ? 9 : 0))) + ')';
        c.beginPath(); c.arc(sx * (ex - 1 - 2.5 * M.hash(k + 40)), yF - 1 - D * M.hash(k * 7 + 3), 0.4 + 0.4 * M.hash(k), 0, TAU); c.fill();
      }
      c.restore();
    };
    plane(-1, ROOF_RED, false);
    plane(1, ROOF_RED, true);
    // ridge cap
    c.strokeStyle = '#8e3a28'; c.lineWidth = 2.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, yA); c.lineTo(0, yA - D); c.stroke();
    c.strokeStyle = 'rgba(255,190,150,0.45)'; c.lineWidth = 0.6;
    c.beginPath(); c.moveTo(-0.6, yA - 0.3); c.lineTo(-0.6, yA - D + 0.3); c.stroke();
    // gable face with vertical boards and a hexagonal vent
    c.beginPath(); c.moveTo(-ex + 1, yF); c.lineTo(0, yA + 0.8); c.lineTo(ex - 1, yF); c.closePath();
    const gg = c.createLinearGradient(-ex, yA, ex, yF);
    gg.addColorStop(0, '#fbf3df'); gg.addColorStop(1, '#e6d6b4');
    c.fillStyle = gg; c.fill();
    c.save(); c.clip();
    c.strokeStyle = 'rgba(120,90,50,0.2)'; c.lineWidth = 0.3;
    for (let x = -ex + 4; x < ex; x += 3.4) { c.beginPath(); c.moveTo(x, yF); c.lineTo(x, yA); c.stroke(); }
    c.restore();
    hexPath(c, 0, yF - GABLE_H * 0.42, 1.9); c.fillStyle = '#c0905e'; c.fill();
    hexPath(c, 0, yF - GABLE_H * 0.42, 1.25); c.fillStyle = '#2c1a0c'; c.fill();
    // verge boards & finial
    c.strokeStyle = 'rgba(70,40,20,0.35)'; c.lineWidth = 2; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-ex - 0.4, yF + 0.8); c.lineTo(0, yA + 0.6); c.lineTo(ex + 0.4, yF + 0.8); c.stroke();
    c.strokeStyle = '#f4ead4'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-ex - 0.4, yF + 0.3); c.lineTo(0, yA); c.lineTo(ex + 0.4, yF + 0.3); c.stroke();
    c.fillStyle = WOOD; c.beginPath(); c.arc(0, yA - 0.9, 1.1, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,230,190,0.6)'; c.beginPath(); c.arc(-0.35, yA - 1.25, 0.4, 0, TAU); c.fill();
    // fascia: the roof's rim box
    const fg = c.createLinearGradient(0, yF, 0, 0);
    fg.addColorStop(0, '#f1e5cb'); fg.addColorStop(1, '#d9c6a0');
    c.fillStyle = fg; c.fillRect(-ex, yF, ex * 2, FASCIA_H);
    c.fillStyle = 'rgba(80,50,25,0.4)'; c.fillRect(-ex, -0.5, ex * 2, 0.5);
    c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(-ex, yF, ex * 2, 0.45);
    c.fillStyle = '#b8873f';
    c.beginPath(); c.ellipse(0, yF + FASCIA_H * 0.5, 2.3, 1.1, 0, 0, TAU); c.fill();
    c.fillStyle = '#5a3c1c'; c.font = 'bold 1.5px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('1', 0, yF + FASCIA_H * 0.5 + 0.05);
  }

  function paintAO(c) {
    c.save(); c.scale(1, 0.36);
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 34);
    g.addColorStop(0, 'rgba(32,52,24,0.5)'); g.addColorStop(0.55, 'rgba(32,52,24,0.26)'); g.addColorStop(1, 'rgba(32,52,24,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 34, 0, TAU); c.fill();
    c.restore();
    // tight contact shade right under the stand
    c.fillStyle = 'rgba(32,40,20,0.28)';
    c.beginPath(); c.ellipse(0, 4.5, 25, 3.2, 0, 0, TAU); c.fill();
  }

  // ---------------------------------------------------------------- bee art (shared by world & comb view)
  /** A dorsal-view honey bee facing +x, centred on its body, length L.
   *  kind: walk (wings folded) · head (head hidden in a cell) · fan / buzz
   *  (wings a blur) · queen (long abdomen, marked thorax). */
  function paintBee(c, L, kind) {
    const isQueen = kind === 'queen', headIn = kind === 'head', blur = kind === 'fan' || kind === 'buzz';
    const abx = isQueen ? -0.25 * L : -0.17 * L, arx = isQueen ? 0.41 * L : 0.3 * L, ary = isQueen ? 0.15 * L : 0.165 * L;
    c.lineCap = 'round'; c.lineJoin = 'round';
    // soft contact shadow on the comb
    c.fillStyle = 'rgba(40,20,5,0.22)';
    c.beginPath(); c.ellipse(abx * 0.6 + 0.04 * L, 0.06 * L, arx + 0.26 * L, ary * 1.3, 0, 0, TAU); c.fill();
    // legs
    c.strokeStyle = '#3b2a18'; c.lineWidth = 0.022 * L;
    const legs = headIn ? [[0.07, -0.05, -0.2, -0.2, 0.25], [0.12, 0.1, 0.04, 0.19, 0.24]]
      : [[0.07, -0.05, -0.2, -0.2, 0.25], [0.12, 0.1, 0.04, 0.19, 0.24], [0.16, 0.26, 0.33, 0.14, 0.17]];
    for (const sy of [-1, 1]) {
      for (const lg of legs) {
        c.beginPath(); c.moveTo(lg[0] * L, sy * 0.05 * L); c.lineTo(lg[1] * L, sy * lg[3] * L); c.lineTo(lg[2] * L, sy * lg[4] * L); c.stroke();
      }
    }
    if (!headIn) {
      // antennae and head with big compound eyes
      c.strokeStyle = '#2a1d12'; c.lineWidth = 0.02 * L;
      for (const sy of [-1, 1]) {
        c.beginPath(); c.moveTo(0.37 * L, sy * 0.03 * L); c.quadraticCurveTo(0.47 * L, sy * 0.05 * L, 0.5 * L, sy * 0.14 * L); c.stroke();
      }
      c.fillStyle = '#2d2015'; c.beginPath(); c.ellipse(0.32 * L, 0, 0.075 * L, 0.1 * L, 0, 0, TAU); c.fill();
      c.fillStyle = '#17100a';
      for (const sy of [-1, 1]) { c.beginPath(); c.ellipse(0.31 * L, sy * 0.068 * L, 0.055 * L, 0.035 * L, 0, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.beginPath(); c.arc(0.3 * L, -0.08 * L, 0.014 * L, 0, TAU); c.fill();
    }
    // abdomen: golden with dark bands
    c.save();
    c.beginPath(); c.ellipse(abx, 0, arx, ary, 0, 0, TAU);
    const ag = c.createRadialGradient(abx + arx * 0.2, -ary * 0.4, ary * 0.1, abx, 0, arx);
    if (isQueen) { ag.addColorStop(0, '#f5c35a'); ag.addColorStop(0.6, '#d9902e'); ag.addColorStop(1, '#9a5a1c'); }
    else { ag.addColorStop(0, '#ffdc6e'); ag.addColorStop(0.6, '#f0b23a'); ag.addColorStop(1, '#b27420'); }
    c.fillStyle = ag; c.fill(); c.clip();
    c.fillStyle = isQueen ? 'rgba(70,40,15,0.75)' : 'rgba(48,30,14,0.92)';
    const bands = isQueen ? 5 : 3;
    for (let k = 0; k < bands; k++) {
      const x = abx + arx * (0.32 - k * (isQueen ? 0.27 : 0.34));
      c.beginPath(); c.ellipse(x, 0, arx * 0.08, ary * 1.2, 0, 0, TAU); c.fill();
    }
    c.fillRect(abx - arx, -ary, arx * 0.26, ary * 2);
    c.fillStyle = 'rgba(255,245,205,0.32)';
    c.beginPath(); c.ellipse(abx + arx * 0.15, -ary * 0.45, arx * 0.55, ary * 0.25, 0, 0, TAU); c.fill();
    c.restore();
    // fuzzy thorax
    const tg = c.createRadialGradient(0.12 * L, -0.04 * L, 0.01 * L, 0.15 * L, 0, 0.13 * L);
    tg.addColorStop(0, headIn ? '#b07a38' : '#d6a052'); tg.addColorStop(1, '#7a4c1c');
    c.fillStyle = tg; c.beginPath(); c.arc(0.15 * L, 0, 0.125 * L, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(245,205,130,0.55)'; c.lineWidth = 0.012 * L;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU;
      c.beginPath(); c.moveTo(0.15 * L + Math.cos(a) * 0.11 * L, Math.sin(a) * 0.11 * L); c.lineTo(0.15 * L + Math.cos(a) * 0.145 * L, Math.sin(a) * 0.145 * L); c.stroke();
    }
    if (isQueen) { c.fillStyle = '#fbfbf6'; c.beginPath(); c.arc(0.15 * L, 0, 0.045 * L, 0, TAU); c.fill(); }
    // wings
    if (blur) {
      for (const [ang, al, rx, ry] of [[0.85, 0.2, 0.3, 0.17], [0.45, 0.24, 0.3, 0.15], [1.25, 0.12, 0.27, 0.15]]) {
        c.fillStyle = 'rgba(236,244,255,' + al + ')';
        for (const sy of [-1, 1]) { c.beginPath(); c.ellipse(0.02 * L - Math.cos(ang) * 0.16 * L, sy * Math.sin(ang) * 0.16 * L, rx * L, ry * L, sy * ang, 0, TAU); c.fill(); }
      }
    } else {
      const wl = isQueen ? 0.22 : 0.27;
      for (const sy of [-1, 1]) {
        c.beginPath(); c.ellipse(-0.06 * L, sy * 0.075 * L, wl * L, 0.08 * L, sy * 0.14, 0, TAU);
        c.fillStyle = 'rgba(232,242,255,0.46)'; c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 0.012 * L; c.stroke();
        c.strokeStyle = 'rgba(80,95,120,0.3)'; c.lineWidth = 0.008 * L;
        c.beginPath(); c.moveTo(0.1 * L, sy * 0.05 * L); c.lineTo(-0.25 * L, sy * 0.11 * L); c.stroke();
      }
    }
  }

  // ---------------------------------------------------------------- observation windows
  function windowSpec(box) { return box === 0 ? WIN_BROOD : WIN_SUPER; }
  function windowFrame(box) {
    for (let k = 0; k < frames.length; k++) if (frames[k].box === box && frames[k].slot === windowSpec(box).frameSlot) return frames[k];
    return null;
  }
  const WIN_STATE_COL = {
    [S_UNBUILT]: '#e6d39f', [S_BUILDING]: '#f6ebc9', [S_EMPTY]: '#c29455', [S_EGG]: '#b88a4c',
    [S_LARVA]: '#f4ecdc', [S_PUPA]: '#c78f4d', [S_CAPPED]: '#f3d58c',
  };
  function windowCellColor(i) {
    const s = st[i];
    if (s === S_NECTAR) {
      const rt = ripenessOf(i), f = clamp(fillOf(i), 0, 1);
      return C.mix(C.mix('#f3dc8e', '#e1901e', rt), '#c29455', (1 - f) * 0.6);
    }
    if (s === S_POLLEN) return pollenColors[pcol[i]].color;
    if (s === S_EMPTY && tint[i] === 0) return '#e2c288';
    return WIN_STATE_COL[s];
  }
  /** The comb seen through a box's window: a small texture repainted cell by
   *  cell when the model changes (checked a few times per second). */
  function updateWindow(box, res, realTime) {
    const spec = windowSpec(box), f = windowFrame(box);
    if (!f) return null;
    let win = world.windows[box];
    const W = Math.ceil(spec.w * res), H = Math.ceil(spec.h * res);
    if (!win || win.res !== res || win.frame !== f.index) {
      const canvas = win && win.canvas.width >= W && win.canvas.height >= H ? win.canvas : BH.makeCanvas(W, H);
      win = world.windows[box] = { canvas, ctx: canvas.getContext('2d'), res, frame: f.index, keys: new Int32Array(spec.cols * spec.rows).fill(-1), checked: -1, W, H, full: true };
    }
    if (!win.full && realTime - win.checked < 0.25) return win;
    win.checked = realTime;
    const c = win.ctx;
    const cw = W / (spec.cols + 0.5), r = cw / SQ3;
    const oy = (H - (spec.rows * 1.5 + 0.5) * r) / 2;
    if (win.full) { c.fillStyle = '#e9cf8e'; c.fillRect(0, 0, win.canvas.width, win.canvas.height); }
    for (let rr = 0; rr < spec.rows; rr++) {
      const row = spec.r0 + rr;
      for (let cc = 0; cc < spec.cols; cc++) {
        const col = spec.c0 + cc, i = f.start + row * f.cols + col;
        const key = visualKey(i), slot = rr * spec.cols + cc;
        if (!win.full && win.keys[slot] === key) continue;
        win.keys[slot] = key;
        const x = (cc + 0.5 + (row & 1) * 0.5) * cw, y = oy + r + rr * 1.5 * r;
        hexPath(c, x, y, r * 1.02); c.fillStyle = st[i] === S_UNBUILT ? '#e6d39f' : '#efd896'; c.fill();
        const s = st[i];
        if (s === S_UNBUILT) { hexPath(c, x, y, r * 0.8); c.strokeStyle = 'rgba(150,110,50,0.4)'; c.lineWidth = Math.max(0.6, r * 0.1); c.stroke(); continue; }
        hexPath(c, x, y, r * 0.8); c.fillStyle = windowCellColor(i); c.fill();
        if (r < 2) continue;
        if (s === S_NECTAR || s === S_CAPPED) {
          c.fillStyle = s === S_CAPPED ? 'rgba(255,255,255,0.45)' : 'rgba(255,250,225,0.7)';
          c.beginPath(); c.arc(x - r * 0.28, y - r * 0.28, r * 0.17, 0, TAU); c.fill();
        } else if (s === S_EGG) {
          c.fillStyle = '#fffdf4'; c.beginPath(); c.ellipse(x, y, r * 0.12, r * 0.28, 0.3, 0, TAU); c.fill();
        } else if (s === S_LARVA) {
          c.strokeStyle = 'rgba(200,180,140,0.7)'; c.lineWidth = r * 0.12;
          c.beginPath(); c.arc(x, y, r * 0.32, 0.6, 5.2); c.stroke();
        } else if (s === S_PUPA) {
          c.fillStyle = 'rgba(255,225,170,0.35)'; c.beginPath(); c.arc(x - r * 0.2, y - r * 0.22, r * 0.25, 0, TAU); c.fill();
        }
      }
    }
    win.full = false;
    return win;
  }

  function drawWindowGlass(ctx, x, y, spec, win, dark, t) {
    if (win) ctx.drawImage(win.canvas, 0, 0, win.W, win.H, x, y, spec.w, spec.h);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, spec.w, spec.h); ctx.clip();
    // the frame's shadow on the glass and two reflection streaks
    ctx.fillStyle = 'rgba(60,32,12,0.32)'; ctx.fillRect(x, y, spec.w, spec.h * 0.16); ctx.fillRect(x, y, spec.w * 0.04, spec.h);
    const sweep = (t * 0.08) % 1;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(x + spec.w * 0.12, y); ctx.lineTo(x + spec.w * 0.3, y); ctx.lineTo(x + spec.w * 0.14, y + spec.h); ctx.lineTo(x - spec.w * 0.04, y + spec.h);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(x + spec.w * 0.36, y); ctx.lineTo(x + spec.w * 0.41, y); ctx.lineTo(x + spec.w * 0.25, y + spec.h); ctx.lineTo(x + spec.w * 0.2, y + spec.h);
    ctx.closePath(); ctx.fill();
    if (sweep < 0.25) {
      // an occasional glint gliding across the glass
      const gx = x + spec.w * (sweep / 0.25) * 1.4 - spec.w * 0.2;
      ctx.fillStyle = 'rgba(255,255,240,' + (0.22 * Math.sin((sweep / 0.25) * Math.PI)) + ')';
      ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + 3, y); ctx.lineTo(gx - 1, y + spec.h); ctx.lineTo(gx - 4, y + spec.h); ctx.closePath(); ctx.fill();
    }
    if (dark > 0.05) {
      // the warm interior glows through the glass at night
      ctx.fillStyle = 'rgba(255,170,70,' + (0.28 * dark) + ')';
      ctx.fillRect(x, y, spec.w, spec.h);
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- landing-board life
  function updateWalkers(dt, sim) {
    const e = env(), night = e ? e.isNight : false;
    const speedRatio = Math.max(1, (sim ? sim.speed : 1) / Math.min(sim ? sim.speed : 1, 2));
    // arrivals per animation second, in and out alike
    const rate = night ? 0 : Math.min(5, colony.traffic * speedRatio * 1.6);
    world.spawnAcc += rate * dt;
    while (world.spawnAcc >= 1) {
      world.spawnAcc -= 1;
      let w = null;
      for (const k of world.walkers) if (!k.on) { w = k; break; }
      if (!w) { world.spawnAcc = 0; break; }
      w.on = true; w.out = Math.random() < 0.5; w.fade = 0;
      w.v = rand(3.5, 6);
      if (w.out) { w.x = rand(-7, 7); w.y = -9.6; w.tx = rand(-15, 15); w.ty = -3.4; }
      else { w.x = rand(-14, 14); w.y = -3.4; w.tx = rand(-7, 7); w.ty = -9.8; }
      w.a = Math.atan2(w.ty - w.y, w.tx - w.x);
    }
    for (const w of world.walkers) {
      if (!w.on) continue;
      const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy);
      w.fade = Math.min(1, w.fade + dt * 4);
      if (d < 0.4) { w.on = false; continue; }
      const want = Math.atan2(dy, dx);
      w.a += clamp(M.wrapAngle(want - w.a), -5 * dt, 5 * dt);
      const step = Math.min(d, w.v * dt * (0.7 + 0.3 * Math.sin(w.x * 3 + w.y)));
      w.x += Math.cos(w.a) * step; w.y += Math.sin(w.a) * step;
    }
  }

  /** Landing-board life, in hive units around the front-base centre. */
  function drawBoardBees(ctx, view, pxScale) {
    const e = env(), night = e ? e.isNight : false, t = view.time, hx = 0, hy = 0;
    const walk = BH.sprites.get('hive.bee.walk', BEE_WORLD_LEN * 1.3, BEE_WORLD_LEN * 0.7, BEE_WORLD_LEN * 0.7, BEE_WORLD_LEN * 0.35, pxScale, paintWorldBeeWalk);
    const fan = BH.sprites.get('hive.bee.fan', BEE_WORLD_LEN * 1.3, BEE_WORLD_LEN * 0.8, BEE_WORLD_LEN * 0.7, BEE_WORLD_LEN * 0.4, pxScale, paintWorldBeeFan);
    // guards flank the entrance, facing out; one stays on duty at night
    const guards = night ? 1 : 2;
    for (let k = 0; k < guards; k++) {
      const sx = k ? 1 : -1;
      const a = Math.PI / 2 + sx * 0.35 + Math.sin(t * 0.9 + k * 2) * 0.25;
      BH.sprites.draw(ctx, walk, hx + sx * 10.8, hy - 8.4, a, 0.95);
    }
    // fanners on warm afternoons: heads to the slot, wings a blur
    const temp = ambientTemp();
    if (!night && (temp > 22.5 || (temp > 19 && cnt.nectar > 3000))) {
      const n = temp > 25 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const x = (k - (n - 1) / 2) * 5.5;
        const spr = Math.sin(t * 40 + k) > 0 ? fan : walk;
        BH.sprites.draw(ctx, spr, hx + x, hy - 6.4 + (k % 2) * 0.6, -Math.PI / 2 + (k - 1) * 0.12, 0.95);
      }
    }
    for (const w of world.walkers) {
      if (!w.on) continue;
      const wob = Math.sin(t * 22 + w.x) * 0.1;
      if (w.fade < 1) ctx.globalAlpha = w.fade;
      BH.sprites.draw(ctx, walk, hx + w.x, hy + w.y, w.a + wob, 0.92);
      ctx.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------- the drawable
  function drawHive(ctx, view) {
    const s = view.scale * HIVE_SCALE, hx = 0, hy = 0;
    const e = env(), dark = e ? e.darkness || 0 : 0;
    if (world.superAnim < 1) world.superAnim = Math.min(1, world.superAnim + (view.dtReal || 0) / 1.8);
    updateWalkers(view.dtAnim || 0, BH.sim);
    const res = clamp(BH.sprites.bucket(s), 1, 8);
    ctx.save();
    ctx.translate(Hive.x, Hive.y); ctx.scale(HIVE_SCALE, HIVE_SCALE);

    const stand = BH.sprites.get('hive.stand', 56, 16, 28, 15.5, s, paintStand);
    BH.sprites.draw(ctx, stand, hx, hy);
    // brood box
    const by = hy - STAND_H;
    const brood = BH.sprites.get('hive.box.0', 48, BROOD_BOX_H + 1.5, 24, BROOD_BOX_H + 0.5, s, boxPainter(0));
    BH.sprites.draw(ctx, brood, hx, by);
    drawWindowGlass(ctx, hx + WIN_BROOD.x, by + WIN_BROOD.y, WIN_BROOD, updateWindow(0, res, view.realTime), dark, view.time);
    if (dark > 0.05) {
      ctx.fillStyle = 'rgba(255,175,70,' + (0.55 * dark) + ')';
      ctx.fillRect(hx - 8.6, by - 2.4, 17.2, 2.2);
    }
    // supers (the newest slides in from above while the roof lifts)
    const k = world.superAnim, anim = k < 1;
    const lift = anim ? Math.sin(Math.min(1, k * 1.25) * Math.PI) * 16 : 0;
    for (let b = 1; b <= supers; b++) {
      const sy = hy - stackTop(b - 1);
      let off = 0, alpha = 1;
      if (anim && b === supers) { const u = M.easeOut(clamp((k - 0.1) / 0.6, 0, 1)); off = -(1 - u) * 20; alpha = clamp(k * 3, 0, 1); }
      const spr = BH.sprites.get(BOX_KEYS[b], 48, SUPER_BOX_H + 1.5, 24, SUPER_BOX_H + 0.5, s, boxPainter(b));
      if (alpha < 1) ctx.globalAlpha = alpha;
      BH.sprites.draw(ctx, spr, hx, sy + off);
      drawWindowGlass(ctx, hx + WIN_SUPER.x, sy + off + WIN_SUPER.y, WIN_SUPER, updateWindow(b, res, view.realTime), dark, view.time + b);
      ctx.globalAlpha = 1;
    }
    // roof
    const roof = BH.sprites.get('hive.roof', 58, 30, 29, 28, s, paintRoof);
    BH.sprites.draw(ctx, roof, hx, hy - stackTop(supers) - lift);
    // landing board and its bees
    const board = BH.sprites.get('hive.board', 40, 12, 20, 11, s, paintBoard);
    BH.sprites.draw(ctx, board, hx, hy);
    if (view.lod >= 1) drawBoardBees(ctx, view, s);
    if (anim) drawSuperSparkles(ctx, hx, hy - stackTop(supers - 1) - SUPER_BOX_H * 0.5, k);
    ctx.restore();
  }
  function drawSuperSparkles(ctx, x, y, k) {
    const a = 1 - k;
    for (let n = 0; n < 14; n++) {
      const ang = n * 0.449 + 0.3, d = 10 + k * 26 + (n % 3) * 3;
      const px = x + Math.cos(ang) * d * 1.1, py = y + Math.sin(ang) * d * 0.7 - k * 6;
      const r = 1.2 + (n % 2);
      ctx.fillStyle = 'rgba(255,214,90,' + a + ')';
      ctx.beginPath(); ctx.moveTo(px, py - r); ctx.lineTo(px + r * 0.3, py); ctx.lineTo(px, py + r); ctx.lineTo(px - r * 0.3, py); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(px - r, py); ctx.lineTo(px, py + r * 0.3); ctx.lineTo(px + r, py); ctx.lineTo(px, py - r * 0.3); ctx.closePath(); ctx.fill();
    }
  }
  const hiveDrawable = { kind: 'hive', x: 0, y: 0, draw: drawHive };

  // ---------------------------------------------------------------- shadow
  const shadowMask = { canvas: null, ctx: null };
  const HULL_N = 12;
  const hullX = new Float64Array(HULL_N), hullY = new Float64Array(HULL_N), hullIdx = new Int32Array(HULL_N);
  const outIdx = new Int32Array(HULL_N * 2);
  /** Convex hull (monotone chain) of the first n points; returns the count written to outIdx. */
  function hullCross(o, a, b) { return (hullX[a] - hullX[o]) * (hullY[b] - hullY[o]) - (hullY[a] - hullY[o]) * (hullX[b] - hullX[o]); }
  function hull(n) {
    const idx = hullIdx;
    for (let k = 0; k < n; k++) {
      let j = k;
      while (j > 0 && (hullX[idx[j - 1]] > hullX[k] || (hullX[idx[j - 1]] === hullX[k] && hullY[idx[j - 1]] > hullY[k]))) { idx[j] = idx[j - 1]; j--; }
      idx[j] = k;
    }
    let m = 0;
    for (let k = 0; k < n; k++) { while (m >= 2 && hullCross(outIdx[m - 2], outIdx[m - 1], idx[k]) <= 0) m--; outIdx[m++] = idx[k]; }
    for (let k = n - 2, t = m + 1; k >= 0; k--) { while (m >= t && hullCross(outIdx[m - 2], outIdx[m - 1], idx[k]) <= 0) m--; outIdx[m++] = idx[k]; }
    return m - 1;
  }
  let hullN = 0;
  function hullAdd(x, y, h, sx, sy) { hullX[hullN] = x + sx * h; hullY[hullN] = y + sy * h; hullN++; }

  /** From afar the hive is the hub of the garden: a soft honey-gold warmth on
   *  the ground round the entrance, as strong as the traffic through it. */
  const GLOW_R = 96, GLOW_ZOOM = [0.95, 0.65], GLOW_ALPHA = 0.34;
  let trafficGlow = null;
  function paintTrafficGlow() {
    const c = BH.makeCanvas(128, 128), g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,214,110,1)'); gr.addColorStop(0.35, 'rgba(255,201,74,0.65)'); gr.addColorStop(1, 'rgba(255,190,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return c;
  }
  function drawTrafficGlow(ctx, view) {
    const far = smooth(GLOW_ZOOM[0], GLOW_ZOOM[1], view.zoom);
    const e = env(), lit = e ? 1 - (e.darkness || 0) : 1;
    const a = GLOW_ALPHA * far * lit * smooth(0.3, 5, colony.traffic);
    if (a < 0.01) return;
    const E = Hive.entrance, r = GLOW_R;
    ctx.globalAlpha = a;
    ctx.drawImage(trafficGlow || (trafficGlow = paintTrafficGlow()), E.x - r, E.y + 8 - r * 0.62, r * 2, r * 1.24);
    ctx.globalAlpha = 1;
  }

  function drawShadows(ctx, view) {
    const hx = Hive.x, hy = Hive.y, S = HIVE_SCALE;
    if (!view.inView(hx, hy, 320)) return;
    drawTrafficGlow(ctx, view);
    const ao = BH.sprites.get('hive.ao', 72, 28, 36, 14, view.scale * S, paintAO);
    BH.sprites.draw(ctx, ao, hx, hy - 5 * S, 0, S);
    const sun = env() && env().sun;
    if (!sun || !(sun.shadowAlpha > 0.02)) return;
    let sx = sun.shadowX || 0, sy = sun.shadowY || 0;
    const len = Math.hypot(sx, sy);
    if (len > MAX_SHADOW_LEN) { sx *= MAX_SHADOW_LEN / len; sy *= MAX_SHADOW_LEN / len; }
    // The box stands on legs: its shadow is the prism from the box bottom to
    // the roof rim plus the roof ridge; the legs add two thin strokes.
    // Everything here is in hive units and scaled when blitted.
    const hBot = STAND_H, hTop = stackTop(supers) + FASCIA_H, hRidge = hTop + GABLE_H;
    const fx0 = -BOX_HW - 2, fx1 = BOX_HW + 2, fy0 = -FOOT_DEPTH, fy1 = 1;
    hullN = 0;
    hullAdd(fx0, fy0, hBot, sx, sy); hullAdd(fx1, fy0, hBot, sx, sy); hullAdd(fx1, fy1, hBot, sx, sy); hullAdd(fx0, fy1, hBot, sx, sy);
    hullAdd(fx0, fy0, hTop, sx, sy); hullAdd(fx1, fy0, hTop, sx, sy); hullAdd(fx1, fy1, hTop, sx, sy); hullAdd(fx0, fy1, hTop, sx, sy);
    hullAdd(0, fy0, hRidge, sx, sy); hullAdd(0, fy1, hRidge, sx, sy);
    const n = hullN, m = hull(n);
    let x0 = Math.min(fx0, -19.5), y0 = fy0, x1 = Math.max(fx1, 19.5), y1 = fy1;
    for (let k = 0; k < n; k++) { x0 = Math.min(x0, hullX[k]); x1 = Math.max(x1, hullX[k]); y0 = Math.min(y0, hullY[k]); y1 = Math.max(y1, hullY[k]); }
    x0 -= 4; y0 -= 4; x1 += 4; y1 += 4;
    const rs = clamp(view.scale * S * 0.35, 0.3, 0.9);
    const cw = Math.ceil((x1 - x0) * rs) + 2, ch = Math.ceil((y1 - y0) * rs) + 2;
    if (!shadowMask.canvas || shadowMask.canvas.width < cw || shadowMask.canvas.height < ch) {
      shadowMask.canvas = BH.makeCanvas(Math.max(cw, shadowMask.canvas ? shadowMask.canvas.width : 0), Math.max(ch, shadowMask.canvas ? shadowMask.canvas.height : 0));
      shadowMask.ctx = shadowMask.canvas.getContext('2d');
    }
    const c = shadowMask.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    // clear all of it: smoothing samples a pixel past the blitted sub-rect, and stale
    // shadow there (from a longer shadow earlier) shows as a faint outline
    c.clearRect(0, 0, shadowMask.canvas.width, shadowMask.canvas.height);
    c.setTransform(rs, 0, 0, rs, -x0 * rs, -y0 * rs);
    c.fillStyle = SHADOW_COLOR; c.strokeStyle = SHADOW_COLOR;
    c.beginPath();
    c.moveTo(hullX[outIdx[0]], hullY[outIdx[0]]);
    for (let k = 1; k < m; k++) c.lineTo(hullX[outIdx[k]], hullY[outIdx[k]]);
    c.closePath(); c.fill();
    c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-19.5, -0.5); c.lineTo(-19.5 + sx * hBot, -0.5 + sy * hBot);
    c.moveTo(19.5, -0.5); c.lineTo(19.5 + sx * hBot, -0.5 + sy * hBot);
    c.stroke();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = SHADOW_ALPHA * sun.shadowAlpha;
    ctx.drawImage(shadowMask.canvas, 0, 0, cw, ch, hx + x0 * S, hy + y0 * S, (cw / rs) * S, (ch / rs) * S);
    ctx.globalAlpha = 1;
  }

  // =====================================================================
  // Comb view
  // =====================================================================
  const WALL = ['#f8edca', '#efd38f', '#d2a05c'];        // fresh, golden, brood-darkened wax
  const PIT = ['#d6bd86', '#c39350', '#8a5a2a'];         // shadowed inner wall
  const FLOOR = ['#f3e3b8', '#e7c27a', '#ba8547'];       // lit cell floor
  const FOUNDATION = '#e8d296', FRESH_WAX = '#fcf3d6';
  const BEE_CU = 2.1;                                    // bee length in cell widths (real ≈ 2.4)
  const MAX_AGENTS = 56;
  const A_WALK = 0, A_WORK = 1, A_SHAKE = 2, A_REST = 3, A_FAN = 4, A_DANCE = 5, A_FOLLOW = 6, A_RETINUE = 7;
  const DANCE_ANCHORS = [[0.25, 0.72], [0.52, 0.8], [0.77, 0.7]];   // the dance floor: low on the comb, near the entrance
  const RETURN_S = 1.1;          // the return loop of a waggle circuit
  const WAGGLE_HZ = 13;

  const MAX_LAYERS = 4;
  const CV = {
    layers: [],
    tiles: new Map(),            // size key → (visual key → cell tile)
    sprites: new Map(),          // size key → (kind → bee sprite)
    scenes: [],                  // per frame: its bees, dancers and queen (views of several frames can coexist)
    time: 0,
  };
  /** The animated life on one frame, created the first time it is viewed. */
  function sceneFor(f) {
    let sc = CV.scenes[f.index];
    if (sc) return sc;
    sc = CV.scenes[f.index] = {
      frame: f.index, agents: [], slots: [null, null, null], retinue: [], last: NaN, fresh: true,
      queen: { present: false, x: 0, y: 0, a: 0, tx: 0, ty: 0, t: 0, mode: 0, cell: -1 },
    };
    for (let k = 0; k < MAX_AGENTS; k++) {
      sc.agents.push({ on: false, x: 0, y: 0, a: 0, mode: A_REST, t: 0, tx: 0, ty: 0, cell: -1, next: A_REST, nextT: 0, ph: Math.random() * 100, lead: null, slot: 0, dance: null, dd: 0, wag: 0, waggle: false });
    }
    return sc;
  }

  /** Visual identity of a cell: changes only when its picture must change. */
  function visualKey(i) {
    const s = st[i];
    let level = 0, ripe = 0, color = 0;
    if (s === S_BUILDING) level = 1 + Math.min(3, (timer[i] * 4) | 0);
    else if (s === S_LARVA) level = Math.min(3, ((timer[i] / LARVA_H) * 4) | 0);
    else if (s === S_NECTAR) {
      level = clamp(Math.round(fillOf(i) * 6), 1, 6);
      const r = ripenessOf(i);
      ripe = r >= RIPE ? 3 : Math.min(2, (r * 3) | 0);
    } else if (s === S_POLLEN) { level = 1 + Math.min(2, ((pol[i] / POLLEN_CELL_MG) * 3) | 0); color = pcol[i]; }
    return (((((s * 8 + level) * 4 + ripe) * 4 + tint[i]) * 4 + (vari[i] & 3)) * 64) + color;
  }

  // ---------------------------------------------------------------- layout
  /** Fit a frame (wooden bars + comb) into w×h CSS px. */
  function combLayout(w, h, f) {
    const combW = SQ3 * (f.cols + 0.5), combH = 1.5 * f.rows + 0.5;   // in hex radii
    const side = 1.0, top = 1.7, bottom = 0.9, lug = 2.4;
    const margin = Math.max(4, Math.min(w, h) * 0.035);
    const r = Math.max(1, Math.min((w - 2 * margin) / (combW + 2 * side + 2 * lug), (h - 2 * margin) / (combH + top + bottom)));
    const fw = (combW + 2 * side) * r, fh = (combH + top + bottom) * r;
    const fx = (w - fw) / 2, fy = (h - fh) / 2;
    return { w, h, r, cw: SQ3 * r, ox: fx + side * r, oy: fy + top * r, fx, fy, fw, fh, side: side * r, top: top * r, bottom: bottom * r, lug: lug * r, combW: combW * r, combH: combH * r };
  }
  const cellX = (L, i) => L.ox + cellU(i) * L.cw;
  const cellY = (L, i) => L.oy + cellV(i) * L.cw;

  // ---------------------------------------------------------------- cell tiles
  /** A cache per pixel size: a small and a large comb view can be on screen
   *  together without evicting each other's art; the oldest size goes first. */
  const MAX_SIZES = 3;
  function sizedCache(store, sizeKey) {
    let m = store.get(sizeKey);
    if (!m) {
      if (store.size >= MAX_SIZES) store.delete(store.keys().next().value);
      m = new Map();
      store.set(sizeKey, m);
    }
    return m;
  }
  const sizeKey = (px, dpr) => Math.round(px * 100) * 100 + Math.round(dpr * 10);

  function getTile(key, r, dpr) {
    const tiles = sizedCache(CV.tiles, sizeKey(r, dpr));
    let t = tiles.get(key);
    if (t) return t;
    const size = Math.ceil(r * 2.2 * dpr) + 2;
    const canvas = BH.makeCanvas(size, size);
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, size / 2, size / 2);
    paintCell(c, r, key);
    t = { canvas, size, half: size / 2 };
    if (tiles.size > 900) tiles.clear();
    tiles.set(key, t);
    return t;
  }

  /** Paint one cell (centred at 0,0, hex radius r) from its visual key. */
  function paintCell(c, r, key) {
    const color = key % 64; key = (key - color) / 64;
    const v = key % 4; key = (key - v) / 4;
    const t = key % 4; key = (key - t) / 4;
    const ripe = key % 4; key = (key - ripe) / 4;
    const level = key % 8; const s = (key - level) / 8;
    const seed = v * 977 + s * 131 + level * 17 + color * 7;
    hexPath(c, 0, 0, r * 1.05);
    if (s === S_UNBUILT) {
      // flat foundation sheet: only a faint embossed hexagon to guide the builders
      c.fillStyle = FOUNDATION; c.fill();
      c.lineWidth = Math.max(0.5, r * 0.06);
      hexPath(c, -r * 0.03, -r * 0.03, r * 0.84); c.strokeStyle = 'rgba(255,252,238,0.45)'; c.stroke();
      hexPath(c, r * 0.03, r * 0.03, r * 0.84); c.strokeStyle = 'rgba(160,122,62,0.16)'; c.stroke();
      return;
    }
    c.fillStyle = s === S_BUILDING ? FRESH_WAX : WALL[t]; c.fill();
    // lit crest of the wall
    hexPath(c, -r * 0.03, -r * 0.03, r * 0.92); c.lineWidth = r * 0.07; c.strokeStyle = 'rgba(255,251,236,0.45)'; c.stroke();
    // the recess: shadowed inner wall at the upper left, lit floor offset down-right
    const depth = s === S_BUILDING ? level / 5 : 1;
    const inner = r * (s === S_BUILDING ? 0.86 - 0.02 * level : 0.8);
    hexPath(c, 0, 0, inner);
    c.fillStyle = s === S_BUILDING ? C.mix(FOUNDATION, PIT[t], depth * 0.8) : PIT[t]; c.fill();
    c.save(); c.clip();
    const fg = c.createRadialGradient(inner * 0.25, inner * 0.3, inner * 0.1, inner * 0.1, inner * 0.15, inner * 1.1);
    fg.addColorStop(0, C.shade(FLOOR[t], 0.12)); fg.addColorStop(1, FLOOR[t]);
    hexPath(c, inner * 0.18 * depth, inner * 0.22 * depth, inner * 0.96);
    c.fillStyle = s === S_BUILDING ? C.mix(FOUNDATION, FLOOR[t], depth) : fg; c.fill();
    switch (s) {
      case S_EGG: paintEgg(c, r, v); break;
      case S_LARVA: paintLarva(c, r, level, v); break;
      case S_PUPA: paintCap(c, inner, seed, true); break;
      case S_CAPPED: paintCap(c, inner, seed, false); break;
      case S_NECTAR: paintLiquid(c, inner, level / 6, ripe / 3); break;
      case S_POLLEN: paintPollen(c, inner, level, pollenColors[color] ? pollenColors[color].color : '#e8c45a', seed); break;
    }
    c.restore();
  }
  function paintEgg(c, r, v) {
    c.save(); c.rotate((v - 1.5) * 0.35);
    c.fillStyle = '#fffdf6'; c.strokeStyle = 'rgba(170,150,110,0.45)'; c.lineWidth = Math.max(0.4, r * 0.025);
    c.beginPath(); c.ellipse(0, 0, r * 0.11, r * 0.28, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.ellipse(-r * 0.03, -r * 0.1, r * 0.035, r * 0.08, 0, 0, TAU); c.fill();
    c.restore();
  }
  /** A pearly C-shaped larva curled in a glistening pool of brood food. */
  function paintLarva(c, r, level, v) {
    const R = r * (0.13 + 0.075 * level), lw = r * (0.1 + 0.07 * level);
    const a0 = v * 1.57 + 0.6, span = 3.7 + 0.15 * level;
    const pool = R + lw * 0.85;
    const pg = c.createRadialGradient(-pool * 0.3, -pool * 0.3, 0, 0, 0, pool);
    pg.addColorStop(0, 'rgba(255,253,240,0.7)'); pg.addColorStop(1, 'rgba(250,238,205,0.35)');
    c.fillStyle = pg; c.beginPath(); c.arc(0, r * 0.03, pool, 0, TAU); c.fill();
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(170,150,115,0.55)'; c.lineWidth = lw * 1.18;
    c.beginPath(); c.arc(0, 0, R, a0, a0 + span); c.stroke();
    c.strokeStyle = '#fdfaf1'; c.lineWidth = lw;
    c.beginPath(); c.arc(0, 0, R, a0, a0 + span); c.stroke();
    // body segments
    c.strokeStyle = 'rgba(200,184,150,0.4)'; c.lineWidth = Math.max(0.35, lw * 0.1);
    c.beginPath();
    for (let k = 1; k < 8; k++) {
      const a = a0 + (k / 8) * span, i0 = R - lw * 0.4, i1 = R + lw * 0.4;
      c.moveTo(Math.cos(a) * i0, Math.sin(a) * i0); c.lineTo(Math.cos(a) * i1, Math.sin(a) * i1);
    }
    c.stroke();
    // glossy highlight along the outer curve and the tiny head
    c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = lw * 0.2;
    c.beginPath(); c.arc(0, 0, R + lw * 0.22, a0 + span * 0.25, a0 + span * 0.7); c.stroke();
    c.fillStyle = 'rgba(214,190,140,0.9)';
    c.beginPath(); c.arc(Math.cos(a0) * R, Math.sin(a0) * R, lw * 0.32, 0, TAU); c.fill();
  }
  /** Wax cap: tan and porous over brood, creamy white over honey. */
  function paintCap(c, inner, seed, brood) {
    const g = c.createRadialGradient(-inner * 0.3, -inner * 0.35, inner * 0.05, 0, 0, inner * 1.05);
    if (brood) { g.addColorStop(0, '#ebc68d'); g.addColorStop(0.55, '#c99252'); g.addColorStop(1, '#a06a35'); }
    else { g.addColorStop(0, '#fff6d8'); g.addColorStop(0.55, '#f6dc98'); g.addColorStop(1, '#e2b25a'); }
    hexPath(c, 0, 0, inner * 1.02); c.fillStyle = g; c.fill();
    for (let k = 0; k < 14; k++) {
      const a = M.hash(seed + k * 13) * TAU, d = Math.sqrt(M.hash(seed + k * 29)) * inner * 0.8;
      c.fillStyle = brood ? (k % 3 ? 'rgba(110,68,28,0.32)' : 'rgba(255,232,190,0.4)') : (k % 2 ? 'rgba(255,255,255,0.55)' : 'rgba(205,168,98,0.25)');
      c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, inner * (0.03 + 0.03 * M.hash(seed + k)), 0, TAU); c.fill();
    }
    if (!brood) { hexPath(c, inner * 0.05, inner * 0.06, inner * 0.95); c.strokeStyle = 'rgba(222,140,30,0.32)'; c.lineWidth = inner * 0.12; c.stroke(); }
    c.fillStyle = brood ? 'rgba(255,238,205,0.3)' : 'rgba(255,255,255,0.45)';
    c.beginPath(); c.ellipse(-inner * 0.25, -inner * 0.32, inner * 0.36, inner * 0.18, -0.5, 0, TAU); c.fill();
  }
  /** Nectar (pale, translucent) deepening to amber honey, pooled to its fill level. */
  function paintLiquid(c, inner, f, rt) {
    const rgb = C.mixRgb('#f8e7a2', '#de8c1c', rt);
    const al = 0.5 + 0.44 * rt;
    const top = f >= 0.99 ? -inner : inner - 2 * inner * f;
    const g = c.createLinearGradient(0, top, 0, inner);
    g.addColorStop(0, 'rgba(' + ((rgb[0] + 30) | 0) + ',' + ((rgb[1] + 25) | 0) + ',' + ((rgb[2] + 20) | 0) + ',' + al + ')');
    g.addColorStop(1, 'rgba(' + ((rgb[0] * 0.82) | 0) + ',' + ((rgb[1] * 0.75) | 0) + ',' + ((rgb[2] * 0.6) | 0) + ',' + Math.min(1, al + 0.08) + ')');
    c.fillStyle = g;
    if (f >= 0.99) { hexPath(c, 0, 0, inner * 1.02); c.fill(); }
    else { c.fillRect(-inner, top, inner * 2, inner * 2); }
    if (f >= 0.99) {
      // a full cell: a glossy dome catching the light
      c.fillStyle = 'rgba(255,248,215,0.45)';
      c.beginPath(); c.ellipse(-inner * 0.2, -inner * 0.38, inner * 0.5, inner * 0.2, -0.35, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.95)';
      c.beginPath(); c.ellipse(-inner * 0.42, -inner * 0.42, inner * 0.11, inner * 0.07, -0.6, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(120,60,10,' + (0.15 + 0.2 * rt) + ')'; c.lineWidth = inner * 0.08;
      hexPath(c, inner * 0.04, inner * 0.06, inner * 0.92); c.stroke();
    } else {
      // meniscus and a glint just under the surface
      c.strokeStyle = 'rgba(255,250,222,0.75)'; c.lineWidth = inner * 0.07;
      c.beginPath(); c.moveTo(-inner * 0.85, top + inner * 0.02); c.quadraticCurveTo(0, top + inner * 0.12, inner * 0.85, top + inner * 0.02); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.85)';
      c.beginPath(); c.ellipse(-inner * 0.38, top + inner * 0.22, inner * 0.1, inner * 0.05, -0.3, 0, TAU); c.fill();
    }
  }
  /** Bee bread: pollen pellets tamped flat into the cell — matte and granular. */
  function paintPollen(c, inner, level, color, seed) {
    const k = 0.66 + 0.11 * level, ox = inner * 0.08, oy = inner * 0.1;
    const g = c.createLinearGradient(-inner, -inner, inner, inner);
    g.addColorStop(0, C.shade(color, 0.22)); g.addColorStop(0.5, color); g.addColorStop(1, C.shade(color, -0.3));
    hexPath(c, ox, oy, inner * k); c.fillStyle = g; c.fill();
    c.strokeStyle = C.rgba(C.shade(color, -0.5), 0.35); c.lineWidth = inner * 0.08; c.stroke();
    for (let n = 0; n < 22; n++) {
      const a = M.hash(seed + n * 31) * TAU, d = Math.sqrt(M.hash(seed + n * 47)) * 0.78 * k;
      c.fillStyle = n % 3 ? C.rgba(C.shade(color, -0.3), 0.4) : C.rgba(C.shade(color, 0.4), 0.65);
      c.beginPath(); c.arc(ox + Math.cos(a) * inner * d, oy + Math.sin(a) * inner * d, inner * (0.045 + 0.03 * M.hash(seed + n)), 0, TAU); c.fill();
    }
  }

  // ---------------------------------------------------------------- cached layer
  function getLayer(w, h, dpr, f) {
    let ly = null;
    for (const L of CV.layers) if (L.w === w && L.h === h && L.dpr === dpr && L.frame === f.index) { ly = L; break; }
    if (!ly) {
      const canvas = BH.makeCanvas(Math.round(w * dpr), Math.round(h * dpr));
      ly = { w, h, dpr, canvas, ctx: canvas.getContext('2d'), frame: -1, keys: null, L: null, used: 0, count: 0, vignette: null };
      CV.layers.push(ly);
      if (CV.layers.length > MAX_LAYERS) CV.layers.sort((a, b) => b.used - a.used).pop();
    }
    ly.used = performance.now();
    if (ly.frame !== f.index || ly.count !== f.count) {
      ly.frame = f.index; ly.count = f.count;
      ly.L = combLayout(w, h, f);
      ly.keys = new Int32Array(f.count).fill(-1);
      const c = ly.ctx;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintInterior(c, ly.L, f);
    }
    return ly;
  }
  function refreshLayer(ly, f) {
    const c = ly.ctx, L = ly.L, dpr = ly.dpr;
    for (let k = 0; k < f.count; k++) {
      const i = f.start + k, key = visualKey(i);
      if (ly.keys[k] === key) continue;
      ly.keys[k] = key;
      const t = getTile(key, L.r, dpr);
      const dx = Math.round(cellX(L, i) * dpr - t.half), dy = Math.round(cellY(L, i) * dpr - t.half);
      c.drawImage(t.canvas, dx / dpr, dy / dpr, t.size / dpr, t.size / dpr);
    }
  }

  /** The hive interior and the wooden frame (cells are drawn on top). */
  function paintInterior(c, L, f) {
    const w = L.w, h = L.h, r = L.r;
    const bg = c.createRadialGradient(w * 0.45, h * 0.4, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    bg.addColorStop(0, '#4e3219'); bg.addColorStop(1, '#22130a');
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    // neighbouring frames' top bars glimpsed behind
    c.fillStyle = 'rgba(150,100,55,0.18)';
    c.fillRect(0, L.fy + L.top * 0.2, w, L.top * 0.5);
    // comb backing (fills hairline gaps between tiles)
    c.fillStyle = '#e4c681'; c.fillRect(L.ox - 1, L.oy - 1, L.combW + 2, L.combH + 2);
    // side and bottom bars
    const wood = (x, y, ww, hh, light) => {
      const g = c.createLinearGradient(x, y, x + ww, y + hh);
      g.addColorStop(0, light ? '#dcb27a' : '#c99a60'); g.addColorStop(1, light ? '#b98650' : '#9f7040');
      c.fillStyle = g; c.fillRect(x, y, ww, hh);
      woodGrain(c, x, y, ww, hh, 'rgba(110,70,35,0.25)', (x * 13 + y * 7) | 0, Math.max(3, (ww * hh) / (r * r * 3)) | 0);
    };
    wood(L.fx, L.oy - r * 0.2, L.side, L.combH + r * 0.2, false);
    wood(L.fx + L.fw - L.side, L.oy - r * 0.2, L.side, L.combH + r * 0.2, false);
    wood(L.fx, L.oy + L.combH, L.fw, L.bottom, false);
    // top bar with lugs resting on the hive walls
    const tx = L.fx - L.lug, tw = L.fw + 2 * L.lug, ty = L.fy, th = L.top;
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(tx + r * 0.2, ty + th, tw - r * 0.4, r * 0.35);
    wood(tx, ty, tw, th, true);
    c.fillStyle = 'rgba(255,240,210,0.35)'; c.fillRect(tx, ty, tw, Math.max(1, r * 0.12));
    // propolis stains in the corners and a pencilled frame mark
    for (const [x, y] of [[L.fx + L.side, L.oy], [L.fx + L.fw - L.side, L.oy], [L.fx + L.side, L.oy + L.combH], [L.fx + L.fw - L.side, L.oy + L.combH]]) {
      const pg = c.createRadialGradient(x, y, 0, x, y, r * 1.6);
      pg.addColorStop(0, 'rgba(120,50,20,0.55)'); pg.addColorStop(1, 'rgba(120,50,20,0)');
      c.fillStyle = pg; c.fillRect(x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2);
    }
    c.fillStyle = 'rgba(60,40,25,0.55)';
    c.font = 'italic 600 ' + Math.max(8, Math.round(th * 0.55)) + 'px ui-rounded, "Nunito", "Segoe UI", sans-serif';
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(f.short, L.fx + r * 0.8, ty + th * 0.55);
    c.fillStyle = 'rgba(40,25,10,0.5)';
    for (const x of [L.fx + L.side * 0.5, L.fx + L.fw - L.side * 0.5]) { c.beginPath(); c.arc(x, ty + th * 0.5, Math.max(0.8, r * 0.1), 0, TAU); c.fill(); }
  }

  // ---------------------------------------------------------------- bee sprites (comb view)
  function beeSprite(kind, Lpx, dpr) {
    const Lr = Math.max(4, Math.round(Lpx));
    const sprites = sizedCache(CV.sprites, sizeKey(Lr, dpr));
    let s = sprites.get(kind);
    if (s) return s;
    const L = kind === 'queen' ? Lr * 1.22 : Lr;
    const w = L * 1.3, h = L * 0.7, ox = L * 0.7, oy = L * 0.35;
    const canvas = BH.makeCanvas(Math.ceil(w * dpr), Math.ceil(h * dpr));
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
    paintBee(c, L, kind);
    s = { canvas, w: canvas.width / dpr, h: canvas.height / dpr, ox, oy };
    sprites.set(kind, s);
    return s;
  }
  /** Draw a sprite at (x, y) rotated by a, composed onto the caller's base transform. */
  function drawSprite(ctx, B, s, x, y, a) {
    const cs = Math.cos(a), sn = Math.sin(a);
    ctx.setTransform(B.a * cs + B.c * sn, B.b * cs + B.d * sn, B.c * cs - B.a * sn, B.d * cs - B.b * sn, B.a * x + B.c * y + B.e, B.b * x + B.d * y + B.f);
    ctx.drawImage(s.canvas, -s.ox, -s.oy, s.w, s.h);
  }

  // ---------------------------------------------------------------- comb-view bees
  function steer(a, tx, ty, dt, speed) {
    const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
    if (d < 0.12) return true;
    const diff = M.wrapAngle(Math.atan2(dy, dx) - a.a);
    a.a += clamp(diff, -4 * dt, 4 * dt);
    const sp = speed * (0.75 + 0.25 * Math.sin(a.ph + CV.time * 2.3)) * (Math.abs(diff) > 1.2 ? 0.3 : 1);
    const step = Math.min(d, sp * dt);
    a.x += Math.cos(a.a) * step; a.y += Math.sin(a.a) * step;
    return false;
  }
  function goTo(a, x, y, mode, t, cell) { a.mode = A_WALK; a.tx = x; a.ty = y; a.next = mode; a.nextT = t; a.cell = cell; }

  /** House-bee chores, picked from what the frame actually needs. */
  function chooseTask(a, f, W, H, now) {
    const r = Math.random();
    if (r < 0.64) {
      for (let tries = 0; tries < 8; tries++) {
        const i = f.start + ((Math.random() * f.count) | 0), s = st[i];
        let mode = -1, t = 0;
        if (s === S_LARVA) { mode = A_WORK; t = rand(3, 6); }                        // nursing
        else if (s === S_BUILDING) { mode = A_SHAKE; t = rand(4, 8); }               // drawing wax
        else if (s === S_NECTAR) { mode = A_WORK; t = rand(2, 5); }                  // storing / ripening
        else if (s === S_CAPPED && now - since[i] < 3 * HOUR) { mode = A_SHAKE; t = rand(3, 5); } // capping
        else if (s === S_PUPA && Math.random() < 0.35) { mode = A_REST; t = rand(4, 8); }        // incubating
        else if (s === S_EMPTY && zone[i] === Z_BROOD) { mode = A_WORK; t = rand(2, 4); }        // polishing for the queen
        else if (s === S_POLLEN && Math.random() < 0.5) { mode = A_WORK; t = rand(2, 4); }       // packing pollen
        if (mode >= 0) { goTo(a, cellU(i), cellV(i), mode, t, i); return; }
      }
    }
    if (r < 0.82) goTo(a, clamp(a.x + rand(-3, 3), 0.5, W - 0.5), clamp(a.y + rand(-2, 2), 0.5, H - 0.5), A_REST, rand(1, 3), -1);
    else if (r < 0.9 && f.box === 0 && ambientTemp() > 21) goTo(a, rand(1.5, W * 0.45), H - 0.7, A_FAN, rand(4, 9), -1);
    else { a.mode = A_REST; a.t = rand(1.5, 4); }
  }

  function freeAgent(sc, nearX, nearY) {
    let best = null, bd2 = Infinity;
    for (const a of sc.agents) {
      if (!a.on || a.mode === A_DANCE || a.mode === A_FOLLOW || a.mode === A_RETINUE) continue;
      const d = (a.x - nearX) * (a.x - nearX) + (a.y - nearY) * (a.y - nearY);
      if (d < bd2) { bd2 = d; best = a; }
    }
    return best;
  }
  function release(a) { if (!a) return; a.mode = A_REST; a.t = rand(0.5, 2); a.lead = null; a.dance = null; }

  /** Match on-screen dancers to the colony's live dances (brood box only:
   *  the dance floor is the comb near the entrance). */
  function syncDances(sc, f, W, H, now) {
    const allow = f.box === 0;
    for (let s = 0; s < sc.slots.length; s++) {
      const sl = sc.slots[s];
      if (!sl) continue;
      if (!allow || sl.dance.until < now || dances.indexOf(sl.dance) < 0 || !sl.dancer.on) {
        release(sl.dancer); for (const fl of sl.followers) release(fl);
        sc.slots[s] = null;
      }
    }
    if (!allow) return;
    for (let k = dances.length - 1; k >= 0; k--) {
      const d = dances[k];
      if (d.until < now || d.until - now < 1.5) continue;
      let taken = false;
      for (const sl of sc.slots) if (sl && sl.dance === d) taken = true;
      if (taken) continue;
      const s = sc.slots.indexOf(null);
      if (s < 0) break;
      const ax = DANCE_ANCHORS[s][0] * W, ay = DANCE_ANCHORS[s][1] * H;
      const dancer = freeAgent(sc, ax, ay);
      if (!dancer) break;
      dancer.mode = A_DANCE; dancer.dance = d; dancer.dd = -1;
      const followers = [];
      for (let j = 0; j < 3; j++) {
        const fl = freeAgent(sc, ax, ay);
        if (!fl) break;
        fl.mode = A_FOLLOW; fl.lead = dancer; fl.slot = j;
        followers.push(fl);
      }
      sc.slots[s] = { dance: d, dancer, followers, ax, ay };
    }
  }

  /** Waggle-dance kinematics: a straight waggle run along the encoded
   *  direction (up = toward the sun), then a return loop, alternating sides. */
  function danceGeom(d) {
    const run = clamp(d.runDur, 0.35, 2.6);
    const R = (0.8 + run * 1.25) * 0.5;
    return { run, R, ux: Math.sin(d.angle), uy: -Math.cos(d.angle) };
  }
  function updateDancer(a, sl, dt) {
    const d = sl.dance, g = danceGeom(d);
    if (a.dd < 0) {
      if (steer(a, sl.ax - g.ux * g.R, sl.ay - g.uy * g.R, dt, 2.6)) a.dd = 0;
      a.waggle = false;
      return;
    }
    a.dd += dt;
    const cycle = g.run + RETURN_S, p = a.dd % cycle, side = Math.floor(a.dd / cycle) % 2 ? 1 : -1;
    const px = -g.uy, py = g.ux;
    let U, V, hx, hy;
    if (p < g.run) {
      const s = p / g.run, w = Math.sin(p * TAU * WAGGLE_HZ);
      U = -g.R + 2 * g.R * s; V = w * 0.07;
      hx = g.ux; hy = g.uy;
      a.wag = w * 0.42; a.waggle = true;
    } else {
      const s = (p - g.run) / RETURN_S, phi = Math.PI * s;
      U = g.R * Math.cos(phi); V = side * g.R * 0.95 * Math.sin(phi);
      const dU = -Math.sin(phi), dV = side * 0.95 * Math.cos(phi);
      hx = dU * g.ux + dV * px; hy = dU * g.uy + dV * py;
      a.wag = 0; a.waggle = false;
    }
    a.x = sl.ax + U * g.ux + V * px; a.y = sl.ay + U * g.uy + V * py;
    a.a = Math.atan2(hy, hx);
  }
  const FOLLOW_OFF = [[-0.62, 0.42], [-0.62, -0.42], [-0.82, 0]];
  function updateFollower(a, dt) {
    const L = a.lead;
    if (!L || !L.on || L.mode !== A_DANCE) { release(a); return; }
    const o = FOLLOW_OFF[a.slot % 3], cs = Math.cos(L.a), sn = Math.sin(L.a);
    const tx = L.x + (o[0] * cs - o[1] * sn) * BEE_CU, ty = L.y + (o[0] * sn + o[1] * cs) * BEE_CU;
    a.x = M.approach(a.x, tx, 3.2, dt); a.y = M.approach(a.y, ty, 3.2, dt);
    a.a = M.angleLerp(a.a, Math.atan2(L.y - a.y, L.x - a.x), Math.min(1, dt * 6));
  }

  function syncQueen(sc, f, W, H) {
    const Q = sc.queen;
    const present = queen.alive && f.box === 0 && queen.frame === f.index;
    if (present && !Q.present) {
      const i = queen.cell >= 0 && fOf[queen.cell] === f.index ? queen.cell : -1;
      Q.x = i >= 0 ? cellU(i) : W * 0.5; Q.y = i >= 0 ? cellV(i) : H * 0.6;
      Q.tx = Q.x; Q.ty = Q.y; Q.a = -Math.PI / 2; Q.mode = 1; Q.t = 1.5; Q.cell = queen.cell;
      for (let k = 0; k < 6; k++) {
        const a = freeAgent(sc, Q.x, Q.y);
        if (!a) break;
        a.mode = A_RETINUE; a.slot = k; sc.retinue.push(a);
      }
    } else if (!present && Q.present) {
      for (const a of sc.retinue) release(a);
      sc.retinue.length = 0;
    }
    Q.present = present;
  }
  function updateQueen(sc, dt, f, W, H) {
    const Q = sc.queen;
    if (!Q.present) return;
    Q.t -= dt;
    if (Q.mode === 0) {
      if (steer(Q, Q.tx, Q.ty, dt, 0.5)) { Q.mode = 1; Q.t = rand(1.6, 2.8); }
    } else if (Q.t <= 0) {
      // follow the model queen's laying; between eggs she inspects nearby cells
      if (queen.cell >= 0 && queen.cell !== Q.cell && fOf[queen.cell] === f.index) { Q.cell = queen.cell; Q.tx = cellU(Q.cell); Q.ty = cellV(Q.cell); }
      else { Q.tx = clamp(Q.x + rand(-1.6, 1.6), 1, W - 1); Q.ty = clamp(Q.y + rand(-1.2, 1.2), 1, H - 1); }
      Q.mode = 0;
    }
    // the retinue keeps a ring around her, heads in
    for (let k = 0; k < sc.retinue.length; k++) {
      const a = sc.retinue[k];
      if (a.mode !== A_RETINUE) continue;
      const ang = Q.a + (k + 0.5) * (TAU / 6), rr = BEE_CU * 0.92;
      a.x = M.approach(a.x, Q.x + Math.cos(ang) * rr, 2.4, dt);
      a.y = M.approach(a.y, Q.y + Math.sin(ang) * rr * 0.9, 2.4, dt);
      a.a = M.angleLerp(a.a, Math.atan2(Q.y - a.y, Q.x - a.x), Math.min(1, dt * 5));
    }
  }

  function updateComb(sc, dt, f, now) {
    const W = f.wCU, H = f.hCU;
    // how many bees cover this frame: more on brood comb, more at night
    const e = env(), night = e ? e.isNight : false;
    const want = clamp(Math.round((10 + houseBees() * (f.box === 0 ? 0.28 : 0.14)) * (night ? 1.3 : 1)), 8, MAX_AGENTS - 6);
    let on = 0;
    for (const a of sc.agents) if (a.on) on++;
    for (const a of sc.agents) {
      if (on >= want) break;
      if (!a.on) { a.on = true; a.x = rand(0.6, W - 0.6); a.y = rand(0.6, H - 0.6); a.a = rand(-3, 3); a.mode = A_REST; a.t = rand(0, 2); on++; }
    }
    for (let k = sc.agents.length - 1; k >= 0 && on > want; k--) {
      const a = sc.agents[k];
      if (a.on && (a.mode === A_REST || a.mode === A_WALK || a.mode === A_WORK)) { a.on = false; on--; }
    }
    syncQueen(sc, f, W, H);
    syncDances(sc, f, W, H, now);
    updateQueen(sc, dt, f, W, H);
    for (const sl of sc.slots) if (sl) updateDancer(sl.dancer, sl, dt);
    for (const a of sc.agents) {
      if (!a.on) continue;
      switch (a.mode) {
        case A_WALK:
          if (steer(a, a.tx, a.ty, dt, 1.0)) { a.mode = a.next; a.t = a.nextT; if (a.mode === A_FAN) a.a = Math.PI / 2; }
          break;
        case A_WORK: case A_SHAKE: case A_REST: case A_FAN:
          a.t -= dt;
          if (a.t <= 0) chooseTask(a, f, W, H, now);
          break;
        case A_FOLLOW: updateFollower(a, dt); break;
      }
    }
    // gentle personal space between idle and walking bees
    const ag = sc.agents, minD = BEE_CU * 0.55;
    for (let i = 0; i < ag.length; i++) {
      const a = ag[i];
      if (!a.on || (a.mode !== A_WALK && a.mode !== A_REST)) continue;
      for (let j = i + 1; j < ag.length; j++) {
        const b = ag[j];
        if (!b.on || (b.mode !== A_WALK && b.mode !== A_REST)) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 > minD * minD || d2 < 1e-6) continue;
        const d = Math.sqrt(d2), push = (minD - d) * 0.5 * Math.min(1, dt * 4) / d;
        a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
      }
      a.x = clamp(a.x, 0.4, W - 0.4); a.y = clamp(a.y, 0.4, H - 0.4);
    }
  }

  /** First look at a frame: bees spread over it, already at work. */
  function scatter(sc, f) {
    sc.fresh = false;
    for (const a of sc.agents) { a.x = rand(0.6, f.wCU - 0.6); a.y = rand(0.6, f.hCU - 0.6); a.a = rand(-Math.PI, Math.PI); a.mode = A_REST; a.t = rand(0, 2); }
    updateComb(sc, 0, f, BH.sim.time);   // switches the right number on and gathers the queen's court
  }

  function drawCombBees(ctx, sc, L, dpr) {
    const B = ctx.getTransform();
    const Lpx = BEE_CU * L.cw, t = CV.time;
    const walk = beeSprite('walk', Lpx, dpr), head = beeSprite('head', Lpx, dpr), fan = beeSprite('fan', Lpx, dpr);
    const buzz = beeSprite('buzz', Lpx, dpr), qs = beeSprite('queen', Lpx, dpr);
    const X = (u) => L.ox + u * L.cw, Y = (v) => L.oy + v * L.cw;
    // workers at their chores first, walkers above them
    for (let pass = 0; pass < 2; pass++) {
      for (const a of sc.agents) {
        if (!a.on || a.mode === A_DANCE) continue;
        const moving = a.mode === A_WALK || a.mode === A_FOLLOW || a.mode === A_RETINUE;
        if ((pass === 1) !== moving) continue;
        let x = X(a.x), y = Y(a.y), ang = a.a, s = walk;
        switch (a.mode) {
          case A_WORK: {
            // head down a cell: the visible body sits behind the cell mouth
            const bob = Math.sin(t * 6 + a.ph) * 0.03 * Lpx;
            x -= Math.cos(ang) * (0.3 * Lpx - bob); y -= Math.sin(ang) * (0.3 * Lpx - bob); s = head;
            break;
          }
          case A_SHAKE: ang += Math.sin(t * 38 + a.ph) * 0.09; x += Math.sin(t * 31 + a.ph) * 0.02 * Lpx; break;
          case A_FAN: s = Math.sin(t * 50 + a.ph) > -0.2 ? fan : walk; break;
          case A_WALK: case A_FOLLOW: ang += Math.sin(t * 16 + a.ph) * 0.06; break;
          case A_RETINUE: ang += Math.sin(t * 3 + a.ph) * 0.08; break;
        }
        drawSprite(ctx, B, s, x, y, ang);
      }
    }
    const Q = sc.queen;
    if (Q.present) {
      const bob = Q.mode === 1 ? Math.sin(t * 5) * 0.025 * Lpx : 0;
      drawSprite(ctx, B, qs, X(Q.x) + Math.cos(Q.a) * bob, Y(Q.y) + Math.sin(Q.a) * bob, Q.a + (Q.mode === 0 ? Math.sin(t * 9) * 0.04 : 0));
    }
    for (const sl of sc.slots) {
      if (!sl) continue;
      const a = sl.dancer;
      drawSprite(ctx, B, a.waggle && Math.sin(t * 60) > 0 ? buzz : walk, X(a.x), Y(a.y), a.a + (a.wag || 0));
    }
    ctx.setTransform(B);
  }

  /** A warm spotlight under each dancer so the dances are easy to find. */
  let glowCanvas = null;
  function drawDanceGlow(ctx, sc, L) {
    if (!glowCanvas) {
      glowCanvas = BH.makeCanvas(64, 64);
      const c = glowCanvas.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,226,140,0.34)'); g.addColorStop(1, 'rgba(255,226,140,0)');
      c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    }
    for (const sl of sc.slots) {
      if (!sl || sl.dancer.dd < 0) continue;
      const x = L.ox + sl.ax * L.cw, y = L.oy + sl.ay * L.cw, r = L.cw * 2.6;
      ctx.drawImage(glowCanvas, x - r, y - r, r * 2, r * 2);
    }
  }
  /** Waggle axis hints (large views): a golden arrow along the run. */
  function drawDanceHints(ctx, sc, L) {
    for (const sl of sc.slots) {
      if (!sl || sl.dancer.dd < 0) continue;
      const g = danceGeom(sl.dance);
      const x0 = L.ox + (sl.ax - g.ux * g.R) * L.cw, y0 = L.oy + (sl.ay - g.uy * g.R) * L.cw;
      const x1 = L.ox + (sl.ax + g.ux * (g.R + 0.9)) * L.cw, y1 = L.oy + (sl.ay + g.uy * (g.R + 0.9)) * L.cw;
      ctx.strokeStyle = 'rgba(255,214,110,0.6)'; ctx.lineWidth = Math.max(1.2, L.r * 0.14);
      ctx.setLineDash([L.r * 0.35, L.r * 0.3]);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.setLineDash([]);
      const ah = Math.atan2(y1 - y0, x1 - x0), al = L.r * 0.7;
      ctx.fillStyle = 'rgba(255,214,110,0.8)';
      ctx.beginPath(); ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - Math.cos(ah - 0.45) * al, y1 - Math.sin(ah - 0.45) * al);
      ctx.lineTo(x1 - Math.cos(ah + 0.45) * al, y1 - Math.sin(ah + 0.45) * al);
      ctx.closePath(); ctx.fill();
    }
  }
  /** "Up = toward the sun": a little sun on the top bar of brood frames. */
  function drawSunMark(ctx, L) {
    const x = L.fx + L.fw / 2, y = L.fy + L.top * 0.5, r = Math.max(3, L.top * 0.22);
    ctx.fillStyle = 'rgba(255,205,90,0.85)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,90,0.7)'; ctx.lineWidth = Math.max(1, r * 0.25);
    ctx.beginPath();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; ctx.moveTo(x + Math.cos(a) * r * 1.45, y + Math.sin(a) * r * 1.45); ctx.lineTo(x + Math.cos(a) * r * 2, y + Math.sin(a) * r * 2); }
    ctx.stroke();
    if (L.w >= 520) {
      ctx.fillStyle = 'rgba(70,45,20,0.75)';
      ctx.font = '600 ' + Math.round(Math.max(9, L.top * 0.42)) + 'px ui-rounded, "Nunito", "Segoe UI", sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('up = toward the sun', x + r * 2.6, y + 0.5);
    }
  }

  /** Nectar glistens: a few cells twinkle at a time. */
  function drawGlints(ctx, L, f) {
    const t = CV.time;
    for (let k = 0; k < f.count; k++) {
      const i = f.start + k;
      if (st[i] !== S_NECTAR) continue;
      const ph = t * 0.45 + M.hash(i) * 9, cyc = Math.floor(ph), u = ph - cyc;
      if (u > 0.35 || M.hash2(i, cyc) > 0.14) continue;
      const a = Math.sin((u / 0.35) * Math.PI), inner = L.r * 0.8, fl = clamp(fillOf(i), 0, 1);
      const top = fl >= 0.99 ? -inner : inner - 2 * inner * fl;
      const x = cellX(L, i) - inner * 0.36, y = cellY(L, i) + Math.max(top + inner * 0.22, -inner * 0.42), s = L.r * 0.32 * a;
      ctx.fillStyle = 'rgba(255,255,245,' + (0.9 * a) + ')';
      ctx.beginPath();
      ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.18, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.18, y); ctx.closePath();
      ctx.moveTo(x - s, y); ctx.lineTo(x, y + s * 0.18); ctx.lineTo(x + s, y); ctx.lineTo(x, y - s * 0.18); ctx.closePath();
      ctx.fill();
    }
  }

  const CATEGORY = {
    honey: (i) => st[i] === S_CAPPED || (st[i] === S_NECTAR && ripenessOf(i) >= RIPE),
    capped: (i) => st[i] === S_CAPPED,
    nectar: (i) => st[i] === S_NECTAR && ripenessOf(i) < RIPE,
    brood: (i) => st[i] === S_EGG || st[i] === S_LARVA || st[i] === S_PUPA,
    eggs: (i) => st[i] === S_EGG, larvae: (i) => st[i] === S_LARVA, pupae: (i) => st[i] === S_PUPA,
    pollen: (i) => st[i] === S_POLLEN, empty: (i) => st[i] === S_EMPTY,
    building: (i) => st[i] === S_BUILDING, unbuilt: (i) => st[i] === S_UNBUILT,
  };
  function drawHighlight(ctx, L, f, hl) {
    if (typeof hl === 'string' && CATEGORY[hl]) {
      const test = CATEGORY[hl];
      ctx.fillStyle = 'rgba(30,16,6,0.58)';
      ctx.beginPath();
      for (let k = 0; k < f.count; k++) { const i = f.start + k; if (!test(i)) hexSub(ctx, cellX(L, i), cellY(L, i), L.r * 1.01); }
      ctx.fill();
    } else if (hl && Number.isFinite(hl.x)) {
      const i = cellAt(L, f, hl.x, hl.y);
      if (i >= 0) {
        hexPath(ctx, cellX(L, i), cellY(L, i), L.r * 0.95);
        ctx.strokeStyle = 'rgba(255,248,220,0.95)'; ctx.lineWidth = Math.max(1.5, L.r * 0.14); ctx.stroke();
      }
    }
  }

  function cellAt(L, f, px, py) {
    const row0 = Math.round((py - L.oy - L.r) / (1.5 * L.r));
    let best = -1, bd2 = L.r * L.r;
    for (let row = row0 - 1; row <= row0 + 1; row++) {
      if (row < 0 || row >= f.rows) continue;
      const col0 = Math.round((px - L.ox) / L.cw - 0.5 - (row & 1) * 0.5);
      for (let col = col0 - 1; col <= col0 + 1; col++) {
        if (col < 0 || col >= f.cols) continue;
        const i = f.start + row * f.cols + col;
        const dx = cellX(L, i) - px, dy = cellY(L, i) - py, d2 = dx * dx + dy * dy;
        if (d2 < bd2) { bd2 = d2; best = i; }
      }
    }
    return best;
  }

  function resolveFrame(opts) {
    const want = opts && Number.isFinite(opts.frame) ? opts.frame | 0 : 1;
    return frames[clamp(want, 0, frames.length - 1)];
  }

  function renderComb(ctx, w, h, time, opts) {
    if (!frames.length || !(w > 4) || !(h > 4)) return;
    const f = resolveFrame(opts);
    const dpr = (BH.view && BH.view.dpr) || 1;
    const now = BH.sim.time;
    const tt = Number.isFinite(time) ? time : (BH.view ? BH.view.time : 0);
    const sc = sceneFor(f);
    const dt = Number.isFinite(sc.last) ? clamp(tt - sc.last, 0, 0.1) : 0;
    sc.last = tt; CV.time = tt;
    const ly = getLayer(w, h, dpr, f);
    refreshLayer(ly, f);
    const L = ly.L;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(ly.canvas, 0, 0, w, h);
    drawGlints(ctx, L, f);
    if (opts && opts.highlight) drawHighlight(ctx, L, f, opts.highlight);
    if (f.box === 0) drawSunMark(ctx, L);
    if (sc.fresh) scatter(sc, f);
    if (dt > 0) updateComb(sc, dt, f, now);
    drawDanceGlow(ctx, sc, L);
    if (w >= 520) drawDanceHints(ctx, sc, L);
    drawCombBees(ctx, sc, L, dpr);
    // warm light from the upper left, soft vignette (on top of the bees too)
    if (!ly.vignette) {
      const lg = ctx.createRadialGradient(w * 0.25, h * 0.15, 0, w * 0.5, h * 0.55, Math.max(w, h) * 0.8);
      lg.addColorStop(0, 'rgba(255,214,140,0.10)'); lg.addColorStop(0.55, 'rgba(255,200,120,0)'); lg.addColorStop(1, 'rgba(25,10,0,0.42)');
      ly.vignette = lg;
    }
    ctx.fillStyle = ly.vignette; ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // ---------------------------------------------------------------- tooltips
  function ago(simS) {
    const h = simS / HOUR;
    if (h < 1 / 6) return 'just now';
    if (h < 1) return Math.round(h * 60) + ' min ago';
    if (h < 36) return Math.round(h) + 'h ago';
    return Math.round(h / 24) + ' days ago';
  }
  function hoursLeft(h) { return h < 1 ? 'within the hour' : 'in ~' + Math.round(h) + ' h'; }
  function describeCell(i) {
    const now = BH.sim.time, s = st[i], f = frames[fOf[i]];
    const base = { cell: i, frame: f.index, col: cCol[i], row: cRow[i] };
    const g = (mg) => (mg / 1000).toFixed(2) + ' g';
    switch (s) {
      case S_UNBUILT: return Object.assign(base, { type: 'foundation', label: 'Foundation', detail: 'A wax sheet waiting to be drawn out' });
      case S_BUILDING: return Object.assign(base, { type: 'building', label: 'Comb under construction', detail: 'Builders are drawing wax · ' + Math.round(timer[i] * 100) + '%' });
      case S_EMPTY: return Object.assign(base, { type: 'empty', label: 'Empty cell', detail: zone[i] === Z_BROOD ? 'Polished, ready for the queen' : 'Clean and ready for nectar' });
      case S_EGG: return Object.assign(base, { type: 'egg', label: 'Egg', detail: 'Laid ' + ago(now - since[i]) + ' · hatches ' + hoursLeft(EGG_H - timer[i]) });
      case S_LARVA: return Object.assign(base, { type: 'larva', label: 'Larva', detail: 'Fed by nurse bees · capped ' + hoursLeft(LARVA_H - timer[i]) });
      case S_PUPA: return Object.assign(base, { type: 'pupa', label: 'Capped brood', detail: 'A pupa · emerges ' + hoursLeft(PUPA_H - timer[i]) });
      case S_CAPPED: return Object.assign(base, { type: 'capped', label: 'Capped honey', detail: g(hon[i]) + ' · capped ' + ago(now - since[i]) });
      case S_POLLEN: {
        const pc = pollenColors[pcol[i]], nm = pc && speciesName(pc.speciesId);
        return Object.assign(base, { type: 'pollen', label: 'Pollen', detail: (nm ? nm + ' pollen · ' : '') + pol[i].toFixed(1) + ' mg' });
      }
      case S_NECTAR: {
        const r = ripenessOf(i), fl = fillOf(i);
        if (r >= RIPE) return Object.assign(base, { type: 'honey', label: 'Ripe honey', detail: g(hon[i]) + ' · ' + (fl >= CAP_FILL ? 'about to be capped' : Math.round(fl * 100) + '% full, uncapped') });
        return Object.assign(base, { type: 'nectar', label: 'Nectar', detail: g(nec[i] + hon[i]) + ' · ' + Math.round(r * 100) + '% ripened' });
      }
    }
    return null;
  }
  function describeDance(d) {
    const deg = Math.round((M.wrapAngle(d.angle) * 180) / Math.PI);
    const dir = Math.abs(deg) < 4 ? 'straight toward the sun' : Math.abs(deg) > 176 ? 'directly away from the sun' : Math.abs(deg) + '° ' + (deg > 0 ? 'right' : 'left') + ' of the sun';
    const nm = speciesName(d.speciesId);
    return { type: 'dance', label: 'Waggle dance' + (nm ? ' · ' + nm : ''), detail: dir + ' · ' + d.runDur.toFixed(1) + ' s runs (' + (d.distance < 350 ? 'near' : d.distance < 800 ? 'a fair way' : 'far') + ')', dance: d };
  }
  function combHit(px, py, w, h) {
    // the most recently drawn layer of this size tells which frame is shown
    let ly = null;
    for (const L of CV.layers) if (L.w === w && L.h === h && (!ly || L.used > ly.used)) ly = L;
    const f = ly ? frames[ly.frame] : resolveFrame(null);
    if (!f) return null;
    const L = ly ? ly.L : combLayout(w, h, f);
    const sc = CV.scenes[f.index];
    const Lpx = BEE_CU * L.cw, near = (u, v, k) => Math.hypot(L.ox + u * L.cw - px, L.oy + v * L.cw - py) < Lpx * k;
    if (sc) for (const sl of sc.slots) if (sl && near(sl.dancer.x, sl.dancer.y, 0.45)) return describeDance(sl.dance);
    const Q = sc && sc.queen;
    if (Q && Q.present && near(Q.x, Q.y, 0.5)) {
      return { type: 'queen', label: 'The queen', detail: (queen.laying ? 'Laying · ' : 'Resting · ') + BH.fmt.int(queen.eggsLaid) + ' eggs laid so far' };
    }
    const i = cellAt(L, f, px, py);
    if (i >= 0) return describeCell(i);
    if (px >= L.fx - L.lug && px <= L.fx + L.fw + L.lug && py >= L.fy && py <= L.fy + L.fh) {
      return { type: 'frame', label: f.name, detail: f.built + ' of ' + f.count + ' cells drawn · ' + f.honey + ' honey · ' + f.brood + ' brood' };
    }
    return null;
  }

  // =====================================================================
  // Public object
  // =====================================================================
  // Contract: x, y, entrance, dances, initialForagers, init, update, collect,
  //   drawShadows, hitTest, enter, deposit, advertise, recruit, needs,
  //   onBeeDied, stats, renderComb, combHit.
  // Additions (all optional for readers):
  //   entrance.slotZ    altitude of the entrance slot the bees walk up into
  //   supers            number of honey supers on the stack (0..3)
  //   frames            live per-frame info: {index, box, slot, kind 'brood'|'super',
  //                     name, short, cols, rows, count, built, honey, nectar, brood,
  //                     pollen, empty, building, capped, storeCells, storeBuilt,
  //                     storeUsed} (renderComb opts.frame indexes this)
  //   queen             {alive, laying, frame, cell, eggsLaid, rate (eggs/day)}
  //   dances[i]         {id, bee, beeId, x, y, quality, speciesId, angle (rad, waggle
  //                     angle clockwise from "up" = from the sun's azimuth), distance,
  //                     runDur (s), profit, start, until}
  //   stats() extras    supers, cellsBuilding, abstractForagers, pollenToday,
  //                     bornToday, diedToday, bornTotal, storesDays, traffic
  //                     (arrivals / sim s), dances, needs, capacity (g), status,
  //                     depositedTodayG (= nectarToday: nectar the house bees took
  //                     in today, g), cellsDrawn (monotonic), honeyBound,
  //                     boxes [{name, kind 'brood'|'super', built, count, honey, capped}]
  //                     (combProgress is drawn cells ÷ every cell the hive can ever
  //                     hold, so it never drops when a super goes on)
  //   status()          short text of what the colony is doing
  //   addSuper()        add a super now (normally automatic: the brood box drawn
  //                     out and filling, then each super about half drawn)
  //   harvestReady()    true when the supers are mostly sealed honey and the hive
  //                     is (nearly) honey-bound — the beekeeper's cue
  //   harvest()         take the capped honey from the supers → grams
  //   cellInfo(f, k)    tooltip object for cell k of frame f
  //   frameNames(), queenFrame()
  //   renderComb opts   {frame, highlight: 'honey'|'capped'|'nectar'|'brood'|'eggs'|
  //                     'larvae'|'pupae'|'pollen'|'empty'|'building'|'unbuilt' (dims
  //                     everything else) or {x, y} in view px (rings that cell)}
  //   combHit()         also reports the queen and waggle dancers
  //   milestone kinds   firstBorn, firstCapped, firstLoad (daily: the first
  //                     nectar home), honey, population, super, comb, starving,
  //                     full (honey-bound, once per episode), harvest
  //   debug             live internals for the console
  // Deposits ripen by sugar: Hive.deposit reads bee.tripSugar (Σ mg × sugar),
  // so rich nectar makes more honey than watery, rain-diluted nectar.
  const Hive = (BH.Hive = {
    x: 0, y: 0, entrance: { x: 0, y: 0, z: 9 },
    dances,
    initialForagers: INITIAL_FORAGERS,
    frames,
    supers: 0,
    queen,

    init() {
      if (frames.length) return;   // main initialises each module once
      const h = (BH.layout && BH.layout.hive) || { x: BH.WORLD_W / 2, y: BH.WORLD_H / 2 };
      this.x = h.x; this.y = h.y;
      // the entrance's ground point comes from the layout; its heights follow the
      // painted board and slot at HIVE_SCALE (bees land at (x, y + 0.5) at altitude
      // z, then walk ~2.5 units back and up to slotZ)
      const e = h.entrance || { x: h.x, y: h.y + 6 };
      const dy = e.y - h.y;
      this.entrance = { x: e.x, y: e.y, z: dy + 0.5 + BOARD_LIP_H * HIVE_SCALE, slotZ: dy - 2.5 + SLOT_H * HIVE_SCALE };
      hiveDrawable.x = h.x; hiveDrawable.y = h.y;
      rng = BH.rng.fork(0x48495645);
      for (let s = 0; s < BROOD_FRAMES; s++) addFrame(0, s, BROOD_ROWS);
      rebuildOrders();
      seedColony(BH.sim.time);
      rebuildOrders();             // the build queue only holds what is still foundation
      scanCells(0, BH.sim.time, 0, 1);
      tallyBoxes();
      computeNeeds();
      primeMilestones();
      BH.events.on('newDay', () => {
        colony.nectarToday = colony.honeyToday = colony.pollenToday = 0;
        colony.bornToday = colony.diedToday = 0;
      });
      // A clock jump skips time without simulating it: the colony is frozen
      // across it, so every age/timestamp moves forward with the clock.
      colony.lastSim = BH.sim.time;
      BH.events.on('timeJump', () => shiftTime(BH.sim.time - colony.lastSim));
    },

    update(dt, sim) {
      colony.lastSim = sim.time;
      colony.tickAcc += dt;
      let n = 0;
      while (colony.tickAcc >= TICK && n++ < MAX_TICKS_PER_UPDATE) { colony.tickAcc -= TICK; tick(TICK, sim.time); }
      if (colony.tickAcc > TICK * 2) colony.tickAcc = 0;
      this.supers = supers;
    },

    collect(out, view) {
      const top = (hiveHeight() + 20) * HIVE_SCALE;
      if (!view.inView(this.x, this.y - top / 2, top)) return;
      out.push(hiveDrawable);
      const e = env();
      if (e && e.darkness > 0.05 && typeof e.addLight === 'function') {
        e.addLight(this.entrance.x, this.y - 9 * HIVE_SCALE, 46, '#ffcf7a', 0.6);
        e.addLight(this.x, this.y - (STAND_H + 15) * HIVE_SCALE, 38, '#ffc46b', 0.35);
      }
    },
    drawShadows,

    hitTest(x, y) {
      const top = (hiveHeight() + (world.superAnim < 1 ? 16 : 0)) * HIVE_SCALE;
      const hw = (BOX_HW + ROOF_OVER + 2) * HIVE_SCALE;
      return x >= this.x - hw && x <= this.x + hw && y <= this.y + 4 && y >= this.y - top;
    },

    enter(bee) { colony.arrivals++; },

    deposit(bee, nectarMg, pollenMg, pollenColor) {
      const now = BH.sim.time;
      let n = 0, eq = 0;
      if (Number.isFinite(nectarMg) && nectarMg > 0) {
        // the honey a load makes follows its sugar: rich lavender nectar goes
        // further than watery, rain-diluted nectar (stored as reference nectar)
        const sugar = bee && bee.tripSugar > 0 && bee.nectar > 0 ? bee.tripSugar / bee.nectar : SUGAR_REF;
        const k = clamp(sugar / SUGAR_REF, SUGAR_GAIN[0], SUGAR_GAIN[1]);
        eq = storeNectar(nectarMg * k, now);
        n = eq / k;                                  // raw mg the house bees accepted
        if (colony.firstLoadDay !== BH.sim.day && n > 0.5 && !(env() && env().isNight)) {
          colony.firstLoadDay = BH.sim.day;
          milestone('firstLoad', BH.sim.day, (bee && bee.name ? bee.name : 'A forager') + ' brought home the first nectar of the day');
        }
      }
      const room = Math.max(0, pollenDailyNeed() * POLLEN_MAX_DAYS - cnt.pollen);
      const pIn = Number.isFinite(pollenMg) && pollenMg > 0 ? Math.min(pollenMg, room) : 0;
      const p = pIn > 0 ? storePollen(pIn, pollenColorIndex(pollenColor, speciesOf(bee)), now) : 0;
      cnt.pollen += p;
      colony.nectarToday += n; colony.pollenToday += p;
      colony.entityDeposit += eq; colony.depositEq += eq * NECTAR_TO_HONEY;
      return { nectar: n, pollen: p };
    },

    /** A forager advertises a patch. Dance length grows with profitability
     *  (quality, nearness) and with how much the colony needs nectar. The
     *  waggle angle is the patch's bearing measured from the sun's azimuth;
     *  the waggle-run duration encodes the distance. */
    advertise(bee, info) {
      if (!info || !Number.isFinite(info.x) || !Number.isFinite(info.y)) return 0;
      const now = BH.sim.time;
      const q = clamp(Number.isFinite(info.quality) ? info.quality : 0, 0, 1);
      const dx = info.x - this.entrance.x, dy = info.y - this.entrance.y, dist = Math.hypot(dx, dy);
      const need = Math.max(needsState.nectar, needsState.pollen * 0.7);
      const profit = q * (1 - 0.4 * Math.min(1, dist / FAR_DIST)) * (0.55 + 0.6 * need);
      if (profit < DANCE_MIN_PROFIT) return 0;
      const k = clamp((profit - DANCE_MIN_PROFIT) / (1 - DANCE_MIN_PROFIT), 0, 1);
      const dur = lerp(DANCE_MIN_S, DANCE_ORD_S, k) + (DANCE_MAX_S - DANCE_ORD_S) * smooth(DANCE_RICH, 1, k);
      const d = {
        id: danceId++, bee: bee || null, beeId: bee ? bee.id : null,
        x: info.x, y: info.y, quality: q, speciesId: info.speciesId || null,
        angle: M.wrapAngle(bearing(dx, dy) - sunAzimuth()), distance: dist,
        runDur: 0.3 + dist / WAGGLE_UNITS_PER_S, profit, start: now, until: now + dur,
      };
      if (dances.length >= MAX_DANCES) dances.shift();
      dances.push(d);
      BH.events.emit('dance', { bee, x: d.x, y: d.y, quality: q, speciesId: d.speciesId });
      return dur;
    },

    /** A follower picks one of the current dances, weighted by quality and how
     *  vigorous (profitable) it is. */
    recruit(r) {
      const rnd = typeof r === 'function' ? r : BH.rng;
      const now = BH.sim.time;
      let total = 0;
      for (const d of dances) if (d.until >= now) total += d.quality * d.profit;
      if (total <= 0) return null;
      let x = rnd() * total;
      for (const d of dances) {
        if (d.until < now) continue;
        x -= d.quality * d.profit;
        if (x <= 0) return { x: d.x, y: d.y, quality: d.quality, speciesId: d.speciesId };
      }
      const d = dances[dances.length - 1];
      return d ? { x: d.x, y: d.y, quality: d.quality, speciesId: d.speciesId } : null;
    },

    needs() { return needsState; },
    onBeeDied(bee) { colony.diedToday++; },

    stats() {
      if (statsCache && statsVersion === colony.version) return statsCache;
      statsVersion = colony.version;
      return (statsCache = buildStats());
    },

    renderComb,
    combHit,

    // ---- additions -----------------------------------------------------
    /** Short, human description of what the colony is doing now. */
    status: statusText,
    /** Add a honey super now (normally automatic at ~70 % comb use). */
    addSuper,
    /** True when the supers are mostly sealed honey and the hive is (nearly) honey-bound. */
    harvestReady,
    /** The beekeeper takes the sealed honey from the supers. → grams taken. */
    harvest() {
      let mg = 0;
      const now = BH.sim.time;
      for (let i = 0; i < cellCount; i++) {
        if (fOf[i] < BROOD_FRAMES || st[i] !== S_CAPPED) continue;
        mg += hon[i]; hon[i] = 0; nec[i] = 0; st[i] = S_EMPTY; since[i] = now;
      }
      honeyHint = 0;
      if (mg > 0) {
        scanCells(0, now, 0, 1); tallyBoxes(); computeNeeds(); checkBound(); colony.version++;
        // the stores refill from here: their milestones count again ('back up to X g since the
        // harvest' up to the old peak, the usual 'reached' beyond it)
        const g = cnt.honey / 1000;
        milestones.harvestPeak = Math.max(milestones.harvestPeak, milestones.honeyPeak, (cnt.honey + mg) / 1000);
        milestones.honey = 0;
        // rungs within HARVEST_RUNG_MARGIN of what is left count as passed, so ripening doesn't
        // announce 'back up to X g' minutes after the harvest
        while (milestones.honey < HONEY_MILESTONES.length && g + HARVEST_RUNG_MARGIN >= HONEY_MILESTONES[milestones.honey]) milestones.honey++;
        milestone('harvest', mg / 1000, 'The beekeeper harvested ' + BH.fmt.grams(mg / 1000) + ' of capped honey');
      }
      return mg / 1000;
    },
    /** Tooltip-style description of a cell by frame & index within the frame. */
    cellInfo(frameIndex, k) {
      const f = frames[frameIndex];
      return f && k >= 0 && k < f.count ? describeCell(f.start + k) : null;
    },
    /** Names of the comb's frames (for a frame picker). */
    frameNames() { return frames.map((f) => f.name); },
    /** The frame the queen is on (comb view "follow the queen"). */
    queenFrame() { return queen.frame; },
    /** Live internals for the console and tests (read-only by convention). */
    debug: { colony, counts: cnt, comb: CV },
  });
})();
