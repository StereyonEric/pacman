// ============================================================================
// gfx/foes_volt.js : the folk of the NEON ARCOLOGY (theme volt)
//   drone     a one-eyed umbrella on night watch · folded = tired, inside out = it has just fired
//   voltball  what it fires: a small angry thunderhead, bald on top so you may step on it
//   sparkbot  a walking wall plug: prongs for ears, a lead for a tail
//   maglet    a tiny strongman whose arms are a horseshoe magnet; the flat copper hat is the target
//   courier   a carrier pigeon who is afraid of heights and therefore runs
// White-hot lightning with a red fringe hurts. Gold is for you: a charge you may use, a parcel you may take.
// ============================================================================
let VOX = null;                                       // lightning helpers shared with boss_volt.js
FOEC.volt = { p: ['#ffd2ec', '#f25fae', '#8c2470'], q: ['#d2ffe2', '#4fcf92', '#1a6a5c'], r: ['#ffe6cc', '#ffa873', '#a04a3c'] };
// every old friend carries a little neon halo on an aerial here
foeWear.volt = (g, ed) => { g.lineCap = 'round'; objL(g, 0, 0, 0, -3.6, ed, 2.8); objL(g, 0, 0, 0, -3.6, '#b8c2f4', 1.1); objR(g, -2.7, -.9, 5.4, 2, .9); objInk(g, '#5a68b8', ed, 1.6); objC(g, 0, -6, 2.3); objS(g, ed, 3.6); objC(g, 0, -6, 2.3); objS(g, '#ff62b8', 1.9); objC(g, 0, -6, 2.3); objS(g, '#ffe6f6', .7); };
{
  const ED = '#090b26', HOT = '#ff3d5e', GO = OBJ_GO, IV = ['#ffffff', '#e4e8ff', '#98a2dc'], ST = ['#ffffff', '#b4bee8', '#5c67a8'], fr = u => u - Math.floor(u), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const dot = (g, x, y, r, c) => { objC(g, x, y, r > 0 ? r : 0); objF(g, c); };
  // a limb: outline and core along one bend
  const limb = (g, c, w, x0, y0, xc, yc, x1, y1) => { g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(xc, yc, x1, y1); objS(g, ED, w + 2); objS(g, c, w); };
  // jagged line, new shape 24 times a second. n kinks, a = how wild
  function bolt(g, x0, y0, x1, y1, n, a, t, sd) { const f = Math.floor(t * 24), dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1; g.beginPath(); g.moveTo(x0, y0); for (let i = 1; i < n; i++) { const u = i / n, q = (hash2(f + sd * 7, i + sd) - .5) * 2 * a * Math.sin(u * 3.1); g.lineTo(x0 + dx * u - dy / l * q, y0 + dy * u + dx / l * q); } g.lineTo(x1, y1); }
  const zapS = (g, w, c = HOT) => { g.lineCap = g.lineJoin = 'round'; objS(g, c, w * 2.4); objS(g, '#ffffff', w); };
  const drop = (g, x, y, s, a) => { if (s <= 0) return; g.globalAlpha *= a; g.beginPath(); g.moveTo(x, y - 2.4 * s); g.quadraticCurveTo(x + 2 * s, y + .8 * s, x, y + 1.4 * s); g.quadraticCurveTo(x - 2 * s, y + .8 * s, x, y - 2.4 * s); objInk(g, '#dff4ff', ED, 1); g.globalAlpha /= a || 1; };
  VOX = { bolt, zapS, drop, dot };
  const pre = (e, W, x, y, w, h, d) => { objTK(W); foeKO = e.dead || e.ko ? 1 : 0; foeW = W; foeLook(W, x + w / 2, y + h * .4, d); };
  const post = (g, e, x, y, w, h, c) => { if (e.fz > 0) foeIce(g, e, x, y); if (!objLite) light(x + w / 2, y + h / 2, 34 + w, c, .56); };
  // like foeReg, but in this land's own colours wherever the creature turns up, and the right way round on a ceiling
  function reg(type, f, lc) {
    DRAW[type] = (g, e, W, x, y, t) => {
      const w = e.w || EN[type].w, h = e.h || EN[type].h, d = e.dir < 0 ? -1 : 1, fz = e.fz > 0, id = Math.abs(e.id || 0) % 97; pre(e, W, x, y, w, h, d); g.save(); g.translate(x + w / 2, y + h);
      if (e.up) { g.translate(0, -h); g.scale(1, -1); foeLY *= -1; }
      if (!foeKO && !e.hang) { const q = e.slope ? tAt(W, Math.floor((x + w / 2) / T), Math.floor((y + h - 1) / T)) : 0, r = objEase(W, e, q === SLR ? -.68 : q === SLL ? .68 : 0, 14); if (Math.abs(r) > .01) g.rotate(r); if (e.gr) { objE(g, 0, .4, w * .62, 1.5); objF(g, 'rgba(6,8,30,.34)'); } }
      if (d < 0) g.scale(-1, 1); f(g, e, fz ? 7.3 + id : t, id, x * d, W, x, y); g.restore(); post(g, e, x, y, w, h, lc);
    };
  }

  // ---------------------------------------------------------------- DRONE
  const PKU = ['#ff62b8', '#fff0f8', '#c23a88', '#c9b2dc'], PKD = ['#8a5a9a', '#b7aed4', '#6a4482', '#8f86b4'];
  // an umbrella seen from the side, turning about its stick. apex (0,top), rim at brim, radius R; brim above top = blown inside out
  function canopy(g, R, top, brim, ph, C) {
    const h = brim - top, up = h < 0; const edge = () => { g.beginPath(); g.moveTo(-R, brim); g.bezierCurveTo(-R * .96, brim - h * .82, -R * .5, top, 0, top); g.bezierCurveTo(R * .5, top, R * .96, brim - h * .82, R, brim); };
    if (up) { objE(g, 0, brim, R, R * .17); objInk(g, C[2], ED, 2.2); }
    edge(); for (let i = 3; i >= 0; i--) { const a = -R + i * R / 2, b = a + R / 2; g.quadraticCurveTo((a + b) / 2, brim - h * .3, a, brim); } g.closePath(); objInk(g, C[2], ED, 2.3);
    for (let i = 0; i < 8; i++) { let a = fr(ph / TAU + i / 8) * TAU - Math.PI, b = a + TAU / 8; if (b < -Math.PI / 2 || a > Math.PI / 2) continue; a = Math.max(a, -Math.PI / 2); b = Math.min(b, Math.PI / 2); const x0 = Math.sin(a) * R * .97, x1 = Math.sin(b) * R * .97; if (x1 - x0 < .3) continue;
      g.beginPath(); g.moveTo(0, top + h * .05); g.quadraticCurveTo(x0 * .92, top + h * .12, x0, brim); g.quadraticCurveTo((x0 + x1) / 2, brim - h * .28, x1, brim); g.quadraticCurveTo(x1 * .92, top + h * .12, 0, top + h * .05); g.closePath(); const m = (a + b) / 2; objF(g, C[(i & 1) + (m > .55 ? 2 : 0)]); }
    if (!up) { objE(g, -R * .36, top + h * .34, R * .26, h * .13, -.5); objF(g, 'rgba(255,255,255,.8)'); }
    g.lineCap = 'round'; objL(g, 0, top, 0, top - Math.sign(h) * 2.2, ED, 2.6); objL(g, 0, top, 0, top - Math.sign(h) * 2, '#e4e8ff', 1.1);
  }
  const CONE = { w: ['238,244,255', .5], a: ['255,190,70', .62], r: ['255,70,80', .8] }, TW = Math.tan(16 * Math.PI / 180);
  const coneS = k => spr('voCone' + k, 100, 58, g => { const [c, a] = CONE[k], q = g.createRadialGradient(0, 29, 0, 0, 29, 104); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(.3, `rgba(${c},${a * .56})`); q.addColorStop(.92, `rgba(${c},${a * .34})`); q.addColorStop(1, `rgba(${c},0)`); g.beginPath(); g.moveTo(0, 29); g.lineTo(100, 29 - 100 * TW); g.lineTo(100, 29 + 100 * TW); g.closePath(); g.fillStyle = q; g.fill(); g.lineWidth = .9; g.strokeStyle = q; g.stroke(); g.stroke(); }, .5);
  const voRay = (W, x, y, a, L) => { const s = Math.sin(a), c = Math.cos(a); for (let d = 10; d < L; d += 4) if (sol(W, Math.floor((x + s * d) / T), Math.floor((y + c * d) / T))) return d + 3; return L; };
  const dShell = () => spr('voDrone', 16, 16, g => { g.translate(8, 8); objC(g, 0, 0, 5.8); objInk(g, objRG(g, -2, -2.6, 10, '#aeb9ff', '#5c6ace', '#2c357e'), ED, 2.2); g.beginPath(); g.arc(0, 0, 5, 3.5, 5.2); objS(g, 'rgba(255,255,255,.75)', .9); objC(g, 0, .2, 4.7); objF(g, ED); });
  DRAW.drone = (g, e, W, x, y, t0) => {
    const id = Math.abs(e.id || 0) % 97, fz = e.fz > 0, t = fz ? 7.3 + id : t0; pre(e, W, x, y, 16, 12, 1); const st = foeKO ? 3 : e.st | 0, tm = e.tm || 0, k = st === 0 ? clamp((e.ch || 0) / (e.see || .5), 0, 1) : 0, cool = e.cool || 1.3, a = foeKO ? 0 : e.a || 0, ex = x + 8, ey = y + 9, d = e.dir < 0 ? -1 : 1;
    if (st === 0 && !fz) {                                 // the beam: ends where the light lands, fills up with amber, then red, while it makes up its mind
      const L = (e.rg || 6.5) * T, H = L * Math.tan((e.wd || 16) * Math.PI / 180) * 29 / (100 * TW), l = voRay(W, ex, ey, a, L), hot = k > .62 ? 'r' : 'a', ca = Math.cos(a), hx = ex + Math.sin(a) * l, fy = Math.floor((ey + ca * l) / T) * T, onF = l < L && ca > .4 && !sol(W, Math.floor(hx / T), fy / T - 1), m = onF ? Math.min(L, (fy - ey) / Math.max(.2, ca - Math.tan((e.wd || 16) * Math.PI / 180) * Math.abs(Math.sin(a)))) : l; g.save(); if (onF) { g.beginPath(); g.rect(ex - 260, ey - 40, 520, fy + 1 - ey + 40); g.clip(); } g.translate(ex, ey); g.rotate(Math.PI / 2 - a); const cut = (S, n, al) => { if (n < 2) return; g.globalAlpha = al; g.drawImage(S.cv, 0, 0, Math.max(1, S.cv.width * n / L), S.cv.height, 0, -H, n, H * 2); };
      cut(coneS('w'), m, k ? .45 : .8 + .08 * Math.sin(t * 3 + id)); if (k > 0) { cut(coneS(hot), m, .55); cut(coneS(hot), Math.min(m, L * k), 1); } g.restore();
      if (l < L) { const Y = onF ? fy : ey + ca * (l - 2), w = Math.tan((e.wd || 16) * Math.PI / 180), X0 = onF ? (fy - ey) * Math.tan(a - Math.atan(w)) : 0, X1 = onF ? (fy - ey) * Math.tan(a + Math.atan(w)) : 0, X = onF ? ex + (X0 + X1) / 2 : hx, r = Math.min(60, (X1 - X0) / 2 + 1); if (onF) { g.globalAlpha = .5; objE(g, X, Y, r, 2.1); objF(g, k > .62 ? '#ff5a64' : k ? '#ffc65a' : '#e8eeff'); g.globalAlpha = 1; } light(X, Y - 6, 34, k ? '#ffb060' : '#c4d0ff', .7); }
      light(ex + Math.sin(a) * l * .5, ey + Math.cos(a) * l * .5, 40, k ? '#ffb060' : '#c4d0ff', .5);
    }
    if (st === 1) {                                        // a thread of red to the spot it has picked
      const q = clamp(tm / .45, 0, 1), f = .55 + .45 * Math.sin(t * 60); g.globalAlpha = .4 + .5 * q; objL(g, ex, ey + 2, e.tx, e.ty, '#5a0818', 2.6); objL(g, ex, ey + 2, e.tx, e.ty, '#ff4a5a', 1 + f * .5); g.globalAlpha = 1; g.save(); g.translate(e.tx, e.ty); g.rotate(q * 1.6); const r = 15 - q * 8; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.arc(0, 0, r, -.42, .42); g.lineCap = 'round'; objS(g, '#3a0410', 3.4); g.beginPath(); g.arc(0, 0, r, -.42, .42); objS(g, '#ff5a64', 1.7); } g.restore();
    }
    let fold = 0, inv = 0; if (foeKO) inv = 1; else if (fz) fold = .7; else if (st === 1) fold = .3 * ease(tm / .16); else if (st === 2) { inv = tm < .24 ? 1 : 0; fold = tm < .24 ? 0 : Math.min(ease((tm - .24) / .16), ease((cool - tm) / .2)) * .92; }
    const bob = st === 2 && !inv ? Math.sin(t * 3) * .8 + 1 : 0, tilt = clamp((e.vx || 0) / 260, -.3, .3) * (1 - fold * .6) + (inv && !foeKO ? -a * .5 : 0); g.save(); g.translate(ex + (st === 1 ? Math.sin(t * 90) * .8 : 0), ey + bob - (st === 2 && inv ? 3 : 0)); if (tilt) g.rotate(tilt);
    // the crook of the handle trails like a tail
    const sw = Math.sin(t * 2.2 + id) * .8 - clamp((e.vx || 0) / 60, -1.4, 1.4) * d; g.lineCap = 'round'; const crook = () => { g.beginPath(); g.moveTo(-d * 4, 2.4); g.quadraticCurveTo(-d * (6.4 + sw * .3), 6.6, -d * (9.2 + sw), 5.4); g.quadraticCurveTo(-d * (11.4 + sw), 4, -d * (10 + sw), 1.9); }; crook(); objS(g, ED, 3.7); crook(); objS(g, st === 2 ? '#a89ac4' : '#ffd6ea', 1.6);
    objL(g, 0, -4, 0, inv ? -8 : -12, ED, 3); objL(g, 0, -4, 0, inv ? -8 : -12, '#cfd6fa', 1.2);
    const C = st === 2 && !inv ? PKD : PKU, turn = t * (st === 1 ? 16 : st === 2 ? 1.2 : 5.5) + id; if (inv) canopy(g, 9, -7.5, -14.5, turn, PKU); else canopy(g, lerp(11.4, 6.2, fold), lerp(-14.2, -15, fold), lerp(-7.6, -3.4, fold), turn, C);
    if (st < 2 && !fz && V.fx > 1) for (let i = 0; i < 3; i++) { const q = fr(t * 1.4 + i / 3 + id * .1), s = i & 1 ? 1 : -1; g.globalAlpha = (1 - q) * .8; const X = s * (11.5 + q * 7), Y = -7.6 + q * q * 9; objL(g, X, Y, X + s * 1.4, Y + 1 + q * 1.4, '#d4e2ff', .9); } g.globalAlpha = 1;      // rain flung off the rim
    putC(g, dShell(), 0, 0); const o = st === 1 ? .42 : st === 2 ? (inv ? 1 : .34 + Math.sin(t * 2) * .05) : k > 0 ? 1 - k * .42 : foeBlink(t, id); foeLX = Math.sin(a) * 1.15; foeLY = st === 2 ? .7 : Math.cos(a) * .8; if (fz) { foeLX = .3; foeLY = 0; }
    foeEye(g, 0, .2, 4.1, o, foeKO ? '#ffe6f2' : ED, st === 1 || k > .62 ? '#ff3448' : k > 0 ? '#ff9a1e' : st === 2 ? '#7c86bc' : '#22b888'); if (st === 1 || k > .3) { foeBrow(g, -2.2, -3.6, 2.4, 1, ED, 1.7); foeBrow(g, 2.2, -3.6, 2.4, -1, ED, 1.7); }
    if (st === 0 && k > 0) objGlow(g, 0, 0, 12, k > .62 ? '#ff5060' : '#ffb84a', .7); else if (st === 1) objGlow(g, 0, 1, 16, '#ff4050', 1); if (st === 2 && !inv && !fz) { const q = fr(t * .8); drop(g, 6.4, -4 + q * 7, .8, 1 - q); }
    if (st === 2 && inv && !foeKO) { objGlow(g, 0, 4, 18, '#ff7a8a', 1); } g.restore(); post(g, e, x, y, 16, 12, '#7a6ae8');
  };
  // ---------------------------------------------------------------- VOLTBALL
  const vball = () => spr('voBall', 18, 18, g => { g.translate(9, 9); objC(g, 0, 0, 5.4); objInk(g, objRG(g, -1.6, -2.4, 10, '#ff9ab4', '#d8234e', '#6a0a34'), ED, 2.2); g.beginPath(); g.arc(0, 0, 4.2, -2.9, -.3); g.lineCap = 'round'; objS(g, '#ffe4ec', 1.5); });
  DRAW.voltball = (g, e, W, x, y, t0) => {
    const fz = e.fz > 0, id = Math.abs(e.id || 0) % 97, t = fz ? 3 + id : t0, sp = Math.hypot(e.ux || 0, e.uy || 0) || 1, ux = (e.ux || 0) / sp, uy = (e.uy || 0) / sp; pre(e, W, x, y, 12, 12, 1); g.save(); g.translate(x + 6, y + 6);
    if (!foeKO && !fz) { for (let i = 1; i < 4; i++) { g.globalAlpha = .34 - i * .08; dot(g, -ux * i * 5 + Math.sin(t * 20 + i) * .8, -uy * i * 5, 5 - i * 1.1, '#ff5a7a'); } g.globalAlpha = 1; objGlow(g, 0, 0, 17, '#ff4a6a', .8 + .2 * Math.sin(t * 30)); }
    if (!foeKO) { const f = Math.floor(t * 20); g.beginPath(); for (let i = 0; i < 17; i++) { const a = -.5 + i / 16 * (Math.PI + 1), r = 6.6 + (i & 1 ? 2.4 : -.4) + (hash2(f, i + id) - .5) * 1.7 + (i % 5 === 3 ? 1.6 : 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.lineCap = g.lineJoin = 'round'; objS(g, '#7a0a30', 3.4); objS(g, HOT, 2.1); objS(g, '#ffffff', .9); }       // crackles round the sides and below, never on top
    const s = 1 + (fz ? 0 : Math.sin(t * 17) * .05); putC(g, vball(), 0, 0, s, 2 - s); foeEye(g, 2.2, .7, 1.7, .86, foeKO ? '#ffd6e0' : ED); foeEye(g, -1.9, .7, 1.7, .86, foeKO ? '#ffd6e0' : ED); if (!foeKO) { foeBrow(g, 2.4, -1.3, 1.6, -.7, ED, 1.4); foeBrow(g, -2.1, -1.3, 1.6, .7, ED, 1.4); } g.restore(); post(g, e, x, y, 12, 12, '#ff5a7a');
  };

  // ---------------------------------------------------------------- SPARKBOT
  const MTB = ['#d6ffe6', '#52d596', '#1b6c5c'];
  const plug = () => spr('voPlug', 20, 16, g => {         // body, centre 10,8
    g.translate(10, 8); g.beginPath(); g.moveTo(-6.2, 2.4); g.quadraticCurveTo(-6.8, -4.6, -3.6, -4.9); g.lineTo(3.8, -4.9); g.quadraticCurveTo(7, -4.6, 6.4, 2.4); g.quadraticCurveTo(6, 4.9, 3.4, 4.9); g.lineTo(-3.2, 4.9); g.quadraticCurveTo(-5.8, 4.9, -6.2, 2.4); g.closePath(); objInk(g, objRG(g, -2.4, -4, 14, ...MTB), ED, 2.3);
    objR(g, -2.8, -3.2, 8.4, 6.6, 2.8); objInk(g, objG(g, 0, -3, 0, 4, '#ffffff', '#e9edff', '#b7c0ee'), ED, 1.2); for (const s of [-1.4, .4, 2.2]) objL(g, -5, s, -3.8, s, MTB[2], .8); objE(g, -3.2, -3.9, 1.9, .6, -.1); objF(g, 'rgba(255,255,255,.85)');
  });
  const prong = () => spr('voProng', 6, 11, g => { g.translate(3, 9.6); objR(g, -1.4, -7.4, 2.8, 8.4, .9); objInk(g, objG(g, -1.4, 0, 1.4, 0, ...ST), ED, 1.8); dot(g, 0, -5.4, .7, ED); });
  const socket = c => spr('voSock' + c, 9, 8, g => { g.translate(4.5, 4); objR(g, -2.8, -2.4, 5.6, 4.8, 1.6); objInk(g, objG(g, 0, -2, 0, 2, '#ffffff', c), ED, 1.7); dot(g, -1, 0, .6, ED); dot(g, 1, 0, .6, ED); });
  // the crackling shell, 3 px outside the box
  function shell(g, t, c, w, r) { g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, C = Math.cos(a), S = Math.sin(a), q = (i & 1 ? 1.5 : -1.1) + (hash2(Math.floor(t * 20), i) - .5) * 1.8 + (i % 6 === 1 ? 1.6 : 0); g.lineTo(Math.sign(C) * Math.pow(Math.abs(C), .74) * (r + q), Math.sign(S) * Math.pow(Math.abs(S), .74) * (r + q)); } g.closePath(); g.lineJoin = 'round'; objS(g, c[0], w * 3); objS(g, c[1], w * 1.9); objS(g, '#ffffff', w * .8); }
  reg('sparkbot', (g, e, t, id, wx) => {
    const st = foeKO ? 0 : e.st | 0, tm = e.tm || 0, fz = e.fz > 0, a = wx / 10 * TAU, o = foeBlink(t, id), mv = Math.abs(e.vx || 0) > 3 || fz, s1 = mv ? Math.sin(a) : 0, c1 = mv ? Math.cos(a) : -1, on = st === 2, fl = st === 1, u = fl ? clamp(tm / .5, 0, 1) : 0;
    const sq = fl ? .8 + Math.sin(t * 40) * .02 : on ? 1.05 + Math.sin(t * 34) * .02 : 1 - Math.abs(s1) * .05 + Math.sin(t * 4 + id) * .015, b = mv && !fl ? Math.abs(s1) * 1.3 : 0, gold = fl && Math.floor(t * 16) % 2;
    // the lead drags behind and ends in a socket (which nobody has ever plugged him into)
    const w1 = Math.sin(a - 1.2) * 1.2 + Math.sin(t * 3 + id) * .5, sx = -14.4 - (on ? 1 : s1 * .6), sy = on ? -8 + Math.sin(t * 30) : -2.4; const lead = () => { g.beginPath(); g.moveTo(-5.4, -3.6); g.bezierCurveTo(-9, -1 + (on ? -6 : 0), -8.4, -8.6 - w1, -11, -7 - w1 * .6 - (on ? 3 : 0)); g.quadraticCurveTo(-12.6, -5.6, sx, sy); }; g.lineCap = 'round'; lead(); objS(g, ED, 3.4); lead(); objS(g, e.live ? '#ffd84a' : '#8fa0ff', 1.5); putC(g, socket(e.live ? '#ffd84a' : '#a9b6ff'), sx - .8, sy); if (e.live) objGlow(g, sx, sy, 9, '#ffd84a', .8);
    foeFoot(g, -2.9 + s1 * 2.1, -Math.max(0, c1) * 1.7, 2.2, '#8fa0ff', ED); foeFoot(g, 3.1 - s1 * 2.1, -Math.max(0, -c1) * 1.7, 2.2, '#8fa0ff', ED);
    g.save(); g.translate(0, -1.6 - b); g.scale(2 - sq, sq); g.rotate(mv && !fl ? s1 * .05 : 0); const pr = fl ? .26 : on ? -.1 : 0; for (const s of [-1, 1]) { g.save(); g.translate(s * 3, -9); g.rotate(-s * pr + (mv ? Math.sin(a * 2 + s) * .08 : Math.sin(t * 3 + s + id) * .05) + (fl ? Math.sin(t * 70 + s) * .08 : 0)); put(g, prong(), -3, -9.6); g.restore(); }
    putC(g, plug(), 0, -4.9); if (gold) { g.globalAlpha = .55; objR(g, -6, -9.8, 12.4, 9.8, 4); objF(g, '#ffe98a'); g.globalAlpha = 1; }
    const X = 1.6; if (fl) { for (const q of [-1, 1]) { g.beginPath(); g.moveTo(X + q * 2 - q * 1.5, -7.4); g.lineTo(X + q * 2 + q * 1, -6); g.lineTo(X + q * 2 - q * 1.5, -4.8); g.lineJoin = 'round'; objS(g, ED, 1.2); } objE(g, X, -3.5, 1.5, .8); objF(g, ED); }
    else { foeEye(g, X + 2.1, -6.1, 1.8, on ? .8 : o, ED); foeEye(g, X - 2, -6.1, 2, on ? .8 : o, ED); if (on) { foeBrow(g, X + 2.2, -8.1, 1.6, -.7, ED, 1.3); foeBrow(g, X - 2.1, -8.2, 1.8, .7, ED, 1.3); objR(g, X - 2.2, -4, 4.6, 1.7, .5); objInk(g, '#ffffff', ED, .8); for (const q of [-.8, .7]) objL(g, X + q, -4, X + q, -2.4, ED, .5); } else { g.beginPath(); g.moveTo(X - 1.7, -3.7); g.quadraticCurveTo(X + .2, -2.1, X + 2, -3.8); objS(g, ED, 1); } } g.restore();
    if (fl) {                                              // now or never: a spark climbs between the prongs, a gold ring closes
      for (let i = 0; i < 2; i++) { const q = fr(t * 4 + i * .5), y = -9 - q * 5.4; bolt(g, -2.6 + q, y, 2.8 - q, y, 4, 1.7, t, i); zapS(g, .8, '#ffb01e'); } g.save(); g.translate(0, -7); if (Math.floor(t * 20) % 3 === 0) { g.globalAlpha = .75; shell(g, t, ['rgba(150,80,0,.5)', '#ffc83c'], .7, 9.4); g.globalAlpha = 1; } const r = 20 - u * 8.8; g.lineWidth = 1; g.setLineDash([5, 3.4]); g.lineDashOffset = t * 30; objC(g, 0, 0, r); objS(g, 'rgba(70,30,0,.7)', 3.2); objC(g, 0, 0, r); objS(g, '#ffe27a', 1.7); g.setLineDash([]); objGlow(g, 0, 0, 20, '#ffd23f', .8); g.restore();
    }
    if (on) { const born = Math.min(1, tm / .12), end = e.off && e.on - tm < .25 ? .55 + .45 * Math.sin(t * 60) : 1; g.save(); g.translate(0, -7); objGlow(g, 0, 0, 25, '#ff5a78', .9); g.globalAlpha = .2 * end; objR(g, -9.6, -9.6, 19.2, 19.2, 6); objF(g, '#ffd6e4'); g.globalAlpha = end; shell(g, t + id, ['#7a0a30', HOT], .95, 9.8 * (.7 + .3 * born)); for (let i = 0; i < 2; i++) { const q = (Math.floor(t * 12) * 2.4 + i * 3) % TAU, X = Math.cos(q), Y = Math.sin(q); bolt(g, X * 9, Y * 9, X * 14.6, Y * 14.6, 3, 1.6, t, i + 4); zapS(g, .7); } g.globalAlpha = 1; g.restore(); }
  }, '#5ad8a0');

  // ---------------------------------------------------------------- MAGLET
  const MAGC = { 1: ['#ffb0a8', '#f0364a', '#84102e'], '-1': ['#c2dcff', '#4a82ff', '#1d2f96'] };
  // one half of the horseshoe, pivot (9,17) = the middle of the body; the tip points up on the right
  const horn = p => spr('voHorn' + p, 20, 24, g => {
    const c = MAGC[p]; g.translate(5, 18.4); g.lineCap = 'butt'; const arc = () => { g.beginPath(); g.moveTo(-2, 1.2); g.bezierCurveTo(5.6, 1.4, 8.6, -2, 8.6, -7); g.lineTo(8.6, -13.4); }; arc(); objS(g, ED, 7.4); arc(); objS(g, c[1], 5); g.beginPath(); g.moveTo(0, 2.4); g.bezierCurveTo(7, 2.4, 10.2, -1, 10.3, -7); g.lineTo(10.3, -9.4); objS(g, c[2], 1.4); g.beginPath(); g.moveTo(6.9, -6.4); g.lineTo(6.9, -9.4); objS(g, c[0], 1.1);
    objR(g, 5.9, -14.6, 5.4, 5, 1); objInk(g, objG(g, 5.9, 0, 11.3, 0, ...ST), ED, 1.7); objL(g, 7.2, -13.4, 7.2, -10.6, '#ffffff', .9);
  });
  reg('maglet', (g, e, t, id, wx, W, x, y) => {
    const st = foeKO ? 0 : e.st | 0, tm = e.tm || 0, fz = e.fz > 0, p = e.pol < 0 ? -1 : 1, C = MAGC[p], u = st === 1 ? clamp(tm / .5, 0, 1) : st === 2 ? 1 : 0, sh = st === 1 ? Math.sin(t * 80) * u * .7 : st === 2 ? Math.sin(t * 50) * .25 : 0, o = foeBlink(t, id), br = Math.sin(t * 2.4 + id) * .4, hang = e.hang;
    if (st === 2 && !fz) {                                 // the field: rings that run the way you will be dragged, and a quiet edge where it ends
      const R = (e.rg || 6) * T, a = Math.min(1, tm / .2) * (e.off && e.on - tm < .3 ? Math.max(0, (e.on - tm) / .3) : 1), c = p > 0 ? '#ff6a78' : '#6aa6ff', cl = p > 0 ? '#ffd2d4' : '#d6e6ff'; g.save(); g.translate(0, -7); g.lineCap = 'round'; g.setLineDash([2, 7]); g.lineDashOffset = t * 8; objC(g, 0, 0, R); g.globalAlpha = .6 * a; objS(g, c, 1.4); g.setLineDash([]);
      for (let i = 0; i < 3; i++) { const q = fr(t * .75 + i / 3), r = 14 + (R - 14) * (p > 0 ? 1 - q : q), f = Math.sin(q * Math.PI) * a; g.globalAlpha = f * .55; for (let j = 0; j < 4; j++) { const m = j * Math.PI / 2 + Math.PI / 4; g.beginPath(); g.arc(0, 0, r, m - .5, m + .5); objS(g, c, 2.6); } g.globalAlpha = f * .9; for (let j = 0; j < 4; j++) { const m = j * Math.PI / 2 + Math.PI / 4, X = Math.cos(m), Y = Math.sin(m), s = p * 3.4; g.beginPath(); g.moveTo(X * r + X * s - Y * 4, Y * r + Y * s + X * 4); g.lineTo(X * r - X * s * .4, Y * r - Y * s * .4); g.lineTo(X * r + X * s + Y * 4, Y * r + Y * s - X * 4); g.lineJoin = 'round'; objS(g, cl, 1.7); } } g.restore(); g.globalAlpha = 1; objGlow(g, 0, -8, 22, c, .8 * a);
    }
    if (hang) { objR(g, -7, -1.4, 14, 3.4, 1); objInk(g, '#6a78c4', ED, 2); for (const X of [-5, 5]) dot(g, X, .3, .8, '#d8deff'); objR(g, -2.2, -3.6, 4.4, 3, .8); objInk(g, '#4a569c', ED, 1.6); }
    else { const s1 = Math.sin(wx / 9 * TAU) * (Math.abs(e.vx || 0) > 2 ? 1 : 0); foeFoot(g, -3.2 + s1 * 1.6, -Math.max(0, Math.cos(wx / 9 * TAU)) * Math.abs(s1), 2.2, '#5a68b8', ED); foeFoot(g, 3.4 - s1 * 1.6, 0, 2.2, '#5a68b8', ED); }
    g.save(); g.translate(sh, hang ? -1.8 : -1.4); g.scale(1 + (st === 2 ? .04 : 0) + br * .01, 1 - br * .02 - (st === 1 ? .08 * u : 0));
    const op = st === 0 ? .14 + br * .06 : st === 1 ? .14 - u * .3 : -.05 + Math.sin(t * 9) * .03; for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate(0, -2); g.rotate(op); put(g, horn(p), -5, -18.4, 1, .84); for (let i = 0; i < 2; i++) { const X = i ? 8.5 : 6.5, Y = i ? -5 : -1.9, A = i ? -1.5 : -.8, hot = u && Math.floor(t * 18 + i) % 3 === 0; g.save(); g.translate(X, Y); g.rotate(A); objR(g, -1.1, -3.1, 2.2, 6.2, .8); objInk(g, hot ? '#fff0b8' : st ? '#ffa24a' : '#c8794a', ED, 1); g.restore(); } g.restore(); }       // copper wound round both arms: it lights up as the current runs
    // head between the arms, copper plate on top: put your feet here
    objE(g, 0, -5.6, 5.3, 4.8); objInk(g, '#39448e', ED, 2); objE(g, 0, -4.8, 4.4, 3.5); objF(g, '#5563b8'); objR(g, -4.6, -11.6, 9.2, 2.9, 1.1); objInk(g, '#ffb25e', ED, 1.9); objR(g, -3.8, -11.3, 7.4, 1, .5); objF(g, '#ffe6b8');
    g.save(); g.translate(0, -5.4); if (hang) { g.scale(1, -1); foeLY *= -1; } const eo = st === 2 ? 1 : st === 1 ? .5 : Math.min(o, .62 + br * .1); foeEye(g, 2.5, -1, 1.9, eo, foeKO ? '#ffe0d0' : ED); foeEye(g, -2.1, -1, 2.1, eo, foeKO ? '#ffe0d0' : ED); if (st) { foeBrow(g, 2.7, -3, 1.7, -.7, ED, 1.4); foeBrow(g, -2.3, -3.1, 1.8, .7, ED, 1.4); }
    if (st) { objR(g, -2.1, 1.2, 4.4, 1.8, .5); objInk(g, '#ffffff', ED, .8); for (const q of [-.7, .7]) objL(g, q, 1.2, q, 2.9, ED, .5); } else { g.beginPath(); g.moveTo(-1.2, 2); g.quadraticCurveTo(.2, 2.7 + br * .4, 1.6, 1.8); objS(g, ED, 1); } g.restore();
    if (u) { for (const s of [-1, 1]) { const X = s * (8.8 - (st === 1 ? 1.4 : .4)), Y = -14.6; if (hash2(Math.floor(t * 20), s + 3) < .4 + u * .4) { bolt(g, X, Y, X + s * 2.4, Y - 4.6, 3, 1.6, t, s + 3); zapS(g, .7, C[1]); } } } g.restore();
  }, '#8a6ae0');

  // ---------------------------------------------------------------- COURIER
  const PG = ['#ffffff', '#cfc6f6', '#7a68bc'];
  const bird = () => spr('voBird', 28, 20, g => {          // body and tail, centre 14,10
    g.translate(14.6, 10); g.beginPath(); g.moveTo(-4, -2.6); g.quadraticCurveTo(-9, -4.4, -12.6, -3.4); g.lineTo(-10.8, -1); g.lineTo(-12.4, .4); g.lineTo(-9.6, 1.6); g.quadraticCurveTo(-7, 3.6, -3, 3.6); g.closePath(); objInk(g, objG(g, -12, 0, -3, 0, '#7a68bc', '#a99be4'), ED, 2); objE(g, 0, 0, 7.4, 5.6, -.16); objInk(g, objRG(g, -1.6, -3.4, 13, ...PG), ED, 2.2); g.save(); objE(g, 0, 0, 7.4, 5.6, -.16); g.clip(); objE(g, 6.4, -4, 5, 4.4); objF(g, 'rgba(116,240,170,.75)'); objE(g, 7.4, -1, 4, 2.8); objF(g, 'rgba(255,98,184,.55)'); objE(g, 1.6, 4, 6, 2.6); objF(g, 'rgba(255,255,255,.6)'); g.restore();
  });
  const bag = () => spr('voBag', 16, 15, g => {            // satchel, strap end at 8,2
    g.translate(8, 2); objP(g, 1.6, 2.6, 5, -.2, 6.8, 3); objInk(g, '#ffffff', ED, 1.5); objR(g, -5.6, 1.4, 11.2, 9, 2); objInk(g, objG(g, 0, 1, 0, 10, GO[1], GO[2], '#c06a10'), ED, 2.1); g.beginPath(); g.moveTo(-5.6, 2.6); g.lineTo(5.6, 2.6); g.lineTo(4.6, 6); g.quadraticCurveTo(0, 8.4, -4.6, 6); g.closePath(); objInk(g, objG(g, 0, 2, 0, 8, '#fff0a0', GO[1]), ED, 1.4); dot(g, 0, 6.4, 1.7, ED); dot(g, 0, 6.4, 1.1, '#ffffff');
  });
  const head = () => spr('voBirdH', 22, 20, g => {         // head, cap with a peak, beak. neck at 9,16
    g.translate(9, 10.6); g.beginPath(); g.moveTo(3.4, -.4); g.quadraticCurveTo(8.4, -.4, 9.6, 1.8); g.quadraticCurveTo(7, 3.8, 3.2, 3.2); g.closePath(); objInk(g, objG(g, 4, 0, 8, 3, '#ffd0c0', '#ff8a86'), ED, 1.8); objL(g, 4.6, 1.8, 8.6, 1.9, 'rgba(120,20,50,.7)', .7); objC(g, 0, 0, 5); objInk(g, objRG(g, -1.4, -2, 10, ...PG), ED, 2.1);
    g.beginPath(); g.moveTo(-5.2, -1.6); g.bezierCurveTo(-5.6, -7.4, 3.6, -8.2, 4.6, -2.6); g.quadraticCurveTo(8.2, -3.2, 9.4, -1.7); g.quadraticCurveTo(6, -1, 4.2, -1.3); g.quadraticCurveTo(-.6, -2.6, -5.2, -1.6); g.closePath(); objInk(g, objG(g, 0, -7, 0, -1, '#ff9ad2', '#ee4aa2'), ED, 1.9); g.beginPath(); g.moveTo(-3.8, -4); g.quadraticCurveTo(-2.6, -5.9, -.2, -6.1); objS(g, 'rgba(255,255,255,.8)', 1); dot(g, 1.6, -3.9, 1.1, '#ffffff');
  });
  const legR = (g, x, y, X, Y, r) => { limb(g, '#ff9a92', 1.3, x, y, (x + X) / 2 + 1.4, (y + Y) / 2, X, Y); g.save(); g.translate(X, Y); g.rotate(r); g.lineCap = 'round'; for (const c of [[ED, 2.6], ['#ff9a92', 1.2]]) { g.beginPath(); g.moveTo(-1.4, .1); g.lineTo(2.8, .1); objS(g, c[0], c[1]); } g.restore(); };
  const wingP = (g, x, y, r, s) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, 1); g.beginPath(); g.moveTo(1, -2.6); g.quadraticCurveTo(-4, -4, -8.6, -1.4); g.lineTo(-7, 0); g.lineTo(-8, 1.6); g.lineTo(-5.4, 2); g.quadraticCurveTo(-1, 4, 1.6, 1.2); g.closePath(); objInk(g, '#a99be4', ED, 1.9); objL(g, -5.4, -.4, -1, -1, 'rgba(255,255,255,.8)', .9); g.restore(); };
  reg('courier', (g, e, t, id, wx, W, x, y) => {
    g.scale(.84, .84);
    const st = foeKO ? 5 : e.fz > 0 ? 1 : e.st | 0, tm = e.tm || 0, o = foeBlink(t, id), run = st === 2, air = run && !e.gr, stum = run && e.gr && e.lt > 0, tr = st === 3 ? Math.sin(t * 64) * .6 : 0, sink = st === 4 ? ease((tm - .1) / .34) * 25 : 0;
    if (st === 4) {                                        // the emergency exit: a manhole, always where you need one
      const k = Math.min(1, tm / .1) * (tm > .5 ? (.6 - tm) / .1 : 1); g.save(); g.scale(Math.max(.05, k), 1); objE(g, 0, 0, 11, 2.6); objInk(g, '#05061a', ED, 2.4); objE(g, 0, 0, 11, 2.6); objS(g, '#8f9ce0', 1.1); g.restore(); g.save(); g.translate(-11.4 * k, -.6); g.rotate(-1.15 * k); objE(g, 5, 0, 7.4, 1.8); objInk(g, '#7f8cd8', ED, 1.9); g.restore(); g.save(); g.beginPath(); g.rect(-30, -50, 60, 50.6); g.clip(); g.translate(0, sink);
    }
    const a = run ? t * (stum ? 14 : 30) : 0, lean = st === 5 ? 0 : run ? air ? -.12 + clamp((e.vy || 0) / 500, -.3, .3) : stum ? Math.sin(t * 34) * .2 + .1 : .3 : st === 1 ? -.24 : st === 3 ? -.14 : st === 4 ? -.1 : Math.sin(t * 1.7 + id) * .04, hop = st === 1 && tm < .4 ? 0 : run && !air ? Math.abs(Math.sin(a)) * 1.2 : 0, LY = -5;
    // legs
    if (run && !air && !stum && V.fx > 0) { g.globalAlpha = .5; for (const q of [0, 2]) { g.beginPath(); g.ellipse(.4, -3, 5.6, 3, 0, a + q * 1.6, a + q * 1.6 + 1.8); objS(g, '#ffc4bc', 1.6); } g.globalAlpha = 1; }
    if (st === 0) { const tap = Math.max(0, Math.sin(t * 13)) * (Math.sin(t * 1.1 + id) > -.3 ? 1 : 0); legR(g, -1.6, LY, -1.8, -.8, 0); legR(g, 2, LY, 3, -.8, -tap * .7); } else if (run || st === 5) for (const q of [Math.PI, 0]) { const s = a + q + (st === 5 ? 1 : 0); legR(g, q ? 1.4 : -.6, LY, .4 + Math.cos(s) * 5.4, air ? -.6 + Math.sin(s) * 1.6 : -2.6 + Math.sin(s) * 2, Math.cos(s) * .5); } else { const k = st === 3 ? Math.sin(t * 50) * .8 : 0; legR(g, -1.4, LY, -2.4 + k, -.8, 0); legR(g, 1.8, LY, 2.4 - k, -.8, 0); }
    g.save(); g.translate(tr, -8.4 - hop); g.rotate(lean);
    if (!(st === 3)) wingP(g, .6, -1, (air || st === 1 || st === 5 ? -1.1 + Math.sin(t * 46) * .8 : run ? .5 + Math.sin(a) * .2 : .1) + .25, .86);        // far wing
    const bs = 1 + Math.sin(t * 3.4 + id) * .015 + (st === 3 ? .04 : 0); put(g, bird(), -14.6 * bs, -10 / bs, bs, 1 / bs);
    // strap and satchel: it hangs, flies out behind, or is hugged
    const hug = st === 3 || st === 4, ba = hug ? 0 : run ? air ? .9 + clamp(-(e.vy || 0) / 300, -.6, .5) : 1.1 + Math.sin(a * .5) * .16 : st === 1 ? .7 : Math.sin(t * 2 + id) * .06, bx = hug ? 4.6 : -2.6, by = hug ? -2.4 : -1.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(4.8, -4.4); g.quadraticCurveTo(1, -.6, bx, by); objS(g, ED, 2.6); objS(g, '#c06a10', 1.3); g.save(); g.translate(bx, by); g.rotate(ba); put(g, bag(), -8, -2, .92); g.restore();
    if (hug) { wingP(g, 1.4, .6, 2.7, .95); } else wingP(g, -1.2, -1.6, air || st === 1 || st === 5 ? -.9 + Math.sin(t * 46 + 1) * .9 : run ? .62 + Math.sin(a + 1) * .22 : .12 + Math.sin(t * 1.7 + id) * .05, 1);
    // head: bobs like a pigeon's
    const pk = st === 0 ? Math.max(0, Math.sin(t * 2.6 + id)) * 1.6 * (Math.sin(t * .9) > .2 ? 1 : 0) : run ? Math.sin(a) * 1.4 : 0, hr = (st === 0 ? Math.sin(t * .8 + id) * .1 : run ? -lean * .8 : 0) + (st === 5 ? .3 : 0); g.save(); g.translate(5 + pk, -5.4); g.rotate(hr); put(g, head(), -9, -14.4); const big = st === 1 || st === 3 || air ? 1 : 0;
    if (stum) { for (const X of [-.4, 3]) { g.beginPath(); g.moveTo(X - 1.3, -4.6); g.lineTo(X + .9, -3.5); g.lineTo(X - 1.3, -2.4); objS(g, ED, 1.1); } } else { if (st === 1 || st === 3) { foeLX *= .5; } foeEye(g, 3.2, -3.4, 1.7 + big * .3, big ? 1 : o, ED); foeEye(g, -.6, -3.4, 2 + big * .4, big ? 1 : o, ED); } objE(g, -2.4, -1, 1.3, .8); objF(g, 'rgba(255,90,150,.5)'); if (st === 1 || air || st === 3) { g.beginPath(); g.moveTo(3.4, .2); g.quadraticCurveTo(6.4, 1.2, 7.8, 1.4 + big); g.quadraticCurveTo(5.4, 3.8, 2.8, 2.2); g.closePath(); objInk(g, '#d8506a', ED, 1.4); } g.restore(); g.restore();
    if (st === 4) { if (tm > .06) { const q = Math.sin(Math.min(1, tm / .5) * 9) * .5; wingP(g, 6, -15, -2.3 + q, .8); } g.restore(); for (let i = 0; i < 5; i++) { const q = clamp((tm - .2 - i * .05) / .4, 0, 1); if (q <= 0 || q >= 1) continue; g.globalAlpha = (1 - q) * .8; dot(g, (i - 2) * 4.4 * (1 + q), -2 - q * 9, 2 + q * 3, '#dfe4ff'); } g.globalAlpha = 1; }
    if (st === 1 && !(e.fz > 0)) { const q = ease(tm / .1), b = Math.sin(tm * 30) * (1 - Math.min(1, tm / .3)) * 1.4; g.save(); g.translate(e.dir < 0 ? -1 : 1, -25 - b); g.scale(q, q); g.beginPath(); g.moveTo(-1.8, -6.4); g.lineTo(1.8, -6.4); g.lineTo(1, .4); g.lineTo(-1, .4); g.closePath(); objInk(g, GO[1], ED, 2.2); dot(g, 0, 3.2, 2.4, ED); dot(g, 0, 3.2, 1.4, GO[1]); g.restore(); for (let i = 0; i < 3; i++) { const u = clamp(tm / .4, 0, 1); g.globalAlpha = 1 - u; g.save(); g.translate(-6 - i * 3 - u * 6, -12 - i * 3 - u * 8); g.rotate(i + u * 3); objE(g, 0, 0, 2.6, .9); objInk(g, '#e2dcff', ED, 1); g.restore(); } g.globalAlpha = 1; }
    if (run && V.fx > 0) { const q = fr(t * 2.6); drop(g, -4 - q * 9, -19 + q * 5, .8, 1 - q); if (e.gr) for (let i = 0; i < 2; i++) { const u = fr(t * 4 + i * .5); g.globalAlpha = (1 - u) * .6; dot(g, -8 - u * 11, -1.4 - u * 3, 1.4 + u * 2, '#cfd8ff'); } g.globalAlpha = 1; }
    if (st === 3) for (let i = 0; i < 2; i++) { const q = fr(t * 2 + i * .5); drop(g, (i ? 9 : -9) * (1 + q * .3), -18 + q * 6, .8, 1 - q); }
    if (st < 4 && st !== 1) { const q = fr(t * .7 + id * .3); if (q < .35) objSparkle(g, run ? -8 : -2, run ? -9 : -4, 3.4 * Math.sin(q / .35 * Math.PI), '#fff6c8'); }        // the parcel glints: catch me
  }, '#b9a4ff');
}
