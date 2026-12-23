// ============================================================================
// gfx/fx.js : juice. Pooled particles (cached sprites, one setTransform + one
// drawImage each), one-off shapes (rings, impact stars, rays, flung enemies),
// a hand-drawn popup font, and the complete sim event → feedback mapping.
// Layers: 0 behind the hero · 1 in front · 2 above the lighting (text, fever).
// ============================================================================
const fxR = Math.random, fxRR = (a, b) => a + fxR() * (b - a), fxPick = a => a[Math.floor(fxR() * a.length)];
const FX_CAP = 420, fxA = [];                       // particle pool: [0,fxN) are alive
let fxN = 0;
for (let i = 0; i < FX_CAP; i++) fxA.push({ key: '', x: 0, y: 0, vx: 0, vy: 0, g: 0, dr: 0, r: 0, vr: 0, s0: 1, s1: 0, t: 0, l: 1, lay: 0, add: 0, dir: 0, flip: 0, al: 1, sway: 0, fy: 0 });
const fxO = [], fxT = [], fxM = [];                  // shapes, texts, timed emitters

// ---------------------------------------------------------------- sprites
const FX_SPR = {
  // cartoon puff: flat colour, lit top-left, shaded belly
  puff: [13, 13, (g, c) => { const L = [[-2.2, 1, 3.5], [2.3, 1.2, 3.2], [.2, -1.7, 3.7]]; for (const [d, k, q] of [[.55, '#3a2030', .3], [0, c, 0], [-.55, '#ffffff', .42]]) { g.fillStyle = q ? mix(c, k, q) : c; for (const [x, y, r] of L) heroDisc(g, x + d * .5, y + d, r - Math.abs(d) * (d < 0 ? 2.2 : 0)); } }],
  smoke: [16, 16, (g, c) => { const r = g.createRadialGradient(0, 0, 1, 0, 0, 8); r.addColorStop(0, rgba(c, .75)); r.addColorStop(.6, rgba(c, .5)); r.addColorStop(1, rgba(c, 0)); g.fillStyle = r; g.fillRect(-8, -8, 16, 16); }, .5],
  dot: [8, 8, (g, c) => { const r = g.createRadialGradient(0, 0, 0, 0, 0, 4); r.addColorStop(0, '#fff'); r.addColorStop(.3, mix(c, '#ffffff', .4)); r.addColorStop(.55, rgba(c, .7)); r.addColorStop(1, rgba(c, 0)); g.fillStyle = r; g.fillRect(-4, -4, 8, 8); }],
  ember: [7, 7, (g, c) => { g.fillStyle = mix(c, '#7a1000', .35); heroDisc(g, 0, 0, 3.1); g.fillStyle = c; heroDisc(g, 0, 0, 2.5); g.fillStyle = mix(c, '#fffbd0', .8); heroDisc(g, -.2, -.2, 1.4); }],
  // streak along +x
  line: [16, 4, (g, c) => { const r = g.createLinearGradient(-8, 0, 8, 0); r.addColorStop(0, rgba(c, 0)); r.addColorStop(.55, c); r.addColorStop(.9, '#fff'); g.fillStyle = r; g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(3, -1.7, 7.4, -.5); g.quadraticCurveTo(8, 0, 7.4, .5); g.quadraticCurveTo(3, 1.7, -8, 0); g.fill(); }],
  star4: [12, 12, (g, c) => { heroSpark(g, 0, 0, 6, c); heroSpark(g, 0, 0, 3.6, '#ffffff'); }],
  star5: [13, 13, (g, c) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - Math.PI / 2, r = i & 1 ? 2.5 : 5.2; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 1.8; g.strokeStyle = mix(c, '#2a0a10', .7); g.stroke(); g.fillStyle = c; g.fill(); g.fillStyle = 'rgba(255,255,255,.65)'; heroDisc(g, -1, -1, 1.3, .9, -.5); }],
  drop: [7, 9, (g, c) => { g.beginPath(); g.moveTo(0, -4); g.bezierCurveTo(3.4, .4, 2.8, 3.8, 0, 3.8); g.bezierCurveTo(-2.8, 3.8, -3.4, .4, 0, -4); g.fillStyle = c; g.fill(); g.strokeStyle = rgba(mix(c, '#06204a', .5), .8); g.lineWidth = .6; g.stroke(); g.fillStyle = 'rgba(255,255,255,.85)'; heroDisc(g, -.8, 1.2, .7, 1.1, .3); }],
  bub: [11, 11, (g, c) => { g.fillStyle = rgba(c, .16); heroDisc(g, 0, 0, 4.8); g.strokeStyle = rgba(mix(c, '#ffffff', .5), .95); g.lineWidth = .8; g.beginPath(); g.arc(0, 0, 4.6, 0, TAU); g.stroke(); g.fillStyle = '#fff'; heroDisc(g, -1.7, -1.8, 1.1, .8, -.6); }],
  conf: [6, 8, (g, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(-2.4, -3.4, 4.8, 6.8, .8); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-2.4, -3.4, 4.8, 2.4); }],
  leaf: [9, 9, (g, c) => { g.beginPath(); g.moveTo(-3.6, 2.8); g.bezierCurveTo(-3.6, -2.4, .6, -4, 3.8, -3.4); g.bezierCurveTo(4, .4, .8, 3.8, -3.6, 2.8); g.fillStyle = c; g.fill(); g.strokeStyle = mix(c, '#1a0a14', .55); g.lineWidth = .7; g.stroke(); g.beginPath(); g.moveTo(-3, 2.4); g.lineTo(2, -1.8); g.stroke(); }],
  ice: [10, 12, (g, c) => { g.beginPath(); g.moveTo(-2.6, 4.6); g.lineTo(-3.6, -.6); g.lineTo(.4, -5.2); g.lineTo(3.4, .4); g.lineTo(1.4, 4.4); g.closePath(); g.fillStyle = c; g.fill(); g.lineJoin = 'round'; g.lineWidth = .9; g.strokeStyle = '#2a6ab8'; g.stroke(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.moveTo(-2.6, -.4); g.lineTo(.2, -4); g.lineTo(-.6, 2.6); g.fill(); }],
  coin: [14, 14, g => { g.fillStyle = '#7a3a06'; heroDisc(g, 0, 0, 6.2); g.fillStyle = '#ffc52e'; heroDisc(g, 0, 0, 5.2); g.fillStyle = '#fff0a0'; heroDisc(g, -.5, -.6, 3.8); g.fillStyle = '#ffb01e'; g.beginPath(); g.moveTo(0, -3.4); g.bezierCurveTo(3, -.6, 2.4, 2.8, 0, 2.8); g.bezierCurveTo(-2.4, 2.8, -2.4, .2, 0, -3.4); g.fill(); }],
  heart: [11, 11, g => { g.beginPath(); g.moveTo(0, 4.2); g.bezierCurveTo(-6.4, -.4, -3.4, -5.4, 0, -2.2); g.bezierCurveTo(3.4, -5.4, 6.4, -.4, 0, 4.2); g.lineJoin = 'round'; g.lineWidth = 1.6; g.strokeStyle = '#7a0f2a'; g.stroke(); g.fillStyle = '#ff5470'; g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; heroDisc(g, -2, -1.6, 1, .7, -.6); }],
};
for (let v = 0; v < 3; v++) FX_SPR['chip' + v] = [10, 10, (g, c) => {   // terrain debris, c = 'fill|edge|cap'
  const [f, e, hi] = c.split('|'), q = [[-3.4, -2.2, .4, -3.8, 3.6, -1.4, 2.4, 3, -2.2, 3.4], [-2.8, -3.2, 3, -2.6, 3.4, 2.2, -1, 3.6], [-3.6, 0, -.6, -3.4, 3, -2, 3.4, 1.6, -1.4, 3]][v];
  g.beginPath(); for (let i = 0; i < q.length; i += 2) g[i ? 'lineTo' : 'moveTo'](q[i], q[i + 1]); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = e; g.lineWidth = 1.7; g.stroke(); g.fillStyle = f; g.fill(); g.fillStyle = hi; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.lineTo(q[4], q[5]); g.lineTo(q[4] * .5, q[5] * .5 + .4); g.closePath(); g.fill();
}];
const FX_KEY = new Map();                           // key → recipe, so sprites can be rebuilt after a resize
function fxK(kind, col = '#ffffff') { const key = 'fx' + kind + col; if (!FX_KEY.has(key)) { const [w, h, f, res] = FX_SPR[kind]; FX_KEY.set(key, [w, h, (g, W, H) => { g.translate(W / 2, H / 2); f(g, col); }, res || 1]); } return key; }
const fxSprite = key => { const S = SPR.get(key); if (S) { S.u = V.ep; return S; } const q = FX_KEY.get(key); return spr(key, q[0], q[1], q[2], q[3]); };

// ---------------------------------------------------------------- emitters
// one particle; o: {vx,vy,g,dr(ag),r,vr,s0,s1,l,lay,add,dir(orient to velocity),flip,al,sway}
function fxP(key, x, y, o) {
  if (fxN >= FX_CAP) return; const p = fxA[fxN++]; p.key = key; p.x = x; p.y = y; p.t = 0; p.l = o.l || .5; p.vx = o.vx || 0; p.vy = o.vy || 0; p.g = o.g || 0; p.dr = o.dr || 0; p.r = o.r || 0; p.vr = o.vr || 0;
  p.s0 = o.s0 === undefined ? 1 : o.s0; p.s1 = o.s1 === undefined ? 0 : o.s1; p.lay = o.lay || 0; p.add = o.add || 0; p.dir = o.dir || 0; p.flip = o.flip ? fxRR(4, 11) : 0; p.al = o.al === undefined ? 1 : o.al; p.sway = o.sway || 0; p.fy = o.fy || 0;
}
// n particles in a fan: a centre angle, sp half-spread, v0..v1 speed, l life, s size, j position jitter
function fxB(n, key, x, y, a, sp, v0, v1, o) {
  if (V.fx < 2) n = Math.ceil(n * .5); const l = o.l || .5, s = o.s0 === undefined ? 1 : o.s0, j = o.j || 0, vr = o.vr || 0;
  for (let i = 0; i < n; i++) { const q = a + (fxR() * 2 - 1) * sp, v = fxRR(v0, v1); o.vx = Math.cos(q) * v + (o.bx || 0); o.vy = Math.sin(q) * v + (o.by || 0); o.l = l * fxRR(.7, 1.25); o.s0 = s * fxRR(.65, 1.2); o.vr = vr * fxRR(-1, 1); o.r = o.dir ? 0 : fxR() * TAU; fxP(Array.isArray(key) ? fxPick(key) : key, x + fxRR(-j, j), y + fxRR(-j, j), o); }
  o.l = l; o.s0 = s; o.vr = vr;
}
const fxShape = o => { if (fxO.length > 40) fxO.shift(); o.t = 0; fxO.push(o); return o; };
const fxRing = (x, y, r0, r1, w, col, l = .35, o = {}) => fxShape({ k: 'ring', x, y, r0, r1, w, col, l, fl: 1, rot: 0, lay: 0, ...o });
const fxHit = (x, y, r, col = '#ffd23f', l = .16, lay = 1) => fxShape({ k: 'hit', x, y, r, col, l, lay, rot: fxR() * TAU });
const fxShake = (a, x, y) => { const d = Math.hypot(x - V.x - V.vw / V.zoom / 2, y - V.y - V.vh / V.zoom / 2) / 260, k = a * clamp(1.35 - d, 0, 1); if (k > .03) shake(k); };
const fxFlash = (a, c) => { if (V.noShake) a *= .35; if (a > V.flash || V.flash < .02) { V.flash = Math.max(V.flash, a); V.flashC = c; } };
const fxAt = (t, fn) => fxM.push({ t, fn });         // run fn after t seconds
const fxDust = th => mix(mix(th.top, th.bodyHi, .35), '#ffffff', th.dark > .3 ? .15 : .66);
const fxChips = (th, c) => [0, 1, 2].map(v => fxK('chip' + v, c));
const FX_POW = { berry: ['#ff5470', '#ffd0d8'], plasma: ['#e052ff', '#ffd6ff'], frost: ['#6fd4ff', '#eafcff'], cloak: ['#5cf0b0', '#e6fff4'], over: ['#ffd34a', '#fffbe0'] };
const FX_CONF = ['#ff5470', '#ffd23f', '#4fe07a', '#4fc8ff', '#c77dff', '#ff9a3c'];

// ---------------------------------------------------------------- popup font: chunky one-stroke capitals on a 4×6 grid
const FX_GLY = {
  A: ['M0 6V2.4Q0 0 2 0Q4 0 4 2.4V6M0 3.9H4', 4], B: ['M0 0V6H2.3Q4 6 4 4.4Q4 2.9 2.3 2.9H0M2.2 2.9Q3.6 2.9 3.6 1.4Q3.6 0 2.1 0H0', 4], C: ['M3.8 1.1Q3.2 0 2.1 0Q0 0 0 3Q0 6 2.1 6Q3.2 6 3.8 4.9', 3.8], D: ['M0 0V6H1.5Q4 6 4 3Q4 0 1.5 0Z', 4], E: ['M3.4 0H0V6H3.4M0 3H2.8', 3.4], F: ['M3.4 0H0V6M0 3H2.8', 3.4], G: ['M3.8 1.1Q3.2 0 2.1 0Q0 0 0 3Q0 6 2.1 6Q4 6 4 3.4H2.4', 4], H: ['M0 0V6M4 0V6M0 3H4', 4], I: ['M0 0V6', 0], J: ['M3 0V4.4Q3 6 1.5 6Q0 6 0 4.6', 3], K: ['M0 0V6M3.7 0L.2 3.3M1.5 2.4L4 6', 4], L: ['M0 0V6H3.2', 3.2], M: ['M0 6V0L2.4 3.2L4.8 0V6', 4.8], N: ['M0 6V0L4 6V0', 4], O: ['M2 0Q4 0 4 3Q4 6 2 6Q0 6 0 3Q0 0 2 0Z', 4], P: ['M0 6V0H2.2Q4 0 4 1.8Q4 3.6 2.2 3.6H0', 4], Q: ['M2 0Q4 0 4 3Q4 6 2 6Q0 6 0 3Q0 0 2 0ZM2.6 4.2L4.2 6.4', 4], R: ['M0 6V0H2.2Q4 0 4 1.7Q4 3.3 2.2 3.3H0M2 3.3L4 6', 4], S: ['M3.6 1Q3 0 1.8 0Q.1 0 .1 1.5Q.1 2.7 1.9 3Q3.8 3.3 3.8 4.6Q3.8 6 1.9 6Q.6 6 0 4.9', 3.8], T: ['M0 0H4M2 0V6', 4], U: ['M0 0V3.8Q0 6 2 6Q4 6 4 3.8V0', 4], V: ['M0 0L2 6L4 0', 4], W: ['M0 0L1.3 6L2.7 1.6L4.1 6L5.4 0', 5.4], X: ['M0 0L4 6M4 0L0 6', 4], Y: ['M0 0L2 3.2L4 0M2 3.2V6', 4], Z: ['M0 0H3.8L0 6H3.8', 3.8],
  0: ['M2 0Q4 0 4 3Q4 6 2 6Q0 6 0 3Q0 0 2 0Z', 4], 1: ['M0 1.2L1.5 0V6', 1.5], 2: ['M.1 1.4Q.5 0 2 0Q3.8 0 3.8 1.6Q3.8 2.9 0 6H3.9', 3.9], 3: ['M.1 .9Q.7 0 1.9 0Q3.6 0 3.6 1.5Q3.6 2.8 1.7 2.8Q3.9 2.9 3.9 4.4Q3.9 6 1.9 6Q.5 6 0 5', 3.9], 4: ['M3 6V0L0 4H4.1', 4.1], 5: ['M3.5 0H.5L.2 2.6Q1 2.2 1.9 2.2Q3.9 2.3 3.9 4Q3.9 6 1.8 6Q.5 6 0 5.1', 3.9], 6: ['M3.4 .5Q2.8 0 2.1 0Q0 0 0 3.4Q0 6 2 6Q3.9 6 3.9 4.2Q3.9 2.6 2 2.6Q.5 2.6 0 3.8', 3.9], 7: ['M0 0H3.8L1.4 6', 3.8], 8: ['M2 2.8Q.3 2.8 .3 1.4Q.3 0 2 0Q3.7 0 3.7 1.4Q3.7 2.8 2 2.8Q0 2.9 0 4.4Q0 6 2 6Q4 6 4 4.4Q4 2.9 2 2.8Z', 4], 9: ['M.5 5.5Q1.1 6 1.8 6Q3.9 6 3.9 2.6Q3.9 0 1.9 0Q0 0 0 1.8Q0 3.4 1.9 3.4Q3.4 3.4 3.9 2.2', 3.9],
  x: ['M0 2L3 5.8M3 2L0 5.8', 3], '!': ['M0 0V3.6M0 5.9V6', 0], '+': ['M1.6 1.6V5M0 3.3H3.2', 3.2], '-': ['M0 3.3H3', 3], "'": ['M0 0V1.4', 0], '.': ['M0 5.9V6', 0], ' ': ['', 1.6],
};
// colour ramps, cold → supernova: [top, bottom, edge]
const FX_HEAT = [['#ffffff', '#ffe9c0', '#4a2230'], ['#fff6a8', '#ffc42e', '#6e2a08'], ['#ffe070', '#ff8a1e', '#6e1a06'], ['#ffc24a', '#ff4a2a', '#5a0a10'], ['#ffd0f4', '#ff3fae', '#4a0650'], ['#ffffff', '#7fe0ff', '#2a1a8a'], ['#fff3a0', '#ffb21e', '#6a2c04'], ['#d6ffe8', '#3fe08a', '#0a4a34'], ['#ffd6da', '#ff4a62', '#5a0a1c']];
const fxHeat = n => n >= 16 ? 5 : n >= 12 ? 4 : n >= 8 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0;
const fxW = s => { let w = 0; for (const c of s) w += (FX_GLY[c] || FX_GLY[' '])[1] + 2.5; return w - 2.5; };
function fxGlyph(c, h) { return spr('fxg' + c + h, FX_GLY[c][1] + 5, 11, g => { const q = FX_HEAT[h], p = heroP2(FX_GLY[c][0]), r = g.createLinearGradient(0, -1, 0, 7); r.addColorStop(.15, q[0]); r.addColorStop(.85, q[1]); g.translate(2.5, 2.4); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = q[2]; g.lineWidth = 3.9; g.save(); g.translate(0, .5); g.stroke(p); g.restore(); g.stroke(p); g.strokeStyle = r; g.lineWidth = 1.95; g.stroke(p); }, 1.7); }
// draw a string centred at x with its middle on y; s = scale (cap height 6·s), h = heat ramp
function fxText(g, str, x, y, s, h = 0, wave = 0) { let px = x - fxW(str) * s / 2; let i = 0; for (const c of str) { const G = FX_GLY[c]; if (!G) continue; if (G[0]) { const S = fxGlyph(c, h), o = wave ? Math.sin(V.t * 11 - i * .8) * wave : 0; g.drawImage(S.cv, px - 2.5 * s, y + (o - 5.4) * s, S.w * s, S.h * s); } px += (G[1] + 2.5) * s; i++; } }
function fxPop(str, x, y, s, h, o = {}) { if (fxT.length > 13) fxT.shift(); fxT.push({ str, x, y, s, h, t: 0, l: o.l || .8, vx: o.vx || 0, vy: o.vy === undefined ? -34 : o.vy, k: o.k || '', wave: o.wave || 0 }); }

// ---------------------------------------------------------------- composite effects
function fxBoom(x, y, k = 1, lay = 1) {             // fiery explosion
  fxHit(x, y, 20 * k, '#ffb02e', .15, lay); fxRing(x, y, 5 * k, 34 * k, 6 * k, '#ffd98a', .34, { lay });
  fxB(10 * k, fxK('puff', '#ff7a2a'), x, y, 0, Math.PI, 20 * k, 90 * k, { l: .42, s0: 1.15 * k, s1: .1, dr: 4, lay }); fxB(7 * k, fxK('puff', '#ffd45a'), x, y, 0, Math.PI, 10, 60 * k, { l: .3, s0: 1 * k, dr: 4, lay });
  fxB(6 * k, fxK('smoke', '#3a2430'), x, y - 3, -1.57, 1.4, 14, 50, { l: .9, s0: .9 * k, s1: 1.9 * k, dr: 2, al: .5, lay: 0 }); fxB(10 * k, fxK('line', '#ffb84a'), x, y, 0, Math.PI, 90, 230 * k, { l: .34, s0: .9 * k, s1: .2, dr: 3, dir: 1, add: 1, lay });
}
const fxIce = (x, y, w, h, n = 12) => { fxB(n, fxK('ice', '#a8e8ff'), x, y, -1.57, 1.9, 50, 170, { l: .75, s0: .85, s1: .25, g: 460, vr: 9, j: Math.max(w, h) * .35, lay: 1 }); fxB(8, fxK('star4', '#bff2ff'), x, y, 0, 3.14, 10, 70, { l: .6, s0: .6, dr: 3, j: w * .5, lay: 1 }); fxRing(x, y, 4, 24, 3, '#d8f8ff', .3); fxB(4, fxK('smoke', '#d8f4ff'), x, y, 0, 3.14, 8, 26, { l: .6, s0: .8, s1: 1.6, al: .5 }); };
const fxImpact = (k, x, y) => { const [c, w] = FX_POW[k === 'frost' ? 'frost' : 'plasma']; fxHit(x, y, 11, c, .13); fxRing(x, y, 2, 15, 3, w, .24, { lay: 1 }); fxB(7, fxK('dot', c), x, y, 0, 3.14, 40, 130, { l: .36, s0: 1.1, dr: 4, add: 1, lay: 1 }); if (k === 'frost') fxB(5, fxK('ice', '#c4f2ff'), x, y, -1.57, 1.8, 40, 110, { l: .5, s0: .5, g: 380, vr: 9, lay: 1 }); };
const fxPuffs = (n, x, y, a, sp, v0, v1, c, s = .7, o = {}) => fxB(n, fxK('puff', c), x, y, a, sp, v0, v1, { l: .4, s0: s, s1: .08, dr: 4.5, g: -14, ...o });
const fxFoe = (e, x, y, o) => { fxShape({ k: 'foe', lay: 0, x, y, l: 1.3, vx: 0, vy: 0, rot: 0, vr: 0, sq: 0, burn: 0, ...o, e: { t: e.e, id: 7, x: 0, y: 0, px: 0, py: 0, w: e.w || 14, h: e.h || 13, vx: 0, vy: 0, dir: e.dir ? -e.dir : 1, st: e.e === 'roller' ? 1 : 0, tm: 0, fz: 0, aw: 1, gr: 0, ph: 0, per: 3, by: 0, bx: 0, dead: 1, pop: 1, ...(o.st !== undefined ? { st: o.st } : {}) } }); };

// ---------------------------------------------------------------- event → feedback
const FX_EV = {
  jump(e, W, P, th) { const c = fxDust(th); fxPuffs(3, e.x - 3, e.y - 1, Math.PI, .5, 20, 50, c, .55); fxPuffs(3, e.x + 3, e.y - 1, 0, .5, 20, 50, c, .55); if (e.hi) { fxRing(e.x, e.y - 1, 4, 24, 3, '#fff3c8', .3, { fl: .3 }); fxB(6, fxK('line', '#ffe28a'), e.x, e.y - 4, -1.57, .5, 60, 160, { l: .3, s0: .8, dir: 1, dr: 3 }); } },
  land(e, W, P, th) { const v = Math.max(0, e.v), k = clamp((v - 90) / 260, 0, 1); if (v < 90 || e.pound) return; const c = fxDust(th), n = 2 + Math.round(k * 4); for (const d of [0, Math.PI]) fxPuffs(n, e.x + (d ? -4 : 4), e.y - 2, d + (d ? .18 : -.18), .3, 24, 50 + k * 70, c, .55 + k * .35); if (k > .55) fxRing(e.x, e.y - 1, 5, 20 + k * 14, 2.4, c, .28, { fl: .26 }); },
  skid(e, W, P, th) { fxPuffs(5, e.x, e.y - 2, P.vx > 0 ? -.5 : Math.PI + .5, .4, 30, 90, fxDust(th), .75); },
  wallJump(e, W, P, th) { fxPuffs(6, e.x, e.y + 4, e.d > 0 ? .4 : Math.PI - .4, .9, 20, 80, fxDust(th), .7); fxHit(e.x, e.y + 3, 9, '#ffe9a0', .12); fxB(5, fxK('line', '#ffd070'), e.x, e.y + 3, e.d > 0 ? .3 : Math.PI - .3, .9, 80, 190, { l: .24, s0: .7, dir: 1, dr: 3, lay: 1 }); },
  dash(e, W, P) { const a = Math.atan2(e.dy, e.dx), F = HR.fl; fxRing(e.x, e.y, 3, 17, 3.4, F.c, .26, { fl: .36, rot: a + Math.PI / 2, lay: 0 }); fxRing(e.x - e.dx * 8, e.y - e.dy * 8, 2, 11, 2.4, F.b, .32, { fl: .36, rot: a + Math.PI / 2 }); fxPuffs(5, e.x, e.y + 2, a + Math.PI, .5, 40, 120, F.b, .6); fxB(8, fxK('line', F.b), e.x, e.y, a + Math.PI, .5, 60, 190, { l: .3, s0: .8, dir: 1, dr: 3, add: 1 }); },
  pound(e) { fxRing(e.x, e.y, 19, 5, 2.6, HR.fl.b, .13, { lay: 1 }); fxB(6, fxK('dot', HR.fl.b), e.x, e.y, 0, 3.14, 40, 80, { l: .22, s0: 1, dr: 5, add: 1 }); },
  poundLand(e, W, P, th) {
    fxShake(e.through ? .16 : .3, e.x, e.y); hitstop(e.through ? .015 : .03); const c = fxDust(th); for (const d of [0, Math.PI]) fxPuffs(e.through ? 3 : 8, e.x + (d ? -5 : 5), e.y - 2, d + (d ? .22 : -.22), .28, 50, 190, c, 1); if (e.through) return;
    fxRing(e.x, e.y - 1, 6, 46, 5, '#fff0c0', .34, { fl: .24 }); fxRing(e.x, e.y - 1, 4, 30, 3, HR.fl.b, .28, { fl: .24 }); fxB(7, fxChips(th, `${th.body}|${th.edge}|${th.top}`), e.x, e.y - 3, -1.57, 1, 80, 210, { l: .6, s0: .6, s1: .3, g: 620, vr: 12, lay: 1 }); fxShape({ k: 'crack', x: e.x, y: e.y, l: .7, lay: 0, col: th.edge, rot: fxR() * 9 });
  },
  thud(e, W, P, th) { const s = e.big ? 1 : .6; fxPuffs(e.big ? 9 : 4, e.x, e.y, 0, 3.14, 20, 90 * s, fxDust(th), .9 * s, { lay: 1 }); if (e.big) { fxShake(.3, e.x, e.y); fxB(4, fxK('star5', '#ffe15a'), e.x, e.y - 6, -1.57, 1.2, 40, 110, { l: .6, s0: .6, g: 260, vr: 8, lay: 1 }); } },
  bonk(e, W, P, th) { fxPuffs(3, e.x, e.y, -1.57, 1.5, 15, 45, fxDust(th), .5, { lay: 1 }); if (e.hit) fxHit(e.x, e.y - 1, 8, '#ffe9a0', .1); },
  stroke(e) { fxB(4, fxK('bub', '#a8ecff'), e.x, e.y + 5, 1.57, 1, 10, 50, { l: .9, s0: .45, s1: .3, g: -90, dr: 2, sway: 8 }); },
  splash(e, W, P, th) {
    const k = clamp(Math.abs(e.v || 100) / 300, .25, 1), c = e.lava ? '#ff8a2a' : mix(th.water, '#ffffff', .45); fxRing(e.x, e.y, 4, 20 + k * 16, 2.6, e.lava ? '#ffd45a' : '#eafcff', .4, { fl: .22, lay: 1 }); fxRing(e.x, e.y, 2, 12 + k * 10, 2, c, .5, { fl: .22, lay: 1 });
    fxB(8 + k * 10, fxK(e.lava ? 'ember' : 'drop', c), e.x, e.y - 2, -1.57, .75, 60, 120 + k * 150, { l: .6, s0: .7 + k * .3, s1: .3, g: 560, lay: 1, j: 3 }); if (e.lava) fxB(4, fxK('smoke', '#4a1a14'), e.x, e.y - 4, -1.57, .6, 20, 50, { l: .8, s0: .7, s1: 1.5, al: .5 }); else fxB(5, fxK('bub', '#c8f4ff'), e.x, e.y + 5, 1.57, 1.2, 10, 50, { l: .9, s0: .4, s1: .3, g: -80, dr: 2 });
  },
  jet(e) { fxRing(e.x, e.y - 1, 4, 22, 3.4, '#a8ffd8', .3, { fl: .3 }); fxPuffs(8, e.x, e.y, 1.57, .7, 50, 140, '#a4f8d0', .75); fxB(6, fxK('leaf', '#5fe0a0'), e.x, e.y - 4, 1.57, 1.3, 40, 100, { l: .7, s0: .6, g: 40, vr: 6, dr: 2, lay: 1 }); },
  load(e) { fxRing(e.x, e.y, 22, 6, 2, '#7df0ff', .3); fxShape({ k: 'swirl', x: e.x, y: e.y, l: .34, r: 17, w: 1.6, col: '#aef6ff', lay: 1 }); },
  launch(e) { const a = Math.atan2(e.vy, e.vx); fxHit(e.x, e.y, 17, '#7df0ff', .14); fxRing(e.x, e.y, 5, 30, 5, '#c8fbff', .34, { fl: .45, rot: a + Math.PI / 2 }); fxPuffs(10, e.x, e.y, a + Math.PI, .6, 40, 170, '#e8fcff', .95); fxB(8, fxK('line', '#8ff4ff'), e.x, e.y, a, .35, 120, 280, { l: .35, s0: 1, dir: 1, dr: 2 }); fxShake(.16, e.x, e.y); },
  coin(e, W) { const big = e.n >= 10, n = big ? 9 : 3; fxRing(e.x, e.y, 3, big ? 24 : 11, big ? 3 : 1.8, '#ffe98a', .24, { lay: 1 }); fxB(n, fxK('star4', '#ffd23f'), e.x, e.y, -1.57, 3.14, 14, big ? 100 : 46, { l: .42, s0: big ? .8 : .55, dr: 3, vr: 4, lay: 1 }); if (big) { fxPop('+' + e.n, e.x, e.y - 10, .9, 6); fxHit(e.x, e.y, 13, '#ffd23f', .12); } },
  box(e, W, P, th) {
    const up = e.dn ? 1 : -1, y = e.y + (e.dn ? 18 : -2); fxB(5, fxChips(th, `${th.acc}|${th.edge}|${mix(th.acc, '#ffffff', .6)}`), e.x, y, up * 1.57, .9, 50, 130, { l: .5, s0: .45, s1: .2, g: 480, vr: 12, lay: 1 }); fxB(5, fxK('star4', '#fff0a0'), e.x, y, up * 1.57, 1.1, 20, 80, { l: .45, s0: .6, dr: 3, lay: 1 }); fxHit(e.x, y, 9, '#fff0a0', .1);
    if (e.item === 'coin' || e.item === 'multi') { fxP(fxK('coin'), e.x, y - 5, { vy: up * 165, g: -up * 520, l: .46, s0: .95, s1: .95, flip: 1, lay: 1 }); fxAt(.4, () => fxB(5, fxK('star4', '#ffd23f'), e.x, y + up * 26, 0, 3.14, 15, 60, { l: .4, s0: .6, dr: 3, lay: 1 })); }
  },
  brick(e, W, P, th) { const c = e.crack ? `${th.bodyLo}|${th.edge}|${th.body}` : `${th.bodyHi}|${th.edge}|${mix(th.bodyHi, '#ffffff', .4)}`, d = e.how === 'dash' ? P.face : 0; fxB(10, fxChips(th, c), e.x, e.y, d ? (d > 0 ? -.35 : Math.PI + .35) : -1.57, d ? .9 : 1.6, 60, d ? 260 : 190, { l: .8, s0: 1, s1: .5, g: 640, vr: 13, j: 5, lay: 1 }); fxPuffs(6, e.x, e.y, 0, 3.14, 15, 70, fxDust(th), .9, { j: 5 }); fxShake(.14, e.x, e.y); if (e.how === 'dash') hitstop(.02); },
  combo(e, W, P) {
    const n = e.n, h = fxHeat(n); if (e.kind === 'relic' || e.kind === 'boss' && n < 2) return; for (const q of fxT) if (q.k === 'c') q.t = Math.max(q.t, q.l * .72);
    const s = Math.min(.92 + n * .055, 1.75), str = n + (n >= 4 ? '!' : ''), d = sgn(P.vx) || P.face, x0 = d > 0 ? Math.min(e.x, P.x + 5) : Math.max(e.x, P.x + 5); if (n >= 2) fxPop(str, x0 - d * (fxW(str) * s / 2 + (e.kind === 'wall' ? 4 : 9)), e.y - 8, s, h, { k: 'c', l: .7, vx: P.vx * .25, wave: n >= 8 ? .35 : 0 }); else if (e.pts >= 100) fxPop('+' + e.pts, e.x - (sgn(P.vx) || P.face) * 12, e.y - 8, .62, 0, { l: .6, k: 'c' });
    const w = n === 4 ? 'NICE!' : n === 8 ? 'BLAZING!' : n === 12 ? 'WILDFIRE!' : n >= 16 && n % 8 === 0 ? 'SUPERNOVA!' : ''; if (w) { fxWord(w, n >= 16 ? 2.3 : n >= 12 ? 2 : n >= 8 ? 1.7 : 1.4, h, n >= 12 ? 1.25 : 1); }
  },
  comboEnd(e) { if (e.coins) { fxPop('+' + e.coins, e.x, e.y - 12, Math.min(.8 + e.coins * .012, 1.3), 6, { l: .9 }); fxB(Math.min(4 + e.coins, 14), fxK('star4', '#ffd23f'), e.x, e.y - 4, -1.57, 1.1, 40, 120, { l: .6, s0: .65, g: 160, lay: 1 }); } },
  fever(e, W, P) {
    const x = P.x + 5, y = P.y + 7; if (!e.on) { fxB(10, fxK('smoke', '#8a7a88'), x, y, -1.57, 1.4, 10, 40, { l: .7, s0: .6, s1: 1.4, al: .5 }); return; }
    fxFlash(.36, '#ffb040'); shake(.3); hitstop(.1); for (let i = 0; i < 3; i++) fxAt(i * .09, () => fxRing(x, y, 8, 260 - i * 60, 8 - i * 1.5, ['#fff3c0', '#ffb02e', '#ff5a1e'][i], .6)); fxShape({ k: 'rays', x, y, l: .8, r: 120, col: '#ffcf6a', lay: 0, vr: 1.2 });
    fxB(26, fxK('ember', '#ff8a1e'), x, y, 0, 3.14, 80, 260, { l: .8, s0: 1.1, dr: 2.4, lay: 1 }); fxB(16, fxK('line', '#ffe08a'), x, y, 0, 3.14, 160, 380, { l: .45, s0: 1.3, dr: 2, dir: 1, add: 1, lay: 1 }); fxWord('FEVER!', 3, 3, 1.4, 2);
  },
  stomp(e) { hitstop(.035); fxHit(e.x, e.y + 1, 15, '#ffd23f', .15); fxRing(e.x, e.y + 2, 4, 24, 3.4, '#fff3c8', .26, { fl: .45, lay: 1 }); fxB(6, fxK('star5', '#ffe15a'), e.x, e.y, -1.57, 1.45, 60, 150, { l: .55, s0: .6, g: 330, vr: 9, lay: 1 }); fxB(6, fxK('line', '#fff0b0'), e.x, e.y + 2, 0, 3.14, 90, 210, { l: .2, s0: .9, dr: 3, dir: 1, lay: 1 }); },
  kill(e, W, P, th) {
    const { x, y, how, dir } = e; if (how === 'shatter' || e.fz) { fxIce(x, y, e.w, e.h, how === 'shatter' ? 4 : 12); return; }
    if (how === 'stomp') fxFoe(e, x, y, { sq: .13, vx: dir * 26, vy: -70, vr: dir * 7 });
    else if (how === 'dash') { hitstop(.05); const a = Math.atan2(P.dy, P.dx || P.face); fxHit(x, y, 19, '#ffd23f', .15); fxShape({ k: 'slash', x, y, rot: a, r: 34, l: .17, lay: 1, col: HR.fl.c }); fxRing(x, y, 4, 26, 4, '#fff3c8', .26, { lay: 1 }); fxB(9, fxK('line', '#ffe08a'), x, y, a, .7, 130, 330, { l: .32, s0: 1.1, dr: 3, dir: 1, lay: 1 }); fxB(4, fxK('star5', '#ffe15a'), x, y, a - .4, .9, 80, 190, { l: .6, s0: .7, g: 330, vr: 9, lay: 1 }); fxFoe(e, x, y, { vx: Math.cos(a) * 90 + dir * 20, vy: Math.sin(a) * 90 - 260, vr: dir * 17 }); fxShake(.12, x, y); }
    else if (how === 'plasma') { fxImpact('plasma', x, y); fxB(8, fxK('ember', '#d85cff'), x, y, -1.57, 1.6, 20, 90, { l: .6, s0: 1, g: -60, dr: 2, j: 4, lay: 1 }); fxFoe(e, x, y, { vx: dir * 50, vy: -110, vr: dir * 8, burn: 1, l: .55 }); }
    else if (how === 'over') { fxHit(x, y, 22, '#ffe98a', .16); fxRing(x, y, 4, 32, 5, '#ffffff', .3, { lay: 1 }); fxB(9, FX_CONF.map(c => fxK('star4', c)), x, y, 0, 3.14, 60, 190, { l: .6, s0: 1, dr: 2, lay: 1 }); fxFoe(e, x, y, { vx: dir * 210, vy: -230, vr: dir * 20 }); }
    else { fxHit(x, y, how === 'pound' ? 20 : 14, '#ffd23f', .15); fxRing(x, y, 4, 24, 3.4, '#fff3c8', .26, { lay: 1 }); fxB(5, fxK('star5', '#ffe15a'), x, y, -1.57, 1.4, 60, 160, { l: .6, s0: .65, g: 330, vr: 9, lay: 1 }); fxFoe(e, x, y, { vx: dir * (how === 'shell' ? 110 : 50), vy: how === 'pound' ? -120 : -230, vr: dir * 12, sq: how === 'pound' ? .09 : 0 }); if (how === 'pound') { hitstop(.045); fxShake(.18, x, y); } }
    fxPuffs(4, x, y, 0, 3.14, 15, 60, '#ffffff', .65);
  },
  kick(e, W, P) { fxHit(e.x, e.y, 13, '#ffd23f', .13); fxB(6, fxK('line', '#ffe9a0'), e.x, e.y, 0, 3.14, 90, 200, { l: .22, s0: .9, dr: 3, dir: 1, lay: 1 }); fxPuffs(4, e.x, e.y + 5, e.x > P.x + 5 ? Math.PI : 0, .6, 20, 70, '#ffffff', .6); hitstop(.02); },
  clank(e) { fxHit(e.x, e.y, 11, '#dff4ff', .12); fxB(9, fxK('line', '#ffd070'), e.x, e.y, -1.57, 1.7, 80, 220, { l: .3, s0: .75, g: 420, dir: 1, lay: 1 }); fxRing(e.x, e.y, 3, 14, 2, '#ffffff', .2, { lay: 1 }); fxShake(.08, e.x, e.y); },
  shatter(e, W, P, th) { if (e.stone || e.rock) { const c = e.rock ? `${th.bodyHi}|${th.edge}|${th.topHi}` : '#8b87a4|#2a2740|#c4c0da'; fxB(10, fxChips(th, c), e.x, e.y, -1.57, 1.7, 50, 180, { l: .75, s0: .9, s1: .4, g: 620, vr: 12, j: 5, lay: 1 }); fxPuffs(7, e.x, e.y, 0, 3.14, 20, 80, e.rock ? fxDust(th) : '#cfcbe4', .9); fxHit(e.x, e.y, 13, '#ffffff', .1); fxShake(e.rock ? .14 : .08, e.x, e.y); } else fxIce(e.x, e.y, e.w || 14, e.h || 14, e.w > 20 ? 14 : 11); },
  freeze(e) { fxHit(e.x, e.y, 13, '#9ce8ff', .14); fxRing(e.x, e.y, 24, 8, 2.6, '#d8f8ff', .22, { lay: 1 }); fxRing(e.x, e.y, 4, 22, 3, '#8fe0ff', .32, { lay: 1 }); fxB(9, fxK('star4', '#bff2ff'), e.x, e.y, 0, 3.14, 20, 90, { l: .6, s0: .7, dr: 3, vr: 3, lay: 1 }); fxB(5, fxK('smoke', '#dff6ff'), e.x, e.y, 0, 3.14, 6, 24, { l: .8, s0: .8, s1: 1.7, al: .5, lay: 1 }); },
  thaw(e) { fxB(8, fxK('drop', '#8fdcff'), e.x, e.y, -1.57, 1.4, 20, 90, { l: .5, s0: .6, g: 480, lay: 1, j: 5 }); fxB(3, fxK('smoke', '#ffffff'), e.x, e.y, -1.57, .8, 10, 26, { l: .7, s0: .6, s1: 1.4, al: .45 }); },
  hurt(e, W, P) { hitstop(.12); shake(.5); fxFlash(.34, '#ff2438'); fxHit(e.x, e.y, 20, '#ff5a5a', .17); fxRing(e.x, e.y, 5, 34, 4.5, '#ffd0d0', .32, { lay: 1 }); fxB(8, fxK('star5', '#ffffff'), e.x, e.y, 0, 3.14, 70, 170, { l: .55, s0: .6, g: 240, vr: 10, lay: 1 }); if (e.lost) { const c = FX_POW[e.lost] || FX_POW.berry; fxB(14, fxK('ember', c[0]), e.x, e.y, -1.57, 1.8, 50, 190, { l: .8, s0: 1, g: 160, dr: 1, lay: 1 }); } else fxB(3, fxK('heart'), e.x, e.y - 4, -1.57, .8, 60, 120, { l: .8, s0: .6, s1: .2, g: 220, lay: 1 }); },
  die(e, W, P) { hitstop(.12); shake(.55); fxFlash(.3, '#ff2438'); fxHit(e.x, e.y, 26, '#ffffff', .2); fxRing(e.x, e.y, 6, 54, 6, '#ffb0a0', .45, { lay: 1 }); fxB(18, fxK('ember', '#ff7a2a'), e.x, e.y, 0, 3.14, 60, 220, { l: .9, s0: .8, dr: 1.6, g: 60, lay: 1 }); fxB(6, fxK('smoke', '#6a5a6e'), e.x, e.y, -1.57, 1.4, 12, 46, { l: .9, s0: .5, s1: 1.3, al: .5 }); },
  bubble(e) { fxRing(e.x, e.y + 8, 24, 13, 3, '#ffd58a', .2, { lay: 1 }); fxB(12, fxK('dot', '#ffb050'), e.x, e.y + 8, 0, 3.14, 40, 130, { l: .6, s0: 1.2, dr: 2.5, add: 1, lay: 1 }); if (e.src === 'lava') { fxB(10, fxK('ember', '#ff7a1e'), e.x, e.y + 8, -1.57, .8, 80, 220, { l: .7, s0: .9, g: 480, lay: 1 }); fxShake(.25, e.x, e.y); } fxAt(.74, () => { const P = HR; fxRing(P.x, P.y - 3, 12, 30, 2.6, '#ffe0a0', .25, { lay: 1 }); fxB(10, fxK('dot', '#ffc060'), P.x, P.y - 3, 0, 3.14, 50, 120, { l: .4, s0: 1, dr: 3, add: 1, lay: 1 }); }); },
  respawn(e) { fxRing(e.x, e.y, 46, 6, 4, '#ffc86a', .36, { lay: 1 }); fxShape({ k: 'rays', x: e.x, y: e.y, l: .7, r: 46, col: '#ffc86a', lay: 0, vr: 1.5 }); fxB(14, fxK('dot', '#ffb050'), e.x, e.y + 6, -1.57, .9, 30, 130, { l: .7, s0: 1.2, dr: 1.6, add: 1, lay: 1 }); },
  power(e, W, P) {
    const [c, w] = FX_POW[e.k] || FX_POW.berry, o = e.k === 'over'; fxFlash(o ? .4 : .2, w); hitstop(o ? .12 : .07); fxShape({ k: 'aura', x: e.x, y: e.y + 9, l: o ? .9 : .7, r: o ? 20 : 15, col: c, lay: 0 }); for (let i = 0; i < 3; i++) fxAt(i * .08, () => fxRing(P.x + 5, P.y + 13 - i * 6, 7, 26 + i * 4, 3, i & 1 ? w : c, .4, { fl: .3 })); fxRing(e.x, e.y, 6, o ? 90 : 44, o ? 7 : 4, w, .42, { lay: 1 });
    fxB(o ? 26 : 14, o ? FX_CONF.map(q => fxK('star4', q)) : fxK('star4', c), e.x, e.y + 4, -1.57, 1.5, 30, 160, { l: .8, s0: .95, dr: 2, vr: 4, lay: 1 }); fxB(8, fxK(e.k === 'berry' ? 'heart' : 'dot', c), e.x, e.y + 6, -1.57, .7, 20, 90, { l: .8, s0: e.k === 'berry' ? .6 : 1.1, g: -40, dr: 1.5, lay: e.k === 'berry' ? 1 : 0 });
    if (e.k === 'berry') fxPop('+1', e.x, e.y - 24, 1, 8, { l: 1.1, vy: -20 }); else fxWord({ plasma: 'PLASMA!', frost: 'FROST!', cloak: 'CLOAK!', over: 'OVERDRIVE!' }[e.k] || '', o ? 2.4 : 1.7, { plasma: 4, frost: 5, cloak: 7, over: 6 }[e.k] || 0, 1.2, 1); if (o) shake(.2);
  },
  powerEnd(e) { fxB(8, fxK('smoke', '#d8c8a0'), e.x + 5, e.y + 8, -1.57, 1.4, 10, 50, { l: .7, s0: .6, s1: 1.5, al: .6 }); fxRing(e.x + 5, e.y + 8, 22, 4, 2.6, '#ffe9b0', .25, { lay: 1 }); },
  shoot(e, W, P) { const [c, w] = FX_POW[e.k]; fxHit(e.x + e.d * 13, e.y - 1, 7, c, .1); fxRing(e.x + e.d * 14, e.y - 1, 2, 8, 1.8, w, .2, { fl: .4, rot: Math.PI / 2, lay: 1 }); fxB(4, fxK('dot', c), e.x + e.d * 9, e.y, e.d > 0 ? 0 : Math.PI, .7, 60, 140, { l: .25, s0: .9, add: 1, lay: 1, dr: 3 }); },
  puff(e, W, P, th) { if (e.k === 'plasma' || e.k === 'frost') fxImpact(e.k, e.x, e.y); else if (e.spit) fxB(7, fxK('ember', '#ff6a3a'), e.x, e.y, -1.57, 1.5, 30, 110, { l: .4, s0: .7, g: 380, lay: 1 }); else { fxPuffs(7, e.x, e.y, 0, 3.14, 20, 80, '#f0e8f0', .85, { lay: 1 }); fxHit(e.x, e.y, 10, '#ffd0a0', .1); } },
  spring(e) { fxRing(e.x, e.y + 2, 5, e.hi ? 30 : 23, 3.4, '#7df0ff', .3, { fl: .32, lay: 1 }); fxAt(.05, () => fxRing(e.x, e.y - 10, 4, 18, 2.6, '#d8fcff', .28, { fl: .32 })); fxB(e.hi ? 10 : 6, fxK('line', '#8ff4ff'), e.x, e.y, -1.57, .4, 100, 260, { l: .35, s0: 1, dr: 2.4, dir: 1 }); if (e.hi) fxHit(e.x, e.y, 13, '#7df0ff', .12); },
  orb(e) { fxHit(e.x, e.y, 14, '#7df0ff', .14); fxRing(e.x, e.y, 5, 30, 3.6, '#c8fbff', .34, { lay: 1 }); fxB(10, fxK('star4', '#7df0ff'), e.x, e.y, 0, 3.14, 50, 140, { l: .5, s0: .8, dr: 3, lay: 1 }); hitstop(.02); },
  orbBack(e) { fxRing(e.x, e.y, 18, 5, 2, '#7df0ff', .3, { lay: 1 }); fxB(4, fxK('star4', '#c8fbff'), e.x, e.y, 0, 3.14, 8, 30, { l: .4, s0: .5, lay: 1 }); },
  bloom(e, W, P, th) { const c = ['#ff8ab8', '#ffd3e4', '#9df05e', '#ffe15a'].map(q => fxK('leaf', q)); fxRing(e.x, e.y, 6, 150, 8, '#c8ff9a', .7); fxRing(e.x, e.y, 6, 90, 5, '#ffd3e4', .6); fxB(30, c, e.x, e.y, -1.57, 1.5, 60, 230, { l: 1.5, s0: 1, s1: .5, g: 70, dr: 1.8, vr: 5, sway: 14, flip: 1, lay: 1 }); fxHit(e.x, e.y, 15, '#ffd3e4', .13); fxFlash(.12, '#d8ffb0'); },
  bloomEnd(e, W, P) { fxB(10, ['#d89a5a', '#c8b06a'].map(q => fxK('leaf', q)), P.x + 5, P.y - 30, 1.57, 1.5, 10, 40, { l: 1.3, s0: .7, g: 50, vr: 4, sway: 14, flip: 1, j: 60 }); },
  crumble(e, W, P, th) { fxPuffs(4, e.x, e.y + 8, 1.57, 1, 10, 40, fxDust(th), .55, { j: 6 }); fxB(4, fxChips(th, `${th.bodyHi}|${th.edge}|${th.topHi}`), e.x, e.y + 8, 1.57, .8, 10, 50, { l: .7, s0: .4, g: 420, vr: 8, j: 6 }); },
  regrow(e) { fxB(5, fxK('star4', '#ffffff'), e.x, e.y + 4, 0, 3.14, 6, 26, { l: .5, s0: .5, j: 8, lay: 1 }); },
  check(e, W, P) { fxHit(e.x, e.y, 16, '#ffb02e', .15); fxRing(e.x, e.y, 5, 52, 5, '#ffd98a', .5, { lay: 0 }); fxShape({ k: 'rays', x: e.x, y: e.y, l: .8, r: 44, col: '#ffc05a', lay: 0, vr: .8 }); fxB(18, fxK('ember', '#ff9a2e'), e.x, e.y, -1.57, 1, 50, 190, { l: .9, s0: .9, g: 90, dr: 1.4, lay: 1 }); fxB(8, fxK('star4', '#ffe98a'), e.x, e.y, 0, 3.14, 30, 110, { l: .7, s0: .8, dr: 2, lay: 1 }); fxPop('+5', e.x, e.y - 14, .8, 6); },
  secret(e) { fxFlash(.12, '#fff3c0'); fxRing(e.x, e.y, 4, 54, 4, '#ffe27a', .5, { lay: 1 }); fxB(14, fxK('star4', '#ffe9a0'), e.x, e.y, 0, 3.14, 30, 150, { l: .8, s0: .9, dr: 2.2, lay: 1 }); },
  relic(e) {
    const c = e.again ? '#a8d8ff' : '#ffe27a'; fxFlash(e.again ? .2 : .42, e.again ? '#d8ecff' : '#fff3c0'); hitstop(.1); shake(.18); fxShape({ k: 'rays', x: e.x, y: e.y, l: 1.7, r: 130, col: c, lay: 0, vr: .7 }); fxShape({ k: 'rays', x: e.x, y: e.y, l: 1.3, r: 76, col: '#ffffff', lay: 0, vr: -1.1 }); fxHit(e.x, e.y, 26, c, .2); for (let i = 0; i < 3; i++) fxAt(i * .1, () => fxRing(e.x, e.y, 6, 60 + i * 34, 6 - i, i ? '#ffffff' : c, .55, { lay: 1 }));
    fxB(16, fxK('star5', c), e.x, e.y, 0, 3.14, 70, 230, { l: 1, s0: .95, g: 120, dr: 1.4, vr: 8, lay: 1 }); fxB(20, fxK('star4', '#ffffff'), e.x, e.y, 0, 3.14, 20, 260, { l: .9, s0: .9, dr: 2.2, lay: 1 }); fxWord('STAR RELIC!', 2, 6, 1.6, 3);
  },
  goal(e, W, P) {
    fxFlash(.3, '#fff3c0'); fxHit(e.x, e.y, 26, '#ffe27a', .2); for (let i = 0; i < 3; i++) fxAt(i * .1, () => fxRing(e.x, e.y, 8, 90 + i * 50, 8 - i * 2, ['#ffffff', '#ffd23f', '#ff8a3a'][i], .7)); fxShape({ k: 'rays', x: e.x, y: e.y, l: 2, r: 150, col: '#ffd86a', lay: 0, vr: .6 });
    for (let i = 0; i < 7; i++) fxAt(.12 + i * .22, () => { const s = i & 1 ? 1 : -1, x = V.x + V.vw / V.zoom * (s > 0 ? .06 : .94), y = V.y + V.vh / V.zoom * .8; fxB(13, FX_CONF.map(c => fxK('conf', c)), x, y, s > 0 ? -1.05 : Math.PI + 1.05, .35, 190, 420, { l: 1.9, s0: .95, s1: .8, g: 190, dr: 1.5, vr: 7, flip: 1, sway: 10, lay: 2 }); const u = V.x + fxRR(.15, .85) * V.vw / V.zoom, v = V.y + fxRR(.12, .45) * V.vh / V.zoom, c = fxPick(FX_CONF); fxRing(u, v, 3, 34, 3, c, .5, { lay: 0 }); fxB(12, fxK('line', c), u, v, 0, 3.14, 80, 170, { l: .7, s0: 1, dr: 2.4, g: 50, dir: 1, lay: 0 }); fxB(6, fxK('star4', c), u, v, 0, 3.14, 30, 120, { l: .8, s0: .9, dr: 2, lay: 0 }); });
    if (e.h > .9) fxWord('PERFECT!', 2.8, 6, 1.9, 4);
  },
  pipe(e, W, P, th) { fxPuffs(5, e.x, e.y + 7, -1.57, 1.3, 15, 50, e.door ? '#ffe9b0' : fxDust(th), .6); if (e.door) fxB(6, fxK('star4', '#ffe98a'), e.x, e.y, 0, 3.14, 20, 60, { l: .5, s0: .6, dr: 2 }); },
  warped(e, W, P, th) { fxPuffs(5, e.x + 5, e.y + 8, -1.57, 1.3, 15, 50, fxDust(th), .6); },
  warp(e) { fxFlash(.5, '#e0c8ff'); const x = e.x + 5, y = e.y + 8; for (let i = 0; i < 3; i++) fxShape({ k: 'swirl', x, y, l: .7 + i * .1, r: 40 + i * 26, col: ['#ffffff', '#c77dff', '#7df0ff'][i], lay: 1 }); fxB(24, ['#c77dff', '#7df0ff', '#ffffff'].map(c => fxK('star4', c)), x, y, 0, 3.14, 40, 220, { l: .7, s0: 1, dr: 2, lay: 1 }); },
  hop(e, W, P, th) { fxPuffs(3, e.x, e.y, -1.57, 1.5, 12, 40, fxDust(th), .5); },
  screech(e) { for (let i = 0; i < 2; i++) fxAt(i * .08, () => fxRing(e.x, e.y + 5, 5, 17, 1.8, '#ffb0b0', .25, { lay: 1 })); },
  spit(e) { fxB(4, fxK('ember', '#ff7a4a'), e.x, e.y - 3, -1.57, .6, 20, 70, { l: .3, s0: .6, lay: 1 }); },
  snort(e, W, P, th) { fxPuffs(5, e.x, e.y + 8, -1.57, 1.5, 20, 55, '#ffffff', .6, { lay: 1 }); },
  stone(e) { fxPuffs(5, e.x, e.y, 0, 3.14, 15, 45, '#c4c0da', .6); fxRing(e.x, e.y, 16, 8, 2, '#e8e4ff', .16, { lay: 1 }); }, unstone(e) { fxB(5, fxK('smoke', '#6a4a9a'), e.x, e.y, 0, 3.14, 10, 34, { l: .5, s0: .6, s1: 1.3, al: .6 }); },
  rumble(e, W, P, th) { fxShake(.1, e.x, e.y); fxB(5, fxChips(th, `${th.bodyHi}|${th.edge}|${th.topHi}`), e.x, e.y - 28, 1.57, .5, 10, 50, { l: .7, s0: .35, g: 460, vr: 8, j: 12 }); },
  crush(e, W, P, th) { fxShake(.45, e.x, e.y); const c = fxDust(th); for (const d of [0, Math.PI]) fxPuffs(9, e.x + (d ? -13 : 13), e.y - 3, d + (d ? .25 : -.25), .35, 40, 200, c, 1.15); fxRing(e.x, e.y - 1, 12, 52, 5, '#ffffff', .32, { fl: .2 }); fxB(8, fxChips(th, `${th.body}|${th.edge}|${th.top}`), e.x, e.y - 4, -1.57, 1.1, 70, 220, { l: .7, s0: .8, s1: .4, g: 640, vr: 12, j: 10, lay: 1 }); },
  cannon(e) { fxHit(e.x, e.y, 13, '#ffc06a', .12); fxB(7, fxK('smoke', '#8a8494'), e.x, e.y, e.dir > 0 ? 0 : Math.PI, .7, 20, 90, { l: .7, s0: .5, s1: 1.5, dr: 3, al: .75, lay: 1 }); fxB(5, fxK('line', '#ffc06a'), e.x, e.y, e.dir > 0 ? 0 : Math.PI, .5, 90, 200, { l: .22, s0: .9, dir: 1, dr: 3, lay: 1 }); },
  laser(e) { fxB(4, fxK('line', '#ff8a9a'), e.x, e.y, 0, 3.14, 50, 120, { l: .2, s0: .6, dir: 1, lay: 1 }); },
  crackle(e) { fxB(4, fxK('ice', '#c4f2ff'), e.x, e.y, 1.57, .8, 10, 50, { l: .5, s0: .35, g: 380, vr: 8, lay: 1 }); },
  riseStart(e, W) { shake(.7); fxFlash(.22, '#ff6a1e'); fxWord(W.rise && !W.rise.vert && W.L.def.rise && W.L.def.rise.to === W.L.def.rise.from ? 'GO!' : 'HURRY!', 2.5, 3, 1.4, 3); }, wallStart(e) { shake(.7); fxFlash(.22, '#8a3cff'); fxWord('RUN!', 2.8, 4, 1.4, 3); },
  toll(e) { for (let i = 0; i < 3; i++) fxAt(i * .62, () => { shake(.42 - i * .08); fxRing(e.x, e.y, 14, 190 - i * 30, 7 - i, '#ffe2a0', .8, { lay: 1 }); fxRing(e.x, e.y, 8, 110, 4, '#ffffff', .6, { lay: 1 }); }); },
  bossStart(e, W, P) { shake(.45); }, roar(e) { fxShake(.4, e.x, e.y); for (let i = 0; i < 4; i++) fxAt(i * .09, () => fxRing(e.x, e.y, 14, 74 + i * 8, 2.8, i & 1 ? '#ffffff' : '#ffc0a0', .45)); fxB(10, fxK('line', '#ffffff'), e.x, e.y, 0, 3.14, 160, 280, { l: .35, s0: 1.2, dr: 2, dir: 1, al: .7, lay: 1 }); },
  bossHit(e) { hitstop(.12); shake(.35); fxFlash(.2, '#ffffff'); fxHit(e.x, e.y, 32, '#ffd23f', .2); fxRing(e.x, e.y, 8, 66, 7, '#fff3c8', .4, { lay: 1 }); fxRing(e.x, e.y, 4, 40, 4, '#ff9a3c', .34, { lay: 1 }); fxB(9, fxK('star5', '#ffe15a'), e.x, e.y, -1.57, 1.8, 90, 240, { l: .8, s0: 1, g: 330, vr: 10, lay: 1 }); fxB(12, fxK('line', '#ffe9a0'), e.x, e.y, 0, 3.14, 140, 340, { l: .32, s0: 1.4, dr: 3, dir: 1, add: 1, lay: 1 }); },
  bossPhase(e) { shake(.5); fxFlash(.24, '#ff5a3a'); for (let i = 0; i < 3; i++) fxAt(i * .12, () => fxRing(e.x, e.y + 14, 16, 130, 6, ['#ff8a5a', '#ffd0a0', '#ffffff'][i], .6, { lay: 1 })); fxB(16, fxK('ember', '#ff5a2a'), e.x, e.y + 14, 0, 3.14, 60, 220, { l: .8, s0: 1.2, dr: 1.6, g: -40, lay: 1 }); },
  bossDying(e, W) { shake(1); hitstop(.3); fxFlash(.5, '#ffffff'); fxHit(e.x, e.y, 46, '#ffffff', .24); fxRing(e.x, e.y, 10, 170, 9, '#fff3c8', .8, { lay: 1 }); const B0 = bossOf(W), soft = B0 && B0.t === 'bossKing', N = soft ? 5 : V.fx < 2 ? 9 : 15; for (let i = 0; i < N; i++) fxAt(.1 + i * 2 / N, () => { const b = bossOf(W), w = b ? b.w : 40, h = b ? b.h : 34, x = (b ? b.x + w / 2 : e.x) + fxRR(-.6, .6) * w, y = (b ? b.y + h / 2 : e.y) + fxRR(-.6, .6) * h; fxBoom(x, y, soft ? .4 : fxRR(.55, .95)); fxShake(.3 + i * .025, x, y); }); fxShape({ k: 'rays', x: e.x, y: e.y, l: 2.3, r: 150, col: '#ffcf6a', lay: 0, vr: .9, grow: 1 }); },
  bossDead(e) { shake(1); hitstop(.14); fxFlash(.75, '#ffffff'); fxBoom(e.x, e.y, 2.4); for (let i = 0; i < 4; i++) fxAt(i * .1, () => fxRing(e.x, e.y, 10, 240 - i * 34, 13 - i * 2, ['#ffffff', '#ffe27a', '#ff9a3c', '#ff5a3a'][i], .85, { lay: 1 })); fxB(36, FX_CONF.map(c => fxK('star4', c)), e.x, e.y, 0, 3.14, 60, 360, { l: 1.5, s0: 1.2, dr: 1.5, g: 50, lay: 1 }); fxB(24, fxK('ember', '#ffa02e'), e.x, e.y, -1.57, 1.8, 80, 300, { l: 1.6, s0: 1.2, g: 120, dr: 1, lay: 1 }); fxShape({ k: 'rays', x: e.x, y: e.y, l: 2.2, r: 190, col: '#ffe9a0', lay: 0, vr: .5 }); },
};

// ---------------------------------------------------------------- shapes
function fxShapeDraw(g, o, W) {
  const k = o.t / o.l, q = 1 - k; g.globalAlpha = 1;
  if (o.k === 'ring') { const e = 1 - q * q * q, r = o.r0 + (o.r1 - o.r0) * e, w = o.w * q * (o.r1 > 60 ? .7 : .85); if (w < .1) return; const a = Math.min(.9, q * 2.2); g.strokeStyle = o.col; g.beginPath(); g.ellipse(o.x, o.y, r, r * o.fl, o.rot, 0, TAU); g.globalAlpha = a * .28; g.lineWidth = w * 2.6 + 1; g.stroke(); g.globalAlpha = a; g.lineWidth = w; g.stroke(); }
  else if (o.k === 'hit') {                         // comic impact star: pops, then collapses
    const S = spr('fxhit' + o.col, 48, 48, g => { g.translate(24, 24); for (const [m, c] of [[1, mix(o.col, '#5a1408', .62)], [.9, o.col], [.62, '#ffffff']]) { g.beginPath(); for (let i = 0; i < 20; i++) { const a = i * TAU / 20, r = (i & 1 ? 9.5 : i % 4 ? 17 : 23) * m; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = c; g.fill(); } }), z = o.r / 20 * (k < .35 ? .55 + k * 1.6 : 1.11 * (1 - (k - .35) * .9));
    light(o.x, o.y, o.r * 3.4, o.col === '#ffffff' ? '#fff0d0' : o.col, q);
    g.save(); g.translate(o.x, o.y); g.rotate(o.rot + k * .4); g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; g.drawImage(S.cv, -24 * z, -24 * z, 48 * z, 48 * z); g.restore();
  } else if (o.k === 'rays') {
    const S = spr('fxrays' + o.col, 128, 128, g => { g.translate(64, 64); const r = g.createRadialGradient(0, 0, 4, 0, 0, 64); r.addColorStop(0, rgba(o.col, .95)); r.addColorStop(.35, rgba(o.col, .5)); r.addColorStop(1, rgba(o.col, 0)); g.fillStyle = r; for (let i = 0; i < 12; i++) { const a = i * TAU / 12, w = i & 1 ? .07 : .13; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * 64, Math.sin(a - w) * 64); g.lineTo(Math.cos(a + w) * 64, Math.sin(a + w) * 64); g.fill(); } }, .5), z = o.r * (o.grow ? .4 + k * .8 : Math.min(1, .3 + k * 5)), a = Math.min(1, k * 8, q * 2.2); light(o.x, o.y, z * .9, o.col, a * .8);
    g.save(); g.translate(o.x, o.y); g.rotate(o.t * o.vr); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .75; g.drawImage(S.cv, -z, -z, z * 2, z * 2); g.restore();
  } else if (o.k === 'aura') {                      // column of light + rising chevrons under the hero
    const S = spr('fxaura' + o.col, 32, 64, g => { const r = g.createLinearGradient(0, 64, 0, 0); r.addColorStop(0, rgba(o.col, .85)); r.addColorStop(1, rgba(o.col, 0)); g.fillStyle = r; g.beginPath(); g.moveTo(4, 64); g.lineTo(0, 0); g.lineTo(32, 0); g.lineTo(28, 64); g.fill(); }, .5), w = o.r * (k < .2 ? k * 5 : 1), P = W.P; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, q * 1.8) * (themeOf(W).dark > .02 ? .8 : .4); g.drawImage(S.cv, P.x + 5 - w, P.y - 50, w * 2, 66); g.restore();
  } else if (o.k === 'swirl') { g.strokeStyle = o.col; g.lineCap = 'round'; for (let a = 0; a < 3; a++) { g.globalAlpha = Math.min(1, q * 2); g.lineWidth = (o.w || 3.4) * q + .3; g.beginPath(); for (let i = 0; i <= 26; i++) { const u = i / 26, r = o.r * q * u, h = a * TAU / 3 + u * 3.4 + o.t * 14; g[i ? 'lineTo' : 'moveTo'](o.x + Math.cos(h) * r, o.y + Math.sin(h) * r); } g.stroke(); } }
  else if (o.k === 'slash') { g.save(); g.translate(o.x, o.y); g.rotate(o.rot); const L = o.r * (.6 + k), w = 4.6 * q; g.fillStyle = o.col; g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -w, L, 0); g.quadraticCurveTo(0, w, -L, 0); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-L * .8, 0); g.quadraticCurveTo(0, -w * .5, L * .8, 0); g.quadraticCurveTo(0, w * .5, -L * .8, 0); g.fill(); g.restore(); }
  else if (o.k === 'crack') { g.globalAlpha = Math.min(1, q * 2) * .75; g.strokeStyle = o.col; g.lineWidth = 1; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = .35 + i * .6, l = 6 + ((i * 7 + o.rot * 3) % 6), m = Math.min(1, k * 9); g.moveTo(o.x + Math.cos(a) * 2, o.y + 1); g.lineTo(o.x + Math.cos(a) * l * .5 * m + 1, o.y + 1 + Math.sin(a) * l * .45 * m); g.lineTo(o.x + Math.cos(a) * l * 1.3 * m, o.y + 1 + Math.sin(a) * l * .9 * m); } g.stroke(); }
  else if (o.k === 'foe') {                         // flung enemy: real art, squashed flat, then spinning off
    const e = o.e, D = DRAW[e.t]; if (!D) return; const s = o.sq > 0 ? clamp(o.t / o.sq, 0, 1) : 1, f = o.sq > 0 && o.t < o.sq + .05, sx = f ? 1.45 : 1.45 - .45 * clamp((o.t - o.sq) * 5, 0, 1), sy = f ? .32 : .32 + .68 * clamp((o.t - o.sq) * 5, 0, 1);
    e.x = e.px = o.x - e.w / 2; e.y = e.py = o.y - e.h / 2; g.save(); if (o.burn) g.globalAlpha = q; const z = o.burn ? .4 + q * .6 : 1; g.translate(o.x, o.y + (f ? e.h * .34 : 0)); g.rotate(o.rot); if (o.sq > 0) g.scale(sx * z, sy * z); else g.scale(z, z); g.translate(-o.x, -o.y); try { D(g, e, W, e.x, e.y, W.t); } catch (x) { o.t = 9; } g.restore();
  }
}

// banner words sit in a calm band of the screen (upper third, or below the hero when he is up there)
function fxWord(str, s, h, l, pri = 0) { for (const q of fxT) if (q.k === 'w') { if (q.pri > pri && q.t < q.l * .7) return; q.t = q.l; } fxPop(str, 0, 0, s, h, { l, vy: 0, k: 'w', wave: .5 }); fxT[fxT.length - 1].pri = pri; }

// what warm() prepares: [text, heats], [event, extras, only when the stage has this]
const FX_SAY = [['x0123456789!', [0, 1, 2, 3]], ['+0123456789', [6]], ['NICE!', [1]], ['BLAZING!', [3]], ['WILDFIRE!', [4]]];
const FX_WARM = [['jump', { hi: 1 }], ['land', { v: 360 }], ['coin', { n: 1 }], ['box', { item: 'coin' }], ['stomp', {}], ['kill', { how: 'stomp' }], ['wallJump', {}], ['dash', {}], ['poundLand', {}], ['kill', { how: 'dash' }], ['brick', {}], ['coin', { n: 10 }], ['hurt', {}], ['kill', {}], ['spring', { hi: 1 }], ['orb', {}], ['check', {}], ['power', { k: 'berry' }], ['kick', {}], ['clank', {}],
  ['fever', { on: 1 }], ['relic', {}], ['bubble', {}], ['respawn', {}], ['splash', { v: 300 }], ['stroke', {}], ['riseStart', {}, 'rise'], ['wallStart', {}, 'wall'], ['bloom', {}, 'bloom'], ['roar', {}, 'arena'], ['bossHit', {}, 'arena'], ['bossPhase', {}, 'arena'], ['bossDying', {}, 'arena'], ['bossDead', {}, 'arena'], ['goal', { h: .5 }]];
const FX = {
  n: 0, em: {},
  reset() { this.n = fxN = 0; fxO.length = fxT.length = fxM.length = 0; this.em = {}; },
  every(k, dt, per) { const v = (this.em[k] || 0) + dt; if (v < per) { this.em[k] = v; return 0; } this.em[k] = v % per; return 1; },
  event(ev, W) { const f = FX_EV[ev.t]; if (f) f(ev, W, W.P, themeOf(W)); },
  // rehearse every loud moment off stage, so that no sprite has to be painted while it happens
  *warm(W) {
    for (const [s, hs] of FX_SAY) for (const h of hs) for (const c of s) { fxGlyph(c, h); yield; }
    for (const [t, o, c] of W.L.def.power ? [['power', { k: W.L.def.power }], ...FX_WARM] : FX_WARM) {
      if (c && !W.L[c] && !W.L.def[c]) continue; const n = fxN, O = fxO.splice(0), X = fxT.splice(0), M = fxM.splice(0), { hs, trauma, flash, flashC } = V, P = W.P, f = W.fever, ov = P.over, { e, eC } = SKY;
      try { FX_EV[t]({ t, x: V.x + V.vw / V.zoom / 2, y: V.y + V.vh / V.zoom / 2, dir: 1, d: 1, dx: 1, dy: 0, w: 14, h: 14, how: '', ...o }, W, P, themeOf(W)); for (const m of fxM.splice(0)) m.fn();
      if (t === 'fever') W.fever = 1; if (o.k === 'over') P.over = 1; for (let l = 0; l < 3; l++) this.draw(NOG, l); if (W.fever !== f || P.over !== ov) { SKY.e = 1; skyEnergy(NOG, W, 0); } } finally { W.fever = f; P.over = ov; SKY.e = e; SKY.eC = eC;
      fxN = n; fxO.length = fxT.length = fxM.length = 0; fxO.push(...O); fxT.push(...X); fxM.push(...M); Object.assign(V, { hs, trauma, flash, flashC }); } yield;
    }
  },
  // continuous emitters tied to what the hero is doing
  ambient(dt, W) {
    const P = W.P, th = themeOf(W), cx = P.x + 5, fy = P.y + 15, full = V.fx > 1, av = Math.abs(P.vx), play = P.st === 'play';
    if (play && P.ground) {
      if (P.skid > 0 && this.every('sk', dt, .035)) fxPuffs(1, cx - sgn(P.vx) * -4, fy - 1, P.vx > 0 ? -.4 : Math.PI + .4, .4, 20, 70, P.ice ? '#ffffff' : fxDust(th), .7);
      else if (P.crouch && av > 70 && this.every('sl', dt, .045)) fxPuffs(1, cx - sgn(P.vx) * 6, fy - 1, P.vx > 0 ? Math.PI + .5 : -.5, .4, 15, 60, fxDust(th), .6);
      else if (av > 150 && this.every('rn', dt, .1)) fxPuffs(1, cx - sgn(P.vx) * 6, fy - 1, P.vx > 0 ? Math.PI + .5 : -.5, .3, 8, 30, fxDust(th), .5);
    }
    if (play && P.slideT > .03 && P.wall) { const x = P.wall > 0 ? P.x + 10 : P.x; if (this.every('ws', dt, .05)) fxB(1, fxK('line', onIceWall(W, P) ? '#c8f4ff' : '#ffc45a'), x, fy - 5, -1.57 - P.wall * .55, .5, 60, 150, { l: .26, s0: .65, dir: 1, g: 260, lay: 1 }); if (this.every('wd', dt, .07)) fxPuffs(1, x - P.wall, fy - 8, -1.57 - P.wall * .5, .3, 10, 34, fxDust(th), .5); }
    if (play && P.swim && this.every('sw', dt, av > 60 || Math.abs(P.vy) > 90 ? .16 : .7)) fxB(1, fxK('bub', '#a8ecff'), cx + P.face * 7, P.y + 1, -1.57, .5, 6, 24, { l: 1.1, s0: .38, s1: .3, g: -50, sway: 9, lay: 1 });
    if (P.st !== 'dead' && P.st !== 'pipe' && this.every('tl', dt, W.fever > 0 ? .07 : full ? .2 : .5)) fxB(1, fxK('ember', HR.fl.b), HR.tip.x, HR.tip.y, -1.57, .7, 10, 34, { l: .7, s0: .36, s1: .1, g: -26, sway: 8, lay: 0, bx: P.vx * .15 });
    if (play && P.hp <= 1 && !P.pow && P.over <= 0 && this.every('sm', dt, .3)) fxB(1, fxK('smoke', '#5a5464'), HR.tip.x, HR.tip.y - 3, -1.57, .3, 8, 20, { l: .8, s0: .25, s1: .75, al: .55 });
    if (P.over > 0 && this.every('ov', dt, .045)) fxB(1, FX_CONF.map(c => fxK('star4', c)), cx, fy - 7, 0, 3.14, 10, 50, { l: .5, s0: .7, dr: 2, j: 8, lay: 1 });
    if (P.glide && this.every('gl', dt, .09)) fxP(fxK('line', '#a8ffd8'), cx + (fxR() < .5 ? -13 : 13), P.y + 3, { vx: P.vx * .3, vy: -70, l: .35, s0: .6, dir: 1, al: .8 });
    if (W.fever > 0) { const w = V.vw / V.zoom, h = V.vh / V.zoom; if (this.every('fe', dt, full ? .035 : .1)) { const s = fxR() < .5 ? 0 : 1; fxP(fxK('ember', fxPick(['#ff7a1e', '#ffb02e', '#ff4a1e'])), V.x + (s ? w - fxR() * fxR() * 60 : fxR() * fxR() * 60), V.y + h * fxRR(.35, 1.02), { vx: P.vx * .8 + fxRR(-12, 12), vy: fxRR(-110, -40), l: fxRR(.6, 1.1), s0: fxRR(.5, 1.05), sway: 12, lay: 2 }); } }
  },
  update(dt, W) {
    if (dt <= 0) return;
    for (let i = fxM.length - 1; i >= 0; i--) { const m = fxM[i]; if ((m.t -= dt) <= 0) { fxM.splice(i, 1); m.fn(); } }
    this.ambient(dt, W);
    for (let i = 0; i < fxN; i++) { const p = fxA[i]; p.t += dt; if (p.t >= p.l) { fxA[i] = fxA[--fxN]; fxA[fxN] = p; i--; continue; } if (p.dr) { const k = Math.max(0, 1 - p.dr * dt); p.vx *= k; p.vy *= k; } p.vy += p.g * dt; p.x += (p.vx + (p.sway ? Math.sin(p.t * 6 + p.l * 40) * p.sway : 0)) * dt; p.y += p.vy * dt; p.r += p.vr * dt; }
    for (let i = fxO.length - 1; i >= 0; i--) { const o = fxO[i]; o.t += dt; if (o.t >= o.l) { fxO.splice(i, 1); continue; } if (o.k === 'foe' && o.t > o.sq) { o.vy += 780 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt; } }
    for (let i = fxT.length - 1; i >= 0; i--) { const o = fxT[i]; o.t += dt; if (o.t >= o.l) { fxT.splice(i, 1); continue; } const k = Math.max(0, 1 - dt * 2.2); o.vx *= k; o.vy *= k; o.x += o.vx * dt; o.y += o.vy * dt; }
    this.n = fxN;
  },
  draw(g, layer) {
    const W = Game.W, x0 = V.x - 20, x1 = V.x + V.vw / V.zoom + 20, y0 = V.y - 20, y1 = V.y + V.vh / V.zoom + 20, Z = V.s * V.zoom, ox = -V.x * Z, oy = -V.y * Z, sq = g.imageSmoothingQuality; g.imageSmoothingQuality = 'low';   // specks need no mipmaps: 10-35% cheaper in software raster
    for (const o of fxO) if (o.lay === layer) fxShapeDraw(g, o, W);
    for (let pass = 0; pass < 2; pass++) {
      let any = 0; for (let i = 0; i < fxN; i++) {
        const p = fxA[i]; if (p.lay !== layer || p.add !== pass || p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue; if (!any) { any = 1; g.globalCompositeOperation = pass ? 'lighter' : 'source-over'; }
        const k = p.t / p.l, s = p.s0 + (p.s1 - p.s0) * k * k, S = fxSprite(p.key); if (s <= .02) continue; g.globalAlpha = p.al * Math.min(1, (1 - k) * (p.s1 > p.s0 ? 1.2 : 3.5));
        let sx = s * Z; const sy = s * Z; if (p.flip) sx *= Math.cos(p.t * p.flip * 1.6) || .05; let r = p.r; if (p.dir) r = Math.atan2(p.vy, p.vx);
        if (r) { const c = Math.cos(r), n = Math.sin(r); g.setTransform(c * sx, n * sx, -n * sy, c * sy, p.x * Z + ox, p.y * Z + oy); } else g.setTransform(sx, 0, 0, sy, p.x * Z + ox, p.y * Z + oy);
        g.drawImage(S.cv, -S.w / 2, -S.h / 2, S.w, S.h);
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingQuality = sq; worldXf(g); if (layer !== 2) return;
    // fever: the screen edges smoulder
    if (W && W.fever > 0) { const S = spr('fxedge', 46, 32, g => { const r = g.createLinearGradient(0, 0, 46, 0); r.addColorStop(0, 'rgba(255,96,20,.85)'); r.addColorStop(.35, 'rgba(255,120,30,.32)'); r.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 46, 32); }, .3), w = V.vw / V.zoom, h = V.vh / V.zoom, a = Math.min(1, W.fever * 1.2) * (.24 + Math.sin(V.t * 8) * .06); g.globalCompositeOperation = themeOf(W).dark > .02 ? 'lighter' : 'source-over'; g.globalAlpha = a; g.drawImage(S.cv, V.x, V.y, 46, h); g.save(); g.translate(V.x + w, V.y); g.scale(-1, 1); g.drawImage(S.cv, 0, 0, 46, h); g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    for (const o of fxT) { const k = o.t / o.l, z = o.s * (o.t < .1 ? .4 + o.t * 9 : o.t < .2 ? 1.3 - (o.t - .1) * 3 : 1); g.globalAlpha = k > .75 ? (1 - k) * 4 : 1; const hw = fxW(o.str) * o.s / 2 + 6, P = W && W.P, ban = o.k === 'w'; if (ban && o.x === 0 && P) { o.x = P.x + 5 - V.x; o.y = P.y - V.y > V.vh / V.zoom * .5 ? .25 : .78; } const gap = ban && V.touch && o.y > .5 ? V.vw / V.zoom * .2 : 0; if (ban) { fxText(g, o.str, clamp(V.x + lerp(o.x, V.vw / V.zoom / 2, .5), V.x + hw + gap, V.x + V.vw / V.zoom - hw - gap), V.y + V.vh / V.zoom * o.y - k * 5, z, o.h, o.wave); continue; } const x = clamp(o.x, V.x + hw, V.x + V.vw / V.zoom - hw), y = Math.max(o.y, V.y + 30); fxText(g, o.str, x, y, z, o.h, o.wave); } g.globalAlpha = 1;
  },
};
