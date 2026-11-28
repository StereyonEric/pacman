/* Bloomhollow Apiary — layout.js
 * ---------------------------------------------------------------------------
 * Pure data: the composition of the world. BH.Layout.generate(seed) returns
 * the layout object described in docs/ARCHITECTURE.md. The macro composition
 * is hand-designed (so the garden always reads well as a storybook map). The
 * seed adds organic jitter to trees, rocks and lily pads, and every seed but the
 * default one also varies the garden (see "New gardens" below: mirroring and
 * swapped plantings, meadow mixes and cottage styles). A final "settle" pass
 * nudges or drops anything that would overlap something it must not (a tree
 * trunk on a path, a rock in the pond, a lamp in a flower bed…), so every seed
 * stays clean. Every other module reads BH.layout, never writes.
 *
 * New gardens: the default seed (20261127) is the hand-composed garden exactly. Any other
 * seed also reshapes it (vary): the four beds around the hive trade their plantings, the
 * smaller meadows trade wildflower mixes, the cottages trade roofs, walls, timbering and gable
 * orientation, and on one seed bit the whole composition is mirrored east–west, so
 * "a new garden" really is a different garden. Mirroring moves every coordinate of the
 * layout (points, polylines, shapes, angles, gates, jetty, washing line, hills, keep-outs,
 * the hive) and renames east/west names; the ¾ view (buildings face south) is kept.
 *   layout.mirrored — true on a mirrored garden (absent otherwise)
 *
 * Map of the default garden (world units, 2400 × 1500, north is up):
 *   NW  village: cobbled market square with a well, six cottages, the bakery
 *   N   windmill on its hill with the barn and hay; woodland-edge flower strip
 *   NE  sunflower patch, birch copse and the hilltop meadow
 *   C   the apiary clearing with the hive, ringed by four flower beds
 *   E   lavender field, the east road and the blossoming orchard
 *   SW  pond fed by a brook, willows, jetty and rowboat, a loop path + bridges
 *   S   clover lawn and poppy field; SE the big wildflower meadow
 *   The whole map is framed by forest edges, with gaps where roads leave.
 *
 * Additive fields beyond the contract (all optional for readers):
 *   houses[].name, style ('eave' ridge along the front | 'gable' gable end to
 *     the front), timber, seed, garden, door {x, y} (front step, for villagers)
 *   beds[].edge ('stone'|'brick'|'wood'|'none');  paths[].name;  streams[].name
 *   trees[].name (feature trees), forest (part of the framing woods), orchard
 *   props[].name;  fences[].kind ('picket'|'rail'), fences[].gates [{x, y, w}]
 *     (gates are added automatically wherever a path crosses a fence)
 *   water.pond.wobble — outward-only shoreline bulges (the contract ellipse
 *     is always entirely water, so a duck swimming inside it never beaches)
 *   water.jetty {x0, y0, x1, y1, w};  hills [{x, y, rx, ry}]
 *   BH.Layout.pondWobble(pond, angle), BH.Layout.inPond(pond, x, y, pad)
 */
(function () {
  'use strict';
  const BH = window.BH;
  const G = BH.geom;
  const TAU = BH.TAU;

  /** Species ids every module agrees on (Flowers defines their properties). */
  const SPECIES_IDS = ['lavender', 'sunflower', 'poppy', 'daisy', 'cornflower', 'clover', 'foxglove',
    'rose', 'tulip', 'marigold', 'borage', 'salvia', 'primrose'];

  // ------------------------------------------------------------- tuning
  const DEFAULT_SEED = 20261127;  // the hand-composed garden, generated without variation
  const PATH_SAMPLES = 12;        // catmull-rom samples per control segment
  const BRIDGE_OVERHANG = 24;     // deck length beyond the stream banks
  const SETTLE_TRIES = 10;        // nudge attempts before an item is dropped
  /** Props allowed to stand on the cobbled square (it is a market place). */
  const SQUARE_PROPS = { well: 1, stall: 1, cart: 1, bench: 1, barrel: 1, crates: 1, lamp: 1 };
  /** Props a tree crown must never hide (the settle pass keeps canopies off them). */
  const FEATURE_PROPS = { washline: 1, well: 1, stall: 1, cart: 1, signpost: 1, shed: 1, skeps: 1, scarecrow: 1 };
  /** Props allowed over water. */
  const WATER_PROPS = { jetty: 1, boat: 1 };
  /** Approximate ground footprint radius per prop kind (for the settle pass). */
  const PROP_RADIUS = {
    well: 22, windmill: 34, signpost: 5, bench: 14, shed: 40, cart: 22, stall: 24, barrel: 6, crates: 9,
    hay: 11, rock: 8, lamp: 4, washline: 4, woodpile: 16, trough: 14, wheelbarrow: 10, stump: 7, log: 14,
    jetty: 0, boat: 0, skeps: 14, scarecrow: 6, birdbath: 7,
  };

  // ------------------------------------------------------------ helpers
  function segIntersect(a, b, c, d) {
    const r1 = b[0] - a[0], r2 = b[1] - a[1], s1 = d[0] - c[0], s2 = d[1] - c[1];
    const den = r1 * s2 - r2 * s1;
    if (Math.abs(den) < 1e-9) return null;
    const t = ((c[0] - a[0]) * s2 - (c[1] - a[1]) * s1) / den;
    const u = ((c[0] - a[0]) * r2 - (c[1] - a[1]) * r1) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) return null;
    return { x: a[0] + r1 * t, y: a[1] + r2 * t, angle: Math.atan2(r2, r1), streamAngle: Math.atan2(s2, s1) };
  }

  /** Distance from a point to a path's walkable surface (negative = on it). */
  function pathClearance(p, x, y) {
    if (p.disc) return Math.hypot(x - p.disc.x, y - p.disc.y) - p.disc.r;
    return G.distToPolyline(x, y, p.poly) - p.width / 2;
  }

  /** Cheap reject: is (x, y) farther than `pad` from the polyline's bounds? */
  function outsideBounds(b, x, y, pad) {
    return x < b.x - pad || x > b.x + b.w + pad || y < b.y - pad || y > b.y + b.h + pad;
  }

  /** Is (x, y) inside `shape` grown by `pad` (approximate for polys/rects)? */
  function nearShape(s, x, y, pad) {
    if (s.type === 'ellipse') {
      const dx = (x - s.x) / (s.rx + pad), dy = (y - s.y) / (s.ry + pad);
      return dx * dx + dy * dy <= 1;
    }
    if (s.type === 'rect') return x >= s.x - pad && x <= s.x + s.w + pad && y >= s.y - pad && y <= s.y + s.h + pad;
    if (G.pointInPoly(x, y, s.pts)) return true;
    if (pad <= 0) return false;
    const ring = s.pts.concat([s.pts[0]]);
    return G.distToPolyline(x, y, ring) <= pad;
  }

  /** Shoreline radius multiplier (≥ 1) of the pond at angle a. */
  function pondWobble(pond, a) {
    let k = 1;
    for (const w of pond.wobble) k += w[1] * (0.5 + 0.5 * Math.cos(w[0] * a + w[2]));
    return k;
  }
  function inPond(pond, x, y, pad) {
    const dx = x - pond.x, dy = y - pond.y;
    const k = pondWobble(pond, Math.atan2(dy / pond.ry, dx / pond.rx));
    const ex = dx / (pond.rx * k + pad), ey = dy / (pond.ry * k + pad);
    return ex * ex + ey * ey <= 1;
  }

  function generate(seed) {
    const rng = BH.makeRng((seed ^ 0xa5a5a5a5) >>> 0);
    const j = (v, amt) => v + (rng() * 2 - 1) * amt; // jitter helper
    const W = BH.WORLD_W, H = BH.WORLD_H;

    // ------------------------------------------------------------ apiary
    const hive = { x: 1260, y: 790, clearingR: 122 };
    hive.entrance = { x: hive.x, y: hive.y + 6, z: 9 };

    // ------------------------------------------------------------ terrain
    // Gentle hills (painted with soft light/shade by the world renderer).
    const hills = [
      { x: 1040, y: 236, rx: 270, ry: 150 },   // windmill hill
      { x: 2150, y: 330, rx: 230, ry: 150 },   // hilltop meadow
    ];

    // ------------------------------------------------------------ village
    const square = { x: 470, y: 378, r: 88 };
    const village = { x: 40, y: 110, w: 940, h: 540, square };
    const house = (id, kind, name, x, y, w, depth, h, roof, wall, extra) =>
      Object.assign({ id, kind, name, x, y, w, depth, h, roof, wall, chimney: true, style: 'eave', timber: false, garden: kind === 'cottage', seed: Math.floor(rng() * 1e9) }, extra);
    const houses = [
      house('h1', 'cottage', 'Rosehip Cottage', 282, 246, 136, 66, 44, 'terracotta', '#f3e6c9', { timber: true }),
      house('bakery', 'bakery', 'Honeycrust Bakery', 494, 254, 172, 78, 52, 'slate', '#f1dfbd'),
      house('h2', 'cottage', 'Thimble Cottage', 700, 240, 124, 62, 42, 'thatch', '#f7f1e3', { style: 'gable' }),
      house('h3', 'cottage', 'Mossy End', 128, 318, 120, 60, 40, 'thatch', '#f5ead2'),
      house('h4', 'cottage', 'Bramble House', 214, 560, 132, 64, 44, 'terracotta', '#f7f1e3', { style: 'gable' }),
      house('h5', 'cottage', 'Willowbank', 452, 606, 128, 62, 42, 'slate', '#efe6d4', { timber: true }),
      house('h6', 'cottage', 'Clover Lodge', 812, 430, 140, 68, 46, 'terracotta', '#f3e6c9', { timber: true }),
      house('barn', 'barn', 'Thistledown Barn', 1188, 336, 144, 86, 58, 'slate', '#b7643f', { style: 'gable', chimney: false }),
    ];
    for (const h of houses) h.door = { x: h.x + (h.kind === 'bakery' ? 34 : 0), y: h.y };

    // -------------------------------------------------------------- paths
    const pond = { x: 560, y: 1122, rx: 200, ry: 112, wobble: [] };
    for (let i = 0; i < 3; i++) pond.wobble.push([2 + i, 0.02 + rng() * 0.025, rng() * TAU]);
    const ring = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      ring.push([pond.x + Math.cos(a) * j(262, 6), pond.y + Math.sin(a) * j(168, 5)]);
    }
    const P = (id, name, kind, width, pts, extra) => Object.assign({ id, name, kind, width, pts }, extra);
    const paths = [
      P('main', 'Village road', 'dirt', 34, [[520, 440], [600, 500], [720, 570], [870, 640], [1020, 712], [1142, 772]]),
      P('east', 'East road', 'dirt', 30, [[1380, 792], [1560, 800], [1760, 762], [1950, 712], [2150, 690], [2430, 668]]),
      P('north', 'Hill lane', 'dirt', 26, [[1260, 668], [1255, 580], [1290, 500], [1380, 440], [1520, 410], [1700, 418], [1905, 462], [2060, 560], [2150, 690]]),
      P('south', 'Meadow lane', 'dirt', 26, [[1260, 912], [1290, 1020], [1370, 1130], [1500, 1240], [1620, 1370], [1690, 1530]]),
      P('west', 'West road', 'dirt', 28, [[400, 400], [300, 414], [190, 428], [80, 436], [-30, 440]]),
      P('pondspur', 'Pond lane', 'dirt', 22, [[870, 640], [820, 760], [760, 880], [690, 976]]),
      P('pondloop', 'Pond walk', 'grass', 22, ring, { closed: true }),
      P('mill', 'Mill track', 'grass', 20, [[548, 352], [650, 316], [780, 300], [900, 290], [990, 268], [1032, 258]]),
      P('farm', 'Farm track', 'dirt', 22, [[1058, 256], [1072, 326], [1118, 380], [1200, 392], [1262, 430], [1290, 500]]),
      // flagstone lanes from cottage doors to the square / roads
      P('lane_h1', 'Garden lane', 'stone', 11, [[282, 250], [284, 292], [330, 330], [392, 352]]),
      P('lane_bakery', 'Bakery steps', 'stone', 14, [[528, 258], [520, 300]]),
      P('lane_h2', 'Garden lane', 'stone', 10, [[700, 244], [700, 302]]),
      P('lane_h3', 'Garden lane', 'stone', 10, [[128, 322], [130, 380], [136, 428]]),
      P('lane_h4', 'Garden lane', 'stone', 10, [[214, 564], [214, 612], [300, 614], [308, 560], [308, 424]]),
      P('lane_h5', 'Garden lane', 'stone', 10, [[452, 610], [452, 650], [548, 642], [556, 560], [562, 474]]),
      P('lane_h6', 'Garden lane', 'stone', 10, [[812, 434], [808, 500], [800, 560], [796, 604]]),
      P('square', 'Market square', 'stone', 0, [[square.x, square.y], [square.x, square.y]], { disc: { x: square.x, y: square.y, r: square.r } }),
    ];
    for (const p of paths) p.poly = p.disc ? [[p.disc.x, p.disc.y], [p.disc.x + 0.01, p.disc.y]] : G.catmullRom(p.pts, PATH_SAMPLES, !!p.closed);
    for (const p of paths) if (p.closed) p.poly.push(p.poly[0].slice());

    // -------------------------------------------------------------- water
    const streamIn = { name: 'Bramble brook', width: 26, pts: [[-30, 896], [140, 952], [285, 1030], [380, 1094]] };
    const streamOut = { name: 'Willow run', width: 24, pts: [[612, 1226], [646, 1330], [706, 1420], [726, 1530]] };
    streamIn.poly = G.catmullRom(streamIn.pts, PATH_SAMPLES);
    streamOut.poly = G.catmullRom(streamOut.pts, PATH_SAMPLES);
    const jetty = { x0: 612, y0: 990, x1: 612, y1: 1062, w: 18 };
    const water = { pond, streams: [streamIn, streamOut], lilies: [], jetty };
    for (let tries = 0; water.lilies.length < 13 && tries < 300; tries++) {
      const a = rng() * TAU, r = 0.25 + Math.sqrt(rng()) * 0.62;
      const x = pond.x + Math.cos(a) * pond.rx * r, y = pond.y + Math.sin(a) * pond.ry * r;
      const lr = j(9, 3);
      if (Math.abs(x - jetty.x0) < 30 && y < jetty.y1 + 24) continue;          // keep the jetty berth clear
      if (water.lilies.some((l) => Math.hypot(l.x - x, l.y - y) < l.r + lr + 3)) continue;
      water.lilies.push({ x, y, r: lr, rot: rng() * TAU, flower: rng() < 0.45 });
    }

    // bridges wherever a path crosses a stream (deck spans the crossing obliquely)
    const bridges = [];
    for (const p of paths) {
      if (p.disc) continue;
      for (const s of water.streams) {
        for (let i = 1; i < p.poly.length; i++) {
          for (let k = 1; k < s.poly.length; k++) {
            const hit = segIntersect(p.poly[i - 1], p.poly[i], s.poly[k - 1], s.poly[k]);
            if (!hit || bridges.some((b) => Math.hypot(b.x - hit.x, b.y - hit.y) < 40)) continue;
            const sinA = Math.max(0.45, Math.abs(Math.sin(hit.angle - hit.streamAngle)));
            bridges.push({ x: hit.x, y: hit.y, angle: hit.angle, length: s.width / sinA + BRIDGE_OVERHANG, width: p.width + 8, path: p.id });
          }
        }
      }
    }

    // --------------------------------------------------------------- beds
    const bed = (id, name, shape, species, density, style, soil, edge, extra) => Object.assign({ id, name, shape, species, density, style, soil, edge }, extra);
    const beds = [
      bed('hive_nw', 'Lavender bed', { type: 'ellipse', x: 1120, y: 668, rx: 104, ry: 47 }, { lavender: 3, salvia: 1 }, 1.25, 'cluster', true, 'stone'),
      bed('hive_ne', 'Borage bed', { type: 'ellipse', x: 1400, y: 668, rx: 104, ry: 47 }, { borage: 2, cornflower: 1, salvia: 1 }, 1.25, 'cluster', true, 'stone'),
      bed('hive_sw', 'Marigold bed', { type: 'ellipse', x: 1116, y: 914, rx: 100, ry: 45 }, { marigold: 2, tulip: 1, daisy: 1 }, 1.2, 'cluster', true, 'stone'),
      bed('hive_se', 'Rose & foxglove bed', { type: 'ellipse', x: 1404, y: 914, rx: 100, ry: 45 }, { rose: 2, foxglove: 1 }, 1.1, 'cluster', true, 'stone'),
      bed('lavender_field', 'Lavender field', { type: 'rect', x: 1522, y: 520, w: 300, h: 160 }, { lavender: 1 }, 1.0, 'rows', true, 'wood'),
      bed('sunflowers', 'Sunflower patch', { type: 'ellipse', x: 1760, y: 262, rx: 170, ry: 84 }, { sunflower: 5, marigold: 1 }, 0.7, 'cluster', true, 'none'),
      bed('meadow', 'Wildflower meadow', { type: 'poly', pts: [[1650, 1150], [1960, 1128], [2330, 1160], [2340, 1420], [1800, 1430], [1730, 1320]] }, { daisy: 3, poppy: 2, cornflower: 2, clover: 3, primrose: 1, salvia: 1 }, 0.42, 'drift', false, 'none'),
      bed('poppies', 'Poppy field', { type: 'ellipse', x: 1000, y: 1200, rx: 168, ry: 94 }, { poppy: 4, cornflower: 1, daisy: 1 }, 0.7, 'drift', false, 'none'),
      bed('clover_lawn', 'Clover lawn', { type: 'ellipse', x: 920, y: 1024, rx: 98, ry: 50 }, { clover: 1 }, 0.9, 'scatter', false, 'none'),
      bed('west_meadow', 'West meadow', { type: 'ellipse', x: 200, y: 760, rx: 160, ry: 96 }, { daisy: 2, clover: 2, poppy: 1, cornflower: 1 }, 0.5, 'drift', false, 'none'),
      bed('forest_edge', 'Woodland edge', { type: 'rect', x: 1300, y: 54, w: 320, h: 64 }, { foxglove: 2, primrose: 2, daisy: 1 }, 0.55, 'drift', false, 'none'),
      bed('ne_meadow', 'Hilltop meadow', { type: 'ellipse', x: 2160, y: 340, rx: 170, ry: 110 }, { cornflower: 2, poppy: 1, primrose: 2, daisy: 1 }, 0.45, 'drift', false, 'none'),
      // orchard understorey: clover strips in front of each row of fruit trees
      bed('orchard_floor', 'Orchard clover', { type: 'rect', x: 2000, y: 842, w: 320, h: 48 }, { clover: 3, daisy: 1 }, 0.5, 'scatter', false, 'none'),
      bed('orchard_floor_2', 'Orchard clover', { type: 'rect', x: 2000, y: 937, w: 320, h: 48 }, { clover: 3, daisy: 1 }, 0.5, 'scatter', false, 'none'),
      bed('orchard_floor_3', 'Orchard clover', { type: 'rect', x: 2000, y: 1032, w: 320, h: 34 }, { clover: 2, primrose: 1 }, 0.5, 'scatter', false, 'none'),
    ];
    // cottage gardens: a bed either side of each front door
    for (const h of houses) {
      if (!h.garden) continue;
      const bw = h.w / 2 - 24;
      const sp = { rose: 2, tulip: 2, marigold: 1, salvia: 1 };
      const edge = h.roof === 'terracotta' ? 'brick' : 'wood';
      beds.push(bed(h.id + '_gl', 'Cottage garden', { type: 'rect', x: h.x - h.w / 2 + 4, y: h.y + 8, w: bw, h: 20 }, sp, 1.4, 'border', true, edge, { house: h.id }));
      beds.push(bed(h.id + '_gr', 'Cottage garden', { type: 'rect', x: h.x + 20, y: h.y + 8, w: bw, h: 20 }, sp, 1.4, 'border', true, edge, { house: h.id }));
    }
    // the bakery keeps herbs and marigolds in a bed beside its shopfront
    beds.push(bed('bakery_herbs', 'Bakery herb bed', { type: 'rect', x: 412, y: 262, w: 66, h: 18 }, { marigold: 2, salvia: 1, borage: 1 }, 1.4, 'border', true, 'brick', { house: 'bakery' }));

    // ------------------------------------------------------------ fences
    const fences = [];
    const fence = (kind, pts, gates) => fences.push({ kind, pts, gates: gates || [] });
    for (const id of ['h1', 'h3', 'h4', 'h6']) {
      const h = houses.find((q) => q.id === id), fy = h.y + 34, l = h.x - h.w / 2 - 2, r = h.x + h.w / 2 + 2;
      fence('picket', [[l, h.y - 4], [l, fy], [r, fy], [r, h.y - 4]]);
    }
    fence('rail', [[1985, 770], [2335, 770], [2335, 1078], [1985, 1078], [1985, 770]], [{ x: 2160, y: 770 }]);
    fence('rail', [[1600, 366], [1925, 366]]);                     // sunflower patch
    fence('rail', [[1064, 410], [1064, 470], [1240, 470]]);        // barn paddock
    fence('rail', [[60, 640], [150, 650]]);                       // behind the washing line

    // -------------------------------------------------------------- trees
    const trees = [];
    let tid = 0;
    const tree = (x, y, r, kind, extra) => {
      const t = Object.assign({ id: 't' + tid++, x: j(x, 5), y: j(y, 5), r: j(r, r * 0.08), kind, seed: Math.floor(rng() * 1e9) }, extra);
      trees.push(t);
      return t;
    };
    const forestKind = (birch) => { const u = rng(); return u < birch ? 'birch' : u < birch + 0.45 ? 'pine' : 'oak'; };
    // forest frame — back rows mostly off-map give dark mass, front rows break the edge
    for (let x = -30; x < 2440; x += j(64, 10)) tree(x, j(30, 14), j(60, 10), forestKind(x > 1900 ? 0.25 : 0.08), { forest: true });
    for (let x = 10; x < 2420; x += j(118, 30)) tree(x, j(96, 14), j(44, 8), forestKind(0.15), { forest: true });
    for (let y = 110; y < 1480; y += j(66, 10)) tree(j(-6, 14), y, j(58, 8), forestKind(0.08), { forest: true });
    for (let y = 150; y < 1460; y += j(140, 40)) tree(j(54, 10), y, j(40, 6), forestKind(0.2), { forest: true });
    for (let y = 100; y < 1480; y += j(66, 10)) tree(j(2408, 14), y, j(58, 8), forestKind(0.12), { forest: true });
    for (let y = 140; y < 1460; y += j(150, 40)) tree(j(2350, 10), y, j(40, 6), forestKind(0.2), { forest: true });
    for (let x = -30; x < 2440; x += j(66, 10)) tree(x, j(1508, 10), j(62, 8), forestKind(0.08), { forest: true });
    for (let x = 20; x < 2420; x += j(130, 30)) tree(x, j(1452, 12), j(42, 6), forestKind(0.15), { forest: true });
    // feature trees
    tree(1000, 476, 84, 'oak', { name: 'Old hill oak' });
    tree(1690, 1000, 70, 'oak', { name: 'Meadow oak' });
    tree(240, 1062, 66, 'willow');
    tree(868, 1104, 58, 'willow');
    tree(372, 1300, 54, 'willow');
    tree(236, 1236, 62, 'oak');
    tree(130, 1300, 50, 'pine');
    tree(96, 1170, 46, 'oak');
    tree(300, 482, 56, 'oak');
    tree(96, 194, 40, 'birch');
    tree(640, 120, 42, 'birch');
    tree(920, 140, 40, 'birch');
    tree(36, 600, 50, 'oak');
    tree(1530, 1440, 52, 'pine');
    tree(1965, 310, 40, 'birch'); tree(2010, 258, 36, 'birch'); tree(1940, 420, 34, 'birch');
    tree(2300, 520, 50, 'pine'); tree(1880, 610, 46, 'oak');
    tree(1470, 330, 52, 'oak');
    tree(860, 1330, 56, 'oak');
    tree(1210, 1380, 50, 'oak');
    tree(1580, 1060, 40, 'birch');
    tree(596, 430, 34, 'fruit', { blossom: true });
    tree(640, 640, 38, 'fruit', { blossom: true });
    tree(96, 504, 36, 'fruit', { blossom: true });
    // small copses so the open lawns between features breathe without feeling empty
    tree(430, 770, 48, 'oak'); tree(480, 820, 22, 'bush');
    tree(2190, 610, 54, 'oak'); tree(2068, 648, 34, 'birch'); tree(2262, 628, 20, 'bush');
    tree(1890, 470, 20, 'bush'); tree(1560, 1180, 44, 'oak'); tree(760, 1440, 24, 'bush');
    // orchard grid (fruit trees in blossom)
    for (let gx = 0; gx < 3; gx++) for (let gy = 0; gy < 3; gy++) tree(2050 + gx * 110, 836 + gy * 96, 38, 'fruit', { blossom: true, orchard: true });
    // shrubs: house corners, path sides, forest fringe
    const bushes = [[360, 250], [618, 250], [770, 470], [520, 560], [870, 470], [1066, 520], [1180, 1000],
      [1500, 470], [1880, 520], [1470, 1000], [880, 900], [1160, 1080], [110, 1090], [1840, 1010], [990, 560],
      [1330, 1260], [1450, 1340], [700, 760], [460, 800], [1560, 140], [1980, 140], [740, 140], [2280, 1240], [1940, 1460]];
    for (const b of bushes) tree(b[0], b[1], j(20, 4), 'bush');
    for (let i = 0; i < 26; i++) {   // fringe bushes along the forest edges
      const side = i % 4, u = rng();
      const x = side === 0 ? u * W : side === 1 ? W - 90 - rng() * 40 : side === 2 ? u * W : 80 + rng() * 40;
      const y = side === 0 ? 120 + rng() * 40 : side === 2 ? H - 90 - rng() * 30 : 160 + u * (H - 300);
      tree(x, y, j(19, 4), 'bush', { forest: true });
    }

    // -------------------------------------------------------------- props
    const props = [];
    let pid = 0;
    const prop = (kind, x, y, extra) => { const p = Object.assign({ id: 'p' + pid++, kind, x, y }, extra); props.push(p); return p; };
    prop('well', square.x, square.y + 8, { fixed: true });
    prop('windmill', 1036, 232, { r: 84, fixed: true, name: 'Bloomhollow mill' });
    prop('stall', 416, 330, { fixed: true, awning: '#d65f4a' });
    prop('cart', 462, 452, { fixed: true });
    prop('bench', 526, 330, { angle: 0, fixed: true });
    prop('signpost', 902, 616, { fixed: true });
    prop('bench', 1352, 846, { angle: 0, fixed: true });
    prop('bench', 470, 1306, { angle: 0, fixed: true });
    prop('bench', 1060, 506, { angle: 0 });
    prop('bench', 2186, 668, { angle: 0 });
    prop('shed', 1570, 902, { w: 72, depth: 50, h: 44, fixed: true, name: 'Apiary shed' });
    prop('skeps', 1626, 918, { fixed: true });
    prop('barrel', 596, 262); prop('barrel', 612, 272); prop('crates', 376, 266);
    prop('barrel', 1270, 352); prop('trough', 1130, 456); prop('wheelbarrow', 1290, 384);
    prop('hay', 1296, 330); prop('hay', 1318, 345); prop('hay', 1284, 356); prop('hay', 940, 196); prop('hay', 1150, 190);
    prop('woodpile', 60, 360); prop('woodpile', 896, 396);
    prop('washline', 66, 604, { x2: 142, y2: 618, fixed: true });
    prop('scarecrow', 1760, 196, { fixed: true });
    prop('birdbath', 382, 290);
    prop('jetty', jetty.x0, jetty.y1, { fixed: true, len: jetty.y1 - jetty.y0, w: jetty.w });
    prop('boat', 652, 1070, { fixed: true, angle: 0.25 });
    prop('stump', 1840, 640); prop('log', 140, 1380); prop('stump', 2240, 1300); prop('log', 1490, 1430);
    // rocks: deliberate clusters (shore, brook, meadow, hill), then a few strays
    const rockSpots = [[372, 1050, 9], [390, 1066, 6], [744, 1184, 10], [726, 1172, 6], [300, 960, 8], [180, 920, 7],
      [668, 1300, 8], [1900, 1290, 10], [1918, 1302, 6], [1150, 160, 9], [880, 180, 7], [2080, 450, 9], [1600, 1380, 8],
      [1140, 1000, 7], [60, 1000, 10], [2320, 700, 9], [1500, 1120, 7]];
    for (const r of rockSpots) prop('rock', j(r[0], 4), j(r[1], 4), { r: j(r[2], 1.5) });
    for (let i = 0; i < 8; i++) prop('rock', 120 + rng() * (W - 240), 160 + rng() * (H - 320), { r: j(7, 2.5) });
    // lamps along the busier paths, alternating sides; and around the square
    for (const id of ['main', 'east', 'south', 'west', 'pondspur']) {
      const p = paths.find((q) => q.id === id);
      const len = G.polyLength(p.poly);
      let side = 1;
      for (let d = 80; d < len - 50; d += 210) {
        const a = G.pointAlong(p.poly, d);
        const off = p.width / 2 + 10;
        prop('lamp', a.x + Math.cos(a.angle + Math.PI / 2) * off * side, a.y + Math.sin(a.angle + Math.PI / 2) * off * side, { lampPath: id });
        side = -side;
      }
    }
    for (const deg of [20, 120]) {   // between the roads that leave the square
      const a = deg * Math.PI / 180;
      prop('lamp', square.x + Math.cos(a) * (square.r - 8), square.y + Math.sin(a) * (square.r - 8));
    }
    prop('lamp', 1640, 892, {}); // by the apiary shed

    // ---------------------------------------------------------- keep-out
    const keepOut = [];
    for (const h of houses) keepOut.push({ type: 'rect', x: h.x - h.w / 2 - 6, y: h.y - h.depth - 6, w: h.w + 12, h: h.depth + 12 });
    keepOut.push({ type: 'ellipse', x: pond.x, y: pond.y, rx: pond.rx * 1.14 + 8, ry: pond.ry * 1.14 + 8 });
    keepOut.push({ type: 'ellipse', x: hive.x, y: hive.y, rx: 56, ry: 40 });
    keepOut.push({ type: 'ellipse', x: 1036, y: 222, rx: 40, ry: 22 });      // windmill base
    keepOut.push({ type: 'ellipse', x: square.x, y: square.y + 8, rx: 26, ry: 18 }); // well

    const layout = {
      width: W, height: H, seed,
      speciesIds: SPECIES_IDS.slice(),
      hive, village, houses, paths, water, bridges, beds, trees, props, fences, keepOut, hills,
    };
    settle(layout, rng);
    if ((seed >>> 0) !== DEFAULT_SEED) vary(layout, seed);
    return layout;
  }

  // --------------------------------------------------------------- vary
  /** Macro variation for every seed but the default (its own random stream, so the
   *  composition and settle pass above are untouched by it). */
  function vary(L, seed) {
    const vr = BH.makeRng((seed ^ 0x51a7e) >>> 0);
    const mirrored = vr() < 0.5;
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(vr() * (i + 1)); const t = a[i]; a[i] = a[k]; a[k] = t; } return a; };
    const bedById = (id) => L.beds.find((b) => b.id === id);
    // cottages trade roofs, walls, timbering and which way their gables face
    const cots = L.houses.filter((h) => h.kind === 'cottage');
    for (const key of ['roof', 'wall', 'timber', 'style']) {
      const vals = shuffle(cots.map((h) => h[key]));
      cots.forEach((h, i) => { h[key] = vals[i]; });
    }
    for (const b of L.beds) {
      const h = b.house && cots.find((q) => q.id === b.house);
      if (h) b.edge = h.roof === 'terracotta' ? 'brick' : 'wood';
    }
    // the four beds around the hive trade their plantings (each keeps its own name)
    const ring = ['hive_nw', 'hive_ne', 'hive_sw', 'hive_se'].map(bedById).filter(Boolean);
    const plantings = shuffle(ring.map((b) => ({ name: b.name, species: b.species, density: b.density })));
    ring.forEach((b, i) => Object.assign(b, plantings[i]));
    // the three smaller meadows trade wildflower mixes (the big wildflower meadow keeps its
    // own, so the garden's nectar stays close to the default's): names follow the place,
    // except the poppy field's, which follows its poppies
    const places = { poppies: 'Pond meadow', west_meadow: 'West meadow', ne_meadow: 'Hilltop meadow' };
    const meadows = Object.keys(places).map(bedById).filter(Boolean);
    const poppyMix = (bedById('poppies') || {}).species;
    const mixes = shuffle(meadows.map((b) => b.species));
    meadows.forEach((b, i) => { b.species = mixes[i]; b.name = mixes[i] === poppyMix ? 'Poppy field' : places[b.id]; });
    const stall = L.props.find((p) => p.kind === 'stall');
    if (stall) stall.awning = ['#d65f4a', '#4f86b8', '#5f9a5a', '#c9862f'][Math.floor(vr() * 4)];
    if (mirrored) mirror(L);
  }

  /** Mirror the whole composition east–west, in place. */
  function mirror(L) {
    const W = L.width, X = (x) => W - x;
    const pts = (a) => { for (const p of a) p[0] = W - p[0]; };
    const shape = (s) => { if (s.type === 'ellipse') s.x = X(s.x); else if (s.type === 'rect') s.x = W - s.x - s.w; else pts(s.pts); };
    const SWAP = { 'East road': 'West road', 'West road': 'East road', 'West meadow': 'East meadow' };
    L.mirrored = true;
    L.hive.x = X(L.hive.x); L.hive.entrance.x = X(L.hive.entrance.x);
    L.village.x = W - L.village.x - L.village.w; L.village.square.x = X(L.village.square.x);
    for (const h of L.houses) { h.x = X(h.x); h.door.x = X(h.door.x); }
    for (const p of L.paths) {
      pts(p.pts); pts(p.poly);
      if (p.disc) p.disc.x = X(p.disc.x);
      if (SWAP[p.name]) p.name = SWAP[p.name];
    }
    const w = L.water, pd = w.pond;
    pd.x = X(pd.x);
    for (const q of pd.wobble) q[2] = -q[0] * Math.PI - q[2];   // k'(a) = k(π − a)
    for (const st of w.streams) { pts(st.pts); pts(st.poly); }
    for (const l of w.lilies) { l.x = X(l.x); l.rot = Math.PI - l.rot; }
    if (w.jetty) { w.jetty.x0 = X(w.jetty.x0); w.jetty.x1 = X(w.jetty.x1); }
    for (const b of L.bridges) { b.x = X(b.x); b.angle = Math.PI - b.angle; }
    for (const b of L.beds) { shape(b.shape); if (SWAP[b.name]) b.name = SWAP[b.name]; }
    for (const t of L.trees) t.x = X(t.x);
    for (const p of L.props) { p.x = X(p.x); if (p.x2 !== undefined) p.x2 = X(p.x2); if (p.angle) p.angle = -p.angle; }
    for (const f of L.fences) { pts(f.pts); for (const g of f.gates) g.x = X(g.x); }
    for (const k of L.keepOut) shape(k);
    for (const h of L.hills || []) h.x = X(h.x);
    // the beekeeper's way round the apiary shed passes its west side (as in the default
    // garden): mirrored, the old skeps would stand on it, so they step back a little
    const shed = L.props.find((p) => p.kind === 'shed');
    for (const k of L.props) if (k.kind === 'skeps' && shed && k.x < shed.x) k.y += 32;
  }

  // -------------------------------------------------------------- settle
  /** Shared overlap tests used by the settle pass (all in world units). */
  function makeTests(L) {
    const pond = L.water.pond;
    const pathBounds = L.paths.map((p) => G.polyBounds(p.poly));
    const streamBounds = L.water.streams.map((s) => G.polyBounds(s.poly));
    const onPath = (x, y, pad, allowSquare) => {
      for (let i = 0; i < L.paths.length; i++) {
        const p = L.paths[i];
        if (allowSquare && p.disc) continue;
        if (outsideBounds(pathBounds[i], x, y, pad + (p.disc ? p.disc.r : p.width / 2))) continue;
        if (pathClearance(p, x, y) < pad) return true;
      }
      return false;
    };
    const inWater = (x, y, pad) => {
      if (inPond(pond, x, y, pad)) return true;
      for (let i = 0; i < L.water.streams.length; i++) {
        const s = L.water.streams[i];
        if (outsideBounds(streamBounds[i], x, y, pad + s.width / 2)) continue;
        if (G.distToPolyline(x, y, s.poly) < s.width / 2 + pad) return true;
      }
      return false;
    };
    const inBed = (x, y, pad) => L.beds.some((b) => nearShape(b.shape, x, y, pad));
    const inHouse = (x, y, pad) => L.houses.some((h) => x > h.x - h.w / 2 - pad && x < h.x + h.w / 2 + pad && y > h.y - h.depth - pad && y < h.y + pad);
    const inClearing = (x, y, pad) => Math.hypot(x - L.hive.x, y - L.hive.y) < L.hive.clearingR + pad;
    const onBridge = (x, y, pad) => L.bridges.some((b) => Math.hypot(x - b.x, y - b.y) < b.length / 2 + pad);
    const nearFence = (x, y, pad) => L.fences.some((f) => G.distToPolyline(x, y, f.pts) < pad);
    return { onPath, inWater, inBed, inHouse, inClearing, onBridge, nearFence };
  }

  /** Nudge or drop trees and props that overlap things they must not. */
  function settle(L, rng) {
    const T = makeTests(L);
    const W = L.width, H = L.height;
    const solidProps = L.props.filter((p) => p.fixed && PROP_RADIUS[p.kind] > 8);
    const featureProps = L.props.filter((p) => p.fixed && FEATURE_PROPS[p.kind]);

    // fence gates wherever a path crosses a fence
    for (const f of L.fences) {
      for (const p of L.paths) {
        if (p.disc) continue;
        for (let i = 1; i < f.pts.length; i++) {
          for (let k = 1; k < p.poly.length; k++) {
            const hit = segIntersect(f.pts[i - 1], f.pts[i], p.poly[k - 1], p.poly[k]);
            if (hit && !f.gates.some((g) => Math.hypot(g.x - hit.x, g.y - hit.y) < 20)) f.gates.push({ x: hit.x, y: hit.y, w: p.width + 6 });
          }
        }
      }
      for (const g of f.gates) if (!g.w) g.w = 26;
    }

    const treeOk = (t) => {
      const trunk = t.kind === 'bush' ? t.r * 0.6 : Math.max(8, t.r * 0.28);
      if (!t.forest && (t.x < 20 || t.x > W - 20 || t.y < 40 || t.y > H + 20)) return false;
      if (T.onPath(t.x, t.y, trunk + 3)) return false;
      if (T.inWater(t.x, t.y, trunk + 4)) return false;
      if (T.inHouse(t.x, t.y, t.kind === 'bush' ? 8 : 14)) return false;
      if (T.inClearing(t.x, t.y, t.kind === 'bush' ? 6 : t.r * 0.5)) return false;
      if (T.onBridge(t.x, t.y, trunk + 6)) return false;
      if (T.nearFence(t.x, t.y, trunk + 2) && !t.orchard) return false;
      // canopies overhang beds a little, but trunks and bushes stay out of them
      if (T.inBed(t.x, t.y, t.kind === 'bush' ? t.r * 0.7 : t.r * 0.35) && !t.orchard) return false;
      // a crown hides the ground just north of its trunk: keep it off the flower beds
      if (!t.orchard) {
        const top = t.kind === 'bush' ? t.r * 1.2 : t.kind === 'pine' ? t.r * 2.2 : t.r * 1.9;
        for (let k = 0; k < 5; k++) {
          const px = t.x + (k - 2) * t.r * 0.35, py = t.y - t.r * 0.5 - (k % 2) * (top - t.r * 0.5) * 0.7;
          if (L.beds.some((b) => b.soil && G.shapeContains(b.shape, px, py))) return false;
        }
      }
      // the ground in front of a tree (south) is hidden by its own canopy: keep it off houses
      for (const h of L.houses) if (Math.abs(t.x - h.x) < h.w / 2 + t.r * 0.7 && t.y > h.y - h.depth - 4 && t.y - t.r * 2.2 < h.y && t.y < h.y + t.r * 0.5) return false;
      for (const p of solidProps) if (Math.hypot(t.x - p.x, t.y - p.y) < PROP_RADIUS[p.kind] + trunk + (p.kind === 'windmill' ? t.r : 6)) return false;
      // a crown standing in front of (south of) a village feature would hide it
      for (const p of featureProps) {
        const px = p.x2 !== undefined ? (p.x + p.x2) / 2 : p.x, half = p.x2 !== undefined ? Math.abs(p.x2 - p.x) / 2 : PROP_RADIUS[p.kind];
        if (Math.abs(t.x - px) < half + t.r * (t.kind === 'bush' ? 1.1 : 0.85) && t.y > p.y - 4 && t.y - t.r * 2.2 < p.y) return false;
      }
      return true;
    };
    const kept = [];
    const crowded = (t) => kept.some((o) => {
      const d = Math.hypot(o.x - t.x, o.y - t.y);
      const k = t.forest && o.forest ? 0.42 : t.kind === 'bush' || o.kind === 'bush' ? 0.55 : 0.6;
      return d < (o.r + t.r) * k;
    });
    for (const t of L.trees) {
      const ox = t.x, oy = t.y;
      let ok = treeOk(t) && !crowded(t);
      for (let i = 0; !ok && i < SETTLE_TRIES && !t.orchard; i++) {
        const spread = (t.forest ? 0.6 : 0.35) * t.r * (1 + i * 0.25);
        t.x = ox + (rng() * 2 - 1) * spread; t.y = oy + (rng() * 2 - 1) * spread * 0.6;
        ok = treeOk(t) && !crowded(t);
      }
      if (ok) kept.push(t);
    }
    L.trees = kept;

    const propOk = (p) => {
      const r = PROP_RADIUS[p.kind] || 8;
      if (WATER_PROPS[p.kind]) return true;
      if (p.x < 16 || p.x > W - 16 || p.y < 40 || p.y > H - 16) return false;
      if (T.onPath(p.x, p.y, r + (p.kind === 'lamp' ? 5 : 3), !!SQUARE_PROPS[p.kind])) return false;
      if (T.inWater(p.x, p.y, r + 3)) return false;
      if (T.inHouse(p.x, p.y, r + 2)) return false;
      if (T.onBridge(p.x, p.y, r + 4)) return false;
      if (p.kind !== 'scarecrow' && T.inBed(p.x, p.y, r + 2)) return false;
      if (p.kind !== 'bench' && T.inClearing(p.x, p.y, r)) return false;
      if (p.kind === 'washline' && (T.onPath(p.x2, p.y2, 6) || T.inBed(p.x2, p.y2, 4))) return false;
      for (const t of L.trees) if (t.kind !== 'bush' && Math.hypot(t.x - p.x, t.y - p.y) < r + t.r * 0.3) return false;
      return true;
    };
    const placed = [];
    const overlapsProp = (p) => placed.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < ((PROP_RADIUS[o.kind] || 8) + (PROP_RADIUS[p.kind] || 8)) * 0.9);
    for (const p of L.props) {
      if (p.fixed) { placed.push(p); continue; }
      const ox = p.x, oy = p.y;
      let ok = propOk(p) && !overlapsProp(p);
      for (let i = 0; !ok && i < SETTLE_TRIES; i++) {
        const spread = 8 + i * 5;
        p.x = ox + (rng() * 2 - 1) * spread; p.y = oy + (rng() * 2 - 1) * spread;
        ok = propOk(p) && !overlapsProp(p);
      }
      if (ok) placed.push(p);
    }
    L.props = placed;
    for (const p of L.props) delete p.fixed;
  }

  BH.Layout = { generate, SPECIES_IDS, DEFAULT_SEED, pondWobble, inPond };
})();
