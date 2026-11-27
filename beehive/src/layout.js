/* Bloomhollow Apiary — layout.js
 * ---------------------------------------------------------------------------
 * Pure data: the composition of the world. BH.Layout.generate(seed) returns
 * the layout object described in docs/ARCHITECTURE.md. The macro composition
 * is hand-designed (so the garden always reads well); the seed only adds
 * small organic jitter. Every other module reads BH.layout and never writes it.
 *
 * Map (world units, 2400 × 1500, north is up):
 *   NW  village around a square with a well, windmill on the hill to the east
 *   N   wildflower strip under the forest edge, sunflower patch to the NE
 *   C   the apiary clearing with the hive, ringed by four flower beds
 *   E   lavender field, then the road east past the orchard
 *   SW  pond fed by a stream, willow trees, a loop path with bridges
 *   S   poppy field and clover lawn; SE the big wildflower meadow
 */
(function () {
  'use strict';
  const BH = window.BH;
  const G = BH.geom;

  /** Species ids every module agrees on (Flowers defines their properties). */
  const SPECIES_IDS = ['lavender', 'sunflower', 'poppy', 'daisy', 'cornflower', 'clover', 'foxglove',
    'rose', 'tulip', 'marigold', 'borage', 'salvia', 'primrose'];

  function segIntersect(a, b, c, d) {
    const r1 = b[0] - a[0], r2 = b[1] - a[1], s1 = d[0] - c[0], s2 = d[1] - c[1];
    const den = r1 * s2 - r2 * s1;
    if (Math.abs(den) < 1e-9) return null;
    const t = ((c[0] - a[0]) * s2 - (c[1] - a[1]) * s1) / den;
    const u = ((c[0] - a[0]) * r2 - (c[1] - a[1]) * r1) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) return null;
    return { x: a[0] + r1 * t, y: a[1] + r2 * t, angle: Math.atan2(r2, r1) };
  }

  function generate(seed) {
    const rng = BH.makeRng((seed ^ 0xa5a5a5a5) >>> 0);
    const j = (v, amt) => v + (rng() * 2 - 1) * amt; // jitter helper
    const W = BH.WORLD_W, H = BH.WORLD_H;

    // ------------------------------------------------------------ apiary
    const hive = { x: 1260, y: 790, clearingR: 122 };
    hive.entrance = { x: hive.x, y: hive.y + 6, z: 9 };

    // ------------------------------------------------------------ village
    const village = { x: 60, y: 60, w: 860, h: 560, square: { x: 430, y: 330, r: 82 } };
    const houses = [
      { id: 'h1', kind: 'cottage', x: 215, y: 255, w: 140, depth: 70, h: 46, roof: 'terracotta', wall: '#f3e6c9', chimney: true },
      { id: 'h2', kind: 'cottage', x: 425, y: 190, w: 122, depth: 60, h: 40, roof: 'thatch', wall: '#f7f1e3', chimney: false },
      { id: 'h3', kind: 'bakery', x: 645, y: 232, w: 170, depth: 80, h: 52, roof: 'slate', wall: '#efe0c2', chimney: true },
      { id: 'h4', kind: 'cottage', x: 190, y: 478, w: 130, depth: 66, h: 42, roof: 'thatch', wall: '#f5ead2', chimney: true },
      { id: 'h5', kind: 'cottage', x: 772, y: 425, w: 140, depth: 70, h: 46, roof: 'terracotta', wall: '#f7f1e3', chimney: true },
      { id: 'barn', kind: 'barn', x: 1105, y: 300, w: 130, depth: 80, h: 54, roof: 'slate', wall: '#b7643f', chimney: false },
    ];

    // -------------------------------------------------------------- paths
    const ring = [];
    const pond = { x: 560, y: 1122, rx: 200, ry: 112 };
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ring.push([pond.x + Math.cos(a) * j(262, 8), pond.y + Math.sin(a) * j(168, 6)]);
    }
    const paths = [
      { id: 'main', kind: 'dirt', width: 34, pts: [[430, 330], [545, 425], [700, 560], [862, 650], [1010, 722], [1142, 772]] },
      { id: 'east', kind: 'dirt', width: 30, pts: [[1380, 792], [1560, 800], [1760, 762], [1950, 702], [2150, 690], [2410, 662]] },
      { id: 'north', kind: 'dirt', width: 26, pts: [[1260, 670], [1250, 560], [1310, 462], [1460, 412], [1700, 420], [1905, 462]] },
      { id: 'south', kind: 'dirt', width: 26, pts: [[1260, 912], [1292, 1022], [1382, 1142], [1522, 1252], [1642, 1382], [1702, 1510]] },
      { id: 'pondspur', kind: 'dirt', width: 24, pts: [[862, 650], [800, 780], [735, 900], [660, 958]] },
      { id: 'pondloop', kind: 'grass', width: 22, closed: true, pts: ring },
      { id: 'west', kind: 'dirt', width: 28, pts: [[430, 330], [300, 352], [150, 380], [-10, 398]] },
      { id: 'mill', kind: 'grass', width: 18, pts: [[862, 650], [930, 470], [1005, 250]] },
      { id: 'square', kind: 'stone', width: 0, disc: { x: 430, y: 330, r: 82 }, pts: [[430, 330], [430, 330]] },
    ];
    for (const p of paths) p.poly = p.disc ? [[p.disc.x, p.disc.y], [p.disc.x + 0.01, p.disc.y]] : G.catmullRom(p.pts, 12, !!p.closed);
    for (const p of paths) if (p.closed) p.poly.push(p.poly[0].slice());

    // -------------------------------------------------------------- water
    const streamIn = { width: 26, pts: [[-20, 900], [140, 955], [285, 1030], [372, 1092]] };
    const streamOut = { width: 24, pts: [[600, 1232], [640, 1330], [705, 1420], [728, 1520]] };
    streamIn.poly = G.catmullRom(streamIn.pts, 12);
    streamOut.poly = G.catmullRom(streamOut.pts, 12);
    const water = { pond, streams: [streamIn, streamOut], lilies: [] };
    for (let i = 0; i < 11; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 0.8;
      water.lilies.push({ x: pond.x + Math.cos(a) * pond.rx * r, y: pond.y + Math.sin(a) * pond.ry * r, r: j(9, 3), rot: rng() * Math.PI * 2, flower: rng() < 0.4 });
    }

    // bridges where a path crosses a stream
    const bridges = [];
    for (const p of paths) {
      if (p.disc) continue;
      for (const s of water.streams) {
        for (let i = 1; i < p.poly.length; i++) {
          for (let k = 1; k < s.poly.length; k++) {
            const hit = segIntersect(p.poly[i - 1], p.poly[i], s.poly[k - 1], s.poly[k]);
            if (hit && !bridges.some((b) => Math.hypot(b.x - hit.x, b.y - hit.y) < 40)) {
              bridges.push({ x: hit.x, y: hit.y, angle: hit.angle, length: s.width + 26, width: p.width + 8, path: p.id });
            }
          }
        }
      }
    }

    // --------------------------------------------------------------- beds
    const beds = [
      { id: 'hive_nw', name: 'Lavender bed', shape: { type: 'ellipse', x: 1120, y: 668, rx: 104, ry: 47 }, species: { lavender: 3, salvia: 1 }, density: 1.25, style: 'cluster', soil: true },
      { id: 'hive_ne', name: 'Borage bed', shape: { type: 'ellipse', x: 1400, y: 668, rx: 104, ry: 47 }, species: { borage: 2, cornflower: 1, salvia: 1 }, density: 1.25, style: 'cluster', soil: true },
      { id: 'hive_sw', name: 'Marigold bed', shape: { type: 'ellipse', x: 1116, y: 914, rx: 100, ry: 45 }, species: { marigold: 2, tulip: 1, daisy: 1 }, density: 1.2, style: 'cluster', soil: true },
      { id: 'hive_se', name: 'Rose & foxglove bed', shape: { type: 'ellipse', x: 1404, y: 914, rx: 100, ry: 45 }, species: { rose: 2, foxglove: 1 }, density: 1.1, style: 'cluster', soil: true },
      { id: 'lavender_field', name: 'Lavender field', shape: { type: 'rect', x: 1522, y: 520, w: 300, h: 160 }, species: { lavender: 1 }, density: 1.0, style: 'rows', soil: true },
      { id: 'sunflowers', name: 'Sunflower patch', shape: { type: 'ellipse', x: 1700, y: 252, rx: 180, ry: 88 }, species: { sunflower: 5, marigold: 1 }, density: 0.7, style: 'cluster', soil: true },
      { id: 'meadow', name: 'Wildflower meadow', shape: { type: 'poly', pts: [[1622, 1112], [1950, 1062], [2390, 1084], [2390, 1490], [1762, 1490], [1702, 1332]] }, species: { daisy: 3, poppy: 2, cornflower: 2, clover: 3, primrose: 1, salvia: 1 }, density: 0.42, style: 'drift', soil: false },
      { id: 'poppies', name: 'Poppy field', shape: { type: 'ellipse', x: 1000, y: 1200, rx: 168, ry: 94 }, species: { poppy: 4, cornflower: 1, daisy: 1 }, density: 0.7, style: 'drift', soil: false },
      { id: 'clover_lawn', name: 'Clover lawn', shape: { type: 'ellipse', x: 950, y: 1012, rx: 98, ry: 50 }, species: { clover: 1 }, density: 0.9, style: 'scatter', soil: false },
      { id: 'west_meadow', name: 'West meadow', shape: { type: 'ellipse', x: 200, y: 760, rx: 160, ry: 98 }, species: { daisy: 2, clover: 2, poppy: 1, cornflower: 1 }, density: 0.5, style: 'drift', soil: false },
      { id: 'forest_edge', name: 'Woodland edge', shape: { type: 'rect', x: 1060, y: 40, w: 440, h: 70 }, species: { foxglove: 2, primrose: 2, daisy: 1 }, density: 0.55, style: 'drift', soil: false },
      { id: 'ne_meadow', name: 'Hilltop meadow', shape: { type: 'ellipse', x: 2160, y: 360, rx: 180, ry: 120 }, species: { cornflower: 2, poppy: 1, primrose: 2, daisy: 1 }, density: 0.45, style: 'drift', soil: false },
      { id: 'orchard_floor', name: 'Orchard clover', shape: { type: 'rect', x: 1965, y: 770, w: 420, h: 250 }, species: { clover: 3, daisy: 1 }, density: 0.32, style: 'scatter', soil: false },
    ];
    // cottage gardens: a bed either side of each front door
    for (const h of houses) {
      if (h.kind === 'barn') continue;
      const bw = h.w / 2 - 24;
      const sp = h.kind === 'bakery' ? { marigold: 2, salvia: 1 } : { rose: 2, tulip: 2, marigold: 1, salvia: 1 };
      beds.push({ id: h.id + '_gl', name: 'Cottage garden', shape: { type: 'rect', x: h.x - h.w / 2 + 4, y: h.y + 8, w: bw, h: 20 }, species: sp, density: 1.4, style: 'border', soil: true, house: h.id });
      beds.push({ id: h.id + '_gr', name: 'Cottage garden', shape: { type: 'rect', x: h.x + 20, y: h.y + 8, w: bw, h: 20 }, species: sp, density: 1.4, style: 'border', soil: true, house: h.id });
    }

    // -------------------------------------------------------------- trees
    const trees = [];
    let tid = 0;
    const tree = (x, y, r, kind, extra) => trees.push(Object.assign({ id: 't' + tid++, x: j(x, 6), y: j(y, 6), r: j(r, r * 0.08), kind, seed: Math.floor(rng() * 1e9) }, extra || {}));
    // forest edge along the top
    for (let x = 1520; x < 2440; x += 78) tree(x, j(62, 20), 64, rng() < 0.4 ? 'pine' : 'oak');
    for (let x = -10; x < 340; x += 85) tree(x, j(48, 16), 58, rng() < 0.5 ? 'pine' : 'oak');
    // right edge
    for (let y = 150; y < 640; y += 92) tree(j(2400, 20), y, 60, rng() < 0.5 ? 'pine' : 'oak');
    // bottom edge clusters
    for (let x = -10; x < 460; x += 82) tree(x, j(1470, 16), 62, rng() < 0.3 ? 'pine' : 'oak');
    for (let x = 880; x < 1460; x += 96) tree(x, j(1500, 12), 58, 'oak');
    // feature trees
    tree(1000, 432, 84, 'oak');
    tree(1690, 992, 70, 'oak');
    tree(318, 1000, 70, 'willow');
    tree(810, 1036, 58, 'willow');
    tree(236, 1232, 62, 'oak');
    tree(90, 170, 40, 'birch');
    tree(560, 92, 42, 'birch');
    tree(882, 330, 40, 'birch');
    tree(36, 600, 52, 'oak');
    tree(1530, 1460, 56, 'pine');
    // orchard grid (fruit trees in blossom)
    for (let gx = 0; gx < 4; gx++) for (let gy = 0; gy < 3; gy++) tree(2020 + gx * 110, 815 + gy * 92, 36, 'fruit', { blossom: true });
    // shrubs
    const bushes = [[150, 300], [300, 520], [560, 520], [700, 330], [1180, 860], [1340, 712], [1495, 480], [1870, 610], [1460, 1010], [880, 900], [1160, 1080], [110, 1090], [1840, 1000], [990, 560]];
    for (const b of bushes) tree(b[0], b[1], 20, 'bush');

    // -------------------------------------------------------------- props
    const props = [];
    let pid = 0;
    const prop = (kind, x, y, extra) => props.push(Object.assign({ id: 'p' + pid++, kind, x, y }, extra || {}));
    prop('well', 430, 336);
    prop('windmill', 1010, 180, { r: 70 });
    prop('signpost', 880, 628);
    prop('bench', 1352, 846, { angle: 0 });
    prop('bench', 520, 1262, { angle: 0.1 });
    prop('shed', 1548, 902, { w: 72, depth: 50, h: 44 });
    prop('cart', 760, 292);
    prop('barrel', 742, 248); prop('barrel', 760, 252); prop('crates', 548, 250);
    prop('hay', 1080, 222); prop('hay', 1112, 214);
    for (let i = 0; i < 12; i++) {
      const p = { x: 60 + rng() * (W - 120), y: 120 + rng() * (H - 200) };
      prop('rock', p.x, p.y, { r: j(8, 3) });
    }
    // lamps along the main & east paths, alternating sides
    const lampPaths = ['main', 'east', 'south'];
    for (const pid2 of lampPaths) {
      const p = paths.find((q) => q.id === pid2);
      const L = G.polyLength(p.poly);
      let side = 1;
      for (let d = 90; d < L - 60; d += 230) {
        const a = G.pointAlong(p.poly, d);
        const off = p.width / 2 + 10;
        const x = a.x + Math.cos(a.angle + Math.PI / 2) * off * side;
        const y = a.y + Math.sin(a.angle + Math.PI / 2) * off * side;
        side = -side;
        if (beds.some((b) => G.shapeContains(b.shape, x, y))) continue;
        prop('lamp', x, y);
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * 0.25 + i * Math.PI * 0.5;
      prop('lamp', village.square.x + Math.cos(a) * (village.square.r + 10), village.square.y + Math.sin(a) * (village.square.r + 10));
    }

    // ------------------------------------------------------------- fences
    const fences = [
      { pts: [[78, 566], [380, 590]] },
      { pts: [[1958, 752], [2392, 752]] },
      { pts: [[1958, 752], [1958, 1040]] },
      { pts: [[1958, 1040], [2392, 1040]] },
    ];

    // ---------------------------------------------------------- keep-out
    const keepOut = [];
    for (const h of houses) keepOut.push({ type: 'rect', x: h.x - h.w / 2 - 6, y: h.y - h.depth - 6, w: h.w + 12, h: h.depth + 12 });
    keepOut.push({ type: 'ellipse', x: pond.x, y: pond.y, rx: pond.rx + 8, ry: pond.ry + 8 });
    keepOut.push({ type: 'ellipse', x: hive.x, y: hive.y, rx: 56, ry: 40 });

    return {
      width: W, height: H, seed,
      speciesIds: SPECIES_IDS.slice(),
      hive, village, houses, paths, water, bridges, beds, trees, props, fences, keepOut,
    };
  }

  BH.Layout = { generate, SPECIES_IDS };
})();
