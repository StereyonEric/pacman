// ============================================================================
// gfx/foes_storm.js : who lives in the Eye of the Storm (sim/deep3.js)
//   stormkite  somebody's patchwork kite, still on its string, that the thunder talked into a job.
//              Dull cloth = asleep on the wind, harmless. Yellow and wide awake = lightning is about to fall.
//              Its string is the thing to look at: pale rope with little bows, from the kite to the peg.
// Everything is private to this block.
// ============================================================================
// old friends come dressed for the weather: a yellow sou'wester for everybody
FOEC.storm = { p: ['#ffd8bc', '#ff8a66', '#a43c50'], q: ['#d6fff0', '#4cc4ac', '#17605e'], r: ['#f0d0ff', '#a868ea', '#54289a'] };
foeWear.storm = (g, ed) => {
  g.beginPath(); g.moveTo(-6.6, .4); g.quadraticCurveTo(-4.6, -1.8, -3.6, -2.2); g.quadraticCurveTo(-3.2, -6.6, .4, -6.6); g.quadraticCurveTo(3.8, -6.4, 3.9, -2.4); g.quadraticCurveTo(5, -1.6, 5.4, -.4); g.quadraticCurveTo(0, 1.6, -6.6, .4); g.closePath(); objInk(g, objG(g, -4, -6, 3, 1, '#fff6a8', '#ffd83a', '#d08a12'), ed, 1.8);
  g.lineCap = 'round'; g.beginPath(); g.moveTo(-3.4, -1.8); g.quadraticCurveTo(.4, -.8, 3.8, -2); objS(g, '#b06a10', .9); g.beginPath(); g.moveTo(-2, -4.6); g.quadraticCurveTo(-1, -5.6, .4, -5.6); objS(g, 'rgba(255,255,255,.9)', .9);
};
{
  const ED = '#1a1730', TR = [[0, -12.4], [9.8, -2.6], [0, 12.6], [-9.8, -2.6]];
  // cloth for each mood: four patches (top left, top right, bottom right, bottom left), seam, hem
  const CL = [['#efe2c2', '#7fb0b0', '#e6d2ac', '#8d7fae', '#5e4a5c', '#fff8e4'], ['#fff29a', '#ffd83a', '#ffb52e', '#ffe45a', '#a8480c', '#ffffff'], ['#a8a4a4', '#7e868e', '#928c8c', '#777088', '#463e4e', '#c8c4c4']];
  const cloth = m => spr('stk' + m, 28, 32, g => {
    const C = CL[m]; g.translate(14, 16); g.lineJoin = g.lineCap = 'round'; const dia = () => { g.beginPath(); g.moveTo(0, -12.4); g.quadraticCurveTo(4.4, -6.6, 9.8, -2.6); g.quadraticCurveTo(4.2, 4.4, 0, 12.6); g.quadraticCurveTo(-4.2, 4.4, -9.8, -2.6); g.quadraticCurveTo(-4.4, -6.6, 0, -12.4); g.closePath(); };
    dia(); objS(g, ED, 3); g.save(); dia(); g.clip(); const q = (c, ...p) => { objP(g, ...p); objF(g, c); }; q(C[0], 0, -14, 0, -2.6, -12, -2.6); q(C[1], 0, -14, 0, -2.6, 12, -2.6); q(C[2], 0, -2.6, 12, -2.6, 0, 16); q(C[3], 0, -2.6, -12, -2.6, 0, 16);
    if (m !== 1) { g.fillStyle = m ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.5)'; for (const [x, y] of [[-6.4, 0], [-3.4, 1.6], [-4.6, 4.4], [-1.6, 5], [-2.2, 8.4]]) { objC(g, x, y, .8); g.fill(); } g.strokeStyle = m ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.5)'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(1.2 + i * 2.6, -11 + i * 1.4); g.lineTo(1.2 + i * 2.6, -3); g.stroke(); } }
    g.globalAlpha = .2; objP(g, 10, -3, 0, 13, -2.4, 6, 5, -3); objF(g, '#2a1030'); g.globalAlpha = 1; g.restore();
    objL(g, 0, -11.6, 0, 11.6, C[4], 1); objL(g, -8.8, -2.6, 8.8, -2.6, C[4], 1); g.setLineDash([1.3, 1.6]); objL(g, .9, -10.4, .9, 10.2, C[5], .55); objL(g, -7.8, -1.7, 7.8, -1.7, C[5], .55); g.setLineDash([]);                // spars and stitches
    g.beginPath(); g.moveTo(-1, -10.2); g.quadraticCurveTo(-4, -6, -7.8, -3.4); objS(g, 'rgba(255,255,255,.8)', 1.1); for (const [x, y] of TR) { objC(g, x * .93, y * .93, 1.15); objInk(g, m === 1 ? '#ffffff' : '#d9a860', ED, 1.1); }
  });
  // a bow tied into string or tail
  const bow = m => spr('stkb' + m, 12, 9, g => { g.translate(6, 4.5); const c = [['#ffffff', '#5fd6d6'], ['#fffbe0', '#ffc22e'], ['#c0bcc0', '#827c88']][m]; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 2.4, -3.2, s * 4.4, -2.6); g.quadraticCurveTo(s * 3.8, 0, s * 4.4, 2.6); g.quadraticCurveTo(s * 2.4, 3, 0, 0); g.closePath(); objInk(g, objG(g, 0, -3, 0, 3, c[0], c[1]), ED, 1.7); } objC(g, 0, 0, 1.2); objInk(g, c[0], ED, 1.1); });
  const pegS = () => spr('stkpeg', 16, 18, g => { g.translate(8, 15); g.lineCap = 'round'; objE(g, 0, 0, 5.4, 1.5); objF(g, 'rgba(14,10,34,.4)'); objP(g, -2.3, .4, -1.9, -9.4, 0, -10.8, 1.9, -9.4, 2.3, .4); objInk(g, objG(g, -2, 0, 2, 0, '#f2cf96', '#bd8648', '#77492a'), ED, 2); objL(g, -.6, -8.6, -.8, -1, 'rgba(255,255,255,.45)', .7); for (const y of [-6.4, -4.7, -3]) { g.beginPath(); g.moveTo(-2.8, y); g.quadraticCurveTo(0, y + 1.3, 2.8, y - .3); objS(g, ED, 2.4); objS(g, '#fff4dc', 1.2); } });
  // quadratic point
  const Q = (a, b, c, u) => (1 - u) * (1 - u) * a + 2 * u * (1 - u) * b + u * u * c;
  DRAW.stormkite = (g, e, W, x, y, t0) => {
    objTK(W); const dead = e.dead || e.ko, fz = e.fz > 0, id = Math.abs(e.id || 0) % 97, t = fz ? 5.2 + id : t0, st = dead ? 0 : e.st | 0, s = e.up ? -1 : 1, cx = x + 8, cy = y + 8, k = st === 1 ? clamp(e.tm / (e.warn || .75), 0, 1) : 0, age = objSince(W, e, st), rope = !dead && e.gy !== undefined, lit = st === 1 || st === 2;
    foeKO = dead ? 1 : 0; const fl = st === 2 || st === 1 && Math.sin(t * (16 + k * 34) + id) > .35 - k * 1.1, m = st === 3 ? 2 : fl ? 1 : 0;
    // where the bolt will fall
    if (lit && !dead && !fz) {
      const bx = (e.bx === undefined ? x : e.bx) + 8, y0 = cy + s * 10, y1 = e.ey === undefined ? y0 + s * 60 : e.ey, a = Math.min(y0, y1), H = Math.abs(y1 - y0);
      if (st === 1) {
        const b = .5 + .5 * Math.sin(t * (12 + k * 26)); g.globalAlpha = (.12 + .2 * k) * (.6 + .4 * b); g.fillStyle = '#ff8a3c'; g.fillRect(bx - 6, a, 12, H); g.globalAlpha = .35 + .5 * k; g.strokeStyle = '#ff6a3c'; g.lineWidth = 1.3; g.setLineDash([5, 6]); g.lineDashOffset = -t * 70 * s; g.beginPath(); g.moveTo(bx - 6, y0); g.lineTo(bx - 6, y1); g.moveTo(bx + 6, y0); g.lineTo(bx + 6, y1); g.stroke(); g.setLineDash([]);
        g.globalAlpha = .6 + .4 * b; g.lineWidth = 1.8; objE(g, bx, y1 - s, 11 - k * 4, 3 - k); objS(g, '#ff6a3c', 1.8); g.globalAlpha = 1; if (k > .5) bossABolt(g, bx, y1, bx + (hash2(id, Math.floor(t * 20)) - .5) * 10, y1 - s * 22 * (k - .4), 3, 4, id, t, '#ff9a4c', .7); objGlow(g, bx, y1 - s * 2, 9 + k * 9, '#ff7a3c', .3 + .4 * k); objLight(bx, y1 - s * 4, 28, '#ff8a4c', .4);
      } else {
        g.save(); objAdd(g); g.globalAlpha = .16; g.fillStyle = '#ff8a3c'; g.fillRect(bx - 6, a, 12, H); g.restore(); bossABolt(g, cx, y0, bx - 1, y1, 5, 8, id + 1, t, '#ff7a2c', .9); bossABolt(g, cx, y0, bx, y1, 5, 9, id, t, '#ff7a2c', 2.2); objHalo(g, bx, y1 - s * 3, 18, '#ffc070', .8); objLight(bx, y1, 50, '#ffc890', .7);
        const q = clamp(e.tm / .2, 0, 1); g.globalAlpha = 1 - q * .6; objE(g, bx, y1 - s, 7 + q * 14, 2 + q * 3); objS(g, '#ffffff', 2.2 - q); g.globalAlpha = 1;
      }
    }
    // the string: pale rope, two bows, a glint that runs down to the peg. Sagging = off duty, humming tight = charged
    if (rope) {
      const x0 = cx, y0 = cy + s * 2, x1 = e.gx, y1 = e.loose ? e.gy : e.gy - s * 7, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, hum = lit ? Math.sin(t * 90) * .9 : 0, sag = (st === 3 ? 7 * Math.sin(Math.min(1, e.tm / .55) * Math.PI) : lit ? 0 : 2 + Math.sin(t * 1.7 + id)) + hum, mx = (x0 + x1) / 2 + (e.loose ? Math.sin(t * 2 + id) * 7 : -dy / L * sag * .5), my = (y0 + y1) / 2 + s * sag;
      if (!e.loose) { g.save(); g.translate(e.gx, e.gy); g.scale(1, s); g.rotate((dx > 0 ? 1 : -1) * .16 + (lit ? Math.sin(t * 70) * .03 : 0)); put(g, pegS(), -8, -15); g.restore(); }
      g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); objS(g, 'rgba(20,16,44,.85)', 3.2); objS(g, st === 3 ? '#cfc8cc' : lit ? '#ffe98a' : '#fff4dc', 1.7);
      const u = (t * .55 + id * .37) % 1.6; if (u < 1 && !lit) { g.beginPath(); for (let i = 0; i <= 3; i++) { const q = clamp(u - .06 + i * .04, 0, 1); g.lineTo(Q(x0, mx, x1, q), Q(y0, my, y1, q)); } objS(g, '#ffffff', 2.4); }
      if (lit) for (let i = 0; i < 3; i++) { const q = (t * 2.4 + i / 3) % 1, X = Q(x0, mx, x1, q), Y = Q(y0, my, y1, q); objSparkle(g, X, Y, 3.4, '#ffffff'); }
      const a = Math.atan2(dy, dx); for (const [q, f] of [[.4, 0], [.72, 2]]) { g.save(); g.translate(Q(x0, mx, x1, q), Q(y0, my, y1, q)); g.rotate(a + Math.PI / 2 + Math.sin(t * 3 + f + id) * .3); putC(g, bow(st === 3 ? 2 : lit ? 1 : 0), 0, 0, .92); g.restore(); }
      objLight(x1, y1, 22, '#cfe0ff', .5);
    }
    // ribbon tail: it blows away from the peg
    const lean = e.gx === undefined ? 0 : clamp((e.gx - x - 8) / 40, -1, 1), vx = clamp((e.x - e.px) * 1.2, -1, 1), limp = st === 3 ? Math.sin(Math.min(1, e.tm / .55) * Math.PI) : 0, rot = dead ? 0 : -lean * .16 * s + Math.sin(t * 2.1 + id) * .09 + vx * .12 + limp * .5 * (lean < 0 ? -1 : 1) + (lit ? Math.sin(t * 61) * .05 * (1 + k) : 0);
    g.save(); g.translate(cx, cy); if (s < 0) g.scale(1, -1); g.rotate(rot * s);
    g.lineCap = g.lineJoin = 'round'; const n = 7, tx = [], ty = []; let ax = 0, ay = 11; for (let i = 0; i < n; i++) { tx.push(ax); ty.push(ay); const w = Math.sin(t * (lit ? 9 : 4.2) - i * .95 + id) * (.45 + i * .07) * (1 - limp * .7) - lean * .55 * (1 - limp) - vx * .3; ax += Math.sin(w) * 3.7; ay += Math.cos(w) * 3.7; }
    if (!dead) { g.beginPath(); g.moveTo(tx[0], ty[0]); for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(tx[i], ty[i], (tx[i] + tx[i + 1]) / 2, (ty[i] + ty[i + 1]) / 2); objS(g, ED, 2.6); objS(g, m === 1 ? '#fff29a' : m === 2 ? '#aaa4aa' : '#fff4dc', 1.1); for (const i of [2, 4, 6]) { g.save(); g.translate(tx[i], ty[i]); g.rotate(-Math.atan2(tx[i] - tx[i - 1], ty[i] - ty[i - 1])); putC(g, bow(m === 1 ? 1 : m === 2 ? 2 : i === 4 ? 0 : 0), 0, 0, 1 - i * .05); g.restore(); } }
    const pop = age < .16 ? 1 + Math.sin(age / .16 * Math.PI) * (st === 1 ? .2 : st === 2 ? .3 : .1) : 1, br = 1 + Math.sin(t * 2.6 + id) * .03; if (m === 1) objGlow(g, 0, -2, 20 + k * 10, '#ffd83a', .55 + .3 * k); g.save(); g.scale(pop * br * (st === 3 ? .92 : 1), pop * (2 - br) * (st === 3 ? 1.03 : 1)); putC(g, cloth(m), 0, 0);
    // the face sits on the cross of the spars
    foeLook(W, cx, cy, 1); foeLY *= s; const wake = foeBlink(t, id); if (st === 2 && !dead) { for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 5.2, -5.6); g.lineTo(q * 2, -3.6); g.lineTo(q * 5.2, -1.8); objS(g, ED, 1.4); } objE(g, 0, 2, 2.6, 2.8); objInk(g, '#ffffff', ED, 1.4); }
    else if (st === 3) { for (const q of [-1, 1]) { g.beginPath(); for (let i = 0; i < 9; i++) { const a = i * .9 + t * 8 * q, r = i * .24; g.lineTo(q * 3.6 + Math.cos(a) * r, -3.8 + Math.sin(a) * r); } objS(g, ED, 1); } g.beginPath(); g.moveTo(-2.4, 2.2); g.quadraticCurveTo(-1.2, .8, 0, 2); g.quadraticCurveTo(1.2, 3.2, 2.4, 1.8); objS(g, ED, 1.2); }
    else { const r = lit ? 2.9 : 2.5, o = lit ? 1 : Math.min(wake, .62); for (const q of [-1, 1]) { foeEye(g, q * 3.6, -3.8, r, o, ED); if (!dead && !lit && o > .3) { objE(g, q * 3.6, -5.2, r + .3, 1.7); objF(g, q < 0 ? CL[0][0] : CL[0][1]); objL(g, q * 3.6 - r, -4.5, q * 3.6 + r, -4.5, ED, 1); } if (lit) foeBrow(g, q * 3.6, -7.6, 2.1, q * -.9, ED, 1.3); }
      if (lit) { g.beginPath(); g.moveTo(-3.2, 1.6); for (let i = 0; i < 6; i++) g.lineTo(-2.1 + i * 1.06, i & 1 ? 2.9 : .9); objS(g, ED, 1.2); } else if (dead) { objE(g, 0, 1.8, 1.4, 1.7); objF(g, ED); } else { g.beginPath(); g.moveTo(-1.8, 1); g.quadraticCurveTo(.2, 2.8, 2, .8); objS(g, ED, 1.2); } if (!lit) { g.globalAlpha = .5; for (const q of [-1, 1]) { objE(g, q * 5.6, -.8, 1.3, .8); objF(g, '#ff8a9c'); } g.globalAlpha = 1; } }
    g.restore();
    if (lit) for (let i = 0; i < (st === 2 ? 4 : 2); i++) { const h = hash2(i + id, Math.floor(t * 11)); if (h > .3) { const a = h * TAU * 3; bossABolt(g, Math.cos(a) * 9, Math.sin(a) * 9 - 2, Math.cos(a + .9) * 14, Math.sin(a + .9) * 14 - 2, 2.4, 4, i + id, t, '#ffe23a', .8); } }
    if (st === 3 && !dead) { const q = (e.tm / .55) % 1; for (let i = 0; i < 2; i++) { g.globalAlpha = (1 - q) * .55; objC(g, (i ? 4 : -3) + q * 3, -8 - q * 12 - i * 3, 2 + q * 2.6); objF(g, '#cfcad6'); } g.globalAlpha = 1; }
    g.restore(); if (fz) foeIce(g, e, x, y); objLight(cx, cy, lit ? 60 : 44, lit ? '#ffe27a' : '#a8c4e8', lit ? .8 : .6);
  };
}
