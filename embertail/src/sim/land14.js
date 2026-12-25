// ============================================================================
// sim/land14.js : ASTRAL SEA (world 14, theme `astral`)
//   moonjelly  drifts on slow strokes. The bell is a soft bounce, the strings below it sting
//   orbiter    a core with a moon on a string of gravity. Take the core out and the moon flies off along its tangent,
//              through foes, bricks, seals and braziers (orbmoon: the moon)
//   cometpup   naps, wags, dashes. Its cool head carries you, its tail stays hot for a while (puptail: one ember of the tail)
//   voidling   walks on the floor or on the ceiling and changes sides when you pass under or over it
//   capSyzygy  SYZYGY, the captain · bossUmbra  UMBRA, the guardian      (state tables: docs/land_astral.md)
// ============================================================================
const astClock = (W, e) => foeT(W, e) / e.per + (e.ph || 0);

// ---------------------------------------------------------------- MOONJELLY   e.st 0 drifting · 1 squashed after a bounce (.9 s, strings drawn in: harmless).  e.up 1 = hangs the other way round (upside-down gravity)
// the cell it stands in is the bottom of its path; one stroke = a quick rise of e.ay tiles (first 40 % of e.per) and a slow sinking back
EN.moonjelly = {
  kind: 'foe', dyn: 1, w: 20, h: 24, stomp: 0, dash: 1, fire: 1, frz: 1, pts: 200,
  make(e) { e.bx = e.x; e.by = e.y; if (e.ay === undefined) e.ay = 1.5; e.ax = e.ax || 0; e.per = e.per || 4; e.pw = e.pw || 1; if (e.ph === undefined) e.ph = e.id * .37 % 1; e.up = 0; },
  upd(W, e) {
    const k = astClock(W, e), q = k - Math.floor(k), f = q < .4 ? Math.sin(q / .4 * Math.PI / 2) : .5 + .5 * Math.cos((q - .4) / .6 * Math.PI), s = e.up ? -1 : 1; let y = e.by - s * f * e.ay * T;
    if (e.st === 1) { e.tm += DT; const u = Math.min(1, e.tm / .9); y += s * 13 * Math.sin(u * Math.PI) * (1 - u * .4); if (u >= 1) e.st = 0; }
    const x = e.bx + Math.sin(k * Math.PI) * e.ax * T; if (Math.abs(x - e.x) > .01) e.dir = x > e.x ? 1 : -1; e.vx = (x - e.x) / DT; e.vy = clamp((y - e.y) / DT, -90, 90); e.x = x; e.y = y; e.up = flowAt(W, x + 10, e.by + 12) === FL_ANTI ? 1 : 0;
  },
  contact(W, e, how, P) {
    if (how === 'over' || how === 'dash' || how === 'pound') return 0;
    if (how === 'stomp' && P.grav < 0 === e.up > 0) {
      const hi = P.pin & IN.J; bounceOff(W, P, e.y); P.vy = -(hi ? 385 : 300) * e.pw * P.grav; P.jumping = 0; e.st = 1; e.tm = 0; W.streak++;
      addCombo(W, 'pop', e.x + 10, e.y + (e.up ? 24 : 0), 50, 3); emit(W, 'spring', e.x + 10, e.y + (e.up ? 24 : 0), { hi, n: W.combo, jelly: 1 }); return 1;
    }
    if (e.st === 1) return 1;
    if (boxHit(P, { x: e.x + 3, y: e.up ? e.y : e.y + 12, w: 14, h: 12 }, 1)) { hurt(W, 'moonjelly', e.x + 10); return 1; }   // strings
    if (P.x + 5 < e.x + 5 || P.x + 5 > e.x + 15) moveX(W, P, (P.x + 5 < e.x + 10 ? -70 : 70) * DT); return 1;                    // the side of the bell only nudges you
  },
};
// ---------------------------------------------------------------- ORBITER   the core. Its moons are separate things (orbmoon, own = the core's id) that read the core's clock, so ice stops both
EN.orbiter = {
  kind: 'foe', dyn: 1, w: 14, h: 14, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 250,
  make(e, L, c, r, add) {
    e.bx = e.x; e.by = e.y; e.r = (e.r || 2) * T; e.sp = e.sp || 2.3; e.n = clamp(e.n || 1, 1, 3); e.ax = e.ax || 0; e.ay = e.ay || 0; e.per = e.per || 5; e.v = e.v || 270; if (e.ph === undefined) e.ph = e.id * .7 % 6;
    for (let k = 0; k < e.n; k++) { const m = add('orbmoon', c, r, { own: e.id, k, v: e.v }), a = e.ph + k / e.n * TAU; m.x = m.px = e.x + 7 + Math.cos(a) * e.r - 6; m.y = m.py = e.y + 7 + Math.sin(a) * e.r - 6; }
  },
  upd(W, e) { const a = foeT(W, e) * TAU / e.per, x = e.bx + Math.sin(a) * e.ax * T, y = e.by + (e.ay ? Math.sin(a) * e.ay * T : Math.sin(a * 2) * 2); e.vx = (x - e.x) / DT; e.vy = clamp((y - e.y) / DT, -90, 90); e.x = x; e.y = y; e.dir = faceP(e, W.P); },
};
const orbA = (W, o, k) => foeT(W, o) * o.sp + o.ph + k / o.n * TAU;     // where moon k of core o stands on its circle
EN.orbmoon = {                                       // st 0 on its orbit (hurts) · 1 set free (yours: harmless to you)
  kind: 'haz', dyn: 1, w: 12, h: 12, m: 99,
  upd(W, e, P) {
    if (e.st === 0) {
      const o = W.ents.find(q => q.id === e.own);
      if (o && !o.dead) { const a = orbA(W, o, e.k), x = o.x + 7 + Math.cos(a) * o.r, y = o.y + 7 + Math.sin(a) * o.r; e.a = a; e.sg = sgn(o.sp); e.fr = o.fz > 0 ? 1 : 0; e.x = x - 6; e.y = y - 6; if (!e.fr) hz(W, x, y, 5, P, 'moon'); return; }
      const a = (e.a || 0) + (e.sg || 1) * Math.PI / 2; let h = a, bd = .42; e.st = 1; e.tm = 0;                 // tangent … bent by up to 24° onto a foe that is nearly in line
      for (const o of W.ents) if (o.aw && !o.dead && EN[o.t].kind === 'foe' && !EN[o.t].big && !(o.fz > 0)) { const dx = o.x + o.w / 2 - e.x - 6, dy = o.y + o.h / 2 - e.y - 6; if (dx * dx + dy * dy > 200 * 200) continue; const b = Math.atan2(dy, dx), d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); if (d < bd) { bd = d; h = b; } }
      e.vx = Math.cos(h) * e.v; e.vy = Math.sin(h) * e.v; e.dir = sgn(e.vx) || 1; e.fr = 0; emit(W, 'kick', e.x + 6, e.y + 6, { moon: 1 });
    }
    e.tm += DT; e.x += e.vx * DT; e.y += e.vy * DT; const x = e.x + 6, y = e.y + 6;
    for (const o of W.ents) if (o !== e && o.aw && !o.dead && boxHit(e, o, -3)) { const df = EN[o.t]; if (df.kind === 'foe') { if (!df.big) { killFoe(W, o, 'moon'); W.comboT = Math.max(W.comboT, .9); } } else if (df.shot && (o.t === 'brazier' || o.t === 'seal' || o.t === 'balloon')) df.shot(W, o, { k: 'plasma', vx: e.vx, vy: e.vy }, P); }
    const c = Math.floor((x + sgn(e.vx) * 4) / T), r = Math.floor((y + sgn(e.vy) * 4) / T); if (sol(W, c, r) && !breakTile(W, c, r, 'shell') || e.tm > 2.2 || y > W.h * T + 20 || y < -6 * T) { e.dead = 1; emit(W, 'shatter', x, y, { w: 12, h: 12, rock: 1 }); }
  },
};
// ---------------------------------------------------------------- COMETPUP   e.st 0 napping · 1 wagging (e.tell s, looks where it will go) · 2 dashing.  e.at 0|1 the end it is at (or set out from) · e.tm seconds in this state
// 0 and 1: harmless, its head is a one-way step · 2: the front bites, the head still carries you; jump off in full flight and you keep half its speed
EN.cometpup = {
  kind: 'foe', dyn: 1, w: 18, h: 14, stomp: 0, dash: 1, fire: 1, frz: 1, pts: 250, top: () => 1,
  make(e) { e.bx = e.x; e.by = e.y; if (e.dx === undefined && !e.dy) e.dx = 6; e.dx = (e.dx || 0) * T; e.dy = (e.dy || 0) * T; e.wait = e.wait || 1.2; e.tell = Math.max(.4, e.tell || .5); e.sp = e.sp || 190; e.hot = e.hot || .9; e.ph = e.ph || 0; e.at = 0; e.n = 0; e.dir = sgn(e.dx) || 1; e.fly = Math.max(.25, Math.hypot(e.dx, e.dy) / e.sp); },
  init(W, e) { let k = 0; const n = Math.ceil(Math.hypot(e.dx, e.dy) / 4) || 1; for (let i = 1; i <= n && freeAt(W, e.bx + e.dx * i / n, e.by + e.dy * i / n, 18, 14); i++) k = i / n; e.tx = e.bx + e.dx * k; e.ty = e.by + e.dy * k; e.len = Math.hypot(e.dx, e.dy) * k; e.n = 99; },   // a wall in the way shortens the run
  upd(W, e, P) {
    const half = e.wait + e.tell + e.fly, k = (foeT(W, e) + e.ph) % (half * 2), at = k >= half ? 1 : 0, u = k - at * half, st = u < e.wait ? 0 : u < e.wait + e.tell ? 1 : 2, s = at ? -1 : 1, x0 = e.x, y0 = e.y, near = Math.abs(P.x - e.x) < 18 * T;
    if (e.dx) e.dir = sgn(e.dx) * s; e.at = at; e.tm = u - (st ? e.wait : 0) - (st > 1 ? e.tell : 0);
    if (st !== e.st) { e.st = st; if (st) e.n = 0; if (near && st === 1) emit(W, 'snort', e.x + 9, e.y); if (near && st === 2) emit(W, 'dash', e.x + 9, e.y + 7, { dx: sgn(e.dx) * s, dy: sgn(e.dy) * s, air: 1, pup: 1 }); }
    const v = st > 1 ? e.tm / e.fly : 0, q = 1 - (1 - v) * (1 - v), z = at ? 1 - q : q; e.x = lerp(e.bx, e.tx, z); e.y = lerp(e.by, e.ty, z);
    while (st > 1 && e.n * 13 < q * e.len - 8) { const j = e.n++ * 13 / e.len, c = at ? 1 - j : j; spawn(W, 'puptail', lerp(e.bx, e.tx, c) + 4, lerp(e.by, e.ty, c) + 2, { hot: e.hot }); }
    e.vx = (e.x - x0) / DT; e.vy = (e.y - y0) / DT; const on = P.st === 'play' && P.ride === e.id;
    if (on && (e.vx || e.vy)) { if (e.vx) moveX(W, P, e.x - x0); if (freeAt(W, P.x, e.y - 15, 10, 15)) P.y = e.y - 15; else P.ride = 0; }
    else if (e.rid && !on && st === 2 && P.vy < -100 && P.st === 'play') { P.vx = clamp(P.vx + e.vx * .5, -300, 300); if (e.vy < 0) P.vy = Math.max(P.vy + e.vy * .4, -430); }   // leaping off a flying comet
    e.rid = on ? 1 : 0;
  },
  contact(W, e, how, P) {
    if (how === 'over' || how === 'dash' || how === 'pound') return 0;
    if (how === 'stomp') { if (P.grav < 0) return stompFoe(W, e, P), 1; bounceOff(W, P, e.y); return 1; }
    if (e.st === 2 && Math.abs(e.vx) + Math.abs(e.vy) > 60 && P.ride !== e.id && boxHit(P, e, 3)) hurt(W, 'cometpup', e.x + 9); return 1;
  },
};
EN.puptail = { kind: 'haz', w: 10, h: 10, m: 2, upd(W, e) { e.tm += DT; if (e.tm > e.hot + .3) e.dead = 1; }, hit(W, e) { if (e.tm > .05 && e.tm < e.hot) hurt(W, 'puptail', e.x + 5); } };   // an ember that hangs where the comet flew: hot for e.hot s, then .3 s of harmless fading
// ---------------------------------------------------------------- VOIDLING   e.st 0 walking · 1 letting go (.45 s) · 2 falling to the other side · 3 landed (.25 s).  e.up 1 = on the ceiling. Gravity zones mean nothing to it
EN.voidling = {
  kind: 'foe', dyn: 1, w: 14, h: 13, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 250,
  make(e, L, c, r) { e.up = e.up ? 1 : 0; if (e.up) e.y = r * T; if (e.edge === undefined) e.edge = 1; if (e.sp === undefined) e.sp = 34; e.rg = e.rg || 14; e.cool = e.cool === undefined ? .7 : e.cool; e.per = e.per || 0; e.ph = e.ph || 0; if (e.d) e.dir = e.d; e.sd = 0; e.wt = 0; },
  init(W, e, P) { e.sd = sgn(P.x + 5 - e.x - 7); },
  upd(W, e, P) {
    e.tm += DT; if (e.wt > 0) e.wt -= DT; const cx = e.x + 7, dx = P.x + 5 - cx, sd = sgn(dx), up = e.up;
    if (e.st === 0) {
      const crossed = P.st === 'play' && sd && e.sd && sd !== e.sd && Math.abs(dx) < 30 && Math.abs(P.y - e.y) < e.rg * T, tick = e.per && (foeT(W, e) + e.ph) % e.per < DT;
      if ((crossed || tick) && e.wt <= 0 && e.gr) { if (voidGap(W, e)) { e.st = 1; e.tm = 0; e.vx = 0; emit(W, 'crackle', cx, e.y + 6); } else e.wt = e.cool; }
    } else if (e.st === 1) { if (e.tm > .45) { e.st = 2; e.tm = 0; e.up ^= 1; e.gr = 0; e.vy = 0; emit(W, 'hop', cx, e.y + (up ? 0 : 13)); } }
    else if (e.st === 3 && e.tm > .25) { e.st = 0; e.wt = e.cool; }
    if (sd) e.sd = sd;
    const m = MIR; if (e.up) { flipE(W, e); MIR = 1; }
    if (e.st === 0) walk(W, e, e.sp, e.edge); else if (e.st === 2) { e.vy = Math.min(e.vy + 620 * DT, 250); if (moveY(W, e, e.vy * DT) > 0) { e.st = 3; e.tm = 0; e.vy = 0; e.gr = 1; emit(W, 'thud', cx, e.y + 13); } else if (e.tm > 3) e.dead = 1; } else { e.vx = 0; fallE(W, e); }
    if (e.up) { MIR = m; flipE(W, e); }
  },
};
function voidGap(W, e) {                             // is there something to stand on over there, 2…rg tiles away?
  const c = Math.floor((e.x + 7) / T), d = e.up ? 1 : -1; let r = Math.floor((e.y + 6) / T) + d; for (let k = 0; k < e.rg && r >= 0 && r < W.h; k++, r += d) if (sol(W, c, r) || e.up && (oneway(W, c, r) || isSlope(tAt(W, c, r)))) return k > 0 ? 1 : 0; return 0;
}
// ---------------------------------------------------------------- gravity of the boss rooms: W.flow, when set, replaces the level's own flow map (null = back to the blueprint)
function astFlow(W, fn) { const A = arenaOf(W), F = (W.flow || W.L.flow).slice(), c0 = A.x0 / T, c1 = A.x1 / T, r0 = A.y0 / T, r1 = A.y1 / T; for (let c = c0; c < c1; c++) { const v = fn(c * T + 8); for (let r = r0; r < r1; r++) F[r * W.w + c] = v; } W.flow = F; }
const astC = W => { const A = arenaOf(W); return (A.x0 + A.x1) / 2; }, astF = W => arenaOf(W).y1 - 48;
const astLine = (P, x, y, a, hw) => { const nx = -Math.sin(a), ny = Math.cos(a); return Math.abs((P.x + 5 - x) * nx + (P.y + 8 - y) * ny) < hw + 4 * Math.abs(nx) + 6 * Math.abs(ny); };   // does an endless beam through x,y at angle a touch the hero?

// ================================================================ SYZYGY  three quarrelling sisters who agree on one thing only: getting into line with you in it.
// Ila the sun (0) conducts, Oona the moon (1) dozes, Nim the star (2) wants to leave. Alone they are harmless and soft to stand on. In a line, light runs through all three and across the whole room.
// One of them is the weak link: she tugs. Hit her while the thread is taut (st 2, e.op 1: the last .85 s before the light) and the line snaps = damage. Too early and she is only a cushion. Phase 1: always Nim. Phase 2 (hp ≤ 3): the room turns weightless, lines come in pairs. In the first of a pair they all hold on tight (e.firm 1: nobody to break, just get out of the way), in the second any of the three may be the weak one.
//   V upright, where you stood · L along the floor (jump) · H at chest height (stay down) · D rising from your feet · T turns once lit: it sweeps your half of the floor, go to the other
ARENAS.capSyzygy = [`
############################
#.........;;;;;;;;.........#
#.........;;;;;;;;.........#
#.........;;;;;;;;.........#
#.........;;;;;;;;.........#
|.........;;;;;;;;.........|
|.........;;;;;;;;.........|
|.........;;;;;;;;.........|
|.........;;;;;;;;.........|
|.........;;;;;;;;.........|
|.........;;;;;;;;.........|
|.........;;;;B;;;.........|
############################
############################
############################`, { arena: 1, B: ['capSyzygy'] }];
const SYZ_PAT = ['', 'VLHD', 'LH.VD.TL.DH.VT.'], SYZ_WARN = { V: 1.5, L: 1.5, H: 1.5, D: 1.5, T: 1.85 }, SYZ_TAUT = .85;   // seconds from the first thread to the light; for the last SYZ_TAUT of them the thread is taut and the weak link can be struck
EN.capSyzygy = {
  kind: 'boss', name: 'Syzygy', title: 'Three Sisters in a Row', w: 20, h: 20, hp: 5, make(e) { e.wake = 60 * T; }, init(W) { W.flow = null; },
  upd(W, e, P) {
    const A = arenaOf(W), F = astF(W), C = astC(W); if (e.s0x === undefined) { e.wk = 2; e.st = 30; e.tm = 0; e.n = 0; e.la = 0; for (let i = 0; i < 3; i++) { e['s' + i + 'x'] = C + (i - 1) * 36; e['s' + i + 'y'] = F - 112 - (i & 1) * 14; e['o' + i] = 0; } }
    const idle = bossIdle(W, e); if (idle && !e.dying) { e.x = e.s2x - 10; e.y = e.s2y - 10; return; } e.tm += DT;
    const st = e.st, ph = e.ph, wz = W.t * (ph > 1 ? 2.1 : 1.7), px = P.x + 5; let k = 6;
    if (idle) { for (let i = 0; i < 3; i++) syzGo(e, i, C + (i - 1) * 30, F - 14 - Math.max(0, 40 - e.dT * 40), 4); syzBody(e); return; }   // beaten: they settle side by side, on the floor for once
    if (st === 30) { if (e.tm > .7 && !e.ro) { e.ro = 1; emit(W, 'screech', C, F - 110); } if (e.tm > 1.5) { e.st = 0; e.tm = 0; } }
    else if (st === 0) { if (e.tm > (ph > 1 ? 1.1 : 1.5)) syzNext(W, e, P); }
    else if (st === 1) { k = 7.5; if (e.tm > .7) { e.st = 2; e.tm = 0; e.warn = SYZ_WARN[e.k] - (ph > 1 ? .1 : 0); e.op = 0; emit(W, 'laserOff', e.x + 10, e.y + 10, { st: 1 }); } }
    else if (st === 2) { k = 14; if (!e.op && !e.firm && e.tm > e.warn - SYZ_TAUT) { e.op = 1; emit(W, 'crackle', e.x + 10, e.y + 10); } if (e.tm > e.warn) { e.op = 0; e.st = 3; e.tm = 0; e.dur = e.k === 'T' ? 1.3 : .45; emit(W, 'laser', e.x + 10, e.y + 10, { st: 2 }); } }
    else if (st === 3) { k = 60; if (e.k === 'T') e.la = lerp(e.a0, e.a1, clamp(e.tm / e.dur, 0, 1)); if (P.st === 'play' && e.tm < e.dur && astLine(P, e.lx, e.ly, e.la, 5)) hurt(W, 'syzygy', px - (e.k === 'V' ? 0 : sgn(C - px))); if (e.tm > e.dur + .1) { if (SYZ_PAT[ph][e.n % SYZ_PAT[ph].length] === '.') { e.n++; e.st = 0; e.tm = 0; } else if (ph > 1) syzNext(W, e, P); else { e.st = 0; e.tm = 0; } } }
    else if (st === 4) { k = 5; if (e.tm > 1.5) { e.st = 0; e.tm = .5; if (ph > 1) while (SYZ_PAT[2][e.n++ % SYZ_PAT[2].length] !== '.'); if (e.newPh) { e.newPh = 0; e.st = 5; e.tm = 0; e.n = 0; emit(W, 'rumble', C, F); } } }
    else if (st === 5) { if (e.tm > .9 && !W.flow) { astFlow(W, () => FL_LOW); emit(W, 'toll', C, F - 100); if (P.hp < W.maxHp && !P.pow) spawn(W, 'item', C - 7, F - 30, { k: 'berry', still: 1 }); } if (e.tm > 2) { e.st = 0; e.tm = 0; } }
    // where the three of them want to be
    for (let i = 0; i < 3; i++) {
      const o = e['o' + i], a = wz + i * TAU / 3, line = e.st > 0 && e.st < 4; let x, y;
      if (line) { x = e.lx + Math.cos(e.la) * o; y = e.ly + Math.sin(e.la) * o; } else if (e.st === 4) { x = e.tx + (i - 1) * 44; y = F - 10; } else if (e.st === 5) { x = C + Math.cos(a) * 20; y = F - 104 + Math.sin(a) * 14; }
      else { x = C + Math.sin(W.t * .55) * 90 + Math.cos(a) * 46; y = F - 92 + Math.sin(a) * 26; }
      syzGo(e, i, clamp(x, A.x0 + 27, A.x1 - 27), Math.max(y, A.y0 + 28), k);
      if (i !== e.wk && P.st === 'play') syzSoft(W, P, e['s' + i + 'x'], e['s' + i + 'y']);
    }
    syzBody(e);
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const open = e.st === 2 && e.op, shot = how === 'shot' || how === 'frost' || how === 'shell';
    if (shot && !open) return 0;
    if (open || how === 'over' && e.st < 4) {
      if (how === 'touch') return 1; const n = how === 'shot' || how === 'frost' ? .5 : 1, p0 = e.ph; e.ph = clamp(1 + Math.floor((5 - e.hp + n) / 5 * 3 + .001), 1, 3);      // this captain has two phases of her own: silence the shared thirds
      if (bossDmg(W, e, n, e.x + 10, e.y)) { e.ph = p0; if (e.dying) { W.flow = null; } else { emit(W, 'shatter', e.x + 10, e.y + 10, { w: 20, h: 20 }); e.tx = clamp(e.lx || e.x, arenaOf(W).x0 + 80, arenaOf(W).x1 - 80); e.st = 4; e.tm = 0; if (e.hp <= 3 && p0 === 1) { e.ph = 2; e.newPh = 1; emit(W, 'bossPhase', e.x + 10, e.y, { ph: 2 }); } } } else e.ph = p0;
      if (shot) return 1; if (how === 'dash') { P.dashT = 0; P.vx = faceP(e, P) * 170; P.vy = -170; P.lock = .15; P.dashN = 1; } else bounceBoss(W, P, e, 280); return 1;
    }
    if (how === 'stomp' || how === 'pound') { bounceOff(W, P, e.y); emit(W, 'spring', e.x + 10, e.y, { n: 0, jelly: 1 }); } return 1;
  },
};
function syzGo(e, i, x, y, k) { const X = 's' + i + 'x', Y = 's' + i + 'y', q = Math.min(1, k * DT); e[X] += (x - e[X]) * q; e[Y] += (y - e[Y]) * q; }
const syzBody = e => { e.x = e['s' + e.wk + 'x'] - 10; e.y = e['s' + e.wk + 'y'] - 10; };
function syzSoft(W, P, x, y) { if (P.vy > 0 && !P.ground && Math.abs(P.x + 5 - x) < 13 && P.py + 15 <= y - 2 && P.y + 15 > y - 10) { bounceOff(W, P, y - 10); emit(W, 'spring', x, y - 10, { n: 0, jelly: 1 }); } }   // landing on a sister who is not the weak link: a soft bounce, nothing more
function syzNext(W, e, P) {                          // choose the next line: a point e.lx,e.ly, a direction e.la, and how far along it each sister stands (o0 o1 o2)
  const A = arenaOf(W), F = astF(W), C = astC(W), px = clamp(P.x + 5, A.x0 + 36, A.x1 - 36), s = px < C ? 1 : -1, ph = e.ph; let o = [0, 0, 0], w = 0;
  e.k = SYZ_PAT[ph][e.n % SYZ_PAT[ph].length]; if (e.k === '.') e.k = SYZ_PAT[ph][++e.n % SYZ_PAT[ph].length]; e.n++; e.st = 1; e.tm = 0;
  const near = d => { let b = 0, bd = 1e9; o.forEach((q, i) => { const v = Math.abs(Math.abs(C + q - px) - 90); if (v < bd) { bd = v; b = i; } }); return b; };
  if (e.k === 'V') { e.lx = clamp(P.x + 5, A.x0 + 27, A.x1 - 27); e.ly = F - 32; e.la = -Math.PI / 2; o = [0, 54, 108]; w = 0; }
  else if (e.k === 'L') { e.lx = C; e.ly = F - 10; e.la = 0; o = [-150, 0, 150]; w = near(); }
  else if (e.k === 'H') { e.lx = C; e.ly = F - 44; e.la = 0; o = [-140, 0, 140]; w = near(); }
  else if (e.k === 'D') { e.lx = px; e.ly = F - 11; e.la = Math.atan2(-1, 3 * s); o = [0, 105, 210]; w = 1; }
  else { e.lx = C; e.ly = F - 80; e.a0 = s > 0 ? Math.PI - .36 : .36; e.a1 = Math.PI / 2 + (s > 0 ? -.12 : .12); e.la = e.a0; o = [104, 0, -104]; w = 0; }
  e.firm = ph > 1 && SYZ_PAT[2][e.n % SYZ_PAT[2].length] !== '.' ? 1 : 0; e.wk = ph > 1 ? (e.wk + 1) % 3 : 2; const rest = o.filter((q, i) => i !== w); let j = 0; for (let i = 0; i < 3; i++) e['o' + i] = i === e.wk ? o[w] : rest[j++]; emit(W, 'unstone', e.x + 10, e.y + 10);
}

// ================================================================ UMBRA  the Eclipse: enormous, and so shy that she only dares to come near when you look the other way.
// The room is divided by light. e.l0…e.l1 is the lit stretch (px): in there down is down. Everywhere else it is dark, and in the dark you fall UP and walk on the ceiling.
// In the dark she is smoke: nothing touches her, and only her pounce touches you. She pounces at your back. If the pounce ends in the light she is caught, solid and dazzled (st 3) = the only time she can be hurt.
//   So: stand in the light, turn your back on her, step aside, strike. Look straight at her and she hides her face and throws things instead (every third time she loses patience and pounces anyway).
//   phase 1 light on 60 % of the room · 2 on 45 % and swaying, plus the eclipse (E): the whole room goes dark and shards rain up · 3 only a ray of light, wandering
//   after every hit she flees to the other side and the light slides across the room with her
ARENAS.bossUmbra = [`
##################################
##################################
#................................#
#................................#
|................................|
|................................|
|................................|
|................................|
|................................|
|................................|
|................................|
|........................B.......|
##################################
##################################
##################################`, { arena: 1, B: ['bossUmbra'] }];
const UMB_PAT = ['', 'CR', 'RCE', 'CRCR'], UMB_WAIT = [0, 1.2, 1, .8], UMB_TELL = .9, UMB_LOCK = .32;
const umbLit = (e, x, m = 0) => x > e.l0 - m && x < e.l1 + m;
const umbWipe = W => { for (const o of W.ents) if (!o.dead && (o.t === 'umbcres' || o.t === 'umbstar')) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, o.y + o.h / 2); } };
EN.umbcres = {                                       // a blade of darkness: runs along whatever is "down" where it is, so at the edge of the light it drops from the ceiling to the floor (or rises)
  kind: 'haz', w: 16, h: 22, m: 3, boss: 1,
  upd(W, e) {
    e.tm += DT; const A = arenaOf(W), g = flowAt(W, e.x + 8, e.y + 11) === FL_ANTI ? -1 : 1, y0 = A.y0 + 32, y1 = A.y1 - 48 - 22; e.g = g; e.vy = clamp(e.vy + g * 900 * DT, -300, 300); e.x += e.vx * DT; e.y += e.vy * DT;
    if (e.y < y0) { e.y = y0; e.vy = 0; } else if (e.y > y1) { e.y = y1; e.vy = 0; } if (e.x < A.x0 + 14 || e.x > A.x1 - 30 || e.tm > 5) { e.dead = 1; emit(W, 'puff', e.x + 8, e.y + 11); }
  }, hit(W, e) { hurt(W, 'crescent', e.x + 8 - sgn(e.vx) * 6); },
};
EN.umbstar = {                                       // a shard: marked e.warn s on the surface it will hit (e.my), then it falls: down in the light, up in the dark
  kind: 'haz', w: 12, h: 18, m: 2, boss: 1,
  upd(W, e) {
    const t0 = e.tm, A = arenaOf(W); e.tm += DT; if (e.tm < .05 || !e.g) { e.g = flowAt(W, e.x + 6, A.y0 + 120) === FL_ANTI ? -1 : 1; e.my = e.g > 0 ? A.y1 - 48 : A.y0 + 32; e.y = e.g > 0 ? A.y0 + 32 : A.y1 - 48 - 18; }
    if (e.tm < e.warn) return; if (t0 < e.warn) emit(W, 'crackle', e.x + 6, e.y + 9); e.vy = clamp(e.vy + e.g * 700 * DT, -310, 310); e.y += e.vy * DT; if (e.g > 0 ? e.y + 16 > e.my : e.y + 2 < e.my) { e.dead = 1; emit(W, 'shatter', e.x + 6, e.my - e.g * 6, { w: 12, h: 14 }); }
  }, hit(W, e) { if (e.tm > e.warn) hurt(W, 'shard', e.x + 6); },
};
function umbRain(W, P, n, off) { const A = arenaOf(W), px = P.x + 5; for (let i = 0; i < n; i++) { const x = i === 0 ? px - 6 : A.x0 + 40 + (i - 1 + off) * (440 / (n - 1)); if (i && Math.abs(x + 6 - px) < 34) continue; spawn(W, 'umbstar', clamp(x, A.x0 + 20, A.x1 - 32), A.y0 + 40, { warn: 1 + (i % 3) * .12, k: i }); } }
EN.bossUmbra = {
  kind: 'boss', name: 'Umbra', title: 'The Shy Eclipse', w: 44, h: 44, hp: 6, make(e) { e.wake = 60 * T; e.y -= 60; }, init(W) { W.flow = null; },
  upd(W, e, P) {
    const A = arenaOf(W), F = astF(W), C = astC(W), top = A.y0 + 32, mid = (F + top) / 2;
    if (e.l0 === undefined) { e.l0 = e.t0 = A.x0; e.l1 = e.t1 = A.x1; e.sd = 1; e.shy = 0; e.bk = 0; e.dk = 0; e.n = 0; e.imp = 0; e.st = 30; e.ls = 200; e.bx = C; e.bd = 1; }
    const idle = bossIdle(W, e); if (idle && !e.dying) return; e.tm += DT; const ph = e.ph, px = P.x + 5, cx = e.x + 22, cy = e.y + 22, inLit = umbLit(e, px);
    if (idle) { e.t0 = A.x0; e.t1 = A.x1; e.ls = 500; umbLight(W, e); umbGo(e, clamp(cx, A.x0 + 90, A.x1 - 90), F - 62, 120, 300); return; }      // beaten: the light comes back everywhere, and she turns out to be quite small behind her hands
    const looks = P.face === (cx > px ? 1 : -1); e.shy = toward(e.shy, looks ? 1 : 0, 5 * DT); e.bk = looks ? 0 : e.bk + DT; if (e.st !== 2) e.dir = faceP(e, P); const st = e.st, go = (s, t) => { e.st = s; e.tm = t || 0; };
    // where the light should be (it holds still while she leaps and while she is caught)
    if (st !== 30 && st !== 12 && st !== 2 && st !== 3) {
      if (ph === 3) { e.bx += e.bd * (e.dk > 1.2 ? 80 : 40) * DT; e.dk = inLit ? 0 : e.dk + DT; if (e.bx > C + 140) e.bd = -1; else if (e.bx < C - 140) e.bd = 1; else if (e.dk > 1.2) e.bd = px > e.bx ? 1 : -1; e.t0 = e.bx - 62; e.t1 = e.bx + 62; }
      else { const w = (A.x1 - A.x0) * (ph === 1 ? .6 : .46) + (ph === 2 ? Math.sin(W.t * .8) * 34 : 0); if (e.sd > 0) { e.t0 = A.x0; e.t1 = A.x0 + w; } else { e.t0 = A.x1 - w; e.t1 = A.x1; } }
    }
    umbLight(W, e);
    const hx = clamp(e.sd > 0 ? e.l1 + 42 : e.l0 - 42, A.x0 + 40, A.x1 - 40);      // her place: just behind the edge of the light
    if (st === 30) { if (e.tm > .7) { e.ls = 190; e.t1 = A.x0 + (A.x1 - A.x0) * .6; if (!e.ro) { e.ro = 1; emit(W, 'toll', C, top + 30); } } umbGo(e, hx, mid, 120, 300); if (e.tm > 2.4) { emit(W, 'unstone', cx, cy); e.ls = 170; go(0, 0); } }
    else if (st === 0) {                             // lurking: she keeps her distance and hides her face while you look
      umbGo(e, hx, inLit ? mid + Math.sin(W.t * 1.7) * 14 : F - 50, 130, 300);
      if (ph < 3 && (e.dk = inLit || P.st !== 'play' ? 0 : e.dk + DT) > .7) { e.dk = 0; e.imp += .5; umbSwap(e, 260); emit(W, 'unstone', cx, cy); go(7, Math.min(e.tm, .8)); return; }      // you walk into her dark: she runs off to the other side and takes it with her (chase her twice and she has had enough: then she leaps)
      if (e.tm > UMB_WAIT[ph] && P.st === 'play' && (inLit || ph === 3)) {
        if (e.bk > .3 || e.imp >= 1) { e.imp = 0; go(1); emit(W, 'snort', cx, cy); }
        else { e.imp++; e.k = UMB_PAT[ph][e.n++ % UMB_PAT[ph].length]; if (e.k === 'E') umbHide(W, e); else { go(e.k === 'C' ? 10 : 11); e.c = 0; emit(W, 'load', cx, cy); } }
      }
    } else if (st === 1) {                           // coming to the edge, eye wide open. Your place is marked UMB_LOCK s before she leaps
      const s = inLit ? e.sd : cx > px ? 1 : -1, x = inLit ? (e.sd > 0 ? e.l1 + 30 : e.l0 - 30) : px + s * 110; umbGo(e, clamp(x, A.x0 + 30, A.x1 - 30), mid, 260, 900);
      if (e.tm < UMB_TELL - UMB_LOCK) { e.tx = clamp(px, A.x0 + 30, A.x1 - 30); e.ty = umbLit(e, e.tx) ? F - 22 : top + 22; } if (e.tm > UMB_TELL) { go(2); e.fx = e.x + 22; e.fy = e.y + 22; e.du = clamp(Math.hypot(e.tx - e.fx, e.ty - e.fy) / 390, .38, .7); e.dir = sgn(e.tx - e.fx) || 1; emit(W, 'roar', cx, cy); }
    } else if (st === 2) {
      const u = clamp(e.tm / e.du, 0, 1), q = u * (.55 + .45 * u); e.x = lerp(e.fx, e.tx, q) - 22; e.y = lerp(e.fy, e.ty, q) - 22; e.vx = e.vy = 0;
      if (u >= 1) { emit(W, 'crush', e.tx, e.ty + (e.ty > mid ? 22 : -22)); if (umbLit(e, e.tx, 10)) { go(3); emit(W, 'stone', e.tx, e.ty); } else { go(4); emit(W, 'puff', e.tx, e.ty); } }
    } else if (st === 3) { if (e.tm > 2.7 - ph * .2) { go(4); emit(W, 'unstone', cx, cy); } }       // caught in the light
    else if (st === 7) { umbGo(e, hx, mid, 420, 1100); if (Math.abs(e.l0 - e.t0) + Math.abs(e.l1 - e.t1) < 2 && e.tm > 1.1) { e.ls = 170; if (e.imp >= 1 && inLit) { e.imp = 0; go(1); emit(W, 'snort', cx, cy); } else go(0, .6); } }
    else if (st === 4) { umbGo(e, hx, mid, 330, 900); if (e.tm > .8) go(0, .2); }
    else if (st === 5) { umbGo(e, hx, mid, 420, 1100); if (e.tm > 1.4) { e.ls = 170; if (e.newPh) { e.newPh = 0; e.n = 0; go(6); emit(W, 'rumble', C, top); } else go(0, .3); } }
    else if (st === 6) { umbGo(e, hx, mid, 200, 500); if (e.tm > .8 && e.gift !== ph) { e.gift = ph; if (P.hp < W.maxHp && !P.pow) spawn(W, 'item', clamp((e.l0 + e.l1) / 2, A.x0 + 40, A.x1 - 40) - 7, F - 14, { k: 'berry', still: 1 }); } if (e.tm > 1.4) { if (ph === 2) umbHide(W, e); else go(0, .2); } }      // the second phase opens with an eclipse
    else if (st === 10) {                            // blades: she lifts them .75 s, then throws ph of them, .8 s apart
      umbGo(e, hx, mid, 90, 300); if (e.tm > .75 + e.c * .8) { const d = px > cx ? 1 : -1; spawn(W, 'umbcres', cx - 8 + d * 14, cy - 11, { vx: d * (140 + ph * 8), vy: 0, dir: d }); emit(W, 'spit', cx + d * 14, cy); e.c++; } if (e.c >= Math.min(ph, 2) + (ph === 3 ? 1 : 0)) { e.c = 0; go(13); }
    } else if (st === 13) { umbGo(e, hx, mid, 90, 300); if (e.tm > .8) go(0); }
    else if (st === 11) { umbGo(e, hx, mid + 8, 90, 300); if (e.tm > .5 && !e.c) { e.c = 1; umbRain(W, P, 5 + ph, .2 + rnd(W) * .6); emit(W, 'rumble', cx, cy); } if (e.tm > 2.2) go(0, .3); }
    else if (st === 12) {                            // the eclipse: .9 s of warning, the light closes to nothing, two rains of shards upwards, then the ring of light and the room is back
      if (e.tm < 4.6) umbGo(e, C, top + 58, 260, 700); else umbGo(e, hx, mid, 200, 600); if (e.tm > .9 && e.tm < 4.6) { e.ls = 330; e.t0 = e.t1 = C; } if (e.tm >= 4.6) { e.t0 = e.s0; e.t1 = e.s1; if (e.c < 3) { e.c = 3; emit(W, 'toll', C, top + 40); } }
      if (e.tm > 2.1 && e.c < 1) { e.c = 1; umbRain(W, P, 7, .3); } if (e.tm > 3.1 && e.c < 2) { e.c = 2; umbRain(W, P, 7, .8); } if (e.tm > 5.6) { e.ls = 170; go(0, .2); }
    }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const st = e.st, open = st === 3, x = P.x + 5;
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (!open) return 0; if (bossDmg(W, e, how === 'shell' ? 1 : .5) && e.hp % 1 === 0) umbFlee(W, e); return 1; }
    if (how === 'over' && st !== 5 && st !== 6 && st !== 30 || open && how !== 'touch') {
      if (bossDmg(W, e, 1, x, P.y + 8)) umbFlee(W, e);
      if (how === 'dash') { P.dashT = 0; P.vx = faceP(e, P) * 180; P.vy = -170; P.lock = .15; P.dashN = 1; } else bounceBoss(W, P, e); return 1;
    }
    if ((st === 2 || (st === 3 || st === 4) && e.tm < .06) && boxHit(P, e, 9)) hurt(W, 'boss', e.x + 22); return 1;
  },
};
function umbFlee(W, e) { umbWipe(W); if (e.dying) return; emit(W, 'screech', e.x + 22, e.y + 22); umbSwap(e, 280); e.st = 5; e.tm = 0; e.imp = 0; if (e.newPh && e.ph === 3) e.bx = (e.l0 + e.l1) / 2; }
function umbHide(W, e) { e.k = 'E'; e.st = 12; e.tm = 0; e.c = 0; e.s0 = e.l0; e.s1 = e.l1; emit(W, 'toll', astC(W), arenaOf(W).y0 + 62); }
function umbSwap(e, v) { e.sd *= -1; e.bd = e.sd; e.ls = v; }
function umbLight(W, e) {                            // slide the light and turn gravity, a column at a time
  e.l0 = toward(e.l0, e.t0, e.ls * DT); e.l1 = toward(e.l1, e.t1, e.ls * DT); const a = Math.ceil((e.l0 - 8) / T), b = Math.ceil((e.l1 - 8) / T); if (a === e.ca && b === e.cb) return; e.ca = a; e.cb = b; astFlow(W, x => x > e.l0 && x < e.l1 ? 0 : FL_ANTI);
}
function umbGo(e, x, y, sp, ac) { e.vx = toward(e.vx, clamp((x - e.x - 22) * 3, -sp, sp), ac * DT); e.vy = toward(e.vy, clamp((y - e.y - 22) * 3, -sp, sp), ac * DT); e.x += e.vx * DT; e.y += e.vy * DT; }
