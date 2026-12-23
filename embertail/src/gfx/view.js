// ============================================================================
// gfx/view.js : canvas, HiDPI scale, camera, sprite/chunk caches, light buffer,
// and the frame composition order. Art lives in the other gfx files.
// ============================================================================
const V = {
  cv: null, g: null, cw: 0, ch: 0,                // css size
  dpr: 1, q: 1,                                   // device pixel ratio in use, quality scale 0.5..1
  s: 1,                                           // device px per world unit (at zoom 1)
  vw: 480, vh: 216,                               // visible world units
  x: 0, y: 0, zoom: 1, cy: 0, lx: 0,              // camera (top-left, world units)
  t: 0, dt: 0, sa: { l: 0, r: 0, t: 0, b: 0 },    // time, frame dt, safe-area insets (css px)
  hs: 0, trauma: 0, sx: 0, sy: 0, rot: 0, flash: 0, flashC: '#fff', // hit-stop, shake, flash
  touch: 0, lights: [], fx: 2,                    // fx detail: 2 full, 1 reduced, 0 minimal
};
const VIEW_H = 216;
function initView(cv) { V.cv = cv; V.g = cv.getContext('2d', { alpha: false }); resizeView(); }
function resizeView() {
  const cw = Math.max(1, innerWidth), ch = Math.max(1, innerHeight), dpr = Math.max(1, Math.min(devicePixelRatio || 1, 3) * V.q);
  const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
  if (V.cv.width !== w || V.cv.height !== h) { V.cv.width = w; V.cv.height = h; }
  V.cw = cw; V.ch = ch; V.dpr = dpr;
  V.vh = VIEW_H; V.vw = VIEW_H * cw / ch; if (V.vw < 260) { V.vw = 260; V.vh = 260 * ch / cw; }
  const s = w / V.vw; if (Math.abs(s - V.s) > 1e-6) { V.s = s; clearCaches(); }
  V.g.imageSmoothingQuality = 'medium';
}
// ---------------------------------------------------------------- sprite cache
// spr('coin3', 16, 16, g => {...}) → {cv,w,h}: drawn once at device resolution, reused every frame.
const SPR = new Map();
function clearCaches() { SPR.clear(); CH.clear(); CHQ.length = 0; if (typeof Sky !== 'undefined' && Sky.clear) Sky.clear(); }
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function spr(key, w, h, fn, res = 1) {
  let S = SPR.get(key); if (S) return S; const k = V.s * res, cv = mkCanvas(w * k, h * k), g = cv.getContext('2d'); g.scale(k, k); fn(g, w, h); S = { cv, w, h }; SPR.set(key, S); return S;
}
const put = (g, S, x, y, sx = 1, sy = sx) => g.drawImage(S.cv, x, y, S.w * sx, S.h * sy);
const putC = (g, S, x, y, sx = 1, sy = sx) => g.drawImage(S.cv, x - S.w * sx / 2, y - S.h * sy / 2, S.w * sx, S.h * sy);
// soft radial glow sprite (use with globalCompositeOperation 'lighter')
const glowSpr = col => spr('glow' + col, 64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, rgba(col, 1)); r.addColorStop(.25, rgba(col, .55)); r.addColorStop(.6, rgba(col, .15)); r.addColorStop(1, rgba(col, 0)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }, .35);
function glow(g, x, y, r, col, a = 1) { const o = g.globalAlpha, c = g.globalCompositeOperation; g.globalAlpha = o * a; g.globalCompositeOperation = 'lighter'; g.drawImage(glowSpr(col).cv, x - r, y - r, r * 2, r * 2); g.globalAlpha = o; g.globalCompositeOperation = c; }
// register a light for this frame (punches a hole in darkness + adds coloured glow)
function light(x, y, r, col, a = 1) { if (x + r < V.x || x - r > V.x + V.vw / V.zoom || y + r < V.y || y - r > V.y + V.vh / V.zoom) return; V.lights.push(x, y, r, col, a); }

// ---------------------------------------------------------------- terrain chunks
const CN = 10, CH = new Map(), CHQ = [];          // chunk size in tiles
function chunk(W, cx, cy) {
  const k = cx + ',' + cy; let c = CH.get(k); if (c) { c.u = V.t; return c; }
  const cv = mkCanvas(CN * T * V.s, CN * T * V.s), g = cv.getContext('2d'); g.scale(V.s, V.s); g.translate(-cx * CN * T, -cy * CN * T);
  Tiles.chunk(g, W, cx * CN, cy * CN, CN); c = { cv, u: V.t }; CH.set(k, c);
  if (CH.size > 44) { let old = null, ok; for (const [kk, q] of CH) if (!old || q.u < old.u) { old = q; ok = kk; } CH.delete(ok); }
  return c;
}
// repaint the area around a changed tile
function tileChanged(W, c, r) {
  for (const [k, q] of CH) {
    const [cx, cy] = k.split(',').map(Number), x0 = cx * CN, y0 = cy * CN; if (c < x0 - 1 || c > x0 + CN || r < y0 - 1 || r > y0 + CN) continue;
    const g = q.cv.getContext('2d'); g.save(); g.setTransform(V.s, 0, 0, V.s, -x0 * T * V.s, -y0 * T * V.s); g.beginPath(); g.rect((c - 1) * T, (r - 1) * T, 3 * T, 3 * T); g.clip(); g.clearRect((c - 1) * T, (r - 1) * T, 3 * T, 3 * T); Tiles.chunk(g, W, x0, y0, CN, c - 2, r - 2, c + 2, r + 2); g.restore();
  }
}
function drawChunks(g, W) {
  const n = CN * T, x0 = Math.floor(V.x / n), x1 = Math.floor((V.x + V.vw / V.zoom) / n), y0 = Math.floor(V.y / n), y1 = Math.floor((V.y + V.vh / V.zoom) / n);
  // place chunks on whole device pixels (shared edges computed once) so no hairline seams appear
  const k = V.s * V.zoom, X = c => Math.round((c * n - V.x) * k), Y = r => Math.round((r * n - V.y) * k); g.setTransform(1, 0, 0, 1, 0, 0);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g.drawImage(chunk(W, x, y).cv, 0, 0, n * V.s, n * V.s, X(x), Y(y), X(x + 1) - X(x), Y(y + 1) - Y(y));
  worldXf(g);
  const nx = W.P.face > 0 ? x1 + 1 : x0 - 1; for (let y = y0; y <= y1; y++) if (!CH.has(nx + ',' + y)) { chunk(W, nx, y); break; }   // prebuild one ahead per frame
}

// ---------------------------------------------------------------- camera
function camBounds(W) { const A = W.L.arena; if (A && W.arena === 1) return [A.x0, A.x1, A.y0, A.y1]; const a = areaAt(W, W.P.x); return [a.x0, a.x1, a.y0, a.y1]; }
const camPad = () => V.touch ? 32 : 0;               // extra ground shown below the level so thumbs rest on earth, not on the action
function camera(W, dt, a, snap) {
  const P = W.P, px = lerp(P.px, P.x, a) + 5, py = lerp(P.py, P.y, a) + 8, [x0, x1, y0, y1] = camBounds(W);
  const tz = clamp(Math.max(W.arena === 1 ? V.vw / (x1 - x0) : 1, W.arena === 1 ? .86 : 1), .8, 1.12); V.zoom = snap ? tz : V.zoom + (tz - V.zoom) * Math.min(1, dt * 2.5);
  const w = V.vw / V.zoom, h = V.vh / V.zoom, pad = camPad();
  const la = clamp(P.vx * .26 + P.face * 22, -64, 64); V.lx = snap ? la : V.lx + (la - V.lx) * Math.min(1, dt * 2.6);
  let tx = px + V.lx - w * .47;
  // vertical: re-anchor on landing, otherwise only follow near the edges
  if (P.ground || P.swim || P.st !== 'play' || P.wall || snap) V.cy = py; else { if (py < V.cy - h * .24) V.cy = py + h * .24; if (py > V.cy + h * .06) V.cy = py - h * .06; }
  // look where you are going: up in a thermal, down a long fall or a fast sled run
  const fall = !P.ground && !P.swim && P.vy > 200 && P.st === 'play'; V.ft = snap || !fall ? 0 : (V.ft || 0) + dt;
  const flw = W.L.flow[clamp(Math.floor(py / T), 0, W.h - 1) * W.w + clamp(Math.floor(px / T), 0, W.w - 1)];
  const ly = flw === FL_UP && !P.ground && P.vy < 0 ? -h * .15 : V.ft > .3 ? h * .2 : P.ground && P.slope && Math.abs(P.vx) > 170 && P.y > P.py ? h * .17 : 0; V.ly = snap ? 0 : (V.ly || 0) + (ly - (V.ly || 0)) * Math.min(1, dt * 3.2);
  let ty = V.cy - h * .60 + V.ly; if (P.crouch && P.sT > .5 && P.ground) ty += 26;
  tx = x1 - x0 <= w ? (x0 + x1 - w) / 2 : clamp(tx, x0, x1 - w); ty = y1 + pad - y0 <= h ? y1 + pad - h : clamp(ty, y0, y1 + pad - h);
  if (snap) { V.tx = V.x0 = tx; V.ty = V.y0 = ty; }
  const kx = 1 - Math.exp(-dt * 11), ky = 1 - Math.exp(-dt * (P.vy > 250 ? 13 : 6.5));
  V.x0 += (tx - V.x0) * kx; V.y0 += (ty - V.y0) * ky;
  V.trauma = Math.max(0, V.trauma - dt * 1.7); const tr = V.trauma * V.trauma * (V.noShake ? 0 : 1);
  V.sx = tr * 9 * Math.sin(V.t * 71); V.sy = tr * 9 * Math.sin(V.t * 83 + 2);
  const k = V.s * V.zoom; V.x = Math.round((V.x0 + V.sx) * k) / k; V.y = Math.round((V.y0 + V.sy) * k) / k;
}
const shake = a => { V.trauma = Math.min(1, Math.max(V.trauma, a)); };
const hitstop = t => { V.hs = Math.max(V.hs, t); };

// ---------------------------------------------------------------- frame
let LB = null;
function drawLights(g, dark, th) {
  const L = V.lights; if (dark > .02) {
    const lw = Math.ceil(V.cv.width / 10), lh = Math.ceil(V.cv.height / 10); if (!LB || LB.width !== lw || LB.height !== lh) LB = mkCanvas(lw, lh);
    const b = LB.getContext('2d'), k = V.s * V.zoom / 10; b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, lw, lh); b.fillStyle = rgba(th.edge, dark); b.fillRect(0, 0, lw, lh); b.globalCompositeOperation = 'destination-out';
    const S = glowSpr('#ffffff').cv; for (let i = 0; i < L.length; i += 5) { const r = L[i + 2] * k * 1.35; b.globalAlpha = Math.min(1, L[i + 4] * 1.3); b.drawImage(S, (L[i] - V.x) * k - r, (L[i + 1] - V.y) * k - r, r * 2, r * 2); } b.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(LB, 0, 0, V.cv.width, V.cv.height); worldXf(g);
  }
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < L.length; i += 5) { g.globalAlpha = L[i + 4] * (dark > .02 ? .34 : .12); const r = L[i + 2]; g.drawImage(glowSpr(L[i + 3]).cv, L[i] - r, L[i + 1] - r, r * 2, r * 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function worldXf(g) { const k = V.s * V.zoom; g.setTransform(k, 0, 0, k, -V.x * k, -V.y * k); }
const ORDER = { deco: 0, plat: 1, haz: 2, trig: 3, relic: 3, foe: 4, boss: 5, shot: 6 };
const DRAW = {};                                   // DRAW[type] = (g,e,W,x,y,t) — art files register here
function drawWorld(W, a, dt) {
  const g = V.g, th = themeOf(W); V.lights.length = 0;
  Sky.back(g, W, th, dt);                          // screen-space parallax
  worldXf(g);
  Tiles.backWall && Tiles.backWall(g, W, th);
  const vis = [], x0 = V.x - 80, x1 = V.x + V.vw / V.zoom + 80, y0 = V.y - 90, y1 = V.y + V.vh / V.zoom + 90;
  for (const e of W.ents) if (e.x + e.w > x0 && e.x < x1 && e.y + e.h > y0 && e.y < y1 || EN[e.t].kind === 'boss' || e.t === 'gear' || e.t === 'pendulum' || e.t === 'laser' || e.t === 'goal' || e.t === 'saw') vis.push(e);
  vis.sort((p, q) => ORDER[EN[p.t].kind] - ORDER[EN[q.t].kind]);
  const de = e => { const d = DRAW[e.t]; if (!d) return; const x = lerp(e.px, e.x, a), y = lerp(e.py, e.y, a), v = EN[e.t].kind === 'relic' ? Tiles.veil(W, x + 8, y + 8) : 0; if (v > .98) return; g.save(); if (v) g.globalAlpha = 1 - v; d(g, e, W, x, y, W.t); g.restore(); };
  let i = 0; for (; i < vis.length && ORDER[EN[vis[i].t].kind] === 0; i++) de(vis[i]);
  for (const e of vis) if (e.t === 'snap') de(e);  // plants sit behind their pipes
  drawChunks(g, W); Tiles.dynamic(g, W, th);
  for (; i < vis.length; i++) if (vis[i].t !== 'snap') de(vis[i]);
  FX.draw(g, 0);
  Hero.draw(g, W, lerp(W.P.px, W.P.x, a), lerp(W.P.py, W.P.y, a), dt);
  Tiles.front(g, W, th);                           // water/lava bodies, fake walls, rising magma, void wall
  FX.draw(g, 1);
  drawLights(g, W.L.def.dark !== undefined && areaAt(W, W.P.x).name === 'main' ? W.L.def.dark : areaAt(W, W.P.x).def.dark !== undefined ? areaAt(W, W.P.x).def.dark : th.dark, th);
  Sky.front(g, W, th, dt);                         // weather / foreground motes / vignette (screen or world space)
  worldXf(g); FX.draw(g, 2);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (V.flash > .01) { g.globalAlpha = Math.min(.8, V.flash); g.fillStyle = V.flashC; g.fillRect(0, 0, V.cv.width, V.cv.height); g.globalAlpha = 1; V.flash = Math.max(0, V.flash - dt * 4); }
}
