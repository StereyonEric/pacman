// ============================================================================
// gfx/foes_fair.js : the company of the Midnight Carnival
//   jackbox + jack   somebody lives under that lid. Peeks, rattles, bursts out; when he is gone the box is a cushion
//   juggler + balls  a ring-tailed lemur on a tub, three arms' worth of tricks: two hands and a tail
//   hoop             a fire-newt with its own tail in its mouth, rolling. Jump through the middle
//   unirider         a goose, a bowler hat and one wheel. Cosy at first; panic sets in with every turn
// Origin of a creature is its feet, facing +x, as in foes.js. Colour law: red-orange hurts, cyan and white are kind.
// Everything is private to this block.
// ============================================================================
FOEC.fair = { p: ['#d2f0ff', '#6aa6e8', '#2c4690'], q: ['#d8ffe8', '#58c8a4', '#1c6668'], r: ['#fff0c8', '#f0b070', '#94502c'] };
foeWear.fair = (g, ed) => {                               // old friends come in costume: a paper cone with a pompon
  objP(g, -4, .8, .8, -8.4, 4, .8); objInk(g, objG(g, -4, 0, 4, 0, '#fff8e8', '#e8cfe0'), ed, 1.8); g.save(); objP(g, -4, .8, .8, -8.4, 4, .8); g.clip(); g.lineCap = 'butt'; for (const Y of [-.4, -3.6]) objL(g, -5, Y + 1, 5, Y - 1.2, '#ff5a78', 1.5); g.restore();
  objC(g, .8, -8.4, 1.7); objInk(g, '#a8f0dc', ed, 1.5); objC(g, .3, -8.9, .6); objF(g, '#ffffff');
};
{
  const ED = '#1d0a26', PO = ['#ffffff', '#fdeadb', '#cf9fae'], RD = ['#ffb08a', '#ff4a32', '#8e1230'], IN2 = ['#8f86ee', '#4a3fae', '#221a5e'], BR = ['#fff2c4', '#dfa552', '#7a4422'], HOT = '#ff5a2a', CY = OBJ_CY;
  const fr = v => v - Math.floor(v), ez = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), dot = (g, x, y, r, c) => { objC(g, x, y, r > 0 ? r : 0); objF(g, c); };
  const limb = (g, c, w, x0, y0, kx, ky, x1, y1, ed = ED) => { g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(kx, ky, x1, y1); objS(g, ed, w + 1.9); objS(g, c, w); };
  const dizzy = (g, x, y, r, t) => { for (let i = 0; i < 3; i++) { const q = t * 5 + i * TAU / 3; objSparkle(g, x + Math.cos(q) * r, y + Math.sin(q) * r * .3, 2.6, '#fff0b0'); } };
  const shut = (g, x, y, r, c = ED, up = 1) => { g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x, y - r * 1.2 * up, x + r, y); objS(g, c, 1.1); };
  // register: like foeReg with this land's colours. o.face 0 = never mirrored · o.walk leans into slopes · o.warm = poses to rehearse while the stage opens
  function reg(type, f, o) {
    const D = DRAW[type] = (g, e, W, x, y, t) => {
      if (e.id < 0 && o.warm && !e.re) { for (const s of o.warm) D(g, { ...e, ...s, re: 1 }, W, x, y, t); return; }
      const w = e.w || EN[type].w, h = e.h || EN[type].h, d = o.face === 0 ? 1 : e.dir < 0 ? -1 : 1, fz = e.fz > 0, id = Math.abs(e.id || 0) % 97; objTK(W); foeKO = e.dead || e.ko ? 1 : 0; foeW = W; foeLook(W, x + w / 2, y + Math.min(h * .4, 12), d); g.save(); g.translate(x + w / 2, y + h);
      if (e.up) { g.translate(0, -h); g.scale(1, -1); foeLY *= -1; }
      if (o.walk && !foeKO) { const q = e.slope ? tAt(W, Math.floor((x + w / 2) / T), Math.floor((y + h - 1) / T)) : 0, r = objEase(W, e, q === SLR ? -.68 : q === SLL ? .68 : 0, 14); if (Math.abs(r) > .01) g.rotate(r); }
      if ((o.walk && e.gr || o.floor) && !foeKO) { objE(g, 0, .4, o.floor || w * .6, 1.6); objF(g, 'rgba(14,4,30,.34)'); }
      if (d < 0) g.scale(-1, 1); f(g, e, fz ? 7.3 + id : t, id, x * d, W, x, y, d); g.restore(); if (fz) foeIce(g, e, x, y); if (!objLite) light(x + w / 2, y + Math.min(h / 2, 14), 34 + w, o.lc || '#8a5a7a', .56);
    };
  }

  // ---------------------------------------------------------------- JACKBOX
  const boxS = v => spr('frBox' + v, 28, 20, g => {        // the case, feet at 0,0
    g.translate(14, 17); const C = v ? ['#e8feff', '#8ce4f4', '#2f88bc'] : ['#fff8ea', '#f0dcca', '#a8809c'], D = v ? ['#46c8ee', '#1470ae'] : ['#6a5cd6', '#33287e'];
    objR(g, -8, -11.4, 16, 11.4, 1.6); objInk(g, objG(g, 0, -12, 0, 0, C[0], C[1], C[2]), ED, 2.4); g.save(); objR(g, -8, -11.4, 16, 11.4, 1.6); g.clip();
    for (const X of [-8, 0, 8]) { objP(g, X, -11.6, X + 4, -5.8, X, 0, X - 4, -5.8); objF(g, objG(g, 0, -11, 0, 0, D[0], D[1])); } g.fillStyle = 'rgba(20,4,40,.28)'; g.fillRect(-9, -11.4, 18, 2.2); g.restore();
    objStar2(g, 0, -5.7, 2.5, v ? '#ffffff' : '#fff0d0'); for (const X of [-6.6, 6.6]) for (const Y of [-1.5, -9]) { dot(g, X, Y, 1.3, ED); dot(g, X, Y, .8, v ? '#ffffff' : BR[0]); }
    g.lineCap = 'round'; objL(g, -6.8, -.7, 6.8, -.7, v ? '#1a6aa0' : '#7a5078', .9);
  });
  const objStar2 = (g, x, y, r, c) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i & 1 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); objF(g, c); };
  const lidS = v => spr('frLid' + v, 28, 14, g => {        // the lid, resting on y 0
    g.translate(14, 10); if (v) { g.beginPath(); g.moveTo(-8.6, 0); g.bezierCurveTo(-10.6, -4, -6, -5.6, 0, -5.6); g.bezierCurveTo(6, -5.6, 10.6, -4, 8.6, 0); g.closePath(); objInk(g, objG(g, 0, -6, 0, 0, '#ffffff', '#7df4ff', '#1f9fd8'), ED, 2.3); for (const X of [-4.6, 0, 4.6]) { g.beginPath(); g.moveTo(X * .8, -5); g.quadraticCurveTo(X * 1.2, -2.4, X, -.4); objS(g, 'rgba(10,70,130,.5)', .8); dot(g, X, -3, .8, '#0f5f9c'); } objE(g, -3.6, -4.2, 2.6, .7, -.12); objF(g, '#ffffff'); return; }
    objR(g, -9.2, -3.4, 18.4, 4, 1.7); objInk(g, objG(g, 0, -4, 0, 1, '#8f82f0', '#4a3cae', '#2a1f70'), ED, 2.3); g.lineCap = 'round'; objL(g, -7.4, -2.5, 7.4, -2.5, 'rgba(230,224,255,.8)', .9); for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-7.4 + i * 2.96, .1, 1.5, 0, Math.PI); objF(g, '#fff0d8'); }
  });
  reg('jackbox', (g, e, t, id, wx, W, x) => {
    const st = e.st | 0, ct = e.ct || 0, tl = e.tell || .5, P = W.P, near = P && Math.abs(P.x + 5 - x - 8) < 130, on = P && P.ride === e.id, warn = st === 3 && e.stay && ct > e.stay - 1 && Math.floor(t * 9) % 2;
    if (st === 3) {                                        // the way up
      const tm = Math.max(0, e.tm || 0), p = tm > 0 ? 1 - tm / .35 : 1, k = tm > 0 ? p < .18 ? 1 - p / .18 * .42 : 1 + Math.sin((p - .18) * 15) * .5 * Math.pow(1 - p, 1.2) : 1 + Math.sin(t * 3 + id) * .02;
      if (!tm) { g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 2; i++) { const a = fr(t * .9 + i * .5), Y = -20 - a * 10; g.globalAlpha = Math.sin(a * Math.PI) * .8; g.beginPath(); g.moveTo(-3.6, Y + 2.6); g.lineTo(0, Y); g.lineTo(3.6, Y + 2.6); objS(g, 'rgba(6,30,60,.7)', 3); objS(g, warn ? '#ffb08a' : CY[1], 1.6); } g.globalAlpha = 1; }
      put(g, boxS(1), -14, -17); g.save(); g.translate(0, -10.6); g.scale(2 - Math.max(.55, k), k); put(g, lidS(1), -14, -10); g.restore();
      for (let i = 0; i < 5; i++) { const a = .35 + .65 * Math.max(0, Math.sin(t * 7 - i * 1.25)); g.globalAlpha = a; dot(g, -6.4 + i * 3.2, -10, 1.1, warn ? '#ff8a5a' : '#ffffff'); } g.globalAlpha = 1; objGlow(g, 0, -12, 15 + tm * 40, warn ? HOT : CY[1], .42 + tm * 1.3); objLight(x + 8, W.y || e.y, 36, CY[1], .5); return;
    }
    const k = st === 1 ? clamp(ct / tl, 0, 1) : 0, kick = st === 2 ? Math.exp(-ct * 7) * Math.sin(ct * 34) : 0, hop = st === 1 ? Math.abs(Math.sin(ct * 19)) * (1.2 + k * 2.2) : 0; let lift = 0, tilt = 0;
    // crank: winds lazily, whirrs, runs down
    const ca = st === 1 ? ct * 30 : st === 2 ? 15 - Math.exp(-ct * 3) * 9 : t * .9 + Math.sin(t * 1.8) * .4; g.save(); g.translate(st === 1 ? Math.sin(t * 82) * (.5 + k) : 0, -hop); g.scale(1 + kick * .16, 1 - kick * .16);
    if (st === 2) { g.save(); g.translate(-8, -10.6); g.rotate(-1.95 - kick * .5 + Math.sin(t * 6) * .03 * Math.exp(-ct)); put(g, lidS(0), -5, -10); g.restore(); objE(g, 0, -10.8, 7.6, 2); objF(g, '#12051c'); objS(g, ED, 1.6); }
    g.save(); g.translate(8.6, -5.6); const hx = Math.cos(ca) * 3.6, hy = Math.sin(ca) * 3.6; g.lineCap = 'round'; objL(g, -.6, 0, 1.6, 0, ED, 3.6); objL(g, 1.4, 0, 1.4 + hx * .5, hy, ED, 3); objL(g, 1.4, 0, 1.4 + hx * .5, hy, BR[1], 1.4); dot(g, 1.4 + hx * .5, hy, 2.1, ED); dot(g, 1.4 + hx * .5, hy, 1.4, '#ff6a4a'); g.restore();
    put(g, boxS(0), -14, -17);
    if (st !== 2) {
      const peek = st === 1 ? 1 : objEase(W, e, on ? 0 : near ? .62 + .3 * Math.sin(t * 1.7 + id) : 0, 6); lift = st === 1 ? 2.4 + Math.abs(Math.sin(ct * 33)) * (1.6 + 3 * k) : peek * 5; tilt = st === 1 ? Math.sin(ct * 33) * (.1 + .16 * k) : -peek * .07;
      if (lift > .5) {                                    // who is in there?
        objP(g, -7.6, -10.4, 7.6, -10.4, 7.8, -11.4 - lift, -7.8, -11.4 - lift * .8); objF(g, st === 1 ? '#5a0a18' : '#12051c'); if (st === 1) { g.globalAlpha = .5 + .5 * Math.sin(t * 40); objF(g, '#ff5a2a'); g.globalAlpha = 1; }
        const o = st === 1 ? 1 : foeBlink(t, id), r = st === 1 ? 2.1 : 1.8, Y = -10.7 - lift * (st === 1 ? .42 : .3); for (const s of [-1, 1]) { objE(g, s * 3, Y, r, Math.min(r, lift * .5) * Math.max(.12, o)); objF(g, st === 1 ? '#fff6c8' : '#ffd9a0'); dot(g, s * 3 + foeLX * .7, Y, .75 * Math.min(1, o + .1), st === 1 ? '#c01020' : '#3a1020'); }
      }
      g.save(); g.translate(0, -10.6 - lift); g.rotate(tilt); g.scale(1, on ? .86 : 1); put(g, lidS(0), -14, -10); g.restore();
    }
    g.restore();
    if (st === 1) {                                       // back off!
      objGlow(g, 0, -14, 16 + k * 14, HOT, .55 + k * .4); light(x + 8, e.y, 44 + k * 20, HOT, .8); g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .52, r = 15 + 3 * k + (Math.floor(t * 18) + i) % 2 * 2, Y = -10 - hop; g.beginPath(); g.moveTo(Math.cos(a) * r, Y + Math.sin(a) * r); g.lineTo(Math.cos(a) * (r + 4 + k * 3), Y + Math.sin(a) * (r + 4 + k * 3)); objS(g, ED, 3.4); objS(g, '#ff7a3a', 1.9); }
    }
  }, { face: 0, floor: 10, warm: [{ st: 0 }, { st: 1, ct: .2 }, { st: 2, ct: .2 }, { st: 3, ct: .2 }] });

  // ---------------------------------------------------------------- THE JACK
  const hornS = (k, C) => spr('frHorn' + k, 20, 18, g => { // one horn of a fool's cap, root at 0,0, curling out to +x and down
    g.translate(4, 13); g.beginPath(); g.moveTo(-3.2, 1.6); g.bezierCurveTo(-3, -8, 5.4, -12.4, 11, -5.6); g.quadraticCurveTo(12.4, -3.4, 12, -1); g.quadraticCurveTo(8.6, -5, 6, -3.2); g.quadraticCurveTo(3.6, -1.2, 3.4, 2); g.closePath(); objInk(g, objG(g, 0, -10, 4, 2, C[0], C[1], C[2]), ED, 2.2); g.beginPath(); g.moveTo(-1.4, -1.6); g.quadraticCurveTo(0, -7.8, 5.6, -8); g.lineCap = 'round'; objS(g, 'rgba(255,255,255,.55)', 1);
    objC(g, 12, .6, 2); objInk(g, objRG(g, 11.4, 0, 3, '#fffbe0', BR[1], BR[2]), ED, 1.6); dot(g, 12, 1.4, .5, ED);
  });
  const ruffS = () => spr('frRuff', 30, 16, g => { g.translate(15, 8); g.beginPath(); const n = 11; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, r = i & 1 ? .62 : 1; g.lineTo(Math.cos(a) * 11.4 * r, Math.sin(a) * 5 * r); } g.closePath(); objInk(g, objRG(g, 0, 0, 11.4, '#c81e24', '#e83a22', '#ff8a2a', '#fff0a0'), ED, 2.1); objE(g, 0, -.4, 5.6, 2.2); objF(g, 'rgba(90,8,20,.55)'); });
  const jackH = () => spr('frJackH', 22, 22, g => {        // a painted wooden head, all teeth
    g.translate(11, 11); objE(g, 0, 0, 7.6, 7.4); objInk(g, objRG(g, -2.4, -3, 13, PO[0], PO[1], PO[1], PO[2]), ED, 2.3); for (const s of [-1, 1]) { objP(g, s * 3, -7, s * 5.2, -2, s * 3, 2.4, s * .9, -2); objF(g, '#5a48c0'); dot(g, s * 5.3, 1.9, 1.7, 'rgba(255,74,50,.75)'); }
    g.beginPath(); g.moveTo(-5.8, 1.2); g.quadraticCurveTo(0, 3.6, 5.8, 1.2); g.quadraticCurveTo(4.6, 6.8, 0, 6.8); g.quadraticCurveTo(-4.6, 6.8, -5.8, 1.2); g.closePath(); objInk(g, '#5a0c1c', ED, 1.5); g.save(); g.clip(); for (let i = 0; i < 5; i++) { objP(g, -5.6 + i * 2.3, 1, -3.3 + i * 2.3, 1, -4.4 + i * 2.3, 5); objF(g, '#ffffff'); objP(g, -4.4 + i * 2.3, 7.4, -2.2 + i * 2.3, 7.4, -3.3 + i * 2.3, 4.2); objF(g, '#ffe9d8'); } g.restore();
  });
  reg('fairJack', (g, e, t, id, wx, W, x, y) => {
    const H = foeKO ? Math.min(e.h || 30, 30) : e.h || 10, st = foeKO ? 1 : e.st | 0, tm = e.tm || 0, amp = clamp((H - 12) / 26, 0, 1), sw = (Math.sin(t * 5 + id) * 2.6 + (st === 1 ? Math.sin(tm * 24) * 5 * Math.exp(-tm * 5) : 0)) * amp, y0 = foeKO ? 0 : -5, y1 = -H + 13, X = u => sw * u * u, n = 7;
    const vy = foeKO ? 0 : clamp((e.vy || 0) / 300, -1, 1), st0 = st === 0;
    for (let i = 0; i < n; i++) { const u = (i + .5) / n, Y = lerp(y0, y1, u); if (y1 > y0 - 1) break; const h = Math.max(1.5, (y0 - y1) / n * .62), r = 5.2 - u * .6 + (i & 1 ? .5 : 0); g.save(); g.translate(X(u), Y); g.rotate(sw * u * .05); objE(g, 0, 0, r, h); objInk(g, i & 1 ? '#ff5a3a' : '#fff2e0', ED, 1.9); objE(g, -r * .35, -h * .25, r * .32, h * .35); objF(g, 'rgba(255,255,255,.55)'); g.restore(); }
    g.save(); g.translate(X(1), y1 + 1); g.rotate(sw * .055); putC(g, ruffS(), 0, 0, 1 + amp * .06 * Math.sin(t * 9));
    // little gloves on springs
    if (st !== 2 || H > 22) for (const s of [-1, 1]) { const up = st0 ? 5 : -5 - Math.sin(t * 8 + s) * 2.4, a = s * (9.4 + Math.sin(t * 6 + s * 2) * 1.2); limb(g, '#ff7a4a', 1.5, s * 4, 0, s * 8, 3, a, up + 2); objE(g, a, up, 2.3, 2.1, s * .4); objInk(g, '#ffffff', ED, 1.6); g.lineCap = 'round'; for (const q of [-1, 0, 1]) { objL(g, a + q * 1.3, up - 1, a + q * 1.9 + s * .4, up - 3.2, ED, 2.4); objL(g, a + q * 1.3, up - 1, a + q * 1.9 + s * .4, up - 3.2, '#ffffff', 1.1); } }
    g.translate(0, -7.6); const sq = st0 ? .24 : st === 2 ? -.12 : Math.sin(t * 10) * .02 + (st === 1 ? .16 * Math.exp(-tm * 6) * Math.cos(tm * 24) : 0); g.scale(1 - sq * .7, 1 + sq);
    const drag = clamp(-vy, -1, 1) * .8 + (st0 ? .7 : st === 2 ? -.75 : 0), wob = Math.sin(t * 7 + id) * .1; for (const [s, C, k] of [[-1, RD, 'r'], [1, IN2, 'i']]) { g.save(); g.translate(s * 2.6, -4.6); g.scale(s, 1); g.rotate(-.1 + drag + wob * s); put(g, hornS(k, C), -4, -13); g.restore(); }
    putC(g, jackH(), 0, 0); g.save(); g.translate(.2, -6.4); g.rotate(-1.05 + drag * .2 + wob); put(g, hornS('o', ['#ffd9a0', '#ff8a2a', '#b03a12']), -4, -13, .74); g.restore(); g.beginPath(); g.moveTo(-6.4, -4.2); g.quadraticCurveTo(0, -7.6, 6.4, -4.2); g.lineCap = 'round'; objS(g, ED, 4); objS(g, BR[1], 2); objS(g, BR[0], .6);
    if (st === 2 && !foeKO) { shut(g, -3, -1.4, 1.9); shut(g, 3, -1.4, 1.9); } else { foeEye(g, -3, -1.6, 2.2, 1, ED, '#ff3a2a'); foeEye(g, 3, -1.6, 2.2, 1, ED, '#ff3a2a'); if (!foeKO) { foeBrow(g, -3.2, -4, 2, .8, ED, 1.3); foeBrow(g, 3.2, -4, 2, -.8, ED, 1.3); } } dot(g, 0, 1, 1.9, ED); dot(g, 0, 1, 1.3, '#ff4a32'); dot(g, -.4, .6, .4, '#ffffff'); g.restore();
    if (st < 2 && !foeKO) objGlow(g, X(1), y1, 18, HOT, .3);
  }, { face: 0, lc: '#c04a2a', warm: [{ st: 1, h: 42 }] });

  // ---------------------------------------------------------------- JUGGLER
  const FUR = ['#f2f0ff', '#b6b2d4', '#6c6494'], DKF = '#2c2244';
  const lemH = () => spr('frLemH', 22, 20, g => {
    g.translate(10, 11); for (const s of [-1, 1]) { objC(g, s * 4.6 - .4, -4.6, 2.5); objInk(g, FUR[1], ED, 2); dot(g, s * 4.6 - .4, -4.4, 1.3, '#ffb8c0'); objP(g, s * 4.6 - 1.8, -6.6, s * 6.4 - .4, -8.6, s * 5.8, -5); objF(g, '#ffffff'); }
    objE(g, 0, 0, 6, 5.5); objInk(g, objRG(g, -2, -3, 11, FUR[0], FUR[1], FUR[1], FUR[2]), ED, 2.2); objE(g, 1.2, 1.4, 4.8, 3.6); objF(g, '#ffffff'); for (const X of [-1.6, 3.2]) { objE(g, X, -.6, 2.5, 2.9, X < 0 ? .3 : -.3); objF(g, DKF); }
    objE(g, 3.6, 2.2, 2.6, 1.9); objF(g, '#ffffff'); objE(g, 5.2, 1.5, 1.2, .9); objF(g, DKF); g.beginPath(); g.moveTo(5, 2.4); g.quadraticCurveTo(3.8, 4, 1.8, 3.2); g.lineCap = 'round'; objS(g, DKF, .9);
  });
  const lemB = () => spr('frLemB', 18, 20, g => {
    g.translate(8, 17); g.beginPath(); g.moveTo(-4.6, -.4); g.bezierCurveTo(-6.4, -5, -4, -10.6, 0, -10.6); g.bezierCurveTo(4, -10.6, 6.2, -5, 4.8, -.4); g.closePath(); objInk(g, objG(g, -5, 0, 5, 0, FUR[2], FUR[1], '#ffffff'), ED, 2.2);
    g.beginPath(); g.moveTo(-4.9, -2.6); g.bezierCurveTo(-5.6, -6, -3.6, -10.2, -.4, -10.4); g.quadraticCurveTo(1.6, -6, .4, -1.4); g.quadraticCurveTo(-2.4, -1, -4.9, -2.6); g.closePath(); objInk(g, objG(g, 0, -10, 0, 0, RD[0], RD[1], '#b01c34'), ED, 1.2); g.beginPath(); g.moveTo(3.4, -9); g.quadraticCurveTo(5.6, -5.4, 5, -2); g.quadraticCurveTo(3.4, -1.4, 3, -2.4); g.quadraticCurveTo(3.6, -6, 3.4, -9); objInk(g, '#d83034', ED, 1); for (const Y of [-7.4, -4.8, -2.6]) dot(g, .3, Y, .7, '#ffe9a8');
  });
  const tubS = () => spr('frTub', 24, 12, g => { g.translate(12, 9); objP(g, -7.6, 0, -6.4, -5, 6.4, -5, 7.6, 0); objInk(g, objG(g, -7, 0, 7, 0, IN2[0], IN2[1], IN2[2]), ED, 2.2); g.save(); objP(g, -7.6, 0, -6.4, -5, 6.4, -5, 7.6, 0); g.clip(); for (const X of [-5.4, 0, 5.4]) { objP(g, X, -5, X + 1.9, -2.4, X, .2, X - 1.9, -2.4); objF(g, '#fff0dc'); } g.restore(); objE(g, 0, -5, 6.8, 1.6); objInk(g, '#fff0dc', ED, 1.8); });
  const FBAL = [['#d8feff', '#3cd2f8', '#0f6cae'], ['#ecdfff', '#9c78ff', '#4426a8'], ['#dcffe8', '#46dba0', '#0f7a66']];
  const ballS = k => spr('frBall' + k, 18, 18, g => {
    const c = FBAL[k]; g.translate(9, 9); objC(g, 0, 0, 6); objInk(g, c[1], ED, 2.3); g.save(); objC(g, 0, 0, 6); g.clip(); for (let i = 0; i < 3; i++) { g.beginPath(); const a = i * TAU / 3; g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + .5) * 4, Math.sin(a + .5) * 4, Math.cos(a) * 7, Math.sin(a) * 7); g.arc(0, 0, 7, a, a + TAU / 6); g.quadraticCurveTo(Math.cos(a + TAU / 6 + .5) * 4, Math.sin(a + TAU / 6 + .5) * 4, 0, 0); objF(g, '#ffffff'); } g.restore(); dot(g, 0, 0, 1.7, ED); dot(g, 0, 0, 1.1, '#ffffff');
  });
  const ballLt = () => spr('frBalL', 18, 18, g => { g.translate(9, 9); g.save(); objC(g, 0, 0, 5.3); g.clip(); objC(g, 1.6, 2, 6.6); g.rect(12, -12, -24, 24); g.fillStyle = 'rgba(255,255,255,.0)'; g.fill(); g.fillStyle = objRG(g, -2, -2.6, 10, 'rgba(255,255,255,.75)', 'rgba(255,255,255,0)', 'rgba(10,20,80,.42)'); g.fillRect(-6, -6, 12, 12); g.restore(); objE(g, -2.2, -3.2, 1.9, 1, -.6); objF(g, '#ffffff'); });
  const ball = (g, k, x, y, r, a) => { g.save(); g.translate(x, y); g.scale(r / 6, r / 6); g.save(); g.rotate(a); putC(g, ballS(k), 0, 0); g.restore(); putC(g, ballLt(), 0, 0); g.restore(); };
  // the tail: dark and pale rings, curling up behind him like a question mark. c = how tightly
  function ringTail(g, t, id, c, x0, y0) {
    g.lineCap = 'butt'; g.lineJoin = 'round'; let x = x0, y = y0, h = Math.PI * .93; const X = [x], Y = [y], n = 11; for (let i = 0; i < n; i++) { h += .1 + c * .042 * i + Math.sin(t * 2.6 + id - i * .5) * .05; x += Math.cos(h) * 2.15; y += Math.sin(h) * 2.15; X.push(x); Y.push(y); }
    g.lineCap = 'round'; g.beginPath(); g.moveTo(X[0], Y[0]); for (let i = 1; i <= n; i++) g.lineTo(X[i], Y[i]); objS(g, ED, 5.4); g.lineCap = 'butt'; for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(X[i], Y[i]); g.lineTo(X[i + 1], Y[i + 1]); objS(g, i & 1 ? DKF : '#ffffff', 3.4 + (i > 6 ? .3 : 0)); } dot(g, X[n], Y[n], 1.8, DKF); FRT[0] = X[n]; FRT[1] = Y[n];
  }
  const FRT = [0, 0];
  reg('juggler', (g, e, t, id, wx, W, x, y, d) => {
    const st = foeKO ? 9 : e.st | 0, tm = Math.max(0, e.tm || 0), n = e.n || 3, bt = e.beat || .42, k1 = st === 1 ? clamp(tm / (e.tell || .6), 0, 1) : 0, since = st === 2 ? e.k > 0 ? tm - (e.k - 1) * bt : 9 : st === 3 ? tm : 9, thr = since < .3 ? Math.exp(-since * 9) : 0, left = st === 1 ? n : st === 2 ? n - e.k : 0;
    if ((st === 1 || st === 2) && !(e.fz > 0) && e.reach) {        // where the balls will go: a dotted road from the hand to the landing spot
      const x0 = x + 7 + d * 8, y0 = y - 2, x1 = x0 + d * e.reach * T, f = fairFloor(W, x1, y, 9), y1 = f ? f - 6 : y + 10 * T, H = (e.high || 4) * T, a0 = st === 1 ? k1 : Math.max(0, .55 - tm), q = fr(t * 2.2); g.save(); g.scale(d, 1); g.translate(-x - 7, -y - (e.h || 20)); if (a0 > .02) { for (let i = 0; i < 17; i++) { const u = (i + q) / 17; if (u > ez(k1 * 1.4) && st === 1) break; g.globalAlpha = a0 * .85 * Math.min(1, u * 8, (1 - u) * 8); const X = lerp(x0, x1, u), Y = lerp(y0, y1, u) - 4 * H * u * (1 - u); dot(g, X, Y, 2, 'rgba(6,24,60,.6)'); dot(g, X, Y, 1.15, i & 1 ? '#ffffff' : CY[1]); }
        if (f && k1 > .5) { g.globalAlpha = a0; objE(g, x1, f, 7 + Math.sin(t * 9), 2); objS(g, 'rgba(6,24,60,.6)', 2.8); objS(g, CY[1], 1.3); } g.globalAlpha = 1; } g.restore(); }
    const o = foeBlink(t, id), bob = st === 0 ? Math.abs(Math.sin(t * 3.4 + id)) * .8 : st === 1 ? k1 * 1.2 : -thr * 2, lean = st === 1 ? -.1 * k1 : thr * .24, sh = st === 1 ? Math.sin(t * 60) * k1 * .35 : 0; put(g, tubS(), -12, -9); g.translate(sh, -5);
    const HX = [-3, 5], HY = [0, 0]; let hy;               // back hand, front hand
    if (st === 0) { const q = t * 5.2; HX[0] = -2.6 + Math.cos(q) * 1; HX[1] = 5.6 + Math.cos(q + 2) * 1; HY[0] = -7.4 + Math.sin(q) * 1.6; HY[1] = -7.4 + Math.sin(q + Math.PI) * 1.6; }
    else if (st === 1) { HX[0] = -5 - k1 * 2.4; HX[1] = 6 + k1 * 1.4; HY[0] = -9 - k1 * 4; HY[1] = -9 - k1 * 5; }
    else if (st === 2) { HX[0] = -6; HX[1] = 7.4 + thr * 4; HY[0] = -14.4; HY[1] = -14 + thr * 4; }
    else if (st === 3) { const q = Math.sin(t * 9) * 1.2; HX[0] = 2; HX[1] = 8.4; HY[0] = -13 - q; HY[1] = -13.6 + q; } else { HX[0] = -6.5; HX[1] = 7.5; HY[0] = -14; HY[1] = -13; }
    ringTail(g, t, id, st === 1 || st === 2 ? .62 : .8, -3.6, -2.6);
    if (left > 2) { ball(g, 2, FRT[0] - 1, FRT[1] - 5.4, 5, t * 3); }
    for (const s of [-1, 1]) { objE(g, s * 2.6 + .4, -.6, 2.6, 1.6); objInk(g, FUR[1], ED, 1.7); } g.translate(0, -bob * .4); g.rotate(lean);
    limb(g, FUR[1], 2.1, -2.4, -8, -6.4, -8 + (HY[0] + 9) * .2, HX[0], HY[0]); put(g, lemB(), -8, -17 - bob * .2);
    // a cream ruff, then the head, always watching the balls
    g.save(); g.translate(.4, -10.4 - bob * .3); g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = i & 1 ? 1 : .8; g.lineTo(Math.cos(a) * 5 * r, Math.sin(a) * 2.1 * r); } g.closePath(); objInk(g, '#fff6e6', ED, 1.6); g.restore();
    const up = st === 3 || st === 1 || st === 0; g.save(); g.translate(st === 1 ? 1 - k1 * 1.6 : st === 2 && left ? -.8 : 1, -14.6 - bob + k1 * 2); g.rotate(up ? -.16 - k1 * .16 : thr * .2); if (up && !foeKO) { foeLX = st === 0 ? .3 + Math.sin(t * 5.2) * .5 : .7; foeLY = -.8; } put(g, lemH(), -10, -11); foeEye(g, -1.4, -.8, 1.8, st === 1 ? 1 : o, DKF, '#ffa62e'); foeEye(g, 3.1, -.8, 1.6, st === 1 ? 1 : o, DKF, '#ffa62e'); if (st === 1) { foeBrow(g, -1.6, -3.8, 1.8, .7, DKF, 1.2); foeBrow(g, 3.2, -3.8, 1.6, -.7, DKF, 1.2); } if (st === 2 || foeKO) { objE(g, 4.2, 3.4, 1.4, 1.5); objInk(g, '#7a1428', DKF, .9); } g.restore();
    limb(g, FUR[0], 2.1, 2.6, -8, 7, -7.6 + (HY[1] + 9) * .3, HX[1], HY[1]); for (const i of [0, 1]) { dot(g, HX[i], HY[i], 2.1, ED); dot(g, HX[i], HY[i], 1.3, DKF); dot(g, HX[i] - .3, HY[i] - .4, .5, '#8a80b0'); }
    if (st === 0) for (let i = 0; i < 3; i++) { const q = fr(t * .83 + i / 3 + id * .1), a = q < .5 ? q * 2 : 2 - q * 2, s = q < .5 ? 0 : 1, X = lerp(HX[0], HX[1], a), Y = lerp(HY[0], HY[1], a) - 2.4 - 4 * (15 + s * 4) * a * (1 - a); ball(g, i, X + (a - .5) * 5, Y, 2.5, t * 6 + i); }
    if (left > 0) ball(g, st === 2 ? e.k % 3 : 0, st === 1 ? lerp(HX[1], 8, k1) : 8, -17, 5.8, t * 4); if (left > 1) ball(g, st === 2 ? (e.k + 1) % 3 : 1, HX[0] - 1.6, HY[0] - 5.6, 5, -t * 4); if (st === 1) objGlow(g, 0, -20, 20, '#ff7a3a', .35 * k1);
  }, { floor: 8, walk: 0, warm: [{ st: 0 }, { st: 1, tm: .5 }] });
  { const J = DRAW.juggler; DRAW.juggler = (g, e, W, x, y, t) => { J(g, e, W, x, y, t); if (e.id < 0) for (let k = 0; k < 3; k++) ball(g, k, x, y, 6, 0); }; }

  DRAW.fairBall = (g, e, W, x, y, t) => {
    objTK(W); foeKO = e.dead ? 1 : 0; const fz = e.fz > 0, k = (e.k | 0) % 3, cx = x + 6, cy = y + 6, st = e.st | 0, tm = e.tm || 0, vx = clamp(e.vx || 0, -200, 200), vy = clamp(e.vy || 0, -320, 320), c = FBAL[k], v = Math.hypot(vx, vy), sq = foeKO || fz ? 0 : clamp(v / 1500, 0, .16);
    if (!foeKO && !fz && V.fx > 1) for (let i = 3; i > 0; i--) { g.globalAlpha = .26 - i * .06; objC(g, cx - vx * i * .022, cy - vy * i * .022, 5.6 - i); objF(g, st === 2 ? '#cfc4e8' : CY[1]); } g.globalAlpha = 1;
    if (st < 2 && !foeKO) objGlow(g, cx, cy, 14, CY[1], .5); g.save(); g.translate(cx, cy); const A = Math.atan2(vy, vx); g.rotate(A); g.scale(1 + sq, 1 - sq); g.rotate(-A); ball(g, k, 0, 0, 6, fz ? 1 : (e.dir || 1) * tm * (st ? -6 : 6)); g.restore();
    if (st < 2 && !foeKO) { const q = .5 + .5 * Math.sin(t * 9 + k); g.globalAlpha = .55 + .45 * q; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, 8, -2.25, -.9); objS(g, 'rgba(6,24,60,.55)', 2.8); objS(g, '#d8fdff', 1.4); g.globalAlpha = 1; } if (fz) foeIce(g, e, x, y); if (!objLite) light(cx, cy, 34, c[1], .6);
  };

  // ---------------------------------------------------------------- HOOP
  const flS = k => spr('frFl' + k, 14, 20, g => { g.translate(7, 18); objFlame(g, 0, 0, 8, 15, k * .37 + .1, ['#ff4a1a', '#ff9a26', '#ffe89a']); });
  const newtH = lit => spr('frNewt' + lit, 24, 20, g => {  // head of the newt, neck at 0,0, looking along +x; its own tail between its teeth
    const C = lit ? ['#ffe08a', '#ff6a22', '#a01418'] : ['#c08a80', '#7a4048', '#3a1a28']; g.translate(7, 11); for (const [X, a] of [[-2.4, -.9], [1, -.6], [4, -.3]]) { g.save(); g.translate(X, -4); g.rotate(a); objP(g, -1.6, 1.6, 0, -4.4, 1.6, 1.6); objInk(g, lit ? '#ffc84a' : '#94606a', ED, 1.5); g.restore(); }
    g.beginPath(); g.moveTo(-4, -4); g.bezierCurveTo(0, -7, 7, -6.4, 11, -2.4); g.quadraticCurveTo(13.6, .4, 11.4, 2.6); g.quadraticCurveTo(4, 5.6, -4, 4); g.quadraticCurveTo(-6, 0, -4, -4); g.closePath(); objInk(g, objG(g, 0, -6, 0, 5, C[0], C[1], C[2]), ED, 2.2); g.beginPath(); g.moveTo(3.4, 2.2); g.quadraticCurveTo(8, 2.8, 12.4, .8); g.lineCap = 'round'; objS(g, ED, 1.2); for (const X of [5.4, 8, 10.4]) { objP(g, X - .9, 2.2, X + .9, 2, X, 4); objF(g, '#ffffff'); } dot(g, 11, -1.6, .6, ED); objE(g, 1, -4.4, 3, .8, -.1); objF(g, 'rgba(255,255,255,.5)');
  });
  function ring(g, t, id, H, ph, fl, d, o, near) {         // tall ellipse seen almost edge-on. fl 0..1 how much it burns
    const cy = -H / 2, ry = H / 2 - 3.4, rx = H * .118, N = 17;
    if (fl > .02) for (let i = 0; i < N; i++) { const a = ph + i / N * TAU, c = Math.cos(a), s = Math.sin(a), nx = c / rx, ny = s / ry, l = Math.hypot(nx, ny), ux = nx / l * .8 - .34, uy = ny / l * .8 - .42, z = (.8 + .42 * hash2(i, 5) + .14 * Math.sin(t * 17 + i * 2)) * fl * (s > .86 ? .4 : 1) * (c > 0 ? .85 : 1); g.save(); g.translate(rx * c, cy + ry * s); g.rotate(Math.atan2(ux, -uy)); put(g, flS((Math.floor(t * 14) + i) % 4), -7 * z, -17 * z, z); g.restore(); }
    const B = fl > .3 ? ['#a01418', '#ff5a1e', '#ffd25a'] : ['#3a1a28', '#7a4048', '#b07a78']; g.lineCap = 'butt'; for (let q = 0; q < 4; q++) for (let j = 0; j < 2; j++) { const w = j ? 5.4 : 4.2; g.beginPath(); g.ellipse(0, cy, rx, ry, 0, j ? Math.PI * .485 : -Math.PI * .515, j ? Math.PI * 1.515 : Math.PI * .515); objS(g, q ? B[q - 1] : ED, q ? w * RW[q - 1] : w + 2.4); }
    const c = Math.cos(ph), s = Math.sin(ph), z = c < 0 ? .84 : .7; g.save(); g.translate(rx * c, cy + ry * s); g.rotate(Math.atan2(ry * c, -rx * s)); g.scale(z, z); put(g, newtH(fl > .3 ? 1 : 0), -7, -11); if (foeKO) { foeEye(g, 4.6, -2.6, 2.6, 1, ED); } else if (o < .2) shut(g, 4.6, -2.4, 2.2, ED, -1); else { objE(g, 4.6, -2.8, 2.7, 2.7 * o); objInk(g, '#fff8c8', ED, 1.3); objE(g, 5.4, -2.8, .8, 2.1 * o); objF(g, '#2a0612'); } g.restore();
  }
  reg('hoop', (g, e, t, id, wx, W, x, y, d) => {
    const H = e.h || 72, st = e.st | 0, P = W.P, tm = e.tm || 0, fz = e.fz > 0;
    if (st === 9) {                                        // brass stand: a newt dozes in it until the next one is let go
      const ev = e.every || 3, k = clamp((tm - ev + .5) / .5, 0, 1), gr = clamp(tm / .9, 0, 1), cr = ez(gr); g.lineCap = 'round'; for (const s of [-1, 1]) { const p = () => { g.beginPath(); g.moveTo(0, -2.4); g.quadraticCurveTo(s * 15, -3, s * (H * .118 + 3.6), -H * .33); }; p(); objS(g, ED, 5); p(); objS(g, BR[1], 2.8); p(); objS(g, BR[0], .8); dot(g, s * (H * .118 + 3.6), -H * .33, 3, ED); dot(g, s * (H * .118 + 3.6), -H * .33, 2, BR[1]); }
      g.save(); if (gr < 1) { g.translate(0, -H * .5); g.scale(cr, cr); g.translate(0, H * .5); g.globalAlpha = Math.min(1, gr * 3); } if (k > 0) g.translate(Math.sin(t * 70) * k * .7, 0); ring(g, t, id, H, -1.2 + Math.sin(t * .8) * .03, k * k, 1, k > .1 ? 1 : .1, 0); g.restore();
      objR(g, -12, -3.6, 24, 3.8, 1.8); objInk(g, objG(g, -12, 0, 12, 0, BR[2], BR[1], BR[0], BR[1], BR[2]), ED, 2.2); objStar2(g, 0, -1.7, 1.7, '#fff6d8'); if (k > 0) { objGlow(g, 0, -H + 6, 26, HOT, k * .8); light(x + 8, y + H / 2, 60, HOT, k); } else { const q = fr(t * .4 + id * .3); g.globalAlpha = Math.sin(q * Math.PI) * .5; objC(g, 6 + Math.sin(q * 6) * 2, -H - 2 - q * 12, 1.4 + q * 2); objF(g, '#d8c8dc'); g.globalAlpha = 1; } return;
    }
    const ph = wx / (H / 2) * d * d + id, lean = (e.gr ? Math.sin(wx * .045 + id) * .05 : clamp((e.vy || 0) / 900, -.2, .2)) + (foeKO ? 0 : .03), sq = e.gr || foeKO ? 1 : 1 + clamp(Math.abs(e.vy || 0) / 2600, 0, .05), fl = foeKO ? 0 : fz ? .35 : 1; if (!foeKO && e.gr !== 0) { objE(g, 0, .4, 11, 1.7); objF(g, 'rgba(14,4,30,.34)'); }
    if (fl && !fz && P) {                                 // the inside is empty, and says so
      const dx = Math.abs(P.x + 5 - x - 8), a = clamp((190 - dx) / 90, 0, 1), q = .5 + .5 * Math.sin(t * 6); if (a > 0) { g.save(); g.translate(0, -H / 2); g.rotate(lean); const s = (P.x + 5 < x + 8 ? 1 : -1) * d; g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const u = fr(t * 1.3 + i / 3), X = (u - .5) * 26 * s; g.globalAlpha = a * Math.sin(u * Math.PI) * .95; g.beginPath(); g.moveTo(X - 2.4 * s, -5); g.lineTo(X + 2 * s, 0); g.lineTo(X - 2.4 * s, 5); objS(g, 'rgba(6,24,60,.7)', 4.2); objS(g, i & 1 ? '#ffffff' : CY[1], 2.1); } g.globalAlpha = a * (.35 + .3 * q); g.setLineDash(FRD); g.lineDashOffset = -t * 14; objE(g, 0, 0, H * .118 - 3.4, H / 2 - 10.4); objS(g, '#d8fdff', 1.2); g.setLineDash(FRN); g.restore(); g.globalAlpha = 1; } }
    if (!foeKO && !fz) { objGlow(g, 0, -H + 4, 24, HOT, .7); objGlow(g, 0, -5, 20, HOT, .55); light(x + 8, y + 8, 60, '#ff8a3a', .9); light(x + 8, y + H - 8, 56, '#ff8a3a', .8); } g.rotate(lean); g.scale(1 / sq, sq); ring(g, t, id, H, ph, fl, d, foeBlink(t, id), 1);
    if (!foeKO && !fz && V.fx > 1) for (let i = 0; i < 4; i++) { const q = fr(t * 1.1 + i * .27 + id), a = i * 1.9 + id; g.globalAlpha = (1 - q) * .9; dot(g, Math.cos(a) * 9 - q * 16, -H / 2 + Math.sin(a) * H * .45 - q * 16, 1.2 - q * .6, i & 1 ? '#ffd86a' : '#ff8a3a'); } g.globalAlpha = 1;
  }, { lc: '#c04a1a', warm: [{ st: 0 }, { st: 9, tm: 1 }] });
  const FRD = [2.5, 4], FRN = [], RW = [1, .62, .2];

  // ---------------------------------------------------------------- UNIRIDER
  const GO = ['#ffffff', '#f4eefc', '#b4a2cc'], BK = ['#ffd08a', '#ff8a2a', '#b04412'], BO = ['#a8f4ff', '#2f9fe0', '#154a94'];
  const gooseB = () => spr('frGooB', 26, 18, g => {        // body, centre 0,0; tail to the left
    g.translate(13, 9); g.beginPath(); g.moveTo(7, -1.6); g.bezierCurveTo(7.4, 3.4, 2.4, 5.2, -1.6, 4.6); g.bezierCurveTo(-6, 4, -8, .6, -11, -4.4); g.quadraticCurveTo(-7.4, -3.4, -5, -3); g.bezierCurveTo(-2, -5.4, 6, -6, 7, -1.6); g.closePath(); objInk(g, objG(g, 0, -5, 0, 5, GO[0], GO[1], GO[2]), ED, 2.2); objE(g, -1, 3, 5, 1.4, .1); objF(g, 'rgba(150,120,190,.35)'); g.lineCap = 'round'; objL(g, -9, -3, -6.4, -.6, GO[2], .9);
  });
  const gooseW = () => spr('frGooW', 18, 14, g => {        // one wing, shoulder at 0,0, tip to -x
    g.translate(14, 6); g.beginPath(); g.moveTo(1.6, -1.6); g.bezierCurveTo(-3, -5, -9, -3.4, -12, -.6); g.quadraticCurveTo(-9.4, -.2, -9.6, 1.8); g.quadraticCurveTo(-7, 1.4, -6.6, 3.6); g.quadraticCurveTo(-4, 2.8, -3.4, 5); g.bezierCurveTo(.6, 5, 2.8, 1.8, 1.6, -1.6); g.closePath(); objInk(g, objG(g, 0, -4, 0, 5, '#ffffff', '#e8def6', '#a894c4'), ED, 2);
  });
  const bowlS = () => spr('frBowl', 22, 14, g => {         // the bowler: rim on 0,0. Sturdy, blue, made for landing on
    g.translate(11, 10); g.beginPath(); g.moveTo(-5, -.4); g.bezierCurveTo(-5.4, -7, -2.4, -7.6, 0, -7.6); g.bezierCurveTo(2.4, -7.6, 5.4, -7, 5, -.4); g.closePath(); objInk(g, objG(g, 0, -8, 0, 0, BO[0], BO[1], BO[2]), ED, 2.2); objR(g, -5, -3, 10, 2.3, .4); objF(g, '#ffffff'); objE(g, 0, 0, 8, 1.9); objInk(g, objG(g, 0, -2, 0, 2, BO[0], BO[1], BO[2]), ED, 2); g.beginPath(); g.arc(0, -4, 3.6, -2.5, -1.7); g.lineCap = 'round'; objS(g, '#ffffff', 1.2); objE(g, 5.6, -4, 1.2, 2.6, .5); objInk(g, '#ffffff', ED, 1.2);
  });
  const wheelS = hot => spr('frWhl' + hot, 16, 16, g => { g.translate(8, 8); objC(g, 0, 0, 5.2); objS(g, ED, 4.2); objS(g, hot ? '#ff6a2a' : '#5a4a8e', 2.2); objC(g, 0, 0, 5.7); objS(g, hot ? '#ffe08a' : '#a89ae0', .6); g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; objL(g, 0, 0, Math.cos(a) * 4, Math.sin(a) * 4, ED, 2); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; objL(g, 0, 0, Math.cos(a) * 4, Math.sin(a) * 4, i ? BR[1] : '#fff6d8', .9); } dot(g, 0, 0, 1.8, ED); dot(g, 0, 0, 1.1, BR[0]); });
  function gooseHead(g, t, o, open, mood, hatY, hatR, hatSq) {      // neck at 0,0
    g.save(); g.translate(3, 1.2); g.rotate(open * .4); objP(g, -1, -1, 6.6, .6, -.6, 1.4); objInk(g, BK[2], ED, 1.6); g.restore(); if (open > .3) { objE(g, 4, 1.2, 1.6, .9); objF(g, '#ff5a78'); }
    g.beginPath(); g.moveTo(2, -2.6); g.quadraticCurveTo(6, -2.4, 8.4, .4); g.quadraticCurveTo(5, 1.4, 1.6, 1.6); g.closePath(); objInk(g, objG(g, 0, -2, 0, 2, BK[0], BK[1]), ED, 1.7); dot(g, 5.4, -.7, .5, ED); objE(g, 0, -.8, 4, 3.7); objInk(g, objRG(g, -1, -2, 7, GO[0], GO[1], GO[2]), ED, 2); objE(g, -.8, 1.6, 1.4, .9); objF(g, 'rgba(255,120,130,.6)');
    foeEye(g, 1.3, -1.4, mood > 1 ? 2.1 : 1.7, o, ED); if (mood === 1) foeBrow(g, 1.4, -4, 1.6, -.5, ED, 1.1); if (mood > 1) foeBrow(g, 1.2, -4.6, 1.8, .7, ED, 1.1); g.save(); g.translate(-.6, -3.4 - hatY); g.rotate(-.08 + hatR); g.scale(2 - hatSq, hatSq); put(g, bowlS(), -11, -10); g.restore();
  }
  reg('unirider', (g, e, t, id, wx, W, x, y, d) => {
    const st = foeKO ? 0 : e.st | 0, tm = Math.max(0, e.tm || 0), v = Math.abs(e.v || 0), cr = e.crash || 110, gt = Math.max(0, e.gt || 0), o = foeBlink(t, id), a = wx / 5.6, down = st === 2 || st === 3 && tm < .3, sqh = gt > 0 && st === 0 ? 1 - Math.sin(clamp(gt / .25, 0, 1) * Math.PI) * .45 : 1;
    if (st >= 2) {                                         // flat on his tail, wheel still turning
      const u = st === 3 ? ez(tm / .5) : 0, spin = t * 9 * Math.exp(-tm * .7), wx0 = lerp(-7, 0, u); g.save(); g.translate(wx0, -5.6); g.rotate(-.5 * (1 - u)); limb(g, '#a89ae0', 1.7, 0, 0, -2, -4, -3 * (1 - u), -8.4); objR(g, -6.4 * (1 - u) - 3 * u, -10.6, 7, 2.4, 1.2); objInk(g, '#ff6a5a', ED, 1.6); g.rotate(spin); putC(g, wheelS(0), 0, 0); g.restore();
      const Y = lerp(-5, -15, u) - Math.sin(u * Math.PI) * 5, br = Math.sin(t * 5) * .3; g.save(); g.translate(lerp(3, -.6, u), Y); g.rotate(lerp(-.3, 0, u)); for (const s of [0, 1]) { const q = Math.sin(t * 7 + s * 2) * (st === 2 ? 1.6 : .6); limb(g, BK[1], 1.5, 1 + s * 2, 3, 5, 5 + s, 7 + s * 1.5, 1.5 - s * 2 + q); objE(g, 8.4 + s * 1.5, .4 - s * 2 + q, 1.3, 2.4, .2); objInk(g, BK[1], ED, 1.5); } g.scale(1, 1 - br * .05); putC(g, gooseB(), 0, 0, .92); for (const s of [0, 1]) { g.save(); g.translate(s * 2, -.6); g.rotate(.55 + s * .3 + Math.sin(t * 6 + s) * .14 + u * 1.2 * Math.sin(t * 40)); put(g, gooseW(), -14, -6, .86); g.restore(); }
      const hx = 5 + Math.sin(t * 3.4) * 1.2, hy = -9 + Math.cos(t * 6.8) * .5; limb(g, '#ffffff', 3, 4, -1.6, 8.6, -4, hx, hy + .6); g.translate(hx, hy - 1); g.scale(.88, .88); g.rotate(Math.sin(t * 3.4) * .16 * (1 - u)); const kk = foeKO; if (st === 2) foeKO = 1; gooseHead(g, t, 1, .5, 0, st === 2 ? 1.4 : 1, st === 2 ? -.42 : 0, 1); foeKO = kk; g.restore(); if (st === 2) dizzy(g, 7, Y - 20, 9, t); return;
    }
    const mood = foeKO ? 2 : v > cr ? 2 : v > cr * .72 ? 1 : 0, k = clamp(v / 185, 0, 1), wob = st === 1 ? Math.sin(tm * 26) * (1 - tm / .5) : 0, lean = st === 1 ? -.22 * Math.sin(clamp(tm / .42, 0, 1) * Math.PI) + wob * .12 : k * .3 + Math.sin(t * (4 + k * 10) + id) * (.03 + k * .03);
    if (mood === 2 && !foeKO && !(e.fz > 0)) { objGlow(g, 0, -4, 16, HOT, .6); light(x + 7, y + 22, 44, HOT, .6); g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const q = fr(t * 5 + i * .21), A = 3.3 + (hash2(i, Math.floor(t * 5 + i * .21)) - .5) * .9; objL(g, -2 + Math.cos(A) * (3 + q * 14), -1 + Math.sin(A) * (3 + q * 11), -2 + Math.cos(A) * (6 + q * 19), -1 + Math.sin(A) * (6 + q * 15), q < .5 ? '#fff0a0' : '#ff8a3a', 1.5 * (1 - q) + .3); } g.globalAlpha = .5; for (let i = 0; i < 3; i++) { const q = fr(t * 4 + i / 3); objL(g, -10 - q * 9, -10 - i * 5, -16 - q * 12, -10 - i * 5, '#ffffff', 1.1); } g.globalAlpha = 1; }
    g.save(); g.translate(0, -5.6); g.save(); g.rotate(a); putC(g, wheelS(mood === 2 && !foeKO ? 1 : 0), 0, 0); g.restore(); g.rotate(lean); g.lineCap = 'round';
    const foot = s => { const q = a * .9 + s * Math.PI; return [Math.cos(q) * 3, Math.sin(q) * 2.8]; }, leg = s => { const [X, Y] = foot(s); limb(g, BK[s ? 2 : 1], 1.5, .4, -7, 4.4, -4 + Y * .4, X, Y); objE(g, X + 1.2, Y + .5, 2.5, 1.1, .1); objInk(g, BK[s ? 2 : 1], ED, 1.5); };
    leg(1); limb(g, '#a89ae0', 1.7, 0, 0, 0, -3, 0, -6); objR(g, -4, -7.4, 8, 2.2, 1.1); objInk(g, '#ff6a5a', ED, 1.6);
    const by = -11 - (st === 0 ? Math.abs(Math.sin(a)) * .5 : 0) + (1 - sqh) * 4, flap = st === 1 ? Math.sin(tm * 34) * .9 : mood === 2 ? Math.sin(t * 32) * .8 : mood === 1 ? Math.sin(t * 15) * .4 : Math.sin(t * 2.4 + id) * .06, spread = foeKO ? 1 : st === 1 ? .9 : mood === 2 ? 1 : mood === 1 ? .5 : 0;
    g.save(); g.translate(2, by - .6); g.rotate(-spread * .9 - flap * .8); g.globalAlpha *= spread > .1 ? 1 : 0; put(g, gooseW(), -14, -6, .8); g.restore();
    g.save(); g.translate(-1.2, by); g.scale(.88, .86 + sqh * .04); putC(g, gooseB(), 0, 0); g.restore();
    const hx = 5.4 + k * 2.4 - (st === 1 ? 1.4 : 0), hy = by - 9.6 - k * .2 + (1 - sqh) * 8 + Math.sin(a * 2) * .3; { const q = Math.sin(t * (6 + k * 16)) * 1.6; g.beginPath(); g.moveTo(4, by - 4); g.quadraticCurveTo(-2 - k * 3, by - 5.4 + q + (1 - k) * 3, -4.6 - k * 5, by - 4 - q * .7 + (1 - k) * 4); g.lineCap = 'round'; objS(g, ED, 3.8); objS(g, '#ff5a4a', 2); } limb(g, '#ffffff', 3, 3.4, by - .6, 7.4 + k * 2.4, by - 3.2, hx - .8, hy + 1.6); g.save(); g.translate(5, by - 4.2); g.rotate(.16); objR(g, -2.9, -1.3, 5.6, 2.5, 1.2); objInk(g, '#ff5a4a', ED, 1.5); g.restore();
    g.save(); g.translate(hx, hy); g.scale(.86, .86); g.rotate(-lean * .6 + (mood === 2 ? Math.sin(t * 40) * .05 : 0)); gooseHead(g, t, mood === 2 || st === 1 ? 1 : mood ? o : Math.min(o, .62), foeKO ? 1 : mood === 2 ? .75 + .25 * Math.sin(t * 24) : st === 1 ? .5 : .02, mood, mood === 2 ? .8 + Math.abs(Math.sin(t * 20)) * 1.2 : 0, mood === 2 ? -.12 : 0, sqh); g.restore();
    g.save(); g.translate(-1.2, by - .4); g.rotate(spread ? spread * .75 + flap * .8 : .22 + flap); put(g, gooseW(), -14, -6, .8); g.restore(); leg(0); g.restore();
    if (mood && !foeKO && !(e.fz > 0)) for (let i = 0; i < 2; i++) { const q = fr(t * 2 + i * .5); g.globalAlpha = 1 - q; objE(g, 1 - q * 12, -27 - q * 7 + q * q * 12 - i * 2, 1, 1.5, .5); objF(g, '#c8f4ff'); } g.globalAlpha = 1;
    if (st === 0 && mood === 0 && !foeKO && !(e.fz > 0)) { const q = fr(t * .7 + id * .3); g.globalAlpha = Math.sin(q * Math.PI) * .9; const X = 15 + q * 6, Y = -21 - q * 9 + Math.sin(q * 7) * 1.4; objE(g, X, Y, 1.4, 1.1, -.3); objF(g, '#ffffff'); g.lineCap = 'round'; objL(g, X + 1.2, Y - .4, X + 1.2, Y - 5, '#ffffff', .8); objL(g, X + 1.2, Y - 5, X + 3, Y - 4, '#ffffff', .9); g.globalAlpha = 1; }
  }, { walk: 1, warm: [{ st: 0, v: 0 }, { st: 0, v: 180 }, { st: 2, tm: .2, h: 14 }] });
}
