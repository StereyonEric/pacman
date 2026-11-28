/* Bloomhollow Apiary — bees.js
 * ---------------------------------------------------------------------------
 * BH.Bees — the forager agents, the stars of the garden.
 *
 *   identity    every forager has a cute unique name, an age and a randomised
 *               lifespan, a role (≈12 % scouts), a personal flight style
 *               (speed, agility, cruise height, wander rhythm, boldness) and
 *               life stats (trips, nectar, flowers visited, favourite species)
 *               plus a human-readable `activity` line for the inspector.
 *   ecology     one state machine per bee, driven by a few honey-bee rules:
 *                 · scouts explore with Lévy flights steered toward parts of
 *                   the garden the colony hasn't looked at lately, judge what
 *                   they find (sugar × richness × availability ÷ distance) and
 *                   report it through Hive.advertise → waggle dances;
 *                 · idle foragers follow dances (Hive.recruit) with realistic
 *                   angular/distance error, search the area, and once they
 *                   find flowers become employed with a memory of the patch;
 *                 · employed foragers remember when their flowers open and
 *                   set out just before; they return to their patch with flower
 *                   constancy (one species per trip), skip plants they or
 *                   others just emptied (scent marks), hop over a handful of
 *                   flowers (longer stays the farther they flew), beeline
 *                   home, unload and maybe dance: short, busy trips of about
 *                   1–2 in-game hours; poor patches count against their
 *                   memory and are given up; a forager whose load the house
 *                   bees could not take rests, and a honey-bound hive keeps
 *                   most nectar foragers in;
 *                 · some bees collect pollen instead (more when the brood
 *                   needs it): their pollen baskets grow in the flower's
 *                   pollen colour;
 *                 · new foragers make orientation flights before foraging;
 *                 · energy drains in flight and refuels inside; tired bees
 *                   sip for themselves;
 *                 · nobody sets out when Env.forage is low; dusk, rain or cold
 *                   call everyone home; bees caught far out in heavy rain
 *                   shelter on a plant until it eases (one spell at most after
 *                   dark, then they brave it); at night all are in;
 *                 · old bees die quietly, inside when they can.
 *   flight      seek/arrive steering with a force limit, smooth sum-of-sines
 *               wander, arcing approach curves, wind drift, smoothed heading
 *               with banking, altitude glides (take-off and landing arcs at the
 *               hive and at flowers), a funnel approach to the landing board,
 *               hover wobble while sipping.
 *   rendering   every bee is ONE cached sprite (three wing-beat frames +
 *               perched) blitted with one affine transform (heading + banking
 *               squash), pollen pellets painted on top. The art follows the
 *               on-screen size: "tiny" (yellow lozenge, dark band, wing
 *               shimmer — LOD 0), "bold" (bright striped abdomen, fuzzy thorax,
 *               wing blur — LOD 1 / small LOD 2) and "fine" (legs, glossy eyes,
 *               antennae, hair, veined wings over a motion-blur fan, folded
 *               wings when perched). Soft sun-offset ground shadows; optional
 *               fading trails coloured by state. Zoomed out, flying bees
 *               twinkle with a little additive sun glint (gold sparks).
 *
 * Time bases: behaviour lives in simulation seconds (BH.sim). Purely cosmetic
 * motion (wing beats, bobbing, sipping wobble) uses view.time, so it stays
 * calm at 16×. Queries into the garden are staggered per bee (`think`).
 *
 * Additions beyond the contract (all optional for other modules):
 *   bee fields   activity, tripKind ('orientation'|'scout'|'nectar'|'pollen'),
 *                favourite (species id), speciesVisits {id: n}, lifetimePollen,
 *                born (sim s), sheltering, orientLeft, tripSugar (Σ mg × sugar
 *                of the crop, read by Hive.deposit), memory.{name, patch,
 *                failures, recruit, found}
 *   counts()     + leaving, searching, harvesting, entering, unloading,
 *                sheltering, orienting, pollenForagers, scouts, employed,
 *                unemployed
 *   Bees.colony  {tripsToday, totalTrips, sippedTodayMg (mg sipped from flowers
 *                today; old name nectarToday kept as an alias), carriedMg (mg in
 *                the crops of bees outside right now), refusedTodayMg (mg the
 *                house bees had no room for today), pollenToday (mg),
 *                discoveries, deaths, born}
 *   Bees.info(bee)          inspector-friendly summary (call at UI rates), incl.
 *                           cropSugar (sugar share of the nectar she carries)
 *   Bees.drawTrails(ctx, v) trails for the UI's unlit overlay pass (when the UI
 *                           calls it, Bees.draw stops drawing them itself)
 *   Bees.STATE_LABELS, Bees.STATE_COLORS, Bees.health() (+ abandoned: why
 *                foragers gave up patches, for tuning)
 *   events       patchFound payload + name, patch; beeBorn payload + initial;
 *                milestone kinds 'trips', 'firstFlight', 'allHome', 'veteran'
 */
(function () {
  'use strict';
  const BH = window.BH;
  const M = BH.math, TAU = BH.TAU, P = BH.palette;
  const clamp = M.clamp, lerp = M.lerp, smooth = M.smoothstep, wrapAngle = M.wrapAngle;
  const sim = BH.sim;
  const HOUR = BH.SECONDS_PER_HOUR;
  const DAY = 24 * HOUR;
  const WORLD_W = BH.WORLD_W, WORLD_H = BH.WORLD_H;

  // ======================================================================
  // Tuning
  // ======================================================================

  // ---- population & identity ------------------------------------------
  const MAX_ENTITIES = 240;
  const DEFAULT_FORAGERS = 60;           // starting foragers when Hive gives no initialForagers (it says 60)
  const SCOUT_FRACTION = 0.12;          // share of foragers that are scouts
  const LIFESPAN_DAYS = [5, 8];         // total adult life (the hive passes age since emergence)
  const MIN_LEFT_DAYS = [0.6, 1.6];     // a bee spawned close to her lifespan still gets this long
  const INIT_AGE_DAYS = [2, 5.4];       // ages of the starting foragers
  const EXPERIENCED_DAYS = 2.6;         // starting foragers older than this know the way already
  const INIT_MEMORY_RANGE = 520;        // …and most remember a bed within this range of the hive
  const INIT_MEMORY_SHARE = 0.75;
  const INIT_REST = [0, 3];             // s the starting foragers rest before their first decision
  // Opening in daylight: the colony has been up a while. Foragers whose flowers
  // have been open WARM_OPEN_H or more may already be out (WARM_SHARE of them):
  // some on their way home with a load (WARM_HOME), the rest at their flowers.
  const WARM_OPEN_H = 0.25, WARM_SHARE = 0.8, WARM_HOME = 0.5;
  const ORIENT_FLIGHTS = [1, 2];        // orientation flights before a new forager forages

  // ---- flight ------------------------------------------------------------
  const CRUISE_SPEED = [70, 100];        // u/s, per bee
  const AGILITY = [170, 240];           // u/s² steering force limit, per bee
  const CRUISE_Z = [20, 36];            // cruise altitude, per bee
  const SPEED_TAKEOFF = 0.45, SPEED_PATCH = 0.6, SPEED_SCOUT = 0.85, SPEED_HOME = 1.06,
    SPEED_HURRY = 1.22, SPEED_ORIENT = 0.5, SPEED_FINAL = 0.36;
  // Long hauls: with far to go she cruises faster (up to +HAUL_BOOST beyond HAUL_D[1] units),
  // so trips to the far meadows stay near 3 in-game hours without cutting her time at the flowers.
  const HAUL_D = [280, 850], HAUL_BOOST = 0.55;
  const WANDER_OUT = 0.22, WANDER_SCOUT = 0.42, WANDER_SEARCH = 0.6, WANDER_HOME = 0.06, WANDER_APPROACH = 0.08;
  const CURVE_MAX = 0.32;               // lateral aim offset far from a target → gently arcing routes
  const WIND_DRIFT = 0.35;              // share of the wind's drift a flying bee is carried by
  const TURN_RATE = 8;                  // 1/s heading smoothing
  const BANK_GAIN = 0.11, BANK_MAX = 0.55, BANK_RATE = 7;
  const ALT_RATE = 2.4;                 // 1/s altitude response (glides, not lifts)
  const LADEN_DROP = 5;                 // a full crop flies this much lower
  const LAND_EPS = 1.5, LAND_EPS_Z = 1.3;
  const SIT_Z = 0.8;                    // a perched bee sits this far above the head's centre
  const APPROACH_R = 16;                // arrive radius when homing in on a flower
  const DESCENT_R = 50;                 // distance over which she glides down to a flower
  const APPROACH_MAX = 6;               // s: settle onto the flower regardless after this long
  const EDGE = 30;                      // keep targets this far inside the world

  // ---- hive approach & departure -----------------------------------------
  const LAND_SLOT = 8.5;                // ± spread of landing spots along the board
  const LAND_DY = 0.5;                  // landing spot: the front edge of the landing board
  const FUNNEL_DY = 30, FUNNEL_Z = 9;   // approach waypoint in front of (south of) the entrance
  const FUNNEL_ARRIVE = 45, FUNNEL_R = 14, FINAL_R = 30;
  const ENTER_TIME = 0.9, ENTER_DEPTH = 2.5, ENTER_RISE = 6; // the board is a ramp: walk back and up into the slot
  const SLOT_SPREAD = 0.4;              // landing offsets narrow to this share inside the slot
  const TAKEOFF_TIME = 1.2, FADE_TIME = 0.3;
  const LAUNCH_DIST = 42, LAUNCH_FRONT = 16;
  const ORIENT_TIME = [8, 12], ORIENT_R = [14, 72], ORIENT_SWEEP = 0.75, ORIENT_FRONT = 22;

  // ---- foraging ------------------------------------------------------------
  const CROP_MG = [34, 46];             // honey-stomach capacity (contract: ~40 mg)
  const POLLEN_LOAD = 16;               // two pellets of ~8 mg
  const SIP_RATE = 5;                   // mg/s of nectar while sipping
  const POLLEN_RATE = 2.2;              // mg/s packed while working anthers
  const POLLEN_SIP = 0.2;               // pollen foragers sip a little nectar to moisten pellets
  const SIP_TIME = [1.0, 2.1];          // longest stay on one flower
  const SIP_DRY = 0.45;                 // leave after this long with (almost) nothing flowing
  const DRY_FLOW = 0.15;                // mg/s that counts as "flowing"
  const GOOD_SIP = 1.5;                 // mg: a visit worth remembering the spot for
  const MIN_NECTAR = 1.0;               // plants with less are not worth landing on (scaled by the plant's
                                        // share of its bed's budget, so densely planted beds still count)
  const MIN_SHARE = 0.35;               // floor of that share
  const SCOUT_MIN_NECTAR = 2.0;
  const POLLEN_MIN = 0.6;
  const RECENT_N = 6;                   // recently visited plants a bee skips
  const SCENT_MARK = 2.5;               // s: plants another bee just left still smell "used"
  const SEARCH_R = 34;                  // meander radius around a remembered spot
  const SEARCH_SWEEP = 0.9;             // rad/s around the search centre
  const SEARCH_SENSE = 55, SEARCH_SENSE_GROW = 6, SEARCH_SENSE_MAX = 140, HOP_SENSE = 48;
  const SEARCH_GIVEUP = 14;             // s of fruitless searching
  const CONSTANCY_GIVEUP = 4;           // s before she accepts another species
  // A trip is a short, busy round: a 1–2 in-game-hour hop to a near bed (≈3 h
  // to the far meadows), a handful of flowers, home to unload. Steady traffic
  // on the landing board beats a few huge loads.
  const TRIP_MAX = 32;                  // s out: head home regardless
  const TRIP_TOTAL_MAX = 32;            // s: a forager heads home once her trip so far plus the flight
                                        // home would pass this (keeps far-meadow trips near 3 h)
  const HOME_ETA_PAD = 1.5;             // s added to the straight flight home (funnel, landing)
  const RETURN_FULL = 0.92;
  // The farther the patch, the longer she works it before flying home (as in
  // optimal foraging): quick hops to the beds round the hive, fuller loads
  // from the far meadows.
  const PATCH_BUDGET = [3.5, 6.5];      // s she means to spend working the patch on one trip, plus…
  const BUDGET_DIST = 100;              // …1 s per this many units from the hive (at most BUDGET_DIST_MAX s)…
  const BUDGET_DIST_MAX = 4;
  const FLOWER_BUDGET = [3, 5];         // …or this many flowers, plus…
  const FLOWER_DIST = 250;              // …one more per this many units, whichever comes first…
  const HOME_LOAD = 0.2;                // …once she carries this share of a crop (a poor patch keeps her longer)…
  const PATCH_OVERTIME = 2;             // …but never past this × her budget (nor OVERTIME_MAX s past it)
  const OVERTIME_MAX = 5;
  const POOR_LOAD = 0.15;               // a trip bringing less than this counts against the patch
  const RATE_REF = 2.2, POLLEN_RATE_REF = 0.9; // mg/s gathered while working a patch that feels "rich"
  const PATCH_ASSESS = 6, POOR_RATE = 0.3;      // after this long in a patch gathering < POOR_RATE × REF, she gives up on it
  const OUT_ARRIVE = 30;
  const POLLEN_BASE = 0.1, POLLEN_GAIN = 0.5, POLLEN_SHARE_MAX = 0.5;
  const IDLE_NEED = 0.3;                // below this nectar need (a honey-bound hive) foragers mostly stay in
  // Time memory: a forager knows when her flowers open and sets out just
  // before (arriving as they open) instead of searching closed beds at dawn.
  const OPEN_LEAD = [0.35, 0.05];       // h before her species' openHour she leaves (bold … cautious)
  const OPEN_WAIT_MAX = 4;              // only wait for flowers opening within this many hours
  const REFUSED_REST = 5;               // a forager whose load was turned away rests this many times longer

  // ---- energy (0..1) -----------------------------------------------------
  const DRAIN_FLY = 0.0042, DRAIN_LOAD = 0.0022, DRAIN_PERCH = 0.001;  // per sim s
  const REFUEL = 0.05;
  const TIRED = 0.3, EXHAUSTED = 0.16, DEPART_ENERGY = 0.55;
  const ENERGY_PER_MG = 0.035;

  // ---- hive life -----------------------------------------------------------
  const REST_TIME = [1, 3.5];
  const UNLOAD_TIME = [1.4, 2.8];
  const HIVE_THINK = [0.6, 1.2];
  const DANCE_FOLLOW = 0.55;            // chance per decision of meeting a dancer
  const PATIENCE = [6, 14];             // s an idle forager waits for dances before scouting herself
  const SPONTANEOUS_SCOUT = 0.3;
  const SWITCH_PEEK = 0.2, SWITCH_MARGIN = 0.15;   // employed bees lured away by clearly better dances
  const ADVERTISE_MIN = 0.35;           // trips below this aren't worth a dance
  const ABANDON_Q = 0.12, ABANDON_FAILS = 2;
  const ABANDON_REF = 0.45, ABANDON_RATE = 0.4; // per-trip chance of leaving a patch grows as its value falls below REF
  const SCOUT_EXPLOIT = [1, 2];         // trips a scout works her own find before exploring again
  const BOLDNESS = [0.18, 0.6];         // Env.forage a bee waits for before setting out
  const DEPART_P = 0.45;                // chance per decision that a ready bee actually goes (trickle, not a stampede)
  const SCOUT_BOLDNESS = 0.7;           // scouts are first out in the morning

  // ---- recruitment error (waggle-dance precision) ------------------------
  const DANCE_ANG_ERR = 0.11;           // rad, far dances
  const DANCE_ANG_ERR_NEAR = 0.3;       // extra scatter for near ones (round-dance vagueness)
  const DANCE_NEAR = 160;
  const DANCE_DIST_ERR = 0.12;

  // ---- scouting --------------------------------------------------------------
  const LEVY_MIN = 45, LEVY_MAX = 620, LEVY_MU = 2.0, LEVY_CANDIDATES = 3;
  const SCOUT_TIME = [18, 32];
  const SCOUT_SENSE = 60;
  const SCOUT_RANGE = 1150;             // distance from the hive scouts stay within
  const SCOUT_ACCEPT = [0.5, 0.2];      // quality a scout accepts, early → late in her flight
  const MAP_CELL = 150;                 // colony "knowledge map" cell
  const NOVELTY_CAP = DAY * 0.5;
  const PATCH_FOUND_Q = 0.45, PATCH_FOUND_GAP = 12, PATCH_FOUND_REPEAT = DAY * 0.5, PATCH_KNOWN_BY = 2;

  // ---- patch quality -------------------------------------------------------
  const SUGAR_REF = 0.5, RICH_REF = 9, POLLEN_REF = 6, QUALITY_DIST = 700, QUALITY_GAIN = 1.25;

  // ---- weather ---------------------------------------------------------------
  const RECALL_FORAGE = 0.12;           // below this everyone outside heads home
  const SHELTER_RAIN = 0.55, SHELTER_CLEAR = 0.28, SHELTER_DIST = 360, SHELTER_SENSE = 90, SHELTER_MAX = 20;
  const DUSK_HOME_DIST = 600;           // near dusk, bees this close to home fly on through the rain

  // ---- decisions & safety ----------------------------------------------------
  const SEARCH_THINK = 0.3, SCOUT_THINK = 0.45, FLY_THINK = 0.5;
  const JUMP_STAGGER = 6;               // s over which bees set out again after a clock jump

  // ---- milestones ------------------------------------------------------------
  const TRIP_MILESTONES = [100, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
  const VETERAN_TRIPS = 30;

  // ---- trails ----------------------------------------------------------------
  const TRAIL_LEN = 64, TRAIL_DT = 0.15, TRAIL_BUCKETS = 3, TRAIL_W = 2.2, TRAIL_CULL = 480; // ~10 s of path, CSS px wide
  const TRAIL_ALPHA = [0.95, 0.62, 0.3];
  const TRAIL_COLORS = ['#fff1bf', '#c58cf2', '#62b6f2', '#86d86c', '#ffb43c']; // take-off · scouting · outbound · foraging · homeward

  // ---- rendering -------------------------------------------------------------
  const BEE_LEN = 7;                    // body length in world units (stylised, oversized)
  const MIN_BEE_PX = 8.5;               // a bee is never drawn shorter than this many CSS px
  const GLINT_PX = 6.5, GLINT_ALPHA = 0.55, GLINT_ZOOM = [1.25, 0.7]; // far off, flying bees catch the sun: gold sparks
  const TINY_MAX_PX = 12;               // device px of bee length below which the simple "tiny" art is used…
  const FINE_MIN_PX = 20;               // …and from which the detailed "fine" art takes over (bold in between)
  const WING_FPS = 26;                  // wing-beat frame changes per animation second
  const BOB_AMP = 1.2;                  // u: cruising bob (cosmetic)
  const WOBBLE = 0.32;                  // u: hover wobble while sipping (cosmetic)
  const BANK_SQUASH = 0.5;
  const FLUTTER = 0.94;                 // perched bees buzz their wings when sin(...) exceeds this
  const SHADOW_ALPHA = 0.3, SHADOW_W = 5.5, SHADOW_GROW = 0.07, SHADOW_FADE_Z = 70;
  const SHADOW_SUN = 0.3, SHADOW_SUN_MAXZ = 24;
  const BASKET_R0 = 0.28, BASKET_R1 = 0.62, POLLEN_SHOW = 0.15;
  const C_WING_SHIMMER = 'rgba(238,247,255,0.72)', C_EDGE = 'rgba(150,92,10,0.55)';
  const C_WING_BLUR = 'rgba(232,244,255,0.3)', C_WING = 'rgba(244,250,255,0.6)', C_FOLD = 'rgba(236,246,255,0.42)';
  const C_HILITE = 'rgba(255,232,140,0.85)', C_THORAX = '#b07a2e', C_FUZZ = 'rgba(246,204,106,0.95)';
  const WING_TILT = [-0.3, 0, 0.3];     // bold beat frames: wings swept forward · level · back
  const TINY_SHIMMER = [2.4, 3.0, 2.7]; // tiny beat frames: lateral reach of the wing shimmer
  const SPR_X0 = -4.9, SPR_X1 = 4.6, SPR_Y = 4.9;   // sprite box in bee-local units
  const RES_MIN = 1, RES_MAX = 40;

  // ======================================================================
  // States & names
  // ======================================================================
  const IN_HIVE = 0, LEAVING = 1, SCOUTING = 2, OUTBOUND = 3, SEARCHING = 4, HARVESTING = 5,
    RETURNING = 6, ENTERING = 7, UNLOADING = 8, DANCING = 9;
  const STATE_NAMES = ['inHive', 'leaving', 'scouting', 'outbound', 'searching', 'harvesting', 'returning', 'entering', 'unloading', 'dancing'];
  const INSIDE = [true, false, false, false, false, false, false, false, true, true];
  /** Longest believable stay per state (sim s); the watchdog resolves anything longer. */
  const TIMEOUT = [Infinity, 30, 95, 75, 45, 14, 110, 4, 25, 240];
  const TRAIL_GROUP = [0, 0, 1, 2, 3, 3, 4, 4, 0, 0];
  const STATE_LABELS = {
    inHive: 'Resting', leaving: 'Taking off', scouting: 'Scouting', outbound: 'Flying out', searching: 'Searching',
    harvesting: 'Foraging', returning: 'Heading home', entering: 'Landing', unloading: 'Unloading', dancing: 'Dancing',
  };
  const STATE_COLORS = {
    inHive: '#d9b26a', leaving: TRAIL_COLORS[0], scouting: TRAIL_COLORS[1], outbound: TRAIL_COLORS[2], searching: TRAIL_COLORS[3],
    harvesting: TRAIL_COLORS[3], returning: TRAIL_COLORS[4], entering: TRAIL_COLORS[4], unloading: '#f4a72b', dancing: '#f07fa6',
  };
  const TRIP_ORIENT = 0, TRIP_SCOUT = 1, TRIP_NECTAR = 2, TRIP_POLLEN = 3;
  const TRIP_NAMES = ['orientation', 'scout', 'nectar', 'pollen'];

  const NAMES = ['Clover', 'Juniper', 'Maple', 'Saffron', 'Bramble', 'Hazel', 'Willow', 'Poppy', 'Marigold', 'Basil',
    'Thyme', 'Sorrel', 'Fennel', 'Tansy', 'Briar', 'Rowan', 'Aspen', 'Linden', 'Hawthorn', 'Elder', 'Sage', 'Rosemary',
    'Mallow', 'Yarrow', 'Betony', 'Clary', 'Dill', 'Nettle', 'Pippin', 'Quince', 'Bryony', 'Campion', 'Celandine', 'Daisy',
    'Dandelion', 'Fern', 'Flax', 'Hyssop', 'Iris', 'Ivy', 'Jasmine', 'Laurel', 'Lupin', 'Mint', 'Myrtle', 'Nutmeg', 'Olive',
    'Pansy', 'Pepper', 'Primrose', 'Rue', 'Senna', 'Tilly', 'Truffle', 'Violet', 'Wren', 'Zinnia', 'Buttercup', 'Cobnut',
    'Crumble', 'Dumpling', 'Fudge', 'Ginger', 'Muffin', 'Nougat', 'Pudding', 'Toffee', 'Waffle', 'Acorn', 'Almond',
    'Apricot', 'Barley', 'Beechnut', 'Bluebell', 'Borage', 'Bumble', 'Butterscotch', 'Camomile', 'Caramel', 'Cherry',
    'Cinnamon', 'Clementine', 'Cowslip', 'Cress', 'Custard', 'Damson', 'Elderflower', 'Figgy', 'Foxglove', 'Gooseberry',
    'Heather', 'Honeysuckle', 'Hollyhock', 'Kale', 'Lavender', 'Lilac', 'Lovage', 'Marjoram', 'Meadowsweet', 'Melilot',
    'Mirabelle', 'Oregano', 'Parsley', 'Peony', 'Periwinkle', 'Plum', 'Pumpkin', 'Rhubarb', 'Snapdragon', 'Speedwell',
    'Sweetpea', 'Tarragon', 'Teasel', 'Thistle', 'Treacle', 'Verbena', 'Wisteria', 'Woodruff', 'Bilberry', 'Sloe',
    'Agrimony', 'Angelica', 'Anise', 'Bergamot', 'Blackberry', 'Bracken', 'Brioche', 'Burdock', 'Caraway', 'Catkin',
    'Chervil', 'Chicory', 'Clove', 'Coriander', 'Crocus', 'Cumin', 'Daffodil', 'Elderberry', 'Eyebright', 'Fig',
    'Freesia', 'Gentian', 'Gorse', 'Hazelnut', 'Hollyberry', 'Hops', 'Juniper Berry', 'Larkspur', 'Lemon Balm', 'Linnet',
    'Lychee', 'Mace', 'Madder', 'Marshmallow', 'Medlar', 'Mulberry', 'Nasturtium', 'Oatcake', 'Orchid', 'Pebble',
    'Pimpernel', 'Pistachio', 'Poppyseed', 'Praline', 'Quill', 'Raspberry', 'Redcurrant', 'Robin', 'Rosehip', 'Saffy',
    'Sesame', 'Shortbread', 'Snowdrop', 'Sorbet', 'Sparrow', 'Strawberry', 'Sunny', 'Tamarind', 'Tansy Rose', 'Thrift',
    'Tormentil', 'Vetch', 'Wafer', 'Walnut', 'Wheatear', 'Whortle', 'Willowherb', 'Yarrowbell', 'Zest', 'Bluet'];
  // later namesakes are told apart by a little epithet, not a number
  const EPITHETS = ['the Younger', 'the Bold', 'the Swift', 'Goldwing', 'the Gentle', 'Sunbeam', 'the Brave', 'Brighteye',
    'the Small', 'Quickfoot', 'the Busy', 'Honeydew', 'the Merry', 'Dustwing', 'the Kind', 'Fuzzback', 'the Wise',
    'Pollenpaw', 'the Nimble', 'Dewdrop', 'the Steady', 'Hummer', 'the Fair', 'Amberstripe'];

  // ======================================================================
  // Module state
  // ======================================================================
  const list = [];
  const byIdMap = new Map();
  const claimed = new Set();            // plants a bee is landing on or sitting on
  let rng = BH.rng;                     // private stream (forked in init)
  let nextId = 1;
  let names = NAMES.slice(), nameIdx = 0;
  const nameUses = Object.create(null);

  // per-step environment & hive snapshot (read once per update)
  let EX = 0, EY = 0, EZ = 9, SLOT_RISE = ENTER_RISE;
  const fallbackEntrance = { x: WORLD_W / 2, y: WORLD_H / 2 + 6, z: 9 };
  let envForage = 1, envRain = 0, envNight = false, envTemp = 18, envLight = 1;
  let windX = 0, windY = 0;
  let kTurn = 0, kAlt = 0, kBank = 0;

  // findFlower predicate context (one shared predicate: no per-call closures)
  let curBee = null, curSpecies = null, curPollen = false, curMin = 0;
  const scratch = [];

  // the colony's shared "where have we looked lately" map (drives scout novelty)
  const MAP_W = Math.ceil(WORLD_W / MAP_CELL), MAP_H = Math.ceil(WORLD_H / MAP_CELL);
  const lastSeen = new Float64Array(MAP_W * MAP_H);

  const colony = {
    tripsToday: 0, totalTrips: 0, sippedTodayMg: 0, pollenToday: 0, discoveries: 0, deaths: 0, born: 0,
    carriedMg: 0,                       // nectar in the crops of bees out in the garden or on their way home
    refusedTodayMg: 0,                  // nectar the house bees had no room for today
  };
  // the old name of sippedTodayMg (mg sipped from flowers today), kept as an alias
  Object.defineProperty(colony, 'nectarToday', { get() { return colony.sippedTodayMg; }, set(v) { colony.sippedTodayMg = v; }, enumerable: true });
  const counts = {
    total: 0, inHive: 0, outside: 0, scouting: 0, outbound: 0, foraging: 0, returning: 0, dancing: 0, resting: 0,
    leaving: 0, searching: 0, harvesting: 0, entering: 0, unloading: 0, sheltering: 0, orienting: 0,
    pollenForagers: 0, scouts: 0, employed: 0, unemployed: 0,
  };
  let countsReady = false;
  let lastSimTime = 0, pendingDead = 0;
  let firstFlightDay = 0, allHomeDay = 0, tripMilestoneIdx = 0;
  const announced = new Map();          // patch → sim time it was last announced
  let lastAnnounce = -1e9;
  const needs = { nectar: 0.7, pollen: 0.3 };
  let needsAt = -1e9;
  const placeCache = new Map(), speciesNameCache = new Map();
  const warned = Object.create(null);
  const health = { nan: 0, watchdog: 0, lastWatchdog: '' };
  const abandoned = { drained: 0, searched: 0, poorLoad: 0, poorValue: 0 };   // why foragers left their patches (health())
  let trailsDrawnFrame = -10;
  const vis = [];                       // bees drawn this frame
  const trailPaths = [];

  // ======================================================================
  // Small helpers
  // ======================================================================
  function readEntrance() {
    const Hv = BH.Hive, e = Hv && Hv.entrance;
    const ok = e && Number.isFinite(e.x) && Number.isFinite(e.y) && (e.x > 0 || e.y > 0);
    const src = ok ? e : fallbackEntrance;
    EX = src.x; EY = src.y; EZ = Number.isFinite(src.z) ? src.z : 9;
    // a hive may say exactly how high its entrance slot sits above the landing point
    SLOT_RISE = ok && Number.isFinite(e.slotZ) ? e.slotZ - EZ : ENTER_RISE;
  }

  /** Without an Env module bees still keep sensible hours. */
  function fallbackForage(h) { return smooth(6.2, 7.5, h) * (1 - smooth(19, 20.3, h)); }
  function readEnv() {
    const E = BH.Env;
    const h = sim.hour;
    envForage = E && Number.isFinite(E.forage) ? E.forage : fallbackForage(h);
    envRain = E ? E.rain || 0 : 0;
    envNight = E ? !!E.isNight : (h < 5.8 || h > 20.3);
    envTemp = E && Number.isFinite(E.temperature) ? E.temperature : 18;
    envLight = E && Number.isFinite(E.light) ? E.light : fallbackForage(h) > 0.05 ? 1 : 0.2;
    const w = E && E.wind;
    windX = w && Number.isFinite(w.x) ? w.x : 0;
    windY = w && Number.isFinite(w.y) ? w.y : 0;
  }

  /** Call an optional Hive method; a neighbour's failure never stops the bees. */
  function hiveCall(name, a, b, c, d) {
    const Hv = BH.Hive, fn = Hv && Hv[name];
    if (typeof fn !== 'function') return undefined;
    try { return fn.call(Hv, a, b, c, d); } catch (err) {
      if (!warned[name]) { warned[name] = true; console.error('[BH] Bees: Hive.' + name + ' threw', err); }
      return undefined;
    }
  }
  function hiveNeeds() {
    if (sim.time - needsAt < 1) return needs;
    needsAt = sim.time;
    const r = hiveCall('needs');
    if (r) { needs.nectar = Number.isFinite(r.nectar) ? r.nectar : 0.7; needs.pollen = Number.isFinite(r.pollen) ? r.pollen : 0.3; }
    return needs;
  }
  function dancesActive() { const d = BH.Hive && BH.Hive.dances; return !!(d && d.length); }

  function speciesById(id) { const F = BH.Flowers; return (id && F && F.species && F.species[id]) || null; }
  /** Lower-case species name for sentences ("evening primrose"). */
  function spName(sp) {
    if (!sp) return 'flower';
    let s = speciesNameCache.get(sp);
    if (!s) { s = String(sp.name || sp.id || 'flower').toLowerCase(); speciesNameCache.set(sp, s); }
    return s;
  }
  /** "the Lavender field", "the garden at Rosehip Cottage", "your poppies". */
  function placeName(patch) {
    if (!patch) return 'the garden';
    let s = placeCache.get(patch);
    if (s) return s;
    const bed = patch.bed;
    const n = (bed && bed.name) || patch.name || '';
    const houses = BH.layout && BH.layout.houses;
    const house = bed && bed.house && houses ? houses.find((h) => h.id === bed.house) : null;
    if (!n) s = 'a flower patch';
    else if (/^your\b/i.test(n)) s = 'your' + n.slice(4);
    else if (house && house.name && /cottage garden/i.test(n)) s = 'the garden at ' + house.name;
    else s = 'the ' + n;
    placeCache.set(patch, s);
    return s;
  }
  function patchNear(x, y, r) {
    const F = BH.Flowers, ps = F && F.patches;
    if (!ps) return null;
    let best = null, bd = r * r;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i], d = M.dist2(x, y, p.x, p.y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  function nextName() {
    const base = names[nameIdx % names.length];
    nameIdx++;
    const n = (nameUses[base] = (nameUses[base] || 0) + 1);
    if (n === 1) return base;
    // each name walks the epithet list from its own starting point; long runs add a numeral
    let off = 0;
    for (let i = 0; i < base.length; i++) off = (off * 31 + base.charCodeAt(i)) % 997;
    const k = n - 2, e = EPITHETS[(k + off) % EPITHETS.length], round = Math.floor(k / EPITHETS.length);
    return base + ' ' + e + (round ? ' ' + ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][Math.min(7, round - 1)] : '');
  }
  function milestone(kind, value, text) { BH.events.emit('milestone', { kind, value, text }); }

  function loadFrac(b) { return b.tripKind === TRIP_POLLEN ? b.pollen / POLLEN_LOAD : b.nectar / b.nectarCap; }
  function loadFull(b) { return b.tripKind === TRIP_POLLEN ? b.pollen >= POLLEN_LOAD : b.nectar >= b.nectarCap - 0.05; }
  function distHome2(b) { const dx = b.x - EX, dy = b.y - EY; return dx * dx + dy * dy; }
  /** Where a bee perches on a plant: the main head, riding its sway and landing dip. */
  function perchZ(f) { return f.z - (f.dip || 0) + SIT_Z; }

  // ---- colony knowledge map --------------------------------------------------
  function cellIndex(x, y) {
    const cx = clamp((x / MAP_CELL) | 0, 0, MAP_W - 1), cy = clamp((y / MAP_CELL) | 0, 0, MAP_H - 1);
    return cy * MAP_W + cx;
  }
  function markCell(x, y) { lastSeen[cellIndex(x, y)] = sim.time; }
  function novelty(x, y) { return Math.min(NOVELTY_CAP, sim.time - lastSeen[cellIndex(x, y)]); }

  // ---- forage value of a plant ---------------------------------------------
  /** How rewarding (0..1) a plant's patch is from the hive's point of view:
   *  sugar concentration × how much a plant holds × how full the patch is ÷
   *  flight distance. This is what scouts judge and dances encode. */
  /** The plant's share of what one of its kind would hold on its own (Flowers
   *  spreads a bed's budget over its plants: the denser the bed, the smaller each). */
  function plantShare(f) { return clamp(f.nectarScale || 1, MIN_SHARE, 1); }
  function foodQuality(f, pollen, x, y) {
    const sp = f.species || {};
    const dx = x - EX, dy = y - EY;
    const distF = 1 / (1 + Math.pow(Math.sqrt(dx * dx + dy * dy) / QUALITY_DIST, 1.4));
    let avail, rich;
    if (pollen) {
      const pm = f.pollenMax || sp.pollenMax || 4, ps = f.patch && f.patch.pollenScale > 0 ? clamp(f.patch.pollenScale, MIN_SHARE, 1) : 1;
      avail = pm > 0 ? clamp(f.pollen / pm, 0, 1) : 0.5;
      rich = Math.sqrt(clamp(pm / ps / POLLEN_REF, 0.3, 1.5));
      return clamp(QUALITY_GAIN * rich * (0.2 + 0.8 * avail) * distF, 0, 1);
    }
    const pt = f.patch;
    if (pt && pt.capacity > 0) avail = clamp(pt.nectar / pt.capacity, 0, 1);
    else avail = f.nectarMax > 0 ? clamp(f.nectar / f.nectarMax, 0, 1) : 0.5;
    const sugar = Number.isFinite(f.sugar) ? f.sugar : Number.isFinite(sp.sugar) ? sp.sugar : 0.4;
    const sugarF = Math.pow(clamp(sugar / SUGAR_REF, 0.05, 1.2), 0.7);
    // richness of the kind of flower, not of this plant's share of a crowded bed
    rich = Math.sqrt(clamp((f.nectarMax ? f.nectarMax / plantShare(f) : sp.nectarMax || 6) / RICH_REF, 0.3, 1.5));
    return clamp(QUALITY_GAIN * sugarF * rich * (0.2 + 0.8 * avail) * distF, 0, 1);
  }

  // ---- finding flowers ---------------------------------------------------
  /** Predicate for Flowers.findNearest: plants this bee should NOT pick. */
  function excludeFlower(f) {
    if (curSpecies !== null && f.species !== curSpecies) return true;     // flower constancy
    if (claimed.has(f)) return true;                                       // another bee is on it
    const rec = curBee.recent;
    for (let i = 0; i < RECENT_N; i++) if (rec[i] === f) return true;     // she just emptied it
    if (sim.time - f.lastVisit < SCENT_MARK) return true;                  // someone else just did
    if (curPollen ? !(f.pollen >= POLLEN_MIN) : f.nectar < curMin * plantShare(f)) return true;
    return false;
  }
  function findFlower(b, x, y, r, allowSwitch) {
    const F = BH.Flowers;
    if (!F || typeof F.findNearest !== 'function') return null;
    curBee = b;
    curPollen = b.tripKind === TRIP_POLLEN;
    const m = b.memory;
    curSpecies = b.tripSpecies || (m && m.recruit ? speciesById(m.speciesId) : null);
    curMin = curPollen ? 0 : b.tripKind === TRIP_SCOUT && b.s === SCOUTING ? SCOUT_MIN_NECTAR : MIN_NECTAR;
    const min = curMin * MIN_SHARE;     // coarse cut; excludeFlower applies each plant's own share
    let f = F.findNearest(x, y, r, min, excludeFlower);
    if (!f && curSpecies !== null && allowSwitch) { curSpecies = null; f = F.findNearest(x, y, r, min, excludeFlower); }
    curBee = null; curSpecies = null;
    return f || null;
  }
  function stillWorthIt(b, f) {
    if (f.open !== undefined && f.open < 0.5) return false;
    return b.tripKind === TRIP_POLLEN ? f.pollen >= POLLEN_MIN * 0.5 : f.nectar >= MIN_NECTAR * 0.5 * plantShare(f);
  }
  /** A tall-enough plant near (x, y) to shelter under, or null. */
  function shelterPlant(x, y) {
    const F = BH.Flowers;
    if (!F || typeof F.query !== 'function') return null;
    scratch.length = 0;
    F.query(x, y, SHELTER_SENSE, scratch);
    let best = null, bd = Infinity;
    for (let i = 0; i < scratch.length; i++) {
      const f = scratch[i];
      if (!(f.z >= 6)) continue;
      const d = M.dist2(x, y, f.x, f.y);
      if (d < bd) { bd = d; best = f; }
    }
    scratch.length = 0;
    return best;
  }

  // ======================================================================
  // Bee
  // ======================================================================
  function Bee(o) {
    this.id = nextId++;
    this.name = o.name || nextName();
    this.x = EX; this.y = EY; this.z = EZ;
    this.vx = 0; this.vy = 0; this.heading = Math.PI / 2;
    this.state = 'inHive'; this.s = IN_HIVE; this.stateTime = 0;
    this.energy = Number.isFinite(o.energy) ? o.energy : rng.range(0.75, 1);
    this.age = Math.max(0, +o.age || 0);
    let life = Number.isFinite(o.lifespan) ? o.lifespan : rng.range(LIFESPAN_DAYS[0], LIFESPAN_DAYS[1]) * DAY;
    // a bee that joins the foragers late in life still gets a little time outside
    if (this.age > life - MIN_LEFT_DAYS[0] * DAY) life = this.age + rng.range(MIN_LEFT_DAYS[0], MIN_LEFT_DAYS[1]) * DAY;
    this.lifespan = life;
    this.born = sim.time;
    this.nectar = 0; this.nectarCap = rng.range(CROP_MG[0], CROP_MG[1]);
    this.pollen = 0; this.pollenColor = null;
    this.trips = 0; this.lifetimeNectar = 0; this.lifetimePollen = 0; this.flowersVisited = 0;
    this.target = null;
    this.memory = o.memory || null;
    this.role = o.role === 'scout' || o.role === 'forager' ? o.role : rng() < SCOUT_FRACTION ? 'scout' : 'forager';
    this.inHive = true; this.visible = false; this.dancing = false; this.dead = false;
    this.activity = 'Resting in the hive';
    this.favourite = null; this.favouriteCount = 0; this.speciesVisits = Object.create(null);
    // personality & flight style
    this.speed = rng.range(CRUISE_SPEED[0], CRUISE_SPEED[1]);
    this.force = rng.range(AGILITY[0], AGILITY[1]);
    this.cruiseZ = rng.range(CRUISE_Z[0], CRUISE_Z[1]);
    this.boldness = rng.range(BOLDNESS[0], BOLDNESS[1]);
    this.patience = rng.range(PATIENCE[0], PATIENCE[1]);
    this.wf1 = rng.range(0.6, 1.1); this.wf2 = rng.range(1.7, 2.6);
    this.wp1 = rng.angle(); this.wp2 = rng.angle();
    this.bobF = rng.range(1.6, 2.6); this.wingSeed = rng.range(0, 3);
    this.landOff = rng.range(-LAND_SLOT, LAND_SLOT);
    this.orientLeft = o.experienced ? 0 : rng.int(ORIENT_FLIGHTS[0], ORIENT_FLIGHTS[1]);
    // motion state
    this.curve = 0; this.bank = 0; this.fade = 1; this.faceHive = false;
    this.searchZ = 16;
    // trip bookkeeping
    this.tripKind = TRIP_NECTAR; this.tripTime = 0; this.tripSpecies = null; this.tripFlowers = 0;
    this.tripNectar = 0; this.tripPollen = 0; this.patchTime = 0; this.legD = 0;
    this.tripSugar = 0;                 // Σ mg × sugar of the nectar in her crop (the hive ripens it by sugar)
    this.patchBudget = PATCH_BUDGET[1]; this.flowerBudget = FLOWER_BUDGET[1]; this.budgetSet = false; this.poorTrip = false;
    this.availSum = 0; this.availN = 0; this.goodX = 0; this.goodY = 0; this.goodN = 0;
    this.lastFlower = null; this.recent = new Array(RECENT_N).fill(null); this.recentIdx = 0;
    this.recalled = false; this.selfFeeding = false; this.refused = false;
    this.think = sim.time + rng.range(0, 2); this.restFor = rng.range(0, 6);
    this.launchX = 0; this.launchY = 0; this.legX = 0; this.legY = 0;
    this.searchX = 0; this.searchY = 0; this.searchR = SEARCH_R; this.searchAng = 0; this.searchDir = 1; this.searchTime = 0;
    this.approachTime = 0; this.sipTime = 0; this.sipMax = 2; this.sipGot = 0; this.dryTime = 0;
    this.homePhase = 0; this.hurry = false;
    this.sheltering = false; this.shelterF = null; this.shelterLanded = false; this.shelterT = 0;
    this.shelterDone = false;           // she has sat out one spell this trip (at night she then flies on home)
    this.danceQ = 0; this.danceFor = 0; this.unloadFor = 0; this.forget = false;
    this.scoutDur = 40; this.scoutTrips = 0; this.orientDur = 10; this.recruitDist = 0;
    this.x0 = 0; this.y0 = 0;
    this.trail = null; this.trailG = null; this.trailHead = 0; this.trailCount = 0; this.trailNext = 0;
  }

  function setState(b, s) {
    b.s = s; b.state = STATE_NAMES[s]; b.stateTime = 0;
    const inside = INSIDE[s];
    b.inHive = inside; b.visible = !inside; b.dancing = s === DANCING;
  }

  // ======================================================================
  // Flight
  // ======================================================================
  /** Seek/arrive toward (tx, ty): desired velocity (with wander and an arcing
   *  lateral bias far from the target) minus current velocity, clipped to the
   *  bee's agility. `drift` scales how much wind carries her (bees cancel it
   *  when homing in on something precise). Returns the distance to the target. */
  /** Cruise-speed factor for a long leg (from the distance left at the previous step). */
  function haul(b) { const d = b.legD; return d > HAUL_D[0] ? 1 + HAUL_BOOST * smooth(HAUL_D[0], HAUL_D[1], d) : 1; }
  function steer(b, tx, ty, speedMul, arriveR, wander, dt, drift) {
    const dx = tx - b.x, dy = ty - b.y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
    const ux = dx / d, uy = dy / d;
    let sp = b.speed * speedMul;
    // arrive with constant deceleration (v ∝ √d): brisk, yet she never overshoots
    if (d < arriveR) sp *= Math.max(0.05, Math.sqrt(d / arriveR));
    const t = sim.time;
    // wander fades out close to the target so she always converges
    const w = wander * (Math.sin(t * b.wf1 + b.wp1) + 0.55 * Math.sin(t * b.wf2 + b.wp2)) * Math.min(1, d / 30);
    const lat = w + b.curve * smooth(40, 420, d);
    const n = sp / Math.sqrt(1 + lat * lat);
    let sx = (ux - uy * lat) * n - b.vx, sy = (uy + ux * lat) * n - b.vy;
    const sl = Math.sqrt(sx * sx + sy * sy), maxDv = b.force * dt;
    if (sl > maxDv) { const k = maxDv / sl; sx *= k; sy *= k; }
    b.vx += sx; b.vy += sy;
    const dr = drift * WIND_DRIFT * smooth(8, 70, d);
    b.x += (b.vx + windX * dr) * dt;
    b.y += (b.vy + windY * dr) * dt;
    turn(b, dt);
    return d;
  }

  /** Smoothed heading (follows the flight direction, or faces the hive on
   *  orientation flights) and banking from the turn rate. */
  function turn(b, dt) {
    let want = b.heading;
    if (b.faceHive) want = Math.atan2(EY - b.y, EX - b.x);
    else if (b.vx * b.vx + b.vy * b.vy > 9) want = Math.atan2(b.vy, b.vx);
    const dh = wrapAngle(want - b.heading) * kTurn;
    b.heading = wrapAngle(b.heading + dh);
    b.bank += (clamp((dh / dt) * BANK_GAIN, -BANK_MAX, BANK_MAX) - b.bank) * kBank;
  }

  function climb(b, tz) { b.z += (tz - b.z) * kAlt; if (b.z < 0.5) b.z = 0.5; }

  // ======================================================================
  // Trips: planning & departure
  // ======================================================================
  function pollenChance() { return clamp(POLLEN_BASE + POLLEN_GAIN * hiveNeeds().pollen, 0.03, POLLEN_SHARE_MAX); }

  function recruit() {
    const r = hiveCall('recruit', rng);
    return r && Number.isFinite(r.x) && Number.isFinite(r.y) ? r : null;
  }

  /** Turn a dance into a believed location: the waggle run's angle and length
   *  are read with error (vaguer for close patches, like a round dance). */
  function adoptDance(b, d) {
    const dx = d.x - EX, dy = d.y - EY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const ang = Math.atan2(dy, dx) + rng.gauss() * (DANCE_ANG_ERR + DANCE_ANG_ERR_NEAR / (1 + dist / DANCE_NEAR));
    const nd = dist * Math.max(0.5, 1 + rng.gauss() * DANCE_DIST_ERR);
    const x = clamp(EX + Math.cos(ang) * nd, EDGE, WORLD_W - EDGE), y = clamp(EY + Math.sin(ang) * nd, EDGE, WORLD_H - EDGE);
    const sp = speciesById(d.speciesId);
    const near = patchNear(d.x, d.y, 160);
    b.memory = {
      x, y, quality: clamp(+d.quality || 0.3, 0, 1), speciesId: d.speciesId || null, patch: null,
      name: near ? placeName(near) : sp ? 'the ' + spName(sp) : 'the flowers', failures: 0, recruit: true, found: sim.time,
    };
    b.recruitDist = nd;
  }

  function setSearchZ(b) {
    const m = b.memory;
    let hz = 14;
    if (m) {
      if (m.patch && m.patch.maxZ > 0) hz = m.patch.maxZ;
      else { const sp = speciesById(m.speciesId); if (sp && sp.z) hz = sp.z * 1.15; }
    }
    b.searchZ = clamp(hz + 8, 12, 48);
  }

  /** Decide what an idle bee in the hive does next (called at think ticks). */
  function planTrip(b) {
    if (b.orientLeft > 0) { depart(b, TRIP_ORIENT); return; }
    if (b.role === 'scout' && !b.memory) { b.scoutTrips = rng.int(SCOUT_EXPLOIT[0], SCOUT_EXPLOIT[1]); depart(b, TRIP_SCOUT); return; }
    const kind = rng() < pollenChance() ? TRIP_POLLEN : TRIP_NECTAR;
    // a (nearly) honey-bound hive: most nectar foragers stay in rather than bring loads nobody can store
    if (kind === TRIP_NECTAR && b.role !== 'scout') {
      const need = hiveNeeds().nectar;
      if (need < IDLE_NEED && rng() > need / IDLE_NEED) {
        b.activity = 'The hive is full — idling on the comb';
        b.restFor = b.stateTime + rng.range(REST_TIME[0], REST_TIME[1]) * 2;
        return;
      }
    }
    if (b.memory && waitForFlowers(b)) return;
    if (b.memory) {
      // a much livelier dance can lure an employed forager away from her patch
      if (rng() < SWITCH_PEEK) {
        const d = recruit();
        if (d && d.quality > b.memory.quality + SWITCH_MARGIN && M.dist2(d.x, d.y, b.memory.x, b.memory.y) > 120 * 120) adoptDance(b, d);
      }
      depart(b, kind);
      return;
    }
    if (rng() < DANCE_FOLLOW) {
      const d = recruit();
      if (d) { adoptDance(b, d); depart(b, kind); return; }
    }
    if (b.stateTime - b.restFor > b.patience && rng() < SPONTANEOUS_SCOUT) { depart(b, TRIP_SCOUT); return; }
    b.activity = dancesActive() ? 'Watching the dancers' : 'Waiting for news of flowers';
  }

  /** Her flowers are not open yet: she waits in the hive (true) rather than
   *  set out early. Bees learn when their flowers give nectar. */
  function waitForFlowers(b) {
    const sp = speciesById(b.memory.speciesId);
    if (!sp || !Number.isFinite(sp.openHour)) return false;
    let until = sp.openHour - lerp(OPEN_LEAD[0], OPEN_LEAD[1], clamp((b.boldness - BOLDNESS[0]) / (BOLDNESS[1] - BOLDNESS[0]), 0, 1)) - sim.hour;
    until -= Math.floor(until / 24) * 24;   // hours until she sets out, round the clock
    if (until <= 0 || until > OPEN_WAIT_MAX) return false;
    b.activity = 'Waiting for the ' + spName(sp) + ' to open';
    b.restFor = b.stateTime + Math.min(until * BH.SECONDS_PER_HOUR, rng.range(1, 2.5));
    return true;
  }

  function depart(b, kind) {
    b.tripKind = kind;
    b.tripTime = 0; b.tripSpecies = null; b.tripFlowers = 0; b.tripNectar = 0; b.tripPollen = 0; b.patchTime = 0; b.tripSugar = 0;
    b.patchBudget = rng.range(PATCH_BUDGET[0], PATCH_BUDGET[1]); b.flowerBudget = rng.int(FLOWER_BUDGET[0], FLOWER_BUDGET[1]); b.budgetSet = false; b.poorTrip = false;
    b.availSum = 0; b.availN = 0; b.goodX = 0; b.goodY = 0; b.goodN = 0; b.lastFlower = null;
    for (let i = 0; i < RECENT_N; i++) b.recent[i] = null;
    b.nectar = 0; b.pollen = 0; b.pollenColor = null;
    b.sheltering = false; b.shelterLanded = false; b.shelterDone = false; b.hurry = false; b.recalled = false; b.faceHive = false;
    // she emerges from the slot mouth, at the top of the board
    b.x = EX + b.landOff * SLOT_SPREAD; b.y = EY - ENTER_DEPTH; b.z = EZ + SLOT_RISE;
    b.vx = 0; b.vy = 12; b.heading = Math.PI / 2; b.bank = 0;
    b.curve = rng.range(-CURVE_MAX, CURVE_MAX);
    // the take-off arc leaves the board forward, already bending toward the destination
    let dx = 0, dy = 1;
    if (kind === TRIP_SCOUT) { const a = rng.angle(); dx = Math.cos(a); dy = Math.sin(a); }
    else if (kind !== TRIP_ORIENT && b.memory) { dx = b.memory.x - EX; dy = b.memory.y - EY; }
    const dl = Math.sqrt(dx * dx + dy * dy) || 1;
    b.launchX = EX + b.landOff * 2 + (dx / dl) * LAUNCH_DIST;
    b.launchY = EY + LAUNCH_FRONT + Math.max(-0.3, dy / dl) * LAUNCH_DIST * 0.7;
    if (kind === TRIP_ORIENT) b.orientDur = rng.range(ORIENT_TIME[0], ORIENT_TIME[1]);
    if (kind === TRIP_SCOUT) b.scoutDur = rng.range(SCOUT_TIME[0], SCOUT_TIME[1]);
    if (b.memory) setSearchZ(b);
    b.trailCount = 0;
    setState(b, LEAVING);
    b.fade = 0;
    b.activity = kind === TRIP_ORIENT ? 'On an orientation flight, memorising the hive' : 'Taking off';
    if (firstFlightDay !== sim.day && !envNight) {
      firstFlightDay = sim.day;
      if (sim.hour < 10) milestone('firstFlight', sim.day, b.name + ' is the first forager out this morning');
    }
  }

  function outboundText(b) {
    const m = b.memory;
    if (m.recruit) return 'Following a dance to ' + m.name;
    return b.tripKind === TRIP_POLLEN ? 'Flying to ' + m.name + ' for pollen' : 'Flying to ' + m.name;
  }

  function beginTrip(b) {
    if (b.tripKind === TRIP_SCOUT || !b.memory) {
      if (b.tripKind !== TRIP_SCOUT) { b.tripKind = TRIP_SCOUT; b.scoutDur = rng.range(SCOUT_TIME[0], SCOUT_TIME[1]); }
      setState(b, SCOUTING);
      nextLeg(b);
      b.think = sim.time + SCOUT_THINK;
      b.activity = 'Scouting for new flowers';
      return;
    }
    setState(b, OUTBOUND);
    b.think = sim.time + rng.range(0, FLY_THINK);
    b.activity = outboundText(b);
  }

  // ======================================================================
  // State behaviours
  // ======================================================================
  function stepInHive(b, dt) {
    b.energy = Math.min(1, b.energy + REFUEL * dt);
    if (b.age > b.lifespan) { die(b, 'age'); return; }
    if (sim.time < b.think) return;
    b.think = sim.time + rng.range(HIVE_THINK[0], HIVE_THINK[1]);
    if (b.stateTime < b.restFor) return;
    const need = b.role === 'scout' ? b.boldness * SCOUT_BOLDNESS : b.boldness;
    if (envForage < need) { b.activity = restReason(); return; }
    if (b.energy < DEPART_ENERGY) { b.activity = 'Refuelling on honey'; return; }
    if (rng() > DEPART_P) return;
    planTrip(b);
  }
  function restReason() {
    if (envNight) return 'Asleep in the hive';
    if (envRain > 0.3) return 'Waiting out the rain';
    if (envTemp < 12) return 'Waiting for the air to warm up';
    if (envLight < 0.35) return 'Waiting for the sun';
    return 'Resting in the hive';
  }

  function stepUnloading(b, dt) {
    b.energy = Math.min(1, b.energy + REFUEL * dt);
    if (b.stateTime < b.unloadFor) return;
    let dur = 0;
    const m = b.memory;
    if (b.danceQ > 0 && m) {
      dur = +hiveCall('advertise', b, { x: m.x, y: m.y, quality: b.danceQ, speciesId: m.speciesId, name: m.name }) || 0;
    }
    if (dur > 0) { b.danceFor = dur; setState(b, DANCING); b.activity = 'Dancing about ' + m.name; }
    else toRest(b);
  }
  function stepDancing(b, dt) {
    b.energy = Math.min(1, b.energy + REFUEL * dt);
    if (b.stateTime >= b.danceFor) toRest(b);
  }
  function toRest(b) {
    if (b.forget) { b.forget = false; b.memory = null; }
    setState(b, IN_HIVE);
    b.restFor = rng.range(REST_TIME[0], REST_TIME[1]) * (b.refused ? REFUSED_REST : 1);
    b.refused = false;
    b.think = sim.time + rng.range(0.3, 1);
    b.activity = 'Resting after her trip';
  }

  // ---- leaving: take-off arc, orientation flights -------------------------
  function stepLeaving(b, dt) {
    const t = b.stateTime;
    b.fade = Math.min(1, t / FADE_TIME);
    if (b.tripKind === TRIP_ORIENT && t > TAKEOFF_TIME) { stepOrient(b, dt, t - TAKEOFF_TIME); return; }
    steer(b, b.launchX, b.launchY, SPEED_TAKEOFF + (1 - SPEED_TAKEOFF) * smooth(0, TAKEOFF_TIME, t), 0, WANDER_OUT * 0.5, dt, 0.5);
    climb(b, lerp(EZ + SLOT_RISE, b.tripKind === TRIP_ORIENT ? EZ + 10 : b.cruiseZ, smooth(0, TAKEOFF_TIME * 1.4, t)));
    if (t >= TAKEOFF_TIME && b.tripKind !== TRIP_ORIENT) beginTrip(b);
  }
  /** Young bees hover in widening figure-of-eight arcs in front of the hive,
   *  facing it, to learn its look before their first real trip. */
  function stepOrient(b, dt, t) {
    const p = clamp(t / b.orientDur, 0, 1);
    const R = lerp(ORIENT_R[0], ORIENT_R[1], smooth(0, 0.8, p));
    const ph = t * ORIENT_SWEEP + b.wp1;
    const tx = EX + Math.sin(ph) * R;
    const ty = EY + ORIENT_FRONT + R * 0.25 * (1 - Math.cos(2 * ph));
    b.faceHive = true;
    steer(b, tx, ty, SPEED_ORIENT, 12, 0.05, dt, 0.3);
    climb(b, EZ + 6 + 22 * p);
    if (t >= b.orientDur) {
      b.faceHive = false;
      b.orientLeft = Math.max(0, b.orientLeft - 1);
      goHome(b, 'Coming home from her orientation flight', false);
    }
  }

  // ---- scouting: Lévy flight -------------------------------------------------
  /** Next Lévy leg: power-law step length (mostly short hops, now and then a
   *  long relocation), heading chosen among a few candidates by how long the
   *  colony hasn't looked there, a little persistence, and the home range. */
  function nextLeg(b) {
    let best = -Infinity, bx = b.x, by = b.y;
    for (let i = 0; i < LEVY_CANDIDATES; i++) {
      const u = rng();
      const L = Math.min(LEVY_MAX, LEVY_MIN / Math.pow(1 - u * 0.999, 1 / (LEVY_MU - 1)));
      const a = rng() * TAU;
      const x = clamp(b.x + Math.cos(a) * L, EDGE, WORLD_W - EDGE), y = clamp(b.y + Math.sin(a) * L, EDGE, WORLD_H - EDGE);
      const dx = x - EX, dy = y - EY, dh = Math.sqrt(dx * dx + dy * dy);
      let score = novelty(x, y) / NOVELTY_CAP + 0.25 * Math.cos(a - b.heading) + rng() * 0.15;
      if (dh > SCOUT_RANGE) score -= (2 * (dh - SCOUT_RANGE)) / SCOUT_RANGE;
      if (score > best) { best = score; bx = x; by = y; }
    }
    b.legX = bx; b.legY = by;
  }
  function stepScouting(b, dt) {
    const d = steer(b, b.legX, b.legY, SPEED_SCOUT, 0, WANDER_SCOUT, dt, 1);
    climb(b, b.cruiseZ + 4);
    if (d < 20) nextLeg(b);
    if (sim.time < b.think) return;
    b.think = sim.time + SCOUT_THINK;
    if (flightRecall(b)) return;
    markCell(b.x, b.y);
    const f = findFlower(b, b.x, b.y, SCOUT_SENSE, false);
    if (f) {
      const q = foodQuality(f, false, f.x, f.y);
      const accept = lerp(SCOUT_ACCEPT[0], SCOUT_ACCEPT[1], clamp(b.stateTime / b.scoutDur, 0, 1));
      if (q >= accept) { discover(b, f, q); return; }
    }
    if (b.stateTime > b.scoutDur) goHome(b, 'Heading home with no news to share', false);
  }
  function discover(b, f, q) {
    const patch = f.patch || null;
    b.memory = { x: f.x, y: f.y, quality: q, speciesId: f.species ? f.species.id : null, patch, name: placeName(patch), failures: 0, recruit: false, found: sim.time };
    setSearchZ(b);
    announce(b, f, q);
    beginSearch(b, f.x, f.y, SEARCH_R);
    targetFlower(b, f);
    b.activity = 'Found ' + spName(f.species) + ' in ' + b.memory.name + '!';
  }
  /** Tell the world (event log) about a rich patch nobody is dancing for yet. */
  function announce(b, f, q) {
    if (q < PATCH_FOUND_Q || sim.time - lastAnnounce < PATCH_FOUND_GAP) return;
    const patch = f.patch || null, key = patch || f;
    const prev = announced.get(key);
    if (prev !== undefined && sim.time - prev < PATCH_FOUND_REPEAT) return;
    const px = patch ? patch.x : f.x, py = patch ? patch.y : f.y, pr = (patch && patch.r) || 40;
    const ds = BH.Hive && BH.Hive.dances;
    if (ds) for (let i = 0; i < ds.length; i++) { const d = ds[i]; if (d && M.dist2(d.x, d.y, px, py) < (pr + 50) * (pr + 50)) return; }
    if (patch) {
      let known = 0;
      for (let i = 0; i < list.length; i++) { const o = list[i]; if (o !== b && o.memory && o.memory.patch === patch) known++; }
      if (known >= PATCH_KNOWN_BY) return;
    }
    announced.set(key, sim.time);
    lastAnnounce = sim.time;
    colony.discoveries++;
    BH.events.emit('patchFound', { bee: b, x: px, y: py, speciesId: f.species ? f.species.id : null, quality: q, name: placeName(patch), patch });
  }

  // ---- outbound & searching ------------------------------------------------
  function stepOutbound(b, dt) {
    const m = b.memory;
    if (!m) { beginTrip(b); return; }
    const d = steer(b, m.x, m.y, haul(b), OUT_ARRIVE * 1.5, WANDER_OUT, dt, 1);
    b.legD = d;
    climb(b, lerp(b.searchZ, b.cruiseZ, smooth(25, 160, d)));
    if (d < OUT_ARRIVE) {
      const r = m.recruit ? clamp(SEARCH_R + b.recruitDist * 0.07, SEARCH_R, 110) : SEARCH_R;
      beginSearch(b, m.x, m.y, r);
      return;
    }
    if (sim.time >= b.think) { b.think = sim.time + FLY_THINK; flightRecall(b); }
  }

  function searchText(b) {
    const m = b.memory;
    const sp = b.tripSpecies || (m ? speciesById(m.speciesId) : null);
    if (m && m.recruit) return sp ? 'Looking for the ' + spName(sp) + ' the dancers described' : 'Looking for the flowers the dancers described';
    const where = m ? m.name : 'the garden';
    if (b.tripFlowers > 0) return 'Looking for more ' + spName(sp) + ' in ' + where;
    return 'Searching ' + where + ' for ' + (sp ? spName(sp) : 'flowers');
  }
  function beginSearch(b, cx, cy, r) {
    b.searchX = cx; b.searchY = cy; b.searchR = r; b.searchTime = 0;
    b.searchAng = Math.atan2(b.y - cy, b.x - cx);
    b.searchDir = rng() < 0.5 ? -1 : 1;
    if (b.target) { claimed.delete(b.target); b.target = null; }
    setState(b, SEARCHING);
    b.think = sim.time + rng.range(0, SEARCH_THINK);
    b.activity = searchText(b);
  }
  function targetFlower(b, f) {
    if (b.target && b.target !== f) claimed.delete(b.target);
    claimed.add(f);
    b.target = f; b.approachTime = 0;
    b.searchX = f.x; b.searchY = f.y;     // the local search follows the flowers
    if (b.s !== SEARCHING) { setState(b, SEARCHING); b.searchTime = 0; }
    if (b.tripFlowers > 0) b.activity = 'Hopping between ' + spName(f.species) + ' flowers in ' + placeName(f.patch);
  }
  function dropTarget(b) { if (b.target) { claimed.delete(b.target); b.target = null; } }

  function stepSearching(b, dt) {
    b.searchTime += dt;
    const f = b.target;
    if (f) {
      // homing in: glide down onto the swaying head
      const lz = perchZ(f);
      const d = steer(b, f.x + (f.swayX || 0), f.y, SPEED_PATCH, APPROACH_R, WANDER_APPROACH, dt, 0.4);
      climb(b, lerp(lz, b.searchZ, smooth(2, DESCENT_R, d)));
      b.approachTime += dt;
      if ((d < LAND_EPS && Math.abs(b.z - lz) < LAND_EPS_Z) || b.approachTime > APPROACH_MAX) { land(b, f); return; }
      if (sim.time >= b.think) {
        b.think = sim.time + SEARCH_THINK;
        if (flightRecall(b)) return;
        if (!stillWorthIt(b, f)) dropTarget(b);
      }
      return;
    }
    // meander: sweeping loops around the search centre, widening with time
    b.searchAng += dt * b.searchDir * SEARCH_SWEEP;
    const R = (b.searchR + 3 * b.searchTime) * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(b.searchTime * 0.8 + b.wp2)));
    steer(b, b.searchX + Math.cos(b.searchAng) * R, b.searchY + Math.sin(b.searchAng) * R * 0.75, SPEED_PATCH, 0, WANDER_SEARCH, dt, 1);
    climb(b, b.searchZ);
    if (sim.time < b.think) return;
    b.think = sim.time + SEARCH_THINK;
    if (flightRecall(b)) return;
    const sense = Math.min(SEARCH_SENSE_MAX, SEARCH_SENSE + SEARCH_SENSE_GROW * b.searchTime);
    if (b.tripFlowers > 0 && budgetDone(b)) { goHome(b, homeText(b), false); return; }
    if (patchIsPoor(b)) { giveUpPatch(b); return; }
    const nf = findFlower(b, b.x, b.y, sense, b.searchTime > CONSTANCY_GIVEUP);
    if (nf) { targetFlower(b, nf); return; }
    if (b.searchTime > SEARCH_GIVEUP) searchFailed(b);
  }

  /** Intake-rate check while working a patch: a drained bed is quit mid-trip. */
  function patchIsPoor(b) {
    if (b.patchTime < PATCH_ASSESS || !b.memory || b.tripKind === TRIP_SCOUT) return false;
    const rate = b.tripKind === TRIP_POLLEN ? b.tripPollen / POLLEN_RATE_REF : b.tripNectar / RATE_REF;
    return rate / b.patchTime < POOR_RATE;
  }
  /** Slim pickings: she cuts the trip short. It counts as a poor trip against
   *  the patch (two in a row and she gives up on it), not an instant verdict. */
  function giveUpPatch(b) {
    const text = 'Little left in ' + b.memory.name + ' — heading home';
    b.poorTrip = true;
    goHome(b, text, false);
  }

  function searchFailed(b) {
    const m = b.memory;
    if (loadFrac(b) >= 0.3) { goHome(b, homeText(b), false); return; }
    if (m) {
      m.failures++;
      if (m.recruit || m.failures >= ABANDON_FAILS) {
        const text = m.recruit ? "Couldn't find the flowers the dancers described" : 'Giving up on ' + m.name + ' — it has been drained';
        abandonMemory(b); abandoned.searched++;
        goHome(b, text, false);
        return;
      }
    }
    goHome(b, 'Heading home — no nectar to be found here', false);
  }
  function abandonMemory(b) { b.memory = null; b.forget = false; }

  // ---- harvesting ------------------------------------------------------------
  function harvestText(b, f) {
    const sp = spName(f.species), where = placeName(f.patch);
    if (b.tripKind === TRIP_POLLEN) return 'Gathering ' + sp + ' pollen in ' + where;
    return 'Sipping ' + sp + ' nectar in ' + where;
  }
  function land(b, f) {
    b.x = f.x + (f.swayX || 0); b.y = f.y; b.z = perchZ(f);
    b.vx = 0; b.vy = 0;
    b.sipTime = 0; b.sipGot = 0; b.dryTime = 0; b.sipMax = rng.range(SIP_TIME[0], SIP_TIME[1]);
    b.searchTime = 0; b.selfFeeding = false;
    if (!b.tripSpecies) b.tripSpecies = f.species || null;
    if (!b.budgetSet) {   // her first flower of the trip: how far she has come sets how long she stays
      const d = Math.sqrt(distHome2(b));
      b.patchBudget += Math.min(BUDGET_DIST_MAX, d / BUDGET_DIST); b.flowerBudget += Math.floor(d / FLOWER_DIST); b.budgetSet = true;
    }
    if (f.nectarMax > 0) { b.availSum += clamp(f.nectar / f.nectarMax, 0, 1); b.availN++; }
    markCell(f.x, f.y);
    const m = b.memory;
    if (m && m.recruit && !m.patch && f.patch) { m.patch = f.patch; m.name = placeName(f.patch); }
    setState(b, HARVESTING);
    b.activity = harvestText(b, f);
  }

  function stepHarvesting(b, dt) {
    const f = b.target;
    if (!f) { afterFlower(b); return; }
    // ride the swaying head, shuffling round it while she works
    b.x = f.x + (f.swayX || 0); b.y = f.y; b.z = perchZ(f);
    b.heading = wrapAngle(b.heading + Math.sin(b.stateTime * 1.3 + b.wp1) * 0.7 * dt);
    b.sipTime += dt;
    const F = BH.Flowers;
    let flow = 0;
    if (b.tripKind === TRIP_POLLEN) {
      if (b.pollen < POLLEN_LOAD) {
        flow = F.harvestPollen(f, Math.min(POLLEN_RATE * dt, POLLEN_LOAD - b.pollen)) || 0;
        b.pollen += flow; b.tripPollen += flow;
        if (flow > 0 && !b.pollenColor) b.pollenColor = (f.species && f.species.pollenColor) || '#e8c45a';
      }
      const sip = F.harvest(f, SIP_RATE * POLLEN_SIP * dt) || 0;
      b.energy = Math.min(1, b.energy + sip * ENERGY_PER_MG);
    } else {
      const tired = b.energy < TIRED;
      const want = tired ? SIP_RATE * dt : Math.min(SIP_RATE * dt, b.nectarCap - b.nectar);
      if (want > 0) flow = F.harvest(f, want) || 0;
      if (tired) {
        b.energy = Math.min(1, b.energy + flow * ENERGY_PER_MG);
        if (!b.selfFeeding) { b.selfFeeding = true; b.activity = 'Sipping ' + spName(f.species) + ' nectar for herself — she is tired'; }
      } else {
        b.nectar += flow; b.lifetimeNectar += flow; b.tripNectar += flow; colony.sippedTodayMg += flow;
        if (flow > 0) b.tripSugar += flow * (Number.isFinite(f.sugar) ? f.sugar : f.species && Number.isFinite(f.species.sugar) ? f.species.sugar : 0.42);
      }
    }
    b.sipGot += flow;
    b.dryTime = flow > dt * DRY_FLOW ? 0 : b.dryTime + dt;
    if (b.sipTime >= b.sipMax || b.dryTime >= SIP_DRY || loadFull(b)) { leaveFlower(b); return; }
    if (sim.time >= b.think) {
      b.think = sim.time + FLY_THINK;
      if (envNight || envForage < RECALL_FORAGE) leaveFlower(b);
    }
  }

  function noteSpecies(b, sp) {
    if (!sp || !sp.id) return;
    const n = (b.speciesVisits[sp.id] = (b.speciesVisits[sp.id] || 0) + 1);
    if (n > b.favouriteCount) { b.favouriteCount = n; b.favourite = sp.id; }
  }
  function leaveFlower(b) {
    const f = b.target;
    b.flowersVisited++; b.tripFlowers++;
    noteSpecies(b, f.species);
    b.recent[b.recentIdx] = f; b.recentIdx = (b.recentIdx + 1) % RECENT_N;
    if (b.sipGot >= GOOD_SIP) { b.goodX += f.x; b.goodY += f.y; b.goodN++; }
    claimed.delete(f); b.target = null; b.lastFlower = f;
    b.vx = Math.cos(b.heading) * 10; b.vy = Math.sin(b.heading) * 10;   // a little hop off the head
    afterFlower(b);
  }
  /** Her trip's patch budget is spent: enough flowers or enough time with a
   *  decent load (a poor patch keeps her a little longer, up to overtime). */
  function budgetDone(b) {
    if (b.patchTime >= Math.min(b.patchBudget * PATCH_OVERTIME, b.patchBudget + OVERTIME_MAX)) return true;
    return (b.tripFlowers >= b.flowerBudget || b.patchTime >= b.patchBudget) && loadFrac(b) >= HOME_LOAD;
  }
  /** Out long enough: past TRIP_MAX, or (foragers) the flight home would take the trip past TRIP_TOTAL_MAX. */
  function tripTooLong(b) {
    if (b.tripTime > TRIP_MAX) return true;
    if (b.tripKind === TRIP_SCOUT || b.tripKind === TRIP_ORIENT || b.tripTime < TRIP_TOTAL_MAX - 16) return false;
    return b.tripTime + homeFlightS(b, Math.sqrt(distHome2(b))) + HOME_ETA_PAD > TRIP_TOTAL_MAX;
  }
  /** Seconds to fly `d` units home at SPEED_HOME, with the long-haul cruise (haul()) over the
   *  leg: plain speed for the last HAUL_D[0], the ramp up to HAUL_D[1] at its mid-point speed,
   *  full cruise beyond. */
  function homeFlightS(b, d) {
    const v = b.speed * SPEED_HOME;
    if (d <= HAUL_D[0]) return d / v;
    const d1 = Math.min(d, HAUL_D[1]);
    const ramp = (d1 - HAUL_D[0]) / (1 + HAUL_BOOST * smooth(HAUL_D[0], HAUL_D[1], (HAUL_D[0] + d1) / 2));
    return (HAUL_D[0] + ramp + Math.max(0, d - HAUL_D[1]) / (1 + HAUL_BOOST)) / v;
  }
  function shouldHeadHome(b) {
    return envNight || envForage < RECALL_FORAGE || b.energy < EXHAUSTED || tripTooLong(b) || loadFrac(b) >= RETURN_FULL || budgetDone(b);
  }
  function afterFlower(b) {
    if (shouldHeadHome(b)) { goHome(b, homeText(b), envNight || envForage < RECALL_FORAGE); return; }
    if (patchIsPoor(b)) { giveUpPatch(b); return; }
    const f = findFlower(b, b.x, b.y, HOP_SENSE, false);
    if (f) { targetFlower(b, f); return; }
    beginSearch(b, b.x, b.y, SEARCH_R);
  }

  // ---- weather & dusk recall -------------------------------------------------
  function recallText() {
    if (envRain > 0.3) return 'Racing home ahead of the rain';
    if (envNight || envLight < 0.3) return 'Hurrying home before dark';
    if (envTemp < 10) return 'Too chilly to forage — heading home';   // bees fly from ~9 °C (Env)
    return 'Conditions are turning — heading home';
  }
  /** Called at think ticks in flight: returns true if the bee was sent home. */
  function flightRecall(b) {
    if (envForage < RECALL_FORAGE || envNight) { goHome(b, recallText(), true); return true; }
    if (b.energy < EXHAUSTED) { goHome(b, 'Running low on energy — heading home', false); return true; }
    // conditions have dropped well below what made her set out: wrap up the trip
    if (envForage < b.boldness * 0.5 && b.s !== HARVESTING) { goHome(b, recallText(), false); return true; }
    if (tripTooLong(b)) { goHome(b, homeText(b), false); return true; }
    return false;
  }

  // ---- returning, sheltering, entering --------------------------------------
  function homeText(b) {
    if (envNight || envForage < RECALL_FORAGE) return recallText();
    if (b.energy < EXHAUSTED) return 'Running low on energy — heading home';
    const lf = loadFrac(b);
    if (b.tripKind === TRIP_POLLEN) return lf > 0.4 ? 'Heading home with baskets of ' + spName(b.tripSpecies) + ' pollen' : 'Heading home with a little pollen';
    if (b.tripKind === TRIP_SCOUT && b.memory && lf > 0.2) return 'Racing home to tell of ' + b.memory.name;
    if (lf >= RETURN_FULL) return 'Heading home with a full crop';
    if (tripTooLong(b)) return 'Heading home before she tires';
    const sp = b.tripSpecies ? spName(b.tripSpecies) + ' ' : '';
    if (lf >= 0.55) return 'Heading home heavy with ' + sp + 'nectar';
    return lf >= 0.2 ? 'Heading home with a crop of ' + sp + 'nectar' : lf > 0.05 ? 'Heading home with a little ' + sp + 'nectar' : 'Heading home empty-handed';
  }
  function goHome(b, text, hurry) {
    dropTarget(b);
    b.faceHive = false; b.hurry = !!hurry; b.recalled = b.recalled || !!hurry;
    b.homePhase = 0; b.sheltering = false; b.shelterLanded = false;
    setState(b, RETURNING);
    b.activity = text;
    b.think = sim.time + rng.range(0, FLY_THINK);
  }

  /** Beeline to a waypoint in front of the entrance, then a slow final glide
   *  onto the landing board: bees arriving from behind loop round to land. */
  function stepReturning(b, dt) {
    if (b.sheltering) { stepShelter(b, dt); return; }
    if (b.homePhase === 0) {
      const d = steer(b, EX + b.landOff * 1.6, EY + FUNNEL_DY, (b.hurry ? SPEED_HURRY : SPEED_HOME) * haul(b), FUNNEL_ARRIVE, WANDER_HOME, dt, 1);
      b.legD = d;
      climb(b, lerp(EZ + FUNNEL_Z, b.cruiseZ - LADEN_DROP * Math.min(1, loadFrac(b)), smooth(20, 200, d)));
      if (d < FUNNEL_R) b.homePhase = 1;
    } else {
      const d = steer(b, EX + b.landOff, EY + LAND_DY, SPEED_FINAL, FINAL_R, 0, dt, 0);
      climb(b, lerp(EZ, EZ + FUNNEL_Z, smooth(0.5, FINAL_R, d)));
      if (d < LAND_EPS && Math.abs(b.z - EZ) < LAND_EPS_Z) { beginEntering(b); return; }
    }
    if (sim.time >= b.think) { b.think = sim.time + FLY_THINK; maybeShelter(b); }
  }
  function maybeShelter(b) {
    if (envRain < SHELTER_RAIN || distHome2(b) < SHELTER_DIST * SHELTER_DIST) return;
    if ((envNight || envLight < 0.35) && (b.shelterDone || distHome2(b) < DUSK_HOME_DIST * DUSK_HOME_DIST)) return;   // home before (or through) the dark
    const f = shelterPlant(b.x, b.y);
    if (!f) return;
    b.sheltering = true; b.shelterF = f; b.shelterLanded = false; b.shelterT = 0;
    b.activity = 'Sheltering from the rain under a ' + spName(f.species);
  }
  function stepShelter(b, dt) {
    const f = b.shelterF;
    const sx = f.x + (f.swayX || 0) * 0.45, sy = f.y + 0.5, sz = Math.max(2.2, f.z * 0.42);
    b.shelterT += dt;
    if (!b.shelterLanded) {
      const d = steer(b, sx, sy, SPEED_PATCH, APPROACH_R, 0.04, dt, 0.3);
      climb(b, lerp(sz, b.cruiseZ * 0.7, smooth(2, DESCENT_R, d)));
      if ((d < LAND_EPS && Math.abs(b.z - sz) < LAND_EPS_Z) || b.shelterT > APPROACH_MAX + 2) { b.shelterLanded = true; b.vx = 0; b.vy = 0; }
    } else { b.x = sx; b.y = sy; b.z = sz; }
    if (sim.time < b.think) return;
    b.think = sim.time + FLY_THINK;
    if (envRain < SHELTER_CLEAR || b.shelterT > SHELTER_MAX || (envNight && envRain < SHELTER_RAIN)) {
      b.sheltering = false; b.shelterLanded = false; b.shelterF = null; b.homePhase = 0; b.stateTime = 0; b.shelterDone = true;
      b.activity = envRain < SHELTER_RAIN ? 'The rain has eased — heading home' : 'Braving the rain to get home';
    }
  }

  function beginEntering(b) {
    setState(b, ENTERING);
    b.x0 = b.x; b.y0 = b.y; b.vx = 0; b.vy = 0; b.bank = 0;
    b.activity = 'Landing at the hive';
  }
  /** Walk up the board into the entrance, fading into the dark slot. */
  function stepEntering(b, dt) {
    const t = clamp(b.stateTime / ENTER_TIME, 0, 1), e = M.easeInOut(t);
    b.x = lerp(b.x0, EX + b.landOff * SLOT_SPREAD, e);
    b.y = lerp(b.y0, EY - ENTER_DEPTH, e);
    b.z = EZ + SLOT_RISE * e;
    b.heading = M.angleLerp(b.heading, -Math.PI / 2, Math.min(1, kTurn * 1.5));
    b.fade = 1 - smooth(0.6, 1, t);
    if (t >= 1) goInside(b);
  }

  /** The forager is in: hand over the load, judge the trip, maybe dance. */
  function goInside(b) {
    dropTarget(b);
    hiveCall('enter', b);
    const nectar = b.nectar, pollen = b.pollen;
    const r = nectar > 0 || pollen > 0 ? hiveCall('deposit', b, nectar, pollen, b.pollenColor) : null;
    const took = r && Number.isFinite(r.nectar) ? Math.min(nectar, r.nectar) : nectar;
    if (nectar - took > 0.05) colony.refusedTodayMg += nectar - took;
    colony.pollenToday += pollen; b.lifetimePollen += pollen;
    const foraged = b.tripKind !== TRIP_ORIENT && (nectar > 0.5 || pollen > 0.3);
    if (foraged) {
      b.trips++; colony.tripsToday++; colony.totalTrips++;
      tripMilestones(b);
    }
    b.danceQ = evaluateTrip(b, nectar, pollen);
    // nobody to take her load: she stays in a while (and does not recruit others to it)
    b.refused = nectar > 0.5 && took < nectar * 0.9;
    if (b.refused) b.danceQ = 0;
    const load = Math.min(1, nectar / b.nectarCap + pollen / POLLEN_LOAD);
    b.unloadFor = foraged ? rng.range(UNLOAD_TIME[0], UNLOAD_TIME[1]) * (0.5 + 0.5 * load) : 0.6;
    b.nectar = 0; b.pollen = 0;
    b.x = EX; b.y = EY; b.z = EZ; b.vx = 0; b.vy = 0; b.fade = 1;
    b.hurry = false; b.sheltering = false; b.shelterF = null; b.faceHive = false;
    setState(b, UNLOADING);
    if (b.tripKind === TRIP_ORIENT) b.activity = 'Back from her orientation flight';
    else if (pollen > 0.3) b.activity = 'Packing ' + BH.fmt.mg(pollen) + ' of ' + spName(b.tripSpecies) + ' pollen into a cell';
    else if (nectar > 0.5 && took < nectar * 0.9) b.activity = took > 0.5 ? 'The house bees had room for only ' + BH.fmt.mg(took) + ' of her nectar' : 'The house bees had no room for her nectar';
    else if (nectar > 0.5) b.activity = 'Handing ' + BH.fmt.mg(nectar) + ' of nectar to a house bee';
    else b.activity = 'Back in the hive';
  }

  /** Update the patch memory from what the trip yielded; returns the quality
   *  to dance for (0 = no dance). She judges the trip she has just made: what
   *  the patch offers × how fast she actually gathered there (intake rate).
   *  Poor loads count against a patch (two in a row and she leaves it); good
   *  trips are still quit with a probability that grows as the value falls. */
  function evaluateTrip(b, nectar, pollen) {
    const m = b.memory;
    if (b.tripKind === TRIP_ORIENT || !m) return 0;
    const isPollen = b.tripKind === TRIP_POLLEN;
    const load = isPollen ? pollen / POLLEN_LOAD : nectar / b.nectarCap;
    if (b.goodN > 0) { m.x = b.goodX / b.goodN; m.y = b.goodY / b.goodN; }   // where the flowers really were
    if (b.recalled) return 0;                                                 // cut short by weather: no verdict
    if (load < POOR_LOAD || b.poorTrip) {
      m.failures++;
      m.quality *= 0.6;
      if (m.failures >= ABANDON_FAILS || m.quality < ABANDON_Q) { abandonMemory(b); if (b.poorTrip) abandoned.drained++; else abandoned.poorLoad++; }
      return 0;
    }
    m.failures = 0; m.recruit = false;
    const f = b.lastFlower;
    const rate = (isPollen ? b.tripPollen / POLLEN_RATE_REF : b.tripNectar / RATE_REF) / Math.max(4, b.patchTime);
    const q = f ? clamp(foodQuality(f, isPollen, m.x, m.y) * (0.35 + 0.65 * Math.min(1, rate)), 0, 1) : m.quality;
    m.quality = clamp(m.quality * 0.35 + q * 0.65, 0, 1);   // running estimate, for weighing other dances
    // Seeley's rule of thumb: the poorer the patch, the likelier she quits it after a trip
    if (q < ABANDON_Q || rng() < clamp((ABANDON_REF - q) / ABANDON_REF, 0, 1) * ABANDON_RATE) { abandonMemory(b); abandoned.poorValue++; return 0; }
    if (b.role === 'scout') { b.scoutTrips--; if (b.scoutTrips <= 0) b.forget = true; }
    return q >= ADVERTISE_MIN ? q : 0;
  }

  function tripMilestones(b) {
    while (tripMilestoneIdx < TRIP_MILESTONES.length && colony.totalTrips >= TRIP_MILESTONES[tripMilestoneIdx]) {
      const v = TRIP_MILESTONES[tripMilestoneIdx++];
      milestone('trips', v, 'The foragers have flown ' + BH.fmt.int(v) + ' trips');
    }
    if (b.trips === VETERAN_TRIPS) milestone('veteran', b.trips, b.name + ' has flown ' + b.trips + ' foraging trips — a true veteran');
  }

  // ======================================================================
  // Life & death, safety nets
  // ======================================================================
  function die(b, cause) {
    if (b.dead) return;
    dropTarget(b);
    b.dead = true; b.visible = false; b.dancing = false;
    b.activity = cause === 'age' ? 'Passed away peacefully of old age' : 'Lost in the garden';
    byIdMap.delete(b.id);
    pendingDead++;
    colony.deaths++;
    hiveCall('onBeeDied', b);
    BH.events.emit('beeDied', { bee: b, cause });
  }
  function compact() {
    let j = 0;
    for (let i = 0; i < list.length; i++) { const b = list[i]; if (!b.dead) list[j++] = b; }
    list.length = j;
    pendingDead = 0;
  }

  /** A bee overstayed a state (should not happen): resolve it gracefully. */
  function watchdog(b) {
    health.watchdog++; health.lastWatchdog = b.state;
    if (b.s === RETURNING || b.s === ENTERING) goInside(b);
    else if (b.s === UNLOADING || b.s === DANCING) toRest(b);
    else goHome(b, 'Heading home', false);
  }
  function rescue(b) {
    health.nan++;
    dropTarget(b);
    b.x = EX; b.y = EY; b.z = EZ; b.vx = 0; b.vy = 0; b.heading = Math.PI / 2; b.bank = 0;
    b.nectar = 0; b.pollen = 0; b.sheltering = false;
    toRest(b);
  }

  /** setHour skips time without simulating it: whoever was out is home by now. */
  function onTimeJump() {
    readEnv(); readEntrance();
    const jumped = sim.time - lastSimTime;
    lastSimTime = sim.time;
    if (!(jumped > 0)) return;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.dead) continue;
      b.age += jumped;
      if (b.visible) goInside(b);
      if (b.s !== IN_HIVE) toRest(b);
      b.energy = 1;
      b.stateTime = b.restFor;
      b.think = sim.time + rng.range(0, JUMP_STAGGER);
    }
    claimed.clear();
  }

  // ======================================================================
  // Per-step update & counting
  // ======================================================================
  function upkeepOutside(b, dt) {
    b.tripTime += dt;
    if (b.s === SEARCHING || b.s === HARVESTING) b.patchTime += dt;
    const perched = b.s === HARVESTING || b.s === ENTERING || (b.sheltering && b.shelterLanded);
    const load = b.nectar / b.nectarCap + b.pollen / POLLEN_LOAD;
    b.energy -= (perched ? DRAIN_PERCH : DRAIN_FLY + DRAIN_LOAD * load) * dt;
    if (b.energy <= 0) { b.energy = 0; if (!perched) die(b, 'exhaustion'); }
  }

  function updateBee(b, dt) {
    b.age += dt;
    b.stateTime += dt;
    switch (b.s) {
      case IN_HIVE: stepInHive(b, dt); break;
      case UNLOADING: stepUnloading(b, dt); break;
      case DANCING: stepDancing(b, dt); break;
      case LEAVING: stepLeaving(b, dt); break;
      case SCOUTING: stepScouting(b, dt); break;
      case OUTBOUND: stepOutbound(b, dt); break;
      case SEARCHING: stepSearching(b, dt); break;
      case HARVESTING: stepHarvesting(b, dt); break;
      case RETURNING: stepReturning(b, dt); break;
      case ENTERING: stepEntering(b, dt); break;
    }
    if (b.dead) return;
    if (b.visible) {
      upkeepOutside(b, dt);
      if (b.dead) return;
      if (API.showTrails && sim.time >= b.trailNext) sampleTrail(b);
    }
    if (b.stateTime > TIMEOUT[b.s] && !b.sheltering) watchdog(b);
    // NaN/Infinity guard: x * 0 is 0 only for finite x
    if ((b.x + b.y + b.z + b.vx + b.vy) * 0 !== 0) rescue(b);
  }

  function resetCounts() { for (const k in counts) counts[k] = 0; }
  function tally(b) {
    const c = counts;
    c.total++;
    if (b.inHive) c.inHive++; else c.outside++;
    switch (b.s) {
      case IN_HIVE: c.resting++; break;
      case LEAVING: c.leaving++; if (b.tripKind === TRIP_ORIENT) c.orienting++; break;
      case SCOUTING: c.scouting++; break;
      case OUTBOUND: c.outbound++; break;
      case SEARCHING: c.searching++; c.foraging++; break;
      case HARVESTING: c.harvesting++; c.foraging++; break;
      case RETURNING: if (b.sheltering) c.sheltering++; else c.returning++; break;
      case ENTERING: c.entering++; break;
      case UNLOADING: c.unloading++; break;
      case DANCING: c.dancing++; break;
    }
    if (b.visible && b.tripKind === TRIP_POLLEN) c.pollenForagers++;
    if (b.role === 'scout') c.scouts++;
    if (b.memory) c.employed++; else c.unemployed++;
  }
  function tallyAll() {
    resetCounts();
    for (let i = 0; i < list.length; i++) if (!list[i].dead) tally(list[i]);
    countsReady = true;
  }

  function update(dt) {
    if (!(dt > 0)) return;
    readEnv(); readEntrance();
    kTurn = 1 - Math.exp(-TURN_RATE * dt);
    kAlt = 1 - Math.exp(-ALT_RATE * dt);
    kBank = 1 - Math.exp(-BANK_RATE * dt);
    resetCounts();
    let carried = 0;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.dead) continue;
      updateBee(b, dt);
      if (b.dead) continue;
      tally(b);
      if (b.visible) carried += b.nectar;
    }
    colony.carriedMg = carried;
    if (pendingDead) compact();
    countsReady = true;
    lastSimTime = sim.time;
    // the evening beat for the log: everyone safely home
    if (allHomeDay !== sim.day && envNight && sim.hour > 18 && counts.outside === 0 && colony.tripsToday > 0) {
      allHomeDay = sim.day;
      milestone('allHome', counts.total, 'All ' + counts.total + ' foragers are home for the night');
    }
  }

  // ======================================================================
  // Spawning & initial colony
  // ======================================================================
  function spawn(opts) {
    const o = opts || {};
    if (list.length >= MAX_ENTITIES) return null;
    const b = new Bee(o);
    list.push(b);
    byIdMap.set(b.id, b);
    colony.born++;
    countsReady = false;
    BH.events.emit('beeBorn', o.initial ? { bee: b, initial: true } : { bee: b });
    return b;
  }

  /** Beds near the hive an experienced forager might already be working. */
  function nearbyPatches() {
    const F = BH.Flowers, ps = (F && F.patches) || [];
    const out = [];
    for (const p of ps) {
      if (!p.flowers || !p.flowers.length) continue;
      const d = Math.hypot(p.x - EX, p.y - EY);
      if (d > INIT_MEMORY_RANGE) continue;
      out.push({ p, w: (p.capacity > 0 ? p.capacity : p.flowers.length * 8) / (d + 120) });
    }
    return out;
  }
  function pickWeighted(items) {
    let total = 0;
    for (const it of items) total += it.w;
    let x = rng() * total;
    for (const it of items) { x -= it.w; if (x <= 0) return it.p; }
    return items.length ? items[items.length - 1].p : null;
  }
  /** Give a starting forager a believable past (stats + a remembered bed). */
  function seedHistory(b, patches) {
    const days = b.age / DAY - INIT_AGE_DAYS[0];
    if (days <= 0) return;
    b.trips = Math.round(days * rng.range(2.5, 4.5));
    b.flowersVisited = Math.round(b.trips * rng.range(6, 10));
    b.lifetimeNectar = b.trips * rng.range(28, 38);
    if (b.role === 'scout' || !patches.length || rng() > INIT_MEMORY_SHARE) return;
    const p = pickWeighted(patches);
    if (!p) return;
    const f = p.flowers[(rng() * p.flowers.length) | 0];
    b.memory = { x: f.x, y: f.y, quality: foodQuality(f, false, f.x, f.y), speciesId: f.species ? f.species.id : null, patch: p, name: placeName(p), failures: 0, recruit: false, found: sim.time };
    if (f.species) { b.speciesVisits[f.species.id] = b.flowersVisited; b.favourite = f.species.id; b.favouriteCount = b.flowersVisited; }
  }

  /** A daylight start doesn't begin with an empty garden: foragers whose
   *  flowers are already open are out at them, or flying home with a load. */
  function warmStart() {
    if (envNight || envForage < 0.3) return;
    for (let i = 0; i < list.length; i++) {
      const b = list[i], m = b.memory;
      if (!m || b.role === 'scout' || b.orientLeft > 0) continue;
      const sp = speciesById(m.speciesId);
      if (!sp || !Number.isFinite(sp.openHour)) continue;
      let since = sim.hour - sp.openHour;
      since -= Math.floor(since / 24) * 24;              // hours her flowers have been open
      if (since < WARM_OPEN_H || since > 10 || rng() > WARM_SHARE) continue;
      depart(b, TRIP_NECTAR);
      b.fade = 1;
      if (rng() < WARM_HOME) {
        // part-way home from her patch with a crop of its nectar
        const t = rng.range(0.15, 0.8), mg = b.nectarCap * rng.range(0.3, 0.75);
        b.x = lerp(m.x, EX, t) + rng.range(-20, 20); b.y = lerp(m.y, EY + FUNNEL_DY, t) + rng.range(-20, 20); b.z = b.cruiseZ;
        b.nectar = b.tripNectar = mg; b.lifetimeNectar += mg; colony.sippedTodayMg += mg;
        b.tripSugar = mg * (Number.isFinite(sp.sugar) ? sp.sugar : 0.42);
        b.tripSpecies = sp; b.tripFlowers = rng.int(FLOWER_BUDGET[0], FLOWER_BUDGET[1]); b.budgetSet = true;
        b.tripTime = b.patchTime = b.patchBudget; b.goodX = m.x; b.goodY = m.y; b.goodN = 1;
        const a = Math.atan2(EY - b.y, EX - b.x);
        b.heading = a; b.vx = Math.cos(a) * b.speed; b.vy = Math.sin(a) * b.speed;
        goHome(b, homeText(b), false);
      } else {
        // working her patch
        const a = rng.angle(), r = rng.range(0, SEARCH_R);
        b.x = m.x + Math.cos(a) * r; b.y = m.y + Math.sin(a) * r; b.z = b.searchZ;
        b.vx = 0; b.vy = 0;
        beginSearch(b, m.x, m.y, SEARCH_R);
      }
    }
  }

  function init() {
    list.length = 0; byIdMap.clear(); claimed.clear(); announced.clear(); placeCache.clear(); speciesNameCache.clear();
    for (const k in colony) colony[k] = 0;
    for (const k in abandoned) abandoned[k] = 0;
    rng = BH.rng.fork(0xb335);
    names = rng.shuffle(NAMES.slice()); nameIdx = 0;
    for (const k in nameUses) delete nameUses[k];
    lastSeen.fill(-NOVELTY_CAP);
    const h = BH.layout && BH.layout.hive;
    if (h) {
      const e = h.entrance || { x: h.x, y: h.y + 6, z: 9 };
      fallbackEntrance.x = e.x; fallbackEntrance.y = e.y; fallbackEntrance.z = Number.isFinite(e.z) ? e.z : 9;
    }
    readEnv(); readEntrance();
    lastSimTime = sim.time; firstFlightDay = 0; allHomeDay = 0; tripMilestoneIdx = 0; lastAnnounce = -1e9; needsAt = -1e9;
    const n = Math.min(MAX_ENTITIES, Math.round((BH.Hive && BH.Hive.initialForagers) || DEFAULT_FORAGERS));
    const patches = nearbyPatches();
    const nScouts = Math.max(2, Math.round(n * SCOUT_FRACTION));
    for (let i = 0; i < n; i++) {
      const age = rng.range(INIT_AGE_DAYS[0], INIT_AGE_DAYS[1]) * DAY;
      const b = spawn({ age, role: i < nScouts ? 'scout' : 'forager', experienced: age > EXPERIENCED_DAYS * DAY, initial: true });
      if (!b) break;
      seedHistory(b, patches);
      b.restFor = rng.range(INIT_REST[0], INIT_REST[1]);
    }
    warmStart();
    tallyAll();
    if (!API._wired) {
      API._wired = true;
      BH.events.on('timeJump', onTimeJump);
      BH.events.on('newDay', () => { colony.tripsToday = 0; colony.sippedTodayMg = 0; colony.pollenToday = 0; colony.refusedTodayMg = 0; });
    }
  }

  // ======================================================================
  // Trails
  // ======================================================================
  const TRAIL_STYLES = [];
  for (let g = 0; g < TRAIL_COLORS.length; g++) for (let a = 0; a < TRAIL_BUCKETS; a++) TRAIL_STYLES.push(BH.color.rgba(TRAIL_COLORS[g], TRAIL_ALPHA[a]));

  function sampleTrail(b) {
    if (!b.trail) { b.trail = new Float32Array(TRAIL_LEN * 2); b.trailG = new Uint8Array(TRAIL_LEN); }
    const i = b.trailHead;
    b.trail[i * 2] = b.x; b.trail[i * 2 + 1] = b.y - b.z; b.trailG[i] = TRAIL_GROUP[b.s];
    b.trailHead = (i + 1) % TRAIL_LEN;
    if (b.trailCount < TRAIL_LEN) b.trailCount++;
    b.trailNext = sim.time + TRAIL_DT;
  }
  /** Fading polylines: one Path2D per (state colour, age bucket). */
  function drawTrailPaths(ctx, view) {
    const nKeys = TRAIL_STYLES.length;
    for (let k = 0; k < nKeys; k++) trailPaths[k] = null;
    let any = false;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b.visible || !b.trail || b.trailCount < 2 || !view.inView(b.x, b.y - b.z, TRAIL_CULL)) continue;
      const n = b.trailCount, head = b.trailHead, tr = b.trail, tg = b.trailG;
      let px = 0, py = 0;
      for (let j = 0; j < n; j++) {
        const idx = (head - n + j + TRAIL_LEN) % TRAIL_LEN;
        const x = tr[idx * 2], y = tr[idx * 2 + 1];
        if (j > 0) {
          const bucket = Math.min(TRAIL_BUCKETS - 1, (((n - 1 - j) * TRAIL_BUCKETS) / TRAIL_LEN) | 0);
          const key = tg[idx] * TRAIL_BUCKETS + bucket;
          const p = trailPaths[key] || (trailPaths[key] = new Path2D());
          p.moveTo(px, py); p.lineTo(x, y);
          any = true;
        }
        px = x; py = y;
      }
      const key = TRAIL_GROUP[b.s] * TRAIL_BUCKETS;
      const p = trailPaths[key] || (trailPaths[key] = new Path2D());
      p.moveTo(px, py); p.lineTo(b.x, b.y - b.z);
    }
    if (!any) return;
    ctx.lineWidth = TRAIL_W / view.zoom;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let k = nKeys - 1; k >= 0; k--) {   // oldest buckets first, freshest on top
      const p = trailPaths[k];
      if (!p) continue;
      ctx.strokeStyle = TRAIL_STYLES[k];
      ctx.stroke(p);
    }
  }

  // ======================================================================
  // Rendering: sprites
  // ======================================================================
  // Bee-local frame: facing +x, origin between thorax and abdomen. Units are
  // world units (the bee is ~7 long). Painted once per resolution bucket.
  const LEGS_FLY = [ // one side (y > 0): x0, y0, x1, y1, x2, y2 — tucked, hind legs trailing
    [1.25, 0.45, 1.75, 1.05, 2.3, 1.22],
    [0.75, 0.6, 0.45, 1.35, -0.25, 1.6],
    [0.25, 0.6, -0.75, 1.4, -2.05, 1.55],
  ];
  const LEGS_SIT = [ // splayed, gripping the flower
    [1.3, 0.5, 2.0, 1.35, 2.75, 1.7],
    [0.7, 0.65, 0.55, 1.75, 0.15, 2.45],
    [0.2, 0.65, -0.6, 1.85, -1.75, 2.3],
  ];
  const BASKET_FLY = [-1.15, 1.47], BASKET_SIT = [-0.95, 2.02];
  const STRIPES = [-1.0, -1.95, -2.85];
  const WING_FRAMES = [1.22, 1.62, 2.02];     // forewing angle (rad from +x) per beat frame
  const WING_FOLD = 2.94, WING_FOLD_HIND = 3.02;
  const FAN_A0 = 0.95, FAN_A1 = 2.35;

  function abdomenPath(g) {
    g.beginPath();
    g.moveTo(-0.1, 0);
    g.bezierCurveTo(-0.1, -1.35, -1.2, -1.62, -2.0, -1.5);
    g.bezierCurveTo(-3.0, -1.35, -3.7, -0.7, -3.95, 0);
    g.bezierCurveTo(-3.7, 0.7, -3.0, 1.35, -2.0, 1.5);
    g.bezierCurveTo(-1.2, 1.62, -0.1, 1.35, -0.1, 0);
    g.closePath();
  }

  function paintBody(g, res, perched) {
    const fine = res >= 6;
    const px = 1 / res;                         // one device pixel in local units
    g.lineCap = 'round'; g.lineJoin = 'round';
    // legs first, under the body
    g.strokeStyle = '#3a2a1c';
    g.lineWidth = Math.max(0.22, 0.9 * px);
    const legs = perched ? LEGS_SIT : LEGS_FLY;
    for (let s = -1; s <= 1; s += 2) {
      for (let i = 0; i < legs.length; i++) {
        const l = legs[i];
        g.beginPath(); g.moveTo(l[0], l[1] * s); g.lineTo(l[2], l[3] * s); g.lineTo(l[4], l[5] * s); g.stroke();
      }
    }
    // abdomen: rounded gradient (lit along the spine so it reads at any heading)
    abdomenPath(g);
    const ag = g.createLinearGradient(0, -1.6, 0, 1.6);
    ag.addColorStop(0, '#c8860f'); ag.addColorStop(0.28, '#f4b928'); ag.addColorStop(0.47, '#ffd95f');
    ag.addColorStop(0.64, '#fbc83a'); ag.addColorStop(1, '#c27f0c');
    g.fillStyle = ag; g.fill();
    g.save();
    abdomenPath(g); g.clip();
    g.strokeStyle = P.beeBlack; g.lineWidth = 0.52;
    for (let i = 0; i < STRIPES.length; i++) {
      const sx = STRIPES[i];
      g.beginPath(); g.moveTo(sx + 0.28, -1.8); g.quadraticCurveTo(sx - 0.28, 0, sx + 0.28, 1.8); g.stroke();
    }
    if (fine) { // pale hair fringes ahead of each band
      g.strokeStyle = 'rgba(255,238,176,0.55)'; g.lineWidth = 0.12;
      for (let i = 0; i < STRIPES.length; i++) {
        const sx = STRIPES[i] + 0.42;
        g.beginPath(); g.moveTo(sx + 0.28, -1.8); g.quadraticCurveTo(sx - 0.28, 0, sx + 0.28, 1.8); g.stroke();
      }
    }
    g.fillStyle = P.beeBlack;                   // dark tail tip
    g.beginPath(); g.ellipse(-3.8, 0, 0.55, 0.95, 0, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = 'rgba(120,72,8,0.5)'; g.lineWidth = Math.max(0.12, 0.7 * px);
    abdomenPath(g); g.stroke();
    // sting
    g.fillStyle = P.beeBlack;
    g.beginPath(); g.moveTo(-3.82, -0.2); g.lineTo(-4.38, 0); g.lineTo(-3.82, 0.2); g.closePath(); g.fill();
    // thorax: brown core, golden fuzz
    const tg = g.createRadialGradient(0.45, -0.1, 0.1, 0.6, 0, 1.32);
    tg.addColorStop(0, '#b98138'); tg.addColorStop(0.6, '#7f5424'); tg.addColorStop(1, '#5a3a1a');
    g.fillStyle = tg;
    g.beginPath(); g.arc(0.6, 0, 1.28, 0, TAU); g.fill();
    if (fine) {
      g.lineWidth = 0.11;
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * TAU + (M.hash(i * 7 + 1) - 0.5) * 0.12;
        const r0 = 1.28 * (0.62 + 0.1 * M.hash(i * 13 + 5)), r1 = 1.28 * (1.04 + 0.1 * M.hash(i * 3 + 11));
        g.strokeStyle = i % 3 ? 'rgba(242,200,104,0.85)' : 'rgba(255,226,150,0.7)';
        g.beginPath(); g.moveTo(0.6 + Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(0.6 + Math.cos(a + 0.06) * r1, Math.sin(a + 0.06) * r1); g.stroke();
      }
      g.strokeStyle = 'rgba(255,224,150,0.35)';
      for (let i = 0; i < 18; i++) {
        const a = M.hash(i * 17 + 3) * TAU, r = 0.75 * Math.sqrt(M.hash(i * 29 + 7));
        const x = 0.6 + Math.cos(a) * r, y = Math.sin(a) * r;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 0.22, y + Math.sin(a) * 0.22); g.stroke();
      }
    } else {
      g.strokeStyle = 'rgba(238,190,90,0.9)'; g.lineWidth = 0.34;
      g.beginPath(); g.arc(0.6, 0, 1.12, 0, TAU); g.stroke();
    }
    // head with big glossy compound eyes
    g.fillStyle = '#2f241a';
    g.beginPath(); g.ellipse(2.1, 0, 0.8, 1.0, 0, 0, TAU); g.fill();
    for (let s = -1; s <= 1; s += 2) {
      const eg = g.createRadialGradient(2.15, 0.55 * s, 0.05, 2.05, 0.64 * s, 0.66);
      eg.addColorStop(0, '#6a4e36'); eg.addColorStop(1, '#1f150d');
      g.fillStyle = eg;
      g.beginPath(); g.ellipse(2.05, 0.64 * s, 0.62, 0.42, 0.3 * s, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.beginPath(); g.arc(2.27, 0.52 * s, 0.13, 0, TAU); g.fill();
      if (fine) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(1.93, 0.75 * s, 0.06, 0, TAU); g.fill(); }
    }
    g.fillStyle = 'rgba(232,190,100,0.75)';     // fuzzy face
    g.beginPath(); g.ellipse(2.62, 0, 0.3, 0.4, 0, 0, TAU); g.fill();
    // elbowed antennae
    g.strokeStyle = P.beeBlack; g.lineWidth = Math.max(0.16, 0.8 * px);
    for (let s = -1; s <= 1; s += 2) {
      g.beginPath(); g.moveTo(2.72, 0.22 * s); g.lineTo(3.25, 0.4 * s); g.lineTo(3.78, 0.95 * s); g.stroke();
      if (fine) { g.fillStyle = P.beeBlack; g.beginPath(); g.arc(3.8, 0.98 * s, 0.11, 0, TAU); g.fill(); }
    }
  }

  function paintWing(g, res, bx, by, ang, len, wid, alpha) {
    const cx = bx + Math.cos(ang) * len * 0.5, cy = by + Math.sin(ang) * len * 0.5;
    g.beginPath(); g.ellipse(cx, cy, len * 0.5, wid * 0.5, ang, 0, TAU);
    g.fillStyle = 'rgba(228,242,255,' + alpha + ')'; g.fill();
    g.strokeStyle = 'rgba(255,255,255,' + Math.min(0.9, alpha + 0.25) + ')';
    g.lineWidth = Math.max(0.09, 0.6 / res); g.stroke();
    if (res < 6) return;
    // veins: a leading vein and two branching ones
    g.save(); g.translate(bx, by); g.rotate(ang);
    g.strokeStyle = 'rgba(105,122,150,' + (alpha * 0.8) + ')'; g.lineWidth = Math.max(0.06, 0.45 / res);
    g.beginPath();
    g.moveTo(0.15, -wid * 0.18); g.quadraticCurveTo(len * 0.45, -wid * 0.42, len * 0.82, -wid * 0.2);
    g.moveTo(0.2, 0); g.quadraticCurveTo(len * 0.4, wid * 0.05, len * 0.62, wid * 0.22);
    g.moveTo(len * 0.38, -wid * 0.3); g.lineTo(len * 0.5, wid * 0.12);
    g.moveTo(len * 0.55, -wid * 0.32); g.lineTo(len * 0.7, wid * 0.05);
    g.stroke();
    g.restore();
  }
  /** frame 0..2: beating wings over a motion-blur fan; frame −1: folded. */
  function paintWings(g, res, frame) {
    for (let s = -1; s <= 1; s += 2) {
      if (frame >= 0) {
        const bx = 0.75, by = 0.55 * s;
        const fg = g.createRadialGradient(bx, by, 0.3, bx, by, 4.3);
        fg.addColorStop(0, 'rgba(235,245,255,0)'); fg.addColorStop(0.45, 'rgba(235,245,255,0.16)');
        fg.addColorStop(0.86, 'rgba(240,248,255,0.26)'); fg.addColorStop(1, 'rgba(240,248,255,0)');
        g.fillStyle = fg;
        g.beginPath(); g.moveTo(bx, by);
        if (s > 0) g.arc(bx, by, 4.3, FAN_A0, FAN_A1); else g.arc(bx, by, 4.3, -FAN_A1, -FAN_A0);
        g.closePath(); g.fill();
        const fa = WING_FRAMES[frame];
        paintWing(g, res, 0.25, 0.5 * s, (fa + 0.35) * s, 2.9, 1.0, 0.24);
        paintWing(g, res, 0.75, 0.55 * s, fa * s, 4.0, 1.45, 0.34);
      } else {
        paintWing(g, res, 0.25, 0.42 * s, WING_FOLD_HIND * s, 2.9, 0.9, 0.18);
        paintWing(g, res, 0.75, 0.5 * s, WING_FOLD * s, 4.0, 1.25, 0.26);
      }
    }
  }

  /** Simple shapes in bee-local units, appended to the current path. */
  function blob(g, x, y, rx, ry, rot) {
    g.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx);
    g.ellipse(x, y, rx, ry, rot, 0, TAU);
  }
  /** Tiny style (a few px on screen): yellow lozenge, one dark band, dark
   *  head, pale wing shimmer — still unmistakably a bee. */
  function paintTiny(g, res, frame) {
    g.fillStyle = C_WING_SHIMMER;
    g.beginPath();
    if (frame >= 0) blob(g, -0.35, 0, 1.3, TINY_SHIMMER[frame], 0); else blob(g, -1.3, 0, 1.9, 1.0, 0);
    g.fill();
    g.fillStyle = P.beeYellow;
    g.beginPath(); blob(g, 0, 0, 2.6, 1.5, 0); g.fill();
    g.strokeStyle = C_EDGE; g.lineWidth = Math.max(0.45, 0.8 / res); g.stroke();
    g.fillStyle = P.beeBlack;
    g.beginPath(); blob(g, -0.75, 0, 0.55, 1.45, 0); blob(g, 2.15, 0, 0.75, 0.75, 0); g.fill();
  }
  /** Bold style (roughly 12–20 px): bright abdomen with a lit spine and two
   *  bands, fuzzy golden thorax, dark head, broad wing blur — no fine detail
   *  that would only turn to mud at this size. */
  function paintBold(g, res, frame) {
    if (frame >= 0) {
      g.fillStyle = C_WING_BLUR;
      g.beginPath(); blob(g, -0.15, 2.05, 1.3, 2.35, 0); blob(g, -0.15, -2.05, 1.3, 2.35, 0); g.fill();
      const a = WING_TILT[frame];
      g.fillStyle = C_WING;
      g.beginPath(); blob(g, 0.2 - 0.9 * a, 1.85, 0.78, 1.95, a); blob(g, 0.2 - 0.9 * a, -1.85, 0.78, 1.95, -a); g.fill();
    }
    g.fillStyle = P.beeYellow;
    g.beginPath(); blob(g, -1.5, 0, 2.2, 1.5, 0); g.fill();
    g.strokeStyle = C_EDGE; g.lineWidth = Math.max(0.3, 0.8 / res); g.stroke();
    g.fillStyle = C_HILITE;
    g.beginPath(); blob(g, -1.3, 0, 1.3, 0.5, 0); g.fill();
    g.fillStyle = P.beeBlack;
    g.beginPath();
    blob(g, -1.05, 0, 0.3, 1.42, 0); blob(g, -2.12, 0, 0.3, 1.22, 0); blob(g, -3.3, 0, 0.42, 0.62, 0); blob(g, 1.95, 0, 0.78, 0.9, 0);
    g.fill();
    g.fillStyle = C_THORAX;
    g.beginPath(); blob(g, 0.55, 0, 1.12, 1.12, 0); g.fill();
    g.strokeStyle = C_FUZZ; g.lineWidth = 0.4; g.stroke();
    if (frame < 0) {
      g.fillStyle = C_FOLD;
      g.beginPath(); blob(g, -1.35, 0.5, 1.95, 0.62, 0.14); blob(g, -1.35, -0.5, 1.95, 0.62, -0.14); g.fill();
    }
  }
  /** Fine style (close up): legs, fuzz, glossy eyes, antennae, veined wings
   *  over a motion-blur fan (or folded over the abdomen). */
  function paintFine(g, res, frame) { paintBody(g, res, frame < 0); paintWings(g, res, frame); }
  const STYLE_TINY = 0, STYLE_BOLD = 1, STYLE_FINE = 2;
  const PAINTERS = [paintTiny, paintBold, paintFine];

  /** One canvas per (style, resolution, frame): body and wings together, so a
   *  bee costs one transform and one blit. frame 0..2 = wing beats, −1 = perched. */
  function makeSprite(res, paint, frame) {
    const pad = 2;
    const w = Math.ceil((SPR_X1 - SPR_X0) * res) + pad * 2, h = Math.ceil(2 * SPR_Y * res) + pad * 2;
    const c = BH.makeCanvas(w, h), g = c.getContext('2d');
    g.translate(pad, pad); g.scale(res, res); g.translate(-SPR_X0, SPR_Y);
    g.lineCap = 'round'; g.lineJoin = 'round';
    paint(g, res, frame);
    return { canvas: c, lx: SPR_X0 - pad / res, ly: -SPR_Y - pad / res, lw: w / res, lh: h / res };
  }
  const spriteSets = new Map();
  function spritesFor(res, style) {
    const key = res * 4 + style;
    let s = spriteSets.get(key);
    if (s) return s;
    if (spriteSets.size >= 10) spriteSets.delete(spriteSets.keys().next().value);
    const paint = PAINTERS[style];
    s = { fly: [makeSprite(res, paint, 0), makeSprite(res, paint, 1), makeSprite(res, paint, 2)], perch: makeSprite(res, paint, -1) };
    spriteSets.set(key, s);
    return s;
  }
  /** Half-octave resolution buckets: crisp at every zoom, few re-renders. */
  function quantRes(px) { return clamp(Math.pow(2, Math.ceil(Math.log2(Math.max(1, px)) * 2) / 2), RES_MIN, RES_MAX); }

  let glintCanvas = null;
  function glintSprite() {
    if (glintCanvas) return glintCanvas;
    const c = BH.makeCanvas(32, 32), g = c.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,251,225,1)'); gr.addColorStop(0.22, 'rgba(255,226,130,0.75)');
    gr.addColorStop(0.55, 'rgba(255,196,60,0.22)'); gr.addColorStop(1, 'rgba(255,190,50,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    return (glintCanvas = c);
  }

  let shadowCanvas = null;
  function shadowSprite() {
    if (shadowCanvas) return shadowCanvas;
    const c = BH.makeCanvas(48, 24), g = c.getContext('2d');
    g.translate(24, 12); g.scale(1, 0.5);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 23);
    gr.addColorStop(0, 'rgba(32,52,24,1)'); gr.addColorStop(0.45, 'rgba(32,52,24,0.72)'); gr.addColorStop(1, 'rgba(32,52,24,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 23, 0, TAU); g.fill();
    return (shadowCanvas = c);
  }

  // ======================================================================
  // Rendering: per frame
  // ======================================================================
  function isPerched(b) { return b.s === HARVESTING || b.s === ENTERING || (b.sheltering && b.shelterLanded); }
  function bob(b, t) { return Math.sin(t * b.bobF + b.wp2) * BOB_AMP; }

  /** World-size multiplier: small on-screen bees are drawn a little larger
   *  than life so the swarm always reads (readability first, see ART.md). */
  function sizeK(view) { return Math.max(1, MIN_BEE_PX / (BEE_LEN * view.zoom)); }

  // per-frame draw data for visible bees (typed arrays: no per-frame allocation)
  const DX = new Float32Array(MAX_ENTITIES), DY = new Float32Array(MAX_ENTITIES);
  const DC = new Float32Array(MAX_ENTITIES), DS = new Float32Array(MAX_ENTITIES), DQ = new Float32Array(MAX_ENTITIES);
  const DP = new Uint8Array(MAX_ENTITIES);

  /** Gather visible bees and their drawn pose: body at (x, y − z) with the
   *  cosmetic cruising bob or sipping wobble, heading axes and banking squash. */
  function prepVisible(view) {
    vis.length = 0;
    const t = view.time;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b.visible || b.fade <= 0.02 || !view.inView(b.x, b.y - b.z, 16)) continue;
      if (vis.length >= MAX_ENTITIES) break;
      const j = vis.length;
      vis.push(b);
      const perched = isPerched(b);
      let px = b.x, py = b.y - b.z;
      if (!perched) py -= bob(b, t);
      else if (b.s === HARVESTING) { px += Math.sin(t * 6.1 + b.wp1) * WOBBLE; py += Math.sin(t * 4.3 + b.wp2) * WOBBLE * 0.7; }
      DX[j] = px; DY[j] = py;
      DC[j] = Math.cos(b.heading); DS[j] = Math.sin(b.heading);
      DQ[j] = 1 - Math.abs(b.bank) * BANK_SQUASH;
      DP[j] = perched ? 1 : 0;
    }
  }
  function wingFrame(b, t) { return ((t * WING_FPS + b.wingSeed) | 0) % 3; }

  /** Every bee is one cached sprite blitted with one affine transform
   *  (heading + banking squash); the art style follows the on-screen size. */
  function drawBees(ctx, view) {
    const zoom = view.zoom, k = sizeK(view);
    const devPx = BEE_LEN * view.scale * k;
    const style = devPx < TINY_MAX_PX ? STYLE_TINY : devPx < FINE_MIN_PX ? STYLE_BOLD : STYLE_FINE;
    const S = spritesFor(quantRes(view.scale * k), style);
    const wS = view.scale;
    const wE = view.dpr * (view.w / 2 - view.cx * zoom), wF = view.dpr * (view.h / 2 - view.cy * zoom);
    const t = view.time, a = wS * k;
    let alpha = 1;
    for (let j = 0; j < vis.length; j++) {
      const b = vis[j], perched = DP[j] === 1, c = DC[j], s = DS[j], q = DQ[j];
      ctx.setTransform(a * c, a * s, -a * q * s, a * q * c, wS * DX[j] + wE, wS * DY[j] + wF);
      if (b.fade !== alpha) { alpha = b.fade; ctx.globalAlpha = alpha; }
      const buzzing = !perched || (b.s === HARVESTING && Math.sin(t * 0.9 + b.wp1 * 3) > FLUTTER);
      const spr = buzzing ? S.fly[wingFrame(b, t)] : S.perch;
      ctx.drawImage(spr.canvas, spr.lx, spr.ly, spr.lw, spr.lh);
      if (style !== STYLE_TINY && b.pollen > POLLEN_SHOW) drawBaskets(ctx, b, perched);
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(wS, 0, 0, wS, wE, wF);
    drawGlints(ctx, view);
  }
  /** Zoomed out, the sun glints on the wings of flying bees: they read as
   *  little gold sparks drifting over the grass (additive, twinkling). */
  function drawGlints(ctx, view) {
    const E = BH.Env, lit = 1 - (E ? E.darkness || 0 : 0);
    const k = GLINT_ALPHA * smooth(GLINT_ZOOM[0], GLINT_ZOOM[1], view.zoom) * lit;
    if (k < 0.02) return;
    const spr = glintSprite(), g = GLINT_PX / view.zoom, t = view.time;
    ctx.globalCompositeOperation = 'lighter';
    for (let j = 0; j < vis.length; j++) {
      if (DP[j] === 1) continue;
      const b = vis[j];
      ctx.globalAlpha = k * b.fade * (0.55 + 0.45 * Math.sin(t * 7 + b.wp1 * 3));
      ctx.drawImage(spr, DX[j] - g / 2, DY[j] - g / 2, g, g);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  /** Pollen pellets on the hind legs, growing with the load, in the flower's pollen colour. */
  function drawBaskets(ctx, b, perched) {
    const r = BASKET_R0 + BASKET_R1 * Math.sqrt(Math.min(1, b.pollen / POLLEN_LOAD));
    const pos = perched ? BASKET_SIT : BASKET_FLY;
    ctx.fillStyle = b.pollenColor || '#e8c45a';
    ctx.beginPath();
    ctx.ellipse(pos[0], pos[1], r * 1.25, r, 0, 0, TAU);
    ctx.moveTo(pos[0] + r * 1.25, -pos[1]);
    ctx.ellipse(pos[0], -pos[1], r * 1.25, r, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,20,0.4)'; ctx.lineWidth = 0.14;
    ctx.stroke();
  }

  /** Soft ground shadows: larger and fainter with altitude, nudged along the
   *  sun's shadow direction (capped so they stay near the ground point). */
  function drawShadows(ctx, view) {
    const E = BH.Env, sun = E && E.sun;
    const sa = sun && Number.isFinite(sun.shadowAlpha) ? sun.shadowAlpha : 0.6;
    const dark = E ? E.darkness || 0 : 0;
    const base = SHADOW_ALPHA * (0.35 + 0.65 * sa) * (1 - 0.7 * dark);
    if (base < 0.01) return;
    const ox = sun && Number.isFinite(sun.shadowX) ? clamp(sun.shadowX, -2.5, 2.5) * SHADOW_SUN : 0;
    const oy = sun && Number.isFinite(sun.shadowY) ? clamp(sun.shadowY, -2.5, 2.5) * SHADOW_SUN : 0;
    const k = sizeK(view);
    const spr = shadowSprite();
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b.visible || !view.inView(b.x, b.y, 30)) continue;
      const z = b.z, zs = Math.min(z, SHADOW_SUN_MAXZ);
      ctx.globalAlpha = base * (1 - 0.6 * smooth(0, SHADOW_FADE_Z, z)) * b.fade;
      const w = (SHADOW_W + z * SHADOW_GROW) * k, h = w * 0.5;
      ctx.drawImage(spr, b.x + ox * zs - w / 2, b.y + oy * zs - h / 2, w, h);
    }
    ctx.globalAlpha = 1;
  }

  // ======================================================================
  // Inspector helper
  // ======================================================================
  function info(b) {
    if (!b) return null;
    const fav = b.favourite ? speciesById(b.favourite) : null;
    const m = b.memory;
    return {
      id: b.id, name: b.name, role: b.role,
      roleLabel: b.role === 'scout' ? 'Scout' : b.orientLeft > 0 ? 'Young forager' : 'Forager',
      state: b.state, stateLabel: STATE_LABELS[b.state] || b.state, activity: b.activity,
      tripKind: TRIP_NAMES[b.tripKind], dead: b.dead,
      ageDays: b.age / DAY, lifespanDays: b.lifespan / DAY, lifeFrac: clamp(b.age / b.lifespan, 0, 1),
      energy: b.energy, nectar: b.nectar, nectarCap: b.nectarCap, pollen: b.pollen, pollenCap: POLLEN_LOAD, pollenColor: b.pollenColor,
      cropSugar: b.nectar > 0.05 && b.tripSugar > 0 ? clamp(b.tripSugar / b.nectar, 0, 1) : null,   // sugar share of the nectar she carries
      trips: b.trips, lifetimeNectar: b.lifetimeNectar, lifetimePollen: b.lifetimePollen, flowersVisited: b.flowersVisited,
      favourite: fav ? { id: fav.id, name: fav.name, color: fav.color, visits: b.favouriteCount } : null,
      memory: m ? { name: m.name, speciesId: m.speciesId, quality: m.quality, distance: Math.hypot(m.x - EX, m.y - EY), recruit: !!m.recruit } : null,
    };
  }

  // ======================================================================
  // Public object
  // ======================================================================
  const API = (BH.Bees = {
    list,
    maxEntities: MAX_ENTITIES,
    showTrails: false,
    colony,
    STATE_LABELS, STATE_COLORS,

    init,
    update,
    spawn,
    counts() { if (!countsReady) tallyAll(); return counts; },
    byId(id) { return byIdMap.get(id) || null; },
    /** Visible bee whose drawn body is nearest (x, y), within r. */
    pick(x, y, r = 12) {
      let best = null, bd = r * r;
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (!b.visible || b.dead) continue;
        const d = M.dist2(x, y, b.x, b.y - b.z);
        if (d < bd) { bd = d; best = b; }
      }
      return best;
    },
    setTrails(on) {
      API.showTrails = !!on;
      if (on) for (let i = 0; i < list.length; i++) { list[i].trailCount = 0; list[i].trailNext = 0; }
    },
    drawTrails(ctx, view) { trailsDrawnFrame = view.frame; if (API.showTrails) drawTrailPaths(ctx, view); },
    drawShadows,
    draw(ctx, view) {
      // trails fall back to this pass when the UI isn't drawing them in its overlay
      if (API.showTrails && view.frame - trailsDrawnFrame > 1) drawTrailPaths(ctx, view);
      prepVisible(view);
      if (!vis.length) return;
      drawBees(ctx, view);
    },
    info,
    health() {
      let outsideAtNight = 0, stuck = 0;
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (b.visible && envNight) outsideAtNight++;
        if (b.stateTime > TIMEOUT[b.s] * 0.9) stuck++;
      }
      return { nan: health.nan, watchdog: health.watchdog, lastWatchdog: health.lastWatchdog, outsideAtNight, stuck, claimed: claimed.size, abandoned };
    },
  });
})();
