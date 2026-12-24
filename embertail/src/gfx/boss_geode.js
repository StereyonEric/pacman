// ============================================================================
// gfx/boss_geode.js : GEODON PRIME (sim/deep2.js) and what comes loose from him
// The crystal giant of the vault, put back together by someone in a hurry and very pleased with the result: two cut half shells, one rose (sun),
// one blue (moon), seams of gold, a pompadour of crystal, two fists that no longer remember which arm they belong to. Between the
// halves sits the real Geodon: a small, warm, frightened heart. Solid half = opaque with white emblem, the other one is clear glass.
// He is a figure of loose pieces, so every state is only a POSE (where each piece hangs) and he glides from one to the next.
// Parts 'D2…' of bossart_a.js's puppet kit; everything is private to this block.
// ============================================================================
{
  const ED = '#1a0620', ST = ['#efe6ff', '#b39ae6', '#7354c0', '#38216e'], AU = ['#fff6d0', '#ffcf62', '#c27a1c', '#6a3a0c'], HOT = ['#8a1626', '#ff4a2a', '#ff8a4a', '#ffe6a8'];
  const CO = [['#5a0e34', '#c02c6c', '#ff74b0', '#ffdcea'], ['#111c62', '#2f49c4', '#6a96ff', '#d8e6ff']];                        // rose / sun, blue / moon
  const HAIR = [null, ['#7a4a8a', '#c088d8', '#ecc0ff', '#fff0ff'], ['#7a3010', '#e0761c', '#ffb040', '#ffe09a'], ['#5a0a26', '#c81e44', '#ff4a56', '#ff9a86']];
  const ez = bossAEase, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, poly = bossAPoly, back = k => { k = cl(k) - 1; return 1 + 2.4 * k * k * k + 1.4 * k * k; };
  const cry = (g, x, y, a, l, w, C, tip, lw = 1.8) => { bossACry(g, x, y, a, l, w, C, lw); if (!tip) return; const s = l * .28; g.save(); g.translate(x, y); g.rotate(a); poly(g, [-w, -l + s * 1.3, -w * .15, -l, w, -l + s, w * .95, -l + s * 2, 0, -l + s * 2.5, -w * .96, -l + s * 2.1]); g.fillStyle = '#ff4a26'; g.fill(); poly(g, [-w, -l + s * 1.3, -w * .15, -l, w * .15, -l + s * 1.7, -w * .3, -l + s * 2]); g.fillStyle = '#ffd890'; g.fill(); g.restore(); };
  const seam = (g, w, ...p) => { for (const [c, k] of [[AU[3], w + 1.6], [AU[1], w], [AU[0], w * .4]]) bossALine(g, c, k, ...p); };
  const star = (g, x, y, r, a, c = '#ffffff') => { g.save(); g.globalAlpha *= a; g.fillStyle = c; g.translate(x, y); g.beginPath(); for (let i = 0; i < 8; i++) { const q = i * TAU / 8, d = i & 1 ? r * .22 : r; g.lineTo(Math.cos(q) * d, Math.sin(q) * d); } g.fill(); g.restore(); };
  const emblem = (g, x, y, r, c, a = 1) => {                // white sun, white moon: exactly as on the seals and the blocks
    g.save(); g.globalAlpha *= a; g.translate(x, y); g.fillStyle = g.strokeStyle = '#ffffff'; if (!c) { bossAEll(g, 0, 0, r * .42, r * .42); g.fill(); g.lineWidth = r * .2; for (let i = 0; i < 8; i++) { const q = i * TAU / 8; g.beginPath(); g.moveTo(Math.cos(q) * r * .62, Math.sin(q) * r * .62); g.lineTo(Math.cos(q) * r * .92, Math.sin(q) * r * .92); g.stroke(); } } else { g.beginPath(); g.arc(0, 0, r * .8, .75, TAU - .75); g.arc(r * .36, 0, r * .6, TAU - 1.05, 1.05, true); g.closePath(); g.fill(); } g.restore();
  };
  // ---------------------------------------------------------------- half a shell. Flat side at x = 0, bulging to +x. More facets with every phase
  const rim = ph => { const n = [6, 8, 11][ph - 1], o = [], q = []; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + Math.PI * i / (n - 1), k = i && i < n - 1 ? 1 + (i & 1 ? .07 * ph : -.03) : 1; o.push([Math.cos(a) * 20 * k, Math.sin(a) * 23 * (i && i < n - 1 ? 1 + (k - 1) * .5 : 1)]); q.push([7 + Math.cos(a) * 7.6, Math.sin(a) * 12]); } return [o, q]; };
  const CUT = [2.4, 15, -.6, 7, 2.6, -1, .2, -9, 3, -16];            // the broken inside edge, bottom to top
  for (let ph = 1; ph <= 3; ph++) for (const c of [0, 1]) for (const s of [0, 1]) bossAPart('D2Half' + c + s + ph, 46, 68, 9, 34, g => {
    const C = CO[c], [o, q] = rim(ph), path = () => poly(g, [...o.flat(), ...CUT]);
    if (s && ph > 1) for (let i = 1; i < o.length - 1; i += ph === 3 ? 2 : 3) cry(g, o[i][0] * .86, o[i][1] * .86, Math.atan2(o[i][1], o[i][0]) + Math.PI / 2, 6 + ph * 1.8, 2.6, C, 0);
    path(); if (s) bossAInk(g, bossALin(g, 0, -23, 12, 23, C[2], C[1], C[0]), ED, 3.2); else { g.strokeStyle = ED; g.lineWidth = 2.6; g.stroke(); g.fillStyle = rgba(C[2], .2); g.fill(); }
    g.save(); g.clip(); for (let i = 0; i < o.length - 1; i++) {
      const a = Math.atan2(o[i][1] + o[i + 1][1], o[i][0] + o[i + 1][0]), v = cl(.52 - Math.sin(a + .5) * .5 + (hash2(i, ph + c) - .5) * .34); poly(g, [...o[i], ...o[i + 1], ...q[i + 1], ...q[i]]); if (s) { g.fillStyle = v > .5 ? mix(C[2], C[3], (v - .5) * 1.3) : mix(C[0], C[2], v * 1.7); g.fill(); } else if (i % 3 === 1) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fill(); }
      g.strokeStyle = s ? 'rgba(255,255,255,.55)' : rgba(C[3], .75); g.lineWidth = s ? .8 : 1; g.beginPath(); g.moveTo(...o[i]); g.lineTo(...q[i]); g.lineTo(...q[i + 1]); g.stroke();
    }
    if (s) {
      poly(g, q.flat()); g.fillStyle = bossALin(g, 4, -12, 14, 12, C[2], C[1]); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = .8; g.stroke();
      poly(g, [0, 23, ...CUT, 0, -23, -4, -23, -4, 23]); g.strokeStyle = C[0]; g.lineWidth = 5; g.stroke(); bossALine(g, C[3], 1.3, 2.6, 21, 4.6, 14.4, 1.8, 7, 5, -1, 2.6, -9, 5.4, -15.6, 2, -22);      // agate along the break
      seam(g, 1.5, 20, -9, 14, -6.6, 15.4, -1, 21, 3); seam(g, 1.5, 4.6, 12, 9.6, 15.4, 9, 24); if (ph > 1) seam(g, 1.5, 5, -14, 9, -17, 13, -23); if (ph > 2) { seam(g, 1.8, 15.4, -1, 14, 8, 18, 15); for (const [x, y] of [[14, 8], [9.6, 15.4], [15, -5]]) { g.fillStyle = bossARad(g, x, y, 5, 'rgba(255,190,80,.95)', 'rgba(255,90,20,0)'); g.fillRect(x - 5, y - 5, 10, 10); } }
      emblem(g, 9, -1, 6.6, c);
    } else { g.fillStyle = 'rgba(255,255,255,.34)'; poly(g, [6, -23, 11, -23, 3, 23, -2, 23]); g.fill(); poly(g, [14, -23, 16, -23, 9, 23, 7, 23]); g.fill(); emblem(g, 9.6, -1, 6, c, .42); }
    g.restore(); path(); g.strokeStyle = s ? rgba(C[3], .5) : C[3]; g.lineWidth = s ? .7 : 1.3; g.stroke();
  });
  // teeth on the flat side, for the clap
  bossAPart('D2Teeth', 24, 52, 16, 26, g => { for (const [y, l] of [[-15, 9], [15, 9], [-7.4, 11.4], [8, 11], [.4, 13]]) cry(g, 3, y, -Math.PI / 2, l, 3.1, HOT, 1); });
  // ---------------------------------------------------------------- stone: head, brow, fists
  const stone = (g, p, r) => { bossABlob(g, p); bossAInk(g, bossALin(g, -6, -r, 8, r * .8, ST[0], ST[1], ST[2], ST[3]), ED, 3); };
  for (let ph = 1; ph <= 3; ph++) bossAPart('D2Head' + ph, 78, 72, 40, 58, g => {
    const H = HAIR[ph], q = [[-13, -9, -1.5, 11, 5], [9.6, -17, .5, 10, 5.4], [-9.6, -15, -.86, 19, 6.8], [4, -19, .04, 15, 6.6], [-3, -18, -.42, 25, 8]]; if (ph > 1) q.splice(2, 0, [-13, -13, -1.2, 19, 5.6], [13, -15, .9, 8, 4.4]); if (ph > 2) q.splice(4, 0, [2, -19, -.12, 27, 6.4]);
    for (const [x, y, a, l, w] of q) cry(g, x, y, a, l + ph * 1.6, w, H, 0);                                       // a cluster of fat prisms, brushed up and back: his quiff. He is proud of it
    stone(g, [-15, -3, -15, -15, -5, -21, 9, -21, 17, -15, 19, -4, 15, 4, 4, 6, -10, 4], 19); g.save(); g.clip(); bossARock(g, -17, -22, 20, 7, 50 + ph, 8, [ST[3], ST[2], ST[1], ST[0]]); g.fillStyle = 'rgba(255,255,255,.3)'; poly(g, [-10, -22, -4, -22, -12, 6, -17, 6]); g.fill(); g.restore();
    seam(g, 1.5, -15, -9, -10.6, -7, -11.6, -2, -7, 1.6, -8, 5); if (ph > 1) seam(g, 1.4, 12, -20, 10.6, -16.4, 6, -15.6); if (ph > 2) seam(g, 1.4, 18, -3.6, 14.6, -1.6, 15.4, 3);
    poly(g, [-4.6, -12.6, 16.4, -12.6, 18, -4.4, 13, -2.4, 0, -2.4, -5.4, -5]); bossAInk(g, '#170622', ED, 1.4);                                              // the slot his eyes look out of
    cry(g, 4, 4, Math.PI + .3, 7 + ph, 2.3, H, 0, 1.6); cry(g, 9, 4, Math.PI - .1, 9 + ph, 2.6, H, 0, 1.6); cry(g, 13.4, 3, Math.PI - .45, 6 + ph, 2, H, 0, 1.6); bossABlob(g, [14, -3.4, 18, -4.4, 20.4, -1.4, 18.4, 2, 14, 1.4]); bossAInk(g, bossALin(g, 17, -5, 20, 2, ST[0], ST[2]), ED, 1.7);      // goatee, nose
  });
  bossAPart('D2Brow', 32, 14, 14, 8, g => { poly(g, [-11, 1.6, -10, -3.4, 0, -4.4, 11.6, -3.4, 14.4, .6, 10, 2.8, -4, 3.2]); bossAInk(g, bossALin(g, 0, -4, 0, 3, ST[0], ST[1], ST[2]), ED, 2.2); bossALine(g, 'rgba(255,255,255,.7)', .8, -9, -2.6, 0, -3.4, 11, -2.6); });
  for (const n of [0, 1]) bossAPart('D2Fist' + n, 44, 48, 22, 23, g => {                    // knuckles down; 1 = with its teeth out
    if (n) for (const [x, a, l] of [[-9, Math.PI + .25, 8], [-3, Math.PI + .08, 10], [3, Math.PI - .06, 10], [9, Math.PI - .25, 8]]) cry(g, x, 9, a, l, 3, HOT, 1); poly(g, [-6, -12, -4, -17.6, 4, -17.6, 6.4, -12]); bossAInk(g, bossALin(g, 0, -18, 0, -11, '#fff6d8', '#ffb45a'), ED, 2.4);            // cut wrist: the light he is held up by
    stone(g, [-13, -5, -9, -13, 8, -13, 13, -5, 14.4, 6, 10, 13, -10, 13, -14.4, 6], 14); g.save(); g.clip(); bossARock(g, -15, -14, 15, 14, 70, 8, [ST[3], ST[2], ST[1], ST[0]]); g.fillStyle = 'rgba(24,8,50,.35)'; g.fillRect(-16, 9.4, 32, 6); g.restore();
    for (const x of [-6.4, .2, 6.8]) bossALine(g, ED, 1.7, x, 12, x - .3, 3.4); seam(g, 2, -11.6, -7.6, 0, -5.6, 11.4, -7.6); bossABlob(g, [-14, 0, -8, -2.6, 0, .4, 1.4, 5, -6, 6.6, -14, 5]); bossAInk(g, bossALin(g, 0, -2, 0, 6, ST[0], ST[1], ST[2]), ED, 1.8);
  });
  // ---------------------------------------------------------------- rolled up
  for (let ph = 1; ph <= 3; ph++) bossAPart('D2Gem' + ph, 60, 60, 30, 30, g => {
    const n = 7 + ph * 2; for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; bossAThorn(g, Math.cos(a) * 13, Math.sin(a) * 13, a + Math.PI / 2, 10.4 + ph, 4.2, '#ffe6a8', '#ff3a1e'); } const m = 12, o = []; for (let i = 0; i < m; i++) { const a = i / m * TAU + .13; o.push([Math.cos(a) * 15.4, Math.sin(a) * 15.4]); } poly(g, o.flat()); bossAInk(g, ED, ED, 3); g.save(); g.clip();
    for (let i = 0; i < m; i++) { const p = o[i], q = o[(i + 1) % m], C = CO[(p[0] + q[0]) > 0 ? 1 : 0], v = hash2(i, 9); poly(g, [...p, ...q, q[0] * .56, q[1] * .56, p[0] * .56, p[1] * .56]); g.fillStyle = v > .5 ? mix(C[2], C[3], v - .4) : mix(C[1], C[2], v * 2); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .8; g.stroke(); poly(g, [0, 0, p[0] * .57, p[1] * .57, q[0] * .57, q[1] * .57]); g.fillStyle = mix(C[1], C[2], .35 + v * .3); g.fill(); }
    seam(g, 2, 0, -16, 1.8, -9, -1.6, -3, 1.8, 4, -1.4, 10, .4, 16); emblem(g, -7.6, 0, 4.6, 0); emblem(g, 8, 0, 4.6, 1); g.restore();
  });
  // ---------------------------------------------------------------- the heart of the matter
  bossAPart('D2Core', 22, 46, 11, 23, g => { poly(g, [0, -20, 5.6, -11, 7, 0, 5.6, 11, 0, 20, -5.6, 11, -7, 0, -5.6, -11]); bossAInk(g, bossARad(g, 0, 0, 20, '#ffffff', '#fff0b0', '#ffb040', '#e0561c'), ED, 2); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .8; for (const p of [[0, -20, -2, 0, 0, 20], [-7, 0, 7, 0]]) { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); } });
  bossAPart('D2Heart', 40, 40, 20, 20, g => {
    const o = [0, 14, -8.4, 7.4, -13, -1, -11.6, -8.4, -6, -11.8, 0, -8.6, 6, -11.8, 11.6, -8.4, 13, -1, 8.4, 7.4]; poly(g, o); bossAInk(g, bossARad(g, -3, -4, 19, '#fff8d8', '#ffd668', '#ff9c34', '#d64a1c'), '#4a120c', 3); g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = .8;
    for (let i = 0; i < o.length; i += 2) { g.beginPath(); g.moveTo(o[i], o[i + 1]); g.lineTo(o[i] * .5, o[i + 1] * .5 + 1); g.stroke(); } g.fillStyle = 'rgba(214,60,20,.25)'; poly(g, [0, 14, 8.4, 7.4, 13, -1, 6.6, .6, 4.4, 5, 0, 8]); g.fill(); g.fillStyle = 'rgba(255,255,255,.65)'; poly(g, [-10.6, -7, -6, -10.4, -3.4, -8.6, -9.4, -3.6]); g.fill(); g.fillStyle = 'rgba(255,90,110,.55)'; for (const x of [-7.6, 7.6]) { bossAEll(g, x, 3, 2.7, 1.7); g.fill(); } g.restore();
  });
  for (const c of [0, 1]) {
    bossAPart('D2Shard' + c, 14, 20, 7, 10, g => { poly(g, [0, -7.6, 4.4, -1.6, 1.8, 7.4, -3.4, 4, -4, -3]); bossAInk(g, bossALin(g, -3, -7, 3, 7, CO[c][3], CO[c][2], CO[c][1]), ED, 2); g.fillStyle = 'rgba(255,255,255,.6)'; poly(g, [0, -6.8, -1, 0, -3.4, 2.6, -3.4, -2.8]); g.fill(); });
    bossAPart('D2Cho' + c, 60, 40, 30, 36, g => { for (const [x, a, l, w] of [[-18, -.3, 17, 3.6], [18, .3, 17, 3.6], [-9.6, -.12, 22, 4.2], [10, .13, 21, 4.2], [0, 0, 26, 4.8]]) cry(g, x, 1, a, l, w, CO[c], 1); });
bossAPart('D2Tile' + c, 56, 32, 28, 26, g => { g.fillStyle = bossALin(g, 0, 0, 0, -24, CO[c][2], rgba(CO[c][2], .55), rgba(CO[c][2], 0)); g.fillRect(-23, -24, 46, 24); poly(g, [-23.4, 0, -21, -3.6, 21, -3.6, 23.4, 0, 21, 3.4, -21, 3.4]); bossAInk(g, bossALin(g, 0, -3.6, 0, 3, '#ffffff', CO[c][3], CO[c][2]), ED, 2.2); g.save(); g.translate(0, -11.4); bossAEll(g, 0, 0, 7.6, 7.6); bossAInk(g, CO[c][1], ED, 1.6); emblem(g, 0, 0, 6, c); g.restore(); });
  }
  bossAPart('D2Mark', 52, 18, 26, 9, g => { bossAEll(g, 0, 0, 21, 5.4); g.fillStyle = 'rgba(255,60,30,.5)'; g.fill(); g.strokeStyle = ED; g.lineWidth = 4; g.setLineDash([7, 4.6]); g.stroke(); g.strokeStyle = '#ffd890'; g.lineWidth = 2; g.stroke(); g.setLineDash([]); });

  // ---------------------------------------------------------------- live: faces
  // m: 0 vain, half-lidded · 1 cross · 2 dizzy · 3 frightened · 4 happy, closed · 5 asleep · 6 proud (eyes shut, brow up)
  function face(g, m, t, lx, ly) {
    const wide = m === 3, r = wide ? 4 : 3.5; for (const [x, k] of [[2.6, 1.06], [11.8, .94]]) {
      const R = r * k, y = -7.4; if (m > 3) { g.beginPath(); if (m === 5) g.arc(x, y - 1.4, R * .8, .3, Math.PI - .3); else g.arc(x, y + 1.6, R * .8, Math.PI + .3, -.3); g.strokeStyle = '#a8fbff'; g.lineWidth = 1.7; g.stroke(); continue; }
      bossAEll(g, x, y, R, R * (wide ? 1.15 : 1)); g.fillStyle = m === 1 ? '#ffe2c8' : '#e2feff'; g.fill(); if (m === 2) { g.strokeStyle = '#7a3a9a'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i * .8 + t * 7, q = i * R * .066; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); continue; }
      const px = x + lx * R * .42, py = y + ly * R * .36 + (m === 0 ? .7 : 0), q = wide ? .34 : .56; g.fillStyle = m === 1 ? '#ff4a26' : '#2ab8d8'; bossAEll(g, px, py, R * q, R * q * 1.1); g.fill(); g.fillStyle = '#12041c'; bossAEll(g, px, py, R * q * .58, R * q * .7); g.fill(); g.fillStyle = '#fff'; bossAEll(g, px - R * .2, py - R * .26, R * .17, R * .17); g.fill();
      if (m === 0) { g.fillStyle = ST[1]; g.beginPath(); g.ellipse(x, y, R + .5, R + .5, 0, Math.PI - .12, TAU + .12); g.closePath(); g.fill(); bossALine(g, ED, 1.5, x - R - .4, y + .3, x + R + .4, y - .1); }
    }
    glow(g, 7, -7, 15, m === 1 ? '#ff5a3a' : '#8dfcff', m === 1 ? .6 : .3); const u = m === 3 ? -4.6 : m === 0 ? -1.6 : m === 1 ? 1.6 : m === 2 ? -2.6 : m === 6 ? -3.6 : m === 4 ? -3 : 0; bossAPut(g, 'D2Brow', 6.4, -13 + u, m === 1 ? .17 : m === 3 ? -.16 : m === 0 ? -.1 : m === 2 ? .1 : 0);
  }
  function heart(g, x, y, t, k, lx, ly, fl, s = 1) {          // small, warm and scared stiff
    const q = Math.sin(t * 46) * .7 * k, b = 1 + Math.sin(t * 9) * .05; bossAPut(g, 'halo', x, y, 0, s * (.8 + .14 * Math.sin(t * 9))); g.save(); g.translate(x + q, y); g.scale(s * (2 - b), s * b); bossAPut(g, 'D2Heart', 0, 0, 0, 1, 1, fl);
    for (const X of [-4.5, 4.5]) { bossAEll(g, X, -2.4, 3.7, 4.2); g.strokeStyle = '#4a120c'; g.lineWidth = 1.7; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.fillStyle = '#3a0c14'; bossAEll(g, X + lx * 1.5, -2.2 + ly * 1.7, 1.5, 1.8); g.fill(); g.fillStyle = '#fff'; bossAEll(g, X + lx * 1.5 - .6, -3 + ly * 1.7, .55, .55); g.fill(); }
    for (const [X, r] of [[-4.7, -.36], [4.7, .36]]) { g.save(); g.translate(X, -8.2); g.rotate(r); bossALine(g, '#7a1c10', 1.5, -2.4, 0, 2.4, 0); g.restore(); } g.strokeStyle = '#7a1c10'; g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(-2.8 + i * .7, 4.6 + Math.sin(i * 1.7 + t * 24) * .6); g.stroke();
    for (const s2 of [-1, 1]) { bossAEll(g, s2 * 6.6, 7.6 + q * .4, 2.7, 2.3, s2 * .5); bossAInk(g, '#ffcf62', '#4a120c', 1.6); } g.restore();
  }
  // ---------------------------------------------------------------- live: poses. half shells x,y,rot (mirrored left/right) · head x,y,rot (x along dir) · fists x,y,rot (mirrored)
  const PO = {
    stand: [2.6, -21, 0, 1, -36, 0, 41, -16, 0], tuck: [.6, -19, 0, 2, -27, .1, 20, -13, .5], open: [15, -13, .8, -31, -14, -.55, 50, -10, .7], heap: [6, -15, 1.12, 4, -25, .16, 42, -11, 1.2], up: [3.4, -21, 0, 0, -37, -.06, 37, -55, 3.14], apart: [10, -22, .1, 0, -41, 0, 40, -14, .4], calm: [.8, -21, 0, 2, -36, .16, 29, -10, -.35],
  }, POK = Object.keys(PO);
  const M = { W: null, st: -9, ts: -9, t: 0, a: 0, ph: 0, tp: -9, p: PO.stand.slice(), q: PO.stand.slice(), n: PO.stand.slice() }; void POK;
  DRAW.bossGeodon2 = (g, e, W, x, y, t) => {
    bossAWarm('D2 gd em ha ra'); const A = arenaOf(W); if (!A) return;
    const P = W.P, dy = e.dying ? 1 : 0, nap = W.arena === 0 && !dy, st = dy ? 99 : nap ? -1 : e.st | 0, raw = e.tm || 0, tm = Math.max(0, raw), gy = A.y1 - 48, w = e.w || 44, h = e.h || 46, cx = x + w / 2 + bossAQuake(e) * (dy && e.dT > 1.3 ? .3 : .7), fy = y + h, fl = bossAFl(e), ph0 = e.ph || 1, ph = st === 21 && tm < .4 ? Math.max(1, ph0 - 1) : ph0, sol = (W.phase | 0) & 1, d = e.dir < 0 ? -1 : 1, fr = e.fr === undefined ? sol : e.fr | 0, gd = e.gd || 0, lx = cl((P.x + 5 - cx) / 60, -1, 1) * d, ly = cl((P.y - y - 4) / 60, -1, 1);
    const real = g !== NOG; if (real && M.W !== W) { M.W = W; M.st = st; M.ts = -9; M.t = t - 1; M.ph = sol; M.tp = -9; } if (real && M.st !== st) { M.st = st; M.ts = t; for (let i = 0; i < 9; i++) M.p[i] = M.n[i]; } if (real && M.ph !== sol) { M.ph = sol; M.tp = t; }
    const dt = cl(t - M.t, 0, .1), jump = t - M.t > .3 || t < M.t; if (real) M.t = t; const a0 = bossAFade(e), pop = cl(1 - (t - M.tp) / .3);
    // ---- which half is where: they circle his heart; the front one goes first. Busy hands = he strains, then heaves himself round at the very end
    const glass = gd > .06 && (st === 0 || st > 5 && st < 10), front = gd > 0 ? (e.bs || d) : d, tgt = (fr ? -front : front) > 0 ? 0 : Math.PI; let a = M.a; if (gd > 0 && e.tt) { const p = cl(gd / e.tt); a = tgt + (p < .8 ? Math.abs(Math.sin(gd * 7)) * .3 * ez(p * 3) + Math.sin(t * 60) * .03 : lerp(.1, Math.PI, ez((p - .8) / .2))); if (real) M.a = a; } else { let q = ((tgt - a) % TAU + TAU) % TAU; if (q > TAU - .02) q = 0; a = jump ? tgt : a + Math.min(q, dt * 24); if (real) M.a = a % TAU; }
    // ---- pose
    let po = PO.stand, bob = Math.sin(t * 2.3) * 1.2, sh = 0, em = 0, hr = 0, fL = 0, fR = 0, core = 1, k = ez((t - M.ts) / .26), glowK = .5;
    if (st === -1) { po = PO.heap; em = 5; bob = Math.sin(t * 1.4) * .7; core = .35; glowK = .15; }
    else if (st === 0) { em = gd > 0 ? 3 : 0; hr = Math.sin(t * 1.5) * .06 - (gd > 0 ? 0 : .06); }
    else if (st === 1) { em = 6; const s = Math.sin(cl((tm - .06) / .16) * 3.14); po = PO.stand; fL = fR = -14 * ez(tm / .12) + 6 * s; hr = -.12; sh = Math.sin(t * 70) * .8 * cl(1 - tm); glowK = 1; }
    else if (st === 2) { po = PO.tuck; em = 1; sh = Math.sin(t * 60) * .8; }
    else if (st === 4) { po = PO.open; em = 2; bob = 0; hr = Math.sin(t * 3) * .1; k = back(tm / .22); }
    else if (st === 5) { em = raw < 0 ? 1 : 6; if (raw < 0) { const u = 1 + raw / .7; po = PO.heap; k = 1; sh = Math.sin(t * 60) * 1.8 * cl(u); bob = -6 * u * u; core = .35 + .65 * u; glowK = u; em = u > .4 ? 1 : 5; } else k = back(tm / .5); if (raw >= 0 && tm > .5) hr = -.08; }
    else if (st === 6) { em = (e.n | 0) > 1 ? 3 : gd > 0 ? 3 : 1; hr = (e.n | 0) > 1 ? Math.sin(t * 5) * .16 : .06; }
    else if (st === 8) { po = PO.up; em = 1; sh = Math.sin(t * 60) * .5; hr = -.14; glowK = 1; }
    else if (st === 9) { po = PO.up; em = gd > 0 ? 3 : 1; const b = (tm - .85) / .95, q = b - Math.floor(b); hr = -.1 + Math.sin(q * 6.28) * .08; fL = fR = -9 * Math.pow(q, 5) * (tm < .85 + (e.n || 2) * .95 - .9 ? 1 : 0); glowK = .6 + .4 * q; }
    else if (st === 10) { po = PO.apart; em = 3; sh = Math.sin(t * 64) * (1 + tm * 2.4); glowK = 1; }
    else if (st === 21) { const r = tm < .4 ? 0 : 1; po = r ? PO.up : PO.tuck; em = r ? 1 : 3; sh = Math.sin(t * 60) * (r ? 1.4 * cl(1.3 - tm) : 1.6); hr = r ? -.3 * (1 - ez((tm - .95) / .3)) : .3; glowK = 1; }
    else if (st === 99) { po = PO.calm; em = e.dT < .5 ? 3 : 4; k = ez(e.dT / .9); bob = 3 * k; hr = .06 + Math.sin(t * 2) * .03; glowK = 1; }
    const n = M.n; for (let i = 0; i < 9; i++) n[i] = lerp(M.p[i], po[i], k); const mid = fy + n[1] + bob;
    light(cx, mid, 92, '#ffd8c0', .62 + glowK * .15); if (st !== 11) bossAShadow(g, cx, gy, 30 * (1 - cl((gy - fy) / 130, 0, .7)), .4); g.globalAlpha = a0;

    // ================================================================ the rolling gem
    if ((st === 2 || st === 3) && w < 40) {
      const by = y + 15, s = st === 2 ? .9 + .1 * ez((tm - .25) / .12) : 1, v = e.vx || 0, X = cx + (st === 2 ? Math.sin(t * 80) * 1.1 * cl((tm - .25) * 2) : 0);
      if (st === 3) { for (let i = 4; i > 0; i--) { g.globalAlpha = .13 * (5 - i); bossAPut(g, 'D2Gem' + ph, cx - v * .045 * i, by, (e.rot || 0) - v * .003 * i); } g.globalAlpha = 1; for (let i = 0; i < 6; i++) { const q = (t * 4 + i * .37) % 1; bossALine(g, `rgba(255,236,250,${(.55 * (1 - q)).toFixed(2)})`, 1.4, cx - sgn(v) * (18 + q * 20), by - 12 + i * 4.8, cx - sgn(v) * (32 + q * 40), by - 12 + i * 4.8); } }
      glow(g, X, by, 34, '#ff5a3a', st === 2 ? .3 + .5 * cl(tm) : .5); bossAPut(g, 'D2Gem' + ph, X, by, e.rot || 0, s, s, fl); g.save(); g.translate(X, by); g.scale(d, 1); g.beginPath(); g.ellipse(3, -1, 9, 4.8, 0, 0, TAU); bossAInk(g, '#170622', ED, 2.4); for (const [ex, r] of [[-1, 2.7], [7, 2.5]]) { bossAEll(g, ex, -.6, r, r); g.fillStyle = '#ffe2c8'; g.fill(); g.fillStyle = '#e02c1a'; bossAEll(g, ex + .8, -.4, r * .5, r * .55); g.fill(); } bossAPut(g, 'D2Brow', 2.4, -4.6, .16, .78, .8); g.restore();      // his glare does not spin
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.4; g.beginPath(); g.arc(X, by, 13.4, -2.6, -1.3); g.stroke(); for (let i = 0; i < 8; i++) { const q = (t * (st === 2 ? 3 : 4) + i / 8) % 1, o = st === 2 ? (i & 1 ? 1 : -1) : -sgn(v); g.globalAlpha = 1 - q; g.fillStyle = i % 3 ? CO[i & 1][2] : '#fff2c0'; g.fillRect(cx + o * (9 + q * 36), gy - 2 - Math.sin(q * 3.1) * (5 + hash2(i, 2) * 15), 2, 2); } g.globalAlpha = 1; return;
    }
    // ================================================================ nothing left but the heart
    if (st === 11) {
      const c = y + 13, v = 1 - ez((tm - .62) / .22), end = e.du && tm > e.du ? 1 : 0; bossAShadow(g, cx, gy, 12, .3); glow(g, cx, c, 52, '#ffb040', .35 + .35 * (1 - v)); heart(g, cx, c, t, 1, cl((P.x + 5 - cx) / 40, -1, 1), cl((P.y - c) / 40, -1, 1), fl, .96);
      const hy = c - 13 - v * 3 + Math.sin(t * 3) * .8; g.save(); g.translate(cx + 1, hy); g.rotate(-.18 + Math.sin(t * 5) * .06); for (let i = 0; i < 5; i++) cry(g, -6 + i * 3, 0, (i - 2) * .3, 8 + (2 - Math.abs(i - 2)) * 3, 2.2, HAIR[ph], 0, 1.4); g.restore();     // he kept the hair
      if (v > .01) for (let i = 0; i < 14; i++) { const q = i / 14 * TAU + t * 3.4, r = 17 + Math.sin(i * 2.3) * 2.4 + (1 - v) * 40; g.save(); g.globalAlpha = Math.min(1, v * 1.6); bossAPut(g, 'D2Shard' + (i & 1), cx + Math.cos(q) * r, c + Math.sin(q) * r * .94, q + 1.57, 1 + (i % 3) * .16); g.restore(); }
      else if (!end) { const q = (t * 1.3) % 1; g.globalAlpha = .7 * (1 - q); g.strokeStyle = '#fff0b0'; g.lineWidth = 1.6; bossAEll(g, cx, c, 15 + q * 20, 15 + q * 20); g.stroke(); g.globalAlpha = 1; light(cx, c, 80, '#ff9a2c', .9); for (let i = 0; i < 3; i++) { const u = (t * 1.4 + i / 3) % 1, s = i & 1 ? 1 : -1; g.globalAlpha = 1 - u; g.fillStyle = '#bff4ff'; bossAEll(g, cx + s * (12 + u * 9), c - 8 - u * 7 + u * u * 16, 1.3, 1.9); g.fill(); } g.globalAlpha = 1; } return;
    }
    // ================================================================ the figure
    const open = st === 4 ? ez((tm - .06) / .16) * (1 - ez((tm - (3.12 - ph * .2)) / .14)) : 0, away = [0, 0]; for (const o of W.ents) if (o.t === 'gemFist' && !o.dead) away[o.k & 1] = 1;
    const X0 = cx + sh, two = dy ? 1 : 0, half = c => { const A1 = a + (c ? Math.PI : 0), s = Math.cos(A1), S = s < 0 ? -1 : 1, on = two || c === sol, X = X0 + s * n[0], f = on && pop ? pop : 0; g.save(); if (!on && !dy) g.globalAlpha = a0 * .92; bossAPut(g, 'D2Half' + c + (on ? 1 : 0) + ph, X, fy + n[1] + bob, S * n[2], (Math.abs(s) < .16 ? .16 * S : s) * 1.12 * (1 + f * .14), .94 * (1 + f * .14), Math.max(fl, f * .8)); g.restore(); };
    const fist = k => { if (away[k]) return; const s = k ? 1 : -1, l = (t * 1.9 + k * 2.4), go = st === 6 && (e.n | 0) % 2 === k && (e.n | 0) < (ph0 === 3 ? 3 : 2), q = go ? cl((tm - (.35 + (e.n | 0) * (1.12 - ph0 * .08)) + .35) / .35) : 0, X = X0 + s * (n[6] + (k ? fR : fL)) + (go ? Math.sin(t * 70) * q * 1.2 : 0), Y = fy + n[7] + bob * 1.4 + (st === 4 || nap ? 0 : Math.sin(l) * 2.2) - q * 9; if (st !== 4 && !nap && !dy) { g.globalAlpha = a0 * .5; for (let i = 0; i < 3; i++) { const u = (t * 1.5 + i / 3) % 1; g.fillStyle = '#ffd890'; g.fillRect(lerp(X, X0 + s * 16, u), lerp(Y - 10, mid - 6, u) - Math.sin(u * 3.14) * 5, 1.5, 1.5); } g.globalAlpha = a0; } if (q) glow(g, X, Y, 26, '#ff6a3a', .6 * q); bossAPut(g, 'D2Fist' + (q > .5 ? 1 : 0), X, Y, s * n[8], .84 * s, .84, fl); };
    if (nap || st === 4 || st === 5) { fist(0); fist(1); }
    if (dy) { bossADieFx(g, e, cx, mid, '#ff8af0', t); g.globalAlpha = a0; } glow(g, X0, mid, 40, '#ffa040', glowK * .7); const bk = Math.sin(a) > 0 ? 1 : 0; half(bk);
    if (core > 0 && !open) { const p = 1 + Math.sin(t * (4 + ph * 2)) * .06; g.globalAlpha = a0 * (.4 + .6 * core); bossAPut(g, 'D2Core', X0, mid, 0, p * (st === 10 ? 1.3 : 1), .94, fl); g.globalAlpha = a0; }
    if (open) { heart(g, X0, fy - 13 - open * 3, t, 1, cl((P.x + 5 - cx) / 40, -1, 1), cl((P.y - y - 10) / 40, -1, 1), fl, .8 + open * .2); }
    half(1 - bk);
    if (dy && e.dT > .55) seam(g, 2.2, X0, mid - 18, X0 + 2, mid - 9, X0 - 2, mid, X0 + 2, mid + 8, X0, mid + 17);
    // ---- head
    g.save(); g.translate(X0 + d * n[3], fy + n[4] + bob * 1.3); g.scale(d, 1); g.rotate(n[5] + hr); bossAPut(g, 'D2Head' + ph, 0, 0, 0, .86, .86, fl); if (fl < .9) { g.scale(.86, .86); face(g, em, t, lx, ly); if (em === 1 && (st === 21 || st === 5) || em === 3) { bossAEll(g, 8.6, 1.4, st === 21 ? 5.4 : 2.6, st === 21 ? 3.6 : 1.8 + Math.sin(t * 20) * .4); bossAInk(g, '#3a0a24', ED, 1.4); } if (em === 4 || em === 6) { g.strokeStyle = ED; g.lineWidth = 1.5; g.beginPath(); g.arc(9, -.6, 3.6, .4, 2.6); g.stroke(); } } g.restore();
    if (!(nap || st === 4 || st === 5)) { fist(0); fist(1); }
    // ---- hit me here, now
    if (glass && !dy) { const s = e.bs || d, k2 = cl(gd / .15) * cl((e.tt - gd) / .12), X = X0 + s * 13, q = (t * 1.6) % 1; bossAEmber(g, X, mid - 1, k2, t); g.save(); g.globalAlpha = k2; g.strokeStyle = '#ffe690'; g.lineWidth = 2.2; for (const o of [0, .5]) { const u = (q + o) % 1; g.globalAlpha = k2 * (1 - u); g.beginPath(); g.arc(X0, mid, 24 + u * 15, s > 0 ? -.95 : Math.PI - .95, s > 0 ? .95 : Math.PI + .95); g.stroke(); } g.restore(); for (let i = 0; i < 3; i++) { const u = (t * 1.5 + i / 3) % 1; g.globalAlpha = k2 * (1 - u); g.fillStyle = '#bff4ff'; bossAEll(g, X0 + d * n[3] - d * (14 + u * 10), fy + n[4] - 16 - u * 9 + u * u * 20, 1.4, 2.1); g.fill(); } g.globalAlpha = a0; }
    if (open) { bossAEmber(g, X0, fy - 41 - open * 4, open, t); bossAStars(g, X0 - d * 34, fy - 52, 13, t, open); }
    // ---- round about him
    if (st === 4 && tm < .55 || st === 5 && raw >= 0 && tm < .55 || st === 5 && raw < 0) { const u = st === 4 ? tm / .55 : raw < 0 ? 1 + raw / .7 : 1 - tm / .55; for (let i = 0; i < 12; i++) { const q = i / 12 * TAU + (st === 4 ? 0 : t * 2), r = 12 + ez(u) * (30 + hash2(i, 3) * 34), Y = Math.min(gy - 3, mid + Math.sin(q) * r * .8 + (st === 4 ? u * u * 26 : 0)); g.globalAlpha = st === 4 ? 1 - u * u : cl(raw < 0 ? u * 1.4 : u * 3); bossAPut(g, 'D2Shard' + (i & 1), X0 + Math.cos(q) * r, Y, q * 2 + t * 5, .7 + (i % 3) * .25); } g.globalAlpha = a0; if (st === 5 && tm > 0) glow(g, X0, mid, 46, '#ffd0f0', .6 * (1 - u)); }
    if (st === 1 || st === 8 || st === 9 || pop > 0 && st !== 4 && st !== 3) { const c = st === 1 ? 0 : sol, C = CO[c], beat = st === 9 ? (((tm - .85) / .95) % 1 + 1) % 1 : st === 1 ? cl(tm / .75) : st === 8 ? tm / .55 : 1 - pop; for (let i = 0; i < 3; i++) { const q = beat * 1.3 - i * .16; if (q <= 0 || q >= 1) continue; g.globalAlpha = (1 - q) * .8; g.strokeStyle = i & 1 ? '#fff4fa' : C[2]; g.lineWidth = 3.4 * (1 - q) + .5; bossAEll(g, X0, mid, 18 + q * 84, 18 + q * 74); g.stroke(); } g.globalAlpha = a0; if (st === 1) emblem(g, X0, mid - 58 - beat * 6, 9, 0, Math.sin(beat * 3.14)); }
    if (st === 21) { if (tm < .4) { const u = tm / .4; glow(g, X0, mid, 34 + u * 20, '#ffffff', .8 * u); for (let i = 0; i < 9; i++) { const q = i * 2.4, r = (1 - (u * 1.4 + i * .1) % 1) * 56; star(g, X0 + Math.cos(q) * r, mid + Math.sin(q) * r, 3, .8, HAIR[ph0][2]); } } else { const r = cl((tm - .4) / .7); for (let i = 0; i < 3; i++) { const q = cl(r * 1.4 - i * .16); g.globalAlpha = (1 - q) * .85; g.strokeStyle = i & 1 ? '#fff' : HAIR[ph][2]; g.lineWidth = 5 * (1 - q) + .5; bossAEll(g, X0, mid - 6, 14 + q * 92, 12 + q * 78); g.stroke(); } g.globalAlpha = a0; glow(g, X0, mid, 60, HAIR[ph][2], .8 * (1 - r)); } }
    if (ph === 3 && !dy && !nap && st !== 4) for (let i = 0; i < 3; i++) { const q = t * 1.7 + i * TAU / 3; bossAPut(g, 'D2Shard' + (i & 1), X0 + Math.cos(q) * 30, mid - 4 + Math.sin(q) * 9 - 14 * Math.sin(i + t), q, .8); }
    if (st === 0 && !gd) { const u = (t * .5 % 1) * 3.2; if (u < 1) star(g, X0 + front * 14, mid - 11, 8 * Math.sin(u * 3.14), 1); }       // ting!
    if (nap) bossAZzz(g, X0 + d * 16, fy - 44, t, '#ffe0f4'); g.globalAlpha = 1;
  };

  // ---------------------------------------------------------------- his private things
  DRAW.gemFist = (g, e, W, x, y, t) => {
    const cx = x + 13, cy = y + 13, st = e.st | 0, s = e.k ? 1 : -1, tm = e.tm || 0, k = st === 0 ? cl(tm / .8) : 1; light(cx, cy, 46, '#ffc0a0', .6);
    if (st < 3) { const f = Math.min(e.gy === undefined ? y + 90 : e.gy, groundY(W, cx, y + 20)); g.globalAlpha = (st ? 1 : .4 + .45 * k) * (st === 1 ? .75 + .25 * Math.sin(t * 50) : 1); bossAPut(g, 'D2Mark', cx, f - 1, 0, 1.35 - k * .45, 1.1); g.globalAlpha *= .8; bossAShadow(g, cx, f, 8 + k * 9, .7); if (st === 1) { g.globalAlpha = .26 + .1 * Math.sin(t * 50); g.fillStyle = '#ff5a34'; g.fillRect(cx - 13, y + 24, 26, Math.max(0, f - y - 24)); } g.globalAlpha = 1; light(cx, f - 3, 34, '#ff7a4a', .5 * k); }
    if (st === 2) for (let i = 0; i < 4; i++) bossALine(g, 'rgba(255,240,250,.6)', 1.4, cx - 11 + i * 7.4, y - 6 - (i & 1) * 8, cx - 11 + i * 7.4, y - 24 - (i & 1) * 12); if (st === 4) for (let i = 1; i < 5; i++) { g.globalAlpha = .7 - i * .14; star(g, cx - (e.vx || 0) * .02 * i + Math.sin(t * 9 + i) * 4, cy + i * 5, 4, 1, '#ffe6a0'); } g.globalAlpha = 1;
    const jx = st === 1 ? Math.sin(t * 90) * 1.5 : 0, q = cl(tm / .16), sy = st === 2 ? 1.12 : st === 3 ? .74 + .26 * back(q) : 1, sx = st === 2 ? .92 : st === 3 ? 1.24 - .24 * back(q) : 1; if (st === 1 || st === 2) glow(g, cx, cy, 30, '#ff5a2a', .65); else if (e.wv) glow(g, cx, cy, 26, '#ff8a4a', .35 + .2 * Math.sin(t * 20)); if (e.wv && st < 3) { g.globalAlpha = .8; g.strokeStyle = '#ffb060'; g.lineWidth = 1.4; const u = (t * 2) % 1; bossAEll(g, cx, cy, 12 + u * 12, 12 + u * 12); g.globalAlpha = .8 * (1 - u); g.stroke(); g.globalAlpha = 1; }
    bossAPut(g, 'D2Fist' + (st > 0 && st < 3 ? 1 : 0), cx + jx, st === 3 ? y + 26 - 13 * sy : cy + (st === 1 ? -3 * Math.sin(cl(tm / .4) * 3.14) : Math.sin(t * 5) * (st ? 0 : 1)), st === 4 ? s * t * 9 : st === 0 ? s * -.12 * Math.sin(t * 4) : 0, s * sx, sy);
    if (st === 3) for (let i = 0; i < 6; i++) { const u = cl(tm / .5), o = i & 1 ? 1 : -1; g.globalAlpha = .75 * (1 - u); g.fillStyle = '#f0d0e6'; bossAEll(g, cx + o * (12 + u * (14 + i * 4)), y + 25 - u * (4 + i * 2), 3 + u * 4, 2.4 + u * 3); g.fill(); } g.globalAlpha = 1;
  };
  DRAW.gemChord = (g, e, W, x, y, t) => {
    const warn = e.warn || .85, tm = e.tm || 0, k = cl((tm - (warn - .95)) / .95), c = e.c ? 1 : 0, gy = y + 22, w = e.w || 480; if (k <= 0) return; const up = e.st ? e.st === 1 ? ez((tm - warn) / .05) * (1 + .14 * Math.sin(cl((tm - warn) / .16) * 3.14)) : 1 - ez((tm - warn - .42) / .2) : 0;
    g.save(); g.beginPath(); g.rect(x - 4, gy - 50, w + 8, 53); g.clip(); for (let i = c; i * 48 < w; i += 2) {
      const X = x + i * 48 + 24; if (X < V.x - 40 || X > V.x + V.w + 40) continue; if (!e.st) { g.globalAlpha = (.5 + .5 * k) * (k > .7 ? .78 + .22 * Math.sin(t * 44) : 1); bossAPut(g, 'D2Tile' + c, X, gy, 0, 1, .6 + .7 * k); g.globalAlpha = 1; bossAPut(g, 'D2Cho' + c, X + Math.sin(t * 70 + i) * .7 * k, gy + 26 - 9 * k, 0, .94, 1); }      // the tips already show
      else { g.globalAlpha = .7 * up; bossAPut(g, 'D2Tile' + c, X, gy, 0, 1, 1.3); g.globalAlpha = 1; bossAPut(g, 'D2Cho' + c, X, gy + 1 + (1 - up) * 27, 0, .94, .94); } light(X, gy - 8, 40, CO[c][2], .35 + .4 * Math.max(k * .7, up));
    } g.restore(); g.globalAlpha = 1;
  };
  DRAW.gemHalf = (g, e, W, x, y, t) => {
    const cx = x + 12, cy = y + 17, c = e.c ? 1 : 0, on = e.sol === undefined ? c === ((W.phase | 0) & 1) : !!e.sol, s = e.sd < 0 ? -1 : 1, st = e.st | 0, tm = e.tm || 0, b = bossOf(W), ph = b && b.ph || 1, C = CO[c], sp = st === 0 ? 1 - ez(tm / .8) : 0, jx = st === 1 ? Math.sin(t * 90) * (on ? 1.5 : .7) : 0, X = cx - s * 5 + jx, r = st === 0 ? s * sp * 9 : st === 2 ? -s * .07 : 0, key = 'D2Half' + c + (on ? 1 : 0) + ph; light(cx, cy, 60, C[2], .7);
    if (st === 2) for (let i = 3; i > 0; i--) { g.globalAlpha = (on ? .16 : .08) * (4 - i); bossAPut(g, key, X - (e.vx || 0) * .04 * i, cy, r, s * .94, .78); } g.globalAlpha = on ? 1 : .72;
    if (on) { glow(g, cx, cy, 40, C[2], .4 + (st === 1 ? .3 * Math.sin(t * 40) : 0)); if (st) { const q = st === 1 ? ez(tm / .3) : 1; bossAPut(g, 'D2Teeth', X - s * 1 + (1 - q) * s * 12, cy, r, s * q || .01, .84); } } bossAPut(g, key, X, cy, r, s * .94, .78); g.globalAlpha = 1;
    if (st === 1) { for (let i = 0; i < 3; i++) { const q = (t * 2 + i / 3) % 1; g.globalAlpha = (1 - q) * (on ? .8 : .3); g.strokeStyle = on ? '#ff8a5a' : C[3]; g.lineWidth = 1.8; g.beginPath(); g.arc(cx, cy, 16 + q * 20, s > 0 ? Math.PI - .8 : -.8, s > 0 ? Math.PI + .8 : .8); g.stroke(); } g.globalAlpha = 1; } if (st === 2 && on) for (let i = 0; i < 5; i++) { const q = (t * 4 + i / 5) % 1; g.globalAlpha = 1 - q; g.fillStyle = i & 1 ? '#fff' : C[2]; g.fillRect(cx + s * (12 + q * 34), y + 30 - q * 14 * hash2(i, 4), 2.2, 2.2); } g.globalAlpha = 1;
  };
}
