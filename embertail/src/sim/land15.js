// ============================================================================
// sim/land15.js : PRISM PALACE (world 15, theme mirror)
//   foes      shardling (bursts into two skating splinters) · mimic (walks your steps the other way round) ·
//             prism (splits light, sweeps a beam) · knightlet (glass shield towards you)
//   captain   capReflect  THE REFLECTION · guardian  bossVitrea  QUEEN VITREA
// Options, sizes and every state number are listed in docs/land_mirror.md
// ============================================================================
const mirsNear = (W, e, n = 16) => Math.abs(W.P.x - e.x) < n * T;
const mirsThaw = e => { if ((e.fo || 0) === (e.f0 || 0)) return 0; e.f0 = e.fo; return 1; };                    // true once after a thaw: nothing ever resumes in the middle of an attack
const mirsUp = (W, e) => { e.up = flowAt(W, e.x + e.w / 2, e.y + e.h / 2) === FL_ANTI ? 1 : 0; if (e.up) { flipE(W, e); MIR = 1; } };   // step a walker on an upside-down ceiling in the mirrored frame…
const mirsDn = (W, e) => { if (MIR) { MIR = 0; flipE(W, e); } };                                               // …and back, so everything after it sees the real world again
// light: a = angle in radians (0 right, clockwise). mirsRay = how far it gets, mirsLit = does it touch Cinder
function mirsRay(W, x, y, a, max) { const dx = Math.cos(a) * 4, dy = Math.sin(a) * 4; let n = 0; while (n < max && freeAt(W, x + dx - 1, y + dy - 1, 2, 2)) { x += dx; y += dy; n += 4; } return n; }
function mirsLit(P, x, y, a, l, r) { const c = Math.cos(a), s = Math.sin(a), dx = P.x + 5 - x, dy = P.y + 8 - y, u = dx * c + dy * s; return u > -2 && u < l + 3 && Math.abs(dx * s - dy * c) < r + 4 * Math.abs(s) + 6 * Math.abs(c); }

// ---------------------------------------------------------------- SHARDLING  strolls. A stomp sends one splinter each way, a dash sends both ahead of you, a pound grinds it to dust
EN.shardling = {
  kind: 'foe', walker: 1, w: 14, h: 14, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 150,
  make(e) { e.sp = e.sp || 32; e.hot = e.hot || 1; e.v = e.v || 150; if (e.edge === undefined) e.edge = 1; }, init(W, e) { if (e.d && !e.w0) { e.dir = e.d; e.w0 = 1; } },
  upd(W, e) { walk(W, e, e.sp, e.edge); },
  contact(W, e, how, P) {
    if (how === 'stomp') { bounceOff(W, P, e.y); emit(W, 'stomp', e.x + 7, e.y, { n: W.combo + 1 }); mirsBurst(W, e, 'stomp', 0); return 1; }
    if (how === 'dash') { P.dashN = dashMax(W); mirsBurst(W, e, 'dash', P.dx ? sgn(P.dx) : 0); return 1; }
    return 0;
  },
};
// d = 0: one splinter to each side, ±1: both that way
function mirsBurst(W, e, how, d, one) {
  killFoe(W, e, how); emit(W, 'shatter', e.x + 7, e.y + 7, { w: 14, h: 14 }); const up = flowAt(W, e.x + 7, e.y + 7) === FL_ANTI ? 1 : 0;
  for (let k = one ? 1 : 0; k < 2; k++) spawn(W, 'splinter', e.x + 2, e.y + 3, { dir: d || (k ? 1 : -1), vx: d ? d * (k ? 300 : 258) : k ? 55 : -55, vy: (d && k ? -212 : -195) * (up ? -1 : 1), up, hot: e.hot, v: d && how === 'dash' ? e.v + 100 : e.v, k });      // dashed glass is faster than you: it stays ahead
}
// splinter: 0 tumbling through the air for .4 s, harmless · 1 skating, cuts Cinder and every small foe in its way · 2 dull, melts away
EN.splinter = {
  kind: 'haz', w: 10, h: 7, m: 1,
  upd(W, e, P) {
    e.tm += DT; if (e.st === 2) { if (e.tm > .3) e.dead = 1; return; }
    const sp = e.st ? e.v * (1 - .45 * Math.min(1, e.tm / e.hot)) : Math.abs(e.vx); mirsUp(W, e); const b = moveX(W, e, e.dir * sp * DT); fallE(W, e, e.dir * sp * DT); mirsDn(W, e); e.vx = e.dir * sp;
    if (b) { e.dead = 1; emit(W, 'shatter', e.x + 5, e.y + 4, { w: 8, h: 7 }); return; }
    if (e.st === 0) { if (e.gr && e.tm > .4) { e.st = 1; e.tm = 0; if (mirsNear(W, e)) emit(W, 'crackle', e.x + 5, e.y + 4); } return; }
    if (e.tm > e.hot) { e.st = 2; e.tm = 0; return; }
    for (const o of W.ents) { if (o === e || !o.aw || o.dead || !boxHit(e, o)) continue; const df = EN[o.t]; if (df.kind !== 'foe' || df.big || (o.t === 'snap' || o.t === 'skipper') && df.contact(W, o, 'x', P)) continue; if (o.t === 'knightlet' && mirsGuard(o, -e.dir)) { e.dead = 1; emit(W, 'clank', e.x + 5, e.y); return; } if (o.t === 'shardling' && !(o.fz > 0)) mirsBurst(W, o, 'shatter', e.dir, 1); else if (o.t === 'mimic' && !(o.fz > 0)) mirsCrack(W, o, 'shatter'); else killFoe(W, o, 'shatter'); }
  },
  hit(W, e, P) { if (e.st !== 1) return; if (P.dashT > 0 || P.over > 0 || P.roll > 0) { e.dead = 1; emit(W, 'shatter', e.x + 5, e.y + 4, { w: 8, h: 7 }); return; } hurt(W, 'splinter', e.x + 5); },
};
// ---------------------------------------------------------------- MIMIC  0 a sleeping mirror · 1 wakes (tell) · 2 walks your steps the other way round · 3 dazed by a blow. Two blows shatter it, one trap does
EN.mimic = {
  kind: 'foe', w: 14, h: 16, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 300,
  make(e) { e.rng = e.rng || 11; e.k = e.k || 1; e.max = e.max || 200; e.tell = Math.max(.4, e.tell || .5); },
  upd(W, e, P) {
    e.tm += DT; if (mirsThaw(e)) { e.st = 0; e.tm = 0; } const ax = Math.abs(P.x + 5 - e.x - 7), ay = Math.abs(P.y + 8 - e.y - 8), v = e.st === 2 ? clamp(-(P.x - P.px) / DT * e.k, -e.max, e.max) : 0;
    if (e.st === 0) { if (e.tm > .3 && P.st === 'play' && ax < e.rng * T && ay < 9 * T) { e.st = 1; e.tm = 0; emit(W, 'unstone', e.x + 7, e.y + 8); } }
    else if (e.st === 1) { if (e.tm > e.tell) { e.st = 2; e.tm = 0; } }
    else if (e.st === 2) { if (ax > (e.rng + 12) * T || ay > 13 * T) { e.st = 0; e.tm = 0; } }
    else if (e.tm > .7) { e.st = 2; e.tm = 0; }
    mirsUp(W, e); let dx = P.st === 'play' ? v * DT : 0;
    if (dx && e.edge && e.gr && !e.slope) { const c = Math.floor((dx > 0 ? e.x + e.w + dx : e.x + dx) / T), r = Math.floor((e.y + e.h + 2) / T); if (!sol(W, c, r) && !oneway(W, c, r) && !isSlope(tAt(W, c, r)) && !isSlope(tAt(W, c, r - 1))) dx = 0; }
    if (e.jump && e.st === 2 && e.gr && P.jumping && P.vy * P.grav < -240 && !e.hp0) { e.vy = -(e.jump > 1 ? e.jump : 300); e.gr = 0; } e.hp0 = P.jumping;
    e.vx = moveX(W, e, dx) ? 0 : dx / DT; if (Math.abs(e.vx) > 4) e.dir = sgn(e.vx); fallE(W, e, dx); const y = e.y; mirsDn(W, e);
    if (e.dead || y > W.h * T || mirsTrap(W, e)) { e.dead = 0; killFoe(W, e, 'lure'); for (let k = 0; k < 2; k++) spawn(W, 'spark', e.x + 3, Math.min(e.y, W.h * T - 20), { vx: (k - .5) * 90, vy: -220 }); }
  },
  contact(W, e, how, P) {
    if (how === 'over' || how === 'pound') return 0; const last = e.cr; if (e.st === 3 && (how === 'touch' || e.tm < .12)) return 1;
    if (how === 'stomp') { bounceOff(W, P, e.y); emit(W, 'stomp', e.x + 7, e.y, { n: W.combo + 1 }); mirsCrack(W, e, 'stomp'); return 1; }
    if (how === 'dash') { mirsCrack(W, e, 'dash'); P.dashN = dashMax(W); if (!last) { const s = -faceP(e, P); P.dashT = 0; P.vx = -s * 190; P.vy = -130 * P.grav; P.lock = .14; } return 1; }
    return 0;
  },
  shot(W, e, s) { if (s.k === 'frost') return 0; mirsCrack(W, e, 'plasma'); return 1; },
};
function mirsCrack(W, e, how) { if (e.cr) return killFoe(W, e, how); e.cr = 1; e.st = 3; e.tm = 0; e.vx = 0; addCombo(W, how, e.x + 7, e.y, 100, 4); emit(W, 'clank', e.x + 7, e.y + 4); emit(W, 'crackle', e.x + 7, e.y + 8); }
// anything in the level that would hurt Cinder shatters a mimic: spikes, lava, lasers, saws, crushers, blades, a prism's beam
function mirsTrap(W, e) {
  const x = e.x + 7, y = e.y + 8; if (TF[tAt(W, Math.floor(x / T), Math.floor((e.up ? e.y + 3 : e.y + 13) / T))] & F_HURT) return 1;
  for (const o of W.ents) {
    if (!o.aw || o.dead) continue;
    if (o.t === 'laser') { if (o.st === 2) { const [dx, dy] = LZD[o.d], n = o.len * T; if (boxHit(e, { x: dx < 0 ? o.x - n : dx > 0 ? o.x + T : o.x + 5, y: dy < 0 ? o.y - n : dy > 0 ? o.y + T : o.y + 5, w: dx ? n : 6, h: dy ? n : 6 })) return 1; } }
    else if (o.t === 'saw') { const [a, b] = sawPos(W, o); if (Math.hypot(a - x, b - y) < o.r + 5) return 1; }
    else if (o.t === 'pendulum') { const a = pendA(W, o); if (Math.hypot(o.x + 8 + Math.sin(a) * o.len - x, o.y + 2 + Math.cos(a) * o.len - y) < 16) return 1; }
    else if (o.t === 'crusher') { if (o.st === 1 && o.vy > 30 && boxHit(e, o)) return 1; }
    else if (o.t === 'prism' && o.st === 2 && !(o.fz > 0)) { if (mirsLit({ x: e.x + 2, y: e.y }, o.x + 8, mirsPy(o), o.ang, o.bl, 2)) return 1; }
  } return 0;
}
// ---------------------------------------------------------------- PRISM  0 resting · 1 charging, a thin line shows where it starts · 2 beam on, turning. Runs on the world's clock
// a = first angle above the horizon in degrees, sw = how far it turns (+ up, - down). lit 1|2 = a laser passes through (about to burn | burning) and leaves as three
const mirsPy = e => e.y + (e.up ? 13 : 9);
EN.prism = {
  kind: 'foe', dyn: 1, w: 16, h: 22, stomp: 1, dash: 1, fire: 0, frz: 1, pts: 250,
  make(e, L, c, r) { e.per = e.per || 2.4; e.ph = e.ph || 0; e.tell = Math.max(.6, e.tell || .85); e.dur = e.dur || 1.5; if (e.a === undefined) e.a = 0; if (e.sw === undefined) e.sw = 75; e.len = e.len || 6; if (e.fan === undefined) e.fan = 35; if (e.up) e.y = r * T; if (e.d) e.dir = e.d; e.ang = 0; e.bl = 0; e.lit = 0; e.li = 0; },
  init(W, e) { if (e.li) return; e.li = -1; for (const o of W.L.ents) if (o.t === 'laser') { const [dx, dy] = LZD[o.d], ax = o.x + 8 - e.x - 8, ay = o.y + 8 - mirsPy(e); if (dx ? Math.abs(ay) < 12 && -ax * dx > 0 : Math.abs(ax) < 8 && -ay * dy > 0) { e.li = o.id; e.la = Math.atan2(dy, dx); e.ld = Math.abs(dx ? ax : ay) - 8; break; } } },
  upd(W, e, P) {
    if (!e.up) fallE(W, e); if (e.fl > 0) e.fl -= DT; const x = e.x + 8, y = mirsPy(e), cy = e.per + e.tell + e.dur, now = foeT(W, e) + e.ph; if (mirsThaw(e)) e.of = now;
    const k = ((now - (e.of || 0)) % cy + cy) % cy, st = e.mute || k < e.per ? 0 : k < e.per + e.tell ? 1 : 2;
    if (st !== e.st) { if (st === 1 || !e.st) e.dir = e.d || faceP(e, P); e.st = st; if (mirsNear(W, e) && !e.mute) emit(W, st === 2 ? 'laser' : st ? 'crackle' : 'laserOff', x, y, { st }); }
    if (st) { const q = st < 2 ? 0 : (k - e.per - e.tell) / e.dur, A = (e.a + e.sw * q) * Math.PI / 180 * (e.up ? -1 : 1); e.ang = e.dir > 0 ? -A : Math.PI + A; e.bl = mirsRay(W, x, y, e.ang, e.len * T); if (st === 2 && P.st === 'play' && mirsLit(P, x, y, e.ang, e.bl, 2)) hurt(W, 'laser', x); }
    e.lit = 0; if (e.li > 0) { const o = W.ents.find(q => q.id === e.li); if (o && o.aw && o.st && o.len * T >= e.ld) { e.lit = o.st; for (const s of [-1, 1]) { const a = e.la + s * e.fan * Math.PI / 180, l = mirsRay(W, x, y, a, 14 * T); if (s < 0) e.l1 = l; else e.l2 = l; if (o.st === 2 && P.st === 'play' && mirsLit(P, x, y, a, l, 2)) hurt(W, 'laser', x); } } }
  },
  shot(W, e, s) {
    if (s.k === 'frost') return 0; const d = sgn(s.vx) || 1, x = d > 0 ? e.x + e.w + 2 : e.x - 10, y = clamp(s.y, e.y + 2, e.y + 12); let n = 0; for (const o of W.ents) if (o.t === 'shot') n++;
    if (n > 8 || !freeAt(W, x, y, 8, 8)) { emit(W, 'clank', e.x + 8, y); return 1; } e.fl = .3; for (const vy of [-215, -70, 90]) spawn(W, 'shot', x, y, { k: 'plasma', vx: d * (vy < -100 ? 225 : 265), vy }); W.comboT = Math.max(W.comboT, .5); emit(W, 'shoot', e.x + 8, y, { k: 'plasma', d }); return 1;
  },
};
// ---------------------------------------------------------------- KNIGHTLET  0 on guard · 1 lance back (tell) · 2 thrust · 3 winded, shield down · 4 shield shattered, stunned · 5 no shield, no courage: runs from you
const mirsGuard = (e, side) => e.sh && e.st < 3 && side === e.dir && !(e.fz > 0);                             // does the shield cover this side (-1 left, 1 right)?
EN.knightlet = {
  kind: 'foe', w: 14, h: 16, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 250,
  make(e) { e.sp = e.sp || 24; e.rng = e.rng || 8; e.tell = Math.max(.4, e.tell || .5); e.turn = e.turn || .65; e.rest = e.rest || .9; e.sh = 1; }, init(W, e) { if (e.d && !e.w0) { e.dir = e.d; e.w0 = 1; } },
  upd(W, e, P) {
    e.tm += DT; if (e.cd > 0) e.cd -= DT; if (e.ck > 0) e.ck -= DT; if (mirsThaw(e) && (e.st === 1 || e.st === 2)) { e.st = 0; e.tm = 0; e.cd = .5; }
    const dx = P.x + 5 - e.x - 7, ax = Math.abs(dx), sees = P.st === 'play' && ax < e.rng * T && Math.abs(P.y + 8 - e.y - 8) < 3 * T, level = Math.abs(P.y + 8 - e.y - 8) < 22; let v = 0;
    if (e.st === 0) {
      if (sees) { if (dx * e.dir < 0) { e.tn = (e.tn || 0) + DT; if (e.tn > e.turn) { e.dir *= -1; e.tn = 0; e.cd = Math.max(e.cd || 0, .25); } } else { e.tn = 0; if (ax > 30) v = e.sp * 1.3; if (e.gr && level && ax < 3.7 * T && !(e.cd > 0)) { e.st = 1; e.tm = 0; v = 0; emit(W, 'snort', e.x + 7, e.y); } } }
      else { e.tn = 0; v = e.sp; }
    } else if (e.st === 1) { if (e.tm > e.tell) { e.st = 2; e.tm = 0; emit(W, 'hop', e.x + 7, e.y + 14); } }
    else if (e.st === 2) { v = 235; if (e.tm > .3) { e.st = 3; e.tm = 0; } }
    else if (e.st === 3) { if (e.tm > e.rest) { e.st = 0; e.tm = 0; e.cd = .7; } }
    else if (e.st === 4) { v = e.tm < .12 ? -120 : 0; if (e.tm > .9) { e.st = 5; e.tm = 0; } }
    else { e.dir = dx > 0 ? -1 : 1; v = ax < 9 * T ? 74 : 0; }
    mirsUp(W, e); const s = v < 0 ? -e.dir : e.dir; let step = Math.abs(v) * s * DT;
    if (step && e.gr && !e.slope) { const c = Math.floor((s > 0 ? e.x + e.w + 1 : e.x - 1) / T), r = Math.floor((e.y + e.h + 2) / T); if (!sol(W, c, r) && !oneway(W, c, r) && !isSlope(tAt(W, c, r)) && !isSlope(tAt(W, c, r - 1))) { step = 0; if (e.st === 0 && !sees) e.dir *= -1; else if (e.st === 2) { e.st = 3; e.tm = 0; } } }
    e.vx = step / DT; if (moveX(W, e, step)) { if (e.st === 0 && !sees) e.dir *= -1; else if (e.st === 2) { e.st = 3; e.tm = 0; } } fallE(W, e, step); mirsDn(W, e);
  },
  contact(W, e, how, P) {
    if (how === 'over' || how === 'pound' || how === 'stomp') return 0; const side = faceP(e, P), g = mirsGuard(e, side);
    if (how === 'dash') { if (g) { e.sh = 0; e.st = 4; e.tm = 0; e.dir = side; P.dashN = dashMax(W); addCombo(W, 'dash', e.x + 7, e.y, 100, 5); emit(W, 'shatter', e.x + 7 + side * 8, e.y + 8, { w: 10, h: 14 }); return 1; } if (e.st === 4 && e.tm < .16) return 1; P.dashN = dashMax(W); killFoe(W, e, 'dash'); return 1; }
    if (g) { if (e.st === 2) return 0; P.vx = side * 165; P.lock = Math.max(P.lock, .09); if (!(e.ck > 0)) emit(W, 'clank', e.x + 7 + side * 8, e.y + 8); e.ck = .2; return 1; }
    if (e.st === 2 || e.st === 3 && side === e.dir || e.st === 4 || P.vx * side > -20) return 1; killFoe(W, e, 'kick'); emit(W, 'kick', e.x + 7, e.y + 8); return 1;                          // a nudge in the back tips it over
  },
  shot(W, e, s) { if (!mirsGuard(e, -sgn(s.vx))) return 0; emit(W, 'clank', e.x + 7 + e.dir * 8, e.y + 6); return 1; },
};
// ============================================================================
// THE REFLECTION (captain, 5 hp: two hits, then three): a vain copycat that cannot bear to be led.
// A glass Cinder on the other side of the hall that does everything you do, mirrored and half a second late (REF_LAG samples of 4 steps in e.q).
// Its skylights burn: a shaft is marked on ITS half 1.5 s ahead. Stand where the shaft would be on your half and it walks into the light and cracks (open 2.8 s).
//  st 0 mirroring · 1 steps out of the mirror, tail flaring (tell .75/.7 s) · 2 its own dash across the hall · 3 melts away .4 s · 4 forms again opposite you .55 s (harmless)
//     5 CRACKED, open 2.8 s · 6 phase change 1.7 s · 7 entrance 2 s (harmless) · 8 pounce at a ledge · 9 landed, catching its breath .55 s
// Phase 2: a second shaft on YOUR half, the dash comes back again, its pounds send waves. Meeting its own dash with yours cracks it too.
// ============================================================================
ARENAS.capReflect = [`
#............................#
#............................#
#............................#
#............................#
|............................|
|............................|
|............................|
|............................|
|...====..............====...|
|............................|
|............................|
|......................B.....|
##############################
##############################
##############################`, { arena: 1, B: ['capReflect'] }];
const REF_LAG = 16;                                // samples kept: 15 × 4 steps = half a second
const refF = W => arenaOf(W).y1 - 48;
// deal damage with our own phase borders (bossDmg counts in thirds). returns 0 none · 1 hit · 2 dying · 3 next phase
function mirsDmg(W, e, n, x, y, phase) {
  const max = EN[e.t].hp, p0 = e.ph, h0 = e.hp === undefined ? max : e.hp; e.ph = clamp(1 + Math.floor((max - h0 + n) / max * 3 + .001), 1, 3);
  if (!bossDmg(W, e, n, x, y)) { e.ph = p0; return 0; } if (e.dying) { e.ph = p0; return 2; }
  e.ph = phase(e.hp); if (e.ph === p0) return 1; emit(W, 'bossPhase', e.x + e.w / 2, e.y, { ph: e.ph }); return 3;
}
const mirsWipe = W => { for (const o of W.ents) if (!o.dead && EN[o.t].boss) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, o.y + o.h / 2); } };
function mirsBounce(W, P, e, vy) { bounceOff(W, P, e.y); const v = vy || 300; if (P.vy * P.grav > -v) P.vy = -v * P.grav; P.vx = (P.x + 5 < e.x + e.w / 2 ? -1 : 1) * 120; P.lock = .12; }
// light falling through a skylight: thin and pale while it warns, then a burning column. own 1 = meant for the Reflection, 0 = for you
EN.refshaft = {
  kind: 'haz', w: 36, h: 176, m: 99, boss: 1,
  upd(W, e, P) {
    const t0 = e.tm; e.tm += DT; if (t0 < e.warn && e.tm >= e.warn) emit(W, 'laser', e.x + 18, e.y + e.h, { st: 2 }); if (e.tm < e.warn) return; if (e.tm > e.warn + e.dur) { e.dead = 1; return; }
    const cx = e.x + e.w / 2, b = bossOf(W); if (b && b.st === 0 && Math.abs(b.x + b.w / 2 - cx) < e.w / 2 + 3) { refCrack(W, b); e.tm = Math.max(e.tm, e.warn + e.dur - .2); }
    if (e.tm < e.warn + e.dur - .12 && P.st === 'play' && Math.abs(P.x + 5 - cx) < e.w / 2 + 1) hurt(W, 'light', cx);
  },
};
EN.refbolt = { kind: 'haz', w: 9, h: 7, m: 1, boss: 1, upd(W, e) { e.tm += DT; e.x += e.vx * DT; if (e.tm > 4 || !freeAt(W, e.x + 2, e.y + 2, 5, 3)) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 3); } }, hit(W, e, P) { if (P.dashT > 0 || P.over > 0) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 3); return; } if (hurt(W, 'bolt', e.x + 4)) e.dead = 1; } };
function refCrack(W, e) { e.st = 5; e.tm = 0; e.vx = 0; e.da = e.pd = 0; emit(W, 'shatter', e.x + 7, e.y + 7, { w: 12, h: 15 }); emit(W, 'thud', e.x + 7, e.y + 15, { big: 1 }); W.comboT = Math.max(W.comboT, .8); }
function refHit(W, e, n, x, y) { const r = mirsDmg(W, e, n, x, y, h => h > 3 ? 1 : 2); if (r === 3) { mirsWipe(W); e.st = 6; e.tm = 0; e.n = 0; } else if (r === 1 && n >= 1) { e.st = 3; e.tm = 0; e.n = 0; } return r; }
// where it should stand now: your place half a second ago, seen in the glass
function refCopy(W, e, A, P) {
  if (P.cd > (e.cd0 || 0) + .1 && P.pow && P.pow !== 'cloak' && P.pow !== 'echo') e.sq = 1; e.cd0 = P.cd;
  if (!e.q || ++e.qk >= 4) { e.qk = 0; const b = (P.face > 0 ? 1 : 0) | (P.ground ? 2 : 0) | (P.dashT > 0 ? 4 : 0) | (P.pound === 2 ? 8 : 0) | (P.crouch ? 16 : 0) | (e.sq ? 32 : 0); e.sq = 0; e.q = (e.q ? e.q.slice(e.q.length >= REF_LAG * 3 ? 3 : 0) : []).concat(P.x + 5, P.y + 15, b); }      // never changed in place: snapshots share it
  const q = e.q, i = q.length > 3 ? 3 : 0, k = q.length >= REF_LAG * 3 ? e.qk / 4 : 0; return [clamp(A.x0 + A.x1 - lerp(q[0], q[i], k), A.x0 + 24, A.x1 - 24), lerp(q[1], q[i + 1], k), q[2]];
}
function refShow(e, x, y, b) { e.vx = (x - 7 - e.px) / DT; e.vy = clamp((y - 15 - e.py) / DT, -330, 330); e.x = x - 7; e.y = y - 15; e.dir = b & 1 ? -1 : 1; e.gr = b & 2 ? 1 : 0; e.da = b & 4 ? 1 : 0; e.pd = b & 8 ? 1 : 0; e.cw = b & 16 ? 1 : 0; }
function refShafts(W, e, A) {
  const mid = (A.x0 + A.x1) / 2, cx = e.x + 7, s = cx > mid ? 1 : -1, lo = 34, hi = (A.x1 - A.x0) / 2 - 36, u = (cx - mid) * s, d = 54 + rnd(W) * 34, ok = [u - d, u + d].filter(v => v > lo && v < hi), t = ok.length ? ok[Math.floor(rnd(W) * ok.length)] : u > 90 ? lo : hi;
  const add = (x, own, warn) => spawn(W, 'refshaft', x - 18, A.y0 + 16, { h: refF(W) - A.y0 - 16, own, warn, dur: .8, gx: A.x0 + A.x1 - x }); add(mid + s * t, 1, 1.5); if (e.ph > 1) add(clamp(W.P.x + 5, A.x0 + 36, A.x1 - 36), 0, 1.2); emit(W, 'crackle', mid + s * t, refF(W));
}
EN.capReflect = {
  kind: 'boss', name: 'The Reflection', title: 'Always Half a Second Behind', w: 14, h: 15, hp: 5, make(e) { e.wake = 60 * T; },
  upd(W, e, P) {
    const A = arenaOf(W), F = refF(W), C = (A.x0 + A.x1) / 2, on = P.st === 'play', [mx, my, mb] = on || !e.q ? refCopy(W, e, A, P) : [e.x + 7, e.y + 15, e.dir < 0 ? 1 : 0];
    if (bossIdle(W, e)) { if (e.dying) { e.st = 5; e.y = toward(e.y, F - 40, 26 * DT); } else if (P.x > A.x0 - 6 * T) { e.st = 7; refShow(e, mx, my, mb); } return; }      // it walks in from the far side as you walk in from yours
    e.tm += DT; const next = (s, t) => { e.st = s; e.tm = t || 0; }, cx = e.x + 7; if (!e.in) { e.in = 1; e.n = 0; next(7); }
    if (e.st === 7) { refShow(e, mx, my, mb); if (e.tm > 2) next(0); }
    else if (e.st === 0) {
      const pd = e.pd; refShow(e, mx, my, mb); if (!on) { e.tm = Math.min(e.tm, 0); return; }
      if (pd && !e.pd && e.gr) { emit(W, 'crush', cx, e.y + 15); if (e.ph > 1) for (const d of [-1, 1]) spawn(W, 'wave', e.x + 1 + d * 10, e.y, { vx: d * 125, dir: d }); }
      if (mb & 32 && !e.sh0) { let n = 0; for (const o of W.ents) if (o.t === 'refbolt') n++; if (n < 2) { spawn(W, 'refbolt', e.x + 3 + e.dir * 10, e.y + 4, { vx: e.dir * 115, dir: e.dir }); emit(W, 'spit', cx, e.y + 7); } } e.sh0 = mb & 32;
      if (e.tm > (e.n ? 3 : .5)) { if (e.n < 2) { e.n++; e.tm = 0; refShafts(W, e, A); } else if (e.n >= 2 && !W.ents.some(o => o.t === 'refshaft' || o.t === 'wave')) { e.n = 0; e.rep = e.ph > 1 ? 1 : 0; next(1); emit(W, 'snort', cx, e.y); } }
    } else if (e.st === 1) {
      e.vx = 0; e.da = e.pd = 0; fallE(W, e); const tl = e.rep === 2 ? .55 : e.ph > 1 ? .7 : .75; if (e.tm < tl - .3) e.dir = faceP(e, P); if (!e.gr) e.tm = Math.min(e.tm, .2);
      if (e.tm > tl) { if (e.rep !== 2 && P.y + 15 < F - 40 && P.ground) { next(8); e.vy = -430; e.gr = 0; e.vx = clamp((P.x + 5 - cx) / .72, -330, 330); emit(W, 'hop', cx, e.y + 15); } else { next(2); e.da = 1; emit(W, 'screech', cx, e.y + 6); } }
    } else if (e.st === 2) {
      e.vx = e.dir * (e.ph > 1 ? 320 : 290); e.x += e.vx * DT; fallE(W, e); if (e.dir > 0 ? e.x > A.x1 - 31 : e.x < A.x0 + 17) { e.x = clamp(e.x, A.x0 + 17, A.x1 - 31); e.da = 0; e.vx = 0; if (e.rep === 1) { e.rep = 2; next(1); emit(W, 'snort', cx, e.y); } else next(9); }
    } else if (e.st === 8) { e.x = clamp(e.x + e.vx * DT, A.x0 + 18, A.x1 - 32); fallE(W, e); if (e.gr) { next(9); emit(W, 'crush', cx, e.y + 15); if (e.ph > 1) for (const d of [-1, 1]) spawn(W, 'wave', e.x + 1 + d * 10, e.y, { vx: d * 125, dir: d }); } }
    else if (e.st === 9) { fallE(W, e); if (e.tm > .55) next(3); }
    else if (e.st === 3) { fallE(W, e); if (e.tm > .4) { next(4); emit(W, 'unstone', mx, my - 8); refShow(e, mx, my, mb); e.px = e.x; e.py = e.y; } }
    else if (e.st === 4) { refShow(e, mx, my, mb); if (e.tm > .55) next(0); }
    else if (e.st === 5) { fallE(W, e); if (e.tm > 2.8) { next(3); emit(W, 'crackle', cx, e.y + 7); } }
    else if (e.st === 6) { e.x += (C - 7 - e.x) * 3 * DT; e.y += (F - 74 - e.y) * 3 * DT; e.vy = 0; if (e.tm > .9 && !e.gift && P.hp < W.maxHp) { e.gift = 1; spawn(W, 'item', C - 7, F - 14, { k: 'berry', still: 1 }); } if (e.tm > 1.7) next(3); }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const st = e.st, open = st === 5, shot = how === 'shot' || how === 'frost' || how === 'shell'; if (st === 3 || st === 4 || st === 6 || st === 7) return shot ? 0 : 1;
    if (shot) { if (open) refHit(W, e, how === 'shell' ? 1 : .5, e.x + 7, e.y); else emit(W, 'clank', e.x + 7, e.y + 7); return 1; }
    if (how === 'stomp' || how === 'pound' || how === 'over') { if (open || how === 'over') refHit(W, e, 1, P.x + 5, e.y); else if (e.hitT <= 0) emit(W, 'clank', P.x + 5, e.y); mirsBounce(W, P, e); return 1; }
    if (how === 'dash') { const s = P.x + 5 < e.x + 7 ? -1 : 1; if (open) refHit(W, e, 1, e.x + 7, e.y + 7); else { emit(W, 'clank', e.x + 7, e.y + 7); if (st === 2) refCrack(W, e); } P.dashT = 0; P.vx = s * 185; P.vy = -160; P.lock = .15; P.dashN = dashMax(W); P.inv = Math.max(P.inv, .3); return 1; }
    if (open || e.hitT > .3) return 1; if (boxHit(P, e, 3)) hurt(W, 'boss', e.x + 7); return 1;
  },
};
// ============================================================================
// QUEEN VITREA (guardian, 9 hp, three phases of 3): performs for her own reflection and is outraged when somebody else uses her private doors.
// Three standing mirrors (vitglass). Each leads to the next one on its right, the last back to the first; she obeys the same rule.
// SHE IS ONLY EVER BEATEN THROUGH THE GLASS: when her face shows in a mirror, or while she stands in front of one and casts, come into THAT mirror
// (run in, or enter the mirror that leads there). She is shoved out on her nose: open 2.8 s. From the front her fan stops everything.
// After every hit (and at the start) her doors are shut for one number: the glass is frosted, you have to get through it on your own feet. Then they clear for two numbers.
//  st 0 inside the glass · 1 face in mirror m (tell .95/.8/.85 s) · 2 sweeps across the floor into the next mirror · 3 curtsey at a wall .55 s, then back
//     4 steps out in front of mirror m .45 s (harmless) · 5 casts (e.k F fan, L light, D deluge) · 6 waits for applause 1/.8/.6 s · 7 steps back in .35 s
//     9 shoved, tumbling .45 s · 10 on her knees, open 2.4 s · 12 hit: bursts into glitter .5 s · 13 beaten · 30 entrance 2.2 s · 31 phase change 2 s
// Phase 2: she shows her face in a wrong mirror first, and light runs from glass to glass (every other field of the floor burns, then the others).
// Phase 3: the upper half of the hall turns upside down (W.flow) and has mirrors of its own. Each mirror now leads to its own reflection. She sweeps along floor and ceiling at once;
//          the deluge burns your whole half: cross over. One of the three mirrors leads straight to her back.
// ============================================================================
ARENAS.bossVitrea = [`
################################
################################
################################
################################
|..............................|
|..............................|
|..............................|
|..............................|
|..............................|
|..............................|
|..............................|
|.....a........bB........c.....|
################################
################################
################################`, { arena: 1, B: ['bossVitrea'], a: ['vitglass', { k: 0 }], b: ['vitglass', { k: 1, ox: .5 }], c: ['vitglass', { k: 2 }] }];
const VIT_SHUT = ['', 'G', 'LG', 'GF'], VIT_OPEN = ['', 'FG', 'GFL', 'DGF'], VIT_TELL = [0, .95, .8, .85], VIT_SPD = [0, 205, 225, 232], VIT_LO = 5, VIT_HI = 9;
const vitC = W => arenaOf(W).y0 + 4 * T, vitF = W => arenaOf(W).y1 - 48;
const vitCast = b => b.st === 4 || b.st === 5 || b.st === 6;
const vitAt = (b, k, up) => !b.dying && b.m === k && (b.st === 1 && (b.ph === 3 || !up) || vitCast(b) && b.up === up);     // is she in this glass, or standing before it?
const vitGlass = (W, k, up) => W.ents.find(o => o.t === 'vitglass' && o.k === k && o.up === (up || 0) && !o.dead);
// rows down to n fall upwards. The border keeps its distance from the side you are on (6 rows), so no ordinary jump crosses it: glass and an upward dash do
function vitFlow(W, n) { if (!n) { W.flow = null; return; } const A = arenaOf(W), f = W.L.flow.slice(), c0 = A.x0 / T, r0 = Math.round(A.y0 / T); for (let r = 4; r <= n; r++) for (let c = 1; c < (A.x1 - A.x0) / T - 1; c++) f[(r0 + r) * W.w + c0 + c] = FL_ANTI; W.flow = f; }
// ---------------------------------------------------------------- her mirrors. sh 1 = shut (frosted, you walk past it) · gl 1 = going in now would send her flying · to = the mirror it leads to
EN.vitglass = {
  kind: 'trig', w: 16, h: 34, m: 0, make(e) { e.wake = 60 * T; e.up = e.up || 0; e.gl = 0; e.sh = 1; e.to = (e.k + 1) % 3; }, upd(W, e) { if (e.tm > 0) e.tm -= DT; else e.wq = 0; },
  hit(W, e, P) {
    const b = bossOf(W); if (W.arena === 1 && b && b.shut && P.st === 'play') { e.tm = .12; e.wq = 1; return; }                     // whoever stands before a frosted glass when it clears is not swallowed by surprise, unless it is the golden one he was waiting for
    if (e.tm > 0 && !(e.wq && e.gl)) { e.tm = .12; return; }                                                                       // one passage at a time: step out of the glass before it takes you again
    if (W.arena !== 1 || !b || b.dying || !b.in || b.st >= 30 || P.nt > 0 || P.st !== 'play' || P.grav * (e.up ? 1 : -1) > 0) return;
    if (vitAt(b, e.k, e.up)) { if (b.st === 1) { e.tm = .3; vitShove(W, b, P, e); } return; }
    const o = vitGlass(W, b.ph === 3 ? e.k : (e.k + 1) % 3, b.ph === 3 ? 1 - e.up : 0); if (!o) return; const fx = e.x + 8, fy = e.y + 17, x = o.x + 3, F = vitF(W), d = clamp(e.up ? P.y - vitC(W) : F - P.y - 15, .02, 30), y = o.up ? vitC(W) + d : F - 15 - d;
    if (o.up !== e.up) P.vy = -P.vy; P.x = P.px = x; P.y = P.py = y; P.nt = .34; o.tm = .34; o.wq = 0; P.inv = Math.max(P.inv, .28); P.ride = P.ground = P.coy = P.pound = P.jumping = P.cut = 0; P.dashN = dashMax(W); P.jets = 1;
    emit(W, 'portal', x + 5, y + 8, { fx, fy, far: 0 }); if (vitAt(b, o.k, o.up)) vitShove(W, b, P, o);
  },
};
function vitShove(W, b, P, g) {
  const d = sgn(P.vx) || P.face, x = g.x + 8; mirsWipe(W); b.st = 9; b.tm = 0; b.up = g.up; b.h = 28; b.x = clamp(x - 13 + d * 14, arenaOf(W).x0 + 18, arenaOf(W).x1 - 44); b.y = g.up ? vitC(W) : vitF(W) - 28; b.px = b.x; b.py = b.y; b.vx = d * 175; b.dir = d;
  P.inv = Math.max(P.inv, .5); P.vx *= .5; P.dashT = 0; addCombo(W, 'portal', x, b.y, 200, 6); emit(W, 'crush', x, b.y + 14); emit(W, 'shatter', x, b.y + 14, { w: 20, h: 30 });
}
// what every mirror shows right now
function vitShow(W, b, shut) { const p3 = b.ph === 3; for (const g of W.ents) if (g.t === 'vitglass') { g.to = p3 ? g.k : (g.k + 1) % 3; g.sh = shut ? 1 : 0; g.gl = !shut && (b.st === 1 && vitAt(b, g.k, g.up) || vitAt(b, g.to, p3 ? 1 - g.up : 0)) ? 1 : 0; } }
// ---------------------------------------------------------------- private hazards
EN.vitshard = { kind: 'haz', w: 9, h: 9, m: 1, boss: 1, upd(W, e) { e.tm += DT; e.x += e.vx * DT; e.y += e.vy * DT; if (e.tm > 5 || !freeAt(W, e.x + 3, e.y + 3, 3, 3)) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { spit: 1 }); } }, hit(W, e, P) { if (P.dashT > 0 || P.over > 0) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { spit: 1 }); return; } if (hurt(W, 'shard', e.x + 4)) e.dead = 1; } };
EN.vitray = {                                      // light along the floor between two mirrors: thin while it warns, burns .32 s. A hop at the right moment clears it
  kind: 'haz', h: 14, m: 0, boss: 1, upd(W, e) { const t0 = e.tm; e.tm += DT; if (t0 < e.warn && e.tm >= e.warn && e.snd) emit(W, 'laser', e.x + e.w / 2, e.y + 7, { st: 2 }); if (e.tm > e.warn + .4) e.dead = 1; },
  hit(W, e, P) { if (e.tm > e.warn && e.tm < e.warn + .32) hurt(W, 'laser', P.x + 5); },
};
EN.vitflood = {                                    // phase 3: your whole half of the hall is about to burn
  kind: 'haz', h: 58, m: 0, boss: 1, upd(W, e) { const t0 = e.tm; e.tm += DT; if (t0 < e.warn && e.tm >= e.warn) emit(W, 'laser', e.x + e.w / 2, e.y + 28, { st: 2 }); if (e.tm < e.warn && Math.floor(e.tm / .4) !== e.tk) { e.tk = Math.floor(e.tm / .4); emit(W, 'tick', W.P.x, W.P.y); } if (e.tm > e.warn + e.dur + .2) e.dead = 1; },
  hit(W, e, P) { if (e.tm > e.warn && e.tm < e.warn + e.dur) hurt(W, 'light', P.x + 5); },
};
EN.vittwin = {                                     // phase 3: her sweep on the other side of the looking glass
  kind: 'haz', w: 26, h: 32, m: 5, boss: 1, upd(W, e) { const b = bossOf(W); if (!b || b.st !== 2 && b.st !== 3) { e.dead = 1; return; } e.tm += DT; e.st = b.st; e.x = b.x; e.dir = b.dir; e.up = 1 - b.up; e.h = b.h; e.y = e.up ? vitC(W) : vitF(W) - e.h; },
  hit(W, e, P) { const v = P.vy * P.grav; if (v > 20 && (P.grav > 0 ? P.py + 15 <= e.y + 16 : P.py >= e.y + e.h - 16)) { emit(W, 'clank', P.x + 5, P.y + 8); mirsBounce(W, P, e); return; } hurt(W, 'boss', e.x + 13); },
};
// ---------------------------------------------------------------- the queen
function vitHit(W, e, n, x, y) { const r = mirsDmg(W, e, n, x, y, h => h > 6 ? 1 : h > 3 ? 2 : 3); if (r) { e.lk = 0; e.shut = 1; } if (r === 3) { mirsWipe(W); e.st = 31; e.tm = 0; e.n = e.o = 0; } else if (r === 1 && n >= 1) { e.st = 12; e.tm = 0; } return r; }
function vitPut(W, e, h) { const g = vitGlass(W, e.m, e.up); e.h = h; if (g) e.x = g.x - 5; e.y = e.up ? vitC(W) : vitF(W) - h; e.px = e.x; e.py = e.y; e.vx = e.vy = 0; }
function vitPick(W, not, near) { const c = []; for (let k = 0; k < 3; k++) { const g = vitGlass(W, k); if (k !== not && g && Math.abs(g.x + 8 - W.P.x - 5) > near) c.push(k); } return c.length ? c[Math.floor(rnd(W) * c.length)] : ((not || 0) + 1) % 3; }
EN.bossVitrea = {
  kind: 'boss', name: 'Queen Vitrea', title: 'Her Own Greatest Admirer', w: 26, h: 40, hp: 9,
  make(e) { e.wake = 60 * T; e.up = 0; }, init(W) { vitFlow(W, 0); },                                         // wakes off-screen, so a retry never starts upside down
  upd(W, e, P) {
    const A = arenaOf(W), F = vitF(W), C = (A.x0 + A.x1) / 2;
    vitShow(W, e, W.arena !== 1 || e.dying || !e.in || e.st >= 30 || e.shut); if (bossIdle(W, e)) { if (e.dying) { if (W.flow) vitFlow(W, 0); if (e.st !== 13) { e.st = 13; for (const o of W.ents) if (o.t === 'vitglass' && o.up) { o.dead = 1; emit(W, 'shatter', o.x + 8, o.y + 17, { w: 16, h: 34 }); } } e.y = toward(e.y, F - e.h, 170 * DT); } else e.y = F - e.h; return; }
    e.tm += DT; const ph = e.ph, px = P.x + 5, cx = e.x + 13, next = (s, t) => { e.st = s; e.tm = t || 0; }, foot = () => { e.y = e.up ? vitC(W) : F - e.h; };
    if (!e.in) { e.in = 1; e.n = e.o = e.lk = 0; e.shut = 1; next(30); e.dir = -faceP(e, P); }
    if (W.flow) { const n = P.grav < 0 ? VIT_HI : VIT_LO; if (n !== e.mid) { e.mid = n; vitFlow(W, n); } }
    const st = e.st;
    if (st === 30) { foot(); if (e.tm > 1.1 && e.dir !== faceP(e, P)) { e.dir = faceP(e, P); emit(W, 'roar', cx, e.y); } if (e.tm > 2.2) { next(0); emit(W, 'unstone', cx, e.y + 20); } }
    else if (st === 31) {
      e.h = 40; e.up = 0; e.x += (C - 13 - e.x) * 3 * DT; e.y += (F - 100 - e.y) * 3 * DT; e.dir = faceP(e, P);
      if (e.tm > .8 && P.hp < W.maxHp && e.gift !== ph) { e.gift = ph; spawn(W, 'item', C - 7, F - 14, { k: 'berry', still: 1 }); }
      if (ph === 3 && e.tm > 1 && !W.flow) { vitFlow(W, VIT_LO); e.mid = VIT_LO; for (let k = 0; k < 3; k++) { const g = vitGlass(W, k); spawn(W, 'vitglass', g.x, vitC(W), { k, up: 1, gl: 0, tm: .3 }); } emit(W, 'crush', C, F - 64); emit(W, 'shatter', C, F - 64, { w: 60, h: 10 }); }
      if (e.tm > 2) { next(0); emit(W, 'roar', cx, e.y + 20); }
    } else if (st === 0) {
      if (e.tm > .5 && P.st === 'play' && (e.tm > 2 || !W.ents.some(o => o.t === 'vitshard'))) {
        const q = e.lk ? VIT_OPEN[ph] : VIT_SHUT[ph], k = e.lk ? q[e.o++ % q.length] : q[e.n++ % q.length]; if (e.shut && e.lk) for (const g of W.ents) if (g.t === 'vitglass') emit(W, 'orbBack', g.x + 8, g.y + 17); e.shut = e.lk ? 0 : 1; e.lk = (e.lk + 1) % 3; e.k = k; const here = P.grav < 0 ? 1 : 0;
        if (k === 'G') { e.rep = 1; e.up = ph === 3 ? here : 0; e.m = vitPick(W, e.m, 40); e.fe = 0; if (ph === 2) { e.m2 = e.m; e.m = (e.m + 1 + Math.floor(rnd(W) * 2)) % 3; e.fe = 1; } vitPut(W, e, 32); e.dir = faceP(e, P); next(1); emit(W, 'unstone', e.x + 13, e.y + 16); }
        else { e.up = ph === 3 ? 1 - here : 0; e.m = vitPick(W, -1, ph === 3 ? 0 : 56); vitPut(W, e, 40); e.dir = faceP(e, P); e.c = 0; next(4); emit(W, 'unstone', e.x + 13, e.y + 20); }
      }
    } else if (st === 1) {
      const tl = e.fe ? .5 : VIT_TELL[ph]; if (e.tm < tl - .35) e.dir = faceP(e, P);
      if (e.tm > tl) { if (e.fe) { e.fe = 0; e.m = e.m2; vitPut(W, e, 32); e.dir = faceP(e, P); next(1); emit(W, 'unstone', e.x + 13, e.y + 16); } else { next(2); e.sx = e.x; emit(W, 'screech', cx, e.y + 10); if (ph === 3) spawn(W, 'vittwin', e.x, e.up ? F - 32 : vitC(W), { up: 1 - e.up, dir: e.dir, h: 32 }); } }
    } else if (st === 2) {
      e.vx = e.dir * VIT_SPD[ph]; e.x += e.vx * DT; foot(); let to = -1; for (let k = 0; k < 3; k++) { const g = vitGlass(W, k); if (g && (g.x - 5 - e.sx) * e.dir > 24 && (e.x - g.x + 5) * e.dir >= 0) to = k; }
      if (to >= 0) { emit(W, 'unstone', cx, e.y + 16); if (e.rep > 0) { e.rep--; e.m = ph === 3 ? to : (to + 1) % 3; vitPut(W, e, 32); e.dir = faceP(e, P); next(1); } else { e.m = to; next(0); } }
      else if (e.dir > 0 ? e.x > A.x1 - 46 : e.x < A.x0 + 20) { e.vx = 0; next(3); }
    } else if (st === 3) { if (e.tm > .55) { e.dir *= -1; e.sx = e.x; next(2); } }
    else if (st === 4) { e.dir = faceP(e, P); if (e.tm > .45) { next(5); emit(W, 'snort', cx, e.y); } }
    else if (st === 5) {
      e.dir = faceP(e, P); if (e.k === 'F') {      // three shards spread around you
        if (e.tm > (e.c ? .75 : .7)) { const y0 = e.y + (e.up ? 26 : 14), a = Math.atan2(P.y + 7 - y0, px - cx), v = 118 + ph * 8; for (const q of [-1, 0, 1]) spawn(W, 'vitshard', cx - 4, y0 - 4, { vx: Math.cos(a + q * .3) * v, vy: Math.sin(a + q * .3) * v, k: q }); emit(W, 'spit', cx, y0); if (++e.c >= (ph > 1 ? 2 : 1)) next(6); else e.tm = 0; }
      } else if (e.k === 'L') {                    // every other field of the floor, then the others
        if (e.c === 0 || e.c === 1 && e.tm > 1.5) { const xs = [A.x0 + 16, ...[0, 1, 2].map(k => vitGlass(W, k).x + 8), A.x1 - 16]; if (!e.c) { let s = 0; while (s < 3 && px > xs[s + 1]) s++; e.pr = s & 1; } else e.pr ^= 1; for (let s = e.pr; s < 4; s += 2) spawn(W, 'vitray', xs[s], F - 19, { w: xs[s + 1] - xs[s], warn: 1.05, snd: s < 2 ? 1 : 0, k: s }); e.c++; emit(W, 'crackle', cx, e.y + 10); }
        if (e.tm > 3) next(6);
      } else { if (!e.c) { e.c = 1; const u = 1 - e.up; spawn(W, 'vitflood', A.x0 + 16, u ? vitC(W) : F - 58, { w: A.x1 - A.x0 - 32, up: u, warn: 1.6, dur: .9 }); emit(W, 'rumble', C, u ? vitC(W) : F); } if (e.tm > 2.7) next(6); }
    } else if (st === 6) { e.dir = faceP(e, P); if (e.tm > 1.2 - ph * .2) { next(7); emit(W, 'unstone', cx, e.y + 20); } }
    else if (st === 7) { if (e.tm > .35) next(0); }
    else if (st === 9) { e.vx = toward(e.vx, 0, 340 * DT); e.x = clamp(e.x + e.vx * DT, A.x0 + 18, A.x1 - 18 - e.w); foot(); if (e.tm > .45) next(10); }
    else if (st === 10) { if (e.tm > 2.4) { next(7); emit(W, 'crackle', cx, e.y + 14); } }
    else if (st === 12) { if (e.tm > .5) next(0, -.35); }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const st = e.st, open = st === 9 || st === 10, shot = how === 'shot' || how === 'frost' || how === 'shell', x = P.x + 5; if (st < 2 || st === 4 || st === 7 || st > 10) return shot ? 0 : 1;
    if (shot) { if (open) vitHit(W, e, how === 'shell' ? 1 : .5); else emit(W, 'clank', e.x + 13 + e.dir * 10, e.y + 14); return 1; }
    if (how === 'stomp' || how === 'pound' || how === 'over' || how === 'dash' && open) {
      if (open || how === 'over') vitHit(W, e, 1, x, P.y + 8); else if (e.hitT <= 0) emit(W, 'clank', x, P.y + 8);
      if (how === 'dash') { P.dashT = 0; P.vx = faceP(e, P) * 180; P.vy = -170 * P.grav; P.lock = .15; P.dashN = dashMax(W); } else mirsBounce(W, P, e); return 1;
    }
    if (open || e.hitT > .3) return 1; if (boxHit(P, e, 5)) hurt(W, 'boss', e.x + 13); return 1;
  },
};
