/* Bloomhollow Apiary — world.js
 * ---------------------------------------------------------------------------
 * BH.World — everything the garden is built on: the painted ground (grass,
 * hills, paths, cobbles, water, soil beds, the hive clearing, bridges, jetty),
 * trees, cottages, the bakery and barn, the windmill, props and fences; their
 * sun-driven cast shadows, chimney smoke, and the village lights at night.
 *
 * Rendering strategy
 *  - Ground: painted per region into cached tiles at a bucketed resolution
 *    (crisp at every zoom), LRU-evicted under a memory cap, and built lazily
 *    within a per-frame time budget. A missing tile falls back to a coarser
 *    cached tile or to the whole-world overview image, so panning and zooming
 *    never hitch. Water shimmer, ripples and stream flow are drawn per frame
 *    on top of the cached base.
 *  - Objects: every tree/house/prop owns cached sprites per resolution bucket
 *    (same LRU + budget scheme). Per frame each costs one blit plus small
 *    dynamic parts: sway skew, windmill sails, lit windows, smoke, lanterns.
 *  - Shadows: all casters are drawn as opaque shapes into one small offscreen
 *    mask and composited once with the sun's alpha, so overlapping shadows
 *    never double-darken and their edges come out soft from the bilinear
 *    upscale. Masks are cached (the whole world at far zoom, the view plus a
 *    margin nearer) and only repainted when the sun has moved noticeably.
 *  - Composite: while the camera holds still, ground and cast shadows are
 *    composed once into a screen-sized canvas, so a frame costs one unscaled
 *    copy instead of a scaled ground pass plus a full-screen shadow blend.
 */
(function () {
  'use strict';
  const BH = window.BH;
  const M = BH.math, G = BH.geom, C = BH.color, P = BH.palette, TAU = BH.TAU;
  const W = BH.WORLD_W, H = BH.WORLD_H;
  const MB = 1 << 20;
  const now = () => performance.now();

  // =================================================================== tuning
  const OVERVIEW_SCALE = 0.75;      // px per world unit of the whole-world fallback image
  const GROUND_BUDGET_MS = 5;       // ground tile painting allowed per frame
  const GROUND_CACHE_BYTES = 64 * MB;
  const OBJ_BUDGET_MS = 4;          // object sprite painting allowed per frame
  const OBJ_CACHE_BYTES = 64 * MB;
  const TILE_PAD = 2;               // px of identical overlap painted around each tile (hides seams)
  const FIELD_RES = 10;             // world units per px of the smooth grass-colour field
  const MASK_RES = 2;               // world units per px of the surface classification mask
  const CELL = 64;                  // scatter bucket size (world units)
  const SCATTER_FLUSH = 300;        // subpaths per fill when painting scatter layers
  const SHADOW_ALPHA = 0.3;         // darkness of a full-strength cast shadow
  const SHADOW_COLOR = '#203418';
  const MAX_SHADOW_LEN = 1.8;       // cap on shadow offset per unit of height
  const FOOT_SQUASH = 0.62;         // ground ellipses read flattened in the ¾ view (ry / rx)
  const SMOKE_MAX = 260;            // pooled chimney smoke particles
  const RIPPLE_MAX = 40;            // pooled pond ripples (more when it rains)
  const WIND_DEFAULT = { x: 5, y: 1, strength: 0.25, gust: 0 };
  // shadow passes (bit flags): solid shapes, airy shapes, thin lines, windmill sails
  const SP_SOLID = 1, SP_SOFT = 2, SP_LINE = 4, SP_SAIL = 8;

  /** Extra palette entries local to the world painter. */
  const COL = {
    grass: [134, 184, 90], light: [169, 207, 114], dark: [95, 148, 69], deep: [63, 122, 58],
    meadow: [164, 199, 104], worn: [181, 189, 116], lush: [86, 144, 70], forest: [62, 104, 56],
    meadowArt: [156, 197, 101], golden: [190, 198, 104],
    mud: '#9b8a5c', mudDark: '#7f6e47',
    waterShallow: '#86c2c6', water: '#5fa7bd', waterDeep: '#3f82a0',
    pathBody: '#e3cfa0', pathEdge: '#c4a774', pathLight: 'rgba(246,234,204,0.5)',
    soil: '#8a5a3b', wood: '#9c6b3f', woodDark: '#6e4527', woodLight: '#c0905e',
  };

  // ==================================================================== state
  let L = null;                 // BH.layout
  let pondRing = null;          // {water, edge, mud, damp} shoreline polygons
  let field = null;             // smooth grass-colour canvas (FIELD_RES)
  let mask = null;              // {w, h, d} surface classes at MASK_RES (r: hard, g: water, b: soil)
  let overview = null;          // whole-world ground at OVERVIEW_SCALE
  let aoSprite = null, puffSprite = null, glowSprite = null;
  const layers = Object.create(null);
  const objects = [];           // every drawable world object
  const houses = [], lamps = [], casters = [];
  let windmill = null;
  let snapLights = false;
  let quality = 0;              // main's governor level (0 full … 2 minimal)
  const stats = { initMs: 0, tilesBuilt: 0, steps: {}, spriteMs: 0, sprites: 0, tileMs: {}, maskRebuilds: 0, maskMs: 0 };

  // ============================================================ small helpers
  const clamp = M.clamp;
  function mixInto(out, a, b, t) { out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t; return out; }
  const shade = C.shade;
  function envWind() { return (BH.Env && BH.Env.wind) || WIND_DEFAULT; }
  function overlaps(b, x0, y0, x1, y1) { return b.x1 >= x0 && b.x0 <= x1 && b.y1 >= y0 && b.y0 <= y1; }
  function boundsOf(pts, pad) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < pts.length; i++) { const p = pts[i]; if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
  }
  function tracePoly(c, pts, close) {
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    if (close) c.closePath();
  }
  function strokePoly(c, pts) { c.beginPath(); tracePoly(c, pts, false); c.stroke(); }
  function offsetPoly(poly, off) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[Math.max(0, i - 1)], b = poly[Math.min(poly.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      out.push([poly[i][0] - (dy / l) * off, poly[i][1] + (dx / l) * off]);
    }
    return out;
  }
  /** Smooth wobbly closed blob through n noisy points (quadratic midpoints). */
  const BX = new Float32Array(32), BY = new Float32Array(32);
  function blob(c, cx, cy, rx, ry, rng, wob, n) {
    n = Math.min(n || 12, 32);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, k = 1 + (rng() * 2 - 1) * wob;
      BX[i] = cx + Math.cos(a) * rx * k; BY[i] = cy + Math.sin(a) * ry * k;
    }
    c.moveTo((BX[n - 1] + BX[0]) / 2, (BY[n - 1] + BY[0]) / 2);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      c.quadraticCurveTo(BX[i], BY[i], (BX[i] + BX[j]) / 2, (BY[i] + BY[j]) / 2);
    }
    c.closePath();
  }
  /** Radial gradient that is lit from the upper-left (static storybook light). */
  function litGradient(c, x, y, r, light, mid, dark) {
    const g = c.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.05, x, y, r * 1.15);
    g.addColorStop(0, light); g.addColorStop(0.5, mid); g.addColorStop(1, dark);
    return g;
  }
  function softSprite(size, inner, outer) {
    const cv = BH.makeCanvas(size, size), c = cv.getContext('2d');
    const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, inner); g.addColorStop(1, outer);
    c.fillStyle = g; c.fillRect(0, 0, size, size);
    return cv;
  }

  // ============================================================ sprite cache
  /** Byte-capped LRU of rendered canvases. Each entry belongs to an owner
   *  (`owner.sprites: Map<key, sprite>`) so lookups never build strings. */
  class SpriteLRU {
    constructor(cap) { this.cap = cap; this.bytes = 0; this.lru = new Map(); }
    touch(s) { this.lru.delete(s); this.lru.set(s, 1); }
    add(s) {
      this.lru.set(s, 1); this.bytes += s.bytes;
      while (this.bytes > this.cap && this.lru.size > 1) {
        const old = this.lru.keys().next().value;
        if (old === s) break;
        this.lru.delete(old); this.bytes -= old.bytes;
        old.owner.sprites.delete(old.key);
        old.canvas.width = old.canvas.height = 0; // release the pixels promptly
      }
    }
  }
  const groundLRU = new SpriteLRU(GROUND_CACHE_BYTES);
  const objLRU = new SpriteLRU(OBJ_CACHE_BYTES);

  /** Per-frame painting budgets (reset when view.frame changes). */
  const budget = { frame: -1, ground: 0, obj: 0 };
  function budgetFrame() {
    const f = BH.view ? BH.view.frame : 0;
    if (budget.frame !== f) { budget.frame = f; budget.ground = 0; budget.obj = 0; }
  }
  function maxBucket(view) { return view.dpr > 1.2 ? 6 : 4; }
  function objBucket(view) { return Math.min(BH.sprites.bucket(view.scale), maxBucket(view)); }

  /** Paint owner's art (owner.box, owner.paint) into a canvas at b px/unit. */
  function renderSprite(owner, b) {
    const box = owner.box, pad = 2;
    const cw = Math.ceil(box.w * b) + pad * 2, ch = Math.ceil(box.h * b) + pad * 2;
    const canvas = BH.makeCanvas(cw, ch);
    const c = canvas.getContext('2d');
    c.translate(pad, pad); c.scale(b, b); c.translate(box.ox, box.oy);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const t0 = now();
    owner.paint(c, b);
    stats.spriteMs += now() - t0; stats.sprites++;
    const s = { canvas, owner, key: b, bucket: b, bytes: cw * ch * 4, ox: box.ox + pad / b, oy: box.oy + pad / b, w: cw / b, h: ch / b };
    objLRU.add(s);
    owner.sprites.set(b, s);
    return s;
  }
  /** Cached sprite for owner at bucket b; over budget, reuse the nearest cached resolution. */
  function spriteFor(owner, b) {
    let s = owner.sprites.get(b);
    if (s) { objLRU.touch(s); return s; }
    budgetFrame();
    if (budget.obj > OBJ_BUDGET_MS && owner.sprites.size) {
      for (const v of owner.sprites.values()) if (!s || Math.abs(v.bucket - b) < Math.abs(s.bucket - b)) s = v;
      objLRU.touch(s);
      return s;
    }
    const t0 = now();
    s = renderSprite(owner, b);
    budget.obj += now() - t0;
    return s;
  }
  function blit(ctx, s, x, y) { ctx.drawImage(s.canvas, x - s.ox, y - s.oy, s.w, s.h); }

  // =========================================================== ground model
  /** Uniform-grid bucketed point layer: items are (x, y, s, v, r). */
  class Scatter {
    constructor(opts) {
      Object.assign(this, { color: '#000', alpha: 1, stroke: false, lw: 1, minB: 0, maxR: 8 }, opts);
      this.tmp = []; this.cells = null; this.count = 0;
      this.cols = Math.ceil(W / CELL) + 1; this.rows = Math.ceil(H / CELL) + 1;
    }
    add(x, y, s, v, r) {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      this.tmp.push(x, y, s, v || 0, r || 0);
    }
    build() {
      const n = this.tmp.length / 5, cols = this.cols, counts = new Int32Array(cols * this.rows);
      const key = (i) => Math.floor(this.tmp[i * 5 + 1] / CELL) * cols + Math.floor(this.tmp[i * 5] / CELL);
      for (let i = 0; i < n; i++) counts[key(i)]++;
      this.cells = new Array(counts.length);
      const fill = new Int32Array(counts.length);
      for (let k = 0; k < counts.length; k++) this.cells[k] = counts[k] ? new Float32Array(counts[k] * 5) : null;
      for (let i = 0; i < n; i++) {
        const k = key(i), a = this.cells[k], o = fill[k]++ * 5;
        for (let q = 0; q < 5; q++) a[o + q] = this.tmp[i * 5 + q];
      }
      this.count = n; this.tmp = null;
    }
    /** Shape every item near region R into c's path, filling/stroking every
     *  SCATTER_FLUSH items: one huge path of overlapping subpaths rasterises very slowly. */
    trace(c, R, b) {
      let n = 0;
      const m = this.maxR, cols = this.cols;
      const cx0 = Math.max(0, Math.floor((R.x0 - m) / CELL)), cx1 = Math.min(cols - 1, Math.floor((R.x1 + m) / CELL));
      const cy0 = Math.max(0, Math.floor((R.y0 - m) / CELL)), cy1 = Math.min(this.rows - 1, Math.floor((R.y1 + m) / CELL));
      const shape = this.shape;
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          const a = this.cells[cy * cols + cx];
          if (!a) continue;
          for (let i = 0; i < a.length; i += 5) {
            const x = a[i], y = a[i + 1];
            if (x < R.x0 - m || x > R.x1 + m || y < R.y0 - m || y > R.y1 + m) continue;
            shape(c, x, y, a[i + 2], a[i + 3], a[i + 4], b);
            if (++n === SCATTER_FLUSH) { this.paint(c); c.beginPath(); n = 0; }
          }
        }
      }
    }
    paint(c) { if (this.stroke) c.stroke(); else c.fill(); }
    draw(c, R, b) {
      if (!this.count || b < this.minB) return;
      c.globalAlpha = this.alpha;
      if (this.stroke) { c.strokeStyle = this.color; c.lineWidth = this.lw; } else c.fillStyle = this.color;
      c.beginPath();
      this.trace(c, R, b);
      this.paint(c);
      c.globalAlpha = 1;
    }
  }

  // ---- item shapes (append to the current path; never fill themselves)
  function shDot(c, x, y, s) { c.moveTo(x + s, y); c.arc(x, y, s, 0, TAU); }
  function shEllipse(c, x, y, s, v, r) {
    const ry = s * (0.5 + 0.4 * v);
    c.moveTo(x + Math.cos(r) * s, y + Math.sin(r) * s);
    c.ellipse(x, y, s, ry, r, 0, TAU);
  }
  function shStone(c, x, y, s, v, r) { // flatter pebbles / edging stones
    c.moveTo(x + Math.cos(r) * s, y + Math.sin(r) * s);
    c.ellipse(x, y, s, s * (0.55 + 0.25 * v), r, 0, TAU);
  }
  function shStoneHi(c, x, y, s, v, r) {
    const k = s * 0.5;
    c.moveTo(x - s * 0.25 + Math.cos(r) * k, y - s * 0.25 + Math.sin(r) * k);
    c.ellipse(x - s * 0.25, y - s * 0.22, k, k * (0.45 + 0.2 * v), r, 0, TAU);
  }
  function shStroke(c, x, y, s, v, r) { c.moveTo(x, y); c.lineTo(x + Math.cos(r) * s, y + Math.sin(r) * s); }
  function shTuft(c, x, y, s, v) {
    const n = 3 + ((v * 3) | 0), lean = (v - 0.5) * 0.7, half = (n - 1) / 2;
    for (let i = 0; i < n; i++) {
      const a = -1.5708 + lean + (i - half) * 0.34;
      const bx = x + (i - half) * 0.55, ca = Math.cos(a), sa = Math.sin(a);
      c.moveTo(bx, y);
      c.quadraticCurveTo(bx + ca * s * 0.35, y + sa * s * 0.6, bx + ca * s + lean * s * 0.25, y + sa * s);
    }
  }
  function shClover(c, x, y, s, v, r) {
    for (let k = 0; k < 3; k++) {
      const a = r + k * 2.094, px = x + Math.cos(a) * s * 0.55, py = y + Math.sin(a) * s * 0.45;
      c.moveTo(px + s * 0.5, py); c.arc(px, py, s * 0.5, 0, TAU);
    }
  }
  function shReeds(c, x, y, s, v, r, b) {
    const n = 4 + ((v * 5) | 0);
    for (let i = 0; i < n; i++) {
      const h = M.hash(((v * 9973) | 0) + i * 31);
      const bx = x + (h - 0.5) * 5, len = s * (0.6 + 0.5 * M.hash(i * 7 + ((v * 131) | 0)));
      const lean = r + (h - 0.5) * 0.5;
      c.moveTo(bx, y);
      c.quadraticCurveTo(bx + lean * len * 0.2, y - len * 0.55, bx + lean * len * 0.5, y - len);
    }
  }
  function shCattail(c, x, y, s, v, r) {
    const n = 1 + ((v * 3) | 0);
    for (let i = 0; i < n; i++) {
      const bx = x + (i - (n - 1) / 2) * 2.2 + r * s * 0.35, by = y - s * (0.82 + 0.12 * i);
      c.moveTo(bx + 1.1, by); c.ellipse(bx, by, 1.1, 2.6, r * 0.4, 0, TAU);
    }
  }
  function shPetal(c, x, y, s, v, r) { c.moveTo(x + s, y); c.ellipse(x, y, s, s * 0.6, r, 0, TAU); }
  /** Low leafy rosette (bed groundcover): three leaves around the point, foreshortened;
   *  a single soft blob when too small on screen for leaves to show. */
  function shLeafy(c, x, y, s, v, r, b) {
    if (b < 1.4) { c.moveTo(x + s * 0.8, y); c.ellipse(x, y, s * 0.8, s * 0.55, 0, 0, TAU); return; }
    const n = b < 2.5 ? 2 : 3;
    for (let k = 0; k < n; k++) {
      const a = r + k * (TAU / n) + (v - 0.5) * 0.6, ca = Math.cos(a), sa = Math.sin(a);
      const lx = x + ca * s * 0.42, ly = y + sa * s * 0.3;
      c.moveTo(lx + ca * s * 0.5, ly + sa * s * 0.5 * 0.7);
      c.ellipse(lx, ly, s * 0.5, s * 0.3, Math.atan2(sa * 0.7, ca), 0, TAU);
    }
  }
  /** Long meadow grass: a few tall, curving blades leaning together. */
  function tallBlade(i, n, x, y, s, v, out) {
    const lean = (v - 0.5) * 1.1, half = (n - 1) / 2;
    const a = -1.5708 + lean * 0.8 + (i - half) * 0.22, len = s * (0.72 + 0.28 * M.hash(i * 13 + ((v * 997) | 0)));
    out.bx = x + (i - half) * 0.8; out.tx = out.bx + Math.cos(a) * len + lean * len * 0.3; out.ty = y + Math.sin(a) * len;
    out.cx = out.bx + Math.cos(a) * len * 0.2; out.cy = y + Math.sin(a) * len * 0.6;
    return out;
  }
  const BLADE = { bx: 0, tx: 0, ty: 0, cx: 0, cy: 0 };
  function shTallGrass(c, x, y, s, v, r, b) {
    const n = b < 1.4 ? 2 + ((v * 2) | 0) : 3 + ((v * 3) | 0);
    for (let i = 0; i < n; i++) { const q = tallBlade(i, n, x, y, s, v, BLADE); c.moveTo(q.bx, y); c.quadraticCurveTo(q.cx, q.cy, q.tx, q.ty); }
  }
  /** Seed heads on every other blade of a shTallGrass tuft with the same (x, y, s, v). */
  function shSeeds(c, x, y, s, v) {
    const n = 3 + ((v * 3) | 0);
    for (let i = 0; i < n; i += 2) {
      const q = tallBlade(i, n, x, y, s, v, BLADE), a = Math.atan2(q.ty - q.cy, q.tx - q.cx);
      c.moveTo(q.tx + Math.cos(a) * 1.3, q.ty + Math.sin(a) * 1.3); c.ellipse(q.tx, q.ty, 1.3, 0.45, a, 0, TAU);
    }
  }

  function makeLayers() {
    const def = (name, opts) => (layers[name] = new Scatter(opts));
    // painterly grass patches and brushwork
    def('dabDark', { color: '#4f8a3f', alpha: 0.09, shape: shEllipse, maxR: 40 });
    def('dabLight', { color: '#b3d67a', alpha: 0.1, shape: shEllipse, maxR: 40 });
    def('dabWarm', { color: '#c2cd6c', alpha: 0.08, shape: shEllipse, maxR: 40 });
    def('dabCool', { color: '#5a9a6e', alpha: 0.08, shape: shEllipse, maxR: 40 });
    def('brushLight', { color: '#bfe08a', alpha: 0.22, stroke: true, lw: 0.8, shape: shStroke, minB: 0.9, maxR: 8 });
    def('brushDark', { color: '#3f7434', alpha: 0.2, stroke: true, lw: 0.8, shape: shStroke, minB: 0.9, maxR: 8 });
    def('litter1', { color: '#6d7a38', alpha: 0.55, shape: shPetal, minB: 0.7, maxR: 3 });
    def('litter2', { color: '#8d6b3c', alpha: 0.45, shape: shPetal, minB: 0.7, maxR: 3 });
    def('litter3', { color: '#3e6431', alpha: 0.5, shape: shPetal, minB: 0.7, maxR: 3 });
    // surfaces
    def('pathDabDark', { color: '#bf9f6c', alpha: 0.32, shape: shEllipse, maxR: 10 });
    def('pathDabLight', { color: '#f4e6c2', alpha: 0.4, shape: shEllipse, maxR: 10 });
    def('pathPebble', { color: '#b8a888', alpha: 0.9, shape: shStone, minB: 0.9, maxR: 3 });
    def('mulchDark', { color: '#583724', alpha: 0.75, shape: shPetal, minB: 0.95, maxR: 3 });
    def('mulchLight', { color: '#9b6c49', alpha: 0.7, shape: shPetal, minB: 0.95, maxR: 3 });
    def('mulchFleck', { color: '#c49a68', alpha: 0.6, shape: shDot, minB: 1.4, maxR: 2 });
    def('gravelLight', { color: '#efe7d6', alpha: 0.9, shape: shDot, minB: 0.8, maxR: 2 });
    def('gravelDark', { color: '#a39374', alpha: 0.8, shape: shDot, minB: 0.8, maxR: 2 });
    def('edgeShadow', { color: '#4a3f2c', alpha: 0.35, shape: shStone, maxR: 5 });
    def('edgeStone', { color: '#bdb3a0', shape: shStone, maxR: 5 });
    def('edgeStone2', { color: '#a19784', shape: shStone, maxR: 5 });
    def('edgeHi', { color: '#f1ead9', alpha: 0.75, shape: shStoneHi, minB: 1.2, maxR: 5 });
    def('cobbleShade', { color: '#6f644f', alpha: 0.5, shape: shStone, maxR: 6 });
    def('cobble1', { color: '#d6ccb6', shape: shStone, maxR: 6 });
    def('cobble2', { color: '#c4b89f', shape: shStone, maxR: 6 });
    def('cobble3', { color: '#b3a68d', shape: shStone, maxR: 6 });
    def('cobble4', { color: '#e0d8c6', shape: shStone, maxR: 6 });
    def('cobbleHi', { color: '#fbf6ea', alpha: 0.3, shape: shStoneHi, minB: 1.2, maxR: 6 });
    def('stepShade', { color: '#3f5a2c', alpha: 0.35, shape: shStone, maxR: 10 });
    def('stepStone', { color: '#cfc6b2', shape: shStone, maxR: 10 });
    def('stepHi', { color: '#f3eee2', alpha: 0.7, shape: shStoneHi, maxR: 10 });
    def('shorePebble', { color: '#b9ad92', alpha: 0.9, shape: shStone, minB: 0.7, maxR: 4 });
    def('shorePebble2', { color: '#857a62', alpha: 0.8, shape: shStone, minB: 0.7, maxR: 4 });
    def('reedDark', { color: '#4e6b2c', alpha: 0.95, stroke: true, lw: 1.1, shape: shReeds, maxR: 22 });
    def('reedLight', { color: '#86a548', alpha: 0.95, stroke: true, lw: 0.9, shape: shReeds, maxR: 22 });
    def('cattail', { color: '#6a472a', shape: shCattail, maxR: 22 });
    // grass detail (drawn last)
    def('clover', { color: '#5c9a50', alpha: 0.85, shape: shClover, minB: 0.9, maxR: 4 });
    def('cloverHi', { color: '#86bf68', alpha: 0.7, shape: shDot, minB: 1.6, maxR: 3 });
    def('speckWhite', { color: '#fbfbf3', shape: shDot, minB: 0.6, maxR: 3 });
    def('speckYellow', { color: '#f4d548', shape: shDot, minB: 0.6, maxR: 3 });
    def('speckPink', { color: '#f1b4cd', shape: shDot, minB: 0.6, maxR: 3 });
    def('speckBlue', { color: '#93b5ee', shape: shDot, minB: 0.6, maxR: 3 });
    def('speckViolet', { color: '#b79ae0', shape: shDot, minB: 0.6, maxR: 3 });
    def('daisyEye', { color: '#f2c230', shape: shDot, minB: 2, maxR: 3 });
    def('pebbleDark', { color: '#8f866f', alpha: 0.85, shape: shStone, minB: 0.9, maxR: 3 });
    def('pebbleLight', { color: '#d8d0bd', alpha: 0.95, shape: shStone, minB: 0.9, maxR: 3 });
    def('pebbleHi', { color: '#ffffff', alpha: 0.5, shape: shStoneHi, minB: 2.2, maxR: 3 });
    def('tuftDark', { color: '#467f39', alpha: 0.75, stroke: true, lw: 0.75, shape: shTuft, minB: 0.9, maxR: 8 });
    def('tuftLight', { color: '#a8d270', alpha: 0.8, stroke: true, lw: 0.65, shape: shTuft, minB: 0.9, maxR: 8 });
    def('petalPink', { color: '#f6c9da', shape: shPetal, minB: 0.7, maxR: 3 });
    def('petalWhite', { color: '#fff5f7', shape: shPetal, minB: 0.7, maxR: 3 });
    // low leafy groundcover between the plants of the soil beds (lit from the upper-left)
    def('coverShade', { color: '#3b6530', alpha: 0.4, shape: shEllipse, maxR: 6 });
    def('coverA', { color: '#55893f', shape: shLeafy, maxR: 6 });
    def('coverB', { color: '#6b9d48', shape: shLeafy, maxR: 6 });
    def('coverHi', { color: '#9ccb6a', alpha: 0.6, shape: shStoneHi, minB: 0.9, maxR: 6 });
    // long grass in the meadows and wild corners
    def('tallDark', { color: '#5b8c3c', alpha: 0.75, stroke: true, lw: 0.7, shape: shTallGrass, minB: 0.9, maxR: 14 });
    def('tallLight', { color: '#b7d67e', alpha: 0.85, stroke: true, lw: 0.6, shape: shTallGrass, minB: 0.9, maxR: 14 });
    def('seedHead', { color: '#ddd08f', alpha: 0.9, shape: shSeeds, minB: 1.4, maxR: 14 });
  }
  const GROUND_BASE = ['dabCool', 'dabDark', 'dabWarm', 'dabLight', 'litter1', 'litter2', 'litter3', 'brushLight', 'brushDark'];
  const GROUND_DETAIL = ['clover', 'cloverHi', 'speckWhite', 'speckYellow', 'speckPink', 'speckBlue', 'speckViolet', 'daisyEye',
    'pebbleDark', 'pebbleLight', 'pebbleHi', 'tuftDark', 'tuftLight', 'tallDark', 'tallLight', 'seedHead', 'petalPink', 'petalWhite'];

  // ---------------------------------------------------------------- pond
  function pondOutline(d, n) {
    const pd = L.water.pond, out = [];
    const wob = BH.Layout && BH.Layout.pondWobble;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const k = wob && pd.wobble ? wob(pd, a) : 1;
      out.push([pd.x + Math.cos(a) * (pd.rx * k + d), pd.y + Math.sin(a) * (pd.ry * k + d)]);
    }
    return out;
  }
  function inPond(x, y, pad) {
    const pd = L.water.pond;
    if (BH.Layout && BH.Layout.inPond && pd.wobble) return BH.Layout.inPond(pd, x, y, pad);
    const dx = (x - pd.x) / (pd.rx + pad), dy = (y - pd.y) / (pd.ry + pad);
    return dx * dx + dy * dy <= 1;
  }

  // ---------------------------------------------------------- surface mask
  function buildMask() {
    const mw = Math.ceil(W / MASK_RES), mh = Math.ceil(H / MASK_RES);
    const cv = BH.makeCanvas(mw, mh), c = cv.getContext('2d', { willReadFrequently: true });
    c.scale(1 / MASK_RES, 1 / MASK_RES);
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round'; c.lineJoin = 'round';
    // R: hard surfaces (paths, square, bridges, buildings, hive pad)
    c.strokeStyle = c.fillStyle = '#ff0000';
    for (const p of L.paths) {
      if (p.disc) { c.beginPath(); c.arc(p.disc.x, p.disc.y, p.disc.r + 4, 0, TAU); c.fill(); continue; }
      c.lineWidth = p.width + (p.kind === 'grass' ? 0 : 4); strokePoly(c, p.poly);
    }
    for (const h of L.houses) c.fillRect(h.x - h.w / 2 - 2, h.y - h.depth - 2, h.w + 4, h.depth + 6);
    c.beginPath(); c.ellipse(L.hive.x, L.hive.y - 2, 60, 38, 0, 0, TAU); c.fill();
    // G: water and its muddy shore
    c.strokeStyle = c.fillStyle = '#00ff00';
    c.beginPath(); tracePoly(c, pondRing.mud, true); c.fill();
    for (const s of L.water.streams) { c.lineWidth = s.width + 14; strokePoly(c, s.poly); }
    // B: soil beds
    c.strokeStyle = c.fillStyle = '#0000ff';
    for (const b of L.beds) if (b.soil) { G.traceShape(c, b.shape); c.fill(); c.lineWidth = 8; c.stroke(); }
    mask = { w: mw, h: mh, d: c.getImageData(0, 0, mw, mh).data };
  }
  /** Non-zero when (x, y) is not plain grass. */
  function maskAt(x, y) {
    const ix = (x / MASK_RES) | 0, iy = (y / MASK_RES) | 0;
    if (ix < 0 || iy < 0 || ix >= mask.w || iy >= mask.h) return 255;
    const i = (iy * mask.w + ix) * 4, d = mask.d;
    return d[i] | d[i + 1] | d[i + 2];
  }

  // ---------------------------------------------------------- colour field
  /** Low-res grass colour: noise patches, hills, worn ground near paths,
   *  lush banks, warm meadows and a darker forest floor toward the edges. */
  function buildField() {
    const fw = Math.ceil(W / FIELD_RES) + 1, fh = Math.ceil(H / FIELD_RES) + 1;
    // blurred proximity masks at field resolution: r = paths, g = water, b = meadows
    // masks are painted onto opaque black: getImageData un-premultiplies, so
    // blurred shapes on a transparent canvas would read back hard-edged
    const pm = BH.makeCanvas(fw, fh), pc = pm.getContext('2d');
    pc.fillStyle = '#000'; pc.fillRect(0, 0, fw, fh);
    pc.scale(1 / FIELD_RES, 1 / FIELD_RES);
    pc.globalCompositeOperation = 'lighter';
    pc.lineCap = pc.lineJoin = 'round';
    pc.strokeStyle = pc.fillStyle = '#ff0000';
    for (const p of L.paths) {
      if (p.disc) { pc.beginPath(); pc.arc(p.disc.x, p.disc.y, p.disc.r + 16, 0, TAU); pc.fill(); continue; }
      pc.lineWidth = p.width + 26; strokePoly(pc, p.poly);
    }
    pc.strokeStyle = pc.fillStyle = '#00ff00';
    pc.beginPath(); tracePoly(pc, pondRing.damp, true); pc.fill();
    pc.lineWidth = 60; pc.stroke();
    for (const s of L.water.streams) { pc.lineWidth = s.width + 50; strokePoly(pc, s.poly); }
    for (const b of L.beds) if (!b.soil) { pc.fillStyle = b.style === 'drift' ? '#0000ff' : '#00008c'; G.traceShape(pc, b.shape); pc.fill(); }
    const prox = blurredPixels(pm, 2.5);
    // forest floor: darker and cooler under the woods that frame the map
    const fm = BH.makeCanvas(fw, fh), fc = fm.getContext('2d');
    fc.fillStyle = '#000'; fc.fillRect(0, 0, fw, fh);
    fc.scale(1 / FIELD_RES, 1 / FIELD_RES);
    fc.fillStyle = 'rgba(255,255,255,0.4)';
    fc.beginPath();
    for (const t of L.trees) { if (!t.forest || t.kind === 'bush') continue; fc.moveTo(t.x + t.r, t.y - t.r * 0.3); fc.arc(t.x, t.y - t.r * 0.3, t.r, 0, TAU); }
    fc.fill();
    const fden = blurredPixels(fm, 3);

    field = BH.makeCanvas(fw, fh);
    const fctx = field.getContext('2d');
    const img = fctx.createImageData(fw, fh), d = img.data;
    const N = BH.noise, c = [0, 0, 0], mt = [0, 0, 0];
    const hills = L.hills || [];
    for (let iy = 0; iy < fh; iy++) {
      for (let ix = 0; ix < fw; ix++) {
        const x = (ix + 0.5) * FIELD_RES, y = (iy + 0.5) * FIELD_RES, i = (iy * fw + ix) * 4;
        const n1 = N.fbm(x * 0.0021, y * 0.0021, 3), n2 = N(x * 0.0078 + 40, y * 0.0078 - 13);
        c[0] = COL.grass[0]; c[1] = COL.grass[1]; c[2] = COL.grass[2];
        if (n1 > 0) mixInto(c, c, COL.light, n1 * 0.6); else mixInto(c, c, COL.dark, -n1 * 0.65);
        mixInto(c, c, n2 > 0 ? COL.meadow : COL.deep, Math.abs(n2) * 0.2);
        for (const hl of hills) {
          const dx = (x - hl.x) / hl.rx, dy = (y - hl.y) / hl.ry, q = dx * dx + dy * dy;
          if (q >= 1) continue;
          const k = (1 - q) * (1 - q), lit = clamp(0.5 - (dx * 0.7 + dy * 0.9), -0.6, 1.2);
          if (lit > 0) mixInto(c, c, COL.light, k * 0.45 * lit); else mixInto(c, c, COL.deep, k * 0.42 * -lit);
        }
        const mb = prox[i + 2] / 255;
        if (mb > 0.004) {
          // meadows: a soft, sunlit tint that drifts between fresh and golden green
          const n3 = N(x * 0.006 - 21, y * 0.006 + 9);
          mixInto(mt, COL.meadowArt, COL.golden, 0.5 + 0.5 * n3);
          mixInto(c, c, mt, mb * (0.62 + 0.2 * n3));
        }
        mixInto(c, c, COL.worn, (prox[i] / 255) * 0.32);
        mixInto(c, c, COL.lush, (prox[i + 1] / 255) * 0.5);
        // woodland floor creeps in from the map edges along a ragged, noisy line
        const edge = M.smoothstep(150, 0, Math.min(x, W - x, y * 1.3, H - y) + N(x * 0.006 + 7, y * 0.006 + 3) * 70);
        const fd = Math.max(fden[i] / 255, edge);
        mixInto(c, c, COL.forest, fd * 0.5);
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      }
    }
    fctx.putImageData(img, 0, 0);
  }

  /** Pixels of `src` after one gaussian blur pass. */
  function blurredPixels(src, px) {
    const out = BH.makeCanvas(src.width, src.height), c = out.getContext('2d', { willReadFrequently: true });
    c.filter = 'blur(' + px + 'px)';
    c.drawImage(src, 0, 0);
    return c.getImageData(0, 0, src.width, src.height).data;
  }

  // ------------------------------------------------------------- scatter
  function inShapePad(s, x, y, pad) {
    if (!G.shapeContains(s, x, y)) return false;
    if (pad <= 0) return true;
    return G.shapeContains(s, x - pad, y) && G.shapeContains(s, x + pad, y) && G.shapeContains(s, x, y - pad) && G.shapeContains(s, x, y + pad);
  }
  function outlineOf(s, step) {
    if (s.type === 'ellipse') {
      const n = Math.max(12, Math.round(Math.PI * (s.rx + s.ry) / step)), out = [];
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU; out.push([s.x + Math.cos(a) * s.rx, s.y + Math.sin(a) * s.ry]); }
      out.push(out[0]);
      return out;
    }
    const pts = s.type === 'rect' ? [[s.x, s.y], [s.x + s.w, s.y], [s.x + s.w, s.y + s.h], [s.x, s.y + s.h]] : s.pts;
    return G.resample(pts.concat([pts[0]]), step);
  }

  function buildScatter() {
    const rng = BH.makeRng((L.seed ^ 0x2f6b9d1) >>> 0);
    const N = BH.noise;
    const free = (x, y) => maskAt(x, y) === 0;
    const A = layers;

    // painterly patches + brushwork
    for (let i = 0; i < 2600; i++) {
      const x = rng() * W, y = rng() * H;
      if (!free(x, y)) continue;
      const k = rng();
      (k < 0.3 ? A.dabDark : k < 0.55 ? A.dabLight : k < 0.8 ? A.dabWarm : A.dabCool).add(x, y, 10 + rng() * 26, rng(), rng() * Math.PI);
    }
    for (let i = 0; i < 9000; i++) {
      const x = rng() * W, y = rng() * H;
      if (!free(x, y)) continue;
      (rng() < 0.5 ? A.brushLight : A.brushDark).add(x, y, 3 + rng() * 4, 0, -1.5708 + (rng() - 0.5) * 0.9);
    }
    // tufts on a jittered grid, denser where the noise says the grass is long
    for (let gy = 0; gy < H; gy += 9) {
      for (let gx = 0; gx < W; gx += 9) {
        const x = gx + rng() * 9, y = gy + rng() * 9;
        const n = N(x * 0.012, y * 0.012);
        if (rng() > 0.36 + 0.3 * n || !free(x, y)) continue;
        (rng() < 0.55 + n * 0.2 ? A.tuftDark : A.tuftLight).add(x, y, 3 + rng() * 3.2, rng());
      }
    }
    // forest floor litter
    for (const t of L.trees) {
      if (!t.forest || t.kind === 'bush') continue;
      for (let k = 0; k < 16; k++) {
        const a = rng() * TAU, r = Math.sqrt(rng()) * t.r * 0.9, x = t.x + Math.cos(a) * r, y = t.y + Math.sin(a) * r * 0.6;
        if (!free(x, y)) continue;
        const u = rng();
        (u < 0.4 ? A.litter1 : u < 0.7 ? A.litter2 : A.litter3).add(x, y, 0.9 + rng() * 1.1, 0, rng() * TAU);
      }
    }
    // clover patches
    for (let i = 0; i < 380; i++) {
      const cx = rng() * W, cy = rng() * H, rad = 5 + rng() * 10, n = 5 + ((rng() * 12) | 0);
      const flowers = rng() < 0.35;
      for (let k = 0; k < n; k++) {
        const x = cx + (rng() - 0.5) * rad * 2, y = cy + (rng() - 0.5) * rad * 1.4;
        if (!free(x, y)) continue;
        A.clover.add(x, y, 1.6 + rng() * 0.7, 0, rng() * TAU);
        if (rng() < 0.3) A.cloverHi.add(x - 0.4, y - 0.5, 0.45, 0, 0);
        if (flowers && rng() < 0.18) (rng() < 0.6 ? A.speckWhite : A.speckPink).add(x, y - 1, 1.2, 0, 0);
      }
    }
    // wildflower specks in clusters (+ denser in the meadows)
    const speck = (x, y, lay, s) => { if (!free(x, y)) return; lay.add(x, y, s, 0, 0); if (lay === A.speckWhite && s > 0.9) A.daisyEye.add(x, y, s * 0.4, 0, 0); };
    const pickSpeck = () => { const u = rng(); return u < 0.42 ? A.speckWhite : u < 0.66 ? A.speckYellow : u < 0.8 ? A.speckPink : u < 0.9 ? A.speckBlue : A.speckViolet; };
    for (let i = 0; i < 560; i++) {
      const cx = rng() * W, cy = rng() * H, lay = pickSpeck(), n = 3 + ((rng() * 11) | 0), rad = 4 + rng() * 14;
      for (let k = 0; k < n; k++) speck(cx + (rng() - 0.5) * rad * 2, cy + (rng() - 0.5) * rad * 1.3, lay, 0.7 + rng() * 0.6);
    }
    for (const b of L.beds) {
      if (b.soil) continue;
      const n = Math.round(G.shapeArea(b.shape) / 260);
      for (let k = 0; k < n; k++) { const p = G.randomPointInShape(b.shape, rng); speck(p.x, p.y, pickSpeck(), 0.6 + rng() * 0.6); }
    }
    // pebbles: scattered + along path edges
    for (let i = 0; i < 1500; i++) {
      const x = rng() * W, y = rng() * H;
      if (!free(x, y)) continue;
      const s = 0.8 + rng() * 1.2, r = rng() * Math.PI;
      (rng() < 0.5 ? A.pebbleDark : A.pebbleLight).add(x, y, s, rng(), r);
      A.pebbleHi.add(x, y, s, rng(), r);
    }
    for (const p of L.paths) {
      if (p.disc || p.kind === 'stone') continue;
      const dirt = p.kind === 'dirt', pts = G.resample(p.poly, 3.2);
      for (let q = 0; q < pts.length; q++) {
        const pa = pts[Math.max(0, q - 1)], pb = pts[Math.min(pts.length - 1, q + 1)];
        const a = { x: pts[q][0], y: pts[q][1], angle: Math.atan2(pb[1] - pa[1], pb[0] - pa[0]) };
        const nx = -Math.sin(a.angle), ny = Math.cos(a.angle);
        for (const side of [-1, 1]) {
          // grass overhanging the edges softens the stroke-drawn border
          const off = side * (p.width / 2 + (rng() - 0.35) * 3.5);
          const x = a.x + nx * off, y = a.y + ny * off;
          if (rng() < 0.75 && free(x, y + 2)) (rng() < 0.6 ? A.tuftDark : A.tuftLight).add(x, y + 1.5, 2.8 + rng() * 3, rng());
          if (dirt && rng() < 0.12) {
            const o2 = side * (p.width / 2 - 1 - rng() * 3);
            (rng() < 0.5 ? A.pebbleDark : A.pathPebble).add(a.x + nx * o2, a.y + ny * o2, 0.8 + rng() * 1, rng(), rng() * 3);
          }
        }
        if (dirt && rng() < 0.4) {
          const o = (rng() - 0.5) * p.width * 0.72;
          (rng() < 0.5 ? A.pathDabDark : A.pathDabLight).add(a.x + nx * o, a.y + ny * o, 2.5 + rng() * 5, rng() * 0.6, a.angle);
        }
        if (dirt && rng() < 0.18) {
          const o = (rng() - 0.5) * p.width * 0.8;
          A.pathPebble.add(a.x + nx * o, a.y + ny * o, 0.6 + rng() * 0.9, rng(), rng() * 3);
        }
      }
    }
    // soil beds: mulch, edging
    for (const b of L.beds) {
      if (!b.soil) continue;
      const area = G.shapeArea(b.shape), n = Math.round(area / 26);   // most of it shows only between the groundcover
      for (let k = 0; k < n; k++) {
        const p = G.randomPointInShape(b.shape, rng);
        if (!inShapePad(b.shape, p.x, p.y, 1.5)) continue;
        const u = rng();
        (u < 0.45 ? A.mulchDark : u < 0.85 ? A.mulchLight : A.mulchFleck).add(p.x, p.y, u < 0.85 ? 0.7 + rng() * 0.9 : 0.4, 0, rng() * TAU);
      }
      if (b.edge === 'stone') {
        const ring = outlineOf(b.shape, 5.2);
        for (let i = 0; i < ring.length - 1; i++) {
          const q = ring[i], q2 = ring[i + 1], r = Math.atan2(q2[1] - q[1], q2[0] - q[0]);
          const s = 2.6 + rng() * 0.8, v = rng();
          A.edgeShadow.add(q[0] + 0.7, q[1] + 0.9, s, v, r);
          (rng() < 0.6 ? A.edgeStone : A.edgeStone2).add(q[0], q[1], s, v, r);
          A.edgeHi.add(q[0], q[1], s, v, r);
        }
      }
    }
    // the hive clearing: gravel pad, ragged rim and stepping stones
    const hv = L.hive;
    for (let k = 0; k < 900; k++) {
      const a = rng() * TAU, r = Math.sqrt(rng());
      const x = hv.x + Math.cos(a) * 50 * r, y = hv.y - 2 + Math.sin(a) * 31 * r;
      (rng() < 0.55 ? A.gravelLight : A.gravelDark).add(x, y, 0.35 + rng() * 0.5, 0, 0);
    }
    for (let k = 0; k < 30; k++) {
      const a = (k / 30) * TAU + rng() * 0.1, x = hv.x + Math.cos(a) * 53, y = hv.y - 2 + Math.sin(a) * 33;
      const s = 2.6 + rng(), v = rng(), r = a + 1.57;
      A.edgeShadow.add(x + 0.6, y + 0.8, s, v, r); (rng() < 0.5 ? A.edgeStone : A.edgeStone2).add(x, y, s, v, r); A.edgeHi.add(x, y, s, v, r);
    }
    for (let k = 0; k < 260; k++) {
      const a = rng() * TAU, r = hv.clearingR + (rng() - 0.5) * 8;
      const x = hv.x + Math.cos(a) * r, y = hv.y + Math.sin(a) * r;
      if (free(x, y)) (rng() < 0.65 ? A.tuftDark : A.tuftLight).add(x, y, 3.5 + rng() * 2.5, rng());
    }
    for (const p of L.paths) {
      if (p.disc || p.kind === 'stone') continue;
      for (const end of [p.poly[0], p.poly[p.poly.length - 1]]) {
        const dx = hv.x - end[0], dy = hv.y - 2 - end[1], dist = Math.hypot(dx, dy);
        if (dist > hv.clearingR + 12) continue;
        for (let d = 10; d < dist; d += 15) {
          const x = end[0] + (dx / dist) * d + (rng() - 0.5) * 3, y = end[1] + (dy / dist) * d + (rng() - 0.5) * 2;
          const ex = (x - hv.x) / 58, ey = (y - hv.y + 2) / 36;
          if (ex * ex + ey * ey < 1) break;
          const s = 6 + rng() * 1.8, v = rng(), r = rng() * 0.6 - 0.3;
          A.stepShade.add(x + 0.8, y + 1.3, s, v, r); A.stepStone.add(x, y, s, v, r); A.stepHi.add(x, y, s, v, r);
        }
      }
    }
    // the square: concentric cobbles + kerb
    const sq = L.village.square;
    for (let rr = 4; rr < sq.r - 3; rr += 5.4) {
      const n = Math.max(4, Math.floor((TAU * rr) / 6.2));
      const off = rng() * TAU;
      for (let k = 0; k < n; k++) {
        const a = off + (k / n) * TAU, x = sq.x + Math.cos(a) * rr + (rng() - 0.5), y = sq.y + Math.sin(a) * rr + (rng() - 0.5);
        const s = 3.1 + rng() * 0.4, v = 0.85 + rng() * 0.15, r = a + 1.5708 + (rng() - 0.5) * 0.3, u = rng();
        A.cobbleShade.add(x + 0.5, y + 0.7, s, v, r);
        (u < 0.3 ? A.cobble1 : u < 0.6 ? A.cobble2 : u < 0.85 ? A.cobble3 : A.cobble4).add(x, y, s, v, r);
        A.cobbleHi.add(x, y, s, v, r);
      }
    }
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * TAU, x = sq.x + Math.cos(a) * (sq.r + 1), y = sq.y + Math.sin(a) * (sq.r + 1);
      const s = 4.4, v = 0.55, r = a + 1.5708;
      A.edgeShadow.add(x + 0.6, y + 0.9, s, v, r); A.edgeStone2.add(x, y, s, v, r); A.edgeHi.add(x, y, s, v, r);
    }
    // pond shore pebbles, reeds and cattails
    const mud = pondRing.mud;
    for (let i = 0; i < mud.length; i++) {
      const q = mud[i];
      for (let k = 0; k < 3; k++) {
        const x = q[0] + (rng() - 0.5) * 9, y = q[1] + (rng() - 0.5) * 6;
        (rng() < 0.6 ? A.shorePebble : A.shorePebble2).add(x, y, 0.8 + rng() * 1.4, rng(), rng() * 3);
      }
    }
    const reedOk = (x, y) => {
      for (const p of L.paths) if (!p.disc && G.distToPolyline(x, y, p.poly) < p.width / 2 + 7) return false;
      const j = L.water.jetty;
      if (j && Math.abs(x - j.x0) < j.w + 10 && y < j.y1 + 8 && y > j.y0 - 14) return false;
      return true;
    };
    const reedClump = (x, y, s) => {
      if (!reedOk(x, y)) return;
      const v = rng(), lean = (rng() - 0.5) * 0.8;
      A.reedDark.add(x, y, s, v, lean); A.reedLight.add(x + 1.2, y + 0.6, s * 0.85, (v + 0.37) % 1, lean);
      if (rng() < 0.45) A.cattail.add(x, y, s, rng(), lean);
    };
    const pd = L.water.pond, jside = L.water.jetty && L.water.jetty.x0 < pd.x ? -1 : 1;
    for (let i = 0; i < 70; i++) {
      const a = rng() * TAU;
      // reeds favour the far & south banks; the jetty's side (north-east by default) stays open
      if (Math.cos(a) * jside > 0.2 && Math.sin(a) < 0 && rng() < 0.7) continue;
      const k = BH.Layout && BH.Layout.pondWobble && pd.wobble ? BH.Layout.pondWobble(pd, a) : 1;
      const dd = (rng() - 0.3) * 8;
      reedClump(pd.x + Math.cos(a) * (pd.rx * k + dd), pd.y + Math.sin(a) * (pd.ry * k + dd), 11 + rng() * 9);
    }
    for (const s of L.water.streams) {
      const len = G.polyLength(s.poly);
      for (let d = 30; d < len - 10; d += 14 + rng() * 26) {
        const a = G.pointAlong(s.poly, d), side = rng() < 0.5 ? -1 : 1, off = side * (s.width / 2 + 1 + rng() * 4);
        const x = a.x - Math.sin(a.angle) * off, y = a.y + Math.cos(a.angle) * off;
        if (rng() < 0.55) reedClump(x, y, 9 + rng() * 8);
        if (rng() < 0.5) (rng() < 0.5 ? A.shorePebble : A.shorePebble2).add(x, y + 2, 1 + rng(), rng(), rng());
      }
    }
    // fallen blossom under the fruit trees
    for (const t of L.trees) {
      if (t.kind !== 'fruit') continue;
      for (let k = 0; k < 34; k++) {
        const a = rng() * TAU, r = Math.sqrt(rng());
        const x = t.x + Math.cos(a) * t.r * 1.05 * r, y = t.y - t.r * 0.05 + Math.sin(a) * t.r * 0.5 * r;
        if (free(x, y)) (rng() < 0.6 ? A.petalPink : A.petalWhite).add(x, y, 0.8 + rng() * 0.5, 0, rng() * TAU);
      }
    }
    buildCoverAndLongGrass(free);
    for (const k in layers) layers[k].build();
  }

  /** Row centre lines of a 'rows' bed, laid out the way Flowers plants it (rows along the
   *  long axis, about 22 units apart), so furrows fall between the hedges. */
  function bedRows(b) {
    const sb = G.shapeBounds(b.shape), horizontal = sb.w >= sb.h, short = horizontal ? sb.h : sb.w;
    const n = Math.max(1, Math.round(short / 22)), at = [];
    for (let r = 0; r < n; r++) at.push((horizontal ? sb.y : sb.x) + ((r + 0.5) / n) * short);
    return { horizontal, at, gap: short / n };
  }

  /** Leafy groundcover inside the soil beds and long grass in the meadows and wild corners of
   *  the lawn. Its own random stream, so the older scatter layers keep their places. */
  function buildCoverAndLongGrass(free) {
    const rng = BH.makeRng((L.seed ^ 0x6c0e7) >>> 0), N = BH.noise, A = layers;
    for (const b of L.beds) {
      if (!b.soil) continue;
      const sb = G.shapeBounds(b.shape), inset = Math.min(6.5, Math.min(sb.w, sb.h) * 0.2), step = 4.5;
      const rows = b.style === 'rows' ? bedRows(b) : null, off = rng() * 1000;
      for (let gy = sb.y; gy < sb.y + sb.h; gy += step) {
        for (let gx = sb.x; gx < sb.x + sb.w; gx += step) {
          const x = gx + rng() * step, y = gy + rng() * step;
          if (!inShapePad(b.shape, x, y, inset)) continue;
          if (rows) {
            // under the hedges only: the furrows between the rows stay open soil
            const q = rows.horizontal ? y : x;
            let d = Infinity;
            for (const r of rows.at) if (Math.abs(q - r) < Math.abs(d)) d = q - r;
            if ((rows.horizontal ? d < -7 || d > 2 : Math.abs(d) > 5) || rng() < 0.15) continue;
          } else if (N((x + off) / 36, y / 36) + 0.45 * N((x - off) / 13, y / 13) < -0.2) continue;  // soil shows in a few soft gaps
          const sz = 3.3 + rng() * 2.2, v = rng(), r = rng() * TAU;
          A.coverShade.add(x + 0.7, y + 0.9, sz * 0.85, 0.5, 0);
          (rng() < 0.5 ? A.coverA : A.coverB).add(x, y, sz, v, r);
          if (rng() < 0.55) A.coverHi.add(x, y - 0.3, sz * 0.9, v, r);
        }
      }
    }
    const hv = L.hive;
    const addTall = (x, y, sz) => {
      if (Math.hypot(x - hv.x, y - hv.y) < hv.clearingR + 8) return;   // the apiary lawn is mown
      const v = rng();
      (rng() < 0.55 ? A.tallLight : A.tallDark).add(x, y, sz, v);
      if (rng() < 0.4) A.seedHead.add(x, y, sz, v);
    };
    for (const b of L.beds) {
      if (b.soil || b.style !== 'drift') continue;
      const n = Math.round(G.shapeArea(b.shape) / 56);
      for (let k = 0; k < n; k++) {
        const p = G.randomPointInShape(b.shape, rng);
        if (!free(p.x, p.y) || rng() > 0.55 + 0.45 * N(p.x / 60 + 5, p.y / 60 - 3)) continue;
        addTall(p.x, p.y, 7 + rng() * 5);
      }
    }
    // wild patches out on the open lawn, where low-frequency noise says the grass grows long
    for (let i = 0; i < 2600; i++) {
      const x = rng() * W, y = rng() * H, nv = N(x * 0.0042 + 31, y * 0.0042 - 17);
      if (nv < 0.32 || rng() > (nv - 0.32) * 2.2 || !free(x, y)) continue;
      addTall(x, y, 6 + rng() * 4);
    }
  }

  // ------------------------------------------------ static ground features
  /** Precomputed geometry for things drawn by dedicated painters. */
  const geo = { dirt: [], grass: [], lanes: [], flags: [], ruts: [], bounds: new Map(), streams: [], skyGlints: [], hiveRing: [], wattle: [] };
  function buildGeometry() {
    const rng = BH.makeRng((L.seed ^ 0x7e1a9) >>> 0);
    for (const p of L.paths) {
      if (p.disc) continue;
      geo.bounds.set(p, boundsOf(p.poly, p.width / 2 + 12));
      if (p.kind === 'dirt') {
        geo.dirt.push(p);
        if (p.width >= 26) geo.ruts.push({ p, a: offsetPoly(p.poly, -p.width * 0.2), b: offsetPoly(p.poly, p.width * 0.2) });
      } else if (p.kind === 'grass') {
        geo.grass.push(grassWalk(p, rng));
      } else if (p.kind === 'stone') {
        geo.lanes.push(p);
        // flagstones: irregular hexagons laid along the lane
        const len = G.polyLength(p.poly), step = p.width * 0.95;
        for (let d = step * 0.5; d < len; d += step + rng() * 1.2) {
          const a = G.pointAlong(p.poly, d), ca = Math.cos(a.angle), sa = Math.sin(a.angle);
          const hl = step * 0.44, hw = p.width * 0.5;
          const pts = new Float32Array(12);
          const corners = [[-hl, -hw], [0, -hw * 1.05], [hl, -hw], [hl, hw], [0, hw * 1.05], [-hl, hw]];
          for (let k = 0; k < 6; k++) {
            const u = corners[k][0] + (rng() - 0.5) * 1.6, v = corners[k][1] * (0.82 + rng() * 0.18);
            pts[k * 2] = a.x + ca * u - sa * v; pts[k * 2 + 1] = a.y + sa * u + ca * v;
          }
          geo.flags.push({ pts, tone: (rng() * 3) | 0, x: a.x, y: a.y });
        }
      }
    }
    for (const s of L.water.streams) {
      geo.bounds.set(s, boundsOf(s.poly, s.width / 2 + 24));
      const fine = G.resample(s.poly, 2), n = fine.length;
      const px = new Float32Array(n), py = new Float32Array(n), nx = new Float32Array(n), ny = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const a = fine[Math.max(0, i - 1)], b = fine[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        px[i] = fine[i][0]; py[i] = fine[i][1]; nx[i] = -(b[1] - a[1]) / l; ny[i] = (b[0] - a[0]) / l;
      }
      geo.streams.push({ s, px, py, nx, ny, n, flowA: offsetPoly(s.poly, -s.width * 0.22), flowB: offsetPoly(s.poly, s.width * 0.18) });
    }
    buildHiveGarden(rng);
    const pd = L.water.pond;
    geo.pondBounds = { x0: pd.x - pd.rx * 1.2 - 30, y0: pd.y - pd.ry * 1.2 - 30, x1: pd.x + pd.rx * 1.2 + 30, y1: pd.y + pd.ry * 1.2 + 30 };
    for (let i = 0; i < 6; i++) {
      geo.skyGlints.push({ x: pd.x - pd.rx * 0.5 + rng() * pd.rx * 0.9, y: pd.y - pd.ry * 0.55 + rng() * pd.ry * 0.7, rx: 14 + rng() * 26, ry: 2 + rng() * 3 });
    }
  }

  /** A mown grass walk that wanders: its two edges move independently along the walk (noise
   *  on the arc length, periodic on closed loops), so the band narrows, broadens and drifts to
   *  either side instead of tracing a ring at a constant offset. Each edge stays at least
   *  WALK_MIN_HALF from the centreline that villagers follow. → band polygons for three
   *  nested passes (soft feather, body, worn middle) and two broken foot-trodden lines. */
  const WALK_MIN_HALF = 6.5;
  function grassWalk(p, rng) {
    const pts = G.resample(p.poly, 5), n = pts.length, closed = !!p.closed;
    const total = G.polyLength(p.poly), seedA = rng() * 100, seedB = rng() * 100, N = BH.noise;
    const noise = (s, seed, freq) => {
      if (!closed) return N(s * freq + seed, seed * 0.37);
      const a = (s / total) * TAU, rr = (total * freq) / TAU;   // sampled on a circle: seamless loop
      return N(Math.cos(a) * rr + seed, Math.sin(a) * rr - seed);
    };
    const passes = [[], [], []], ruts = [[], []];
    let s = 0;
    for (let i = 0; i < n; i++) {
      if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      const half = (p.width / 2) * (0.82 + 0.34 * noise(s, seedA, 0.0045));          // broad ↔ narrow
      const drift = clamp(noise(s, seedB, 0.011) * half * 0.45, -(half - WALK_MIN_HALF), half - WALK_MIN_HALF);
      const left = Math.max(WALK_MIN_HALF, half + drift), right = Math.max(WALK_MIN_HALF, half - drift);
      const k = [[left + 5, right + 5], [left, right], [left * 0.5, right * 0.5]];
      for (let q = 0; q < 3; q++) passes[q].push([pts[i][0] + nx * k[q][0], pts[i][1] + ny * k[q][0], pts[i][0] - nx * k[q][1], pts[i][1] - ny * k[q][1]]);
      const mid = (left - right) / 2, off = Math.min(left, right) * 0.42;
      ruts[0].push([pts[i][0] + nx * (mid + off), pts[i][1] + ny * (mid + off)]);
      ruts[1].push([pts[i][0] + nx * (mid - off), pts[i][1] + ny * (mid - off)]);
    }
    // round end caps share the band polygon's winding, so the nonzero fill unions them
    let area = 0;
    const r0 = passes[1];
    for (let i = 0; i + 1 < n; i++) area += r0[i][0] * r0[i + 1][1] - r0[i + 1][0] * r0[i][1] + r0[i + 1][2] * r0[i][3] - r0[i][2] * r0[i + 1][3];
    return { p, closed, passes, ruts, caps: closed ? null : [pts[0], pts[n - 1]], capCCW: area < 0 };
  }
  /** The apiary's own little garden: a ring of low lavender and catmint just outside the
   *  hive pad's edge stones, and a woven wattle windbreak arc behind the hive. Both leave
   *  openings wherever a road's stepping stones come in (and the wattle wings stop short of
   *  the stones on either side). Painted by World only: no flower bed, no nectar. */
  const RING_RX = 66, RING_RY = 42, WATTLE_RX = 82, WATTLE_RY = 46;
  /** Leafy lobes of one ring clump: [dx, dy, r] around its base point. */
  const RING_LOBES = [[-4.6, -1.6, 2.8], [4.4, -1.8, 2.7], [-1.6, -2.6, 3.1], [1.8, -3, 3], [-3, -4.4, 2.3], [0.4, -5.2, 2.5], [3.4, -4.6, 2.1]];
  const HIVE_RING_GREEN = [['#7f957a', '#9bb093', '#c2d2b8'], ['#6c9265', '#86ab7c', '#b1cf9e']];
  function buildHiveGarden(rng) {
    const hv = L.hive, cx = hv.x, cy = hv.y - 2;
    // directions of the stepping-stone trails (same rule as the stones in buildScatter)
    const trails = [];
    for (const p of L.paths) {
      if (p.disc || p.kind === 'stone') continue;
      for (const end of [p.poly[0], p.poly[p.poly.length - 1]]) {
        if (Math.hypot(hv.x - end[0], hv.y - 2 - end[1]) <= hv.clearingR + 12) trails.push(Math.atan2((end[1] - cy) / RING_RY, (end[0] - cx) / RING_RX));
      }
    }
    const nearTrail = (a, gap) => trails.some((t) => Math.abs(Math.atan2(Math.sin(a - t), Math.cos(a - t))) < gap);
    geo.hiveRing = [];
    let kind = rng() < 0.5, run = 0;
    for (let a = -Math.PI; a < Math.PI; a += 0.2) {
      const aa = a + (rng() - 0.5) * 0.08;
      if (nearTrail(aa, 0.42)) continue;
      if (++run > 2 + ((rng() * 2) | 0)) { kind = !kind; run = 0; }           // drifts of two or three
      const k = 1 + (rng() - 0.5) * 0.08;
      geo.hiveRing.push({ x: cx + Math.cos(aa) * RING_RX * k, y: cy + Math.sin(aa) * RING_RY * k, cat: kind, s: 1.0 + rng() * 0.3, seed: (rng() * 1e6) | 0 });
    }
    // wattle wings: the back (north) half of an ellipse, minus the trails' openings
    geo.wattle = [];
    let wing = null;
    for (let a = -2.76; a <= -0.38 + 1e-6; a += 0.0595) {
      const open = nearTrail(Math.atan2(Math.sin(a) * WATTLE_RY / RING_RY, Math.cos(a) * WATTLE_RX / RING_RX), 0.34);
      if (open) { wing = null; continue; }
      if (!wing) geo.wattle.push((wing = []));
      wing.push([hv.x + Math.cos(a) * WATTLE_RX, hv.y - 8 + Math.sin(a) * WATTLE_RY]);
    }
    // chords of about 12 units: smooth enough for the curve, few drawables
    geo.wattle = geo.wattle.filter((w) => w.length > 4).map((w) => w.filter((q, i) => i % 3 === 0 || i === w.length - 1));
  }
  function paintHiveGarden(c, R, b) {
    const ring = geo.hiveRing;
    if (!ring || !ring.length) return;
    const detail = b >= 1.2;
    // soft shade under each clump, then the foliage mounds (lit on the upper-left)
    c.fillStyle = 'rgba(40,62,30,0.28)'; c.beginPath();
    for (const q of ring) { c.moveTo(q.x + 1 + 7.5 * q.s, q.y + 0.8); c.ellipse(q.x + 1, q.y + 0.8, 7.5 * q.s, 3.2 * q.s, 0, 0, TAU); }
    c.fill();
    // foliage: a cushion of small leafy lobes per clump (silvery lavender, softer green catmint)
    for (let pass = 0; pass < 3; pass++) {
      for (const cat of [false, true]) {
        c.fillStyle = HIVE_RING_GREEN[cat ? 1 : 0][pass];
        c.beginPath();
        for (const q of ring) {
          if (q.cat !== cat) continue;
          for (const l of RING_LOBES) {
            const r = l[2] * q.s * (pass === 2 ? 0.5 : pass === 1 ? 0.82 : 1);
            const x = q.x + l[0] * q.s - (pass ? r * 0.25 : 0), y = q.y + l[1] * q.s - (pass ? r * 0.3 : 0);
            c.moveTo(x + r, y); c.ellipse(x, y, r, r * 0.78, 0, 0, TAU);
          }
        }
        c.fill();
      }
    }
    // flowers: lavender spikes on stiff stems, catmint as loose lilac-blue sprays
    if (detail) {
      c.strokeStyle = '#7d9877'; c.lineWidth = 0.4; c.beginPath();
      for (const q of ring) {
        if (q.cat) continue;
        for (let i = 0; i < 11; i++) { const u = (i / 10 - 0.5), h = M.hash(q.seed + i); c.moveTo(q.x + u * 8 * q.s, q.y - 4.5 * q.s); c.lineTo(q.x + u * 12 * q.s, q.y - (8.5 + h * 3) * q.s); }
      }
      c.stroke();
    }
    for (const col of ['#8a6cc8', '#a98ee0', '#93a1e4', '#bcc4f2']) {
      const lav = col === '#8a6cc8' || col === '#a98ee0';
      c.fillStyle = col; c.beginPath();
      for (const q of ring) {
        if (q.cat === lav) continue;
        const n = detail ? (lav ? 11 : 16) : 4;
        for (let i = 0; i < n; i++) {
          const h = M.hash(q.seed + i * 7 + col.length), u = (i / (n - 1) - 0.5);
          if (lav) {
            if ((i % 2) !== (col === '#8a6cc8' ? 0 : 1)) continue;
            const x = q.x + u * 12 * q.s, y = q.y - (9.2 + M.hash(q.seed + i) * 3) * q.s;
            c.moveTo(x + 0.85, y); c.ellipse(x, y, 0.85, 2.3 * q.s, u * 0.5, 0, TAU);
          } else {
            const x = q.x + (h - 0.5) * 11 * q.s, y = q.y - (4 + M.hash(q.seed + i * 3) * 4.5) * q.s, r = detail ? 0.6 : 1.4;
            if ((i % 2) !== (col === '#93a1e4' ? 0 : 1)) continue;
            c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU);
          }
        }
      }
      c.fill();
    }
  }

  /** Trace a band (rows of [lx, ly, rx, ry]) as one closed polygon, or as two rings for a loop. */
  function traceBand(c, rows, closed) {
    if (closed) {
      c.moveTo(rows[0][0], rows[0][1]); for (let i = 1; i < rows.length; i++) c.lineTo(rows[i][0], rows[i][1]); c.closePath();
      c.moveTo(rows[0][2], rows[0][3]); for (let i = 1; i < rows.length; i++) c.lineTo(rows[i][2], rows[i][3]); c.closePath();
      return;
    }
    c.moveTo(rows[0][0], rows[0][1]);
    for (let i = 1; i < rows.length; i++) c.lineTo(rows[i][0], rows[i][1]);
    for (let i = rows.length - 1; i >= 0; i--) c.lineTo(rows[i][2], rows[i][3]);
    c.closePath();
  }

  // ============================================================ ground paint
  /** Paint the ground of world region R into c (already world-transformed) at b px/unit. */
  function paintRegion(c, R, b) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    const fx0 = R.x0 / FIELD_RES, fy0 = R.y0 / FIELD_RES;
    c.drawImage(field, fx0, fy0, (R.x1 - R.x0) / FIELD_RES, (R.y1 - R.y0) / FIELD_RES, R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0);
    for (const k of GROUND_BASE) layers[k].draw(c, R, b);
    paintWater(c, R, b);
    paintPaths(c, R, b);
    paintBridges(c, R, b);
    paintJetty(c, R, b);
    paintClearing(c, R, b);
    paintBeds(c, R, b);
    paintContactShade(c, R);
    for (const k of GROUND_DETAIL) layers[k].draw(c, R, b);
  }

  // ---------------------------------------------------------------- water
  function paintWater(c, R, b) {
    const inPondView = overlaps(geo.pondBounds, R.x0, R.y0, R.x1, R.y1);
    const streams = geo.streams.filter((g) => overlaps(geo.bounds.get(g.s), R.x0, R.y0, R.x1, R.y1));
    if (!inPondView && !streams.length) return;
    // damp lush ring, then the muddy shore
    c.fillStyle = 'rgba(52,92,44,0.22)'; c.strokeStyle = 'rgba(52,92,44,0.22)';
    if (inPondView) { c.beginPath(); tracePoly(c, pondRing.damp, true); c.fill(); }
    for (const g of streams) { c.lineWidth = g.s.width + 26; strokePoly(c, g.s.poly); }
    c.fillStyle = COL.mud; c.strokeStyle = COL.mud;
    if (inPondView) { c.beginPath(); tracePoly(c, pondRing.mud, true); c.fill(); }
    for (const g of streams) { c.lineWidth = g.s.width + 11; strokePoly(c, g.s.poly); }
    c.strokeStyle = COL.mudDark; c.globalAlpha = 0.35;
    for (const g of streams) { c.lineWidth = g.s.width + 4; strokePoly(c, g.s.poly); }
    if (inPondView) { c.lineWidth = 3; c.beginPath(); tracePoly(c, pondRing.water, true); c.stroke(); }
    c.globalAlpha = 1;
    layers.shorePebble.draw(c, R, b); layers.shorePebble2.draw(c, R, b);
    // stream water: bright meniscus edge, shallows, deeper channel
    for (const g of streams) {
      const w = g.s.width;
      c.strokeStyle = '#c4e4e2'; c.lineWidth = w; strokePoly(c, g.s.poly);
      c.strokeStyle = COL.waterShallow; c.lineWidth = w - 2.4; strokePoly(c, g.s.poly);
      c.strokeStyle = COL.water; c.lineWidth = w * 0.66; strokePoly(c, g.s.poly);
      c.strokeStyle = COL.waterDeep; c.globalAlpha = 0.7; c.lineWidth = w * 0.3; strokePoly(c, g.s.poly); c.globalAlpha = 1;
      c.setLineDash([5, 13]); c.lineWidth = 0.9; c.strokeStyle = 'rgba(225,244,246,0.45)';
      strokePoly(c, g.flowA); c.lineDashOffset = 7; strokePoly(c, g.flowB);
      c.setLineDash([]); c.lineDashOffset = 0;
    }
    if (inPondView) {
      const pd = L.water.pond;
      const g = c.createRadialGradient(pd.x + pd.rx * 0.08, pd.y + pd.ry * 0.12, pd.ry * 0.1, pd.x, pd.y, pd.rx * 1.1);
      g.addColorStop(0, COL.waterDeep); g.addColorStop(0.55, COL.water); g.addColorStop(0.92, COL.waterShallow); g.addColorStop(1, '#a6d3cf');
      c.fillStyle = g;
      c.beginPath(); tracePoly(c, pondRing.water, true); c.fill();
      c.save();
      c.clip();
      c.strokeStyle = 'rgba(160,210,204,0.5)'; c.lineWidth = 14; c.beginPath(); tracePoly(c, pondRing.water, true); c.stroke();
      c.strokeStyle = 'rgba(190,226,220,0.55)'; c.lineWidth = 5; c.stroke();
      // soft sky reflections and the dark mirror of the willows
      c.fillStyle = 'rgba(255,255,255,0.12)';
      c.beginPath();
      for (const s of geo.skyGlints) { c.moveTo(s.x + s.rx, s.y); c.ellipse(s.x, s.y, s.rx, s.ry, -0.08, 0, TAU); }
      c.fill();
      c.fillStyle = 'rgba(40,80,50,0.16)';
      c.beginPath();
      for (const t of L.trees) {
        if (t.kind === 'bush' || !inPond(t.x, t.y + t.r * 0.6, t.r * 0.4)) continue;
        c.moveTo(t.x + t.r * 0.9, t.y + t.r * 0.45); c.ellipse(t.x, t.y + t.r * 0.45, t.r * 0.9, t.r * 0.45, 0, 0, TAU);
      }
      c.fill();
      c.restore();
      c.strokeStyle = 'rgba(236,248,244,0.6)'; c.lineWidth = 1;
      c.beginPath(); tracePoly(c, pondRing.edge, true); c.stroke();
      paintLilies(c, R, b);
    }
    paintStreamRocks(c, R, streams);
    layers.reedDark.draw(c, R, b); layers.reedLight.draw(c, R, b); layers.cattail.draw(c, R, b);
  }

  function paintLilies(c, R, b) {
    const lilies = L.water.lilies || [];
    for (const l of lilies) {
      if (l.x + l.r < R.x0 || l.x - l.r > R.x1 || l.y + l.r < R.y0 || l.y - l.r > R.y1) continue;
      const a0 = l.rot + 0.32, a1 = l.rot + TAU - 0.32;
      c.fillStyle = 'rgba(25,70,80,0.25)';
      c.beginPath(); c.ellipse(l.x + 1, l.y + 1.4, l.r, l.r * 0.82, 0, 0, TAU); c.fill();
      c.fillStyle = '#5a9447';
      c.beginPath(); c.moveTo(l.x, l.y); c.ellipse(l.x, l.y, l.r, l.r * 0.82, 0, a0, a1); c.closePath(); c.fill();
      c.fillStyle = '#79b25a';
      c.beginPath(); c.moveTo(l.x, l.y); c.ellipse(l.x - l.r * 0.1, l.y - l.r * 0.1, l.r * 0.72, l.r * 0.58, 0, a0, a1); c.closePath(); c.fill();
      if (b >= 1.4) {
        c.strokeStyle = 'rgba(52,96,40,0.5)'; c.lineWidth = 0.35;
        c.beginPath();
        for (let k = 1; k < 7; k++) { const a = a0 + (a1 - a0) * (k / 7); c.moveTo(l.x, l.y); c.lineTo(l.x + Math.cos(a) * l.r * 0.9, l.y + Math.sin(a) * l.r * 0.74); }
        c.stroke();
      }
      if (l.flower) {
        const fx = l.x + Math.cos(l.rot + Math.PI) * l.r * 0.3, fy = l.y - 1.2, fr = l.r * 0.42;
        const pink = (l.r * 100 | 0) % 2 === 0;
        c.fillStyle = pink ? '#f4b3cb' : '#fbf6f2';
        c.beginPath();
        for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; c.moveTo(fx, fy); c.ellipse(fx + Math.cos(a) * fr * 0.55, fy + Math.sin(a) * fr * 0.45, fr * 0.55, fr * 0.26, a, 0, TAU); }
        c.fill();
        c.fillStyle = pink ? '#e17ea4' : '#f1d9e2';
        c.beginPath(); c.arc(fx, fy - 0.3, fr * 0.42, 0, TAU); c.fill();
        c.fillStyle = '#f5cf3a';
        c.beginPath(); c.arc(fx, fy - 0.4, fr * 0.2, 0, TAU); c.fill();
      }
    }
  }

  function paintStreamRocks(c, R, streams) {
    for (const g of streams) {
      for (let i = 40; i < g.n - 40; i += 61) {
        const x = g.px[i] + g.nx[i] * g.s.width * 0.18 * (i % 2 ? 1 : -1), y = g.py[i] + g.ny[i] * g.s.width * 0.18;
        if (x < R.x0 - 10 || x > R.x1 + 10 || y < R.y0 - 10 || y > R.y1 + 10) continue;
        c.fillStyle = 'rgba(235,248,248,0.55)';
        c.beginPath(); c.ellipse(x - 1, y + 0.8, 5.5, 2.6, 0, 0, TAU); c.fill();
        c.fillStyle = '#8f8a7c'; c.beginPath(); c.ellipse(x, y, 3.6, 2.4, 0.3, 0, TAU); c.fill();
        c.fillStyle = '#c2bcac'; c.beginPath(); c.ellipse(x - 0.8, y - 0.8, 2, 1.1, 0.3, 0, TAU); c.fill();
      }
    }
  }

  // ---------------------------------------------------------------- paths
  function paintPaths(c, R, b) {
    const vis = (p) => overlaps(geo.bounds.get(p), R.x0, R.y0, R.x1, R.y1);
    // mown grass walks: soft-edged, wandering bands with broken foot-trodden lines
    const BAND = ['rgba(198,214,128,0.2)', 'rgba(206,214,140,0.3)', 'rgba(216,206,150,0.3)'];
    for (const g of geo.grass) {
      if (!vis(g.p)) continue;
      for (let q = 0; q < 3; q++) {
        c.fillStyle = BAND[q];
        c.beginPath(); traceBand(c, g.passes[q], g.closed);
        if (g.caps && q < 2) for (const e of g.caps) { const r = g.p.width / 2 + (q ? 0 : 5); c.moveTo(e[0] + r, e[1]); c.arc(e[0], e[1], r, 0, TAU, g.capCCW); }
        c.fill(g.closed ? 'evenodd' : 'nonzero');
      }
      c.strokeStyle = 'rgba(196,176,124,0.34)'; c.lineWidth = 2.2;
      c.setLineDash([16, 7, 26, 11]); strokePoly(c, g.ruts[0]);
      c.lineDashOffset = 9; strokePoly(c, g.ruts[1]);
      c.setLineDash([]); c.lineDashOffset = 0;
    }
    // dirt: each pass across every path so junctions merge seamlessly
    const dirt = geo.dirt.filter(vis);
    if (dirt.length) {
      c.strokeStyle = 'rgba(190,178,112,0.24)';
      for (const p of dirt) { c.lineWidth = p.width + 15; strokePoly(c, p.poly); }
      c.strokeStyle = COL.pathEdge;
      for (const p of dirt) { c.lineWidth = p.width + 3; strokePoly(c, p.poly); }
      c.strokeStyle = COL.pathBody;
      for (const p of dirt) { c.lineWidth = p.width - 1.5; strokePoly(c, p.poly); }
      c.strokeStyle = COL.pathLight;
      for (const p of dirt) { c.lineWidth = p.width * 0.5; strokePoly(c, p.poly); }
      layers.pathDabDark.draw(c, R, b); layers.pathDabLight.draw(c, R, b);
      if (b >= 0.9) {
        for (const r of geo.ruts) {
          if (!vis(r.p)) continue;
          c.strokeStyle = 'rgba(150,118,74,0.28)'; c.lineWidth = 1.5; strokePoly(c, r.a); strokePoly(c, r.b);
        }
      }
      layers.pathPebble.draw(c, R, b);
    }
    // flagstone lanes
    const lanes = geo.lanes.filter(vis);
    if (lanes.length) {
      c.strokeStyle = 'rgba(84,108,58,0.3)';
      for (const p of lanes) { c.lineWidth = p.width + 3; strokePoly(c, p.poly); }
      const tones = ['#d9cfb9', '#cbbfa6', '#e2dac8'];
      for (let t = 0; t < 3; t++) {
        c.fillStyle = tones[t];
        c.beginPath();
        for (const f of geo.flags) {
          if (f.tone !== t || f.x < R.x0 - 10 || f.x > R.x1 + 10 || f.y < R.y0 - 10 || f.y > R.y1 + 10) continue;
          c.moveTo(f.pts[0], f.pts[1]);
          for (let k = 2; k < 12; k += 2) c.lineTo(f.pts[k], f.pts[k + 1]);
          c.closePath();
        }
        c.fill();
      }
      if (b >= 1) {
        c.strokeStyle = 'rgba(110,96,70,0.45)'; c.lineWidth = 0.5;
        c.beginPath();
        for (const f of geo.flags) {
          if (f.x < R.x0 - 10 || f.x > R.x1 + 10 || f.y < R.y0 - 10 || f.y > R.y1 + 10) continue;
          c.moveTo(f.pts[0], f.pts[1]);
          for (let k = 2; k < 12; k += 2) c.lineTo(f.pts[k], f.pts[k + 1]);
          c.closePath();
        }
        c.stroke();
      }
    }
    // the cobbled market square
    const sq = L.village.square;
    if (sq.x + sq.r + 8 >= R.x0 && sq.x - sq.r - 8 <= R.x1 && sq.y + sq.r + 8 >= R.y0 && sq.y - sq.r - 8 <= R.y1) {
      c.fillStyle = '#a99c82';
      c.beginPath(); c.arc(sq.x, sq.y, sq.r + 3, 0, TAU); c.fill();
      for (const k of ['cobbleShade', 'cobble1', 'cobble2', 'cobble3', 'cobble4', 'cobbleHi']) layers[k].draw(c, R, b);
      const g = c.createRadialGradient(sq.x, sq.y + 8, 4, sq.x, sq.y, sq.r);
      g.addColorStop(0, 'rgba(255,248,230,0.28)'); g.addColorStop(1, 'rgba(255,248,230,0)');
      c.fillStyle = g; c.beginPath(); c.arc(sq.x, sq.y, sq.r, 0, TAU); c.fill();
    }
  }

  // -------------------------------------------------------------- bridges
  function paintBridges(c, R, b) {
    for (const br of L.bridges) {
      const ext = br.length / 2 + br.width + 10;
      if (br.x + ext < R.x0 || br.x - ext > R.x1 || br.y + ext < R.y0 || br.y - ext > R.y1) continue;
      const hl = br.length / 2, hw = br.width / 2;
      c.save();
      c.translate(br.x, br.y); c.rotate(br.angle);
      // shadow on the water and stone abutments on each bank
      c.fillStyle = 'rgba(20,45,55,0.28)'; c.fillRect(-hl + 2, -hw + 3, br.length, br.width + 3);
      c.fillStyle = '#a39a86';
      c.fillRect(-hl - 4, -hw - 2, 7, br.width + 4); c.fillRect(hl - 3, -hw - 2, 7, br.width + 4);
      // deck planks laid across the path direction
      const n = Math.max(4, Math.round(br.length / 4.2)), pw = br.length / n;
      for (let i = 0; i < n; i++) {
        c.fillStyle = i % 3 === 0 ? '#b98a57' : i % 3 === 1 ? '#a87b4b' : '#c49563';
        c.fillRect(-hl + i * pw + 0.25, -hw, pw - 0.5, br.width);
      }
      c.fillStyle = 'rgba(70,45,25,0.35)';
      for (let i = 1; i < n; i++) c.fillRect(-hl + i * pw - 0.25, -hw, 0.5, br.width);
      c.fillStyle = COL.woodDark;
      c.fillRect(-hl, -hw - 1.4, br.length, 2.2); c.fillRect(-hl, hw - 0.8, br.length, 2.2);
      c.restore();
      // rails stand up from the deck edges: height goes straight up the screen
      const ca = Math.cos(br.angle), sa = Math.sin(br.angle), RH = 7;
      const pt = (u, v) => [br.x + ca * u - sa * v, br.y + sa * u + ca * v];
      for (const side of [-1, 1]) {
        const v = side * (hw - 0.4), a = pt(-hl + 1.5, v), m = pt(0, v), z = pt(hl - 1.5, v);
        c.strokeStyle = COL.woodDark; c.lineWidth = 2;
        c.beginPath();
        for (const q of [a, m, z]) { c.moveTo(q[0], q[1]); c.lineTo(q[0], q[1] - RH); }
        c.stroke();
        c.strokeStyle = '#b48552'; c.lineWidth = 1.7;
        c.beginPath(); c.moveTo(a[0], a[1] - RH); c.lineTo(z[0], z[1] - RH); c.stroke();
        c.strokeStyle = 'rgba(255,236,200,0.5)'; c.lineWidth = 0.6;
        c.beginPath(); c.moveTo(a[0], a[1] - RH - 0.6); c.lineTo(z[0], z[1] - RH - 0.6); c.stroke();
      }
    }
  }

  /** +1 when the rowing boat is moored east of the jetty (the default garden), −1 west. */
  function jettySide() {
    const j = L.water.jetty, boat = L.props.find((p) => p.kind === 'boat');
    return !j || !boat || boat.x >= j.x0 ? 1 : -1;
  }
  function paintJetty(c, R) {
    const j = L.water.jetty;
    if (!j || j.x0 + 20 < R.x0 || j.x0 - 20 > R.x1 || j.y1 + 20 < R.y0 || j.y0 - 20 > R.y1) return;
    const x0 = j.x0 - j.w / 2, len = j.y1 - j.y0;
    c.fillStyle = 'rgba(20,45,55,0.3)'; c.fillRect(x0 + 3, j.y0 + 4, j.w, len);
    c.fillStyle = '#3f2c1c';
    for (const yy of [j.y0 + 18, j.y0 + len * 0.6, j.y1 - 2]) { c.fillRect(x0 - 1.5, yy - 1, 3, 4); c.fillRect(x0 + j.w - 1.5, yy - 1, 3, 4); }
    const n = Math.round(len / 4);
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 3 === 0 ? '#b98a57' : i % 3 === 1 ? '#a57848' : '#c79a66';
      c.fillRect(x0, j.y0 + i * (len / n) + 0.25, j.w, len / n - 0.5);
    }
    c.fillStyle = COL.woodDark; c.fillRect(x0 - 0.8, j.y0, 1.8, len); c.fillRect(x0 + j.w - 1, j.y0, 1.8, len);
    // mooring post with a coil of rope, on the side where the boat is tied
    const px = jettySide() > 0 ? x0 + j.w - 0.3 : x0 + 0.3;
    c.fillStyle = '#5b3d24'; c.fillRect(px - 1.7, j.y1 - 7, 3.5, 6);
    c.fillStyle = '#8c6a3e'; c.beginPath(); c.ellipse(px, j.y1 - 7, 1.9, 1, 0, 0, TAU); c.fill();
  }

  // ------------------------------------------------------- hive clearing
  function paintClearing(c, R, b) {
    const hv = L.hive, r = hv.clearingR;
    if (hv.x + r + 10 < R.x0 || hv.x - r - 10 > R.x1 || hv.y + r + 10 < R.y0 || hv.y - r - 10 > R.y1) return;
    const g = c.createRadialGradient(hv.x, hv.y, r * 0.2, hv.x, hv.y, r);
    g.addColorStop(0, 'rgba(182,216,122,0.5)'); g.addColorStop(0.8, 'rgba(176,212,116,0.35)'); g.addColorStop(1, 'rgba(176,212,116,0)');
    c.fillStyle = g; c.beginPath(); c.arc(hv.x, hv.y, r, 0, TAU); c.fill();
    // mowing stripes
    c.save();
    c.beginPath(); c.arc(hv.x, hv.y, r - 8, 0, TAU); c.clip();
    c.translate(hv.x, hv.y); c.rotate(-0.42);
    c.fillStyle = 'rgba(255,255,225,0.07)';
    for (let k = -r; k < r; k += 24) c.fillRect(k, -r, 12, r * 2);
    c.restore();
    for (const k of ['stepShade', 'stepStone', 'stepHi']) layers[k].draw(c, R, b);
    // gravel pad under the hive
    c.fillStyle = 'rgba(60,70,30,0.22)'; c.beginPath(); c.ellipse(hv.x + 1, hv.y, 56, 36, 0, 0, TAU); c.fill();
    c.fillStyle = '#d7c9a8'; c.beginPath(); c.ellipse(hv.x, hv.y - 2, 52, 32, 0, 0, TAU); c.fill();
    const pg = c.createRadialGradient(hv.x - 12, hv.y - 10, 4, hv.x, hv.y - 2, 52);
    pg.addColorStop(0, 'rgba(255,250,235,0.35)'); pg.addColorStop(1, 'rgba(120,100,70,0.18)');
    c.fillStyle = pg; c.beginPath(); c.ellipse(hv.x, hv.y - 2, 52, 32, 0, 0, TAU); c.fill();
    layers.gravelLight.draw(c, R, b); layers.gravelDark.draw(c, R, b);
    paintHiveGarden(c, R, b);
  }

  // ----------------------------------------------------------- soil beds
  function paintBeds(c, R, b) {
    let any = false;
    for (const bed of L.beds) {
      if (!bed.soil) continue;
      let bb = geo.bounds.get(bed);
      if (!bb) { const sb = G.shapeBounds(bed.shape); bb = { x0: sb.x - 12, y0: sb.y - 12, x1: sb.x + sb.w + 12, y1: sb.y + sb.h + 12 }; geo.bounds.set(bed, bb); }
      if (!overlaps(bb, R.x0, R.y0, R.x1, R.y1)) continue;
      any = true;
      const s = bed.shape;
      G.traceShape(c, s);
      c.strokeStyle = 'rgba(40,62,26,0.18)'; c.lineWidth = 10; c.stroke();
      c.fillStyle = COL.soil; c.fill();
      c.save(); c.clip();
      // soft tonal variation, then a recessed inner shadow (the edging stands proud)
      const ctr = G.shapeCenter(s), rad = Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0) * 0.6;
      const sg = c.createRadialGradient(ctr.x - rad * 0.3, ctr.y - rad * 0.3, 2, ctr.x, ctr.y, rad);
      sg.addColorStop(0, 'rgba(176,128,88,0.3)'); sg.addColorStop(1, 'rgba(72,44,26,0.14)');
      c.fillStyle = sg; c.fillRect(bb.x0, bb.y0, bb.x1 - bb.x0, bb.y1 - bb.y0);
      if (bed.style === 'rows') {
        // a furrow in front of each hedge row: a shaded trench under a lit ridge
        const rows = bedRows(bed), sh = G.shapeBounds(s);
        for (let i = 0; i < rows.at.length; i++) {
          const q = rows.at[i] + Math.min(5.5, rows.gap * 0.24);
          if (rows.horizontal) {
            c.fillStyle = 'rgba(168,118,78,0.32)'; c.fillRect(sh.x, q - 2.6, sh.w, 1.6);
            c.fillStyle = 'rgba(58,34,20,0.3)'; c.fillRect(sh.x, q - 0.6, sh.w, 2.6);
          } else {
            c.fillStyle = 'rgba(58,34,20,0.3)'; c.fillRect(rows.at[i] + rows.gap / 2 - 1.3, sh.y, 2.6, sh.h);
          }
        }
      }
      G.traceShape(c, s);
      c.strokeStyle = 'rgba(52,32,18,0.3)'; c.lineWidth = 6; c.stroke();
      c.restore();
      paintBedEdge(c, bed);
    }
    if (!any) return;
    for (const k of ['mulchDark', 'mulchLight', 'mulchFleck', 'coverShade', 'coverA', 'coverB', 'coverHi']) layers[k].draw(c, R, b);
    for (const k of ['edgeShadow', 'edgeStone', 'edgeStone2', 'edgeHi']) layers[k].draw(c, R, b);
  }
  function paintBedEdge(c, bed) {
    const s = bed.shape;
    if (bed.edge === 'brick' && s.type === 'rect') {
      const bw = 6, bh = 3;
      c.fillStyle = '#7f3d2c';
      c.fillRect(s.x - bh - 0.5, s.y - bh - 0.5, s.w + bh * 2 + 1, s.h + bh * 2 + 1);
      c.fillStyle = COL.soil; c.fillRect(s.x, s.y, s.w, s.h);
      const brick = (x, y, w, h, i) => { c.fillStyle = i % 3 === 0 ? '#b45a40' : i % 3 === 1 ? '#c46a4c' : '#a54f37'; c.fillRect(x + 0.3, y + 0.3, w - 0.6, h - 0.6); };
      let i = 0;
      for (let x = s.x - bh; x < s.x + s.w + bh; x += bw) { brick(x, s.y - bh, Math.min(bw, s.x + s.w + bh - x), bh, i++); brick(x, s.y + s.h, Math.min(bw, s.x + s.w + bh - x), bh, i++); }
      for (let y = s.y; y < s.y + s.h; y += bw) { brick(s.x - bh, y, bh, Math.min(bw, s.y + s.h - y), i++); brick(s.x + s.w, y, bh, Math.min(bw, s.y + s.h - y), i++); }
      c.fillStyle = 'rgba(255,220,190,0.25)';
      c.fillRect(s.x - bh, s.y - bh, s.w + bh * 2, 0.7);
    } else if (bed.edge === 'wood') {
      G.traceShape(c, s);
      c.strokeStyle = COL.woodDark; c.lineWidth = 4.2; c.stroke();
      c.strokeStyle = '#a87a4a'; c.lineWidth = 2.6; c.stroke();
      c.strokeStyle = 'rgba(255,228,180,0.35)'; c.lineWidth = 0.7; c.stroke();
      if (s.type === 'rect') {
        c.fillStyle = COL.woodDark;
        for (let x = s.x; x <= s.x + s.w + 0.1; x += Math.max(24, s.w / Math.round(s.w / 40))) { c.fillRect(x - 1.6, s.y - 1.6, 3.2, 3.2); c.fillRect(x - 1.6, s.y + s.h - 1.6, 3.2, 3.2); }
      }
    }
  }

  // ------------------------------------------------- baked contact shade
  function paintContactShade(c, R) {
    const ao = (x, y, rx, ry, a) => {
      if (x + rx < R.x0 || x - rx > R.x1 || y + ry < R.y0 || y - ry > R.y1) return;
      c.globalAlpha = a; c.drawImage(aoSprite, x - rx, y - ry, rx * 2, ry * 2);
    };
    for (const t of L.trees) {
      if (t.kind === 'bush') ao(t.x, t.y + 1, t.r * 1.2, t.r * 0.5, 0.7);
      else ao(t.x, t.y + 1, t.r * (t.kind === 'pine' ? 0.4 : 0.55), t.r * 0.2, 0.9);
    }
    for (const h of L.houses) { ao(h.x, h.y - 2, h.w * 0.62, 12, 0.85); ao(h.x, h.y - h.depth / 2, h.w * 0.62, h.depth * 0.62, 0.35); }
    for (const p of L.props) {
      const r = PROP_SHADOW[p.kind];
      if (r && r.ao) ao(p.x, p.y, r.rx * 1.25, Math.max(3, r.rx * 0.45), 0.75);
    }
    c.globalAlpha = 1;
  }

  // ================================================================= tiles
  const tileMaps = new Map();            // bucket → Map<index, tile>
  const FALLBACK_BUCKETS = [3, 2, 1.5, 1]; // coarser tiles that can stand in while a tile paints
  /** World units per tile: small enough that one tile paints within a frame's budget. */
  function tileWorld(b) { return b <= 2 ? 256 : 128; }
  function groundBucket(view) { return Math.min(BH.sprites.bucket(view.scale), maxBucket(view)); }
  function tileMap(b) { let m = tileMaps.get(b); if (!m) { m = new Map(); m.sprites = m; tileMaps.set(b, m); } return m; }

  function renderTile(b, tx, ty) {
    const t0 = now();
    const T = tileWorld(b), px = Math.round(T * b) + TILE_PAD * 2;
    const canvas = BH.makeCanvas(px, px), c = canvas.getContext('2d');
    const x0 = tx * T - TILE_PAD / b, y0 = ty * T - TILE_PAD / b;
    c.setTransform(b, 0, 0, b, -x0 * b, -y0 * b);
    paintRegion(c, { x0, y0, x1: x0 + px / b, y1: y0 + px / b }, b);
    const map = tileMap(b), key = ty * 256 + tx;
    const tm = stats.tileMs[b] || (stats.tileMs[b] = { n: 0, total: 0, max: 0 });
    const t = { canvas, owner: map, key, bytes: px * px * 4, x: x0, y: y0, size: px / b };
    map.set(key, t);
    groundLRU.add(t);
    stats.tilesBuilt++;
    const dt = now() - t0;
    tm.n++; tm.total += dt; tm.max = Math.max(tm.max, dt);
    return t;
  }
  function buildOverview() {
    overview = BH.makeCanvas(Math.ceil(W * OVERVIEW_SCALE), Math.ceil(H * OVERVIEW_SCALE));
    const c = overview.getContext('2d');
    c.setTransform(OVERVIEW_SCALE, 0, 0, OVERVIEW_SCALE, 0, 0);
    paintRegion(c, { x0: 0, y0: 0, x1: W, y1: H }, OVERVIEW_SCALE);
  }
  function drawOverviewRect(ctx, x0, y0, x1, y1) {
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
    if (x1 <= x0 || y1 <= y0) return;
    const k = OVERVIEW_SCALE;
    ctx.drawImage(overview, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k, x0, y0, x1 - x0, y1 - y0);
  }
  /** Draw the best cached stand-in for a missing tile: a coarser tile, else the overview. */
  function drawTileFallback(ctx, b, tx, ty, T) {
    const wx = tx * T, wy = ty * T;
    for (const bb of FALLBACK_BUCKETS) {
      if (bb >= b) continue;
      const T2 = tileWorld(bb), m = tileMaps.get(bb);
      if (!m) continue;
      const t2 = m.get(Math.floor(wy / T2) * 256 + Math.floor(wx / T2));
      if (!t2) continue;
      const k = t2.canvas.width / t2.size;
      ctx.drawImage(t2.canvas, (wx - t2.x) * k, (wy - t2.y) * k, T * k, T * k, wx, wy, T, T);
      return;
    }
    drawOverviewRect(ctx, wx, wy, wx + T, wy + T);
  }
  function drawGroundTiles(ctx, view, b) {
    const T = tileWorld(b), map = tileMap(b);
    const cols = Math.ceil(W / T), rows = Math.ceil(H / T);
    const tx0 = Math.max(0, Math.floor(view.left / T)), tx1 = Math.min(cols - 1, Math.floor(view.right / T));
    const ty0 = Math.max(0, Math.floor(view.top / T)), ty1 = Math.min(rows - 1, Math.floor(view.bottom / T));
    const cx = (view.left + view.right) / 2, cy = (view.top + view.bottom) / 2;
    // paint missing tiles nearest the centre first (within budget)
    let missing = 0;
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (!map.get(ty * 256 + tx)) missing++;
    while (missing > 0 && budget.ground < GROUND_BUDGET_MS) {
      let best = -1, bd = Infinity;
      for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
          if (map.get(ty * 256 + tx)) continue;
          const d = Math.abs((tx + 0.5) * T - cx) + Math.abs((ty + 0.5) * T - cy);
          if (d < bd) { bd = d; best = ty * 256 + tx; }
        }
      }
      const t0 = now();
      renderTile(b, best % 256, (best / 256) | 0);
      budget.ground += now() - t0;
      missing--;
    }
    let complete = true;
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const t = map.get(ty * 256 + tx);
        if (t) { groundLRU.touch(t); ctx.drawImage(t.canvas, t.x, t.y, t.size, t.size); } else { drawTileFallback(ctx, b, tx, ty, T); complete = false; }
      }
    }
    // spare budget: prefetch the ring around the view so panning finds tiles ready
    if (budget.ground < GROUND_BUDGET_MS * 0.5) {
      for (let ty = Math.max(0, ty0 - 1); ty <= Math.min(rows - 1, ty1 + 1); ty++) {
        for (let tx = Math.max(0, tx0 - 1); tx <= Math.min(cols - 1, tx1 + 1); tx++) {
          if (map.get(ty * 256 + tx)) continue;
          const t0 = now(); renderTile(b, tx, ty); budget.ground += now() - t0;
          return complete;
        }
      }
    }
    return complete;
  }
  /** Ground of the view into ctx: the overview image far out, cached tiles nearer.
   *  → false while a stand-in still covers a tile that has not been painted yet. */
  function paintGround(ctx, view, b) {
    if (b <= OVERVIEW_SCALE + 1e-6) { drawOverviewRect(ctx, view.left - 2, view.top - 2, view.right + 2, view.bottom + 2); return true; }
    return drawGroundTiles(ctx, view, b);
  }

  // =========================================================== water FX
  const glints = [];
  const ripples = [];
  let rippleClock = 0;
  function buildWaterFX() {
    const rng = BH.makeRng((L.seed ^ 0x61a55) >>> 0), pd = L.water.pond;
    for (let tries = 0; glints.length < 46 && tries < 600; tries++) {
      const a = rng() * TAU, r = Math.sqrt(rng()) * 0.88;
      const x = pd.x + Math.cos(a) * pd.rx * r, y = pd.y + Math.sin(a) * pd.ry * r;
      if ((L.water.lilies || []).some((l) => Math.hypot(l.x - x, l.y - y) < l.r + 5)) continue;
      glints.push({ x, y, ph: rng() * TAU, sp: 0.5 + rng() * 1.1, len: 2.5 + rng() * 5 });
    }
    for (let i = 0; i < RIPPLE_MAX; i++) ripples.push({ x: 0, y: 0, age: 1, life: 1, active: false });
  }
  function spawnRipple(rng) {
    const pd = L.water.pond;
    for (let i = 0; i < ripples.length; i++) {
      const r = ripples[i];
      if (r.active) continue;
      for (let k = 0; k < 6; k++) {
        const a = rng() * TAU, d = Math.sqrt(rng()) * 0.85;
        r.x = pd.x + Math.cos(a) * pd.rx * d; r.y = pd.y + Math.sin(a) * pd.ry * d;
        if (!(L.water.lilies || []).some((l) => Math.hypot(l.x - r.x, l.y - r.y) < l.r + 3)) break;
      }
      r.age = 0; r.life = 2.2 + rng() * 1.6; r.active = true;
      return;
    }
  }
  function updateWaterFX(dtv) {
    const env = BH.Env || {};
    const rate = 0.5 + (env.rain || 0) * 14; // ripples per second (rain rings when it pours)
    rippleClock += dtv * rate;
    while (rippleClock > 1) { rippleClock -= 1; spawnRipple(Math.random); }
    for (let i = 0; i < ripples.length; i++) {
      const r = ripples[i];
      if (!r.active) continue;
      r.age += dtv;
      if (r.age >= r.life) r.active = false;
    }
  }
  function drawWaterFX(ctx, view) {
    const t = view.time, env = BH.Env || {};
    const light = env.light === undefined ? 1 : env.light;
    const night = env.darkness || 0;
    if (overlaps(geo.pondBounds, view.left, view.top, view.right, view.bottom)) {
      // sun glints by day, pale moon glints when the moon is up, drifting with the breeze
      const wind = envWind(), clear = 1 - (env.cloud || 0) * 0.7;
      const moonUp = env.moon && env.moon.altitude > 0 ? clamp(env.moon.altitude * 2.5, 0, 1) : 0;
      const k = clamp(light * clear, 0, 1) * 0.75 + night * moonUp * clear * 0.6;
      if (k > 0.03) {
        ctx.lineWidth = 0.9;
        ctx.strokeStyle = night > 0.5 ? 'rgba(220,232,255,1)' : 'rgba(255,255,245,1)';
        // three brightness bands (one stroke each) as every glint twinkles on its own phase
        for (let band = 0; band < 3; band++) {
          ctx.globalAlpha = k * (0.35 + band * 0.25);
          ctx.beginPath();
          for (let i = 0; i < glints.length; i++) {
            const g = glints[i], s = Math.sin(t * g.sp + g.ph);
            if (s < 0.35 + band * 0.2 || s >= 0.55 + band * 0.2 + (band === 2 ? 1 : 0)) continue;
            const dx = Math.sin(t * 0.21 + g.ph) * 2.5 + wind.x * 0.05 * Math.sin(t * 0.5 + g.ph);
            ctx.moveTo(g.x + dx - g.len / 2, g.y); ctx.lineTo(g.x + dx + g.len / 2, g.y);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = 'rgba(235,248,250,1)'; ctx.lineWidth = 0.7;
      for (let i = 0; i < ripples.length; i++) {
        const r = ripples[i];
        if (!r.active) continue;
        const u = r.age / r.life, rad = 1.5 + u * 11;
        ctx.globalAlpha = (1 - u) * 0.45;
        ctx.beginPath(); ctx.ellipse(r.x, r.y, rad, rad * 0.45, 0, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // stream flow: light dashes travelling downstream
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(236,250,252,0.55)';
    const FLOW = 8, GAP = 12; // samples per second downstream, samples between dashes
    for (const g of geo.streams) {
      if (!overlaps(geo.bounds.get(g.s), view.left, view.top, view.right, view.bottom)) continue;
      ctx.beginPath();
      const shift = (t * FLOW) % GAP;
      for (let lane = -1; lane <= 1; lane++) {
        const off = lane * g.s.width * 0.25;
        for (let i = Math.floor(shift + lane * 4 + GAP) % GAP; i < g.n - 4; i += GAP) {
          const x = g.px[i] + g.nx[i] * off, y = g.py[i] + g.ny[i] * off;
          if (x < view.left - 10 || x > view.right + 10 || y < view.top - 10 || y > view.bottom + 10) continue;
          ctx.moveTo(x, y); ctx.lineTo(g.px[i + 3] + g.nx[i + 3] * off, g.py[i + 3] + g.ny[i + 3] * off);
        }
      }
      ctx.stroke();
    }
  }

  // ================================================================= trees
  const TREE_BOX = { // sprite box in units of r: [left, top, right, bottom] around the base
    oak: [1.18, 2.3, 1.18, 0.15], fruit: [1.15, 2.1, 1.15, 0.15], pine: [0.85, 3.0, 0.85, 0.12],
    birch: [1.05, 2.55, 1.05, 0.12], willow: [1.3, 2.25, 1.3, 0.12], bush: [1.3, 1.55, 1.3, 0.25],
  };
  const TREE_SHADOW = { // canopy centre height & radius (× r) for cast shadows (pines cast a cone)
    oak: [1.25, 0.95], fruit: [1.08, 0.92], birch: [1.55, 0.72], willow: [1.15, 1.1], bush: [0.55, 1.0],
  };
  const SWAY = { oak: 1, fruit: 1.1, pine: 0.55, birch: 1.35, willow: 1.25, bush: 0.6 };
  /** Smallest crown sway amplitude (device px) worth a skewed blit: [far view or reduced quality, otherwise]. */
  const SWAY_MIN_PX = [1.0, 0.25];

  function Tree(t) {
    this.kind = 'tree'; this.t = t; this.x = t.x; this.y = t.y; this.r = t.r;
    const bx = TREE_BOX[t.kind] || TREE_BOX.oak;
    this.box = { w: (bx[0] + bx[2]) * t.r, h: (bx[1] + bx[3]) * t.r, ox: bx[0] * t.r, oy: bx[1] * t.r };
    this.sprites = new Map();
    this.bx0 = t.x - bx[0] * t.r; this.bx1 = t.x + bx[2] * t.r; this.by0 = t.y - bx[1] * t.r; this.by1 = t.y + bx[3] * t.r;
    this.phase = M.hash(t.seed) * TAU; this.freq = 0.55 + M.hash(t.seed + 7) * 0.35;
    this.sway = SWAY[t.kind] || 1;
    if (t.kind === 'birch' || t.kind === 'willow') this.shadowPasses = SP_SOFT; // airy crowns cast lighter shade
  }
  Tree.prototype.paint = function (c) { paintTree(c, this.t); };
  Tree.prototype.draw = function (ctx, view) {
    const s = spriteFor(this, objBucket(view));
    const wind = envWind(), str = wind.strength || 0, gust = wind.gust || 0, t = view.time;
    const amp = 0.003 + 0.012 * str + 0.018 * gust;
    // A skewed blit takes the slow, non-axis-aligned raster path (about 2× a plain one). When
    // the swaying crown would move by less than about a pixel the motion can't be seen, so the
    // tree is blitted upright: in calm weather that is every tree of the whole-garden view.
    if (this.sway * amp * this.box.oy * view.scale < SWAY_MIN_PX[view.lod > 0 && quality < 1 ? 1 : 0]) { blit(ctx, s, this.x, this.y); return; }
    const osc = Math.sin(t * this.freq + this.phase) + 0.4 * Math.sin(t * this.freq * 2.3 + this.phase * 1.7);
    const lean = (wind.x >= 0 ? 1 : -1) * (0.006 + 0.03 * str + 0.02 * gust);
    // skew x by height: the base stays planted while the crown leans and sways downwind
    const sk = -this.sway * (lean + osc * amp);
    setSkew(ctx, this.x, this.y, sk);
    ctx.drawImage(s.canvas, -s.ox, -s.oy, s.w, s.h);
    restoreBase(ctx);
  };
  Tree.prototype.shadowPasses = SP_SOLID;
  Tree.prototype.traceShadow = function (sc, sx, sy, len) {
    const t = this.t, r = t.r;
    const nx = len > 1e-3 ? -sy / len : 1, ny = len > 1e-3 ? sx / len : 0;
    if (t.kind === 'pine') {
      const bw = r * 0.74, h0 = r * 0.45, h1 = r * 2.9, bx = t.x + sx * h0, by = t.y + sy * h0;
      HX[0] = bx + nx * bw; HY[0] = by + ny * bw; HX[1] = t.x + sx * h1; HY[1] = t.y + sy * h1; HX[2] = bx - nx * bw; HY[2] = by - ny * bw;
      polyCW(sc, 3);
      ellipseCW(sc, bx, by, bw, bw * 0.75, 0);
      return;
    }
    const k = TREE_SHADOW[t.kind] || TREE_SHADOW.oak, hc = r * k[0], rc = r * k[1];
    const cx = t.x + sx * hc, cy = t.y + sy * hc;
    // the crown's shade pools on the ground as a squashed ellipse, drawn out toward the shadow
    shadowBlob(sc, cx, cy, rc, rc * FOOT_SQUASH, sx, sy, 0.32 * len);
    if (t.kind !== 'bush') {
      const tw = r * 0.1;
      HX[0] = t.x + nx * tw; HY[0] = t.y + ny * tw; HX[1] = cx + nx * tw; HY[1] = cy + ny * tw;
      HX[2] = cx - nx * tw; HY[2] = cy - ny * tw; HX[3] = t.x - nx * tw; HY[3] = t.y - ny * tw;
      polyCW(sc, 4);
    }
  };

  // ---- transforms for animated blits: main's world matrix is captured once
  // per frame as plain numbers, so per-object transforms allocate nothing.
  const BASE = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, frame: -1 };
  function captureBase(ctx) {
    const fr = BH.view ? BH.view.frame : 0;
    if (BASE.frame === fr) return;
    const m = ctx.getTransform();
    BASE.a = m.a; BASE.b = m.b; BASE.c = m.c; BASE.d = m.d; BASE.e = m.e; BASE.f = m.f; BASE.frame = fr;
  }
  /** World matrix · translate(x, y) · skewX(sk): the base stays put, the top leans. */
  function setSkew(ctx, x, y, sk) {
    captureBase(ctx);
    const B = BASE;
    ctx.setTransform(B.a, B.b, B.a * sk + B.c, B.b * sk + B.d, B.a * x + B.c * y + B.e, B.b * x + B.d * y + B.f);
  }
  /** World matrix · translate(x, y) · rotate(r). */
  function setRotate(ctx, x, y, r) {
    captureBase(ctx);
    const B = BASE, cs = Math.cos(r), sn = Math.sin(r);
    ctx.setTransform(B.a * cs + B.c * sn, B.b * cs + B.d * sn, B.c * cs - B.a * sn, B.d * cs - B.b * sn, B.a * x + B.c * y + B.e, B.b * x + B.d * y + B.f);
  }
  function restoreBase(ctx) { const B = BASE; ctx.setTransform(B.a, B.b, B.c, B.d, B.e, B.f); }

  // ---- tree painters (local coords: base at origin, up is −y)
  const GREENS = {
    oak: ['#9ccc62', '#5f9445', '#2f6235', '#bfe07e'],
    fruit: ['#b4da7c', '#79ad58', '#46793c', '#d6ef9a'],
    willow: ['#b7da7a', '#7fae55', '#4a7a3a', '#d0eb94'],
    birch: ['#c4e07e', '#8fbd5a', '#5a8a3e', '#e0f2a0'],
    bush: ['#8fc45c', '#558c41', '#2e5f33', '#b0da78'],
    pine: ['#5f9a5c', '#3c6e48', '#244a35', '#86b977'],
  };
  function tint(hex, rng, amt) { const u = (rng() * 2 - 1) * amt; return u > 0 ? C.mix(hex, '#e8e070', u) : C.mix(hex, '#2a5a5a', -u); }
  function treePalette(kind, rng) { return GREENS[kind].map((h) => tint(h, rng, 0.12)); }

  function paintTrunk(c, x0, y0, x1, y1, w0, w1, rng, bark) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    c.beginPath();
    c.moveTo(x0 + nx * w0 * 1.5, y0 + ny * w0 * 0.3 + 1);
    c.quadraticCurveTo(x0 + nx * w0 * 0.6, y0 - 2, x0 + nx * w0 * 0.55 + dx * 0.2, y0 + dy * 0.2);
    c.lineTo(x1 + nx * w1 * 0.5, y1);
    c.lineTo(x1 - nx * w1 * 0.5, y1);
    c.lineTo(x0 - nx * w0 * 0.55 + dx * 0.2, y0 + dy * 0.2);
    c.quadraticCurveTo(x0 - nx * w0 * 0.6, y0 - 2, x0 - nx * w0 * 1.5, y0 - ny * w0 * 0.3 + 1);
    c.closePath();
    const g = c.createLinearGradient(x0 - w0, 0, x0 + w0, 0);
    g.addColorStop(0, bark[0]); g.addColorStop(0.45, bark[1]); g.addColorStop(1, bark[2]);
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(40,24,12,0.35)'; c.lineWidth = Math.max(0.4, w0 * 0.08);
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const u = (rng() - 0.5) * w0 * 0.8, a = rng() * 0.6, b2 = 0.3 + rng() * 0.5;
      c.moveTo(x0 + u + dx * a, y0 + dy * a); c.lineTo(x0 + u * 0.8 + dx * b2, y0 + dy * b2);
    }
    c.stroke();
  }

  /** Layered canopy: dark mass, lit clusters, leaf dabs, underside shade. */
  function paintCanopy(c, blobs, pal, rng, r, dabs) {
    c.fillStyle = pal[2];
    c.beginPath();
    for (const q of blobs) blob(c, q[0] + r * 0.05, q[1] + r * 0.07, q[2] * 1.02, q[2] * 0.95, rng, 0.08, 11);
    c.fill();
    for (const q of blobs) {
      c.fillStyle = litGradient(c, q[0], q[1], q[2], pal[0], pal[1], pal[2]);
      c.beginPath(); blob(c, q[0], q[1], q[2], q[2] * 0.92, rng, 0.1, 11); c.fill();
    }
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const q of blobs) { x0 = Math.min(x0, q[0] - q[2]); x1 = Math.max(x1, q[0] + q[2]); y0 = Math.min(y0, q[1] - q[2]); y1 = Math.max(y1, q[1] + q[2]); }
    c.save();
    c.beginPath();
    for (const q of blobs) { c.moveTo(q[0] + q[2], q[1]); c.ellipse(q[0], q[1], q[2], q[2] * 0.92, 0, 0, TAU); }
    c.clip();
    // leaf dabs: light on the upper-left, dark lower-right
    const cxm = (x0 + x1) / 2, cym = (y0 + y1) / 2, ds = r * 0.07;
    for (let pass = 0; pass < 2; pass++) {
      c.fillStyle = pass ? pal[3] : pal[2];
      c.globalAlpha = pass ? 0.75 : 0.45;
      c.beginPath();
      for (let i = 0; i < dabs; i++) {
        const x = x0 + rng() * (x1 - x0), y = y0 + rng() * (y1 - y0);
        const lit = (cxm - x) / (x1 - x0) + (cym - y) / (y1 - y0);
        if (pass ? lit < 0.05 + rng() * 0.3 : lit > -0.05 - rng() * 0.3) continue;
        const s = ds * (0.6 + rng() * 0.8), a = rng() * TAU;
        c.moveTo(x + s, y); c.ellipse(x, y, s, s * 0.62, a, 0, TAU);
      }
      c.fill();
    }
    c.globalAlpha = 1;
    const ug = c.createLinearGradient(0, cym, 0, y1);
    ug.addColorStop(0, 'rgba(20,50,25,0)'); ug.addColorStop(1, 'rgba(20,50,25,0.32)');
    c.fillStyle = ug; c.fillRect(x0, cym, x1 - x0, y1 - cym);
    c.restore();
  }

  function paintTree(c, t) {
    const rng = BH.makeRng(t.seed >>> 0), r = t.r;
    const bark = ['#a47a52', '#7a5434', '#4e321e'];
    const pal = treePalette(t.kind === 'fruit' ? 'fruit' : t.kind, rng);
    if (t.kind === 'pine') return paintPine(c, r, rng, pal);
    if (t.kind === 'birch') return paintBirch(c, r, rng, pal);
    if (t.kind === 'willow') return paintWillow(c, r, rng, pal, bark);
    if (t.kind === 'bush') return paintBush(c, r, rng, pal);
    const fruit = t.kind === 'fruit', cy = -r * (fruit ? 1.08 : 1.25);
    paintTrunk(c, 0, 0, (rng() - 0.5) * r * 0.1, cy + r * 0.3, r * (fruit ? 0.16 : 0.2), r * 0.1, rng, bark);
    // a couple of limbs disappearing into the crown
    c.strokeStyle = bark[1]; c.lineWidth = r * 0.07;
    c.beginPath();
    c.moveTo(0, cy + r * 0.45); c.quadraticCurveTo(-r * 0.2, cy + r * 0.2, -r * 0.42, cy + r * 0.02);
    c.moveTo(0, cy + r * 0.4); c.quadraticCurveTo(r * 0.18, cy + r * 0.2, r * 0.38, cy - r * 0.05);
    c.stroke();
    const blobs = [[0, cy, r * 0.62]];
    const n = (fruit ? 8 : 10) + ((rng() * 5) | 0);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rng() * 0.5, d = r * (0.3 + rng() * 0.32);
      blobs.push([Math.cos(a) * d, cy + Math.sin(a) * d * 0.78, r * (0.34 + rng() * 0.2)]);
    }
    blobs.sort((a, b) => a[1] - b[1]);
    paintCanopy(c, blobs, pal, rng, r, fruit ? 70 : 120);
    if (fruit && t.blossom) paintBlossom(c, blobs, r, rng);
  }
  function paintBlossom(c, blobs, r, rng) {
    const s = r * 0.06;
    for (const col of ['#f7c4d8', '#fff4f7', '#f3a9c5']) {
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < 46; i++) {
        const q = blobs[(rng() * blobs.length) | 0];
        const a = rng() * TAU, d = Math.sqrt(rng()) * q[2] * 0.85;
        const x = q[0] + Math.cos(a) * d - q[2] * 0.15, y = q[1] + Math.sin(a) * d * 0.9 - q[2] * 0.15;
        for (let k = 0; k < 5; k++) { const pa = (k / 5) * TAU; c.moveTo(x + Math.cos(pa) * s * 0.7 + s * 0.45, y + Math.sin(pa) * s * 0.7); c.arc(x + Math.cos(pa) * s * 0.7, y + Math.sin(pa) * s * 0.7, s * 0.45, 0, TAU); }
      }
      c.fill();
    }
    c.fillStyle = '#f2c94c';
    c.beginPath();
    for (let i = 0; i < 30; i++) { const q = blobs[(rng() * blobs.length) | 0]; const x = q[0] + (rng() - 0.6) * q[2], y = q[1] + (rng() - 0.6) * q[2]; c.moveTo(x + s * 0.3, y); c.arc(x, y, s * 0.3, 0, TAU); }
    c.fill();
  }
  function paintPine(c, r, rng, pal) {
    const bark = ['#8a6243', '#6a4630', '#3f2a1c'];
    paintTrunk(c, 0, 0, 0, -r * 0.9, r * 0.16, r * 0.1, rng, bark);
    const tiers = 4 + ((rng() * 2) | 0), top = -r * 2.95, base = -r * 0.42;
    for (let i = 0; i < tiers; i++) {
      const u = i / (tiers - 1);
      const yb = base + (top + r * 0.75 - base) * u, hw = r * (0.78 - u * 0.5), ht = r * (0.95 - u * 0.25);
      const ya = yb - ht;
      // tier silhouette: apex, curved flanks, scalloped drooping skirt
      c.beginPath();
      c.moveTo(0, ya);
      c.quadraticCurveTo(-hw * 0.45, yb - ht * 0.45, -hw, yb);
      const sc = 4 + ((rng() * 2) | 0);
      for (let k = 0; k < sc; k++) {
        const xa = -hw + (2 * hw * (k + 1)) / sc, xm = xa - hw / sc;
        c.quadraticCurveTo(xm, yb + r * 0.09 + rng() * r * 0.04, xa, yb + (k === sc - 1 ? 0 : -r * 0.02));
      }
      c.quadraticCurveTo(hw * 0.45, yb - ht * 0.45, 0, ya);
      c.closePath();
      const g = c.createLinearGradient(-hw, 0, hw, 0);
      g.addColorStop(0, pal[0]); g.addColorStop(0.42, pal[1]); g.addColorStop(1, pal[2]);
      c.fillStyle = g; c.fill();
      c.save(); c.clip();
      const sg = c.createLinearGradient(0, yb - ht * 0.35, 0, yb + r * 0.1);
      sg.addColorStop(0, 'rgba(15,40,30,0)'); sg.addColorStop(1, 'rgba(15,40,30,0.4)');
      c.fillStyle = sg; c.fillRect(-hw, yb - ht * 0.35, hw * 2, ht * 0.5);
      // needle sprays slant outward from the trunk axis (chevrons along the tier, not
      // parallel dashes that read as rain): pale on the lit left, darker on the right
      c.lineWidth = r * 0.024;
      for (let pass = 0; pass < 2; pass++) {
        c.strokeStyle = pass ? pal[1] : pal[3]; c.globalAlpha = pass ? 0.3 : 0.38;
        c.beginPath();
        for (let k = 0; k < 9; k++) {
          const u = rng(), x = pass ? hw * (0.05 + u * 0.8) : -hw * (0.1 + u * 0.8), y = ya + ht * 0.32 + rng() * ht * 0.6;
          if (Math.abs(x) > (y - ya) / ht * hw * 0.95) continue;   // keep inside the tier's flanks
          const side = x < 0 ? -1 : 1, len = 0.6 + rng() * 0.8;
          c.moveTo(x, y); c.lineTo(x + side * r * 0.06 * len, y + r * 0.085 * len);
          c.moveTo(x, y); c.lineTo(x + side * r * 0.02 * len, y + r * 0.1 * len);
        }
        c.stroke();
      }
      c.restore();
      c.globalAlpha = 1;
    }
  }
  function paintBirch(c, r, rng, pal) {
    const trunks = rng() < 0.5 ? 2 : 1;
    for (let k = 0; k < trunks; k++) {
      const lean = (k - (trunks - 1) / 2) * r * 0.25 + (rng() - 0.5) * r * 0.1, w = r * (k ? 0.1 : 0.13), top = -r * (2.1 - k * 0.25);
      c.beginPath();
      c.moveTo(-w, 0); c.quadraticCurveTo(lean * 0.3 - w, top * 0.5, lean - w * 0.4, top);
      c.lineTo(lean + w * 0.4, top); c.quadraticCurveTo(lean * 0.3 + w, top * 0.5, w, 0); c.closePath();
      const g = c.createLinearGradient(-w, 0, w, 0);
      g.addColorStop(0, '#fbfaf4'); g.addColorStop(0.6, '#e9e6da'); g.addColorStop(1, '#b9b4a4');
      c.fillStyle = g; c.fill();
      c.fillStyle = '#3a3530';
      for (let i = 0; i < 9; i++) {
        const u = 0.08 + rng() * 0.8, x = lean * 0.3 * u * 2 + (rng() - 0.5) * w;
        c.fillRect(x - w * 0.5, top * u, w * (0.4 + rng() * 0.7), r * 0.025 + rng() * r * 0.02);
      }
      c.strokeStyle = '#4e463c'; c.lineWidth = r * 0.025;
      c.beginPath();
      for (let i = 0; i < 4; i++) { const y = top * (0.55 + rng() * 0.4), s = rng() < 0.5 ? -1 : 1; c.moveTo(lean * 0.6, y); c.quadraticCurveTo(lean * 0.6 + s * r * 0.2, y - r * 0.1, lean * 0.6 + s * r * 0.45, y - r * 0.25); }
      c.stroke();
    }
    // airy crown: separated small clusters, see-through gaps
    const blobs = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + rng() * 0.6, d = r * (0.25 + rng() * 0.38);
      blobs.push([Math.cos(a) * d * 0.95, -r * 1.65 + Math.sin(a) * d * 0.85, r * (0.24 + rng() * 0.14)]);
    }
    blobs.push([0, -r * 1.9, r * 0.3]);
    blobs.sort((a, b) => a[1] - b[1]);
    for (const q of blobs) {
      c.fillStyle = pal[2]; c.globalAlpha = 0.9;
      c.beginPath(); blob(c, q[0] + r * 0.03, q[1] + r * 0.04, q[2], q[2] * 0.85, rng, 0.2, 10); c.fill();
      c.globalAlpha = 1;
      c.fillStyle = litGradient(c, q[0], q[1], q[2], pal[0], pal[1], pal[2]);
      c.beginPath(); blob(c, q[0], q[1], q[2] * 0.92, q[2] * 0.78, rng, 0.22, 10); c.fill();
      c.fillStyle = pal[3];
      c.beginPath();
      for (let i = 0; i < 10; i++) { const x = q[0] - q[2] * 0.6 + rng() * q[2] * 0.9, y = q[1] - q[2] * 0.6 + rng() * q[2] * 0.7, s = r * 0.04; c.moveTo(x + s, y); c.ellipse(x, y, s, s * 0.6, rng() * 3, 0, TAU); }
      c.fill();
    }
  }
  function paintWillow(c, r, rng, pal, bark) {
    paintTrunk(c, 0, 0, r * 0.05, -r * 1.0, r * 0.28, r * 0.16, rng, bark);
    const domeY = -r * 1.42;
    const blobs = [[0, domeY, r * 0.66]];
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI, d = r * (0.4 + rng() * 0.2); blobs.push([Math.cos(a) * d * 1.25, domeY + Math.sin(a) * d * 0.55 + r * 0.1, r * (0.3 + rng() * 0.14)]); }
    blobs.sort((a, b) => a[1] - b[1]);
    // back fronds, dome, then front fronds hanging nearly to the ground
    const fronds = (count, colIdx, alpha, front) => {
      c.strokeStyle = pal[colIdx]; c.globalAlpha = alpha; c.lineWidth = r * 0.045;
      c.beginPath();
      for (let i = 0; i < count; i++) {
        const u = rng() * 2 - 1, x = u * r * 1.05, y = domeY + r * (front ? 0.05 : -0.25) + Math.abs(u) * r * 0.25 + rng() * r * 0.2;
        const len = r * (front ? 0.75 + rng() * 0.55 : 0.6 + rng() * 0.5) * (1 - Math.abs(u) * 0.25), out = u * r * 0.18;
        c.moveTo(x, y); c.quadraticCurveTo(x + out, y + len * 0.4, x + out * 1.4, y + len);
      }
      c.stroke(); c.globalAlpha = 1;
    };
    fronds(40, 2, 0.9, false);
    paintCanopy(c, blobs, pal, rng, r, 60);
    fronds(34, 1, 0.95, true);
    fronds(26, 0, 0.9, true);
    fronds(12, 3, 0.8, true);
  }
  function paintBush(c, r, rng, pal) {
    const blobs = [];
    const n = 4 + ((rng() * 3) | 0);
    for (let i = 0; i < n; i++) blobs.push([(i / (n - 1) - 0.5) * r * 1.3 + (rng() - 0.5) * r * 0.2, -r * (0.45 + rng() * 0.35), r * (0.45 + rng() * 0.2)]);
    blobs.push([0, -r * 0.85, r * 0.55]);
    blobs.sort((a, b) => a[1] - b[1]);
    paintCanopy(c, blobs, pal, rng, r, 40);
    const u = rng();
    if (u < 0.55) {
      const col = u < 0.2 ? '#f7f2ea' : u < 0.38 ? '#f2a6c4' : u < 0.48 ? '#c9302c' : '#f4d24a';
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < 18; i++) { const q = blobs[(rng() * blobs.length) | 0], a = rng() * TAU, d = Math.sqrt(rng()) * q[2] * 0.8, s = r * 0.07; c.moveTo(q[0] + Math.cos(a) * d + s, q[1] + Math.sin(a) * d * 0.9); c.arc(q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d * 0.9, s, 0, TAU); }
      c.fill();
    }
  }

  // ================================================================ houses
  const ROOF = {
    terracotta: { base: '#c8553d', light: '#e4805f', dark: '#97392a', line: 'rgba(90,30,20,0.45)', ridge: '#a8432f' },
    thatch: { base: '#d6ae58', light: '#efd18c', dark: '#a07a36', line: 'rgba(110,80,30,0.45)', ridge: '#b48a3e' },
    slate: { base: '#6b7a8f', light: '#8d9db2', dark: '#4a5668', line: 'rgba(30,38,52,0.45)', ridge: '#566275' },
  };
  const SHUTTERS = ['#7d9c6b', '#5f86a6', '#b65c4a', '#8a7bb0', '#5b8f84', '#c9a24a'];
  const DOORS = ['#6e4527', '#4f7d74', '#9c4b3b', '#3f5f8a', '#7a5a3a', '#5d7b45'];
  const BOX_FLOWERS = ['#e8453c', '#f07fa6', '#f7f2ea', '#f4c431', '#9b7fd1', '#f39a2b'];

  function House(h) {
    this.kind = 'house'; this.h = h; this.x = h.x; this.y = h.y;
    const rng = BH.makeRng((h.seed || 1) >>> 0);
    this.chSide = M.hash(h.seed || 1) < 0.5 ? -1 : 1;
    this.o = h.roof === 'thatch' ? 9 : 7;
    this.rh = h.depth * 0.5;                 // eave-front: ridge rise
    this.rhG = h.w * (h.kind === 'barn' ? 0.42 : 0.36); // gable-front: gable height
    const top = h.style === 'gable' ? h.h + this.rhG + h.depth + 30 : h.h + h.depth / 2 + this.rh + 34;
    const half = h.w / 2 + this.o + 10;
    this.box = { w: half * 2, h: top + 10, ox: half, oy: top };
    this.sprites = new Map();
    this.bx0 = h.x - half; this.bx1 = h.x + half; this.by0 = h.y - top; this.by1 = h.y + 10;
    this.shutter = SHUTTERS[(rng() * SHUTTERS.length) | 0];
    this.door = DOORS[(rng() * DOORS.length) | 0];
    this.windows = [];        // glass rects (local) with their evening schedule
    this.chimneys = [];       // smoke origins (local)
    this.glow = 0;
    // layout pass (no drawing) to learn window & chimney positions
    paintHouse(null, this);
    const sched = BH.makeRng(((h.seed || 1) ^ 0x5eed) >>> 0);
    for (const w of this.windows) {
      w.glow = 0;
      w.dark = 0.08 + sched() * 0.22;                               // how dark before the lamp is lit
      w.offAt = h.kind === 'bakery' ? 21 + sched() : 22.3 + sched() * 3.4; // bedtime (may pass midnight)
      w.onAt = h.kind === 'bakery' ? 3.4 + sched() * 0.4 : 5 + sched() * 1.4; // morning
      if (h.kind === 'barn') { w.offAt = 21 + sched() * 0.6; w.onAt = 5.2; }
    }
  }
  House.prototype.paint = function (c) { paintHouse(c, this); };
  House.prototype.draw = function (ctx, view) {
    blit(ctx, spriteFor(this, objBucket(view)), this.x, this.y);
    if (this.glow > 0.01) drawLitWindows(ctx, this, view);
    drawSmoke(ctx, this);
  };
  House.prototype.shadowPasses = SP_SOLID;
  House.prototype.traceShadow = function (sc, sx, sy) {
    const h = this.h, x = h.x, y = h.y, hw = h.w / 2, d = h.depth, HW = h.h;
    let n = 0;
    const add = (gx, gy, z) => { HX[n] = gx + sx * z; HY[n] = gy + sy * z; n++; };
    add(x - hw, y, 0); add(x + hw, y, 0); add(x + hw, y - d, 0); add(x - hw, y - d, 0);
    add(x - hw - this.o, y, HW); add(x + hw + this.o, y, HW); add(x + hw + this.o, y - d, HW); add(x - hw - this.o, y - d, HW);
    if (h.style === 'gable') { add(x, y, HW + this.rhG); add(x, y - d, HW + this.rhG); }
    else { const ins = h.roof === 'thatch' ? d * 0.45 : d * 0.22; add(x - hw - this.o + ins, y - d / 2, HW + this.rh); add(x + hw + this.o - ins, y - d / 2, HW + this.rh); }
    hullCW(sc, n);
    for (const ch of this.chimneys) {
      const gx = x + ch.x, gy = y - (ch.gd || d * 0.5), z = ch.z;
      n = 0; add(gx - 6, gy, 0); add(gx + 6, gy, 0); add(gx + 6, gy, z); add(gx - 6, gy, z);
      hullCW(sc, n);
    }
  };

  // ---- shadow path helpers. Every subpath is wound the same way (positive
  // signed area, like ctx.ellipse) so one nonzero fill per pass unions all the
  // overlapping shadows instead of punching holes where they cross.
  const HX = new Float32Array(24), HY = new Float32Array(24), HULL = new Int32Array(48), SORT_IDX = new Int32Array(24);
  const COS8 = new Float32Array(8), SIN8 = new Float32Array(8);
  for (let i = 0; i < 8; i++) { COS8[i] = Math.cos((i / 8) * TAU); SIN8[i] = Math.sin((i / 8) * TAU); }
  function ellipseCW(sc, cx, cy, rx, ry, rot) {
    sc.moveTo(cx + Math.cos(rot) * rx, cy + Math.sin(rot) * rx);
    sc.ellipse(cx, cy, rx, ry, rot, 0, TAU);
  }
  /** A ground footprint ellipse (rx0 × ry0, axis-aligned: the ¾ view squashes it vertically)
   *  stretched by (1 + k) along the shadow direction (sx, sy). The stretched shape is the
   *  image of the unit circle under A = (I + k·d·dᵀ)·diag(rx0, ry0); its semi-axes are A's
   *  singular values and its major axis A·Aᵀ's leading eigenvector. */
  function shadowBlob(sc, cx, cy, rx0, ry0, sx, sy, k) {
    let a = rx0, b = 0, c = 0, d = ry0;
    const l = Math.hypot(sx, sy);
    if (l > 1e-4 && k > 0) {
      const dx = sx / l, dy = sy / l, kxy = k * dx * dy;
      a = (1 + k * dx * dx) * rx0; b = kxy * ry0; c = kxy * rx0; d = (1 + k * dy * dy) * ry0;
    }
    const q = a * a + b * b + c * c + d * d, det = a * d - b * c;
    const disc = Math.sqrt(Math.max(0, q * q - 4 * det * det));
    const s1 = Math.sqrt((q + disc) / 2), s2 = Math.sqrt(Math.max(0, (q - disc) / 2));
    ellipseCW(sc, cx, cy, Math.max(1, s1), Math.max(0.6, s2), 0.5 * Math.atan2(2 * (a * c + b * d), a * a + b * b - c * c - d * d));
  }
  /** Polygon HX/HY[0..n) with positive winding. */
  function polyCW(sc, n) {
    let a = 0;
    for (let i = 0, j = n - 1; i < n; j = i++) a += HX[j] * HY[i] - HX[i] * HY[j];
    if (a >= 0) { sc.moveTo(HX[0], HY[0]); for (let i = 1; i < n; i++) sc.lineTo(HX[i], HY[i]); }
    else { sc.moveTo(HX[n - 1], HY[n - 1]); for (let i = n - 2; i >= 0; i--) sc.lineTo(HX[i], HY[i]); }
    sc.closePath();
  }
  /** Convex hull of HX/HY[0..n) (monotone chain → positive winding). */
  function hullCW(sc, n) {
    const idx = SORT_IDX;
    for (let i = 0; i < n; i++) idx[i] = i;
    for (let i = 1; i < n; i++) { // insertion sort by x then y (n ≤ 24)
      const v = idx[i]; let j = i - 1;
      while (j >= 0 && (HX[idx[j]] > HX[v] || (HX[idx[j]] === HX[v] && HY[idx[j]] > HY[v]))) { idx[j + 1] = idx[j]; j--; }
      idx[j + 1] = v;
    }
    const cross = (o, a, b) => (HX[a] - HX[o]) * (HY[b] - HY[o]) - (HY[a] - HY[o]) * (HX[b] - HX[o]);
    let k = 0;
    for (let i = 0; i < n; i++) { while (k >= 2 && cross(HULL[k - 2], HULL[k - 1], idx[i]) <= 0) k--; HULL[k++] = idx[i]; }
    for (let i = n - 2, t = k + 1; i >= 0; i--) { while (k >= t && cross(HULL[k - 2], HULL[k - 1], idx[i]) <= 0) k--; HULL[k++] = idx[i]; }
    sc.moveTo(HX[HULL[0]], HY[HULL[0]]);
    for (let i = 1; i < k - 1; i++) sc.lineTo(HX[HULL[i]], HY[HULL[i]]);
    sc.closePath();
  }

  /** Draw (or, with c = null, just lay out) a house in local coords. */
  function paintHouse(c, o) {
    const h = o.h, rng = BH.makeRng((h.seed || 1) >>> 0);
    const layout = !c;
    if (layout) { o.windows.length = 0; o.chimneys.length = 0; }
    const ctx = c || NULL_CTX;
    if (h.style === 'gable') paintGableHouse(ctx, o, rng, layout);
    else paintEaveHouse(ctx, o, rng, layout);
  }
  // A do-nothing context so the same painter can run as a layout pass.
  const NULL_CTX = new Proxy({}, { get: (t, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });

  function wallFill(c, x, y, w, hgt, wall) {
    const g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, shade(wall, 0.08)); g.addColorStop(0.55, wall); g.addColorStop(1, shade(wall, -0.1));
    c.fillStyle = g; c.fillRect(x, y, w, hgt);
  }
  function plinth(c, x, w, hgt, rng) {
    c.fillStyle = '#b5aa94'; c.fillRect(x, -hgt, w, hgt);
    c.fillStyle = 'rgba(80,70,55,0.35)';
    for (let px = x + 2; px < x + w - 2; px += 5 + rng() * 4) c.fillRect(px, -hgt, 0.6, hgt);
    c.fillRect(x, -hgt / 2, w, 0.5);
    c.fillStyle = 'rgba(255,250,240,0.35)'; c.fillRect(x, -hgt, w, 0.7);
  }
  /** Window with frame, shutters, glass, mullions, sill and an optional flower box. */
  function paintWindow(c, o, cx, top, ww, wh, rng, opts, layout) {
    const x = cx - ww / 2;
    if (layout) { o.windows.push({ x, y: top, w: ww, h: wh, cross: !(opts && opts.shop), shop: !!(opts && opts.shop) }); return; }
    if (!opts || !opts.noShutters) {
      c.fillStyle = o.shutter;
      c.fillRect(x - 5.5, top - 0.5, 4.6, wh + 1); c.fillRect(x + ww + 0.9, top - 0.5, 4.6, wh + 1);
      c.fillStyle = 'rgba(0,0,0,0.18)';
      for (let yy = top + 2; yy < top + wh; yy += 2.4) { c.fillRect(x - 5, yy, 3.6, 0.5); c.fillRect(x + ww + 1.4, yy, 3.6, 0.5); }
    }
    c.fillStyle = '#f4eee0'; c.fillRect(x - 1.6, top - 1.6, ww + 3.2, wh + 3.2);
    const g = c.createLinearGradient(x, top, x + ww, top + wh);
    g.addColorStop(0, '#6f8fa0'); g.addColorStop(0.5, '#3e5566'); g.addColorStop(1, '#2c3d4a');
    c.fillStyle = g; c.fillRect(x, top, ww, wh);
    c.fillStyle = 'rgba(255,255,255,0.22)';
    c.beginPath(); c.moveTo(x + ww * 0.15, top); c.lineTo(x + ww * 0.45, top); c.lineTo(x + ww * 0.1, top + wh); c.lineTo(x, top + wh); c.lineTo(x, top + wh * 0.6); c.closePath(); c.fill();
    if (opts && opts.shop) paintBreadDisplay(c, x, top, ww, wh, rng);
    c.fillStyle = '#f4eee0';
    if (!opts || !opts.shop) { c.fillRect(cx - 0.6, top, 1.2, wh); c.fillRect(x, top + wh * 0.45, ww, 1.2); }
    else { for (let k = 1; k < 4; k++) c.fillRect(x + (ww * k) / 4 - 0.5, top, 1, wh); c.fillRect(x, top + wh * 0.38, ww, 1); }
    c.fillStyle = '#e8dfcc'; c.fillRect(x - 2.5, top + wh + 1.2, ww + 5, 2);
    c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(x - 2.5, top + wh + 3.2, ww + 5, 0.8);
    if (opts && opts.box) {
      const by = top + wh + 3.4;
      for (let i = 0; i < 9; i++) { // trailing leaves
        c.fillStyle = i % 2 ? '#5f9445' : '#78ad55';
        c.beginPath(); c.ellipse(x + 1 + rng() * ww, by + 4 + rng() * 3, 1.2, 2.2, rng() - 0.5, 0, TAU); c.fill();
      }
      c.fillStyle = COL.wood; c.fillRect(x - 1.5, by, ww + 3, 4.2);
      c.fillStyle = 'rgba(255,230,190,0.35)'; c.fillRect(x - 1.5, by, ww + 3, 0.8);
      c.fillStyle = '#4f8a3f';
      c.beginPath(); c.ellipse(cx, by, ww / 2 + 1, 2.4, 0, Math.PI, TAU); c.fill();
      const fc = BOX_FLOWERS;
      for (let i = 0; i < 11; i++) {
        c.fillStyle = fc[(rng() * fc.length) | 0];
        c.beginPath(); c.arc(x + rng() * ww, by - 1 - rng() * 2.4, 0.9 + rng() * 0.6, 0, TAU); c.fill();
      }
    }
  }
  function paintBreadDisplay(c, x, top, ww, wh, rng) {
    c.fillStyle = '#c9a26a'; c.fillRect(x, top + wh * 0.62, ww, 1.2); c.fillRect(x, top + wh * 0.3, ww, 1);
    for (let shelf = 0; shelf < 2; shelf++) {
      const y = top + wh * (shelf ? 0.6 : 0.28);
      for (let bx = x + 3; bx < x + ww - 2; bx += 4.2 + rng() * 1.5) {
        c.fillStyle = rng() < 0.5 ? '#d9933a' : '#c27a2c';
        c.beginPath(); c.ellipse(bx, y - 1.1, 2 + rng() * 0.6, 1.3, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,230,170,0.6)'; c.fillRect(bx - 1, y - 1.9, 1.6, 0.5);
      }
    }
  }
  function paintDoor(c, o, cx, wallH, rng, layout, opts) {
    const dw = (opts && opts.w) || 15, dh = Math.min(26, wallH - 12), x = cx - dw / 2, top = -dh - 4;
    if (layout) { o.windows.push({ x: x + 3, y: top + 2, w: dw - 6, h: 4, cross: false, fan: true }); return; }
    c.fillStyle = '#d8cfbd'; c.fillRect(x - 3, -4, dw + 6, 4);
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x - 3, -1, dw + 6, 1);
    c.fillStyle = '#e9e1cf';
    c.beginPath(); c.moveTo(x - 2, -4); c.lineTo(x - 2, top + dw / 2); c.arc(cx, top + dw / 2, dw / 2 + 2, Math.PI, TAU); c.lineTo(x + dw + 2, -4); c.closePath(); c.fill();
    c.fillStyle = o.door;
    c.beginPath(); c.moveTo(x, -4); c.lineTo(x, top + dw / 2); c.arc(cx, top + dw / 2, dw / 2, Math.PI, TAU); c.lineTo(x + dw, -4); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.2)';
    for (let px = x + 3.5; px < x + dw - 1; px += 3.8) c.fillRect(px, top + 3, 0.6, dh - 3);
    c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(x, top + dw / 2, 1.2, dh - dw / 2);
    c.fillStyle = '#2f3e4a'; c.fillRect(x + 3, top + 2, dw - 6, 4);
    c.fillStyle = '#f2cf6a'; c.beginPath(); c.arc(x + dw - 3, -4 - dh * 0.42, 0.9, 0, TAU); c.fill();
    // door-side pots
    for (const s of [-1, 1]) {
      const px = cx + s * (dw / 2 + 6);
      c.fillStyle = '#5f9445'; c.beginPath(); c.arc(px, -7.5, 3.4, 0, TAU); c.fill();
      c.fillStyle = BOX_FLOWERS[(rng() * BOX_FLOWERS.length) | 0];
      for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(px - 2 + rng() * 4, -9 + rng() * 2.5, 0.9, 0, TAU); c.fill(); }
      c.fillStyle = '#b8603e'; c.beginPath(); c.moveTo(px - 3, -5); c.lineTo(px + 3, -5); c.lineTo(px + 2.2, 0); c.lineTo(px - 2.2, 0); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,220,190,0.4)'; c.fillRect(px - 3, -5, 6, 0.8);
    }
  }
  function paintChimney(c, o, cx, baseY, topY, stone, layout, gd) {
    if (layout) { o.chimneys.push({ x: cx, y: topY - 3, z: o.h.h + (o.h.style === 'gable' ? o.rhG : o.rh) + 16, gd }); return; }
    const w = o.h.kind === 'bakery' ? 15 : 11;
    c.fillStyle = stone ? '#9d968a' : '#a5533e';
    c.fillRect(cx - w / 2, topY, w, baseY - topY);
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(cx + w * 0.15, topY, w * 0.35, baseY - topY);
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(cx - w / 2, topY, 1.2, baseY - topY);
    c.fillStyle = 'rgba(60,30,20,0.3)';
    for (let y = topY + 3; y < baseY; y += 3) c.fillRect(cx - w / 2, y, w, 0.5);
    c.fillStyle = stone ? '#7f786c' : '#86412f'; c.fillRect(cx - w / 2 - 1.5, topY - 2.5, w + 3, 3);
    c.fillStyle = '#b6623f'; c.fillRect(cx - 2.6, topY - 6, 5.2, 4); c.fillStyle = '#3a2a22'; c.fillRect(cx - 1.8, topY - 6.6, 3.6, 1.2);
  }

  function paintEaveHouse(c, o, rng, layout) {
    const h = o.h, w = h.w, HW = h.h, d = h.depth, roof = ROOF[h.roof] || ROOF.slate;
    const x0 = -w / 2, ov = o.o;
    const yE = -HW + 4, yR = -HW - d / 2 - o.rh;
    const hipW = d * 0.22, hipH = (yE - yR) * 0.24, SAG = 2.2;
    if (!layout) {
      wallFill(c, x0, -HW, w, HW, h.wall);
      if (h.kind === 'bakery') { // stone quoins at the corners
        c.fillStyle = '#d5c8ae';
        for (let y = -HW; y < -6; y += 6) { const k = ((y / 6) | 0) % 2 ? 6 : 9; c.fillRect(x0, y, k, 5.4); c.fillRect(-x0 - k, y, k, 5.4); }
      }
      plinth(c, x0, w, 5, rng);
      if (h.timber) paintTimber(c, x0, w, HW);
      const ag = c.createLinearGradient(0, -HW, 0, -HW + 10);
      ag.addColorStop(0, 'rgba(50,30,15,0.4)'); ag.addColorStop(1, 'rgba(50,30,15,0)');
      c.fillStyle = ag; c.fillRect(x0, -HW, w, 10);
    }
    // facade
    const top = -HW + 12, wh = Math.min(15, HW - 26);
    if (h.kind === 'bakery') {
      const fs = h.door.x >= h.x ? 1 : -1;   // the shop front sits on the far side of the door (mirrored gardens swap it)
      paintWindow(c, o, -38 * fs, top - 1, 46, wh + 4, rng, { shop: true, noShutters: true }, layout);
      paintDoor(c, o, h.door.x - h.x, HW, rng, layout, { w: 16 });
      paintWindow(c, o, 64 * fs, top, 16, wh, rng, { box: true }, layout);
      if (!layout) { paintAwning(c, -38 * fs, -HW + 6, 58, rng); paintShopSign(c, fs > 0 ? 12 : -26, -HW + 8); }
    } else {
      const span = w * 0.31;
      paintWindow(c, o, -span, top, 17, wh, rng, { box: true }, layout);
      paintWindow(c, o, span, top, 17, wh, rng, { box: true }, layout);
      paintDoor(c, o, 0, HW, rng, layout);
    }
    // roof plane
    if (!layout) {
      c.beginPath();
      if (h.roof === 'thatch') {
        const ins = d * 0.45;
        c.moveTo(x0 - ov, yE + 2);
        c.quadraticCurveTo(x0 - ov - 3, yE - 6, x0 - ov + ins * 0.6, (yE + yR) / 2);
        c.quadraticCurveTo(x0 + ins * 0.6, yR + 2, x0 + ins, yR);
        c.lineTo(-x0 - ins, yR);
        c.quadraticCurveTo(-x0 - ins * 0.6, yR + 2, -x0 + ov - ins * 0.6, (yE + yR) / 2);
        c.quadraticCurveTo(-x0 + ov + 3, yE - 6, -x0 + ov, yE + 2);
        c.closePath();
      } else {
        // half-hipped ("jerkinhead") ends and a gently sagging eave give the plane some life
        c.moveTo(x0 - ov, yE); c.quadraticCurveTo(0, yE + SAG, -x0 + ov, yE);
        c.lineTo(-x0 + ov - 2, yR + hipH); c.lineTo(-x0 + ov - 2 - hipW, yR);
        c.lineTo(x0 - ov + 2 + hipW, yR); c.lineTo(x0 - ov + 2, yR + hipH); c.closePath();
      }
      const rg = c.createLinearGradient(x0, yR, -x0 * 0.4, yE);
      rg.addColorStop(0, roof.light); rg.addColorStop(0.55, roof.base); rg.addColorStop(1, roof.dark);
      c.fillStyle = rg; c.fill();
      c.save(); c.clip();
      roofTexture(c, h.roof, x0 - ov, yR, w + ov * 2, yE - yR, rng, false);
      // weathering: small cushions of moss gather low on the roof, near the eave
      paintMoss(c, x0, w, yE, yE - yR, rng, h.roof === 'thatch');
      if (h.roof !== 'thatch') { // hip faces catch the light on the left, fall into shade on the right
        c.fillStyle = 'rgba(255,240,220,0.18)';
        c.beginPath(); c.moveTo(x0 - ov + 2, yR + hipH); c.lineTo(x0 - ov + 2 + hipW, yR); c.lineTo(x0 - ov + 2 + hipW * 1.6, yR + hipH * 1.4); c.closePath(); c.fill();
        c.fillStyle = 'rgba(30,15,10,0.22)';
        c.beginPath(); c.moveTo(-x0 + ov - 2, yR + hipH); c.lineTo(-x0 + ov - 2 - hipW, yR); c.lineTo(-x0 + ov - 2 - hipW * 1.6, yR + hipH * 1.4); c.closePath(); c.fill();
      }
      c.restore();
      // thick eave lip and the shadow it throws
      c.strokeStyle = 'rgba(40,20,10,0.3)'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(x0 - ov + 2, yE + 1.4); c.quadraticCurveTo(0, yE + 1.4 + SAG, -x0 + ov - 2, yE + 1.4); c.stroke();
      c.strokeStyle = roof.dark; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(x0 - ov, yE - 1); c.quadraticCurveTo(0, yE - 1 + SAG, -x0 + ov, yE - 1); c.stroke();
      if (h.roof === 'thatch') { c.fillStyle = roof.ridge; c.fillRect(x0 + d * 0.45, yR - 1, w - d * 0.9, 5); paintScallops(c, x0 + d * 0.45, yR + 4, w - d * 0.9, roof.ridge); }
      else {
        const rx0 = x0 - ov + 2 + hipW, rw = w + ov * 2 - 4 - hipW * 2;
        c.fillStyle = roof.ridge; c.fillRect(rx0, yR - 2.5, rw, 4);
        c.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = rx0 + 4; x < rx0 + rw - 1; x += 7) c.fillRect(x, yR - 2.5, 0.6, 4);
        c.strokeStyle = 'rgba(40,25,15,0.55)'; c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(x0 - ov, yE); c.lineTo(x0 - ov + 2, yR + hipH); c.lineTo(x0 - ov + 2 + hipW, yR);
        c.moveTo(-x0 + ov, yE); c.lineTo(-x0 + ov - 2, yR + hipH); c.lineTo(-x0 + ov - 2 - hipW, yR);
        c.stroke();
      }
    }
    // dormer on the wide roofs
    if (w >= 130 && h.roof !== 'thatch' && h.kind !== 'bakery') paintDormer(c, o, 0, (yE + yR) / 2 + 4, roof, rng, layout);
    const cx = o.chSide * w * 0.3;
    paintChimney(c, o, cx, yR + 16, yR - 12, h.roof === 'thatch', layout, d * 0.5);
    if (h.kind === 'bakery') paintChimney(c, o, -cx * 0.75, yR + 14, yR - 6, true, layout, d * 0.5);
  }
  function paintTimber(c, x0, w, HW) {
    c.fillStyle = '#6b4a2f';
    c.fillRect(x0, -HW, w, 3); c.fillRect(x0, -11, w, 2.6);
    c.fillRect(x0, -HW, 3.2, HW); c.fillRect(-x0 - 3.2, -HW, 3.2, HW);
    for (const px of [-w * 0.18, w * 0.18]) c.fillRect(px - 1.4, -HW, 2.8, HW - 9);
    c.strokeStyle = '#6b4a2f'; c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(x0 + 3, -11); c.lineTo(x0 + w * 0.1, -HW + 3);
    c.moveTo(-x0 - 3, -11); c.lineTo(-x0 - w * 0.1, -HW + 3);
    c.stroke();
  }
  /** A few soft moss cushions (clusters of small blobs, lit on the upper-left) low on a roof. */
  function paintMoss(c, x0, w, yE, rise, rng, thatch) {
    const n = 3 + ((rng() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const cx = x0 + 6 + rng() * (w - 12), cy = yE - 3 - rng() * rise * 0.38, k = 3 + ((rng() * 3) | 0);
      for (let pass = 0; pass < 2; pass++) {
        c.fillStyle = pass ? (thatch ? 'rgba(150,165,80,0.5)' : 'rgba(150,180,92,0.55)') : (thatch ? 'rgba(98,112,48,0.4)' : 'rgba(96,124,58,0.55)');
        c.beginPath();
        for (let j = 0; j < k; j++) {
          const bx = cx + (j - k / 2) * 1.7 + (M.hash(i * 31 + j) - 0.5) * 1.4, by = cy + (M.hash(i * 17 + j * 5) - 0.5) * 1.2;
          const r = 1.1 + M.hash(i * 7 + j * 13) * 0.9;
          if (pass) { c.moveTo(bx - 0.3 + r * 0.55, by - 0.35); c.ellipse(bx - 0.3, by - 0.35, r * 0.55, r * 0.35, 0, 0, TAU); }
          else { c.moveTo(bx + r, by); c.ellipse(bx, by, r, r * 0.62, 0, 0, TAU); }
        }
        c.fill();
      }
    }
  }
  function paintScallops(c, x, y, w, col) {
    c.fillStyle = col;
    c.beginPath();
    for (let px = x; px < x + w - 2; px += 6) { c.moveTo(px, y); c.arc(px + 3, y, 3, 0, Math.PI); }
    c.fill();
  }
  function paintAwning(c, cx, y, aw, rng) {
    const x0 = cx - aw / 2, drop = 9;
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? '#f6ead2' : '#c9503f';
      const a = x0 + (aw * i) / 8, b = x0 + (aw * (i + 1)) / 8;
      c.beginPath(); c.moveTo(a + 1, y); c.lineTo(b + 1, y); c.lineTo(b - 1 + (b - cx) * 0.06, y + drop); c.lineTo(a - 1 + (a - cx) * 0.06, y + drop); c.closePath(); c.fill();
      c.beginPath(); c.arc((a + b) / 2 + ((a + b) / 2 - cx) * 0.06, y + drop, (b - a) / 2, 0, Math.PI); c.fill();
    }
    c.fillStyle = 'rgba(60,20,10,0.25)'; c.fillRect(x0, y, aw, 1.4);
  }
  function paintShopSign(c, x, y) {
    c.strokeStyle = '#3e2c1e'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 12, y); c.moveTo(x + 4, y); c.lineTo(x + 4, y + 3); c.moveTo(x + 10, y); c.lineTo(x + 10, y + 3); c.stroke();
    c.fillStyle = '#f0dcae'; c.beginPath(); c.ellipse(x + 7, y + 8, 7, 5, 0, 0, TAU); c.fill();
    c.strokeStyle = '#8a5a2b'; c.lineWidth = 0.8; c.stroke();
    c.fillStyle = '#c98232'; c.beginPath(); c.ellipse(x + 7, y + 8, 4.4, 2.4, -0.2, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,240,200,0.8)'; c.lineWidth = 0.5;
    c.beginPath(); for (let k = -2; k <= 2; k += 2) { c.moveTo(x + 7 + k - 0.6, y + 6.6); c.lineTo(x + 7 + k + 0.6, y + 9.2); } c.stroke();
  }
  function paintDormer(c, o, cx, baseY, roof, rng, layout) {
    const dw = 22, dh = 14;
    paintWindowSmall(o, cx, baseY - dh + 4, 10, 8, layout);
    if (layout) return;
    c.fillStyle = shade(o.h.wall, -0.04); c.fillRect(cx - dw / 2, baseY - dh, dw, dh);
    c.fillStyle = '#f4eee0'; c.fillRect(cx - 6, baseY - dh + 3, 12, 10);
    c.fillStyle = '#3e5566'; c.fillRect(cx - 5, baseY - dh + 4, 10, 8);
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(cx - 5, baseY - dh + 4, 3, 8);
    c.fillStyle = '#f4eee0'; c.fillRect(cx - 0.5, baseY - dh + 4, 1, 8);
    c.fillStyle = roof.base;
    c.beginPath(); c.moveTo(cx - dw / 2 - 3, baseY - dh + 1); c.lineTo(cx, baseY - dh - 10); c.lineTo(cx + dw / 2 + 3, baseY - dh + 1); c.closePath(); c.fill();
    c.fillStyle = roof.dark; c.beginPath(); c.moveTo(cx, baseY - dh - 10); c.lineTo(cx + dw / 2 + 3, baseY - dh + 1); c.lineTo(cx + dw / 2, baseY - dh + 1); c.closePath(); c.fill();
    c.fillStyle = 'rgba(30,20,10,0.25)'; c.fillRect(cx - dw / 2, baseY, dw, 2);
  }
  function paintWindowSmall(o, cx, top, ww, wh, layout) { if (layout) o.windows.push({ x: cx - ww / 2, y: top, w: ww, h: wh, cross: true, upper: true }); }

  /** Roof surface texture clipped to the roof plane by the caller. */
  function roofTexture(c, kind, x, y, w, hgt, rng, vertical) {
    if (kind === 'thatch') {
      for (let pass = 0; pass < 2; pass++) {
        c.strokeStyle = pass ? 'rgba(255,236,170,0.5)' : 'rgba(120,85,30,0.4)';
        c.lineWidth = pass ? 0.7 : 0.9;
        c.beginPath();
        const n = Math.round((w * hgt) / 14);
        for (let i = 0; i < n; i++) {
          const px = x + rng() * w, py = y + rng() * hgt, l = 3 + rng() * 4;
          if (vertical) { c.moveTo(px, py); c.lineTo(px - l * vertical, py + l * 0.8); } else { c.moveTo(px, py); c.lineTo(px + (rng() - 0.5) * 1.5, py + l); }
        }
        c.stroke();
      }
      c.fillStyle = 'rgba(90,70,30,0.18)';
      for (let yy = y + 8; yy < y + hgt; yy += 9) c.fillRect(x, yy, w, 1.4);
      return;
    }
    const slate = kind === 'slate', ch = slate ? 4.2 : 5, tw = slate ? 7 : 6;
    if (vertical) { // courses run front→back (vertical on screen) for gable-front roofs
      c.fillStyle = 'rgba(0,0,0,0.22)';
      for (let px = x + tw; px < x + w; px += tw) c.fillRect(px, y, 0.7, hgt);
      c.fillStyle = 'rgba(0,0,0,0.16)';
      for (let px = x, k = 0; px < x + w; px += tw, k++) for (let yy = y + (k % 2) * ch; yy < y + hgt; yy += ch * 2) c.fillRect(px, yy, tw, 0.6);
      return;
    }
    let k = 0;
    for (let yy = y + hgt; yy > y - ch; yy -= ch, k++) {
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x, yy - 0.8, w, 0.9);
      c.fillStyle = 'rgba(255,255,255,0.09)'; c.fillRect(x, yy - ch + 0.4, w, 0.8);
      const off = (k % 2) * tw * 0.5;
      if (slate) {
        c.fillStyle = 'rgba(0,0,0,0.2)';
        for (let px = x + off; px < x + w; px += tw) c.fillRect(px, yy - ch, 0.6, ch);
      } else {
        c.strokeStyle = 'rgba(110,35,20,0.35)'; c.lineWidth = 0.6;
        c.beginPath();
        for (let px = x + off; px < x + w; px += tw) { c.moveTo(px + tw, yy - 0.6); c.arc(px + tw / 2, yy - 0.6, tw / 2, 0, Math.PI, false); }
        c.stroke();
      }
      if (rng() < 0.5) { // a few odd-coloured tiles, each one exactly on the course's grid
        const px = x + off + Math.floor(rng() * (w - off) / tw) * tw;
        const pale = rng() < 0.6;
        c.fillStyle = slate ? (pale ? 'rgba(165,180,200,0.28)' : 'rgba(40,50,66,0.18)') : (pale ? 'rgba(242,150,108,0.3)' : 'rgba(140,48,30,0.2)');
        if (slate) c.fillRect(px + 0.35, yy - ch + 0.45, tw - 0.7, ch - 0.9);
        else { // a terracotta tile is a scallop: a square with a round lower edge
          c.beginPath();
          c.moveTo(px + 0.35, yy - ch + 0.4); c.lineTo(px + tw - 0.35, yy - ch + 0.4); c.lineTo(px + tw - 0.35, yy - 0.6);
          c.arc(px + tw / 2, yy - 0.6, tw / 2 - 0.35, 0, Math.PI, false);
          c.closePath(); c.fill();
        }
      }
    }
  }

  function paintGableHouse(c, o, rng, layout) {
    const h = o.h, w = h.w, HW = h.h, d = h.depth, ov = o.o, roof = ROOF[h.roof] || ROOF.slate;
    const barn = h.kind === 'barn', rhG = o.rhG, x0 = -w / 2;
    const ax = x0 - ov, ay = -HW + 4, bx = 0, by = -HW - rhG - 2;
    if (!layout) {
      // roof planes recede north (straight up the screen) by the house depth
      const plane = (sx, light) => {
        c.beginPath();
        c.moveTo(sx * -ax, ay); c.lineTo(bx, by); c.lineTo(bx, by - d); c.lineTo(sx * -ax, ay - d); c.closePath();
        const g = c.createLinearGradient(sx * -ax, 0, 0, 0);
        g.addColorStop(0, light ? roof.base : roof.dark); g.addColorStop(1, light ? roof.light : roof.base);
        c.fillStyle = g; c.fill();
        c.save(); c.clip();
        roofTexture(c, h.roof, Math.min(sx * -ax, 0), by - d, Math.abs(ax), ay - (by - d), rng, h.roof === 'thatch' ? sx : true);
        if (barn) { c.fillStyle = 'rgba(120,150,70,0.35)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(sx * (6 + rng() * (-ax - 12)), by - d * rng() + 6, 4 + rng() * 5, 2 + rng() * 2, 0, 0, TAU); c.fill(); } }
        c.restore();
        c.strokeStyle = 'rgba(30,20,10,0.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(sx * -ax, ay); c.lineTo(sx * -ax, ay - d); c.stroke();
      };
      plane(-1, true); plane(1, false);
      c.fillStyle = roof.ridge; c.fillRect(-2, by - d - 1, 4, d + 2);
    }
    const chx = w * 0.16 * o.chSide;
    if (h.chimney) paintChimney(c, o, chx, by - d * 0.55 + 10 - Math.abs(chx) * (rhG / (w / 2)), by - d * 0.55 - 10, h.roof === 'thatch', layout, d * 0.7);
    if (!layout) {
      // front gable wall
      c.beginPath();
      c.moveTo(x0, 0); c.lineTo(x0, -HW); c.lineTo(0, -HW - rhG); c.lineTo(-x0, -HW); c.lineTo(-x0, 0); c.closePath();
      const g = c.createLinearGradient(x0, 0, -x0, 0);
      g.addColorStop(0, shade(h.wall, 0.08)); g.addColorStop(0.55, h.wall); g.addColorStop(1, shade(h.wall, -0.1));
      c.fillStyle = g; c.fill();
      c.save(); c.clip();
      if (barn) {
        c.fillStyle = 'rgba(60,20,10,0.3)';
        for (let px = x0 + 5; px < -x0; px += 5.5) c.fillRect(px, -HW - rhG, 0.8, HW + rhG);
        c.fillStyle = 'rgba(255,200,170,0.12)';
        for (let px = x0 + 1; px < -x0; px += 11) c.fillRect(px, -HW - rhG, 2, HW + rhG);
      } else if (h.timber) {
        c.fillStyle = '#6b4a2f';
        c.fillRect(x0, -HW - 1, w, 3); c.fillRect(-1.4, -HW - rhG, 2.8, rhG);
      }
      const eg = c.createLinearGradient(0, -HW - rhG, 0, -HW - rhG + 14);
      eg.addColorStop(0, 'rgba(40,20,10,0.35)'); eg.addColorStop(1, 'rgba(40,20,10,0)');
      c.fillStyle = eg; c.fillRect(x0, -HW - rhG, w, rhG + 4);
      c.restore();
      plinth(c, x0, w, 5, rng);
      if (h.timber || !barn) { c.fillStyle = '#6b4a2f'; c.fillRect(x0, -HW, 3, HW); c.fillRect(-x0 - 3, -HW, 3, HW); }
    }
    if (barn) paintBarnFront(c, o, rng, layout);
    else {
      const top = -HW + 12, wh = Math.min(15, HW - 26), span = w * 0.3;
      paintWindow(c, o, -span, top, 16, wh, rng, { box: true }, layout);
      paintWindow(c, o, span, top, 16, wh, rng, { box: true }, layout);
      paintDoor(c, o, 0, HW, rng, layout);
      if (layout) o.windows.push({ x: -6, y: -HW - rhG * 0.62, w: 12, h: 10, cross: true, upper: true });
      else {
        const ty = -HW - rhG * 0.62;
        c.fillStyle = '#f4eee0'; c.beginPath(); c.arc(0, ty + 5, 7.4, 0, TAU); c.fill();
        c.fillStyle = '#3e5566'; c.beginPath(); c.arc(0, ty + 5, 6, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.arc(-1.5, ty + 3.5, 2.6, 0, TAU); c.fill();
        c.fillStyle = '#f4eee0'; c.fillRect(-0.5, ty - 1, 1, 12); c.fillRect(-6, ty + 4.5, 12, 1);
      }
    }
    if (!layout) {
      // bargeboards along the gable edges, with a finial
      c.strokeStyle = barn ? '#efe6d2' : '#5a3a22'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(-ax, ay); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(ax + 1, ay + 1.6); c.lineTo(bx, by + 1.8); c.lineTo(-ax - 1, ay + 1.6); c.stroke();
      if (barn) paintWeathervane(c, 0, by - d + 2);
      else { c.fillStyle = '#5a3a22'; c.beginPath(); c.arc(0, by - 2, 2, 0, TAU); c.fill(); }
    }
  }
  function paintBarnFront(c, o, rng, layout) {
    const h = o.h, HW = h.h, w = h.w, dw = w * 0.46, dh = HW * 0.8;
    if (layout) { o.windows.push({ x: -9, y: -HW - o.rhG * 0.62, w: 18, h: 14, cross: false, upper: true }); return; }
    // big double doors with white trim and X bracing, slightly ajar
    c.fillStyle = '#3a2418'; c.fillRect(-dw / 2, -dh, dw, dh);
    c.fillStyle = '#e9c98a'; c.globalAlpha = 0.25; c.fillRect(-3, -dh + 2, 6, dh - 2); c.globalAlpha = 1;
    for (const s of [-1, 1]) {
      const x = s < 0 ? -dw / 2 : 3, ww = dw / 2 - 3;
      c.fillStyle = '#9c4630'; c.fillRect(x, -dh, ww, dh);
      c.fillStyle = 'rgba(0,0,0,0.25)'; for (let px = x + 4; px < x + ww; px += 4.5) c.fillRect(px, -dh, 0.6, dh);
      c.strokeStyle = '#f3ece0'; c.lineWidth = 2;
      c.strokeRect(x + 1, -dh + 1, ww - 2, dh - 2);
      c.beginPath(); c.moveTo(x + 1, -dh + 1); c.lineTo(x + ww - 1, -1); c.moveTo(x + ww - 1, -dh + 1); c.lineTo(x + 1, -1); c.stroke();
    }
    // hayloft door with hay spilling out, and the hoist beam
    const ly = -HW - o.rhG * 0.62;
    c.fillStyle = '#f3ece0'; c.fillRect(-11, ly - 2, 22, 18);
    c.fillStyle = '#2f1d12'; c.fillRect(-9, ly, 18, 14);
    c.strokeStyle = '#e2bd5e'; c.lineWidth = 0.9;
    c.beginPath(); for (let i = 0; i < 14; i++) { const x = -8 + rng() * 16; c.moveTo(x, ly + 14); c.lineTo(x + (rng() - 0.5) * 4, ly + 6 + rng() * 6); } c.stroke();
    c.fillStyle = '#6e4527'; c.fillRect(-2, ly - 9, 4, 6); c.fillRect(-2, ly - 9, 14, 3);
    c.strokeStyle = '#3e2c1e'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(10, ly - 6); c.lineTo(10, ly + 6); c.stroke();
    // small window and a lantern hook beside the doors
    c.fillStyle = '#f3ece0'; c.fillRect(-w * 0.38 - 7, -HW + 12, 14, 12);
    c.fillStyle = '#2c3d4a'; c.fillRect(-w * 0.38 - 5.5, -HW + 13.5, 11, 9);
  }
  function paintWeathervane(c, x, y) {
    c.strokeStyle = '#2f2a26'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 14); c.moveTo(x - 5, y - 8); c.lineTo(x + 5, y - 8); c.stroke();
    c.fillStyle = '#2f2a26';
    c.beginPath(); c.moveTo(x - 4, y - 13); c.quadraticCurveTo(x - 1, y - 19, x + 2, y - 16); c.lineTo(x + 4, y - 18); c.lineTo(x + 3.5, y - 14); c.quadraticCurveTo(x, y - 12, x - 4, y - 13); c.fill();
  }

  /** Warm panes for lit windows (per-window glow, faded in/out). */
  /** Warm panes for lit windows (per-window glow, faded in/out): glowing glass,
   *  glazing bars in silhouette, and a soft bloom spilling past the frame. */
  function drawLitWindows(ctx, o, view) {
    const x = o.x, y = o.y, detail = view.lod > 0;
    for (const w of o.windows) {
      if (w.glow < 0.02) continue;
      const wx = x + w.x, wy = y + w.y;
      ctx.globalAlpha = w.glow;
      ctx.fillStyle = '#ffc865'; ctx.fillRect(wx, wy, w.w, w.h);
      ctx.fillStyle = '#ffe7a3'; ctx.fillRect(wx + w.w * 0.15, wy + w.h * 0.1, w.w * 0.7, w.h * 0.55);
      if (detail) {
        ctx.fillStyle = '#5a4030';
        if (w.cross) { ctx.fillRect(wx + w.w / 2 - 0.5, wy, 1, w.h); ctx.fillRect(wx, wy + w.h * 0.45, w.w, 1); }
        else if (w.shop) {
          for (let k = 1; k < 4; k++) ctx.fillRect(wx + (w.w * k) / 4 - 0.5, wy, 1, w.h);
          ctx.fillRect(wx, wy + w.h * 0.38, w.w, 1);
          // loaves on the shelves, in silhouette against the lamplight
          ctx.globalAlpha = w.glow * 0.55;
          for (let bx = wx + 3.5; bx < wx + w.w - 2; bx += 5.4) { ctx.fillRect(bx - 1.8, wy + w.h * 0.28 - 2.2, 3.6, 2); ctx.fillRect(bx - 1.8, wy + w.h * 0.62 - 2.2, 3.6, 2); }
        }
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = w.glow * 0.3;
      ctx.drawImage(glowSprite, wx - w.w * 0.5, wy - w.h * 0.5, w.w * 2, w.h * 2);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  }

  // ================================================================ smoke
  const smoke = { x: new Float32Array(SMOKE_MAX), y: new Float32Array(SMOKE_MAX), vx: new Float32Array(SMOKE_MAX), vy: new Float32Array(SMOKE_MAX),
    age: new Float32Array(SMOKE_MAX), life: new Float32Array(SMOKE_MAX), owner: new Int16Array(SMOKE_MAX), next: 0 };
  function smokeActivity(hour, bakery) {
    if (bakery) return hour >= 3.4 && hour < 9 ? 1.4 : hour >= 9 && hour < 15 ? 0.8 : 0.35;
    if (hour >= 5.8 && hour < 9.5) return 1;     // breakfast fires
    if (hour >= 17 && hour < 22.5) return 0.9;   // supper and evening hearths
    if (hour >= 22.5 || hour < 5) return 0.25;   // banked overnight
    return 0.45;
  }
  function emitSmoke(hIdx, ch, rng) {
    const i = smoke.next; smoke.next = (smoke.next + 1) % SMOKE_MAX;
    const o = houses[hIdx];
    smoke.x[i] = o.x + ch.x + (rng() - 0.5) * 2; smoke.y[i] = o.y + ch.y;
    smoke.vx[i] = (rng() - 0.5) * 2; smoke.vy[i] = -(8 + rng() * 4);
    smoke.age[i] = 0; smoke.life[i] = 4.5 + rng() * 2.5; smoke.owner[i] = hIdx;
  }
  const smokeAcc = [];
  function updateSmoke(dtv, hour) {
    const wind = envWind();
    const rain = BH.Env ? BH.Env.rain || 0 : 0;
    for (let k = 0; k < houses.length; k++) {
      const o = houses[k];
      if (!o.chimneys.length) continue;
      const rate = (o.h.kind === 'bakery' ? 2.6 : 1.5) * smokeActivity(hour, o.h.kind === 'bakery') * (1 - rain * 0.4);
      smokeAcc[k] = (smokeAcc[k] || 0) + dtv * rate;
      while (smokeAcc[k] >= 1) { smokeAcc[k] -= 1; emitSmoke(k, o.chimneys[(Math.random() * o.chimneys.length) | 0], Math.random); }
    }
    const drift = wind.x * 0.9, driftY = wind.y * 0.4;
    const k1 = Math.exp(-0.9 * dtv);
    for (let i = 0; i < SMOKE_MAX; i++) {
      if (smoke.age[i] >= smoke.life[i]) continue;
      smoke.age[i] += dtv;
      smoke.vx[i] = drift + (smoke.vx[i] - drift) * k1;
      smoke.vy[i] = -4 + driftY + (smoke.vy[i] + 4 - driftY) * k1;
      smoke.x[i] += smoke.vx[i] * dtv; smoke.y[i] += smoke.vy[i] * dtv;
    }
  }
  function drawSmoke(ctx, o) {
    const idx = o.index;
    const dark = BH.Env ? BH.Env.darkness || 0 : 0;
    for (let i = 0; i < SMOKE_MAX; i++) {
      if (smoke.owner[i] !== idx || smoke.age[i] >= smoke.life[i]) continue;
      const u = smoke.age[i] / smoke.life[i];
      const a = M.smoothstep(0, 0.1, u) * (1 - u) * (0.78 - dark * 0.3);
      if (a < 0.01) continue;
      const r = 3 + u * 13;
      ctx.globalAlpha = a;
      ctx.drawImage(puffSprite, smoke.x[i] - r, smoke.y[i] - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }

  // =============================================================== windmill
  function Windmill(p) {
    this.kind = 'windmill'; this.p = p; this.x = p.x; this.y = p.y;
    this.R = p.r || 70; this.TH = 126; this.hubY = -this.TH - 12;
    this.angle = 0.3; this.spin = 0.4;
    const half = this.R + 8;
    this.box = { w: 90, h: this.TH + 50, ox: 45, oy: this.TH + 44 };
    this.sprites = new Map();
    this.bx0 = p.x - half; this.bx1 = p.x + half; this.by0 = p.y + this.hubY - half; this.by1 = p.y + 8;
  }
  Windmill.prototype.paint = function (c) {
    const TH = this.TH, rng = BH.makeRng(77);
    // whitewashed tapered tower on a stone base
    c.beginPath(); c.moveTo(-28, 0); c.lineTo(-18, -TH); c.lineTo(18, -TH); c.lineTo(28, 0); c.closePath();
    const g = c.createLinearGradient(-28, 0, 28, 0);
    g.addColorStop(0, '#fbf7ec'); g.addColorStop(0.5, '#ece4d2'); g.addColorStop(1, '#bfb49c');
    c.fillStyle = g; c.fill();
    c.fillStyle = 'rgba(120,100,70,0.12)';
    for (let i = 0; i < 26; i++) { const y = -rng() * TH, x = (rng() - 0.5) * (40 - y * -0.1); c.fillRect(x, y, 3 + rng() * 3, 1.4); }
    c.fillStyle = '#a99e89'; c.beginPath(); c.moveTo(-29.5, 0); c.lineTo(-27, -14); c.lineTo(27, -14); c.lineTo(29.5, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(70,60,45,0.4)';
    for (let y = -14; y < 0; y += 4.6) c.fillRect(-28, y, 56, 0.6);
    for (let k = 0; k < 9; k++) c.fillRect(-26 + k * 6.4 + ((k % 2) * 3), -14, 0.6, 14);
    // gallery ring, door, windows
    c.fillStyle = '#6e4527'; c.fillRect(-26, -TH * 0.48, 52, 3);
    c.strokeStyle = '#6e4527'; c.lineWidth = 0.8;
    c.beginPath(); for (let x = -25; x <= 25; x += 4) { c.moveTo(x, -TH * 0.48); c.lineTo(x, -TH * 0.48 - 6); } c.moveTo(-25, -TH * 0.48 - 6); c.lineTo(25, -TH * 0.48 - 6); c.stroke();
    c.fillStyle = '#5a3a22'; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-6, -15); c.arc(0, -15, 6, Math.PI, TAU); c.lineTo(6, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-0.4, -20, 0.8, 20);
    for (const [wx, wy] of [[-8, -TH * 0.32], [7, -TH * 0.66], [-4, -TH * 0.85]]) {
      c.fillStyle = '#e8e0cc'; c.fillRect(wx - 4, wy - 5, 8, 10);
      c.fillStyle = '#34495a'; c.fillRect(wx - 3, wy - 4, 6, 8);
    }
    // cap
    c.beginPath(); c.moveTo(-23, -TH + 2); c.quadraticCurveTo(-22, -TH - 26, 0, -TH - 32); c.quadraticCurveTo(22, -TH - 26, 23, -TH + 2); c.closePath();
    const cg = c.createLinearGradient(-23, 0, 23, 0);
    cg.addColorStop(0, '#9c6b47'); cg.addColorStop(0.5, '#7a4f33'); cg.addColorStop(1, '#4f3221');
    c.fillStyle = cg; c.fill();
    c.strokeStyle = 'rgba(40,20,10,0.4)'; c.lineWidth = 0.6;
    c.beginPath(); for (let y = -TH - 4; y > -TH - 28; y -= 4) { const hw = 22 * Math.sqrt(Math.max(0, 1 - ((y + TH) / -30) ** 2)); c.moveTo(-hw, y); c.lineTo(hw, y); } c.stroke();
    c.fillStyle = '#3e2c1e'; c.fillRect(-24, -TH, 48, 3);
    c.fillStyle = '#6e4527'; c.beginPath(); c.arc(0, -TH - 34, 2.2, 0, TAU); c.fill();
  };
  Windmill.prototype.draw = function (ctx, view) {
    blit(ctx, spriteFor(this, objBucket(view)), this.x, this.y);
    drawSails(ctx, this, view.lod);
  };
  // blade-local (u along the stock, v across) → world, for the blade being drawn
  const SAIL = { hx: 0, hy: 0, ca: 1, sa: 0 };
  function sX(u, v) { return SAIL.hx + SAIL.ca * u - SAIL.sa * v; }
  function sY(u, v) { return SAIL.hy + SAIL.sa * u + SAIL.ca * v; }
  function drawSails(ctx, m, lod) {
    const R = m.R, u0 = R * 0.2;
    SAIL.hx = m.x; SAIL.hy = m.y + m.hubY;
    for (let k = 0; k < 4; k++) {
      const a = m.angle + (k * Math.PI) / 2;
      SAIL.ca = Math.cos(a); SAIL.sa = Math.sin(a);
      // canvas sail on a lattice frame, offset to the leading side of the stock
      ctx.fillStyle = 'rgba(246,238,218,0.92)';
      ctx.beginPath();
      ctx.moveTo(sX(u0, 1.5), sY(u0, 1.5)); ctx.lineTo(sX(R, 1.5), sY(R, 1.5)); ctx.lineTo(sX(R, 12), sY(R, 12)); ctx.lineTo(sX(u0, 10), sY(u0, 10));
      ctx.closePath(); ctx.fill();
      if (lod > 0) {
        ctx.strokeStyle = 'rgba(120,90,60,0.55)'; ctx.lineWidth = 0.6;
        ctx.beginPath();
        for (let u = R * 0.28; u < R; u += 7) { ctx.moveTo(sX(u, 1.5), sY(u, 1.5)); ctx.lineTo(sX(u, 11.5), sY(u, 11.5)); }
        ctx.moveTo(sX(u0, 6), sY(u0, 6)); ctx.lineTo(sX(R, 6.5), sY(R, 6.5));
        ctx.stroke();
      }
      ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(SAIL.hx, SAIL.hy); ctx.lineTo(sX(R + 2, 0), sY(R + 2, 0)); ctx.stroke();
      ctx.strokeStyle = '#7a5434'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sX(u0, 10), sY(u0, 10)); ctx.lineTo(sX(R, 12), sY(R, 12)); ctx.stroke();
    }
    ctx.fillStyle = '#3e2c1e'; ctx.beginPath(); ctx.arc(SAIL.hx, SAIL.hy, 4.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a6a4a'; ctx.beginPath(); ctx.arc(SAIL.hx - 1, SAIL.hy - 1, 1.6, 0, TAU); ctx.fill();
  }
  Windmill.prototype.shadowPasses = SP_SOLID | SP_SAIL;
  Windmill.prototype.traceShadow = function (sc, sx, sy, len, pass) {
    const x = this.x, y = this.y, TH = this.TH;
    if (pass === SP_SOLID) {
      let n = 0;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        HX[n] = x + Math.cos(a) * 28; HY[n] = y - 10 + Math.sin(a) * 12; n++;
        HX[n] = x + Math.cos(a) * 22 + sx * (TH + 20); HY[n] = y - 10 + Math.sin(a) * 9 + sy * (TH + 20); n++;
      }
      hullCW(sc, n);
      return;
    }
    // the turning sails sweep their shadows across the hillside
    const zh = -this.hubY;
    for (let k = 0; k < 4; k++) {
      const a = this.angle + (k * Math.PI) / 2;
      const tx = x + Math.cos(a) * this.R, tz = zh - Math.sin(a) * this.R;
      if (tz < 0) continue;
      sc.moveTo(x + sx * zh, y + 2 + sy * zh); sc.lineTo(tx + sx * tz, y + 2 + sy * tz);
    }
  };

  // ================================================================= props
  /** Painted iron and verdigris for the lamp posts (ART.md: soft colour, never black). */
  const LAMP = { iron: '#4b5a4d', hi: '#7d8f7f', dark: '#36423a', verd: '#5f8f7e', verdHi: '#8bb8a5', verdDark: '#41675a' };
  const LAMP_Y = 24.6;              // lantern centre above the base
  /** Ground footprint & height used for contact shade and cast shadows. */
  const PROP_SHADOW = {
    well: { rx: 22, ry: 10, h: 30, ao: true }, signpost: { rx: 3, ry: 2, h: 30, thin: true }, bench: { rx: 14, ry: 4, h: 8, ao: true },
    shed: { rx: 36, ry: 10, h: 44, ao: true }, cart: { rx: 22, ry: 7, h: 14, ao: true }, stall: { rx: 24, ry: 9, h: 28, ao: true },
    barrel: { rx: 6.5, ry: 3.5, h: 12, ao: true }, crates: { rx: 10, ry: 5, h: 13, ao: true }, hay: { rx: 12, ry: 6, h: 12, ao: true },
    rock: { rx: 8, ry: 5, h: 6, ao: true }, lamp: { rx: 2, ry: 2, h: 29, thin: true }, woodpile: { rx: 16, ry: 6, h: 12, ao: true },
    trough: { rx: 14, ry: 5, h: 6, ao: true }, wheelbarrow: { rx: 10, ry: 4, h: 7, ao: true }, stump: { rx: 7, ry: 4, h: 6, ao: true },
    log: { rx: 15, ry: 4, h: 6, ao: true }, skeps: { rx: 16, ry: 6, h: 16, ao: true }, scarecrow: { rx: 4, ry: 2, h: 34, thin: true },
    birdbath: { rx: 7, ry: 4, h: 12, ao: true }, washline: { rx: 3, ry: 2, h: 22, thin: true }, boat: null,
  };
  const PROP_BOX = { // [left, top, right, bottom] extents around the base
    well: [26, 48, 26, 6], signpost: [20, 36, 20, 4], bench: [16, 16, 16, 4], shed: [44, 80, 44, 6], cart: [30, 32, 26, 6],
    stall: [28, 44, 28, 6], barrel: [8, 16, 8, 3], crates: [13, 24, 13, 3], hay: [14, 18, 14, 3], rock: [12, 12, 12, 4],
    lamp: [9, 34, 9, 3], woodpile: [20, 22, 20, 4], trough: [16, 12, 16, 4], wheelbarrow: [16, 14, 12, 4], stump: [9, 10, 9, 4],
    log: [18, 10, 18, 4], skeps: [20, 26, 20, 4], scarecrow: [16, 44, 16, 4], birdbath: [9, 16, 9, 3], boat: [22, 12, 22, 10],
  };

  function Prop(p) {
    this.kind = 'prop'; this.p = p; this.x = p.x; this.y = p.y;
    const s = p.kind === 'rock' ? (p.r || 8) / 8 : 1;
    const b = PROP_BOX[p.kind] || [12, 20, 12, 4];
    this.scale = s;
    this.box = { w: (b[0] + b[2]) * s, h: (b[1] + b[3]) * s, ox: b[0] * s, oy: b[1] * s };
    this.sprites = new Map();
    this.bx0 = p.x - b[0] * s - 4; this.bx1 = p.x + b[2] * s + 4; this.by0 = p.y - b[1] * s - 4; this.by1 = p.y + b[3] * s + 4;
    this.seed = M.hash(p.id ? p.id.length * 131 + (p.x | 0) * 7 + (p.y | 0) : p.x);
    this.lit = 0; this.litAt = 0.1 + this.seed * 0.18;   // lamps: staggered switch-on
    const sh = PROP_SHADOW[p.kind];
    this.shadowPasses = !sh ? 0 : p.kind === 'washline' ? SP_LINE : sh.thin ? SP_SOLID | SP_LINE : SP_SOLID;
    this.flick = this.seed * TAU;
  }
  Prop.prototype.paint = function (c) {
    const fn = PROP_PAINT[this.p.kind];
    if (!fn) return;
    if (this.scale !== 1) c.scale(this.scale, this.scale);
    fn(c, this.p, BH.makeRng(((this.seed * 1e9) | 0) >>> 0));
  };
  Prop.prototype.draw = function (ctx, view) {
    const k = this.p.kind;
    if (k === 'washline') return drawWashline(ctx, this.p, view);
    if (k === 'boat') return drawBoat(ctx, this, view);
    if (k === 'scarecrow') return drawSwaying(ctx, this, view, 0.025);
    blit(ctx, spriteFor(this, objBucket(view)), this.x, this.y);
    if (k === 'lamp' && this.lit > 0.01) drawLantern(ctx, this, view);
  };
  Prop.prototype.traceShadow = function (sc, sx, sy, len, pass) {
    const s = PROP_SHADOW[this.p.kind];
    const x = this.x, y = this.y, k = this.scale;
    if (this.p.kind === 'washline') {
      const p = this.p, hh = s.h;
      sc.moveTo(p.x, p.y); sc.lineTo(p.x + sx * hh, p.y + sy * hh); sc.lineTo(p.x2 + sx * hh, p.y2 + sy * hh); sc.lineTo(p.x2, p.y2);
      return;
    }
    if (s.thin) {
      if (pass === SP_LINE) { sc.moveTo(x, y); sc.lineTo(x + sx * s.h, y + sy * s.h); }
      else ellipseCW(sc, x + sx * s.h, y + sy * s.h, 4, 3, 0);
      return;
    }
    // a solid: the hull of its footprint and of its top outline thrown along the shadow
    const rx = s.rx * k, ry = s.ry * k, gy = y - ry * 0.4, ht = s.h * 0.8 * k;
    const tx = x + sx * ht, ty = gy + sy * ht;
    for (let i = 0; i < 8; i++) {
      const ca = COS8[i], sa = SIN8[i];
      HX[i] = x + ca * rx; HY[i] = gy + sa * ry;
      HX[i + 8] = tx + ca * rx * 0.85; HY[i + 8] = ty + sa * ry * 0.85;
    }
    hullCW(sc, 16);
  };

  function drawSwaying(ctx, o, view, amp) {
    const wind = envWind(), t = view.time;
    const sk = -amp * (Math.sin(t * 1.1 + o.flick) * (0.3 + wind.strength) + (wind.x >= 0 ? 0.4 : -0.4) * wind.strength);
    const s = spriteFor(o, objBucket(view));
    setSkew(ctx, o.x, o.y, sk);
    ctx.drawImage(s.canvas, -s.ox, -s.oy, s.w, s.h);
    restoreBase(ctx);
  }
  function drawBoat(ctx, o, view) {
    const t = view.time, s = spriteFor(o, objBucket(view));
    const bob = Math.sin(t * 1.3 + o.flick) * 0.6, rot = (o.p.angle || 0) + Math.sin(t * 0.7 + o.flick) * 0.035;
    ctx.strokeStyle = 'rgba(235,248,250,0.45)'; ctx.lineWidth = 0.7;
    const rr = 15 + Math.sin(t * 1.3 + o.flick) * 1.2;
    ctx.beginPath(); ctx.ellipse(o.x, o.y + 1.5, rr + 6, rr * 0.4 + 2, rot, 0, TAU); ctx.stroke();
    setRotate(ctx, o.x, o.y + bob, rot);
    ctx.drawImage(s.canvas, -s.ox, -s.oy, s.w, s.h);
    restoreBase(ctx);
    // a mooring rope to the jetty post
    const j = L.water.jetty;
    if (j) {
      const side = o.x >= j.x0 ? 1 : -1, bx = o.x - side * 16, px = j.x0 + side * (j.w / 2 - 0.3);
      ctx.strokeStyle = 'rgba(120,95,60,0.85)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(bx, o.y - 3 + bob); ctx.quadraticCurveTo((bx + px) / 2, o.y + 2, px, j.y1 - 8); ctx.stroke();
    }
  }
  function drawLantern(ctx, o, view) {
    const k = o.lit * (0.92 + 0.08 * Math.sin(view.time * 7 + o.flick) * Math.sin(view.time * 3.1 + o.flick * 2));
    const x = o.x, y = o.y - LAMP_Y;
    ctx.globalAlpha = k;
    ctx.fillStyle = '#ffc56a';
    ctx.beginPath(); ctx.moveTo(x - 2.1, y + 2.4); ctx.lineTo(x - 2.8, y - 2.5); ctx.lineTo(x + 2.8, y - 2.5); ctx.lineTo(x + 2.1, y + 2.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff0c8'; ctx.fillRect(x - 1.1, y - 1.6, 2.2, 3.2);
    ctx.globalAlpha = k * 0.55;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glowSprite, x - 14, y - 14, 28, 28);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  const GARMENTS = [['#f7f3ea', 'sheet'], ['#8fb3e0', 'shirt'], ['#f1a7bd', 'shirt'], ['#f4d46a', 'sock'], ['#f7f3ea', 'sock'], ['#9bc47a', 'shirt']];
  function drawWashline(ctx, p, view) {
    const t = view.time, wind = envWind(), x1 = p.x, y1 = p.y, x2 = p.x2, y2 = p.y2, PH = 22;
    // posts
    ctx.strokeStyle = COL.woodDark; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x1, y1 - PH); ctx.moveTo(x1 - 4, y1 - PH + 1); ctx.lineTo(x1 + 4, y1 - PH + 1);
    ctx.moveTo(x2, y2); ctx.lineTo(x2, y2 - PH); ctx.moveTo(x2 - 4, y2 - PH + 1); ctx.lineTo(x2 + 4, y2 - PH + 1);
    ctx.stroke();
    const ax = x1, ay = y1 - PH + 1, bx = x2, by = y2 - PH + 1, mx = (ax + bx) / 2, my = (ay + by) / 2 + 5;
    ctx.strokeStyle = 'rgba(230,225,210,0.95)'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
    const n = GARMENTS.length;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.7) / (n + 0.4), iu = 1 - u;
      const gx = iu * iu * ax + 2 * iu * u * mx + u * u * bx, gy = iu * iu * ay + 2 * iu * u * my + u * u * by;
      const sw = Math.sin(t * (1.6 + i * 0.13) + i * 1.7) * (0.06 + 0.22 * wind.strength) + (wind.x >= 0 ? 1 : -1) * wind.strength * 0.25;
      const g = GARMENTS[i];
      setSkew(ctx, gx, gy, -sw);
      ctx.fillStyle = g[0];
      if (g[1] === 'sheet') { ctx.fillRect(-5, 0, 10, 11); ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(1, 0, 4, 11); }
      else if (g[1] === 'shirt') { ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(4, 0); ctx.lineTo(6, 3); ctx.lineTo(4, 4); ctx.lineTo(3.5, 9); ctx.lineTo(-3.5, 9); ctx.lineTo(-4, 4); ctx.lineTo(-6, 3); ctx.closePath(); ctx.fill(); }
      else { ctx.fillRect(-1, 0, 2, 5); ctx.fillRect(-1, 4, 3.5, 2); }
      ctx.fillStyle = '#c9a47a'; ctx.fillRect(-2.5, -0.6, 1, 1.4); ctx.fillRect(1.5, -0.6, 1, 1.4);
      restoreBase(ctx);
    }
  }

  // ---- prop painters (local coords, base at origin)
  const PROP_PAINT = {
    well(c, p, rng) {
      const r = 18;
      c.fillStyle = '#3c5560'; c.beginPath(); c.ellipse(0, -16, r - 3, 6, 0, 0, TAU); c.fill();
      c.fillStyle = '#8b8170'; c.fillRect(-r, -16, r * 2, 16);
      c.beginPath(); c.ellipse(0, 0, r, 6, 0, 0, Math.PI); c.fill();
      for (let row = 0; row < 3; row++) {
        for (let k = 0; k < 7; k++) {
          const x = -r + 1 + k * 5.2 + (row % 2) * 2.6, y = -15 + row * 5.2;
          if (x > r - 4) continue;
          c.fillStyle = rng() < 0.5 ? '#c9bea8' : '#b5aa94'; c.fillRect(x, y, 4.6, 4.4);
        }
      }
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(r * 0.4, -16, r * 0.6, 16);
      c.fillStyle = '#d5cab4'; c.beginPath(); c.ellipse(0, -16, r, 6, 0, 0, TAU); c.ellipse(0, -16, r - 3.5, 4.2, 0, 0, TAU); c.fill('evenodd');
      c.fillStyle = '#5a3a22'; c.fillRect(-r + 2, -42, 3, 27); c.fillRect(r - 5, -42, 3, 27);
      c.fillStyle = '#7a5434'; c.fillRect(-r + 3, -31, r * 2 - 6, 2.2);
      c.strokeStyle = '#d9cfb2'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(2, -29); c.lineTo(2, -21); c.stroke();
      c.fillStyle = '#8a5d36'; c.fillRect(-1, -22, 6, 5); c.fillStyle = '#5a3a22'; c.fillRect(-1, -22, 6, 1);
      c.fillStyle = '#a8432f'; c.beginPath(); c.moveTo(-r - 4, -40); c.lineTo(0, -50); c.lineTo(r + 4, -40); c.lineTo(r + 4, -38); c.lineTo(-r - 4, -38); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,200,170,0.35)'; c.beginPath(); c.moveTo(-r - 4, -40); c.lineTo(0, -50); c.lineTo(0, -48); c.lineTo(-r - 2, -39); c.closePath(); c.fill();
    },
    signpost(c, p, rng) {
      c.fillStyle = '#6e4527'; c.fillRect(-1.6, -32, 3.2, 32);
      c.fillStyle = 'rgba(255,220,180,0.3)'; c.fillRect(-1.6, -32, 1, 32);
      const boards = [[-1, -29, 'Village'], [1, -23, 'Apiary'], [-1, -17, 'Pond']], flip = L.mirrored ? -1 : 1;
      c.font = '600 3.2px ui-rounded, system-ui, sans-serif'; c.textBaseline = 'middle';
      for (const [d, y, label] of boards) {
        const dir = d * flip;
        const w = 18, x0 = dir > 0 ? 1 : -1 - w;
        c.fillStyle = '#c0905e';
        c.beginPath(); c.moveTo(x0, y - 2.4); c.lineTo(x0 + w, y - 2.4);
        if (dir > 0) { c.lineTo(x0 + w + 3, y); c.lineTo(x0 + w, y + 2.4); c.lineTo(x0, y + 2.4); }
        else { c.lineTo(x0 + w, y + 2.4); c.lineTo(x0, y + 2.4); c.lineTo(x0 - 3, y); }
        c.closePath(); c.fill();
        c.fillStyle = 'rgba(60,35,20,0.3)'; c.fillRect(x0, y + 1.6, w, 0.8);
        c.fillStyle = '#4a2f1c'; c.textAlign = 'center'; c.fillText(label, x0 + w / 2 + dir, y + 0.2);
      }
      c.fillStyle = '#5a3a22'; c.beginPath(); c.moveTo(-2.4, -32); c.lineTo(0, -35); c.lineTo(2.4, -32); c.closePath(); c.fill();
    },
    bench(c) {
      c.fillStyle = '#2f2a26'; c.fillRect(-12, -7, 1.6, 7); c.fillRect(10.4, -7, 1.6, 7);
      c.fillStyle = '#8a5d36'; c.fillRect(-14, -14, 28, 2.6); c.fillRect(-14, -10.6, 28, 2.4);
      c.fillStyle = '#b07d4a'; c.fillRect(-14, -7.6, 28, 3.2);
      c.fillStyle = 'rgba(255,230,190,0.35)'; c.fillRect(-14, -7.6, 28, 0.8); c.fillRect(-14, -14, 28, 0.7);
      c.fillStyle = '#2f2a26'; c.fillRect(-12, -15, 1.4, 9); c.fillRect(10.6, -15, 1.4, 9);
    },
    shed(c, p, rng) {
      const w = (p.w || 72), hgt = (p.h || 44), d = (p.depth || 50) * 0.7;
      c.fillStyle = '#7a5434'; c.beginPath(); c.moveTo(-w / 2 - 4, -hgt + 2); c.lineTo(0, -hgt - 18); c.lineTo(0, -hgt - 18 - d); c.lineTo(-w / 2 - 4, -hgt + 2 - d); c.closePath(); c.fill();
      c.fillStyle = '#5c3e26'; c.beginPath(); c.moveTo(w / 2 + 4, -hgt + 2); c.lineTo(0, -hgt - 18); c.lineTo(0, -hgt - 18 - d); c.lineTo(w / 2 + 4, -hgt + 2 - d); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.2)'; for (let x = -w / 2; x < w / 2; x += 6) { c.fillRect(Math.min(x, 0), -hgt - 18 - d, 0.6, d + 18); }
      c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2, -hgt); c.lineTo(0, -hgt - 16); c.lineTo(w / 2, -hgt); c.lineTo(w / 2, 0); c.closePath();
      const g = c.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, '#9fb08a'); g.addColorStop(1, '#6f8160');
      c.fillStyle = g; c.fill();
      c.fillStyle = 'rgba(0,0,0,0.18)'; for (let x = -w / 2 + 5; x < w / 2; x += 5) c.fillRect(x, -hgt - 16, 0.7, hgt + 16);
      c.fillStyle = '#f2ead6'; c.fillRect(-10, -26, 20, 26); c.fillStyle = '#6e4527'; c.fillRect(-8.5, -24.5, 17, 24.5);
      c.strokeStyle = '#f2ead6'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8, -24); c.lineTo(8, -1); c.stroke();
      c.fillStyle = '#f2ead6'; c.fillRect(w / 2 - 22, -hgt + 12, 14, 11); c.fillStyle = '#34495a'; c.fillRect(w / 2 - 21, -hgt + 13, 12, 9);
      // a little honey sign
      c.fillStyle = '#f4a72b'; c.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; c.lineTo(-w / 2 + 14 + Math.cos(a) * 6, -hgt + 16 + Math.sin(a) * 6); } c.closePath(); c.fill();
      c.fillStyle = '#ffd36a'; c.beginPath(); c.arc(-w / 2 + 13, -hgt + 15, 2, 0, TAU); c.fill();
      c.strokeStyle = '#efe6d2'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-w / 2 - 4, -hgt + 2); c.lineTo(0, -hgt - 18); c.lineTo(w / 2 + 4, -hgt + 2); c.stroke();
      plinth(c, -w / 2, w, 3, rng);
    },
    cart(c, p, rng) {
      c.fillStyle = '#6e4527'; c.fillRect(-28, -10, 8, 1.6); c.fillRect(-28, -13, 8, 1.6);
      c.fillStyle = '#9c6b3f'; c.fillRect(-20, -20, 40, 12);
      c.fillStyle = 'rgba(0,0,0,0.2)'; for (let y = -17; y < -8; y += 3.6) c.fillRect(-20, y, 40, 0.6);
      c.fillStyle = 'rgba(255,230,190,0.3)'; c.fillRect(-20, -20, 40, 0.8);
      const fruit = [['#d8402f', '#f07a5f'], ['#7fae55', '#a8d07a'], ['#f39a2b', '#f8c46a']];
      for (let i = 0; i < 26; i++) {
        const f = fruit[(i * 7 + ((rng() * 3) | 0)) % 3], x = -18 + rng() * 36, y = -21 - rng() * 4 + Math.abs(x) * 0.08;
        c.fillStyle = f[0]; c.beginPath(); c.arc(x, y, 2.1, 0, TAU); c.fill();
        c.fillStyle = f[1]; c.beginPath(); c.arc(x - 0.6, y - 0.6, 0.8, 0, TAU); c.fill();
      }
      for (const wx of [-10, 12]) {
        c.fillStyle = '#4e321e'; c.beginPath(); c.arc(wx, -6, 6.4, 0, TAU); c.fill();
        c.fillStyle = '#9c6b3f'; c.beginPath(); c.arc(wx, -6, 5, 0, TAU); c.fill();
        c.strokeStyle = '#4e321e'; c.lineWidth = 0.8; c.beginPath();
        for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; c.moveTo(wx, -6); c.lineTo(wx + Math.cos(a) * 5, -6 + Math.sin(a) * 5); }
        c.stroke();
        c.fillStyle = '#2f2a26'; c.beginPath(); c.arc(wx, -6, 1.2, 0, TAU); c.fill();
      }
    },
    stall(c, p, rng) {
      c.fillStyle = '#6e4527'; c.fillRect(-24, -34, 2.2, 34); c.fillRect(21.8, -34, 2.2, 34);
      c.fillStyle = '#9c6b3f'; c.fillRect(-25, -15, 50, 4); c.fillStyle = '#7a5434'; c.fillRect(-25, -11, 50, 11);
      c.fillStyle = 'rgba(0,0,0,0.2)'; for (let x = -22; x < 24; x += 6) c.fillRect(x, -11, 0.6, 11);
      // honey jars and baskets of produce for sale
      for (let i = 0; i < 6; i++) {
        const x = -21 + i * 4.2;
        c.fillStyle = '#f4a72b'; c.fillRect(x, -21, 3.2, 5.6);
        c.fillStyle = '#ffd36a'; c.fillRect(x + 0.5, -20, 1, 3.6);
        c.fillStyle = '#e9e2cf'; c.fillRect(x - 0.2, -22, 3.6, 1.3);
      }
      c.fillStyle = '#b48552'; c.beginPath(); c.ellipse(12, -16, 8, 3.5, 0, 0, Math.PI); c.fill();
      for (let i = 0; i < 9; i++) { c.fillStyle = rng() < 0.5 ? '#d8402f' : '#7fae55'; c.beginPath(); c.arc(6 + rng() * 12, -17 - rng() * 2, 1.8, 0, TAU); c.fill(); }
      const col = p.awning || '#d65f4a';
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? '#f6ead2' : col;
        const a = -28 + i * 7, b = a + 7;
        c.beginPath(); c.moveTo(a + 2, -40); c.lineTo(b + 2, -40); c.lineTo(b, -32); c.lineTo(a, -32); c.closePath(); c.fill();
        c.beginPath(); c.arc((a + b) / 2, -32, 3.5, 0, Math.PI); c.fill();
      }
      c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(-26, -40, 56, 1.2);
    },
    barrel(c) {
      c.fillStyle = '#8a5d36';
      c.beginPath(); c.moveTo(-6, -13); c.quadraticCurveTo(-7.8, -6.5, -6, 0); c.lineTo(6, 0); c.quadraticCurveTo(7.8, -6.5, 6, -13); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(2, -13, 4, 13);
      c.fillStyle = 'rgba(255,230,190,0.25)'; c.fillRect(-5, -13, 2, 13);
      c.fillStyle = '#3e3630'; c.fillRect(-7, -10.5, 14, 1.3); c.fillRect(-7, -3.2, 14, 1.3);
      c.fillStyle = '#a7774a'; c.beginPath(); c.ellipse(0, -13, 6, 2.2, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(60,35,20,0.4)'; c.lineWidth = 0.4; c.stroke();
    },
    crates(c, p, rng) {
      const crate = (x, y, w, h) => {
        c.fillStyle = '#b48552'; c.fillRect(x, y, w, h);
        c.fillStyle = 'rgba(0,0,0,0.22)'; for (let yy = y + 3; yy < y + h; yy += 3.4) c.fillRect(x, yy, w, 0.7);
        c.strokeStyle = '#7a5434'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      };
      crate(-11, -10, 13, 10); crate(1, -9, 11, 9); crate(-6, -19, 12, 9);
      for (let i = 0; i < 7; i++) { c.fillStyle = rng() < 0.6 ? '#d8402f' : '#f2c94c'; c.beginPath(); c.arc(-4 + rng() * 8, -20 - rng() * 1.6, 1.6, 0, TAU); c.fill(); }
    },
    hay(c, p, rng) {
      // a round bale lying on its side: far end, body, then the spiral face toward us
      c.fillStyle = '#b8903e'; c.beginPath(); c.ellipse(4, -11, 6, 8.5, 0, 0, TAU); c.fill();
      c.fillStyle = '#cfa64e'; c.fillRect(-4, -19.5, 8, 17);
      c.fillStyle = 'rgba(255,240,180,0.35)'; c.fillRect(-4, -19.5, 8, 3);
      c.strokeStyle = 'rgba(120,85,30,0.55)'; c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(-1, -19.3); c.lineTo(6, -19.3); c.moveTo(-1, -2.7); c.lineTo(6, -2.7); c.stroke();
      c.fillStyle = '#e4c36e'; c.beginPath(); c.ellipse(-4, -11, 6, 8.5, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(150,108,40,0.7)'; c.lineWidth = 0.55;
      c.beginPath();
      for (let a = 0; a < TAU * 2.6; a += 0.25) { const r = 0.6 + a * 0.33; const x = -4 + Math.cos(a) * r * 0.7, y = -11 + Math.sin(a) * r; if (a === 0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
      c.strokeStyle = 'rgba(255,244,190,0.7)'; c.lineWidth = 0.45;
      c.beginPath(); for (let i = 0; i < 12; i++) { const a = rng() * TAU; c.moveTo(-4 + Math.cos(a) * 5.6, -11 + Math.sin(a) * 8); c.lineTo(-4 + Math.cos(a) * 7, -11 + Math.sin(a) * 9.6); } c.stroke();
    },
    rock(c, p, rng) {
      c.fillStyle = '#8c8676'; c.beginPath(); blob(c, 0, -4.5, 8.5, 5.5, rng, 0.14, 9); c.fill();
      c.fillStyle = '#aba493'; c.beginPath(); blob(c, -1.4, -5.6, 6, 3.8, rng, 0.14, 9); c.fill();
      c.fillStyle = '#cbc5b4'; c.beginPath(); c.ellipse(-2.6, -7, 2.6, 1.3, -0.3, 0, TAU); c.fill();
      c.fillStyle = 'rgba(110,150,70,0.75)'; c.beginPath(); blob(c, 1.5, -8.2, 3.6, 1.6, rng, 0.25, 8); c.fill();
    },
    lamp(c, p, rng) {
      // painted iron-green post (never black): flared foot, tapered shaft lit on the left
      c.fillStyle = 'rgba(40,55,35,0.22)'; c.beginPath(); c.ellipse(0, -0.2, 3.8, 1.2, 0, 0, TAU); c.fill();
      c.fillStyle = LAMP.iron;
      c.beginPath(); c.moveTo(-3.1, 0); c.quadraticCurveTo(-1.5, -0.8, -1.35, -3.6); c.lineTo(1.35, -3.6); c.quadraticCurveTo(1.5, -0.8, 3.1, 0); c.closePath(); c.fill();
      c.fillStyle = LAMP.hi; c.beginPath(); c.moveTo(-3.1, 0); c.quadraticCurveTo(-1.5, -0.8, -1.35, -3.6); c.lineTo(-0.7, -3.6); c.quadraticCurveTo(-1, -0.6, -2, 0); c.closePath(); c.fill();
      const g = c.createLinearGradient(-1.3, 0, 1.3, 0);
      g.addColorStop(0, LAMP.hi); g.addColorStop(0.38, LAMP.iron); g.addColorStop(1, LAMP.dark);
      c.fillStyle = g;
      c.beginPath(); c.moveTo(-1.3, -3.4); c.lineTo(-0.8, -21.2); c.lineTo(0.8, -21.2); c.lineTo(1.3, -3.4); c.closePath(); c.fill();
      c.fillStyle = LAMP.iron; c.fillRect(-1.9, -22.4, 3.8, 1.4);
      c.fillStyle = LAMP.hi; c.fillRect(-1.9, -22.4, 1.2, 1.4);
      // cream glass lantern, faintly warm even by day, in a verdigris frame
      c.beginPath(); c.moveTo(-2.1, -22.2); c.lineTo(-2.9, -27.2); c.lineTo(2.9, -27.2); c.lineTo(2.1, -22.2); c.closePath();
      c.fillStyle = 'rgba(243,230,201,0.85)'; c.fill();
      c.fillStyle = 'rgba(255,206,140,0.32)'; c.beginPath(); c.ellipse(0.2, -24.3, 1.3, 1.9, 0, 0, TAU); c.fill();
      c.strokeStyle = LAMP.verd; c.lineWidth = 0.45;
      c.beginPath(); c.moveTo(-2.1, -22.2); c.lineTo(-2.9, -27.2); c.lineTo(2.9, -27.2); c.lineTo(2.1, -22.2); c.closePath();
      c.moveTo(0, -22.2); c.lineTo(0, -27.2); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(-2.2, -26.6, 0.6, 3.6);
      c.fillStyle = LAMP.verd; c.beginPath(); c.moveTo(-3.7, -27); c.lineTo(0, -30.8); c.lineTo(3.7, -27); c.closePath(); c.fill();
      c.fillStyle = LAMP.verdHi; c.beginPath(); c.moveTo(-3.7, -27); c.lineTo(0, -30.8); c.lineTo(-0.4, -27); c.closePath(); c.fill();
      c.fillStyle = LAMP.verdDark; c.fillRect(-3.7, -27.4, 7.4, 0.8);
      c.fillStyle = LAMP.verd; c.beginPath(); c.arc(0, -31.4, 0.85, 0, TAU); c.fill();
      if (rng() < 0.5) {
        // a hanging basket of flowers on a little scroll arm
        c.strokeStyle = LAMP.iron; c.lineWidth = 0.6;
        c.beginPath(); c.moveTo(0.7, -18.4); c.lineTo(4.6, -18.4); c.quadraticCurveTo(5.6, -18.4, 5.2, -17.4); c.stroke();
        c.strokeStyle = 'rgba(70,80,60,0.6)'; c.lineWidth = 0.3;
        c.beginPath(); c.moveTo(4.6, -18.2); c.lineTo(3.2, -14.6); c.moveTo(4.6, -18.2); c.lineTo(6, -14.6); c.stroke();
        c.fillStyle = '#6f9e4a';
        for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(2.4 + rng() * 4.4, -13.2 + rng() * 1.4, 0.5, 0.95, rng() - 0.5, 0, TAU); c.fill(); }
        c.fillStyle = '#8a5d36'; c.beginPath(); c.ellipse(4.6, -14.4, 2.6, 1.7, 0, 0, Math.PI); c.fill();
        c.fillStyle = '#5f9445'; c.beginPath(); c.ellipse(4.6, -14.6, 2.7, 1.1, 0, Math.PI, TAU); c.fill();
        const cols = rng() < 0.5 ? ['#f07fa6', '#fbf6f2', '#e8453c'] : ['#9b7fd1', '#fbf6f2', '#f4c431'];
        for (let i = 0; i < 9; i++) { c.fillStyle = cols[i % 3]; c.beginPath(); c.arc(2.3 + rng() * 4.6, -15.2 - rng() * 1.4, 0.55 + rng() * 0.25, 0, TAU); c.fill(); }
      }
    },
    woodpile(c, p, rng) {
      for (let row = 0; row < 3; row++) {
        for (let k = 0; k < 5 - row; k++) {
          const x = -12 + row * 3 + k * 6, y = -3.4 - row * 5;
          c.fillStyle = '#7a5434'; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill();
          c.fillStyle = '#d8b07a'; c.beginPath(); c.arc(x - 0.2, y - 0.2, 2.2, 0, TAU); c.fill();
          c.strokeStyle = 'rgba(120,80,40,0.6)'; c.lineWidth = 0.35; c.beginPath(); c.arc(x - 0.2, y - 0.2, 1.1, 0, TAU); c.stroke();
        }
      }
      c.fillStyle = '#5c3e26'; c.fillRect(-16, -18, 32, 2);
    },
    trough(c) {
      c.fillStyle = '#7a5434'; c.fillRect(-14, -6, 28, 6);
      c.fillStyle = '#9c6b3f'; c.fillRect(-14, -8, 28, 2.4);
      c.fillStyle = '#5fa7bd'; c.fillRect(-12.5, -7.6, 25, 1.6);
      c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(-9, -7.4, 6, 0.6);
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(-14, -3, 28, 0.6);
    },
    wheelbarrow(c) {
      c.fillStyle = '#4e321e'; c.fillRect(-14, -5, 9, 1.2);
      c.fillStyle = '#6a8a5a'; c.beginPath(); c.moveTo(-8, -10); c.lineTo(8, -10); c.lineTo(5, -3); c.lineTo(-6, -3); c.closePath(); c.fill();
      c.fillStyle = '#7f6a44'; c.beginPath(); c.ellipse(0, -10, 8, 1.6, 0, 0, TAU); c.fill();
      c.fillStyle = '#2f2a26'; c.beginPath(); c.arc(8, -3, 3, 0, TAU); c.fill(); c.fillStyle = '#6a6056'; c.beginPath(); c.arc(8, -3, 1.2, 0, TAU); c.fill();
    },
    stump(c) {
      c.fillStyle = '#6e4a2e'; c.fillRect(-6, -6, 12, 6);
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(1, -6, 5, 6);
      c.fillStyle = '#d6b27e'; c.beginPath(); c.ellipse(0, -6, 6, 2.4, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(140,95,50,0.6)'; c.lineWidth = 0.35; c.beginPath(); c.ellipse(0, -6, 3.6, 1.4, 0, 0, TAU); c.ellipse(0, -6, 1.6, 0.6, 0, 0, TAU); c.stroke();
    },
    log(c) {
      c.fillStyle = '#6e4a2e'; c.fillRect(-14, -8, 26, 8);
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(-14, -3, 26, 3);
      c.fillStyle = 'rgba(120,160,70,0.7)'; c.beginPath(); c.ellipse(-4, -8, 7, 1.6, 0, 0, TAU); c.fill();
      c.fillStyle = '#d6b27e'; c.beginPath(); c.ellipse(12, -4, 2.4, 4, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(140,95,50,0.6)'; c.lineWidth = 0.35; c.beginPath(); c.ellipse(12, -4, 1.2, 2, 0, 0, TAU); c.stroke();
    },
    skeps(c, p, rng) {
      c.fillStyle = '#6e4527'; c.fillRect(-18, -8, 36, 2.6); c.fillRect(-16, -6, 2, 6); c.fillRect(14, -6, 2, 6);
      for (const sx of [-9, 9]) {
        c.fillStyle = '#c99a48'; c.beginPath(); c.moveTo(sx - 8, -8); c.quadraticCurveTo(sx - 8, -24, sx, -24); c.quadraticCurveTo(sx + 8, -24, sx + 8, -8); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(120,80,30,0.6)'; c.lineWidth = 0.7; c.beginPath();
        for (let y = -10; y > -22; y -= 2.6) { const hw = 8 * Math.sqrt(Math.max(0, 1 - ((y + 8) / -16) ** 2)); c.moveTo(sx - hw, y); c.lineTo(sx + hw, y); }
        c.stroke();
        c.fillStyle = 'rgba(255,235,170,0.35)'; c.beginPath(); c.ellipse(sx - 3, -18, 2.6, 4, -0.4, 0, TAU); c.fill();
        c.fillStyle = '#3a2a1c'; c.beginPath(); c.ellipse(sx, -9.2, 2, 1.2, 0, Math.PI, TAU); c.fill();
      }
    },
    scarecrow(c) {
      c.fillStyle = '#6e4527'; c.fillRect(-1, -34, 2, 34); c.fillRect(-12, -26, 24, 1.8);
      c.fillStyle = '#5f86a6'; c.beginPath(); c.moveTo(-9, -27); c.lineTo(9, -27); c.lineTo(6, -12); c.lineTo(-6, -12); c.closePath(); c.fill();
      c.fillStyle = '#b65c4a'; c.fillRect(-1.5, -27, 3, 15);
      c.strokeStyle = '#e2bd5e'; c.lineWidth = 0.8; c.beginPath(); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { c.moveTo(s * 12, -25.5); c.lineTo(s * (13.5 + k), -24 + k * 1.2); } c.stroke();
      c.fillStyle = '#efd9a0'; c.beginPath(); c.arc(0, -31, 3.6, 0, TAU); c.fill();
      c.fillStyle = '#a8823a'; c.beginPath(); c.ellipse(0, -34, 7, 1.8, 0, 0, TAU); c.fill(); c.fillRect(-3.6, -38.5, 7.2, 4.5);
      c.fillStyle = '#3a2a1c'; c.fillRect(-1.6, -31.5, 0.8, 0.8); c.fillRect(0.8, -31.5, 0.8, 0.8);
    },
    birdbath(c) {
      c.fillStyle = '#b5ad9a'; c.fillRect(-2, -11, 4, 11); c.fillRect(-4, -1.6, 8, 1.6);
      c.fillStyle = '#cfc8b6'; c.beginPath(); c.ellipse(0, -11, 7.5, 2.6, 0, 0, TAU); c.fill();
      c.fillStyle = '#7fbccb'; c.beginPath(); c.ellipse(0, -11.3, 5.8, 1.7, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(-3, -11.8, 2.5, 0.5);
    },
    boat(c) {
      c.fillStyle = '#6e4527';
      c.beginPath(); c.moveTo(-20, -2); c.quadraticCurveTo(0, 7, 20, -2); c.quadraticCurveTo(14, -7, 0, -7); c.quadraticCurveTo(-14, -7, -20, -2); c.fill();
      c.fillStyle = '#c0905e';
      c.beginPath(); c.moveTo(-17, -2.6); c.quadraticCurveTo(0, 4, 17, -2.6); c.quadraticCurveTo(12, -5.6, 0, -5.6); c.quadraticCurveTo(-12, -5.6, -17, -2.6); c.fill();
      c.fillStyle = '#8a5d36'; c.fillRect(-6, -5, 2.4, 7); c.fillRect(5, -5, 2.4, 7);
      c.strokeStyle = '#d9b27a'; c.lineWidth = 1; c.beginPath(); c.moveTo(-10, -4); c.lineTo(10, 3); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.moveTo(-18, -3); c.quadraticCurveTo(-8, -6.5, 0, -6.6); c.lineTo(0, -6); c.quadraticCurveTo(-8, -5.6, -18, -2.4); c.fill();
    },
  };

  // ================================================================ fences
  function FenceSeg(ax, ay, bx, by, kind) {
    this.kind = 'fence'; this.ax = ax; this.ay = ay; this.bx = bx; this.by = by; this.fk = kind;
    this.x = (ax + bx) / 2; this.y = Math.max(ay, by);
    this.bx0 = Math.min(ax, bx) - 3; this.bx1 = Math.max(ax, bx) + 3; this.by0 = Math.min(ay, by) - 14; this.by1 = this.y + 2;
  }
  FenceSeg.prototype.draw = function (ctx, view) {
    const ax = this.ax, ay = this.ay, bx = this.bx, by = this.by, len = Math.hypot(bx - ax, by - ay);
    if (this.fk === 'picket') {
      const n = Math.max(1, Math.round(len / 3.4)), HT = 9;
      ctx.strokeStyle = '#cfc6b2'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(ax, ay - 3); ctx.lineTo(bx, by - 3); ctx.moveTo(ax, ay - 6.8); ctx.lineTo(bx, by - 6.8); ctx.stroke();
      ctx.fillStyle = '#f6f1e6';
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const u = i / n, x = ax + (bx - ax) * u, y = ay + (by - ay) * u;
        ctx.moveTo(x - 0.9, y); ctx.lineTo(x - 0.9, y - HT + 1.2); ctx.lineTo(x, y - HT); ctx.lineTo(x + 0.9, y - HT + 1.2); ctx.lineTo(x + 0.9, y);
      }
      ctx.fill();
      if (view.lod > 0) {
        ctx.fillStyle = 'rgba(120,110,90,0.35)';
        ctx.beginPath();
        for (let i = 0; i <= n; i++) { const u = i / n, x = ax + (bx - ax) * u, y = ay + (by - ay) * u; ctx.rect(x + 0.3, y - HT + 1.5, 0.6, HT - 1.5); }
        ctx.fill();
      }
    } else if (this.fk === 'wattle') {
      // woven hurdle: stakes with willow withies bending over and under them
      const n = Math.max(1, Math.round(len / 4.5)), HT = 10.5, dx = (bx - ax) / n, dy = (by - ay) / n;
      ctx.fillStyle = '#6e4527';
      ctx.beginPath();
      for (let i = 0; i <= n; i++) ctx.rect(ax + dx * i - 0.6, ay + dy * i - HT - 1.4, 1.2, HT + 1.4);
      ctx.fill();
      for (let tone = 0; tone < 2; tone++) {   // two strokes: the withies alternate light and dark
        ctx.strokeStyle = tone ? '#a77a4b' : '#8d633a'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = tone; k < 4; k += 2) {
          const yy = -2 - k * 2.5;
          ctx.moveTo(ax, ay + yy);
          for (let i = 0; i < n; i++) ctx.quadraticCurveTo(ax + dx * (i + 0.5), ay + dy * (i + 0.5) + yy + ((i + k) % 2 ? 0.7 : -0.7), ax + dx * (i + 1), ay + dy * (i + 1) + yy);
        }
        ctx.stroke();
      }
      if (view.lod > 1) {
        ctx.strokeStyle = 'rgba(236,206,156,0.4)'; ctx.lineWidth = 0.5;
        ctx.beginPath();
        for (let k = 0; k < 4; k++) { const yy = -2.8 - k * 2.5; ctx.moveTo(ax, ay + yy); ctx.lineTo(bx, by + yy); }
        ctx.stroke();
      }
    } else {
      const n = Math.max(1, Math.round(len / 20)), HT = 12;
      ctx.strokeStyle = '#a77a4b'; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(ax, ay - 4.5); ctx.lineTo(bx, by - 4.5); ctx.moveTo(ax, ay - 9.5); ctx.lineTo(bx, by - 9.5); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,230,190,0.35)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(ax, ay - 10.2); ctx.lineTo(bx, by - 10.2); ctx.stroke();
      ctx.fillStyle = COL.woodDark;
      ctx.beginPath();
      for (let i = 0; i <= n; i++) { const u = i / n, x = ax + (bx - ax) * u, y = ay + (by - ay) * u; ctx.rect(x - 1.3, y - HT, 2.6, HT); }
      ctx.fill();
    }
  };
  FenceSeg.prototype.shadowPasses = SP_SOFT;
  FenceSeg.prototype.traceShadow = function (sc, sx, sy) {
    const h = this.fk === 'picket' ? 8 : this.fk === 'wattle' ? 10 : 11;
    HX[0] = this.ax; HY[0] = this.ay; HX[1] = this.bx; HY[1] = this.by;
    HX[2] = this.bx + sx * h; HY[2] = this.by + sy * h; HX[3] = this.ax + sx * h; HY[3] = this.ay + sy * h;
    polyCW(sc, 4);
  };
  function Gate(x, y, ang, w, kind) {
    this.kind = 'gate'; this.x = x; this.y = y; this.ang = ang; this.w = w; this.fk = kind;
    this.bx0 = x - w; this.bx1 = x + w; this.by0 = y - 18; this.by1 = y + 4;
  }
  Gate.prototype.draw = function (ctx) {
    const ca = Math.cos(this.ang), sa = Math.sin(this.ang), hw = this.w / 2;
    const ax = this.x - ca * hw, ay = this.y - sa * hw, bx = this.x + ca * hw, by = this.y + sa * hw;
    const HT = this.fk === 'picket' ? 12 : 14;
    ctx.fillStyle = this.fk === 'picket' ? '#ece5d6' : COL.woodDark;
    ctx.fillRect(ax - 1.8, ay - HT, 3.6, HT); ctx.fillRect(bx - 1.8, by - HT, 3.6, HT);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(ax + 0.6, ay - HT, 1.2, HT); ctx.fillRect(bx + 0.6, by - HT, 1.2, HT);
    // gate leaf swung open against the left post
    ctx.strokeStyle = this.fk === 'picket' ? '#f6f1e6' : '#a77a4b'; ctx.lineWidth = 1.4;
    const lx = ax + 2.5, ly = ay + 3.5;
    ctx.beginPath(); ctx.moveTo(ax, ay - 2); ctx.lineTo(lx, ly - 2); ctx.moveTo(ax, ay - 8); ctx.lineTo(lx, ly - 8);
    ctx.moveTo(lx, ly - 1); ctx.lineTo(lx, ly - 9); ctx.stroke();
    ctx.fillStyle = '#e2c46a'; ctx.beginPath(); ctx.arc(ax, ay - HT - 0.6, 1.3, 0, TAU); ctx.arc(bx, by - HT - 0.6, 1.3, 0, TAU); ctx.fill();
  };

  function buildFences() {
    for (const w of geo.wattle) {
      for (let i = 1; i < w.length; i++) {
        const o = new FenceSeg(w[i - 1][0], w[i - 1][1], w[i][0], w[i][1], 'wattle');
        o.shadowPasses = SP_SOLID;
        objects.push(o);
      }
    }
    for (const f of L.fences) {
      const kind = f.kind || 'rail', gates = f.gates || [];
      for (let i = 1; i < f.pts.length; i++) {
        const a = f.pts[i - 1], b = f.pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len < 1) continue;
        const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
        // cut gaps where gates sit on this edge
        const cuts = [];
        for (const g of gates) {
          const t = (g.x - a[0]) * ux + (g.y - a[1]) * uy, off = Math.abs((g.x - a[0]) * uy - (g.y - a[1]) * ux);
          if (t > 0 && t < len && off < 4) { cuts.push([t - g.w / 2, t + g.w / 2]); objects.push(new Gate(a[0] + ux * t, a[1] + uy * t, Math.atan2(uy, ux), g.w, kind)); }
        }
        cuts.sort((p, q) => p[0] - q[0]);
        let t0 = 0;
        const runs = [];
        for (const c of cuts) { if (c[0] > t0) runs.push([t0, c[0]]); t0 = Math.max(t0, c[1]); }
        if (t0 < len) runs.push([t0, len]);
        // short segments keep depth sorting right for fences running north–south
        const segLen = Math.abs(uy) > 0.5 ? 14 : 48;
        for (const r of runs) {
          for (let s = r[0]; s < r[1] - 0.5; s += segLen) {
            const e = Math.min(r[1], s + segLen);
            objects.push(new FenceSeg(a[0] + ux * s, a[1] + uy * s, a[0] + ux * e, a[1] + uy * e, kind));
          }
        }
      }
    }
  }

  // ================================================================ lights
  /** Window and lamp states follow the clock and the darkness of the sky. */
  function updateLights(dt, hour) {
    const env = BH.Env || {};
    const dark = env.darkness || 0;
    const hn = hour < 12 ? hour + 24 : hour;   // 12 → 36 timeline across midnight
    const k = 1 - Math.exp(-dt * 0.9);
    for (const o of houses) {
      let sum = 0;
      for (const w of o.windows) {
        const off = w.offAt < 12 ? w.offAt + 24 : w.offAt;
        const evening = hn >= 15 && hn < off, morning = hn >= w.onAt + 24 && hn < 33;
        const target = (evening || morning) && dark > w.dark ? (w.upper ? 0.85 : 1) : 0;
        w.glow += (target - w.glow) * k;
        sum += w.glow;
      }
      o.glow = sum;
    }
    for (const o of lamps) o.lit += ((dark > o.litAt ? 1 : 0) - o.lit) * k;
  }
  function registerLights(view) {
    const env = BH.Env;
    if (!env || !env.addLight || !(env.darkness > 0.05)) return;
    const m = 140;
    for (const o of lamps) {
      if (o.lit < 0.02 || !view.inView(o.x, o.y, m)) continue;
      const f = 0.94 + 0.06 * Math.sin(view.time * 7 + o.flick);
      env.addLight(o.x, o.y - LAMP_Y, 92, P.lampGlow, 0.95 * o.lit * f);
    }
    for (const o of houses) {
      if (o.glow < 0.02 || !view.inView(o.x, o.y - 30, m)) continue;
      for (const w of o.windows) {
        if (w.glow < 0.05 || w.fan) continue;
        if (w.upper) env.addLight(o.x + w.x + w.w / 2, o.y + w.y + w.h, 22, P.windowGlow, 0.45 * w.glow);
        else env.addLight(o.x + w.x + w.w / 2, o.y + 6, 40, P.windowGlow, 0.55 * w.glow);
      }
    }
  }

  // =============================================================== shadows
  /** Shadow masks, both cached and only repainted when the sun has visibly moved:
   *  `world` covers the whole map at low resolution for far zoom, where every caster is on
   *  screen; `view` covers the visible region plus a margin at near zoom, so a still or
   *  slowly panning camera reuses it, and is also repainted when the view leaves it or the
   *  zoom crosses a resolution step. The turning windmill sails are stroked per frame. */
  const shadowMasks = {
    view: { cv: null, ctx: null, x0: 0, y0: 0, x1: 0, y1: 0, rs: 0, sx: NaN, sy: NaN, ver: 0 },
    world: { cv: null, ctx: null, x0: 0, y0: 0, x1: W, y1: H, rs: 0, sx: NaN, sy: NaN, ver: 0 },
  };
  const shadowVis = [];
  const SHADOW_PASSES = [SP_SOLID, SP_SOFT, SP_LINE];
  const SHADOW_FLUSH = 24;          // casters per fill: huge overlapping paths rasterise slowly
  const WORLD_SHADOW_RES = 0.3;     // px per unit of the cached far-zoom mask
  const FAR_SHADOW_SCALE = 1.25;    // below this view.scale the cached world mask is used
  const NEAR_MASK_MARGIN = 0.3;     // near mask: extra region around the view (fraction of its size)
  const SAIL_SHADOW_ALPHA = 0.75;   // sail shadows relative to solid ones (canvas is thin)

  function shadowVector() {
    const sun = BH.Env && BH.Env.sun;
    if (!sun || !(sun.shadowAlpha > 0.02)) return null;
    let sx = sun.shadowX || 0, sy = sun.shadowY || 0;
    const len0 = Math.hypot(sx, sy);
    if (len0 > MAX_SHADOW_LEN) { sx *= MAX_SHADOW_LEN / len0; sy *= MAX_SHADOW_LEN / len0; }
    SV.sx = sx; SV.sy = sy; SV.len = Math.min(len0, MAX_SHADOW_LEN); SV.alpha = sun.shadowAlpha;
    return SV;
  }
  const SV = { sx: 0, sy: 0, len: 0, alpha: 0 };

  function ensureMask(m, w, h) {
    if (!m.cv || m.cv.width < w || m.cv.height < h) {
      m.cv = BH.makeCanvas(Math.max(w, m.cv ? m.cv.width : 0), Math.max(h, m.cv ? m.cv.height : 0));
      m.ctx = m.cv.getContext('2d');
    }
    return m.ctx;
  }
  /** Paint every caster that can shade region [x0,x1]×[y0,y1] into sc as opaque shapes. */
  function paintShadowMask(sc, x0, y0, x1, y1, rs, v) {
    const cw = Math.ceil((x1 - x0) * rs) + 2, ch = Math.ceil((y1 - y0) * rs) + 2;
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.clearRect(0, 0, cw, ch);
    sc.setTransform(rs, 0, 0, rs, -x0 * rs, -y0 * rs);
    sc.fillStyle = SHADOW_COLOR; sc.strokeStyle = SHADOW_COLOR; sc.lineCap = 'round'; sc.lineJoin = 'round';
    const sx = v.sx, sy = v.sy, REACH = 260;  // tallest caster: those up-sun of the region still shade it
    const ex0 = x0 - Math.max(0, sx) * REACH - 20, ex1 = x1 - Math.min(0, sx) * REACH + 20;
    const ey0 = y0 - Math.max(0, sy) * REACH - 20, ey1 = y1 - Math.min(0, sy) * REACH + 20;
    let n = 0;
    for (let i = 0; i < casters.length; i++) {
      const o = casters[i];
      if (o.x >= ex0 - o.r0 && o.x <= ex1 + o.r0 && o.y >= ey0 - o.r0 && o.y <= ey1 + o.r0) shadowVis[n++] = o;
    }
    for (let pi = 0; pi < SHADOW_PASSES.length; pi++) {
      const pass = SHADOW_PASSES[pi];
      const line = pass === SP_LINE;
      // opaque shapes filled in separate batches still union perfectly; airy
      // shapes use one alpha per batch, so a little overlap darkening is fine
      sc.globalAlpha = pass === SP_SOFT ? 0.55 : 1;
      sc.lineWidth = 2;
      let k = 0;
      sc.beginPath();
      for (let i = 0; i < n; i++) {
        const o = shadowVis[i];
        if (!(o.shadowPasses & pass)) continue;
        o.traceShadow(sc, sx, sy, v.len, pass);
        if (++k === SHADOW_FLUSH) { if (line) sc.stroke(); else sc.fill(); sc.beginPath(); k = 0; }
      }
      if (k) { if (line) sc.stroke(); else sc.fill(); }
    }
    sc.globalAlpha = 1;
    shadowVis.fill(null, 0, n);
  }

  /** Sun movement worth repainting a mask for (coarser steps at high sim speed). */
  function sunStep() { return 0.006 * Math.max(1, (BH.sim ? BH.sim.speed : 1) / 3); }
  function sunMoved(m, v) { const thr = sunStep(); return Math.abs(v.sx - m.sx) > thr || Math.abs(v.sy - m.sy) > thr; }
  function repaintMask(m, v) {
    ensureMask(m, Math.ceil((m.x1 - m.x0) * m.rs) + 2, Math.ceil((m.y1 - m.y0) * m.rs) + 2);
    const t0 = now();
    paintShadowMask(m.ctx, m.x0, m.y0, m.x1, m.y1, m.rs, v);
    m.sx = v.sx; m.sy = v.sy; m.ver++;
    stats.maskRebuilds++; stats.maskMs += now() - t0;
  }
  /** The mask for this view (painted only when stale). */
  function shadowMaskFor(view, v) {
    if (view.scale < FAR_SHADOW_SCALE) {
      const m = shadowMasks.world;
      if (!m.cv || sunMoved(m, v)) { m.rs = WORLD_SHADOW_RES; repaintMask(m, v); }
      return m;
    }
    const m = shadowMasks.view;
    // resolution in steps, so a slow zoom does not repaint every frame
    const rs = clamp(Math.round(view.scale * 0.35 / 0.15) * 0.15, 0.3, 0.9);
    if (!m.cv || m.rs !== rs || view.left < m.x0 || view.top < m.y0 || view.right > m.x1 || view.bottom > m.y1 || sunMoved(m, v)) {
      const mx = (view.right - view.left) * NEAR_MASK_MARGIN, my = (view.bottom - view.top) * NEAR_MASK_MARGIN;
      m.x0 = view.left - mx; m.x1 = view.right + mx; m.y0 = view.top - my; m.y1 = view.bottom + my; m.rs = rs;
      repaintMask(m, v);
    }
    return m;
  }
  /** Composite the view's part of mask m into ctx (caller sets globalAlpha). */
  function blitMask(ctx, view, m) {
    const x0 = Math.max(m.x0, view.left), y0 = Math.max(m.y0, view.top), x1 = Math.min(m.x1, view.right), y1 = Math.min(m.y1, view.bottom);
    if (x1 <= x0 || y1 <= y0) return;
    const rs = m.rs;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(m.cv, (x0 - m.x0) * rs, (y0 - m.y0) * rs, (x1 - x0) * rs, (y1 - y0) * rs, x0, y0, x1 - x0, y1 - y0);
  }
  /** The turning sails sweep their shadows across the hillside (stroked per frame). */
  function drawSailShadows(ctx, view, v) {
    if (!windmill || windmill.bx1 < view.left - 300 || windmill.bx0 > view.right + 300 || windmill.by1 < view.top - 300 || windmill.by0 > view.bottom + 300) return;
    ctx.globalAlpha = SHADOW_ALPHA * v.alpha * SAIL_SHADOW_ALPHA;
    ctx.strokeStyle = SHADOW_COLOR; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); windmill.traceShadow(ctx, v.sx, v.sy, v.len, SP_SAIL); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawShadows(ctx, view) {
    const v = shadowVector();
    if (!v) return;
    // already composed into the ground this frame: only the moving sails are left
    if (ctx === BH.ctx && comp.frame === view.frame && comp.baked) { drawSailShadows(ctx, view, v); return; }
    ctx.globalAlpha = SHADOW_ALPHA * v.alpha;
    blitMask(ctx, view, shadowMaskFor(view, v));
    ctx.globalAlpha = 1;
    drawSailShadows(ctx, view, v);
  }

  // ======================================================= ground composite
  /** While the camera holds still, the ground (overview image or tiles) and the world's cast
   *  shadows are composed once into a screen-sized canvas, so each frame costs a single
   *  unscaled copy instead of a scaled ground pass plus a full-screen shadow blend. It is
   *  recomposed when the view, the shadow mask or the shadow strength changes, and while a
   *  visible tile is still a stand-in. A moving camera draws directly (a composite would
   *  only add a copy). Only the main canvas uses it, never main's cache-warming passes. */
  const comp = { cv: null, ctx: null, ok: false, cx: NaN, cy: NaN, zoom: NaN, w: 0, h: 0, dpr: 0, b: 0, mask: null, ver: -1, alpha: -1,
    baked: false, frame: -1, builds: 0, builtAt: -1e9, buildMs: 0, seenMask: null, seenVer: -1, verFrame: -1e9, gap: Infinity };
  const lastView = { cx: NaN, cy: NaN, zoom: NaN, w: 0, h: 0, dpr: 0 };
  let groundComplete = false;   // the main canvas's last ground had no stand-in tiles
  const BAKE_MIN_GAP = 3;   // frames between shadow-mask repaints below which shadows stay a separate pass
  const COMPOSITE_MAX_PX = 16e6;   // device pixels: beyond this (huge 2× screens) the extra canvas costs too much memory
  function sameView(a, view) { return a.cx === view.cx && a.cy === view.cy && a.zoom === view.zoom && a.w === view.w && a.h === view.h && a.dpr === view.dpr; }
  function keepView(a, view) { a.cx = view.cx; a.cy = view.cy; a.zoom = view.zoom; a.w = view.w; a.h = view.h; a.dpr = view.dpr; }
  function drawComposite(ctx, view, b) {
    const v = shadowVector();
    const m = v ? shadowMaskFor(view, v) : null;
    const alpha = v ? Math.round(SHADOW_ALPHA * v.alpha * 100) / 100 : 0;   // steps of 0.01: re-bake only on a visible change
    // When the mask is repainted nearly every frame (the sun racing at high sim speed),
    // re-baking would cost more than blending it: then only the ground is cached and the
    // mask is blended per frame as usual. (Shadow strength changes are throttled below.)
    if (m !== comp.seenMask || (m && m.ver !== comp.seenVer)) {
      comp.gap = m === comp.seenMask ? view.frame - comp.verFrame : Infinity;
      comp.seenMask = m; comp.seenVer = m ? m.ver : -1; comp.verFrame = view.frame;
    }
    const bake = !!m && comp.gap >= (comp.baked ? BAKE_MIN_GAP - 1 : BAKE_MIN_GAP);   // a little hysteresis
    const cw = ctx.canvas.width, ch = ctx.canvas.height;
    if (!comp.cv) { comp.cv = BH.makeCanvas(cw, ch); comp.ctx = comp.cv.getContext('2d'); }
    const sameGround = comp.ok && sameView(comp, view) && comp.b === b && comp.baked === bake && comp.cv.width === cw && comp.cv.height === ch;
    // a shadow-only change re-bakes at most every few build-times (the sun's crawl is not
    // visible frame to frame; on a big 2× canvas a rebuild costs several frames' worth)
    const fresh = sameGround && (!bake || (comp.mask === m && comp.ver === m.ver && comp.alpha === alpha) ||
      now() - comp.builtAt < Math.min(600, comp.buildMs * 8));
    if (!fresh) {
      const t0 = now();
      if (comp.cv.width !== cw || comp.cv.height !== ch) { comp.cv.width = cw; comp.cv.height = ch; }
      const c = comp.ctx;
      c.setTransform(ctx.getTransform());
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      // the camera keeps the world filling the screen; paint a backdrop only if it doesn't
      if (view.left < 0 || view.top < 0 || view.right > W || view.bottom > H) { c.fillStyle = '#6c9b4c'; c.fillRect(view.left - 2, view.top - 2, view.right - view.left + 4, view.bottom - view.top + 4); }
      const complete = paintGround(c, view, b);
      if (bake) { c.globalAlpha = alpha; blitMask(c, view, m); c.globalAlpha = 1; }
      keepView(comp, view);
      comp.ok = complete; comp.b = b; comp.baked = bake; comp.mask = m; comp.ver = m ? m.ver : -1; comp.alpha = alpha; comp.builds++;
      comp.builtAt = now(); comp.buildMs = comp.builtAt - t0;
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(comp.cv, 0, 0);
    ctx.restore();
    comp.frame = view.frame;
    return comp.ok;
  }

  // =============================================================== queries
  let solidGrid = null;   // spatial hash of things you cannot plant on (props, trunks)
  function buildQueries() {
    solidGrid = new BH.SpatialHash(64);
    for (const p of L.props) {
      const s = PROP_SHADOW[p.kind];
      if (!s || p.kind === 'boat') continue;
      solidGrid.insert({ x: p.x, y: p.y, r: Math.max(4, s.rx * (p.kind === 'rock' ? (p.r || 8) / 8 : 1)) });
    }
    for (const t of L.trees) solidGrid.insert({ x: t.x, y: t.y, r: t.kind === 'bush' ? t.r * 0.8 : Math.max(5, t.r * 0.16) });
  }
  const qOut = [];
  function onPath(x, y, pad) {
    for (const p of L.paths) {
      if (p.disc) { if (Math.hypot(x - p.disc.x, y - p.disc.y) < p.disc.r + pad) return true; continue; }
      const b = geo.bounds.get(p);
      if (b && (x < b.x0 - pad || x > b.x1 + pad || y < b.y0 - pad || y > b.y1 + pad)) continue;
      if (G.distToPolyline(x, y, p.poly) < p.width / 2 + pad) return true;
    }
    return false;
  }
  function isWater(x, y) {
    if (!L) return false;
    if (inPond(x, y, 0)) return true;
    for (const s of L.water.streams) {
      const b = geo.bounds.get(s);
      if (b && (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1)) continue;
      if (G.distToPolyline(x, y, s.poly) < s.width / 2) return true;
    }
    return false;
  }
  function canPlant(x, y) {
    if (!L) return false;
    if (x < 10 || y < 10 || x > W - 10 || y > H - 10) return false;
    for (const s of L.keepOut) if (G.shapeContains(s, x, y)) return false;
    if (inPond(x, y, 8)) return false;
    for (const s of L.water.streams) {
      const b = geo.bounds.get(s);
      if (b && (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1)) continue;
      if (G.distToPolyline(x, y, s.poly) < s.width / 2 + 6) return false;
    }
    if (onPath(x, y, 4)) return false;
    for (const br of L.bridges) if (Math.hypot(x - br.x, y - br.y) < br.length / 2 + 6) return false;
    for (const h of L.houses) if (x > h.x - h.w / 2 - 6 && x < h.x + h.w / 2 + 6 && y > h.y - h.depth - 6 && y < h.y + 4) return false;
    // the hive, its pad and its own ring of lavender and catmint; the wattle behind it
    const hv = L.hive, ex = (x - hv.x) / (RING_RX + 9), ey = (y - hv.y + 2) / (RING_RY + 7);
    if (ex * ex + ey * ey < 1) return false;
    for (const w of geo.wattle) if (G.distToPolyline(x, y, w) < 6) return false;
    const j = L.water.jetty;
    if (j && x > j.x0 - j.w && x < j.x0 + j.w && y > j.y0 - 6 && y < j.y1 + 6) return false;
    qOut.length = 0;
    solidGrid.query(x, y, 40, qOut);
    for (let i = 0; i < qOut.length; i++) if (Math.hypot(qOut[i].x - x, qOut[i].y - y) < qOut[i].r) return false;
    return true;
  }

  // =================================================================== pick
  function pick(x, y) {
    let best = null, bd = Infinity;
    for (const o of objects) {
      if (x < o.bx0 || x > o.bx1 || y < o.by0 || y > o.by1) continue;
      if (o.kind === 'fence' || o.kind === 'gate') continue;
      const d = Math.abs(o.y - y) + Math.abs(o.x - x) * 0.5;
      if (d < bd) { bd = d; best = o; }
    }
    if (!best) return null;
    if (best.kind === 'house') return { type: 'house', name: best.h.name || 'Cottage', ref: best.h };
    if (best.kind === 'tree') return { type: 'tree', name: best.t.name || TREE_NAMES[best.t.kind] || 'Tree', ref: best.t };
    if (best.kind === 'windmill') return { type: 'prop', name: best.p.name || 'Windmill', ref: best.p };
    return { type: 'prop', name: best.p.name || PROP_NAMES[best.p.kind] || best.p.kind, ref: best.p };
  }
  const TREE_NAMES = { oak: 'Oak tree', pine: 'Scots pine', birch: 'Silver birch', willow: 'Weeping willow', fruit: 'Apple tree in blossom', bush: 'Hedge bush' };
  const PROP_NAMES = { well: 'Village well', signpost: 'Signpost', bench: 'Bench', cart: 'Market cart', stall: 'Honey stall', barrel: 'Barrel', crates: 'Crates of apples',
    hay: 'Hay bale', rock: 'Rock', lamp: 'Lamp post', woodpile: 'Woodpile', trough: 'Water trough', wheelbarrow: 'Wheelbarrow', stump: 'Tree stump',
    log: 'Fallen log', skeps: 'Old straw skeps', scarecrow: 'Scarecrow', birdbath: 'Bird bath', washline: 'Washing line', boat: 'Rowing boat' };

  // ================================================================== init
  function buildObjects() {
    objects.length = 0; houses.length = 0; lamps.length = 0; casters.length = 0;
    for (const t of L.trees) objects.push(new Tree(t));
    for (const h of L.houses) { const o = new House(h); o.index = houses.length; houses.push(o); objects.push(o); }
    for (const p of L.props) {
      if (p.kind === 'jetty') continue;                    // painted into the ground
      if (p.kind === 'windmill') { windmill = new Windmill(p); objects.push(windmill); continue; }
      const o = new Prop(p);
      if (p.kind === 'washline') { o.bx0 = Math.min(p.x, p.x2) - 8; o.bx1 = Math.max(p.x, p.x2) + 8; o.by0 = Math.min(p.y, p.y2) - 26; o.by1 = Math.max(p.y, p.y2) + 4; o.y = Math.max(p.y, p.y2); }
      if (p.kind === 'lamp') lamps.push(o);
      objects.push(o);
    }
    buildFences();
    for (const o of objects) {
      if (!o.shadowPasses) continue;
      o.r0 = Math.max(o.x - o.bx0, o.bx1 - o.x, o.y - o.by0) + 10;
      casters.push(o);
    }
  }

  function init() {
    const t0 = now();
    L = BH.layout;
    tileMaps.clear(); groundLRU.lru.clear(); groundLRU.bytes = 0; objLRU.lru.clear(); objLRU.bytes = 0;
    for (const k in layers) delete layers[k];
    glints.length = 0; ripples.length = 0;
    geo.dirt.length = 0; geo.grass.length = 0; geo.lanes.length = 0; geo.flags.length = 0; geo.ruts.length = 0; geo.streams.length = 0; geo.skyGlints.length = 0; geo.bounds.clear();
    aoSprite = softSprite(64, 'rgba(28,45,18,0.55)', 'rgba(28,45,18,0)');
    puffSprite = softSprite(48, 'rgba(236,232,224,0.95)', 'rgba(236,232,224,0)');
    glowSprite = softSprite(48, 'rgba(255,214,140,0.9)', 'rgba(255,214,140,0)');
    pondRing = { water: pondOutline(0, 120), edge: pondOutline(-1.5, 120), mud: pondOutline(8, 120), damp: pondOutline(22, 96) };
    const step = (name, fn) => { const t = now(); fn(); stats.steps[name] = +(now() - t).toFixed(1); };
    step('geometry', buildGeometry);
    step('mask', buildMask);
    step('field', buildField);
    step('scatter', () => { makeLayers(); buildScatter(); });
    mask = null; // the classification mask only guides scatter placement
    step('overview', buildOverview);
    step('objects', buildObjects);
    step('queries', buildQueries);
    step('waterfx', buildWaterFX);
    // after a clock jump, let windows and lamps settle at once (next step, once Env has caught up)
    BH.events.on('timeJump', () => { snapLights = true; });
    stats.initMs = now() - t0;
  }

  // ================================================================ public
  BH.World = {
    init,
    /** Visual animation runs on the same clock as view.time (speed capped at 2×). */
    update(dt, sim) {
      if (!L) return;
      const dtv = sim.speed > 2 ? dt * (2 / sim.speed) : dt;
      if (windmill) {
        const wind = envWind();
        const target = 0.25 + (wind.strength || 0) * 1.5 + (wind.gust || 0) * 0.8;
        windmill.spin += (target - windmill.spin) * (1 - Math.exp(-dtv * 0.4));   // heavy sails: slow to respond
        windmill.angle = (windmill.angle + windmill.spin * dtv) % TAU;
      }
      updateSmoke(dtv, sim.hour);
      updateWaterFX(dtv);
      updateLights(snapLights ? 60 : dt, sim.hour);
      snapLights = false;
    },
    drawGround(ctx, view) {
      if (!L) return;
      budgetFrame();
      const b = groundBucket(view);
      if (ctx !== BH.ctx) paintGround(ctx, view, b);   // e.g. main's cache-warming passes
      else {
        // the composite pays off only for a still camera, once every visible tile is painted
        const still = sameView(lastView, view) && groundComplete && ctx.canvas.width * ctx.canvas.height <= COMPOSITE_MAX_PX;
        keepView(lastView, view);
        groundComplete = still ? drawComposite(ctx, view, b) : paintGround(ctx, view, b);
      }
      drawWaterFX(ctx, view);
    },
    /** Governor hook (0 full … 2 minimal): from 1 on, trees sway only where the motion
     *  reaches a pixel (fewer skewed blits), as they always do in the far view. */
    setQuality(level) { quality = clamp(level | 0, 0, 2); },
    drawShadows,
    collect(out, view) {
      if (!L) return;
      const x0 = view.left, x1 = view.right, y0 = view.top, y1 = view.bottom;
      for (let i = 0; i < objects.length; i++) {
        const o = objects[i];
        if (o.bx1 >= x0 && o.bx0 <= x1 && o.by1 >= y0 && o.by0 <= y1) out.push(o);
      }
      registerLights(view);
    },
    canPlant,
    isWater,
    /** Extra: what world object is at (x, y)? → {type, name, ref} | null. */
    pick,
    /** Extra: fences World adds beyond the layout (the wattle behind the hive), in the
     *  layout's fence format {kind, pts, gates}, for walkers to steer around. */
    get extraFences() { return geo.wattle.map((pts) => ({ kind: 'wattle', pts, gates: [] })); },
    /** Extra: diagnostics for the perf report. */
    stats() { return { initMs: +stats.initMs.toFixed(1), initSteps: stats.steps, sprites: stats.sprites, spriteMs: +stats.spriteMs.toFixed(1), tilesBuilt: stats.tilesBuilt, tileMs: stats.tileMs, maskRebuilds: stats.maskRebuilds, maskMs: +stats.maskMs.toFixed(1), composites: comp.builds, compositeBaked: comp.baked, scatter: Object.keys(layers).reduce((o, k) => ((o[k] = layers[k].count), o), {}), tileMB: +(groundLRU.bytes / MB).toFixed(1), spriteMB: +(objLRU.bytes / MB).toFixed(1), objects: objects.length }; },
  };
})();
