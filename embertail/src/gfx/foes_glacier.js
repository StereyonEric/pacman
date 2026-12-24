// ============================================================================
// gfx/foes_glacier.js : who lives in Glacier's Belly (sim/deep7.js)
//   snowroller  a stout russet digger in pink mittens whose whole pride is the ball in front of him.
//               He pats it, pushes it, shoves it at you, and goes to pieces when somebody rolls off with it.
//   snowball    matt white and lumpy, with whatever it has rolled over stuck in it. Red grit in front = it will
//               run you down. Warm paw prints all round = it is yours. Glassy blue = frozen to the spot.
// Everything is private to this block.
// ============================================================================
// old friends down here: warm colours that the blue walls cannot swallow, and caps of mammoth wool dug out of the ice, tusks included
FOEC.glacier = { p: ['#ffd8cc', '#ff8a76', '#a03650'], q: ['#ffeec0', '#f4b24c', '#955420'], r: ['#f2d6ff', '#b878ee', '#58309c'] };
foeWear.glacier = (g, ed) => {
  g.lineCap = g.lineJoin = 'round'; for (const s of [-1, 1]) { const p = () => { g.beginPath(); g.moveTo(s * 3.6, -1.4); g.quadraticCurveTo(s * 6.8, -.6, s * 6.4, -4.4); }; p(); objS(g, ed, 3.2); p(); objS(g, '#fff4d8', 1.5); }
  g.beginPath(); g.moveTo(-4.8, .6); g.quadraticCurveTo(-5.2, -5, -1.4, -6); g.quadraticCurveTo(-.6, -8, 1.4, -7.4); g.quadraticCurveTo(1, -6.4, 1.8, -5.9); g.quadraticCurveTo(5.2, -4.8, 4.8, .6); g.lineTo(3, -.4); g.lineTo(1.6, 1); g.lineTo(0, -.4); g.lineTo(-1.6, 1); g.lineTo(-3, -.4); g.closePath(); objInk(g, objG(g, 0, -7, 0, 1, '#c98a5c', '#8a4c34', '#5a2a26'), ed, 1.8);
  for (const [x, y, l] of [[-2.8, -4, 2.4], [-.6, -4.8, 3], [1.8, -4, 2.6]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - .7, y + l * .6, x + .1, y + l); objS(g, 'rgba(255,214,170,.6)', .7); }
};
{
  const ED = '#141433', FUR = ['#ffd4a2', '#ee8648', '#97402c'], CR = ['#fffaf0', '#f8dcc4'], PK = ['#ffc8dc', '#ff6ea6', '#a82a68'], SN = ['#ffffff', '#e6f1f9', '#a9c8e6'], fr = v => v - Math.floor(v), ez = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  const body = () => spr('gsrBody', 24, 20, g => {        // a barrel with a pale waistcoat. centre 12,10
    g.translate(12, 10); g.beginPath(); g.moveTo(-6.8, 2.4); g.bezierCurveTo(-8, -3.4, -4, -6.4, .6, -6.2); g.bezierCurveTo(5.6, -5.8, 7.4, -1.4, 6.6, 2.4); g.bezierCurveTo(5.8, 6.2, -5.6, 6.4, -6.8, 2.4); g.closePath(); objInk(g, objRG(g, -1, -5, 14, ...FUR), ED, 2.2); g.save(); g.clip(); objE(g, 5, 2.4, 4.4, 5); objF(g, CR[1]); objE(g, 5.6, 1.6, 3.6, 4); objF(g, CR[0]);
    g.beginPath(); g.moveTo(-8, -1); g.quadraticCurveTo(-5.4, -6.4, 1, -7); g.lineTo(-8, -8); g.closePath(); g.globalAlpha = .28; objF(g, FUR[2]); g.globalAlpha = 1; g.lineCap = 'round'; for (const [x, y] of [[-4.6, 1.4], [-2.4, 3], [-3.4, -1.6]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 1, y + 1.4); g.lineTo(x + .6, y + 1.2); objS(g, 'rgba(120,44,30,.45)', .7); } g.restore();
  });
  const head = () => spr('gsrHead', 24, 22, g => {        // centre 12,12
    g.translate(12, 12); for (const [x, y, r] of [[-3.4, -4.8, -.5], [2.4, -5.6, .25]]) { g.save(); g.translate(x, y); g.rotate(r); objE(g, 0, -.8, 1.9, 2.3); objInk(g, FUR[1], ED, 1.9); objE(g, .1, -.6, .9, 1.3); objF(g, PK[1]); g.restore(); }
    g.beginPath(); g.moveTo(-5.8, .4); g.bezierCurveTo(-5.8, -5.4, -1.2, -6.2, 1, -6); g.bezierCurveTo(4.2, -5.8, 5.8, -3.6, 6.4, -1); g.bezierCurveTo(8, .2, 7, 3.6, 4, 4.2); g.bezierCurveTo(-.4, 5.4, -5.6, 4.8, -5.8, .4); g.closePath(); objInk(g, objRG(g, 0, -4, 12, ...FUR), ED, 2.2); g.save(); g.clip(); objE(g, 4.6, 1.9, 4.2, 2.9); objF(g, CR[0]); objE(g, -1.6, -5.4, 2.6, 1.2, -.3); objF(g, 'rgba(255,255,255,.5)'); g.restore();
    objE(g, 7.1, -.7, 1.5, 1.1); objInk(g, '#7a2348', ED, 1.1); objC(g, 6.7, -1, .4); objF(g, '#ffd0e0');
  });
  const mitt = () => spr('gsrMitt', 10, 10, g => { g.translate(5, 5); g.beginPath(); g.moveTo(-1.8, -2.4); g.bezierCurveTo(1.6, -3.6, 3.6, -1.8, 3.4, .2); g.bezierCurveTo(3.2, 2.6, .4, 3, -1.8, 2.2); g.closePath(); objInk(g, objG(g, 0, -3, 0, 3, ...PK), ED, 1.7); objE(g, .2, 2, 1.5, 1, .5); objInk(g, PK[1], ED, 1); objR(g, -3, -2.7, 1.5, 5.2, .7); objInk(g, '#ffffff', ED, 1.3); objE(g, 1, -1.4, 1.2, .5, .3); objF(g, 'rgba(255,255,255,.7)'); });
  const foot = () => spr('gsrFoot', 10, 7, g => { g.translate(4, 5.4); g.beginPath(); g.moveTo(-2.6, 0); g.quadraticCurveTo(-3, -3.4, 0, -3.6); g.quadraticCurveTo(4, -3.2, 4.4, 0); g.closePath(); objInk(g, objG(g, 0, -4, 0, 0, FUR[1], FUR[2]), ED, 1.8); });
  const pile = () => spr('gsrPile', 18, 9, g => { g.translate(9, 7.4); g.beginPath(); g.moveTo(-7, 0); g.quadraticCurveTo(-7.4, -2.8, -4.4, -3); g.quadraticCurveTo(-3, -6, .4, -5.6); g.quadraticCurveTo(3.4, -6, 4.4, -3.2); g.quadraticCurveTo(7.4, -2.8, 7, 0); g.quadraticCurveTo(0, 1.2, -7, 0); g.closePath(); objInk(g, objG(g, 0, -6, 0, 1, ...SN), ED, 1.8); objE(g, -1.4, -4, 2, .8, -.3); objF(g, '#ffffff'); });
  const puff = (g, x, y, r, a) => { if (a <= 0) return; g.globalAlpha = Math.min(1, a); objC(g, x, y, r); objF(g, '#ffffff'); g.globalAlpha = 1; };
  DRAW.snowroller = (g, e, W, x, y, t0) => {
    objTK(W); const dead = e.dead || e.ko, fz = e.fz > 0, id = Math.abs(e.id || 0) % 97, t = fz ? 3 + id : t0, st = dead ? 9 : e.st | 0, tm = e.tm || 0, d = e.dir < 0 ? -1 : 1, wx = (x + 7) * d, k2 = st === 2 ? ez(tm / .3) : 0, b = !dead && glacBall(W, e), br = b ? b.r : 0;
    foeKO = dead ? 1 : 0; foeLook(W, x + 7, y + 4, d); if (st === 0 || st === 1 && b) { foeLX = .8; foeLY = st ? 0 : .8; } g.save(); g.translate(x + 7, y + 14); const sl = e.slope && !dead ? tAt(W, Math.floor((x + 7) / T), Math.floor((y + 13) / T)) : 0, r = objEase(W, e, sl === SLR ? -.62 : sl === SLL ? .62 : 0, 12); if (Math.abs(r) > .01) g.rotate(r); if (!dead && e.gr) { objE(g, 0, .4, 9.4, 1.5); objF(g, 'rgba(10,24,70,.3)'); }
    if (d < 0) g.scale(-1, 1);
    const a = wx / 9 * TAU * .5, go = st === 1 ? 1 : 0, hop = st === 5 && !fz ? Math.abs(Math.sin(t * 10 + id)) : 0, sq = st === 0 ? Math.sin(t * 13 + id) * .05 : st === 3 ? Math.sin(t * 9) * .06 : st === 5 ? (hop < .25 ? -.14 : .08) : st === 1 ? Math.abs(Math.sin(a)) * .05 : 0;
    // pose: whole body lean, height, hands [near, far], feet [near, far]
    let ln = 0, dy = 0, h1x = 6, h1y = -5, h2x = 7, h2y = -6, f1 = -3.4, f2 = 3, u1 = 0, u2 = 0, hr = 0, sit = 0;
    if (st === 0) { const q = Math.sin(t * 13 + id); ln = .16; dy = 1; h1x = 8.6 + q * .6; h1y = -4.4 + q * 2; h2x = 10.4 - q * .6; h2y = -5 - q * 2; hr = .16; }
    else if (st === 1) { const hy = Math.min(3.4, br * .17); ln = .2; h1x = 9 - br * .06; h1y = -3.6 - hy * .7; h2x = 9.2 - br * .06; h2y = -6.6 - hy * .8; f1 = Math.sin(a) * 4 - 1.6; f2 = -Math.sin(a) * 4 - 1.6; u1 = Math.max(0, Math.cos(a)) * 2; u2 = Math.max(0, -Math.cos(a)) * 2; hr = -.1 + Math.sin(a * 2) * .04; }
    else if (st === 2) { ln = lerp(.2, -.42, k2); h1x = 9.4; h1y = -7; h2x = 10; h2y = -9.4; f1 = lerp(-2, 3.4, k2); f2 = lerp(1, 6.6, k2); dy = k2; hr = .3 * k2; if (!fz) g.translate(Math.sin(t * 64) * .5 * k2, 0); }
    else if (st === 3) { const go2 = tm < .12 ? 1 - tm / .12 : 0; ln = .3 + go2 * .25; h1x = 3.4 + go2 * 7; h1y = -3.4 - go2 * 4; h2x = 5.4 + go2 * 6; h2y = -3.2 - go2 * 5; dy = .6; hr = .1 + Math.sin(t * 9) * .06; }
    else if (st === 4) { sit = 1; ln = -.1 + Math.sin(t * 3 + id) * .08; dy = 2; h1x = 5; h1y = -1.4; h2x = -5; h2y = -1.2; f1 = 4; f2 = 7.4; hr = Math.sin(t * 3 + id + 1) * .14; }
    else if (st === 5) { const q = t * 22; dy = -hop * 4.6; h1x = -4.6 + Math.sin(q) * 1.6; h1y = -17 + Math.cos(q); h2x = 9.4 - Math.sin(q) * 1.6; h2y = -16.4 - Math.cos(q); f1 = -2.6 - hop; f2 = 3.4 + hop; hr = -.16; }
    else if (dead) { ln = .2; h1x = -8; h1y = -13 + Math.sin(t * 26) * 2; h2x = 9; h2y = -14 - Math.sin(t * 26) * 2; f1 = -5; f2 = 5; u1 = 1 + Math.sin(t * 30); u2 = 1 - Math.sin(t * 30); }
    if (st === 2 && k2 > .4) { g.save(); g.translate(8.4, .4); put(g, pile(), -5, -5.6 * k2, .76, .76 * k2); g.restore(); }                       // snow heaped up before his heels
    const F = (X, u) => put(g, foot(), X - 4, -5.4 - u); F(f2, u2 + (st === 5 ? hop * 4 : 0)); if (!sit) F(f1, u1 + (st === 5 ? hop * 4 : 0));
    g.save(); g.translate(0, dy); g.rotate(ln); g.scale(1 - sq, 1 + sq);
    const inv = 1, c = Math.cos(ln), s = Math.sin(ln), hx = (X, Y) => X * c + (Y - dy) * s, hy = (X, Y) => (Y - dy) * c - X * s, arm = (X, Y, sx) => { const ax = hx(X, Y), ay = hy(X, Y); g.lineCap = 'round'; const l = () => { g.beginPath(); g.moveTo(sx, -7); g.quadraticCurveTo((sx + ax) / 2, (ay - 7) / 2 + 2, ax, ay); }; l(); objS(g, ED, 5); l(); objS(g, FUR[1], 3); g.save(); g.translate(ax, ay); g.rotate(Math.atan2(ay + 7, ax - sx)); putC(g, mitt(), 1, 0, .86); g.restore(); };
    // tail, scarf end, far arm, body, scarf, head, near arm
    g.lineCap = 'round'; const wag = Math.sin(t * (st === 1 ? 12 : 3) + id) * .8; g.beginPath(); g.moveTo(-6, -4); g.quadraticCurveTo(-9.6, -4 + wag, -10.4, -7 + wag); objS(g, ED, 4.6); objS(g, FUR[1], 2.6); arm(h2x, h2y, 3);
    putC(g, body(), -.6, -6); const wnd = st === 1 ? 1.4 : st === 5 ? 1 : .3; g.beginPath(); g.moveTo(-3.6, -10.6); g.quadraticCurveTo(-8 - wnd * 2, -11 + Math.sin(t * 8) * wnd, -10 - wnd * 3, -7.6 - wnd * 2 + Math.sin(t * 8 - 1) * 1.6 * wnd); g.lineTo(-8.4 - wnd * 2.4, -5.6 - wnd * 1.6 + Math.sin(t * 8 - 1) * 1.6 * wnd); g.quadraticCurveTo(-6, -8.4, -2.4, -8.4); g.closePath(); objInk(g, PK[1], ED, 1.7);
    g.save(); if (st === 5 || dead) arm(h1x, h1y, -.6); g.translate(2, -10.9 + (st === 1 ? Math.abs(Math.sin(a)) * .5 : 0)); g.rotate(hr); putC(g, head(), 0, -1);
    const o = foeBlink(t, id); if (st === 4) for (const [X, Y, R] of [[-.4, -1.8, 2.1], [3.8, -2, 1.7]]) { objC(g, X, Y, R); objInk(g, '#ffffff', ED, 1.1); g.beginPath(); for (let i = 0; i < 12; i++) { const q = i * .85 + t * 8; g.lineTo(X + Math.cos(q) * R * i / 14, Y + Math.sin(q) * R * i / 14); } objS(g, ED, .7); }
    else { const op = st === 2 ? .7 : st === 3 ? .5 : st === 1 && !e.calm ? Math.min(o, .85) : o; foeEye(g, -.4, -1.8, 2.1, op, ED); foeEye(g, 3.9, -2, 1.7, op, ED); if (st === 2 || st === 5) { foeBrow(g, -.5, -4.2, 2, 1.1, ED, 1.5); foeBrow(g, 4.2, -4.2, 1.6, -1, ED, 1.5); } }
    objE(g, .8, 1.4, 1.5, .9); objF(g, st === 5 || st === 2 ? 'rgba(255,60,80,.8)' : 'rgba(255,110,140,.55)');                             // rosy cheek
    if (st === 3) { objE(g, 4.8, 2.8, 1.5, 1.4); objF(g, ED); g.beginPath(); g.moveTo(4.2, 3); g.quadraticCurveTo(6, 6.4 + Math.sin(t * 9) * .6, 6.4, 3.2); objInk(g, PK[1], ED, .8); } else if (st === 5 || dead) { objE(g, 4.8, 2.6, 1.8, 1.8); objF(g, ED); objE(g, 5, 3.4, 1, .7); objF(g, PK[1]); } else if (st === 2) { objR(g, 3, 1.6, 4, 1.7, .6); objInk(g, '#ffffff', ED, 1); objL(g, 5, 1.6, 5, 3.3, ED, .7); } else { g.beginPath(); if (st === 4) { g.moveTo(3, 2.6); g.quadraticCurveTo(4, 1.6, 5, 2.6); g.quadraticCurveTo(6, 3.6, 6.8, 2.4); } else { g.moveTo(3.4, 2); g.quadraticCurveTo(5, 3.4, 6.6, 1.8); } objS(g, ED, .9); if (st < 2) { objE(g, 4.8, 3, .9, .7); objF(g, PK[1]); } }      // tongue out: this is serious work
    if (st === 4) { g.save(); g.rotate(-.08); put(g, pile(), -8, -12.4 - Math.max(0, .15 - tm) * 40, .86); g.restore(); } g.restore();
    g.save(); g.translate(1.4, -7.6); g.rotate(.12); objR(g, -4.4, -1.5, 8.6, 3.2, 1.6); objInk(g, objG(g, 0, -2, 0, 2, ...PK), ED, 1.7); objL(g, -1.6, -1, -1.9, 1.2, 'rgba(255,255,255,.75)', 1); objL(g, 1.4, -1, 1.1, 1.2, 'rgba(255,255,255,.75)', 1); g.restore();
    if (st === 4) put(g, pile(), -10.4, -11, .46); if (st !== 5 && !dead) arm(h1x, h1y, -.6); g.restore(); if (sit) F(f1, 0); if (st === 4) put(g, pile(), -9, -5, 1, .8);
    // moods in the air
    if (!fz && !dead) {
      if (st === 0) for (let i = 0; i < 4; i++) { const q = fr(t * 2.6 + i / 4); puff(g, 9 + (i - 1.5) * 2 * (1 + q), -3 - q * 9 + q * q * 9, 1.3 * (1 - q * .6), (1 - q) * .9); }
      if (st === 1) for (let i = 0; i < 2; i++) { const q = fr(wx / 26 + i / 2); puff(g, -6 - q * 9, -1 - q * 3, 1 + q * 1.6, (1 - q) * .7); }
      if (st === 2 && k2 > .5) for (const q0 of [0, .5]) { const q = fr(t * 2.4 + q0); puff(g, 2 - q * 9, -13 - q * 6, 1.4 + q * 2, (1 - q) * .85); }
      if (st === 3) { const q = fr(t * 9 / TAU); puff(g, 11 + q * 8, -8 - q * 3, 1.2 + q * 2.4, (1 - q) * .7); }
      if (st === 5) for (const s of [-1, 1]) { const q = fr(t * 3 + (s > 0 ? .5 : 0)); puff(g, 2 + s * (4 + q * 8), -18 - q * 5 + dy, 1.4 + q * 2, 1 - q); }
      if (st === 4) for (let i = 0; i < 3; i++) { const q = t * 5 + i * TAU / 3; objSparkle(g, 2 + Math.cos(q) * 9, -21 + Math.sin(q) * 2.4, 2.7, '#fff0a0'); }
    }
    g.restore(); if (fz) foeIce(g, e, x, y); objLight(x + 7, y + 7, 38, '#ffb48a', .5);
  };

  // ------------------------------------------------------------------ the ball
  // painted at four sizes so that lumps and outline stay crisp; m: 0 anybody's, 1 yours (paw prints), 2 frozen
  const LUMP = [1, .955, 1.02, .97, 1.015, .95, 1, .985, 1.03, .96, 1.01, .97, 1.02, .955], BK = [6, 10, 14, 20];
  const lump = (g, R) => { const n = LUMP.length, p = i => { const a = i / n * TAU, q = R * LUMP[(i + n) % n]; return [Math.cos(a) * q, Math.sin(a) * q]; }; g.beginPath(); for (let i = 0; i <= n; i++) { const A = p(i), B = p((i + 1) % n), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2; if (i) g.quadraticCurveTo(A[0], A[1], mx, my); else g.moveTo(mx, my); } g.closePath(); };
  const ball = (R, m) => spr('gsb' + R + m, R * 2 + 6, R * 2 + 6, g => {
    g.translate(R + 3, R + 3); g.lineCap = g.lineJoin = 'round'; if (m === 2) { objC(g, 0, 0, R - .4); objInk(g, objRG(g, -R * .3, -R * .4, R * 1.8, '#ffffff', '#a8ecff', '#3f9ce0', '#1f58ac'), '#0c2c62', 2.2); g.save(); g.clip(); for (const p of [[-.9, -.2, -.2, -.7, .1, .1, -.5, .5], [.1, .1, .9, -.4, .8, .5, .2, .8]]) { objP(g, ...p.map(v => v * R)); objF(g, 'rgba(255,255,255,.3)'); } g.beginPath(); g.arc(0, 0, R * .74, Math.PI * 1.05, Math.PI * 1.45); objS(g, '#ffffff', R * .14); g.beginPath(); g.arc(0, 0, R * .74, Math.PI * 1.54, Math.PI * 1.62); objS(g, '#ffffff', R * .14); g.restore(); return; }
    lump(g, R - .5); objInk(g, '#f4fafd', '#17386e', 2.3); g.save(); g.clip(); for (let i = 0; i < 7 + R * .5; i++) { const a = hash2(i, R) * TAU, q = Math.sqrt(hash2(i, R + 1)) * R * .85, l = 1.6 + hash2(i, 3) * R * .18; g.beginPath(); g.arc(Math.cos(a) * q, Math.sin(a) * q, l, a, a + 2); objS(g, '#bcd6ec', 1.1); }
    if (R > 6) { const k = R / 14; objL(g, -R * .5, -R * .35, -R * .2, -R * .7, '#7a4a34', 1.4 * k); objL(g, -R * .38, -R * .5, -R * .5, -R * .62, '#7a4a34', 1 * k); for (const [X, Y, r] of [[.5, .3, .09], [.62, .2, .06], [-.2, .62, .08], [.1, -.55, .06]]) { objC(g, X * R, Y * R, r * R); objF(g, '#6b7fa6'); } }
    if (R > 13) { g.save(); g.translate(R * .42, -R * .4); g.rotate(.8); g.beginPath(); g.moveTo(-3.4, 0); g.quadraticCurveTo(0, -2.6, 3, 0); g.quadraticCurveTo(0, 2.4, -3.4, 0); objInk(g, '#ff9a52', '#8a3a1c', 1); objL(g, 3, 0, 5, -1.4, '#5fae4a', 1.2); objL(g, 3, 0, 5.2, .6, '#5fae4a', 1.2); g.restore(); }     // somebody's carrot
    if (m) for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * TAU / 3 + .5); g.translate(R * .55, 0); g.rotate(1.4); const k = R * .085; g.fillStyle = '#ff8a3a'; objE(g, 0, k * .6, k * 1.9, k * 1.5); g.fill(); for (const [X, Y] of [[-1.9, -1.2], [-.65, -2.1], [.65, -2.1], [1.9, -1.2]]) { objE(g, X * k, Y * k, k * .68, k * .85); g.fill(); } g.restore(); } g.restore();
  });
  const shade = R => spr('gsbS' + R, R * 2 + 6, R * 2 + 6, g => { g.translate(R + 3, R + 3); g.save(); objC(g, 0, 0, R - .4); g.clip(); g.beginPath(); g.rect(-R * 2, -R * 2, R * 4, R * 4); g.ellipse(-R * .22, -R * .3, R * .98, R * .94, 0, 0, TAU); g.fillStyle = 'rgba(70,128,200,.5)'; g.fill('evenodd'); g.beginPath(); g.rect(-R * 2, -R * 2, R * 4, R * 4); g.ellipse(-R * .1, -R * .14, R * .98, R * .96, 0, 0, TAU); g.fillStyle = 'rgba(40,84,168,.4)'; g.fill('evenodd'); objE(g, -R * .4, -R * .56, R * .32, R * .16, -.5); objF(g, '#ffffff'); g.restore(); });
  const grit = () => spr('gsbG', 11, 7, g => { g.translate(1.6, 3.5); objP(g, 0, -2.4, 7.6, 0, 0, 2.4); objInk(g, objG(g, 0, 0, 7.6, 0, '#ff9a5a', '#ff3a24'), '#6a1024', 1.7); objL(g, .8, -.8, 4.4, -.2, '#ffe0b0', .8); });
  DRAW.snowball = (g, e, W, x, y, t0) => {
    objTK(W); const cx = x + e.w / 2;
    if (e.st === 9 || e.off) {                               // gone; it will gather itself again right here
      const r = e.r0 || 10, X = (e.hx || x) + r * .75, Y = (e.hy || y) + r, k = clamp((e.tm || 0) / 2.5, 0, 1); g.globalAlpha = .25 + .4 * k; g.setLineDash([3, 4]); g.lineDashOffset = -t0 * 8; objC(g, X, Y, r); objS(g, '#dff4ff', 1.2); g.setLineDash([]); for (let i = 0; i < 6; i++) { const q = fr(t0 * .7 + i / 6), a = i * 2.4 + q * 2; g.globalAlpha = Math.sin(q * Math.PI) * (.4 + .5 * k); objC(g, X + Math.cos(a) * r * 1.9 * (1 - q), Y + Math.sin(a) * r * 1.9 * (1 - q), 1.4); objF(g, '#ffffff'); } g.globalAlpha = 1; return;
    }
    const r = e.r, cy = y + e.h - r, B = r < 8 ? 6 : r < 12 ? 10 : r < 17 ? 14 : 20, k = r / B, v = e.vx || 0, d = v ? sgn(v) : e.dir < 0 ? -1 : 1, ice = e.ice > 0, mine = !e.own && !e.wild, own = e.own ? W.ents.find(q => q.id === e.own) : null, tell = own && own.st === 2 ? clamp(own.tm / .5, 0, 1) : 0, hot = ice ? 0 : e.wild && Math.abs(v) > 25 ? 1 : own && (own.st === 1 || tell) && !(own.fz > 0) ? .5 + tell * .5 : 0, fast = clamp((Math.abs(v) - 50) / 80, 0, 1);
    if (e.gr) { objE(g, cx, y + e.h + .4, r * .8, 1.7); objF(g, 'rgba(10,30,90,.32)'); }
    if (fast && !ice) { g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const q = fr(t0 * 3.4 + i * .27); g.globalAlpha = (1 - q) * .7 * fast; objL(g, cx - d * (r + 2 + q * 16), cy - r * .7 + i * r * .46, cx - d * (r + 9 + q * 26), cy - r * .7 + i * r * .46, '#ffffff', 1.3); } g.globalAlpha = 1; }
    if (hot) { const n = r > 13 ? 7 : 5, j = t0 * (e.wild ? 22 : 9); for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 1.9 - .1, s = (.55 + .4 * hot) * (.8 + .25 * Math.sin(j + i * 2.1)) * (r > 13 ? 1.15 : .95), R = r - 1.5; g.save(); g.translate(cx + d * Math.cos(a) * R, cy + Math.sin(a) * R); if (d < 0) g.scale(-1, 1); g.rotate(a); put(g, grit(), -1.6 * s, -3.5 * s, s); g.restore(); } if (e.wild || tell) objGlow(g, cx + d * r * .8, cy, r + 8, '#ff5a3a', .35 * hot); }
    g.save(); g.translate(cx + (ice && e.ice < 1.5 ? Math.sin(t0 * 70) * (1 - e.ice / 1.5) : 0), cy); if (ice) putC(g, ball(B, 2), 0, 0, k); else { g.save(); g.rotate(e.rot || 0); putC(g, ball(B, mine ? 1 : 0), 0, 0, k); g.restore(); putC(g, shade(B), 0, 0, k); }
    if (ice) { if (e.ice < 1.5) { g.globalAlpha = 1 - e.ice / 1.5; g.beginPath(); g.moveTo(-r * .3, -r); g.lineTo(r * .1, -r * .3); g.lineTo(-r * .3, r * .2); g.lineTo(r * .2, r); g.moveTo(r * .1, -r * .3); g.lineTo(r * .8, 0); objS(g, '#0c3a7a', 1.2); g.globalAlpha = 1; } const q = fr(t0 * .5 + (e.id || 0) * .3); if (q < .3) objSparkle(g, r * .5, -r * .5, 4 * Math.sin(q / .3 * Math.PI), '#ffffff'); } g.restore();
    if (e.gr && Math.abs(v) > 30 && !ice) for (let i = 0; i < 5; i++) { const q = fr(t0 * 3 + i * .37), s = i & 1 ? 1 : -1; g.globalAlpha = 1 - q; objC(g, cx + d * r * .35 - d * q * (12 + i * 3), y + e.h - 1 - Math.sin(q * 3) * (5 + i * 1.5), 1.6 - q * .8); objF(g, i % 2 ? '#d8ecfa' : '#ffffff'); } g.globalAlpha = 1;
    objLight(cx, cy, r * 1.6 + 16, hot && e.wild ? '#ff9a7a' : '#d8f2ff', .5);
  };
}
