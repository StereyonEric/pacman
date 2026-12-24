// ============================================================================
// gfx/foes_sun.js : the people of the First Flame (sim/land16.js)
//   emberling  a lost spark with a cowlick. Loves you. Bangs like a cracker when you bump it
//   sunspore   a pod that cannot keep its breath in; the springy lashes on top say "bounce here"
//   ashknight  a small iron stove that was knighted by mistake; the sword is longer than he is
//   flarebat   sleeps as a lantern, dives as a comet, flies home as a broken umbrella
// The rule of the land shows on every body: hot and bright = hurts, grey and smoking = yours.
// Everything is private to this block. sunCurve comes from the simulation.
// ============================================================================
// old friends are cool-coloured here (the land itself is all fire) and each carries a lit candle stub
FOEC.sun = { p: ['#ece6ff', '#8f86e2', '#3b3190'], q: ['#d0fff2', '#3fbfa6', '#11565c'], r: ['#ffe0f2', '#f26aae', '#84205c'] };
foeWear.sun = (g, ed) => {
  objE(g, 0, -.5, 4.7, 1.5); objInk(g, objG(g, -4, 0, 4, 0, '#ffe6a0', '#c8842c'), ed, 1.6); g.beginPath(); g.moveTo(-2.3, -.8); g.lineTo(-2.1, -5); g.quadraticCurveTo(0, -6, 2.1, -4.8); g.lineTo(2.2, -2.6); g.quadraticCurveTo(3.3, -2, 2.7, -.8); g.closePath(); objInk(g, objG(g, -2, 0, 2.4, 0, '#fffaf0', '#ecd2b0'), ed, 1.6);
  g.beginPath(); g.moveTo(0, -5.2); g.bezierCurveTo(-3, -6, -1.6, -8.6, .5, -10.4); g.bezierCurveTo(.6, -8.6, 2.6, -7, 0, -5.2); objInk(g, '#ff9a2c', ed, 1.4); objE(g, 0, -6.3, .7, 1.1); objF(g, '#fff6c0');
};
{
  const ED = '#26081a', HOT = ['#fffbe0', '#ffd24a', '#ff8a24', '#e8381a'], ASH = ['#dcd8e4', '#9a94a8', '#565064'], fr = v => v - Math.floor(v), ez = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), out = k => k >= 1 ? 1 : 1 - (1 - k) * (1 - k) * (1 - k);
  const dot = (g, x, y, r, c) => { objC(g, x, y, r > 0 ? r : 0); objF(g, c); };
  const limb = (g, c, w, x0, y0, kx, ky, x1, y1) => { g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(kx, ky, x1, y1); objS(g, ED, w + 1.9); objS(g, c, w); };
  const smoke = (g, x, y, t, n, h, a, c = '#8f8798') => { const o = g.globalAlpha; for (let i = 0; i < n; i++) { const q = fr(t * .8 + i / n); g.globalAlpha = o * Math.sin(q * Math.PI) * a; dot(g, x + Math.sin(q * 6 + i * 2.1) * (1 + q * 2), y - q * h, .8 + q * 2, c); } g.globalAlpha = o; };
  const dizzy = (g, x, y, r, t) => { for (let i = 0; i < 3; i++) { const q = t * 5 + i * TAU / 3; objSparkle(g, x + Math.cos(q) * r, y + Math.sin(q) * r * .3, 2.6, '#ffe27a'); } };
  // three nested licks in one direction; k scales the inner ones
  const lick = (g, x, y, dx, dy, r, L, w, c) => { for (let i = 0; i < c.length; i++) { const k = 1 - i * .3; g.beginPath(); heroTongue(g, x, y, dx, dy, r * k, L * k, w * k); if (!i) { g.lineJoin = 'round'; objS(g, ED, 1.8); } objF(g, c[i]); } };
  const pre = (W, e, x, y, d) => { objTK(W); foeKO = e.dead || e.ko ? 1 : 0; foeW = W; foeLook(W, x, y, d); };
  // register a walker: origin its feet, facing +x, may stand on a ceiling
  const reg = (type, f) => { DRAW[type] = (g, e, W, x, y, t) => {
    const w = e.w, h = e.h, d = e.dir < 0 ? -1 : 1, fz = e.fz > 0, id = Math.abs(e.id || 0) % 97; pre(W, e, x + w / 2, y + h * .4, d); g.save(); g.translate(x + w / 2, y + h); if (e.up) { g.translate(0, -h); g.scale(1, -1); foeLY *= -1; }
    if (!foeKO) { const q = e.slope ? tAt(W, Math.floor((x + w / 2) / T), Math.floor((y + h - 1) / T)) : 0, r = objEase(W, e, q === SLR ? -.6 : q === SLL ? .6 : 0, 14); if (Math.abs(r) > .01) g.rotate(r); if (e.gr) { objE(g, 0, .4, w * .62, 1.6); objF(g, 'rgba(30,4,16,.34)'); } }
    if (d < 0) g.scale(-1, 1); f(g, e, fz ? 7.3 + id : t, id, x * d, fz); g.restore(); if (fz) foeIce(g, e, x, y); objLight(x + w / 2, y + h / 2, 44, '#c8a0b8', .6);
  }; };

  // ---------------------------------------------------------------- EMBERLING
  const EM = ['#ff5268', '#ff9c78', '#fff0cc'], EMG = ['#6e6478', '#948a9e', '#b8b0c0'];
  // round belly, one lick that points up and curls sideways by w
  const drop = (g, r, L, w) => { g.beginPath(); g.moveTo(-r, .2); g.bezierCurveTo(-r, -r * .98, -r * .3 + w * .1, -r * 1.1, w, -L); g.bezierCurveTo(w * .5 + r * .3, -L * .7, r, -r * 1.02, r, .2); g.bezierCurveTo(r, r * 1.28, -r, r * 1.28, -r, .2); g.closePath(); };
  const boomS = () => spr('snBoom', 84, 84, g => {         // the flare, radius 34 of 42
    g.translate(42, 42); const ring = (R, z, n, o) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU + o, q = i & 1 ? R : R + z * (i % 4 ? 1 : .55); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); };
    ring(29, 11, 13, 0); g.lineJoin = 'round'; objInk(g, '#e8341a', ED, 2.4); ring(26, 8, 13, .24); objF(g, '#ff7a22'); ring(21, 7, 11, .5); objF(g, '#ffc23c'); objC(g, 0, 0, 20); objF(g, objRG(g, 0, 0, 21, '#ffffff', '#fffbe0', 'rgba(255,226,120,.9)', 'rgba(255,200,70,0)'));
  });
  DRAW.emberling = (g, e, W, x, y, t0) => {
    const id = Math.abs(e.id || 0) % 97, fz = e.fz > 0, t = fz ? 7.3 + id : t0 + id, st = e.st | 0, tm = e.tm || 0, cx = x + 5, cy = y + 5, P = W.P, near = Math.hypot(P.x - x, P.y - y); pre(W, e, cx, cy, 1);
    if (g === NOG) boomS(); const sp = Math.hypot(e.vx || 0, e.vy || 0), fl = e.fl || 28;
    if (st === 2 || st === 3) {                            // where it will hurt
      const k = st === 2 ? clamp(tm / .5, 0, 1) : 1; if (st === 2) { g.globalAlpha = .1 + k * .2; dot(g, cx, cy, fl, '#ff5a1e'); g.globalAlpha = .55 + k * .45; g.save(); g.translate(cx, cy); g.rotate(t * 1.6); g.setLineDash([5, 3.8]); g.lineCap = 'butt'; objC(g, 0, 0, fl); objS(g, ED, 3); objS(g, Math.sin(tm * 60) > 0 ? '#ffffff' : '#ffb03c', 1.5); g.setLineDash([]); g.restore(); g.globalAlpha = .8 * k; objC(g, cx, cy, fl * (1.02 - k * .7)); objS(g, '#fff3c0', 1.1); g.globalAlpha = 1; }
      else { const q = clamp(tm / .3, 0, 1), z = (.45 + .6 * out(q * 2.6)) * fl / 34; g.globalAlpha = q > .62 ? 1 - (q - .62) / .38 : 1; g.save(); g.translate(cx, cy); g.rotate(id + tm * 2); putC(g, boomS(), 0, 0, z); g.restore(); g.globalAlpha = 1; objLight(cx, cy, 90, '#ffb040', 1); }
    }
    if (st === 1 || st === 5) for (let i = 1; i < (st === 5 ? 7 : 4); i++) { const q = i / (st === 5 ? 7 : 4), k = Math.min(1, sp / 90) * (st === 5 ? .055 : .03), X = cx - (e.vx || 0) * k * i + Math.sin(t * 9 - i) * 1.1, Y = cy - (e.vy || 0) * k * i + Math.cos(t * 8 - i * 1.4) * 1.1; g.globalAlpha = (1 - q) * .9; dot(g, X, Y, 3.6 * (1 - q) + .5, i & 1 ? '#ff7a7a' : '#ffd8a8'); } g.globalAlpha = 1;
    // which way the lick streams
    const lag = st === 5 ? .014 : .007, ux = -(e.vx || 0) * lag, uy = -1 - (e.vy || 0) * lag, a = clamp(Math.atan2(ux, -uy), -2.2, 2.2), sw = st === 0 ? 1 : st === 4 ? .72 : st === 2 ? 1 + ez(tm / .5) * .5 : st === 3 ? 1.35 : 1, str = clamp(sp / 260, 0, .3), joy = st === 5 || st === 1 && (fr(t * .21) < .16 || W.fever > 0);
    g.save(); g.translate(cx + (st === 2 ? Math.sin(tm * 90) * (.5 + tm * 2.4) : 0), cy + (st === 0 ? .6 : st === 4 ? 1.2 : 0)); if (st === 1) { const q = 1 + Math.sin(t * 7) * .06; g.scale(q, 2 - q); } if (st === 2 || st === 3) g.scale(sw, sw);
    const warm = st === 4 ? clamp((tm - .5) / 1.5, 0, 1) : 1, col = st === 0 ? ['#4a3340', '#6e4a50', '#8c5c58'] : st === 4 ? EMG : st === 2 && Math.sin(tm * 50) > .2 - tm || st === 3 ? ['#ffd890', '#fff6d0', '#ffffff'] : EM, L = (st === 0 ? 7.6 : st === 4 ? 6.6 : 11) + Math.sin(t * 8) * .8 + str * 12, w = st === 4 ? 3.4 : (2.6 + Math.sin(t * 5.3) * 1.6) * (1 - str * 2);
    if (st && st !== 4) objGlow(g, 0, -1, 15, '#ffb070', .6);
    // small hands: they wave, hang or cover the eyes
    g.lineCap = 'round'; for (const s of [-1, 1]) { const q = st === 0 ? .9 : st === 4 ? 1.1 : joy ? -1 + Math.sin(t * 16 + s) * .3 : .1 + Math.sin(t * 6 + s * 1.5) * .35, X = s * 4.4, Y = 1; objL(g, X, Y, X + s * Math.cos(q) * 3, Y + Math.sin(q) * 3, ED, 3.4); objL(g, X, Y, X + s * Math.cos(q) * 3, Y + Math.sin(q) * 3, col[1], 1.8); }
    g.save(); g.rotate(a * .8); drop(g, 5.3, L, w); g.lineJoin = 'round'; objInk(g, col[0], ED, 2.2); g.save(); g.clip(); drop(g, 4, L * .74, w * .7); objF(g, col[1]); g.translate(0, .9); drop(g, 2.6, L * .4, w * .3); objF(g, col[2]); g.restore();
    if (st === 4 && warm > 0) { g.save(); drop(g, 5.3, L, w); g.clip(); const Y = 5.6 - warm * 13; g.beginPath(); g.rect(-9, Y, 18, 20); objF(g, EM[0]); g.beginPath(); g.rect(-9, Y + 1.6, 18, 20); objF(g, EM[1]); g.restore(); }    // warmth creeps back up: full = ready again
    if (st === 0) { const q = .55 + .45 * Math.sin(t * 2); g.globalAlpha = q; g.beginPath(); g.moveTo(-4.4, 2.4); g.lineTo(-2.4, 3.4); g.lineTo(-1.4, 5); g.moveTo(1.6, -5); g.lineTo(.6, -3.6); g.lineTo(2.4, -2.8); g.moveTo(4.6, .8); g.lineTo(3, 2.6); g.lineTo(3.6, 4); objS(g, '#ff9a3c', 1.1); g.globalAlpha = 1; } g.restore();
    // face
    const f = clamp((e.dir || 1) * .9 + foeLX * .4, -1.2, 1.2), peek = st === 0 && near < (e.rg || 5) * T + 46 ? 1 : 0, eo = st === 0 ? (peek ? clamp(1 - (near - (e.rg || 5) * T) / 46, .25, .8) : .1) : st === 4 ? .5 : joy ? .1 : foeBlink(t, id);
    if (st === 3) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 3.3, -2); g.lineTo(s * 1.3, -.6); g.lineTo(s * 3.3, .7); objS(g, ED, 1); } objE(g, 0, 2.6, 1.5, 1.7); objF(g, '#a01c1c'); }
    else if (st === 2) { foeLX *= .2; foeLY *= .2; foeEye(g, -2.1, -.4, 2.1, 1, ED); foeEye(g, 2.1, -.4, 2.1, 1, ED); objE(g, 0, 3, .8, 1); objF(g, '#8a1c1c'); }
    else if (joy && !foeKO) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(f + s * 2.1 - 1.4, .3); g.quadraticCurveTo(f + s * 2.1, -2.2, f + s * 2.1 + 1.4, .3); objS(g, ED, 1.1); } g.beginPath(); g.moveTo(f - 1.5, 1.7); g.quadraticCurveTo(f, 4.8, f + 1.5, 1.7); g.closePath(); objF(g, '#a01c2c'); }
    else { if (st === 4) { foeLX = -.9; foeLY = -.3; } foeEye(g, f - 2.1, -.4, 2, eo, ED); foeEye(g, f + 2.1, -.4, st === 0 && peek ? 0.01 + 1.8 : 2, st === 0 ? .1 : eo, ED); g.beginPath(); if (st === 4) { g.moveTo(f - 1.1, 3.1); g.quadraticCurveTo(f, 2, f + 1.1, 3.1); foeBrow(g, f - 2.1, -2, 1.7, .5, ED, 1); foeBrow(g, f + 2.1, -2, 1.7, -.5, ED, 1); } else if (st === 0) g.arc(f, 2.6, .7, 0, TAU); else { g.moveTo(f - 1.1, 2); g.quadraticCurveTo(f, 3.3, f + 1.1, 2); } objS(g, ED, .9); }
    if (st && st !== 4) for (const s of [-1, 1]) { objE(g, f + s * 3.9, 1.7, 1, .65); objF(g, 'rgba(255,60,80,.5)'); } g.restore();
    if (st === 0) { if (!peek) for (let i = 0; i < 2; i++) { const q = fr(t * .4 + i / 2); g.globalAlpha = Math.sin(q * Math.PI) * .85; dot(g, cx + 4 + q * 6 + Math.sin(q * 7) * 1.4, cy - 5 - q * 11, .8 + q * 1, '#ffe2b8'); } g.globalAlpha = 1; } else if (st === 4) smoke(g, cx + 1.5, cy - 7, t, 3, 13, .8 * (1 - warm * .7));
    if (fz) foeIce(g, e, x, y); if (st !== 0 && st !== 4) objLight(cx, cy, 46, '#ffb070', .9); else objLight(cx, cy, 26, '#ff9a5a', .5);
  };

  // ---------------------------------------------------------------- SUNSPORE
  const podS = hot => spr('snPod' + hot, 24, 24, g => {    // radius 7 around 12,12
    g.translate(12, 12); objC(g, 0, 0, 7); objInk(g, hot ? objRG(g, 0, 0, 7.4, '#ffffff', '#fff2a8', '#ffb02e', '#f0481a') : objRG(g, -2, -3, 12.5, '#ffc6f0', '#d65cc0', '#a83aa4', '#4c1660'), ED, 2.2); g.save(); objC(g, 0, 0, 7); g.clip(); g.lineCap = 'round';
    for (const s of [-1, 1]) for (const [q, w] of [[3.1, 1], [6.6, .9]]) { g.beginPath(); g.moveTo(s * 1.2, -8); g.quadraticCurveTo(s * q * 1.35, 0, s * 1.2, 8); objS(g, hot ? 'rgba(200,40,10,.5)' : 'rgba(60,10,80,.45)', w); g.beginPath(); g.moveTo(s * 1.2 - .8, -8); g.quadraticCurveTo(s * q * 1.35 - .8, 0, s * 1.2 - .8, 8); objS(g, 'rgba(255,240,255,.28)', .6); }
    if (!hot) { objE(g, 0, 5.4, 6, 3); objF(g, 'rgba(255,170,90,.5)'); } g.restore(); objE(g, -2.8, -4.2, 2.1, 1, -.6); objF(g, 'rgba(255,255,255,.85)');
  });
  const beakS = hot => spr('snBeak' + hot, 14, 12, g => {  // pivot 3,6, points +x
    g.translate(3, 6); objP(g, -1.6, -3, 3, -2.2, 8.6, 0, 3, 2.2, -1.6, 3); objInk(g, objG(g, -1, 0, 8, 0, ...(hot ? ['#ffe27a', '#ff8a24', '#ff3c18'] : ['#8a2a88', '#ffb45a'])), ED, 1.8); objL(g, 0, 0, 7, 0, ED, .8); objL(g, 0, -1.3, 4.6, -.8, 'rgba(255,255,255,.6)', .8);
  });
  DRAW.sunspore = (g, e, W, x, y, t0) => {
    const id = Math.abs(e.id || 0) % 97, fz = e.fz > 0, t = fz ? 7.3 + id : t0 + id, st = foeKO0(e) ? 0 : e.st | 0, tm = e.tm || 0, cx = x + 7, cy = y + 7, n = e.n || 4, A = e.a || 0; pre(W, e, cx, cy, 1); if (g === NOG) { podS(0); podS(1); beakS(0); beakS(1); }
    if (st === 4) {                                        // gone for a moment: a glint and a ring that fills until it is back
      const k = clamp(tm / (e.back || 3), 0, 1), z = Math.max(0, 1 - tm * 3.4); if (z > 0) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + id, r = 8 + (1 - z) * 16; g.globalAlpha = z; g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + tm * 9); objE(g, 0, 0, 3 * z + .6, 1.5 * z + .4); objInk(g, i & 1 ? '#7df5e4' : '#e070cc', ED, 1.1); g.restore(); }
      g.lineCap = 'round'; g.globalAlpha = .5; g.setLineDash([.1, 3.6]); objC(g, cx, cy, 7); objS(g, '#d8fff6', 1.4); g.setLineDash([]); g.globalAlpha = .85; g.beginPath(); g.arc(cx, cy, 7, -Math.PI / 2, -Math.PI / 2 + TAU * k); objS(g, '#7df5e4', 1.4); g.globalAlpha = 1; objSparkle(g, cx, cy, 2 + k * 3 + Math.sin(t * 6), '#ffffff'); return;
    }
    const sw = st === 1 ? clamp(tm / .9, 0, 1) : 0, last = st === 1 ? clamp((tm - .6) / .3, 0, 1) : 0, seed = st === 3 ? clamp(tm / .8, 0, 1) : 1, z = st === 3 ? .3 + ez(seed) * .55 + (seed > .8 ? Math.sin((seed - .8) * 15.7) * .15 : 0) : 1 + ez(sw) * .57, bob = Math.sin(t * 3) * .05, sx = z * (1 + bob * (st ? 0 : 1)), sy = z * (1 - bob * (st ? 0 : 1)), jx = last ? Math.sin(tm * 95) * last * 1.2 : 0, jy = last ? Math.cos(tm * 83) * last : 0, vy = clamp((e.vy || 0) / 60, -1, 1);
    if (sw) {                                              // rays: exactly where the sparks are going
      const R = (e.rg || 4) * T; for (let k = 0; k < n; k++) { const a = A + k / n * TAU, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 6; i++) { const q = fr(i / 6 + tm * 1.4), r = 16 + q * (R - 14) * (.35 + .65 * sw); g.globalAlpha = sw * (1 - q) * .95; g.save(); g.translate(cx + c * r, cy + s * r); g.rotate(a); objP(g, 2.6, 0, -1.6, -1.9, -.6, 0, -1.6, 1.9); objF(g, last ? '#ffffff' : '#ffb84a'); g.restore(); } } g.globalAlpha = 1; objGlow(g, cx, cy, 16 + sw * 14, '#ff8a2a', .3 + sw * .5);
    } else if (st === 3 && tm < .3) { g.globalAlpha = 1 - tm / .3; objC(g, cx, cy, 6 + tm * 70); objS(g, '#ffd890', 2.4 * (1 - tm / .3) + .3); g.globalAlpha = 1; }
    g.save(); g.translate(cx + jx, cy + jy); g.scale(sx, sy);
    // springy lashes on top: stiff when it holds its breath
    g.lineCap = 'round'; if (st !== 3 || seed > .5) for (let i = 0; i < 5; i++) { const u = i - 2, q = u * .42 + Math.sin(t * 3.2 + i * .7) * .1 * (1 - sw) - vy * .1 * u, l = (11.4 - Math.abs(u) * .9) * (st === 3 ? (seed - .5) * 2 : 1 - sw * .18), X = Math.sin(q) * l, Y = -Math.cos(q) * l, c = sw > .5 ? '#ffe27a' : '#38cfc2'; g.beginPath(); g.moveTo(u * 1.1, -5.4); g.quadraticCurveTo(u * 1.3, -8, X, Y); objS(g, ED, 2.4); objS(g, c, 1.1); dot(g, X, Y, 2.3, ED); dot(g, X, Y, 1.6, sw > .5 ? '#fff3b0' : '#8ffcec'); dot(g, X - .4, Y - .5, .55, '#ffffff'); }
    const bk = st === 3 ? 0 : .42 + sw * .62; if (bk) for (let k = 0; k < n; k++) { const a = A + k / n * TAU; g.save(); g.rotate(a); g.translate(5 + sw * .6 + last * Math.sin(tm * 60) * .4, 0); g.scale(bk, .75 + sw * .3); put(g, beakS(0), -3, -6); if (sw) { g.globalAlpha = sw; put(g, beakS(1), -3, -6); g.globalAlpha = 1; } g.restore(); }
    putC(g, podS(0), 0, 0); if (sw) { g.globalAlpha = last ? .85 + .15 * Math.sin(tm * 70) : sw * .85; putC(g, podS(1), 0, 0); g.globalAlpha = 1; }
    // face: hums, holds its breath, cannot any more
    const o = foeBlink(t, id); if (st === 3) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 2.4 - 1.5, .2); g.quadraticCurveTo(s * 2.4, 1.6, s * 2.4 + 1.5, .2); objS(g, ED, 1.1); } objE(g, 0, 3, .9, .7); objF(g, ED); }
    else if (last && !foeKO) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 4, -2); g.lineTo(s * 1.6, -.5); g.lineTo(s * 4, 1); objS(g, ED, 1.1); } }
    else { foeEye(g, -2.4, -.7, 2.1, sw ? 1 : o, ED); foeEye(g, 2.4, -.7, 2.1, sw ? 1 : o, ED); }
    if (sw && !foeKO) { for (const s of [-1, 1]) { objE(g, s * 4.4, 2.2, 1.4 + sw * 1, 1.1 + sw * .8); objF(g, 'rgba(232,40,20,.62)'); } g.beginPath(); g.moveTo(-1.3, 3.4); g.quadraticCurveTo(-.4, 2.6, 0, 3.4); g.quadraticCurveTo(.5, 4.1, 1.3, 3.3); objS(g, ED, 1.1); } else if (st !== 3) { objE(g, 0, 2.7, .9, .8 + .4 * Math.max(0, Math.sin(t * 4))); objF(g, ED); for (const s of [-1, 1]) { objE(g, s * 4.4, 1.5, 1.1, .7); objF(g, 'rgba(255,150,170,.7)'); } }
    g.restore(); if (st === 0 && !foeKO) for (let i = 0; i < 2; i++) { const q = fr(t * .5 + i / 2); g.globalAlpha = Math.sin(q * Math.PI) * .8; dot(g, cx + Math.sin(t + i * 3) * 9, cy + 8 + q * 8, .9, '#ffd890'); } g.globalAlpha = 1;
    if (fz) foeIce(g, e, x, y); objLight(cx, cy, sw ? 40 + sw * 34 : 36, sw ? '#ffa040' : '#e080c8', sw ? .9 : .6);
  };
  function foeKO0(e) { return e.dead || e.ko; }

  // ---------------------------------------------------------------- sparks: hot from a spore, cold from the guardian
  const sparkS = cold => spr('snSpark' + cold, 22, 22, g => {
    g.translate(11, 11); const star = (R, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i & 1 ? r : i % 4 ? R * .78 : R; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); }; g.lineJoin = 'round';
    if (cold) { star(8, 3.6); objS(g, '#efe6ff', 3); objS(g, '#a878ff', 1.4); objF(g, '#150624'); star(4, 1.8); objF(g, '#c8a8ff'); dot(g, 0, 0, 1.5, '#ffffff'); } else { star(8, 3.6); objInk(g, objRG(g, 0, 0, 8, '#ffd24a', '#ff8a24', '#e8281a'), ED, 2); star(5, 2.2); objF(g, '#ffe58a'); dot(g, 0, 0, 1.9, '#ffffff'); }
  });
  const tailS = cold => spr('snTail' + cold, 28, 10, g => { g.beginPath(); g.moveTo(27, 1); g.quadraticCurveTo(12, 2, 0, 5); g.quadraticCurveTo(12, 8, 27, 9); g.closePath(); objF(g, objG(g, 0, 0, 27, 0, ...(cold ? ['rgba(150,110,255,0)', 'rgba(170,130,255,.75)', '#f0e8ff'] : ['rgba(255,60,20,0)', 'rgba(255,110,30,.75)', '#ffe08a']))); });
  DRAW.sunspark = (g, e, W, x, y, t) => {
    const c = e.boss ? 1 : 0, cx = x + 4, cy = y + 4, a = Math.atan2(e.vy || 0, e.vx || 0), L = e.life || 5, k = Math.min(1, (e.tm || 0) / .08), end = clamp((L - (e.tm || 0)) / .16, .3, 1), z = (.6 + .4 * k) * end; objTK(W); if (V.fx > 1) objHalo(g, cx, cy, 12, c ? '#a070ff' : '#ff8a2a', .6);
    g.save(); g.translate(cx, cy); g.save(); g.rotate(a); g.globalAlpha = .9; put(g, tailS(c), -25 * k, -5 * z, k, z); g.globalAlpha = 1; g.restore(); g.rotate(a + (e.tm || 0) * (c ? 7 : 11)); putC(g, sparkS(c), 0, 0, z * (1 + Math.sin(t * 30 + (e.id || 0)) * .08)); g.restore(); objLight(cx, cy, 30, c ? '#b090ff' : '#ff9a3c', .8);
  };

  // ---------------------------------------------------------------- ASHKNIGHT
  const IRON = ['#d6dcee', '#7e86a6', '#3a3c5a'], KB = 31;  // blade length
  const swordS = h => spr('snSword' + h, 44, 16, g => {    // grip at 7,8, blade to +x
    g.translate(7, 8); g.lineCap = g.lineJoin = 'round'; objR(g, -5, -1.4, 7, 2.8, 1); objInk(g, '#7a3a2c', ED, 1.8); dot(g, -5.6, 0, 2, ED); dot(g, -5.6, 0, 1.3, '#ffb84a');
    g.beginPath(); g.moveTo(2.4, -2.6); g.lineTo(26, -4); g.lineTo(KB + 1.4, .8); g.lineTo(26.6, 3.6); g.lineTo(20, 3); g.lineTo(18.4, 2); g.lineTo(16.6, 3.2); g.lineTo(9, 2.8); g.lineTo(7.8, 1.9); g.lineTo(6.6, 2.7); g.lineTo(2.4, 2.6); g.closePath();
    objInk(g, h === 2 ? objG(g, 0, -4, 0, 4, '#b8b2c2', '#857e92', '#5a5468') : h ? objG(g, 0, -4, 0, 4, '#ff9a34', '#ffe27a', '#ffffff') : objG(g, 0, -4, 0, 4, '#5a5670', '#77738e', '#ff9a4a'), ED, 2); objL(g, 4.4, -.6, 24, -1.2, h === 1 ? '#ffffff' : 'rgba(255,255,255,.35)', 1); if (!h) for (const X of [9, 14, 19]) objL(g, X, -2.4, X + 1.6, -.2, 'rgba(255,140,60,.8)', .8);
    objR(g, 1, -4.6, 2.6, 9.2, 1.2); objInk(g, objG(g, 0, -4, 0, 4, '#ffe08a', '#c07a2a'), ED, 1.8);
  });
  const torsoS = lit => spr('snTorso' + lit, 20, 18, g => { // stove belly with its little door; centre 10,9
    g.translate(10, 9); g.beginPath(); g.moveTo(-5.2, -5); g.quadraticCurveTo(0, -6.8, 5.2, -5); g.bezierCurveTo(7.6, -2, 7.4, 3, 5.4, 5.2); g.quadraticCurveTo(0, 6.8, -5.4, 5.2); g.bezierCurveTo(-7.4, 3, -7.6, -2, -5.2, -5); g.closePath(); objInk(g, objG(g, -6, -5, 6, 5, ...IRON), ED, 2.2); g.beginPath(); g.moveTo(-6, -2.4); g.quadraticCurveTo(-5.4, 3, -3.8, 4.8); objS(g, 'rgba(255,255,255,.35)', 1);
    objR(g, -2, -3, 7, 6, 1.6); objInk(g, lit ? objRG(g, 1.5, 1.4, 5, '#fff6c0', '#ffb63c', '#ff5a1e') : '#241c30', ED, 1.6); for (const X of [-.2, 1.7, 3.5]) objL(g, X, -2.6, X, 2.8, ED, 1); dot(g, -3.6, 0, .8, '#ffd884');
  });
  const helmS = () => spr('snHelm', 24, 24, g => {         // bucket helm with a snout; centre 11,13. The eye slit is left dark
    g.translate(11, 13); g.save(); g.translate(-3.6, -5); g.rotate(-.22); objR(g, -1.9, -5.4, 3.8, 6.4, .6); objInk(g, objG(g, -2, 0, 2, 0, ...IRON), ED, 2); objR(g, -2.7, -6.4, 5.4, 2, .8); objInk(g, IRON[1], ED, 1.8); g.restore();
    g.beginPath(); g.moveTo(-6, 4.6); g.lineTo(-6.4, -1.6); g.bezierCurveTo(-6, -6.4, -2, -7, .4, -7); g.bezierCurveTo(4.4, -7, 6.2, -4, 6.6, -1.6); g.lineTo(9, 1.2); g.quadraticCurveTo(9, 4, 6, 4.8); g.quadraticCurveTo(0, 6, -6, 4.6); g.closePath(); objInk(g, objRG(g, -2, -4, 14, ...IRON), ED, 2.3);
    objP(g, -2.4, -3, 7, -2.6, 8.2, .6, -2.4, .9); g.lineJoin = 'round'; objInk(g, '#160a1c', '#160a1c', 1); g.beginPath(); g.moveTo(-6.2, 2.9); g.quadraticCurveTo(0, 4.4, 7.4, 2.9); objS(g, ED, .9); for (const X of [3, 5, 7]) dot(g, X, 2.6, .5, ED); g.beginPath(); g.moveTo(-4.8, -2.6); g.quadraticCurveTo(-3.6, -5.6, -.4, -5.8); objS(g, 'rgba(255,255,255,.8)', 1.2); objL(g, .5, -6.6, 1.4, -3.4, ED, .8);
  });
  const crescent = (g, R) => { g.beginPath(); g.moveTo(-1, -34); g.bezierCurveTo(R * .66, -39, R + 3, -26, R, 0); g.lineTo(R - 12, 0); g.bezierCurveTo(R - 9, -17, R * .52, -30, -1, -34); g.closePath(); }, reach = (g, R) => { g.beginPath(); g.moveTo(-1, -34); g.bezierCurveTo(R * .66, -39, R + 3, -26, R, 0); g.lineTo(4, 0); g.lineTo(4, -20); g.closePath(); };
  reg('ashknight', (g, e, t, id, wx) => {
    const st = foeKO ? 3 : e.st | 0, tm = e.tm || 0, R = e.rch || 44, tell = e.tell || .6, open = e.open || 1.3, wk = e.post || !e.gr ? 0 : 1, a = wx / 10 * TAU, step = Math.sin(a) * wk, k1 = clamp(tm / tell, 0, 1), HX = 12.8, zz = clamp((R - 6 - HX) / 25.2, .8, 1.5), spent = st === 3 || foeKO, brth = Math.sin(t * (spent ? 7 : 2.4) + id);
    let hx = 5.6, hy = -8.4 - Math.abs(step) * .8, ang = Math.PI + .5 + step * .04, lean = 0, hr = 0, hd = 0, bx = 0, hot = 0;
    if (st === 1) { const k = out(k1 * 1.7); hx = lerp(5.6, .6, k); hy = lerp(-8.4, -24, k); ang = lerp(3.64, 4.3, k) + Math.sin(t * 50) * .03 * k1; lean = -.16 * k; hr = -.1 * k; bx = -1.6 * k; hot = k1; if (k1 > .7) bx += Math.sin(t * 80) * .4; }
    else if (st === 2) { const k = out(tm / .11); hx = lerp(.6, HX, k); hy = lerp(-24, -16.5, k); ang = lerp(4.3, TAU + .62, k); lean = lerp(-.16, .3, k); bx = 3.4 * k; hr = .1 * k; hot = 1; }
    else if (st === 3) { const j = tm < .25 ? Math.sin(tm * 80) * (1 - tm / .25) * .06 : 0; hx = HX; hy = -16.5; ang = .62 + j; lean = .4 + brth * .03; bx = 3.8; hr = .3 + brth * .05; hd = 1.6 + brth * .4; }
    else if (st === 4) { const k = clamp(tm / .35, 0, 1), q = k < .45 ? 0 : ez((k - .45) / .55); hx = lerp(HX, 5.6, q); hy = lerp(-16.5, -8.4, q) - Math.sin(q * Math.PI) * 9; ang = lerp(.62, -2.64, q) + (k < .45 ? Math.sin(t * 70) * .05 : 0); lean = lerp(-.3, 0, q); bx = lerp(-1, 0, q); hr = -.2 * (1 - q); }
    else if (e.post) { hr = Math.sin(t * .9 + id) * .04; hd = brth * .3; } if (foeKO) { ang = 2.2; hx = 9; hy = -14; lean = -.2; hr = -.3; }
    if (st === 1) {                                        // the blow is announced: this much of the air is his
      g.globalAlpha = .1 + k1 * .26; reach(g, R); objF(g, '#ff5a1e'); g.globalAlpha = .12 + k1 * .3; crescent(g, R); objF(g, '#ff6a24'); g.save(); crescent(g, R); g.clip(); g.globalAlpha = .28 + k1 * .3; g.beginPath(); g.moveTo(0, -16); g.arc(0, -16, 70, -1.7, -1.7 + k1 * 2.2); g.closePath(); objF(g, '#ffd24a'); g.restore(); g.globalAlpha = .5 + k1 * .5; g.setLineDash([4, 3]); g.lineDashOffset = -t * 20; crescent(g, R); objS(g, ED, 2.8); objS(g, k1 > .75 && Math.sin(t * 60) > 0 ? '#ffffff' : '#ffe27a', 1.3); g.setLineDash([]); g.lineDashOffset = 0; g.globalAlpha = 1;
    }
    // legs
    const leg = (X, ph, c) => { const k = Math.sin(a + ph) * wk, u = Math.max(0, Math.cos(a + ph)) * wk; const sp = st === 1 || st === 4 ? X * .3 : spent || st === 2 ? X * .5 + (X > 0 ? 2.4 : -1) : 0; limb(g, c, 2.6, X * .8 + bx * .6, -5.4, X + sp * .7, -3.4, X + sp + k * 2, -1.8 - u * 1.6); objE(g, X + sp + k * 2 + .8, -1.3 - u * 1.6, 2.9, 1.7); objInk(g, c, ED, 1.8); }; leg(3, Math.PI, IRON[2]);
    const sword = () => { g.save(); if (st === 3 && !foeKO) { g.beginPath(); g.rect(-60, -80, 140, 80.6); g.clip(); } g.translate(hx, hy); g.rotate(ang); g.scale(zz, zz); put(g, swordS(spent || st === 4 ? 2 : 0), -7, -8); if (hot) { g.globalAlpha = hot; put(g, swordS(1), -7, -8); g.globalAlpha = 1; if (V.fx > 1) objGlow(g, 20, 0, 13, '#ffb03c', hot * .8); } g.restore(); }, sx = bx + Math.sin(lean) * 11, sy = -11.4 + hd * .3;
    if (st === 1 || st === 2) sword();
    limb(g, IRON[2], 2.3, sx + 2.6, sy, (sx + hx) / 2 + 3, (sy + hy) / 2 + 2, hx + Math.cos(ang) * -3.4, hy + Math.sin(ang) * -3.4);
    // ragged little cape
    { const f = i => Math.sin(t * 5 + i * 1.7) * .8 - (wk ? 1 : 0); g.beginPath(); g.moveTo(sx - 1, sy - 1.4); g.quadraticCurveTo(sx - 7, sy + 1, bx - 9 + f(0), -3.4); g.lineTo(bx - 7.4 + f(1) * .5, -5); g.lineTo(bx - 6 + f(2), -2); g.lineTo(bx - 4.4, -4.6); g.lineTo(bx - 3, -2.4); g.lineTo(sx + 1, sy + 3); g.closePath(); objInk(g, spent ? '#6a6072' : '#b03a34', ED, 2); }
    leg(-3, 0, IRON[1]); g.save(); g.translate(bx, -5.4); g.rotate(lean); g.translate(0, -3.4 - Math.abs(step) * .6); g.scale(1 + brth * .015, 1 - brth * .015); putC(g, torsoS(spent ? 0 : 1), 0, 0); if (!spent) { g.globalAlpha = st === 1 ? .6 + k1 * .4 : .35 + .15 * Math.sin(t * 6 + id); objGlow(g, 1.6, 0, 7 + k1 * (st === 1 ? 7 : 0), '#ff9a34', 1); g.globalAlpha = 1; } g.restore();
    if (st !== 1 && st !== 2) sword();
    // head: chimney, slit, two coals for eyes
    g.save(); g.translate(sx + 1 + Math.sin(lean) * 3, sy - 4.6 + hd + (spent ? 1 : 0)); g.rotate(lean * .6 + hr);
    { const X = -4.8, Y = -11.6, up = st === 1 ? k1 : st === 2 ? 1 : 0; if (spent || st === 4) smoke(g, X, Y, t, 4, 15, .85); else { const L = 6 + up * 9 + Math.sin(t * 15 + id) * 1.1; lick(g, X, Y + .6, -.42 - (wk ? .2 : 0), -.9, 1.9 + up * .8, L, Math.sin(t * 11) * 1.4, ['#ff5a1e', '#ffb63c', '#fff6c8']); } }
    put(g, helmS(), -11, -13); const lx = clamp(foeLX, -1, 1) * .9, ly = foeLY * .5, bl = foeBlink(t, id), eye = (X, r) => {
      const x0 = X + lx, y0 = -1.1 + ly; if (foeKO) { g.lineCap = 'round'; objL(g, x0 - 1.2, y0 - 1.1, x0 + 1.2, y0 + 1.1, '#ffb63c', .9); objL(g, x0 + 1.2, y0 - 1.1, x0 - 1.2, y0 + 1.1, '#ffb63c', .9); return; }
      if (spent) { g.lineCap = 'round'; g.beginPath(); g.moveTo(x0 - r, y0 + .2); g.quadraticCurveTo(x0, y0 + 1.5, x0 + r, y0 + .2); objS(g, '#c8a890', 1); return; }
      const mad = st === 1 || st === 2 ? 1 : 0; g.save(); if (mad) { g.beginPath(); g.moveTo(-3, X > 3 ? .4 : -2.4 + k1 * .3); g.lineTo(9, X > 3 ? -2.8 : .6 - 1); g.lineTo(9, 3); g.lineTo(-3, 3); g.clip(); } objE(g, x0, y0, r, Math.max(.25, 1.65 * bl)); objF(g, mad ? '#ffffff' : '#ffc84a'); if (!mad && bl > .5) { objE(g, x0 + lx * .3, y0 - .2, r * .5, .9); objF(g, '#fff8d8'); } g.restore(); }; eye(1.3, 1.35); eye(5.2, 1.1); g.restore();
    // near arm over everything
    limb(g, IRON[0], 2.3, sx - 2.2, sy + .4, (sx + hx) / 2 - 1, (sy + hy) / 2 + 3, hx + Math.cos(ang) * -.8, hy + Math.sin(ang) * -.8); dot(g, sx - 2.4, sy, 2.9, ED); dot(g, sx - 2.4, sy, 2, IRON[1]); dot(g, sx - 2.9, sy - .6, .7, '#ffffff'); dot(g, hx + Math.cos(ang) * -.8, hy + Math.sin(ang) * -.8, 2.2, ED); dot(g, hx + Math.cos(ang) * -.8, hy + Math.sin(ang) * -.8, 1.4, IRON[0]);
    if (st === 2) {                                        // a wing of bright ash
      const k = clamp(tm / .2, 0, 1); g.globalAlpha = .3 * (1 - k * k); reach(g, R); objF(g, '#ffd27a'); g.globalAlpha = k > .8 ? (1 - k) * 5 : 1; crescent(g, R); g.lineJoin = 'round'; objS(g, ED, 1.8); objF(g, '#ff6a1e'); g.save(); crescent(g, R); g.clip(); g.translate(3, 1); g.scale(.96, .95); crescent(g, R); objF(g, '#ffc84a'); g.translate(3, 0); g.scale(.95, .96); crescent(g, R); objF(g, '#fffbe4'); g.restore(); for (let i = 0; i < 7; i++) { const u = -1.3 + i * .2, r = R + 2 + hash2(i, id) * 9 * k; dot(g, Math.cos(u) * r, -4 + Math.sin(u) * r * .8, 1.6 - k, i & 1 ? '#ffe27a' : '#ff8a2a'); } g.globalAlpha = 1; objLight(e.x + 8 + (e.dir || 1) * 26, e.y + 8, 60, '#ffb040', 1);
    } else if (st === 3 && !foeKO) {                       // stuck in the ground, both of them
      const X = R - 6; g.lineCap = 'round'; objP(g, X - 8, .8, X - 5, -1.8, X - 2.4, -.6, X + .6, -2.4, X + 3.4, .8); objInk(g, '#8a5a52', ED, 1.4); if (tm < .5) for (let i = 0; i < 6; i++) { const q = tm / .5, h = hash2(i, id + 5); g.globalAlpha = 1 - q; dot(g, X + (h - .5) * 34 * q, -2 - Math.sin(q * 2.6) * (8 + h * 9), 1.7 - q * .6, i & 1 ? '#cfc6d2' : '#ffb45a'); } g.globalAlpha = 1;
      for (let i = 0; i < 2; i++) { const q = fr(t * 1.1 + i / 2); g.globalAlpha = 1 - q; const Xs = sx + 6 + q * 9, Ys = sy - 9 - q * 8 + q * q * 20; g.beginPath(); g.moveTo(Xs, Ys - 2); g.quadraticCurveTo(Xs + 1.7, Ys + 1, Xs, Ys + 1.3); g.quadraticCurveTo(Xs - 1.7, Ys + 1, Xs, Ys - 2); objInk(g, '#d6f4ff', ED, 1); } g.globalAlpha = 1;
      if (open - tm < .3) { g.globalAlpha = .8; objSparkle(g, sx + 4, sy - 7, 3 * Math.sin(clamp((open - tm) / .3, 0, 1) * Math.PI), '#ffc84a'); g.globalAlpha = 1; }
    }
  });

  // ---------------------------------------------------------------- FLAREBAT
  const BC = ['#b48ad8', '#5c3a92', '#28124a'];
  // right wing, root at 3,14. m 0 = made of flame, 1 = burnt to the ribs
  const wingS = m => spr('snWing' + m, 30, 26, g => {
    g.translate(3, 14); g.lineCap = g.lineJoin = 'round'; const F = [[23.4, -4.6], [18, 6.4], [10.6, 9.4], [4.4, 7.4]];
    if (m) { g.beginPath(); g.moveTo(8.4, -9); g.quadraticCurveTo(16, -4, 20, .8); g.lineTo(16.4, -.8); g.lineTo(15, 3.2); g.lineTo(12.4, .2); g.lineTo(9, 5); g.lineTo(7.6, 1); g.lineTo(3.4, 4); g.lineTo(0, 1); g.closePath(); g.globalAlpha = .9; objInk(g, '#8a8096', ED, 1.4); g.globalAlpha = 1; }
    else {
      g.beginPath(); g.moveTo(0, -2); g.quadraticCurveTo(3, -8, 8.6, -10); g.quadraticCurveTo(17, -11, 24.4, -5); g.quadraticCurveTo(21, -4, 20, -1); g.quadraticCurveTo(20.6, 4, 18.6, 8.6); g.quadraticCurveTo(16, 4.4, 13.6, 5); g.quadraticCurveTo(13, 9, 10.4, 11.4); g.quadraticCurveTo(9.6, 6.6, 7.2, 6); g.quadraticCurveTo(6.4, 8.6, 4, 9.4); g.quadraticCurveTo(3, 5, 0, 3); g.closePath(); objInk(g, objRG(g, 2, -3, 23, '#fff6c0', '#ffd24a', '#ff8a24', '#e8301a'), ED, 2.2);
      g.beginPath(); g.moveTo(1, -.6); g.quadraticCurveTo(4, -6, 9, -7.6); g.quadraticCurveTo(14, -7.4, 18, -4.6); g.quadraticCurveTo(12, -2, 8, 3); g.quadraticCurveTo(4, 2, 1, .8); objF(g, 'rgba(255,255,236,.55)');
    }
    for (const [X, Y] of F) { g.beginPath(); g.moveTo(8.4, -8.6); g.quadraticCurveTo((8.4 + X) / 2 + 1, (Y - 8.6) / 2 - 1.4, X, Y); objS(g, ED, m ? 2.4 : 1.5); if (m) objS(g, '#6e647c', 1); } g.beginPath(); g.moveTo(0, -.6); g.quadraticCurveTo(3, -6, 8.4, -8.6); objS(g, ED, 3.4); objS(g, m ? '#8a8096' : BC[1], 1.7); dot(g, 8.6, -9.2, 1.5, ED); dot(g, 8.6, -9.4, .8, m ? '#c8c0d2' : '#fff0a0');
  });
  const batS = m => spr('snBat' + m, 24, 24, g => {        // fluffy body with collar, centre 12,12
    const c = m ? ['#c8c2d0', '#878094', '#4a4458'] : BC; g.translate(12, 12); g.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, r = i & 1 ? 5.3 : 6.4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r * .96); } g.closePath(); objInk(g, objRG(g, -1.6, -2.4, 10, ...c), ED, 2.2);
    g.beginPath(); for (let i = 0; i <= 10; i++) { const a = .15 + i / 10 * 2.84, r = i & 1 ? 6.8 : 4.4; g.lineTo(Math.cos(a) * r, .8 + Math.sin(a) * r * .86); } g.quadraticCurveTo(0, 3.2, 5.6, 1.4); g.closePath(); objInk(g, m ? '#d8d2dc' : objG(g, 0, 1, 0, 7, '#fff3c0', '#ffb84a'), ED, 1.4);
  });
  const earS = m => spr('snEar' + m, 12, 16, g => { g.translate(5, 14); g.beginPath(); g.moveTo(-3, .6); g.bezierCurveTo(-4.6, -5, -2, -10, 2.6, -12); g.bezierCurveTo(4.6, -8, 4.6, -3, 2.6, .6); g.closePath(); objInk(g, m ? '#878094' : BC[1], ED, 2); g.beginPath(); g.moveTo(-1.2, -.4); g.bezierCurveTo(-2, -4.6, -.4, -7.6, 2, -9); g.bezierCurveTo(3, -6, 2.6, -3, 1.4, -.4); objF(g, m ? '#b0a8ba' : '#ff9a7a'); });
  const foldS = () => spr('snFold', 22, 24, g => {         // asleep: wings closed like a tulip round the light, hangs from 11,2
    g.translate(11, 2); g.lineJoin = g.lineCap = 'round'; for (const s of [1, -1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(-1.6, 1); g.bezierCurveTo(5, 0, 9.4, 5, 7.6, 12); g.quadraticCurveTo(6.4, 16.4, 2.4, 19); g.quadraticCurveTo(3, 15.4, 1, 14.6); g.quadraticCurveTo(-.6, 8, -1.6, 1); g.closePath(); objInk(g, objG(g, 8, 4, -2, 12, '#a82418', '#ff7a22', '#ffd24a'), ED, 2.1); for (const [X, Y, x1] of [[2.4, 17, 7], [6.6, 12.6, 9]]) { g.beginPath(); g.moveTo(1.4, 2); g.quadraticCurveTo(x1, 6, X, Y); objS(g, 'rgba(80,10,20,.6)', .9); } g.restore(); }
    g.beginPath(); g.moveTo(-1, 3); g.quadraticCurveTo(-2.4, 10, 0, 17); g.quadraticCurveTo(2, 10, 1, 3); g.closePath(); objF(g, 'rgba(255,250,200,.92)');
  });
  // the whole bat, head up, around its body centre. o: f wing lift (−1 down … 1 up), m burnt, sweep, eye, brow, mouth, ear
  function bat(g, t, o) {
    for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate(3, -1); g.rotate(-o.f * .55 + (o.sweep || 0)); g.scale(1, .55 + .45 * Math.abs(o.f) + (o.sweep ? .2 : 0)); put(g, wingS(o.m), -3, -14); g.restore(); }
    for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate(2.8, -3.8); g.rotate(.2 + (o.ear || 0) + Math.sin(t * 7 + s) * .05); put(g, earS(o.m), -5, -14, .82); g.restore(); } g.lineCap = 'round'; for (const s of [-1, 1]) { objL(g, s * 1.8, 5, s * 2.2, 7.8, ED, 1.5); } putC(g, batS(o.m), 0, 0);
    foeEye(g, -2.4, -1.4, 2.2, o.eye, foeKO ? '#ffe9b8' : ED, o.m ? 0 : '#ffb02e'); foeEye(g, 2.4, -1.4, 2.2, o.eye, foeKO ? '#ffe9b8' : ED, o.m ? 0 : '#ffb02e'); if (o.brow) { foeBrow(g, -2.5, -4, 2, o.brow, ED, 1.3); foeBrow(g, 2.5, -4, 2, -o.brow, ED, 1.3); }
    if (o.mouth === 1) { g.beginPath(); g.moveTo(-2, 1.4); g.quadraticCurveTo(0, 4.8, 2, 1.4); g.closePath(); objF(g, '#7a1030'); for (const s of [-1, 1]) { objP(g, s * 1.6, 1.4, s * .6, 1.5, s * 1.1, 3); objF(g, '#ffffff'); } } else if (o.mouth === 2) { g.beginPath(); g.moveTo(-1.4, 2.4); g.quadraticCurveTo(-.6, 1.4, 0, 2.2); g.quadraticCurveTo(.6, 3, 1.4, 2); objS(g, ED, .9); } else { g.beginPath(); g.moveTo(-1.2, 1.8); g.quadraticCurveTo(0, 2.8, 1.2, 1.8); objS(g, ED, .8); objP(g, .5, 2.2, 1.3, 1.9, 1, 3.2); objF(g, '#ffffff'); }
  }
  DRAW.flarebat = (g, e, W, x, y, t0) => {
    const id = Math.abs(e.id || 0) % 97, fz = e.fz > 0, t = fz ? 7.3 + id : t0 + id, tm = e.tm || 0, cx = x + 8, cy = y + 6, d = e.dir < 0 ? -1 : 1; pre(W, e, cx, cy, 1); const st = foeKO ? 4 : e.st | 0, P = W.P; if (g === NOG) { wingS(0); wingS(1); batS(0); batS(1); earS(0); earS(1); foldS(); }
    if (st === 0) {
      const wk = Math.abs(P.x + 5 - cx) < (e.rg || 6.5) * T + 40 && P.y > y ? 1 : 0, q = objEase(W, e, wk, 7), br = Math.sin(t * 2) * .035, sw = Math.sin(t * 1.4) * .07; objGlow(g, cx, y + 10, 20 + br * 40, '#ffb03c', .55); g.save(); g.translate(cx, y - .5); g.rotate(sw); g.lineCap = 'round'; for (const s of [-1, 1]) { objL(g, s * 1.6, -.4, s * 1.4, 2.4, ED, 2.4); objL(g, s * 1.6, -.6, s * 1.4, 2.4, BC[0], 1.1); }
      // head down, peeping out under its own lampshade
      g.save(); g.translate(0, 12.6 + q * 1.4); g.rotate(Math.PI + Math.sin(t * .8) * .06); for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate(2.2, -1.6); g.rotate(.42 - q * .25 + (fr(t * .23) < .04 ? .3 : 0)); put(g, earS(0), -5, -14, .72); g.restore(); } putC(g, batS(0), 0, 0, .82); const lx = foeLX, ly = foeLY; foeLX = -lx; foeLY = -ly; const o = q > .4 ? .55 + q * .4 : .1; foeEye(g, -1.9, -.7, 1.8, q > .4 ? o : .1, ED, '#ffb02e'); foeEye(g, 1.9, -.7, 1.8, q > .85 ? o : .1, ED, '#ffb02e'); foeLX = lx; foeLY = ly; g.restore();
      g.scale(1 + br, 1 - br); put(g, foldS(), -10, -1.6, .91, .72); g.restore(); if (!wk) for (let i = 0; i < 2; i++) { const u = fr(t * .4 + i / 2); g.globalAlpha = Math.sin(u * Math.PI) * .8; dot(g, cx + 6 + u * 7, y + 17 - u * 8, .8 + u, '#ffe2b8'); } g.globalAlpha = 1;
    } else if (st === 1) {
      const k = clamp(tm / (e.tell || .65), 0, 1), u1 = e.u1 || 1, dr = Math.min(1, k * 1.9), n = 26, hotk = k > .7 && Math.sin(tm * 60) > 0; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= n; i++) { const [X, Y] = sunCurve(e, i / n * u1 * dr); i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.globalAlpha = .55; objS(g, ED, 5); g.globalAlpha = 1; g.setLineDash([6, 5]); g.lineDashOffset = -tm * 90; objS(g, hotk ? '#ffffff' : '#ff8a24', 2.6); g.setLineDash([]); g.lineDashOffset = 0;
      for (let i = 1; i < 5; i++) { const u = i / 5 * u1; if (u > dr * u1) break; const [X, Y] = sunCurve(e, u), [X2, Y2] = sunCurve(e, u + .02); g.save(); g.translate(X, Y); g.rotate(Math.atan2(Y2 - Y, X2 - X)); objP(g, 5.4, 0, -3, -4.4, -1, 0, -3, 4.4); objInk(g, hotk ? '#ffffff' : '#ffd24a', ED, 1.8); g.restore(); }
      { const [X, Y] = sunCurve(e, u1 * dr); if (dr < 1) { objGlow(g, X, Y, 12, '#ffe08a', .9); objSparkle(g, X, Y, 5, '#ffffff'); } else if (u1 < 1) { g.save(); g.translate(X, Y); g.rotate(tm * 4); g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i & 1 ? 3.4 : 8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); objInk(g, '#ffe27a', ED, 1.8); g.restore(); } }
      const op = ez(k * 1.8); objGlow(g, cx, cy + 2, 18, '#ffb03c', .7); g.save(); g.translate(cx + Math.sin(tm * 70) * k * .7, cy + 5 - k * 1.4); g.rotate(d * -.2 * op); bat(g, t, { f: lerp(-1, .55, op), m: 0, eye: 1, brow: -.3 - k, mouth: k > .5 ? 1 : 0, ear: -.1 }); g.restore();
    } else if (st === 2) {
      const u = e.u || 0, [X2, Y2] = sunCurve(e, u + .02), [X1, Y1] = sunCurve(e, u), r = Math.atan2(Y2 - Y1, X2 - X1); for (let i = 7; i > 0; i--) { const q = u - i * .026; if (q < 0) continue; const [X, Y] = sunCurve(e, q), z = 1 - i / 8, f = Math.sin(t * 38 + i * 2) * 1.2; g.globalAlpha = .35 + z * .6; dot(g, X, Y + f, 2 + z * 5.6, i > 4 ? '#e8381a' : i > 2 ? '#ff7a22' : '#ffc23c'); } g.globalAlpha = 1; objGlow(g, cx, cy, 22, '#ff9a2c', .8);
      g.save(); g.translate(cx, cy); g.rotate(r + Math.PI / 2 - (d < 0 ? 0 : 0)); g.scale(.96, 1.08); foeLX = 0; foeLY = -.5; bat(g, t, { f: -1.05 + Math.sin(t * 44) * .12, sweep: .5, m: 0, eye: .8, brow: 1, mouth: 1, ear: .75 }); g.restore(); objLight(cx, cy, 64, '#ffa040', .95);
    } else if (st === 3) {
      const f = Math.sin(t * 24); smoke(g, cx - d * 2, cy + 3, t, 4, 14, .8); g.save(); g.translate(cx, cy + 1 + f * .9); g.rotate(clamp((e.vx || 0) * .001, -.2, .2) + Math.sin(t * 5) * .12); bat(g, t, { f: f, m: 1, eye: .55 * foeBlink(t, id) + .1, brow: -.9, mouth: 2, ear: .5 + f * .08 }); g.restore();
    } else {                                               // on its bottom, seeing stars
      const q = foeKO ? 0 : tm < .3 ? Math.sin(tm * 30) * (1 - tm / .3) * .2 : 0, up = !foeKO && (e.lie || 1.5) - tm < .35 ? Math.sin(t * 60) * .6 : 0; g.save(); g.translate(cx + up, cy + (foeKO ? 0 : 1.4)); g.scale(1 + q, 1 - q); g.rotate(Math.sin(t * 3) * .08); const k0 = foeKO; bat(g, t, { f: foeKO ? Math.sin(t * 30) : -.55 + Math.sin(t * 4) * .06, m: 1, eye: 1, mouth: 2, ear: .8, brow: 0 }); if (!k0) for (const s of [-1, 1]) { const X = s * 2.4, Y = -1.4; objC(g, X, Y, 2.2); objInk(g, '#ffffff', ED, 1.2); g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * .85 + t * 8 * s; g.lineTo(X + Math.cos(a) * 2 * i / 13, Y + Math.sin(a) * 2 * i / 13); } objS(g, ED, .7); } g.restore(); if (!k0) dizzy(g, cx, cy - 9, 8, t);
    }
    if (fz) foeIce(g, e, x, y); objLight(cx, cy, 38, st > 2 ? '#b0a0c0' : '#ffb050', st > 2 ? .5 : .8);
  };
}
