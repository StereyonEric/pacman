// ============================================================================
// sim/boss4.js : SLAGMAW (world 4) — furnace-crab squatting in a lava trough; both belts feed you to it
// Two hammer claws (EN.slagClaw) are commanded by the body. A claw hurts ONLY while it is dropping; stuck in the
// floor it is a step you can stand on. The iron head is stomp-proof (clank) until the furnace overheats and the lid blows open.
// Body  0 idle · 1 claw volley · 2 spit tell .60s · 3 spitting · 4 overheat tell .60s (whistle, shaking) · 5 slumped, lid OPEN 4.4s
//       6 clamps shut after a hit · 7 meltdown (phase 3 intro 4.3s: crane plates come down to the floor, then ride up with the magma)
// Claw  0 hover · 1 rise & track .45s · 2 locked, trembling .40s (tell = .85s total, shadow on the floor) · 3 drop · 4 stuck .75s · 5 return
// hp 6 → phases: 1 = single claws, 3 slag balls · 2 = hammer rush of 3, 4 balls · 3 = magma floor: 2 hammers, fight from the crane plates
// Weak players: a berry waits on the nearer wall ledge if you enter phase 2 or 3 hurt, and the closed body only shoves (it never moves)
// ============================================================================
ARENAS.bossSlag = [`
#............................#
#............................#
#............................#
#............................#
|............................|
|............................|
|............................|
|............................|
|............................|
|===......................===|
|............................|
|............................|
|.............B..............|
#######}}}}LLLLLLLL{{{{#######
##############################
##############################`, { arena: 1, B: ['bossSlag'] }];
const SLAG_SEQ = ['', 'CSO', 'HSO', 'SHO'];                         // Claw, Spit, Hammer rush, Overheat
const SLAG_MAG = 22;                                                 // magma height above the floor in phase 3
const slagUp = (e, gy) => gy - (e.st === 5 || e.st === 4 && e.tm > .45 ? 48 : 84) - (e.my || 0) * (SLAG_MAG + 2);   // body top
EN.bossSlag = {
  kind: 'boss', name: 'Slagmaw', title: 'Hunger of the Foundry', w: 58, h: 62, hp: 6, m: 3,
  upd(W, e, P) {
    const A = arenaOf(W), gy = A.y1 - 3 * T, ph = e.ph || 1, mid = (A.x0 + A.x1) / 2; bossPen(W, P);
    if (e.k === undefined) { e.k = 0; e.my = 0; e.ht = 0; e.lid = 0; e.x = mid - e.w / 2; e.y = gy - 30; e.dir = -1; for (const s of [-1, 1]) spawn(W, 'slagClaw', mid + s * 70 - 16, gy - 40, { s, dir: s }); for (const s of [-1, 1]) spawn(W, 'slagLift', mid + s * 106 - 40, A.y0 + 12, { s, gy, bx: mid + s * 106 - 40 }); }
    const ty = W.arena === 0 ? gy - 34 : e.dying ? gy - 40 + e.dT * 22 : slagUp(e, gy); const v = clamp((ty - e.y) * 6, -150, e.st === 5 ? 190 : 120); e.vy = v; e.y += v * DT;
    e.lid = toward(e.lid, e.st === 5 && e.tm > .12 ? 1 : 0, DT * 6);
    // ---- the magma (W.rise is rebuilt by respawn, so a retry always starts dry)
    const R = W.rise;
    if (e.dying && R && R.on) { R.to = 1e5; R.spd = 0; R.y += 70 * DT; if (R.y > gy + 14) W.rise = null; }
    const sf = R && R.on ? liqAt(W, P.x + 5, gy + 4) === LAVA ? Math.min(R.y, gy) : R.y : 1e9;      // (checked before touchTiles can: with a rising hazard on, a normal lava fall would be instant death)
    if (P.st === 'play' && P.over <= 0 && P.y + 18 > sf && P.y < sf + 60) {      // hot foot: costs a heart, but launches you clear
      hurt(W, 'lava', P.x + 5 - P.face); if (P.st === 'play') { P.y = Math.min(P.y, sf - 18); P.vy = -425; P.vx *= .4; P.lock = .05; P.dashT = 0; P.pound = 0; P.ground = 0; P.ride = 0; P.dashN = 1; P.jets = 1; P.jumping = 0; P.cut = 0; emit(W, 'splash', P.x + 5, sf, { lava: 1, v: 260 }); }
    }
    if (bossIdle(W, e)) return;
    bossMercy(W, e, P, 40, 64); if (ph === 2 && !e.mer2) { e.mer2 = 1; if (P.hp < W.maxHp) spawn(W, 'item', (P.x < mid ? A.x0 + 40 : A.x1 - 40) - 7, gy - 80, { k: 'berry', still: 1 }); } if (!e.go) { e.go = 1; e.tm = -.8; emit(W, 'roar', mid, e.y + 20); }
    e.tm += DT; e.dir = faceP(e, P); e.ht = toward(e.ht, e.st === 5 ? .25 : Math.min(1, (e.heat || 0)), DT * .5);
    const L = [null, null]; for (const o of W.ents) if (o.t === 'slagClaw') L[o.s > 0 ? 1 : 0] = o;
    const ps = P.x + 5 > mid ? 1 : 0, order = i => { const c = L[i]; if (!c || c.st) return 0; c.st = 1; c.tm = 0; emit(W, 'snort', c.x + 16, c.y); return 1; };
    const idle = !L[0] || !L[1] || !L[0].st && !L[1].st;
    if (e.newPh && ph === 3 && e.st !== 6) { e.newPh = 0; e.st = 7; e.tm = 0; e.k = 0; emit(W, 'roar', mid, e.y); emit(W, 'rumble', mid, gy); W.rise = { on: 1, y: gy + 12, to: gy + 12, spd: 0, trig: 0, vert: 0, kind: 'magma' }; }
    if (ph === 3 && R && R.on) { const k = e.st === 7 ? clamp((e.tm - 2.3) / 1.8, 0, 1) : 1; e.my = k; R.y = lerp(gy + 12, gy - SLAG_MAG, k) + Math.sin(W.t * 1.7) * 1.5 * k; R.to = R.y; }
    if (e.st === 0) { if (e.tm > 1.05 - ph * .1 && idle) { const q = SLAG_SEQ[ph], c = q[e.k++ % q.length]; e.tm = 0; e.n = 0; e.heat = Math.min(1, (e.heat || 0) + .34); e.st = c === 'S' ? 2 : c === 'O' ? 4 : 1; e.rep = c === 'H' ? 5 - ph : Math.min(ph, 2); if (c === 'S') emit(W, 'snort', mid, e.y + 20); if (c === 'O') emit(W, 'jet', mid, e.y); } }
    else if (e.st === 1) {                            // claws: one after another, always on Cinder's side first
      if (e.n < e.rep && e.tm > e.n * .8) { if (order(e.n & 1 ? 1 - ps : ps) || order(ps) || order(1 - ps)) e.n++; else e.tm -= DT; }
      if (e.n >= e.rep && idle) { e.st = 0; e.tm = .3; }
    } else if (e.st === 2) { if (e.tm > .6) { e.st = 3; e.tm = 0; e.n = 0; emit(W, 'roar', mid, e.y + 24); } }
    else if (e.st === 3) {
      const n = Math.min(2 + ph, 4); if (e.n < n && e.tm > e.n * .2) { const o = (e.n & 1 ? 1 : -1) * Math.ceil(e.n / 2) * 56, sx = mid + e.dir * 12, sy = e.y + 30, vy = -285 - rnd(W) * 25, g = 400, dy = gy - 8 - sy, tt = (-vy + Math.sqrt(vy * vy + 2 * g * dy)) / g, tx = clamp(P.x + 5 + o, A.x0 + 24, A.x1 - 24); spawn(W, 'slagBall', sx - 5, sy - 5, { boss: 1, vx: (tx - sx) / tt, vy, gy, tx }); emit(W, 'spit', sx, sy); e.n++; }
      if (e.tm > n * .2 + .9) { e.st = 0; e.tm = .1; }
    } else if (e.st === 4) { if (e.tm > .6) { e.st = 5; e.tm = 0; emit(W, 'crackle', mid, e.y); emit(W, 'stone', mid, e.y); } }
    else if (e.st === 5) { e.heat = 0; if (e.tm > 4.4) { e.st = 0; e.tm = .2; emit(W, 'clank', mid, e.y); } }
    else if (e.st === 6) { if (e.tm > .9) { e.st = 0; e.tm = .2; } }
    else if (e.st === 7) { if (e.tm > 4.3) { e.st = 0; e.tm = .4; } }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const open = e.st === 5, hit = n => { const d = bossDmg(W, e, n, P.x + 5, e.y); if (d) { e.st = 6; e.tm = 0; e.heat = 0; emit(W, 'clank', e.x + 29, e.y); } return d; };
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) bossDmg(W, e, .5); else emit(W, 'clank', P.x < e.x ? e.x : e.x + e.w, e.y + 14); return 1; }
    if (how === 'stomp' || how === 'pound') { if (open) hit(1); else emit(W, 'clank', P.x + 5, e.y); bounceBoss(W, P, e, 330); P.vx = sgn(P.vx) * 205; P.lock = .28; return 1; }     // always carries you back over the trough
    if (how === 'over' || how === 'dash' && open) { hit(1); P.dashT = 0; P.vx = -faceP(e, P) * -200; P.vy = -300; P.lock = .2; return 1; }
    const s = P.x + 5 < e.x + 29 ? -1 : 1;
    if (!open && P.lock <= 0) emit(W, 'clank', P.x + 5, P.y + 8); P.vx = s * (open ? 170 : 205); P.vy = Math.min(P.vy, -240); P.lock = open ? .16 : .24; P.dashT = 0; P.dashN = 1; return 1;     // it never moves, so its flank only shoves you back ashore (claws, slag and magma do the hurting)
  },
};
// hammer claw. s = side. Follows the body, or executes one slam when the body sets st=1
EN.slagClaw = { kind: 'haz', w: 32, h: 26, m: 4, boss: 1, top: e => e.st === 4,
  upd(W, e, P) {
    const A = arenaOf(W), b = bossOf(W); if (!b) { e.dead = 1; return; } const gy = A.y1 - 3 * T, mid = (A.x0 + A.x1) / 2, ph = b.ph || 1; e.tm += DT;
    if (b.dying) { e.st = 6; e.vy = Math.min(e.vy + 700 * DT, 300); e.y = Math.min(gy - 26, e.y + e.vy * DT); return; }            // drops dead
    const go = (x, y, k) => { e.vx = clamp((x - e.x) * k, -330, 330); e.vy = clamp((y - e.y) * k, -330, 330); e.x += e.vx * DT; e.y += e.vy * DT; };
    const wl = b.my > .5 ? 68 : 18, lo = e.s < 0 ? A.x0 + wl : mid + 44, hi = e.s < 0 ? mid - 76 : A.x1 - wl - 32;
    if (e.st === 0 || e.st === 5) { const op = b.st === 5 || b.st === 4; go(mid + e.s * (op ? 92 : 74) - 16, op ? gy - 22 - b.my * 14 : b.y + 22 + Math.sin(W.t * 2.4 + e.s) * 5, e.st ? 5 : 4); if (e.st === 5 && e.tm > .55) { e.st = 0; e.tm = 0; } }
    else if (e.st === 1) { go(clamp(P.x + 5 - 16, lo, hi), gy - 116 - b.my * 26, 8); if (e.tm > .45) { e.st = 2; e.tm = 0; e.vx = e.vy = 0; emit(W, 'rumble', e.x + 16, e.y + 26); } }
    else if (e.st === 2) { if (e.tm > .4) { e.st = 3; e.tm = 0; e.vy = 120; } }
    else if (e.st === 3) {
      e.vy = Math.min(e.vy + 1900 * DT, 460); e.y += e.vy * DT; let fy = gy, lift = null; if (W.rise && W.rise.on && b.my > .5) fy = W.rise.y + 18;
      if (b.my > .5) for (const o of PL) if (o.t === 'slagLift' && e.x + 26 > o.x && e.x + 6 < o.x + o.w && e.y + 26 >= o.y && e.y < o.y) { fy = o.y; lift = o; }
      if (e.y + 26 >= fy) { e.y = fy - 26; e.vy = 0; e.st = 4; e.tm = 0; e.lf = lift ? lift.s : 0; if (lift) lift.kick = 1; if (b.my > .5 && !lift) emit(W, 'splash', e.x + 16, fy - 10, { lava: 1, v: 260 }); emit(W, 'crush', e.x + 16, fy); if (b.my < .5) spawn(W, 'slagHot', e.x - 5, gy - 6, { boss: 1, life: 1.5 + ph * .2, gy }); }
    } else if (e.st === 4) { if (e.lf) for (const o of W.ents) if (o.t === 'slagLift' && o.s === e.lf) { e.y = o.y - 26; e.x += o.x - o.px; } if (e.tm > .75) { e.st = 5; e.tm = 0; } }
  },
  hit(W, e) { if (e.st === 3) hurt(W, 'claw', e.x + 16); } };
// patch of hot slag: rides the belts, cools to harmless in the last .5s
EN.slagHot = { kind: 'haz', w: 42, h: 7, m: 1, boss: 1,
  upd(W, e) { e.tm += DT; const t = tAt(W, Math.floor((e.x + e.w / 2) / T), Math.floor((e.gy + 4) / T)); e.x += (t === CONVR ? 58 : t === CONVL ? -58 : 0) * DT; if (t === LAVA && !e.st) { e.st = 1; e.tm = Math.max(e.tm, e.life - .5); } if (e.tm > e.life) e.dead = 1; if (W.rise && W.rise.on && W.rise.y < e.gy) e.dead = 1; },
  hit(W, e) { if (e.tm > .08 && e.tm < e.life - .5 && W.P.y + 15 > e.y + 2) hurt(W, 'hot', e.x + e.w / 2); } };
EN.slagBall = { kind: 'haz', w: 10, h: 10, m: 1, boss: 1,
  upd(W, e) { e.tm += DT; e.vy += 400 * DT; e.x += e.vx * DT; e.y += e.vy * DT; const m = W.rise && W.rise.on ? W.rise.y : 1e9;
    if (e.y > m - 4) { e.dead = 1; emit(W, 'splash', e.x + 5, m, { lava: 1, v: 120 }); return; }
    if (e.y > e.gy - 10) { e.dead = 1; const t = tAt(W, Math.floor((e.x + 5) / T), Math.floor((e.gy + 4) / T)); if (t === LAVA) emit(W, 'splash', e.x + 5, e.gy, { lava: 1, v: 100 }); else { emit(W, 'puff', e.x + 5, e.y + 6, { spit: 1, slag: 1 }); spawn(W, 'slagHot', e.x - 6, e.gy - 6, { boss: 1, w: 22, life: 1, gy: e.gy }); } } },
  hit(W, e) { hurt(W, 'slag', e.x + 5 - sgn(e.vx) * 4); } };
// crane plate: parked under the roof until the meltdown, comes down to the floor, then rises with the magma and drifts
EN.slagLift = { kind: 'plat', w: 80, h: 8,
  upd(W, e, P) {
    const b = bossOf(W), A = arenaOf(W); e.tm += DT; const my = b ? b.my || 0 : 0; e.off = 0;
    if (!b) { if (W.arena === 2) { e.y = Math.min(e.y + 40 * DT, e.gy - 8); } return; }
    let ty = A.y0 + 12, k = 1.2; if ((b.ph || 1) === 3 && !b.dying) { const dn = b.st === 7 && b.tm < 2.5; ty = dn ? e.gy - 13 : e.gy - 13 - my * 58; k = 2.6; e.a = (e.a || 0) + DT * my; } else if (b.dying) { ty = e.gy - 9; k = 2; }
    if (e.kick) { e.kick = 0; e.dip = 60; } e.dip = (e.dip || 0) - ((e.off2 || 0) * 60 + (e.dip || 0) * 5) * DT; e.off2 = (e.off2 || 0) + e.dip * DT * 3;
    e.by = e.by === undefined ? e.y : e.by + clamp((ty - e.by) * k, -70, 130) * DT; e.y = e.by + e.off2; e.x = e.bx + Math.sin((e.a || 0) * .8) * 14 * e.s;
  } };
