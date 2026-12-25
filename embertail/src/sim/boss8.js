// ============================================================================
// sim/boss8.js : THE HOLLOW KING (world 8, final boss). 12 hp, FOUR phases of 3 hits.
// Private phase counter (thirds of bossDmg are overridden in kingDmg). Between phases he
// is untouchable for 1.9 s, every hazard is wiped, and phases 3 & 4 leave you a berry (phase 2 too, if you are hurt).
//  1 THE DUEL      S sword: raise .75/.65 s → blade in front + two floor shockwaves, twice, then the blade is
//                  STUCK (open 2.6 s) · O six orbs circle .9 s then fly one by one (dash pops them)
//                  R sinks to a shadow pool, follows 1 s, locks, bubbles .55 s, erupts upward
//  2 STOLEN LIGHTS he casts echoes of beaten bosses (cast tell .6 s): A Bramblehorn charge (silhouette paws .85 s,
//                  can be stomped) · N falling crystals (marked .85 s) · H the Chronarch's pie-slice hands
//                  V the void inhales (pull 55-92 px/s, you run 124) · I Hoarfang's fangs run out from him
//                  after two echoes he sinks to his knees (open 2.8 s)
//  3 THE FLOOR FORGETS  two sets of phase blocks swap every 2.8 s (or on each jump if the stage is phase:'jump')
//                  Z three eye-lasers (tell .85 s, aim locks .35 s before) · G the dark grabs the WHOLE floor
//                  (fingers show 1.3 s): stand on blocks · then his chest cracks open at floor level (open 3 s)
//  4 UNMASKED      small, fast, frightened: J three darts (line shown .55/.48 s) · B ring of orbs (tell .65 s)
//                  then he drops and sobs over the last light (open 2.4 s)
// ============================================================================
ARENAS.bossKing = [`
#................................#
#................................#
#................................#
#................................#
#................................#
|................................|
|................................|
|................................|
|................................|
|................................|
|................................|
|................................|
|................BE..............|
##################################
##################################
##################################`, { arena: 1, B: ['bossKing'], E: ['kingthrone'] }];
const KING_PAT = ['', 'SOSRS', 'AN.HI.VA.', 'Z.GZ.', 'J.JB.'];
const KING_BLK = [[4, 10, 3, 0], [12, 10, 3, 0], [19, 10, 3, 0], [27, 10, 3, 0], [8, 10, 3, 1], [23, 10, 3, 1]];  // col,row,len,group (centre stays clear for him)
const kingOpen = e => e.st === 5 || e.st === 14 || e.st === 18 || e.st === 22;
const kingC = W => { const A = arenaOf(W); return (A.x0 + A.x1) / 2; }, kingF = W => arenaOf(W).y1 - 48;
function kingBlocks(W, on) {
  const A = arenaOf(W), c0 = A.x0 / T, r0 = A.y0 / T;
  for (const [c, r, n, g] of KING_BLK) for (let k = 0; k < n; k++) { const i = (r0 + r) * W.w + c0 + c + k; if (on ? W.tiles[i] === AIR : W.tiles[i] === PHA || W.tiles[i] === PHB) setT(W, i, on ? g ? PHB : PHA : AIR); }
}
const kingWipe = W => { for (const o of W.ents) if (!o.dead && EN[o.t].boss) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, o.y + o.h / 2); } };
function kingDmg(W, e, n, x, y) {
  const p0 = e.ph, h0 = e.hp === undefined ? 12 : e.hp; e.ph = clamp(1 + Math.floor((12 - h0 + n) / 4 + .001), 1, 3);   // silence bossDmg's own thirds
  if (!bossDmg(W, e, n, x, y)) { e.ph = p0; return 0; }
  e.ph = clamp(1 + Math.floor((12 - e.hp) / 3 + .001), 1, 4); e.vx = e.vy = 0;
  if (e.dying) { e.ph = 4; kingBlocks(W, 0); return 1; }
  if (e.ph !== p0) { emit(W, 'bossPhase', e.x + e.w / 2, e.y, { ph: e.ph }); kingWipe(W); e.st = 31; e.tm = 0; e.n = 0; e.fx = e.x + e.w / 2; e.fy = e.y + e.h / 2; } else if (n >= 1) { e.st = 0; e.tm = -.35; if (e.ph === 1) kingWipe(W); }   // half-hits from shots never close his guard
  return 1;
}
function kingGo(e, cx, cy, sp, ac) { e.vx = toward(e.vx, clamp((cx - e.x - e.w / 2) * 3, -sp, sp), ac * DT); e.vy = toward(e.vy, clamp((cy - e.y - e.h / 2) * 3, -sp, sp), ac * DT); e.x += e.vx * DT; e.y += e.vy * DT; }

// ---------------------------------------------------------------- private hazards
EN.kingthrone = { kind: 'deco' };                  // art only
EN.kingwave = { kind: 'haz', w: 14, h: 18, m: 3, boss: 1, upd(W, e) { e.tm += DT; if (moveX(W, e, e.vx * DT) || e.tm > 4) e.dead = 1; }, hit(W, e) { hurt(W, 'wave', e.x + 7); } };
EN.kingorb = {                                     // circles its parent until e.wait, then flies straight. dash = pop
  kind: 'haz', w: 10, h: 10, m: 1, boss: 1, upd(W, e, P) {
    e.tm += DT; if (e.wait && e.tm < e.wait) { const b = bossOf(W); if (!b) { e.dead = 1; return; } const a = e.a + e.tm * 2.6, r = 40 * Math.min(1, e.tm / .5); e.x = b.x + b.w / 2 + Math.cos(a) * r - 5; e.y = b.y + b.h / 2 + Math.sin(a) * r * .8 - 5; return; }
    if (e.wait) { e.wait = 0; e.tm = 0; const dx = P.x + 5 - e.x - 5, dy = P.y + 7 - e.y - 5, d = Math.hypot(dx, dy) || 1; e.vx = dx / d * 135; e.vy = dy / d * 135; emit(W, 'spit', e.x + 5, e.y + 5); }
    e.x += e.vx * DT; e.y += e.vy * DT; if (!freeAt(W, e.x + 3, e.y + 3, 4, 4) || e.tm > 5) { e.dead = 1; emit(W, 'puff', e.x + 5, e.y + 5, { spit: 1 }); }
  }, hit(W, e, P) { if (P.dashT > 0 || P.over > 0) { e.dead = 1; emit(W, 'puff', e.x + 5, e.y + 5, { spit: 1 }); return; } if (hurt(W, 'orb', e.x + 5)) e.dead = 1; },
};
EN.kingram = {                                     // echo of Bramblehorn
  kind: 'haz', w: 42, h: 32, m: 5, boss: 1, upd(W, e) {
    const t0 = e.tm; e.tm += DT; if (e.tm < e.warn) return; if (t0 < e.warn) emit(W, 'roar', e.x + 21, e.y); e.vx = toward(e.vx, e.dir * 235, 900 * DT); e.x += e.vx * DT;
    const A = arenaOf(W); if (e.dir > 0 ? e.x > A.x1 - 34 : e.x < A.x0 - 8) { e.dead = 1; emit(W, 'crush', e.x + 21, e.y + 20); }
  }, hit(W, e, P) { if (e.tm < e.warn) return; if (P.vy > 0 && P.py + 15 <= e.y + 14) { bounceOff(W, P, e.y); addCombo(W, 'stomp', e.x + 21, e.y, 200, 6); emit(W, 'stomp', e.x + 21, e.y, { n: W.combo }); e.dead = 1; emit(W, 'puff', e.x + 21, e.y + 16); return; } hurt(W, 'boss', e.x + 21); },
};
EN.kingrain = {                                    // stolen crystal, marked on the floor before it drops
  kind: 'haz', w: 12, h: 20, m: 2, boss: 1, upd(W, e) { const t0 = e.tm; e.tm += DT; if (e.tm < e.warn) return; if (t0 < e.warn) emit(W, 'crackle', e.x + 6, e.y); e.vy = Math.min(e.vy + 700 * DT, 320); e.y += e.vy * DT; if (e.y + 18 > kingF(W)) { e.dead = 1; emit(W, 'shatter', e.x + 6, e.y + 12, { w: 12, h: 16 }); } },
  hit(W, e) { if (e.tm > e.warn) hurt(W, 'rock', e.x + 6); },
};
EN.kinghand = {                                    // dark hand grasping out of the floor
  kind: 'haz', w: 24, h: 34, m: 4, boss: 1, upd(W, e) { const t0 = e.tm; e.tm += DT; if (t0 < e.warn && e.tm >= e.warn && e.snd) emit(W, 'screech', e.x + 12, e.y); if (e.tm > e.warn + 1) e.dead = 1; },
  hit(W, e) { if (e.tm > e.warn + .06 && e.tm < e.warn + .85) hurt(W, 'hand', e.x + 12); },
};
EN.kingbeam = {                                    // eye laser: thin line follows you, locks .35 s before it burns
  kind: 'haz', w: 16, h: 16, m: 99, boss: 1, upd(W, e, P) {
    const t0 = e.tm; e.tm += DT; const b = bossOf(W); if (b) { e.x = b.x + b.w / 2 - 8; e.y = b.y + 12; } const ox = e.x + 8, oy = e.y + 8;
    if (e.tm < e.warn - .35) e.a = Math.atan2(P.x + 5 - ox, P.y + 8 - oy); if (t0 < e.warn && e.tm >= e.warn) emit(W, 'laser', ox, oy, { st: 2 });
    if (e.tm > e.warn + .4) { e.dead = 1; return; } if (e.tm < e.warn || e.tm > e.warn + .3) return;
    const sx = Math.sin(e.a), cy = Math.cos(e.a), dx = P.x + 5 - ox, dy = P.y + 8 - oy; if (dx * sx + dy * cy > 0 && Math.abs(dx * cy - dy * sx) < 2.5 + 4 * Math.abs(cy) + 6 * Math.abs(sx)) hurt(W, 'laser', ox);
  },
};
// ---------------------------------------------------------------- the king
EN.bossKing = {
  kind: 'boss', name: 'The Hollow King', title: 'Who Swallowed the Sky', w: 40, h: 58, hp: 12,
  make(e) { e.wake = 60 * T; },                    // wake off-screen so a retry never shows the old blocks
  init(W) { kingBlocks(W, 0); },
  upd(W, e, P) {
    const A = arenaOf(W), F = kingF(W), C = kingC(W);
    if (bossIdle(W, e)) { if (e.dying) {                       // he drifts home to his throne to give the lights back (never dies hidden under the touch buttons)
      e.st = 23; e.vx = toward(e.vx, clamp(((A.x0 + A.x1) / 2 - e.x - e.w / 2) * 3.4, -250, 250), 900 * DT); e.vy = toward(e.vy, clamp((F - 62 - e.y) * 3, -90, 90), 400 * DT); e.x += e.vx * DT; e.y += e.vy * DT; } else e.y = F - e.h - 14; return; }
    e.tm += DT; const px = P.x + 5, py = P.y + 8, cx = e.x + e.w / 2, cy = e.y + e.h / 2, ph = e.ph, D = W.L.def;
    if (!e.in) { e.in = 1; e.st = 30; e.tm = 0; e.n = 0; emit(W, 'rumble', cx, cy); }
    if (ph === 3 && e.st !== 31 && !D.phase) {     // the blocks breathe in and out
      e.fp = (e.fp || 0) + DT; const l = 2.8 - e.fp; if (l < .75 && Math.floor(l / .25) !== e.fk) { e.fk = Math.floor(l / .25); emit(W, 'tick', C, A.y0 + 90); } if (l <= 0) { e.fp = 0; e.fk = 9; W.phase ^= 1; emit(W, 'phase', P.x, P.y, { p: W.phase }); }
    }
    const st = e.st, next = (s, t) => { e.st = s; e.tm = t || 0; };
    if (st !== 3 && st !== 5 && st !== 11 && st !== 20) e.dir = faceP(e, P);
    if (st === 30) { kingGo(e, C, F - 40, 40, 100); if (e.tm > 1 && !e.ro) { e.ro = 1; emit(W, 'roar', cx, cy); } if (e.tm > 2) next(0, .4); }
    else if (st === 31) {                          // between phases
      if (ph === 4) { if (e.tm > .9 && e.w === 40) { e.x += 9; e.y += 17; e.w = 22; e.h = 24; e.vx = 0; e.vy = -120; kingBlocks(W, 0); emit(W, 'shatter', cx, cy, { w: 40, h: 50, stone: 1 }); } if (e.tm > .9) { e.vy += 260 * DT; e.y = Math.min(e.y + e.vy * DT, F - 24); } else kingGo(e, C, F - 90, 120, 300); }
      else { kingGo(e, C, F - 104, 130, 300); if (ph === 3 && e.tm > 1 && !e.bk) { e.bk = 1; e.fp = 0; kingBlocks(W, 1); emit(W, 'crush', C, F); emit(W, 'phase', C, F, { p: W.phase }); } }
      if (e.tm > 1.1 && (ph > 2 || P.hp < W.maxHp) && e.gift !== ph) { e.gift = ph; spawn(W, 'item', C - 7, F - 14, { k: 'berry', still: 1 }); }
      if (e.tm > 1.9) { next(0, 0); emit(W, 'roar', cx, cy); }
    } else if (st === 0) {
      if (ph === 1) kingGo(e, px + (px < C ? 96 : -96), F - 42 + Math.sin(W.t * 2.4) * 5, 150, 420); else if (ph === 2) kingGo(e, C + Math.sin(W.t * .8) * 60, F - 104 + Math.sin(W.t * 2) * 4, 130, 360); else if (ph === 3) kingGo(e, C + Math.sin(W.t * .7) * 40, F - 106, 120, 360); else kingGo(e, clamp(cx, A.x0 + 60, A.x1 - 60), clamp(cy, A.y0 + 80, F - 70), 90, 400);
      if (e.tm > [0, .8, .55, .55, .35][ph]) {
        const k = KING_PAT[ph][e.n % KING_PAT[ph].length]; if (k === 'G' && !D.phase && !(e.fp > .02 && e.fp < .2)) return; e.n++; e.k = k; e.vx = e.vy = 0;
        if (k === 'S') { e.c = 0; next(2); emit(W, 'snort', cx, cy); } else if (k === 'O') { next(6); for (let i = 0; i < 6; i++) spawn(W, 'kingorb', cx, cy, { a: i / 6 * TAU, wait: 1.35 + i * .27, k: i }); emit(W, 'snort', cx, cy); }
        else if (k === 'R') { next(8); emit(W, 'unstone', cx, F); } else if (k === '.') { next(ph === 2 ? 14 : ph === 3 ? 18 : 22); if (ph < 4) emit(W, 'thud', cx, cy, { big: 1 }); }
        else if (k === 'Z') { next(15); e.c = 0; } else if (k === 'G') { next(17); for (let i = 0; i < 18; i++) spawn(W, 'kinghand', A.x0 + 17 + i * 28.2, F - 34, { warn: 1.3 + (i % 3) * .04, k: i, snd: i % 6 === 2 ? 1 : 0 }); emit(W, 'rumble', C, F); }
        else if (k === 'J') { next(19); e.c = 0; emit(W, 'snort', cx, cy); } else if (k === 'B') { next(21); emit(W, 'snort', cx, cy); }
        else { next(12); emit(W, 'snort', cx, cy); }
      }
    }
    // --- phase 1
    else if (st === 2) { const tl = e.c ? .65 : .75; if (e.tm < tl - .3) kingGo(e, px - e.dir * 52, F - 40, 120, 500); if (e.tm > tl) { next(3); emit(W, 'dash', cx + e.dir * 20, cy, { dx: e.dir, dy: 1 }); } }
    else if (st === 3) {                           // the blade comes down
      if (e.tm > .1 && !e.hitS) { e.hitS = 1; const x = cx + e.dir * 38; emit(W, 'crush', x, F); for (const d of [-1, 1]) spawn(W, 'kingwave', x - 7 + d * 10, F - 18, { vx: d * 150, dir: d }); }
      if (e.tm < .2 && e.tm > .05 && boxHit(P, { x: cx + (e.dir > 0 ? 4 : -50), y: F - 62, w: 46, h: 62 }, 0)) hurt(W, 'sword', cx);
      if (e.tm > (e.c ? .3 : .6)) { e.hitS = 0; if (e.c++) next(5); else next(2); }
    } else if (st === 5) { if (e.tm > 2.6) next(0); }
    else if (st === 6) { kingGo(e, clamp(cx, A.x0 + 90, A.x1 - 90), F - 104, 120, 400); if (e.tm > 3.4) next(0, .2); }
    else if (st === 8) { e.y = Math.min(e.y + 170 * DT, F + 4); if (e.tm > .5) next(9); }
    else if (st === 9) { e.x += clamp((px - cx) * 5, -165, 165) * DT; e.x = clamp(e.x, A.x0 + 18, A.x1 - 18 - e.w); if (e.tm > 1) { next(10); emit(W, 'crackle', cx, F); } }
    else if (st === 10) { if (e.tm > .55) { next(11); e.vy = -420; emit(W, 'crush', cx, F); } }
    else if (st === 11) { e.vy += 900 * DT; e.y = Math.min(e.y + e.vy * DT, F - 62); if (e.tm > .75) { e.vy = 0; next(0, .1); } }
    // --- phase 2
    else if (st === 12) { if (e.tm > .6) { next(13); kingEcho(W, e, P, A, F, C); } }
    else if (st === 13) {
      if (e.k === 'V') { const dx = cx - px, f = Math.min(1, e.tm / .5) * (e.tm < e.du - .3 ? 1 : 0) * (55 + 37 * clamp(1 - Math.abs(dx) / 260, 0, 1)); kingGo(e, C, F - 52, 150, 400); if (P.st === 'play' && P.dashT <= 0) { const q = W.ch.anchor ? .45 : 1; P.wx = sgn(dx) * f * q; if (!P.ground) P.vy += (cy - py) * .8 * q * DT; } }
      else if (e.k === 'I') { kingGo(e, C, F - 36, 220, 900); if (e.tm > .75 && !e.c) { e.c = 1; emit(W, 'crush', cx, F); for (const d of [-1, 1]) for (let i = 0; i < 12; i++) spawn(W, 'hoarspk', cx + d * (34 + i * 18) - 8, F - 24, { tm: -i * .105, warn: .4, snd: i % 3 === 0 && d > 0 ? 1 : 0 }); } }
      if (e.tm > e.du) next(0);
    } else if (st === 14) { kingGo(e, C, F - 30, 170, 500); if (e.tm > 3.1) next(0); }
    // --- phase 3
    else if (st === 15) { if (e.tm < .05 && e.tm - DT <= 0) spawn(W, 'kingbeam', cx - 8, e.y + 12, { warn: .85, a: Math.atan2(px - cx, py - e.y - 20) }); if (e.tm > 1.3) { if (++e.c < 3) next(15); else next(0); } }
    else if (st === 17) { if (e.tm > 2.4) next(0); }
    else if (st === 18) { kingGo(e, C, F - 30, 190, 600); if (e.tm > 3.4) next(0); }
    // --- phase 4
    else if (st === 19) {
      const tl = e.c ? .48 : .55; if (e.tm < tl - .16) { const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy) || 1, L = d + 62; e.tx = clamp(cx + dx / d * L, A.x0 + 28, A.x1 - 28); e.ty = clamp(cy + dy / d * L, A.y0 + 30, F - 13); }
      if (e.tm > tl) { next(20); const dx = e.tx - cx, dy = e.ty - cy, d = Math.hypot(dx, dy) || 1; e.vx = dx / d * 345; e.vy = dy / d * 345; e.du = d / 345; emit(W, 'dash', cx, cy, { dx: e.vx / 345, dy: e.vy / 345, air: 1 }); }
    } else if (st === 20) { e.x += e.vx * DT; e.y += e.vy * DT; if (e.tm >= e.du) { e.vx = e.vy = 0; if (++e.c < 3) { next(19, -.12); } else next(0); } }
    else if (st === 21) { kingGo(e, cx, F - 78, 90, 500); if (e.tm > .65) { for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * TAU; spawn(W, 'kingorb', cx - 5, cy - 5, { vx: Math.cos(a) * 98, vy: Math.sin(a) * 98, k: i }); } emit(W, 'spit', cx, cy); emit(W, 'crackle', cx, cy); next(0, -.2); } }
    else if (st === 22) { e.vx = 0; e.vy = Math.min(e.vy + 500 * DT, 200); e.y = Math.min(e.y + e.vy * DT, F - e.h); if (e.tm > 2.7) { e.vy = 0; next(0); } }
    if (ph < 4) e.x = clamp(e.x, A.x0 + 16, A.x1 - 16 - e.w);
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const st = e.st, open = kingOpen(e), gone = st >= 30 || st === 8 || st === 9 || st === 10, x = P.x + 5, shot = how === 'shot' || how === 'frost' || how === 'shell';
    if (gone) return shot ? 0 : 1;
    if (shot) { if (open) kingDmg(W, e, how === 'shell' ? 1 : .5); else emit(W, 'clank', e.x + e.w / 2, e.y + 12); return 1; }
    if (how === 'stomp' || how === 'pound' || how === 'over' || how === 'dash' && open) {
      if (open || how === 'over') kingDmg(W, e, 1, x, P.y + 8); else if (e.hitT <= 0) emit(W, 'clank', x, e.y);
      if (how === 'dash') { P.dashT = 0; P.vx = faceP(e, P) * 180; P.vy = -170; P.lock = .15; P.dashN = 1; } else bounceBoss(W, P, e); return 1;
    }
    if (open || e.hitT > .3) return 1; if (boxHit(P, e, e.w > 30 ? 8 : 4)) hurt(W, 'boss', e.x + e.w / 2); return 1;
  },
};
function kingEcho(W, e, P, A, F, C) {
  const px = P.x + 5, far = px < C ? 1 : -1; e.c = 0; emit(W, 'roar', e.x + 20, e.y + 20);
  if (e.k === 'A') { const ram = (s, w) => spawn(W, 'kingram', s > 0 ? A.x1 - 60 : A.x0 + 18, F - 32, { dir: -s, warn: w }); ram(far, .85); if (e.n > 4) { ram(-far, 1.95); e.du = 3.6; } else e.du = 2.5; }
  else if (e.k === 'N') { const o = rnd(W) * 24; for (let i = 0; i < 9; i++) { const x = i === 0 ? px - 6 : A.x0 + 36 + (i - 1) * 60 + o; if (i && Math.abs(x + 6 - px) < 32) continue; spawn(W, 'kingrain', clamp(x, A.x0 + 18, A.x1 - 30), F - 176 - (i % 2) * 6, { warn: .85 + (i % 3) * .28, k: i }); } e.du = 2.1; }
  else if (e.k === 'H') { const y = e.y + 20 - 8, x = e.x + 20 - 8, L = 1.66; e.vx = e.vy = 0; spawn(W, 'chrhand', x, y, { a0: -far * L, a1: -far * .08, warn: 1.05, dur: 1.05, k: 2 }); spawn(W, 'chrhand', x, y, { a0: far * L, a1: far * .08, warn: 2.35, dur: 1.05, k: 3 }); e.du = 3.4; }
  else if (e.k === 'V') e.du = 2.5; else e.du = 2.5;
}
