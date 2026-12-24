// ============================================================================
// gfx/foes_cellar.js : who lives Belowstairs (sim/deep6.js)
//   sweeper  a housemaid of a broom: starched cap, spotted apron, always slightly behind with her work.
//            She never means any harm, so there is nothing red and nothing pointed on her.
//            Leans far back and gathers her bristles (tell) → one long stroke, bristles first, dust flying ahead.
// ============================================================================
// old friends down here: colours that neither the umber walls nor the green lamps can swallow, and a wine cork for a hat
FOEC.cellar = { p: ['#d6ecff', '#6cacea', '#284c8c'], q: ['#ffd8dc', '#ee7488', '#842c4c'], r: ['#ecd8ff', '#ac80e8', '#4e2e90'] };
foeWear.cellar = (g, ed) => {
  objP(g, -3.2, .4, -2.5, -4.4, 2.5, -4.4, 3.2, .4); objInk(g, objG(g, -3, 0, 3, 0, '#f2cfa0', '#cf9c68', '#94623c'), ed, 1.8); objE(g, 0, -4.7, 2.7, 1.2); objInk(g, '#ffe6c0', ed, 1.5); for (const [x, y] of [[-1.4, -2.6], [.6, -1.4], [1.5, -3], [-.4, -.4]]) { objE(g, x, y, .6, .4, x); objF(g, 'rgba(100,54,30,.6)'); } g.save(); g.rotate(-.12); objR(g, -1.4, -6.6, 2.8, 2, .8); objInk(g, '#b8303c', ed, 1.2); g.restore();
};
{
  const ED = '#1c1020', ez = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  // the whole broom stands 27 px tall over a 24 px body, so that a stomp lands where the cap is
  const pole = () => spr('swPole', 22, 28, g => {          // pivot 11,25 = middle of the apron
    g.translate(11, 25); objR(g, -1.6, -21.8, 3.2, 7, 1.5); objInk(g, objG(g, -2, 0, 2, 0, '#ffd8a8', '#c88a5a', '#7a4630'), ED, 2.1); objC(g, 0, -19.6, .6); objF(g, ED); objR(g, -1.8, -12, 3.6, 12, 1.5); objInk(g, objG(g, -2, 0, 2, 0, '#e8b888', '#b87a4c', '#7a4630'), ED, 2.2); g.translate(0, 6.6); g.scale(.86, .86);
    // starched cap with a frill and a ribbon
    g.beginPath(); g.moveTo(-6, -19.4); g.bezierCurveTo(-7.8, -25, -3.8, -27.6, 0, -27.4); g.bezierCurveTo(4.8, -27.4, 7.8, -24.4, 6, -19.4); g.closePath(); objInk(g, objG(g, -4, -28, 4, -19, '#ffffff', '#f2f0ff', '#b8b4dc'), ED, 2.4); objR(g, -6.3, -21.6, 12.6, 2.6, 1.1); objInk(g, '#6a8cf0', ED, 1.4);
    const fr = () => { g.beginPath(); for (let i = 0; i < 6; i++) { const X = -6.2 + i * 2.5; g.moveTo(X + 1.9, -17.8); g.arc(X, -17.8, 1.9, 0, TAU); } }; fr(); objS(g, ED, 2.1); fr(); objF(g, '#ffffff'); objE(g, -2.8, -24.6, 1.8, 1, -.5); objF(g, '#ffffff');
  });
  const bib = () => spr('swBib', 24, 20, g => {            // the bundle where straw meets stick, wrapped in a spotted apron. Middle 12,10: here is the face
    g.translate(12, 10); g.beginPath(); g.moveTo(-3.6, -6); g.quadraticCurveTo(0, -7.4, 3.6, -6); g.bezierCurveTo(7.4, -4.4, 8.2, .4, 7.4, 5); g.quadraticCurveTo(0, 7.4, -7.4, 5); g.bezierCurveTo(-8.2, .4, -7.4, -4.4, -3.6, -6); g.closePath(); objInk(g, objRG(g, -2, -4, 14, '#fff8ea', '#f6e4cc', '#caa894'), ED, 2.2); g.save(); g.clip(); g.beginPath(); g.moveTo(-9, 2.8); g.quadraticCurveTo(0, 5.4, 9, 2.8); g.lineTo(9, 9); g.lineTo(-9, 9); g.closePath(); objF(g, objG(g, 0, 2, 0, 7, '#8aa8ff', '#5472dc')); for (const [x, y] of [[-6, 5], [-2.6, 5.9], [1, 6], [4.6, 5.3]]) { objC(g, x, y, .7); objF(g, '#ffffff'); } g.restore();
    objE(g, -4.8, .9, 1.4, .9); objF(g, 'rgba(255,120,140,.55)'); objE(g, 6.2, .7, 1.1, .9); objF(g, 'rgba(255,120,140,.55)');
  });
  const STR = ['#ffe9b8', '#eec07e', '#b67c48'];
  // straw skirt from the bundle (y -7) to the floor: sp spread, sh how far the tips lean to the front, fl flare of the corners
  const straw = (g, sp, sh, fl, t) => {
    const n = 7, B = i => { const u = i / n * 2 - 1; return u * sp + sh * (1 - .12 * u * u); }; g.beginPath(); g.moveTo(-5.4, -8); g.quadraticCurveTo(-sp * .8 + sh * .2, -4.4, B(0) - fl, -.6); for (let i = 0; i < n; i++) { const a = B(i), b = B(i + 1), w = Math.sin(t * 9 + i * 2) * .3; g.lineTo(a + (b - a) * .28, .3 + w * .4); g.lineTo((a + b) / 2, -1.7 + w); g.lineTo(a + (b - a) * .76, .3); } g.lineTo(B(n) + fl, -.6); g.quadraticCurveTo(sp * .8 + sh * .2, -4.4, 5.4, -8); g.closePath(); objInk(g, SG(g), ED, 2.2);
    g.lineCap = 'round'; g.beginPath(); for (let i = 1; i < n; i++) { const u = i / n * 2 - 1; g.moveTo(u * 5, -6.4); g.quadraticCurveTo(u * sp * .8 + sh * .2, -4.4, B(i), -2.4); } objS(g, 'rgba(120,66,36,.5)', .9); g.beginPath(); g.moveTo(-4, -5); g.quadraticCurveTo(-sp * .62 + sh * .2, -3.6, B(1), -2.2); objS(g, '#fff6d8', .9);
  };
  let SGc = null, SGs = 0; const SG = g => { if (!SGc || SGs !== V.s) { SGs = V.s; SGc = objG(g, 0, -7, 0, 0, STR[2], STR[1], STR[0]); } return SGc; };
  const smile = (g, x, y, r) => { g.beginPath(); g.moveTo(x - r, y + r * .5); g.quadraticCurveTo(x, y - r * .9, x + r, y + r * .5); objS(g, ED, 1.2); };
  foeReg('sweeper', (g, e, t, K, C, ed, id) => {
    const wt = e.wait || .55, dr = e.dur || .8, W = foeW, c = foeKO ? 0 : ((foeT(W, e) + (e.ph || 0)) % (wt + dr) + wt + dr) % (wt + dr), st = foeKO ? 2 : e.st | 0, k = st === 0 ? clamp(c / wt, 0, 1) : 0, u = st === 1 ? clamp((c - wt) / dr, 0, 1) : 0, tw = e.tw > 0 && !foeKO ? e.tw / .45 : 0, o = foeBlink(t, id), since = objSince(W, e, e.dir), turn = since < .2 ? 1 - since / .2 : 0;
    if (!foeKO) light(e.x + 9, e.y + 10, 34, '#c8d2ff', .4); let lean = Math.sin(t * 2.2 + id) * .03, sp = 8.6, sh = 0, fl = .6, hop = turn ? Math.sin(turn * Math.PI) * 2.4 : 0, sx = 1, sy = 1;
    if (st === 0) { const q = ez(k * 1.5); lean = .1 - q * .58 - (k > .8 ? (k - .8) * .5 : 0); sp = 8.6 - q * 2.8; sh = -q * 3.4; sy = 1 - q * .08; sx = 1 + q * .05; }
    else if (st === 1) { const q = Math.min(1, u * 6), w = Math.sin(u * 22); lean = lerp(-.5, -.16 + w * .05, q) + (u > .8 ? (u - .8) * .8 : 0); sp = 9.4; sh = lerp(-3.4, 6.6 + w * .8, q) * (u > .86 ? 1 - (u - .86) * 5 : 1); fl = 1.4; sx = 1.05; sy = .97; }
    if (foeKO) { lean = .2; sh = 2; } g.translate(0, -hop); g.scale(sx, sy);
    if (tw) { const a = e.tw * 34; g.scale(.35 + .65 * Math.abs(Math.cos(a)), 1); sp = 12 + Math.sin(a) * 1; sh = 0; fl = 2.4; lean = Math.sin(a * 2) * .08; }
    if (st === 1 && !tw) {                                   // dust rolls ahead of the stroke, speed trails behind the cap
      const a0 = Math.sin(Math.min(1, u * 1.15) * Math.PI); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = (t * 4 + i / 3) % 1; g.globalAlpha = a0 * (1 - q) * .75; objL(g, -9 - q * 8, -8 - i * 6, -16 - q * 13, -8 - i * 6, '#f6ecff', 1.2); } g.globalAlpha = 1;
    }
    // apron strings, always half a beat late
    const wv = Math.sin(t * 7 + id), dg = st === 1 ? 1 : st === 0 ? -k * .4 : 0; g.lineCap = 'round'; for (const s of [0, 1]) { const p = () => { g.beginPath(); g.moveTo(-5.8, -7.4 + s); g.quadraticCurveTo(-9.4 - dg * 3, -8 + s * 3 + wv, -10.8 - dg * 5, -4.6 + s * 2.2 - dg * 3.2 + wv * 1.2 * (s ? -1 : 1)); }; p(); objS(g, ED, 3.4); p(); objS(g, s ? '#7c98f4' : '#a8c0ff', 1.7); }
    straw(g, sp, sh, fl, t);
    const bx = clamp(sh, -4, 4) * -.12; g.save(); g.translate(bx, -9.8); g.rotate(lean); put(g, pole(), -11, -25); g.rotate(lean * -.45); g.scale(.9, .86); putC(g, bib(), 0, 0);
    if (tw) { for (const X of [-2.6, 3]) { g.beginPath(); for (let i = 0; i < 11; i++) { const q = i * .9 + t * 20; g.lineTo(X + Math.cos(q) * 2.4 * i / 13, -1.6 + Math.sin(q) * 2.4 * i / 13); } objS(g, ED, .9); } }
    else if (foeKO) { foeEye(g, 3.8, -1.7, 2, 1, ED); foeEye(g, -1.6, -1.5, 2.3, 1, ED); }
    else if (st === 1) { smile(g, 4.2, -1.5, 1.9); smile(g, -1.2, -1.4, 2.2); } else { if (st === 2 || !W || Math.abs(W.P.x - e.x) > 90) { foeLX = .8; foeLY = .1; } const q = st === 0 ? 1 - .3 * k : 1; foeEye(g, 4.2, -1.7, 1.9, Math.min(o, q), ED); foeEye(g, -.9, -1.5, 2.3, Math.min(o, q), ED); if (st === 0 && k > .3) { foeBrow(g, 4.4, -4.6, 1.5, -.4, ED, 1.1); foeBrow(g, -1.3, -4.7, 2, .5, ED, 1.1); } }
    g.beginPath(); if (st === 1 || tw) { objE(g, 1.8, 2, 1.1, tw ? 1.3 : 1); objF(g, '#7a2a40'); } else if (st === 0 && k > .3) { g.moveTo(.9, 1.7); g.lineTo(2.9, 1.6); objS(g, ED, 1); } else { g.moveTo(.6, 1.4); g.quadraticCurveTo(1.8, 2.4, 3, 1.2); objS(g, ED, 1); } g.restore();
    if (st === 1 && !tw && !foeKO) for (let i = 0; i < 5; i++) { const q = (t * 2.6 + i * .2 + hash2(i, id)) % 1, a = Math.sin(Math.min(1, u * 1.15) * Math.PI); g.globalAlpha = a * (1 - q) * .8; objC(g, 13 + q * 13 + hash2(i, 3) * 3, -1.4 - q * (4 + i * 1.6), 1.3 + q * 2.7); objF(g, i & 1 ? '#efe4d6' : '#cdbcb4'); } g.globalAlpha = 1;
    if (tw) { g.lineCap = 'round'; for (const [Y, r] of [[-3, 14], [-11, 10.5]]) { g.beginPath(); g.ellipse(0, Y, r, 2.6, 0, t * 26 % TAU, t * 26 % TAU + 2.6); g.globalAlpha = tw * .9; objS(g, '#f4eaff', 1.4); } g.globalAlpha = 1; }
    if (st === 0 && !foeKO && k < .5 && id % 3 === 0) { const q = (t * .6 + id * .3) % 1; g.globalAlpha = Math.sin(q * Math.PI) * .9; g.save(); g.translate(8 + q * 4, -20 - q * 9); if (e.dir < 0) g.scale(-1, 1); objE(g, 0, 0, 1.5, 1.1, -.3); objF(g, '#e8f0c8'); objL(g, 1.2, -.2, 1.2, -4.6, '#e8f0c8', .8); objL(g, 1.2, -4.6, 3.2, -3.6, '#e8f0c8', 1); g.restore(); g.globalAlpha = 1; }      // humming
  }, 1);
  const f = DRAW.sweeper; DRAW.sweeper = (g, e, W, x, y, t) => { if (!e.up) return f(g, e, W, x, y, t); g.save(); g.translate(0, 2 * y + (e.h || 24)); g.scale(1, -1); f(g, e, W, x, y, t); g.restore(); };        // on the ceiling of an upside-down room
}
