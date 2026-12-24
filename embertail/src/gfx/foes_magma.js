// ============================================================================
// gfx/foes_magma.js : who lives in the Magma Heart (sim/deep4.js)
//   magmite  a furious little ember who wears a cold flat stone for a hat and stamps about in a temper.
//            Bright and flaming at the sides = burns. The hat is grey, flat and cold: that is where you land.
//            Put out, he is a block that snores; when his cracks begin to glow he is about to wake up.
//   magFoot  what his temper leaves on the floor
// Everything is private to this block.
// ============================================================================
// old friends dress for the heat: cool colours that the red rock cannot swallow, and a welder's visor pushed up
FOEC.magma = { p: ['#d4f6ff', '#5cb4dc', '#235478'], q: ['#ecdcff', '#a47ee2', '#4c3090'], r: ['#d0ffe4', '#4ecb96', '#1a665a'] };
foeWear.magma = (g, ed) => {
  g.beginPath(); g.moveTo(-5.4, .2); g.quadraticCurveTo(-5.2, -5.6, 0, -5.8); g.quadraticCurveTo(5.2, -5.6, 5.4, .2); g.quadraticCurveTo(0, 1.6, -5.4, .2); g.closePath(); objInk(g, objG(g, 0, -6, 0, 1, '#ffd88a', '#c88438', '#7a451c'), ed, 1.8); objR(g, -3.7, -4.3, 7.4, 3, 1.4); objInk(g, objG(g, 0, -4, 0, -1, '#d8fbff', '#2fb8e0'), ed, 1.4); g.lineCap = 'round'; objL(g, -2, -3.5, .2, -3.5, '#ffffff', .8);
};
{
  const ED = '#2a0a10', HOT = ['#fffbd8', '#ffd45a', '#ff8a1e', '#d8340c'], ST = ['#ded8e2', '#a29aac', '#6a6276', '#3c3546'], fr = v => v - Math.floor(v);
  // the hat: a flat slab, chipped, with a lighter tread on top. Feet of the hat at 0,0 (its underside)
  const cap = () => spr('mgCap', 28, 15, g => {
    g.translate(14, 11); objP(g, -10.4, -.6, -9.8, -5.6, -8.2, -7.4, 7.6, -7.6, 9.6, -6, 10.4, -1.2, 8.4, .8, 3.4, .2, .6, 1.4, -4, .4, -8.2, 1); objInk(g, objG(g, 0, -8, 0, 1.4, ST[0], ST[1], ST[2], ST[3]), ED, 2.3); g.save(); g.clip();
    objP(g, -11, -5.6, -8.4, -8, 8, -8, 10.6, -5.4, 6, -5, 1, -5.8, -5, -4.9); objF(g, '#f2eef4'); objP(g, 5, 2, 7, -4.8, 11, -6, 11, 2); g.globalAlpha = .35; objF(g, ST[3]); g.globalAlpha = 1; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-6.4, -5); g.lineTo(-5, -2.6); g.lineTo(-6, -.6); g.moveTo(2.6, -5.4); g.lineTo(3.6, -3.4); objS(g, 'rgba(42,20,40,.65)', .9); for (const [x, y, r] of [[-2, -2.8, .8], [.8, -1.4, .6], [-8.2, -2.6, .6], [6.6, -2.6, .8]]) { objC(g, x, y, r); objF(g, 'rgba(42,20,40,.4)'); } g.restore(); objL(g, -7.8, -6.7, 7, -6.9, '#ffffff', 1);
  });
  const body = () => spr('mgBody', 26, 22, g => {        // a coal of living fire. centre 13,11
    g.translate(13, 11); g.beginPath(); g.moveTo(-8, -4.6); g.bezierCurveTo(-10.4, 0, -9.6, 6.4, -4, 7); g.quadraticCurveTo(0, 7.8, 4, 7); g.bezierCurveTo(9.6, 6.4, 10.4, 0, 8, -4.6); g.quadraticCurveTo(0, -8.4, -8, -4.6); g.closePath(); objInk(g, objRG(g, 1, 1.4, 11.6, HOT[0], HOT[1], HOT[2], HOT[3]), ED, 2.3); g.save(); g.clip();
    for (const p of [[-10, -1, -6.4, 0, -5.4, 3.4, -7, 6, -11, 5], [10, 1, 7, 2, 6.6, 5, 9, 8, 12, 5], [-3, 8.4, -2, 6, 1.6, 6.2, 3, 8.6]]) { objP(g, ...p); objF(g, 'rgba(90,20,16,.85)'); } objE(g, -4.6, -3, 3, 1.4, -.4); objF(g, 'rgba(255,255,255,.75)'); g.restore();
  });
  const rock = () => spr('mgRock', 26, 22, g => {        // the same coal, gone out
    g.translate(13, 11); objP(g, -8.4, -6, -9, 5.4, -7.4, 7.4, 7.2, 7.4, 9, 5.6, 8.4, -6); objInk(g, objG(g, 0, -7, 0, 8, ST[1], ST[2], ST[3]), ED, 2.3); g.save(); g.clip(); objP(g, 4, -8, 5.4, 9, 11, 9, 11, -8); objF(g, 'rgba(30,20,44,.3)'); objP(g, -10, -8, -10, 9, -7, 9, -6.4, -8); objF(g, 'rgba(255,255,255,.18)'); objP(g, -10, 5.4, -3, 4.6, 4, 5.6, 11, 4.6, 11, 9, -10, 9); objF(g, 'rgba(30,20,44,.32)'); g.restore();
  });
  const CRK = [[-8, 4.4, -5.4, 2.8, -5.8, .4, -3.4, -1.4], [8, -1.2, 5.6, .4, 6, 3, 3.4, 4.6, 3.6, 7], [-3, 7, -2, 4.8, .8, 4.2], [-1.4, -6, -.2, -4, -1.2, -2.8]];
  const cracks = hot => spr('mgCrk' + hot, 26, 22, g => { g.translate(13, 11); g.lineCap = g.lineJoin = 'round'; for (const p of CRK) { const l = () => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); }; if (hot) { l(); objS(g, HOT[3], 2.6); l(); objS(g, HOT[2], 1.6); l(); objS(g, HOT[0], .7); } else { l(); objS(g, 'rgba(30,14,34,.75)', 1); } } });
  const foot = hot => spr('mgFt' + hot, 13, 9, g => { g.translate(6, 7); g.beginPath(); g.moveTo(-3.4, 0); g.quadraticCurveTo(-4.2, -4.4, -.4, -4.8); g.quadraticCurveTo(4.6, -4.4, 5, 0); g.closePath(); objInk(g, hot ? objG(g, 0, -5, 0, 0, '#c2401a', '#ff9a2c') : objG(g, 0, -5, 0, 0, ST[1], ST[2]), ED, 2); if (hot) objL(g, -2.8, -.4, 4.4, -.4, '#ffe9a0', .9); });
  const flameC = ['#ff4a12', '#ff9a24', '#ffe680'];
  DRAW.magmite = (g, e, W, x, y, t0) => {
    objTK(W); const dead = e.dead || e.ko, fz = e.fz > 0, id = Math.abs(e.id || 0) % 97, t = fz ? 3 + id : t0, st = dead ? 0 : e.st | 0, d = e.dir < 0 ? -1 : 1, step = e.step || .46, q = dead ? .7 : clamp((e.q || 0) / step, 0, 1), age = objSince(W, e, st ? 1 : 0), par = Math.round(((e.tm || 0) - (e.q || 0)) / (Math.ceil(step / DT - 1e-6) * DT)) & 1;
    foeKO = dead ? 1 : 0; foeLook(W, x + 8, y + 7, d); g.save(); g.translate(x + 8, y + 15); if (e.up) { g.translate(0, -15); g.scale(1, -1); foeLY *= -1; }
    const sl = e.slope && !dead ? tAt(W, Math.floor((x + 8) / T), Math.floor((y + 14) / T)) : 0, r = objEase(W, e, sl === SLR ? -.6 : sl === SLL ? .6 : 0, 12); if (Math.abs(r) > .01) g.rotate(r); if (!dead && e.gr) { objE(g, 0, .4, 10.4, 1.6); objF(g, 'rgba(20,4,8,.4)'); }
    if (d < 0) g.scale(-1, 1);
    if (!st) {
      // knee up on the first half of the step, whole weight down on the second
      const up = q < .55 ? Math.sin(q / .55 * Math.PI * .5) : 1 - Math.min(1, (q - .55) / .07), slam = q >= .55 ? Math.max(0, 1 - (q - .55) / .3) : 0, sq = 1 + slam * .16 - up * .07, sy = 1 - slam * .17 + up * .09, by = -up * 1.6, tilt = -up * .13 + slam * .07;
      objGlow(g, 0, -7, 22, '#ff7a1e', .5 + .1 * Math.sin(t * 9 + id)); if (!dead) for (const [X, Y, w, h, s] of [[-9.6, -.6, 6.4, 11, 1], [-8.4, -5, 5.6, 12, 2.7], [9.4, -.6, 6.2, 10, 4.2], [8.4, -5, 5.4, 11.5, 5.6]]) { g.save(); g.translate(X * sq, Y + by); g.rotate((X < 0 ? -1 : 1) * .42 - .16); objFlame(g, 0, 2, w, h * (.82 + .24 * Math.sin(t * 12 + s * 3 + id)), t + s + id, flameC); g.restore(); }
      const F = (X, l) => { g.save(); g.translate(X + l * 1.6, -l * 5.4); g.rotate(-l * .5); put(g, foot(1), -6, -7); g.restore(); }; if (dead) { g.save(); g.translate(0, -13); g.rotate(Math.PI); F(-4, .2 + .2 * Math.sin(t * 20)); F(3, .2 - .2 * Math.sin(t * 20)); g.restore(); } else F(par ? 2.6 : -4.6, up);
      g.save(); g.translate(0, by - 1.4); g.rotate(tilt); g.scale(sq, sy); putC(g, body(), 0, -6);
      foeEye(g, -1.8, -7.6, 2.5, dead ? 1 : foeBlink(t, id), ED); foeEye(g, 4.6, -7.6, 2.5, dead ? 1 : foeBlink(t, id), ED); if (dead) { objE(g, 1.6, -2.8, 1.6, 2); objF(g, ED); } else { g.beginPath(); g.moveTo(-2, -2); g.quadraticCurveTo(1.6, -5 + slam, 5.4, -2); g.quadraticCurveTo(1.6, -1.2 + slam * 2.4, -2, -2); g.closePath(); objF(g, ED); g.beginPath(); for (const X of [-.2, 1.7, 3.6]) { g.moveTo(X - .8, -3.4 + Math.abs(X - 1.7) * .25); g.lineTo(X, -2 + slam); g.lineTo(X + .8, -3.4 + Math.abs(X - 1.7) * .25); } objF(g, '#fff6d8'); }
      g.save(); g.translate(0, -9.4 - Math.max(0, slam - .55) * 5 - up * .6); g.rotate(.05 - up * .06); g.scale(1 / Math.sqrt(sq), 1); put(g, cap(), -14, -11); g.restore();          // the hat comes down over his brows, and jumps when he stamps
      g.restore(); if (!dead) F(par ? -4.6 : 2.6, 0); if (slam > .4) for (const s of [-1, 1]) { const k = 1 - slam; g.globalAlpha = Math.min(1, slam * 1.3); for (let i = 0; i < 3; i++) { objC(g, s * (8 + k * (16 + i * 7)), -1.5 - i * 1.6 - k * (12 - i * 2) + k * k * 14, 1.5 - i * .3); objF(g, i ? '#ffd45a' : '#ff8a1e'); } g.globalAlpha = 1; }
    } else {
      const c = e.cool || 8, k = st === 2 ? clamp((e.tm - (c - 1)) / 1, 0, 1) : 0, sh = k ? Math.sin(t * (50 + k * 40)) * (.3 + k * 1.1) : 0, p = age < .22 ? 1 + Math.sin(age / .22 * Math.PI) * .16 : 1, br = Math.sin(t * 1.7 + id) * .012, pu = k ? .55 + .45 * Math.sin(t * (10 + k * 26)) : 0;
      if (k) objGlow(g, 0, -7, 16 + k * 12, '#ff7a1e', k * .8 * pu); g.translate(sh, 0); g.scale(p, 2 - p + br); put(g, foot(0), -10.6, -7); put(g, foot(0), -3.4, -7); putC(g, rock(), 0, -7.4); putC(g, cracks(0), 0, -7.4); if (k) { g.globalAlpha = Math.min(1, .25 + k) * (.6 + .4 * pu); putC(g, cracks(1), 0, -7.4); g.globalAlpha = 1; }
      if (k > .3) for (const X of [-1.8, 4.6]) { objE(g, X, -7.4, 2.4, 2.4 * Math.min(1, (k - .3) * 3)); objInk(g, k > .8 ? '#fff0a8' : '#ff9a2c', ED, 1.5); objC(g, X + foeLX, -7.4, .9); objF(g, ED); } else for (const X of [-1.8, 4.6]) { g.beginPath(); g.moveTo(X - 2.3, -7.8); g.quadraticCurveTo(X, -5.6, X + 2.3, -7.8); g.lineCap = 'round'; objS(g, ED, 1.4); } g.beginPath(); g.moveTo(.2, -3); g.quadraticCurveTo(1.4, k ? -4.4 : -3.6, 2.8, -3); objS(g, ED, 1.2);
      g.save(); g.translate(0, -8.6 - (age < .2 ? Math.sin(age / .2 * Math.PI) * 3 : 0)); put(g, cap(), -14, -11); g.restore();
      if (age < .9 || k > .35) for (let i = 0; i < 4; i++) { const u = fr(t * 1.1 + i / 4), a = k > .35 ? k * .6 : 1 - age / .9; g.globalAlpha = a * (1 - u) * .8; objC(g, (i - 1.5) * 5 + Math.sin(u * 6 + i) * 2, -14 - u * 15, 2 + u * 3.4); objF(g, k > .35 ? '#ffd8b0' : '#f2f6ff'); } else { const u = fr(t * .45 + id * .2); if (u < .7) { g.globalAlpha = Math.sin(u / .7 * Math.PI) * .75; objC(g, 7.4 + u * 7, -7 - u * 9, .8 + u * 1.7); objS(g, '#f4f0fa', 1); } } g.globalAlpha = 1;
    }
    g.restore(); if (fz) foeIce(g, e, x, y); objLight(x + 8, y + 8, st === 1 ? 36 : 56, st === 1 ? '#a8a0c0' : '#ff9a3c', st === 1 ? .6 : .75);
  };

  // a print: sole and three toes. Hot = glowing pool with little flames, fading = dark crust, harmless
  const PR = g => { g.beginPath(); g.ellipse(-1.6, 0, 5.6, 2, 0, 0, TAU); for (const [X, Y] of [[5, -1.3], [6.4, .3], [4.8, 1.6]]) { g.moveTo(X + 2.1, Y); g.ellipse(X, Y, 2.1, 1.1, 0, 0, TAU); } };
  const print = m => spr('mgPr' + m, 24, 9, g => { g.translate(12, 4.5); PR(g); if (m) { objInk(g, '#4a3038', 'rgba(32,12,18,.9)', 1.8); objE(g, -1.6, 0, 3.2, .9); objF(g, '#6e4a4a'); } else { objInk(g, objRG(g, -1, 0, 8, '#fffbd0', '#ffc23c', '#ff6a14'), '#8a1c08', 2.2); objE(g, -2, -.3, 3.2, .8); objF(g, '#ffffff'); } });
  DRAW.magFoot = (g, e, W, x, y, t) => {
    objTK(W); const cx = x + 7, c = Math.floor(cx / T), dn = sol(W, c, Math.floor((y + 9) / T)) || oneway(W, c, Math.floor((y + 9) / T)), u = !dn && sol(W, c, Math.floor((y - 5) / T)) ? -1 : 1, id = Math.abs(e.id || 0) % 97, fade = e.st ? clamp((e.life - e.tm) / .45, 0, 1) : 1, born = Math.min(1, e.tm / .1), d = id & 1 ? 1 : -1;
    g.save(); g.translate(cx, u > 0 ? y + 4.6 : y + .4); g.scale(d, u);
    if (e.st) { g.globalAlpha = fade; putC(g, print(1), 0, 0); for (let i = 0; i < 2; i++) { const q = fr(t * 1.2 + i * .5 + id * .3); g.globalAlpha = fade * (1 - q) * .5; objC(g, (i ? 3 : -3) + q * 2, -2 - q * 10, 1.2 + q * 2); objF(g, '#8a7a84'); } }
    else { const s = born * (1 + .1 * Math.sin(t * 10 + id)); objGlow(g, 0, -1, 15, '#ff6a14', .75); for (let i = 0; i < 3; i++) objFlame(g, -5 + i * 4.8, .4, 4.4, (5 + 2.6 * hash2(i, id)) * born * (.75 + .3 * Math.sin(t * 13 + i * 2 + id)), t + i + id, flameC); g.save(); g.scale(s, 1); putC(g, print(0), 0, 0); g.restore(); }
    g.restore(); if (!e.st) objLight(cx, y + 2, 34, '#ff8a2c', .7);
  };
}
