// ============================================================================
// gfx/boss_root.js : BRAMBLEHORN, ROOTBOUND (sim/deep1.js) and everything he tears out of the floor
// The boar of the first meadow, grown old and silver under the ground. The Taproot has bound him: ropes of root
// round his autumn coat, antlers where his horns were, and a woven mask over his face. Behind it is
// a sulky grandfather with enormous eyebrows. Mask on = do not bother. Face bare, bloom open, EMBER = now.
// Every phase the coat burns redder and the roots grow thicker; when he falls they let go of him, and he turns green again.
// Parts 'D1…' of bossart_a.js's puppet kit; everything is private to this block.
// ============================================================================
{
  const ED = '#1b0d12', RO = ['#ffe6b8', '#dba468', '#97603c', '#54301f'], RH = ['#ffe9a8', '#ffa04a', '#c04a22', '#5c1a14'], ST = ['#ffffff', '#ddd6e2', '#a196b0', '#5c5270', '#322a44'];
  // the coat: summer is over. 4 = what it turns into when he is free
  const LF = [null, ['#7c3a14', '#bf661a', '#eda02e', '#ffd778'], ['#6c1e14', '#ad3a1a', '#e8662a', '#ffb050'], ['#400f22', '#8a1a2c', '#d62f30', '#ff7a42'], ['#1f5a2c', '#2f8a3a', '#58b944', '#a4e05a']];
  const ez = bossAEase, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, wood = ph => ph === 3 ? ['#ffd8a0', '#c8703e', '#7a3a28', '#3e1a16'] : ['#f6cf98', '#b67f50', '#774a32', '#40241a'], horn = ph => ph === 3 ? ['#fff0d8', '#e8b48c', '#9a5c50', '#4e2430'] : ['#fff8ea', '#e8d3b8', '#a88d7c', '#5e4646'];
  // a root: outline, bark, lit edge, a few rings. p = x0,y0,cx,cy,x1,y1
  const root = (g, w, C, ...p) => { const q = (o = 0) => { g.beginPath(); g.moveTo(p[0], p[1] + o); g.quadraticCurveTo(p[2], p[3] + o, p[4], p[5] + o); }; g.lineCap = 'round'; q(); g.strokeStyle = ED; g.lineWidth = w + 2.6; g.stroke(); q(); g.strokeStyle = C[2]; g.lineWidth = w; g.stroke(); q(-w * .14); g.strokeStyle = C[1]; g.lineWidth = w * .62; g.stroke(); q(-w * .28); g.strokeStyle = C[0]; g.lineWidth = Math.max(.6, w * .18); g.stroke(); };
  const tuft = (g, x, y, r, l, w, c, e = ED) => { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(-w * .7, l * .6, w * .2, l); g.quadraticCurveTo(w * .9, l * .5, w, 0); g.quadraticCurveTo(0, -w * 1.3, -w, 0); g.closePath(); if (e) { g.strokeStyle = e; g.lineWidth = 2; g.stroke(); } g.fillStyle = c; g.fill(); g.restore(); };
  const thorn = (g, x, y, r, l, w, hot) => bossAThorn(g, x, y, r, l, w, hot ? '#ffe0a0' : '#fff0cc', hot ? '#ff5a24' : '#b8804a');
  // ---------------------------------------------------------------- body
  for (let ph = 1; ph <= 4; ph++) {
    const C = LF[ph], W = wood(ph), free = ph === 4, k = free ? 1 : ph;
    bossAPart('D1Body' + ph, 100, 84, 50, 54, g => {
      for (let i = 0; i < 8; i++) { const u = i / 7, a = -1.75 + u * 1.35, x = Math.cos(a) * 27, y = -6 + Math.sin(a) * 24; tuft(g, x, y, a - Math.PI / 2 - .75, 17 + Math.sin(u * 3.1) * 7, 4.6, i & 1 ? ST[1] : ST[0]); }                                  // bristles along the spine
      bossABlob(g, [-30, 10, -34, -10, -22, -28, 0, -33, 21, -27, 31, -8, 28, 11, 8, 18, -15, 18]); bossAInk(g, bossALin(g, 0, -28, 0, 18, ST[2], ST[3], ST[4]), ED, 3); g.save(); g.clip();
      for (let i = 0; i < 12; i++) tuft(g, -30 + i * 5.4, 9 + (i & 1) * 2, .1 - i * .02, 9, 3, i & 1 ? ST[3] : mix(ST[3], ST[2], .5), 0);
      for (let j = 0; j < 6; j++) for (let i = 0; i < 11; i++) { const u = (i + (j & 1) * .5) / 10.5 * 2 - 1, v = 1 - j / 5.3, rx = 33 * Math.sqrt(Math.max(.05, 1 - Math.pow(1 - v, 2) * .55)), x = u * rx - 1, y = 6 - j * 7.4 + u * u * 8 - 3, h = hash2(i * 7 + ph, j * 13); if (y > 5) continue; const l = 15 + h * 5, q = clamp(Math.floor(.6 + j * .45 + h * 1.5), 0, 3), a = -u * 1.05 + (h - .5) * .6; bossALeaf(g, x, y - 5.4, a, l + 1.6, 9, mix(C[0], '#0c0408', .5), 0); bossALeaf(g, x, y - 5, a, l, 7.6, mix(C[q], C[0], clamp((y + 4) / 30, 0, .5)), 'rgba(60,20,10,.45)'); }
      g.fillStyle = bossALin(g, -20, -30, 26, 14, 'rgba(255,244,214,.26)', 'rgba(255,244,214,0)', 'rgba(20,6,20,.38)'); g.fillRect(-50, -54, 100, 84); g.restore();
      if (free) { for (const [x, y] of [[-17, -18], [13, -21], [-25, -5], [-2, -12], [20, -7]]) { g.fillStyle = '#ffd6e6'; for (let i = 0; i < 5; i++) { bossAEll(g, x + Math.cos(i * 1.257) * 2.2, y + Math.sin(i * 1.257) * 2.2, 1.8, 1.8); g.fill(); } g.fillStyle = '#ffc83c'; bossAEll(g, x, y, 1.3, 1.3); g.fill(); } }
      else {                                            // what binds him. Thicker and hotter with every phase
        const w = 4.6 + k * .7, H = ph === 3 ? [RH[0], '#ff8a3c', '#b03c1c', ED] : W; if (k > 2) root(g, w * .8, H, -33, -8, -20, 12, -8, 17); root(g, w, W, -24, -24, -8, -4, -13, 18); root(g, w, H, -33, 1, 0, -15, 30, -12); if (k > 1) root(g, w * .85, W, 8, -33, 6, -8, 22, 14);
        for (const [x, y, r] of [[-26, -8, -.8], [-15, -9, -.2], [-3, -11.6, .1], [10, -12.6, .15], [22, -13, .5], [4, -20, .7], [-21, -14, -.6]].slice(0, 2 + k)) thorn(g, x, y, r, 5 + k * 1.3, 2.1, k > 2);
        bossAEll(g, 1.6, -11.6, 4.4, 4); bossAInk(g, bossARad(g, 0, -13, 6, W[0], W[1], W[2]), ED, 1.8); g.strokeStyle = W[3]; g.lineWidth = .8; g.beginPath(); for (let a = 0; a < 9; a += .5) g.lineTo(1.6 + Math.cos(a) * a * .36, -11.6 + Math.sin(a) * a * .32); g.stroke();          // the knot
        for (let i = 0; i < 2 + k; i++) { const a = -2.75 + i / (1 + k) * 1.05; thorn(g, Math.cos(a) * 28, -5 + Math.sin(a) * 25, a + Math.PI / 2, 9 + k * 2, 3.4, k > 2); } }
      for (let i = 0; i < 6; i++) tuft(g, 25 - (i & 1) * 4, -21 + i * 4.4, .95 - i * .1, 14 - i * .6, 4.2, i & 1 ? ST[1] : ST[0]);      // the silver ruff
      if (ph === 3) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) { const h = hash2(i, 5), q = hash2(i, 9); g.fillStyle = bossARad(g, -26 + h * 50, -24 + q * 32, 5, 'rgba(255,150,50,.75)', 'rgba(255,70,10,0)'); g.fillRect(-50, -54, 100, 84); } }
    });
    // antlers of root: his old curl, with tines
    bossAPart('D1Horn' + ph, 90, 78, 45, 66, g => {
      const L = 1.16 + k * .06, pts = [], bz = (q, a, b, c, d) => { const o = 1 - q; return o * o * o * a + 3 * o * o * q * b + 3 * o * q * q * c + q * q * q * d; }; for (let i = 0; i <= 28; i++) { const q = i / 28; pts.push([bz(q, 0, -18, -14, 21) * L, bz(q, 0, -9, -33, -26) * L, (1 - Math.pow(q, 1.25)) * 6 + .6]); }
      const HN = horn(ph), tine = (i, a, l) => { const [x, y, w] = pts[i], ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; root(g, w * .9 + 1, HN, x, y, x + Math.cos(a + .55) * l * .6, y + Math.sin(a + .55) * l * .6, ex, ey); bossAThorn(g, ex, ey, a + Math.PI / 2 - .2, 6.5, 2.2, k > 2 ? '#ffe0a0' : '#ffffff', k > 2 ? '#ff5a24' : '#e8d3b8'); if (free || k < 3) bossALeaf(g, x + Math.cos(a) * l * .5, y + Math.sin(a) * l * .5, a - .3, 9, 4.4, C[2], 'rgba(30,10,8,.3)'); };
      tine(8, -2.5, 15 + k * 1.6); tine(14, -1.85, 14 + k * 1.8); if (k > 1 || free) tine(20, -1.3, 11 + k * 1.4); if (k > 2) tine(4, 2.9, 13);
      const ring = (dw, col) => { g.strokeStyle = col; for (let i = 0; i < 28; i++) { g.lineWidth = pts[i][2] * 1.75 + dw; g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i + 1][0], pts[i + 1][1]); g.stroke(); } }; ring(2.8, ED); ring(0, HN[1]);
      for (const [o, c, lw] of [[.4, HN[0], 2.2], [-.5, HN[2], 1.9]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); for (let i = 0; i < 27; i++) { const a = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]), w = pts[i][2] * o; g.lineTo(pts[i][0] + Math.sin(a) * w, pts[i][1] - Math.cos(a) * w); } g.stroke(); }
      for (let i = 2; i < 24; i += 3) { const a = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]) + Math.PI / 2, w = pts[i][2] * .8; bossALine(g, 'rgba(94,60,60,.55)', 1, pts[i][0] - Math.cos(a) * w, pts[i][1] - Math.sin(a) * w, pts[i][0] + Math.cos(a + .3) * w, pts[i][1] + Math.sin(a + .3) * w); }
      if (k > 2) { g.strokeStyle = '#ffb45a'; g.lineWidth = 1.3; g.beginPath(); for (let i = 1; i < 26; i++) g.lineTo(pts[i][0] + Math.sin(i * 1.7) * pts[i][2] * .35, pts[i][1]); g.stroke(); }
    });
    bossAPart('D1Tail' + ph, 38, 28, 33, 10, g => { root(g, 3, W, 0, 0, -14, -8, -23, 3); for (let i = 0; i < 7; i++) bossALeaf(g, -22, 2, .4 + i * .72, 9, 4, C[1 + (i % 3)], 'rgba(30,10,8,.3)'); if (k > 1 && !free) thorn(g, -13, -4, -.4, 5, 1.6, k > 2); });
  }
  bossAPart('D1Leg', 26, 32, 13, 7, g => {                 // shaggy, with a bracelet of root and a stone hoof
    bossABlob(g, [-7, -5, 5, -6, 7, 4, 4, 12, 5, 16, -5, 16, -5, 9, -8, 3]); bossAInk(g, bossALin(g, -7, 0, 7, 5, ST[2], ST[3], ST[4]), ED, 2.4); g.strokeStyle = 'rgba(236,228,240,.5)'; g.lineWidth = 1.2; for (const [x, y] of [[-4, 0], [-2.6, 4], [.6, 1], [2, 5.4]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - .8, y + 2.4, x + .6, y + 4.6); g.stroke(); } root(g, 2.4, RO, -5, 12, 0, 14.6, 5, 11.6); bossAPoly(g, [-6.4, 20, -4.8, 15, 5, 15, 8.4, 20]); bossAInk(g, bossALin(g, 0, 15, 0, 20, '#a8a2b4', '#544c62'), ED, 2); bossALine(g, ED, 1, 2, 20, 1.6, 16.6);
  });
  for (let ph = 1; ph <= 3; ph++) bossAPart('D1Belly' + ph, 64, 66, 32, 30, g => {      // upside down in his own hole
    for (let i = 0; i < 9; i++) { const u = i / 4 - 1; bossALeaf(g, u * 22, -4 + u * u * 8, Math.PI + u * 1.25, 16, 8.6, ED, 0); bossALeaf(g, u * 22, -4 + u * u * 8, Math.PI + u * 1.25, 14.4, 7, LF[ph][1 + (i % 3)], 'rgba(60,20,10,.4)'); }
    bossABlob(g, [-22, 33, -26, 14, -25, -4, -14, -14, 0, -17, 14, -14, 25, -4, 26, 14, 22, 33]); bossAInk(g, bossARad(g, -5, -10, 40, ST[1], ST[2], ST[3], ST[4], '#1c1424'), ED, 2.8); g.save(); g.clip(); g.fillStyle = 'rgba(255,240,236,.5)'; bossAEll(g, 0, -1, 15, 12); g.fill(); g.strokeStyle = 'rgba(90,76,110,.55)'; g.lineWidth = 1.1; for (const [x, y] of [[-19, -3], [-15, 3], [17, -5], [20, 2], [-10, -9], [11, -10]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 1.4, y + 2, x - .4, y + 4.4); g.stroke(); } g.restore(); root(g, 4.6 + ph * .6, wood(ph), -25, 2, -4, -7, 25, 4);
  });
  bossAPart('D1Petal', 16, 24, 8, 22, g => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-9, -6, -6, -16, 0, -20); g.bezierCurveTo(6, -16, 9, -6, 0, 0); bossAInk(g, bossALin(g, 0, 0, 0, -19, '#6a1448', '#d83c7c', '#ff9ec0', '#ffe0e8'), ED, 1.9); bossALine(g, 'rgba(255,240,246,.6)', .9, 0, -2, 0, -15); });
  // ---------------------------------------------------------------- the face nobody has seen for years (pivot = neck)
  bossAPart('D1Head', 62, 56, 20, 30, g => {
    bossABlob(g, [-10, -9, 0, -15, 11, -13, 17, -6, 27, -3, 30, 3, 28, 10, 18, 13, 5, 13, -8, 10]); bossAInk(g, bossALin(g, 2, -14, 6, 13, '#d6ccd6', '#9d90a4', '#62566e'), ED, 2.6); g.save(); g.clip(); bossABlob(g, [13, -7, 26, -5, 34, 2, 30, 12, 16, 14, 10, 5]); g.fillStyle = bossALin(g, 0, -4, 0, 12, '#ffe2d0', '#e8b4a4', '#b87c80'); g.fill(); g.strokeStyle = 'rgba(244,238,246,.6)'; g.lineWidth = 1.2; for (const [x, y] of [[-5, -5], [-2, 0], [-6, 3.6], [3, -11], [1, 5]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 2.4, y + 1.4, x - 4, y + 4); g.stroke(); } g.fillStyle = 'rgba(255,110,130,.42)'; bossAEll(g, 11, 2, 4.4, 2.8); g.fill(); g.restore();
    for (const [x, y, r, l] of [[23, 9, .5, 10], [15, 10.6, .25, 8.4]]) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(-2.6, 1); g.quadraticCurveTo(-3, -l * .6, 1.6, -l); g.quadraticCurveTo(3.2, -l * .4, 2.4, 1); g.closePath(); bossAInk(g, bossALin(g, 0, 0, 0, -l, '#d8b48a', '#fff8e4'), ED, 1.7); g.restore(); }                    // tusks
    bossAEll(g, 29.6, 2.8, 3.5, 5.6, -.08); bossAInk(g, bossARad(g, 28.6, 0, 7, '#ffd0cc', '#f58c98', '#b04e68'), ED, 2.2); g.fillStyle = '#6a2038'; for (const y of [.4, 4.8]) { bossAEll(g, 30.4, y, .9, 1.4); g.fill(); } bossALine(g, 'rgba(90,40,60,.55)', .9, 22, -3, 24, 1, 22.6, 5);
    for (let i = 0; i < 6; i++) tuft(g, 1 + i * 3.4, 10.6 + (i & 1) * 1.4, .35 - i * .13, 10 - Math.abs(i - 2) * 1.2, 2.8, i & 1 ? ST[0] : ST[1]);      // grandfather's beard
  });
  bossAPart('D1Ear', 16, 22, 8, 4, g => { g.beginPath(); g.moveTo(-3.6, 0); g.quadraticCurveTo(-7, 9, -1, 15.6); g.quadraticCurveTo(5.4, 10, 4, 0); g.closePath(); bossAInk(g, bossALin(g, 0, 0, 0, 15, '#b8acbe', '#7c6f88'), ED, 2.1); g.beginPath(); g.moveTo(-1.4, 2); g.quadraticCurveTo(-3.6, 8, -.8, 12.6); g.quadraticCurveTo(2.8, 8, 1.8, 2); g.closePath(); g.fillStyle = '#e0a0a8'; g.fill(); });
  bossAPart('D1Brow', 20, 14, 10, 8, g => { const q = (e, c) => { for (let i = 0; i < 5; i++) { g.save(); g.translate(-5 + i * 2.5, 1 - Math.sin(i / 4 * 3.14) * 1.4); g.rotate(-1.15 + i * .2); g.beginPath(); g.ellipse(-1.6, 0, 3.6, 2, 0, 0, TAU); if (e) { g.strokeStyle = ED; g.lineWidth = 2.4; g.stroke(); } else { g.fillStyle = i & 1 ? '#ece6f2' : ST[0]; g.fill(); } g.restore(); } }; q(1); q(0); });
  // ---------------------------------------------------------------- the masks. a = one layer, b = two; 3 = the last phase
  const SOK = [4.6, -8.4, 17.6, -6.2, 15.4, 1.2, 7, 1];
  for (const [n, big, hot] of [['a', 0, 0], ['a3', 0, 1], ['b', 1, 0], ['b3', 1, 1]]) bossAPart('D1Mask' + n, 76, 72, 27, 44, g => {
    const W = hot ? [RH[0], '#e88a4c', '#93432a', '#4a1a16'] : RO, K = [W[0], W[1], mix(W[2], W[1], .2), W[3]];
    if (big) for (const [x, y, r, l] of [[-3, -17, -.75, 14], [5, -19, -.3, 17], [13, -18, .1, 15], [20, -12.6, .5, 11]]) thorn(g, x, y, r, l, 3.6, hot);
    bossABlob(g, [-11, -12, 0, -20, 15, -18, 23, -10, 32, -4, 34, 4, 31, 11, 20, 14, 6, 14, -9, 11]); bossAInk(g, bossALin(g, 0, -18, 4, 14, W[2], W[3], '#2c1512'), ED, 3); g.save(); g.clip();
    for (const p of [[-12, 6, 2, 16, 20, 12], [-12, 1, 4, 11, 32, 9], [-12, -5, 2, 4, 6, 6], [33, 3, 22, 3, 16, 6], [33, -1, 24, -4, 17, 1], [-9, -12, 6, -8, 22, -9], [-4, -18, 8, -15, 26, -7]]) root(g, 4.6, K, ...p); if (big) for (const p of [[-12, -9, 8, -16, 27, -3], [-10, 9, 14, 4, 34, 6]]) root(g, 5.4, K, ...p); g.fillStyle = 'rgba(30,8,14,.28)'; bossAEll(g, 12, 15, 24, 6); g.fill(); g.restore();
    bossAPoly(g, SOK); bossAInk(g, '#12060a', ED, 2.4);                                                      // the hole he looks through
    root(g, 5, K, 1, -10, 10, -13.6, 21, -6.6); if (!big) for (const [x, y, r] of [[3, -15.6, -.4], [12, -16, .1]]) thorn(g, x, y, r, 9, 2.8, hot); else for (const [x, y, r] of [[-5, 4, -1.7], [2, 12.4, 2.8], [28, -5.6, .9]]) thorn(g, x, y, r, 7, 2.2, hot);
    bossAEll(g, 31, 3.4, 3, 4.6); g.fillStyle = '#12060a'; g.fill(); for (let i = 0; i < 6; i++) bossALeaf(g, -9 + i * 1.4, -13 - Math.sin(i * .6) * 5, 2.4 + i * .2, 11, 4.4, LF[hot ? 3 : 1][1 + (i % 3)], 'rgba(30,10,8,.3)');
    if (hot) { g.strokeStyle = '#ffc060'; g.lineWidth = 1.1; for (const p of [[-8, -4, 0, 1, 4, 7], [18, 9, 24, 7, 29, 9], [20, -9, 24, -5, 28, -3]]) { g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); } }
    for (const [x, y, l] of [[24, 11, 9], [16, 12, 7]]) { g.save(); g.translate(x, y); g.rotate(.4); g.beginPath(); g.moveTo(-2.4, 1); g.quadraticCurveTo(-3, -l * .6, 1.4, -l); g.quadraticCurveTo(3, -l * .4, 2.2, 1); g.closePath(); bossAInk(g, bossALin(g, 0, 0, 0, -l, '#d8b48a', '#fff8e4'), ED, 1.6); g.restore(); }
  });
  // ---------------------------------------------------------------- pieces of floor
  const slabArt = (g, w) => {
    const h = w / 2; bossAPoly(g, [-h, -5, h, -5, h - 1, 4, h - 6, 9, h * .4, 7, h * .1, 12, -h * .3, 8, -h * .6, 11, -h + 3, 5]); bossAInk(g, bossALin(g, 0, -6, 0, 12, '#b07e64', '#6e4340', '#3a2128'), ED, 2.4); for (const [x, y, r] of [[-h * .6, 3, 1.8], [-2, 4.6, 2], [h * .5, 2.6, 1.7]]) { g.fillStyle = '#c79a80'; bossAEll(g, x, y, r, r * .75); g.fill(); }
    for (const [x, l] of [[-h * .55, 7], [-h * .1, 9], [h * .35, 6]]) root(g, 1.6, RO, x, 7, x + 2, 9 + l * .4, x - 1, 8 + l); root(g, 4.4, RO, -h + 1, -4.4, -h * .3, -7, 1, -4.6); root(g, 4.4, RO, h - 1, -4.6, h * .4, -2, -2, -5); for (const [x, r] of [[-h * .74, 4], [-h * .3, 3.4], [h * .2, 4.2], [h * .72, 3.8]]) { bossAEll(g, x, -6.4, r * 1.3, r * .62); bossAInk(g, bossALin(g, 0, -9, 0, -4, '#a8dc9c', '#4c9c74'), ED, 1.7); }
  };
  bossAPart('D1Slab', 52, 34, 26, 13, g => slabArt(g, 44)); bossAPart('D1Slab48', 56, 34, 28, 13, g => slabArt(g, 50));
  bossAPart('D1Lash', 40, 68, 20, 62, g => {               // the root that whips up: bark below, red-hot above
    const p = []; for (let i = 0; i <= 18; i++) { const u = i / 18; p.push([Math.sin(u * 5.2) * 4.6 * u, -u * 53, (1 - u) * 6.6 + 1.1]); } const L = (dw, f) => { for (let i = 0; i < 18; i++) { g.strokeStyle = f(i / 18); g.lineWidth = p[i][2] * 1.5 + dw; g.beginPath(); g.moveTo(p[i][0], p[i][1]); g.lineTo(p[i + 1][0], p[i + 1][1]); g.stroke(); } };
    for (const [i, s] of [[3, 1], [5, -1], [8, 1], [10, -1], [13, 1], [15, -1]]) thorn(g, p[i][0] + s * p[i][2] * .5, p[i][1], s * (1.05 - i * .02), 9.4 - i * .25, 2.5, 1); L(3, () => ED); L(0, u => u < .45 ? mix('#8a5436', '#b8502a', u / .45) : mix('#b8502a', '#ff4a24', (u - .45) / .55)); g.translate(-1.1, -.3); L(-3.6, u => mix('#e8b478', '#ffd890', u));
  });
  bossAPart('D1Hole', 48, 32, 0, 0, g => {                 // torn open: plum earth, broken roots, dark at the bottom
    g.fillStyle = bossALin(g, 0, 0, 0, 32, '#4e2a30', '#2a141c', '#12070c'); g.fillRect(0, 0, 48, 32); g.fillStyle = '#6e4340'; bossAPoly(g, [0, 0, 7, 0, 4, 6, 6.4, 11, 2.6, 17, 5, 23, 1.6, 32, 0, 32]); g.fill(); bossAPoly(g, [48, 0, 40, 0, 44, 7, 41, 12, 45, 18, 42.6, 25, 46, 32, 48, 32]); g.fill(); g.strokeStyle = '#a87a62'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(7, 0); g.lineTo(4, 6); g.lineTo(6.4, 11); g.lineTo(2.6, 17); g.lineTo(5, 23); g.moveTo(40, 0); g.lineTo(44, 7); g.lineTo(41, 12); g.lineTo(45, 18); g.lineTo(42.6, 25); g.stroke();
    for (const p of [[0, 5, 8, 4, 12, 10], [0, 13, 6, 15, 9, 21], [48, 4, 40, 6, 37, 13], [48, 16, 43, 17, 40, 23]]) root(g, 2.6, RO, ...p); for (const [x, y, r] of [[10, 30, 5], [19, 31, 4], [29, 30.4, 5.4], [39, 31, 4.4], [24, 32, 6]]) { bossAEll(g, x, y, r, r * .6); bossAInk(g, '#5a363a', '#1b0d12', 1.2); }
  });
  bossAPart('D1Mark', 60, 12, 30, 6, g => { bossAEll(g, 0, 0, 27, 4.4); g.fillStyle = 'rgba(255,70,40,.3)'; g.fill(); g.strokeStyle = '#ff5a3a'; g.lineWidth = 1.7; g.setLineDash([6, 4]); g.stroke(); g.setLineDash([]); });
  const dust = (g, x, y, r, a, c = '#e6cdb4') => { g.globalAlpha = a; g.fillStyle = c; bossAEll(g, x, y, r, r * .8); g.fill(); };

  // ---------------------------------------------------------------- live
  const M = { W: null, mk: 0, t: -9, x: 0, y: 0, d: 1, k: 'a', ct: -9 };       // the mask, once it has flown off
  function bloom(g, x, y, o, t, fl) { for (const s of [-1, 1, -.62, .62, -.24, .24]) { if (s === -.24 && o > .02) bossAEmber(g, x, y - 5 - 8 * o, o, t); const m = Math.abs(s) < .3 ? 2.3 : Math.abs(s) < .8 ? 1.4 : .8; bossAPut(g, 'D1Petal', x + s * 2.4, y + 5 + o * 2, s * (.36 + o * m), .84, .84 * (Math.abs(s) < .3 && o > 0 ? 1 - o * .25 : 1), fl); } }
  // his own eyes: huge, white, worried. m: 0 surprised · 1 dizzy · 2 content · 3 cross · 4 squeezed shut
  function eyes(g, m, t, lx, ly) {
    for (const [x, y, r] of [[17.4, -7.6, 3.5], [8.6, -7, 4.4]]) {
      if (m === 2 || m === 4) { g.beginPath(); if (m === 2) g.arc(x, y + 1.6, r * .8, Math.PI + .3, -.3); else { const q = x > 12 ? -1 : 1; g.moveTo(x - r * .7 * q, y - r * .6); g.lineTo(x + r * .6 * q, y); g.lineTo(x - r * .7 * q, y + r * .6); } g.strokeStyle = ED; g.lineWidth = 1.7; g.stroke(); continue; }
      bossAEll(g, x, y, r, r * (m === 3 ? .8 : 1.08)); g.strokeStyle = ED; g.lineWidth = 2.2; g.stroke(); g.fillStyle = '#ffffff'; g.fill();
      if (m === 1) { g.strokeStyle = '#6a3a5c'; g.lineWidth = 1.1; g.beginPath(); for (let i = 0; i < 15; i++) { const a = i * .8 + t * 7, q = i * r * .062; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); } else { const px = x + lx * r * .42, py = y + ly * r * .42; g.fillStyle = '#8a4a1c'; bossAEll(g, px, py, r * .5, r * .5); g.fill(); g.fillStyle = '#160810'; bossAEll(g, px, py, r * .3, r * .3); g.fill(); g.fillStyle = '#fff'; bossAEll(g, px - r * .2, py - r * .24, r * .16, r * .16); g.fill(); }
    }
    const up = m === 0 ? 5.6 + Math.sin(t * 9) * .4 : m === 1 ? 3.6 : m === 2 ? 3 : m === 4 ? 1.6 : 1.4, a = m === 0 ? .32 : m === 1 ? .3 : m === 2 ? .12 : -.32; bossAPut(g, 'D1Brow', 17.6, -9.4 - up, a, .8, .8); bossAPut(g, 'D1Brow', 8, -9.4 - up, -a, 1.05, 1.05);
  }
  DRAW.bossBramble2 = (g, e, W, x, y, t) => {
    bossAWarm('D1 em ha ra'); const A = arenaOf(W); if (!A) return;
    const P = W.P, ph = e.ph || 1, dy = e.dying ? 1 : 0, d = e.dir < 0 ? -1 : 1, nap = W.arena === 0 && !dy, st = dy ? 99 : nap ? -1 : e.st | 0, raw = e.tm || 0, tm = Math.max(0, raw), fl = bossAFl(e), gy = A.y1 - 48, cx = x + 21 + bossAQuake(e) * (dy ? .5 : 1), fy = y + 34, hot = ph === 3, mk = e.mk === undefined ? 1 : e.mk | 0;
    if (M.W !== W) { M.W = W; M.mk = mk; M.t = M.ct = -9; } else if (mk !== M.mk) { if (mk < M.mk && g !== NOG) { if (!mk) { M.t = t; M.x = cx + d * 22; M.y = y + 8; M.d = P.x + 5 > cx ? -1 : 1; M.k = (ph > 1 && M.mk > 1 ? 'b' : 'a') + (hot ? '3' : ''); } M.ct = t; } M.mk = mk; }
    // ---- pose. pitch turns the trunk, hd the head, L = [far fore, far hind, near fore, near hind] angles, U = lifts
    let pitch = 0, by = Math.sin(t * 2.4) * .7, sq = 1, hd = Math.sin(t * 1.7) * .03, hy = 0, hx = 0, L0 = 0, L1 = 0, L2 = 0, L3 = 0, U0 = 0, U1 = 0, U2 = 0, U3 = 0, open = 0, em = -1, mask = mk, slip = 0, grow = 1, jaw = 0, shk = 0, clip = 0, lx = clamp((P.x + 5 - cx) / 50, -1, 1) * d, ly = clamp((P.y - y - 6) / 50, -1, 1), rage = hot ? 1 : 0, tail = 3.2;
    const gait = (w, a, u) => { L0 = Math.sin(w) * a; L1 = Math.sin(w + 2.6) * a; L2 = Math.sin(w + 1) * a; L3 = Math.sin(w + 3.6) * a; U0 = Math.max(0, Math.cos(w)) * u; U1 = Math.max(0, Math.cos(w + 2.6)) * u; U2 = Math.max(0, Math.cos(w + 1)) * u; U3 = Math.max(0, Math.cos(w + 3.6)) * u; };
    if (st === -1) { sq = .9 + Math.sin(t * 1.4) * .018; hd = .46 + Math.sin(t * 1.4) * .03; hy = 6; by = 1.5; em = -2; L0 = L2 = .5; L1 = L3 = -.5; tail = 1; }
    else if (st === 0) {
      if (raw < 0) { const k = cl(1 + raw / .9); hd = -.5 * Math.sin(k * 3.14); jaw = Math.sin(cl(k * 1.3) * 3.14); shk = Math.sin(t * 50) * 1.2 * (1 - k); sq = .9 + .1 * ez(k * 3); rage = 1; }
      else { const w = t * 6.4; gait(w, .32, 3); by = -Math.abs(Math.sin(w)) * 1.3; hd = .1 + Math.sin(w * .5) * .06; jaw = Math.max(0, Math.sin(t * 13)) * .25; }
    } else if (st === 1) { const k = ez(tm / .2); pitch = .3 * k; hd = .62 * k; hy = 5 * k; hx = -2 * k; shk = Math.sin(t * 64) * .8 * k; L1 = L3 = -.3 * k; L0 = L2 = .16 * k; clip = 1; rage = 1; }
    else if (st === 2) { const k = ez(tm / .22); pitch = lerp(.3, -.34, k); hd = lerp(.62, -.34, k); hy = 5 - 7 * k; by = -2 * k + Math.sin(t * 50) * .4; L0 = L2 = -.4 * k; U2 = 4 * k; L1 = L3 = .2 * k; jaw = .5 * k; }
    else if (st === 3) { const k = ez(tm / .12), b = ez((tm - .16) / .3); pitch = lerp(-.34, .16, k) * (1 - b); hd = lerp(-.34, .3, k) * (1 - b); jaw = 1 - b; L0 = L2 = .4 * k * (1 - b); by = 2 * k * (1 - b); }
    else if (st === 4) { const k = ez(tm / .2), w = t * 9; pitch = .14 * k; hd = .34 * k; hy = 4 * k; L1 = Math.sin(w) * .24; L3 = Math.sin(w + 2.4) * .24; L0 = .1; L2 = -.5 + Math.sin(t * 15) * .75; U2 = 1.5 + Math.max(0, -Math.sin(t * 15)) * 4; shk = Math.sin(t * 58) * .45 * k; rage = 1; tail = 9; }
    else if (st === 5) {
      const up = !P.ground && P.st === 'play' && !P.ride, l = M.lu = (M.lu || 0) + ((up ? 1 : 0) - (M.lu || 0)) * Math.min(1, V.dt * 16); rage = 1; tail = 15; if (e.gr) { const w = t * 19; gait(w, 1, 4); by = -Math.abs(Math.sin(w * .5)) * 3.4; pitch = .1 + Math.sin(w) * .05 - l * .08; } else { L0 = L2 = -1.1; L1 = L3 = 1.05; pitch = clamp(e.vy / 1300, -.24, .22); U0 = U2 = 3; } hd = lerp(.34, -.62, l); hy = lerp(4, -4, l); jaw = l * .45; if (l > .5) { lx = .5; ly = -.95; }
    } else if (st === 7) open = ez((tm - .1) / .22) * (1 - ez((tm - (2.85 - ph * .2)) / .15));
    else if (st === 8) { const k = cl(tm / .95); pitch = -.1 * (1 - k); hd = .24 + Math.sin(t * 6) * .1; hy = 3; by = 1; shk = Math.sin(t * 60) * (tm < .16 ? 1.8 : 0); if (!e.gr) { L0 = L2 = -.7; L1 = L3 = .6; } else { L0 = -.3; L2 = .34; L1 = .2; L3 = -.24; } em = 1; tail = 2; }
    else if (st === 9) { const k = ez(tm / .25); em = tm < .7 ? 0 : 1; open = ez((tm - .06) / .2) * (1 - ez((tm - (3.25 - ph * .2)) / .15)); if (!e.gr) { pitch = -.5; L0 = L2 = -1.1; L1 = L3 = .9; hd = -.4; jaw = 1; } else { pitch = -.42 * k; by = 5 * k; hd = .4 * k + Math.sin(t * 3) * .1; hy = 2; L1 = L3 = -1.35 * k; U1 = U3 = -2; L0 = -.1; L2 = .3 + Math.sin(t * 3) * .1; jaw = .35; } }      // sat down hard
    else if (st === 10) { const k = cl(tm / .85); grow = mk && !e.up ? 1 : ez((tm - .2) / .55); if (!mk) mask = ph > 1 ? 2 : 1; else mask = Math.max(mk, ph > 1 ? 2 : 1); em = 4; if (fy > gy + 1) { pitch = -.4; clip = 2; gait(t * 16, .9, 4); hd = -.2; jaw = .5; } else { shk = Math.sin(tm * 46) * 2.2 * (1 - k); hd = Math.sin(tm * 46 + 1) * .2 * (1 - k); } }
    else if (st === 11) { const k = ez(tm / .22); sq = 1 - .2 * k; hd = -.72 * k; hy = -2 * k; lx = .4; ly = -1; by = Math.sin(t * 55) * .4 * k; L1 = L3 = -.3 * k; rage = 1; tail = 11; }
    else if (st === 12) { sq = 1.08; pitch = -.7; hd = -.3; L0 = L2 = -2.3; L1 = L3 = .7; jaw = .3; }
    else if (st === 14) { pitch = lerp(-.6, .7, ez(tm / .35)); gait(t * 26, 1.1, 0); hd = -.3; em = 0; jaw = 1; }
    else if (st === 15) { const k = ez(tm / .1); open = ez((tm - .08) / .2) * (1 - ez((tm - 1.8) / .15)); pitch = .42 * k; hd = -.1 * k + Math.sin(t * 3) * .05; hy = -9; hx = 3; by = 1; clip = 1; const w = t * 9; L1 = -.9 + Math.sin(w) * .4; L3 = -.6 + Math.sin(w + 2) * .4; L0 = -.62; L2 = -.55; em = 1; tail = 8; }
    else if (st === 16) { const k = cl(tm / .35), r = ez((tm - .33) / .14) * (1 - ez((tm - 1.05) / .22)); sq = 1 - .16 * ez(k * 1.4) * (1 - r) + .06 * r; pitch = -.2 * r; hd = .4 * ez(k * 1.4) * (1 - r) - .55 * r; jaw = r; shk = Math.sin(t * 60) * (r + .3); mask = 2; grow = ez((tm - .3) / .4); em = r > .1 ? 3 : 4; rage = 1; L0 = L2 = .14; }
    else if (st === 17) { const w = t * 14; U0 = Math.max(0, Math.sin(w)) * 7; U2 = Math.max(0, -Math.sin(w)) * 7; L0 = -Math.max(0, Math.sin(w)) * .5; L2 = -Math.max(0, -Math.sin(w)) * .5; pitch = -.08; hd = -.12 + Math.sin(w * 2) * .05; by = Math.sin(w * 2) * .8; rage = 1; jaw = .4; }
    else if (st === 99) { const k = ez(e.dT / 1.2); sq = 1 - .12 * k + Math.sin(t * 2) * .01; hd = .16 * k; hy = 2 * k; by = 3 * k; L1 = L3 = -.8 * k; em = e.dT < .5 ? 0 : 2; open = 1; mask = 0; tail = 2; jaw = e.dT > .9 && e.dT < 1.7 ? .5 : 0; }
    if (st === 7 || st === 9 || st === 15) slip = 1; if (st === 14) slip = .5; if (grow < .02) mask = 0;
    const a0 = bossAFade(e), mid = fy - 18; light(cx, mid, 78, hot ? '#ff9a6a' : '#ffd9a8', .5);
    // ---- behind him
    if (st !== 7 && !(st === 10 && fy > gy + 1)) bossAShadow(g, cx, gy, 33 * (1 - clamp((gy - fy) / 130, 0, .75)));
    g.globalAlpha = a0;
    if (st === 5) { g.globalAlpha = .5; g.strokeStyle = '#fff4dc'; g.lineWidth = 1.3; for (let i = 0; i < 6; i++) { const q = (t * 5 + i * .37) % 1, yy = fy - 5 - i * 7.4; g.beginPath(); g.moveTo(cx - d * (30 + q * 20), yy); g.lineTo(cx - d * (46 + q * 34), yy); g.stroke(); } for (let i = 0; i < 5; i++) { const q = (t * 1.6 + i / 5) % 1; g.globalAlpha = 1 - q; bossALeaf(g, cx - d * (20 + q * 62), fy - 30 + Math.sin(i * 9) * 10 + q * 20 + Math.sin(t * 8 + i) * 3, t * 7 + i, 7, 3.2, LF[ph][2 + (i & 1)], 0); } for (let i = 0; i < 4 && e.gr; i++) { const q = (t * 3 + i / 4) % 1; dust(g, cx - d * (12 + q * 40), gy - 2 - q * 9, 3 + q * 5, .55 * (1 - q)); } g.globalAlpha = a0; }
    if (st === 1) {                                         // the slab he is after: it lifts, cracks and spits dust
      const sx = (e.hc || 0) * T + 24, k = cl(tm / (.76 - ph * .06)), lift = 1.5 + k * 5; g.save(); g.beginPath(); g.rect(sx - 34, gy - 44, 68, 46); g.clip(); glow(g, sx, gy, 34, '#ff8a3c', .25 + .35 * k); bossAPut(g, 'D1Slab48', sx + Math.sin(t * 71) * (.4 + k * .9), gy + 6.4 - lift, Math.sin(t * 53) * .02 * (1 + k)); g.restore();
      g.strokeStyle = '#120609'; g.lineWidth = 1.6 + k * 1.4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(sx + s * 25, gy - 1); g.lineTo(sx + s * (23 - k * 1.5), gy + 6); g.lineTo(sx + s * 25.6, gy + 6 + k * 9); g.lineTo(sx + s * 22, gy + 6 + k * 18); g.stroke(); } for (let i = 0; i < 8; i++) { const q = (t * 2.6 + i / 8) % 1, s = i & 1 ? 1 : -1; dust(g, sx + s * (22 + q * 9), gy - 1 - q * 13, 1.6 + q * 3.4, .75 * (1 - q)); } g.globalAlpha = a0; light(sx, gy - 4, 40, '#ffb060', .5 + k * .3);
    }
    // ---- the hanging boar: ropes of root from his hooves to the loop
    const loc = -d, hook = st === 13; let hx0 = 0, hy0 = 0; if (hook) { const an = e.an || 0; hx0 = -Math.sin(an) * 60 * d; hy0 = -Math.cos(an) * 60; pitch = -.86 + an * d * .42; const v = Math.cos(cl(tm / .9) * 3.14); L1 = .55 + v * .5; L3 = .35 + v * .6; hd = .24 - an * d * .2; em = -1; jaw = .2; tail = 8; void loc; }
    // ---- stuck in his own hole: only what sticks out
    if (st === 7) {
      const hxx = e.x - 3, w = t * 11, dz = Math.sin(t * 3.1) * .1; g.save(); g.beginPath(); g.rect(cx - 90, gy - 90, 180, 90.5); g.rect(hxx + 1, gy, 46, 33); g.clip(); g.translate(cx, gy); g.scale(d, 1); const pl = ez(tm / .16), yy = 10 - 6 * Math.sin(cl(tm / .3) * 3.14);
      const kick = (X, i, a, z) => bossAPut(g, 'D1Leg', X, yy - 15, Math.PI + a + Math.sin(w + i * 1.9) * .3, z, z * 1.12, fl);
      kick(-7, 0, -.12, .95); kick(8, 1, .1, .95); bossAPut(g, 'D1Belly' + ph, 0, yy - 8, Math.sin(w * .5) * .03, .9, .95 + Math.sin(w) * .02, fl); if (open > .02) 
      kick(-19, 2, -.6, 1); kick(18, 3, .5, 1);
      if (open > .02) bossAEmber(g, -11, yy - 35 - 3 * open, open, t); g.save(); g.translate(26, -8 + (10 - yy) * -.2 + Math.sin(t * 6) * .5); g.rotate(-.06 + dz); bossAPut(g, 'D1Horn' + ph, 2, -8, -.6, .72, .72, fl); if (mk) bossAPut(g, 'D1Mask' + (mk > 1 ? 'b' : 'a') + (hot ? '3' : ''), -9, -13, -1.25, .74, .74, fl); bossAPut(g, 'D1Horn' + ph, -3, -8, -.75, .8, .8, fl); bossAPut(g, 'D1Head', 0, 0, 0, .96, .96, fl); bossAPut(g, 'D1Ear', -3, -9, .9 + Math.sin(t * 8) * .2, .9, .9, fl); eyes(g, tm < .5 ? 0 : 1, t, .2, -.5); g.fillStyle = '#5a1c34'; bossAEll(g, 19, 10.6, 3.6, 2 + Math.sin(t * 7) * .8); g.fill(); g.strokeStyle = ED; g.lineWidth = 1.2; g.stroke(); g.restore(); g.restore(); void pl;
      g.save(); g.translate(hxx + 24, gy); for (const [X, r, s] of [[-24, .5, 1], [-15, .1, .8], [16, -.2, .8], [24, -.6, 1]]) { g.save(); g.translate(X, 0); g.rotate(r); g.scale(s, s); bossAPoly(g, [-5, 2, -3, -7, 1, -4, 4, -8, 6, 2]); bossAInk(g, bossALin(g, 0, -7, 0, 2, '#d29a70', '#6e4340'), ED, 2); g.restore(); } g.restore();      // the splintered rim he is wedged in
      bossAStars(g, cx + d * 26, gy - 28, 12, t, open); for (let i = 0; i < 3 && tm < .5; i++) { const q = cl(tm / .5); dust(g, cx + (i - 1) * 26 * (1 + q), gy - 4 - q * 12, 4 + q * 7, .7 * (1 - q)); } g.globalAlpha = 1;
      if (hot) glow(g, cx, gy - 12, 40, '#ff5a1e', .16); flying(g, t, gy); return;
    }
    if (dy) { bossADieFx(g, e, cx, mid - 6, '#ffb03c', t); g.globalAlpha = a0; }       // the light is behind him: one wants to see his face
    g.save(); if (clip === 1) { g.beginPath(); g.rect(cx - 120, gy - 140, 240, 141.5); g.clip(); } else if (clip === 2) { g.beginPath(); g.rect(cx - 120, gy - 140, 240, 140.5); g.rect(cx - 24, gy, 48, 33); g.clip(); }
    g.translate(cx + shk, fy); g.scale(d * (2 - sq), sq); g.translate(0, -18 + by);
    if (hook) for (const o of [-1.4, 1.4]) { const sx = Math.cos(pitch) * 15 + Math.sin(pitch) * 2 * -1, sy = Math.sin(pitch) * 15 - 6; root(g, 3.6, wood(ph), hx0 + o * 2, hy0 - by - 1, (hx0 + sx) / 2 + o * 5, (hy0 + sy) / 2, sx + (hx0 - sx) * .34 + o * 2, sy + (hy0 - sy) * .34); }
    g.rotate(pitch); const lg = (X, a, u) => bossAPut(g, 'D1Leg', X, 2 - u, a - pitch * (st === 5 || hook || st === 12 || st === 14 || st === 99 ? 0 : .8), .95, .95, fl), arm = (X, o) => { const c = Math.cos(-pitch), s = Math.sin(-pitch), X1 = hx0 * c - hy0 * s - X, Y1 = hx0 * s + hy0 * c - 2; bossAPut(g, 'D1Leg', X, 1, Math.atan2(-X1, Y1) + o, .95, 1.18, fl); };
    const kf = dy ? ez((e.dT - .35) / .8) : 0, hn = 'D1Horn' + (kf > .5 ? 4 : ph); bossAPut(g, 'D1Tail' + (kf > .5 ? 4 : ph), -28, -5, Math.sin(t * tail) * .3 + (st === 5 ? .35 : 0), 1, 1, fl);
    const HX = 23 + hx, HY = -4 + hy; if (hook) arm(17, .05); else lg(17, L0, U0); lg(-12, L1, U1); 
    if (kf < 1) bossAPut(g, 'D1Body' + ph, 0, 0, 0, 1 + Math.sin(t * 2.4) * .011, 1 - Math.sin(t * 2.4) * .011, fl); if (kf > 0) { g.globalAlpha = a0 * Math.min(1, kf * 1.3); bossAPut(g, 'D1Body4', 0, 0, 0, 1, 1); g.globalAlpha = a0; }
    bloom(g, -8, -27, open, t, fl); lg(-17, L3, U3); if (hook) arm(12, -.08); else lg(12, L2, U2);
    // ---- head
    g.save(); g.translate(HX, HY); g.rotate(hd); bossAPut(g, hn, 9, -9, st === 15 ? .8 : -.34, .84, .84, fl); if (st === 15) bossAPut(g, hn, 1, -8, 1.02, 1, 1, fl); const bare = em >= 0 || !mask || slip || grow < 1 || dy; bossAPut(g, 'D1Ear', -3, -10, .75 + Math.sin(t * 3 + 1) * .12 - (st === 5 ? .5 : 0), .9, .9, fl);
    if (bare) { bossAPut(g, 'D1Head', 0, 0, 0, 1, 1, fl); if (jaw > .05) { g.fillStyle = '#5a1c34'; bossAEll(g, 19, 10.6, 4.2, 1.4 + jaw * 3.4, .1); g.fill(); g.strokeStyle = ED; g.lineWidth = 1.2; g.stroke(); g.fillStyle = '#e8707c'; bossAEll(g, 18.4, 11.6 + jaw * 1.6, 2.4, jaw * 1.6, .1); g.fill(); } eyes(g, em < 0 ? 3 : em, t, lx, ly); }
    if (mask && !dy) {
      const n = 'D1Mask' + (mask > 1 ? 'b' : 'a') + (hot ? '3' : ''); if (grow < 1) {              // roots creep over his face and knit themselves shut
        g.save(); g.beginPath(); g.rect(-34, -50, 34 + 40 * grow - 6, 90); g.clip(); bossAPut(g, n, 0, 0, 0, 1, 1, fl); g.restore(); for (let i = 0; i < 4; i++) { const q = 34 * grow - 10; root(g, 2.6, hot ? RH : RO, q - 8, -14 + i * 7.4, q + 2, -16 + i * 8, q + 6 + Math.sin(t * 20 + i) * 2, -13 + i * 7.4); }
      } else if (slip) bossAPut(g, n, -9 * slip, -13 * slip, -1.2 * slip, 1 - .2 * slip, 1 - .2 * slip, fl);
      else {
        bossAPut(g, n, 0, 0, 0, 1, 1, fl); if (jaw > .05) { g.fillStyle = '#2a0a10'; bossAEll(g, 19, 12.6, 6, 1 + jaw * 4, .06); g.fill(); g.strokeStyle = ED; g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#ffb060'; g.globalAlpha = a0 * jaw * .8; bossAEll(g, 17, 13.4, 3.4, jaw * 2); g.fill(); g.globalAlpha = a0; }
        if (em === 1) { g.strokeStyle = '#ffd98a'; g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i < 17; i++) { const a = i * .75 + t * 7, r = i * .23; g.lineTo(11 + Math.cos(a) * r, -3.4 + Math.sin(a) * r * .8); } g.stroke(); }
        else if (em === -2) bossALine(g, '#ffc23c', 1.6, 7, -3, 11, -1.4, 15.4, -2.6);
        else if ((t * .37 % 1) < .965) { const c = rage ? '#ff4a24' : '#ffc23c', px = 11 + lx * 2.6, py = -3.6 + ly * 1.8; g.save(); bossAPoly(g, SOK); g.clip(); g.fillStyle = c; bossAEll(g, 11, -3.4, 6.4, 4.4); g.fill(); g.fillStyle = '#fff6cc'; bossAEll(g, px, py, 2.5, 2.9); g.fill(); g.fillStyle = ED; bossAEll(g, px, py, 1, 1.7); g.fill(); g.restore(); if (rage) { g.strokeStyle = ED; g.lineWidth = 2.4; g.beginPath(); g.moveTo(3.6, -9.6); g.lineTo(18.4, -5.2); g.stroke(); } glow(g, 11, -3.4, rage ? 19 : 11, c, rage ? .85 : .5); }
      }
      if (t - M.ct < .5 && mk) { const q = (t - M.ct) / .5; for (let i = 0; i < 5; i++) { g.save(); g.globalAlpha = a0 * (1 - q); g.translate(14 + (i - 2) * 5 + (i - 1) * q * 16, -8 - Math.sin(q * 3) * 14 + q * q * 26); g.rotate(q * 9 + i); g.fillStyle = RO[i % 3]; bossAPoly(g, [-3, -1.6, 3, -2, 2, 2]); bossAInk(g, RO[1 + (i & 1)], ED, 1.4); g.restore(); } }
    }
    if (st !== 15) bossAPut(g, hn, (bare ? -3.4 : -.4) - hy * .1, -8, st === 14 ? Math.sin(t * 30) * .06 : 0, 1, 1, fl);
    if (st === 4 || st === 5 && e.gr) for (let i = 0; i < 4; i++) { const q = (t * 2.5 + i / 4) % 1; g.globalAlpha = (1 - q) * .75; g.fillStyle = '#fff'; bossAEll(g, 33 + q * 15, 3 - q * 7 + (i & 1) * 4, 1.8 + q * 4.6, 1.5 + q * 3.8); g.fill(); } g.globalAlpha = a0; g.restore(); g.restore();
    if (st === 2 || st === 3) for (const o of W.ents) if (o.t === 'rootSlab' && !o.dead && !o.st) DRAW.rootSlab(g, o, W, x + 1 + (o.x - e.x - 1), y + (o.y - e.y), t);      // held over his antlers
    // ---- around him
    if (nap) {                                              // tucked in by the Taproot
      const s = Math.sin(t * 1.4) * .8; for (const [a, h, b, w] of [[-34, 40, -4, 6], [-14, 50, 20, 6.6], [6, 38, 38, 5.4]]) root(g, w, wood(ph), cx + a, gy + 2, cx + (a + b) / 2, gy - h * 1.62 - s, cx + b, gy + 2); for (const [a, h] of [[-19, 31], [4, 39], [24, 29]]) bossALeaf(g, cx + a, gy - h - s, 2.2, 8, 3.6, LF[1][2], 'rgba(30,10,8,.3)'); bossAZzz(g, cx + d * 40 - 8, gy - 34, t, '#fff6d8');
    } else if (st === 0 && raw < 0) { const q = cl(1 + raw / .9), k = cl(q * 2.4); if (k < 1) for (const [a, h, b, w] of [[-34, 40, -4, 6], [-14, 50, 20, 6.6], [6, 38, 38, 5.4]]) for (const s of [0, 1]) { g.globalAlpha = 1 - k; const X = cx + (s ? b : a), o = s ? 1 : -1; root(g, w, wood(ph), X, gy + 2, X + o * 10 * k, gy - h * .7, X + o * (6 + 34 * k), gy - h * (1 - k * .8)); } g.globalAlpha = 1; }
    if (st === 4) { for (let i = 0; i < 4; i++) { const q = (t * 2.4 + i / 4) % 1; dust(g, cx - d * (2 + q * 26), gy - 2 - q * 11, 2 + q * 5, .7 * (1 - q)); } g.globalAlpha = 1; const k = cl(tm / .7); glow(g, cx + d * 26, fy - 18, 22 + k * 18, '#ff4a24', .2 + .4 * k); }
    if (st === 17) for (let i = 0; i < 3; i++) { const q = (t * 2.2 + i / 3) % 1; g.globalAlpha = (1 - q) * .8; g.strokeStyle = '#ff9a4a'; g.lineWidth = 2.6 * (1 - q) + .4; bossAEll(g, cx + d * 14, gy - 1, 12 + q * 54, 2.4 + q * 5); g.stroke(); } g.globalAlpha = 1;
    if (st === 11) for (const h of W.ents) if (h.t === 'hook' && h.x > A.x0 && h.x < A.x1) { const k = cl(tm / .3), hx1 = h.x + 6 + Math.sin(t * 60 + h.x) * 1.2; g.strokeStyle = '#ffb060'; g.lineWidth = 1.8; g.globalAlpha = k * (.55 + .45 * Math.sin(t * 22)); for (const s of [-1, 1]) { g.beginPath(); g.arc(hx1, h.y + 6, 14, s > 0 ? -.6 : Math.PI - .6, s > 0 ? .6 : Math.PI + .6); g.stroke(); } for (let i = 0; i < 3; i++) { const q = (t * 1.7 + i / 3 + h.x * .01) % 1; dust(g, h.x + 1 + i * 5, h.y + 12 + q * 26, 1.7, k * (1 - q), '#d9a684'); } } g.globalAlpha = 1;
    if (st === 16) { const r = cl((tm - .35) / .8); if (tm > .35) for (let i = 0; i < 3; i++) { const q = cl(r * 1.4 - i * .16); g.globalAlpha = (1 - q) * .8; g.strokeStyle = i & 1 ? '#fff0c0' : LF[ph][3]; g.lineWidth = 5 * (1 - q) + .5; bossAEll(g, cx + d * 20, mid - 6, 14 + q * 90, 12 + q * 74); g.stroke(); } g.globalAlpha = 1; glow(g, cx, mid, 60, LF[ph][3], .5 * Math.sin(cl(tm / 1.3) * 3.14)); }
    if (open > .3 && !dy) bossAStars(g, cx + d * (st === 15 ? 30 : 24), fy - (st === 15 ? 30 : 42), 15, t, open); if (st === 8) bossAStars(g, cx + d * 26, fy - 44, 14, t, Math.min(1, tm * 5));
    if (hot && !dy && st !== 15) { glow(g, cx, mid - 2, 50, '#ff5a1e', .2 + .07 * Math.sin(t * 7)); for (let i = 0; i < 7; i++) { const q = (t * .8 + i * .17) % 1; g.globalAlpha = 1 - q; g.fillStyle = '#ffb45a'; g.fillRect(cx - 28 + hash2(i, 3) * 56 + Math.sin(t * 3 + i) * 4, fy - 26 - q * 40, 1.5, 1.5); } g.globalAlpha = 1; }
    if (dy) {                                               // the last roots let go of him
      for (let i = 0; i < 7; i++) { const s = e.dT - .15 - i * .13; if (s < 0) continue; const X = cx - 30 + i * 10, Y = Math.min(gy - 2, mid - 12 + hash2(i, 4) * 14 - 40 * s + 230 * s * s), q = cl((s - .7) / .5); g.save(); g.globalAlpha = a0 * (1 - q); g.translate(X + (i - 3) * 16 * Math.min(s, .5), Y); g.rotate((hash2(i, 6) - .5) * 9 * Math.min(s, .45)); root(g, 5, wood(ph), -10, 0, 0, -7 + i, 11, 1); g.restore(); }
      if (e.dT > 1.7) glow(g, cx, mid, 130, '#fff0c0', cl((e.dT - 1.7) / .4)); if (e.dT > .9 && e.dT < 1.9) { const q = (e.dT - .9); g.globalAlpha = a0 * (1 - q) * .8; g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { bossAEll(g, cx + d * (54 + q * 16 + i * 5), mid + 2 - q * 6 - i * 3, 2.4 + q * 3, 2 + q * 2.4); g.fill(); } g.globalAlpha = 1; }
    }
    flying(g, t, gy);
  };
  // the mask on its way out: a spin, one bounce, and it comes apart into leaves
  function flying(g, t, gy) {
    const s = t - M.t; if (s < 0 || s > 1.5) return; const u = Math.min(s, .62), X = M.x + M.d * (150 * u + Math.max(0, s - .62) * 40), Y0 = M.y - 170 * u + 460 * u * u, Y = s < .62 ? Math.min(gy - 10, Y0) : gy - 10 - Math.sin(cl((s - .62) / .36) * 3.14) * 12, q = cl((s - .85) / .6); g.save(); g.globalAlpha = 1 - q; g.translate(X, Y); g.rotate(M.d * (s < .62 ? s * 11 : 6.8 + (s - .62) * 3)); g.scale(-M.d, 1); bossAPut(g, 'D1Mask' + M.k, -10, 0, 0, .96); g.restore();
    if (s > .7) for (let i = 0; i < 6; i++) { g.globalAlpha = Math.min(1, (1.5 - s) * 2); const k = s - .7; bossALeaf(g, X + (i - 2.5) * (6 + k * 26), Y - 6 - Math.sin(k * 3 + i) * 12 - k * 8, i + t * 4, 7, 3.2, LF[1][1 + (i % 3)], 0); } g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- his private things
  DRAW.rootHole = (g, e, W, x, y, t) => {
    bossAPut(g, 'D1Hole', x, y); if (e.st) { const k = ez(e.tm / .5); for (let i = 0; i < 5; i++) for (const s of [0, 1]) { const X = s ? x + 49 : x - 1, Y = y + 2 + i * 6.4 + s * 3, L = (s ? -1 : 1) * 32 * cl(k * 1.3 - i * .06); if (L) root(g, 4, i & 1 ? RO : wood(3), X, Y, X + L * .5, Y - 6 + Math.sin(t * 30 + i) * .6, X + L, Y + 1.4); } } else { const q = (t * .5) % 1; for (let i = 0; i < 2; i++) dust(g, x + 14 + i * 20, y + 26 - ((q + i * .5) % 1) * 20, 1.2, .3 * (1 - (q + i * .5) % 1)); g.globalAlpha = 1; }
  };
  DRAW.rootSlab = (g, e, W, x, y, t) => {
    const cx = x + 20, A = arenaOf(W), cy = y + 6 - 17 * (e.st ? 1 - ez(e.tm / .3) : ez(e.tm / .3)); if (e.st && A) {                      // where it will come down
      const gy = A.y1 - 48, k = cl(e.tm / .8), X = e.tx === undefined ? cx : e.tx; g.globalAlpha = .55 + .35 * k + (k > .6 ? .1 * Math.sin(t * 44) : 0); bossAPut(g, 'D1Mark', X, gy - 1, 0, 1.25 - k * .4, 1.1); g.globalAlpha = .4 + .4 * k; bossAShadow(g, X, gy, 12 + k * 12, .8); g.globalAlpha = 1; light(X, gy - 2, 34, '#ff7a4a', .45);
      for (let i = 3; i > 0; i--) { g.globalAlpha = .12 * (4 - i); bossAPut(g, 'D1Slab', cx - e.vx * .02 * i, cy - e.vy * .02 * i, t * 3); } g.globalAlpha = 1; for (let i = 0; i < 4; i++) { const q = (t * 3 + i / 4) % 1; dust(g, cx - e.vx * q * .12 + (i - 1.5) * 7, cy - e.vy * q * .1 + q * 10, 2 * (1 - q) + .6, .7 * (1 - q), '#a87a62'); } g.globalAlpha = 1; glow(g, cx, cy, 28, '#ff8a3c', .3);
    } else for (let i = 0; i < 5; i++) { const q = (t * 1.9 + i / 5) % 1; dust(g, cx - 18 + i * 9, cy + 8 + q * 26, 1.7 * (1 - q) + .5, .8 * (1 - q), '#a87a62'); } g.globalAlpha = 1;
    bossAPut(g, 'D1Slab', cx, cy, e.st ? e.tm * (e.vx < 0 ? -1 : 1) * 1.6 : Math.sin(t * 40) * .02); light(cx, cy, 42, '#ffc890', .5);
  };
  DRAW.rootLash = (g, e, W, x, y, t) => {
    const cx = x + 7, gy = y + 46, warn = e.warn || .8, k = cl(e.tm / warn), q = e.tm - warn; g.save();
    if (!e.st) {
      g.globalAlpha = (.08 + .16 * k) * (.7 + .3 * Math.sin(t * 26)); g.fillStyle = '#ff5a34'; g.fillRect(cx - 7, gy - 46 * ez(k * 2), 14, 46 * ez(k * 2)); g.globalAlpha = .5 + .5 * k; bossAPut(g, 'D1Mark', cx, gy - 1, 0, .72 - k * .2, 1); g.globalAlpha = 1; glow(g, cx, gy - 2, 14 + k * 12, '#ff5a2a', .3 + .4 * k);
      g.beginPath(); g.rect(cx - 30, gy - 40, 60, 41); g.clip(); bossAPut(g, 'D1Lash', cx + Math.sin(t * 52) * .7 * k, gy + 50 - 12 * k, Math.sin(t * 31) * .05, 1.1, 1);
      for (const [X, r, o] of [[-9, 4.4, 0], [8, 4.8, 1], [0, 5.6, 2]]) { const b = 1 + Math.sin(t * 17 + o * 2) * .22 * (.4 + k); bossAEll(g, cx + X, gy + 1.4, r * 1.1, r * .9 * b); bossAInk(g, bossALin(g, 0, gy - 5, 0, gy + 1, '#d9a684', '#7c4e44'), ED, 1.7); } for (let i = 0; i < 5; i++) { const p = (t * 2.8 + i / 5) % 1; dust(g, cx + (hash2(i, 7) - .5) * 26 * (1 + p), gy - 4 - Math.sin(p * 3.14) * (7 + 6 * k), 1.5, 1 - p, '#e0b090'); } g.globalAlpha = 1; light(cx, gy - 4, 32, '#ff7a4a', .4 + k * .3);
    } else {
      const h = e.st === 1 ? ez(cl(q / .06)) * (1 + .16 * Math.sin(cl(q / .2) * 3.14)) : 1 - ez((q - .42) / .24), sw = Math.sin(t * 34) * .07 + (e.st === 1 ? .25 * (1 - cl(q / .14)) : 0); g.beginPath(); g.rect(cx - 40, gy - 90, 80, 91); g.clip(); glow(g, cx, gy - 24, 34, '#ff4a24', .4 * h); bossAPut(g, 'D1Lash', cx, gy + 3 + (1 - h) * 58, sw, 1, 1); for (const [X, r] of [[-8, 5], [8, 5.4], [0, 4]]) { bossAEll(g, cx + X, gy + 1.6, r * 1.2, r); bossAInk(g, bossALin(g, 0, gy - 4, 0, gy + 1, '#d9a684', '#7c4e44'), ED, 1.7); } light(cx, gy - 24, 52, '#ff7a4a', .7 * h);
    }
    g.restore();
  };
}
