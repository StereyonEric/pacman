// ============================================================================
// gfx/foes_geode.js : who lives in Geode Heart (sim/deep2.js)
//   geodling  the shy one. Cream-soft face, a coat of blunt sea-green prisms that lie flat like a hedgehog's.
//             Soft and pale = come and hop on him. Points standing up, red-hot at the ends = hands off.
//             Points knocked off = a cyan glass marble with him inside it, curled up and hoping for the best.
// Everything is private to this block.
// ============================================================================
// (this land's colours for the old friends live in land_geode.js; here is what they wear: a tiara of blunt rose quartz)
foeWear.geode = (g, ed) => {
  const q = (x, l, w, a) => { g.save(); g.translate(x, 0); g.rotate(a); objP(g, -w, 0, -w, -l + 1.4, -w * .3, -l, w * .6, -l + .3, w, -l + 1.2, w, 0); objInk(g, objG(g, -w, 0, w, 0, '#fff2f4', '#ff9cc0', '#c0487e'), ed, 1.6); g.restore(); };
  q(-2.6, 4.6, 1.3, -.45); q(2.6, 4.4, 1.3, .45); q(0, 7, 1.7, 0); objR(g, -4.2, -.9, 8.4, 2, 1); objInk(g, objG(g, 0, -1, 0, 1, '#fff3dc', '#e8bc96'), ed, 1.5);
};
{
  const ED = '#141030', cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ez = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), TE = ['#eafff6', '#74ddca', '#1f7f8c', '#0d3f58'];
  const mxc = new Map(), mx = (a, b, k) => { const n = Math.round(k * 8), y = a + b + n; let v = mxc.get(y); if (!v) mxc.set(y, v = mix(a, b, n / 8)); return v; };      // nine shades between two colours, remembered
  // one prism of his coat. h 0 = blunt, pale, cool · 1 = needle, red-hot. Base at 0,0 pointing up
  function quill(g, l, w, h) {
    const q = l * (.2 + h * .3); g.beginPath(); g.moveTo(-w, .8); g.lineTo(-w * (1 - h * .12), -l + q); g.lineTo(-w * .4 * (1 - h), -l); g.lineTo(w * .55 * (1 - h), -l + .3 * (1 - h)); g.lineTo(w * (1 - h * .12), -l + q); g.lineTo(w, .8); g.closePath(); objS(g, ED, 1.9); objF(g, mx(TE[1], '#a83a4a', h * .75));
    g.beginPath(); g.moveTo(-w, .8); g.lineTo(-w * (1 - h * .12), -l + q); g.lineTo(-w * .4 * (1 - h), -l); g.lineTo(-w * .1, .8); g.closePath(); objF(g, mx(TE[0], '#ff8a4a', h)); if (h > .3) { g.beginPath(); g.moveTo(-w * .62, -l * .55); g.lineTo(0, -l - .2); g.lineTo(w * .62, -l * .55); g.closePath(); objF(g, mx('#ff9a5a', '#ff4a2a', h)); g.beginPath(); g.moveTo(-w * .4, -l * .62); g.lineTo(0, -l); g.lineTo(0, -l * .6); g.closePath(); objF(g, '#ffe0a8'); }
  }
  const soft = () => spr('gdlSoft', 28, 20, g => {         // the slug of him, pivot 14,17 = feet. Face at the right
    g.translate(14, 17); g.beginPath(); g.moveTo(-9.6, 0); g.bezierCurveTo(-11.6, -1.4, -9.4, -4.4, -7.6, -5.4); g.bezierCurveTo(-5.6, -11, 1, -12.4, 5, -11); g.bezierCurveTo(9.6, -9.6, 10.4, -4.6, 9.4, -1.6); g.quadraticCurveTo(8.8, .2, 6, .2); g.closePath(); objInk(g, objRG(g, 3, -7, 16, '#fffaf0', '#ffe9d8', '#f3c4b8', '#c88a9c'), ED, 2.2); g.save(); g.clip(); objE(g, -1, 1, 11, 2.6); objF(g, 'rgba(190,96,120,.35)'); g.restore(); objE(g, 6.4, -9.2, 1.9, .9, .4); objF(g, 'rgba(255,255,255,.95)');
  });
  const ball = () => spr('gdlBall', 20, 20, g => { g.translate(10, 10); objC(g, 0, 0, 7.4); objInk(g, objRG(g, -2.2, -3, 12, '#5aa8ac', '#25606e', '#173a50', '#0d2036'), ED, 2.3); g.save(); objC(g, 0, 0, 7.4); g.clip(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; g.beginPath(); g.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); g.lineTo(Math.cos(a - .3) * 8, Math.sin(a - .3) * 8); g.lineTo(Math.cos(a + .3) * 8, Math.sin(a + .3) * 8); g.closePath(); objF(g, i & 1 ? 'rgba(150,235,225,.2)' : 'rgba(8,16,36,.25)'); } g.restore(); });
  const glass = () => spr('gdlMarble', 24, 24, g => {      // what turns with him: glass, a ribbon and the sleeper
    g.translate(12, 12); objC(g, 0, 0, 8.4); objInk(g, objRG(g, -2.6, -3.4, 15, '#f2ffff', '#8cf2ff', '#36c4ee', '#1572b4'), '#0b2348', 2.4); g.save(); objC(g, 0, 0, 8.2); g.clip(); g.lineCap = 'round'; for (const [c, w, o] of [['#ffffff', 3.6, 0], ['#ff9cc8', 1.6, .3], ['#ffe9b0', 1.2, -1.8]]) { g.beginPath(); g.moveTo(-9, 3 + o); g.bezierCurveTo(-4, -7 + o, 3, 8 + o, 9, -3 + o); g.globalAlpha = c === '#ffffff' ? .5 : .85; objS(g, c, w); } g.globalAlpha = 1; objC(g, 2, 3, 4.6); objF(g, 'rgba(255,240,228,.9)'); objS(g, 'rgba(20,60,110,.35)', .8); g.lineCap = 'round'; for (const x of [.4, 3.8]) { g.beginPath(); g.arc(x, 2.6, 1.1, .2, Math.PI - .2); objS(g, ED, 1); } objE(g, 2.2, 4.9, .7, .6); objF(g, ED); for (const x of [-.9, 5]) { objE(g, x, 4.4, .9, .6); objF(g, 'rgba(255,120,150,.6)'); } g.restore();
  });
  // all points up: two rows of needles that breathe against each other
  const thorns = i => spr('gdlThorn' + i, 34, 34, g => { g.translate(17, 17); g.lineJoin = 'round'; const n = 9; for (const pass of [0, 1]) for (let k = 0; k < n; k++) { const a = (k + (i ? .5 : 0)) / n * TAU, R = i ? 12 : 14.6; g.save(); g.rotate(a); if (!pass) { objP(g, -2.6, -4, 0, -R, 2.6, -4); objS(g, ED, 2.6); } else { objP(g, -2.6, -4, 0, -R, 2.6, -4); objF(g, objG(g, 0, -4, 0, -R, '#2f8f98', '#c8646a', '#ff5a2e', '#ff3a20')); objP(g, -2.4, -4, -.2, -R + .8, -.5, -4); objF(g, objG(g, 0, -4, 0, -R, '#8ff0e0', '#ffb08a', '#ffd9a0')); } g.restore(); } });
  const N = 8;
  foeReg('geodling', (g, e, t, K, C, ed, id, wx) => {
    const st = foeKO ? 0 : e.st | 0, tm = Math.max(0, e.tm || 0), o = foeBlink(t, id), W = foeW;
    // 0 lies flat and strolls … 1 a ball of points
    let h = st === 1 ? ez(tm / .38) : st === 2 ? 1 : st === 3 ? 1 - ez(tm / .42) : 0; if (st === 2 && tm < .1) h = 1 + Math.sin(tm / .1 * Math.PI) * .18;
    if (st === 4 || st === 5) {                              // the marble
      const pop = st === 4 ? 1 + Math.sin(tm * 34) * .2 * Math.max(0, 1 - tm / .35) : 1, left = (e.life || 7) - tm, k = st === 5 ? cl((1.2 - left) / 1.2) : 0, sh = k ? Math.sin(t * 74) * k * .9 : 0; g.translate(sh, -8.2); if (st === 5) { g.globalAlpha = .34; for (let i = 1; i < 4; i++) { objE(g, -i * 3.4, .6, 7.4 - i, 7 - i * 1.3); objF(g, '#a8f4ff'); } g.globalAlpha = 1; } objGlow(g, 0, 0, 19, '#5fe4ff', .5 + .2 * Math.sin(t * 5)); g.scale(2 - pop, pop);
      g.save(); g.rotate(st === 5 ? wx / 8 : Math.sin(tm * 30) * .3); putC(g, glass(), 0, 0); if (k) { g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (const L of [[-1, -8, 1, -4, -2, -1, 1, 2], [1, -4, 5, -3, 7, -5], [-2, -1, -6, 1, -7, 5], [1, 2, 0, 5, 3, 8]].slice(0, 1 + Math.ceil(k * 3))) { g.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) g.lineTo(L[i], L[i + 1]); } objS(g, '#0b2348', 2.2); objS(g, '#ffffff', 1); } g.restore();
      // polish that does not turn: a flat shine on top (stand here), a rim of light below
      objE(g, 0, -6.4, 4.8, 1.5); objF(g, '#ffffff'); g.beginPath(); g.arc(0, 0, 7, .5, 1.9); objS(g, 'rgba(230,255,255,.75)', 1.3); objC(g, -5.2, -2.6, .9); objF(g, 'rgba(255,255,255,.9)'); const q = (t * .9 + id * .3) % 1; if (q < .4) objSparkle(g, 5.4, -5, 3.6 * Math.sin(q / .4 * Math.PI), '#ffffff'); if (k && Math.sin(t * 30) > .1) { g.globalAlpha = k * .5; objC(g, 0, 0, 8.4); objF(g, '#ffffff'); g.globalAlpha = 1; } return;
    }
    const a = wx / 9 * TAU, walk = st === 0 && !foeKO, s = walk ? .5 - .5 * Math.cos(a / 2 * 2) : 0, dz = st === 6, wob = dz ? Math.sin(t * 7) * .1 : 0, tuck = cl(h), near = st === 1 || st === 3;
    if (st === 1) g.translate(Math.sin(t * 62) * .55 * (1 - tuck * .4), 0); if (st === 2) objGlow(g, 0, -7.5, 18, '#ff5a2a', .32 + .12 * Math.sin(t * 6));
    for (const [x, ph] of [[-5.6, 0], [-.6, 2.1], [4.6, 4.2]]) foeFoot(g, x * (1 - tuck * .45) + (walk ? Math.sin(a + ph) * 1.6 : 0), foeKO ? Math.sin(t * 30 + ph) * 2 + 1 : walk ? -Math.max(0, Math.cos(a + ph)) * 1.3 : 0, 1.8 * (1 - tuck * .5), '#f0b6b0', ED);
    const br = 1 + Math.sin(t * 3 + id) * .02, spk = st === 2 || st === 1 && tuck > .97, sx = spk ? 1 : (1 + s * .07) * (1 - tuck * .16), sy = spk ? 1 : (1 - s * .07) * br * (1 + tuck * .06), cy = -6.6 - tuck * 1.7; g.save(); g.rotate(wob); g.scale(sx, sy);
    // the coat, far row first: from flat along the back to a full circle
    const coat = (i, r2) => { const u = i / (N - 1), a0 = lerp(-2.05, .55, u), a1 = -2.62 + u * 5.24, A = lerp(a0, a1, tuck) + Math.sin(t * 3 + i + id) * .03 + (walk ? Math.sin(a + i * .8) * .05 : 0), R = lerp(4.6, 5.6, tuck), l = lerp(5 + Math.sin(u * Math.PI) * 1.6, 7.8, h) * (r2 ? .82 : 1), bx = lerp(-7.8 + u * 9.6, Math.sin(A) * R, tuck), by = lerp(-5.6 - Math.sin(u * Math.PI) * 3.6, cy - Math.cos(A) * R, tuck), lie = lerp(-.95 + u * .5, A, tuck); g.save(); g.translate(bx, by); g.rotate(lie + (r2 ? .2 : 0)); quill(g, l, lerp(2.1, 1.9, tuck) * (r2 ? .9 : 1), cl(h)); g.restore(); };
    if (spk) { const b = 1 + .06 * Math.sin(t * 5 + id), q = st === 2 && tm < .12 ? 1 + Math.sin(tm / .12 * Math.PI) * .2 : 1; putC(g, thorns(1), 0, cy, q * (2 - b) * .86); putC(g, thorns(0), 0, cy, q * b * .86); } else if (!dz) for (let i = 0; i < N; i += 2) coat(i, 1);
    if (tuck < .98) { g.save(); g.scale(1 - tuck * .16, 1 + tuck * .1); put(g, soft(), -14, -17); g.restore(); } if (tuck > .3) { g.globalAlpha = cl((tuck - .3) * 2.4); putC(g, ball(), 0, cy, .94); g.globalAlpha = 1; }
    if (!dz) { if (!spk) for (let i = 1; i < N; i += 2) coat(i, 0); } else { g.beginPath(); g.moveTo(-9, -3.4); g.bezierCurveTo(-9.6, -9.6, -3.4, -13, 1.6, -11.8); g.quadraticCurveTo(-2.6, -7, -4.4, -2.4); g.quadraticCurveTo(-7, -1.8, -9, -3.4); g.closePath(); objInk(g, '#7fe9f4', ED, 1.9); objE(g, -5, -8.8, 2.6, 1, -.7); objF(g, '#ffffff'); }      // polished bald for the moment
    // the face: shy all the way
    if (tuck > .8) { const p = st === 2 ? .62 + .2 * Math.sin(t * 2.4 + id) : 1; objE(g, 1.4, cy + .3, 5.6, 3); objF(g, '#080e20'); if (st === 2) { foeEye(g, -.9, cy + .3, 2.1, Math.min(o, p), '#080e20'); foeEye(g, 3.8, cy + .3, 1.9, Math.min(o, p), '#080e20'); } }
    else {
      if (dz) { for (const X of [2.2, 7]) { g.beginPath(); for (let i = 0; i < 12; i++) { const q = i * .85 + t * 9; g.lineTo(X + Math.cos(q) * 2.4 * i / 13, -6.6 + Math.sin(q) * 2.4 * i / 13); } objS(g, ED, .9); } objE(g, 5, -2.6, 1.2, .9); objF(g, '#a03a5c'); }
      else if (near && st === 1) { g.lineCap = g.lineJoin = 'round'; for (const [x, q] of [[2.2, 1], [7, -1]]) { g.beginPath(); g.moveTo(x - 1.6 * q, -8.2); g.lineTo(x + 1.2 * q, -6.7); g.lineTo(x - 1.6 * q, -5.2); objS(g, ED, 1.2); } g.beginPath(); g.moveTo(3.4, -2.9); g.quadraticCurveTo(4.6, -4, 5.8, -2.9); objS(g, ED, 1); }
      else { const y = -6.8 - s * .3; foeEye(g, 7.2, y, 1.8, o, ED); foeEye(g, 2.2, y + .2, 2.4, o, ED); g.beginPath(); if (st === 3) { objE(g, 5, -2.8, .9, 1); objF(g, '#a03a5c'); } else { g.moveTo(3.8, -3.2); g.quadraticCurveTo(5, -2.2, 6.4, -3.3); objS(g, ED, 1); } }
      for (const x of [.2, 8.6]) { objE(g, x, -4, 1.3, .8); objF(g, near ? 'rgba(255,90,130,.75)' : 'rgba(255,130,150,.55)'); }
    }
    g.restore();
    if (st === 1 && tm < .3) { g.save(); g.translate(9, -15 - tm * 8); if (e.dir < 0) g.scale(-1, 1); g.globalAlpha = 1 - tm / .3; objL(g, 0, 0, 0, -3.4, '#ffffff', 1.6); objC(g, 0, 2.2, .9); objF(g, '#ffffff'); g.restore(); g.globalAlpha = 1; }
    if (dz && !foeKO) for (let i = 0; i < 3; i++) { const q = t * 5 + i * TAU / 3; objSparkle(g, 4 + Math.cos(q) * 7.4, -15 + Math.sin(q) * 2, 2.6, '#ffe9a0'); } void W;
  }, 1);
  const f = DRAW.geodling; DRAW.geodling = (g, e, W, x, y, t) => { if (!e.up) return f(g, e, W, x, y, t); g.save(); g.translate(0, 2 * y + (e.h || 15)); g.scale(1, -1); f(g, e, W, x, y, t); g.restore(); };        // on the ceiling of an upside-down room
}
