// ============================================================================
// gfx/view.js : canvas, HiDPI scale, camera, sprite/chunk caches, light buffer,
// and the frame composition order. Art lives in the other gfx files.
// ============================================================================
const V = {
  cv: null, g: null, cw: 0, ch: 0,                // css size
  dpr: 1, q: 1,                                   // device pixel ratio in use, quality scale 0.5..1
  s: 1,                                           // device px per world unit (at zoom 1)
  vw: 480, vh: 216,                               // visible world units
  x: 0, y: 0, zoom: 1, cy: 0, lx: 0, py: 0, dn: 1, cn: 0, // camera (top-left, world units)
  t: 0, dt: 0, sa: { l: 0, r: 0, t: 0, b: 0 },    // time, frame dt, safe-area insets (css px)
  hs: 0, trauma: 0, sx: 0, sy: 0, rot: 0, flash: 0, flashC: '#fff', // hit-stop, shake, flash
  touch: 0, lights: [], ep: 0, lost: 0, fx: 2,                    // fx detail: 2 full, 1 reduced, 0 minimal
};
const VIEW_H = 216;
function initView(cv) { V.cv = cv; V.g = cv.getContext('2d', { alpha: false }); cv.addEventListener('contextrestored', () => { V.lost = 1; }); resizeView(); viewProbe(); }
// Android may throw the GPU process away while the browser is in the background: every off-screen canvas comes back blank.
// A probe canvas tells us, and viewLost() forgets all cached art so that it is painted again.
let VPB = null;
function viewProbe() { VPB = mkCanvas(160, 160); const g = VPB.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 160, 160); VPB.addEventListener('contextrestored', () => { V.lost = 1; }); }
const viewAlive = () => { try { return VPB.getContext('2d').getImageData(80, 80, 1, 1).data[3] > 0; } catch (e) { return false; } };
function viewLost() { V.lost = 0; viewProbe(); clearCaches(); CHP.length = 0; LB = LC = null; SKY.sets.clear(); skyNz = null; Tiles.lost(); HUDV.c.clear(); uiM.spr.clear(); hudMg = objSignG = null; V.g.imageSmoothingQuality = 'medium'; }
function resizeView() {
  const cw = Math.max(1, innerWidth), ch = Math.max(1, innerHeight), dpr = Math.max(.5, Math.min(devicePixelRatio || 1, 3, Math.sqrt((V.big ? 9e6 : 4.6e6) / (cw * ch))) * V.q);        // never more pixels than a phone paints, however large the window; Ultra: a whole 4K screen, not more (at 5K its pictures would take 1.5 GB)
  const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
  if (V.cv.width !== w || V.cv.height !== h) { V.cv.width = w; V.cv.height = h; }
  V.cw = cw; V.ch = ch; V.dpr = dpr;
  V.vh = VIEW_H; V.vw = VIEW_H * cw / ch; if (V.vw < 432) { V.vw = 432; V.vh = Math.min(432 * ch / cw, 300); V.vw = V.vh * cw / ch; } if (V.vw < 260) { V.vw = 260; V.vh = 260 * ch / cw; }      // a squarer window (laptop, tablet) sees as far ahead as a phone, and more sky above
  if (V.vw > 560) { V.vw = 560; V.vh = 560 * ch / cw; }
  // a tile is a whole number of device pixels: tile blocks are copied 1:1 (sharp, no seams, no mipmaps), what is seen of the world changes by less than 1%
  const s = Math.max(1, Math.round(w / V.vw * T)) / T; V.vw = w / s; V.vh = h / s; if (Math.abs(s - V.s) > 1e-6) { V.s = s; clearCaches(); } else Sky.clear();
  V.g.imageSmoothingQuality = 'medium';
}
// ---------------------------------------------------------------- sprite cache
// spr('coin3', 16, 16, g => {...}) → {cv,w,h}: drawn once at device resolution, reused every frame.
const SPR = new Map();
function clearCaches() { SPR.clear(); clearChunks(); CHP.length = 0; if (typeof Sky !== 'undefined' && Sky.clear) Sky.clear(); if (Game.mode === 'play' && Game.W) Game.warm = warmUp(Game.W); }      // in the middle of a stage: rehearse again, or every first explosion would be painted while it happens
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function spr(key, w, h, fn, res = 1) {
  let S = SPR.get(key); if (S) { S.u = V.ep; return S; } const k = V.s * res, cv = mkCanvas(w * k, h * k), g = cv.getContext('2d'); g.scale(k, k); fn(g, w, h); S = { cv, w, h, u: V.ep }; SPR.set(key, S); return S;
}
// a new stage begins: forget sprites that the last three stages did not use
function ageCaches() { V.ep++; for (const [k, S] of SPR) if (S.u < V.ep - 3) SPR.delete(k); }
const put = (g, S, x, y, sx = 1, sy = sx) => g.drawImage(S.cv, x, y, S.w * sx, S.h * sy);
const putC = (g, S, x, y, sx = 1, sy = sx) => g.drawImage(S.cv, x - S.w * sx / 2, y - S.h * sy / 2, S.w * sx, S.h * sy);
// a painter that paints nothing: running drawing code against it builds every cached sprite that code is going to need.
// What it hands out is real (some art keeps its gradients), only the painting is left out.
const NOF = () => NOG, NOG = new Proxy({ globalAlpha: 1 }, { get: (o, k) => k in o ? o[k] : /^(create|measure)/.test(k) ? (...a) => V.g[k](...a) : NOF, set: (o, k, v) => { o[k] = v; return true; } });
// soft radial glow sprite (use with globalCompositeOperation 'lighter')
const glowSpr = col => spr('glow' + col, 64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, rgba(col, 1)); r.addColorStop(.25, rgba(col, .55)); r.addColorStop(.6, rgba(col, .15)); r.addColorStop(1, rgba(col, 0)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }, .35);
function glow(g, x, y, r, col, a = 1) { const o = g.globalAlpha, c = g.globalCompositeOperation; g.globalAlpha = o * a; g.globalCompositeOperation = 'lighter'; g.drawImage(glowSpr(col).cv, x - r, y - r, r * 2, r * 2); g.globalAlpha = o; g.globalCompositeOperation = c; }
// register a light for this frame (punches a hole in darkness + adds coloured glow)
function light(x, y, r, col, a = 1) { const z = V.rz || V.zoom; if (x + r < V.x || x - r > V.x + V.vw / z || y + r < V.y || y - r > V.y + V.vh / z) return; V.lights.push(x, y, r, col, a); }

const lightsWarm = n => { for (let i = n + 3; i < V.lights.length; i += 5) glowSpr(V.lights[i]); V.lights.length = n; };      // after a rehearsal: the lights it asked for from the n-th on are not wanted, only their colours

// ---------------------------------------------------------------- terrain chunks
const CN = 10, CH = new Map(), CHP = [];          // chunk size in tiles, painted chunks, spare canvases (4 MB each at DPR 3: reuse, never churn)
function clearChunks() { for (const c of CH.values()) CHP.push(c.cv); CH.clear(); }
// l: quarters of it still to be painted. ahead: only the next quarter, so that painting the land to come never costs a picture; what is in view is finished at once
function chunk(W, cx, cy, ahead) {
  const k = cx + ',' + cy; let c = CH.get(k); if (c && !c.l) { c.u = V.t; return c; }
  if (!c) {
    if (CH.size >= Math.max(24, V.cn)) { let old = null, ok; for (const [kk, q] of CH) if (!old || q.u < old.u) { old = q; ok = kk; } CH.delete(ok); CHP.push(old.cv); }
    c = { cv: CHP.pop() || mkCanvas(CN * T * V.s, CN * T * V.s), u: V.t, l: 4 }; CH.set(k, c); const g = c.cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.cv.width, c.cv.height);
  }
  const g = c.cv.getContext('2d'), x = cx * CN, y = cy * CN, h = CN / 2; c.u = V.t; g.setTransform(V.s, 0, 0, V.s, -x * T * V.s, -y * T * V.s);
  if (c.l === 4 && !ahead) { c.l = 0; Tiles.chunk(g, W, x, y, CN); return c; }
  do { c.l--; const a = x + (c.l >> 1) * h, b = y + (c.l & 1) * h; g.save(); g.beginPath(); g.rect(a * T, b * T, h * T, h * T); g.clip(); g.clearRect(a * T, b * T, h * T, h * T); Tiles.chunk(g, W, x, y, CN, a, b, a + h - 1, b + h - 1); g.restore(); } while (!ahead && c.l);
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
  const n = CN * T, x0 = Math.floor(V.x / n), y0 = Math.floor(V.y / n); let x1 = Math.floor((V.x + V.vw / V.zoom) / n), y1 = Math.floor((V.y + V.vh / V.zoom) / n);
  // place chunks on whole device pixels (shared edges computed once) so no hairline seams appear
  const k = V.s * V.zoom, X = c => Math.round((c * n - V.x) * k), Y = r => Math.round((r * n - V.y) * k); g.setTransform(1, 0, 0, 1, 0, 0);
  if (x1 > x0 && X(x1) >= V.cv.width) x1--; if (y1 > y0 && Y(y1) >= V.cv.height) y1--;         // rounding let in a row of which not one pixel shows
  const q = g.imageSmoothingQuality; g.imageSmoothingQuality = 'low';       // no mipmaps of 4 MB pictures that are shown at their own size
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const cv = chunk(W, x, y).cv; if (V.zoom === 1) g.drawImage(cv, X(x), Y(y)); else g.drawImage(cv, X(x), Y(y), X(x + 1) - X(x), Y(y + 1) - Y(y)); }
  g.imageSmoothingQuality = q; worldXf(g);
  // paint what comes next ahead of time, a quarter chunk a frame (half a chunk at 60 Hz): the column we run towards, then the row we climb or fall towards, then their corner
  V.cn = (x1 - x0 + 2) * (y1 - y0 + 3) + 4; const A = areaAt(W, W.P.x), nx = W.P.face > 0 ? x1 + 1 : x0 - 1, up = V.y < V.py; if (V.y !== V.py) { V.dn = up ? 0 : 1; V.py = V.y; } const ny = V.dn ? y1 + 1 : y0 - 1, R = (x, y, a = A) => {
    if (x * n >= a.x1 + 9 || (x + 1) * n <= a.x0 - 9 || y * n >= a.y1 + camPad() + 9 || (y + 1) * n <= a.y0 - 9) return 0;       /* 9: a shake looks that far over the edge */ const c = CH.get(x + ',' + y); if (c && !c.l) { c.u = V.t; return 0; } chunk(W, x, y, 1); if (V.dt > .012) chunk(W, x, y, 1); return 1; };
  for (let y = y0; y <= y1; y++) if (R(nx, y)) return; for (let x = x0; x <= x1; x++) if (R(x, ny)) return; if (R(nx, ny)) return;
  // then the land behind the door or portal close by: stepping through must not cost a dozen blocks at once
  const o = landing(W); if (o) { const a = areaAt(W, o.x), w = V.vw, h = V.vh, pad = camPad(), X0 = clamp(o.x + 5 + W.P.face * 22 - w * .47, a.x0, Math.max(a.x0, a.x1 - w)), Y0 = a.y1 + pad - a.y0 <= h ? a.y1 + pad - h : clamp(o.y + 8 - h * .6, a.y0, a.y1 + pad - h);
  const c0 = Math.floor(X0 / n), c1 = Math.floor((X0 + w) / n), r0 = Math.floor(Y0 / n), r1 = Math.floor((Y0 + h) / n); V.cn = Math.min(48, V.cn + (c1 - c0 + 1) * (r1 - r0 + 1));
  for (let x = c0; x <= c1; x++) for (let y = r0; y <= r1; y++) if (R(x, y, a)) return; }
  // last the row on the other side: a spring or an updraft turns the view round at once
  for (let x = x0; x <= x1; x++) if (R(x, V.dn ? y0 - 1 : y1 + 1)) return;
}
// where the door, pipe or portal close by leads to
function landing(W) {
  const P = W.P, E = W.ents, way = e => e.t === 'portal' ? 2 : e.t === 'pipe' || e.t === 'door' ? 1 : 0; if (P.st === 'pipe') return P.warped || P.stage ? null : { x: P.tx, y: P.ty };
  let m = 240, q = null; for (const e of E) if (e.to && way(e)) { const d = Math.abs(e.x - P.x) + Math.abs(e.y - P.y); if (d < m) { m = d; q = e; } } if (!q) return null; for (const e of E) if (e.name === q.to && way(e) === way(q)) return e; return null;
}

// ---------------------------------------------------------------- camera
function camBounds(W) { const A = W.L.arena; if (A && W.arena === 1) return [A.x0, A.x1, A.y0, A.y1]; const a = areaAt(W, W.P.x); return [a.x0, a.x1, a.y0, a.y1]; }
const camPad = () => V.touch ? 32 : 0;               // extra ground shown below the level so thumbs rest on earth, not on the action
// is there ground within five tiles under a falling hero, or under where he is going? Then it is in the picture already and the view keeps still: ordinary jumps never rock it
const camFloor = (W, P, gd, n) => { const r = Math.floor((P.y + 8) / T); for (const x of [P.x + 5, P.x + 5 + P.vx * .2]) for (let c = Math.floor(x / T), k = 0; k < n; k++) { const q = r + k * gd, t = tAt(W, c, q); if (sol(W, c, q) || isSlope(t) || k && gd > 0 && t === ONEWAY) { if (k) return 1; break; } } return 0; };
function camera(W, dt, a, snap) {
  const P = W.P, px = lerp(P.px, P.x, a) + 5, py = lerp(P.py, P.y, a) + 8, [x0, x1, y0, y1] = camBounds(W);
  const pad = camPad(), ar = W.arena === 1; let tz = ar ? clamp(V.vw / (x1 - x0), .86, 1.12) : 1, zr = 2.5; V.az = tz;
  if (ar) { let far = Math.max(.8, V.vh / Math.max(1, y1 - 16 - py + 24)); V.zh = snap || far <= (V.zh || 9) ? far : V.zh + (far - V.zh) * Math.min(1, dt * .15); far = V.zh; if (far < tz) { tz = far; zr = 5; } } else V.zh = 9;           // high above a boss the view steps back, so the floor and whoever walks there stay in the picture
  V.zoom = snap || Math.abs(tz - V.zoom) < .0004 ? tz : V.zoom + (tz - V.zoom) * Math.min(1, dt * (tz < V.zoom ? zr : 1.8)); const w = V.vw / V.zoom, h = V.vh / V.zoom;
  const la = clamp(P.vx * .26 + P.face * 22, -64, 64); V.lx = snap ? la : V.lx + (la - V.lx) * Math.min(1, dt * 2.6);
  let tx = px + V.lx - w * .47;
  // vertical: re-anchor on landing, otherwise only follow near the edges
  if (P.ground || P.swim || P.st !== 'play' || P.wall || snap) V.cy = py; else { const up = P.grav < 0 ? .06 : .24, dn = .3 - up; if (py < V.cy - h * up) V.cy = py + h * up; if (py > V.cy + h * dn) V.cy = py - h * dn; }
  // look where you are going: up in a thermal, down a long fall or a fast sled run
  const gd = P.grav < 0 ? -1 : 1, fall = !P.ground && !P.swim && !P.hook && P.vy * gd > (P.rail ? 150 : 90) && P.st === 'play'; if (P.ground || P.wall || P.swim || snap) V.gy = py;
  V.ft = snap || !fall || !V.ft && camFloor(W, P, gd, ar && (py - V.gy) * gd < 4 ? Math.max(6, Math.ceil(((gd > 0 ? V.y0 + h - 12 : V.y0 + 12) - py) * gd / T)) : 6) ? 0 : (V.ft || 0) + dt;       // in a boss room the floor counts as long as it is in the picture: a high bounce does not push the view down
  const flw = (W.flow || W.L.flow)[clamp(Math.floor(py / T), 0, W.h - 1) * W.w + clamp(Math.floor(px / T), 0, W.w - 1)];
  const ly = flw === FL_UP && !P.ground && P.vy < 0 ? -h * .15 : V.ft > .05 ? h * .32 * gd : P.ground && P.slope && Math.abs(P.vx) > 170 && P.y > P.py ? h * .17 : 0; V.ly = snap ? 0 : (V.ly || 0) + (ly - (V.ly || 0)) * Math.min(1, dt * (fall ? 6.5 : 3.2));
  V.ga = snap ? +(P.grav < 0) : (V.ga || 0) + ((P.grav < 0) - (V.ga || 0)) * Math.min(1, dt * 4); let ty = V.cy - h * (W.arena === 1 ? .38 : .60 - .2 * V.ga) + V.ly;                       // boss fights: hold the floor above the thumbs even while Cinder is up on a ledge
  if (P.crouch && P.sT > .5 && P.ground) ty += 26;
  if (W.arena === 1 && !snap) { let b = null; for (const e of W.ents) if (EN[e.t].hi && !e.dead) b = e; const up = b ? clamp(y1 + pad - h - b.y + 12, 0, 34) : 0; V.bu = (V.bu || 0) + (up - (V.bu || 0)) * Math.min(1, dt * 3); } else V.bu = 0;       // a boss who takes to the ceiling keeps her head in the picture
  tx = x1 - x0 <= w ? (x0 + x1 - w) / 2 : clamp(tx, x0, x1 - w);
  if (V.touch && W.arena !== 1) ty += h * .12 * clamp((112 - px + tx) / 28, 0, 1);        // against the left end of a level the arrow buttons would cover Cinder: hold him above them
  ty = y1 + pad - y0 <= h ? y1 + pad - h : clamp(ty, y0, Math.max(y0, y1 + pad - h - (V.bu || 0)));
  // a bounce off a boss or a goal leap may carry you over the top edge: under open sky the view follows, so the hero is never out of sight
  if (W.arena === 1 || y0 <= 0 && tAt(W, clamp(Math.floor(px / T), 0, W.w - 1), 0) === AIR) ty = Math.min(ty, py - 24);
  if (snap) { V.tx = V.x0 = tx; V.ty = V.y0 = ty; }
  V.ky = snap ? 6.5 : (V.ky || 6.5) + ((P.vy * gd > 250 ? 13 : 6.5) - (V.ky || 6.5)) * Math.min(1, dt * 14); const kx = 1 - Math.exp(-dt * 11), ky = 1 - Math.exp(-dt * V.ky);
  // up and down the view gathers speed within a few pictures instead of being thrown (a wall touched, a landing, a fall that begins); a long way off it hurries as before
  let dy = (ty - V.y0) * ky; const u = V.uy || 0, m = 5400 * dt * dt; if (Math.abs(ty - V.y0) < 70 && Math.abs(dy) > Math.abs(u * dt)) dy = clamp(dy, u * dt - m, u * dt + m); V.uy = snap || !(dt > 0) ? 0 : dy / dt; V.x0 += (tx - V.x0) * kx; V.y0 += dy;
  V.trauma = Math.max(0, V.trauma - dt * 1.7); const tr = V.trauma * V.trauma * (V.noShake ? 0 : 1);
  V.sx = tr * 9 * Math.sin(V.t * 71); V.sy = tr * 9 * Math.sin(V.t * 83 + 2);
  const k = V.s * V.zoom; V.x = Math.round((V.x0 + V.sx) * k) / k; V.y = Math.round((V.y0 + V.sy) * k) / k;
}
const shake = a => { V.trauma = Math.min(1, Math.max(V.trauma, a)); };
const hitstop = t => { V.hs = Math.max(V.hs, t); };

// ---------------------------------------------------------------- frame
let LB = null, LC = null;                          // darkness (1/10 size) and, in dark lands, the sum of all coloured glows (1/6 size)
function drawLights(g, dark, th) {
  const L = V.lights; if (dark > .02) {
    const lw = Math.ceil(V.cv.width / 10), lh = Math.ceil(V.cv.height / 10); if (!LB || LB.width !== lw || LB.height !== lh) LB = mkCanvas(lw, lh);
    const b = LB.getContext('2d'), k = V.s * V.zoom / 10; b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, lw, lh); b.fillStyle = rgba(mix(th.edge, '#04020e', .65), dark); b.fillRect(0, 0, lw, lh); b.globalCompositeOperation = 'destination-out';
    const S = glowSpr('#ffffff').cv; for (let i = 0; i < L.length; i += 5) { const r = L[i + 2] * k * 1.35; b.globalAlpha = Math.min(1, L[i + 4] * 1.3); b.drawImage(S, (L[i] - V.x) * k - r, (L[i + 1] - V.y) * k - r, r * 2, r * 2); } b.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(LB, 0, 0, V.cv.width, V.cv.height); worldXf(g);
  }
  // glows are blurry: with a dozen or more overlapping ones, add them up in a small buffer and blend that once instead of repainting the screen three times over
  const z = V.s * V.zoom / 6, al = dark > .02 ? .34 : .12, buf = dark > .02; let b = g; if (buf) { const w = Math.ceil(V.cv.width / 6), h = Math.ceil(V.cv.height / 6); if (!LC || LC.width !== w || LC.height !== h) LC = mkCanvas(w, h); b = LC.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, w, h); b.setTransform(z, 0, 0, z, -V.x * z, -V.y * z); }
  b.globalCompositeOperation = 'lighter'; for (let i = 0; i < L.length; i += 5) { if (L[i + 3] === '#000000') continue; b.globalAlpha = L[i + 4] * al; const r = L[i + 2]; b.drawImage(glowSpr(L[i + 3]).cv, L[i] - r, L[i + 1] - r, r * 2, r * 2); } b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
  if (buf) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(LC, 0, 0, LC.width * 6, LC.height * 6); g.globalCompositeOperation = 'source-over'; worldXf(g); }
}
function worldXf(g) { const k = V.s * V.zoom; g.setTransform(k, 0, 0, k, -V.x * k, -V.y * k); }
const ORDER = { deco: 0, plat: 1, haz: 2, trig: 3, relic: 3, foe: 4, boss: 5, shot: 6 };
const DRAW = {};                                   // DRAW[type] = (g,e,W,x,y,t) — art files register here
// things that reach further than their own box: how far, in world units
const REACH = { gear: e => e.r + 40, pendulum: e => e.len + 50, saw: e => Math.max(Math.abs(e.dx || 0), Math.abs(e.dy || 0)) * T + (e.r || 11) + 50, laser: e => (e.len + 2) * T + 40, goal: () => 260 };
// bosses painted into a canvas of their own, sized by V.zoom: they get the calm zoom of their arena, or a view that steps back would make them a new canvas in every frame
const OWNPIC = { bossChron2: 1, bossLumen2: 1, capReflect: 1 };
function drawWorld(W, a, dt) {
  const g = V.g, th = themeOf(W); V.lights.length = 0;
  Sky.back(g, W, th, dt);                          // screen-space parallax
  worldXf(g);
  if (V.zoom !== 1) Tiles.backWall(g, W, th);
  const vis = [], x0 = V.x - 80, x1 = V.x + V.vw / V.zoom + 80, y0 = V.y - 90, y1 = V.y + V.vh / V.zoom + 90;
  for (const e of W.ents) { const R = REACH[e.t], m = R ? Math.max(0, R(e) - 80) : 0; if (e.x + e.w + m > x0 && e.x - m < x1 && e.y + e.h + m > y0 && e.y - m < y1 || EN[e.t].kind === 'boss') vis.push(e); }
  vis.sort((p, q) => ORDER[EN[p.t].kind] - ORDER[EN[q.t].kind] || (p.t === 'sign') - (q.t === 'sign'));          // words over doors
  const de = e => { let d = DRAW[e.t]; if (!d) return; if (OWNPIC[e.t]) { const f = d; d = (...a) => { V.rz = V.zoom; V.zoom = V.az || 1; try { f(...a); } finally { V.zoom = V.rz; V.rz = 0; } }; } const x = lerp(e.px, e.x, a), y = lerp(e.py, e.y, a), v = EN[e.t].kind === 'relic' || e.t === 'item' || e.t === 'lamp' || e.t === 'brazier' ? Tiles.veil(W, x + 8, y + 8) : 0; if (v > .98) return; g.save(); if (v) g.globalAlpha = 1 - v; d(g, e, W, x, y, W.t); g.restore(); };
  const tent = W.L.def.theme === 'fair', hung = e => e.t === 'lamp' || e.t === 'gear' && areaAt(W, e.x).name !== 'main';             // painted canvas walls are part of the tiles there: lanterns and wheels hang in front of them
  let i = 0; for (; i < vis.length && ORDER[EN[vis[i].t].kind] === 0; i++) if (!tent || !hung(vis[i])) de(vis[i]);
  for (const e of vis) if (e.t === 'snap') de(e);  // plants sit behind their pipes
  drawChunks(g, W); if (tent) for (let k = 0; k < i; k++) if (hung(vis[k])) de(vis[k]);
  Tiles.dynamic(g, W, th);
  for (; i < vis.length; i++) if (vis[i].t !== 'snap') de(vis[i]);
  FX.draw(g, 0);
  Hero.draw(g, W, lerp(W.P.px, W.P.x, a), lerp(W.P.py, W.P.y, a), dt);
  Tiles.front(g, W, th);                           // water/lava bodies, fake walls, rising magma, void wall
  FX.draw(g, 1);
  drawLights(g, W.L.def.dark !== undefined && areaAt(W, W.P.x).name === 'main' ? W.L.def.dark : areaAt(W, W.P.x).def.dark !== undefined ? areaAt(W, W.P.x).def.dark : th.dark, th);
  Sky.front(g, W, th, dt);                         // weather / foreground motes / vignette (screen or world space)
  worldXf(g); FX.draw(g, 2);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (V.flash > .01) { g.globalAlpha = Math.min(.8, V.flash); g.fillStyle = V.flashC; g.fillRect(0, 0, V.cv.width, V.cv.height); g.globalAlpha = 1; V.flash = Math.max(0, V.flash - V.dt * 4); }
}
