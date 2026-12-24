// ============================================================================
// gfx/foes_ink.js : the folk of the INKWELL LIBRARY (theme ink)
//   blot      a cheeky drop of ink · split in two it is two one-eyed halves
//   quill     a hot-tempered feather pen · stuck in a wall it is a plank
//   bookworm  a spectacled worm with a body of folded paper
//   paperbat  an origami bat: sharp below, a step on top
// Washed-out ink, shut eyes and stars = harmless right now. Wet cobalt ink, teeth and red = not.
// ============================================================================
FOEC.ink = { p: ['#c2f2ff', '#3ea6d6', '#15466c'], q: ['#ffeeb4', '#eeae3c', '#8a5416'], r: ['#ffc6d4', '#e2557e', '#7c1c46'] };
// every old friend wears a hat folded from a newspaper here
foeWear.ink = (g, ed) => {
  objP(g, -6.6, .6, 0, -7.4, 6.6, .6); objInk(g, objG(g, -5, -6, 5, 1, '#ffffff', '#f1e4c4', '#c9b184'), ed, 1.8); objP(g, .2, -7, 6, .4, 1.6, .4); objF(g, 'rgba(120,90,50,.28)');
  g.lineCap = 'round'; for (const [a, b, y] of [[-3, .6, -2.6], [-2, .6, -4.2]]) objL(g, a, y, b, y, 'rgba(50,60,140,.6)', .6); objP(g, -7, 1.6, -6, -1, 6, -1, 7, 1.6); objInk(g, '#fff6de', ed, 1.6); objL(g, -4.4, .3, 4.4, .3, '#e2483a', .8);
};
const IKF_E = '#08082a', IKF_WET = ['#b4c2ff', '#4559f0', '#191b74'], IKF_DRY = ['#dde4ff', '#8c9cf6', '#4a50ac'], IKF_PE = '#33200f', IKF_P = ['#fffdf2', '#f3e6c4', '#c8ae7c'];
const ikfGr = {};                                    // gradients live in creature space, so one of each is enough
const ikfLin = (g, k, x0, y0, x1, y1, c) => ikfGr[k] || (ikfGr[k] = objG(g, x0, y0, x1, y1, ...c));
const ikfPre = (e, W, x, y, d) => { objTK(W); foeKO = e.dead || e.ko ? 1 : 0; foeW = W; foeLook(W, x + e.w / 2, y + e.h * .4, d); };
const ikfPost = (g, e, x, y, c) => { if (e.fz > 0) foeIce(g, e, x, y); if (!objLite) light(x + e.w / 2, y + e.h / 2, 32 + e.w, c, .56); };
const ikfUp = type => { const f = DRAW[type]; DRAW[type] = (g, e, W, x, y, t) => { if (!e.up) return f(g, e, W, x, y, t); g.save(); g.translate(0, 2 * y + e.h); g.scale(1, -1); f(g, e, W, x, y, t); g.restore(); }; };   // strolling on a ceiling
const ikfStars = (g, x, y, r, t, n = 3) => { for (let i = 0; i < n; i++) { const a = t * 5 + i * TAU / n, s = 1.5 + Math.sin(a) * .4; objP(g, x + Math.cos(a) * r, y + Math.sin(a) * r * .3 - s, x + Math.cos(a) * r + s * .8, y + Math.sin(a) * r * .3, x + Math.cos(a) * r, y + Math.sin(a) * r * .3 + s, x + Math.cos(a) * r - s * .8, y + Math.sin(a) * r * .3); objInk(g, '#ffe27a', '#5a3208', 1); } };
const ikfDizzy = (g, x, y, r, t, c) => { objC(g, x, y, r); objInk(g, '#ffffff', c, 1.3); g.beginPath(); for (let i = 0; i < 14; i++) { const q = i * .8 + t * 8; g.lineTo(x + Math.cos(q) * r * i / 16, y + Math.sin(q) * r * i / 16); } objS(g, c, .8); };

// ---------------------------------------------------------------- BLOT
// a drop standing on 0,0: l/r reach behind and ahead, h height, the tip (tx, ty) trails like a quiff
function ikfDrop(g, l, r, h, tx, ty, C, key, ed) {
  g.beginPath(); g.moveTo(-l, -1.4); g.bezierCurveTo(-l * 1.04, -h * .46, -l * .74, -h * .76, tx - h * .1, -h * .9); g.quadraticCurveTo(tx + .2, -h * .98, tx, -ty); g.quadraticCurveTo(tx + h * .2, -h * .98, tx + h * .34, -h * .86); g.bezierCurveTo(r * .8, -h * .7, r * 1.06, -h * .4, r, -1.4);
  g.quadraticCurveTo(r + .8, .5, r - 1.8, .5); g.quadraticCurveTo(r * .55, -.7, r * .2, .4); g.quadraticCurveTo(-l * .25, -.6, -l * .5, .5); g.lineTo(-l + 1.4, .5); g.quadraticCurveTo(-l - .9, .5, -l, -1.4); g.closePath(); objInk(g, ikfLin(g, key, 0, -14, 3, 0, C), ed, 2.2);
  g.lineCap = 'round'; g.beginPath(); g.moveTo(-l * .76, -h * .34); g.quadraticCurveTo(-l * .74, -h * .66, -l * .38, -h * .78); objS(g, 'rgba(255,255,255,.85)', h * .1); objC(g, -l * .72, -h * .18, h * .05); objF(g, 'rgba(255,255,255,.8)'); g.beginPath(); g.moveTo(r * .86, -h * .16); g.quadraticCurveTo(r * .88, -h * .36, r * .7, -h * .5); objS(g, 'rgba(150,176,255,.75)', .9);
}
const ikfGrin = (g, x, y, w, open) => { g.beginPath(); g.moveTo(x - w, y - .5); g.quadraticCurveTo(x, y + 2.4 + open, x + w, y - .9); g.quadraticCurveTo(x, y + .5, x - w, y - .5); g.closePath(); objF(g, '#fbfcff'); objS(g, IKF_E, .8); objL(g, x - .1, y + .3, x - .1, y + 1.7 + open * .6, IKF_E, .6); };
foeReg('blot', (g, e, t, K, C, ed, id, wx) => {
  const st = e.st | 0, tm = Math.max(0, e.tm || 0), sm = e.sm || e.w < 12, o = foeBlink(t, id), kc = foeKO ? '#eef1ff' : IKF_E; if (e.up) foeLY = -foeLY; ed = IKF_E;
  if (foeKO) { ikfDrop(g, sm ? 5.4 : 8.4, sm ? 5.4 : 8.4, sm ? 8 : 12, -1.4, sm ? 11 : 16, IKF_WET, 'ikfW', ed); if (sm) foeEye(g, .8, -4.6, 2.6, 1, kc); else { foeEye(g, 4, -6.8, 2, 1, kc); foeEye(g, -1.2, -7, 2.6, 1, kc); } return; }
  // wet footprints: they stay where they were made
  if (e.gr && (st === 0 || st === 3 || st === 4)) for (let i = 0; i < 4; i++) { const q = (((wx + id * 3) % 7) + 7) % 7, X = -(sm ? 6 : 10) - i * 7 - q, a = 1 - (i + q / 7) / 4; g.globalAlpha = .55 * a; objE(g, X, .5, (sm ? 1.7 : 2.8) * (.5 + a * .5), .8); objF(g, '#2a34b0'); } g.globalAlpha = 1;
  if (!sm && st === 5) {                               // flowing together: two lumps, two eyes, one wobble
    const k = clamp(tm / .45, 0, 1), q = k * k * (3 - 2 * k), dx = 6.4 * (1 - q), h = 7.4 + q * 5 + Math.sin(k * 16) * (1 - k) * 1.6, w = 6 + q * 2.6, hot = k > .62 && Math.sin(t * 60) > 0, c = hot ? IKF_WET : IKF_DRY;
    g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * dx + w, -h * .46); g.ellipse(s * dx, -h * .46, w, h * .5, 0, 0, TAU); } g.rect(-dx, -h * .8, dx * 2, h * .8); objS(g, ed, 2.4); objF(g, ikfLin(g, hot ? 'ikfW' : 'ikfDr', 0, -14, 3, 0, c)); for (const s of [-1, 1]) { objE(g, s * dx - 2, -h * .76, 2.2, .9, -.4); objF(g, 'rgba(255,255,255,.8)'); }
    for (const s of [-1, 1]) foeEye(g, s * (dx + 2.4) + 1.4, -h * .55, 2.4, .9, ed); for (let i = 0; i < 5; i++) { const a = -2.6 + i * .52, r = 8 + k * 9; g.globalAlpha = 1 - k; objC(g, Math.cos(a) * r, -4 + Math.sin(a) * r, 1.1); objF(g, '#aab8ff'); } g.globalAlpha = 1; return;
  }
  if (sm && st === 1) {                                // flung: spins, eye squeezed shut
    g.translate(0, -4.6); g.save(); g.rotate(t * 15 + id); g.beginPath(); g.moveTo(-9.4, 0); g.quadraticCurveTo(-5, -4.8, 0, -4.8); g.arc(0, 0, 4.8, -Math.PI / 2, Math.PI / 2); g.quadraticCurveTo(-5, 4.8, -9.4, 0); g.closePath(); objInk(g, ikfLin(g, 'ikfDrS', 0, -5, 2, 5, IKF_DRY), ed, 2.1); objE(g, -1, -2.6, 2, .8, -.3); objF(g, 'rgba(255,255,255,.85)'); g.lineCap = 'round'; g.beginPath(); g.moveTo(-.2, -1.6); g.lineTo(2.4, 0); g.lineTo(-.2, 1.6); g.lineJoin = 'round'; objS(g, ed, 1.2); g.restore();
    for (let i = 0; i < 3; i++) { const a = t * 11 + i * 2.1; objC(g, Math.cos(a) * 8, Math.sin(a) * 7, 1.2); objF(g, '#8c9cf6'); } return;
  }
  if (sm && st === 2) {                                // dazed: a flat puddle with one dizzy eye
    const k = clamp(tm / .5, 0, 1), h = 5 + Math.sin(k * 13) * (1 - k) * 2.4 + k * 1.2; ikfDrop(g, 7.6 - k, 7.6 - k, h, .4, h + 1.4, IKF_DRY, 'ikfDrF', ed); ikfDizzy(g, .4, -h * .62, 2.5, t, ed); ikfStars(g, .4, -h - 5.4, 6, t + id); return;
  }
  const a = wx / (sm ? 8 : 13) * TAU + id, s = .5 - .5 * Math.cos(a), born = st === 0 && tm < .3 && !sm ? Math.sin(tm / .3 * Math.PI) * .16 : 0, run = st === 3 ? 1 : 0;
  if (sm) {                                            // a half: one eye, two tiny feet
    const b = Math.abs(Math.sin(a)) * (run ? 1.8 : .9), R = 5 + run * 1.8, h = 8.6 - run * 1.2; if (run) { const o = foeW.ents.find(q => q.id === e.tw && !q.dead); if (o) { const D = Math.abs(o.x - e.x), k = clamp(1 - D / 74, 0, 1); if (k > 0 && e.id < o.id) { const X = D; g.globalAlpha = k * .9; g.lineCap = 'round'; g.setLineDash([.1, 4]); g.lineDashOffset = -t * 22; g.beginPath(); g.moveTo(4, -4); g.quadraticCurveTo(X / 2, -10 - k * 5, X - 4, -4); objS(g, '#c6d0ff', 2); g.setLineDash([]); g.globalAlpha = 1; } } }
    for (const q of [0, Math.PI]) { const l = Math.sin(a + q); objE(g, l * 2.6 + .4, -.7 - Math.max(0, Math.cos(a + q)) * 1.7, 2.1, 1.3); objInk(g, '#2a34b0', ed, 1.6); }
    g.translate(0, -1.2 - b); if (run) { g.beginPath(); g.moveTo(-3, -1); g.quadraticCurveTo(-8, -1.6, -11 - s * 2, -5 - b); g.quadraticCurveTo(-7, -6.4, -2, -7.4); g.closePath(); objInk(g, '#4559f0', ed, 2); } ikfDrop(g, 5.4 + run * .6, R, h, -1.6 - run * .8 - s, h + 2 - run * .4, IKF_WET, 'ikfW', ed); foeEye(g, 1.6 + run * 1.4, -h * .56, 2.9, run ? 1 : o, ed); if (!run) { foeBrow(g, 1.8, -h * .56 - 3.5, 2.6, .7, ed, 1.4); ikfGrin(g, 2, -1.7, 1.9, 0); } else { objE(g, 4.2, -h * .16, 1, .8); objF(g, '#0c0c3a'); } return;
  }
  const l = 8.6 + (1 - s) * 1.2, r = 8 + s * 2.4, h = 12.4 - s * 1.5 + born * 14, q = Math.sin(a - .9) * 1.6;
  objE(g, r - .4 + s * 1.4, -.9, 3.2, 1.6); objInk(g, '#2a34b0', ed, 1.8); g.scale(1 - born * .5, 1); ikfDrop(g, l, r, h, -2.4 - s * 2.2 + q * .4, h + 3.4 + q * .5, IKF_WET, 'ikfW', ed);
  const ex = s * 1.1; foeEye(g, 5 + ex, -h * .57, 2.1, o, ed); foeEye(g, -.4 + ex, -h * .59, 3, o, ed); foeBrow(g, 5.3 + ex, -h * .57 - 2.9, 1.8, -.5, ed, 1.4); foeBrow(g, -.6 + ex, -h * .59 - 3.8, 2.7, .7, ed, 1.5); ikfGrin(g, 2.7 + ex, -h * .25, 2.9, s * .8);
}, 1);
ikfUp('blot');

// ---------------------------------------------------------------- QUILL
// pen space: nib towards +x, the hand would hold it at 0,0
const IKF_Q = ['#ffd2c0', '#ee3f42', '#86123a'], IKF_GO = ['#fff4c0', '#ffc83c', '#a8641a'];
const ikfVane = () => spr('ikfVane', 34, 24, g => {     // the plume; pivot (31,13)
  g.translate(31, 13); g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(1, -.6); g.bezierCurveTo(-3, -6.4, -10, -9.6, -17, -10); g.lineTo(-16.4, -7.8); g.quadraticCurveTo(-22, -9.6, -27.4, -8); g.quadraticCurveTo(-26.6, -4.4, -23.4, -2.4); g.lineTo(-24.4, -.8); g.quadraticCurveTo(-18, 3.4, -13, 3.8); g.lineTo(-13.4, 5.6); g.quadraticCurveTo(-6, 5.6, 1, 1.6); g.closePath();
  objInk(g, objG(g, -26, -8, 0, 3, '#fff0dc', IKF_Q[0], IKF_Q[1], IKF_Q[1], IKF_Q[2]), IKF_E, 2.2); g.save(); g.clip(); for (let i = 0; i < 9; i++) { const X = -3 - i * 2.8, Y = -.4 - i * .72; objL(g, X, Y, X - 5.4, Y - 5.4, 'rgba(110,10,50,.35)', .7); objL(g, X, Y, X - 5.8, Y + 4.4, 'rgba(110,10,50,.45)', .7); } g.beginPath(); g.moveTo(-2, -5); g.quadraticCurveTo(-10, -9.4, -25, -8); objS(g, 'rgba(255,255,255,.6)', 1.4); g.restore(); g.beginPath(); g.moveTo(1, .4); g.quadraticCurveTo(-12, -1.6, -24, -6); objS(g, '#fff8e8', 1.3);
});
const ikfHead = () => spr('ikfHead', 30, 18, g => {       // barrel, gold collar, split nib. centre 11,9
  g.translate(11, 9); g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(5, -3.6); g.quadraticCurveTo(9.6, -4, 11.4, -2.2); g.quadraticCurveTo(14, -.8, 17, 0); g.quadraticCurveTo(14, .8, 11.4, 2.2); g.quadraticCurveTo(9.6, 4, 5, 3.6); g.closePath(); objInk(g, objG(g, 0, -4, 0, 4, ...IKF_GO), IKF_E, 2); objL(g, 10.4, 0, 16.4, 0, IKF_E, .7); objC(g, 9.8, 0, .9); objF(g, IKF_E); objL(g, 6, -2.4, 10.6, -1.7, '#ffffff', .8);
  objR(g, -8.4, -5.4, 14.6, 10.8, 5); objInk(g, objG(g, 0, -5, 0, 5, '#6a78e8', '#2c2f94', '#14144c'), IKF_E, 2.2); objR(g, 3.6, -5, 3, 10, 1.2); objInk(g, objG(g, 0, -5, 0, 5, ...IKF_GO), IKF_E, 1.4); objE(g, -3.4, -3.6, 3.4, .9); objF(g, 'rgba(255,255,255,.55)');
});
const ikfPlank = () => spr('ikfPlank', 36, 18, g => {     // stiff as a board: flat on top. (4,5) = left end of the top edge, 24 wide, nib to the right
  g.translate(4, 5); g.lineJoin = g.lineCap = 'round'; objP(g, 18, .6, 23, 1.6, 28, 3.6, 23, 5.6, 18, 6.6); objInk(g, objG(g, 0, 0, 0, 7, ...IKF_GO), IKF_E, 2); g.beginPath(); g.moveTo(-1.6, 0); g.lineTo(16, 0); g.lineTo(16, 7); g.lineTo(9, 8.4); g.lineTo(9.4, 7); g.lineTo(4, 8.6); g.lineTo(4.4, 7); g.lineTo(-1.8, 8.2); g.quadraticCurveTo(-3.4, 4, -1.6, 0); g.closePath(); objInk(g, objG(g, 0, 0, 0, 8.6, '#ffe0cc', IKF_Q[1], IKF_Q[2]), IKF_E, 2.2);
  for (let i = 0; i < 6; i++) objL(g, 13 - i * 2.6, 3.6, 10.6 - i * 2.6, 7, 'rgba(90,8,44,.5)', .7); objL(g, -1.4, 3.4, 16, 3.4, '#fff4e0', 1.1); objR(g, 11, -.4, 10.4, 8, 3.4); objInk(g, objG(g, 0, 0, 0, 8, '#6a78e8', '#2c2f94', '#14144c'), IKF_E, 2); objR(g, 19, 0, 2.6, 7.4, 1); objInk(g, IKF_GO[1], IKF_E, 1.2); g.lineCap = 'butt'; objL(g, -1.6, .2, 20.6, .2, '#c8fbff', 1.7);
});
const ikfQS = new Map(); let ikfQW = null;             // where a fixed quill's line will end, worked out once
// a stuck nib is out of sight: clip at the face of the block it is in
const ikfFace = (W, px, py, ux, uy) => { const h = Math.abs(ux) > Math.abs(uy), s = (h ? ux : uy) < 0 ? -1 : 1, v = Math.round(((h ? px : py) + s * 4) / T) * T; return sol(W, Math.floor((h ? v + s * 4 : px) / T), Math.floor((h ? py : v + s * 4) / T)) ? v : null; };
function ikfSight(W, e) { if (ikfQW !== W || ikfQS.size > 40) { ikfQW = W; ikfQS.clear(); } let q = ikfQS.get(e.id); if (!q) { const l = Math.hypot(e.dx || 0, e.dy || 0) || 1, k = { x: e.bx - 7, y: e.by - 6, w: 14, h: 12, len: e.len }; inkAim(W, k, (e.dx || 0) / l, (e.dy || 0) / l); q = { x: k.tx, y: k.ty, fl: ikfWillFit(W, k) }; ikfQS.set(e.id, q); } return q; }
const ikfWillFit = (W, e) => e.wl && Math.abs(e.ux) > .8 && !inkPt(W, e.tx + (e.ux < 0 ? -9 : 9), e.ty, 2) ? 1 : 0;
// the line it wrote. k 0..1 how much is on the page; the end shows what it will be there: a plank (cyan) or a peg
function ikfLine(g, x0, y0, x1, y1, k, a, t, fl, dir, hot) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, n = Math.floor(l / 7), ux = dx / l, uy = dy / l, A = g.globalAlpha; g.globalAlpha = A * a;
  for (const [c, w] of [['#fff6dc', 1.4], [hot ? '#d81e2c' : '#2c2f94', 0]]) { g.beginPath(); for (let i = 2; i <= n * k; i++) { const p = Math.max(0, 1 - Math.abs(((t * 26 + 400) % (n + 8)) - i) / 3), r = 1.25 + p * (hot ? .9 : .4) + w, X = x0 + ux * i * 7, Y = y0 + uy * i * 7; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); } objF(g, c); }
  if (k > .96) { if (fl) { const X = dir > 0 ? x1 - 17 : x1 - 7, y = y1 - 3; g.setLineDash([3.4, 2.6]); g.lineDashOffset = -t * 10; objR(g, X, y, 24, 7, 2); objS(g, 'rgba(6,30,60,.7)', 3); objS(g, '#7df2ff', 1.5); g.setLineDash([]); } else { g.lineCap = 'round'; const q = 3.2 + Math.sin(t * 12) * .5; for (const [c, w] of [['#fff6dc', 3.6], [hot ? '#d81e2c' : '#2c2f94', 1.7]]) { g.beginPath(); g.moveTo(x1 - q, y1 - q); g.lineTo(x1 + q, y1 + q); g.moveTo(x1 + q, y1 - q); g.lineTo(x1 - q, y1 + q); objS(g, c, w); } } }
  g.globalAlpha = A;
}
DRAW.quill = (g, e, W, x, y, t0) => {
  const st = foeKO = e.dead ? 9 : e.st | 0, id = e.id || 0, fz = e.fz > 0, t = fz ? 7.3 + id : t0, tm = Math.max(0, e.tm || 0), w = e.w, h = e.h, cx = x + w / 2, cy = y + h / 2, fix = e.dx || e.dy, d = (st === 1 || st === 2 ? e.ux : st === 5 ? e.vx || e.dir : e.dir) < 0 ? -1 : 1; ikfPre(e, W, x, y, d); if (g === NOG) { ikfPlank(); ikfVane(); }
  if (!foeKO && !fz) {
    if (st === 0 && fix && e.bx) { const q = ikfSight(W, e), k = clamp(tm / (e.per || 1.6), 0, 1); ikfLine(g, e.bx, e.by, q.x, q.y, 1, .2 + k * .16, 0, q.fl, e.dir, 0); }
    if (st === 1) ikfLine(g, e.bx, e.by, e.tx, e.ty, clamp(tm / .5, 0, 1), 1, t, ikfWillFit(W, e), d, 1);
    if (st === 2) { ikfLine(g, cx, cy, e.tx, e.ty, 1, 1, t, ikfWillFit(W, e), d, 1); g.lineCap = 'round'; for (const [c, q] of [['rgba(255,246,220,.75)', 4.4], ['#2c2f94', 1.8]]) objL(g, e.bx, e.by, cx - e.ux * 12, cy - e.uy * 12, c, q); }
  }
  if ((st === 3 || st === 4) && e.fl) {                // the plank
    const q = st === 3 ? tm < .3 ? Math.sin(tm * 60) * (1 - tm / .3) * 1.6 : 0 : Math.sin(t * 52) * .9, P = W.P, on = P && P.ride === id ? .9 : 0, tip = d > 0 ? x + w : x; const F = ikfFace(W, e.tx, e.ty, d, 0); g.save(); if (F !== null) { g.beginPath(); g.rect(d > 0 ? F - 60 : F - 1.4, y - 30, 61.4, 70); g.clip(); } g.translate(tip, y + 3.5); g.rotate(q * .06 + on * .035 * d); g.scale(d, 1); put(g, ikfPlank(), -28, -8.5); const o = st === 4 ? 1 : .1; foeEye(g, -9.4, 1, 1.9, o, IKF_E); foeEye(g, -5.6, 1, 1.6, o, IKF_E); if (st === 3) { g.lineCap = 'round'; objL(g, -9, 3.4, -6.6, 3.2, '#e8ecff', .8); } g.restore(); if (F !== null) { g.lineCap = 'round'; for (const [a, b] of [[-5, 4], [-1, 6], [6, 5], [10, 3]]) objL(g, F, y + a * .9 + .6, F + d * b * .8, y + a * 1.5, 'rgba(30,14,6,.75)', 1); }
    if (st === 3 && tm < .4) for (let i = 0; i < 4; i++) { const k = tm / .4, a = 2.2 + i * .65; g.globalAlpha = 1 - k; objC(g, tip - d * 2 + Math.cos(a) * d * (4 + k * 14), y + 3 - Math.sin(a) * (4 + k * 12), 1.3); objF(g, '#e8d2a0'); } g.globalAlpha = 1; if (st === 4) for (let i = 0; i < 3; i++) { const k = (t * 3 + i / 3) % 1; g.globalAlpha = 1 - k; objC(g, tip - d * (2 + k * 4), y + 5 + k * 12, 1.1); objF(g, '#d8bc84'); } g.globalAlpha = 1; ikfPost(g, e, x, y, IKF_Q[2]); return;
  }
  // free or upright: a = pen angle in mirrored space
  let a = .62 + Math.sin(t * 2.4 + id) * .1, sw = Math.sin(t * 5 + id) * .22, sx = 1, sy = 1, px = cx, py = cy; const ta = Math.atan2(e.uy || 0, Math.abs(e.ux || 1));
  if (st === 1) { const k = clamp(tm / .22, 0, 1), T1 = e.tell || .8, p = clamp((tm - .3) / Math.max(.1, T1 - .3), 0, 1); a = lerp(a, ta, k); sw = lerp(sw, 0, k) + Math.sin(t * 60) * .05 * p; sx = 1 - p * .12; sy = 1 + p * .14; if (tm < .5) { px += Math.sin(t * 40) * 1.1; py += Math.cos(t * 34) * 1.1; } }
  else if (st === 2) { a = ta; sw = Math.sin(t * 40) * .05; sx = 1.16; sy = .8; }
  else if (st === 3 || st === 4) { const v = Math.abs(e.uy) < .35 ? 1 : sgn(e.uy); a = lerp(ta, v * Math.PI / 2, .55); if (Math.abs(e.uy) < .35) a = 1.35; px = e.tx + Math.cos(a) * d * -9; py = (v > 0 ? y + h : y) - Math.sin(a) * 11.4; const q = st === 3 ? tm < .4 ? Math.sin(tm * 55) * (1 - tm / .4) : 0 : Math.sin(t * 50); sw = q * .3 + .1; a += q * .06; }
  else if (st === 5) { a = 1.15 + Math.sin(t * 3) * .3; sw = Math.sin(t * 7) * .3; } else if (st === 9) { a = .3; sw = .5; }
  const up = st === 3 || st === 4, F = up ? ikfFace(W, e.tx, e.ty, 0, Math.abs(e.uy) < .35 ? 1 : e.uy) : null; g.save(); if (F !== null) { g.beginPath(); g.rect(px - 50, e.uy < -.35 ? F - 1.4 : F - 60, 100, 61.4); g.clip(); } g.translate(px, py); g.scale(d, 1); g.rotate(a); g.scale(sx, sy); g.save(); g.translate(-6, 0); g.rotate(sw - (st === 2 ? 0 : .12)); put(g, ikfVane(), -31 * .84, -13 * .84, .84, (st === 2 ? .7 : .84) * (1 + Math.sin(t * 9 + id) * (st === 2 ? .02 : .06))); g.restore(); put(g, ikfHead(), -11 * .92, -9 * .92, .92);
  if (st < 3) { const k = st === 1 ? clamp(tm / .5, 0, 1) : st === 2 ? 1 : 0; objC(g, 15.4, .3, 1.3 + k * .5); objF(g, k ? '#ff4a2a' : '#4559f0'); if (k) objHalo(g, 14, 0, 9 + k * 4, '#ff5a2a', .55 * k); }
  // face: along the barrel when it is armed, upright when it is stuck or drifting
  const shut = st === 3, mad = st === 1 || st === 2; if (up || st === 5) { g.translate(-3, 0); g.rotate(-a); foeEye(g, -1.9, 0, 2.3, shut ? .1 : 1, shut ? '#eef1ff' : IKF_E); foeEye(g, 2.4, 0, 1.9, shut ? .1 : 1, shut ? '#eef1ff' : IKF_E); g.lineCap = 'round'; g.beginPath(); if (shut) g.arc(.6, 5, 1.3, Math.PI + .3, -.3); else g.arc(.6, 4, 1.2, 0, TAU); objS(g, '#eef1ff', .9); } else { g.rotate(-a * .35); if (!foeKO) { const b = Math.cos(a), q = Math.sin(a), lx = foeLX; foeLX = lx * b + foeLY * q; foeLY = foeLY * b - lx * q; } foeEye(g, -4, -1.1, 2.5, shut ? .1 : mad ? .74 : foeBlink(t, id), foeKO || shut ? '#eef1ff' : IKF_E); foeEye(g, .9, -1.1, 2, shut ? .1 : mad ? .74 : foeBlink(t, id), foeKO || shut ? '#eef1ff' : IKF_E); if (!foeKO) { foeBrow(g, -4, -3.7, 2.5, mad ? 1.1 : .6, '#ffd060', 1.4); foeBrow(g, 1, -3.4, 2, mad ? -1 : -.4, '#ffd060', 1.4); } }
  g.restore(); if (shut) ikfStars(g, px - Math.cos(a) * d * 3, py - Math.sin(a) * 13 - 4, 7, t);
  if (st === 2) { g.lineCap = 'round'; g.globalAlpha = .6; for (let i = 0; i < 3; i++) { const q = (t * 6 + i / 3) % 1, o = (i - 1) * 5; objL(g, cx - e.ux * (14 + q * 14) - e.uy * o, cy - e.uy * (14 + q * 14) + e.ux * o, cx - e.ux * (24 + q * 18) - e.uy * o, cy - e.uy * (24 + q * 18) + e.ux * o, '#ffffff', 1.1); } g.globalAlpha = 1; }
  ikfPost(g, e, x, y, IKF_Q[2]);
};

// ---------------------------------------------------------------- BOOKWORM
const IKF_W = ['#ecffa4', '#8fd03c', '#2e6a22'];
const ikfRing = i => spr('ikfRing' + i, 18, 18, g => {    // a paper lantern of folded pages; +x is towards the head
  g.translate(9, 9); objE(g, 0, 0, 5.4, 6.4); objInk(g, objG(g, 0, -6, 0, 6, ...IKF_P), IKF_PE, 2.1); g.save(); objE(g, 0, 0, 5.4, 6.4); g.clip(); for (const X of [-3.4, -1.2, 1, 3.2]) { g.beginPath(); g.moveTo(X, -7); g.quadraticCurveTo(X + X * .5, 0, X, 7); objS(g, 'rgba(120,84,40,.45)', .7); } objR(g, -6, i ? -1.6 : -2, 12, i ? 3 : 4, 0); objF(g, i ? '#35c8d8' : '#1fa6c0'); objL(g, -6, i ? -1.2 : -1.6, 6, i ? -1.2 : -1.6, 'rgba(255,255,255,.65)', .7); objE(g, -1.4, -4.6, 2.6, .9); objF(g, '#ffffff'); g.restore();
});
const ikfWormH = () => spr('ikfWormH', 26, 26, g => {      // head, centre 13,13
  g.translate(13, 13); g.lineCap = g.lineJoin = 'round'; for (const [x0, x1, y1] of [[-1, -3.4, -11], [3, 3.8, -11.2]]) { g.beginPath(); g.moveTo(x0, -5); g.quadraticCurveTo(x0 - .4, -9, x1, y1 + 1); objS(g, IKF_PE, 2.6); objS(g, IKF_W[1], 1.1); objC(g, x1, y1 + .4, 1.5); objInk(g, '#ff7a6a', IKF_PE, 1.4); }
  objE(g, 0, 0, 8.4, 7.6); objInk(g, objRG(g, -2, -4, 14, IKF_W[0], IKF_W[1], IKF_W[1], IKF_W[2]), IKF_PE, 2.3); g.save(); g.clip(); objE(g, 1.6, 6.4, 8, 4.4); g.globalAlpha = .55; objF(g, '#f6ffd0'); g.globalAlpha = 1; for (const X of [-7.4, -5]) { g.beginPath(); g.arc(X - 3, 0, 6, -.9, .9); objS(g, 'rgba(30,80,20,.4)', 1); } g.restore(); objE(g, -3.4, -5, 3, 1.1, -.4); objF(g, 'rgba(255,255,255,.8)');
});
const ikfHole = () => spr('ikfHole', 30, 14, g => {       // a bitten hole in a shelf, seen from the air side. centre 15,7, the surface runs through y 7
  g.translate(15, 7); g.lineJoin = 'round'; const n = 13; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, r = i & 1 ? 1.18 : .94; g.lineTo(Math.cos(a) * 10.6 * r, Math.sin(a) * 3.7 * r); } g.closePath(); objInk(g, '#f3e4bc', IKF_PE, 1.6); objE(g, 0, .3, 9, 2.7); objF(g, '#1a0c06'); g.lineCap = 'round'; for (const [a, b, c, q] of [[-11, -.4, -13.6, -1.6], [11, .4, 13.8, 1.2], [-6, 3.4, -7.4, 5.4], [6.4, 3.2, 8, 5]]) objL(g, a, b, c, q, IKF_PE, 1);
});
// keep a ring inside the air it is in, so that it seems to come out of the wood
function ikfAir(g, W, a, b, r) { let u = -1e4, d = 1e4, l = -1e4, q = 1e4; if (!inkPt(W, a, b + r, 2)) d = Math.floor((b + r + 1) / T) * T + 1.2; if (!inkPt(W, a, b - r, 2)) u = Math.floor((b - r - 1) / T) * T + T - 1.2; if (!inkPt(W, a + r, b, 2)) q = Math.floor((a + r + 1) / T) * T + 1.2; if (!inkPt(W, a - r, b, 2)) l = Math.floor((a - r - 1) / T) * T + T - 1.2; if (u > -1e4 || d < 1e4 || l > -1e4 || q < 1e4) { g.beginPath(); g.rect(Math.max(l, a - 40), Math.max(u, b - 40), Math.min(q, a + 40) - Math.max(l, a - 40), Math.min(d, b + 40) - Math.max(u, b - 40)); g.clip(); } }
function ikfWormFace(g, t, id, chomp) {
  const o = foeBlink(t, id), k = foeKO ? .5 : chomp; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(1, 2.6); g.quadraticCurveTo(5, 3.6, 8.2, 1.6); g.quadraticCurveTo(8.4, 3 + k * 4, 5, 3.6 + k * 4.4); g.quadraticCurveTo(1.4, 3.6 + k * 3.4, 1, 2.6); g.closePath(); objInk(g, '#8a1420', IKF_PE, 1.4); for (const X of [3.8, 6.2]) { objR(g, X - 1, 2.6 - (X > 5 ? .5 : 0), 2, 2.2, .5); objInk(g, '#ffffff', IKF_PE, .7); }
  objL(g, -3.4, -1.6, -8, -2.2, '#a8641a', 1.2); for (const [X, r] of [[6, 2.7], [.2, 3.5]]) { foeEye(g, X, -1.6, r, o, IKF_PE); if (!foeKO) { objC(g, X, -1.6, r + .5); objS(g, IKF_PE, 2.5); objS(g, '#ffcf4a', 1.3); g.globalAlpha = .75; objL(g, X - r * .6, -1.6 + r * .1, X - r * .1, -1.6 - r * .62, '#ffffff', .9); g.globalAlpha = 1; } } objL(g, 3.4, -2, 3.8, -2, '#ffcf4a', 1.2);
}
DRAW.bookworm = (g, e, W, x, y, t0) => {
  const id = e.id || 0, fz = e.fz > 0, t = fz ? 7.3 + id : t0, d = e.dir < 0 ? -1 : 1, cx = x + e.w / 2, cy = y + e.h / 2; ikfPre(e, W, x, y, d); if (g === NOG) { ikfRing(0); ikfRing(1); ikfHole(); ikfWormH(); }
  if (foeKO) { for (let k = 3; k; k--) putC(g, ikfRing(k & 1), cx - d * k * 8.4, cy + Math.sin(t * 12 + k) * 2.4); g.translate(cx, cy); g.scale(d, 1); putC(g, ikfWormH(), 0, 0); ikfWormFace(g, t, id, 1); return; }
  if (!e.wl) return; const s = e.s || 0, go = e.go || 1;
  // holes open just ahead of it and close behind it
  for (let n = 0; n < 40; n++) { const sk = e.wl * (.25 + n * .5); if (sk > e.len) break; const k = clamp((74 - Math.abs(sk - s)) / 30, 0, 1); if (k <= 0) continue; const [a, b] = inkWave(e, sk), ox = e.v ? e.side * 3 : 0, oy = e.v ? 0 : -3; if (!inkPt(W, a + ox, b + oy) || inkPt(W, a - ox * 2, b - oy * 2)) continue; g.save(); g.translate(a, b); if (e.v) g.rotate(Math.PI / 2 * e.side); g.globalAlpha = Math.min(1, k * 2); putC(g, ikfHole(), 0, 0, .3 + k * .7, .3 + k * .7); g.restore(); }
  if (e.st === 1 && !fz) {                             // the shelf bulges, crumbs jump
    const [a0, b0] = inkWave(e, s + go * 4), k = clamp(1 - Math.hypot(e.ox - a0, e.oy - b0) / 32, 0, 1); g.save(); g.translate(e.ox, e.oy); if (e.v) g.rotate(Math.PI / 2 * e.side); const j = Math.sin(t * 70) * (.4 + k); g.beginPath(); g.moveTo(-9 - k * 2 + j, 3.4); g.quadraticCurveTo(-5, -2 - k * 5, j, -2.4 - k * 5.4); g.quadraticCurveTo(5, -2 - k * 5, 9 + k * 2 + j, 3.4); g.closePath(); objInk(g, ikfLin(g, 'ikfBul', 0, -7, 0, 4, ['#fff6da', '#d9bd84', '#8a5e34']), IKF_PE, 2); g.lineCap = 'round'; objL(g, j, -2 - k * 5, -2.4, 2, IKF_PE, 1); objL(g, j, -2 - k * 5, 3.6, 1.4, IKF_PE, 1);
    for (let i = 0; i < 7; i++) { const q = (t * 2.3 + i * .37) % 1, h1 = hash2(i, id & 255) - .5; g.save(); g.translate(h1 * (8 + q * 26), -Math.sin(q * Math.PI) * (9 + (i & 3) * 3) - 2); g.rotate(t * 9 + i); g.globalAlpha = 1 - q * q; objR(g, -1.7, -1.3, 3.4, 2.6, .4); objInk(g, i & 1 ? '#fff8e4' : '#d9a860', IKF_PE, 1); g.restore(); } g.restore();
  }
  const out = e.st === 2, bn = e.bn ? W.t - e.bn : 9;
  // the worm itself, seen between its paper rings
  { let n = 0, on = 0; g.beginPath(); for (let k = 0; k <= 50; k += 4) { const sk = s - go * k; if (sk < 0 || sk > e.len) break; const [a, b] = inkWave(e, sk); if (!inkPt(W, a, b, 5)) { on = 0; continue; } if (on) g.lineTo(a, b); else g.moveTo(a, b); on = 1; n++; } if (n > 1) { g.lineJoin = 'round'; g.lineCap = 'butt'; objS(g, IKF_PE, 8.4); objS(g, IKF_W[1], 6); objS(g, 'rgba(240,255,190,.45)', 1.6); } }
  // body, tail first. every ring is a spring for your feet
  for (let k = 5; k > 0; k--) {
    const sk = s - go * k * 10; if (sk < 0 || sk > e.len) continue; const [a, b] = inkWave(e, sk); if (!inkPt(W, a, b)) continue; const [a1, b1] = inkWave(e, sk + go * 3), r = Math.atan2(b1 - b, a1 - a), z = bn < .5 ? Math.sin(Math.max(0, bn - k * .02) * 26) * Math.exp(-bn * 7) * .42 : 0; g.save(); ikfAir(g, W, a, b, 7.5); g.translate(a, b);
    if (k === 5) { g.save(); g.rotate(r); const f = Math.sin(t * 7) * .3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(-9, f * 6, -13, 1 + f * 9); objS(g, IKF_PE, 4.6); objS(g, '#e2342e', 2.6); g.restore(); } g.scale(1 + z * .7, 1 - z); g.rotate(r); putC(g, ikfRing(k & 1), 0, 0, k === 5 ? .86 : 1); g.restore();
  }
  if (out) {
    const vx = (e.vx || 0) * d, vy = e.vy || 0, r = e.v ? clamp(Math.atan2(vy, Math.max(vx, 26)), -1.25, 1.25) * .8 : clamp(Math.atan2(vy, Math.max(vx, 1)), -.9, .9) * .75, c = .5 + .5 * Math.sin(t * 17); g.save(); ikfAir(g, W, cx, cy, 9); g.translate(cx, cy); g.scale(d, 1); g.rotate(r); const lx = foeLX, C = Math.cos(r), S = Math.sin(r); foeLX = lx * C + foeLY * S; foeLY = foeLY * C - lx * S; const sq = 1 + (c - .5) * .06; g.scale(sq, 2 - sq); putC(g, ikfWormH(), 0, 0); ikfWormFace(g, t, id, c); g.restore();
    ikfPost(g, e, x, y, IKF_W[2]);
  } else if (e.st === 1 && !objLite) light(e.ox, e.oy, 34, '#ffe0a0', .5);
};

// ---------------------------------------------------------------- PAPER BAT
const IKF_CUT = '#e8342c';
const ikfNote = () => spr('ikfNote', 20, 30, g => {       // folded and pinned to the wall: a sleeping kite of paper, back on the left edge. (3,15) = middle of the wall side
  g.translate(3, 15); g.lineJoin = g.lineCap = 'round'; objP(g, 1, -9, 2.6, -13.4, 5, -9.4, 8, -13.8, 9.4, -8.6, 11, -3, 6.6, 11.6, 2, 9, 0, 2); objInk(g, objG(g, 0, -12, 10, 10, ...IKF_P), IKF_PE, 2.2); objP(g, 9.4, -8.6, 11, -3, 6.6, 11.6, 4.6, -2); objF(g, 'rgba(120,84,40,.3)'); objP(g, 1, -9, 4.6, -2, 0, 2); objF(g, '#ffffff'); objL(g, 1, -9, 4.6, -2, 'rgba(90,60,30,.6)', .8); objL(g, 4.6, -2, 6.6, 11.6, 'rgba(90,60,30,.6)', .8); objL(g, 4.6, -2, 9.4, -8.6, 'rgba(90,60,30,.6)', .8); for (const Y of [2.4, 4.6, 6.8]) objL(g, 1.6, Y, 4.4, Y + .4, 'rgba(70,90,190,.55)', .7); objL(g, 11, -3, 6.6, 11.6, IKF_CUT, 1);
});
DRAW.paperbat = (g, e, W, x, y, t0) => {
  const id = e.id || 0, fz = e.fz > 0, t = fz ? 7.3 + id : t0, st = e.dead ? 2 : e.st | 0, tm = Math.max(0, e.tm || 0), d = e.dir < 0 ? -1 : 1, go = e.go || 1; ikfPre(e, W, x, y, d); if (g === NOG) ikfNote(); const ko = foeKO;
  let u = st === 2 ? 1 : st === 1 ? clamp((tm - .16) / .39, 0, 1) : st === 3 ? 1 - clamp(tm / .34, 0, 1) : 0; const uu = u * u * (3 - 2 * u), wall = ko ? -1 : (st === 3 ? 1 : -1) * sgn(e.dx || 1) * go;       // which side its perch is on
  if (u < .3) {                                        // ---- folded
    const X = wall < 0 ? x : x + e.w, w0 = st === 1 ? Math.sin(t * 75) * clamp(tm / .1, 0, 1) * .07 : 0, br = 1 + Math.sin(t * 2.2 + id) * .035 + u * .5; g.save(); g.translate(X, y + 6); g.scale(-wall, 1); g.rotate(w0 + Math.sin(t * 1.3 + id) * .015); g.scale(br, 2 - br); put(g, ikfNote(), -3, -15); const op = st === 1 && tm > .1; g.lineCap = 'round';
    if (op) { foeLook(W, X, y, -wall); foeEye(g, 3.4, -6.4, 1.7, 1, IKF_PE, '#ff5a3a'); foeEye(g, 7.6, -6.6, 1.5, 1, IKF_PE, '#ff5a3a'); } else for (const q of [3.2, 7.2]) { g.beginPath(); g.arc(q, -6.8, 1.4, .35, Math.PI - .35); objS(g, IKF_PE, 1); } objC(g, 5, -10.4, 1.8); objInk(g, '#e8342c', IKF_PE, 1.4); objC(g, 4.5, -11, .6); objF(g, '#ffffff'); g.restore();
    if (st === 1) { g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = -.9 + i * .6, q = (t * 5 + i * .3) % 1; g.globalAlpha = 1 - q; objL(g, X - wall * (12 + q * 4) * Math.cos(a), y + 6 + Math.sin(a) * (13 + q * 4), X - wall * (15 + q * 6) * Math.cos(a), y + 6 + Math.sin(a) * (17 + q * 6), '#fffaf0', 1.2); } g.globalAlpha = 1; }
    if (st === 0 && !fz) bossAZzz(g, X - wall * 10, y - 8, t * .8 + id, '#fff8e0'); ikfPost(g, e, x, y, '#6a5030'); return;
  }
  // ---- open: a flat back to stand on, cutting edges below
  const ld = clamp((e.ld || 0) / (e.hold || 1.6), 0, 1), tr = ld > .6 ? Math.sin(t * 70) * (ld - .6) * 2.4 : 0, fl = Math.sin(t * (ld ? 13 : 7.5) + id), F = fl * 3, sg = ld * 3.4, k = uu, cxx = lerp(wall < 0 ? x + 3 : x + e.w - 3, x + e.w / 2, k), P = W.P, vy = clamp((e.vy || 0) / 90, -.3, .3);
  g.save(); g.translate(cxx, y + tr * .5); g.scale(d * (.3 + .7 * k), 1); if (!ld) g.rotate(vy * .35); g.lineJoin = g.lineCap = 'round';
  const pc = ld > .6 && Math.sin(t * 40) > 0 ? '#ffd0c0' : '#fffdf2', q = 1 - k;
  // two folded wings: finger creases run from the shoulder to three points, and the points cut
  for (const near of [0, 1]) {
    const f = near ? F : -F * .5 + 1.4, o = near ? 0 : 4.4, X = [-15.4 + o, -14.4 + o, -8.8 + o, -6 + o, -2.6 + o, 2 + o, 5.4 + o * .6], Y = [4.4 - f * .7, 13 - f * 1.4, 9.4 - f * .9, 15.4 - f * 1.2, 9 - f * .6, 12.8 - f * .7, 6.8 - f * .3];
    g.beginPath(); g.moveTo(-11.6, 1.6); for (let i = 0; i < 7; i++) g.lineTo(X[i], Y[i]); g.lineTo(8.4, 2.4); g.closePath(); objInk(g, near ? ikfLin(g, 'ikfWg', 0, 0, -6, 14, IKF_P) : '#a98a58', IKF_PE, 2.1);
    if (near) { objP(g, -11.6, 1.6, X[0], Y[0], X[1], Y[1], X[2], Y[2], -2, 2.2); objF(g, 'rgba(130,94,48,.22)'); objP(g, 3, 2.4, X[3], Y[3], X[4], Y[4]); objF(g, 'rgba(130,94,48,.3)'); g.beginPath(); for (const i of [1, 3, 5]) { g.moveTo(4, 2.6); g.lineTo(X[i], Y[i]); } objS(g, 'rgba(84,54,24,.75)', .9); }
    g.beginPath(); g.moveTo(X[0], Y[0]); for (let i = 1; i < 7; i++) g.lineTo(X[i], Y[i]); objS(g, near ? IKF_CUT : '#a81c24', near ? 1.5 : 1.2);
  }
  // the back: one flat sheet with ruled lines
  g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(0, sg * 2, 12.4, 0); g.lineTo(9.6, 3.8 + sg * .4); g.quadraticCurveTo(0, 4 + sg * 1.6, -10.4, 3.8 + sg * .4); g.closePath(); objInk(g, pc, IKF_PE, 2.1); g.beginPath(); g.moveTo(-10.6, 2.6 + sg * .3); g.quadraticCurveTo(0, 2.6 + sg * 1.7, 10, 2.6 + sg * .3); objS(g, '#8fb0ff', .8); g.beginPath(); g.moveTo(-12.2, .5); g.quadraticCurveTo(0, sg * 2 + .5, 11.6, .5); objS(g, '#b8f6ff', 1.2); if (ld > .15) for (const X of [-6, 0, 5.4]) objL(g, X, sg * .9, X + (X || 1) * .22, 3.8 + sg, 'rgba(120,70,30,' + (ld * .8).toFixed(2) + ')', .8);
  // head
  g.save(); g.translate(10.4, 3.4 + sg * .3); g.rotate(-.06 + fl * .05 + (ld > .5 ? .2 : 0)); objP(g, -2.4, -2.4, -2.6, -8.4, 1.4, -4.4, 5, -8.8, 5.6, -2.8, 8.4, 1.4, 3.4, 5.6, -2, 3.4); objInk(g, ikfLin(g, 'ikfHd', 0, -6, 4, 6, IKF_P), IKF_PE, 2.1); objP(g, 5.6, -2.8, 8.4, 1.4, 3.4, 5.6, 2.2, -1.4); objF(g, 'rgba(130,94,48,.26)'); objL(g, 1.4, -4.4, 2.2, -1.4, 'rgba(100,70,34,.6)', .7); foeEye(g, .4, -.4, 2, .86, IKF_PE, '#ff5a3a'); foeEye(g, 5, -.5, 1.6, .86, IKF_PE, '#ff5a3a'); if (!ko) { foeBrow(g, .4, -2.4, 1.9, .8, IKF_PE, 1.3); foeBrow(g, 5, -2.4, 1.6, -.7, IKF_PE, 1.3); } objP(g, 1.8, 3.4, 3.4, 3.2, 2.7, 6); objInk(g, '#ffffff', IKF_PE, .8); objP(g, 4.2, 3, 5.6, 2.6, 5.2, 5.2); objInk(g, '#ffffff', IKF_PE, .8); g.restore();
  g.restore(); if (st === 2 && !ko && !fz && V.fx > 1) { g.lineCap = 'round'; for (let i = 0; i < 2; i++) { const z = (t * 2 + i / 2) % 1; g.globalAlpha = .5 * Math.sin(z * Math.PI); objL(g, cxx - d * (16 + z * 14), y + 3 + i * 5, cxx - d * (24 + z * 18), y + 3 + i * 5, '#fffaf0', 1); } g.globalAlpha = 1; } ikfPost(g, e, x, y, '#6a5030');
};
