// ============================================================================
// sim/deep3.js : inhabitants of the Eye of the Storm (world 3, Depths)
//   stormkite  a tethered kite that charges up and drops a bolt straight down; cut its string at the peg
//   bossRoc2   ROCSTORM, THE EYEWALL — see the header further down, and docs/land_storm.md
// ============================================================================
// ---------------------------------------------------------------- STORMKITE
// opts  per 3.2 (s per cycle) · ph 0 (s) · warn .75 (flicker, ≥.5) · sw .6 (sway, tiles) · lean -2 (peg, tiles beside the kite) · aim 0 (1: only charges when Cinder is within rng 4 tiles) · up 0 (1: hangs from a ceiling peg, bolt goes up)
// st    0 dull cloth, sways · 1 flicker (column marked) · 2 bolt, KITE_ON s · 3 spent, limp, KITE_OFF s      e.tm = seconds in this state
const KITE_ON = .2, KITE_OFF = .55;
function kiteRig(W, e) {                             // where the peg stands, and how far the bolt reaches
  const s = e.up ? -1 : 1, r0 = Math.floor((e.by + 8) / T), cb = Math.floor((e.bx + 8) / T), seek = (c, one) => { let r = r0 + s; while (r >= 0 && r < W.h && !sol(W, c, r) && !(one && s > 0 && oneway(W, c, r))) r += s; return r; };
  let cp = Math.floor((e.bx + 8 + e.lean * T) / T); if (sol(W, cp, r0) || !freeAt(W, Math.min(cp, cb) * T, e.by + 2, (Math.abs(cp - cb) + 1) * T, 12)) cp = cb;
  const rp = seek(cp, 1), rb = seek(cb, 0); e.gx = cp === cb ? e.bx + 8 : cp * T + 8; e.gy = s > 0 ? rp * T : (rp + 1) * T; e.ey = s > 0 ? rb * T : (rb + 1) * T; e.loose = 0;
  if (rp < 0 || rp >= W.h) { e.loose = 1; e.gx = e.bx + 8 + sgn(e.lean) * 10; e.gy = e.by + 8 + s * 3 * T; }                                // nothing to tie it to: the string just hangs
}
// does the segment cross box b?
function stormSeg(x0, y0, x1, y1, b, m = 0) {
  let a = 0, z = 1; const dx = x1 - x0, dy = y1 - y0;
  for (const [p, q] of [[-dx, x0 - b.x + m], [dx, b.x + b.w + m - x0], [-dy, y0 - b.y + m], [dy, b.y + b.h + m - y0]]) { if (!p) { if (q < 0) return 0; } else { const r = q / p; if (p < 0) { if (r > z) return 0; if (r > a) a = r; } else { if (r < a) return 0; if (r < z) z = r; } } }
  return a <= z ? 1 : 0;
}
function kiteCut(W, e, how, x, y) { emit(W, 'puff', x, y, { rope: 1 }); killFoe(W, e, how); }
EN.stormkite = {
  kind: 'foe', w: 16, h: 16, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200, dyn: 1,
  make(e) { e.bx = e.x; e.by = e.y; e.per = Math.max(2, e.per || 3.2); e.ph = e.ph || 0; e.warn = Math.max(.5, e.warn || .75); if (e.sw === undefined) e.sw = .6; if (e.lean === undefined) e.lean = -2; e.rng = e.rng || 4; },
  upd(W, e, P) {
    if (e.gy === undefined) { if (e.by === undefined) EN.stormkite.make(e); kiteRig(W, e); }
    const s = e.up ? -1 : 1, idle = Math.max(.6, e.per - e.warn - KITE_ON - KITE_OFF), o = e.st, near = Math.abs(P.x - e.x) < 16 * T;
    if (e.aim) {                                     // waits for somebody to walk underneath
      e.tm += DT; const dy = (P.y - e.y) * s;
      if (o === 0) { if (e.tm > idle && P.st === 'play' && Math.abs(P.x + 5 - e.bx - 8) < e.rng * T && dy > 0 && dy < 12 * T) { e.st = 1; e.tm = 0; } } else if (e.tm > (o === 1 ? e.warn : o === 2 ? KITE_ON : KITE_OFF)) { e.st = (o + 1) & 3; e.tm = 0; }
    } else {
      let k = (foeT(W, e) + e.ph) % e.per; e.st = 0; if (k >= idle) { k -= idle; e.st = 1; if (k >= e.warn) { k -= e.warn; e.st = 2; if (k >= KITE_ON) { k -= KITE_ON; e.st = 3; } } } e.tm = k;
    }
    const n = e.aim ? 1 : Math.max(1, Math.round(idle / 1.9)), w = e.aim ? e.tm / 1.9 : e.tm / idle * n;                                     // the sway always ends where the bolt will fall
    e.x = toward(e.x, e.bx + (e.st === 0 ? Math.sin(w * TAU) * e.sw * T : 0), 80 * DT); e.y = e.by + (e.st === 0 ? Math.sin(w * TAU * 2) * 2 : e.st === 3 ? s * 4 * Math.sin(Math.min(1, e.tm / KITE_OFF) * Math.PI) : 0); e.dir = e.x < e.gx ? -1 : 1;
    if (e.st !== o && near) { if (e.st === 1) emit(W, 'crackle', e.x + 8, e.y + 8, { zap: 1 }); else if (e.st === 2) { emit(W, 'laser', e.bx + 8, e.ey, { st: 2, bolt: 1 }); emit(W, 'thud', e.bx + 8, e.ey); } }
    if (e.st === 2) {
      const a = Math.min(e.y + 8, e.ey), b = Math.max(e.y + 8, e.ey), col = { x: e.bx + 2, y: a, w: 12, h: b - a }; if (boxHit(P, col, 0)) hurt(W, 'bolt', e.bx + 8);
      if (o !== 2) for (const q of W.ents) if (q.t === 'brazier' && q.aw && !q.st && boxHit(q, col)) lightUp(W, q);                       // the storm lights what it strikes
    }
    // the string: a dash, a roll or overdrive cuts it, and so do a plasma shot and a kicked shell
    const x0 = e.x + 8, y0 = e.y + (e.up ? 3 : 13); if (Math.abs(P.x - e.gx) > 22 * T) return;
    if (P.st === 'play' && (P.dashT > 0 || P.over > 0 || P.roll > 0) && stormSeg(x0, y0, e.gx, e.gy, P, 1)) { if (P.dashT > 0) P.dashN = dashMax(W); return kiteCut(W, e, P.dashT > 0 ? 'dash' : 'over', P.x + 5, P.y + 8); }
    for (const q of W.ents) if (q.aw && !q.dead && (q.t === 'shot' && q.k === 'plasma' || q.t === 'roller' && q.st === 2) && stormSeg(x0, y0, e.gx, e.gy, q, 1)) return kiteCut(W, e, q.t === 'shot' ? 'plasma' : 'shell', q.x + 4, q.y + 4);
  },
  contact(W, e, how, P) {                            // harmless cloth until it glows
    if (how === 'over' || how === 'dash' || how === 'pound') return 0; const live = e.st === 2 || e.st === 1 && e.tm > .4;
    if (how === 'stomp') { if (e.st !== 1 && e.st !== 2) return 0; bounceOff(W, P, e.y); emit(W, 'clank', P.x + 5, e.y); return 1; }               // a charged kite throws you off, unhurt
    if (live) hurt(W, 'bolt', e.x + 8); return 1;
  },
};

// ============================================================================
// ROCSTORM, THE EYEWALL — awakened guardian of 3-8, fought in the eye of a hurricane
// She is storm-clad now: a stomp on her crackling back only bounces you, always. She never comes down by herself.
// What brings her down is her own weather: while she gathers the storm over the gap, the balloons beneath her soak up her
// charge (roc2Static). Pop a crackling balloon WHILE SHE IS ABOVE IT and the bolt runs up into her: she drops, limp, over the
// brink of the nearer ledge, and two quick stomps count. While she gathers, lightning keeps combing the ledge you hide on: the way out is up.
// A wind clock runs through the whole fight: calm, 1.0 s of warning streaks, 2.4 s of gust, then the other way round.
// States 0 glide · 1 slips into the eyewall · 2 eyes glow in the wall at lane height (tell) · 3 rides across (e.lane 0 low: jump · 1 high: stay down, feathers fall)
//        4 draws her wings (tell) · 5 gust with debris in 3 lanes · 6 takes station over the balloons (tell) · 7 gathers the storm · 8 struck, tumbling · 9 limp = open · 10 recharges and climbs
// hp 8 → phases: 1 = passes, one charged balloon, she holds still · 2 = + debris gust, double pass, two balloons, she sways · 3 = the eyewall closes in 3 tiles from both sides (it only shoves), three balloons
// ============================================================================
ARENAS.bossRoc2 = [`
#..............................#
#..............................#
#..............................#
#..............R...............#
|..............................|
|..............................|
|..............................|
|..............................|
|..............M...............|
|..............................|
|...........r......r...........|
|..............................|
##########............##########
##########............##########
##########............##########`, { arena: 1, R: ['bossRoc2'], r: ['balloon', { back: 2.6 }], M: ['balloon', { back: 2.6, ox: .5 }] }];
const ROC2_SEQ = ['', 'PCHC', 'GCDC', 'DCGC'], ROC2_GAP = 160, ROC2_LANE = [30, 84];       // Pass low · pass High · Double pass · Gust · Charge. The gap starts 10 tiles from either edge
const roc2Open = e => e.st === 8 || e.st === 9, roc2Calm = ph => 4.8 - ph * .6;
const roc2Shot = (W, e) => { for (const o of W.ents) if (o.t === 'rocBolt' && !o.st) o.dead = 1; };
EN.bossRoc2 = {
  kind: 'boss', name: 'Rocstorm', title: 'The Eyewall', w: 46, h: 28, hp: 8, m: 1,
  upd(W, e, P) {
    const A = arenaOf(W), gy = A.y1 - 3 * T, ph = e.ph || 1, mid = (A.x0 + A.x1) / 2, ps = P.x + 5 > mid ? 1 : -1, cx = e.x + 23; bossPen(W, P);
    const go = (x, y, k, m = 280) => { const nx = e.x + clamp((x - e.x) * k, -m, m) * DT, ny = e.y + clamp((y - e.y) * k, -230, 230) * DT; e.vx = (nx - e.x) / DT; e.vy = (ny - e.y) / DT; e.x = nx; e.y = ny; }, set = s => { e.st = s; e.tm = 0; };
    if (e.k === undefined) { e.k = 0; e.dir = -1; e.side = 1; e.ws = 0; e.wt = 0; e.wd = 1; e.wp = 0; e.cl = 0; e.lane = 0; e.rep = 0; e.y = gy - 136; }
    const B = []; for (const o of W.ents) if (o.t === 'balloon' && o.x > A.x0 && o.x < A.x1) { if (o.rx === undefined) o.rx = o.x; o.x = o.rx + e.wd * e.wp * 14; B.push(o); } B.sort((a, b) => a.rx - b.rx);
    e.wp = toward(e.wp, W.arena === 1 && !e.dying && e.ws === 2 ? 1 : 0, DT * 2.2);
    if (W.arena === 0) { go(mid - 23 + Math.sin(W.t * .8) * 70, gy - 134 + Math.sin(W.t * 1.9) * 5, 3); if (Math.abs(e.vx) > 8) e.dir = sgn(e.vx); }
    if (bossIdle(W, e)) { if (e.dying) { if (e.y < gy - 28) e.y = Math.min(gy - 28, e.y + 60 * DT); e.cl = toward(e.cl, 0, DT); } return; }
    bossMercy(W, e, P, 116, 22); if (ph === 2 && !e.mer2) { e.mer2 = 1; if (P.hp < W.maxHp) spawn(W, 'item', (ps < 0 ? A.x0 + 116 : A.x1 - 116) - 7, gy - 38, { k: 'berry', still: 1 }); }
    if (!e.go) { e.go = 1; e.tm = -1; emit(W, 'screech', cx, e.y); } e.tm += DT;
    // ---- the wind clock: calm → warning → gust → calm, each gust against the last one. It holds its breath in phase 1 while she gathers the storm
    const own = e.st === 5 || e.st === 4; e.wt += DT;
    if (e.ws === 0) { if (e.wt > roc2Calm(ph) && !(ph === 1 && e.st > 5) || own) { e.ws = 1; e.wt = 0; emit(W, 'wallJump', e.wd > 0 ? A.x0 + 20 : A.x1 - 20, gy - 60, { d: e.wd, wind: 1 }); } }
    else if (e.ws === 1) { if (e.wt > 1) { e.ws = 2; e.wt = 0; emit(W, 'jet', mid, gy - 90, { wind: e.wd }); } } else if (e.wt > 2.4) { e.ws = 0; e.wt = 0; e.wd *= -1; }
    if (P.st === 'play' && e.wp > 0) P.wx = e.wd * e.wp * (36 + ph * 6) * (e.st === 5 ? 1.25 : e.st >= 6 ? .6 : 1) * (P.ground ? .65 : 1) * (W.ch.anchor ? .45 : 1);
    // ---- the storm does not let go so easily: a fall into the gap is thrown back up, time and again. Only dropping straight back in (within 1.5 s) costs what a fall costs
    if (P.st === 'play' && W.arena === 1 && !(e.sv > W.t) && P.y > gy + 34 && P.vy > 0) { e.sv = W.t + 1.5; P.vy = -440; P.jumping = 0; P.cut = 0; P.pound = 0; P.dashT = 0; P.dashN = dashMax(W); P.jets = 1; P.vx = ps * 70; e.up = 1; emit(W, 'jet', P.x + 5, P.y + 15, { wind: ps }); emit(W, 'spring', P.x + 5, P.y + 15, { v: 440 }); }
    if (e.up) { if (P.st !== 'play' || P.y < gy - 30 || W.t > e.sv - 1.1) e.up = 0; else { P.vy = Math.min(P.vy, -360); P.dashT = P.pound = 0; P.dashN = dashMax(W); } }          // the updraft carries him clear of the edge first: a hasty dash or pound below the rim no longer throws the rescue away
    // ---- phase 3: the eyewall closes in. It never hurts, it only throws you back into the eye
    e.cl = toward(e.cl, ph === 3 ? 1 : 0, DT * .4); if (e.cl > 0 && P.st === 'play') { const d = 16 + 48 * e.cl, l = A.x0 + d - P.x, r = P.x + 10 - A.x1 + d, k = Math.max(l, r); if (k > 0) { P.wx = (l > r ? 1 : -1) * Math.min(150, 60 + k * 6); if (!P.ground && P.vy > -90 && P.y > A.y0 - 20) P.vy -= 1500 * DT; } }
    const next = () => { const q = ROC2_SEQ[ph], c = q[e.k % q.length]; if (c === 'G' && e.ws === 2) { e.tm = 1; return; } e.k++; e.rep = 0; if (c === 'G') return set(4); if (c === 'C') { e.cs = ps; return set(6); } e.side = e.ws ? -e.wd : -ps; e.lane = c === 'H' ? 1 : 0; e.rep = c === 'D' ? 1 : 0; set(1); };      // she always comes with the wind, or from the far side
    const st = e.st, top = gy - 132;
    if (st === 0) {
      go(mid - 23 + Math.cos(e.tm * 1.3 + (e.side > 0 ? 0 : Math.PI)) * 110, top + Math.sin(e.tm * 2.6) * 7, 3.2); if (Math.abs(e.vx) > 20) e.dir = sgn(e.vx);
      if (P.st !== 'play') e.tm = Math.min(e.tm, .3); if (e.tm > 1.15 - ph * .12) next();
    } else if (st === 1) {                            // folds into the eyewall
      const x = e.side > 0 ? A.x1 - 14 : A.x0 - 32; go(x, gy - ROC2_LANE[e.lane], 5, 330); e.dir = sgn(e.vx) || e.dir; if (Math.abs(e.x - x) < 26 && Math.abs(e.y - gy + ROC2_LANE[e.lane]) < 10 || e.tm > 2.2) { e.x = x; e.y = gy - ROC2_LANE[e.lane]; e.vx = e.vy = 0; set(2); emit(W, 'screech', e.side > 0 ? A.x1 - 24 : A.x0 + 24, e.y + 8); }
    } else if (st === 2) { e.dir = -e.side; if (e.tm > (e.rep === 2 ? .85 : 1.02 - ph * .06)) { set(3); e.n = 0; emit(W, 'dash', cx, e.y + 14, { dx: e.dir, dy: 0, boss: 1 }); } }
    else if (st === 3) {                              // right across, wall to wall
      e.vx = -e.side * (e.lane ? 205 : 236 + ph * 14); e.vy = 0; e.x += e.vx * DT; e.y = gy - ROC2_LANE[e.lane] + (e.lane ? Math.sin(e.tm * 6) * 3 : 0);
      const run = Math.abs(e.vx) * e.tm; if (e.lane && run > 46 + e.n * 60) { e.n++; const x = e.x + 23; if (x > A.x0 + 24 && x < A.x1 - 24) spawn(W, 'rocDart', x - 4, e.y + 22, { boss: 1, gy: Math.abs(x - mid) < mid - A.x0 - ROC2_GAP ? W.h * T + 60 : gy, hang: .42 }); }
      if (e.side > 0 ? e.x < A.x0 - 32 : e.x > A.x1 - 14) { e.side *= -1; if (e.rep === 1) { e.rep = 2; e.lane = rnd(W) < .5 ? 1 : 0; set(1); } else set(0); }
    } else if (st === 4) {                            // draws her wings back on the upwind side
      const x = e.wd > 0 ? A.x0 + 22 : A.x1 - 68; go(x, gy - 112, 4.4); e.dir = e.wd; if (e.tm < DT * 1.5) emit(W, 'roar', mid + e.wd * -180, gy - 90); if (e.ws === 2) { set(5); e.n = 0; }
    } else if (st === 5) {                            // debris rides the gust: low (jump), middle (crouch not needed: stay down), high
      go(e.wd > 0 ? A.x0 + 22 : A.x1 - 68, gy - 112 + Math.sin(e.tm * 4) * 7, 4); e.dir = e.wd;
      if (e.ws === 2 && e.tm > .1 + e.n * (.86 - ph * .06) && e.tm < 1.9) { const lane = [0, 1, 0, 2, 0, 1][(e.n + e.k) % 6]; e.n++; spawn(W, 'rocGale', e.wd > 0 ? A.x0 + 20 : A.x1 - 38, gy - [13, 44, 80][lane], { boss: 1, vx: e.wd * 175, warn: .6, dir: e.wd }); }
      if (e.ws !== 2) set(0);
    } else if (st === 6 || st === 7) {                // gathers the storm: 1 / 2 / 3 balloons under her drink the charge
      const n = Math.min(ph, B.length), T0 = B.filter((o, i) => n > 2 || (n > 1 ? e.cs < 0 ? i < 2 : i > 0 : i === (e.cs < 0 ? 0 : B.length - 1))), c = T0.reduce((a, o) => a + o.x + 9, 0) / (T0.length || 1), sw = [0, 8, 54, 74][ph];
      go(c - 23 + (st === 7 ? Math.sin(e.tm * (ph === 3 ? 1.55 : 1.4)) * sw : 0), gy - 120 + Math.sin(W.t * 5) * 2, st === 7 ? 6 : 5.2); e.dir = Math.abs(e.vx) > 12 ? sgn(e.vx) : e.dir;
      if (st === 6) { if (e.tm < DT * 1.5) emit(W, 'rumble', cx, e.y + 20); if (e.tm > .8 && Math.abs(e.x + 23 - c) < 14 || e.tm > 2.4) { set(7); e.n = 0; e.gnd = 0; emit(W, 'roar', cx, e.y + 14); } }
      else {
        for (const o of T0) if (o.tm <= 0 && !W.ents.some(q => q.t === 'roc2Static' && q.bal === o.id)) spawn(W, 'roc2Static', o.x - 4, o.y - 4, { boss: 1, bal: o.id });
        if (e.tm > .7 + e.n * (1.75 - ph * .1) && e.tm < 7) {                                  // the ledge under Cinder's feet is combed by lightning, the brink stays free while he is out over the gap
          e.n++; const lo = A.x0 + 28 + 48 * e.cl, hi = A.x0 + ROC2_GAP - 10, w = x => ps < 0 ? x : A.x0 + A.x1 - x, px = w(P.x + 5), out = px > hi + 6, a = out ? lo + 22 : clamp(px, lo, hi), b = a + (a + 62 > hi ? -62 : 62);
          for (const x of [a, b]) if (x >= lo - 1 && x <= hi + 1) spawn(W, 'rocBolt', w(x) - 9, A.y0, { boss: 1, h: gy - A.y0, warn: 1 });
        }
        if (e.gnd) { roc2Shot(W, e); set(8); e.vy = -60; e.hn = 0; e.cs = ps; emit(W, 'crush', cx, e.y + 14); emit(W, 'screech', cx, e.y); } else if (e.tm > 8.4 - ph * .4) set(0);
      }
    } else if (st === 8) {                            // struck by her own storm: tumbles onto the brink of the nearer ledge
      const tx = (e.cs < 0 ? A.x0 + ROC2_GAP + 2 : A.x1 - ROC2_GAP - 2) - 23, ty = gy - 28; e.vy = Math.min(e.vy + 620 * DT, 230); e.y += e.vy * DT; e.x += clamp((tx - e.x) * 5, -240, 240) * DT; if (e.y >= ty) { e.y = ty; set(9); emit(W, 'thud', cx, ty + 28, { big: 1 }); }
    } else if (st === 9) {                            // draped over the brink, limp, static gone
      e.vx = 0; e.vy = 0; e.x += ((e.cs < 0 ? A.x0 + ROC2_GAP + 2 : A.x1 - ROC2_GAP - 2) - 23 - e.x) * 4 * DT; if (e.tm > 3.7 - ph * .2) { set(10); emit(W, 'screech', cx, e.y); }
    } else { go(e.x + (e.x + 23 > mid ? -20 : 20), top - 10, 3); if (e.tm < DT * 1.5) emit(W, 'crackle', cx, e.y + 10); if (e.tm > 1.1) set(0); }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const A = arenaOf(W), open = roc2Open(e), away = P.x + 5 < (A.x0 + A.x1) / 2 ? -1 : 1;
    const hit = n => { const p0 = e.ph || 1, d = bossDmg(W, e, n, P.x + 5, e.y); if (d) { e.hitT = .7; e.hn = (e.hn || 0) + n; if (!open) return d; if (e.ph !== p0 || e.hn >= 2) { e.st = 10; e.tm = 0; } else if (e.st === 9) e.tm = Math.max(e.tm, 3.7 - p0 * .2 - 2); } return d; };       // open for exactly one more
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (!open) emit(W, 'clank', e.x + 23, e.y + 8); else if (bossDmg(W, e, .5)) { e.hn += .5; if (e.hn >= 2) { e.st = 10; e.tm = 0; } } return 1; }
    if (how === 'stomp' || how === 'pound') { if (open) hit(1); else emit(W, 'clank', P.x + 5, e.y); bounceBoss(W, P, e, 300); if (open) P.vx = away * 110; return 1; }
    if (how === 'over' || how === 'dash' && open) { hit(1); P.dashT = 0; P.vx = away * 180; P.vy = -190; P.lock = .15; return 1; }
    if (e.st !== 3 || e.hitT > 0) { if (!open && P.vy < 0 && P.dashT <= 0 && P.y > e.y + 8) { P.vy = 30; P.jumping = 0; } return 1; }          // only her passes hurt; bumping into her from below just stops you
    if (boxHit(P, e, 6)) hurt(W, 'boss', e.x + 23); return 1;
  },
};
// her charge, sitting on a balloon. st 0 creeping in, .5 s · 1 live: when the balloon pops, the bolt runs straight up — into her, if she is above it
EN.roc2Static = { kind: 'trig', w: 26, h: 28, boss: 1,
  upd(W, e) {
    const b = bossOf(W), o = W.ents.find(q => q.id === e.bal); if (!b || !o || b.dying || b.st !== 7) { e.dead = 1; return; } e.tm += DT; e.x = o.x - 4; e.y = o.y - 4; if (!e.st && e.tm > .5) { e.st = 1; emit(W, 'crackle', o.x + 9, o.y + 10, { zap: 1 }); }
    if (o.tm > 0) { e.dead = 1; if (!e.st) return; const x = o.x + 9, up = Math.abs(b.x + 23 - x) < 38, y = up ? b.y + 14 : arenaOf(W).y0; emit(W, 'zap', x, o.y, { pts: [x, o.y, x + (up ? (b.x + 23 - x) * .4 : 0), (o.y + y) / 2, up ? b.x + 23 : x, y], n: up ? 1 : 0, boss: 1 }); emit(W, 'laser', x, o.y, { st: 2, bolt: 1 }); if (up) b.gnd = 1; }
  } };
