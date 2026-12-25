// ============================================================================
// sim/boss3.js : TEMPEST ROC (world 3) — storm bird over floating ledges, updrafts high on both walls (jump into them)
// While it cruises high its back crackles with static (rocZap: harmless bounce, no damage). Whenever it comes DOWN —
// swoop, gust, perch — the static is gone and a stomp hurts it.
// States  0 glide · 1 dart tell .60s · 2 dart run (each feather hangs .34s before it falls)
//         3 swoop tell .80/.72/.64s (path is drawn) · 4 swoop · 5 gust tell .65s · 6 gust 3.2s (push + debris lanes, .55s warning)
//         7 lightning: columns marked ≥.95s before the strike · 8 flutter down · 9 perched, exhausted 3.0s · 10 electrified rise · 11 hurt, flees up
// hp 7 → phases: 1 = darts, swoop · 2 = + gust, lightning · 3 = storm: double swoops, rolling lightning, stronger gust
// ============================================================================
ARENAS.bossRoc = [`
#..............................#
#..............................#
#..............................#
#..............................#
|uu..........................uu|
|uu..........................uu|
|uu..........................uu|
|uu..........1...............uu|
|uu..........................uu|
|uu..====..............====..uu|
|..............................|
|..............................|
|........................B.....|
################################
################################
################################`, { arena: 1, B: ['bossRoc'], 1: ['plat', { n: 3, dx: 5, per: 6 }] }];
const ROC_SEQ = ['', 'DSPSDP', 'GSLPDSP', 'LTGPTDP'];               // Darts, Swoop, Twin swoop, Gust, Lightning, Perch
const rocZap = e => e.st <= 2 || e.st === 7 || e.st === 10 || e.st === 11;
const rocTell = ph => .88 - ph * .08, ROC_TOP = 138;                 // cruising height above the floor
// swoop path: k 0..1, from corner x0 to x1, lowest at kp (above the floor by 2px)
function rocPath(e, k) { const s = k < e.kp ? Math.sin(k / e.kp * Math.PI / 2) : Math.cos((k - e.kp) / (1 - e.kp) * Math.PI / 2); return [lerp(e.sx0, e.sx1, k), lerp(e.sy0, e.sy1, Math.pow(s, .85))]; }
EN.bossRoc = {
  kind: 'boss', name: 'Tempest Roc', title: 'Sovereign of the Squall', w: 46, h: 28, hp: 7, m: 1,
  upd(W, e, P) {
    const A = arenaOf(W), gy = A.y1 - 3 * T, ph = e.ph || 1, l = A.x0 + 20, r = A.x1 - 20 - e.w, mid = (A.x0 + A.x1) / 2 - 23;
    const go = (x, y, k) => { const nx = e.x + clamp((x - e.x) * k, -260, 260) * DT, ny = e.y + clamp((y - e.y) * k, -230, 230) * DT; e.vx = (nx - e.x) / DT; e.vy = (ny - e.y) / DT; e.x = nx; e.y = ny; };
    bossPen(W, P); if (e.k === undefined) { e.k = 0; e.fl = 0; e.dir = -1; e.side = 1; e.y = gy - e.h; }
    if (bossIdle(W, e)) { if (e.dying) { if (e.y < gy - e.h) { e.vy = Math.min(e.vy + 260 * DT, 150); e.y = Math.min(gy - e.h, e.y + e.vy * DT); } } return; }
    bossMercy(W, e, P, 112, 64); if (!e.go) { e.go = 1; e.tm = -.9; emit(W, 'screech', e.x + 23, e.y); }
    e.tm += DT; const top = gy - ROC_TOP, cx = e.x + 23, next = () => { const q = ROC_SEQ[ph], c = q[e.k++ % q.length]; e.tm = 0; e.rep = c === 'T' ? 1 : 0; e.side = P.x > (A.x0 + A.x1) / 2 ? -1 : 1; if (c === 'D') e.st = 1; else if (c === 'P') e.st = 8; else if (c === 'G') e.st = 5; else if (c === 'L') e.st = 10; else e.st = 3; };
    if (e.st === 0) {                                 // lazy glide overhead (reachable from the updrafts)
      const a = e.tm * 1.25 + (e.side > 0 ? 0 : Math.PI); go(mid + Math.cos(a) * 130, top + 8 + Math.sin(e.tm * 2.6) * 8, 3.4); if (Math.abs(e.vx) > 20) e.dir = sgn(e.vx);
      if (e.tm > 1.55 - ph * .2) next();
    } else if (e.st === 1) {                          // darts: glides to a corner, feathers bristle
      const x = e.side > 0 ? r : l; go(x, top, 5); e.dir = -e.side; if (e.tm < DT * 1.5) emit(W, 'snort', cx, e.y); if (e.tm > .6 && Math.abs(e.x - x) < 14) { e.st = 2; e.tm = 0; e.n = 0; emit(W, 'screech', cx, e.y); }
      if (e.tm > 2.4) { e.st = 2; e.tm = 0; e.n = 0; }
    } else if (e.st === 2) {
      e.vx = -e.side * (168 + ph * 8); e.vy = 0; e.x += e.vx * DT; e.y = top + Math.sin(e.tm * 5) * 4; const gap = ph === 1 ? 58 : 50;
      if (Math.abs(e.vx) * e.tm > gap * (e.n + .3)) { e.n++; spawn(W, 'rocDart', cx - 4, e.y + 22, { boss: 1, gy, hang: .34 }); }
      if (e.side > 0 ? e.x < l : e.x > r) { e.st = 0; e.tm = 0; e.side *= -1; }
    } else if (e.st === 3) {                          // swoop tell: hovers in a corner, eyes flash, path shown
      const x = e.side > 0 ? r : l, tl = rocTell(ph) * (e.rep === 2 ? .8 : 1), lk = e.tm > .12; if (!e.lk) go(x, top, 6.5); else { e.vx = 0; e.vy = 0; } e.dir = -e.side;
      if (!e.lk && Math.abs(e.x - x) < 10 && lk) { e.lk = 1; e.tm = 0; e.sx0 = e.x; e.sy0 = e.y; e.sx1 = e.side > 0 ? l : r; e.sy1 = gy - e.h - 2; e.kp = clamp((P.x + 5 - 23 - e.sx0) / (e.sx1 - e.sx0), .32, .68); emit(W, 'screech', cx, e.y); }
      if (e.lk && e.tm > tl) { e.lk = 0; e.st = 4; e.tm = 0; emit(W, 'dash', cx, e.y + 14, { dx: e.dir, dy: 1, boss: 1 }); }
    } else if (e.st === 4) {
      const D = 1.75 - ph * .1, k = Math.min(1, e.tm / D), [x, y] = rocPath(e, k); e.vx = (x - e.x) / DT; e.vy = (y - e.y) / DT; e.x = x; e.y = y; e.dir = -e.side;
      if (k >= 1) { e.side *= -1; if (e.rep === 1) { e.rep = 2; e.st = 3; e.tm = 0; } else { e.st = 0; e.tm = .1; } }
    } else if (e.st === 5) {                          // gust tell: brakes low at one side, wings drawn back
      const x = e.side > 0 ? r - 34 : l + 34; go(x, gy - 74, 5); e.dir = -e.side; if (e.tm > .65 && Math.abs(e.x - x) < 12) { e.st = 6; e.tm = 0; e.n = 0; emit(W, 'roar', cx, e.y); }
      if (e.tm > 2) { e.st = 6; e.tm = 0; e.n = 0; }
    } else if (e.st === 6) {                          // gust: pushes 62/74/86 px/s (you run 124); debris in 3 lanes
      const x = e.side > 0 ? r - 34 : l + 34, pw = Math.min(1, e.tm * 2.5, (3.3 - e.tm) * 3); go(x, gy - 66 + Math.sin(e.tm * 4) * 10, 4); e.dir = -e.side;
      if (P.st === 'play' && W.arena === 1) { const f = (50 + ph * 12) * pw * -e.side; P.wx = f * (W.ch.anchor ? .45 : 1); }
      if (e.tm > .35 + e.n * (.95 - ph * .1) && e.tm < 2.5) { const lane = [0, 1, 0, 2, 1][(e.n + e.k) % 5]; e.n++; spawn(W, 'rocGale', e.side > 0 ? A.x1 - 34 : A.x0 + 20, gy - [13, 42, 80][lane], { boss: 1, vx: -e.side * 175, warn: .55, dir: -e.side }); }
      if (e.tm > 3.3) { e.st = 0; e.tm = 0; }
    } else if (e.st === 10) {                         // charges up: electrified
      go(mid, top - 14, 4); if (e.tm < DT * 1.5) emit(W, 'rumble', cx, e.y); if (e.tm > .6) { e.st = 7; e.tm = 0; e.n = 0; }
    } else if (e.st === 7) {                          // marks columns, then strikes
      go(mid, top - 14 + Math.sin(W.t * 5) * 3, 4); const vol = ph === 3 ? 3 : 2;
      if (e.n < vol && e.tm > e.n * .95) { const m = ph === 3 ? 4 : 3, gap = 78, off = e.n & 1 ? .5 : 0; for (let i = 0; i < m; i++) { const x = P.x + 5 + ((i & 1 ? 1 : -1) * Math.ceil(i / 2) + off) * gap; if (x > A.x0 + 40 && x < A.x1 - 40) spawn(W, 'rocBolt', x - 9, A.y0, { boss: 1, h: gy - A.y0, warn: 1 }); } e.n++; }
      if (e.n >= vol && e.tm > (vol - 1) * .95 + 1.5) { e.st = 0; e.tm = 0; }
    } else if (e.st === 8) {                          // spent: flutters down to the floor
      go(clamp(P.x > mid + 23 ? mid - 26 : mid + 26, l + 50, r - 50), gy - e.h, 3.2); e.dir = faceP(e, P); if (e.tm > .5 && e.y > gy - e.h - 3) { e.y = gy - e.h; e.vx = e.vy = 0; e.st = 9; e.tm = 0; emit(W, 'thud', cx, gy); }
      if (e.tm > 2.5) { e.y = gy - e.h; e.st = 9; e.tm = 0; }
    } else if (e.st === 9) { e.vx = e.vy = 0; if (e.tm > 3.2 - ph * .1) { e.st = 0; e.tm = 0; emit(W, 'screech', cx, e.y); } }
    else { go(e.x + (e.x > mid ? -20 : 20), top - 40, 3); if (e.tm > 1.05) { e.st = 0; e.tm = .3; } }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const zap = rocZap(e), hit = n => { const d = bossDmg(W, e, n, P.x + 5, e.y); if (d) { e.st = 11; e.tm = 0; e.lk = 0; } return d; };
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (zap) emit(W, 'clank', e.x + 23, e.y + 8); else if (e.st === 9 || e.st === 6) bossDmg(W, e, .5); else if (bossDmg(W, e, .5)) e.hitT = 1.6; return 1; }
    if (how === 'stomp' || how === 'pound') { if (!zap) hit(1); else emit(W, 'clank', P.x + 5, e.y); bounceBoss(W, P, e, 300); return 1; }
    if (how === 'over' || how === 'dash' && (e.st === 9 || e.st === 8)) { hit(1); P.dashT = 0; P.vx = -faceP(e, P) * -180; P.vy = -160; P.lock = .15; return 1; }
    if (e.hitT > .4 || e.st === 11 || e.st === 9 || e.st === 8) return 1;
    if (boxHit(P, e, 6)) hurt(W, 'boss', e.x + 23); return 1;
  },
};
// feather dart: hangs & points (tell), then falls straight
EN.rocDart = { kind: 'haz', w: 8, h: 18, m: 2, boss: 1,
  upd(W, e) { e.tm += DT; if (e.st === 0) { e.y += 10 * DT; if (e.tm > e.hang) { e.st = 1; e.vy = 60; } } else if (e.st === 1) { e.vy = Math.min(e.vy + 520 * DT, 205); e.y += e.vy * DT; if (e.y > e.gy - 16) { e.y = e.gy - 14; e.st = 2; e.tm = 0; emit(W, 'puff', e.x + 4, e.gy - 2, { feather: 1 }); } } else if (e.tm > .45) e.dead = 1; },
  hit(W, e) { if (e.st === 1) hurt(W, 'feather', e.x + 4); } };
// debris blade carried by the gust. warn: blinks at the wall it comes from
EN.rocGale = { kind: 'haz', w: 18, h: 9, m: 2, boss: 1,
  upd(W, e) { const A = arenaOf(W); e.tm += DT; if (e.tm < e.warn) return; e.st = 1; e.x += e.vx * DT; if (e.x < A.x0 + 14 || e.x > A.x1 - 32) if (e.tm > e.warn + .4) { e.dead = 1; emit(W, 'puff', e.x + 9, e.y + 4, { feather: 1 }); } },
  hit(W, e) { if (e.st) hurt(W, 'feather', e.x + 9 - sgn(e.vx) * 20); } };
// lightning column: st 0 marked · 1 strike (.20s) · 2 afterglow
EN.rocBolt = { kind: 'haz', w: 18, h: 160, m: 3, boss: 1,
  upd(W, e) { e.tm += DT; const k = e.tm - e.warn; if (!e.st && k > 0) { e.st = 1; emit(W, 'laser', e.x + 9, e.y + e.h, { st: 2, bolt: 1 }); emit(W, 'thud', e.x + 9, e.y + e.h, { big: 1 }); } if (e.st === 1 && k > .2) e.st = 2; if (k > .5) e.dead = 1; },
  hit(W, e) { if (e.st === 1) hurt(W, 'bolt', e.x + 9); } };
