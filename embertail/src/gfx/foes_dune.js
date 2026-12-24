// ============================================================================
// gfx/foes_dune.js : the people of the Sunken Sands (sim/land09.js)
//   scarab    does a handstand and shoves its sun-ball with the hind legs
//   burrower  an ant-lion: a mound with intentions, then two sickle jaws
//   djinn     a brass lamp (or a censer, when it blows upwards) and the breath in it
//   wrapling  loses a layer of linen with every throw, and minds very much
// Origin of a creature is its feet, facing +x, as in foes.js. Everything is private to this block.
// ============================================================================
// old friends dress for the desert: turquoise walkers, plum cousins, rose flyers, a turban for each
FOEC.dune = { p: ['#c2fff0', '#3fc2b2', '#15606c'], q: ['#ffd2f2', '#c566c0', '#642a6e'], r: ['#ffd6cc', '#ff7480', '#942a50'] };
foeWear.dune = (g, ed) => {
  objE(g, 0, -1.2, 5, 2.2); objInk(g, '#e8c890', ed, 1.8); objE(g, 0, -3.2, 4.2, 2.6); objInk(g, objG(g, -4, -5, 4, 0, '#fff8e4', '#f0cf96'), ed, 1.7); g.lineCap = 'round';
  g.beginPath(); g.moveTo(-3.8, -2.4); g.quadraticCurveTo(-.6, -5.4, 2.4, -5); g.moveTo(-1.6, -1.4); g.quadraticCurveTo(1.4, -3.4, 3.9, -3.4); objS(g, '#c08a56', .8); objE(g, 1, -5.8, 1.4, 1.9); objInk(g, '#ff5c7a', ed, 1.4); objC(g, .7, -6.4, .5); objF(g, '#ffffff');
};
{
  const ED = '#2c1024', JD = ['#ccffe0', '#38bd8e', '#0f625e'], DK = ['#4fa6a0', '#1f6470', '#0e3444'], BR = ['#ffe9b8', '#dd9a44', '#8a4a28'], LN = ['#fffaea', '#efd8ac', '#b98d62'], SK = ['#f6d2f0', '#d596d6', '#8c5298'], AL = ['#ffb8a4', '#dc4a5c', '#7c1a3a'], MT = ['#f8fffa', '#a8eeda', '#3d9ca6'], SD = ['#fff2cc', '#eebc7a', '#bd7a4c'];
  const fr = v => v - Math.floor(v), ez = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  // bent limb: outline, then colour. knee is the control point
  const limb = (g, c, w, x0, y0, kx, ky, x1, y1) => { g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(kx, ky, x1, y1); objS(g, ED, w + 1.9); objS(g, c, w); };
  const dot = (g, x, y, r, c) => { objC(g, x, y, r > 0 ? r : 0); objF(g, c); };
  const star4 = (g, x, y, r, c) => objSparkle(g, x, y, r, c);
  const dizzy = (g, x, y, r, t) => { for (let i = 0; i < 3; i++) { const q = t * 5 + i * TAU / 3; objSparkle(g, x + Math.cos(q) * r, y + Math.sin(q) * r * .3, 2.5, '#ffe27a'); } };
  // register: like foeReg, with this land's own colours, wherever the creature turns up
  function reg(type, f, walk, lc = '#7a4a3a') {
    DRAW[type] = (g, e, W, x, y, t) => {
      const w = e.w || EN[type].w, h = e.h || EN[type].h, d = e.dir < 0 ? -1 : 1, fz = e.fz > 0, id = Math.abs(e.id || 0) % 97; objTK(W); foeKO = e.dead || e.ko ? 1 : 0; foeW = W; foeLook(W, x + w / 2, y + h * .4, d); g.save(); g.translate(x + w / 2, y + h);
      if (EN[type].walker && e.up) { g.translate(0, -h); g.scale(1, -1); foeLY *= -1; }
      if (walk && !foeKO) { const q = e.slope ? tAt(W, Math.floor((x + w / 2) / T), Math.floor((y + h - 1) / T)) : 0, r = objEase(W, e, q === SLR ? -.68 : q === SLL ? .68 : 0, 14); if (Math.abs(r) > .01) g.rotate(r); if (e.gr) { objE(g, 0, .4, w * .6, 1.5); objF(g, 'rgba(40,10,30,.26)'); } }
      if (d < 0) g.scale(-1, 1); f(g, e, fz ? 7.3 + id : t, id, x * d, W, x, y); g.restore(); if (fz) foeIce(g, e, x, y); if (!objLite) light(x + w / 2, y + h / 2, 34 + w, lc, .56);
    };
  }

  // ---------------------------------------------------------------- SCARAB
  const shell = () => spr('dnShell', 24, 18, g => {        // wing-case, centre 0,0, head towards +x
    g.translate(12, 11.5); const p = () => { g.beginPath(); g.moveTo(-9, 2.6); g.bezierCurveTo(-10, -4.4, -5.4, -8.6, .4, -8.6); g.bezierCurveTo(5, -8.6, 7.4, -4.6, 7, 2.6); g.quadraticCurveTo(-.6, 4.8, -9, 2.6); g.closePath(); };
    p(); objInk(g, objRG(g, -2.6, -6, 15, JD[0], JD[1], JD[1], JD[2]), ED, 2.3); g.save(); p(); g.clip(); g.lineCap = 'round'; for (const [a, b, c] of [[-8, -3.4, 5], [-8.6, .2, 6]]) { g.beginPath(); g.moveTo(a, b + 1); g.quadraticCurveTo(-1, b - 4.4, c + 2, b + .6); objS(g, 'rgba(8,60,62,.6)', .9); g.beginPath(); g.moveTo(a, b + 1.8); g.quadraticCurveTo(-1, b - 3.6, c + 2, b + 1.4); objS(g, 'rgba(210,255,230,.45)', .6); }
    objE(g, -1, -10, 9, 3.6, -.1); objF(g, 'rgba(120,220,255,.38)'); g.restore();
    g.beginPath(); g.moveTo(-8.8, 2.2); g.quadraticCurveTo(-.6, 4.2, 6.8, 2.2); objS(g, ED, 3.6); objS(g, BR[1], 2); g.beginPath(); g.moveTo(-8, 1.9); g.quadraticCurveTo(-.6, 3.6, 6.2, 1.8); objS(g, BR[0], .7);
    dot(g, -1.4, -3, 2.5, ED); dot(g, -1.4, -3, 1.8, BR[1]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; objL(g, -1.4 + Math.cos(a) * 1.8, -3 + Math.sin(a) * 1.8, -1.4 + Math.cos(a) * 3.2, -3 + Math.sin(a) * 3.2, BR[0], .8); } dot(g, -1.8, -3.4, .8, '#fff8dc'); objE(g, -4.4, -6, 2.8, 1, -.62); objF(g, 'rgba(255,255,255,.85)');
  });
  const bugHead = () => spr('dnBugH', 22, 20, g => {       // collar, head and rake; pivot = neck
    g.translate(7, 10); objE(g, .6, -.6, 3.8, 5.2, .1); objInk(g, objG(g, -2, -5, 2, 5, JD[1], JD[2]), ED, 2); g.beginPath(); g.arc(.2, -.6, 4.4, -1.2, 1.3); objS(g, BR[1], 1.1);
    g.beginPath(); for (let i = 0; i < 5; i++) { const a = -.86 + i * .44; g.lineTo(4.6 + Math.cos(a - .2) * 4.4, .6 + Math.sin(a - .2) * 4.4); g.lineTo(4.6 + Math.cos(a) * 7.4, .6 + Math.sin(a) * 7.2); g.lineTo(4.6 + Math.cos(a + .2) * 4.4, .6 + Math.sin(a + .2) * 4.4); } g.lineTo(4, 4); g.lineTo(4, -3); g.closePath(); objInk(g, objRG(g, 4.6, .6, 8, BR[1], BR[1], BR[0]), ED, 1.9);
    objE(g, 4.4, .2, 4.6, 4.5); objInk(g, objRG(g, 3, -2.4, 9, DK[0], DK[1], DK[2]), ED, 1.8); objE(g, 3, -3, 1.7, .7, -.4); objF(g, 'rgba(255,255,255,.55)');
  });
  // the whole beetle around its body centre. o: eye openness, brow, mouth (0 grit, 1 round, 2 wavy), an antenna swing, hd head turn
  function bug(g, t, o) {
    g.save(); g.translate(5.4, .2); g.rotate(o.hd || 0); g.lineCap = 'round';
    for (const s of [0, 1]) { const q = (o.an || 0) + Math.sin(t * 6 + s * 1.3) * .16, X = 3 + s * 2.2, a = -1.2 + s * .3 + q, X1 = X + Math.cos(a) * 6.6, Y1 = -3.6 + Math.sin(a) * 6.2; limb(g, DK[1], .9, X, -3, X + 1.2, -6.4, X1, Y1); for (const u of [-.5, 0, .5]) objL(g, X1, Y1, X1 + Math.cos(a + u) * 2.6, Y1 + Math.sin(a + u) * 2.6, ED, 1.7); for (const u of [-.5, 0, .5]) objL(g, X1, Y1, X1 + Math.cos(a + u) * 2.5, Y1 + Math.sin(a + u) * 2.5, '#ffb45a', .8); }
    put(g, bugHead(), -7, -10); foeEye(g, 6.3, -.9, 1.9, o.eye, foeKO ? '#ffe9b8' : ED); foeEye(g, 2.9, -1, 2.4, o.eye, foeKO ? '#ffe9b8' : ED); if (o.brow) { foeBrow(g, 6.6, -3.4, 1.7, -o.brow, ED, 1.4); foeBrow(g, 2.5, -3.9, 2.2, o.brow * 1.2, ED, 1.4); }
    if (o.mouth === 1) { objE(g, 5, 3, 1.2, 1.5); objF(g, '#3a0a1c'); } else if (o.mouth === 2) { g.beginPath(); g.moveTo(2.8, 3); for (let i = 1; i < 5; i++) g.lineTo(2.8 + i * .95, 3 + (i & 1 ? -.8 : .3)); objS(g, '#d8fff0', .9); } else { objR(g, 3.2, 2.1, 3.5, 1.5, .5); objInk(g, '#ffffff', ED, .8); objL(g, 4.9, 2.1, 4.9, 3.5, ED, .5); } g.restore(); put(g, shell(), -12, -11.5);
  }
  reg('scarab', (g, e, t, id, wx) => {
    const st = foeKO ? 2 : e.st | 0, tm = foeKO ? 9 : e.tm || 0, o = foeBlink(t, id);
    if (st === 0) {                                        // handstand: head down, hind legs pedal the ball, forelegs trot backwards
      const a = wx / 9 * TAU, b = Math.sin(a * 2) * .5, kick = i => { const q = fr(a / TAU + i * .5), B = q < .7 ? -.45 + q / .7 * 1.5 : 1.05 - (q - .7) / .3 * 1.5, R = q < .7 ? 9.4 : 10.8; limb(g, i ? DK[1] : DK[0], 1.9, 3.6 - i, -9 + b, 4.4, -16 - b, 17 - Math.cos(B) * R, -8 - Math.sin(B) * R); };
      const paw = (x, i, c) => { const s = a + i * Math.PI; limb(g, c, 1.8, x, -5 + b, x - 2.6, -4, x - 1.4 + Math.sin(s) * 2.2, -Math.max(0, Math.cos(s)) * 1.8); }; paw(-3.4, 1, DK[1]); paw(1, 0, DK[1]); kick(1);
      g.save(); g.translate(-1.6, -8.4 + b); g.scale(-1, 1); g.rotate(.52 + Math.sin(a * 2) * .03); const lx = foeLX; foeLX = -foeLX; bug(g, t, { eye: Math.min(o, .72), brow: .8, hd: -.34 + Math.sin(a * 2) * .05, an: .5 }); foeLX = lx; g.restore(); paw(-5.4, 0, DK[0]); paw(-1, 1, DK[0]); kick(0);
      const q = fr(t * .9 + id * .3); if (q < .5) { g.globalAlpha = 1 - q * 2; g.beginPath(); const X = -10 - q * 9, Y = -9 - q * 9 + q * q * 22; g.moveTo(X, Y - 2); g.quadraticCurveTo(X + 1.6, Y + 1, X, Y + 1.2); g.quadraticCurveTo(X - 1.6, Y + 1, X, Y - 2); objInk(g, '#d6fbff', 'rgba(30,60,90,.7)', 1); g.globalAlpha = 1; } return;
    }
    if (st === 1) {                                        // over the top, hugging it with all six
      const k = Math.min(1, tm / .7), en = Math.min(1, k * 5, (1 - k) * 5), r = -Math.cos(k * Math.PI) * Math.PI / 2 * en, w = t * 26; g.translate(0, -6.5); g.rotate(r); for (const [x, f] of [[-5, 1], [0, 0], [5, 1]]) for (const s of [0, 1]) limb(g, s ? DK[0] : DK[1], 1.8, x * .7, 1, x * 1.3 + s, 1.5, x * 1.1 + Math.sin(w + f * 2 + s * 3) * 1.8, 7 - Math.max(0, Math.cos(w + f * 2 + s * 3)) * 2);
      g.translate(0, -2 + Math.sin(w) * .5); g.scale(k < .16 ? -1 + k / .08 : 1, 1); bug(g, t, { eye: 1, brow: -.7, mouth: 1, an: Math.sin(t * 20) * .4 }); return;
    }
    const hop = tm < .7 && !foeKO, a = hop ? t * 34 : wx / 13 * TAU, sq = hop ? 1 + clamp(-(e.vy || 0) / 700, -.14, .18) : 1 + Math.abs(Math.sin(a)) * .05, leg = (x, i, c) => { const s = a + i * 2.1; limb(g, c, 1.8, x, -4, x + (i - 1) * 2.4, hop ? -1 : -4, x + (i - 1) * 1.4 + Math.sin(s) * (hop ? 2.2 : 3.4), hop ? 1.4 + Math.cos(s) * 1.6 : -Math.max(0, Math.cos(s)) * 2.4); };
    g.scale(2 - sq, sq); leg(-4.6, 0, DK[1]); leg(-.4, 1.5, DK[1]); leg(3.6, 3, DK[1]); g.save(); g.translate(-1, -7 - (hop ? 1 : Math.abs(Math.sin(a)) * 1.2)); g.rotate(hop ? -.16 : -.04); bug(g, t, { eye: 1, brow: -.9, mouth: hop ? 1 : 2, an: hop ? -.5 : -1.1, hd: hop ? -.2 : Math.sin(a) * .08 }); g.restore(); leg(-5.8, 1, DK[0]); leg(-1.4, 2.4, DK[0]); leg(2.8, 0, DK[0]);
    if (!foeKO) { if (hop) { g.lineCap = 'round'; for (const u of [-.6, 0, .6]) { const A = -1.57 + u, R = 14 + Math.min(1, tm * 8) * 5; objL(g, Math.cos(A) * R, -5 + Math.sin(A) * R, Math.cos(A) * (R + 3.4), -5 + Math.sin(A) * (R + 3.4), '#fff6c8', 1.4); } } else for (let i = 0; i < 2; i++) { const q = fr(t * 2.2 + i * .5); g.globalAlpha = 1 - q; dot(g, -5 - q * 13, -15 - q * 6 + q * q * 14 + i * 2, 1.4 - q * .5, '#e2fbff'); } g.globalAlpha = 1; }
  }, 1);
  // the sun-ball: molten glass wound up in a ball. Everything about it says HOT
  const ballS = () => spr('dnBall', 24, 24, g => {
    g.translate(12, 12); objC(g, 0, 0, 8.6); objInk(g, objRG(g, 0, 0, 9, '#fff9d0', '#ffd65a', '#ff9a2e', '#f0541c'), '#5a1010', 1.9); g.save(); objC(g, 0, 0, 8.6); g.clip(); g.lineCap = 'round';
    for (const [w, c] of [[2, '#c8301a'], [.8, '#7c1414']]) for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .4; g.beginPath(); g.moveTo(Math.cos(a) * 1.8, Math.sin(a) * 1.8); g.bezierCurveTo(Math.cos(a + .9) * 5, Math.sin(a + .9) * 5, Math.cos(a + 1.3) * 7, Math.sin(a + 1.3) * 7, Math.cos(a + 1.5) * 11, Math.sin(a + 1.5) * 11); objS(g, c, w); }
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 3 + (i % 3) * 2; dot(g, Math.cos(a) * r, Math.sin(a) * r, .6 + (i & 1) * .3, '#fff6c0'); } g.restore();
  });
  const rimS = i => spr('dnRim' + i, 34, 34, g => { g.translate(17, 17); g.beginPath(); const n = 11 + i * 2; for (let k = 0; k < n * 2; k++) { const q = k / (n * 2) * TAU + i, R = k & 1 ? 8.2 : 13.2 - i - (k % 4 ? 1.6 : 0); g.lineTo(Math.cos(q - (k & 1 ? 0 : .1)) * R, Math.sin(q - (k & 1 ? 0 : .1)) * R); } g.closePath(); objInk(g, objRG(g, 0, 0, 13, '#ffd050', '#ffc040', i ? '#ff8a26' : '#ff5a1c', i ? '#ffb43a' : '#e0301a'), '#5a1010', 1.6); });
  function sunBall(g, x, y, rot, t, hot, sz = 1) {          // hot 0..1: length of the flame spikes
    if (V.fx > 1) objHalo(g, x, y, 19 * sz, '#ff7a24', .4 + hot * .4); g.save(); g.translate(x, y); if (sz !== 1) g.scale(sz, sz); const f = Math.sin(t * 17) * .05;
    g.save(); g.rotate(rot * .4 + t * 1.6); putC(g, rimS(0), 0, 0, .8 + hot * .2 + f); g.rotate(-rot * .8 - t * 3.1); putC(g, rimS(1), 0, 0, .8 + hot * .17 - f); g.restore(); g.save(); g.rotate(rot); putC(g, ballS(), 0, 0); g.restore();
    objE(g, -.4, -4.8, 4.6, 2.1); objF(g, 'rgba(255,255,236,.8)'); g.beginPath(); g.arc(0, 0, 7.4, .5, 2.3); objS(g, 'rgba(150,20,20,.45)', 1.5); g.restore(); objLight(x, y, 52 * sz, '#ff9a3a', .75);
  }
  DRAW.duneball = (g, e, W, x, y, t) => {
    objTK(W); const cx = x + 8, cy = y + 7.6, st = e.st | 0, tm = e.tm || 0, vx = e.vx || 0, slow = st && tm < .4 && !e.hot, v = Math.min(1, Math.abs(vx) / 185), rot = (e.x === undefined ? x : x) / 8 + (slow ? Math.sin(t * 34) * .22 : 0);
    if (st && !slow && v > .25) for (let i = 5; i > 0; i--) { const q = i / 5, j = Math.sin(t * 31 + i * 2) * 1.6; g.globalAlpha = .75 * (1 - q * .75) * v; objE(g, cx - sgn(vx) * i * 5.4 * v, cy - i * .9 + j, 8.6 - i * 1.25, 7.4 - i * 1.15); objF(g, i > 3 ? '#e0401c' : i > 1 ? '#ff7a24' : '#ffb63c'); } g.globalAlpha = 1;
    objE(g, cx, y + 16, 8, 1.6); objF(g, 'rgba(60,10,20,.3)'); const bob = slow ? -Math.abs(Math.sin(t * 17)) * 1.4 : 0; sunBall(g, cx, cy + bob, rot, t, slow ? .1 : .75 + .25 * v);
    g.lineCap = 'round'; const n = slow ? 5 : e.hot ? 6 : 2; for (let i = 0; i < n; i++) { const q = fr(t * (slow ? 3.4 : 2) + i / n), a = -1.57 + (hash2(i, 5) - .5) * 2.8 - (st && !slow ? sgn(vx) * .9 : 0), r = 9 + q * 13; g.globalAlpha = 1 - q; objL(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r + q * q * 8, cx + Math.cos(a) * (r + 2.6), cy + Math.sin(a) * (r + 2.6) + q * q * 8, i & 1 ? '#ffe27a' : '#ff8a2a', 1.3 - q * .6); } g.globalAlpha = 1;
  };

  // ---------------------------------------------------------------- BURROWER
  // a heap of sand on the ground line (0,0). w half width, h height, k lean of the crest
  function heap(g, w, h, k, lift = 0) {
    const cx = k * w * .4, p = () => { g.beginPath(); g.moveTo(-w - .6, 1.4); g.quadraticCurveTo(-w * .76, -.8, cx - w * .42, -h * .78); g.quadraticCurveTo(cx, -h * 1.22, cx + w * .42, -h * .78); g.quadraticCurveTo(w * .76 + Math.max(0, cx * .4), -.8, w + .6, 1.4); }; g.lineCap = g.lineJoin = 'round'; p(); objS(g, ED, 2.4); g.closePath(); objF(g, SD[1]);
    g.beginPath(); g.moveTo(cx - w * .5, -h * .62); g.quadraticCurveTo(cx - w * .1, -h * 1.12, cx + w * .36, -h * .72); g.quadraticCurveTo(cx, -h * .74, cx - w * .5, -h * .62); objF(g, SD[0]); g.beginPath(); g.moveTo(cx + w * .3, -h * .7); g.quadraticCurveTo(w * .76 + Math.max(0, cx * .4), -.6, w, 1.4); g.lineTo(w * .3, 1.4); g.quadraticCurveTo(cx + w * .4, -h * .3, cx + w * .3, -h * .7); g.globalAlpha = .55; objF(g, SD[2]); g.globalAlpha = 1;
    for (let i = 0; i < 3; i++) dot(g, -w * .5 + i * w * .42, -h * (.3 + (i & 1) * .16) + .6, .55, SD[2]);
  }
  const spray = (g, t, n, x, y, dx, dy, sd, k = 1) => { for (let i = 0; i < n; i++) { const q = fr(t * 2.6 + hash2(i, sd)), h = hash2(i, sd + 3); g.globalAlpha = Math.min(1, (1 - q) * 1.6) * k; dot(g, x + dx * q * (.5 + h), y + dy * q * (.6 + h * .8) + 16 * q * q, 1.7 - q * .9, i % 3 ? SD[1] : SD[0]); } g.globalAlpha = 1; };
  const lionS = b => spr('dnLion' + b, 22, 28, g => {       // body without jaws, head up. centre 0,0. b=1: seen from below
    g.translate(11, 14); const c = b ? ['#fff4dc', '#f4c89c', '#b8705a'] : AL; g.lineCap = 'round'; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) objL(g, s * (6 - i * .7), .4 + i * 2.7, s * (9.3 - i * 1.1), 1.8 + i * 2.9, ED, 1.2);
    g.beginPath(); g.moveTo(0, -4.4); g.bezierCurveTo(6, -4.4, 8.2, 0, 7.4, 4); g.bezierCurveTo(6.8, 8.4, 3, 11.8, 0, 11.8); g.bezierCurveTo(-3, 11.8, -6.8, 8.4, -7.4, 4); g.bezierCurveTo(-8.2, 0, -6, -4.4, 0, -4.4); g.closePath(); objInk(g, objRG(g, -2.4, -.6, 13, c[0], c[1], c[1], c[2]), ED, 2.2); g.save(); g.clip();
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-9, -1.2 + i * 3.5); g.quadraticCurveTo(0, 2 + i * 3.5, 9, -1.2 + i * 3.5); objS(g, b ? 'rgba(150,80,70,.55)' : 'rgba(80,10,40,.6)', 1); if (!b) { g.beginPath(); g.moveTo(-4, .8 + i * 3.4); g.quadraticCurveTo(0, 2 + i * 3.4, 4, .8 + i * 3.4); objS(g, '#ffe2b8', 1.3); } } g.restore();
    objE(g, -3.4, 1, 1.1, 2.4, .5); objF(g, 'rgba(255,255,255,.6)');
    objP(g, -5.6, -9.6, -3.6, -11.4, 3.6, -11.4, 5.6, -9.6, 4.6, -4.4, -4.6, -4.4); g.lineJoin = 'round'; objInk(g, objG(g, 0, -11, 0, -4, c[0], c[1]), ED, 2.2);
  });
  const jawS = () => spr('dnJaw', 16, 20, g => {            // right mandible, pivot at its root
    g.translate(4, 16.5); g.beginPath(); g.moveTo(-2, .4); g.bezierCurveTo(2.4, -1.6, 9, -4.6, 6.6, -10.4); g.quadraticCurveTo(5, -14, .2, -14.8); g.quadraticCurveTo(4, -10.8, 2.8, -8); g.lineTo(.4, -8.6); g.lineTo(1.8, -5.8); g.lineTo(-1, -5.4); g.quadraticCurveTo(0, -3.4, -2.6, -2.4); g.closePath(); objInk(g, objG(g, 0, 0, 1, -15, '#8a3a34', '#ffe6bc', '#ffb45a', '#ff4a1c'), ED, 1.9); g.beginPath(); g.moveTo(2.6, -2.4); g.quadraticCurveTo(6.6, -5, 5.6, -9.6); g.lineCap = 'round'; objS(g, 'rgba(255,255,255,.75)', .9);
  });
  const jaws = (g, y, op) => { for (const s of [-1, 1]) { g.save(); g.translate(s * 2.6, y); g.scale(s, 1); g.rotate(op); put(g, jawS(), -4, -16.5); g.restore(); } };
  reg('burrower', (g, e, t, id, wx, W, x, y) => {
    const st = foeKO ? 4 : e.st | 0, tm = Math.max(0, e.tm || 0), h = e.h || 14;
    if (st === 0) {                                        // asleep: the heap breathes through a hole
      const br = .5 + .5 * Math.sin(t * 2.4 + id); heap(g, 9.5, 4.6 + br * 1.5, .1); const X = 2.4, Y = -4.5 - br * 1.5; objE(g, X, Y, 1.7 + br * .7, .9 + br * .4); objInk(g, '#3c1428', ED, 1);
      g.lineCap = 'round'; const tw = Math.sin(t * 19 + id) * (fr(t * .3 + id * .2) < .12 ? .9 : 0); for (const s of [0, 1]) { g.beginPath(); g.moveTo(-3.4 + s * 1.8, -4 - br); g.quadraticCurveTo(-4.4 + s * 2.6, -7 - br, -5.6 + s * 4 + tw, -8.6 - br); objS(g, ED, 1.2); } for (let i = 0; i < 3; i++) { const q = fr(t * .42 + i / 3); g.globalAlpha = Math.sin(q * Math.PI) * .75; dot(g, X + Math.sin(q * 6 + i) * 2 + q * 2, Y - 1 - q * 11, .7 + q, SD[0]); } g.globalAlpha = 1; return;
    }
    if (st === 1) {                                        // coming: a bow wave with a wake
      const b = Math.sin(t * 26); for (let i = 3; i > 0; i--) { g.save(); g.translate(-3 - i * 6.6, 0); heap(g, 6.6 - i * 1.1, 4.4 - i * .9 + Math.sin(t * 22 - i * 1.7), 0); g.restore(); } spray(g, t, 9, -2, -5, -26, -15, id); heap(g, 10.5, 8 + b * .7, .62); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = fr(t * 4 + i / 3); g.globalAlpha = 1 - q; objL(g, 11 + q * 5, -1 - i * .8, 14 + q * 7, -2.4 - i * 1.6, SD[0], 1.2); } g.globalAlpha = 1;
      for (const s of [0, 1]) { const q = Math.sin(t * 30 + s * 2) * .5; g.beginPath(); g.moveTo(3 + s * 2.6, -7); g.quadraticCurveTo(3.4 + s * 3, -10.4, 6 + s * 3.6, -11.4 + s * 1.4 + q); objS(g, ED, 1.4); } return;
    }
    if (st === 2) {                                        // right under you: boiling, jaw tips out
      const k = clamp(tm / (e.tell || .55), 0, 1), sh = Math.sin(t * 74) * (.5 + k * .9), p = .5 + .5 * Math.sin(t * 30); g.save(); g.beginPath(); g.rect(-34, -50, 68, 50.6); g.clip(); g.translate(sh, 0);
      objE(g, 0, 0, 15 + k * 3 + p * 1.4, 3.4); objS(g, `rgba(255,70,30,${.5 + p * .5})`, 1.8); for (const s of [-1, 1]) { g.save(); g.translate(s * (4.6 + k * 3.4), 7.6 - k * 8.4); g.scale(s, 1); g.rotate(.2 + k * .42 + Math.sin(t * 40) * .07); put(g, jawS(), -4, -16.5, 1.02); g.restore(); }
      heap(g, 10.5 + k * 3.4, 6 + k * 4.6 + p, 0); if (k > .12) { g.lineCap = 'round'; for (const [a, b, c] of [[-5, -4, -1], [1, -6, 5], [-1, -3, 1.6]]) { g.beginPath(); g.moveTo(a * (1 + k * .3), b * (.7 + k * .5)); g.lineTo((a + c) / 2, b * .55); g.lineTo(c * 1.3, b * (.8 + k * .3)); objS(g, '#a81c1c', 2.2); objS(g, '#ff8a3a', 1); } }
      for (let i = 0; i < 6; i++) { const q = fr(t * 3.2 + i * .29), X = (hash2(i, 3) - .5) * 20; g.globalAlpha = 1 - q * q; objC(g, X, -(5 + k * 4) * (1 - Math.abs(X) / 15) - q * 5, 1.2 + q * 1.9); objInk(g, SD[0], '#8a4a34', .9); } g.globalAlpha = 1; spray(g, t, 6, 0, -7, 24, -26, id + 9, k); spray(g, t, 6, 0, -7, -24, -26, id + 5, k); g.restore(); return;
    }
    const gy = e.gy === undefined || foeKO ? 0 : e.gy - y - h;   // ground line below its feet
    if (st === 5) {                                        // head first, rump up, sand flying
      const k = clamp(tm / .45, 0, 1); g.save(); g.beginPath(); g.rect(-30, -44, 60, 44.6 + gy); g.clip(); g.save(); g.translate(Math.sin(t * 50) * .9, -7 + k * 15); g.rotate(Math.PI + Math.sin(t * 40) * .16); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) limb(g, AL[2], 1.5, s * 3, -2 + i * 2, s * 8, -5 + i * 3, s * (8 + Math.sin(t * 44 + i * 2) * 2.4), -8 + i * 4); put(g, lionS(0), -9.7, -12.3, .88); g.restore(); g.restore(); heap(g, 8 + k * 2, 2 + k * 3.4, 0); spray(g, t * 1.4, 7, -3, -3, -22, -22, id, 1 - k * .5); spray(g, t * 1.4, 7, 3, -3, 22, -22, id + 4, 1 - k * .5); return;
    }
    const vy = e.vy || 0, rise = st === 3 && !foeKO, roll = rise ? ez((vy + 20) / 200) : 1, air = gy > 3 && !foeKO, rock = !rise && !air && !foeKO ? Math.sin(t * 11) * .13 : 0, hurry = st === 4 && tm > (e.lie || 1.4) - .4 && !foeKO ? 1 : 0, belly = roll > .45, S = lionS(belly ? 1 : 0), op = rise ? vy < -60 ? .5 + Math.sin(t * 30) * .06 : clamp(.5 - (vy + 60) / 80, -.14, .5) : .22 + Math.sin(t * 7) * .1;
    if (gy < 1.5 && !foeKO) { objE(g, 0, .3, 11, 1.7); objF(g, 'rgba(40,10,30,.28)'); } if (rise && vy < 0) { spray(g, t, 9, 0, 6, 16, 16, id, 1); spray(g, t, 9, 0, 6, -16, 16, id + 3, 1); }
    g.save(); g.translate(-1.5 * roll, -8 + roll * .8 + (hurry ? Math.sin(t * 60) * .6 : 0)); g.rotate(roll * 1.24 + rock); g.scale(.92, .92 + (rise && vy < 0 ? clamp(-vy / 1400, 0, .16) : 0));
    const lk = (s, i) => { const q = Math.sin(t * (hurry ? 46 : 21) + i * 2.1 + s); if (belly) limb(g, AL[1], 1.7, -3.6 + i * .4, -2 + i * 3.2, -8.6, -3.4 + i * 3.6 + q, -11.4 - Math.max(0, q) * 1.6, -3 + i * 4 + q * 2.8 + s); else limb(g, AL[2], 1.6, s * 4, -2 + i * 2.6, s * 9.4, -5 + i * 3, s * 10.4, -1 + i * 3.6 + q * 1.2); };
    if (!belly) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) lk(s, i); jaws(g, -10.4, op); put(g, S, -11, -14); if (belly) { for (let i = 0; i < 3; i++) lk(.8, i); }
    const a = roll * 1.24, lx = foeLX, ly = foeLY; foeLX = lx * Math.cos(a) + ly * Math.sin(a); foeLY = ly * Math.cos(a) - lx * Math.sin(a); if (belly && !foeKO && !hurry) for (const s of [-1, 1]) { const X = s * 2.6 + (s > 0 ? .2 : 0); dot(g, X, -8, 2.3, ED); dot(g, X, -8, 1.8, '#ffffff'); g.beginPath(); for (let i = 0; i < 9; i++) { const q = i * .9 + t * 8 * s, r = i * .19; g.lineTo(X + Math.cos(q) * r, -8 + Math.sin(q) * r); } objS(g, ED, .7); } else { foeEye(g, -2.6, -8, 2.2, 1, ED, rise ? '#ffd23a' : 0); foeEye(g, 2.6, -8, 2.2, 1, ED, rise ? '#ffd23a' : 0); if (rise) { foeBrow(g, -2.8, -10.2, 2, .9, ED, 1.5); foeBrow(g, 2.8, -10.2, 2, -.9, ED, 1.5); } } g.restore();
    if (st === 4 && !foeKO && !air && !hurry) dizzy(g, 7, -19, 7, t);
  }, 0, '#a04048');

  // ---------------------------------------------------------------- DJINN
  const lampS = up => spr('dnLamp' + up, 38, 26, g => {     // stands on 0,0; spout towards +x
    g.translate(18, 23); g.lineJoin = g.lineCap = 'round'; const br = objG(g, -8, -12, 7, 0, '#ffe2a0', '#cf8a3c', '#a55f30', '#6a3424');
    if (up) {                                              // a censer: wide mouth, no spout, a ring on each side
      for (const s of [-1, 1]) { objC(g, s * 9.6, -6.6, 2.5); objS(g, ED, 3.2); objS(g, BR[1], 1.5); } g.beginPath(); g.moveTo(-4.6, 0); g.lineTo(-3, -2.6); g.lineTo(3, -2.6); g.lineTo(4.6, 0); g.closePath(); objInk(g, BR[2], ED); g.beginPath(); g.moveTo(-9, -10.4); g.bezierCurveTo(-10, -3.4, -5.6, -1.6, 0, -1.6); g.bezierCurveTo(5.6, -1.6, 10, -3.4, 9, -10.4); g.closePath(); objInk(g, br, ED);
      for (let i = -2; i < 3; i++) { objE(g, i * 3.1, -5.6 + Math.abs(i) * .4, .9, 1.5); objF(g, '#2f8f94'); } objE(g, 0, -10.6, 9.4, 2.4); objInk(g, BR[0], ED, 1.9); objE(g, 0, -10.6, 7.2, 1.5); objF(g, '#2c1024'); objE(g, -5, -6.6, 1.1, 2.4, .3); objF(g, 'rgba(255,255,255,.6)'); return;
    }
    g.beginPath(); g.arc(-10, -6.6, 3.1, .5, 5.4); objS(g, ED, 3.8); objS(g, BR[1], 1.9); g.beginPath(); g.moveTo(-4.6, 0); g.lineTo(-2.8, -2.4); g.lineTo(2, -2.4); g.lineTo(3.8, 0); g.closePath(); objInk(g, BR[2], ED);
    g.beginPath(); g.moveTo(-8.6, -8.4); g.quadraticCurveTo(-1, -11.4, 5, -8.6); g.quadraticCurveTo(9.4, -8, 11, -12.4); g.lineTo(15.4, -10.8); g.quadraticCurveTo(12.6, -3, 5.4, -2.6); g.quadraticCurveTo(-1, -.6, -6.4, -3); g.quadraticCurveTo(-9.4, -5, -8.6, -8.4); g.closePath(); objInk(g, br, ED); objE(g, 13.2, -11.6, 2.5, 1.2, .35); objInk(g, '#2c1024', ED, 1.2);
    g.save(); g.beginPath(); g.moveTo(-8.8, -6.8); g.quadraticCurveTo(-1, -4.4, 7, -6.6); g.lineTo(6.4, -4.4); g.quadraticCurveTo(-1, -2.4, -8.4, -4.8); g.closePath(); objF(g, '#2f9a98'); for (let i = 0; i < 4; i++) dot(g, -6 + i * 3.4, -5 + Math.abs(i - 1.5) * -.3 + .5, .7, '#ffe9b8'); g.restore(); objE(g, -4.6, -8.2, 2.9, .9, -.1); objF(g, 'rgba(255,255,255,.75)');
  });
  const lidS = () => spr('dnLid', 16, 12, g => { g.translate(8, 10); g.beginPath(); g.moveTo(-5.4, 0); g.quadraticCurveTo(-4.4, -4.4, 0, -4.8); g.quadraticCurveTo(4.4, -4.4, 5.4, 0); g.quadraticCurveTo(0, 1.4, -5.4, 0); objInk(g, objG(g, -4, -4, 4, 0, BR[0], BR[1], BR[2]), ED, 2); objC(g, 0, -6, 1.7); objInk(g, '#ff5c7a', ED, 1.6); dot(g, -.5, -6.5, .6, '#ffffff'); });
  const spiritS = () => spr('dnSpirit', 30, 28, g => {      // a puff of breath with a crest of curls. centre 0,0
    g.translate(15, 15); objPuff(g, [-7, -5.6, 3.6, -3.4, -8.6, 3.6, .8, -9, 3.2, -8.6, -1, 3.2, 0, 0, 7.8, -7, 3, 3], MT[0], MT[1], MT[2], ED); objC(g, .4, .2, 7.1); objF(g, objRG(g, 1, -3, 11, '#ffffff', MT[0], MT[1], MT[2])); g.lineCap = 'round'; for (const [x, y, r, a] of [[-6.4, -6, 2, 2.4], [-2.8, -9, 2, 3], [-8, -.4, 1.7, 1.6]]) { g.beginPath(); g.arc(x, y, r, a, a + 4.2); objS(g, 'rgba(45,130,140,.75)', 1); }
    objP(g, 2.4, -7.2, 4, -5.4, 2.4, -3.6, .8, -5.4); objInk(g, '#ff5c7a', ED, 1); dot(g, 2, -5.8, .5, '#ffffff'); objC(g, -6.6, 5.4, 1.6); objS(g, ED, 2.4); objS(g, '#ffd05a', 1.1);
  });
  const galeS = () => spr('dnGale', 60, 30, g => { const p = (z, a) => { g.beginPath(); g.moveTo(0, 15); g.bezierCurveTo(8, 15 - 15 * z, 24, 15 - 15 * z, 60, 15 - 14 * z); g.lineTo(60, 15 + 14 * z); g.bezierCurveTo(24, 15 + 15 * z, 8, 15 + 15 * z, 0, 15); g.fillStyle = objG(g, 0, 0, 60, 0, `rgba(240,255,248,${a})`, `rgba(226,255,246,${a * .8})`, 'rgba(226,255,246,0)'); g.fill(); }; p(1, .2); p(.66, .16); p(.34, .16); }, .5);
  // moving air in a box: from x 0..L, across -H/2..H/2, always blowing towards +x
  function gale(g, t, L, H, k, id) {
    if (k <= .02 || L < 4) return; g.lineCap = 'round'; const A = g.globalAlpha; g.globalAlpha = A * k; g.drawImage(galeS().cv, 2, -H / 2, L, H); g.globalAlpha = A;
    const n = V.fx > 1 ? 11 : 7; for (let i = 0; i < n; i++) {
      const h = hash2(i, 41 + id), sp = 210 + h * 120, q = fr(t * sp / (L + 30) + h * 7), X = q * (L + 14), v = ((i + .5) / n - .5) * H * .94, fan = x => v * ez((x + 6) / 46) + Math.sin(x * .07 + i * 2 + t * 5) * 1.6, l = 15 + h * 17, x0 = Math.max(6, X - l), x1 = Math.min(L, X); if (x1 < x0 + 2) continue; const a = Math.min(1, q * 6, (1 - q) * 4) * k; g.beginPath(); g.moveTo(x0, fan(x0)); g.quadraticCurveTo((x0 + x1) / 2, fan((x0 + x1) / 2), x1, fan(x1));
      if (i % 4 === 1 && x1 > L * .45) { const y1 = fan(x1), s = v < 0 ? -1 : 1; g.quadraticCurveTo(x1 + 6, y1, x1 + 5, y1 + s * 4); g.quadraticCurveTo(x1 + 2.4, y1 + s * 6, x1 + 1.6, y1 + s * 2.8); } g.globalAlpha = A * a * .5; objS(g, '#3a6f80', 2.8 - h); g.globalAlpha = A * a; objS(g, i % 3 ? '#ffffff' : '#c4fff0', 1.7 - h * .7);
    }
    for (let i = 0; i < 9; i++) { const h = hash2(i, 77), q = fr(t * (1.5 + h) + h * 3), X = 8 + q * (L - 8); g.globalAlpha = A * k * Math.min(1, (1 - q) * 3); dot(g, X, (h - .5) * H * .9 * ez(X / 40) + Math.sin(q * 9 + i) * 2, .9 + h * .6, i % 3 ? SD[1] : '#ff9ab4'); } g.globalAlpha = A;
  }
  reg('djinn', (g, e, t, id, wx, W) => {
    const st = foeKO ? 0 : e.st | 0, tm = e.tm || 0, up = e.up ? 1 : 0, on = e.on || 1.5, k1 = st === 1 ? clamp(tm / .65, 0, 1) : 0, blow = st === 2 ? Math.min(1, tm * 5, Math.max(0, (on - tm) * 6)) : 0, since = objSince(W, e, st);
    if (st === 2 && !(e.fz > 0)) { g.save(); if (up) { g.translate(0, -14); g.rotate(-Math.PI / 2); gale(g, t, (e.len || 90) - 2, 36, blow, id); } else { g.translate(0, -27); gale(g, t, e.len || 90, 54, blow, id); } g.restore(); }
    const rat = st === 1 ? Math.sin(t * 60) * k1 * .5 : st === 2 ? Math.sin(t * 50) * .3 : fr(t * .37 + id * .3) < .06 ? Math.sin(t * 60) * .7 : 0, sq = st === 2 ? 1 - .06 * blow : 1 + k1 * .05; g.save(); g.translate(rat, 0); objE(g, 0, .4, 11, 1.6); objF(g, 'rgba(40,10,30,.28)');
    // where the spirit is: out 0..1
    const ret = st === 0 && since < .32 && !foeKO ? 1 - since / .32 : 0, out = st === 1 ? ez(k1 * 1.25) : st === 2 ? 1 : ret, sx = up ? 0 : 13.2, sy = up ? -11 : -12, sw = Math.sin(t * 5 + id), lunge = st === 2 ? ez(tm / .14) : 0, back = st === 1 ? k1 : 0;
    const hx = up ? sw * .8 : lerp(sx, 7 - back * 8 + lunge * 9 + sw * .6, out), hy = up ? lerp(sy, -25 + back * 3 - lunge * 3, out) : lerp(sy, -23 - back * 2 + lunge * 1 + sw, out), sc = .2 + .8 * out;
    const body = () => { g.save(); g.scale(2 - sq, sq); put(g, lampS(up), -18, -23); g.restore(); };
    const lid = () => { const l = up ? out > .02 ? 0 : 1 : 1; if (!l) return; const y = (up ? -11.4 : -9.4) - (st === 0 ? Math.max(0, Math.sin(t * 2.1 + id)) * .8 : Math.abs(Math.sin(t * 31)) * (st === 2 ? 2 * blow : k1 * 1.4)); g.save(); g.translate(up ? 0 : -1.4, y); g.rotate(rat * .12); put(g, lidS(), -8 * (up ? 1.5 : 1), -10, up ? 1.5 : 1, 1); g.restore(); };
    if (!up) body();
    if (out > .02) {
      const nx = up ? 0 : -1, bend = up ? 0 : 5 * lunge - 2; g.lineJoin = 'round'; const w1 = 4.6 * out, tail = q => { g.beginPath(); g.moveTo(sx - 2, sy); g.bezierCurveTo(sx + 3 + sw * 2, sy - 5, hx - w1 - 3 + nx, hy + 9 + bend * .2, hx - w1, hy + 2); g.lineTo(hx + w1, hy + 3); g.bezierCurveTo(hx + w1 + 1, hy + 9, sx + 5 + sw * 2, sy - 4, sx + 2, sy); g.closePath(); }; tail(); objInk(g, MT[1], ED, 2); g.beginPath(); g.moveTo(sx, sy - 1); g.bezierCurveTo(sx + 3.4 + sw * 2, sy - 5, hx + 1, hy + 9, hx + 1.4, hy + 5); g.lineCap = 'round'; objS(g, MT[0], 1.6 * out);
      const swell = st === 1 ? k1 : st === 2 ? .75 + Math.sin(t * 28) * .1 : .2, puck = st === 2 ? blow : 0; g.save(); g.translate(hx, hy); g.rotate(up ? -1.35 * lunge - .5 * back : -.34 * back + .16 * lunge); g.scale(sc * (1 + swell * .12), sc * (1 + swell * .06)); put(g, spiritS(), -15, -15);
      for (const s of [1, 0]) { const c = s ? 5.6 : -2, r = (s ? 1.1 : 1.6) + swell * (s ? 1.5 : 2.6); objE(g, c, 2.9, r, r * .92); if (swell > .3 && s) { objS(g, ED, 1.8); } objF(g, s ? '#ffc0cc' : '#ffaebf'); g.globalAlpha *= .8; objE(g, c - r * .25, 2.9 - r * .4, r * .4, r * .25); objF(g, '#ffffff'); g.globalAlpha /= .8; if (swell > .4) { g.beginPath(); g.arc(c, 2.9, r, .5, 2.4); objS(g, 'rgba(120,40,90,.45)', .8); } }
      const ey = st === 2 ? .34 : st === 1 ? Math.max(.5, 1 - k1 * .4) : 1; foeEye(g, 5.4, -1.8, 1.8, ey, ED); foeEye(g, .6, -1.9, 2.2, ey, ED); foeBrow(g, 5.8, -4.4 - back, 1.9, st === 2 ? -.8 : -.2 + back * .4, '#2f7f8a', 1.7); foeBrow(g, .2, -4.8 - back, 2.3, st === 2 ? .9 : .2 - back * .4, '#2f7f8a', 1.7);
      if (puck > .1) { objE(g, 5.4, 3.6, 1.9 * puck + .3, 2.2 * puck + .2); objInk(g, '#5a1a3c', ED, 1.1); } else { g.beginPath(); g.moveTo(1.9, 4); g.quadraticCurveTo(2.7, 3.1, 3.5, 4); objS(g, ED, 1.2); } g.restore();
      if (st === 1) for (let i = 0; i < 6; i++) { const q = 1 - fr(t * 2 + i / 6), a = (up ? -1.57 : 0) + (hash2(i, 9) - .5) * 2.4, r = 7 + q * 22; g.globalAlpha = (1 - q) * k1 * 1.2 > 1 ? 1 : (1 - q) * k1; g.lineCap = 'round'; objL(g, hx + 4 + Math.cos(a) * r, hy + 3 + Math.sin(a) * r, hx + 4 + Math.cos(a) * (r + 5), hy + 3 + Math.sin(a) * (r + 5), '#ffffff', 1.3); } g.globalAlpha = 1;
    } else {                                               // asleep: a thread of smoke
      g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const q = fr(t * .34 + i / 7), X = sx + Math.sin(q * 8 + t * 1.4) * (1 + q * 3.4), Y = sy - 1 - q * 17; g.globalAlpha = Math.sin(q * Math.PI) * .8; dot(g, X, Y, .8 + q * 1.9, i & 1 ? MT[0] : MT[1]); } g.globalAlpha = 1; if (foeKO) { foeEye(g, -4.6, -6, 2, 1, '#fff6d8'); foeEye(g, 1.6, -6, 2, 1, '#fff6d8'); }
    }
    if (up) { g.save(); g.beginPath(); g.rect(-20, -9.9, 40, 20); if (out > .02) g.clip(); else { g.beginPath(); g.rect(-20, -30, 40, 40); g.clip(); } body(); g.restore(); if (out > .02) { objE(g, 0, -10.6, 9.4, 2.4); objS(g, ED, 1.4); g.beginPath(); g.ellipse(0, -10.6, 8.6, 2, 0, 0, Math.PI); objS(g, BR[0], 1.5); } } lid(); g.restore();
  }, 0, '#4a8a90');

  // ---------------------------------------------------------------- WRAPLING
  // ribbon of linen through points of f(u), u 0..1: outline, cloth, a stitched edge
  function ribbon(g, n, f, w, a = 1) { g.lineCap = g.lineJoin = 'round'; const p = () => { g.beginPath(); for (let i = 0; i <= n; i++) { const q = f(i / n); g.lineTo(q[0], q[1]); } }; g.globalAlpha *= a; p(); objS(g, ED, w + 1.9); objS(g, LN[1], w); objS(g, LN[0], w * .42); g.globalAlpha /= a; }
  const RB = [0, 0], rb = (x, y) => { RB[0] = x; RB[1] = y; return RB; };
  const bodyP = g => { g.beginPath(); g.moveTo(-5.6, -.6); g.bezierCurveTo(-7.6, -5, -7, -14.6, 0, -14.8); g.bezierCurveTo(7, -14.6, 7.6, -5, 5.6, -.6); g.quadraticCurveTo(0, 1.2, -5.6, -.6); g.closePath(); };
  const wrapS = l => spr('dnWrap' + l, 24, 24, g => {       // l layers of linen left, 1..3
    g.translate(12, 21); g.lineCap = 'round'; const z = [.8, .86, .96, 1.08][l]; g.scale(z, .94 + l * .02); bodyP(g); objInk(g, objRG(g, -2, -9, 15, SK[0], SK[1], SK[2]), ED, 2.4); g.save(); bodyP(g); g.clip();
    const band = (y, h, a) => { g.save(); g.translate(0, y); g.rotate(a); objR(g, -10, -h / 2, 20, h, 1); objF(g, objG(g, -7, 0, 7, 0, LN[0], LN[1], LN[1], LN[2])); objL(g, -10, h / 2, 10, h / 2, 'rgba(120,74,56,.75)', .9); objL(g, -9, -h / 2 + .6, 6, -h / 2 + .6, 'rgba(255,255,255,.75)', .6); g.restore(); };
    const B = l === 3 ? [[-.8, 3.4, .1], [-3.6, 3.2, -.14], [-6.4, 3.2, .1], [-12.4, 3.6, .12], [-14.4, 3, -.16]] : l === 2 ? [[-1, 3.2, .16], [-6.2, 3.2, -.12], [-12.8, 3.8, .16]] : [[-1.4, 3.4, -.1], [-13.2, 3, .2]]; for (const b of B) band(...b);
    objE(g, 1.4, -9.4, 6.4, 2.7, -.04); objF(g, '#2e1230'); g.restore(); if (l < 3) { objE(g, -3.6, -4 - (l < 2 ? 1 : 0), .9, 1.6, .3); objF(g, 'rgba(255,255,255,.5)'); }
  });
  const earS = w => spr('dnEar' + w, 10, 16, g => { g.translate(5, 14.6); g.beginPath(); g.moveTo(-1.6, 0); g.bezierCurveTo(-4.6, -5, -2.8, -11.4, .4, -12.2); g.bezierCurveTo(3.4, -10, 3.4, -4, 1.6, 0); g.closePath(); objInk(g, w ? objG(g, -3, 0, 3, 0, LN[0], LN[1], LN[2]) : objG(g, 0, -12, 0, 0, SK[0], SK[1]), ED, 1.9); if (w) { g.save(); g.clip(); for (let i = 0; i < 4; i++) objL(g, -4, -2 - i * 3, 4, -3.6 - i * 3, 'rgba(120,74,56,.7)', .8); g.restore(); } else { g.beginPath(); g.moveTo(-.2, -2); g.bezierCurveTo(-2.4, -5, -1.4, -9, .4, -10); g.bezierCurveTo(2, -8, 1.8, -4, -.2, -2); objF(g, '#ff9fb8'); } });
  const bareS = () => spr('dnBare', 22, 24, g => {          // nothing left but the spotted shorts
    g.translate(11, 21); g.beginPath(); g.moveTo(-3.4, -1); g.bezierCurveTo(-4.8, -3.6, -3.2, -6, -4.6, -9); g.bezierCurveTo(-6.6, -14.6, 5.6, -16, 6, -10); g.bezierCurveTo(6, -7, 3, -6.4, 3.8, -1); g.closePath(); objInk(g, objRG(g, 0, -11, 13, SK[0], SK[1], SK[2]), ED, 2.2); g.save(); g.clip(); objR(g, -6, -4.6, 12, 6, 0); objF(g, '#fff6ea'); objL(g, -6, -4.4, 6, -4.4, '#ff5c7a', 1.1); for (const [x, y] of [[-2.6, -2.7], [.2, -1.6], [2.8, -2.9], [-1, -.2]]) dot(g, x, y, .75, '#ff5c7a'); g.restore();
  });
  reg('wrapling', (g, e, t, id, wx) => {
    const st = foeKO ? 0 : e.st | 0, tm = Math.max(0, e.tm || 0), n = e.n || 0, left = e.left === undefined ? 3 : e.left, l = st === 3 || left <= 0 && st !== 2 ? 0 : !n || left > n ? 3 : clamp(Math.ceil(Math.max(left, 1) / n * 3), 1, 3), o = foeBlink(t, id), mv = Math.abs((e.x || 0) - (e.px === undefined ? e.x || 0 : e.px)) > .02 || foeKO, a = wx / (st === 3 ? 18 : 9) * TAU;
    const foot = (x, i, r) => { const s = a + i * Math.PI, m = mv ? 1 : 0; foeFoot(g, x + Math.sin(s) * 2.4 * m, -Math.max(0, Math.cos(s)) * r * m, 2, l > 2 ? LN[1] : SK[1], ED); };
    if (st === 3) {
      const shock = tm < .6, run = !shock && mv, sh = !shock && !run ? Math.sin(t * 46) * .5 : 0, sq = shock ? 1 + Math.sin(Math.min(1, tm * 6) * Math.PI) * .16 : run ? 1.04 : .84, ea = shock ? -.1 : run ? -.9 : 1.1, b = run ? Math.abs(Math.sin(a)) * 1.8 : 0; g.lineCap = 'round';
      const tx = -9 - (run ? 3 : 0), ty = shock ? -13 : run ? -8 + Math.sin(t * 20) * 2 : -1; g.beginPath(); g.moveTo(-3, -2.4 - b); g.quadraticCurveTo(-8, -1 - b, tx, ty); objS(g, ED, 2.8); objS(g, SK[1], 1.2); objE(g, tx - .6, ty - 1.4, 1.5, 2.4, run ? -1.2 : -.3); objInk(g, SK[0], ED, 1.6); foot(-2.4, 1, 3); foot(2.6, 0, 3); g.save(); g.translate(sh, -b); g.scale(2 - sq, sq); if (run) g.rotate(.1);
      for (const s of [0, 1]) { g.save(); g.translate(-2.2 + s * 4.4, -13.4); g.rotate((s ? .3 : -.42) + ea * (s ? .7 : -.7) * (run ? -1 : 1) * (run && s ? -1 : 1)); put(g, earS(0), -5, -14.6); g.restore(); } put(g, bareS(), -11, -21);
      if (shock) { foeLX = .5; foeLY = 1; } const ey = !shock && !run ? .1 : 1; foeEye(g, 4, -10.4, 2, ey, ED); foeEye(g, -.6, -10.4, 2.4, ey, ED); if (ey > .5) { foeBrow(g, 4.4, -13.2, 1.7, .6, ED, 1.1); foeBrow(g, -1, -13.6, 2, -.6, ED, 1.1); }
      const p = .7 + .3 * Math.sin(t * 6); g.globalAlpha = p; objE(g, -2.8, -7.8, 1.8, 1); objF(g, '#ff4a7a'); objE(g, 5.2, -7.8, 1.4, .9); objF(g, '#ff4a7a'); g.globalAlpha = 1; if (shock) { objE(g, 1.8, -7, 1, 1.4); objF(g, '#4a1030'); } else { g.beginPath(); g.moveTo(.4, -7); for (let i = 1; i < 5; i++) g.lineTo(.4 + i * .8, -7 + (i & 1 ? .7 : -.4)); objS(g, ED, .9); }
      if (run) { const q = Math.sin(t * 30); limb(g, SK[1], 1.3, -3, -6.4, -6, -9, -7.4, -13 + q); limb(g, SK[1], 1.3, 3.4, -6.4, 6.6, -9, 8, -13 - q); } else { limb(g, SK[1], 1.3, -3.4, -6.4, -4.6, -3, .2, -3.4); limb(g, SK[1], 1.3, 3.6, -6.4, 5.4, -3.4, 1.4, -2.8); } g.restore();
      if (shock) { for (const u of [-.7, 0, .7]) { const A = -1.57 + u, R = 19 + Math.min(1, tm * 8) * 3; objL(g, Math.cos(A) * R, -7 + Math.sin(A) * R, Math.cos(A) * (R + 3), -7 + Math.sin(A) * (R + 3), '#fff6c8', 1.3); } } else for (let i = 0; i < 2; i++) { const q = fr(t * 1.8 + i * .5); g.globalAlpha = 1 - q; dot(g, -4 - q * (run ? 14 : 4) * (i ? 1 : -.6), -13 - q * 5 + q * q * 14, 1.2, '#d8f6ff'); } g.globalAlpha = 1; return;
    }
    const tw = st === 1 ? Math.min(1, tm / .2) : 0, th = st === 2 ? 1 - ez((tm - .1) / .25) : 0, b = mv && st === 0 ? Math.abs(Math.sin(a)) * 1.1 : 0, ro = st === 0 ? Math.sin(a) * .07 : st === 1 ? -.1 - Math.sin(t * 24) * .05 : .3 * th, top = [12.4, 13, 14.6, 16.4][l];
    foot(-3, 1, 2); foot(3, 0, 2);
    ribbon(g, 7, u => rb(-5 - u * (6 + l * 2.6), -4.6 - b + Math.sin(u * 5 - t * 7 + id) * (1 + u * 2.6) + u * 2.4), 2);         // the loose end behind
    g.save(); g.translate(0, -b); g.rotate(ro);
    for (const s of [0, 1]) { const w = l === 3 || l === 2 && s ? 1 : l === 2 ? 1 : l === 1 && s ? 0 : 1; g.save(); g.translate(-3 + s * 5, -top + 2.8); g.rotate((s ? .34 : -.5) + Math.sin(t * 3 + s + id) * .06 - ro + (st === 1 ? Math.sin(t * 24 + s) * .1 : 0)); put(g, earS(w), -4.2, -12.2, .84); g.restore(); }
    put(g, wrapS(l), -12, -21); const z = [.8, .86, .96, 1.08][l], ey = -9.4 * (.94 + l * .02), op = st === 1 ? .62 : st === 2 ? 1 : o; foeEye(g, 4 * z, ey, 1.9, op, foeKO ? '#ffe9b8' : '#1c0a20'); foeEye(g, -.6 * z, ey, 2.2, op, foeKO ? '#ffe9b8' : '#1c0a20'); if (st === 1) { foeBrow(g, 4.2 * z, ey - 2.2, 1.9, -.7, LN[0], 1.5); foeBrow(g, -.8 * z, ey - 2.4, 2.2, .8, LN[0], 1.5); }
    const hx = st === 1 ? 3 : st === 2 ? 4 + th * 7 : 4.8, hy = st === 1 ? -18 : st === 2 ? -7 - th * 2 : -4.6; limb(g, LN[1], 1.8, 3.6 * z, -6, st === 1 ? 8 : 6.4, st === 1 ? -11 : -4, hx, hy); if (st !== 1) limb(g, LN[1], 1.8, -4.4 * z, -6, -7, -4.4, -4.6 - th * 3, -3 - th * 4);
    if (st === 1) { const R = 5 + tw * 6.5, A = t * 17; ribbon(g, 14, u => { const q = A - u * (4.6 * tw + .4); return rb(hx - 1 + Math.cos(q) * R * (1 - u * .1), hy - 4 + Math.sin(q) * R * .34 - u * 1.4); }, 2.2); const X = hx - 1 + Math.cos(A) * R, Y = hy - 4 + Math.sin(A) * R * .34; objC(g, X, Y, 2.1); objInk(g, LN[0], ED, 1.6); g.globalAlpha = .5; g.beginPath(); g.ellipse(hx - 1, hy - 4, R + 3, (R + 3) * .36, 0, A - 1.2, A - .1); objS(g, '#ffffff', 1); g.globalAlpha = 1; }
    g.restore();
  }, 1, '#7a6a5a');
  // the thrown wrap; once it has caught Cinder it is painted over the fox (see below)
  let snare = null, snareT = -1;
  DRAW.dunewrap = (g, e, W, x, y, t) => {
    if (e.st) { snare = e; snareT = V.t; return; } const d = (e.vx || 1) < 0 ? -1 : 1; g.translate(x + 6, y + 4); g.scale(d, 1); g.rotate(clamp((e.vy || 0) / 300, -.6, .6)); if (V.fx > 1) objHalo(g, 0, 0, 13, '#fff0c8', .4); ribbon(g, 12, u => rb(4 - u * 25, Math.sin(u * 9 + t * 30) * (.6 + u * 3.4)), 3.2); ribbon(g, 8, u => rb(3 - u * 15, 2 - Math.sin(u * 8 + t * 26) * (.5 + u * 3)), 1.8); objC(g, 4.6, 0, 3); objInk(g, LN[0], ED, 1.8); objL(g, 3.4, -1.6, 5.8, 1.4, LN[2], .9); objL(g, 5.8, -1.4, 3.6, 1.6, LN[2], .9);
  };
  const heroDraw = Hero.draw; Hero.draw = function (g, W, x, y, dt) {
    heroDraw.call(this, g, W, x, y, dt); if (!snare || snareT !== V.t) return; const e = snare; snare = null; const t = W.t, k = clamp((e.tm || 0) / 1.5, 0, 1), f = W.P.grav < 0 ? -1 : 1, new_ = Math.max(0, 1 - (e.tm || 0) * 6); objTK(W); g.save(); g.translate(x + 5, y + (f > 0 ? 15 : 0)); g.scale((W.P.face < 0 ? -1 : 1) * (1 + new_ * .5), f * (1 + new_ * .2)); if (k > .75) g.globalAlpha = .55 + .45 * Math.sin(t * 40);
    for (let i = 0; i < 3; i++) { const Y = -3.4 - i * 3.6 + k * (2.6 - i * .4), w = 6.4 + (i === 1 ? .8 : 0) + k * 2.2, a = (i & 1 ? -1 : 1) * (.22 + k * .22) + Math.sin(t * 9 + i) * .05 * k; ribbon(g, 6, u => { const q = u * 2 - 1; return rb(q * w * Math.cos(a), Y + q * w * Math.sin(a) + (1 - q * q) * (1.7 + k * 1.6)); }, 2.7); }
    ribbon(g, 7, u => rb(-6 - u * (6 + k * 6), -4 + k * 2 + Math.sin(u * 5 - t * 12) * (1 + u * 3)), 2.1); g.restore();
  };
}
