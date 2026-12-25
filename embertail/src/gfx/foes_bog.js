// ============================================================================
// gfx/foes_bog.js : the people of Gloamcap Marsh (sim/land10.js)
//   gulper     a rosy toad who carries a drum of cyan jelly on her back, and knows it
//   sporecap   a shrew, barefoot, under a puffball three sizes too big
//   dragonfly  a ferry: plank on top, four oars of glass, and a lance for a nose
//   leecher    a drop with teeth; every gulp makes it rounder and redder
// Origin of a creature is its feet, facing +x, as in foes.js. Everything is private to this block.
// Colour law: cyan back / cyan cloud = bounce or stand on it · red-orange = hurts · mint = spores, soft.
// ============================================================================
// old friends dress for the marsh: rose walkers, honey cousins, violet flyers; everybody wears a lily leaf
FOEC.bog = { p: ['#ffd4e2', '#f0719c', '#8a2856'], q: ['#fff0bc', '#ecb64a', '#8f5820'], r: ['#e0d2ff', '#9c7af0', '#46299a'] };
foeWear.bog = (g, ed) => {
  g.beginPath(); g.moveTo(.6, -1.6); g.lineTo(3.4, -4.6); g.bezierCurveTo(7.6, -3.4, 7.2, .6, 1.2, .8); g.bezierCurveTo(-5.6, 1, -8.2, -1.6, -6, -3.6); g.bezierCurveTo(-4, -5.2, -.6, -5.2, .8, -4.6); g.closePath(); objInk(g, objG(g, 0, -5, 0, 1, '#d6f58a', '#58a848'), ed, 1.7); g.lineCap = 'round'; for (const [x, y] of [[-5, -2.6], [-2.4, -.4], [3.6, -.8]]) objL(g, .4, -1.8, x, y, 'rgba(30,80,40,.6)', .6);
  for (const q of [-.9, 0, .9]) { g.save(); g.translate(-1.6, -3.4); g.rotate(q); g.beginPath(); g.moveTo(-1.2, 0); g.quadraticCurveTo(-2, -2.6, 0, -4.2); g.quadraticCurveTo(2, -2.6, 1.2, 0); g.closePath(); objInk(g, objG(g, 0, -4, 0, 0, '#ffffff', '#ff9cc4'), ed, 1.3); g.restore(); }
};
{
  const ED = '#1a0d22', CY = ['#f0fff8', '#54ecd4', '#149a9c', '#0c5a68'], RO = ['#ffd2dc', '#d4708e', '#6c2a50'], PALE = ['#fff6dc', '#f6d2a4', '#c98a78'], CR = ['#fffaf0', '#f2d8b8', '#a87870'], MINT = ['#f8fff8', '#a2fbe0', '#40cdb8'], VI = ['#cdb6ff', '#7450de', '#2f1a80'], LE = ['#f0aee6', '#8e3a9e', '#3c1356'], PK = ['#ffe8ee', '#ff9cba', '#c24a7a'], HOT = ['#ffe9a0', '#ff6a2a', '#d42a1a'], TON = ['#ffc0b8', '#f4485a', '#9a1836'];
  const fr = v => v - Math.floor(v), ez = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), dot = (g, x, y, r, c) => { objC(g, x, y, r > 0 ? r : 0); objF(g, c); };
  // bent limb: outline, then colour. kx,ky is the control point
  const limb = (g, c, w, x0, y0, kx, ky, x1, y1) => { g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(kx, ky, x1, y1); objS(g, ED, w + 1.9); objS(g, c, w); };
  const spiral = (g, x, y, r, t, c = ED) => { dot(g, x, y, r + .6, ED); dot(g, x, y, r, '#ffffff'); g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * .8 + t * 8, q = r * i / 13; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } objS(g, c, .75); };
  const dizzy = (g, x, y, r, t) => { for (let i = 0; i < 3; i++) { const q = t * 5 + i * TAU / 3; objSparkle(g, x + Math.cos(q) * r, y + Math.sin(q) * r * .3, 2.5, '#ffe27a'); } };
  // like foeReg, with this land's own colours, wherever the creature turns up; on a ceiling everything stands on its head
  function reg(type, f, walk, lc = '#4a3a6a') {
    DRAW[type] = (g, e, W, x, y, t) => {
      const w = e.w || EN[type].w, h = e.h || EN[type].h, d = e.dir < 0 ? -1 : 1, fz = e.fz > 0, id = Math.abs(e.id || 0) % 97; objTK(W); foeKO = e.dead || e.ko ? 1 : 0; foeW = W; foeLook(W, x + w / 2, y + h * .4, d); g.save(); if (e.bn > 0) g.globalAlpha *= clamp(1 - e.bn / .6, .06, 1); g.translate(x + w / 2, y + h);
      if (EN[type].walker && e.up && flowAt(W, x + w / 2, y + h / 2) === FL_ANTI) { g.translate(0, -h); g.scale(1, -1); foeLY *= -1; }
      if (walk && !foeKO) { const q = e.slope ? tAt(W, Math.floor((x + w / 2) / T), Math.floor((y + h - 1) / T)) : 0, r = objEase(W, e, q === SLR ? -.68 : q === SLL ? .68 : 0, 14); if (Math.abs(r) > .01) g.rotate(r); if (e.gr) { objE(g, 0, .4, w * .6, 1.5); objF(g, 'rgba(10,4,24,.3)'); } }
      if (d < 0) g.scale(-1, 1); f(g, e, fz ? 7.3 + id : t, id, x * d, W, x, y, d); g.restore(); if (fz) foeIce(g, e, x, y); if (!objLite) light(x + w / 2, y + h / 2, 34 + w, lc, .56);
    };
  }

  // ---------------------------------------------------------------- GULPER
  // the drum: tight jelly with rings that say "land in the middle"
  const drum = () => spr('bgDrum', 30, 26, g => {
    g.translate(15, 19); const p = () => { g.beginPath(); g.moveTo(-12.4, 3); g.bezierCurveTo(-14.4, -5, -9.4, -12.2, -.6, -12.2); g.bezierCurveTo(8.4, -12.2, 12.6, -5.4, 11.4, 3); g.quadraticCurveTo(0, 6.4, -12.4, 3); g.closePath(); };
    p(); objInk(g, objG(g, 0, -12, 0, 4, '#c8fff0', CY[1], CY[2], CY[3]), ED, 2.3); g.save(); p(); g.clip(); for (const [a, b, c] of [[10.6, 4.2, .5], [6.8, 2.5, .75], [3, 1, 1]]) { objE(g, -.6, -7.4, a, b); objS(g, `rgba(236,255,250,${c})`, 1.2); } objE(g, 0, 4.4, 13, 5); objF(g, 'rgba(8,60,90,.35)');
    for (const [x, y, r] of [[-8.4, -1, 1], [-4.4, 1, .8], [6.6, -.6, 1.1], [2.4, .8, .7]]) { objC(g, x, y, r); objS(g, 'rgba(220,255,248,.6)', .6); } g.restore(); g.beginPath(); g.moveTo(-9.6, -4); g.quadraticCurveTo(-8.4, -9.4, -3.4, -10.6); g.lineCap = 'round'; objS(g, '#ffffff', 1.7);
  });
  const gBody = () => spr('bgBody', 34, 22, g => {         // haunch, belly and the strap that holds the drum
    g.translate(17, 18); g.beginPath(); g.moveTo(-10.6, 0); g.bezierCurveTo(-14, -3, -13.6, -8.6, -9.6, -9.4); g.lineTo(8, -9.6); g.bezierCurveTo(12, -8, 12.4, -2, 9.4, 0); g.quadraticCurveTo(0, 1.6, -10.6, 0); g.closePath(); objInk(g, objG(g, 0, -10, 0, 1, RO[1], RO[1], RO[2]), ED, 2.3);
    objE(g, 4, -2, 7.4, 3.2); objF(g, PALE[1]); for (const [x, y, r] of [[-9, -5.4, 1.2], [-5.8, -3.4, .9], [-10, -2.4, .8], [-3, -5.6, 1]]) { dot(g, x, y, r, RO[0]); dot(g, x + .3, y + .3, r * .6, RO[1]); }
    g.beginPath(); g.moveTo(-12.2, -7.4); g.quadraticCurveTo(-2, -3.6, 9, -8); g.lineCap = 'round'; objS(g, ED, 3.8); objS(g, '#ffe08a', 1.9); g.beginPath(); g.moveTo(-11.4, -7.6); g.quadraticCurveTo(-2, -4.2, 8, -8.2); objS(g, '#fff8d0', .6);
  });
  const gHead = () => spr('bgHead', 26, 16, g => {         // upper half of the face, hinge at the back
    g.translate(8, 12); g.beginPath(); g.moveTo(-5.4, 1); g.bezierCurveTo(-6.4, -5.4, -1, -8.8, 4, -8.6); g.bezierCurveTo(10.4, -8.4, 14.6, -4, 13.6, .4); g.quadraticCurveTo(12.6, 2, 10, 1.4); g.quadraticCurveTo(3, .2, -5.4, 1); g.closePath(); objInk(g, objG(g, 0, -9, 0, 2, RO[0], RO[1], RO[1]), ED, 2.2); for (const [x, y, r] of [[-1.8, -3, 1], [.8, -1.6, .7], [-3.6, -.9, .7]]) dot(g, x, y, r, RO[0]); objE(g, 11.6, -2.6, .7, .5, .4); objF(g, ED); objE(g, 6.4, -7.2, 3.4, .8, .08); objF(g, 'rgba(255,255,255,.55)');
  });
  const gFoot = (g, x, y, c) => { objE(g, x, y - 1, 3.6, 1.5); objInk(g, c, ED, 1.7); for (const q of [-1.4, .6, 2.6]) dot(g, x + q + .6, y - .7, .9, c); };
  // toad eye: ball on a stalk of lid. o open, big size factor
  function gEye(g, x, y, r, o, big, t) {
    const R = r * big; if (foeKO) { objE(g, x, y, r + 1, r + .6); objInk(g, RO[1], ED, 1.8); foeEye(g, x, y, r, 1, ED); return; } objE(g, x, y + .5, R + 1.1, R + .8); objInk(g, RO[1], ED, 1.9); dot(g, x + .1, y, R, '#fffbe8'); objS(g, ED, .7);
    const px = x + foeLX * R * .34, py = y + foeLY * R * .3; if (big > 1.3) { dot(g, px, py, R * .36, ED); dot(g, px - R * .12, py - R * .14, R * .13, '#ffffff'); } else { dot(g, px, py, R * .66, '#ffb52e'); objE(g, px, py, R * .5, R * .3); objF(g, ED); dot(g, px - R * .24, py - R * .3, R * .18, '#ffffff'); }
    if (o < 1) { g.save(); objE(g, x, y, R + .7, R + .7); g.clip(); g.fillStyle = RO[1]; g.fillRect(x - R - 2, y - R - 2, R * 2 + 4, (R * 2 + 2) * (1 - o)); g.restore(); g.lineCap = 'round'; objL(g, x - R, y - R + (R * 2 + .4) * (1 - o), x + R, y - R + (R * 2 + .4) * (1 - o), ED, 1); }
  }
  reg('gulper', (g, e, t, id, wx, W) => {
    const st = foeKO ? 4 : e.fz > 0 && e.st > 1 ? 0 : e.st | 0, tl = e.tell || .55, k = st === 1 ? clamp((e.lt || 0) / tl, 0, 1) : 0, K = ez(k * 1.5), p = e.sq > 0 ? 1 - e.sq / .35 : 1, sq = p < 1 ? Math.cos(p * 9) * Math.exp(-p * 2.6) * .44 : 0, br = Math.sin(t * 2.3 + id), len = st === 2 || st === 3 ? e.len || 0 : 0, out = st === 2 ? 1 : 0;
    if (e.fl && !foeKO) { g.lineCap = 'round'; for (let i = 0; i < 2; i++) { const q = fr(t * .55 + i * .5); g.globalAlpha = (1 - q) * .7; g.beginPath(); g.ellipse(0, -9.6, 13 + q * 9, 2 + q * 1.4, 0, 0, TAU); objS(g, '#dcfff0', .9); } g.globalAlpha = 1; }
    g.save(); g.translate(-2.2 * K + out * 1.4 + (k > .5 ? Math.sin(t * 70) * .4 : 0), 0); g.scale(1 + sq * .5 + K * .05, 1 - sq - K * .07); if (st === 4 && !foeKO) g.rotate(Math.sin(t * 7) * .04);
    gFoot(g, -6, 0, RO[2]); gFoot(g, 8.6, 0, RO[2]); put(g, gBody(), -17, -18);
    const dw = 1 + (p < 1 ? Math.sin(p * 26) * .1 * (1 - p) : 0) + br * .008; put(g, drum(), -3 - 15 * dw, -3.4 - 19 / dw * (1 - sq * .25), dw, 1 / dw * (1 - sq * .25)); if (p < .9) { g.globalAlpha = 1 - p; for (const q of [0, .3]) { objE(g, -3, -12.6 - q * 6, 5 + (p + q) * 14, 1.4 + (p + q) * 3); objS(g, '#eafffa', 1.4); } g.globalAlpha = 1; }
    objE(g, -9.6, -3.8, 4.7, 3.9, -.25); objInk(g, objRG(g, -11, -6, 8, RO[0], RO[1], RO[2]), ED, 1.8); gFoot(g, -9.4, 0, RO[1]);
    // face: pouch, mouth, upper jaw, eyes
    const op = out ? 1 : st === 3 ? .55 : st === 4 ? .4 : 0, pu = K * .8 + (st ? 0 : .5 + .5 * br) * .34; objE(g, 6.4, -2.7 + op * .6, 6.6 + pu * 1.6, 2.8 + pu * 1.9); objInk(g, objG(g, 0, -6, 0, 1, PALE[0], PALE[1], PALE[2]), ED, 1.8);
    if (op) { objE(g, 7, -4.6, 6.4, 1.6 + op * 1.7); objInk(g, '#4a0c22', ED, 1.6); }
    g.save(); g.translate(1.6, -5.8 - op * 1.6 - K * .4); g.rotate(-op * .16 - K * .1); put(g, gHead(), -8, -12); if (K > .1) for (const s of [0, 1]) { objE(g, -1 + s * 9.4, -.6, 2.2 + K * 1.6, 1.6 + K * 1.3); objInk(g, mix(RO[1], '#ff8a8a', K), ED, 1.3); }
    if (!op) { g.lineCap = 'round'; g.beginPath(); g.moveTo(-3, .4); g.quadraticCurveTo(4, 2.6 - K * 1.2, 12.6, .2); objS(g, ED, 1.2); if (K > .2) { objE(g, 9.6, 1, 2.6 * K, 1.5 * K); objInk(g, TON[1], ED, 1.1); objGlow(g, 10, 1, 11, '#ff5a2a', .7 * K); } }
    const o = foeKO ? 1 : st === 1 || st === 2 ? 1 : p < 1 ? .12 : foeBlink(t, id) * (e.lt === undefined || e.tm < 5 ? .62 : .5), B = 1 + K * .95 + out * .5; if (st === 4 && !foeKO) { objE(g, 1, -8.4, 3.8, 3.6); objInk(g, RO[1], ED, 1.7); objE(g, 8, -8.4, 3.4, 3.2); objInk(g, RO[1], ED, 1.7); spiral(g, 1, -8.6, 2.6, t); spiral(g, 8, -8.6, 2.3, -t); } else { gEye(g, 8.2, -7.4 - K * 1.2, 2.3, o, B, t); gEye(g, 1.6, -7.8 - K * 1.4, 2.7, o, B, t); } g.restore();
    limb(g, RO[1], 2.4, 1.6, -3.4, 4.6, -3, 3.6, -1); gFoot(g, 4, 0, RO[1]);
    if (st === 4) { const s = foeKO ? 0 : Math.sin(t * 6) * .8; limb(g, TON[1], 2.2, 10, -5, 14.6, -5.4, 14.4, -1.6 + s); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(14.4, -1.8 + s); g.bezierCurveTo(14.4 + q * 5.6, -6.4 + s, 14.4 + q * 6.6, .8 + s, 14.4, -1.8 + s); objS(g, ED, 3.4); objS(g, TON[1], 1.7); } dot(g, 14.4, -1.8 + s, 1.9, ED); dot(g, 14.4, -1.8 + s, 1.3, TON[0]); if (!foeKO) dizzy(g, 5, -20, 8, t); }
    if (K > .3) { g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = -2.3 + i * .5, R = 13 + K * 3; objL(g, 5 + Math.cos(a) * R, -9 + Math.sin(a) * R, 5 + Math.cos(a) * (R + 3.4), -9 + Math.sin(a) * (R + 3.4), '#ffe27a', 1.3); } } g.restore();
    if (len > 1) {                                         // the tongue: a red whip on the way out, a wet ribbon on the way home
      const X = 9 + len, g0 = 7.4; g.lineCap = g.lineJoin = 'round'; if (out) { const j = Math.sin(t * 60) * .5; g.beginPath(); g.moveTo(g0, -4.4); g.quadraticCurveTo((g0 + X) / 2, -4 + j * 1.6, X - 3, -4); objS(g, ED, 6.4); objS(g, TON[1], 4.4); g.beginPath(); g.moveTo(g0 + 1, -5.4); g.lineTo(X - 5, -5); objS(g, TON[0], 1); objGlow(g, X - 3, -4, 15, '#ff4a2a', .75);
        for (const s of [-1, 1]) { objP(g, X - 5, -4 + s * 2, X - 8.6, -4 + s * 6.6, X - 1.4, -4 + s * 3); objInk(g, HOT[1], ED, 1.6); } dot(g, X - 3, -4, 4.7, ED); objC(g, X - 3, -4, 3.8); objF(g, HOT[2]); dot(g, X - 3.4, -4.5, 2.7, HOT[1]); dot(g, X - 4.2, -5.6, 1.1, '#fff4c8'); if (len > 20) for (let i = 0; i < 3; i++) { const q = fr(t * 6 + i / 3); g.globalAlpha = 1 - q; objL(g, X - 12 - q * 16, -10 + i * 4.4, X - 17 - q * 22, -10 + i * 4.4, '#ffffff', 1); } g.globalAlpha = 1; }
      else { const s = Math.min(3.4, len * .12), w = Math.sin(t * 22) * 1; g.beginPath(); g.moveTo(g0, -4.4); g.bezierCurveTo(g0 + len * .3, -5 + s + w, g0 + len * .6, -.4 - w * .4, X - 2, -1.6); objS(g, ED, 5); objS(g, '#eea0b0', 3.1); objE(g, X - 2, -1.8, 2.6, 1.8); objInk(g, '#f6bcc6', ED, 1.5); }
    }
  }, 0, '#2a7a80');

  // ---------------------------------------------------------------- SPORECAP
  const hood = () => spr('bgHood', 26, 26, g => {          // puffball with a torn hem, a crater on top and a dark doorway in front
    g.translate(13, 15); g.beginPath(); g.moveTo(-9.4, 3); g.bezierCurveTo(-11.6, -4.4, -7.6, -9.6, -3, -10.2); g.quadraticCurveTo(-2.4, -12, -.6, -11.8); g.quadraticCurveTo(1.4, -12, 1.8, -10.2); g.bezierCurveTo(7.4, -9.4, 11, -4, 9.4, 3); for (let i = 0; i < 6; i++) { const X = 9.4 - (i + 1) * 3.14; g.quadraticCurveTo(X + 1.7, 7.4 + (i % 2) * 1.2, X, 3.8); } g.closePath(); objInk(g, objRG(g, -3, -6, 18, CR[0], CR[1], CR[1], CR[2]), ED, 2.3);
    g.save(); g.clip(); for (const [x, y, r] of [[-6.6, -3.6, 1.7], [-3.4, -7, 1.3], [-7.4, .8, 1.3], [-3.4, -1.4, 1.5], [2, -7.8, 1.2], [-4, 3, 1.1], [6.4, -6.2, 1]]) { dot(g, x, y, r + .7, 'rgba(120,70,80,.55)'); dot(g, x, y, r, '#5be8cc'); dot(g, x - r * .3, y - r * .3, r * .4, '#ffffff'); } g.restore();
    objE(g, -.6, -11, 1.9, .9); objF(g, '#3a1a34'); objE(g, 4.2, -.2, 5.2, 5, .1); objInk(g, '#1c0d2a', CR[2], 1.5); objE(g, -5.6, -7.2, 2.4, 1, -.7); objF(g, 'rgba(255,255,255,.8)');
  });
  reg('sporecap', (g, e, t, id, wx) => {
    const st = foeKO ? 1 : e.st | 0, a = wx / 7 * TAU, wk = st ? 0 : 1, b = wk * Math.abs(Math.sin(a / 2)) * 1.5, sn = st ? Math.sin(t * 24) : 0, sw = wk * Math.sin(a / 2) * .09, o = foeBlink(t, id), N = objSince(foeW, e, st);
    g.lineCap = 'round'; g.beginPath(); g.moveTo(-6, -4 - b * .4); g.bezierCurveTo(-11, -1, -12.4, -6 + Math.sin(t * 3 + id) * 1.4, -15, -7.4 + Math.sin(t * 3.4 + id) * 1.8); objS(g, ED, 2.8); objS(g, '#f49a8a', 1.2);
    const leg = (x, s, c) => { const f = wk ? Math.sin(a / 2 + s) * 3.4 : 0, u = wk ? Math.max(0, Math.cos(a / 2 + s)) * 2.4 : 0; limb(g, c, 1.4, x, -5, x + f * .3 + 1, -3 - u, x + f, -1 - u); objE(g, x + f + 1.3, -1 - u, 2.9, 1.15, -u * .12); objInk(g, c, ED, 1.6); }; leg(1.6, Math.PI, '#c8645e'); leg(-2.4, 0, '#f49a8a');
    g.save(); g.translate(0, -8.4 - b); g.rotate(sw - .02 + (st ? .07 : 0)); const q = wk ? Math.cos(a) * .035 : sn * .012; g.scale(1 + q, 1 - q); put(g, hood(), -13, -15);
    // two bright eyes in the doorway, and the nose that does the thinking
    if (foeKO) { foeEye(g, 5.4, -1.4, 1.5, 1, '#ffe9c0'); foeEye(g, 2.2, -1.3, 1.8, 1, '#ffe9c0'); } else { foeEye(g, 6.3, -2, 1.6, st ? .55 : o, '#1c0d2a'); foeEye(g, 2.7, -2, 2.1, st ? .55 : o, '#1c0d2a'); }
    const L = st && !foeKO ? 8.2 + sn * .9 : 5.4, A = st && !foeKO ? -.42 + sn * .07 : .16 + Math.sin(a / 2) * .06; g.translate(4.6, 1.9); g.rotate(A); g.beginPath(); g.moveTo(0, -2.1); g.quadraticCurveTo(L * .5, -1.9, L, -.6); g.lineTo(L, .8); g.quadraticCurveTo(L * .5, 2.3, 0, 2.2); g.quadraticCurveTo(-2.6, 0, 0, -2.1); g.closePath(); objInk(g, objG(g, 0, -2, 0, 2, '#ffd8c6', '#f49a8a'), ED, 1.7); dot(g, L + .3, .1, 1.6, ED); dot(g, L + .3, .1, 1.1, '#ff5a7e'); dot(g, L, -.3, .4, '#ffffff'); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(L * .82, s * .7); g.quadraticCurveTo(L * .7, s * 2.4, L * .52, s * 2.9); objS(g, 'rgba(255,240,225,.8)', .45); }
    if (st && !foeKO) for (let i = 0; i < 2; i++) { const z = fr(t * 2.6 + i * .5); g.globalAlpha = Math.sin(z * Math.PI); g.beginPath(); g.arc(L + 7 - z * 4, -.4, 1.6 + z, -.9, .9); objS(g, '#ffffff', .9); } g.globalAlpha = 1; g.restore();
    if (!foeKO) for (let i = 0; i < 4; i++) { const z = fr(t * .7 + i / 4 + id * .1); g.globalAlpha = Math.sin(z * Math.PI) * .9; dot(g, -.8 - z * 5 * wk + Math.sin(z * 7 + i * 2) * 2.4, -20 - z * 11 - b, 1.3 - z * .5, '#9affe2'); } g.globalAlpha = 1;
  }, 1, '#5a7a70');
  // what she leaves: one bounce, soft as breath
  const cloudS = () => spr('bgCloud', 44, 34, g => {
    g.translate(22, 18); objPuff(g, [-9.4, 1.6, 5.6, -4.6, -4, 6.4, 3.6, -5, 6.6, 9.8, .8, 5.8, 3.4, 3.4, 6, -4, 3.8, 5.6], '#ffffff', '#8af6de', '#2fb8b4', '#0e5662'); objE(g, 0, -5.6, 10.4, 3.6); objF(g, 'rgba(255,255,255,.5)'); objE(g, 0, -6, 6, 1.9); objS(g, '#1ea6b4', 1.1); g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-4, 4); g.lineTo(0, .2); g.lineTo(4, 4); objS(g, '#0e5662', 4); objS(g, '#ffffff', 2);
  });
  DRAW.bogcloud = (g, e, W, x, y, t) => {
    objTK(W); const tm = e.tm || 0, lf = (e.life || 6) - tm, pop = tm < .28 ? .5 + ez(tm / .2) * .62 - ez((tm - .18) / .1) * .12 : 1, th = lf < 1 ? clamp(lf, 0, 1) : 1, id = e.id || 0, br = Math.sin(t * 3.4 + id) * .05, cx = x + 14, cy = y + 8; objHalo(g, cx, cy, 27, '#5df2e0', .45 * th);
    g.save(); g.globalAlpha *= lf < 1 ? (.3 + .7 * th) * (Math.sin(t * 34) > -.2 ? 1 : .55) : 1; if (e.g > 0) { g.translate(0, 2 * cy); g.scale(1, -1); } putC(g, cloudS(), cx, cy - .6, (pop + br) * (.62 + .38 * th), (pop - br) * (.62 + .38 * th)); g.restore();
    for (let i = 0; i < (V.fx > 1 ? 7 : 4); i++) { const a = t * (.8 + (i % 3) * .24) + i * 2.4, R = 16 + (i % 2) * 4, X = cx + Math.cos(a) * R, Y = cy + Math.sin(a) * R * .55; g.globalAlpha = th * (.55 + .45 * Math.sin(t * 5 + i)); dot(g, X, Y, 1.7, '#0e5662'); dot(g, X, Y, 1.1, '#c8fff0'); } g.globalAlpha = 1; objLight(cx, cy, 44, '#6af0d8', .6 * th);
  };

  // ---------------------------------------------------------------- DRAGONFLY
  const oar = () => spr('bgWing', 34, 14, g => {           // glass wing, root 2,7
    g.translate(2, 7); g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(8, -5.4, 24, -6, 29, -2.4); g.bezierCurveTo(31, 1, 26, 4.6, 18, 4.4); g.bezierCurveTo(10, 4.4, 4, 2.4, 0, 1); g.closePath(); g.lineJoin = 'round'; objS(g, ED, 2); objF(g, objG(g, 0, 0, 30, 0, 'rgba(220,255,250,.95)', 'rgba(150,240,240,.72)', 'rgba(196,240,255,.8)')); g.lineCap = 'round'; objL(g, 0, -.4, 27, -2.6, 'rgba(40,90,120,.75)', .9); objL(g, 1, .2, 20, 2.6, 'rgba(40,90,120,.5)', .6); for (let i = 0; i < 6; i++) objL(g, 6 + i * 3.6, -1.6 - i * .1, 8 + i * 3.4, 2 + (i < 4 ? .8 : 0), 'rgba(40,90,120,.38)', .5); objR(g, 23.4, -4.6, 3.6, 1.7, .6); objF(g, '#ff7ab8');
  });
  const deck = () => spr('bgDeck', 40, 12, g => {          // the plank you stand on: its top is y 4
    g.translate(20, 4); g.beginPath(); g.moveTo(-16.4, -1.4); g.quadraticCurveTo(-15, .1, -13, 0); g.lineTo(13, 0); g.quadraticCurveTo(15, .1, 16.4, -1.4); g.quadraticCurveTo(17.4, 2.6, 13.4, 4); g.lineTo(-13.4, 4); g.quadraticCurveTo(-17.4, 2.6, -16.4, -1.4); g.closePath(); objInk(g, objG(g, 0, 0, 0, 4, OBJ_CY[0], OBJ_CY[1], OBJ_CY[2]), ED, 2.2); g.lineCap = 'round'; objL(g, -13, .9, 13, .9, '#ffffff', 1.4); for (const q of [-9, -3, 3, 9]) objL(g, q, 2.2, q, 3.8, OBJ_CY[3], .8); objE(g, 0, 5.4, 3.4, 1.8); objInk(g, '#ffd84a', ED, 1.4);
  });
  const lance = () => spr('bgLance', 26, 10, g => { g.translate(2, 5); g.beginPath(); g.moveTo(0, -2.9); g.quadraticCurveTo(9, -2.4, 21, 0); g.quadraticCurveTo(9, 2.4, 0, 2.9); g.closePath(); objInk(g, objG(g, 0, 0, 21, 0, '#ffd45a', '#ff8a2a', '#f0361a', '#ffe9a0'), ED, 2); g.lineCap = 'round'; objL(g, 2, -1.3, 13, -.8, 'rgba(255,255,255,.85)', .9); for (const q of [4, 8.4, 12.4]) { g.beginPath(); g.moveTo(q, -2.3 + q * .08); g.lineTo(q + 1.2, 2.2 - q * .08); objS(g, 'rgba(120,16,10,.65)', .9); } });
  reg('dragonfly', (g, e, t, id, wx, W, x, y, d) => {
    const fz = e.fz > 0, st = foeKO || fz ? 0 : e.st | 0, P = W.P, ride = P && P.ride === e.id && !(e.dead), s1 = st === 1, s2 = st === 2, n = objSince(W, e, st), k = foeKO ? 0 : objEase(W, e, s1 ? .7 : s2 ? 1 : 0, 11), nx = e.nx || 0, ny = e.ny || 0, an = st && (nx || ny) ? clamp(Math.atan2(ny, Math.abs(nx) || .001), -1.45, 1.45) : 0, bob = st ? 0 : Math.sin(t * 3 + id) * .9, sh = e.sf > 0 ? Math.sin(t * 60) * 1.2 : s1 ? Math.sin(t * 66) * .5 * k : 0, fl = foeKO ? .3 : Math.sin(t * (st ? 62 : 30) + id);
    g.translate(sh, 0); const B = -4.4 + bob;
    // four oars, swept back in the dart; the two far ones behind everything
    const wing = (X, Y, r, sx, a) => { g.save(); g.translate(X, B + Y); g.rotate(r); g.globalAlpha *= a; put(g, oar(), -2 * sx, -7 * sx, sx); g.restore(); }, bk = s2 ? k : k * .3;
    for (let j = 0, m = st || V.fx > 1 && !fz && !foeKO ? 2 : 1; j < m; j++) { const z = (j ? -fl * 1.1 : fl) * .24, a = j ? .36 : 1; wing(4, -3, -.34 - z - bk * 2.3, .8, a * .85); wing(-3, -3, Math.PI + .36 + z - bk * .1, .8, a * .85); wing(5, 0, .62 + z + bk * 1.9, .86, a); wing(-4, 0, Math.PI - .4 - z + bk * .25, .86, a); }
    // tail: seven beads, trailing against the way it goes
    let tx = -7, ty = B, ta = Math.PI - (s2 ? an * .5 : -.12) - k * .06; for (let i = 0; i < 7; i++) { const r = 3 - i * .27, w = Math.sin(t * (st ? 12 : 3.4) - i * .6 + id) * (.09 + i * .012) * (1 - k * .5); ta += w + (st ? 0 : -.05); tx += Math.cos(ta) * (3.1 + k * .5); ty += Math.sin(ta) * 3.1; objE(g, tx, ty, r + .5, r, ta); objInk(g, i % 2 ? '#ffb8dc' : VI[1], ED, 1.6); } for (const q of [-.6, .6]) limb(g, '#ff7ab8', 1, tx, ty, tx + Math.cos(ta + q) * 3, ty + Math.sin(ta + q) * 3, tx + Math.cos(ta + q * .5) * 5, ty + Math.sin(ta + q * .5) * 5);
    for (const X of [-3, 1.4, 5.6]) { const q = st ? -2.4 : Math.sin(t * 4 + X) * .8; limb(g, VI[2], .9, X, B + 3, X + 2 + q * .3, B + 6.6, X + 1 + q, B + (st ? 5.4 : 8.6)); }
    putC(g, spr('bgThorax', 24, 14, g => { g.translate(12, 7); objE(g, 0, 0, 9.4, 4.8); objInk(g, objRG(g, -2, -3, 14, VI[0], VI[1], VI[1], VI[2]), ED, 2.2); for (const q of [-4.4, 0, 4.4]) { g.beginPath(); g.moveTo(q - .8, 4.2); g.quadraticCurveTo(q + 1, 1, q - .4, -2); objS(g, 'rgba(255,184,220,.8)', 1.1); } }), 0, B + .6);
    put(g, deck(), -20, -14 + (ride ? .5 : 0));
    // head and lance turn to the next spot
    g.save(); g.translate(14.4, B + 2); g.rotate(an * k); limb(g, VI[1], 3.4, -5, -1.4, -3, 0, 0, 0); const L = .34 + k * .66 + (s1 ? Math.sin(t * 40) * .05 : 0); if (k > .1) objGlow(g, 14 * L + 6, .4, 20, '#ff5a1e', .8 * k); g.save(); g.translate(5.4, 1); put(g, lance(), -2 * L, -5 * (.7 + k * .3), L, .7 + k * .3); if (k < .6) { g.globalAlpha *= 1 - k / .6; objP(g, 0, -2, 20 * L, 0, 0, 2); objF(g, '#c8b8e8'); } g.restore();
    objE(g, 1.4, .3, 5, 4.4); objInk(g, objRG(g, 0, -2, 9, VI[0], VI[1], VI[2]), ED, 2); const EY = (X, Y, r) => { dot(g, X, Y, r + .8, ED); dot(g, X, Y, r, objLite ? '#ff8ac4' : '#ff8ac4'); if (foeKO) { foeEye(g, X, Y, r * .8, 1, ED); return; } objE(g, X, Y, r * .82, r * .82); objF(g, '#ffd6ea'); if (ride && !st) { g.beginPath(); g.moveTo(X - r * .7, Y + .6); g.quadraticCurveTo(X, Y - r * .9, X + r * .7, Y + .6); objS(g, ED, 1.1); return; } const h = s1 || s2; dot(g, X + (h ? r * .34 : foeLX * r * .34), Y + (h ? 0 : foeLY * r * .3), r * (h ? .42 : .5), ED); dot(g, X + (h ? r * .2 : foeLX * r * .34 - r * .18), Y - r * .3, r * .22, '#ffffff'); if (h) foeBrow(g, X, Y - r * .86, r * .9, r * .3, ED, 1.4); }; EY(4.2, -1.8, 2.5); EY(-.1, -2.2, 3.3); g.restore();
    if (e.sf > 0) for (let i = 0; i < 5; i++) { const q = fr(t * 3 + i * .23), a = i * 1.26; g.globalAlpha = 1 - q; dot(g, Math.cos(a) * (12 + q * 12), B + Math.sin(a) * 5 + q * 8, 1.3, '#dff8ff'); } g.globalAlpha = 1;
    if (s2) { g.lineCap = 'round'; const v = Math.min(1, Math.hypot(e.vx || 0, e.vy || 0) / 190); for (let i = 0; i < 4; i++) { const q = fr(t * 5 + i * .29), c = Math.cos(an), s = Math.sin(an), X = -18 - q * 20, Y = -9 + i * 4; g.globalAlpha = (1 - q) * v * .8; objL(g, X * c - Y * s * .3, X * s + Y, (X - 12) * c - Y * s * .3, (X - 12) * s + Y, '#e8ffff', 1.2); } g.globalAlpha = 1; }
    if (s1 && !foeKO) { const c = Math.cos(an), s = Math.sin(an); g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const q = fr(t * 2.4 - i * .2), R = 40 + i * 9, X = R * c, Y = B + R * s; g.globalAlpha = .35 + .65 * (1 - q); g.beginPath(); g.moveTo(X - c * 3 - s * 3.6, Y - s * 3 + c * 3.6); g.lineTo(X + c * 1.6, Y + s * 1.6); g.lineTo(X - c * 3 + s * 3.6, Y - s * 3 - c * 3.6); objS(g, '#06304a', 4); objS(g, OBJ_CY[1], 2); } g.globalAlpha = 1; }
    if (e.ride && !st && !ride && P && !foeKO && !fz) objHint(g, 0, -22, 1, t, clamp((110 - Math.hypot(P.x - x, P.y - y)) / 40, 0, 1));
  }, 0, '#4a6ab0');

  // ---------------------------------------------------------------- LEECHER
  // round mouth with a ring of teeth, centre 0,0, looking along +x. o 0 closed … 1 wide
  function maw(g, r, o, t) { const q = r * (.35 + o * .65); objE(g, 0, 0, q * .72, q); objInk(g, '#ff4a5a', ED, 1.7); objE(g, .3, 0, q * .5, q * .74); objF(g, '#4a0818'); const n = 8; g.fillStyle = '#fff6dc'; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU + t * .8, c = Math.cos(a), s = Math.sin(a); g.moveTo(.3 + (c - s * .34) * q * .54, (s + c * .34) * q * .8); g.lineTo(.3 + c * q * .26, s * q * .38); g.lineTo(.3 + (c + s * .34) * q * .54, (s - c * .34) * q * .8); } g.fill(); }
  const ramp = (k, i) => mix(LE[i], ['#ffb49a', '#f03a34', '#7c0c20'][i], k);
  // a fat bag of leech: centre 0,0
  function sac(g, rx, ry, c, r = 0) { g.save(); g.rotate(r); objE(g, 0, 0, rx, ry); objInk(g, c[1], ED, 2.1); g.save(); objE(g, 0, 0, rx, ry); g.clip(); objE(g, rx * .1, ry * .5, rx * 1.1, ry * .8); objF(g, rgba(c[2], .45)); g.lineCap = 'round'; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(i * rx * .42, -ry); g.quadraticCurveTo(i * rx * .42 + rx * .16, 0, i * rx * .42, ry); objS(g, rgba(c[2], .6), .8); } g.restore(); objE(g, -rx * .3, -ry * .5, rx * .36, ry * .18, -.3); objF(g, 'rgba(255,255,255,.75)'); g.restore(); }
  let cling = null;                                        // the one that sits on Cinder is painted after him, see below
  function bogCling(g, W, e, x, y, t) {
    const k = clamp((e.tm || 0) / (e.bite || 3), 0, 1), l = (e.bite || 3) - (e.tm || 0), hot = l < 1.05 ? .5 + .5 * Math.sin(t * 28) : 0, d = e.dir < 0 ? -1 : 1, gulp = Math.max(0, Math.sin(t * (6 + k * 8))), z = Math.min(1, (e.tm || 0) / .16), r = 4.6 + k * 4.4, c = [0, 1, 2].map(i => ramp(Math.min(1, k * .9 + hot * .3), i)); foeLX = 1; foeLY = .2;
    g.save(); g.translate(x + 6, y + 9); g.scale(d, 1); if (hot) objGlow(g, -5, -5, 22, '#ff3a1e', hot * .9); g.scale(z, z); g.lineCap = 'round'; const w = Math.sin(t * 9) * 1.6; limb(g, c[1], 2, -5 - r * .9, -6 - k * 2, -10 - r, -6 + w - k * 3, -11 - r, -10 - w - k * 3);
    limb(g, c[1], 4 + gulp * 1.4, -3, -4, 0, -4, 2.6, -1.6); g.save(); g.translate(3.4, -1); g.rotate(.7); objE(g, 0, 0, 2.6, 3.2); objInk(g, '#ff5a5e', ED, 1.6); g.restore(); g.save(); g.translate(-5.2 - k * 2, -6 - k * 2.6); sac(g, r * (1 + gulp * .07), r * .86 * (1 - gulp * .05), c, .35); if (k > .35) objGlow(g, 0, 0, r * 1.5, '#ff5a3a', (k - .35) * .8); foeEye(g, r * .5, -r * .34, 1.7, .5 + k * .3, ED, '#ffd23a'); foeEye(g, r * .06, -r * .46, 2, .5 + k * .3, ED, '#ffd23a'); foeBrow(g, r * .5, -r * .34 - 1.9, 1.5, -.5, ED, 1.2); foeBrow(g, r * .02, -r * .46 - 2.2, 1.8, .6, ED, 1.2); g.restore();
    if (l < 1.05) for (let i = 0; i < 4; i++) { const a = -1.57 - .9 + i * .5, R = 14 + r * .6 + hot * 2; objL(g, -6 + Math.cos(a) * R, -7 + Math.sin(a) * R, -6 + Math.cos(a) * (R + 3.6), -7 + Math.sin(a) * (R + 3.6), i & 1 ? '#ffe27a' : '#ff6a3a', 1.5); } g.restore();
    const P = W.P, q = .5 + .5 * Math.sin(t * (l < 1.05 ? 20 : 10)); putC(g, mechDashS(), P.x + 5, P.y - 24, .62 + q * .12); light(x + 6, y + 6, 30 + k * 14, '#ff5a4a', .5);
  }
  { const f = Hero.draw; Hero.draw = function (g, W, x, y, dt) { f.call(this, g, W, x, y, dt); if (cling) { const [e, X, Y, t] = cling; cling = null; if (W.ents.includes(e)) { g.save(); bogCling(g, W, e, X, Y, t); g.restore(); } } }; }
  reg('leecher', (g, e, t, id, wx, W, x, y) => {
    const st = foeKO ? 3 : e.st | 0, tm = Math.max(0, e.tm || 0), fz = e.fz > 0;
    if (st < 2) {                                          // on the ceiling: a drop that would like to be mistaken for a fruit
      const k = st ? clamp(tm / (e.tell || .45), 0, 1) : 0, K = ez(k * 1.3), br = Math.sin(t * 1.7 + id), L = 11 + br * .35 + K * 9, r = 4.6 + br * .15 - K * .4, sw = st ? Math.sin(t * 58) * (.02 + k * .05) : Math.sin(t * 1.1 + id) * .06; g.translate(0, -14); g.rotate(sw); objE(g, 0, .7, 4, 1.7); objInk(g, LE[2], ED, 1.8);
      g.beginPath(); g.moveTo(-2.5, .6); g.bezierCurveTo(-1.5 + K * .4, L * .4, -r - .8, L * .42, -r - .2, L - 2); g.bezierCurveTo(-r, L + 3.2, r, L + 3.2, r + .2, L - 2); g.bezierCurveTo(r + .8, L * .42, 1.5 - K * .4, L * .4, 2.5, .6); g.closePath(); objInk(g, objG(g, 0, 0, 0, L + 2, LE[2], LE[1], LE[1]), ED, 2.2); g.save(); g.clip(); g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const Y = L * .34 + i * L * .19; g.beginPath(); g.moveTo(-6, Y); g.quadraticCurveTo(0, Y + 2.4, 6, Y); objS(g, 'rgba(50,10,80,.55)', .9); } objE(g, 3.4, L - 2, 2.4, 6); objF(g, 'rgba(40,8,70,.35)'); g.restore(); objE(g, -r * .5, L * .5, .9, 1.9, .2); objF(g, 'rgba(255,255,255,.75)');
      if (st) { g.save(); g.translate(0, L + 1); g.rotate(Math.PI / 2); maw(g, 5.2, .25 + K * .75, t * 4); g.restore(); foeEye(g, 2.5, L - 5.4, 1.9, 1, ED, '#ffd23a'); foeEye(g, -1.9, L - 5.4, 2.1, 1, ED, '#ffd23a'); foeBrow(g, 2.7, L - 7.9, 1.6, -.6, ED, 1.3); foeBrow(g, -2.1, L - 8.1, 1.8, .6, ED, 1.3); objGlow(g, 0, L + 1, 14, '#ff4a2a', K * .7); }
      else { for (const [X, r] of [[2.3, 1.4], [-1.7, 1.6]]) { g.beginPath(); g.arc(X, L - 4.6, r, .25, Math.PI - .25); objS(g, '#ffd0f4', .9); } g.beginPath(); g.moveTo(-1.4, L + .6); g.quadraticCurveTo(0, L - .2, 1.4, L + .6); objS(g, '#ff7a8a', 1.4); const q = fr(t * .45 + id * .3); if (q < .75 && !fz) { const Y = L + 1.8 + (q < .3 ? 0 : Math.pow((q - .3) * 5, 2) * 5), z = Math.min(1, q / .3) * (1 - Math.max(0, q - .6) * 6); objE(g, 0, Y + 1.2 * z, 1 * z, 1.7 * z); objInk(g, '#d8b8ff', ED, 1); } } return;
    }
    if (st === 2) {                                        // falling, mouth first
      const s = clamp((e.vy || 0) / 420, .1, .6); g.translate(0, -6); g.beginPath(); g.moveTo(-5.2, 1); g.bezierCurveTo(-6 + s * 2, -7, -2, -10 - s * 14, Math.sin(t * 30) * 2, -14 - s * 16); g.bezierCurveTo(2, -10 - s * 14, 6 - s * 2, -7, 5.2, 1); g.quadraticCurveTo(0, 6, -5.2, 1); g.closePath(); objInk(g, objG(g, 0, -20, 0, 4, LE[2], LE[1], LE[1]), ED, 2.2); objE(g, -2.4, -4, 1, 3, .2); objF(g, 'rgba(255,255,255,.7)'); g.save(); g.translate(0, 2.6); g.rotate(Math.PI / 2); maw(g, 5.6, 1, t * 6); g.restore(); foeEye(g, 2.7, -3.4, 1.9, 1, ED, '#ffd23a'); foeEye(g, -1.9, -3.4, 2.1, 1, ED, '#ffd23a'); objGlow(g, 0, 4, 15, '#ff4a2a', .6);
      g.lineCap = 'round'; for (const X of [-7.4, 7.4]) { const q = fr(t * 6 + X); g.globalAlpha = 1 - q; objL(g, X, -10 - q * 8, X, -17 - q * 12, '#ffffff', 1.1); } g.globalAlpha = 1; return;
    }
    if (st === 4) { if (!fz) cling = [e, x, y, t]; return; }
    if (st === 5) {                                        // full: a pink balloon on a stroll, the very picture of contentment
      const a = wx / 9 * TAU, b = Math.abs(Math.sin(a)) * 1.1, sq = 1 + Math.sin(t * 4 + id) * .03; limb(g, PK[1], 2.2, -7, -4, -11, -2, -13, -5 + Math.sin(t * 5) * 1.6); g.save(); g.translate(0, -7.6 - b); g.scale(sq, 2 - sq); sac(g, 9, 7.8, PK); g.lineCap = 'round'; for (const [X, r] of [[6, 1.6], [1.6, 1.9]]) { g.beginPath(); g.moveTo(X - r, -1.6); g.quadraticCurveTo(X, -4.2, X + r, -1.6); objS(g, ED, 1.2); } g.beginPath(); g.moveTo(2, 1.4); g.quadraticCurveTo(4, 3.6, 6, 1.2); objS(g, ED, 1.1); for (const X of [-1.6, 8]) { objE(g, X, .8, 1.5, 1); objF(g, 'rgba(240,60,110,.55)'); } g.restore();
      const q = fr(t * .5 + id * .1); g.globalAlpha = Math.sin(q * Math.PI); objC(g, 9 + q * 5, -14 - q * 12, 1.2 + q); objS(g, '#ffe0ec', .9); g.globalAlpha = 1; return;
    }
    // crawling: it feels its way with an open mouth
    const a = wx / 11 * TAU + id, h = .5 + .5 * Math.sin(a), ln = !foeKO && st === 3 && tm < .3 ? 1 - tm / .3 : 0, s = Math.sin(t * 3.2 + id); g.save(); g.scale(1 + ln * .4, 1 - ln * .45); g.lineCap = g.lineJoin = 'round'; const X0 = -10 + h * 2.6, HX = 6.4 - h * 1.2, HY = -8.6 - s * 1.2, pth = () => { g.beginPath(); g.moveTo(X0, -2.4); g.bezierCurveTo(-6 + h * 2, -4 - h * 7, -1, -2.4 - h * 1.6, 2.4, -3); g.quadraticCurveTo(6.6, -3.2, HX, HY); }; pth(); objS(g, ED, 9); pth(); objS(g, LE[1], 6.7); pth(); g.save(); g.translate(-.4, -1.6); pth(); objS(g, LE[0], 1.3); g.restore();
    for (let i = 0; i < 4; i++) { const q = i / 4, X = X0 + q * 13; dot(g, X, -2.4 - Math.sin(q * 3.1) * h * 3.4, .8, '#ffb0e8'); }
    g.save(); g.translate(HX, HY); g.rotate(s * .16 - .1); objE(g, 0, 0, 4.8, 4.5); objInk(g, objRG(g, -1, -2, 8, LE[0], LE[1], LE[1]), ED, 2); g.save(); g.translate(4, 1); maw(g, 4.4, foeKO ? .4 : .55 + .45 * Math.sin(t * 7), t * 3); g.restore(); { const o = foeKO ? 1 : foeBlink(t, id), c = foeKO ? '#ffd8f6' : ED; foeEye(g, 1.8, -2.9, 1.7, o, c, '#ffd23a'); foeEye(g, -1.8, -2.7, 2, o, c, '#ffd23a'); } if (!foeKO) { foeBrow(g, 2, -5.4, 1.4, -.4, ED, 1.1); foeBrow(g, -2, -5.4, 1.7, .5, ED, 1.1); } g.restore(); g.restore();
  }, 0, '#7a3a6a');
}
