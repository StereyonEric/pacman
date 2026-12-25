// ============================================================================
// gfx/boss_storm.js : ROCSTORM, THE EYEWALL (sim/deep3.js) and the weather she wears.
// The Tempest Roc, grown old, huge and imperious: a ruff of living thundercloud like a queen's collar,
// a crown of five lightning quills, silver brows that stream behind her. From the side she flies, from the
// front she reigns (gathering the storm). Static on her back = do not bother. Dull, no static, EMBER on her
// back = now. Parts 'D3…' of bossart_a.js's puppet kit; everything is private to this block.
// ============================================================================
{
  const ED = '#110d2c', F = ['#1d1850', '#3d3399', '#6f68dc', '#cbcaff'], D = ['#141038', '#262062', '#433d96', '#7572c2'], SI = ['#ffffff', '#cdd6ee', '#8b93bc'];
  const TP = [null, ['#8fe6ff', '#f4ffff'], ['#ffe25a', '#fffde0'], ['#ffa05a', '#fff4dc']], ARC = [null, '#4fd8ff', '#ffd23a', '#ff8a4a'];       // quill tips grow hotter with every phase
  const EYE = [null, '#ffe27a', '#ffc23a', '#ff6a2c'], fr = v => v - Math.floor(v), ez = bossAEase;
  // crown quills: base x, y, angle (pi = up), length. The sparks sit on the tips
  const QS = [[-9, -9, 2.12, 19], [-6, -12, 2.46, 23], [-2, -14, 2.8, 26], [3, -15, 3.12, 24], [8, -14, 3.44, 18]], QF = [[-9, -13, 2.3, 17], [-5, -16, 2.74, 20], [5, -16, 3.54, 20], [9, -13, 3.98, 17], [0, -17, Math.PI, 23]];
  const tips = L => L.map(([x, y, r, l]) => [x - Math.sin(r) * (l + 1), y + Math.cos(r) * (l + 1)]);
  const vein = (g, c, ...p) => { bossALine(g, rgba(c[0], .55), 3, ...p); bossALine(g, c[1], 1.1, ...p); };
  // ---------------------------------------------------------------- wings: three storeys of feathers, lie along -x, feathers hang +y
  const QH = [.02, .25, .47, .68, .88, 1.08, 1.27];
  for (let ph = 1; ph <= 3; ph++) for (const far of [0, 1]) {
    const C = far ? D : F, tip = far ? [mix(TP[ph][0], '#201a50', .45), mix(TP[ph][1], '#201a50', .4)] : TP[ph], q = (far ? 'F' : '') + ph;
    bossAPart('D3Arm' + q, 82, 58, 68, 16, g => {
      for (let i = 0; i < 8; i++) bossAFeather(g, -39 + i * 5, 1, .3 - i * .055, 33 - i * 1.3, 5, C, tip); for (let i = 0; i < 8; i++) bossAFeather(g, -40 + i * 5.3, -1, .22 - i * .045, 21 - i * .5, 4.6, [C[0], C[1], C[2]], [C[2], C[3]]); for (let i = 0; i < 9; i++) bossAFeather(g, -41 + i * 5, -2, .16 - i * .04, 11.5, 4, [C[1], C[2], C[2]], [C[3], far ? C[3] : '#efeeff']);
      g.beginPath(); g.moveTo(2, -8); g.quadraticCurveTo(-18, -12, -42, -5.6); g.quadraticCurveTo(-48, -1, -41, 3); g.quadraticCurveTo(-18, 1, 0, 7); g.quadraticCurveTo(10, 8, 9, 0); g.quadraticCurveTo(8.6, -7, 2, -8); g.closePath(); bossAInk(g, bossALin(g, 0, -9, 0, 6, far ? C[3] : '#e2e4ff', C[3], C[2], C[1]), ED, 2.4);
      for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-5 - i * 6, -6.8 + i * .5); g.quadraticCurveTo(-8.6 - i * 6, -2, -4.4 - i * 6, 2.4); g.strokeStyle = 'rgba(40,30,110,.45)'; g.lineWidth = .9; g.stroke(); } g.fillStyle = 'rgba(255,255,255,.3)'; bossAEll(g, -18, -6, 18, 1.4, .02); g.fill();
    });
    bossAPart('D3Hand' + q, 92, 82, 74, 18, g => {
      QH.forEach((r, i) => bossAFeather(g, -4 - i * 1.7, 1 - i * .7, r, 41 + Math.sin(i / 6 * Math.PI) * 8 - (i === 0 ? 3 : 0), 5, C, tip)); for (let i = 0; i < 6; i++) bossAFeather(g, -3 - i * 2.2, 0, .1 + i * .25, 23, 4.8, [C[0], C[1], C[2]], [C[2], C[3]]); for (let i = 0; i < 5; i++) bossAFeather(g, -2 - i * 2.2, -1, .15 + i * .3, 12.5, 4.2, [C[1], C[2], C[2]], [C[3], far ? C[3] : '#efeeff']);
      bossABlob(g, [7, -5, -7, -8, -17, -4, -15, 3, -5, 5, 7, 5]); bossAInk(g, bossALin(g, 0, -7, 0, 5, far ? C[3] : '#e2e4ff', C[3], C[2]), ED, 2.2);
    });
    if (!far) {                                        // what runs through them when she is charged
      bossAPart('D3ArmV' + ph, 82, 58, 68, 16, g => { const c = TP[ph]; vein(g, c, 2, -2, -12, -4, -20, -1.4, -30, -4, -41, -1); for (const [x, l, r] of [[-34, 27, .24], [-20, 28, .1], [-8, 26, 0]]) vein(g, c, x, 1, x - Math.sin(r) * l * .5 + 1.6, 1 + l * .5, x - Math.sin(r) * l, 1 + l); });
      bossAPart('D3HandV' + ph, 92, 82, 74, 18, g => { const c = TP[ph]; for (const i of [0, 2, 4, 6]) { const r = QH[i], l = 38 + Math.sin(i / 6 * Math.PI) * 8, x = -4 - i * 1.7, y = 1 - i * .7, a = -Math.sin(r), b = Math.cos(r); vein(g, c, x, y, x + a * l * .4 + 1.4, y + b * l * .4, x + a * l * .6 - 1.4, y + b * l * .6, x + a * l, y + b * l); } });
    }
  }
  // ---------------------------------------------------------------- body
  const scales = (g, x0, y0, nx, ny, dx, dy, dirx) => { for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) { const x = x0 - i * dx + (r & 1) * dx / 2, y = y0 - r * dy; g.beginPath(); g.moveTo(x + 4.6, y - 4.6); g.quadraticCurveTo(x + 2.4 * dirx, y + 4.6, x - 5 * dirx, y + 3.4); g.quadraticCurveTo(x - 5, y - 3, x + 4.6, y - 4.6); g.fillStyle = mix(['#f6f4ff', '#dcdcfb', '#b1b2ec', '#8481d4', '#5f59bb'][Math.min(4, r)], '#5a50b0', hash2(i, r) * .3); g.fill(); g.strokeStyle = 'rgba(40,30,100,.38)'; g.lineWidth = .8; g.stroke(); } };
  for (let ph = 1; ph <= 3; ph++) {
    const tip = TP[ph];
    bossAPart('D3Tail' + ph, 66, 50, 60, 24, g => { for (const [r, l] of [[2.12, 40], [1.02, 40], [1.92, 47], [1.22, 47], [1.72, 52], [1.42, 52], [1.57, 55]]) bossAFeather(g, 0, 0, r, l, 5.4, F, tip); for (const [r, l] of [[1.95, 22], [1.2, 22], [1.57, 25]]) bossAFeather(g, 1, 0, r, l, 5, [F[1], F[2], F[2]], [F[3], F[3]]); });
    bossAPart('D3Body' + ph, 76, 54, 40, 28, g => {
      bossABlob(g, [-33, -3, -19, -15, 3, -20, 24, -17, 32, -3, 25, 12, 6, 20, -17, 14]); bossAInk(g, bossALin(g, 0, -19, 0, 19, F[1], F[2], '#c9c9f6', '#8f8ad8'), ED, 3); g.save(); g.clip(); scales(g, 30, 14, 10, 5, 7, 6, 1);
      g.fillStyle = F[0]; g.beginPath(); g.moveTo(-38, -7); g.quadraticCurveTo(-6, -4, 28, -11); g.lineTo(32, -26); g.lineTo(-38, -26); g.fill(); for (let j = 0; j < 2; j++) for (let i = 0; i < 11; i++) { g.fillStyle = (i + j) & 1 ? F[1] : F[2]; bossAEll(g, 24 - i * 5.4 - j * 2, -9.4 - j * 4 + (i & 1), 4.8, 2.9, .25); g.fill(); } g.strokeStyle = 'rgba(200,205,255,.75)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-28, -8); g.quadraticCurveTo(-8, -19, 20, -15.6); g.stroke();
      for (const p of [[-22, 6, -13, 2, -13, 9, -3, 5, -4, 12, 8, 8], [6, -4, 13, 1, 10, 5, 21, 3], [-26, -2, -18, -5, -10, -1, -2, -4]].slice(0, ph)) vein(g, tip, ...p); g.restore();
    });
    // from the front: a proud pale breast
    bossAPart('D3FBody' + ph, 52, 56, 26, 27, g => {
      bossABlob(g, [-20, -9, -13, -19, 0, -21, 13, -19, 20, -9, 19, 7, 10, 20, 0, 24, -10, 20, -19, 7]); bossAInk(g, bossALin(g, 0, -20, 0, 23, F[2], '#d9d9fb', '#a5a2e6', F[1]), ED, 3); g.save(); g.clip(); for (let r = 0; r < 7; r++) for (let i = -4; i <= 4; i++) { const x = i * 6.4 + (r & 1) * 3.2, y = 21 - r * 6; g.beginPath(); g.moveTo(x - 4, y - 5); g.quadraticCurveTo(x - 3.4, y + 1, x, y + 3.6); g.quadraticCurveTo(x + 3.4, y + 1, x + 4, y - 5); g.closePath(); g.fillStyle = mix(['#8f8cda', '#a9a7ea', '#c4c3f6', '#e0dffd', '#f4f2ff', '#e4e2fd', '#b6b4ee'][r], '#453ca0', clamp(Math.abs(x) / 26, 0, 1) * .62 + hash2(i + 9, r) * .1); g.fill(); g.strokeStyle = 'rgba(40,30,100,.36)'; g.lineWidth = .8; g.stroke(); }
      for (const p of [[-11, -6, -5, -1, -8, 3, 0, 8, -3, 14], [12, -8, 6, -2, 9, 3, 3, 7], [-15, 6, -10, 9, -9, 15]].slice(0, ph)) vein(g, tip, ...p); g.restore();
    });
    bossAPart('D3FTail' + ph, 66, 54, 33, 6, g => { for (const [r, l] of [[.62, 36], [-.62, 36], [.42, 41], [-.42, 41], [.21, 44], [-.21, 44], [0, 45]]) bossAFeather(g, 0, 0, r, l, 5.4, F, tip); });
    // ---- heads. The crown: five quills, each with a spark on its tip (lit live)
    const quills = (g, L) => { for (const [x, y, r, l] of L) bossAFeather(g, x, y, r, l, 3.4, [F[0], F[1], F[2]], tip); };
    bossAPart('D3Head' + ph, 66, 66, 28, 44, g => {      // pivot = neck
      quills(g, QS); bossABlob(g, [-13, 8, -14, -6, -5, -17, 9, -16, 16, -8, 14, 3, 5, 10]); bossAInk(g, bossALin(g, 0, -16, 0, 9, F[2], F[1], '#8f8ce0'), ED, 2.8);
      g.fillStyle = '#f4f1ff'; bossABlob(g, [-9, 7, -7, -1, 4, -1, 13, 0, 10, 7, 1, 10]); g.fill(); g.strokeStyle = 'rgba(60,50,130,.4)'; g.lineWidth = .8; for (const [x, y] of [[-3, 4], [2, 6], [5, 3]]) { g.beginPath(); g.moveTo(x - 2, y - 2); g.quadraticCurveTo(x, y + 2, x + 3, y); g.stroke(); }
      g.beginPath(); g.moveTo(10, -10); g.quadraticCurveTo(22, -13, 29.6, -2); g.quadraticCurveTo(32, 5, 28, 11.6); g.quadraticCurveTo(26, 4, 11, 4); g.closePath(); bossAInk(g, bossALin(g, 12, -11, 20, 9, '#fff0b8', '#ffc23e', '#d8721a', '#8a3a10'), ED, 2.4); bossALine(g, 'rgba(255,255,255,.8)', 1.2, 13, -8.4, 20, -8.4, 26, -3); bossALine(g, ED, 1.4, 11, .2, 19, -.8, 26, 2.4); g.fillStyle = ED; bossAEll(g, 16.4, -5.4, 1.2, 1); g.fill(); bossALine(g, 'rgba(110,40,10,.8)', .9, 22, -8.6, 23.4, -5, 21.8, -2.6);                      // an old scar on the beak
      bossAEll(g, 5.4, -5, 6.8, 5.8); g.fillStyle = ED; g.fill();
    });
    bossAPart('D3FHead' + ph, 60, 76, 30, 50, g => {     // pivot = between the eyes, a little below
      quills(g, QF); bossABlob(g, [-15, -7, -12, -17, 0, -20, 12, -17, 15, -7, 12, 5, 5, 11, -5, 11, -12, 5]); bossAInk(g, bossALin(g, 0, -19, 0, 11, F[2], F[1], '#8f8ce0'), ED, 2.8); g.fillStyle = '#f4f1ff'; for (const s of [-1, 1]) { bossABlob(g, [s * 2, 2, s * 8, -.5, s * 13, 0, s * 11, 6, s * 4, 10]); g.fill(); bossAEll(g, s * 7.2, -5, 5.4, 4.8, s * .12); g.fillStyle = ED; g.fill(); g.fillStyle = '#f4f1ff'; } g.fillStyle = 'rgba(190,195,255,.5)'; bossABlob(g, [-4, -18, 0, -19, 4, -18, 2, -11, 0, -8, -2, -11]); g.fill();
    });
  }
  bossAPart('D3Jaw', 24, 16, 5, 5, g => { g.beginPath(); g.moveTo(-1, -2); g.quadraticCurveTo(10, -1.8, 15, .8); g.quadraticCurveTo(8, 6.4, -1, 4); g.closePath(); bossAInk(g, bossALin(g, 0, -1, 0, 5, '#ff9c2a', '#a04410'), ED, 2); });
  bossAPart('D3FBeak', 20, 28, 10, 6, g => { g.beginPath(); g.moveTo(0, -4); g.bezierCurveTo(5, -4, 7.6, 1, 6.4, 5); g.quadraticCurveTo(4, 9, 1.8, 13); g.quadraticCurveTo(0, 18, -1.8, 13); g.quadraticCurveTo(-4, 9, -6.4, 5); g.bezierCurveTo(-7.6, 1, -5, -4, 0, -4); g.closePath(); bossAInk(g, bossALin(g, -6, 0, 6, 0, '#ffe28a', '#ffc23e', '#c4621a'), ED, 2.4); bossALine(g, 'rgba(255,255,255,.85)', 1.3, -1.4, -2, -2, 5, -.8, 11); for (const s of [-1, 1]) { g.fillStyle = ED; bossAEll(g, s * 2.6, .4, .9, .7); g.fill(); } });
  bossAPart('D3Claw', 26, 32, 12, 6, g => { bossALine(g, ED, 7, 0, 0, 1, 11); bossALine(g, '#d98a2a', 4.4, 0, 0, 1, 11); for (const y of [3, 6, 9]) bossALine(g, 'rgba(90,40,10,.7)', .9, -2, y, 2.6, y + .6); for (const [a, l] of [[-.7, 12], [0, 13], [.75, 12]]) { g.save(); g.translate(1, 11); g.rotate(a); g.beginPath(); g.moveTo(-2.4, 0); g.quadraticCurveTo(-3.2, l * .6, 2, l); g.quadraticCurveTo(1.8, l * .5, 2.4, 0); g.closePath(); bossAInk(g, bossALin(g, 0, 0, 0, l, '#e8952a', '#ffd88a', '#ffffff'), ED, 1.8); g.restore(); } });
  // living cloud: one dark disc under all puffs gives them a common outline
  bossAPart('D3Pk', 24, 24, 12, 12, g => { g.fillStyle = ED; bossAEll(g, 0, 0, 11.4, 11.4); g.fill(); });
  [['#eef3ff', '#9fb0da', '#5a689f'], ['#cfd9f2', '#7180b2', '#394378'], ['#aeb6da', '#4b5288', '#20244f'], ['#c4c0cc', '#8a869c', '#565270']].forEach((c, i) => bossAPart('D3Pf' + i, 24, 24, 12, 12, g => { g.fillStyle = bossARad(g, -3, -4.4, 16, c[0], c[0], c[1], c[2]); bossAEll(g, 0, 0, 10, 10); g.fill(); g.strokeStyle = rgba(c[2], .7); g.lineWidth = 1.2; g.beginPath(); for (let a = 0; a < 7; a += .4) { const r = 7.4 * Math.exp(-a * .24); g.lineTo(1 + Math.cos(a + .4) * r, 1 + Math.sin(a + .4) * r); } g.stroke(); }));
  // struck: what an X-ray sees
  bossAPart('D3Xray', 176, 104, 88, 56, g => {
    for (const s of [-1, 1]) { bossABlob(g, [s * 6, -14, s * 40, -22, s * 78, -30, s * 86, -14, s * 74, 12, s * 58, 24, s * 36, 26, s * 14, 16]); g.strokeStyle = '#d8fbff'; g.lineWidth = 3.4; g.stroke(); } bossABlob(g, [-19, -36, 0, -55, 19, -36, 17, -14, 20, 4, 9, 24, 14, 44, -14, 44, -9, 24, -20, 4, -17, -14]); g.stroke(); g.fillStyle = '#0c0a34'; g.fill(); for (const s of [-1, 1]) { bossABlob(g, [s * 6, -14, s * 40, -22, s * 78, -30, s * 86, -14, s * 74, 12, s * 58, 24, s * 36, 26, s * 14, 16]); g.fill(); }
    const B = (w, ...p) => { bossALine(g, '#5fdcff', w + 1.8, ...p); bossALine(g, '#ffffff', w, ...p); }, K = (x, y, r) => { g.fillStyle = '#ffffff'; bossAEll(g, x, y, r, r); g.fill(); }; B(2.6, 0, -16, 0, 22); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-12 + i, -8 + i * 5.4); g.quadraticCurveTo(0, -14 + i * 5.4, 12 - i, -8 + i * 5.4); g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.stroke(); } B(3, -7, 22, 7, 22);
    for (const s of [-1, 1]) { B(3, s * 6, -13, s * 34, -18); K(s * 35, -18, 3); B(2.6, s * 35, -18, s * 60, -22); K(s * 61, -22, 2.8); for (const [x, y] of [[82, -20], [78, -4], [68, 8]]) B(1.8, s * 61, -22, s * x, y); for (const [x, l] of [[16, 26], [27, 28], [42, 26], [52, 24]]) B(1.3, s * x, -15 - x * .07, s * (x + 2), -15 + l); B(2, s * 6, 23, s * 8, 34); for (const o of [-4, 0, 4]) B(1.4, s * 8, 34, s * 8 + o, 40); }
    bossABlob(g, [-15, -31, -12, -43, 0, -47, 12, -43, 15, -31, 8, -23, 0, -9, -8, -23]); g.fillStyle = '#ffffff'; g.fill(); g.fillStyle = '#0c0a34'; for (const s of [-1, 1]) { bossAEll(g, s * 5.8, -34, 4.4, 4.8); g.fill(); } bossAPoly(g, [-1.8, -27, 1.8, -27, 0, -20]); g.fill();
  });
  bossAPart('D3Swirl', 90, 90, 45, 45, g => { const sp = (n, w, c) => { g.strokeStyle = c; g.lineCap = 'round'; for (let j = 0; j < n; j++) { for (let i = 0; i < 26; i++) { const a = i * .21 + j * TAU / n, b = a + .24, r = 41 - i * 1.32, r2 = 41 - (i + 1.1) * 1.32; g.lineWidth = w * (1 - i / 30) * Math.min(1, i / 5 + .15); g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(b) * r2, Math.sin(b) * r2); g.stroke(); } } }; g.fillStyle = bossARad(g, 0, 0, 42, 'rgba(22,20,62,.95)', 'rgba(40,44,100,.8)', 'rgba(110,130,180,.35)', 'rgba(180,200,235,0)'); bossAEll(g, 0, 0, 42, 42); g.fill(); sp(3, 9, '#6d80b0'); sp(3, 4.6, '#eef5ff'); });
  const TS = tips(QS), TF = tips([QF[0], QF[1], QF[4], QF[2], QF[3]]);
  const crown = (g, L, ph, t, on) => { if (on < .05) return; const k = Math.floor(t * 9), a0 = g.globalAlpha; for (let i = 0; i < L.length; i++) { const p = L[i], b = .6 + .4 * Math.sin(t * 7 + i * 1.7); glow(g, p[0], p[1], 7 + b * 3, ARC[ph], .8 * on); g.globalAlpha = a0 * on; g.fillStyle = '#ffffff'; bossAEll(g, p[0], p[1], 1.5 + b * .5, 1.5 + b * .5); g.fill(); if (i && hash2(i + ph, k) > .45 - ph * .1) bossABolt(g, L[i - 1][0], L[i - 1][1], p[0], p[1], 2.2, 4, i, t, ARC[ph], .6); g.globalAlpha = a0; } };

  // ---------------------------------------------------------------- live pieces
  function wing(g, far, ph, x, y, a, h, s, fl, ch, dull) {
    const q = (far ? 'F' : '') + ph; g.save(); g.translate(x, y); g.rotate(a); g.scale(s, a < -.1 ? s * .86 : s); bossAPut(g, 'D3Hand' + q, -41, -1, h, 1, 1, fl); if (!far && ch > .03) { const o = g.globalAlpha; g.globalAlpha = o * Math.min(1, ch); bossAPut(g, 'D3HandV' + ph, -41, -1, h); g.globalAlpha = o; } bossAPut(g, 'D3Arm' + q, 0, 0, 0, 1, 1, fl); if (!far && ch > .03) { const o = g.globalAlpha; g.globalAlpha = o * Math.min(1, ch); bossAPut(g, 'D3ArmV' + ph, 0, 0); g.globalAlpha = o; } g.restore(); void dull;
  }
  // cloud ruff. L = [x, y, r …], k 0..1 how much is left (dying: the puffs drift off), c shade
  function ruff(g, L, t, c, k, fl) {
    const n = L.length / 3, a0 = g.globalAlpha, P = [], o = 1 - k; for (let i = 0; i < n; i++) { const w = t * 2.1 + i * 1.9, x = L[i * 3], y = L[i * 3 + 1]; P.push(x + Math.sin(w) * 1.1 + o * x * 2.2 + o * Math.sin(i * 5) * 16, y + Math.cos(w * .8) * 1 - o * (26 + (i % 4) * 14), Math.max(0, L[i * 3 + 2] * (1 + Math.sin(w * 1.3) * .07) * (1 - o * .75))); }
    g.globalAlpha = a0 * Math.min(1, k * 1.6); for (let i = 0; i < n; i++) { const s = (P[i * 3 + 2] + 1.5) / 11.4; bossAPut(g, 'D3Pk', P[i * 3], P[i * 3 + 1], 0, s); } for (let i = 0; i < n; i++) bossAPut(g, 'D3Pf' + c, P[i * 3], P[i * 3 + 1], Math.sin(t * .8 + i) * .5, P[i * 3 + 2] / 10, P[i * 3 + 2] / 10, fl); g.globalAlpha = a0;
  }
  const RS = [2, -20, 6, 26, -1, 6, 25, 7, 5.6, 9, -23, 6.6, 16, -20, 7.4, 20, 11, 5, 12, 9, 6, 9, 0, 7, 8, -11, 8, 19, 2, 7.4, 21, -9, 8], RF = [-21, -13, 6.4, 21, -13, 6.4, -17, -6, 6.6, 17, -6, 6.6, -12, -19, 6, 12, -19, 6, -10, -2, 7.4, 10, -2, 7.4, 0, .6, 8.2];
  // an old queen's eye: heavy lid, slit pupil that never loses Cinder
  function eye(g, x, y, r, o) {
    const lx = o.lx * r * .36, ly = o.ly * r * .3; if (o.dz) { g.strokeStyle = '#ffe9a8'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 15; i++) { const q = i * .8 + o.t * 7 * o.dz, rr = i * r * .062; g.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); } g.stroke(); return; }
    if (o.lid > .92) { bossALine(g, '#cbcaff', 1.4, x - r, y - .4, x, y + r * .4, x + r, y - .2); return; } g.save(); bossAEll(g, x, y, r, r * .86); g.clip(); g.fillStyle = o.c; g.fillRect(x - r, y - r, r * 2, r * 2); g.fillStyle = 'rgba(255,255,255,.75)'; bossAEll(g, x + lx * .5, y + ly * .5, r * .62, r * .6); g.fill(); g.fillStyle = '#160a20'; bossAEll(g, x + lx, y + ly, r * .27, r * .62); g.fill(); g.fillStyle = '#fff'; bossAEll(g, x + lx - r * .24, y + ly - r * .3, r * .17, r * .17); g.fill();
    g.save(); g.translate(x, y - r * .86 + o.lid * r * 1.72); g.rotate(o.tl); g.fillStyle = F[1]; g.fillRect(-r * 2, -r * 3, r * 4, r * 3); bossALine(g, ED, 1.6, -r * 2, 0, r * 2, 0); g.restore(); g.restore(); glow(g, x, y, r * 2.4 * (o.g || 1), o.c, .7);
  }
  // silver brow plume that streams behind her
  function plume(g, x, y, a, l, t, w, s) { const n = 5, ex = [], ey = []; let px = x, py = y, q = a; for (let i = 0; i <= n; i++) { ex.push(px); ey.push(py); q += Math.sin(t * 3.4 - i * .9) * .14 + s; px += Math.cos(q) * l / n; py += Math.sin(q) * l / n; } g.lineCap = g.lineJoin = 'round'; for (const [c, m] of [[ED, 2], [SI[1], 0], [SI[0], -1]]) for (let i = 0; i < n; i++) { const u = w * (1 - i / n * .8) + m; if (u < .3) continue; g.strokeStyle = c; g.lineWidth = u; g.beginPath(); g.moveTo(ex[i], ey[i]); g.lineTo(ex[i + 1], ey[i + 1]); g.stroke(); } }
  // two long veils of vapour behind the tail
  function veil(g, x, y, a, l, t, w, c, k) { const n = 8, L = [], R = []; let px = x, py = y; for (let i = 0; i <= n; i++) { const u = i / n, q = a + Math.sin(t * 3 - i * .7) * (.12 + u * .4), r = w * Math.sin(Math.min(1, u * 3 + .2) * Math.PI / 2) * (1 - u) * .5 + .2; L.push(px + Math.sin(q) * r, py - Math.cos(q) * r); R.push(px - Math.sin(q) * r, py + Math.cos(q) * r); px += Math.cos(q) * l / n; py += Math.sin(q) * l / n; } const o = g.globalAlpha; g.globalAlpha = o * k; g.beginPath(); g.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) g.lineTo(L[i], L[i + 1]); for (let i = R.length - 2; i >= 0; i -= 2) g.lineTo(R[i], R[i + 1]); g.closePath(); g.strokeStyle = 'rgba(17,13,44,.7)'; g.lineWidth = 2; g.stroke(); g.fillStyle = c; g.fill(); g.globalAlpha = o; }
  const sparks = (g, n, ph, t, id, rx, ry, oy, ox = 0) => { const k = Math.floor(t * 9); for (let i = 0; i < n; i++) if (hash2(i, k) > .3) { const p = -Math.PI * (.05 + .9 * hash2(i + 3, k)), q = p + .7 + hash2(i, 7) * .6; bossABolt(g, ox + Math.cos(p) * rx, oy + Math.sin(p) * ry, ox + Math.cos(q) * (rx + 4), oy + Math.sin(q) * (ry + 4), 4, 5, i + id, t, ARC[1], .9); } };

  // ---- the eyewall: strips of combed cloud that turn past each other, tileable every 200
  const WH = 200, strip = m => spr('d3wall' + m, 128, WH, g => {
    const C = m ? [['#f6fbff', '#cddbef', '#93a8cc'], '#5f76a4', '#ffffff'] : [['#a9bbda', '#7288b4', '#475a8a'], '#34456f', '#d6e2f4']; g.fillStyle = C[0][2]; g.fillRect(0, 0, 88, WH); const Bl = []; for (let i = 0; i < 34; i++) { const h = hash2(i, 31 + m), v = hash2(i, 57 + m); Bl.push([12 + h * 76, v * WH, 15 + hash2(i, 5 + m) * 12, i & 1 ? 1 : -1]); } for (let i = 0; i < 8; i++) Bl.push([92 + (i & 1) * 9, (i + .5) * WH / 8, 13 + (i * 7 % 5) * 1.5, i & 1 ? 1 : -1]); Bl.sort((a, b) => a[0] - b[0]);
    for (const [x, y, r, d] of Bl) for (const o of [-WH, 0, WH]) { const Y = y + o; if (Y < -40 || Y > WH + 40) continue; g.fillStyle = bossALin(g, 0, Y - r, 0, Y + r, ...C[0]); bossAEll(g, x, Y, r, r); g.fill(); g.lineCap = 'round'; for (const [c, w, q0] of [[C[1], r * .13, .1], [C[2], r * .08, -.06]]) { g.strokeStyle = c; g.globalAlpha = .75; g.lineWidth = w; g.beginPath(); for (let a = 0; a < 8; a += .35) { const q = r * .82 * Math.exp(-a * .2), b = -2 + d * a + q0; g.lineTo(x + Math.cos(b) * q, Y + r * .05 + Math.sin(b) * q); } g.stroke(); g.globalAlpha = 1; } }
  }, .7);
  function wallAt(g, A, s, dep, t, ph, a) {              // s -1 left, 1 right
    const x = s < 0 ? A.x0 : A.x1, y0 = A.y0 - 8, y1 = A.y1 + 40, sp = 24 + ph * 14; g.save(); g.translate(x, 0); g.scale(-s, 1); g.beginPath(); g.rect(-60, y0, 60 + dep + 40, y1 - y0); g.clip(); const lay = (m, off, v, al) => { const S = strip(m), o = ((v * t * s) % WH + WH) % WH; g.globalAlpha = al * a; for (let y = y0 - WH + o; y < y1; y += WH) g.drawImage(S.cv, dep - 100 + off, y, 128, WH + .4); };
    lay(0, 8 + Math.sin(t * 1.3) * 2, sp * .6, .8); lay(1, -4 + Math.sin(t * 1.1 + 2) * 2, sp, .93); g.globalAlpha = 1; if (ph > 1) { const k = Math.floor(t * 3), h = hash2(k, 5 + s); if (h > .55) { const f = 1 - fr(t * 3); glow(g, dep * .5, y0 + 30 + hash2(k, 9 + s) * 170, 60, '#d8f0ff', f * (h - .3)); } } g.restore();
  }
  // ---- wind you can see: thin streaks a second before, a torrent while it blows
  function wind(g, A, gy, e, t) {
    const d = e.wd || 1, k = e.ws === 1 ? Math.min(1, e.wt * 2.4) * .8 : e.ws === 2 ? Math.min(1, e.wt * 4, Math.max(0, (2.4 - e.wt) * 3)) : 0; if (k < .02) return; const n = e.ws === 2 ? 20 : 9, W2 = A.x1 - A.x0 + 120, v = e.ws === 2 ? 1 : .62; g.lineCap = 'round'; g.strokeStyle = '#f2faff';
    for (let j = 0; j < 3; j++) { g.globalAlpha = k * [.65, .45, .3][j] * (V.fx > 1 ? 1 : .8); g.lineWidth = [2, 1.4, 1][j]; g.beginPath(); for (let i = j; i < n; i += 3) { const q = fr(t * (.9 + hash2(i, 3) * .5) * v + hash2(i, 1)), y = gy - 8 - hash2(i, 5) * 168, x = d > 0 ? A.x0 - 60 + q * W2 : A.x1 + 60 - q * W2, l = (26 + hash2(i, 8) * 44) * (e.ws === 2 ? 1.25 : .8); g.moveTo(x, y); g.bezierCurveTo(x - d * l * .3, y - 5, x - d * l * .7, y + 5, x - d * l, y); if (i % 6 === 0) { g.moveTo(x, y); g.quadraticCurveTo(x + d * 11, y - 1, x + d * 9, y - 8); g.quadraticCurveTo(x + d * 4, y - 11, x + d * 3, y - 6); } } g.stroke(); }
    if (e.ws === 1) for (let i = 0; i < 3; i++) { const q = clamp(e.wt * 1.5 - i * .16, 0, 1), x = (d > 0 ? A.x0 + 70 : A.x1 - 70) + d * (i * 17 + q * 26), y = gy - 78; g.globalAlpha = Math.sin(q * Math.PI) * .95; g.lineJoin = 'round'; for (const [c, w] of [['#173a5e', 6], ['#ffffff', 3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - d * 5, y - 10); g.lineTo(x + d * 5, y); g.lineTo(x - d * 5, y + 10); g.stroke(); } }
    g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- ROCSTORM
  DRAW.bossRoc2 = (g, e, W, x, y, t) => {
    bossAWarm('D3 rd rg em ha ra'); const A = arenaOf(W), ph = e.ph || 1, dy = e.dying ? 1 : 0, st = dy ? 12 : W.arena === 0 ? 0 : e.st | 0, tm = Math.max(0, e.tm || 0), fl = bossAFl(e), P = W.P; if (!A) return;
    const gy = A.y1 - 3 * T, mid = (A.x0 + A.x1) / 2, age = objSince(W, e, st), limp = st === 9 || st === 12, k9 = st === 9 ? 1 : 0, dk = dy ? clamp(e.dT / 2.2, 0, 1) : 0, dep = 16 + 48 * ez(e.cl || 0), front = st === 6 || st === 7 || st === 8 && tm < .42;
    const cx = x + 23 + bossAQuake(e), cy = y + 14, d = limp || st === 10 || st === 8 ? (cx < mid ? -1 : 1) : e.dir || -1, on = limp || st === 8 ? 0 : st === 10 ? ez(tm / .9) : 1, c = limp ? 3 : ph - 1;
    wind(g, A, gy, e, t);
    if (ph === 3 && !dy && V.fx > 1) { const wx = (e.wd || 1) * (e.wp || 0) * .9 + .12; g.globalAlpha = .3; g.strokeStyle = '#d8ecff'; g.lineWidth = .8; g.beginPath(); for (let i = 0; i < 40; i++) { const yy = V.y + ((hash2(i, 1) * 260 + t * 430) % 260), xx = V.x + ((hash2(i, 2) * 560 + t * 430 * wx) % 560 + 560) % 560 - 30; g.moveTo(xx, yy); g.lineTo(xx - wx * 15, yy - 14); } g.stroke(); g.globalAlpha = 1; }
    const over = Math.abs(cx - mid) < 96; if (!over || limp) bossAShadow(g, cx, gy, 30 * (1 - clamp((gy - y - 28) / 220, 0, .65)), .3);
    const body = () => {
      g.save(); g.globalAlpha = bossAFade(e); const lk = () => { const l = Math.hypot(P.x + 5 - cx, P.y + 8 - cy) || 1; return [(P.x + 5 - cx) / l, (P.y + 8 - cy) / l]; }, [lx, ly] = lk(), hot = st === 3 || st === 2 || ph === 3, ec = hot ? '#ff7a2c' : EYE[ph], bl = fr(t * .23) > .975;
      if (front) {
        // ------------------------------------------------ she faces you: gathering the storm
        const g7 = st === 7 ? Math.min(1, tm / 1.4) : 0, turn = st === 6 ? ez(age / .22) : 1, br = Math.sin(t * 2.2), up = st === 6 ? .1 + ez(tm / .7) * .24 : .34 + g7 * .1 + Math.sin(t * 3.1) * .09, h = st === 6 ? -.16 : -.26 - g7 * .22 + Math.sin(t * 3.1 + 1) * .1, spin = st === 8 ? tm * 5 * -d : 0, xr = st === 8 && fr(t * 11) < .62, jaw = st === 7 ? .5 + .3 * Math.sin(t * 5.3) : .15;
        g.translate(cx, cy + 5 + br * 1.4); g.rotate(spin + clamp((e.x - e.px) * .1, -.16, .16)); g.scale((.35 + .65 * turn), 1);
        if (xr) { bossAPut(g, 'D3Xray', 0, -2, 0, 1.02); glow(g, 0, -4, 70, '#8ff0ff', .8); light(cx, cy, 130, '#bff6ff', 1); g.restore(); return; }
        // clouds are drawn in from all sides
        if (st !== 8) { const a0 = g.globalAlpha; for (let i = 0; i < 12; i++) { const q = 1 - fr(t * .55 + i / 12), a = i * 2.4 + t * .5 + q * 1.4, r = 30 + q * 96; g.globalAlpha = a0 * Math.sin(q * Math.PI) * .6; bossAPut(g, 'D3Pf' + Math.min(2, c), Math.cos(a) * r, Math.sin(a) * r * .5 - 6, a, .35 + q * .75); } g.globalAlpha = a0; glow(g, 0, 4, 74, ph === 3 ? '#a8c8ff' : '#7ab8ff', .2 + g7 * .12); }
        bossAPut(g, 'D3FTail' + ph, 0, 14, Math.sin(t * 1.9) * .05, .92, .92 + br * .03, fl); for (const s of [-1, 1]) { g.save(); g.scale(s, 1); veil(g, 5, 38, 1.5 + br * .1, 40 - g7 * 24, t + s, 5, SI[1], .75 - g7 * .4); g.restore(); }
        for (const s of [-1, 1]) { g.save(); g.scale(s, 1); wing(g, 0, ph, -13, -9, up, h, 1, fl, on * (.35 + g7 * .5 + .15 * Math.sin(t * 13 + s))); g.restore(); }
        for (const s of [-1, 1]) { g.save(); g.translate(s * 9, 15); g.scale(s, 1); bossAPut(g, 'D3Claw', 0, 0, .1 + Math.sin(t * 4 + s) * .06 + g7 * .22, .92, .92, fl); g.restore(); }
        bossAPut(g, 'D3FBody' + ph, 0, 0, 0, 1 + br * .012, 1 - br * .012, fl); ruff(g, RF, t, c, 1, fl);
        const hx = clamp(lx * 2.4, -2.4, 2.4), hy = -17 - g7 + clamp(ly, -1, 1) * 1.4; g.save(); g.translate(hx, hy); g.rotate(Math.sin(t * 1.4) * .04); for (const s of [-1, 1]) { g.save(); g.scale(s, 1); plume(g, 10, -9, -.5, 24, t + s, 4, .16); g.restore(); } bossAPut(g, 'D3FHead' + ph, 0, 0, 0, 1, 1, fl);
        if (jaw > .2) { g.save(); g.translate(0, 9 + jaw * 6); g.fillStyle = '#4a0f2a'; bossAEll(g, 0, -2, 4.6, 4 + jaw * 3); g.lineWidth = 2; g.strokeStyle = ED; g.stroke(); g.fill(); g.fillStyle = '#ff7a9a'; bossAEll(g, 0, 1.4, 2.4, 2); g.fill(); g.restore(); } bossAPut(g, 'D3FBeak', 0, -1 - jaw * 1.6, 0, 1, 1, fl);
        for (const s of [-1, 1]) { eye(g, s * 7.2 + hx * .2, -5, 4.7, { lx, ly, c: ec, t, lid: st === 8 ? 0 : bl ? 1 : .24, tl: s * -.28, g: 1 + g7 * .4 }); g.save(); g.scale(s, 1); bossAPoly(g, [1.6, -4.6, 15.6, -12, 14, -7.6, 3, -1.6]); bossAInk(g, bossALin(g, 0, -11, 0, -3, SI[0], SI[1], SI[2]), ED, 1.8); g.restore(); } crown(g, TF, ph, t, on * (.6 + g7 * .4)); g.restore();
        if (st === 7) {                                 // lightning from wing tip to wing tip, and the charge it feeds
          const X = 13 + Math.cos(up) * 41 + Math.cos(up + h) * 45, Y = -9 - Math.sin(up) * 41 - Math.sin(up + h) * 45 + 8, n = 1 + ph, by = 34, R = 4 + g7 * 5 + Math.sin(t * 16) * 1.2; for (let i = 0; i < n; i++) if (hash2(i, Math.floor(t * 12)) > .25) for (const s of [-1, 1]) bossABolt(g, s * X, Y, s * 5, by, 8, 8, i * 2 + (s > 0 ? 1 : 0), t, ARC[1], .7 + g7 * .8); glow(g, 0, by, R * 3.4, ARC[1], .7); g.fillStyle = '#ffffff'; bossAEll(g, 0, by, R, R * .92); g.fill(); g.strokeStyle = ARC[1]; g.lineWidth = 1.8; bossAEll(g, 0, by, R + 3 + Math.sin(t * 9) * 1.4, R * .5, t * 3); g.stroke(); bossAEll(g, 0, by, R + 3, R * .5, -t * 3.7); g.stroke(); light(cx, cy + by + 4, 70, '#9fe8ff', .3 * g7 + .1);
        }
        light(cx, cy, 80, '#8fd8ff', .4); g.restore(); return;
      }
      // -------------------------------------------------- from the side
      let a = .5, h = .1, r = 0, hd = 0, jaw = .1, legs = .9, by = 0, sx = 1, sy = 1, lid = .3, tl = .22, vl = .8, fw = a; const f = t * (st === 10 ? 15 : st === 0 ? 5.6 : 7), fs = Math.sin(f);
      if (st === 0) { a = .52 + fs * .58; h = -Math.cos(f) * .36; by = -Math.sin(f + .6) * 2.4; r = clamp((e.y - e.py) * .16 * d, -.2, .2) + .02; hd = .12; }
      else if (st === 1) { const k = ez(age / .3); a = .5 - k * .36; h = .1 - k * .16; sx = 1 + k * .16; sy = 1 - k * .1; r = .06; legs = -.6; lid = .5; }
      else if (st === 3) { a = .1 + Math.sin(t * 34) * .05; h = -.12 + Math.sin(t * 34 + 1) * .05; sx = 1.14; sy = .84; r = .03; hd = .1; jaw = .5; legs = -.9; lid = .36; tl = .42; vl = 1; }
      else if (st === 4) { const k = ez(tm / .5); a = .5 + k * .95 + Math.sin(t * 42) * .05 * k; h = .1 + k * .34; r = -.12 - k * .3; hd = .25 + k * .25; jaw = .1 + k * .25; legs = .2; by = -k * 3; lid = .3; tl = .4; }
      else if (st === 5) { const q = t * 7.4, w = Math.sin(q); a = .42 + w * 1.06; h = -Math.cos(q) * .6; r = -.26 + w * .08; hd = .3 - w * .06; jaw = .5; legs = -.2; by = -Math.sin(q + .6) * 4.4; lid = .3; tl = .45; vl = 1; }
      else if (st === 8) { r = -d * 0 + (tm - .42) * 9; a = 1 + Math.sin(t * 28) * .4; h = Math.sin(t * 25) * .5; jaw = .8; hd = -.3; legs = .5; lid = 0; }
      else if (limp) { const p = Math.sin(t * 3.4), k = Math.min(1, age / .16); a = -1.18 + p * .04; h = -.24 - p * .05; r = -.17; hd = .62 + p * .03; jaw = .5 + p * .06; legs = 1.1; by = 3 - Math.sin(k * Math.PI) * 5; sy = 1 - Math.sin(k * Math.PI) * .16 + p * .012; sx = 2 - sy; vl = .25; }
      else if (st === 10) { a = .7 + Math.sin(f * 1.1) * .75; h = -Math.cos(f * 1.1) * .4; r = Math.sin(t * 26) * .12 * (1 - tm / 1.1); jaw = .7; hd = Math.sin(t * 31) * .2; lid = .1; }
      if (st === 12) { a += Math.sin(t * 21) * .08; hd -= .1; jaw = .55; }
      if (st === 3) { const a0 = g.globalAlpha; for (let i = 3; i > 0; i--) { g.globalAlpha = a0 * .13 * (4 - i); bossAPut(g, 'D3Body' + ph, cx - d * i * 17, cy, 0, d * 1.14, .84, .7); } g.globalAlpha = a0 * .75; g.strokeStyle = '#ffffff'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const q = fr(t * 3.2 + hash2(i, 2)), l = 34 + hash2(i, 4) * 46, X = cx - d * (18 + q * 70), Y = cy - 13 + i * 3.4; g.lineWidth = 1 + hash2(i, 6); g.globalAlpha = a0 * (1 - q) * .7; g.beginPath(); g.moveTo(X, Y); g.lineTo(X - d * l, Y + (hash2(i, 9) - .5) * 4); g.stroke(); } g.globalAlpha = a0; }
      g.translate(cx, cy + by); g.scale(d, 1); g.rotate(r); g.scale(sx, sy);
      const ch = on * (.3 + .2 * Math.sin(t * 11) + (st === 3 || st === 4 ? .35 : 0) + ph * .08);
      for (const s of [0, 1]) veil(g, -26, s * 5 - 2, limp ? 2.2 - s * .2 : Math.PI + .06 - r + s * .12, (st === 3 ? 64 : 52) * (1 - dk), t + s * 1.7, 7, limp ? '#a29eb2' : SI[1], vl * (1 - dk));
      if (limp) { g.save(); g.translate(12, 5); g.scale(-1, 1); wing(g, 1, ph, 0, 0, -.1 + Math.sin(t * 3.4) * .02, .16, .82, fl, 0); g.restore(); } else wing(g, 1, ph, 5, -9, a + .24, h * .8, .86, fl, 0);
      bossAPut(g, 'D3Tail' + ph, -24, 0, limp ? -.78 : Math.sin(t * 2.7) * .09 - r * .4 + (st === 5 ? .3 : 0), st === 3 ? .8 : .95, st === 3 ? .5 : .95, fl); const la = legs * .8 - .5; if (!limp) { bossAPut(g, 'D3Claw', 3, 12, la, .84, .84, fl); bossAPut(g, 'D3Claw', -6, 13, la, .92, .92, fl); }
      bossAPut(g, 'D3Body' + ph, 0, 0, 0, 1, 1, fl);
      const ek = limp ? 1 : st === 5 || st === 4 ? 0 : 0, hx = 21 + (st === 3 ? 4 : 0), hy = limp ? 3 : -11 + (st === 3 ? 6 : 0);
      ruff(g, RS, t, c, 1 - ez(dk * 1.25), fl);
      g.save(); g.translate(hx, hy); g.rotate(hd - r * .6); plume(g, 1, -9, limp ? 2.4 : Math.PI - .2 - (st === 3 ? .1 : 0), 27, t, 4.4, limp ? -.1 : .06); bossAPut(g, 'D3Jaw', 9, 4, jaw, 1, 1, fl); if (limp) { g.strokeStyle = ED; g.lineWidth = 5; g.lineCap = 'round'; const tg = () => { g.beginPath(); g.moveTo(13, 6); g.quadraticCurveTo(18, 9, 18, 15 + Math.sin(t * 3.4) * 1.4); g.stroke(); }; tg(); g.strokeStyle = '#ff7a9a'; g.lineWidth = 3; tg(); }
      bossAPut(g, 'D3Head' + ph, 0, 0, 0, 1, 1, fl); if (limp) eye(g, 5.4, -5.6, 5.4, { dz: 1, t }); else { eye(g, 5.4, -5, 5.7, { lx: lx * d, ly, c: ec, t, lid: bl && st === 0 ? 1 : lid, tl, g: st === 3 || st === 4 ? 1.5 : 1 }); bossAPoly(g, [-7, -15, 14.8, -9.6, 13.4, -6.8, -4, -11]); bossAInk(g, bossALin(g, 0, -13, 0, -5, SI[0], SI[1], SI[2]), ED, 1.8); } crown(g, TS, ph, t, on * .8); g.restore();
      wing(g, 0, ph, -3, -9, a, h, 1, fl, ch); if (ek) bossAEmber(g, -4, -21, .98 * (1 - dk * .3), t);
      if (on > .3) { sparks(g, st === 10 ? 5 : 2 + (ph > 1 ? 1 : 0), ph, t, 1, 24, 18, -3, -12); glow(g, 0, -8, 40, ARC[1], .26 * on); }
      g.restore(); light(cx, cy, limp ? 70 : 84, limp ? '#ffd08a' : '#8fd8ff', .55);
      // each stroke throws a crescent of air ahead of her
      if (st === 5) for (let i = 0; i < 3; i++) { const q = fr(t * 1.18 + i / 3), X = cx + d * (26 + q * 130), R = 12 + q * 30; g.globalAlpha = Math.sin(q * Math.PI) * .7; g.strokeStyle = '#ffffff'; g.lineWidth = 3.4 * (1 - q) + .6; g.lineCap = 'round'; g.beginPath(); g.ellipse(X - d * R * .6, cy + 4 + q * 26, R * .7, R, 0, d > 0 ? -1 : Math.PI - 1, d > 0 ? 1 : Math.PI + 1); g.stroke(); } g.globalAlpha = 1;
      if (st === 9) { bossAStars(g, cx + d * 27, cy - 17, 14, t, 1.15); bossBOpen(g, cx - d * 6, cy - 48, t, clamp((3.7 - ph * .2 - tm) * 4, 0, 1)); for (let i = 0; i < 3; i++) { const q = fr(t * .5 + i / 3); g.globalAlpha = (1 - q) * .5; g.fillStyle = '#cfc8dc'; bossAEll(g, cx - d * 14 + i * d * 12, cy - 16 - q * 24, 2 + q * 3.6, 2 + q * 3); g.fill(); } g.globalAlpha = 1; }
      if (st === 10 || st === 8) for (let i = 0; i < 6; i++) { const q = fr(t * 1.1 + i / 6), a1 = i * 2.4; g.globalAlpha = (1 - q) * .9; bossAPut(g, 'D3Pf' + Math.min(2, c), cx + Math.cos(a1) * (14 + q * 46), cy + Math.sin(a1) * (10 + q * 20) + q * q * 16, a1 + q * 3, .55 * (1 - q)); } g.globalAlpha = 1;
    };
    const inWall = st === 2, shut = objSince(W, { id: 'd3w' + e.id }, W.arena), rim = dy ? 1 - ez(dk * 1.6) : W.arena === 0 ? 0 : ez(shut / .8); if (!inWall && st !== 3) body();
    if (rim > .02) { for (const s of [-1, 1]) wallAt(g, A, s, dep - (dy ? 0 : (1 - rim) * 90), t, ph, dy ? rim : Math.min(1, rim * 2)); const z0 = A.x0 + dep + 22, z1 = A.x1 - dep - 22; for (const o of W.ents) if (o.aw && !o.dead && (o.x < z0 || o.x + o.w > z1) && o.x > A.x0 - 40 && o.x < A.x1 + 40 && EN[o.t].kind === 'haz' && DRAW[o.t]) { g.save(); DRAW[o.t](g, o, W, o.x, o.y, t); g.restore(); } }
    if (st === 3) body();
    if (inWall) {                                       // a hole turns in the cloud, and in it two eyes: that lane is hers
      const s = e.side, X = s > 0 ? A.x1 - dep * .62 - 14 : A.x0 + dep * .62 + 14, Y = cy, dur = e.rep === 2 ? .85 : 1.02 - ph * .06, k = clamp(tm / dur, 0, 1), in_ = ez(age / .2), dd = -s, b = .5 + .5 * Math.sin(t * (12 + k * 22)), L = A.x1 - A.x0;
      g.globalAlpha = .1 + .13 * k; g.fillStyle = '#ff7a3c'; g.fillRect(A.x0, y + 1, L, 26); g.globalAlpha = .3 + .5 * k; g.strokeStyle = '#ff6a3c'; g.lineWidth = 1.4; g.setLineDash([9, 8]); g.lineDashOffset = -t * 90 * dd; g.beginPath(); g.moveTo(dd > 0 ? A.x0 : A.x1, y + 1); g.lineTo(dd > 0 ? A.x1 : A.x0, y + 1); g.moveTo(dd > 0 ? A.x0 : A.x1, y + 27); g.lineTo(dd > 0 ? A.x1 : A.x0, y + 27); g.stroke(); g.setLineDash([]); g.lineCap = g.lineJoin = 'round';
      for (let i = 0; i < 4; i++) { const q = fr(t * 1.5 + i / 4), cxv = X + dd * (44 + q * 150); g.globalAlpha = Math.sin(q * Math.PI) * (.45 + .5 * k); for (const [c0, w] of [['#5a1420', 5], ['#ffd8b0', 2.4]]) { g.strokeStyle = c0; g.lineWidth = w; g.beginPath(); g.moveTo(cxv - dd * 4, Y - 7); g.lineTo(cxv + dd * 4, Y); g.lineTo(cxv - dd * 4, Y + 7); g.stroke(); } } g.globalAlpha = 1;
      bossAPut(g, 'D3Swirl', X, Y, -s * t * 5, in_ * (.92 + k * .22 + b * .03)); glow(g, X, Y, 30, '#ff6a2c', .12 + .2 * k); g.save(); g.translate(X, Y + 1); g.scale(in_, in_); for (const q of [-1, 1]) { const sz = q === dd ? 5.6 : 6.6; eye(g, q * 9, 0, sz, { lx: dd, ly: 0, c: '#ff7a2c', t, lid: .3 - k * .08, tl: q * -.42, g: 1.5 + b * .5 }); g.save(); g.scale(q, 1); bossAPoly(g, [1.4, -.8, 18, -10, 16, -5.4, 3, 2]); bossAInk(g, bossALin(g, 0, -9, 0, 0, SI[0], SI[1], SI[2]), ED, 1.8); g.restore(); } g.restore(); light(X, Y, 60, '#ff8a4c', .4);
    }
    if (st === 3 && tm < .3) { const s = e.side, X = s > 0 ? A.x1 - dep : A.x0 + dep, q = tm / .3; g.globalAlpha = 1 - q; for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.6 + (s > 0 ? Math.PI : 0); bossAPut(g, 'D3Pf0', X + Math.cos(a) * q * 60, cy + Math.sin(a) * q * 44, i, 1.1 * (1 - q * .6)); } g.globalAlpha = 1; }
    if (dy) bossADieFx(g, e, cx, cy, '#8fdcff', t);
  };

  // her charge, creeping into a balloon: a cage of light. Live = cyan, and a thread of light climbs to her: brightest while she is right above
  DRAW.roc2Static = (g, e, W, x, y, t) => {
    const b = bossOf(W), cx = x + 13, cy = y + 13, k = e.st ? 1 : clamp(e.tm / .5, 0, 1), id = Math.abs(e.id || 0) % 97, live = e.st ? 1 : 0, up = live && b && Math.abs(b.x + 23 - cx) < 38, R = 14.5 + Math.sin(t * 8 + id) * .8 + (1 - k) * 10; if (!b) return;
    if (live) { const bx = b.x + 23, by = b.y + 30, a = up ? 1 : .32, n = up ? 9 : 5; g.globalAlpha = a; if (up || hash2(id, Math.floor(t * 7)) > .3) bossABolt(g, cx, y - 1, up ? bx : cx + (bx - cx) * .5, up ? by : y - 40, up ? 6 : 4, n, id, t, ARC[1], up ? 1.2 : .6); g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 2; i++) { const q = fr(t * 1.4 + i / 2), Y = y - 6 - q * 26; g.globalAlpha = Math.sin(q * Math.PI) * (up ? 1 : .4); for (const [c, w] of [['#06304a', 4.4], ['#e8ffff', 2.2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(cx - 5, Y + 3); g.lineTo(cx, Y - 2); g.lineTo(cx + 5, Y + 3); g.stroke(); } } g.globalAlpha = 1; }
    glow(g, cx, cy, 26 + live * 5 + Math.sin(t * 10) * 2, ARC[1], (.25 + live * .15) * k); g.globalAlpha = k; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = t * (2.2 + i * .5) * (i & 1 ? -1 : 1) + i * 1.05; bossAEll(g, cx, cy, R, R * (.38 + .12 * Math.sin(t * 3 + i)), a); g.strokeStyle = 'rgba(8,60,110,.65)'; g.lineWidth = 3; g.stroke(); g.strokeStyle = i ? '#7deeff' : '#ffffff'; g.lineWidth = 1.3; g.stroke(); }
    for (let i = 0; i < 2 + live * 2; i++) if (hash2(i + id, Math.floor(t * 12)) > .25) { const a = hash2(i, Math.floor(t * 12) + id) * TAU; bossABolt(g, cx + Math.cos(a) * R * .8, cy + Math.sin(a) * R * .8, cx + Math.cos(a + 1.1) * R * 1.25, cy + Math.sin(a + 1.1) * R * 1.25, 3, 4, i + id, t, ARC[1], .8); } g.globalAlpha = 1; light(cx, cy, 40 + live * 10, '#8ff0ff', .4);
  };
}
