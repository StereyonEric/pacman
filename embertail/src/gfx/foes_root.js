// ============================================================================
// gfx/foes_root.js : who lives in the Underroot (sim/deep1.js)
//   mole      the peeker. Velvet coat, enormous pink hands and an admiral's hat folded from somebody's
//             lost newspaper: its brim is why he never looks up. All of his burrows are always drawn;
//             the one that trembles is the one he will come out of.
//   moleclod  what he throws
// Everything is private to this block.
// ============================================================================
// old friends down here: coral, orchid and lilac, which neither green air nor brown earth can swallow, and a lost thimble for a hat
FOEC.root = { p: ['#ffe2cc', '#f7946e', '#99412f'], q: ['#ffd6ec', '#e272b0', '#7c2a62'], r: ['#ece6ff', '#ac9af2', '#4c3c9c'] };
foeWear.root = (g, ed) => {
  g.beginPath(); g.moveTo(-3.7, .4); g.lineTo(-2.9, -4.6); g.quadraticCurveTo(0, -7.6, 2.9, -4.6); g.lineTo(3.7, .4); g.closePath(); objInk(g, objG(g, -3, 0, 3, 0, '#ffffff', '#c6d2de', '#7c8aa0'), ed, 1.8);
  for (const [x, y] of [[-1.7, -4.4], [.5, -5], [2, -4], [-1.9, -2.7], [0, -3.1], [1.9, -2.5]]) { objE(g, x, y, .55, .5); objF(g, 'rgba(62,74,100,.65)'); } objR(g, -4.4, -.9, 8.8, 2, 1); objInk(g, objG(g, -4, 0, 4, 0, '#ffe9b0', '#e2a94c', '#a06a24'), ed, 1.5);
};
{
  const ED = '#1c0e13', E2 = '#17102c', PI = ['#ffd2d0', '#f58e98', '#a64460'], cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ez = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  const clods = (g, L) => { for (const [x, y, r, a] of L) { objE(g, x, y, r * 1.15, r, a || 0); objF(g, 'rgba(58,28,32,.55)'); objE(g, x - .4, y - .5, r * .85, r * .62, a || 0); objF(g, '#d9a684'); } };
  // his front door, shut: a heap of fresh, paler earth. 0,0 = the floor in the middle
  const heap = () => spr('molHeap', 34, 17, g => {
    g.translate(17, 13); g.beginPath(); g.moveTo(-14, .8); g.quadraticCurveTo(-12.4, -2.6, -9.4, -2.8); g.quadraticCurveTo(-8.2, -6, -4.6, -6); g.quadraticCurveTo(-1.6, -8.8, 2.2, -7.4); g.quadraticCurveTo(5.4, -7.2, 6.6, -4.6); g.quadraticCurveTo(10, -4.8, 11, -2.2); g.quadraticCurveTo(13.4, -1.8, 14, .8); g.quadraticCurveTo(7, 2.4, 0, 1.6); g.quadraticCurveTo(-8, 2.6, -14, .8); g.closePath(); objInk(g, objG(g, 0, -8, 0, 1, '#d6a283', '#a06a56', '#603a38'), ED, 2.2);
    g.save(); g.clip(); clods(g, [[-9, -1, 1.5], [-4.4, -3.6, 1.7, .4], [1.4, -5.4, 1.8], [5.6, -2.6, 1.6, .5], [9.6, -.8, 1.3], [-1, -.8, 1.4], [-6.8, .4, 1]]); g.restore(); objC(g, 3.4, -1.2, 1.7); objInk(g, '#8fc4d8', ED, 1); for (const [x, y] of [[2.8, -1.6], [4, -1.6], [2.8, -.7], [4, -.7]]) { objC(g, x, y, .3); objF(g, ED); }      // somebody's lost button
  });
  // the same door, open: back rim with the dark hole, then the lip that he leans on
  const rimB = () => spr('molRimB', 38, 14, g => { g.translate(19, 11); g.beginPath(); g.moveTo(-15, .6); g.quadraticCurveTo(-14, -4.4, -9.6, -4.6); g.quadraticCurveTo(-5, -7.4, 0, -6.4); g.quadraticCurveTo(6, -7.4, 9.6, -4.4); g.quadraticCurveTo(14, -4.2, 15, .6); g.closePath(); objInk(g, objG(g, 0, -7, 0, 0, '#c28e72', '#7c4e44'), ED, 2.2); objE(g, 0, -2.6, 10.6, 3.2); objF(g, '#14080c'); });
  const rimF = () => spr('molRimF', 38, 16, g => {
    g.translate(19, 11); const p = () => { g.beginPath(); g.moveTo(-15, .8); g.quadraticCurveTo(-14.4, -4, -11, -4.2); g.quadraticCurveTo(-9.4, -1.4, -5, -1.6); g.quadraticCurveTo(-2, -.4, 1.4, -1.4); g.quadraticCurveTo(6.4, -.8, 9.4, -2.4); g.quadraticCurveTo(11, -4.4, 13, -3.6); g.quadraticCurveTo(15, -2.4, 15, .8); g.quadraticCurveTo(8, 2.4, 0, 1.6); g.quadraticCurveTo(-8, 2.6, -15, .8); g.closePath(); };
    p(); objInk(g, objG(g, 0, -4, 0, 1, '#dcab8c', '#a06a56', '#6c4240'), ED, 2); g.save(); p(); g.clip(); clods(g, [[-11, -1.6, 1.6], [-6, .3, 1.2], [3.4, .2, 1.3], [9.6, -.6, 1.5], [12.6, -1.4, 1.2]]); g.restore();
  });
  const COAT = ['#97a0f4', '#5a60c0', '#2b2a6c'];
  const body = () => spr('molBody', 26, 28, g => {       // pivot 12,24 = the middle of him, at the floor
    g.translate(12, 24); g.beginPath(); g.moveTo(-7.4, 2); g.bezierCurveTo(-9.6, -5, -7.8, -14.6, .4, -14.8); g.bezierCurveTo(7, -14.8, 8.6, -8, 7.6, 2); g.closePath(); objInk(g, objRG(g, -2.6, -10, 17, COAT[0], COAT[1], COAT[1], COAT[2]), E2, 2.3); g.save(); g.clip(); objE(g, 3.4, .6, 5.6, 5.8); objF(g, '#d4d6fa');
    g.lineCap = 'round'; g.strokeStyle = 'rgba(52,50,120,.4)'; g.lineWidth = .9; for (const [x, y] of [[-5.6, -7], [-6.4, -3.6], [-3.6, -4.8], [-4.4, -1]]) { g.beginPath(); g.moveTo(x - .9, y - .9); g.lineTo(x, y + .6); g.lineTo(x + 1, y - .7); g.stroke(); } g.restore(); objE(g, -3.6, -11.6, 2.4, 1.1, -.6); objF(g, 'rgba(255,255,255,.55)');
  });
  const snout = () => spr('molSnout', 18, 14, g => {     // pivot 5,8
    g.translate(5, 8); g.beginPath(); g.moveTo(-3, -3.4); g.quadraticCurveTo(3, -4.8, 7.4, -1.6); g.quadraticCurveTo(8.6, 1.4, 5, 2.8); g.quadraticCurveTo(0, 4.4, -3.4, 2.4); g.closePath(); objInk(g, objG(g, 0, -4, 0, 4, '#f0efff', '#cfd0f6', '#9a9ad8'), E2, 1.9); objE(g, -2.6, -.5, 2.7, 2.7); objF(g, '#d9daf9'); objE(g, 7.4, -1.2, 2.4, 2.1); objInk(g, objRG(g, 6.8, -2, 3.4, '#ffe3e0', '#ff8c9c', '#c44a6c'), E2, 1.7); objE(g, 6.7, -2, .8, .55); objF(g, '#ffffff');
  });
  const hand = () => spr('molHand', 15, 13, g => {       // a spade with four cream nails. pivot 5,6 = the wrist, fingers along +x
    g.translate(5, 6); for (const [x, y, a] of [[6, -3, -.35], [7.4, -1, -.1], [7.4, 1.3, .15], [6, 3.2, .4]]) { g.save(); g.translate(x, y); g.rotate(a); objR(g, -1.4, -1, 4, 2, 1); objInk(g, '#fff1d6', E2, 1.4); g.restore(); } g.beginPath(); g.moveTo(-3, -2); g.quadraticCurveTo(2, -5, 6.4, -3.6); g.quadraticCurveTo(8.4, 0, 6.4, 3.8); g.quadraticCurveTo(2, 5, -3, 2); g.closePath(); objInk(g, objRG(g, 1, -2, 8, PI[0], PI[1], PI[2]), E2, 1.9); objE(g, 2, -1.8, 2, .9, -.2); objF(g, 'rgba(255,255,255,.6)');
  });
  const hat = () => spr('molHat', 28, 18, g => {         // pivot 14,14 = middle of the brim's fold
    g.translate(14, 14); objP(g, -7, -1, 0, -11.4, 7, -1); objInk(g, objG(g, -5, 0, 5, 0, '#fffdf2', '#efe2cc', '#c8b6ac'), E2, 2); objL(g, 0, -10, 0, -1, 'rgba(110,90,110,.55)', .8); g.beginPath(); g.moveTo(-11.4, -2.6); g.quadraticCurveTo(-5, .6, 0, -.6); g.quadraticCurveTo(6, .2, 11.4, -3.4); g.lineTo(8.4, 1.8); g.quadraticCurveTo(0, 3.6, -8.4, 2); g.closePath(); objInk(g, objG(g, 0, -3, 0, 3, '#ffffff', '#f4e8d2', '#d2c0ae'), E2, 2);
    g.globalAlpha = .55; for (const [x, y, w] of [[-7.4, .4, 5], [-1, 1.4, 5], [4.8, .4, 3.6], [-6, 1.5, 3.4], [-2.8, -4.4, 1.8], [1.4, -3.4, 2.8], [1.4, -5.2, 1.6]]) objL(g, x, y, x + w, y, '#7c6c86', .55); g.globalAlpha = 1; objE(g, .2, -1.9, 1.7, 1.5); objInk(g, '#ff8ab0', E2, 1.1);
  });
  const clodS = () => spr('molClod', 16, 16, g => {
    g.translate(8, 8); const L = [[-2.6, -1.4, 2.7], [1.4, -2.5, 2.9], [3, .8, 2.6], [.4, 2.7, 2.9], [-2.7, 1.6, 2.6], [0, 0, 3.6]], all = (d, c) => { g.beginPath(); for (const [x, y, r] of L) { g.moveTo(x + r + d, y); g.arc(x, y, r + d, 0, TAU); } g.fillStyle = c; g.fill(); }; all(1.7, '#2a0c0a'); all(.8, '#ff8a4a'); all(0, objRG(g, -1.6, -2, 8, '#ffd8a8', '#cf8258', '#71382e'));
    clods(g, [[-2, 1.8, 1], [2.2, -.6, 1.1], [.8, 3.2, .7]]); g.lineCap = 'round'; for (const a of [-.6, 0, .6]) { g.save(); g.translate(-.6, -4.4); g.rotate(a); objL(g, 0, .6, 0, -2.4, '#2a0c0a', 2.2); objL(g, 0, .6, 0, -2.4, '#a8e672', 1); g.restore(); }
  });
  const sprout = (g, t, id, amp) => { const s = Math.sin(t * 2.1 + id) * .12 + amp; g.save(); g.translate(-1.6, -7); g.rotate(s); g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 1); g.quadraticCurveTo(-.6, -2, 0, -4.4); objS(g, ED, 2.4); objS(g, '#8fcf6c', 1.1); for (const q of [-1, 1]) { g.save(); g.translate(0, -4); g.rotate(q * (.95 + s * .5)); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-1.9, -2.4, 0, -4.8); g.quadraticCurveTo(1.9, -2.4, 0, 0); objInk(g, q < 0 ? '#c9f59a' : '#8fd66e', ED, 1.3); g.restore(); } g.restore(); };
  // him, feet at 0,0 (the floor), facing +x. ko: the whole mole, tumbling
  function mole(g, e, t, st, W) {
    const tm = Math.max(0, e.tm || 0), id = e.id || 0, ko = foeKO, see = e.see > .03 && st > 2 && st < 6; let sy = 1 + Math.sin(t * 3.4 + id) * .02, lean = 0, hatY = 0, hatR = 0, o = foeBlink(t, id), arm = 0, bob = 0;
    if (st === 2) { sy = 1.2; hatY = 3.4 * (1 - tm / .14); o = 1; } else if (st === 3) { const k = cl(1 - tm / .22); sy += Math.sin(k * 7) * .13 * k; hatY = -Math.sin(cl(tm / .22) * Math.PI) * 3.2; const s = Math.sin(tm * 9); if (!see && tm < .55) { foeLX = s; foeLY = .1; } lean = s * .07; }
    else if (st === 4) { arm = ez(tm / .26); const q = cl((tm - .3) / .2); lean = -.24 * arm - q * .1 + Math.sin(t * 60) * .02 * q; sy = 1 + arm * .06; hatR = -.12 * arm; } else if (st === 5) { const k = cl(tm / .12); arm = 1 - k; lean = lerp(-.3, .3, ez(k)) * (1 - cl((tm - .16) / .16)); hatR = .22 * Math.sin(k * 3.1); bob = tm > .24 ? Math.abs(Math.sin((tm - .24) * 15)) * 1.1 : 0; } else if (st === 6) { sy = .88; hatY = -7 * cl(tm / .14); o = 1; }
    if (ko) { lean = 0; hatY = -5; for (const s of [-1, 1]) { g.save(); g.translate(s * 3.4, .6); g.rotate(Math.PI / 2 + Math.sin(t * 24 + s) * .5); g.scale(.7, .7); put(g, hand(), -5, -6); g.restore(); } }
    g.save(); g.rotate(lean); g.translate(0, -bob); g.scale(2 - sy, sy); put(g, body(), -12, -24);
    const watch = st === 5 && tm > .2; if (watch && !ko) { foeLX = .9; foeLY = .25; }
    const oo = watch ? .5 : see ? 1 : o, r = see || st === 6 ? 1.15 : 1; foeEye(g, 5.8, -10.1, 1.8 * r, oo, E2); foeEye(g, 1.3, -9.9, 2.4 * r, oo, E2);
    if (!ko) { if (watch) { objL(g, -1.4, -11.2, 3.6, -10.2, E2, 1.3); objL(g, 4.2, -10.4, 7.8, -11, E2, 1.3); } else if (st === 4) { foeBrow(g, 6, -11.8, 1.5, -.5, E2, 1.2); foeBrow(g, 1, -11.9, 2, .7, E2, 1.2); } }
    g.save(); g.translate(4.4, -4.9); g.rotate(.06 + Math.sin(t * 7 + id) * .05); g.scale(.86, .8); g.lineCap = 'round'; for (const a of [-.25, .1, .45]) objL(g, -1, 0, -1 - Math.cos(a) * 6.4, Math.sin(a) * 5, 'rgba(240,240,255,.7)', .55); put(g, snout(), -5, -8); g.restore();
    if (watch) { g.beginPath(); g.moveTo(2.6, -3); g.quadraticCurveTo(6, -.3, 9, -3.6); g.quadraticCurveTo(6, -1.9, 2.6, -3); objInk(g, '#ffffff', E2, 1.1); } else if (see || st === 6 || ko) { objE(g, 6, -3.2, 1, 1.4); objF(g, E2); } else if (st === 4) { objE(g, 6.4, -3.3, 1.3, .9, .2); objInk(g, '#ff8a9c', E2, .9); } else { g.beginPath(); g.moveTo(3.6, -3.7); g.quadraticCurveTo(5.6, -2.5, 7.6, -3.6); objS(g, E2, 1); }
    g.save(); g.translate(.2, -14.9 + hatY); g.rotate(-.05 + hatR + (hatY < -3 ? hatY * .05 : 0) + Math.sin(t * 2.3 + id) * .02); g.scale(.8, .8); put(g, hat(), -14, -14); g.restore();
    if (see) { g.save(); g.translate(-7.6, -13); objE(g, 0, 0, 1.1, 1.8, .4); objInk(g, '#c8f4ff', E2, 1); g.restore(); }
    g.restore();
    // hands: both on the lip, or one far back with the clod
    const H = (x, y, a, s = 1) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, Math.abs(s)); put(g, hand(), -5, -6); g.restore(); };
    if (ko) { H(-8, -7, Math.PI - .5 + Math.sin(t * 20) * .4, .9); H(9, -4, -.9 + Math.sin(t * 20) * .4, .9); return; }
    if (st === 4 || st === 5 && tm < .3) {
      const q = st === 4 ? arm : 0, a = st === 4 ? lerp(.3, -2.2, q) : lerp(-1.6, .5, cl(tm / .1)), sx = lerp(-5, -3.6, q), L = st === 5 ? 13 : 10, hx = sx + Math.cos(a) * L, hy = -7 + Math.sin(a) * L; g.lineCap = 'round'; objL(g, sx, -7, hx, hy, E2, 5.4); objL(g, sx, -7, hx, hy, COAT[1], 3.2); H(hx, hy, a + .2); if (st === 4 && q > .1) { const s = .5 + .5 * q, gl = cl((tm - .2) / .3); if (gl) objGlow(g, hx + Math.cos(a) * 6, hy + Math.sin(a) * 6 - 3, 11, '#ff8a4a', gl * .6); putC(g, clodS(), hx + Math.cos(a) * 6, hy + Math.sin(a) * 6 - 3, s); } H(8.4, -2.4, .3, .95);
    } else if (watch) { const w = Math.sin(tm * 26); H(-12.4, -3.4 - w, .2, .95); H(8.4, -1.6 + w, .2, .95); }
    else { const w = st === 3 ? Math.sin(t * 5 + id) * .4 : 0; H(-10.6, -2 + w, .25, .95); H(7.4, -2 - w, .3, .95); }
  }
  DRAW.mole = (g, e, W, x, y, t0) => {
    objTK(W); const fz = e.fz > 0, id = Math.abs(e.id || 0) % 97, t = fz ? 7.3 + id : t0; foeKO = e.dead || e.ko ? 1 : 0; const d = e.dir < 0 ? -1 : 1, cx = x + 7, B = e.bs, st = e.st | 0, tm = Math.max(0, e.tm || 0);
    foeLook(W, cx, y + 6, d); foeW = W; if (foeKO) { g.save(); g.translate(cx, y + 15); g.scale(d, 1); mole(g, e, t, 3, W); g.restore(); return; }
    if (!B || g === NOG) { heap(); rimB(); rimF(); body(); snout(); hand(); hat(); clodS(); if (!B) return; }
    const out = st > 1 && st < 7;
    for (let i = 0; i < B.length; i += 2) {
      const bx = B[i], by = B[i + 1], me = st && i / 2 === e.bi; if (me && out) continue; let j = 0, up = 1, jx = 0;
      if (me && st === 1) { const k = cl(tm / .55); j = Math.sin(t * 58) * .16 * (.4 + k); up = 1 + k * .34 + Math.sin(t * 41) * .08; jx = Math.sin(t * 77) * 1.1 * (.4 + k); } else if (me && st === 7) { const k = 1 - cl(tm / .5); j = Math.sin(tm * 30) * .3 * k; up = 1 + Math.sin(tm * 24) * .22 * k; }
      g.save(); g.translate(bx + jx, by); if (me && st === 1 && tm > .32) { g.save(); g.translate(0, -3 - 5 * cl((tm - .32) / .2)); g.rotate(j); g.scale(d * .9, .9); put(g, hat(), -14, -14); g.restore(); }
      g.scale(1 + (up - 1) * -.3, up); put(g, heap(), -17, -13); sprout(g, t, id + i, j * 2.4); g.restore(); if (me && st === 1) { objGlow(g, bx, by - 5, 17, '#ffd890', .5); light(bx, by - 6, 40, '#ffe0a0', .7); }
      else light(bx, by - 4, 22, '#ffd8b0', .3);
      if (me && st === 1) for (let q = 0; q < 5; q++) { const u = (t * 2.7 + q * .21) % 1, h = hash2(q, id), X = bx + (h - .5) * 18 + (h - .5) * u * 22, Y = by - 5 - Math.sin(u * Math.PI) * (7 + h * 8); objC(g, X, Y, 1.5 * (1 - u * .5)); objInk(g, h > .5 ? '#e0b090' : '#a8705a', ED, 1); }
    }
    if (!out) return; const gy = e.gy;
    g.save(); g.translate(cx, gy); put(g, rimB(), -19, -11); g.save(); g.beginPath(); g.rect(-40, -64, 80, 64); g.clip(); g.translate(0, y + 15 - gy); g.scale(d, 1); mole(g, e, t, st, W); g.restore(); put(g, rimF(), -19, -11);
    if (st === 2 || st === 3 && tm < .3) { const u = cl((st === 2 ? tm : tm + .14) / .44); for (let q = 0; q < 7; q++) { const h = hash2(q, id + 3), a = -2.7 + q * .38; g.globalAlpha = 1 - u * u; objC(g, Math.cos(a) * (8 + u * 17), -4 + Math.sin(a) * (4 + u * 26 * (.5 + h * .5)) + u * u * 20, 1.8 * (1 - u * .4)); objInk(g, h > .5 ? '#e0b090' : '#a8705a', ED, 1); } g.globalAlpha = 1; }
    g.restore(); if (fz) foeIce(g, e, x, y); light(cx, gy - 9, 40, '#c8ccff', .4);
  };
  DRAW.moleclod = (g, e, W, x, y, t) => {
    const cx = x + 4.5, cy = y + 4.5; objTK(W); for (let i = 1; i < 4; i++) { const k = i * .035; g.globalAlpha = .6 - i * .14; objC(g, cx - e.vx * k * 1.2 + Math.sin(t * 30 + i * 2) * 1.2, cy - e.vy * k * .8 + i, 2 - i * .4); objF(g, '#e0a47c'); } g.globalAlpha = 1;
    objGlow(g, cx, cy, 13, '#ff8a4a', .55); g.save(); g.translate(cx, cy); g.rotate(t * 9 * (e.vx < 0 ? -1 : 1)); putC(g, clodS(), 0, 0); g.restore(); light(cx, cy, 30, '#ffb080', .6);
  };
}
