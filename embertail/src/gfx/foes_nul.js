// ============================================================================
// gfx/foes_nul.js : who is left in the Null (sim/deep8.js)
//   glitch   a scrap of the king's memory: a small prince who has come loose from his picture. He always looks
//            where he is going to be next, and the place already wears his outline, filling up like a promise.
//            Solid violet with a grin = he is here. Dashed white = he will be. Squares in the wind = he was.
// Everything is private to this block.
// ============================================================================
// old friends keep the last colour there is down here, and a party hat of which only the outline has been remembered
FOEC.nul = { p: ['#dcfff2', '#5cdcb8', '#1a6462'], q: ['#ffe2ea', '#ff8aa4', '#8e2c50'], r: ['#e6dcff', '#9a80f6', '#3f2e9c'] };
foeWear.nul = (g, ed) => {
  const p = () => { g.beginPath(); g.moveTo(-4.4, .2); g.lineTo(-.4, -8.2); g.lineTo(4.4, .2); g.closePath(); }; p(); g.globalAlpha = .3; objF(g, '#ffffff'); g.globalAlpha = 1; g.lineCap = 'butt'; objS(g, ed, 2.4); p(); g.setLineDash([1.8, 1.3]); objS(g, '#ffffff', 1.1); g.setLineDash([]);
  for (const [x, y] of [[-4.4, .2], [-.4, -8.2], [4.4, .2]]) { objR(g, x - 1.2, y - 1.2, 2.4, 2.4, 0); objInk(g, '#ffffff', ed, 1.2); }
};
{
  const ED = '#0b0618', U = 2.5, B = ['#d6c4ff', '#8f62f4', '#41219a'], fr = v => v - Math.floor(v), SH = [-3, -2, -2, -2, -2, -3, 1, -3, 1, -2, 2, -2, 2, -1, 3, -1, 3, 2, 2, 2, 2, 3, 0, 3, 0, 2, -1, 2, -1, 3, -3, 3].map(v => v * U);
  const shape = g => { g.beginPath(); for (let i = 0; i < SH.length; i += 2) g.lineTo(SH[i], SH[i + 1]); g.closePath(); }, sq = (g, x, y, s, c, o) => { if (o) { g.fillStyle = o; g.fillRect(x - s / 2 - .8, y - s / 2 - .8, s + 1.6, s + 1.6); } g.fillStyle = c; g.fillRect(x - s / 2, y - s / 2, s, s); };
  // m: 0 himself · 1/2 flat colour slips (cyan, red) · 3 white
  const body = m => spr('nugB' + m, 20, 20, g => {
    g.translate(10, 10); shape(g); if (m) { objF(g, ['', '#1ff0dc', '#ff2a5a', '#ffffff'][m]); return; } g.lineJoin = 'miter'; g.strokeStyle = ED; g.lineWidth = 2.4; g.stroke(); g.fillStyle = objG(g, -4, -8, 4, 8, ...B); g.fill(); g.save(); g.clip();
    g.fillStyle = 'rgba(20,8,60,.2)'; for (let y = -7; y < 8; y += 2.5) g.fillRect(-8, y, 16, .8); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-7.5, -5, 2.5, 1.2); g.fillRect(-5, -7.5, 6, 1.2); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(-7.5, 0, 2.5, 2.5); g.fillRect(-2.5, 2.5, 2.5, 2.5); g.fillStyle = 'rgba(20,8,60,.3)'; g.fillRect(5, -2.5, 2.5, 8); g.fillRect(2.5, 5, 2.5, 2.5); g.fillRect(-7.5, 5, 5, 2.5); g.restore();
  });
  const crown = () => spr('nugC', 13, 10, g => { g.translate(6.5, 8.4); g.beginPath(); for (const [x, y] of [[-4.5, 0], [-4.5, -5], [-3, -5], [-3, -3], [-1, -3], [-1, -6.4], [1, -6.4], [1, -3], [3, -3], [3, -5], [4.5, -5], [4.5, 0]]) g.lineTo(x, y); g.closePath(); g.lineJoin = 'miter'; g.strokeStyle = ED; g.lineWidth = 2; g.stroke(); g.fillStyle = objG(g, 0, -6, 0, 0, '#ffffff', '#f0c8ee'); g.fill(); g.fillStyle = '#ff2a5a'; g.fillRect(-1, -2.2, 2, 1.6); });
  // the body in five rows that slip sideways, j = how far
  const strips = (g, m, j, t, id) => { const S = body(m); if (j < .1) { g.drawImage(S.cv, -10, -10, 20, 20); return; } const k = S.cv.height / 20; for (let i = 0; i < 5; i++) { const o = (hash2(i * 7 + id, Math.floor(t * 24)) - .5) * 2 * j; g.drawImage(S.cv, 0, i * 4 * k, S.cv.width, 4 * k, -10 + o, -10 + i * 4, 20, 4); } };
  // where he will be: outline with handles that fills up from below
  const ghost = (g, x, y, k, t, d) => {
    g.save(); g.translate(x, y); if (d < 0) g.scale(-1, 1); const p = .5 + .5 * Math.sin(t * 16); g.save(); shape(g); g.clip(); g.globalAlpha = .16; g.fillStyle = '#ffffff'; g.fillRect(-9, -9, 18, 18); g.globalAlpha = .55; g.fillStyle = B[1]; g.fillRect(-9, 8 - 16 * k, 18, 18); g.globalAlpha = 1; g.fillStyle = '#ffffff'; g.fillRect(-9, 7.4 - 16 * k, 18, 1.1); g.restore();
    g.lineJoin = 'miter'; shape(g); objS(g, 'rgba(8,4,20,.75)', 2.8); shape(g); g.setLineDash([3, 2]); g.lineDashOffset = -t * 14; objS(g, '#ffffff', 1.3); g.setLineDash([]); const h = 8.6 + (1 - k) * 4 + p * .6; for (const a of [-1, 1]) for (const b of [-1, 1]) sq(g, a * h, b * h, 2, '#ffffff', ED); g.fillStyle = '#ffffff'; g.globalAlpha = .5 + .5 * k; g.fillRect(-4, -2.6, 2.6, 1.2); g.fillRect(2, -2.6, 2.6, 1.2); g.globalAlpha = 1; g.restore();
  };
  DRAW.glitch = (g, e, W, x, y, t0) => {
    objTK(W); const dead = e.dead || e.ko, fz = e.fz > 0, id = Math.abs(e.id || 0) % 97, t = fz ? 2 + id : t0, st = dead ? 0 : e.st | 0, d = e.dir < 0 ? -1 : 1, per = e.per || 1.4, u = e.u || 0, k = clamp((u - per + NUL_GHOST) / NUL_GHOST, 0, 1), cx = x + 7.5, cy = y + 7.5 + (st === 0 && !fz ? Math.sin(t * 3 + id) * .5 : 0), gx = (e.gx || x) + 7.5, gy = (e.gy || y) + 7.5, show = (st === 1 || st === 3) && !fz && !dead && (gx !== cx || Math.abs(gy - cy) > 2);
    foeKO = dead ? 1 : 0; foeLook(W, cx, cy, d); if (show) { const l = Math.hypot(gx - cx, gy - cy) || 1; foeLX = (gx - cx) / l * d; foeLY = (gy - cy) / l; }
    // what the last blink left behind
    if (!fz && !dead && u < .34 && e.pts && e.k !== undefined && st !== 3) { const n = e.pts.length, q = e.pts[(e.k + n - 1) % n], X = e.bx + q[0] * T + 7.5, Y = e.by + q[1] * T + 7.5, v = u / .34; if (Math.abs(X - cx) + Math.abs(Y - cy) > 4) { g.globalAlpha = (1 - v) * .8; for (let i = 0; i < 9; i++) sq(g, X + (i % 3 - 1) * 5 + (hash2(i, id) - .5) * 14 * v, Y + (Math.floor(i / 3) - 1) * 5 - v * (4 + 10 * hash2(i, 3)), 4 * (1 - v * .7), i % 4 ? B[1] : '#ffffff'); g.globalAlpha = 1; } }
    if (show) {                                              // squares hurry ahead to the new place
      ghost(g, gx, gy, k, t, d); for (let i = 0; i < 7; i++) { const q = fr(t * 1.9 + i / 7), X = lerp(cx, gx, q), Y = lerp(cy, gy, q) - Math.sin(q * Math.PI) * 5; g.globalAlpha = Math.sin(q * Math.PI) * (.35 + .65 * k); sq(g, X, Y, 1.4 + (i % 3) * .7, i % 3 ? '#ffffff' : '#c8aaff', 'rgba(8,4,20,.6)'); } g.globalAlpha = 1; light(gx, gy, 26, '#c8b4ff', .5);
    }
    if (st === 3) { for (let i = 0; i < 12; i++) { const q = fr(t * 1.6 + i * .618), a = i * 2.4; g.globalAlpha = (1 - q) * .85; sq(g, cx + Math.cos(a) * (3 + q * 11), cy + Math.sin(a) * (3 + q * 9), 3.4 * (1 - q * .7), i % 3 ? B[1] : '#ffffff', ED); } g.globalAlpha = 1; return; }
    const born = st === 2 ? clamp(u / .14, 0, 1) : 1, late = st === 1 ? k : 0, j = fz ? 0 : dead ? 1.4 : st === 2 ? (1 - born) * 6 + 1 : late > .1 ? .5 + late * 2 : fr(t * .37 + id * .3) < .07 ? 2 : 0, ca = fz ? .8 : .9 + j * .5, sx = st === 2 ? 1.5 - born * .5 : 1 + Math.sin(t * 5 + id) * .02 - late * .06, sy = st === 2 ? .5 + born * .5 : 2 - sx;
    objGlow(g, cx, cy, 20, '#8a5cff', .35); g.save(); g.translate(cx + (late > .6 ? Math.sin(t * 70) * .6 : 0), cy); if (dead) g.rotate(t * 5 * d); if (d < 0) g.scale(-1, 1); g.scale(sx, sy); if (late) g.transform(1, foeLY * late * .06, foeLX * late * .1, 1, 0, 0); const A = st === 2 ? .3 + .35 * born : 1;
    g.globalAlpha = .75 * A; g.save(); g.translate(-ca, .3); strips(g, 1, j, t, id); g.restore(); g.save(); g.translate(ca, -.3); strips(g, 2, j, t, id + 5); g.restore(); g.globalAlpha = A; strips(g, 0, j, t, id + 2);
    const q0 = Math.sin(t * 2.4 + id) * .8; sq(g, 7 + q0 * .4, -6.6 - q0, 2.4, B[0], ED); sq(g, 10 - q0 * .5, -4 + q0 * .6, 1.5, '#ffffff', ED); sq(g, -9.4 - q0 * .4, 1.4 + q0, 1.7, B[0], ED); if (late > .3) sq(g, 8 + late * 3, 2, 1.8, '#ffffff', ED);
    // one round eye, one that never finished loading
    const o = foeBlink(t, id); foeEye(g, -2.6, -1.4, 2.9, o, ED); if (foeKO) foeEye(g, 3, -1.4, 2.4); else { const h = o < .22 ? .8 : 4.6; g.fillStyle = ED; g.fillRect(.4, -1.4 - h / 2 - .8, 6.2, h + 1.6); g.fillStyle = '#ffffff'; g.fillRect(1.2, -1.4 - h / 2, 4.6, h); if (o >= .22) { g.fillStyle = ED; const X = 2.3 + foeLX * .95, Y = -2.6 + foeLY * .9; g.fillRect(X, Y, 2.4, 2.4); g.fillStyle = '#ffffff'; g.fillRect(X + .2, Y + .2, .9, .9); } }
    if (dead) { g.fillStyle = ED; g.fillRect(-1.6, 3, 3.6, 2.8); } else { g.fillStyle = ED; g.fillRect(-4.6, 2.2, 9, 1); g.fillRect(-3.8, 2.6, 7.6, 2.5); g.fillRect(-5.2, 1.4, 1.4, 1.4); g.fillRect(3.8, 1.4, 1.4, 1.4); g.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) g.fillRect(-3 + i * 2.2, 2.8, 1.6, 1.4 + (i & 1) * .4); }
    g.save(); g.translate(-2.4, -7.2 - (st === 2 ? (1 - born) * 5 : 0)); g.rotate(-.2 + Math.sin(t * 3 + id) * .05); put(g, crown(), -6.5, -8.4); g.restore(); g.globalAlpha = 1; g.restore();
    if ((e.n0 || 1) > 1 && !dead) { const n = e.n0, w = n > 6 ? 4 : 4.4; for (let i = 0; i < n; i++) { const X = cx + (i - (n - 1) / 2) * w, Y = y - 12.5; if (i < e.n) sq(g, X, Y, 2.1, '#ffffff', ED); else { sq(g, X, Y, 1.2, '#6a6a80', ED); } } }                 // how many more stomps the staircase holds
    if (fz) foeIce(g, e, x, y); objLight(cx, cy, 38, '#b48aff', .6);
  };
}
