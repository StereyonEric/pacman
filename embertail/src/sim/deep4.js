// ============================================================================
// sim/deep4.js : inhabitants of the Magma Heart (world 4, Depths)
//   magmite    a stomping ember with a stone cap; its footprints burn. Cooled, it is a block to stand on
//   bossSlag2  SLAGMAW UNBOUND — see the header further down, and docs/land_magma.md
// ============================================================================
// ---------------------------------------------------------------- MAGMITE
// opts  sp 30 (px/s) · step .46 (s per stomp) · life 1.5 (s a print burns; its last MAG_FADE s are harmless) · cool 8 (s as a block) · edge 1 (turns at ledges; 0 walks off) · d -1|1
// st    0 burning, stomping (e.q = seconds into this step) · 1 stone block · 2 block glowing through its cracks, last 1.0 s
const MAG_FADE = .45, MAG_CRACK = 1;
function magCool(W, e, k) { const n = !e.st; e.st = 1; e.tm = 0; e.vx = 0; if (!n) return; emit(W, 'stone', e.x + 8, e.y + 8, { mag: 1 }); if (k) { W.score += 50; addCombo(W, 'freeze', e.x + 8, e.y, 50, 3); emit(W, 'freeze', e.x + 8, e.y + 7, { w: 16, h: 15 }); } }
EN.magmite = {
  kind: 'foe', walker: 1, w: 16, h: 15, stomp: 0, dash: 0, fire: 0, frz: 1, pts: 200, top: e => e.st > 0,
  init(W, e) { if (e.d) e.dir = e.d; },
  upd(W, e, P) {
    e.tm += DT; const me = { x: e.x, y: MIR ? W.h * T - e.y - e.h : e.y, w: 16, h: 15 };
    for (const o of W.ents) if (o.t === 'bub' && !o.dead && boxHit(o, me, -2)) { o.dead = 1; emit(W, 'pop', o.x + 10, o.y + 10, { b: 1 }); magCool(W, e, 1); }      // doused
    if (!e.st) {
      const st = e.step || .46; e.q = (e.q || 0) + DT; walk(W, e, (e.sp || 30) * (e.q < st * .55 ? 1.5 : .4), e.edge === undefined ? 1 : e.edge);
      if (e.q >= st) { e.q = 0; if (e.gr && !e.dead) { spawn(W, 'magFoot', e.x + 1, e.y + e.h - 5, { o: e.id, life: e.life || 1.5 }); if (Math.abs(P.x - e.x) < 14 * T) emit(W, 'hop', e.x + 8, e.y + 14, { mag: 1 }); } }
      if (!e.dead && liqAt(W, e.x + 8, e.y + 8) === WATER) magCool(W, e);
    } else {
      e.vx = 0; fallE(W, e); const c = e.cool || 8; if (e.st === 1 && e.tm > c - MAG_CRACK) { e.st = 2; emit(W, 'crackle', e.x + 8, e.y + 6, { mag: 1 }); }
      if (e.tm > c && liqAt(W, e.x + 8, e.y + 8) !== WATER) { e.st = 0; e.tm = 0; e.q = 0; emit(W, 'puff', e.x + 8, e.y + 6, { spit: 1, slag: 1 }); if (P.ride === e.id) { bounceOff(W, P, e.y); P.inv = Math.max(P.inv, .5); } }      // it flares up under your feet: tossed, not burnt
    }
  },
  shot(W, e, q) { if (q.k !== 'frost') return 0; magCool(W, e, 1); return 1; },
  contact(W, e, how, P) {
    if (how === 'over') return 0;
    if (e.st) { if (how === 'dash' || how === 'pound') { emit(W, 'shatter', e.x + 8, e.y + 8, { w: 16, h: 15, stone: 1 }); killFoe(W, e, 'shatter'); P.dashN = dashMax(W); if (how === 'pound') bounceOff(W, P, e.y); } return 1; }
    if (how === 'stomp' || how === 'dash' && !P.ground && P.py + 15 <= e.py + 8) { P.dashT = 0; magCool(W, e); bounceOff(W, P, e.y); addCombo(W, 'stomp', e.x + 8, e.y, 100, 5); emit(W, 'stomp', e.x + 8, e.y, { n: W.combo }); return 1; }      // its cap is cold stone: a stomp puts the fire out
    return 0;                                        // a pound flattens it; from the side it burns
  },
};
// burning footprint. Goes out at once when its owner is gone, cooled or frozen
EN.magFoot = { kind: 'haz', w: 14, h: 5, m: 1,
  upd(W, e, P) { e.tm += DT; if (!e.st && Math.abs(P.x - e.x) < 80) { let o = null; for (const q of W.ents) if (q.id === e.o) { o = q; break; } if (!o || o.dead || o.st || o.fz > 0) e.tm = Math.max(e.tm, e.life - MAG_FADE); } if (!e.st && e.tm >= e.life - MAG_FADE) e.st = 1; if (e.tm > e.life) e.dead = 1; },
  hit(W, e, P) { if (!e.st) hurt(W, 'hot', e.x + 7); } };

// ============================================================================
// SLAGMAW UNBOUND — awakened guardian of 4-8: the furnace beast has burst its shell and swims naked in the pool that hatched it
// No claws, no lid, no hammers: only a hot soft body, a huge mouth and a panic of the cold. The magma pool breathes: normal → low tide → normal,
// from phase 2 also over the ledges. Whenever the tide leaves him he rears up gasping, and the gasp drags you to the brink. His skin throws off every
// ordinary jump, but the two mortars at the brink fire Cinder: a shell down the gaping throat is what hurts (a brave leap from above works too).
// From phase 2 he also bites at the ledge: step back and his teeth stay stuck in the iron, nape open for a stomp.
// States 0 swims, idle · 1 swells (tell) · 2 flop: waves run out over both ledges · 3 gulps slag (tell) · 4 spits · 5 the tide falls (tell) · 6 GASPS = open, pull · 7 hit: chokes and sinks
//        8 aims a bite (tell, e.bx = where) · 9 bites · 10 teeth stuck = open · 11 slides back · 12 flood warning (tell) · 13 flood: ledges under magma, stand on the plates or sit in a mortar
// hp 7 → phases: 1 = waves, spit, low tide · 2 = + bite, flood · 3 = double waves in the flood's wake, faster tides, spit during the flood, double bite
// The magma is W.rise (the renderer already draws it): e.my = its height, e.ty = where it is going. Tide marks: low +30, normal +13, flood -26 (px below the ledge line)
// ============================================================================
ARENAS.bossSlag2 = [`
#..............................#
#..............................#
#..............................#
#..............................#
|..............................|
|..............................|
|..............................|
|..............................|
|......y................Y......|
|====......................====|
|..............................|
|..............B...............|
########................########
########................########
########LLLLLLLLLLLLLLLL########`, { arena: 1, B: ['bossSlag2'], y: ['barrel', { a: 52, sw: 30, sp: 1.7 }], Y: ['barrel', { a: -52, sw: 30, sp: 1.7, ph: 3.14 }] }];
const SLAG2_SEQ = ['', 'WGLG', 'BGWFLG', 'BWFBLF'], SLAG2_TIDE = [30, 13, -26], SLAG2_BRINK = 128;           // Wave · sLag spit · low tide Gasp · Bite · Flood (always ends in a gasp)
const slag2Open = e => e.st === 6 && e.tm > .2 || e.st === 10;
EN.bossSlag2 = {
  kind: 'boss', name: 'Slagmaw Unbound', title: 'The Hunger Got Out', w: 60, h: 60, hp: 7, m: 2,
  upd(W, e, P) {
    const A = arenaOf(W), gy = A.y1 - 3 * T, ph = e.ph || 1, mid = (A.x0 + A.x1) / 2, bl = A.x0 + SLAG2_BRINK, br = A.x1 - SLAG2_BRINK, ps = P.x + 5 > mid ? 1 : -1, fight = W.arena === 1 && !e.dying; bossPen(W, P);
    const set = s => { e.st = s; e.tm = 0; };
    if (e.k === undefined) { e.k = 0; e.my = SLAG2_TIDE[0] + 2; e.ty = e.my; e.x = mid - 30; e.y = gy + 6; e.dir = -1; e.can = 0; e.inb = 0; e.rep = 0; }
    // ---- the pool. W.rise is rebuilt by a respawn, so a retry starts dry
    if (fight && !(W.rise && W.rise.sl)) W.rise = { sl: 1, x0: bl, x1: br, gy, on: 1, y: gy + e.my, to: gy + e.my, spd: 0, trig: 0, vert: 0, kind: 'magma' };
    const R = W.rise; if (R && R.on) {
      if (fight) { const dn = e.ty > e.my; e.my = toward(e.my, e.ty, (dn ? 40 : e.ty < 0 && e.my < 2 ? 34 : 24) * DT); R.y = R.to = gy + e.my + Math.sin(W.t * 1.9) * 1.2; } else if (e.dying) { R.to = 1e5; R.spd = 0; R.y += 50 * DT; if (R.y > gy + 34) W.rise = null; }
      const sf = Math.min(R.y, gy + 32); if (fight && P.st === 'play' && P.over <= 0 && P.y + 18 > sf && P.y < sf + 90) {       // hot foot: a heart, and you are thrown clear (never a pit fall, never a death trap)
        hurt(W, 'lava', P.x + 5 - P.face); if (P.st === 'play') { P.y = Math.min(P.y, sf - 18); P.vy = -430; P.vx *= .4; P.lock = .05; P.dashT = P.pound = P.ground = P.ride = 0; P.dashN = Math.max(1, P.dashN); P.jets = 1; P.jumping = P.cut = 0; emit(W, 'splash', P.x + 5, sf, { lava: 1, v: 260 }); }
      }
    }
    // ---- shot from a mortar: for .9 s Cinder is a shell
    if (P.st === 'barrel') e.inb = 1; else if (e.inb) { e.inb = 0; e.can = .95; } if (e.can > 0) { e.can -= DT; if (P.ground || P.st !== 'play') e.can = 0; }
    const st = e.st, biting = st === 9 || st === 10, tall = st === 5 ? clamp(e.tm / .9, 0, 1) : st === 6 ? 1 : 0;
    e.w = biting ? 64 : 60; e.h = biting ? 38 : 60;
    if (!biting) { const ty = W.arena === 0 ? gy + 4 : e.dying ? gy - 40 + e.dT * 34 : st === 1 ? gy + e.my - 16 : st === 13 || st === 12 ? gy + e.my - 30 : lerp(gy + e.my - 48, gy - 88, tall) + Math.sin(W.t * 2.1) * 2.5; e.vy = clamp((ty - e.y) * 6, -170, 150); e.y += e.vy * DT; if (st !== 11 || e.dying) { const v = clamp((mid - 30 - e.x) * 5, -240, 240); e.x += v * DT; } }
    if (bossIdle(W, e)) return;
    bossMercy(W, e, P, 40, 64); if (ph === 2 && !e.mer2) { e.mer2 = 1; if (P.hp < W.maxHp) spawn(W, 'item', (ps < 0 ? A.x0 + 40 : A.x1 - 40) - 7, gy - 80, { k: 'berry', still: 1 }); }
    if (!e.go) { e.go = 1; e.tm = -1; e.ty = SLAG2_TIDE[1]; emit(W, 'roar', mid, gy); emit(W, 'rumble', mid, gy); }
    e.tm += DT; const cx = e.x + e.w / 2; if (!biting && st !== 8) e.dir = ps;
    const next = () => { const q = SLAG2_SEQ[ph], c = q[e.k++ % q.length]; e.n = 0; e.rep = 0; if (c === 'W') { e.rep = ph === 1 ? 1 : 2; set(1); emit(W, 'rumble', mid, gy); } else if (c === 'L') { set(3); emit(W, 'snort', cx, e.y); } else if (c === 'G') { set(5); e.ty = SLAG2_TIDE[0]; emit(W, 'rumble', mid, gy + 10); } else if (c === 'B') { e.rep = ph === 3 ? 1 : 0; e.dir = ps; set(8); emit(W, 'snort', cx, e.y + 10); } else { set(12); emit(W, 'rumble', mid, gy); emit(W, 'roar', mid, e.y + 10); } };
    if (st === 0) { e.ty = SLAG2_TIDE[1]; if (P.st !== 'play' && P.st !== 'barrel') e.tm = Math.min(e.tm, .3); if (e.tm > 1.25 - ph * .15 && Math.abs(e.my - e.ty) < 3) next(); }
    else if (st === 1) { if (e.tm > .9 - ph * .04) { set(2); emit(W, 'crush', mid, gy + 4); emit(W, 'splash', mid, gy + e.my, { lava: 1, v: 300 }); for (const d of [-1, 1]) spawn(W, 'slag2Wave', d < 0 ? bl - 12 : br - 12, gy - 20, { boss: 1, vx: d * (112 + ph * 8), dir: d, warn: .22, gy }); } }
    else if (st === 2) { if (e.tm > (e.rep > 1 ? .5 : 1.15)) { if (--e.rep > 0) { e.st = 1; e.tm = .3; } else set(0); } }
    else if (st === 3) { if (e.tm > .7) { set(4); e.n = 0; emit(W, 'roar', cx, e.y + 24); } }
    else if (st === 4) { const n = 2 + ph; slag2Spit(W, e, P, n, gy, ps, A); if (e.tm > n * .24 + 1) { set(0); } }
    else if (st === 5) { e.ty = SLAG2_TIDE[0]; if (e.my > SLAG2_TIDE[0] - 3 && e.tm > .9) { set(6); emit(W, 'screech', cx, e.y + 10); } }
    else if (st === 6) {                              // beached: gasping for heat. The pull starts gently and never beats a run
      e.ty = SLAG2_TIDE[0]; if (P.st === 'play') { const f = Math.min(1, e.tm * 1.2) * (30 + ph * 8) * (P.ground ? .75 : .5) * (W.ch.anchor ? .45 : 1); if (e.can <= 0) P.wx = -ps * f; }
      if (e.tm > 5 - ph * .4) { set(0); emit(W, 'snort', cx, e.y); }
    } else if (st === 7) { e.ty = SLAG2_TIDE[1]; if (e.tm > 1.1) set(0); }
    else if (st === 8) {                              // leans to your side, jaws wide, eyes fixed on one spot of the ledge
      const s = e.dir, reach = clamp(s < 0 ? bl - P.x - 5 + 10 : P.x + 5 - br + 10, 34, 66); if (e.tm < .5) e.bx = s < 0 ? bl - reach : br + reach; e.x += clamp((mid - 30 + s * 34 - e.x) * 5, -200, 200) * 2 * DT;
      if (e.tm > 1.02 - ph * .06) { set(9); e.sx0 = e.x; e.sy0 = e.y; emit(W, 'dash', cx, e.y + 14, { dx: s, dy: 0, boss: 1 }); }
    } else if (st === 9) { const s = e.dir, k = Math.min(1, e.tm / .2), tx = s < 0 ? e.bx : e.bx - 64; e.x = lerp(e.sx0, tx, k); e.y = lerp(e.sy0, gy - 38, k) - Math.sin(k * Math.PI) * 14; if (k >= 1) { set(10); e.y = gy - 38; emit(W, 'crush', s < 0 ? e.x + 6 : e.x + 58, gy); emit(W, 'clank', s < 0 ? e.x + 4 : e.x + 60, gy - 4); } }
    else if (st === 10) { if (e.tm > 2.3 - ph * .15) { set(11); emit(W, 'snort', cx, e.y); } }
    else if (st === 11) { e.x += clamp((mid - 30 - e.x) * 4, -170, 170) * DT; if (e.tm > .8) { if (e.rep) { e.rep = 0; e.dir = ps; set(8); } else set(0); } }
    else if (st === 12) { e.ty = e.tm > 1.2 ? SLAG2_TIDE[2] : SLAG2_TIDE[1] - 4; if (e.my < SLAG2_TIDE[2] + 2) { set(13); e.n = 0; } }
    else if (st === 13) { e.ty = SLAG2_TIDE[2]; const n = ph === 3 ? 4 : 3; if (e.tm > .3) { e.tm -= .3; slag2Spit(W, e, P, n, gy, ps, A); e.tm += .3; } if (e.tm > (ph === 3 ? 2.9 : 2.5)) { set(5); e.ty = SLAG2_TIDE[0]; emit(W, 'rumble', mid, gy); } }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const A = arenaOf(W), mid = (A.x0 + A.x1) / 2, open = slag2Open(e), s = P.x + 5 < e.x + e.w / 2 ? -1 : 1, home = P.x + 5 < mid ? -1 : 1, can = e.can > 0;
    const shore = Math.max(225, (128 - Math.abs(P.x + 5 - mid) + 28) / .54), fling = (vx, vy) => { P.dashT = P.pound = P.ground = P.ride = P.fly = 0; P.vx = vx; P.vy = vy; P.lock = .56;      // whatever thumb is held down: the belch always lands him ashore
      P.dashN = Math.max(1, P.dashN); P.jets = 1; P.jumping = P.cut = 0; e.can = 0; };
    const hit = n => { const d = bossDmg(W, e, n, P.x + 5, P.y + 8); if (d && !e.dying) { e.st = e.st === 10 ? 11 : 7; e.tm = 0; e.rep = 0; emit(W, 'splash', e.x + e.w / 2, e.y + 14, { lava: 1, v: 220 }); } return d; };
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) bossDmg(W, e, .5); else emit(W, 'clank', P.x < e.x ? e.x : e.x + e.w, e.y + 14); return 1; }
    if (open && (can || how === 'stomp' || how === 'pound' || how === 'dash' || how === 'over')) { hit(1); fling(home * shore, -345); return 1; }          // right down the throat; the belch carries you back ashore
    if (how === 'over') { if (e.hitT <= 0) hit(1); fling(home * shore, -345); return 1; }
    if (can || how === 'stomp' || how === 'pound') { emit(W, 'clank', P.x + 5, P.y + 12); fling(home * shore, -335); return 1; }                          // rubber-hot hide: thrown back, unhurt
    if (open && e.st === 10 || e.hitT > .4 || e.st === 11 || e.st === 7) return 1;
    if (boxHit(P, e, 7)) hurt(W, 'boss', e.x + e.w / 2 - s); return 1;
  },
};
// a volley of slag balls (EN.slagBall of the old Slagmaw), all aimed at the ledge Cinder is on
function slag2Spit(W, e, P, n, gy, ps, A) {
  if (e.n >= n || e.tm < e.n * .24) return; const lo = ps < 0 ? A.x0 + 24 : A.x1 - SLAG2_BRINK + 8, hi = ps < 0 ? A.x0 + SLAG2_BRINK - 8 : A.x1 - 24, i = e.n++, o = (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 46, tx = P.x + 5 + o; if (i && (tx < lo || tx > hi)) return;
  const sx = e.x + 30 + e.dir * 12, sy = e.y + 12, vy = -300 - rnd(W) * 20, g = 400, dy = gy - 8 - sy, tt = (-vy + Math.sqrt(vy * vy + 2 * g * dy)) / g, x = clamp(tx, lo, hi); spawn(W, 'slagBall', sx - 5, sy - 5, { boss: 1, vx: (x - sx) / tt, vy, gy, tx: x }); emit(W, 'spit', sx, sy);
}
// a crest of magma that washes over the ledge to the wall. st 0 swelling at the brink (warn) · 1 running · 2 sinking away
EN.slag2Wave = { kind: 'haz', w: 24, h: 20, m: 4, boss: 1,
  upd(W, e) { const A = arenaOf(W); e.tm += DT; if (e.st === 0) { if (e.tm > e.warn) { e.st = 1; e.tm = 0; } return; } if (e.st === 1) { e.x += e.vx * DT; if (e.x < A.x0 + 14 || e.x + e.w > A.x1 - 14) { e.st = 2; e.tm = 0; emit(W, 'splash', e.x + 12, e.gy - 4, { lava: 1, v: 120 }); } } else if (e.tm > .3) e.dead = 1; if (W.rise && W.rise.on && W.rise.y < e.gy - 4) e.dead = 1; },
  hit(W, e, P) { if (e.st === 1) hurt(W, 'slag', e.x + 12 - sgn(e.vx) * 6); } };
