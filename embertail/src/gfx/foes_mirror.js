// ============================================================================
// gfx/foes_mirror.js : the household of the Prism Palace (sim/land15.js)
//   shardling   a strutting quail of stained glass, held together by nothing but the light inside
//   splinter    what is left of it: tumbling glitter first, then a hot blade on edge
//   mimic       a dressing mirror; wake it and Cinder's cold twin climbs half out of the glass
//   prism       a pyramid with one great eye. Asleep it is furniture, awake it is a lighthouse
//   knightlet   the chess set's youngest knight: all shield in front, all doubt behind
// Origin of a creature is its feet, facing +x, as in foes.js. MIRA (shared helpers) lives in boss_mirror.js.
// ============================================================================
// old friends dress for court: rose walkers, teal cousins, violet flyers, a tiara of mirror for each
FOEC.mirror = { p: ['#ffd2f0', '#f45cb4', '#8c1f70'], q: ['#c4fff2', '#22bcae', '#0b5a6c'], r: ['#dccfff', '#7c54ea', '#35208c'] };
foeWear.mirror = (g, ed) => {
  for (const [x, h, a, c] of [[-3, 4.6, -.42, 1], [3, 4.6, .42, 1], [0, 7, 0, 0]]) objShard(g, x, 0, c ? 2.4 : 3, h, a, '#ffffff', c ? '#cfd6ff' : '#e8e4ff', c ? '#8a8ade' : '#a79aea', ed);
  g.beginPath(); g.moveTo(-5, -1.4); g.quadraticCurveTo(0, .6, 5, -1.4); g.lineTo(4.6, .8); g.quadraticCurveTo(0, 2.4, -4.6, .8); g.closePath(); objInk(g, objG(g, 0, -1, 0, 2, '#ffffff', '#b4aae8'), ed, 1.6); objC(g, 0, -.2, 1.3); objInk(g, '#ff5cc0', ed, 1.2); objC(g, -.4, -.6, .45); objF(g, '#ffffff');
};
{
  const { ED, fr, ez, limb, dot, dizzy } = MIRA, SV = ['#ffffff', '#cdc6f2', '#7d72c4'], HOT = ['#ffe9a0', '#ff7a3a', '#e0244a'];
  // register: like foeReg, with this land's own colours, wherever the creature turns up. Head down when it hangs from an upside-down ceiling
  function reg(type, f, walk, lc = '#5a3a9a') {
    DRAW[type] = (g, e, W, x, y, t) => {
      const w = e.w || EN[type].w, h = e.h || EN[type].h, d = e.dir < 0 ? -1 : 1, fz = e.fz > 0, id = Math.abs(e.id || 0) % 97; objTK(W); foeKO = e.dead || e.ko ? 1 : 0; foeW = W; foeLook(W, x + w / 2, y + h * .4, d); g.save(); g.translate(x + w / 2, y + h);
      if (e.up) { g.translate(0, -h); g.scale(1, -1); foeLY *= -1; }
      if (walk && !foeKO) { const q = e.slope ? tAt(W, Math.floor((x + w / 2) / T), Math.floor((y + h - 1) / T)) : 0, r = objEase(W, e, q === SLR ? -.68 : q === SLL ? .68 : 0, 14); if (Math.abs(r) > .01) g.rotate(r); if (e.gr) { objE(g, 0, .4, w * .6, 1.5); objF(g, 'rgba(30,16,70,.26)'); } }
      if (d < 0) g.scale(-1, 1); f(g, e, fz ? 7.3 + id : t, id, x * d, W, x, y); g.restore(); if (fz) foeIce(g, e, x, y); if (!objLite) light(x + w / 2, y + h / 2, 34 + w, lc, .56);
    };
  }

  // ---------------------------------------------------------------- SHARDLING
  // shards of the bird around its heart (0,0): points, colours, the way each one drifts out, how late it follows the step
  const SH = [
    ['tl', [-5.6, -2.4, -6.4, 1.4, -14.2, -6.2], ['#bcd0ff', '#4a6cf0', '#1e2e9a'], -1.2, -.4, 1.5], ['t2', [-5.6, 1, -4.2, 4, -12, .6], ['#d8c4ff', '#7c4ce8', '#341a90'], -1.2, .2, 1.7],
    ['bk', [-.2, -5, .2, 1.4, -4.8, 2.8, -6.8, -2.2], ['#cfe2ff', '#5a8cf8', '#2440a8'], -.8, -.4, .8], ['be', [-4.4, 3.4, .2, 2, 2, 7, -2, 7], ['#d2fff4', '#36d0ba', '#0e6e7c'], -.3, .9, .5], ['ch', [.8, .8, 5.4, .2, 6, 3.6, 2.4, 6.6], ['#ecd4ff', '#a860f4', '#50209e'], .8, .6, .3],
    ['c3', [-.8, -5.6, 1.6, -8.6, -6.6, -11.6], ['#d0c4ff', '#7a58f0', '#3a1f9c'], -.8, -.7, 1.4], ['c2', [-.2, -7.4, 3.4, -8.8, -2.4, -16], ['#f0c8ff', '#c058ee', '#641a98'], -.5, -1, 1.2], ['c1', [1.6, -7.8, 5.2, -7.4, 3.6, -15.4], ['#ffd0f2', '#ff62c4', '#a01c80'], 0, -1, 1],
    ['hd', [.2, -1.4, .2, -6.2, 3.4, -8.4, 7, -6, 11.2, -2.6, 5, -.2], ['#ffdcf6', '#ff66c8', '#b0248c'], .7, -.7, .15],
  ];
  for (const S of SH) { const X = S[1].filter((v, i) => !(i & 1)), Y = S[1].filter((v, i) => i & 1), x = Math.min(...X) - 3, y = Math.min(...Y) - 3; S.push(x, y, Math.max(...X) + 3 - x, Math.max(...Y) + 3 - y); }      // each piece gets a sprite no bigger than itself: S[6..9] = x y w h
  const shInk = S => spr('mrShO' + S[0], S[8], S[9], g => { g.translate(-S[6], -S[7]); objP(g, ...S[1]); g.lineJoin = 'round'; objS(g, ED, 3.5); });
  const shGlass = S => spr('mrSh' + S[0], S[8], S[9], g => {
    g.translate(-S[6], -S[7]); const p = S[1], c = S[2]; let x0 = 99, y0 = 99, x1 = -99, y1 = -99, mx = 0, my = 0; const n = p.length / 2; for (let i = 0; i < n; i++) { x0 = Math.min(x0, p[i * 2]); x1 = Math.max(x1, p[i * 2]); y0 = Math.min(y0, p[i * 2 + 1]); y1 = Math.max(y1, p[i * 2 + 1]); mx += p[i * 2] / n; my += p[i * 2 + 1] / n; }
    objP(g, ...p); g.lineJoin = 'round'; objS(g, '#fff4dc', 1.15); objF(g, objG(g, x0, y0, x1, y1, c[0], c[1], c[2])); g.save(); g.clip(); objP(g, p[0], p[1], p[2], p[3], mx, my); objF(g, 'rgba(255,255,255,.34)'); objP(g, p[4], p[5], p[6] === undefined ? p[0] : p[6], p[7] === undefined ? p[1] : p[7], mx, my); objF(g, 'rgba(30,8,80,.2)'); g.restore();
  });
  reg('shardling', (g, e, t, id, wx, W) => {
    const P = W.P, near = P && !foeKO && Math.abs(P.x - e.x) < 58 && Math.abs(P.y - e.y) < 50 ? 1 : 0, a = wx / 8 * Math.PI + id, st = l => Math.abs(Math.sin(a - l * .55)), o = foeBlink(t, id), sp = (foeKO ? 2.6 : .32 + .3 * Math.sin(t * 2.7 + id)) + near * .25, rat = near ? .34 : 0;
    g.lineCap = g.lineJoin = 'round'; for (const [x, i, c] of [[1.8, 1, '#7c4ce8'], [-1.8, 0, '#ff66c8']]) { const s = a + i * Math.PI, X = x + Math.sin(s) * 3, Y = -Math.max(0, Math.cos(s)) * 2.6; limb(g, c, 1.3, x * .7, -4, x + 1.4, -2.4 + Y * .4, X, -1 + Y); objP(g, X - 1.6, Y + .2, X + 3, Y + .2, X, Y - 2.2); objInk(g, '#ffe6f8', ED, 1.5); }
    g.translate(0, -7.6); if (V.fx > 1) objHalo(g, 0, 0, 17, '#ffd9a0', .5 + near * .2);
    const off = i => { const S = SH[i], b = st(S[5]) * 1.5; return [S[3] * sp + Math.sin(t * 43 + i * 2.1) * rat, S[4] * sp - b + Math.cos(t * 47 + i * 1.7) * rat]; };
    for (let i = 0; i < SH.length; i++) { const [x, y] = off(i); put(g, shInk(SH[i]), x + SH[i][6], y + SH[i][7]); }
    objE(g, -.4, -.6 - st(.4) * 1.4, 5.6, 6); objF(g, '#fff6d6'); for (let i = 0; i < SH.length; i++) { const [x, y] = off(i); put(g, shGlass(SH[i]), x + SH[i][6], y + SH[i][7]); }
    // cracks run through chest and back, light leaks out of them
    { const y = -st(.6) * 1.5; g.beginPath(); g.moveTo(-5.4, -2 + y); g.lineTo(-3, -.8 + y); g.lineTo(-3.8, 1.2 + y); g.moveTo(-3, -.8 + y); g.lineTo(-.6, -1.8 + y); g.moveTo(5.2, 1 + y); g.lineTo(3.4, 2.8 + y); g.lineTo(4, 4.6 + y); objS(g, near ? '#ffffff' : '#fff2cf', .9); }
    const [hx, hy] = off(8); foeEye(g, 6.3 + hx, -4.7 + hy, 1.6, near ? 1 : o, ED); foeEye(g, 3 + hx, -4.6 + hy, 2.3, near ? 1 : o, ED); if (near) { foeBrow(g, 6.4 + hx, -7.2 + hy, 1.4, .5, ED, 1.1); foeBrow(g, 2.8 + hx, -7.7 + hy, 2, -.6, ED, 1.2); }
    const q = fr(t * (near ? 1.1 : .45) + id * .31); if (q < .55 && !foeKO) { const u = q / .55; g.save(); g.translate(-3 - u * 4, 2 - u * 3 + u * u * 9); g.rotate(u * 7); g.globalAlpha = 1 - u * .6; objP(g, -1, .8, 1.2, .6, 0, -1.3); objInk(g, '#ffe6f8', ED, 1); g.restore(); }
  }, 1);

  // splinter: 0 glitter that cannot hurt yet · 1 the blade · 2 gone dull
  const bladeS = () => spr('mrBlade', 28, 26, g => {
    g.translate(12, 23); const p = () => objP(g, -6.4, 0, -4.4, -5.4, 1, -17.4, 4.4, -9.6, 7.4, -3, 6.2, 0); p(); objInk(g, objG(g, -3, 0, 4, -17, '#c81a4a', '#ff4a3c', '#ffb05a', '#fff6d0'), '#3a0620', 2.4); objP(g, -3.4, -.6, 1, -16, 1.6, -7, .2, -.6); objF(g, 'rgba(255,255,255,.72)'); objP(g, 3, -.6, 3.2, -9.4, 6.4, -2.8, 5.6, -.6); objF(g, 'rgba(150,0,40,.4)');
  });
  const glitS = k => spr('mrGlit' + k, 16, 16, g => { g.translate(8, 8); const c = k ? ['#ffffff', '#cfe2ff', '#86a4ee'] : ['#ffffff', '#ffd6f2', '#e694d4']; objP(g, -5, 2.6, -1, -5.6, 5.4, -.4, 1.4, 4.4); objInk(g, objG(g, -4, -5, 4, 4, ...c), '#6a62a8', 1.2); objP(g, -1, -5.6, 1.4, 4.4, -5, 2.6); objF(g, 'rgba(255,255,255,.55)'); });
  DRAW.splinter = (g, e, W, x, y, t) => {
    objTK(W); const st = e.st | 0, tm = Math.max(0, e.tm || 0), d = e.dir < 0 ? -1 : 1, id = Math.abs(e.id || 0) % 97; g.save(); g.translate(x + 5, y + 7); if (e.up) { g.translate(0, -7); g.scale(1, -1); } g.scale(d, 1);
    if (st === 0) {                                        // pale, spinning, twinkling: pretty, not dangerous
      g.save(); g.translate(0, -4); g.globalAlpha = .92; g.rotate(tm * 13 + id); put(g, glitS(e.k ? 1 : 0), -8 * .82, -8 * .82, .82); g.restore(); for (let i = 0; i < 4; i++) { const q = fr(t * 2.3 + i / 4); objSparkle(g, -3 - q * 13 + Math.sin(i * 5) * 2, -4 + (hash2(i, 5) - .5) * 9, 2.5 * Math.sin(q * Math.PI), i & 1 ? '#ffffff' : '#ffe0f6'); }
    } else if (st === 1) {
      const up = ez(tm / .09), left = 1 - clamp(tm / (e.hot || 1), 0, 1), w = Math.sin(t * 38 + id) * .07; objHalo(g, 1, -6, 19, '#ff6a3a', .55 + left * .25); g.lineCap = 'round';
      g.globalAlpha = .55; for (let i = 1; i < 4; i++) { objP(g, -4 - i * 4.4, -.4, -2 - i * 4.4, -13 + i * 2.6, 2 - i * 4.4, -.4); objF(g, i > 1 ? '#ff4a5c' : '#ff9a4a'); g.globalAlpha *= .6; } g.globalAlpha = 1;
      for (let i = 0; i < 7; i++) { const q = fr(t * 5.2 + i / 7), h = hash2(i, 3); g.globalAlpha = 1 - q; const X = -5 - q * (12 + h * 12), Y = -1 - q * (5 + h * 12) + q * q * 9; objL(g, X, Y, X - 3.4 + q, Y - 1.4 + q * 2, i % 3 ? '#ffe27a' : '#ffffff', 1.4 - q * .7); } g.globalAlpha = 1;
      g.rotate(.13 + w); g.scale(1.25 - up * .25, .2 + up * .8); put(g, bladeS(), -12, -23, .92); if (fr(t * 3) < .5) objSparkle(g, 1.4, -14, 4.4, '#ffffff'); objLight(x + 5, y, 40, '#ff7a4a', .6);
    } else { const k = clamp(tm / .3, 0, 1); g.globalAlpha = 1 - k; g.rotate(k * 1.2); g.scale(1, 1 - k * .6); put(g, glitS(1), -7, -10 + k * 4, .8); }
    g.restore();
  };

  // ---------------------------------------------------------------- MIMIC
  const CF = ['#a9c4ff', '#6d86f2', '#dfeaff', '#2b1f8a', '#ff9ae0', '#ff4fb4'];      // cold fur, shade, mask, socks and ear tips, inner ear, iris
  const frameS = k => spr('mrFrame' + k, 26, 32, g => {      // k 1: a piece has broken out of the rim. centre of the oval 0,0
    g.translate(13, 17); g.lineJoin = 'round'; for (const s of [-1, 1]) { objC(g, s * 8, 1, 1.9); objInk(g, SV[1], ED, 1.8); objC(g, s * 6.3, 6.6, 1.7); objInk(g, SV[1], ED, 1.8); }
    g.beginPath(); g.ellipse(0, 0, 7.9, 9.4, 0, 0, TAU); g.ellipse(0, 0, 5.8, 7.2, 0, 0, TAU, true); g.lineWidth = 2; g.strokeStyle = ED; g.stroke(); g.fillStyle = objG(g, -7, -9, 7, 9, SV[0], SV[1], SV[2]); g.fill('evenodd'); g.beginPath(); g.ellipse(0, 0, 6.9, 8.4, 0, 2.7, 4.6); g.lineCap = 'round'; objS(g, '#ffffff', 1);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -8.8); g.quadraticCurveTo(s * 3, -13.6, s * 4.8, -9.6); g.quadraticCurveTo(s * 3.6, -7.6, 0, -8.8); objInk(g, SV[1], ED, 1.6); } objP(g, 0, -13.6, 2.5, -10.8, 0, -7.8, -2.5, -10.8); objInk(g, objG(g, 0, -13, 0, -8, '#ffc4ec', '#f0409e'), ED, 1.6); objC(g, -.6, -11.4, .6); objF(g, '#ffffff');
    if (k) { objP(g, 4.6, -8, 9, -6, 8.4, -1.6, 5.6, -3.4); g.globalCompositeOperation = 'destination-out'; objF(g, '#000'); g.globalCompositeOperation = 'source-over'; g.beginPath(); g.moveTo(4.6, -8); g.lineTo(5.6, -3.4); g.lineTo(8.2, -1.8); objS(g, ED, 1.2); }
  });
  const paneS = k => spr('mrPane' + k, 14, 17, g => {        // 0 blank silver · 1 the other side
    g.translate(7, 8.5); g.beginPath(); g.ellipse(0, 0, 6.1, 7.5, 0, 0, TAU); objF(g, k ? objG(g, 0, -7, 0, 7, '#4a35b8', '#2a1c80', '#6a3cc0') : objG(g, -5, -7, 5, 7, '#ffffff', '#c6d6fb', '#8f9fe4', '#b9c4f6')); g.save(); g.clip(); g.globalAlpha = k ? .16 : .75; objP(g, -7, 1, 2, -9, 5, -9, -7, 5); objF(g, '#ffffff'); objP(g, -3, 8, 8, -4, 8, -2, -1, 8); objF(g, '#ffffff'); g.restore();
  });
  const mcrack = (g, x, y) => { g.lineCap = g.lineJoin = 'round'; for (const [c, w] of [['#1b1440', 2], ['#ffffff', .95]]) { g.beginPath(); for (const p of [[5.6, -4, 1.6, -2.4, .4, .8, -3.6, 1.6, -5, 4.4], [1.6, -2.4, -1.4, -4.6, -2.4, -7], [.4, .8, 2.4, 3.6, 1.4, 6.6]]) { g.moveTo(x + p[0], y + p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(x + p[i], y + p[i + 1]); } objS(g, c, w); } };
  reg('mimic', (g, e, t, id, wx) => {
    const st = foeKO ? 3 : e.st | 0, tm = Math.max(0, e.tm || 0), cr = e.cr ? 1 : 0, vx = Math.abs(e.vx || 0), run = st === 2 && vx > 4, wk = st === 1 ? clamp(tm / (e.tell || .5), 0, 1) : st ? 1 : 0, pop = ez(wk * 1.5) * (1 + (st === 1 ? Math.sin(wk * 9) * .18 * (1 - wk) : 0));
    const a = wx / 13 * TAU, air = st === 2 && !e.gr, bob = run ? Math.abs(Math.sin(a)) * 1.5 : 0, oy = -10.6 - wk * 1.4 - bob; let rot = st === 1 ? Math.sin(t * 66) * .09 * (1 - wk) : run ? .1 + Math.min(.16, vx / 900) : st === 3 ? Math.sin(t * 13) * .17 : st === 2 ? Math.sin(t * 2.6 + id) * .035 : 0; g.lineCap = g.lineJoin = 'round';
    if (wk < 1) { const k = 1 - wk; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -2.6); g.quadraticCurveTo(s * 4.2, -3.6, s * 6, -.4); g.globalAlpha = k; objS(g, ED, 3.8); objS(g, SV[1], 2); objC(g, s * 6, -1, 1.4); objInk(g, SV[0], ED, 1.6); } g.globalAlpha = 1; }
    if (wk > .1) {                                         // tail with a cold flame, legs in dark socks
      const tw = Math.sin(t * 7 + id), X = -11.6 - (run ? 3 : 0), Y = oy + 1.6 + (run ? 3 : -2) + tw * 1.2; g.globalAlpha = Math.min(1, wk * 1.4); limb(g, CF[1], 3.2 * pop, -4, -5.6, -8.6, -3.6, X, Y); objFlame(g, X - .4, Y + 1.4, 6.4 * pop, 9.6 * pop, t + id, ['#4a3aff', '#8fd4ff', '#ffffff']); g.globalAlpha = 1;
      for (const [x, i, c] of [[2.6, 1, CF[1]], [-2.4, 0, CF[0]]]) { const s = a + i * Math.PI, F = air ? (i ? 3 : -4) : run ? Math.sin(s) * 5.4 : st === 3 ? (i ? 2.6 : -2.6) : 0, U = air ? -2 - i : run ? -Math.max(0, Math.cos(s)) * 3.6 : !run && i && st === 2 && fr(t * 1.6 + id * .2) < .25 ? -1.4 : 0; limb(g, c, 2, x * .8, -5, x + 1, -3, x + F, -1.6 + U); objE(g, x + F + .8, -1.1 + U, 2.3, 1.4); objInk(g, CF[3], ED, 1.5); }
    }
    g.translate(0, oy); g.rotate(rot); if (st === 1) { const q = 1 + Math.sin(wk * Math.PI) * .12; g.scale(2 - q, q); }
    if (pop > .05) for (const [x, r, s] of [[3.6, .34, .92], [-3.8, -.36, 1]]) { g.save(); g.translate(x, -7.4); g.rotate(r + (run ? -.28 : 0) + Math.sin(t * 3 + x) * .05); g.scale(s, s * pop); g.beginPath(); g.moveTo(-3, 1); g.bezierCurveTo(-3.2, -4, -1.8, -8, -.4, -9.4); g.bezierCurveTo(1.6, -7.6, 3.2, -3.4, 3, 1); g.closePath(); objInk(g, s < 1 ? CF[1] : CF[0], ED, 1.9); objP(g, -2.1, -4.4, -.4, -9.2, 1.9, -4.8, .4, -5.6); objF(g, CF[3]); objP(g, -1.4, .4, -.2, -4.2, 1.5, .4); objF(g, CF[4]); g.restore(); }
    put(g, paneS(0), -7, -8.5); if (wk) { g.globalAlpha = wk; put(g, paneS(1), -7, -8.5); g.globalAlpha = 1; }
    if (st === 0) { const q = fr(t * .28 + id * .23); if (q < .3) { g.save(); g.beginPath(); g.ellipse(0, 0, 6, 7.4, 0, 0, TAU); g.clip(); const X = -12 + q / .3 * 24; objP(g, X, -9, X + 4, -9, X - 3, 9, X - 7, 9); objF(g, 'rgba(255,255,255,.9)'); g.restore(); } }
    if (V.fx > 1 && st === 1) objHalo(g, 0, 0, 20, '#8fb0ff', Math.sin(wk * Math.PI)); put(g, frameS(cr), -13, -17);
    if (wk > .05) {                                        // Cinder's own face, blue with cold and very pleased with itself
      g.save(); if (st === 1) { g.globalAlpha = Math.min(1, wk * 1.3); g.scale(.6 + .4 * pop, .6 + .4 * pop); } const k = .88, hx = .8 + (run ? 1 : 0), hy = .6 + (run ? Math.sin(a * 2) * .3 : Math.sin(t * 2.6 + id) * .25); g.save(); g.beginPath(); g.ellipse(0, 0, 5.9, 7.3, 0, 0, TAU); g.clip(); objE(g, -.6, 7, 4.6, 3.4); objF(g, '#ff5cc0'); objE(g, -.6, 8.4, 4.6, 3.4); objF(g, CF[1]); g.restore();
      g.translate(hx, hy); g.save(); g.scale(k, k); g.lineJoin = 'round'; g.strokeStyle = ED; g.lineWidth = 2.3; g.stroke(HERO_P.head); g.fillStyle = CF[0]; g.fill(HERO_P.head); g.fillStyle = CF[1]; g.globalAlpha *= .5; g.fill(HERO_P.crownShade); g.globalAlpha /= .5; g.fillStyle = CF[2]; g.fill(HERO_P.mask); objE(g, 7.9, 1.1, 1.3, 1); objF(g, ED); g.restore();
      const o = st === 3 ? 1 : st === 1 ? Math.max(.1, wk * 1.3 - .3) : run ? foeBlink(t, id) * .92 : Math.min(foeBlink(t, id), .62); if (st === 3 && !foeKO) for (const [X, Y, r] of [[4.3, -.9, 1.9], [-.1, -.8, 2.5]]) { objC(g, X, Y, r); objInk(g, '#ffffff', ED, 1.2); g.beginPath(); for (let i = 0; i < 12; i++) { const q = i * .85 + t * 9; g.lineTo(X + Math.cos(q) * r * i / 14, Y + Math.sin(q) * r * i / 14); } objS(g, ED, .7); } else { foeEye(g, 4.3, -.9, 1.9, o, ED, CF[5]); foeEye(g, -.1, -.8, 2.5, o, ED, CF[5]); }
      if (st === 2) { foeBrow(g, 4.6, -3.5, 1.8, -.4, ED, 1.2); foeBrow(g, -.4, -3.9, 2.3, .7, ED, 1.3); g.beginPath(); g.moveTo(1.2, 2.2); g.quadraticCurveTo(4, 4.1, 6.2, 1.7); objS(g, ED, 1.1); objP(g, 3.6, 3, 5, 2.6, 4.7, 4.1); objF(g, '#ffffff'); } g.restore();
    }
    if (cr) mcrack(g, 0, 0); if (st === 1) { g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const A = -1.57 + (i - 2) * .62, R = 14 + ez(wk * 2) * 4; objL(g, Math.cos(A) * R, Math.sin(A) * R, Math.cos(A) * (R + 3.6), Math.sin(A) * (R + 3.6), '#ffffff', 1.4); } }
    if (st === 3 && !foeKO) dizzy(g, 0, -17, 9, t); if (e.tm < .3 && cr && st === 3 && !foeKO) for (let i = 0; i < 5; i++) { const A = i * 1.3 + .4, R = 8 + tm * 60; g.globalAlpha = 1 - tm / .3; objSparkle(g, Math.cos(A) * R, Math.sin(A) * R, 3, '#ffffff'); }
  }, 1);

  // ---------------------------------------------------------------- PRISM
  const pyrS = m => spr('mrPyr' + m, 28, 28, g => {          // 0 the lighthouse, 1 the mute one: plain cool glass. foot line 0, tip -24.6
    g.translate(14, 26); const c = m ? ['#effffc', '#8adbe4', '#3c86b4', '#235a8e'] : ['#ffe8ff', '#cf86ff', '#7c3ce0', '#4a1ea4'], p = () => { g.beginPath(); g.moveTo(-1.6, -23.6); g.quadraticCurveTo(0, -25.6, 1.6, -23.6); g.lineTo(9.8, -6.8); g.quadraticCurveTo(10.6, -4.6, 8.2, -4.4); g.lineTo(-8.2, -4.4); g.quadraticCurveTo(-10.6, -4.6, -9.8, -6.8); g.closePath(); };
    p(); objInk(g, objG(g, -8, -20, 8, -4, c[0], c[1], c[2]), ED, 2.4); g.save(); p(); g.clip(); objP(g, 0, -26, 12, -3, 3, -3); objF(g, c[2]); objP(g, 0, -26, 12, -3, 7.4, -3); objF(g, c[3]); if (!m) for (const [i, k] of ['#ff5a7a', '#ffb84a', '#fff07a', '#5af0b0', '#5ab0ff'].entries()) { objP(g, 1.2 + i * 1.7, -3, 2.9 + i * 1.7, -3, 9.6 + i * .8, -12, 9 + i * .5, -13); g.globalAlpha = .8; objF(g, k); } g.globalAlpha = 1;
    objP(g, -1.4, -22.6, -.2, -23.4, -6.8, -5.8, -9, -5.8); objF(g, 'rgba(255,255,255,.75)'); objP(g, -10, -5.4, 10, -5.4, 10, -4, -10, -4); objF(g, 'rgba(255,255,255,.45)'); g.restore();
  });
  const standS = () => spr('mrStand', 26, 12, g => {
    g.translate(13, 10); g.lineCap = g.lineJoin = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 2, -3); g.quadraticCurveTo(s * 7, -4.6, s * 8.4, -.8); objS(g, ED, 4); objS(g, SV[1], 2.1); objC(g, s * 8.6, -1.1, 1.6); objInk(g, SV[0], ED, 1.6); } objE(g, 0, -4.4, 6.6, 1.9); objInk(g, objG(g, -6, 0, 6, 0, SV[0], SV[1], SV[2]), ED, 1.9); objP(g, 0, -3.6, 2, -1.6, 0, .4, -2, -1.6); objInk(g, '#ff5cc0', ED, 1.5); dot(g, -.5, -2.2, .5, '#ffffff');
  });
  // its one great eye. o openness, ux,uy where it looks, hot 0..1
  function lens(g, y, r, o, ux, uy, hot, t, lid) {
    objC(g, 0, y, r + 1); objF(g, ED); if (o < .14) { objC(g, 0, y, r); objF(g, lid); g.lineCap = 'round'; g.beginPath(); g.arc(0, y - r * .55, r * 1.05, .5, Math.PI - .5); objS(g, ED, 1.2); for (const q of [-.6, 0, .6]) objL(g, Math.sin(q) * r * .9, y + r * .3 + Math.cos(q) * r * .16, Math.sin(q) * r * 1.2, y + r * .72 + Math.cos(q) * .7, ED, .9); return; }
    g.save(); objC(g, 0, y, r); g.clip(); objC(g, 0, y, r); objF(g, hot > .5 ? '#fff0e0' : '#ffffff'); const X = ux * r * .34, Y = y + uy * r * .34, I = r * .68; objC(g, X, Y, I); objF(g, mix('#5a6cff', '#ff2a5c', hot)); objC(g, X, Y, I * .78); objF(g, mix('#54e0ff', '#ff8a3c', hot)); objC(g, X, Y, I * .56); objF(g, mix('#ffe27a', '#fff0a0', hot)); objC(g, X, Y, I * (.44 - hot * .16)); objF(g, '#160b20'); dot(g, X - I * .3, Y - I * .36, I * .24, '#ffffff');
    if (o < 1) { objR(g, -r - 1, y - r - 1, r * 2 + 2, (1 - o) * r * 2 + 1, 0); objF(g, lid); objL(g, -r, y - r + (1 - o) * r * 2, r, y - r + (1 - o) * r * 2, ED, 1.2); } g.restore();
  }
  DRAW.prism = (g, e, W, x, y, t) => {
    const w = e.w || 16, h = e.h || 22, fz = e.fz > 0, id = Math.abs(e.id || 0) % 97, ko = e.dead || e.ko, st = fz || ko ? 0 : e.st | 0, up = e.up ? 1 : 0, tt = fz ? 7 + id : t, cx = x + w / 2, sy = y + (up ? 13 : 9), ang = e.ang || 0, lit = fz || ko ? 0 : e.lit | 0, fl = e.fl > 0 ? 1 : 0, ck = objSince(W, e, st), k = st === 1 ? clamp(ck / (e.tell || .85), 0, 1) : st === 2 ? 1 : 0; objTK(W);
    if (st && e.bl > 0) { if (st === 1) { MIRA.aim(g, cx, sy, ang, e.bl, t); const s = (e.sw === undefined ? 75 : e.sw) * Math.PI / 180 * (up ? -1 : 1) * (e.dir > 0 ? -1 : 1), n = 6, R = Math.min(e.bl, 40); for (let i = 1; i <= n; i++) { const A = ang + s * i / n, p = objPulse(t, 1.8, -i * 1); g.save(); g.translate(cx + Math.cos(A) * R, sy + Math.sin(A) * R); g.rotate(A + (s > 0 ? Math.PI / 2 : -Math.PI / 2)); g.globalAlpha = (.25 + p * .65) * k; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-1.6, -2.4); g.lineTo(1.4, 0); g.lineTo(-1.6, 2.4); objS(g, ED, 2.8); objS(g, '#ff8a9a', 1.3); g.restore(); } } else MIRA.beam(g, cx, sy, ang, e.bl, t, .66, ck); }
    if (lit) for (const s of [-1, 1]) { const A = (e.la || 0) + s * (e.fan === undefined ? 35 : e.fan) * Math.PI / 180, l = (s < 0 ? e.l1 : e.l2) || 0; if (l > 2) lit === 1 ? MIRA.aim(g, cx, sy, A, l, t) : MIRA.beam(g, cx, sy, A, l, t, .62, 1); }
    g.save(); g.translate(cx, y + h); if (up) { g.translate(0, -h); g.scale(1, -1); } const m = e.mute ? 1 : 0, j = st === 1 ? Math.sin(t * 57) * k * .55 : 0, bob = ko ? 0 : Math.sin(tt * 2.2 + id) * .7 - k * .8, sq = 1 + (st === 1 ? k * .07 : st === 2 ? -.03 + Math.sin(t * 40) * .012 : Math.sin(tt * 2.2 + id + 1) * .018); objE(g, 0, .4, 10, 1.6); objF(g, 'rgba(30,16,70,.28)');
    if (V.fx > 1 && (st || lit || fl)) objHalo(g, 0, -12, 25, st === 2 || lit === 2 ? '#ff6a6a' : '#d08aff', .35 + k * .4);
    const orb = f => { if (ko) return; for (let i = 0; i < 3; i++) { const a = tt * 1.5 + (st === 1 ? ck * ck * 7 : st === 2 ? ck * 9 : 0) + i * TAU / 3 + id, z = Math.sin(a); if (z > 0 !== f) continue; g.save(); g.translate(Math.cos(a) * (13.4 - k * 1.6), -8.6 + z * 2.6 + bob); g.rotate(a * 2); const q = .82 + z * .22; g.scale(q, q); objP(g, -2.2, 1.7, 2.2, 1.7, 0, -2.5); objInk(g, m ? '#b8f0f4' : ['#ff8ad0', '#7ae0ff', '#ffe28a'][i], ED, 1.6); objP(g, -1.4, 1.2, 0, 1.2, 0, -1.8); objF(g, 'rgba(255,255,255,.6)'); g.restore(); } };
    orb(false); put(g, standS(), -13, -10); g.save(); g.translate(j, bob); g.translate(0, -5); g.scale(2 - sq, sq); g.translate(0, 5); put(g, pyrS(m), -14, -26);
    if (ko) { foeKO = 1; foeEye(g, 0, -12, 3.6, 1, '#ffffff'); } else { const P = W.P, dx = P ? P.x + 5 - cx : 1, dy = P ? P.y + 6 - sy : 0, l = Math.hypot(dx, dy) || 1, q = st ? 1 : Math.min(1, l / 30), ux = (st ? Math.cos(ang) : dx / l) * q, uy = (st ? Math.sin(ang) : dy / l) * q * (up ? -1 : 1), wake = lit || fl; let o = m ? wake ? 1 : 0 : st === 2 ? .86 : st === 1 ? .4 + ez(k * 2.4) * .75 : wake ? 1 : .46 * (foeBlink(tt, id) > .5 ? 1 : .2) + Math.sin(tt * .7 + id) * .06; lens(g, -13 + .6, 4.1 + (st ? .5 * k : 0), o, ux, uy, st === 2 ? 1 : k * .85, t, m ? '#7cc8dc' : '#b070f4'); }
    g.restore(); orb(true);
    if (st === 1) for (let i = 0; i < 7; i++) { const q = 1 - fr(t * 1.9 + i / 7), a = i * 2.4, R = 5 + q * 19; g.globalAlpha = (1 - q) * k; dot(g, Math.cos(a) * R, -13 + Math.sin(a) * R, 1.5 - q * .6, i & 1 ? '#ffb0b8' : '#ffffff'); } g.globalAlpha = 1;
    g.restore(); if (st === 2 || lit === 2 || fl) { const z = 7 + Math.sin(t * 50) * 1.4 + fl * 5; objSparkle(g, cx, sy, z, fl ? '#ffc8ff' : '#ffffff'); g.save(); g.translate(cx, sy); g.rotate(.785); objSparkle(g, 0, 0, z * .6, '#ffffff'); g.restore(); }
    if (fz) foeIce(g, e, x, y); if (!objLite) light(cx, sy, 46, '#a86cf0', .6);
  };

  // ---------------------------------------------------------------- KNIGHTLET
  const KN = ['#e2dcff', '#8478f4', '#3a2aa4', '#21146c'];
  const pawnS = () => spr('mrPawn', 24, 24, g => {            // turned foot, collar, chest. foot line 0
    g.translate(12, 22); g.beginPath(); g.moveTo(-4, -4); g.bezierCurveTo(-3, -7, -6.4, -9, -4.6, -15); g.quadraticCurveTo(-1, -18.6, 2.6, -15); g.bezierCurveTo(5.4, -11, 3, -7.4, 4.2, -4); g.closePath(); objInk(g, objG(g, -5, -10, 5, -8, KN[0], KN[1], KN[2]), ED, 2.3); g.save(); g.clip(); objP(g, -3.8, -16, -2.2, -16.6, -2.4, -4, -3.4, -4); objF(g, 'rgba(255,255,255,.65)'); objE(g, 4.4, -9, 2.6, 6); objF(g, 'rgba(33,20,108,.45)'); g.restore();
    objE(g, 0, -4.6, 5, 1.6); objInk(g, '#ff66c0', ED, 1.9); objR(g, -6.8, -3.6, 13.6, 3.8, 1.7); objInk(g, objG(g, -6, 0, 6, 0, KN[0], KN[1], KN[2]), ED, 2.2); objL(g, -5.2, -2.6, 2.4, -2.6, 'rgba(255,255,255,.85)', 1);
  });
  const horseS = () => spr('mrHorse', 28, 28, g => {          // head and arched neck, pivot 0,0 = root of the neck
    g.translate(12, 20); for (const [x, y, a, l] of [[-4.6, 1.6, -2.1, 5.6], [-5.2, -2.4, -1.75, 6.6], [-4.6, -6.6, -1.2, 6.8], [-2, -9.8, -.62, 6.4]]) { g.save(); g.translate(x, y); g.rotate(a); objP(g, -2, .6, 2, .6, .4, -l); objInk(g, objG(g, 0, 0, 0, -l, '#d8349a', '#ff9ad8'), ED, 1.8); g.restore(); }
    for (const [x, s] of [[1.6, .9], [-.6, 1]]) { objP(g, x - 1.7, -8.4, x + 1.7, -8.6, x + .6, -8.4 - 5 * s); objInk(g, s < 1 ? KN[2] : KN[1], ED, 1.8); }
    g.beginPath(); g.moveTo(-4.4, 3.4); g.bezierCurveTo(-7, -3, -4.6, -9.8, .6, -10); g.bezierCurveTo(4.6, -9.8, 6, -6.4, 10.6, -2.6); g.quadraticCurveTo(12.4, -.4, 10.6, 1.6); g.quadraticCurveTo(7.6, 3, 5, .4); g.quadraticCurveTo(3, -.4, 2.6, 1.4); g.quadraticCurveTo(2.6, 3, 3.4, 4); g.quadraticCurveTo(-1, 5.8, -4.4, 3.4); g.closePath(); objInk(g, objG(g, -4, -9, 6, 4, KN[0], KN[1], KN[1], KN[2]), ED, 2.3);
    g.save(); g.clip(); g.beginPath(); g.moveTo(-4.8, 2); g.quadraticCurveTo(-6, -7.4, 0, -9.2); objS(g, 'rgba(255,255,255,.7)', 1.4); objE(g, 10, 1.4, 3, 2.2, .3); objF(g, KN[0]); g.restore(); dot(g, 10.2, -.7, .7, ED); g.beginPath(); g.moveTo(10.6, 1.4); g.quadraticCurveTo(8.4, 1.8, 7, .8); g.lineCap = 'round'; objS(g, ED, .9);
  });
  const visorS = () => spr('mrVisor', 18, 14, g => { g.translate(5, 9); g.beginPath(); g.moveTo(-3, -4.4); g.quadraticCurveTo(1.4, -6.6, 5, -3.6); g.lineTo(11, 2); g.quadraticCurveTo(6, 3.8, .6, 1.6); g.quadraticCurveTo(-3, .4, -3, -4.4); g.closePath(); objInk(g, objG(g, 0, -6, 4, 4, SV[0], SV[1], SV[2]), ED, 2); objL(g, -1.6, -3.8, 4, -3.4, '#ffffff', 1); });
  const kiteS = f => spr('mrKite' + f, 18, 26, g => {         // f 1: struck, white
    g.translate(9, 13); const p = q => { g.beginPath(); g.moveTo(-5 * q, -8.6 * q); g.quadraticCurveTo(.6, -11.4 * q, 6 * q, -8.2 * q); g.bezierCurveTo(7.2 * q, 0, 4.4 * q, 7 * q, 1 * q, 11 * q); g.bezierCurveTo(-3 * q, 7 * q, -5.8 * q, 0, -5 * q, -8.6 * q); g.closePath(); }; p(1); objInk(g, objG(g, 0, -10, 0, 10, '#ffffff', '#d2ecff'), ED, 2.6); p(.74); objF(g, f ? '#ffffff' : objG(g, -4, -8, 4, 8, '#c8fbff', '#46d6f6', '#1880cc')); if (f) return; g.save(); p(.74); g.clip(); objP(g, -6, -2, 3, -11, 6, -11, -6, 2.4); objF(g, 'rgba(255,255,255,.6)'); objP(g, 1.4, 9, 6, 0, 6, 9); objF(g, 'rgba(10,50,130,.35)'); g.restore(); objSparkle(g, .7, -.6, 4.4, '#0f5a9c'); objSparkle(g, .5, -.9, 3.6, '#ffffff');
  });
  const lanceS = k => spr('mrLance' + k, 44, 10, g => {       // grip at 0,0, points +x; k 1: the tip is hot
    g.translate(12, 5); g.lineCap = 'round'; objL(g, -9, 0, 6, 0, ED, 3.8); objL(g, -9, 0, 6, 0, '#ff8ad0', 1.9); for (let i = 0; i < 4; i++) objL(g, -8.4 + i * 3.2, .8, -7 + i * 3.2, -.8, '#ffffff', 1); objP(g, 4, -2.7, 7, -2.4, 29, 0, 7, 2.4, 4, 2.7); g.lineJoin = 'round'; objInk(g, k ? objG(g, 5, 0, 29, 0, '#fff0d8', '#ffb05a', '#ff4a34', '#ff2a4a') : objG(g, 5, 0, 29, 0, '#ffffff', '#dcd6fa', '#a49ae0'), k ? '#4a0820' : ED, 2); objL(g, 6, -.9, 22, -.4, 'rgba(255,255,255,.9)', .9); objE(g, 3.6, 0, 1.5, 3.5); objInk(g, SV[1], ED, 1.6);
  });
  reg('knightlet', (g, e, t, id, wx) => {
    const st = foeKO ? 6 : e.st | 0, tm = Math.max(0, e.tm || 0), sh = e.sh && !foeKO, tl = e.tell || .5, k = st === 1 ? clamp(tm / tl, 0, 1) : 0, th = st === 2 ? clamp(tm / .3, 0, 1) : 0, run = st === 5, mv = Math.abs(e.vx || 0) > 3 && st < 6, a = wx / (run ? 15 : 11) * Math.PI + id, hp = mv && st !== 2 ? Math.abs(Math.sin(a)) * (run ? 4.4 : 2.2) : 0, tn = st === 0 ? clamp((e.tn || 0) / (e.turn || .65), 0, 1) : 0, pant = st === 3 ? Math.sin(t * 13) : 0, bump = e.ck > 0 ? e.ck / .2 : 0;
    const rock = st === 1 ? -.2 * ez(k * 2.5) + Math.sin(t * 60) * .03 * k : st === 2 ? .3 : st === 3 ? .14 + pant * .02 : st === 4 ? -.24 * Math.max(0, 1 - tm * 2) + Math.sin(t * 9) * .13 : run ? .16 + Math.sin(a) * .1 : mv ? Math.sin(a) * .09 : Math.sin(t * 2.4 + id) * .02, sq = 1 + (hp ? hp * .02 : 0) + pant * .035 + (st === 1 ? -.08 * ez(k * 3) : st === 2 ? .04 : 0);
    // lance: upright on guard, drawn back, thrust, a crutch when winded
    const lance = () => { if (!sh && !(st === 3)) { if (st === 4 && tm < .7) { const q = tm / .7; g.save(); g.translate(8 + q * 9, -8 - Math.sin(q * Math.PI) * 10 + q * 7); g.rotate(q * 7); g.globalAlpha = 1 - q; put(g, lanceS(0), -12, -5, .8); g.restore(); } return; }
      let X = 6.6, Y = -6 - hp, r = -1.24 + Math.sin(t * 2.4 + id) * .03 + rock, hot = 0; if (st === 1) { const q = ez(k * 2.2); r = lerp(-1.24, -.02, q); X = lerp(6.6, -6.4, q) + Math.sin(t * 60) * .4 * k; Y = -8; hot = k > .35; } else if (st === 2) { r = 0; X = 1 + ez(th * 3) * 3; Y = -7.6; hot = 1; } else if (st === 3) { r = -1.05; X = 6.4; Y = -4.6 + pant * .3; }
      g.save(); g.translate(X, Y); g.rotate(r); if (st === 2) { g.globalAlpha = .5; objP(g, -16, -2.4, 22, 0, -16, 2.4); objF(g, '#ff5a4a'); g.globalAlpha = 1; } put(g, lanceS(hot ? 1 : 0), -12 * .78, -5 * .78, .78); if (st === 0 || st === 3) { g.save(); g.translate(6.4, 0); g.scale(.86, .86); const w = Math.sin(t * 6 + id) * 1.2; g.beginPath(); g.moveTo(0, .6); g.quadraticCurveTo(-1, 5 + w, 2.4, 8.6); g.lineTo(6.6, 6.6 + w); g.quadraticCurveTo(5, 3, 7, .4); g.closePath(); objInk(g, '#ff66c0', ED, 1.6); g.restore(); }
      if (hot) { objHalo(g, 21, 0, 9 + k * 5, '#ff5a3a', .9); objSparkle(g, 22, 0, st === 2 ? 5 : 3 + 4 * Math.abs(Math.sin(t * 18)), '#ffffff'); } g.restore(); };
    if (st === 2) { g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const q = fr(t * 5 + i * .27); g.globalAlpha = .7 * (1 - q); objL(g, -9 - q * 10, -3 - i * 4.4, -16 - q * 14, -3 - i * 4.4, '#ffffff', 1.2); } g.globalAlpha = 1; }
    if (st !== 2) lance(); g.save(); g.translate(0, -hp); g.rotate(rock); g.scale(2 - sq, sq); put(g, pawnS(), -12, -22);
    const hr = st === 1 ? .22 * k : st === 2 ? .3 : st === 3 ? .42 + pant * .05 : st === 4 ? -.2 + Math.sin(t * 8) * .22 : run ? -.12 : Math.sin(t * 2.4 + id + .8) * .04, fx = Math.cos(tn * Math.PI); g.save(); g.translate(-1.4, -13.8); g.scale(Math.abs(fx) < .16 ? .16 * (fx < 0 ? -1 : 1) : fx, 1); g.rotate(hr); put(g, horseS(), -12, -20); if (fx < 0) foeLX *= -1;
    const vz = st === 1 ? ez(k * 4) : st === 2 ? 1 : 0, ey = st === 3 ? .4 : st === 5 || st === 4 ? 1 : foeBlink(t, id); if (vz < .9) { if (st === 4 && !foeKO) { objC(g, 3.6, -4.8, 2.6); objInk(g, '#ffffff', ED, 1.2); g.beginPath(); for (let i = 0; i < 12; i++) { const q = i * .85 + t * 9; g.lineTo(3.6 + Math.cos(q) * 2.4 * i / 13, -4.8 + Math.sin(q) * 2.4 * i / 13); } objS(g, ED, .8); } else foeEye(g, 3.6, -4.8, run ? 2.9 : 2.5, ey, ED); if (st === 0) foeBrow(g, 3.4, -7.6, 2.2, .7, ED, 1.4); if (run) foeBrow(g, 3.4, -8.4, 2, -.8, ED, 1.3); }
    if (st < 4 || st === 6) { g.save(); g.translate(1.4, -7); g.translate(-3 * (1 - vz), -2.2 * (1 - vz)); g.rotate(-1.5 * (1 - vz) - .05); g.translate(-.6, 2); put(g, visorS(), -5 * .86, -9 * .86, .86); if (vz > .6) { const f = st === 2 ? 1 : .5 + .5 * Math.sin(t * 34); g.lineCap = 'round'; objL(g, .4, -1.2, 5.4, .2, ED, 2.5); objL(g, .6, -1.2, 5.2, .1, mix('#ff3a4a', '#fff0c0', f), 1.4); objHalo(g, 3, -.6, 7, '#ff4a3a', .5 + f * .5); } g.restore(); }
    if (st === 3 || run) { g.beginPath(); g.moveTo(9, 1.4); g.quadraticCurveTo(10.4, 4.6 + pant * .5, 8, 4.4); g.quadraticCurveTo(7.2, 3.4, 7.6, 1.6); objInk(g, '#ff7a9a', ED, 1); } g.restore(); g.restore(); if (st === 2) lance();
    // the shield: the whole front of him, until it lies on the floor
    if (sh) { let X = 10, Y = -7.6 - hp * .8 + Math.sin(t * 2.4 + id + .5) * .4, r = .05, z = .9; if (st === 1) { X = 9 + k; r = -.1; } else if (st === 2) { X = 9.4; r = .16; } else if (st === 3) { const q = ez(tm * 7), u = tm > (e.rest || .9) - .18 ? (tm - (e.rest || .9) + .18) / .18 : 0, l = q * (1 - u); X = 9.4 + 3 * l; Y = lerp(Y, -3.2, l); r = 1.32 * l; } X -= bump * 2.4; g.save(); g.translate(X, Y); g.rotate(r - bump * .16); if (V.fx > 1 && st < 3) objHalo(g, 1, 0, 14, '#6ae8ff', .28 + bump * .5); put(g, kiteS(bump > .4 ? 1 : 0), -9 * z, -13 * z, z); g.restore(); if (bump > 0) for (const q of [-1, 0, 1]) objL(g, X + 7, Y + q * 6, X + 10.4 + bump * 3, Y + q * 8.6, '#ffffff', 1.4); if (st < 3) { objC(g, X - 4.6, Y + 1.4, 1.9); objInk(g, KN[0], ED, 1.6); } }
    if (st === 3) for (let i = 0; i < 2; i++) { const q = fr(t * 2.1 + i * .5); g.globalAlpha = (1 - q) * .8; objC(g, 12 + q * 7, -13 - q * 4 + i, 1.2 + q * 2.2); objF(g, '#ffffff'); } g.globalAlpha = 1; if (st === 4) dizzy(g, 0, -28, 8, t);
    if (run) for (let i = 0; i < 3; i++) { const q = fr(t * 2.4 + i / 3); g.globalAlpha = 1 - q; g.beginPath(); const X = -5 - q * 11, Y = -20 - q * 6 + q * q * 12 + i * 3; g.moveTo(X + 1.6, Y - 1); g.quadraticCurveTo(X - 1.8, Y - 1.4, X - 1.4, Y + .6); g.quadraticCurveTo(X, Y + 1.8, X + 1.6, Y - 1); objInk(g, '#c8f4ff', '#3a4a9a', .9); } g.globalAlpha = 1;
  }, 1);
}
