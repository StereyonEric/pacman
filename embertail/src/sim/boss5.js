// ============================================================================
// sim/boss5.js : LADY LUMEN, Queen of the Drowned Lanterns (world 5)
// The room is DRY when Cinder walks in (so the arena trigger works on foot), then
// the gates slam and the sea pours in. All tiles are restored if the fight restarts.
// Loop: she drifts to the far side, then picks from a phase pattern (LUM_PAT):
//   C charge      tell .80/.72/.65 s (rears back, jaws open; height locks .28 s before launch)
//   D double      charge, rebound tell .55 s, charge again
//   M mines       tell .55 s (cheeks swell), 3-5 slow drifting mines. DASH into a mine to bat it.
//   I inhale      tell .70 s (gills flare) then 2.1 s of current (45-85 px/s, you swim 98-138)
//   X lights out  .9 s fade + 1.5 s of false lures, then a full charge tell with burning eyes
// Vulnerable (st 3, 2.7-2.2 s): after ramming a wall, or when a mine flies down her throat.
// ============================================================================
ARENAS.bossLumen = [`
#..............E.............#
#............................#
#............................#
#............................#
|............................|
|............................|
|............................|
|.....................B......|
|............................|
|............................|
|............................|
|............................|
##############################
##############################
##############################`, { arena: 1, B: ['bossLumen'], E: ['lumlamps'] }];
const LUM_PAT = ['', 'CMI', 'DMIC', 'XMID'], LUM_TELL = [0, .8, .72, .65], LUM_TOP = 2, LUM_BOT = 11;
const lumMouth = e => [e.x + 27 + e.dir * 24, e.y + 27];
// flood (on=1) or drain the interior down to `row`
function lumFill(W, on, row) {
  const A = arenaOf(W), c0 = A.x0 / T + 1, c1 = A.x1 / T - 2, r0 = A.y0 / T;
  for (let r = r0 + LUM_BOT; r >= r0 + row; r--) for (let c = c0; c <= c1; c++) { const i = r * W.w + c; if (W.L.tiles[i] === AIR && W.tiles[i] !== (on ? WATER : AIR)) setT(W, i, on ? WATER : AIR); }
}
function lumGo(W, e, cx, cy, sp, ac) {
  const A = arenaOf(W); e.vx = toward(e.vx, clamp((cx - e.x - 27) * 2.4, -sp, sp), ac * DT); e.vy = toward(e.vy, clamp((cy - e.y - 20) * 2.4, -sp, sp), ac * DT);
  e.x = clamp(e.x + e.vx * DT, A.x0 + 18, A.x1 - 18 - e.w); e.y = clamp(e.y + e.vy * DT, A.y0 + 34, A.y1 - 58 - e.h);
}
function lumDaze(W, e, ck) { e.st = 3; e.tm = 0; e.ck = ck; e.vx = -e.dir * 60; e.vy = 20; e.rep = 0; }
function lumChoke(W, e, m) {
  if (e.st === 3 || e.st >= 8 || e.dying || e.hitT > 0 || W.arena !== 1) return 0;
  m.dead = 1; emit(W, 'crush', m.x + 7, m.y + 7); emit(W, 'thud', e.x + 27, e.y + 20, { big: 1 }); addCombo(W, 'kick', m.x + 7, m.y, 100, 4); lumDaze(W, e, 1); return 1;
}
EN.lumlamps = { kind: 'deco' };                    // art only: drowned chandeliers that die in phase 3
EN.lummine = {
  kind: 'haz', w: 14, h: 14, m: 2, boss: 1,
  upd(W, e, P) {
    e.tm += DT; const b = bossOf(W), cx = e.x + 7, cy = e.y + 7;
    if (e.bat > 0) {                               // batted by a dash: flies straight, stuns her
      e.bat -= DT; e.x += e.vx * DT; e.y += e.vy * DT; if (b && boxHit(e, b, 3) && lumChoke(W, b, e)) return;
      if (e.bat <= 0 || !freeAt(W, e.x + 3, e.y + 3, 8, 8)) { e.dead = 1; emit(W, 'puff', cx, cy); } return;
    }
    if (b && b.st === 7) {                         // caught in her inhale
      const [mx, my] = lumMouth(b), dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy) || 1; e.vx = toward(e.vx, dx / d * 135, 300 * DT); e.vy = toward(e.vy, dy / d * 135, 300 * DT);
      if (d < 15 && lumChoke(W, b, e)) return;
    } else { const f = e.tm < .8 ? 0 : 1; e.vx = toward(e.vx, f * clamp(P.x + 5 - cx, -15, 15), 120 * DT); e.vy = toward(e.vy, f * clamp(P.y + 8 - cy, -13, 13), 120 * DT); }
    if (freeAt(W, e.x + e.vx * DT, e.y, 14, 14)) e.x += e.vx * DT; if (freeAt(W, e.x, e.y + e.vy * DT, 14, 14)) e.y += e.vy * DT;
    if (e.tm > (e.life || 9)) { e.dead = 1; emit(W, 'puff', cx, cy); }
  },
  hit(W, e, P) {
    if (e.tm < .15) return;
    if (P.dashT > 0 || P.over > 0) { if (!(e.bat > 0)) { e.bat = 1; e.vx = P.dx * 265; e.vy = P.dy * 265; if (!e.vx && !e.vy) e.vx = P.face * 265; emit(W, 'kick', e.x + 7, e.y + 7); } return; }
    if (e.bat > 0) return; if (hurt(W, 'mine', e.x + 7)) { e.dead = 1; emit(W, 'puff', e.x + 7, e.y + 7); }
  },
};
EN.bossLumen = {
  kind: 'boss', name: 'Lady Lumen', title: 'Queen of the Drowned Lanterns', w: 54, h: 40, hp: 6,
  make(e) { e.wake = 60 * T; },                    // wake off-screen so a retry never shows the old flood
  init(W) { lumFill(W, 0, 0); },
  upd(W, e, P) {
    if (bossIdle(W, e)) { if (e.dying) { const A = arenaOf(W); e.y = Math.min(e.y + 14 * DT, A.y1 - 48 - e.h); } return; }
    e.tm += DT; const A = arenaOf(W), px = P.x + 5, py = P.y + 8, cx = e.x + 27, cy = e.y + 20, mid = (A.x0 + A.x1) / 2, ph = e.ph;
    if (!e.in) { e.in = 1; e.st = 10; e.tm = 0; e.n = 0; e.by = e.y; emit(W, 'rumble', cx, A.y1 - 48); }
    if (e.newPh) { e.newPh = 0; e.n = 0; }
    if (e.st === 10) {                             // the sea pours in
      const r = LUM_BOT - Math.floor(e.tm / .13); if (r >= LUM_TOP && r !== e.row) { e.row = r; lumFill(W, 1, r); if (r % 3 === 0) emit(W, 'splash', mid + (r % 2 ? 90 : -90), (A.y0 / T + r) * T, { v: 160 }); }
      e.dir = faceP(e, P); lumGo(W, e, A.x1 - 100, A.y0 + 104, 60, 80); if (e.tm > 1.5 && !e.ro) { e.ro = 1; emit(W, 'roar', cx, cy); } if (e.tm > 2.2) { e.st = 0; e.tm = 0; }
    } else if (e.st === 0) {                       // drift to the far side
      e.dir = faceP(e, P); const tx = px < mid ? A.x1 - 88 : A.x0 + 88; lumGo(W, e, tx, clamp(py, A.y0 + 70, A.y1 - 86) + Math.sin(W.t * 2.2) * 9, 125 + ph * 12, 320);
      if (e.tm > 1.55 - ph * .18 && Math.abs(cx - px) > 105 || e.tm > 3) {
        const k = LUM_PAT[ph][e.n++ % LUM_PAT[ph].length]; e.tm = e.woke = 0; e.vx = e.vy = 0; e.rep = k === 'D' ? 1 : 0;
        if (k === 'M') { e.st = 4; emit(W, 'snort', cx, cy); } else if (k === 'I') { e.st = 6; emit(W, 'rumble', cx, cy); } else if (k === 'X') { e.st = 8; emit(W, 'screech', cx, cy); } else { e.st = 1; emit(W, 'snort', cx, cy); }
      }
    } else if (e.st === 1) {                       // charge tell
      const tl = e.reb ? .55 : LUM_TELL[ph]; if (e.tm < .1) e.dir = faceP(e, P);
      if (e.tm < tl - .28) e.y = clamp(e.y + clamp(py - cy, -1, 1) * 85 * DT, A.y0 + 34, A.y1 - 58 - e.h);
      e.x = clamp(e.x - e.dir * 20 * DT, A.x0 + 18, A.x1 - 18 - e.w); if (e.tm > tl) { e.st = 2; e.tm = 0; e.vx = 0; emit(W, 'roar', cx, cy); }
    } else if (e.st === 2) {
      e.vx = toward(e.vx, e.dir * (238 + ph * 18), 1500 * DT); e.x += e.vx * DT;
      if (e.dir < 0 ? e.x < A.x0 + 18 : e.x + e.w > A.x1 - 18) {
        e.x = clamp(e.x, A.x0 + 18, A.x1 - 18 - e.w); emit(W, 'crush', cx + e.dir * 27, cy); e.vx = 0;
        if (e.rep) { e.rep = 0; e.reb = 1; e.st = 1; e.tm = 0; e.dir *= -1; } else { e.reb = 0; lumDaze(W, e, 0); }
      }
    } else if (e.st === 3) {                       // dazed = vulnerable
      e.vx = toward(e.vx, 0, 90 * DT); e.vy = toward(e.vy, cy < A.y1 - 100 ? 16 : 0, 60 * DT); e.x = clamp(e.x + e.vx * DT, A.x0 + 18, A.x1 - 18 - e.w); e.y = clamp(e.y + e.vy * DT, A.y0 + 34, A.y1 - 58 - e.h);
      if (e.tm > 2.95 - ph * .25) { e.st = 0; e.tm = 0; e.woke = 1; }
    } else if (e.st === 4) { if (e.tm > .55) { e.st = 5; e.tm = 0; e.k = 0; } }
    else if (e.st === 5) {                         // breathe out mines in a fan
      const n = 2 + ph; if (e.k < n && e.tm > e.k * .2) { const [mx, my] = lumMouth(e), a = Math.atan2(py - my, px - mx) + (e.k - (n - 1) / 2) * .5; spawn(W, 'lummine', mx - 7, my - 7, { vx: Math.cos(a) * 150, vy: Math.sin(a) * 130, k: e.k }); e.k++; emit(W, 'spit', mx, my); }
      if (e.tm > n * .2 + .3) { e.st = 0; e.tm = .5; }
    } else if (e.st === 6) { e.dir = faceP(e, P); if (e.tm > .7) { e.st = 7; e.tm = 0; emit(W, 'roar', cx, cy); } }
    else if (e.st === 7) {                         // inhale: a current drags everything to her jaws
      const [mx, my] = lumMouth(e), dx = mx - px, dy = my - py, d = Math.hypot(dx, dy) || 1, f = Math.min(1, e.tm / .5) * (45 + 45 * clamp(1 - d / 320, 0, 1));
      if (P.st === 'play' && P.dashT <= 0) { const q = W.ch.anchor ? .45 : 1; P.wx = dx / d * f * q; if (!P.ground) P.vy += dy / d * 190 * q * DT; } if (Math.abs(dx) > 20) e.dir = faceP(e, P);
      if (e.tm > 2.1) { e.st = 0; e.tm = .3; }
    } else if (e.st === 8) {                       // lights out
      if (e.tm > .9) {
        e.st = 9; e.tm = 0; const s = px < A.x0 + 170 ? 1 : px > A.x1 - 170 ? -1 : rnd(W) < .5 ? -1 : 1; e.x = s > 0 ? A.x1 - 40 - e.w : A.x0 + 40; e.y = clamp(py - 20, A.y0 + 40, A.y1 - 60 - e.h); e.vx = e.vy = 0;
        for (let k = 0; k < 3; k++) { const x = A.x0 + 70 + k * 165 + rnd(W) * 30, y = A.y0 + 56 + rnd(W) * 84; if (Math.hypot(x - px, y - py) > 60) spawn(W, 'lummine', x, y, { lk: 1, life: 6, tm: .2 }); }
      }
    } else if (e.st === 9) { e.dir = faceP(e, P); e.y = clamp(e.y + clamp(py - cy, -1, 1) * 50 * DT, A.y0 + 34, A.y1 - 58 - e.h); if (e.tm > 1.5) { e.st = 1; e.tm = 0; emit(W, 'snort', cx, cy); } }
  },
  contact(W, e, how, P) {
    if (e.dying || e.st >= 8) return 1; const open = e.st === 3, x = P.x + 5, y = P.y + 8;
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) bossDmg(W, e, how === 'shell' ? 1 : .5); else emit(W, 'clank', e.x + 27, e.y + 14); return 1; }
    if (how === 'stomp' || how === 'pound' || how === 'over' || how === 'dash' && open) {
      if (open || how === 'over') { if (bossDmg(W, e, 1, x, y)) { e.st = 0; e.tm = -.5; e.reb = 0; } } else if (e.hitT <= 0) emit(W, 'clank', x, y + 6);
      P.vx = (x < e.x + 27 ? -1 : 1) * 135; P.vy = -150; P.lock = .14; P.dashT = 0; P.pound = 0; P.dashN = 1; P.ground = 0; return 1;
    }
    if (open || e.hitT > .3 || e.woke && e.tm < .5) return 1;     // half a second to back off when the daze ends
    // her jaw hangs below the box: the floor is no hiding place and neither are the corners, you have to swim over her
    const m = e.st === 2 ? 1 : 7; if (P.x + 10 > e.x + m && P.x < e.x + e.w - m && P.y + 15 > e.y + 7 && P.y < e.y + e.h + 4) hurt(W, 'boss', e.x + 27); return 1;
  },
};
