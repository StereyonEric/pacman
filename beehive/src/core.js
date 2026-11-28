/* Bloomhollow Apiary — core.js
 * ---------------------------------------------------------------------------
 * The shared foundation every other module builds on:
 *   constants · math · seeded RNG · simplex noise · colour · geometry/shapes ·
 *   spatial hash · sprite cache · event bus · simulation clock · formatting.
 * Nothing in here draws the world or knows about bees; it is pure toolkit.
 * See docs/ARCHITECTURE.md for the module contracts built on top of this.
 */
(function () {
  'use strict';
  const BH = (window.BH = window.BH || {});

  // ------------------------------------------------------------------ consts
  BH.VERSION = '1.0.0';
  BH.WORLD_W = 2400;
  BH.WORLD_H = 1500;
  BH.SECONDS_PER_HOUR = 10;  // sim seconds per in-game hour (at 1x: 10 real s)
  BH.START_HOUR = 6.3;       // sunrise glow, as the first foragers lift off
  BH.MAX_STEP = 1 / 30;      // largest simulation sub-step, in sim seconds
  BH.TAU = Math.PI * 2;
  const TAU = BH.TAU;

  // ------------------------------------------------------------------- math
  const M = (BH.math = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    invLerp: (a, b, v) => (b === a ? 0 : (v - a) / (b - a)),
    remap(v, a, b, c, d) { return c + (d - c) * M.clamp((v - a) / (b - a), 0, 1); },
    smoothstep(a, b, v) { const t = M.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); },
    dist: (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay),
    dist2(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return dx * dx + dy * dy; },
    /** Wrap an angle to (-PI, PI]. */
    wrapAngle(a) { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; },
    angleLerp(a, b, t) { return a + M.wrapAngle(b - a) * t; },
    /** Frame-rate independent exponential approach of v toward target. */
    approach(v, target, rate, dt) { return target + (v - target) * Math.exp(-rate * dt); },
    easeInOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    easeOut: (t) => 1 - Math.pow(1 - t, 3),
    easeIn: (t) => t * t * t,
    /** Deterministic integer hash → [0, 1). */
    hash(n) {
      let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
      x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
      return (x >>> 0) / 4294967296;
    },
    hash2(a, b) { return M.hash(Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663)); },
    /** Triangle wave 0..1..0 with period 1. */
    tri(t) { t = t - Math.floor(t); return t < 0.5 ? t * 2 : 2 - t * 2; },
  });

  // -------------------------------------------------------------------- rng
  /** Seeded PRNG (mulberry32) with convenience helpers. */
  function makeRng(seed) {
    let s = (seed >>> 0) || 1;
    const r = function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.seed = seed >>> 0;
    r.range = (a, b) => a + (b - a) * r();
    r.int = (a, b) => Math.floor(a + (b - a + 1) * r()); // inclusive
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.chance = (p) => r() < p;
    r.sign = () => (r() < 0.5 ? -1 : 1);
    r.angle = () => r() * TAU;
    r.gauss = () => {
      let u = 0, v = 0;
      while (u === 0) u = r();
      while (v === 0) v = r();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
    };
    /** Pick a key from {key: weight}. */
    r.weighted = (obj) => {
      let total = 0, last = null;
      for (const k in obj) { total += obj[k]; last = k; }
      let x = r() * total;
      for (const k in obj) { x -= obj[k]; if (x <= 0) return k; }
      return last;
    };
    r.shuffle = (arr) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    };
    /** Independent child stream (so subsystems don't perturb each other). */
    r.fork = (salt = 0) => makeRng((Math.floor(r() * 4294967296) ^ Math.imul(salt + 1, 0x27d4eb2d)) >>> 0);
    return r;
  }
  BH.makeRng = makeRng;

  // Seed: ?seed=123 in the URL, otherwise a fixed, hand-checked default so the
  // garden looks the same every visit (the UI offers "new garden" = random seed).
  const params = new URLSearchParams(location.search);
  BH.params = params;
  const urlSeed = parseInt(params.get('seed'), 10);
  BH.seed = Number.isFinite(urlSeed) ? urlSeed >>> 0 : 20261127;
  BH.rng = makeRng(BH.seed);           // simulation randomness (deterministic)

  // ------------------------------------------------------------------ noise
  /** Seeded 2D simplex noise in [-1, 1], with fbm helper. */
  function makeNoise(seed) {
    const rng = makeRng(seed);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    rng.shuffle(p);
    const perm = new Uint8Array(512), pm12 = new Uint8Array(512);
    for (let i = 0; i < 512; i++) { perm[i] = p[i & 255]; pm12[i] = perm[i] % 12; }
    const G = [1, 1, -1, 1, 1, -1, -1, -1, 1, 0, -1, 0, 1, 0, -1, 0, 0, 1, 0, -1, 0, 1, 0, -1];
    const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
    function n2(xin, yin) {
      const s = (xin + yin) * F2;
      const i = Math.floor(xin + s), j = Math.floor(yin + s);
      const t = (i + j) * G2;
      const x0 = xin - (i - t), y0 = yin - (j - t);
      const i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
      const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2;
      const x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
      const ii = i & 255, jj = j & 255;
      let n0 = 0, n1 = 0, n2v = 0;
      let t0 = 0.5 - x0 * x0 - y0 * y0;
      if (t0 > 0) { const g = pm12[ii + perm[jj]] * 2; t0 *= t0; n0 = t0 * t0 * (G[g] * x0 + G[g + 1] * y0); }
      let t1 = 0.5 - x1 * x1 - y1 * y1;
      if (t1 > 0) { const g = pm12[ii + i1 + perm[jj + j1]] * 2; t1 *= t1; n1 = t1 * t1 * (G[g] * x1 + G[g + 1] * y1); }
      let t2 = 0.5 - x2 * x2 - y2 * y2;
      if (t2 > 0) { const g = pm12[ii + 1 + perm[jj + 1]] * 2; t2 *= t2; n2v = t2 * t2 * (G[g] * x2 + G[g + 1] * y2); }
      return 70 * (n0 + n1 + n2v);
    }
    /** Fractal Brownian motion, normalised to roughly [-1, 1]. */
    n2.fbm = (x, y, octaves = 4, lacunarity = 2, gain = 0.5) => {
      let amp = 1, freq = 1, sum = 0, norm = 0;
      for (let o = 0; o < octaves; o++) {
        sum += amp * n2(x * freq, y * freq); norm += amp; amp *= gain; freq *= lacunarity;
      }
      return sum / norm;
    };
    return n2;
  }
  BH.makeNoise = makeNoise;
  BH.noise = makeNoise(BH.seed ^ 0x5bd1e995);

  // ------------------------------------------------------------------ colour
  const colorCache = new Map();
  /** Parse '#rgb', '#rrggbb', '#rrggbbaa', 'rgb()', 'rgba()' → [r, g, b, a]. */
  function parseColor(c) {
    if (Array.isArray(c)) return c;
    let v = colorCache.get(c);
    if (v) return v;
    if (c[0] === '#') {
      let h = c.slice(1);
      if (h.length === 3 || h.length === 4) h = h.split('').map((ch) => ch + ch).join('');
      const n = parseInt(h.slice(0, 6), 16);
      v = [(n >> 16) & 255, (n >> 8) & 255, n & 255, h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
    } else {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (m) {
        const parts = m[1].split(',').map((x) => parseFloat(x));
        v = [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
      } else v = [255, 0, 255, 1];
    }
    if (colorCache.size > 4096) colorCache.clear();
    colorCache.set(c, v);
    return v;
  }
  const C = (BH.color = {
    parse: parseColor,
    /** Same colour with a new alpha → 'rgba(...)'. */
    rgba(c, a) { const p = parseColor(c); return `rgba(${p[0] | 0},${p[1] | 0},${p[2] | 0},${a})`; },
    /** Linear mix of two colours → 'rgb(...)' (alpha mixed too when < 1). */
    mix(a, b, t) {
      const p = parseColor(a), q = parseColor(b);
      const r = p[0] + (q[0] - p[0]) * t, g = p[1] + (q[1] - p[1]) * t, bl = p[2] + (q[2] - p[2]) * t;
      const al = p[3] + (q[3] - p[3]) * t;
      return al < 1 ? `rgba(${r | 0},${g | 0},${bl | 0},${al.toFixed(3)})` : `rgb(${r | 0},${g | 0},${bl | 0})`;
    },
    /** amt > 0 lightens toward white, amt < 0 darkens toward black. */
    shade(c, amt) { return amt >= 0 ? C.mix(c, '#ffffff', amt) : C.mix(c, '#000000', -amt); },
    hsl: (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`,
    /** Mix as [r,g,b] numbers (no string allocation) — for hot loops. */
    mixRgb(a, b, t, out = [0, 0, 0]) {
      const p = parseColor(a), q = parseColor(b);
      out[0] = p[0] + (q[0] - p[0]) * t; out[1] = p[1] + (q[1] - p[1]) * t; out[2] = p[2] + (q[2] - p[2]) * t;
      return out;
    },
  });

  /** The shared storybook palette (see docs/ART.md). Modules may extend locally. */
  BH.palette = {
    grass: '#86b85a', grassLight: '#a9cf72', grassDark: '#5f9445', grassDeep: '#3f7a3a',
    meadow: '#9cc565', moss: '#6f9a47',
    soil: '#8a5a3b', soilDark: '#6b4430', mulch: '#7a4e33',
    path: '#e6d3a6', pathEdge: '#c7ad7c', pathDark: '#b89a6a', stone: '#d8cdb4', stoneDark: '#a89c84',
    water: '#6db5c8', waterDeep: '#4a8ea8', waterLight: '#bfe6ee', lily: '#5f9a4a',
    wood: '#9c6b3f', woodDark: '#6e4527', woodLight: '#c0905e',
    roofTerracotta: '#c8553d', roofThatch: '#d8b25c', roofSlate: '#6b7a8f',
    wall: '#f3e6c9', wallWhite: '#f7f1e3', timber: '#6b4a2f',
    honey: '#f4a72b', honeyLight: '#ffc94a', honeyDeep: '#d9861c', wax: '#f7e2a1', waxDark: '#e2c070',
    beeYellow: '#f9c22e', beeBlack: '#2b2118', wing: 'rgba(225,240,255,0.55)',
    shadow: 'rgba(32,52,24,0.28)',
    nightTint: '#1d2a55', windowGlow: '#ffcf7a', lampGlow: '#ffd98f',
    ink: '#3b2f22', cream: '#fff8ea',
  };

  // --------------------------------------------------------------- geometry
  const G = (BH.geom = {
    /** Catmull-Rom spline through pts [[x,y],...] → dense polyline. */
    catmullRom(pts, samplesPerSeg = 10, closed = false) {
      const out = [];
      const n = pts.length;
      if (n < 2) return pts.slice();
      const get = (i) => (closed ? pts[(i + n) % n] : pts[M.clamp(i, 0, n - 1)]);
      const segs = closed ? n : n - 1;
      for (let i = 0; i < segs; i++) {
        const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
        for (let s = 0; s < samplesPerSeg; s++) {
          const t = s / samplesPerSeg, t2 = t * t, t3 = t2 * t;
          out.push([
            0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
            0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
          ]);
        }
      }
      if (!closed) out.push(pts[n - 1].slice());
      return out;
    },
    polyLength(poly) {
      let L = 0;
      for (let i = 1; i < poly.length; i++) L += Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]);
      return L;
    },
    /** Point at arc-length d along polyline → {x, y, angle}. */
    pointAlong(poly, d) {
      if (d <= 0) {
        const a = Math.atan2(poly[1][1] - poly[0][1], poly[1][0] - poly[0][0]);
        return { x: poly[0][0], y: poly[0][1], angle: a };
      }
      for (let i = 1; i < poly.length; i++) {
        const ax = poly[i - 1][0], ay = poly[i - 1][1], bx = poly[i][0], by = poly[i][1];
        const L = Math.hypot(bx - ax, by - ay);
        if (d <= L) { const t = L ? d / L : 0; return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, angle: Math.atan2(by - ay, bx - ax) }; }
        d -= L;
      }
      const a = poly[poly.length - 2], b = poly[poly.length - 1];
      return { x: b[0], y: b[1], angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    },
    /** Evenly spaced resampling of a polyline. */
    resample(poly, spacing) {
      const L = G.polyLength(poly), out = [];
      const n = Math.max(1, Math.round(L / spacing));
      for (let i = 0; i <= n; i++) { const p = G.pointAlong(poly, (i / n) * L); out.push([p.x, p.y]); }
      return out;
    },
    distToSegment(px, py, ax, ay, bx, by) {
      const dx = bx - ax, dy = by - ay;
      const l2 = dx * dx + dy * dy;
      let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
      t = M.clamp(t, 0, 1);
      return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
    },
    distToPolyline(px, py, poly) {
      let best = Infinity;
      for (let i = 1; i < poly.length; i++) {
        const d = G.distToSegment(px, py, poly[i - 1][0], poly[i - 1][1], poly[i][0], poly[i][1]);
        if (d < best) best = d;
      }
      return best;
    },
    pointInPoly(x, y, pts) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    },
    polyBounds(pts) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    },
    // ---- shapes: {type:'ellipse',x,y,rx,ry} | {type:'rect',x,y,w,h} | {type:'poly',pts}
    shapeContains(s, x, y) {
      if (s.type === 'ellipse') { const dx = (x - s.x) / s.rx, dy = (y - s.y) / s.ry; return dx * dx + dy * dy <= 1; }
      if (s.type === 'rect') return x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h;
      if (s.type === 'poly') return G.pointInPoly(x, y, s.pts);
      return false;
    },
    shapeBounds(s) {
      if (s.type === 'ellipse') return { x: s.x - s.rx, y: s.y - s.ry, w: s.rx * 2, h: s.ry * 2 };
      if (s.type === 'rect') return { x: s.x, y: s.y, w: s.w, h: s.h };
      return G.polyBounds(s.pts);
    },
    shapeCenter(s) {
      if (s.type === 'ellipse') return { x: s.x, y: s.y };
      const b = G.shapeBounds(s); return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    },
    shapeArea(s) {
      if (s.type === 'ellipse') return Math.PI * s.rx * s.ry;
      if (s.type === 'rect') return s.w * s.h;
      let a = 0; const p = s.pts;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]);
      return Math.abs(a / 2);
    },
    randomPointInShape(s, rng = BH.rng) {
      if (s.type === 'ellipse') {
        const a = rng() * TAU, r = Math.sqrt(rng());
        return { x: s.x + Math.cos(a) * s.rx * r, y: s.y + Math.sin(a) * s.ry * r };
      }
      const b = G.shapeBounds(s);
      for (let i = 0; i < 200; i++) {
        const x = b.x + rng() * b.w, y = b.y + rng() * b.h;
        if (G.shapeContains(s, x, y)) return { x, y };
      }
      return G.shapeCenter(s);
    },
    /** Trace a shape as a canvas path (caller fills/strokes). */
    traceShape(ctx, s) {
      ctx.beginPath();
      if (s.type === 'ellipse') ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, TAU);
      else if (s.type === 'rect') ctx.rect(s.x, s.y, s.w, s.h);
      else { ctx.moveTo(s.pts[0][0], s.pts[0][1]); for (let i = 1; i < s.pts.length; i++) ctx.lineTo(s.pts[i][0], s.pts[i][1]); ctx.closePath(); }
    },
  });

  // ----------------------------------------------------------- spatial hash
  /** Uniform-grid spatial hash for objects with numeric .x/.y. */
  class SpatialHash {
    constructor(cellSize = 64) { this.cell = cellSize; this.map = new Map(); this.count = 0; }
    _key(cx, cy) { return (cx + 2048) * 8192 + (cy + 2048); }
    insert(o) {
      const k = this._key(Math.floor(o.x / this.cell), Math.floor(o.y / this.cell));
      let b = this.map.get(k);
      if (!b) { b = []; this.map.set(k, b); }
      b.push(o); this.count++;
      return this;
    }
    remove(o) {
      const k = this._key(Math.floor(o.x / this.cell), Math.floor(o.y / this.cell));
      const b = this.map.get(k);
      if (!b) return false;
      const i = b.indexOf(o);
      if (i < 0) return false;
      b[i] = b[b.length - 1]; b.pop(); this.count--;
      return true;
    }
    clear() { this.map.clear(); this.count = 0; }
    /** Objects within radius r of (x, y), appended to out. */
    query(x, y, r, out = []) {
      const c = this.cell, r2 = r * r;
      const x0 = Math.floor((x - r) / c), x1 = Math.floor((x + r) / c);
      const y0 = Math.floor((y - r) / c), y1 = Math.floor((y + r) / c);
      for (let cx = x0; cx <= x1; cx++) {
        for (let cy = y0; cy <= y1; cy++) {
          const b = this.map.get(this._key(cx, cy));
          if (!b) continue;
          for (let i = 0; i < b.length; i++) {
            const o = b[i], dx = o.x - x, dy = o.y - y;
            if (dx * dx + dy * dy <= r2) out.push(o);
          }
        }
      }
      return out;
    }
    /** Objects whose position lies inside the axis-aligned rect. */
    queryRect(x0, y0, x1, y1, out = []) {
      const c = this.cell;
      for (let cx = Math.floor(x0 / c); cx <= Math.floor(x1 / c); cx++) {
        for (let cy = Math.floor(y0 / c); cy <= Math.floor(y1 / c); cy++) {
          const b = this.map.get(this._key(cx, cy));
          if (!b) continue;
          for (let i = 0; i < b.length; i++) {
            const o = b[i];
            if (o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1) out.push(o);
          }
        }
      }
      return out;
    }
  }
  BH.SpatialHash = SpatialHash;

  // ------------------------------------------------------------ canvases
  BH.makeCanvas = function (w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return c;
  };

  /** Sprite cache: pre-render vector art once per (key, resolution bucket).
   *  get(key, w, h, ox, oy, pxScale, drawFn) → sprite; drawFn(ctx) draws in
   *  logical units with the origin already moved to (ox, oy).
   *  draw(ctx, sprite, x, y, rot?, scale?) blits it with its origin at (x, y).
   *  has(key, pxScale) → is that bucket cached; stats() → {n, bytes, limitBytes, …}.
   *
   *  Byte-capped LRU (recency refreshed at most once per rendered frame, so hits stay
   *  O(1)). Eviction never takes a sprite used in the last few frames: when the visible
   *  working set alone exceeds the budget the cache runs over it rather than thrash.
   *  Evicted canvases are only dropped, never zeroed — callers may still hold a sprite
   *  (Flowers keeps each plant's current one) and must keep drawing it correctly. */
  const SCALE_BUCKETS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8];
  const MB = 1024 * 1024;
  const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const KEEP_FRAMES = 3;     // sprites drawn this recently are never evicted
  BH.sprites = {
    cache: new Map(),
    limit: 3000,                               // entries
    limitBytes: (coarse ? 28 : 48) * MB,       // phones/tablets: canvas memory is scarce (iOS)
    bytes: 0,
    hits: 0, misses: 0, evictions: 0,
    bucket(pxScale) {
      for (let i = 0; i < SCALE_BUCKETS.length; i++) if (SCALE_BUCKETS[i] >= pxScale * 0.95) return SCALE_BUCKETS[i];
      return SCALE_BUCKETS[SCALE_BUCKETS.length - 1];
    },
    has(key, pxScale) { return this.cache.has(key + '@' + this.bucket(pxScale)); },
    get(key, w, h, ox, oy, pxScale, drawFn) {
      const b = this.bucket(pxScale);
      const k = key + '@' + b;
      const fr = BH.view ? BH.view.frame : 0;
      let s = this.cache.get(k);
      if (s) {
        this.hits++;
        if (s.used !== fr) { s.used = fr; this.cache.delete(k); this.cache.set(k, s); }   // most recent last
        return s;
      }
      this.misses++;
      const pad = 2;
      const cw = Math.ceil(w * b) + pad * 2, ch = Math.ceil(h * b) + pad * 2;
      const canvas = BH.makeCanvas(cw, ch);
      const c = canvas.getContext('2d');
      c.translate(pad, pad); c.scale(b, b); c.translate(ox, oy);
      drawFn(c);
      s = { canvas, w, h, ox, oy, scale: b, pad, used: fr, bytes: canvas.width * canvas.height * 4 };
      this.cache.set(k, s);
      this.bytes += s.bytes;
      this.evict(fr);
      return s;
    },
    /** Drop least-recently-used sprites until under both caps (never recent ones). */
    evict(fr) {
      while (this.cache.size > this.limit || this.bytes > this.limitBytes) {
        const first = this.cache.keys().next();
        if (first.done) break;
        const s = this.cache.get(first.value);
        if (fr - s.used < KEEP_FRAMES) break;   // everything left is in use right now
        this.cache.delete(first.value);
        this.bytes -= s.bytes;
        this.evictions++;
      }
    },
    draw(ctx, s, x, y, rot = 0, scale = 1) {
      const k = scale / s.scale;
      if (rot === 0) {
        ctx.drawImage(s.canvas, x - (s.ox * s.scale + s.pad) * k, y - (s.oy * s.scale + s.pad) * k, s.canvas.width * k, s.canvas.height * k);
      } else {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
        ctx.drawImage(s.canvas, -(s.ox * s.scale + s.pad) * k, -(s.oy * s.scale + s.pad) * k, s.canvas.width * k, s.canvas.height * k);
        ctx.restore();
      }
    },
    clear() { this.cache.clear(); this.bytes = 0; },
    stats() { return { n: this.cache.size, bytes: this.bytes, mb: +(this.bytes / MB).toFixed(1), limitBytes: this.limitBytes, hits: this.hits, misses: this.misses, evictions: this.evictions }; },
  };

  // ------------------------------------------------------------- events
  const handlers = Object.create(null);
  BH.events = {
    on(name, fn) { (handlers[name] || (handlers[name] = [])).push(fn); return () => this.off(name, fn); },
    off(name, fn) { const h = handlers[name]; if (h) { const i = h.indexOf(fn); if (i >= 0) h.splice(i, 1); } },
    emit(name, data) {
      const h = handlers[name];
      if (!h) return;
      for (let i = 0; i < h.length; i++) {
        try { h[i](data); } catch (err) { console.error('[BH] event handler for "' + name + '" failed', err); }
      }
    },
  };

  // -------------------------------------------------------------- clock
  // Clock.phase: 'dawn' starts at first light and 'dusk' ends with the blue hour (Env's light keys)
  const DAWN_BEFORE_SUNRISE_H = 0.9, DUSK_AFTER_SUNSET_H = 0.95;
  /** Simulation state shared by all modules. Read-only outside main/Clock. */
  const sim = (BH.sim = {
    time: 0,        // sim seconds since start
    dt: 0,          // size of the current step (sim s)
    speed: 1,       // multiplier chosen in the UI (0.5 .. 16)
    paused: false,
    day: 1,         // 1-based day counter
    hour: BH.START_HOUR, // 0..24 float
    steps: 0,
  });
  BH.Clock = {
    totalHours() { return BH.START_HOUR + sim.time / BH.SECONDS_PER_HOUR; },
    recompute() {
      const th = this.totalHours();
      const day = 1 + Math.floor(th / 24);
      sim.hour = th - Math.floor(th / 24) * 24;
      if (day !== sim.day) { const prev = sim.day; sim.day = day; if (day > prev) BH.events.emit('newDay', { day }); }
    },
    update(dt) { sim.dt = dt; sim.time += dt; this.recompute(); },
    /** Hours from now until the clock next reads `h` (a clock already reading h — within float
     *  noise — waits a full day, so repeated advanceToHour(h) calls each advance one day). */
    hoursUntil(h) { let d = h - sim.hour; if (d <= 1e-6) d += 24; return d; },
    /** Jump the clock forward (never backward) to the next time it reads `h`. */
    setHour(h) {
      sim.time += this.hoursUntil(h) * BH.SECONDS_PER_HOUR;
      this.recompute();
      BH.events.emit('timeJump', { hour: sim.hour, day: sim.day });
    },
    /** Convert in-game hours to sim seconds. */
    hours(h) { return h * BH.SECONDS_PER_HOUR; },
    format(hour = sim.hour) {
      const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 60);
      return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    },
    /** Time-of-day label: night, dawn (first light, about SUNRISE − 0.9 h, to 06:30), morning,
     *  midday, afternoon, evening (18:00 to sunset), dusk (sunset to the end of the blue hour,
     *  about SUNSET + 0.95 h), night. Sunrise and sunset come from BH.Env when it exposes them
     *  (05:45 and 20:15 otherwise), so the label never says dawn or dusk while it is fully dark. */
    phase(hour = sim.hour) {
      const E = BH.Env;
      const sr = E && typeof E.sunrise === 'number' && E.sunrise > 3.5 && E.sunrise < 7.2 ? E.sunrise : 5.75;
      const ss = E && typeof E.sunset === 'number' && E.sunset > 18 && E.sunset < 22 ? E.sunset : 20.25;
      if (hour < sr - DAWN_BEFORE_SUNRISE_H || hour >= ss + DUSK_AFTER_SUNSET_H) return 'night';
      if (hour < 6.5) return 'dawn';
      if (hour < 11) return 'morning';
      if (hour < 14) return 'midday';
      if (hour < 18) return 'afternoon';
      return hour < ss ? 'evening' : 'dusk';
    },
  };

  // ---------------------------------------------------------- formatting
  BH.fmt = {
    grams(g) {
      if (!Number.isFinite(g)) return '–';
      if (g >= 1000) return (g / 1000).toFixed(g >= 10000 ? 1 : 2) + ' kg';
      if (g >= 100) return Math.round(g) + ' g';
      if (g >= 10) return g.toFixed(1) + ' g';
      return g.toFixed(2) + ' g';
    },
    mg(mg) { return mg >= 1000 ? BH.fmt.grams(mg / 1000) : (mg >= 10 ? Math.round(mg) : mg.toFixed(1)) + ' mg'; },
    int(n) { return Math.round(n).toLocaleString('en-US'); },
    pct(f) { return Math.round(f * 100) + '%'; },
    temp(c) { return Math.round(c) + '°C'; },
  };
})();
