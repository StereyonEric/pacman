// ============================================================================
// gfx/boss_trench.js : LADY LUMEN'S SHADOW (sim/deep5.js) and her false lights,
// and TRENCH_ART, the lamp that the angler (foes_trench.js, loaded later) shares with her.
//   She is the photographic negative of the lantern lady: the same proud head, but black coral for a crown,
//   lionfish spines for a collar, ink for a gown and an empty cage where the lantern burns.
//   FAINT = chalk lines on dark water, see-through · BLACK = an eclipse, solid night with a burning rim ·
//   LIT = overexposed, ivory and rose, the only time you see whom she was cut from.
//   Every blow leaves a crack that light leaks out of. In phase 2 and 3 more eyes open.
// She is painted into a canvas of her own, always facing right, and laid into the room as one picture:
// that is what makes her see-through as a whole and gives the rim. Parts: keys D5… of bossart_a.js's kit.
// ============================================================================
const TRENCH_ART = {
  ED: '#070820', ez: k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), fr: v => v - Math.floor(v),
  // the little lamp every liar down here carries: lime and gentle while it sways, white hot while it stands still. hot 0..1, dim 0..1, a tilt
  bulb(g, x, y, s, t, hot, dim = 1, a = 0) {
    const E = TRENCH_ART.ED; g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(s, s); objHalo(g, 0, 0, 13 + hot * 7 + Math.sin(t * 5) * .8, hot > .5 ? '#ff9a4a' : '#c8ff7a', (.55 + .4 * hot) * dim);
    g.beginPath(); g.moveTo(0, -4.4); g.bezierCurveTo(2.2, -3, 3.7, -.8, 3.5, 1.2); g.bezierCurveTo(3.2, 4.6, -3.2, 4.6, -3.5, 1.2); g.bezierCurveTo(-3.7, -.8, -2.2, -3, 0, -4.4); g.closePath(); objInk(g, dim < .6 ? '#6a7a5a' : hot > .5 ? '#ffb45a' : '#c4f07a', E, 1.9); objC(g, 0, 1, 2 + hot * .5); objF(g, dim < .6 ? '#a8b890' : '#fffde8'); objR(g, -1.7, -5.4, 3.4, 1.8, .7); objInk(g, '#8a94c8', E, 1.2);
    if (hot > .05) { g.globalAlpha = hot; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + .5, r = 6.6 + Math.sin(t * 30 + i * 2) * .8; objL(g, Math.cos(q) * r, .6 + Math.sin(q) * r, Math.cos(q) * (r + 3.4), .6 + Math.sin(q) * (r + 3.4), '#ffe0a0', 1.3); } g.globalAlpha = 1; } g.restore();
  },
};
{
  const { ED, ez, fr, bulb } = TRENCH_ART, part = bossAPart, W0 = 252, H0 = 196, OX = 142, OY = 104;
  // ed inner lines · bd body gradient · hi rim light · dp dapples · th teeth · lp lip · fn fin gradient root→tip · fe its rays · co coral [light, base] · pr pearls · gl lantern glass · gn gown [near, mid, far] · ge gown edge · rim contour
  const PAL = {
    F: { ed: '#c2d0ff', bd: ['#8c9df0', '#5566c8', '#323e96', '#1e2668'], hi: '#f0f4ff', dp: 'rgba(210,222,255,.28)', th: '#eef2ff', lp: '#aebcff', fn: ['#4454b0', '#6a7cd8', '#aebcff'], fe: 'rgba(236,240,255,.8)', co: ['#b8c6ff', '#6474cc'], pr: '#f4f6ff', gl: ['#6474cc', '#39468f'], gn: ['#6f80dc', '#5262bc', '#3c4a9c'], ge: '#c8d4ff', rim: '#a4b8ff' },
    B: { ed: '#7a1a38', bd: ['#33123c', '#170819', '#0a040e', '#040106'], hi: '#d8344a', dp: 'rgba(160,30,70,.3)', th: '#ffe4c4', lp: '#e8402e', fn: ['#0a040e', '#1c0820', '#5a1230'], fe: 'rgba(232,60,70,.55)', co: ['#5a1a38', '#150716'], pr: '#ff7a4a', gl: ['#2a0c20', '#0a040c'], gn: ['#16081c', '#0e0514', '#08030c'], ge: '#8a1f3c', rim: '#ff5626' },
    L: { ed: '#6a2c6e', bd: ['#ffffff', '#fff2e6', '#f8cfe0', '#d08cc4'], hi: '#ffffff', dp: 'rgba(220,120,180,.32)', th: '#ffffff', lp: '#ff7ab0', fn: ['#ffd0e6', '#fff0d8', '#d8fff0'], fe: 'rgba(214,110,170,.6)', co: ['#fffbe8', '#f6cf7c'], pr: '#fff6d0', gl: ['#fffff0', '#ffe48a'], gn: ['#ffe2f0', '#ffd0e4', '#f0b8dc'], ge: '#ffffff', rim: '#ffd45e' },
  };
  const line = bossALine, blob = bossABlob, poly = bossAPoly, ink = bossAInk, lin = bossALin, rad = bossARad, dot = (g, x, y, r, c) => { bossAEll(g, x, y, r, r); g.fillStyle = c; g.fill(); };
  const BODY = [17, -28, 31, -20, 40, -6, 37, 3, 18, 6, 6, 9, 6, 17, 1, 27, -16, 30, -34, 19, -46, 6, -48, -7, -36, -18, -21, -30, 0, -36], JAW = [-8, -4, 2, 6, 14, 9, 27, 4, 35, -8, 40, 0, 35, 13, 19, 21, 0, 18, -11, 6];
  const CORAL = [[4, -9, -1, -13, -12, -21, -19, -30], [2.4, -15, -17, -21, -17, -25, -22], [3.8, -4, -2, -6, -15, -9, -29, -7, -40], [2.2, -8, -22, -13, -28, -13, -34], [4, 2, -2, 3, -16, 1, -30, 4, -46], [2.2, 2, -24, 7, -30, 7, -37], [2, 1.6, -33, -2, -39], [3.6, 7, -2, 10, -14, 15, -22, 15, -33], [2.2, 13, -19, 20, -24, 21, -30], [3, 11, 0, 17, -8, 24, -13]], TIPS = [[-19, -30], [-25, -22], [-7, -40], [-13, -34], [4, -46], [7, -37], [15, -33], [21, -30], [24, -13], [-2, -39]];
  for (const k in PAL) {
    const p = PAL[k];
    part('D5Body' + k, 124, 104, 62, 52, g => {
      for (const [x, y, a, l] of [[-34, -17, -1.02, 9], [-26, -25, -.78, 12], [-16, -32, -.5, 13]]) { g.save(); g.translate(x, y); g.rotate(a); poly(g, [-4.4, 4, -1, -l, 4, 4]); ink(g, p.fn[1], p.ed, 2.4); g.restore(); }
      blob(g, BODY); ink(g, rad(g, 8, -18, 60, ...p.bd), p.ed, 3); g.save(); blob(g, BODY); g.clip();
      g.fillStyle = p.dp; blob(g, [-36, 2, -10, 13, 8, 13, 4, 32, -22, 32]); g.fill(); for (let i = 0; i < 9; i++) { bossAEll(g, -31 + i * 5.6 + (i % 2) * 2, -13 - Math.sin(i / 8 * 3.1) * 13, 2.8, 1.7, .4); g.fill(); } g.strokeStyle = p.dp; g.lineWidth = 1.2; for (let i = 0; i < 6; i++) { bossAEll(g, -28 + i * 7, 13 + i * .4, 13, 13); g.stroke(); }
      g.restore(); g.strokeStyle = p.hi; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-43, -9); g.quadraticCurveTo(-24, -28, 0, -32.4); g.quadraticCurveTo(16, -28, 30, -17); g.stroke();
      for (let i = 0; i < 8; i++) { const u = i / 7, x = lerp(8, 36.6, u), y = lerp(6.8, 1.6, u) - Math.sin(u * 3.1) * 1.2, l = [7, 12, 6, 14, 8, 12, 7, 5][i]; poly(g, [x - 2, y - 1, x + 2, y - 1, x + .7, y + l]); ink(g, p.th, p.ed, 1.4); }
      line(g, p.lp, 2.2, 7, 7.6, 16, 5.8, 27, 4.4, 37, 1.6);
    });
    part('D5Jaw' + k, 58, 46, 14, 18, g => {
      for (let i = 0; i < 7; i++) { const u = i / 6, x = lerp(5, 34, u), y = 7 - Math.pow(u, 2.4) * 13 + Math.sin(u * 3) * 1.5, l = [7, 11, 8, 14, 9, 11, 6][i]; poly(g, [x - 2, y + 3, x + 2, y + 2.4, x + .2, y - l]); ink(g, p.th, p.ed, 1.4); }
      blob(g, JAW); ink(g, lin(g, 0, -4, 0, 21, p.bd[0], p.bd[1], p.bd[2]), p.ed, 3); line(g, p.lp, 1.8, 2, 8.6, 14, 10.6, 26, 6.6, 34, -3);
      for (const [x, y, l] of [[8, 18.4, 7], [18, 18.8, 8.4], [28, 14, 6]]) { g.beginPath(); g.moveTo(x - 1.6, y - .6); g.quadraticCurveTo(x - .4, y + l * .6, x - 2.6, y + l); g.quadraticCurveTo(x + 1.6, y + l * .5, x + 1.6, y - .8); g.closePath(); ink(g, p.bd[1], p.ed, 1.4); }      // barbels
    });
    // crown of black coral, base centre 0,0
    part('D5Crown' + k, 60, 60, 31, 53, g => {
      for (const [c, d] of [[p.ed, 2.6], [p.co[1], 0]]) for (const q of CORAL) line(g, c, q[0] + d, ...q.slice(1)); for (const q of CORAL) line(g, p.co[0], q[0] * .28, ...q.slice(1).map((v, i) => i & 1 ? v : v - q[0] * .22));
      blob(g, [-15, 0, -13, -6, 0, -3.4, 13, -6, 15, 0, 12, 4, 0, 6, -12, 4]); ink(g, lin(g, 0, -6, 0, 5, p.co[0], p.co[1]), p.ed, 2.4); for (const [x, y] of TIPS) { dot(g, x, y, 2.6, p.ed); dot(g, x, y, 1.7, p.pr); }
    });
    // one spine of the collar with the torn web behind it, root 4,17, points +x
    part('D5Fin' + k, 62, 36, 5, 18, g => {
      g.beginPath(); g.moveTo(-4, -4); g.quadraticCurveTo(12, -13, 26, -14); g.quadraticCurveTo(27, -9, 34, -9.4); g.quadraticCurveTo(35, -4.6, 42, -4); g.lineTo(54, 0); g.lineTo(42, 3); g.quadraticCurveTo(35, 4.6, 34.6, 9); g.quadraticCurveTo(28, 8.4, 26, 13); g.quadraticCurveTo(11, 12, -4, 4); g.closePath(); ink(g, lin(g, 0, 0, 50, 0, ...p.fn), p.ed, 2.4); line(g, p.fe, 1.7, 0, 0, 52, 0); for (const a of [-.42, -.2, .2, .42]) line(g, p.fe, .8, 2, a * 5, 27, a * 27);
    });
    // sleeve of lace, root 6,6
    part('D5Fan' + k, 48, 46, 8, 8, g => { blob(g, [-5, -5, 8, -8, 28, -2, 34, 12, 24, 20, 22, 32, 8, 32, 0, 26, -5, 13]); ink(g, rad(g, 0, 0, 36, p.fn[0], p.fn[1], p.fn[2]), p.ed, 2.4); for (let i = 0; i < 6; i++) { const a = i * .29 - .08; line(g, p.fe, 1, Math.cos(a) * 4, Math.sin(a) * 4, Math.cos(a) * 28, Math.sin(a) * 28); } });
    // her lantern: a bent cage, the glass gone, ring at 0,0
    part('D5Cage' + k, 26, 34, 13, 4, g => {
      g.strokeStyle = p.ed; g.lineWidth = 1.8; bossAEll(g, 0, 0, 2.2, 2.2); g.stroke(); blob(g, [-6, 5, 6, 5, 10, 13, 6, 22, -6, 22, -10, 13]); g.globalAlpha = k === 'L' ? 1 : .8; g.fillStyle = rad(g, 0, 13, 11, ...p.gl); g.fill(); g.globalAlpha = 1; if (k !== 'L') { poly(g, [-1, 8, 6, 6.4, 8, 12, 4, 15.4, 2.6, 12]); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(); g.globalCompositeOperation = 'source-over'; }
      blob(g, [-6, 5, 6, 5, 10, 13, 6, 22, -6, 22, -10, 13]); g.strokeStyle = p.ed; g.lineWidth = 3.2; g.stroke(); g.strokeStyle = p.co[0]; g.lineWidth = 1.4; g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 3, 5); g.quadraticCurveTo(s * 5.4, 13, s * 3, 21); g.strokeStyle = p.ed; g.lineWidth = 2.4; g.stroke(); g.strokeStyle = p.co[0]; g.lineWidth = 1; g.stroke(); }
      poly(g, [-7, 6, -4, 1.8, 4, 1.8, 7, 6]); ink(g, p.co[1], p.ed, 2); poly(g, [-6, 21, 6, 21, 3.4, 26, 0, 28.6, -3.4, 26]); ink(g, p.co[1], p.ed, 2);
    });
  }
  // ------------------------------------------------------------------ live cloth: a ribbon of ink with a curling end
  function tend(g, x, y, a, len, w, t, ph, curl, fill, edge, lw = 1) {
    const n = 9, U = [], D = []; let X = x, Y = y, A = a; for (let i = 0; i <= n; i++) { const u = i / n, h = w * (.35 + .65 * Math.sin(Math.min(1, u * 2.4) * 1.57)) * Math.pow(1 - u, .62) * (1 + .16 * Math.sin(u * 14 + ph)), c = Math.cos(A), s = Math.sin(A); U.push(X + s * h, Y - c * h); D.unshift(X - s * h, Y + c * h); A += Math.sin(t * 2.4 - u * 4.6 + ph) * .13 * (.4 + u) + curl * u * u * .42; X += Math.cos(A) * len / n; Y += Math.sin(A) * len / n; }
    g.beginPath(); g.moveTo(U[0], U[1]); for (let i = 2; i < U.length - 2; i += 2) g.quadraticCurveTo(U[i], U[i + 1], (U[i] + U[i + 2]) / 2, (U[i + 1] + U[i + 3]) / 2); g.lineTo(X, Y); for (let i = 2; i < D.length - 2; i += 2) g.quadraticCurveTo(D[i], D[i + 1], (D[i] + D[i + 2]) / 2, (D[i + 1] + D[i + 3]) / 2); g.lineTo(D[D.length - 2], D[D.length - 1]); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = edge; g.lineWidth = lw; g.stroke();
  }
  const CRACK = [[-24, -14, -18, -8, -22, -1, -13, 4, -15, 11], [2, -33, -3, -26, 3, -21, -1, -15], [-10, 26, -7, 19, -14, 15, -8, 9], [30, -17, 25, -13, 28, -8], [-40, -3, -33, 1, -35, 7, -27, 11], [-14, -28, -9, -22, -14, -17, -8, -12]];
  const EYES = [[2, -20, 4], [-11, -16, 3.2], [-22, -9, 2.6]];
  const LS = { cv: null, rm: null, s: 0, W: null, pod: new Map(), x: 0, y: 0, d: 1, at: -9, dk: 0 };
  // an eye: m 0 cool, 1 burning, 2 blinded. px,py where it looks (-1..1), lid 0..1 closed from above
  function eye(g, x, y, r, m, px, py, lid, t, small, dz) {
    const E = m === 1 ? '#12030a' : m === 2 ? dz || PAL.L.ed : '#141a4c'; g.lineCap = 'round';
    if (m === 2) { const o = .46 + .1 * Math.sin(t * 9), w = small ? 1.8 : 3; line(g, E, w, x - r, y - r * o, x + r * .5, y, x - r, y + r * o); if (!small) for (const q of [-.5, .5]) line(g, E, 1.2, x + r * .9, y + q * r, x + r * 1.5, y + q * r * 1.7); return; }
    g.save(); g.beginPath(); g.moveTo(x - r * 1.12, y - r * .34); g.quadraticCurveTo(x - r * .1, y - r * 1.32, x + r * 1.16, y + r * .1); g.quadraticCurveTo(x + r * .3, y + r * 1.24, x - r * .7, y + r * .7); g.quadraticCurveTo(x - r * 1.2, y + r * .2, x - r * 1.12, y - r * .34); g.closePath(); g.lineWidth = 2.6; g.strokeStyle = E; g.stroke(); g.fillStyle = m === 1 ? '#ffb43a' : '#eef2ff'; g.fill(); g.clip(); if (m === 1) { dot(g, x + px * r * .3, y + py * r * .3, r * .72, '#fff0a0'); }
    bossAEll(g, x + px * r * .42, y + py * r * .36, m === 1 ? r * .2 : r * .34, r * (m === 1 ? .8 : .56)); g.fillStyle = m === 1 ? '#3a0410' : '#232c78'; g.fill(); if (m !== 1 && !small) dot(g, x + px * r * .42 - r * .16, y + py * r * .36 - r * .26, r * .16, '#ffffff');
    if (lid > 0) { g.fillStyle = m === 1 ? '#1c0820' : '#5566c8'; g.beginPath(); g.moveTo(x - r * 1.5, y - r * 1.6); g.lineTo(x + r * 1.5, y - r * 1.6); g.lineTo(x + r * 1.5, y - r * 1.1 + r * 2.1 * lid); g.lineTo(x - r * 1.5, y - r * 1.4 + r * 2 * lid); g.closePath(); g.fill(); g.strokeStyle = E; g.lineWidth = 1.5; g.stroke(); } g.restore();
  }
  // paint her into LS.cv. o: a,b palettes, w how much of b · t clock · jaw 0..1 · ruff · lid · eye mode m · px,py · lx,ly lantern · la its tilt · fan angle · cr crown tilt · puff cheeks · ph · n cracks · run
  function paint(o) {
    const k = clamp(V.s * (V.zoom || 1), 1, 5); if (!LS.cv || LS.s !== k) { LS.s = k; LS.cv = mkCanvas(W0 * k, H0 * k); LS.rm = mkCanvas(W0 * k / 2, H0 * k / 2); }
    const K = LS.k = k * (o.a === 'F' && o.w <= .02 ? .66 : 1), w1 = Math.ceil(W0 * K), h1 = Math.ceil(H0 * K);      // while she is a mere breath of chalk two thirds of the pixels are plenty
    const g = LS.cv.getContext('2d'), t = o.t, A = PAL[o.a], B = PAL[o.b], w = o.w; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w1 + 1, h1 + 1); g.setTransform(K, 0, 0, K, OX * K, OY * K); g.lineCap = g.lineJoin = 'round';
    const C = (f, i) => { const a = i === undefined ? A[f] : A[f][i]; return w > .02 ? mix(a, i === undefined ? B[f] : B[f][i], w) : a; }, P = (n, x, y, r = 0, sx = 1, sy = sx) => { bossAPut(g, 'D5' + n + o.a, x, y, r, sx, sy); if (w > .02) { g.globalAlpha = w; bossAPut(g, 'D5' + n + o.b, x, y, r, sx, sy); g.globalAlpha = 1; } };
    const ge = C('ge'), T1 = t * (o.run ? 2.4 : 1), dr = o.run ? .02 : o.m === 2 ? -.5 : -.12, pi = Math.PI;
    tend(g, -28, -12, pi + dr + .5, o.run ? 92 : 80, 12, T1, .4, -.55, C('gn', 2), ge); tend(g, -28, 14, pi + dr - .5, o.run ? 90 : 78, 13, T1, 2.1, .6, C('gn', 2), ge); tend(g, -34, -4, pi + dr + .18, 96, 17, T1, 1.2, -.2, C('gn', 1), ge); tend(g, -34, 8, pi + dr - .16, 92, 18, T1, 3.3, .3, C('gn', 1), ge); tend(g, -30, 2, pi + dr, 74, 15, T1, 4.4, 0, C('gn', 0), ge);
    const q = Math.max(1, o.puff || 1); for (let i = 0; i < 9; i++) { const u = i / 8, a = pi + (u - .5) * 3.5 * o.ruff + Math.sin(t * 2.2 + i * .8) * .05, s = (.8 + .24 * Math.sin(u * 3.1)) * (i & 1 ? .84 : 1) * (.9 + .1 * o.ruff); P('Fin', -9 + Math.cos(a) * 14, -2 + Math.sin(a) * 18, a, s, .82); }
    const J = o.jaw * .92, th = o.th || 0; blob(g, [2, 3, 34, 1, 29 - J * 3, 5 + J * 22, 10, 13 + J * 14, -3, 15]); g.fillStyle = th > .02 ? mix(C('bd', 3), o.hot ? '#ff4a24' : '#ffd45a', Math.min(1, th * .9)) : o.a === 'L' || w > .5 && o.b === 'L' ? '#a03a78' : o.a === 'F' && w < .5 ? '#1a2160' : '#4a0a1c'; g.fill(); if (th > .05) { g.save(); g.clip(); g.globalAlpha = th; dot(g, 6, 9 + J * 8, 15, o.hot ? '#ffa02e' : '#fff0a0'); dot(g, 4, 9 + J * 8, 9, '#fffce8'); g.restore(); g.globalAlpha = 1; }
    P('Jaw', 0, 9, J, q, q); P('Body', 0, 0, 0, 1 + (q - 1) * .5, q);
    if (o.puff > 1.01) { bossAEll(g, 20, 7, 13 * (q - .55) * 1.4, 10 * (q - .5) * 1.4); ink(g, C('bd', 0), C('ed'), 2.4); bossAEll(g, 15, 2.4, 3, 1.7, -.5); g.fillStyle = C('hi'); g.fill(); }
    if (th > .05) { const z = 7 + Math.sin(t * 13) * 1.2; g.globalAlpha = th * .95; dot(g, -3, 13, z + 4, o.hot ? 'rgba(255,90,30,.5)' : 'rgba(255,214,90,.5)'); dot(g, -3, 13, z, o.hot ? '#ff9a3a' : '#ffe27a'); dot(g, -3, 13, z * .5, '#fffbe0'); g.globalAlpha = 1; }      // what she has swallowed shines through the throat
    if (o.a !== 'L') for (let i = 0; i < o.n; i++) { const p = CRACK[i]; line(g, C('ed'), 3.4, ...p); line(g, '#ffe27a', 2, ...p); line(g, '#fffff0', .8, ...p); } else for (let i = 0; i < o.n; i++) line(g, '#ffb43a', 1.6, ...CRACK[i]);
    for (let i = 0; i < 7; i++) { const u = i / 6, x = -13 + Math.sin(u * 3.1) * 5, y = lerp(-24, 26, u); dot(g, x, y, 2.9, C('ed')); dot(g, x, y, 2, C('pr')); }
    const dz = o.a === 'L' ? PAL.L.ed : '#eef2ff'; for (let i = 0; i < (o.ph || 1) - 1 + (o.ph > 2 ? 1 : 0); i++) { const [x, y, r] = EYES[i]; eye(g, x, y, r, o.m, o.px, o.py, o.m === 0 ? Math.max(o.lid, .2) : o.lid, t, 1, dz); }
    eye(g, 19, -10, 9.2, o.m, o.px, o.py, o.lid, t, 0, dz); if (o.m !== 2) for (let i = 0; i < 4; i++) { const a = -1.2 + i * .4; line(g, C('ed'), 1.7, 19 + Math.cos(a) * 9.6, -10 + Math.sin(a) * 9, 19 + Math.cos(a) * 15 + 1.4, -10 + Math.sin(a) * 14.4 - .6); }
    if (o.m === 1) line(g, '#12030a', 3.4, 8, -22, 20, -19.6, 30, -11);
    P('Crown', o.cx || 1, -31 + (o.cy || 0), o.cr || 0);
    const rod = () => { g.beginPath(); g.moveTo(13, -27); g.bezierCurveTo(16 + (o.lx - 46) * .3, -50, o.lx - 9, o.ly - 14, o.lx, o.ly); g.stroke(); }; g.strokeStyle = C('ed'); g.lineWidth = 4.4; rod(); g.strokeStyle = C('co', 1); g.lineWidth = 2.2; rod(); P('Cage', o.lx, o.ly, o.la);
    if (o.f2 !== undefined) P('Fan', 13, 17, o.f2, .8, .8); P('Fan', o.a === 'L' ? 1 : -8, o.a === 'L' ? 13 : 7, o.fan, 1, 1);
    if (o.fade > .02) { if (LS.gs !== k) { LS.gs = k; LS.gr = lin(g, -OX, 0, -20, 0, 'rgba(0,0,0,1)', 'rgba(0,0,0,.75)', 'rgba(0,0,0,0)'); } g.globalCompositeOperation = 'destination-out'; g.globalAlpha = o.fade; g.fillStyle = LS.gr; g.fillRect(-OX, -OY, OX - 20, H0); g.globalAlpha = 1; }
    if (o.white > .02) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = Math.min(1, o.white); g.fillStyle = o.wc || '#ffffff'; g.fillRect(-OX, -OY, W0, H0); g.globalAlpha = 1; } g.globalCompositeOperation = 'source-over';
    // the contour: her own outline, grown a little, in one colour; hollow while she is see-through
    const r = LS.rm.getContext('2d'), rw = w1 / 2, rh = h1 / 2, d = o.rr * K / 2; r.setTransform(1, 0, 0, 1, 0, 0); r.globalCompositeOperation = 'source-over'; r.clearRect(0, 0, rw + 1, rh + 1); for (const [a, b] of [[d, 0], [-d, 0], [0, d], [0, -d]]) r.drawImage(LS.cv, 0, 0, w1, h1, a, b, rw, rh); r.globalCompositeOperation = 'source-in'; r.fillStyle = o.rim; r.fillRect(0, 0, rw, rh); if (o.hollow) { r.globalCompositeOperation = 'destination-out'; r.drawImage(LS.cv, 0, 0, w1, h1, 0, 0, rw, rh); }
  }
  // ------------------------------------------------------------------ the lumen pods: her braziers are flowers that grow out of the bed around the bowl
  const petal = lit => spr('d5pet' + lit, 16, 22, g => { g.translate(8, 20); g.beginPath(); g.moveTo(-2.4, 0); g.bezierCurveTo(-7, -5, -6, -13, 0, -18); g.bezierCurveTo(6, -13, 7, -5, 2.4, 0); g.closePath(); objInk(g, lit ? objG(g, 0, -18, 0, 0, '#fff6c0', '#ff9ad0', '#8a3aa8') : objG(g, 0, -18, 0, 0, '#c89ae8', '#6a4ab8', '#332a78'), ED, 2); g.lineCap = 'round'; objL(g, 0, -2, 0, -13, lit ? 'rgba(255,255,255,.75)' : 'rgba(210,190,255,.5)', .9); });
  function pods(g, W, t) {
    for (const o of W.ents) if (o.t === 'brazier' && o.g === LSH_G && !o.dead) {
      let b = LS.pod.get(o.id); if (!b) LS.pod.set(o.id, b = { t, k: 0 }); const cx = o.x + 8, y = o.y + 18, age = t - b.t, grow = ez(age / .45), pop = age < .6 ? Math.sin(Math.min(1, age / .6) * Math.PI) * .16 : 0; b.k += ((o.st ? 1 : 0) - b.k) * Math.min(1, V.dt * 9);
      const op = .16 + .62 * b.k + Math.sin(t * 2 + o.id) * .03; g.save(); g.translate(cx, y); g.scale(grow + pop, grow + pop); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 2, 0); g.quadraticCurveTo(s * 9, -3, s * 15, .4); g.quadraticCurveTo(s * 8, 1.6, s * 2, 0); objInk(g, '#4c8a5a', ED, 1.8); }
      for (const [a, z] of [[-1, .8], [1, .8], [-.52, .9], [.52, .9], [0, .74]]) { g.save(); g.translate(a * 5, -1); g.rotate(a * (op + .22)); put(g, petal(o.st ? 1 : 0), -8 * z, -20 * z, z); g.restore(); } g.restore();
      light(cx, y - 14, o.st ? 60 : 30, o.st ? '#ffd87a' : '#b48aff', (o.st ? .7 : .55) * grow); if (age < .8) { const q = age / .8; g.globalAlpha = 1 - q; bossAEll(g, cx, y - 4, 6 + q * 22, (6 + q * 22) * .5); g.strokeStyle = '#e8c8ff'; g.lineWidth = 2 * (1 - q) + .3; g.stroke(); g.globalAlpha = 1; }
    }
  }
  const beads = (g, x0, y0, x1, y1, t, n, k, c = '#ffe27a') => {      // light drawn out of a flame: a wavering ribbon with sparks running along it
    const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 16 + Math.sin(t * 3) * 5, at = u => [(1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * mx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * my + u * u * y1 + Math.sin(u * 13 - t * 11) * 2.4 * Math.sin(u * 3.1)]; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, y0); for (let i = 1; i <= 10; i++) { const p = at(i / 10); g.lineTo(p[0], p[1]); }
    const a0 = g.globalAlpha; g.globalAlpha = a0 * k * .4; g.strokeStyle = c; g.lineWidth = 7; g.stroke(); g.globalAlpha = a0 * k * .9; g.lineWidth = 2.6; g.stroke(); g.globalAlpha = a0 * k; for (let i = 0; i < n; i++) { const u = fr(t * 1.3 + i / n), p = at(u); dot(g, p[0], p[1], 2.6 * Math.sin(u * 3.1) + .5, '#fffbe0'); } g.globalAlpha = a0;
  };
  const bubbles = (g, x, y, t, n, w, h, a = 1) => { g.strokeStyle = 'rgba(214,226,255,.9)'; g.lineWidth = 1; for (let i = 0; i < n; i++) { const q = fr(t * (.9 + hash2(i, 3) * .5) + i * .618); g.globalAlpha = a * (1 - q) * .9; bossAEll(g, x + (hash2(i, 9) - .5) * w + Math.sin(q * 8 + i) * 2, y - q * h, 1.4 + (i % 3) + q, 1.4 + (i % 3) + q); g.stroke(); } g.globalAlpha = 1; };
  const chev = (g, x, y, a, t, n, len, k, w) => { g.save(); g.translate(x, y); g.rotate(a); g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < n; i++) { const q = fr(t * 1.7 + i / n), X = 6 + q * len; g.globalAlpha = Math.sin(q * Math.PI) * k; for (const [c, l] of [['#2a0410', 5.4], ['#ff7a3a', 2.6]]) { g.beginPath(); g.moveTo(X - w * .5, -w); g.lineTo(X + w * .4, 0); g.lineTo(X - w * .5, w); g.strokeStyle = c; g.lineWidth = l; g.stroke(); } } g.restore(); g.globalAlpha = 1; };
  // a stain of ink with her eyes in it. nx,ny = the way it will open, w half its length along the wall
  function stain(g, x, y, nx, ny, w, t, k, still, ph) {
    g.save(); g.translate(x, y); g.rotate(Math.atan2(ny, nx)); const z = ez(k * 2.2), n = 15, sh = still ? Math.sin(t * 60) * .8 : 0; glow(g, 4, 0, w * 1.9 * z, '#ff4a24', .28 + .3 * k); for (const [c, d] of [['#ff5626', 2], ['#0a040e', 0]]) { g.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, h = Math.sqrt(Math.max(0, 1 - u * u)) * (5 + k * 9 + (i & 1 ? 3 : 0) + Math.sin(t * 7 + i * 2.3) * 1.6) * z; g.lineTo(h + d * .8 + (still ? 1.5 : 0), u * (w * z + d) + sh); } g.lineTo(-6, w * z * .8 + sh); g.lineTo(-6, -w * z * .8 + sh); g.closePath(); g.fillStyle = c; g.fill(); }
    for (let i = 0; i < 6; i++) { const u = (hash2(i, 5) - .5) * 2.2, q = fr(t * .8 + i / 6); dot(g, 4 + q * 16, u * w * z, 2.4 * (1 - q) * z, '#0a040e'); } if (z > .4) { g.save(); g.translate(5 + k * 2, sh); g.rotate(-Math.atan2(ny, nx)); const s = nx ? 1 : 1.35; for (const q of [-1, 1]) { g.save(); g.translate(nx ? 0 : q * 7 * s, nx ? q * 6.4 : 0); if (nx < 0 || !nx && q < 0) g.scale(-1, 1); if (nx) g.rotate(q * .3); else g.rotate(.25); eye(g, 0, 0, 4.4 * s, 1, .4, 0, 0, t, 1); g.restore(); } g.restore(); } g.restore();
  }
  // ------------------------------------------------------------------ THE SHADOW
  // the whole lane she will come through, wall to wall or floor to surface: the floor alone lies under the player's thumbs
  const lane = (g, e, A, t, k, still) => {
    const v = e.fl, a = v ? e.x + 5 : e.y - 4, b = v ? e.x + 49 : e.y + 44, F = A.y1 - 48, lo = v ? A.y0 + 20 : A.x0 + 16, hi = v ? F : A.x1 - 16, R = (p, q, w, h) => v ? g.fillRect(q, p, h, w) : g.fillRect(p, q, w, h); g.fillStyle = '#ff5626'; g.globalAlpha = still ? .17 : .09 * k; R(lo, a, hi - lo, b - a);
    g.globalAlpha = still ? .9 : .4 * k; g.strokeStyle = '#ff7a3a'; g.lineWidth = still ? 1.8 : 1.1; g.setLineDash([9, 7]); g.lineDashOffset = -t * 90 * (v ? -1 : e.x + 27 < (A.x0 + A.x1) / 2 ? 1 : -1); for (const q of [a, b]) { g.beginPath(); if (v) { g.moveTo(q, lo); g.lineTo(q, hi); } else { g.moveTo(lo, q); g.lineTo(hi, q); } g.stroke(); } g.setLineDash([]); g.globalAlpha = 1;
  };
  DRAW.bossLumen2 = (g, e, W, x, y, t) => {
    she(g, e, W, x, y, t); const A = arenaOf(W); if (!A || !e.in) return;      // the veil of water that lies over everything skips solid blocks: lay it over the pillar too, or whatever part of her passes there glares
    LS.vk = clamp((LS.vk || 0) + (e.st === 14 && e.tm < 1.2 ? -1 : 1) * V.dt, 0, 1); g.globalAlpha = LS.vk; g.fillStyle = 'rgba(44,96,206,.24)'; g.fillRect(A.x0 + 224, A.y0 + 144, 32, 48); g.globalAlpha = 1;
  };
  const she = (g, e, W, x, y, t) => {
    const A = arenaOf(W); if (!A) return; if (g !== NOG) bossAWarm('D5 em ha ra'); const dy = e.dying ? 1 : 0, ph = e.ph || 1, wait = !e.in && !dy, st = dy ? 12 : wait ? -1 : e.st | 0, raw = e.tm || 0, tm = Math.max(0, raw), dT = e.dT || 0, d = e.dir < 0 ? -1 : 1, F = A.y1 - 48, P = W.P, mid = (A.x0 + A.x1) / 2;
    if (LS.W !== W) { LS.W = W; LS.pod.clear(); LS.at = -9; LS.dk = 0; } let nl = 0; const all = LSH_SET[ph].length; for (const o of W.ents) if (o.t === 'brazier' && o.g === LSH_G && o.st && !o.dead) nl++;
    // the room follows the lamps: darker with every dark one, almost day when all of them burn
    const want = dy ? -.6 : W.arena !== 1 ? 0 : st === 11 || st === 12 ? -.5 : st === 13 ? .3 : .16 - .5 * nl / all; LS.dk += (want - LS.dk) * Math.min(1, V.dt * (st === 11 ? 9 : 2.6));
    if (LS.dk > .02) { g.fillStyle = rgba('#03051c', LS.dk); g.fillRect(A.x0 - 90, A.y0 - 60, A.x1 - A.x0 + 180, A.y1 - A.y0 + 120); } else if (LS.dk < -.02) for (const q of [-1, 1]) light(mid + q * 100, (A.y0 + A.y1) / 2, 260, '#000000', -LS.dk); pods(g, W, t);
    const cx = x + 27, cy = y + 20;
    if (st === 3) {                                          // inside the wall: a few bubbles where she went in
      const q = t - LS.at; if (q < .3 && LS.cv) { g.globalAlpha = (1 - q / .3) * .5; g.save(); g.translate(LS.x, LS.y); g.scale(LS.d * (1 - q * 1.6), 1 - q * 2.6); g.drawImage(LS.cv, 0, 0, W0 * LS.k, H0 * LS.k, -OX, -OY, W0, H0); g.restore(); g.globalAlpha = 1; } bubbles(g, clamp(LS.x, A.x0 + 20, A.x1 - 20), LS.y + 10, t, 7, 34, 44, clamp(1.4 - tm * 2, 0, 1)); return;
    }
    if (st === 4) {                                          // the stain says where she will come out, and which way
      const k = clamp(tm / .82, 0, 1), still = tm > .5; lane(g, e, A, t, k, still); if (e.fl) { chev(g, cx, F - 12, -Math.PI / 2, t, 4, 118, .35 + .6 * k, 7); stain(g, cx, F + 1, 0, -1, 29, t, k, still, ph); light(cx, F - 14, 70, '#ff6a3a', .4 + .4 * k); } else { const L = cx < mid, X = L ? A.x0 + 15 : A.x1 - 15; chev(g, X, y + 20, L ? 0 : Math.PI, t, 4, 130, .35 + .6 * k, 7); stain(g, X, y + 20, L ? 1 : -1, 0, 21, t, k, still, ph); light(X, y + 20, 70, '#ff6a3a', .4 + .4 * k); } return;
    }
    const tell = LSH_TELL[ph], lock = st === 1 && tm > tell - .3, pod = st === 5 || st === 6 ? W.ents.find(q => q.id === e.pd) : 0, ek = clamp(raw / (1.5 - ph * .1), 0, 1), end = 3.6 - ph * .25, fray = st === 12 && !dy ? clamp((tm - end + .5) / .5, 0, 1) : 0, bl = fr(t * .27) > .965 ? 1 : 0, s1 = Math.sin(t * 1.9);
    const o = { a: 'F', b: 'B', w: 0, t, jaw: .06 + Math.sin(t * 1.9) * .03, ruff: 1, lid: bl ? 1 : .4, m: 0, px: 0, py: 0, lx: 47 + Math.sin(t * 2.1) * 3, ly: -38 + Math.cos(t * 1.7) * 2.4, la: Math.sin(t * 2.6) * .16, fan: .5 + Math.sin(t * 3) * .26, cr: -.08 + Math.sin(t * 1.7) * .02, ph, n: clamp(Math.floor(EN.bossLumen2.hp - (e.h0 === undefined ? EN.bossLumen2.hp : e.h0) + .01), 0, 6), th: 0, puff: 1, fade: .85, white: bossAFl(e), rim: PAL.F.rim, rr: 1.1, hollow: 1, run: 0 };
    let al = .5, rot = clamp((e.vy || 0) / 420, -.3, .3) + Math.sin(t * 1.7) * .03, sx = 1, sy = 1, qx = 0, qy = s1 * 2, ra = .75; const tx = pod ? pod.x + 8 : P.x + 5, ty = pod ? pod.y : P.y + 8, dl = Math.hypot(tx - cx - d * 19, ty - cy + 10) || 1; o.px = (tx - cx - d * 19) * d / dl; o.py = (ty - cy + 10) / dl;
    if (wait) { al = .4 + .05 * Math.sin(t * 2); ra = .55; o.lid = bl ? 1 : .5; }
    else if (st === 14) { const k = ez(tm / 1.5); al = .5 * k; ra = .8 * ez(tm / .8); sx = sy = .72 + .28 * k; o.ruff = .3 + .7 * k + Math.sin(k * Math.PI) * .3; o.lid = 1 - ez((tm - .3) / .5) * .7; o.jaw = Math.sin(clamp((tm - 1.2) / .8, 0, 1) * Math.PI) * .7; rot -= Math.sin(clamp((tm - 1.1) / .9, 0, 1) * Math.PI) * .22; }
    else if (st === 1) { const k = ez(tm / .3); o.w = k; al = lerp(.5, 1, k); o.m = tm > .16 ? 1 : 0; o.lid = 0; o.jaw = .06 + k * .5; o.ruff = 1 + k * .22; rot = -.24 * k; sx = 1 - .1 * k; sy = 1 + .08 * k; o.lx = 47 - k * 8; o.ly = -38 - k * 8; o.fan = .5 + k * .9; o.fade = .85 - .5 * k; if (!lock) qx = Math.sin(t * 60) * .7 * k; else { rot = -.3; sx = .86; sy = 1.12; qy = 0; } }
    else if (st === 2) { o.w = 1; al = 1; o.m = 1; o.lid = 0; o.jaw = .78 + Math.sin(t * 30) * .05; o.ruff = .62; sx = 1.14; sy = .9; rot = e.ry < 0 ? -Math.PI / 2 : .04; o.lx = 2 + Math.sin(t * 13) * 2; o.ly = -57; o.la = 1.2; o.fan = 1.9 + Math.sin(t * 22) * .16; o.run = 1; o.fade = .3; qy = 0; o.px = .8; o.py = 0; }
    else if (st === 5) { o.lid = .12; o.jaw = .16 + .06 * Math.sin(t * 7); o.lx = 50; rot += .05; }
    else if (st === 6) { o.th = .35 + ek * .65; o.lid = .55; o.jaw = .4 + Math.sin(t * 14) * .05; o.ruff = 1 + Math.sin(t * 14) * .05; al = .56; rot = -.06; }
    else if (st === 7) { const c = Math.abs(Math.sin(t * 9)); o.th = (.75 - tm * .4) * (hash2(Math.floor(t * 16), 3) > .35 ? 1 : .3); o.m = tm < .9 ? 2 : 0; o.lid = .3; o.jaw = .25 + c * .55; o.ruff = .8 + c * .2; rot = .12 - c * .2; qx = -d * c * 3; al = .56; }
    else if (st === 8) { const k = ez(tm / .5), n = e.k || 0, u = clamp(raw - .55 - (n - 1) * .16, 0, .16) / .16; o.puff = tm < .55 ? 1 + k * .34 + Math.sin(t * 40) * .012 * k : 1 + .2 * (1 - u); o.jaw = tm < .55 ? .02 : .3 + .3 * Math.sin(u * Math.PI); o.lid = .1; o.w = .28 * k; al = .58; rot = tm < .55 ? -.16 * k : .1; o.ruff = 1 + k * .12; o.th = tm < .55 ? k * .5 : .3; }
    else if (st === 9) { const k = ez(tm / .7); o.w = .5 * k; o.m = 1; o.lid = .1; al = .5 + .3 * k; o.ruff = 1 + k * .42 + Math.sin(t * 22) * .03; o.jaw = .1 + k * .3; sx = 1 + k * .06; sy = 1 + k * .1; rot = -.12 * k; o.ly = -38 - 8 * k; }
    else if (st === 10) { const u = Math.min(1, tm / .3) * clamp((2.4 - tm) / .2, 0, 1); o.w = .55; o.m = 1; o.lid = .1; al = .82; o.ruff = 1.42 + Math.sin(t * 26) * .04; o.jaw = .3 + .75 * u + Math.sin(t * 26) * .03; o.th = .5 + .5 * Math.min(1, (e.ate || 0) * .34 + .1); o.hot = !(e.ate > 0); sx = 1.05; sy = 1.08; qx = Math.sin(t * 50) * .6; o.lx = 54; }
    else if (st === 11) { o.b = 'L'; o.w = ez(tm / .16); al = lerp(.6, 1, o.w); o.m = 2; o.jaw = .4; o.ruff = 1.3; o.white = Math.max(o.white, 1 - tm / .3); sx = sy = 1 + Math.sin(tm / .3 * Math.PI) * .1; o.fade = .85 * (1 - o.w); o.fan = -.4; }
    else if (st === 13) { const k = clamp(tm / .85, 0, 1), u = Math.sin(Math.min(1, k * 1.15) * Math.PI); if (k < .4) { o.a = 'L'; o.b = 'B'; o.w = ez(k / .4); al = 1; } else { o.w = ez((1 - k) / .6); al = lerp(.5, 1, o.w); } o.m = 1; o.lid = 0; o.jaw = .1 + u * .95; o.ruff = 1 + u * .4; rot = -.34 * u; sx = 1 + u * .08; sy = 1 + u * .06; qx = Math.sin(t * 70) * u * 1.4; o.fade = .3; o.fan = 1.4; }
    if (st === 12) {
      o.a = 'L'; o.b = 'F'; al = 1; o.m = 2; o.fade = 0; const c = Math.sin(t * 5.4); o.w = fray ? .55 * fray * (hash2(Math.floor(t * 18), 1) > .4 ? 1 : .3) : 0; al = 1 - .3 * o.w; o.jaw = .2 + .05 * Math.sin(t * 3); o.ruff = .72 + .03 * c; rot = .16 + Math.sin(t * 2.3) * .05; o.fan = -.78 + Math.sin(t * 7) * .1; o.f2 = -.95 + Math.sin(t * 7 + 1) * .09; o.cr = -.3; o.cx = -2; o.lx = 44 + Math.sin(t * 2.3) * 4; o.ly = -26; qy = c;
      const h = (e.hitT || 0) - .8; if (h > 0) { sx = 1 + h * .5; sy = 1 - h * .6; }
      if (dy) { const k = ez(dT / 1.7); o.w = 0; o.white = Math.max(dT < .12 ? 1 : 0, k * .85); o.wc = dT < .12 ? '#ffffff' : '#fff6d0'; o.jaw = .1; o.ruff = .8 + k * .5; o.fan = -.9 + k * 1.6; o.f2 = undefined; o.m = dT < .7 ? 2 : 0; o.lid = .96; rot = .16 - k * .34; qx = Math.sin(t * 50) * (1 - k) * 1.4; qy = -k * 16; al = 1 - ez((dT - 1.55) / .55); o.cr = -.3 + k * .3; o.n = 6; }
    }
    const L = o.a === 'L' || o.b === 'L' && o.w > .5, blk = !L && o.w > .5; o.rim = L ? PAL.L.rim : blk ? PAL.B.rim : PAL.F.rim; o.hollow = al < .97 ? 1 : 0; o.rr = L ? 1.5 : blk ? 1.7 + .3 * Math.sin(t * 17) : 1.2;
    if (g === NOG) return; paint(o); const X = cx + qx, Y = cy + qy; LS.x = X; LS.y = Y; LS.d = d; LS.at = t;
    const place = f => { g.save(); g.translate(X, Y); g.scale(d, 1); g.rotate(rot); g.scale(sx, sy); f(); g.restore(); }, show = (cv, a, ox = 0) => { const q = cv === LS.rm ? LS.k / 2 : LS.k; g.globalAlpha = a; g.drawImage(cv, 0, 0, W0 * q, H0 * q, -OX + ox, -OY, W0, H0); };
    if (st === 1) {                                          // the lane she will take
      const k = clamp(tm / tell, 0, 1), y0 = y - 4, y1 = y + 44, x0 = d > 0 ? cx + 30 : A.x0 + 16, x1 = d > 0 ? A.x1 - 16 : cx - 30; if (x1 > x0) { g.globalAlpha = lock ? .16 : .07 * k; g.fillStyle = '#ff5626'; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.globalAlpha = lock ? .85 : .3 * k; g.strokeStyle = '#ff7a3a'; g.lineWidth = lock ? 1.8 : 1.1; g.setLineDash([9, 7]); g.lineDashOffset = -t * 90 * d; for (const Q of [y0, y1]) { g.beginPath(); g.moveTo(x0, Q); g.lineTo(x1, Q); g.stroke(); } g.setLineDash([]); g.globalAlpha = 1; chev(g, cx + d * 34, y + 20, d > 0 ? 0 : Math.PI, t, 4, 140, (lock ? .95 : .4) * k, 7); }
    }
    const clip = st === 2; if (clip) { g.save(); g.beginPath(); if (e.ry < 0) g.rect(A.x0 - 60, A.y0 - 200, A.x1 - A.x0 + 120, F - A.y0 + 200); else g.rect(A.x0 + 15, A.y0 - 40, A.x1 - A.x0 - 30, A.y1 - A.y0 + 40); g.clip(); }
    if (blk) { glow(g, X, Y, 84, '#d0243c', .42 * o.w); glow(g, X, Y - 4, 56, '#ff7a3a', .3 * o.w); } else if (L) { glow(g, X, Y, 92, '#ffe9a0', .4); }
    place(() => {
      if (st === 2 && V.fx > 0) for (let i = V.fx > 1 ? 3 : 1; i > 0; i--) show(LS.rm, .3 - i * .075, -i * 19);
      show(LS.rm, ra * (al < .97 ? .85 : 1) * (dy ? al : 1)); show(LS.cv, al); g.globalAlpha = 1;
      if (o.m === 1) { const k = st === 1 ? ez((tm - .1) / .2) : 1; g.globalAlpha = k; for (let i = 0; i < 3; i++) objFlame(g, 11 - i * 6, -12 - i * 1.6, 7 - i * 1.4, 13 + i * 2 + (st === 2 ? 0 : 5), t + i * .6, ['#ff3a1a', '#ff8a2a', '#ffe27a']); glow(g, 19, -10, 24, '#ff8a2a', .75 * k); for (let i = 0; i < ph - 1 + (ph > 2 ? 1 : 0); i++) glow(g, EYES[i][0], EYES[i][1], 10, '#ff8a2a', .8 * k); g.globalAlpha = 1; } else if (o.m === 0 && !dy) glow(g, 19, -10, 13, '#b8c8ff', .4);
      if (o.th > .05) { glow(g, -3, 13, 26 + 5 * Math.sin(t * 13), o.hot ? '#ff6a2a' : '#ffd45a', o.th * .9); glow(g, 20, 10, 18, o.hot ? '#ff6a2a' : '#ffe27a', o.th * (st === 6 ? .35 : .7)); }
      if (L) { glow(g, o.lx, o.ly + 13, 26, '#fff0a8', .9); } else if (blk) { objFlame(g, o.lx - (st === 2 ? 12 : 0), o.ly + (st === 2 ? 8 : 19), 8, 13, t * 1.3, ['#3a0a2a', '#7a1a3a', '#ff5a3a']); } else glow(g, o.lx, o.ly + 13, 11, '#8aa0ff', .4);
      if (o.n && !L) for (let i = 0; i < o.n; i++) glow(g, CRACK[i][2], CRACK[i][3], 11 + 2 * Math.sin(t * 4 + i), '#ffe27a', .45);
    });
    if (clip) { g.restore(); const wx = e.ry < 0 ? X : e.rx > 0 ? A.x1 - 16 : A.x0 + 16, sX = e.ry < 0 ? X : e.rx > 0 ? A.x0 + 16 : A.x1 - 16; bubbles(g, X - e.rx * 46, Y + (e.ry < 0 ? 60 : 14), t * 1.6, 9, 40, 30); if (tm < .3 && (e.ry < 0 || Math.abs(X - sX) < 90)) { g.globalAlpha = 1 - tm / .3; for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.7, q = tm / .3, b = e.ry < 0 ? -Math.PI / 2 : e.rx > 0 ? 0 : Math.PI; dot(g, (e.ry < 0 ? X : sX) + Math.cos(a + b) * (10 + q * 50), (e.ry < 0 ? F : Y) + Math.sin(a + b) * (10 + q * 50), 6 * (1 - q) + 1, '#0c0512'); } g.globalAlpha = 1; } if (Math.abs(X - wx) < 60 && !e.ry) stain(g, wx, Y, -e.rx, 0, 20, t, .3, 0, ph); }
    // lights
    if (L) light(cx, cy, 130, '#ffe6a0', .8); else if (blk) light(cx, cy, 100, '#ff5a3a', .6 * o.w + .15); else light(cx, cy, 86, '#8c9cff', .62);
    const [mx, my] = lshMouth(e);
    if (st === 6 && pod) { beads(g, pod.x + 8, pod.y - 4, mx, my + 2, t, 7, clamp(tm * 5, 0, 1)); const q = fr(t * 1.6); g.globalAlpha = (1 - q) * ek; bossAEll(g, cx + d * 8, cy + 12, 12 + q * 18, 12 + q * 18); g.strokeStyle = '#ffe98a'; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; bossBOpen(g, cx + d * 10, y - 26, t, clamp(tm * 4, 0, 1)); light(mx, my, 50, '#ffe27a', .8); }
    if (st === 7) { for (let i = 0; i < 7; i++) { const q = fr(t * 1.9 + i / 7), a = (d > 0 ? 0 : Math.PI) + (hash2(i, 4) - .5) * 1.4; g.globalAlpha = 1 - q; dot(g, mx + Math.cos(a) * q * 44, my + Math.sin(a) * q * 30 + q * q * 12, 2.6 * (1 - q) + .4, i & 1 ? '#ffe27a' : '#ff9a3a'); } g.globalAlpha = 1; bossAStars(g, cx, y - 34, 18, t, .9); }
    if (st === 9 || st === 10) {
      const k = st === 9 ? tm / .95 : 1, R = st === 9 ? 80 : 210; g.lineCap = 'round'; for (let i = 0; i < (st === 9 ? 10 : 22); i++) { const u = fr(t * (st === 9 ? 1.2 : 1.5) + i * .618), a = i * 2.399 + Math.sin(i) * .3, r = (1 - u) * R + 12, sw = a + (1 - u) * .9; if (Math.cos(sw) * d < -.55) continue; g.globalAlpha = Math.sin(u * 3.1) * .85 * k; line(g, i % 3 ? '#cfd8ff' : '#ffb08a', 1.7, mx + Math.cos(sw) * r, my + Math.sin(sw) * r * .72, mx + Math.cos(sw - .12) * (r + 14 + r * .1), my + Math.sin(sw - .12) * (r + 14 + r * .1) * .72); } g.globalAlpha = 1;
      if (st === 10) { for (const q of W.ents) if (q.t === 'brazier' && q.g === LSH_G && q.st && !q.dead) beads(g, q.x + 8, q.y - 4, mx, my, t + q.id, 4, .55); const b = .5 + .5 * Math.sin(t * 20); bossAEll(g, mx, my, 15 + b, 15 + b); g.strokeStyle = e.ate > 0 ? '#ffe27a' : '#ff5a34'; g.lineWidth = 2.2; g.setLineDash([6, 5]); g.lineDashOffset = -t * 60; g.stroke(); g.setLineDash([]); light(mx, my, 60, e.ate > 0 ? '#ffe27a' : '#ff6a3a', .85); if (e.ate > 0) bossBOpen(g, cx + d * 14, y - 34, t); }
    }
    if (st === 11) { const q = tm / .3; for (let i = 0; i < 3; i++) { g.globalAlpha = (1 - q) * .9; bossAEll(g, cx, cy, 30 + q * (60 + i * 50), 30 + q * (60 + i * 50)); g.strokeStyle = i ? '#ffe9a0' : '#ffffff'; g.lineWidth = 5 * (1 - q) + 1; g.stroke(); } g.globalAlpha = 1; }
    if (st === 13) { const q = tm / .85; g.globalAlpha = (1 - q) * .75; bossAEll(g, cx, cy, 24 + q * 330, 24 + q * 330); g.strokeStyle = '#06030e'; g.lineWidth = 34 * (1 - q) + 4; g.stroke(); g.strokeStyle = '#ff5626'; g.lineWidth = 2.4; bossAEll(g, cx, cy, 42 + q * 332, 42 + q * 332); g.stroke(); g.globalAlpha = 1; }
    if (fray) bubbles(g, cx, cy + 10, t, 8, 80, 40, fray);
    if (st === 12 && !dy) { bossAStars(g, cx + d * 4, y - 50, 20, t, .95); bossBOpen(g, cx, y - 58, t, 1 - fray * .6); }
    if (dy) {                                                // she was only ever the place where no light fell. Now it does
      const k = ez(dT / 1.9); for (let i = 0; i < 26; i++) { const q = fr(dT * .55 + hash2(i, 2)), a = hash2(i, 6) * TAU, r = 16 + hash2(i, 8) * 46; if (dT < q * .4) continue; g.globalAlpha = Math.sin(q * Math.PI) * Math.min(1, dT * 2); const X1 = cx + Math.cos(a) * r + Math.sin(q * 7 + i) * 5, Y1 = cy + Math.sin(a) * r * .7 - q * 70; dot(g, X1, Y1, 1.6 + hash2(i, 1) * 1.6, i % 3 ? '#fff2b0' : '#d8ffa0'); if (V.fx > 1) glow(g, X1, Y1, 8, '#ffe9a0', .8); } g.globalAlpha = 1; bossADieFx(g, e, cx, cy - k * 14, '#ffb03c', t);
    }
  };
  // ------------------------------------------------------------------ her private things
  DRAW.lshlure = (g, e, W, x, y, t) => {                   // a lamp on a wisp of ink. Sways: harmless for now. Stands still: that was a mouth
    const st = e.st | 0, tm = e.tm || 0, cx = x + 7, cy = y + 7, k = st === 1 ? clamp(tm / .55, 0, 1) : st === 2 ? 1 : 0, a = Math.atan2(e.ly || 0, e.lx || 1), sw = st ? 0 : Math.cos(tm * 3.4 + (e.k || 0)) * .5, end = st === 2 ? clamp((.75 - tm) / .12, 0, 1) : 1; g.save(); g.translate(cx, cy);
    if (st === 1 && tm > .22) chev(g, 0, 0, a, t, 3, 90, .8, 4.4);
    if (!st) { g.save(); g.translate(0, 1); tend(g, 0, 2, Math.PI / 2 + sw * .7, 22, 3.6, t * 1.4, e.id || 0, .4, 'rgba(26,18,64,.9)', '#6a78d0', .9); tend(g, -1, 2, Math.PI / 2 + .5 + sw * .6, 15, 2.4, t * 1.6, 2, -.5, 'rgba(26,18,64,.9)', '#6a78d0', .8); g.restore(); bulb(g, 0, 0, 1.15, t, 0, 1, sw * .5); light(cx, cy, 46, '#d8ff9a', .7); g.restore(); return; }
    g.rotate(a); if (Math.cos(a) < 0) g.scale(1, -1); if (st === 1) g.translate(-k * 3 + Math.sin(t * 70) * .6, 0); const op = st === 1 ? .15 + k * .75 : .75 + .25 * Math.sin(t * 44), sc = .7 + .3 * k; g.scale(sc * (st === 2 ? 1.12 : 1) * end, sc * end); tend(g, -4, 0, Math.PI, st === 2 ? 34 : 20, 6, t * 3, 0, .3, '#0c0512', '#8a1f3c', 1.1); glow(g, 2, 0, 20, '#ff5a2a', .6);
    dot(g, -1, 0, 6, '#ff6a2a'); dot(g, -2, 0, 3.6, '#ffe09a'); for (const s of [-1, 1]) { g.save(); g.rotate(s * op * .62); g.beginPath(); g.moveTo(-7, 0); g.quadraticCurveTo(-5, s * 8.6, 3, s * 7.4); g.quadraticCurveTo(9.4, s * 5.4, 11, 0); g.quadraticCurveTo(3, s * 1.6, -7, 0); g.closePath(); g.lineJoin = 'round'; objInk(g, '#1c0a26', '#ff5626', 2.2); for (const [X, l] of [[3, 3], [6, 3.6], [9, 2.8]]) { objP(g, X - 1.5, s * .6, X + 1.4, s * .4, X + .5, -s * l); objInk(g, '#fff2d8', '#2a0410', 1.1); } if (s < 0) { objP(g, -1, -5.6, 5, -3.6, .4, -2.8); objF(g, '#ffd24a'); } g.restore(); }
    g.restore(); if (st === 1) { g.save(); g.translate(cx, cy - 10); bulb(g, 0, 0, .8, t, 1, 1); g.restore(); } light(cx, cy, 50, '#ff8a4a', .85);
  };
  DRAW.lshember = (g, e, W, x, y, t) => {                  // the light she coughed up, on its way to another lamp
    if ((e.tm || 0) < 0) return; const cx = x + 4, cy = y + 4, vx = e.x - e.px, vy = e.y - e.py; g.lineCap = 'round'; for (let i = 5; i > 0; i--) { g.globalAlpha = .5 - i * .08; dot(g, cx - vx * i * 2.4, cy - vy * i * 2.4, 4 - i * .55, i & 1 ? '#ffb43a' : '#ffe27a'); } g.globalAlpha = 1; glow(g, cx, cy, 18, '#ffc44a', .8); dot(g, cx, cy, 3.6, '#ffd24a'); dot(g, cx, cy, 2, '#fffbe0'); objSparkle(g, cx, cy, 6 + Math.sin(t * 20) * 1.4, '#fffbe0'); light(cx, cy, 44, '#ffd86a', .8);
  };
}
