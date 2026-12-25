// ============================================================================
// gfx/foes_trench.js : who lives in the Midnight Trench (sim/deep5.js)
//   angler  an old glutton with an enormous underbite who pretends to be asleep behind his own little lamp.
//           Dark as the water while he waits; the moment the lamp stands still his eyes snap open, the throat
//           starts to glow and the whole fish becomes visible: that is the only thing on him that is red.
// Lamp, wisps and teeth are shared with Lady Lumen's Shadow: TRENCH_ART in boss_trench.js (loaded first).
// ============================================================================
// old friends down here: colours the ultramarine cannot swallow, and a limpet with a bead of living light for a hat
FOEC.trench = { p: ['#ffe2c8', '#ff9a6c', '#a43c4c'], q: ['#ffd6ee', '#f07ab8', '#86296e'], r: ['#f2ffc0', '#b4dc54', '#4c7430'] };
foeWear.trench = (g, ed) => {
  g.beginPath(); g.moveTo(-5.2, .4); g.quadraticCurveTo(-2.6, -2.2, -1.3, -6); g.lineTo(1.5, -6.2); g.quadraticCurveTo(2.8, -2.2, 5.2, .4); g.quadraticCurveTo(0, 1.8, -5.2, .4); g.closePath(); objInk(g, objG(g, -4, -5, 4, 1, '#fffbe8', '#e4dcc4', '#9a94a4'), ed, 1.8);
  g.lineCap = 'round'; for (const [a, b] of [[-.5, -3], [.3, .2], [1, 3.1]]) objL(g, a, -4.4, b, -.2, 'rgba(70,60,110,.5)', .7); objC(g, .1, -6.4, 1.5); objInk(g, '#d8ff9a', ed, 1.4); objC(g, -.3, -6.9, .5); objF(g, '#ffffff');
};
{
  const { bulb, ED, ez } = TRENCH_ART, EY = { id: '' };
  const ease = (W, e, k, to, sp) => { EY.id = k + e.id; return objEase(W, EY, to, sp); };
  // two coats of paint over the same shape: asleep he is a shadow in the water with a pale back (seen on a phone in the sun), awake a sea devil. Centre 21,18
  const SK = [{ b: ['#33449c', '#1f2a6c', '#0f1440'], rim: '#a4b6ff', spot: 'rgba(150,170,255,.22)', lip: '#4a5ab0', t: '#a4b0e4' }, { b: ['#9a62c4', '#5c2f86', '#2a1450'], rim: '#e2b4ff', spot: 'rgba(30,10,60,.38)', lip: '#b87ad8', t: '#fff8e2' }];
  const head = v => spr('agHead' + v, 42, 34, g => {
    const s = SK[v]; g.translate(21, 18); const out = () => { g.beginPath(); g.moveTo(10.4, -.4); g.quadraticCurveTo(11.4, -4.6, 7.4, -6.8); g.quadraticCurveTo(3, -10.6, -3, -9.4); g.quadraticCurveTo(-9.6, -7.6, -12, -1.4); g.quadraticCurveTo(-11, 4.4, -5, 6.2); g.lineTo(-2.4, 3); g.quadraticCurveTo(4, 1.6, 10.4, -.4); g.closePath(); };
    for (const [x, y, a, l] of [[-8.4, -6, -.95, 5], [-5, -8.4, -.6, 6.6], [-1, -9.4, -.3, 5.4]]) { g.save(); g.translate(x, y); g.rotate(a); objP(g, -2, 1.4, -.6, -l, 1.8, 1.4); objInk(g, s.b[1], ED, 1.7); g.restore(); }      // ragged back
    out(); objInk(g, objRG(g, 1, -6, 16, s.b[0], s.b[1], s.b[2]), ED, 2.3); g.save(); out(); g.clip(); for (const [x, y, r] of [[-6.4, -3.6, 1.7], [-3, -6.4, 1.2], [-8.4, .6, 1.2], [-4.6, .4, 1], [-1.6, -3, .9]]) { objC(g, x, y, r); objF(g, s.spot); } g.restore();
    g.lineCap = 'round'; g.beginPath(); g.moveTo(-10.6, -2.6); g.quadraticCurveTo(-7.4, -8, -1.6, -8.5); g.quadraticCurveTo(3.4, -8.6, 7, -5.8); objS(g, s.rim, 1); g.beginPath(); g.moveTo(-1.6, 2.5); g.quadraticCurveTo(4.6, 1.2, 10, -.7); objS(g, s.lip, 1.5);
  });
  const jaw = v => spr('agJaw' + v, 40, 32, g => {          // hinge at 20,12: a coal scuttle full of needles
    const s = SK[v]; g.translate(20, 12); const p = () => { g.beginPath(); g.moveTo(-4, -2.6); g.quadraticCurveTo(4, 1.4, 11.6, -.6); g.quadraticCurveTo(14.4, -3, 15.2, -2.2); g.quadraticCurveTo(16.4, 5.4, 9.4, 8.2); g.quadraticCurveTo(1, 10.6, -4.6, 5.4); g.quadraticCurveTo(-7, 1.4, -4, -2.6); g.closePath(); };
    for (const [x, l, q] of [[13.4, 6.4, .5], [10.4, 7.4, -.3], [7.2, 5.4, .2], [4.2, 5.8, -.4], [1.4, 3.8, 0]]) { objP(g, x - 1.5, 1, x + 1.4, .8, x + q, -l); objInk(g, s.t, ED, 1.5); }
    p(); objInk(g, objG(g, 0, -2, 2, 9, s.b[0], s.b[1], s.b[2]), ED, 2.3); g.lineCap = 'round'; g.beginPath(); g.moveTo(1, 7.2); g.quadraticCurveTo(7, 8.2, 12, 5); objS(g, s.rim, .9); g.beginPath(); g.moveTo(-1.6, .2); g.quadraticCurveTo(5, 2.4, 11.6, .6); g.quadraticCurveTo(13.6, -1, 14.8, -1.6); objS(g, s.lip, 1.5);
  });
  const fang = () => spr('agFang', 18, 10, g => { g.translate(2, 2); for (const [x, l] of [[1.6, 3.4], [4.8, 5], [8, 4], [11.4, 5.6]]) { objP(g, x - 1.4, .6 - x * .09, x + 1.4, .4 - x * .09, x + .4, l); objInk(g, '#fff8e2', ED, 1.4); } });
  const tail = (g, t, w, c) => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-4, -1.4 + w, -7, -6 + w * 2); g.quadraticCurveTo(-6.2, -2 + w * 2, -8.6, .2 + w * 2.4); g.quadraticCurveTo(-6, 1.4 + w * 2, -6.6, 5.4 + w * 2); g.quadraticCurveTo(-3.4, 2 + w, 0, 2); g.closePath(); objInk(g, c, ED, 1.9); };
  DRAW.angler = (g, e, W, x, y, t0) => {
    const K = objTK(W), fz = e.fz > 0, dead = e.dead || e.ko, id = Math.abs(e.id || 0) % 97, t = fz ? 4 + id : t0, st = dead ? 0 : e.st | 0, tm = Math.max(0, e.tm || 0), d = e.dir < 0 ? -1 : 1, cx = x + 10, cy = y + 7.5, lx = (e.lx || 0) * d, ly = e.ly || 0, warn = e.warn || .7, k = st === 1 ? clamp(tm / warn, 0, 1) : 0, lock = st === 1 && tm > warn - .3, P = W.P;
    foeKO = dead ? 1 : 0; foeLook(W, cx, cy, d); const [wx, wy] = dead ? [x + 10 + 14 * d, y - 5] : anglerLure(W, e), Lx = (wx - (e.x || 0) - 10) * d, Ly = wy - (e.y || 0) - 7.5, near = P && !dead && Math.hypot(P.x - x, P.y - y) < (e.rg || 7) * T * 1.5;
    const aw = dead ? 1 : fz ? (st ? 1 : 0) : ease(W, e, 'a', st ? 1 : 0, st === 1 ? 14 : 3), an = Math.atan2(ly, lx || .001), rot = dead ? 0 : ease(W, e, 'r', st === 1 || st === 2 || st === 3 ? an : 0, 13), op = dead ? .5 : st === 1 ? .12 + .74 * ez(k * 1.5) : st === 2 ? .92 - .1 * Math.sin(t * 40) : st === 3 ? .5 + .06 * Math.sin(t * 9) : 0;
    if (lock && !fz) {                                       // the line is fixed now: three marks run along it
      g.lineCap = g.lineJoin = 'round'; const L = (e.len || 6.5) * T; g.save(); g.translate(cx, cy); g.rotate(Math.atan2(e.ly || 0, e.lx || d)); for (let i = 0; i < 4; i++) { const q = (t * 2.6 + i / 4) % 1, X = 20 + q * (L - 14); g.globalAlpha = Math.sin(q * Math.PI) * .75; g.beginPath(); g.moveTo(X - 3, -3.6); g.lineTo(X + 1, 0); g.lineTo(X - 3, 3.6); objS(g, '#3a0a1c', 3.4); objS(g, '#ff9a6a', 1.6); } g.restore(); g.globalAlpha = 1;
    }
    g.save(); g.translate(cx, cy); if (d < 0) g.scale(-1, 1); if (st === 1) g.translate(-lx * ez(k) * 4, -ly * ez(k) * 4); if (lock) g.translate(Math.sin(t * 74) * .7, Math.sin(t * 61) * .5);
    if (st === 2 && V.fx > 0) { g.save(); g.rotate(rot); g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const q = (t * 4 + i * .27) % 1; g.globalAlpha = (1 - q) * .6; objL(g, -14 - q * 16, -7 + i * 3.6, -24 - q * 26, -7 + i * 3.6, '#d8c8ff', 1.2); } g.globalAlpha = 1; g.restore(); }
    // the rod stays where the lamp is, the fish turns under it
    const rx = 4.4 * Math.cos(rot) + 8 * Math.sin(rot), ry = 4.4 * Math.sin(rot) - 8 * Math.cos(rot); g.lineCap = 'round'; const rod = () => { g.beginPath(); g.moveTo(rx, ry); g.bezierCurveTo(rx + 1, ry - 9, Lx - 5, Ly - 9, Lx, Ly - 2.4); }; rod(); objS(g, ED, 3); rod(); objS(g, mix(SK[0].rim, '#d8a0ff', aw), 1.2);
    const br = Math.sin(t * 2 + id) * .025, sx = st === 2 ? 1.2 : 1 + br - k * .08, sy = st === 2 ? .86 : 1 - br + k * .1; g.save(); g.rotate(rot + (st === 3 ? Math.sin(t * 7) * .1 : st === 0 ? Math.sin(t * 1.7 + id) * .05 : 0)); g.scale(sx, sy);
    const sw = Math.sin(t * (st === 2 ? 26 : st === 4 ? 9 : 2.6) + id) * (st === 2 ? 1.6 : 1), c1 = mix(SK[0].b[1], SK[1].b[1], aw); g.save(); g.translate(-10.6, 1); tail(g, t, sw, c1); g.restore();
    if (op > .02) {                                          // the gullet: a furnace while he means it
      const up = -op * .34, dn = op * 1.02, ux = 10.4 * Math.cos(up) + .4 * Math.sin(up), uy = 10.4 * Math.sin(up) - .4 * Math.cos(up), vx = -3 + 13.4 * Math.cos(dn), vy = 2.2 + 13.4 * Math.sin(dn), hot = st === 1 ? k : st === 2 ? 1 : 0; g.beginPath(); g.moveTo(-3.6, 0); g.lineTo(ux - 1, uy); g.quadraticCurveTo(7.4, (uy + vy) * .5, vx - 1, vy); g.lineTo(-3, 5.4); g.closePath(); objF(g, '#5a0a26');
      if (hot && !dead) { g.globalAlpha = hot; g.save(); g.clip(); objC(g, -1, 2.4, 11); objF(g, '#c22a24'); objC(g, -1.4, 2.4, 8); objF(g, '#ff6a2e'); objC(g, -2, 2.4, 5); objF(g, '#ffd27a'); g.restore(); g.globalAlpha = 1; objGlow(g, 5, 3, 16, '#ff6a2e', .6 * hot); }
    }
    const J = v => { g.save(); g.translate(-3, 2.2); g.rotate(op * 1.02); put(g, jaw(v), -20, -12); g.restore(); }, H = v => { g.save(); g.rotate(-op * .34); if (op > .1 && v) put(g, fang(), -3.4, -.4); put(g, head(v), -21, -18); g.restore(); };
    if (aw < .99) { J(0); H(0); } if (aw > .01) { g.globalAlpha = aw; J(1); H(1); g.globalAlpha = 1; }
    g.save(); g.rotate(-op * .34);                            // eyes: shut, now and then one opens a crack to see whether you fell for it
    if (st === 0 && !dead) { const q = (t * .23 + id * .37) % 1, pk = near && q > .7 && q < .9 ? .42 : 0; g.lineCap = 'round'; for (const [X, Y, r, o] of [[7, -4.2, 1.6, 0], [2.6, -4.4, 2.3, pk]]) if (o) { objE(g, X, Y + .5, r, r * o); objF(g, '#ffe9a0'); objC(g, X + foeLX * .9, Y + .5, .9); objF(g, '#160b20'); g.beginPath(); g.moveTo(X - r, Y - .1); g.quadraticCurveTo(X, Y - r * .5, X + r, Y - .1); objS(g, SK[0].rim, .9); } else { g.beginPath(); g.moveTo(X - r, Y); g.quadraticCurveTo(X, Y + r * .8, X + r, Y); objS(g, SK[0].rim, 1); } }
    else if (st === 3) for (const [X, Y, r] of [[7, -4.4, 1.9], [2.4, -4.6, 2.6]]) { objC(g, X, Y, r); objInk(g, '#fff6e0', ED, 1.2); g.beginPath(); for (let i = 0; i < 12; i++) { const q = i * .85 + t * 9; g.lineTo(X + Math.cos(q) * r * i / 14, Y + Math.sin(q) * r * i / 14); } objS(g, ED, .7); }
    else { const mad = st === 1 || st === 2, o = mad ? 1 : st === 4 ? .55 : 1; foeEye(g, 7, -4.4, 1.8 + k * .3, o, ED, mad ? '#ff5a24' : '#ffc85a'); foeEye(g, 2.4, -4.6, 2.5 + k * .4, o, ED, mad ? '#ff5a24' : '#ffc85a'); if (!dead) { foeBrow(g, 7.4, -7, 1.7, -.6, ED, 1.6); foeBrow(g, 1.8, -7.6, 2.5, 1, ED, 1.6); } if (mad) objGlow(g, 4, -4.6, 9, '#ff7a2e', .55); }
    g.restore(); g.save(); g.translate(-3.4, 2.4); g.rotate(.6 + Math.sin(t * (st === 2 ? 20 : 4) + id) * .4); objE(g, -2.6, .4, 3.8, 1.9); objInk(g, mix(SK[0].b[0], SK[1].b[0], aw), ED, 1.6); g.restore(); g.restore();
    const hot = st === 1 ? Math.min(1, k * 4) : st === 2 ? .8 : 0, dim = dead || st > 2 ? .45 : 1; bulb(g, Lx, Ly, 1, t, hot, dim, st === 0 ? Math.cos(t * 2.5 + (e.ph || 0)) * .3 : 0); if (st === 1 && tm < .3) { const q = tm / .3; g.globalAlpha = 1 - q; objC(g, Lx, Ly, 4 + q * 16); objS(g, '#fff0c0', 2.4 * (1 - q) + .4); g.globalAlpha = 1; }
    if (st === 3 && !dead) for (let i = 0; i < 3; i++) { const q = t * 5 + i * TAU / 3; objSparkle(g, 3 + Math.cos(q) * 10, -14 + Math.sin(q) * 2.6, 2.9, '#ffe27a'); }
    g.restore(); if (fz) foeIce(g, e, x, y); if (dead) return;
    light(wx, wy, st === 1 ? 52 : st > 2 ? 26 : 40, hot ? '#ffa05a' : '#dcffa0', (.55 + .35 * hot) * (fz ? .5 : 1)); if (st || fz) light(cx, cy, 46, st === 3 || st === 4 || fz ? '#8a5cc8' : '#ff8a5a', st === 1 || st === 2 ? .7 : .55); else light(cx, cy, 34, '#4a58b4', .5);
  };
}
