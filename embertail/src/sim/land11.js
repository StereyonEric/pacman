// ============================================================================
// sim/land11.js : NEON ARCOLOGY (world 11, theme `volt`) — everything alive in the city that never sleeps
//   foes     drone (search cone) · sparkbot (shell on a clock) · maglet (bends jumps) · courier (runs off with the coins)
//   shot     voltball (what a drone fires: slow, can be stomped, frozen, or fed to a maglet)
//   captain  capOhm   · guardian bossOracle      (state numbers: docs/land_volt.md)
// ============================================================================
const voltPy = (W, P) => MIR ? W.h * T - P.y - 15 : P.y;      // the hero's height as seen by a foe that is being stepped on the ceiling
const voltNear = (W, e, d = 17) => Math.abs(W.P.x - e.x) < d * T;
const voltSee = (W, x, y, X, Y) => { for (let k = 1; k < 7; k++) if (!freeAt(W, x + (X - x) * k / 7 - 1, y + (Y - y) * k / 7 - 1, 2, 2)) return 0; return 1; };   // nothing solid between two points
// off → warning → on, shared by sparkbot and maglet. Returns 0 | 1 | 2 and leaves the seconds spent in that state in e.tm
function voltClock(W, e, warn) { if (!e.off) { e.tm += DT; return 2; } const k = (foeT(W, e) + e.ph) % (e.on + e.off), w = e.off - warn; e.tm = k < w ? k : k < e.off ? k - w : k - e.off; return k < w ? 0 : k < e.off ? 1 : 2; }

// ---------------------------------------------------------------- DRONE  hovers and sweeps a cone of light. .5 s inside it and it aims, .45 s later it fires one slow ball at the spot where you were
// a: angle of the cone in radians, 0 = straight down, + = right · ch 0…see: how sure it is · st 0 search · 1 aiming (.45 s, spot locked in tx,ty) · 2 reloading, cone dark
EN.drone = {
  kind: 'foe', dyn: 1, w: 16, h: 12, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200,
  make(e) { e.bx = e.x; e.by = e.y; if (e.ax === undefined) e.ax = 2; e.ay = e.ay || 0; e.per = e.per || 5; e.ph = e.ph || 0; e.rg = e.rg || 6.5; if (e.sw === undefined) e.sw = 26; e.wd = e.wd || 16; e.sp = e.sp || 1.6; e.see = e.see || .5; e.v = e.v || 92; e.cool = e.cool || 1.3; e.a = 0; e.ch = 0; },
  upd(W, e, P) {
    const D = Math.PI / 180, hold = e.st === 1 || e.ch > 0; if (hold) e.fo = (e.fo || 0) + DT; const t = foeT(W, e) + e.ph, q = t * TAU / e.per, nx = e.bx + Math.sin(q) * e.ax * T, ny = e.by + Math.sin(q) * e.ay * T + Math.sin(W.t * 2.6 + e.id) * 1.5;
    if (Math.abs(nx - e.x) > .05) e.dir = nx > e.x ? 1 : -1; e.vx = clamp((nx - e.x) / DT, -90, 90); e.vy = clamp((ny - e.y) / DT, -60, 60); e.x = nx; e.y = ny;
    const ex = e.x + 8, ey = e.y + 9, dx = P.x + 5 - ex, dy = P.y + 8 - ey, d = Math.hypot(dx, dy) || 1, ang = Math.atan2(dx, dy); let sees = 0;
    if (e.st === 0) {
      if (P.st === 'play' && d < e.rg * T && dy > 0 && Math.abs(ang - e.a) < e.wd * D + 4 / d && voltSee(W, ex, ey + 6, P.x + 5, P.y + 7)) sees = 1;
      if (sees) { if (!e.ch) emit(W, 'tick', ex, ey); e.ch += DT; e.a = toward(e.a, clamp(ang, -1.1, 1.1), .9 * DT); if (e.ch >= e.see) { e.st = 1; e.tm = 0; e.tx = P.x + 5; e.ty = P.y + 8; e.a = ang; emit(W, 'laserOff', ex, ey, { st: 1 }); } }
      else { e.ch = Math.max(0, e.ch - DT * 1.4); e.a = toward(e.a, Math.sin(t * e.sp) * e.sw * D, 1.5 * DT); }
    } else if (e.st === 1) { e.tm += DT; if (e.tm > .45) { e.st = 2; e.tm = 0; e.ch = 0; const X = e.tx - ex, Y = e.ty - ey - 6, l = Math.hypot(X, Y) || 1; spawn(W, 'voltball', ex - 6, ey, { ux: X / l * e.v, uy: Y / l * e.v }); emit(W, 'laser', ex, ey + 6, { st: 2 }); } }
    else { e.tm += DT; e.a = toward(e.a, 0, 2 * DT); if (e.tm > e.cool) { e.st = 0; e.tm = 0; } }
  },
};
EN.voltball = { kind: 'foe', dyn: 1, w: 12, h: 12, m: 3, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 100, upd(W, e) { e.tm += DT; e.x += e.ux * DT; e.y += e.uy * DT; e.vy = e.uy; if (e.tm > .12 && !freeAt(W, e.x + 3, e.y + 3, 6, 6) || e.tm > 4.5) { e.dead = 1; emit(W, 'puff', e.x + 6, e.y + 6); } } };

// ---------------------------------------------------------------- SPARKBOT  strolls, stops, flickers .5 s, then its shell crackles. Stomp it while the shell is off; stomp it DURING the flicker and it bursts into chain lightning
// st 0 shell off · 1 flicker (.5 s, still safe) · 2 shell on (anything but overdrive, terra, a ground pound beside it or a shot hurts you)
EN.sparkbot = {
  kind: 'foe', walker: 1, dyn: 1, w: 14, h: 14, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200,
  make(e) { e.on = e.on || 1.3; if (e.off === undefined) e.off = 2; e.ph = e.ph || 0; if (e.d) e.dir = e.d; },
  upd(W, e) {
    const st = voltClock(W, e, .5); if (st !== e.st) { if (voltNear(W, e)) emit(W, st === 2 ? 'laser' : 'laserOff', e.x + 7, e.y + 7, { st }); e.st = st; }
    const sp = e.sp === undefined ? 32 : e.sp; if (sp && (st < 2 || e.go)) walk(W, e, st === 1 && !e.go ? sp * .4 : sp, 1); else { e.vx = 0; fallE(W, e); }
    if (st === 2 && e.live) for (const o of W.ents) if (o.t === 'brazier' && o.aw && !o.st && boxHit(e, o, -4)) lightUp(W, o);
  },
  contact(W, e, how, P) {
    if (how === 'over') return 0; if (e.st === 2) { if (boxHit(P, e, 1)) hurt(W, 'sparkbot', e.x + 7); return 1; } if (e.st !== 1 || how === 'touch') return 0;
    if (how === 'dash') { killFoe(W, e, 'dash'); P.dashN = dashMax(W); } else if (how === 'pound') { killFoe(W, e, 'pound'); bounceOff(W, P, e.y); } else stompFoe(W, e, P);
    voltBurst(W, e.x + 7, e.y + 7); return 1;
  },
};
// lightning leaps from foe to foe: up to 4 more, 5 tiles each
function voltBurst(W, x, y) {
  const pts = [x, y]; let n = 0; for (; n < 4; n++) { let b = null, bd = 80; for (const o of W.ents) { const df = EN[o.t]; if (!o.aw || o.dead || df.kind !== 'foe' || df.big || o.t === 'skipper' || o.t === 'snap') continue; const d = Math.hypot(o.x + o.w / 2 - x, o.y + o.h / 2 - y); if (d < bd && voltSee(W, x, y, o.x + o.w / 2, o.y + o.h / 2)) { bd = d; b = o; } } if (!b) break; x = b.x + b.w / 2; y = b.y + b.h / 2; pts.push(x, y); killFoe(W, b, 'zap'); }
  if (!n) pts.push(x + 14, y - 16); emit(W, 'zap', pts[0], pts[1], { pts, n });
}

// ---------------------------------------------------------------- MAGLET  hums .5 s, then its field drags you while you are IN THE AIR (feet on the ground: nothing). pol:-1 pushes instead
// st 0 rest · 1 coils spin up (.5 s) · 2 field on (e.rg tiles around it, blocked by walls)
EN.maglet = {
  kind: 'foe', walker: 1, dyn: 1, w: 16, h: 14, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200,
  make(e, L, c, r) { e.on = e.on || 2.2; if (e.off === undefined) e.off = 1.6; e.ph = e.ph || 0; e.rg = e.rg || 6; e.pw = e.pw || 1; e.pol = e.pol || 1; if (e.hang) { e.y = r * T; e.up = 1; } if (e.d) e.dir = e.d; },
  upd(W, e, P) {
    const st = voltClock(W, e, .5); if (st !== e.st) { if (voltNear(W, e)) emit(W, st === 2 ? 'load' : 'laserOff', e.x + 8, e.y + 7, { st, mag: 1 }); e.st = st; }
    if (!e.hang) { const sp = e.sp === undefined ? 0 : e.sp; if (sp && st < 2) walk(W, e, sp, 1); else { e.vx = 0; fallE(W, e); } if (!sp && Math.abs(P.x - e.x) > 12) e.dir = faceP(e, P); }
    if (st < 2) return; const R = e.rg * T, X = e.x + 8, Y = e.y + 7;
    if (P.st === 'play' && !P.ground && !P.swim && !P.hook && !P.rail && P.dashT <= 0 && P.pound !== 2 && !(P.roll > 0) && !(P.fly > 0)) {
      const py = voltPy(W, P) + 8, dx = X - P.x - 5, dy = Y - py, d = Math.hypot(dx, dy) || 1; if (d < R && voltSee(W, X, Y, P.x + 5, py)) {
        const f = (1 - .45 * d / R) * e.pw * e.pol * (W.ch.anchor ? .45 : 1); if (W.magT !== W.t) { W.magT = W.t; W.magX = 0; } W.magX += dx / d * f * 118; P.wx = W.magX; P.vy += dy / d * f * 300 * DT * (MIR ? -1 : 1);
      }
    }
    for (const o of W.ents) if (o.t === 'voltball' && !o.dead && !(o.fz > 0)) {      // a drone's ball bends into the field; when it strikes home the magnet blows its own fuse
      const dx = X - o.x - 6, dy = Y - (MIR ? W.h * T - o.y - 6 : o.y + 6), d = Math.hypot(dx, dy) || 1; if (d > R) continue; if (d < 13 && e.pol > 0) { o.dead = 1; killFoe(W, e, 'zap'); emit(W, 'zap', X, Y, { pts: [o.x + 6, o.y + 6, X, MIR ? W.h * T - Y : Y], n: 1 }); return; }
      o.ux += (dx / d * e.pol * 130 - o.ux) * 3 * DT; o.uy += (dy / d * e.pol * 130 * (MIR ? -1 : 1) - o.uy) * 3 * DT;
    }
  },
};

// ---------------------------------------------------------------- COURIER  never hurts. Sees you, squeaks (.4 s), bolts: faster than a run, slower than a sprint, a coin every few steps. Any touch catches it: +5 combo, a burst of coins and its parcel
// st 0 waiting · 1 startled (.4 s) · 2 running · 3 cornered, trembling (.9 s), then it leaps back over your head · 4 slipping away (.6 s, last chance)
EN.courier = {
  kind: 'foe', walker: 1, dyn: 1, w: 14, h: 16, m: 0, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 500,
  make(e) { e.sp = e.sp || 156; e.rg = e.rg || 7; if (e.n === undefined) e.n = 12; e.run = e.run || 7; e.cn = 0; e.ct = 0; e.cp = 0; },
  upd(W, e, P) {
    e.tm += DT; const py = voltPy(W, P), dx = P.x + 5 - e.x - 7;
    if (e.st === 0) { fallE(W, e); e.dir = faceP(e, P); if (P.st === 'play' && Math.abs(dx) < e.rg * T && Math.abs(py - e.y) < 5 * T && voltSee(W, e.x + 7, e.y + 4, P.x + 5, py + 6)) { e.st = 1; e.tm = 0; if (e.gr) e.vy = -130; e.gr = 0; emit(W, 'screech', e.x + 7, e.y); } }
    else if (e.st === 1) { fallE(W, e); if (e.tm > .4) { e.st = 2; e.tm = 0; e.dir = e.d || -faceP(e, P); e.tl = 0; } }
    else if (e.st === 2) {
      e.tl += DT; const slow = e.gr && e.lt > 0; if (e.lt > 0) e.lt -= DT; const g0 = e.gr; e.vx = e.dir * (slow ? e.sp * .55 : e.sp);
      if (e.gr) { const go = voltAhead(W, e); if (go > 0) { e.vy = -go; e.gr = 0; e.slope = 0; emit(W, 'hop', e.x + 7, e.y + 16); } else if (go < 0) { e.st = 3; e.tm = 0; e.vx = 0; return; } else if (e.jo && Math.abs(dx) < 46 && dx * e.dir > 0) { e.jo = 0; e.vy = -330; e.gr = 0; emit(W, 'hop', e.x + 7, e.y + 16); } }
      if (moveX(W, e, e.vx * DT) && e.gr) { e.st = 3; e.tm = 0; } fallE(W, e, e.vx * DT); if (e.gr && !g0) e.lt = .22;
      e.cp += DT; if (e.cn < e.n && e.cp > .26) { e.cp = 0; e.cn++; spawn(W, 'spark', e.x + 3, e.y + 2, { vx: 0, vy: -110 }); }
      if (e.tl > e.run && e.gr) { e.st = 4; e.tm = 0; emit(W, 'snort', e.x + 7, e.y); }
    } else if (e.st === 3) { e.vx = 0; fallE(W, e); e.dir = faceP(e, P); if (e.tm > .9) { if (++e.ct > 2) { e.st = 4; e.tm = 0; } else { e.st = 2; e.tm = 0; e.jo = 1; } } }
    else { e.vx = 0; fallE(W, e); if (e.tm > .6) { e.dead = 1; emit(W, 'puff', e.x + 7, e.y + 8); } }
  },
  contact(W, e, how, P) {
    if (!boxHit(P, e, -2)) return 1; W.combo += 4; if (how === 'stomp' || how === 'pound') { emit(W, 'stomp', e.x + 7, e.y, { n: W.combo + 1 }); bounceOff(W, P, e.y); } else if (how === 'dash') P.dashN = dashMax(W);
    killFoe(W, e, how === 'touch' ? 'tag' : how); for (let k = 0; k < 8; k++) spawn(W, 'spark', e.x + 3, e.y + 2, { vx: (k - 3.5) * 26, vy: -170 - (k * 37 % 70) }); if (e.parcel) spawn(W, 'item', e.x, e.y - 2, { k: e.parcel, vy: -190, vx: P.face * 30 }); return 1;
  },
};
// what lies ahead of a running courier: 0 = keep running, >0 = leap with that speed (a step, a gap, spikes), <0 = cornered
function voltAhead(W, e) {
  const c = Math.floor((e.dir > 0 ? e.x + 15 : e.x - 1) / T), f = Math.floor((e.y + 17) / T), bad = (C, R) => { const t = tAt(W, C, R); return t === LAVA || t === SPIKE || t === WATER || t === QSAND; };
  const stand = (C, R) => (sol(W, C, R) || oneway(W, C, R) || isSlope(tAt(W, C, R))) && !sol(W, C, R - 1) && !sol(W, C, R - 2) && !bad(C, R - 1), C = k => c + e.dir * k;
  if (e.slope || isSlope(tAt(W, c, f)) || isSlope(tAt(W, c, f - 1))) return 0; if (sol(W, c, f - 1)) { for (let h = 2; h <= 4; h++) if (stand(c, f - h + 1)) return h < 3 ? 260 : 345; return -1; }
  if (sol(W, C(1), f - 1) && !isSlope(tAt(W, C(1), f - 1))) { for (let h = 2; h <= 4; h++) if (stand(C(1), f - h + 1)) return h < 3 ? 260 : 345; }
  if ((sol(W, c, f) || oneway(W, c, f)) && !bad(c, f - 1)) return 0;
  for (let r = 1; r < 3; r++) if (stand(c, f + r) && stand(C(1), f + r)) return 0; for (let k = 1; k <= 5; k++) for (let r = -2; r <= 4; r++) if (stand(C(k), f + r)) return k < 3 && r > -1 ? 230 : 320; return -1;
}

// ============================================================================
// CAPTAIN  WARDEN OHM — an over-eager night watchman: arrests first, reads you your rights later, and never once thought about what stands BEHIND you.
// He fires his capacitor fists down one of two lanes: along the floor, or at ledge height if you are up there when he locks (.3 s before).
// A fist that flies past you into a LIT dynamo sends its charge back down the cable: he is overloaded and sits down (st 8 = open).
// The dynamo that got him goes dark (for 9 s, or until the other one is used). hp 5: hits 1-2 dynamos on the floor · hits 3-4 both ride up, hard-light ledges switch on beside them, two fists, magnet arrest · last: left one low, right one high
// st 0 trudges · 1 punch tell .75 s · 2 fist out · 3 slam tell .65 s · 4 slam, two arcs run along the floor · 5 magnet tell .6 s · 6 magnet 1.7 s (pulls 72 px/s) · 7 clap (.45 s arms wide, then .2 s bite within 50 px) · 8 OVERLOADED 3.4 s · 9 reboot
// ============================================================================
ARENAS.capOhm = [`
#............................#
#............................#
#............................#
#............................#
|............................|
|............................|
|............................|
|............................|
|............................|
|.....l................r.....|
|............................|
|d.................B........D|
##############################
##############################
##############################`, { arena: 1, B: ['capOhm'], d: ['ohmDyn', { s: -1 }], D: ['ohmDyn', { s: 1 }], l: ['ohmLedge', { s: -1 }], r: ['ohmLedge', { s: 1 }] }];
const OHM_PAT = ['', 'PPG', 'QMQG', 'QGQM'], OHM_LANE = [22, 66], OHM_HI = 48;      // P punch, Q two punches, G slam, M magnet · top of a fist above the floor, per lane · how far the dynamos ride up
const ohmF = W => arenaOf(W).y1 - 3 * T;
EN.ohmLedge = {                                      // hard-light ledge, 4 tiles wide, 3 tiles up. on 0..1 fades in while the dynamo on its side is up; solid from .6
  kind: 'plat', w: 64, h: 8, make(e, L, c, r) { e.x = (c - (e.s < 0 ? 2 : 1)) * T; e.y = r * T; e.on = 0; e.off = 1; e.wake = 40 * T; }, upd(W, e) { const d = W.ents.find(o => o.t === 'ohmDyn' && o.s === e.s), t = d && d.up > .3 && W.arena === 1 ? 1 : 0; e.on = toward(e.on, t, 1.4 * DT); const off = e.on < .6 ? 1 : 0; if (off !== e.off) { e.off = off; emit(W, off ? 'laserOff' : 'load', e.x + 32, e.y); } },
};
EN.ohmDyn = {                                        // wall dynamo. on 1 lit, 0 dark · up 0..1 how far it has ridden up its rail · st 1 = discharging (.5 s)
  kind: 'trig', w: 18, h: 40, make(e, L, c) { e.x = e.s < 0 ? c * T + 2 : (c + 1) * T - 20; e.on = 1; e.up = 0; e.by = e.y; e.wake = 40 * T; },
  upd(W, e) { const b = bossOf(W), ph = b && b.ph || 1, t = ph === 2 || ph === 3 && e.s > 0 ? 1 : 0; e.tm += DT; if (e.st && e.tm > .5) e.st = 0; if (!e.on && e.tm > 9) { e.on = 1; emit(W, 'orbBack', e.x + 9, e.y + 14); } if (!e.st) e.up = toward(e.up, t, 1.1 * DT); e.y = e.by - e.up * OHM_HI; },
};
EN.ohmFist = {                                       // st 0 flying · 1 stuck in the wall .3 s (harmless from here on) · 2 reeling in · ln 0 floor lane, 1 ledge lane · hd which hand
  kind: 'haz', w: 20, h: 16, m: 3, boss: 1,
  upd(W, e) {
    const A = arenaOf(W), b = bossOf(W); if (!b || b.st === 8 || b.st === 9) { e.dead = 1; emit(W, 'puff', e.x + 10, e.y + 8); return; } e.tm += DT;
    if (e.st === 0) {
      e.vx = toward(e.vx, e.dir * 265, 1500 * DT); e.x += e.vx * DT; const at = e.dir < 0 ? e.x <= A.x0 + 18 : e.x + 20 >= A.x1 - 18; if (!at) return;
      const d = W.ents.find(o => o.t === 'ohmDyn' && o.s === e.dir && o.on && o.y < e.y + 14 && o.y + o.h > e.y + 2);
      if (d) { const bx = b.x + 21, by = b.y + 16; d.st = 1; d.tm = 0; d.on = 0; for (const o of W.ents) if (o.t === 'ohmDyn' && o !== d) o.on = 1; b.st = 8; b.tm = 0; b.vx = 0; for (const o of W.ents) if (o.t === 'ohmFist' || o.t === 'ohmArc') o.dead = 1; emit(W, 'crush', e.x + 10, e.y + 8); emit(W, 'zap', e.x + 10, e.y + 8, { pts: [e.x + 10, e.y + 8, (e.x + 10 + bx) / 2, e.y - 14, bx, by], n: 1 }); return; }
      e.st = 1; e.tm = 0; emit(W, 'thud', e.dir < 0 ? e.x : e.x + 20, e.y + 8, { big: 1 });
    } else if (e.st === 1) { if (e.tm > .3) { e.st = 2; e.tm = 0; } }
    else { const tx = b.x + 11 + e.dir * 18, ty = b.y + 12; e.x = toward(e.x, tx, 330 * DT); e.y = toward(e.y, ty, 60 * DT); if (Math.abs(e.x - tx) < 2) { e.dead = 1; emit(W, 'clank', e.x + 10, e.y + 8); } }
  },
  hit(W, e) { const b = bossOf(W); if (e.st === 0 && hurt(W, 'fist', e.x + 10 - e.dir * 6) && b) b.smug = 1.2; },
};
EN.ohmArc = { kind: 'haz', w: 14, h: 18, m: 3, boss: 1, upd(W, e) { const A = arenaOf(W); e.tm += DT; e.x += e.vx * DT; if (e.x < A.x0 + 16 || e.x > A.x1 - 30) { e.dead = 1; emit(W, 'puff', e.x + 7, e.y + 10); } }, hit(W, e) { hurt(W, 'arc', e.x + 7); } };
EN.capOhm = {
  kind: 'boss', name: 'Warden Ohm', title: 'Head of Night Security', w: 42, h: 42, hp: 5, m: 2,
  upd(W, e, P) {
    const A = arenaOf(W), F = ohmF(W), cx = e.x + 21, ph = e.ph || 1; bossPen(W, P);
    if (bossIdle(W, e)) { fallE(W, e); return; } bossMercy(W, e, P, 96, 48);
    if (!e.go) { e.go = 1; e.n = 0; e.st = 0; e.tm = -.9; emit(W, 'snort', cx, e.y); } e.tm += DT; if (e.smug > 0) e.smug -= DT; const st = e.st, next = (s, t) => { e.st = s; e.tm = t || 0; };
    if (st === 0 || st === 1 && e.tm < .45 || st === 9) e.dir = faceP(e, P);
    if (st === 0) {
      const gx = clamp(P.x + 5 - e.dir * 80, A.x0 + 150, A.x1 - 150); voltWalk(W, e, gx - 21, 38 + ph * 6);
      if (e.tm > 1.05 - ph * .12) { const k = OHM_PAT[ph][e.n++ % OHM_PAT[ph].length]; e.vx = 0; e.rep = k === 'Q' ? 1 : 0; if (k === 'P' || k === 'Q') { next(1); emit(W, 'snort', cx, e.y); } else if (k === 'G') { next(3); emit(W, 'load', cx, e.y); } else { next(5); emit(W, 'load', cx, e.y + 16); } }
    } else if (st === 1) {                         // arm drawn back; the lane follows you until .3 s before the shot
      fallE(W, e); if (e.tm < .45) e.ln = P.y + 15 < F - 30 ? 1 : 0; else if (!e.lk) { e.lk = 1; emit(W, 'tick', cx + e.dir * 20, F - OHM_LANE[e.ln] + 8); }
      if (e.tm > .75) { e.lk = 0; e.hd = e.hd ? 0 : 1; next(2); spawn(W, 'ohmFist', cx - 10 + e.dir * 20, F - OHM_LANE[e.ln], { boss: 1, dir: e.dir, vx: e.dir * 90, ln: e.ln, hd: e.hd }); emit(W, 'cannon', cx + e.dir * 26, F - OHM_LANE[e.ln] + 8, { dir: e.dir }); }
    } else if (st === 2) { fallE(W, e); if (e.rep && e.tm > .55) { e.rep = 0; next(1); return; } if (e.tm > .4 && !W.ents.some(o => o.t === 'ohmFist' && !o.dead)) next(0, .1); }
    else if (st === 3) { fallE(W, e); if (e.tm > .65) { next(4); emit(W, 'crush', cx, F); for (const d of [-1, 1]) spawn(W, 'ohmArc', cx - 7 + d * 24, F - 18, { boss: 1, vx: d * (128 + ph * 8), dir: d }); } }
    else if (st === 4) { fallE(W, e); if (ph > 1 && e.tm > .55 && !e.c) { e.c = 1; emit(W, 'crush', cx, F); for (const d of [-1, 1]) spawn(W, 'ohmArc', cx - 7 + d * 24, F - 18, { boss: 1, vx: d * (128 + ph * 8), dir: d }); } if (e.tm > (ph > 1 ? 1.35 : .8)) { e.c = 0; next(0); } }
    else if (st === 5) { fallE(W, e); if (e.tm > .6) { next(6); emit(W, 'rumble', cx, F); } }
    else if (st === 6) { fallE(W, e); if (P.st === 'play' && P.dashT <= 0) { const k = Math.min(1, e.tm / .3) * (W.ch.anchor ? .45 : 1); P.wx = sgn(cx - P.x - 5) * 72 * k; } if (e.tm > 1.7) { next(7); emit(W, 'snort', cx, e.y); } }
    else if (st === 7) { fallE(W, e); const k = e.tm - .45; if (k > 0 && !e.c) { e.c = 1; emit(W, 'crush', cx, F - 20); emit(W, 'laser', cx, F - 20, { st: 2 }); } if (k > 0 && k < .2 && Math.hypot(P.x + 5 - cx, P.y + 8 - e.y - 22) < 50) hurt(W, 'clap', cx); if (k > .8) { e.c = 0; next(0); } }
    else if (st === 8) { fallE(W, e); if (e.tm < DT * 1.5) emit(W, 'stone', cx, e.y + 20); if (e.tm > 3.4) next(9); }
    else if (st === 9) { fallE(W, e); e.lk = e.c = e.rep = 0; if (e.newPh && e.tm > .5) { e.newPh = 0; e.n = 0; emit(W, 'roar', cx, e.y + 10); } if (e.tm > 1.1) next(0, .2); }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const open = e.st === 8; if (how === 'touch' && P.roll > 0) how = 'dash';
    const hit = n => { const d = bossDmg(W, e, n, P.x + 5, e.y); if (d) { e.st = 9; e.tm = 0; } return d; };
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) { if (how === 'shell') hit(1); else bossDmg(W, e, .5); } else emit(W, 'clank', P.x < e.x ? e.x : e.x + 42, e.y + 14); return 1; }
    if (how === 'stomp' || how === 'pound') { if (open) hit(1); else if (e.hitT <= 0) emit(W, 'clank', P.x + 5, e.y); bounceBoss(W, P, e); return 1; }
    if (how === 'over' || how === 'dash' && open) { hit(1); P.dashT = 0; P.vx = faceP(e, P) * 180; P.vy = -170; P.lock = .15; P.dashN = 1; return 1; }
    if (open || e.hitT > .3) return 1; if (boxHit(P, e, 6)) hurt(W, 'boss', e.x + 21); return 1;
  },
};
// trudge towards x (left edge) without ever overshooting it
function voltWalk(W, e, x, sp) { const d = x - e.x; e.vx = Math.abs(d) < 3 ? 0 : sgn(d) * sp; moveX(W, e, Math.abs(d) < sp * DT ? d : e.vx * DT); fallE(W, e, e.vx * DT); }

// ============================================================================
// GUARDIAN  O.R.A.C.L.E. — a smug eye as big as a house that finishes your sentences, and panics the first time you do something it did not foresee.
// It computes where you WILL be (oraGuess: your speed × the seconds until it fires) and burns that spot. Keep going and it is right; stop or turn and it is wrong.
// Run at a wall and it believes you will run on THROUGH the wall: if the relay there is lit it shoots its own relay, the charge comes home, it drops out of its gantry with the lid open (st 7).
// hp 8: its own charge costs it 1, your stomp 1: two rounds in phase 1, then one each if you never waste an opening. 1 single guesses, low scan bars, both relays · 2 your whole path in three guesses, low/high bars, every other future at once (columns), only ONE relay lit, they take turns
//   · 3 it runs laps on its own rail behind the walls and bursts out of a hatch across the floor; a hard-light grind rail switches on for you
// Every volley that finds no relay makes it more certain of itself: it looks a little further ahead (e.dry), so running at a wall fools it from farther away. A guess that sits on a relay stays there for .2 s.
// st 0 idle · 1 guessing (marks) · 2 scan bars · 3 columns · 4 runs to the end of the gantry, into the hatch (e.fd 1→0 = how far out of a hatch it is) · 5 lap (e.wp) · 6 falls · 7 OPEN 3.4 s · 8 climbs home 1.2 s · 9 new phase 1.9 s
// ============================================================================
ARENAS.bossOracle = [`
#............................#
#............................#
#............................#
#............................#
|............................|
|............................|
|............................|
|............................|
|............................|
|............................|
|............................|
|q.............B............Q|
##############################
##############################
##############################`, { arena: 1, B: ['bossOracle'], q: ['oraRelay', { s: -1 }], Q: ['oraRelay', { s: 1 }] }];
const ORA_PAT = ['', 'PSPPS', 'QSQW', 'LQLP'], ORA_Y = 66, ORA_SOCK = 36;              // P guess ×2, Q path of three, S bars, W columns, L lap · hover height below the arena's top · relay socket above the floor
const ORA_RAIL = [[52, -62], [130, -50], [350, -50], [428, -62]];                   // the grind rail of phase 3, from the arena's left edge and the floor
let oraX = 0, oraYy = 0, oraS = 0;                    // last oraGuess: where the hero's centre will be, and the wall (-1|1) he is about to run into
function oraGuess(W, P, s) {
  const A = arenaOf(W), F = A.y1 - 3 * T; let x = P.x + 5 + clamp(P.vx, -335, 335) * s, y = P.y + 8; oraS = x < A.x0 + 18 ? -1 : x > A.x1 - 18 ? 1 : 0; x = clamp(x, A.x0 + 21, A.x1 - 21);
  if (P.rail) { const r = RL.find(o => o.id === P.rail); if (r) y = railY(r, clamp(x, r.x + 1, r.x + r.w - 1)) - 7; } else if (!P.ground) y = Math.min(y + P.vy * s + 460 * s * s, F - 7);
  oraX = x; oraYy = clamp(y, A.y0 + 90, F - 7);
}
const oraLead = (e, s) => s + Math.min(.3, (e.dry || 0) * .07);
const oraLit = (W, s) => W.ents.find(o => o.t === 'oraRelay' && o.s === s && o.on);
const oraWipe = W => { for (const o of W.ents) if (!o.dead && (o.t === 'oraMark' || o.t === 'oraBar' || o.t === 'oraCol')) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, Math.min(o.y + o.h / 2, arenaOf(W).y1 - 60)); } };
const oraRails = (W, on) => { const A = arenaOf(W), F = A.y1 - 3 * T; for (const o of W.ents) if (o.t === 'rail' && o.ora) o.dead = 1; if (on) { spawn(W, 'rail', A.x0 + 52, F - 62, { w: 376, h: 14, ora: 1, boss: 1, pts: ORA_RAIL.map(q => [A.x0 + q[0], F + q[1]]) }); emit(W, 'load', (A.x0 + A.x1) / 2, F - 50); } };
EN.oraRelay = { kind: 'trig', w: 10, h: 80, make(e, L, c) { e.x = e.s < 0 ? c * T : (c + 1) * T - 10; e.on = 1; e.wake = 40 * T; }, upd(W, e) { e.tm += DT; if (e.st && e.tm > .6) e.st = 0; } };      // socket of the wall: st 1 = just hit
// a guess. st 0 follows your future (e.warn s) · 1 locked, line shown (e.lead s: exactly how far ahead it looked) · 2 beam .16 s, afterglow to .4 s · rl ±1 = it sits on a LIT relay
EN.oraMark = {
  kind: 'haz', w: 10, h: 15, m: 99, boss: 1,
  upd(W, e, P) {
    const b = bossOf(W), A = arenaOf(W), F = A.y1 - 3 * T; if (!b) { e.dead = 1; return; } e.tm += DT;
    if (e.st === 0) {
      oraGuess(W, P, e.lead); let s = oraS && oraLit(W, oraS) ? oraS : 0; if (s) { e.gs = s; e.gt = .2; } else if (e.gt > 0 && (e.gt -= DT) > 0 && P.st === 'play' && oraLit(W, e.gs)) s = e.gs; const tx = s ? (s < 0 ? A.x0 + 21 : A.x1 - 21) : oraX, ty = s ? F - ORA_SOCK : oraYy, k = e.tm >= e.warn ? 1e5 : 900 * DT; e.x = toward(e.x, tx - 5, k); e.y = toward(e.y, ty - 7, k); e.rl = s;
      if (e.tm >= e.warn) { e.st = 1; e.tm = 0; emit(W, s ? 'orbBack' : 'tick', e.x + 5, e.y + 7); }
    } else if (e.st === 1) { if (e.tm >= e.lead) { e.st = 2; e.tm = 0; emit(W, 'laser', e.x + 5, e.y + 7, { st: 2 }); if (e.rl && oraLit(W, e.rl)) oraOver(W, b, e); } }
    else { if (e.tm > .4) e.dead = 1; if (e.tm > .16 || e.rl) return; const ox = b.x + 28, oy = b.y + 28, dx = e.x + 5 - ox, dy = e.y + 7 - oy, l = Math.hypot(dx, dy) || 1, sx = dx / l, cy = dy / l, X = P.x + 5 - ox, Y = P.y + 8 - oy, u = X * sx + Y * cy; if (Math.hypot(P.x - e.x, P.y - e.y) < 17 || u > 30 && u < l && Math.abs(X * cy - Y * sx) < 2 + 4 * Math.abs(cy) + 6 * Math.abs(sx)) { if (hurt(W, 'beam', e.x + 5)) { b.smug = 1.2; b.mis = 0; } } else if (e.tm < DT * 1.5 && !(b.smug > 0)) b.mis = .6; }
  },
};
// both relays are lit (the one just burnt out rests until the next volley is over). In phase 2 they take turns, and the change shows as soon as a volley is over
const oraTurn = (W, b, s) => { b.lit = s; for (const o of W.ents) if (o.t === 'oraRelay') { const on = (b.ph || 1) !== 2 || o.s === s ? 1 : 0; if (on && !o.on) emit(W, 'orbBack', o.x + 5, o.y + 40); o.on = on; } };
function oraOver(W, b, m) { const A = arenaOf(W), r = oraLit(W, m.rl); oraTurn(W, b, -m.rl); b.dry = 0; r.on = 0; r.st = 1; r.tm = 0; const x = m.x + 5, y = m.y + 7, bx = b.x + 28, by = b.y + 28; oraWipe(W); if (b.ph === 3) oraRails(W, 0); b.st = 6; b.tm = 0; b.vy = 0; b.hitT = 0; bossDmg(W, b, 1, bx, b.y); b.hitT = .35; emit(W, 'crush', x, y); emit(W, 'zap', x, y, { pts: [x, y, (x + bx) / 2, Math.min(y, by) - 20, bx, by], n: 1 }); }
// a bar of light that sweeps the room. hi 0: 26 px tall, jump it · hi 1: from the ceiling to 32 px above the floor, stay down
EN.oraBar = { kind: 'haz', w: 10, h: 26, m: 2, boss: 1, upd(W, e) { const A = arenaOf(W), t0 = e.tm; if (!t0) emit(W, 'laserOff', e.x + 5, e.y + 16, { st: 1 }); e.tm += DT; if (e.tm < e.warn) return; if (t0 < e.warn) { e.st = 1; emit(W, 'laser', e.x + 5, e.y + e.h - 10, { st: 2 }); } e.x += e.dir * 165 * DT; if (e.dir > 0 ? e.x > A.x1 - 28 : e.x < A.x0 + 18) { e.dead = 1; emit(W, 'laserOff', e.x + 5, e.y + e.h - 10, { st: 0 }); } }, hit(W, e) { if (e.st) hurt(W, 'laser', e.x + 5 - e.dir * 4); } };
// a column from gantry to floor. st 0 marked (e.warn) · 1 burning .28 s · 2 afterglow .25 s
EN.oraCol = { kind: 'haz', w: 26, h: 160, m: 3, boss: 1, upd(W, e) { e.tm += DT; const k = e.tm - e.warn; if (k > 0 && !e.st) { e.st = 1; if (e.snd) emit(W, 'laser', e.x + 13, e.y + e.h, { st: 2 }); } if (k > .28) e.st = 2; if (k > .53) e.dead = 1; }, hit(W, e) { if (e.st === 1) hurt(W, 'laser', e.x + 13); } };
EN.bossOracle = {
  kind: 'boss', name: 'O.R.A.C.L.E.', title: 'It Knew You Would Come', w: 56, h: 46, hp: 8, m: 2,
  upd(W, e, P) {
    const A = arenaOf(W), F = A.y1 - 3 * T, C = (A.x0 + A.x1) / 2, yT = A.y0 + ORA_Y, yB = F - e.h, ph = e.ph || 1, cx = e.x + 28; bossPen(W, P);
    if (e.go === undefined) { e.go = 0; e.y = yT; e.x = C - 28; e.n = 0; e.lit = 1; e.fd = 1; }
    if (bossIdle(W, e)) { if (e.dying) { e.vy = Math.min(e.vy + 500 * DT, 260); e.y = Math.min(yB, e.y + e.vy * DT); } else { e.x = C - 28 + Math.sin(W.t * .7) * 40; e.y = yT; } return; }
    bossMercy(W, e, P, 110, 2); if (!e.go) { e.go = 1; e.st = 0; e.tm = -1; emit(W, 'roar', cx, e.y + 23); } e.tm += DT; if (e.mis > 0) e.mis -= DT; if (e.smug > 0) e.smug -= DT; const st = e.st, next = (s, t) => { e.st = s; e.tm = t || 0; }, home = clamp(C + (P.x + 5 - C) * .55, A.x0 + 100, A.x1 - 100) - 28;
    const go = (x, y, sp, ac) => { e.vx = toward(e.vx, clamp((x - e.x) * 4, -sp, sp), ac * DT); e.vy = toward(e.vy, clamp((y - e.y) * 4, -sp, sp), ac * DT); e.x += e.vx * DT; e.y += e.vy * DT; };
    e.dir = faceP(e, P);
    if (st === 0) {
      go(home, yT, 70 + ph * 20, 400); if (e.tm < .75 - ph * .1) return; const k0 = ORA_PAT[ph][e.n++ % ORA_PAT[ph].length], k = ph < 3 && e.n > 6 ? ORA_PAT[ph][0] : k0, far = P.x + 5 < C ? 1 : -1; e.c = 0; e.k = k;
      const mark = (lead, warn, i) => { oraGuess(W, P, lead); spawn(W, 'oraMark', P.x, P.y, { boss: 1, lead, warn, k: i, rl: 0 }); };
      if (k === 'P') { next(1); mark(oraLead(e, .6), .95, 0); e.du = 2; } else if (k === 'Q') { next(1); e.c = 1; for (let i = 0; i < 3; i++) mark(oraLead(e, .5 + i * .25), 1.1, i); e.du = 2.5; }
      else if (k === 'S') { next(2); const q = ph === 1 ? [0, 0] : [0, 1, 0]; q.forEach((hi, i) => spawn(W, 'oraBar', far > 0 ? A.x1 - 28 : A.x0 + 18, hi ? A.y0 + 20 : F - 26, { boss: 1, dir: -far, hi, h: hi ? F - 32 - A.y0 - 20 : 26, warn: .85 + i * .95, k: i })); e.du = .85 + q.length * .95 + 1.9; }
      else if (k === 'W') { next(3); const o = rnd(W) < .5 ? 0 : 1; for (let i = 0; i < 8; i++) spawn(W, 'oraCol', A.x0 + 28 + i * 60.5 - 13, F - 160, { boss: 1, warn: 1.05 + (i + o) % 2 * .85, k: i, snd: i === 3 || i === 4 ? 1 : 0 }); e.du = 2.5; }
      else { next(4); e.s = -far; emit(W, 'roar', cx, e.y + 23); }           // starts down the wall that is farther from you
      emit(W, k === 'L' ? 'rumble' : 'snort', cx, e.y + 30);
    } else if (st === 1) { if (e.tm < 1) go(home, yT, 80, 400); if (e.k === 'P' && !e.c && e.tm > 1.75) { e.c = 1; spawn(W, 'oraMark', P.x, P.y, { boss: 1, lead: oraLead(e, .6), warn: .6, k: 0, rl: 0 }); e.du = 3.3; } if (e.tm > e.du) { e.dry = (e.dry || 0) + 1; oraTurn(W, e, -e.lit); next(0); } }
    else if (st === 2 || st === 3) { go(home, yT, 60, 300); if (e.tm > e.du || st === 2 && e.tm > .5 && !W.ents.some(o => o.t === 'oraBar' && !o.dead && (!o.st || (P.x - o.x) * o.dir > -24))) next(0); }      // the last bar is behind you: go on
    else if (st === 4) { const xs = e.s > 0 ? A.x0 + 18 : A.x1 - 74; go(xs, yT, 300, 900); if (e.tm > .7 && Math.abs(e.x - xs) < 4) { e.fd -= DT / .2; if (e.fd <= 0) { next(5); e.wp = 0; e.fd = 0; e.x = e.px = xs; e.y = e.py = yB; e.vx = e.vy = 0; emit(W, 'rumble', xs + 28, F); } } }      // to the end of the gantry and into the hatch
    else if (st === 5) {                           // wp 0 behind the wall, the hatch at the floor flashes .6 s · 1 thunders across · 2 into the other hatch · 3 comes out at the top
      const xe = e.s > 0 ? A.x1 - 74 : A.x0 + 18;
      if (e.wp === 0) { if (e.tm > .6) { e.wp = 1; e.sp = 90; emit(W, 'screech', e.x + 28, e.y + 10); emit(W, 'thud', e.x + 28, F, { big: 1 }); } }
      else if (e.wp === 1) { e.fd = Math.min(1, e.fd + DT / .15); e.sp = Math.min(245, e.sp + 420 * DT); e.vx = e.s * e.sp; e.x = toward(e.x, xe, e.sp * DT); if (e.x === xe) { e.wp = 2; e.tm = 0; e.vx = 0; emit(W, 'thud', e.x + 28, F, { big: 1 }); } }
      else if (e.wp === 2) { e.fd = Math.max(0, e.fd - DT / .12); if (e.tm > .6) { e.wp = 3; e.x = e.px = xe; e.y = e.py = yT; } }
      else { e.fd += DT / .25; if (e.fd >= 1) { e.fd = 1; next(0); } }
    } else if (st === 6) { e.vx = 0; e.vy = Math.min(e.vy + 700 * DT, 330); e.y = Math.min(yB, e.y + e.vy * DT); if (e.y >= yB) { next(7); e.vy = 0; emit(W, 'crush', cx, F); } }
    else if (st === 7) { if (e.tm > 3.4) next(8); }
    else if (st === 8) { go(home, yT, 170, 600); if (e.tm > 1.2) { if (e.newPh) { e.newPh = 0; e.n = 0; oraTurn(W, e, e.lit); next(9); emit(W, 'roar', cx, e.y + 23); } else { if (ph === 3) oraRails(W, 1); next(0); } } }
    else if (st === 9) { go(C - 28, yT, 120, 500); if (ph === 3 && e.tm > .9 && !e.r3) { e.r3 = 1; oraRails(W, 1); } if (e.tm > 1.9) next(0); }
  },
  contact(W, e, how, P) {
    if (e.dying || e.fd < .7) return 1; const open = e.st === 7 || e.st === 6; if (how === 'touch' && P.roll > 0) how = 'dash';
    const hit = n => { const d = bossDmg(W, e, n, P.x + 5, e.y); if (d && !e.dying) { if (e.st !== 7 && e.st !== 6) { oraWipe(W); if (e.ph === 3) oraRails(W, 0); } e.st = 8; e.tm = 0; e.vx = e.vy = 0; } return d; };
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) { if (how === 'shell') hit(1); else bossDmg(W, e, .5); } else emit(W, 'clank', clamp(P.x, e.x, e.x + 56), e.y + 40); return 1; }
    if (how === 'stomp' || how === 'pound') { if (open) hit(1); else if (e.hitT <= 0) emit(W, 'clank', P.x + 5, e.y); bounceBoss(W, P, e, 320); return 1; }
    if (how === 'over' || how === 'dash' && open) { hit(1); P.dashT = 0; P.vx = faceP(e, P) * 180; P.vy = -170; P.lock = .15; P.dashN = 1; return 1; }
    if (open || e.hitT > .3 || e.st !== 5) return 1; if (boxHit(P, e, 6)) hurt(W, 'boss', e.x + 28); return 1;
  },
};
