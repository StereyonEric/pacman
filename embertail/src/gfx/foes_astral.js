// ============================================================================
// gfx/foes_astral.js : the people of the Astral Sea (sim/land14.js)
//   moonjelly  a plump glass moon to bounce on, with strings that end in embers
//   orbiter    a spoilt little planet under its cushion, holding its moons on strings
//   orbmoon    such a moon: a hot, spiky temper while it is held, a cheerful comet once it is free
//   cometpup   a pup with a slab of ice for a back and a flame for a tail (puptail: what the tail leaves behind)
//   voidling   a drop of night in magnet boots. The bead on its head hangs towards the side it will fall to
// Origin of a creature is its feet, facing +x, as in foes.js. Everything is private to this block.
// ============================================================================
// old friends dress for the voyage: peach walkers, moon-gold cousins, orchid flyers, a ringed planet on a spring for each
FOEC.astral = { p: ['#ffe0cc', '#ff9c78', '#a4425e'], q: ['#fff6cc', '#f0cc58', '#9a6632'], r: ['#f8d4ff', '#cc86f0', '#6c3aa4'] };
foeWear.astral = (g, ed) => {
  g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, .8); g.lineTo(-1.1, -.4); g.lineTo(1.1, -1.4); g.lineTo(-.4, -2.6); objS(g, ed, 2.8); objS(g, '#e4ecff', 1.2); objC(g, 0, -5.6, 2.8); objInk(g, objRG(g, -1, -6.8, 5, '#eafff8', '#6adccc', '#22688c'), ed, 1.8);
  g.beginPath(); g.ellipse(0, -5.6, 5, 1.7, -.3, -.15, Math.PI + .15); objS(g, ed, 2.7); objS(g, '#fff0c4', 1.3);
};
// upside-down gravity sends the old walkers strolling along the ceiling (e.up): turn their pictures over as well
for (const k of ['grub', 'burr', 'hopper', 'roller', 'spitter', 'ram', 'shade']) if (EN[k] && EN[k].walker && DRAW[k]) { const f = DRAW[k]; DRAW[k] = (g, e, W, x, y, t) => { if (!e.up) return f(g, e, W, x, y, t); g.save(); g.translate(0, 2 * y + (e.h || EN[k].h)); g.scale(1, -1); f(g, e, W, x, y, t); g.restore(); }; }
{
  const ED = '#0f0a30', HOT = ['#fff0b0', '#ff7a2e', '#e0321e'], fr = v => v - Math.floor(v), ez = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const dot = (g, x, y, r, c) => { objC(g, x, y, r > 0 ? r : 0); objF(g, c); };
  const limb = (g, c, w, x0, y0, kx, ky, x1, y1) => { g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(kx, ky, x1, y1); objS(g, ED, w + 1.9); objS(g, c, w); };
  const arcEye = (g, x, y, r, s, w = 1.1) => { g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x, y - r * 1.5 * s, x + r, y); objS(g, ED, w); };      // a closed eye: s 1 = smiling, -1 = asleep
  const lash = (g, x, y, r, a, c) => { g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r * 1.15, y + a); g.quadraticCurveTo(x, y - r * .5, x + r * 1.15, y + a); objS(g, c, 1.3); };
  const zz = (g, x, y, t) => { for (let i = 0; i < 2; i++) { const q = fr(t * .5 + i * .5), s = 1 + q * 1.7, X = x + q * 5 + Math.sin(q * 7) * 1.4, Y = y - q * 13; g.globalAlpha = Math.sin(q * Math.PI); g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(X - s, Y - s); g.lineTo(X + s, Y - s); g.lineTo(X - s, Y + s); g.lineTo(X + s, Y + s); objS(g, ED, 2.4); objS(g, '#e8f4ff', 1.1); } g.globalAlpha = 1; };
  // o.flip turns the picture over with e.up · o.face 0 = never mirrored · o.pre paints in world space first · o.walk leans into slopes
  function reg(type, f, o) {
    DRAW[type] = (g, e, W, x, y, t0) => {
      const w = e.w || EN[type].w, h = e.h || EN[type].h, d = o.face === 0 || e.dir >= 0 ? 1 : -1, fz = e.fz > 0, id = Math.abs(e.id || 0) % 97, t = fz ? 7.3 + id : t0; objTK(W); foeKO = e.dead || e.ko ? 1 : 0; foeW = W; foeLook(W, x + w / 2, y + h * .4, d);
      if (o.pre && !foeKO) { g.save(); o.pre(g, e, W, x, y, t, id); g.restore(); }
      g.save(); g.translate(x + w / 2, y + h); if (o.flip && e.up) { g.translate(0, -h); g.scale(1, -1); foeLY *= -1; }
      if (o.walk && !foeKO) { const q = e.slope ? tAt(W, Math.floor((x + w / 2) / T), Math.floor((y + h - 1) / T)) : 0, r = objEase(W, e, q === SLR ? -.68 : q === SLL ? .68 : 0, 14); if (Math.abs(r) > .01) g.rotate(r); if (e.gr) { objE(g, 0, .4, w * .6, 1.5); objF(g, 'rgba(8,4,34,.34)'); } }
      if (d < 0) g.scale(-1, 1); f(g, e, t, id, x * d, W, x, y); g.restore(); if (fz) foeIce(g, e, x, y); if (!objLite) light(x + w / 2, y + h / 2, 36 + w, o.lc, .6);
    };
  }

  // ---------------------------------------------------------------- MOONJELLY
  const bellP = g => { g.beginPath(); g.moveTo(-12.4, 1); g.bezierCurveTo(-13.4, -7.8, -7.4, -12.6, 0, -12.6); g.bezierCurveTo(7.4, -12.6, 13.4, -7.8, 12.4, 1); for (let i = 0; i < 5; i++) { const x = 12.4 - (i + 1) * 4.96; g.quadraticCurveTo(x + 2.48, 4.6, x, 1); } g.closePath(); };
  const bell = () => spr('asBell', 34, 24, g => {          // centre of its rim at 17,17
    g.translate(17, 17); bellP(g); objInk(g, objRG(g, -3.4, -9.4, 21, '#f0ffff', '#9af6ff', '#35c8ee', '#1f74d0', '#2c3a9e'), ED, 2.5); g.save(); bellP(g); g.clip();
    for (const [x, y, a, b] of [[-8.2, -5.2, 2.1, 1.7], [8, -6.8, 1.8, 1.4], [.8, -10, 1.5, .9], [9.6, -1.6, 1.2, 1]]) { objE(g, x, y, a, b, -.2); objF(g, 'rgba(16,72,160,.42)'); g.beginPath(); g.ellipse(x, y, a, b, -.2, .3, 2.6); objS(g, 'rgba(236,255,255,.8)', .7); }      // craters: this one is a moon
    g.beginPath(); g.moveTo(-14, 1.2); for (let i = 0; i < 5; i++) g.quadraticCurveTo(-9.9 + i * 4.96, 4.8, -7.44 + i * 4.96, 1.2); objS(g, '#e4d2ff', 3); g.globalAlpha = .5; objE(g, 0, .6, 11.6, 1.6); objS(g, '#ffffff', .7); g.globalAlpha = 1; g.restore();
    g.lineCap = 'round'; g.beginPath(); g.moveTo(-9.8, -6.6); g.bezierCurveTo(-7.6, -10, -4.4, -11, -.6, -11.2); objS(g, 'rgba(255,255,255,.95)', 1.7); g.beginPath(); g.moveTo(2, -11.1); g.lineTo(3.6, -10.8); objS(g, 'rgba(255,255,255,.95)', 1.5); for (let i = 0; i < 6; i++) dot(g, -12.4 + i * 4.96, 1.4, 1.25, i ? '#ffffff' : '#ffffff');
  });
  reg('moonjelly', (g, e, t, id) => {
    const s1 = e.st === 1 && !foeKO, tm = e.tm || 0, rise = foeKO ? 0 : clamp(-(e.vy || 0) * (e.up ? -1 : 1) / 46, -1, 1), wob = s1 ? Math.exp(-tm * 4) * Math.cos(tm * 25) : 0, sx = 1 - rise * .08 + Math.sin(t * 2.7 + id) * .022 + wob * .34, sy = 1 + rise * .1 - Math.sin(t * 2.7 + id) * .03 - wob * .44, cu = s1 ? Math.min(1, tm * 9) * (1 - ez((tm - .62) / .28)) : foeKO ? .8 : 0, lag = clamp((e.vx || 0) / 40, -1, 1) * (e.dir < 0 ? -1 : 1);
    if (!foeKO) objHalo(g, 0, -14, 27, '#5df2ff', .3 + (s1 ? .3 * Math.max(0, 1 - tm * 2) : 0)); if (cu < .7) objHalo(g, 0, -2, 12, '#ff6a2a', .42 * (1 - cu)); g.rotate(lag * .05);
    if (s1 && tm < .4) { const k = tm / .4; g.globalAlpha = 1 - k; objE(g, 0, -23, 12 + k * 15, 3 + k * 3.4); objS(g, '#d8ffff', 1.8 * (1 - k) + .3); g.globalAlpha = 1; }
    // lace in the middle, then four strings with an ember each
    g.lineCap = g.lineJoin = 'round'; g.globalAlpha = .62; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 2, -11); for (let k = 1; k < 4; k++) g.quadraticCurveTo(s * (3.6 + (k & 1 ? 1.5 : -1.7)), -12.4 + k * 2.2, s * 2.2 + Math.sin(t * 2.6 - k + id) * k * .4 - lag * k * .5, -11 + k * 2.1 * (1 - cu * .5)); objS(g, '#f2e6ff', 2.3); } g.globalAlpha = 1;
    for (let i = 0; i < 4; i++) {
      const X = -5.4 + i * 3.6, sd = i < 2 ? -1 : 1, L = (i === 0 || i === 3 ? 9.2 : 10.8) * (1 + rise * .1); let ax = X, ay = -11.4, bx = X, by = -11, ta = 1.57; g.beginPath(); g.moveTo(ax, ay);
      for (let k = 1; k < 6; k++) { const u = k / 5, q = u * 5.6, x = lerp(X + Math.sin(t * 2.5 - u * 3 + i * 1.1 + id) * u * 1.5 + (i - 1.5) * u * (1.1 - rise * 1.3) - lag * u * 3.4, X + sd * Math.sin(q) * 2.2, cu), y = lerp(-11 + u * L, -9 + (1 - Math.cos(q)) * 1.7, cu); g.quadraticCurveTo(bx, by, (bx + x) / 2, (by + y) / 2); ta = Math.atan2(y - by, x - bx); bx = x; by = y; } g.lineTo(bx, by); objS(g, ED, 2.9); objS(g, '#cdb8ff', 1.4);
      g.save(); g.translate(bx, by); g.rotate(ta); g.scale(1 - cu * .3, 1 - cu * .3); objP(g, -1.6, 0, .4, -1.9, 3.4, 0, .4, 1.9); objInk(g, cu > .5 ? '#c8b4e8' : HOT[1], ED, 1.6); objP(g, -.6, 0, .4, -1, 2.2, 0); objF(g, cu > .5 ? '#ffffff' : HOT[0]); g.restore();
    }
    g.save(); g.translate(0, -12 + wob * 3.4 + (s1 ? Math.max(0, .1 - tm) * 20 : 0)); g.scale(sx, sy); put(g, bell(), -17, -17);
    const o = s1 ? 1 : foeKO ? 1 : .66 * foeBlink(t, id), wd = s1 && tm < .5; for (const x of [-3.7, 3.7]) { if (s1 && !wd) arcEye(g, x, -3.6, 2, 1); else { foeEye(g, x, -4.2, wd ? 2.9 : 2.5, o, ED); if (!wd && !foeKO) lash(g, x, -5.6, 2.4, .4, ED); } objE(g, x * 2.05, -1.8, 1.5, .9); objF(g, 'rgba(255,130,190,.75)'); }
    if (wd) { objE(g, 0, -.9, 1.1, 1.4); objF(g, '#1c2a7a'); } else { g.beginPath(); g.moveTo(-1.2, -1.5); g.quadraticCurveTo(0, s1 ? .9 : -.4, 1.2, -1.5); objS(g, ED, .95); } g.restore();
    const q = fr(t * .23 + id * .31); if (q < .16) objSparkle(g, -7.4, -20, 3.4 * Math.sin(q / .16 * Math.PI), '#ffffff');
  }, { flip: 1, lc: '#5ad8ff' });

  // ---------------------------------------------------------------- ORBITER
  const planet = () => spr('asCore', 24, 24, g => {
    g.translate(12, 12); objC(g, 0, 0, 8.6); objInk(g, objRG(g, -3, -4, 15.5, '#fff0e6', '#ffa8c8', '#e2609c', '#7c2c7e'), ED, 2.4); g.save(); objC(g, 0, 0, 8.6); g.clip(); g.lineCap = 'butt'; for (const [y, w, c] of [[3.4, 2.4, 'rgba(255,244,214,.8)'], [6.9, 1.6, 'rgba(120,30,116,.45)'], [-4.4, 1.6, 'rgba(255,242,214,.55)']]) { g.beginPath(); g.moveTo(-10, y - 1.6); g.quadraticCurveTo(0, y + 2.4, 10, y - 1.6); objS(g, c, w); }
    objE(g, 0, 0, 10.4, 10.4); g.beginPath(); g.arc(-1.8, -2, 9.2, 0, TAU); g.rect(20, -20, -40, 40); g.globalAlpha = .28; g.fillStyle = '#4a1466'; g.fill('evenodd'); g.globalAlpha = 1; g.restore();
  });
  const cush = () => spr('asCush', 28, 14, g => {          // the cushion on its head; the seat is y = 3 here
    g.translate(14, 7); const p = () => { g.beginPath(); g.moveTo(-9.8, -2.2); g.quadraticCurveTo(-5, -4.9, 0, -3.8); g.quadraticCurveTo(5, -4.9, 9.8, -2.2); g.quadraticCurveTo(9, -.6, 9.6, 1.2); g.quadraticCurveTo(5, 2.1, 0, 1.7); g.quadraticCurveTo(-5, 2.1, -9.6, 1.2); g.quadraticCurveTo(-9, -.6, -9.8, -2.2); g.closePath(); }; p(); objInk(g, objG(g, 0, -4.4, 0, 2, '#ffffff', '#c8fff0', '#52c4c4'), ED, 2.3);
    g.save(); p(); g.clip(); g.lineCap = 'round'; for (const [a, b] of [[-8.8, -1.8], [-6, 1.6], [8.8, -1.8], [6, 1.6]]) { g.beginPath(); g.moveTo(0, -2); g.quadraticCurveTo(a * .5, b * .4 - 1.4, a, b); objS(g, 'rgba(24,100,130,.5)', .8); } g.restore(); g.beginPath(); objE(g, 0, -3.5, 1.9, 1.1); objInk(g, '#ffb8d8', ED, 1.3); objC(g, -.4, -3.8, .5); objF(g, '#ffffff');
  });
  const orbA0 = (e, W, k) => W && W.ents ? orbA(W, e, k) : 0;
  reg('orbiter', (g, e, t, id, wx, W) => {
    const n = foeKO || !e.r ? 0 : e.n || 1, b = Math.sin(t * 3 + id) * .03, o = foeBlink(t, id), P = W && W.P, near = P && !foeKO ? cl(1 - Math.abs(P.x + 5 - wx - 7) / 40) * cl(1 - Math.abs(P.y - e.y + 24) / 50) : 0; objHalo(g, 0, -7, 20, '#ff8ac8', .28);
    for (let k = 0; k < n; k++) { const a = orbA0(e, W, k), X = Math.cos(a), Y = Math.sin(a); limb(g, '#ffa8c8', 1.8, X * 6, -7 + Y * 6, X * 8 - Y * 1.4, -7 + Y * 8 + X * 1.4, X * 10.4, -7 + Y * 10.4); dot(g, X * 10.8, -7 + Y * 10.8, 2.7, ED); dot(g, X * 10.8, -7 + Y * 10.8, 1.8, '#ffe0ea'); }
    g.scale(1 + b, 1 - b); putC(g, planet(), 0, -6); g.save(); g.translate(0, -13.4 - b * 20); g.rotate(foeKO ? .5 : Math.sin(t * 2 + id) * .04); for (const s of [-1, 1]) { const q = s * .2 + Math.sin(t * 3.2 + s + id) * .3; g.save(); g.translate(s * 9.6, -.4); g.rotate(-q); objL(g, 0, 0, 0, 2, ED, 2); objP(g, -.9, 1.4, .9, 1.4, 1.6, 4.4, -1.6, 4.4); objInk(g, '#ffb8d8', ED, 1.5); g.restore(); } put(g, cush(), -14, -7); g.restore();
    // a spoilt little face: lids half down, until somebody is right above it
    const up = near > .35, ey = -6.6; foeEye(g, 3.1, ey, up ? 2.7 : 2.5, up ? 1 : o * .9, ED); foeEye(g, -3.1, ey, up ? 2.7 : 2.5, up ? 1 : o * .9, ED); if (!foeKO && !up) { for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 3.1 - 2.9, ey - .9); g.quadraticCurveTo(q * 3.1, ey - 1.4, q * 3.1 + 2.9, ey - .9); g.quadraticCurveTo(q * 3.1 + 2, ey - 3.4, q * 3.1, ey - 3.4); g.quadraticCurveTo(q * 3.1 - 2, ey - 3.4, q * 3.1 - 2.9, ey - .9); objInk(g, '#ffb4d0', ED, 1.1); } }
    if (up || foeKO) { objE(g, 0, -2, 1.2, 1.4); objF(g, '#5a1450'); } else { g.beginPath(); g.moveTo(-1.6, -2.1); g.quadraticCurveTo(-.4, -3.2, 1.5, -2.5); objS(g, ED, 1); } for (const s of [-1, 1]) { objE(g, s * 5.6, -3.4, 1.3, .9); objF(g, 'rgba(255,60,120,.55)'); }
  }, { face: 0, lc: '#e070b0', pre: (g, e, W, x, y, t) => {        // the circle its moons run on, and their strings
    if (!e.r) return; const cx = x + 7, cy = y + 7, n = e.n || 1; g.lineCap = 'round'; objC(g, cx, cy, e.r); g.globalAlpha = .16; objS(g, '#b8c8ff', 3.4); g.globalAlpha = .62; g.setLineDash([.1, 6.2]); g.lineDashOffset = -t * 6 * (e.sp < 0 ? -1 : 1); objS(g, '#dbe4ff', 1.7);
    g.setLineDash([2.4, 3]); g.lineDashOffset = -t * 16; for (let k = 0; k < n; k++) { const a = orbA0(e, W, k), c = Math.cos(a), s = Math.sin(a); objL(g, cx + c * 12, cy + s * 12, cx + c * (e.r - 6), cy + s * (e.r - 6), '#ffd0e4', 1.1); } g.setLineDash([]); g.globalAlpha = 1;
  } });
  const moonSp = () => spr('asMoonS', 26, 26, g => { g.translate(13, 13); g.beginPath(); const n = 9; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, r = i & 1 ? 5.6 : 9.6 - (i % 4 ? 1.2 : 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); objInk(g, objRG(g, 0, 0, 9.6, HOT[2], HOT[2], HOT[1], HOT[0]), ED, 2.2); });
  const moonB = () => spr('asMoonB', 18, 18, g => { g.translate(9, 9); objC(g, 0, 0, 5.8); objInk(g, objRG(g, -1.8, -2.4, 10, '#b89ab4', '#7c5a86', '#4a2a5c'), ED, 1.8); g.save(); objC(g, 0, 0, 5.8); g.clip(); g.lineCap = g.lineJoin = 'round'; for (const p of [[-6, 2, -3.4, 3.4, -1.4, 6], [3, -6, 3.6, -3.8, 6, -2.8], [2.4, 6, 3.4, 4, 6, 3]]) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(p[4], p[5]); objS(g, '#ff8a34', 1.3); objS(g, '#ffe08a', .5); } objE(g, -2.4, -3.6, 1.8, .9, -.5); objF(g, 'rgba(255,255,255,.55)'); g.restore(); });
  const moonF = () => spr('asMoonF', 22, 22, g => { g.translate(11, 11); objC(g, 0, 0, 7); objInk(g, objRG(g, -2, -3, 12, '#ffffff', '#d8fff6', '#6cecec', '#2a86c8'), ED, 2.2); for (const [x, y, r] of [[-4, 3.4, 1.4], [4.4, 2.8, 1], [3.8, -4, 1.2]]) dot(g, x, y, r, 'rgba(30,120,180,.35)'); objE(g, -2.8, -4, 2.2, 1.1, -.5); objF(g, '#ffffff'); });
  DRAW.orbmoon = (g, e, W, x, y, t) => {
    const cx = x + 6, cy = y + 6, id = Math.abs(e.id || 0) % 97; foeKO = 0; objTK(W);
    if (e.st === 1) {                                      // free: everybody's friend
      const v = Math.hypot(e.vx || 0, e.vy || 0) || 1, ux = e.vx / v, uy = e.vy / v, L = Math.min(1, (e.tm || 0) * 6) * 40; objAdd(g); for (const [w, l, c, a] of [[6.6, 1, '#3ac0ff', .4], [4.4, .72, '#8affea', .6], [2.2, .46, '#ffffff', .9]]) { const wv = Math.sin(t * 24) * 1.6; g.globalAlpha = a; g.beginPath(); g.moveTo(cx - uy * w, cy + ux * w); g.quadraticCurveTo(cx - ux * L * l * .5 - uy * w * .7, cy - uy * L * l * .5 + ux * w * .7, cx - ux * L * l - uy * wv, cy - uy * L * l + ux * wv); g.quadraticCurveTo(cx - ux * L * l * .5 + uy * w * .7, cy - uy * L * l * .5 - ux * w * .7, cx + uy * w, cy - ux * w); g.closePath(); objF(g, c); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      for (let i = 0; i < 3; i++) { const q = fr(t * 2.6 + i / 3); objSparkle(g, cx - ux * (8 + q * L) + Math.sin(i * 9 + id) * 5 * uy, cy - uy * (8 + q * L) - Math.sin(i * 9 + id) * 5 * ux, 3 * (1 - q), i ? '#ffffff' : '#ffe98a'); } objHalo(g, cx, cy, 22, '#7affea', .55); objLight(cx, cy, 58, '#7affea', .8);
      const d = e.vx < 0 ? -1 : 1; g.translate(cx, cy); g.rotate(Math.sin(t * 14) * .12); putC(g, moonF(), 0, 0); arcEye(g, d * 1 - 2.6, -.6, 1.7, 1, 1.3); arcEye(g, d * 1 + 2.6, -.6, 1.7, 1, 1.3); g.beginPath(); g.moveTo(d - 1.9, 1.6); g.quadraticCurveTo(d, 5.4, d + 1.9, 1.6); g.closePath(); objF(g, '#c8345c'); objS(g, ED, .9); for (const s of [-1, 1]) { objE(g, d + s * 4.4, 1.4, 1, .7); objF(g, 'rgba(255,120,170,.8)'); } return;
    }
    const a = e.a || 0, sg = e.sg || 1, tx = -Math.sin(a) * sg, ty = Math.cos(a) * sg, o = e.fr ? null : W.ents && W.ents.find(q => q.id === e.own); if (e.fr) t = 5 + id;
    if (o) {                                               // where it has been: sparks on its circle · where it would fly: a dotted line along the tangent
      const ox = o.x + 7, oy = o.y + 7; for (let i = 5; i > 0; i--) { const q = a - sg * (i * 5.4 + 3) / o.r; g.globalAlpha = .62 - i * .1; dot(g, ox + Math.cos(q) * o.r, oy + Math.sin(q) * o.r, 4.2 - i * .6, i < 3 ? '#ffb04a' : '#ff5a2a'); }
      const off = fr(t * 1.6) * 6.4; for (let i = 0; i < 5; i++) { const s = 13 + i * 6.4 + off, q = cl(1 - (s - 13) / 34) * cl((s - 11) / 4); g.globalAlpha = q * .9; dot(g, cx + tx * s, cy + ty * s, 1.9, ED); dot(g, cx + tx * s, cy + ty * s, 1.15, '#c8fff4'); } g.globalAlpha = 1; objHalo(g, cx, cy, 19, '#ff6a2a', .6);
    } objLight(cx, cy, 40, '#ff8a4a', .6);
    g.save(); g.translate(cx, cy); g.save(); g.rotate(t * 2.4 * sg); putC(g, moonSp(), 0, 0, 1 + Math.sin(t * 12 + id) * .04); g.restore(); putC(g, moonB(), 0, 0);
    const lx = foeLX, ly = foeLY; foeLX = tx * .9; foeLY = ty * .9; const ex = tx * 1.5, ey = ty * 1.2 - .4; for (const s of [-1, 1]) { foeEye(g, ex + s * 2.2, ey, 1.75, .8, ED, '#ffb02e'); foeBrow(g, ex + s * 2.2, ey - 1.9, 1.8, s * -.8, ED, 1.4); } foeLX = lx; foeLY = ly; g.beginPath(); g.moveTo(ex - 1.7, ey + 3.4); g.lineTo(ex - .6, ey + 2.7); g.lineTo(ex + .5, ey + 3.4); g.lineTo(ex + 1.7, ey + 2.7); g.lineJoin = 'round'; objS(g, '#ffe6c0', .8); g.restore();
    if (e.fr) foeIce(g, { w: 12, h: 12, fz: 9, id }, x, y);
  };

  // ---------------------------------------------------------------- COMETPUP
  const FUR = ['#fff8ea', '#ffd9a4', '#b67a58'], EAR = ['#c98058', '#7c3f48'];
  const slab = () => spr('asSlab', 30, 14, g => {          // the ice on its back: you stand on y = 4 here
    g.translate(15, 4); const p = () => { g.beginPath(); g.moveTo(-10.4, 0); g.lineTo(10.2, 0); g.quadraticCurveTo(12, .5, 11.4, 2.8); for (const [a, b, c, d] of [[10.6, 6.6, 8.6, 3.4], [7.4, 4.6, 6, 3.4], [4.4, 8, 2.8, 3.2], [1.2, 4.4, -.4, 3.2], [-2, 5.6, -3.4, 3.2], [-5, 8.6, -6.8, 3.4], [-8.4, 4.8, -9.4, 3.4], [-11.4, 4.6, -11.4, 2.4]]) g.quadraticCurveTo(a, b, c, d); g.quadraticCurveTo(-11.8, .4, -10.4, 0); g.closePath(); };
    p(); objInk(g, objG(g, 0, 0, 0, 7, '#ffffff', '#b4f4ff', '#46c2f2', '#2a86d8'), ED, 2.3); objL(g, -10, .9, 9.8, .9, '#ffffff', 1.4); g.lineCap = 'round'; for (const x of [-7.6, 3.4]) objL(g, x, 2.4, x, 4.2, 'rgba(255,255,255,.9)', .9); objP(g, -2.4, 1.6, 1, 1.6, -1, 2.6); objF(g, 'rgba(60,150,220,.35)');
  });
  const pup = (g, t, id, o) => {                           // o: eye, wag (tail angle), tl (flame length), ear, run (paws), st, up (looks up), hot
    if (o.tl > 0) { g.save(); g.translate(-9.4 + o.str * -1.4, -6.4); g.rotate(-1.57 + o.wag); objGlow(g, 0, -o.tl * .5, o.tl * .8 + 6, '#ff8a2a', .55); objFlame(g, 0, 2, 6 + o.tl * .14, o.tl, t * 1.3 + id); g.restore(); }
    for (const [x, k] of [[5.4, 0], [-4, 1.9]]) foeFoot(g, x + Math.sin(o.run + k) * o.rs, -.1 - Math.max(0, Math.cos(o.run + k)) * o.rs * .6, 1.8, FUR[2], ED);
    putC(g, foeBlob('asPupB', 8, 5.1, FUR, ED, (g, a, b) => { objE(g, 1, b * .8, a * .8, b * .5); objF(g, 'rgba(255,255,255,.75)'); for (const [x, y, r] of [[-5, -2.6, 2.6], [.6, -4, 2]]) dot(g, x, y, r, 'rgba(200,120,84,.55)'); }), -2.6 - o.str, -5.4 + o.sag * .6, 1 + o.str * .04, 1 - o.sag * .07);
    for (const [x, k] of [[2, 3.1], [-7, 5]]) foeFoot(g, x + Math.sin(o.run + k) * o.rs, .1 - Math.max(0, Math.cos(o.run + k)) * o.rs * .6, 2, FUR[1], ED);
    g.save(); g.translate(4.4 + o.str * .6, -6.2 + o.sag); g.rotate(o.hd);
    const ear = (x, y, r, c) => { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(-1.6, 0); g.bezierCurveTo(-4, 3, -3.6, 8, -.8, 8.4); g.bezierCurveTo(2, 8.4, 2.6, 3.6, 1.6, 0); g.closePath(); objInk(g, c, ED, 1.8); g.restore(); }; ear(5, -3.6, -.3 + o.ear * .8, EAR[1]);
    putC(g, foeBlob('asPupH', 6.3, 5.5, FUR, ED, (g) => { objE(g, 3.4, -1.4, 3.2, 3.4); g.globalAlpha = .4; objF(g, EAR[0]); g.globalAlpha = 1; }), 0, 0); objE(g, 3.8, 2.8, 3.7, 2.5); objF(g, '#ffffff'); objE(g, 6.3, .7, 1.7, 1.25); objF(g, ED); objC(g, 5.8, .3, .45); objF(g, '#ffffff');
    if (o.up) { const ly = foeLY; foeLY = -1; foeLX = .1; foeEye(g, 4, -1.2, 1.9, 1, ED); foeEye(g, -.3, -1, 2.3, 1, ED); foeLY = ly; } else if (o.eye < .15 && !foeKO) { arcEye(g, 3.8, -1.4, 1.7, -.8); arcEye(g, -.5, -1.2, 2, -.8); } else { foeEye(g, 4, -1.2, 1.9, o.eye, ED); foeEye(g, -.3, -1, 2.3, o.eye, ED); if (o.st === 2) { foeBrow(g, 4.2, -3.2, 1.7, -.7, ED, 1.2); foeBrow(g, -.5, -3.2, 2.1, .8, ED, 1.2); } }
    if (o.st) { g.beginPath(); g.moveTo(1.9, 3.1); g.quadraticCurveTo(3.6, 5.8, 5.4, 2.8); g.closePath(); objF(g, '#8a2040'); if (o.st === 1) { objE(g, 3.9, 5 + Math.sin(t * 22) * .4, 1.1, 1.7); objInk(g, '#ff8aa8', ED, 1); } } else { g.beginPath(); g.moveTo(2.2, 3.2); g.quadraticCurveTo(3.4, 4.2, 4.6, 3.1); objS(g, ED, .8); } ear(-4.7, -3.2, o.ear, EAR[0]); g.restore();
    put(g, slab(), -15, -18);
  };
  reg('cometpup', (g, e, t, id, wx, W) => {
    const st = foeKO ? 1 : e.st | 0, tm = e.tm || 0, d = e.dir < 0 ? -1 : 1, vx = (e.vx || 0) * d, vy = e.vy || 0, sp = Math.hypot(vx, vy), hot = st === 2 ? cl((Math.abs(vx) + Math.abs(vy) - 40) / 60) : 0, br = Math.sin(t * 2.4 + id), wake = st === 0 ? cl((tm - (e.wait || 1.2) + .3) / .3) : 0;
    if (st === 0) { g.translate(0, br * .25); pup(g, t, id, { st: 0, eye: wake > .5 ? .5 : 0, wag: -.5 + br * .16, tl: 7 + br, ear: -.05 + wake * Math.sin(t * 40) * .25, run: 1, rs: .3, sag: .7 + br * .25, hd: .06, str: 0, up: e.rid }); if (!wake && !e.rid && !foeKO) zz(g, 9, -16, t); return; }
    if (st === 1) {                                        // tail going like mad: it is about to leave, nose first
      const k = Math.min(1, tm / .2); g.save(); g.translate(Math.sin(t * 46) * .5, 0); pup(g, t, id, { st: 1, eye: 1, wag: Math.sin(t * 34) * .8 * k, tl: 9 + 6 * k, ear: -.5 + Math.sin(t * 34 + 1) * .25, run: t * 34, rs: 1.7, sag: -.3 + Math.abs(Math.sin(t * 17)) * .5, hd: -.08, str: 0, up: e.rid }); g.restore(); if (foeKO) return;
      const ax = Math.abs(e.dx || 0) >= Math.abs(e.dy || 0) ? 0 : (e.dy > 0) === !(e.at) ? 1.57 : -1.57; g.save(); g.translate(ax ? 0 : 6, ax < 0 ? -12 : -6.4); g.rotate(ax); g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const q = fr(t * 2.4 - i * .22), X = 11 + i * 5.4; g.globalAlpha = .35 + .65 * q; g.beginPath(); g.moveTo(X, -3.4); g.lineTo(X + 3, 0); g.lineTo(X, 3.4); objS(g, ED, 3.6); objS(g, HOT[1], 1.8); } g.restore(); g.globalAlpha = 1; return;
    }
    const a = Math.atan2(vy, vx || .001), hv = Math.abs(vx) >= Math.abs(vy); if (sp > 20) { objAdd(g); for (const [w, c, al] of [[6, '#ff5a1e', .35], [3.6, '#ffb02e', .5], [1.6, '#fff3c0', .8]]) { const L = 12 + sp * .16 * (w > 5 ? 1 : w > 3 ? .8 : .6), X = -Math.cos(a) * 9, Y = -6.6 - Math.sin(a) * 7, nx = -Math.sin(a), ny = Math.cos(a); g.globalAlpha = al * Math.min(1, sp / 90); g.beginPath(); g.moveTo(X + nx * w, Y + ny * w); g.quadraticCurveTo(X - Math.cos(a) * L * .5 + nx * w * .5, Y - Math.sin(a) * L * .5 + ny * w * .5 + Math.sin(t * 30) * 1.4, X - Math.cos(a) * L, Y - Math.sin(a) * L + Math.sin(t * 30 + 1) * 1.2); g.quadraticCurveTo(X - Math.cos(a) * L * .5 - nx * w * .5, Y - Math.sin(a) * L * .5 - ny * w * .5, X - nx * w, Y - ny * w); g.closePath(); objF(g, c); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    pup(g, t, id, { st: 2, eye: .8, wag: Math.sin(t * 20) * .12, tl: hv ? 12 + sp * .05 : 9, ear: (hv ? 1.25 * Math.min(1, sp / 120) : 0) + Math.sin(t * 26) * .1, run: 0, rs: 0, sag: -.2, hd: -.05, str: hv ? Math.min(1, sp / 170) : 0, up: 0 });
    if (hot > .02) {                                       // the bow wave: this is the end that bites
      g.save(); g.translate(0, -5.4); if (!hv) { g.rotate(vy > 0 ? 1.57 : -1.57); } const f = 1 + Math.sin(t * 44) * .07; g.scale(.5 + hot * .5, (.7 + hot * .3) * f); g.globalAlpha = Math.min(1, hot * 1.4); if (hv) objGlow(g, 18, 0, 15, '#ff6a2a', .7); if (hv) put(g, spr('asBow', 20, 20, g => { g.translate(3, 9.4); g.beginPath(); g.moveTo(1, -6); g.quadraticCurveTo(8, -6.4, 10, -4.6); g.lineTo(15, -3.4); g.lineTo(11.6, -1.4); g.lineTo(16, 1); g.lineTo(11.4, 2.4); g.lineTo(13.6, 5.8); g.lineTo(8.6, 5.4); g.quadraticCurveTo(5, 8.6, -1, 7.4); g.quadraticCurveTo(6.6, 4.4, 7, 0); g.quadraticCurveTo(6.6, -3.8, 1, -6); g.closePath(); objInk(g, objG(g, 3, 0, 15, 0, HOT[2], HOT[1], HOT[0]), '#3a0a18', 1.7); }), 4.6, -9.4); else for (const s of [-1, 1]) { const F = Math.sin(t * 38 + s) * 1.4; g.beginPath(); g.moveTo(-5, s * 10); g.quadraticCurveTo(0, s * 15.4, 6, s * 15); g.lineTo(10 + F, s * 17); g.lineTo(9, s * 13.4); g.lineTo(15 - F, s * 12); g.quadraticCurveTo(6, s * 9.4, 3, s * 9.4); g.closePath(); objInk(g, HOT[1], '#3a0a18', 1.6); g.beginPath(); g.moveTo(-2, s * 11); g.quadraticCurveTo(2, s * 13.4, 8, s * 12.4); objS(g, HOT[0], 1.2); objGlow(g, 5, s * 12.6, 12, '#ff6a2a', .7); } g.restore(); g.globalAlpha = 1; objLight((e.x || 0) + 9 + d * 8, (e.y || 0) + 8, 44, '#ff8a3a', .7 * hot);
    }
  }, { lc: '#7ac8ff', pre: (g, e, W, x, y, t) => {                 // its run: a thread of beads between two rings
    if (e.tx === undefined) return; const x0 = e.bx + 9, y0 = e.by + 7, x1 = e.tx + 9, y1 = e.ty + 7; g.lineCap = 'round'; g.globalAlpha = .42; g.setLineDash([.1, 7]); objL(g, x0, y0, x1, y1, '#bfe6ff', 1.8); g.setLineDash([]); g.globalAlpha = .55; for (const [X, Y] of [[x0, y0], [x1, y1]]) { objC(g, X, Y, 3.4); objS(g, '#bfe6ff', 1.2); } g.globalAlpha = 1;
  } });
  DRAW.puptail = (g, e, W, x, y, t) => {
    const cx = x + 5, tm = e.tm || 0, h = e.hot || .9, id = Math.abs(e.id || 0) % 97; objTK(W); if (tm < h) { const u = tm / h, s = Math.min(1, tm * 14) * (1.08 - u * .42); objHalo(g, cx, y + 5, 13 * s, '#ff6a2a', .6); objFlame(g, cx, y + 10.4, 9 * s, 14 * s, t + id * .7); dot(g, cx, y + 7, 3 * s, '#7a1420'); dot(g, cx, y + 6.8, 2.1 * s, '#ffe08a'); if (id & 1) objLight(cx, y + 5, 34, '#ff8a3a', .6 * (1 - u * .5)); return; }
    const k = cl((tm - h) / .3); g.globalAlpha = 1 - k; dot(g, cx, y + 7, 2.7 * (1 - k * .5), '#4a4a72'); dot(g, cx - .5, y + 6.5, 1.5 * (1 - k * .5), '#a8b0d8'); objC(g, cx + Math.sin(k * 5 + id), y + 4 - k * 9, 1.6 + k * 2.6); objF(g, 'rgba(190,200,235,.5)'); g.globalAlpha = 1;      // cold ash: no harm in it
  };

  // ---------------------------------------------------------------- VOIDLING
  const drop = () => spr('asDrop', 20, 22, g => {
    g.translate(10, 13); const p = () => { g.beginPath(); g.moveTo(0, -10); g.bezierCurveTo(1.6, -7, 7, -5.4, 7, .6); g.bezierCurveTo(7, 4.8, 3.8, 6.4, 0, 6.4); g.bezierCurveTo(-3.8, 6.4, -7, 4.8, -7, .6); g.bezierCurveTo(-7, -5.4, -1.6, -7, 0, -10); g.closePath(); }; p(); objInk(g, objRG(g, -2.4, -3.4, 13, '#f6e4ff', '#c08cff', '#7a40e4', '#341684'), ED, 2.4); g.save(); p(); g.clip();
    objE(g, 0, 4.6, 5.4, 3.4); objF(g, 'rgba(24,10,84,.75)'); for (const [x, y, r] of [[-3.4, 4, .5], [-1.4, 5.4, .4], [3.4, 4.6, .55]]) dot(g, x, y, r, '#ffffff'); g.beginPath(); g.moveTo(6.2, -2.4); g.quadraticCurveTo(6.8, 2.6, 3.8, 5.4); objS(g, 'rgba(255,220,255,.4)', 1); g.restore(); objE(g, -3.2, -3.6, 1.9, 1, -.8); objF(g, 'rgba(255,255,255,.85)');
  });
  const boot = on => spr('asBoot' + on, 14, 12, g => { g.translate(6, 9); objP(g, -2.8, -5.8, 2.2, -5.8, 2.4, -3.4, 5, -2.8, 5.4, -.4, -3.2, -.4); objInk(g, objG(g, 0, -6, 0, 0, '#ffffff', '#b4c4ee', '#5a68a8'), ED, 2); objR(g, -3.4, -1.7, 9, 2.1, .8); objInk(g, on ? '#6affe4' : '#5a5a80', ED, 1.3); objL(g, -2, -5, 1.6, -5, '#ff9ad0', 1.1); });
  const land = (W, e, up) => { const c = Math.floor((e.x + 7) / T), d = up ? 1 : -1; let r = Math.floor((e.y + 6) / T) + d; for (let k = 0; k < (e.rg || 14) && r >= 0 && r < W.h; k++, r += d) if (sol(W, c, r) || up && oneway(W, c, r)) return up ? r * T : (r + 1) * T; return null; };
  reg('voidling', (g, e, t, id, wx, W) => {
    const st = foeKO ? 4 : e.st | 0, tm = e.tm || 0, o = foeBlink(t, id), a = wx / 8 * TAU, go = st === 1 ? cl(tm / .45) : 0, sq = st === 3 ? Math.exp(-tm * 13) * Math.cos(tm * 34) : 0, stand = st === 0 && Math.abs(e.vx || 0) < 2;
    objHalo(g, 0, -7, 19, '#a06aff', .34); if (st === 1) g.translate(Math.sin(t * 74) * (.3 + go * .6), 0);
    if (st === 2) { const k = ez(tm / .3); g.translate(0, -6.5); g.rotate(Math.PI * (1 - k) + Math.sin(t * 16) * .1 * k); g.translate(0, 6.5); }
    const lift = i => st === 0 && !stand ? Math.max(0, Math.cos(a + i * Math.PI)) * 2.4 : st === 1 ? go * 1.6 * (i ? 1 : Math.abs(Math.sin(t * 30))) : st === 2 || st === 4 ? 1 + Math.sin(t * 22 + i * 2) : 0, step = i => st === 0 && !stand ? Math.sin(a + i * Math.PI) * 2.4 : 0, B = boot(st === 0 || st === 3 ? 1 : 0), ft = (i, x) => { const u = lift(i), X = x + step(i); g.save(); g.translate(X, -u); g.rotate(st === 2 ? Math.sin(t * 20 + i * 2) * .5 : st === 1 ? -go * .35 : 0); put(g, B, -4.8, -7.2, .82); g.restore(); };
    ft(1, 3.1); const by = -9.8 - (st === 0 && !stand ? Math.abs(Math.sin(a)) * 1 : Math.sin(t * 2.6 + id) * .3) - go * 1.6 + sq * 2.4;
    // the bead on its stalk hangs up there because "down" is on the other side
    const len = 5.4 + go * 9 - (st === 2 ? 2 : 0), sw = st === 2 ? 0 : Math.sin(t * 3.4 + id) * 1.8 * (1 - go) - (stand ? 0 : 1.4 * (1 - go)), Y0 = by - 9, Y1 = Y0 - len; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, Y0 + 2); g.quadraticCurveTo(sw * .1, Y0 - len * .5, sw, Y1); objS(g, ED, 3); objS(g, '#c8a0ff', 1.3); objHalo(g, sw, Y1, 8 + go * 6, '#7affea', .6 + go * .4); dot(g, sw, Y1, 2.5 + go * .5, ED); dot(g, sw, Y1, 1.7 + go * .5, st === 1 && fr(t * 12) < .5 ? '#ffffff' : '#7affea'); dot(g, sw - .5, Y1 - .5, .6, '#ffffff');
    for (const s of [-1, 1]) { const q = st === 2 || st === 4 ? -1.2 + Math.sin(t * 24 + s) * .5 : go ? -1 * go : .5 + Math.sin(a + s) * .3; limb(g, '#9a5cf0', 1.8, s * 5.4, by + 1, s * 8, by + 1 + q, s * 8.6, by + 1 + q * 3); }
    ft(0, -3.4); g.save(); g.translate(0, by); g.scale(.94 + sq * .28 - go * .1, .94 - sq * .32 + go * .16); put(g, drop(), -10, -13);
    if (st === 1) { foeLX *= .2; foeLY = -1; } const r = st === 1 || st === 2 ? 2.9 : 2.5, sh = st === 1 || st === 2 ? 0 : 1.2, ey = -1 - go * 1.2; foeEye(g, sh + 2.7, ey, r - .2, st ? 1 : o, ED); foeEye(g, sh - 2.7, ey, r, st ? 1 : o, ED); if (st === 1 || st === 2) { objE(g, sh, 3, 1.2, st === 2 ? 1.6 : 1); objF(g, '#1a0a50'); } else { g.beginPath(); g.moveTo(sh - 1.5, 2.5); g.quadraticCurveTo(sh, 4.6, sh + 1.5, 2.5); g.closePath(); objF(g, '#ff8ac4'); } g.restore(); 
    if (st === 1) for (let i = 0; i < 4; i++) { const q = fr(t * 3.4 + i * .27), X = (i - 1.5) * 4.4; g.globalAlpha = 1 - q; objL(g, X, -.4 - q * 5, X, -1.8 - q * 5, '#7affea', 1.1); } if (st === 3 && tm < .2) { g.globalAlpha = 1 - tm / .2; objE(g, 0, 0, 8 + tm * 50, 2); objS(g, '#e0c8ff', 1.4); } g.globalAlpha = 1;
  }, { flip: 1, walk: 1, lc: '#9a6aff', pre: (g, e, W, x, y, t) => {       // about to let go, or on its way: a thread to where it will stand
    const st = e.st | 0; if (st !== 1 && st !== 2) return; const up = st === 1 ? e.up : !e.up, Y = land(W, e, up); if (Y === null) return; const cx = x + 7, s = Y > y ? 1 : -1, y0 = y + 6.5 + s * 15, k = st === 1 ? cl((e.tm || 0) / .3) : 1; if ((Y - y0) * s < 4) return; g.lineCap = 'round'; g.globalAlpha = .75 * k; g.setLineDash([3, 5]); g.lineDashOffset = -t * 46; objL(g, cx, y0, cx, lerp(y0, Y, k), ED, 2.8); objL(g, cx, y0, cx, lerp(y0, Y, k), '#e2ccff', 1.3); g.setLineDash([]);
    const q = objPulse(t, 3); objE(g, cx, Y - s * 1.4, 9 - q * 2, 2.6); objS(g, ED, 3); objS(g, '#7affea', 1.5); g.globalAlpha = 1;
  } });
}
