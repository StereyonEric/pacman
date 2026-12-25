// ============================================================================
// sim/deep1.js : THE UNDERROOT (depths of world 1)
//   mole          whack-a-mole: he pops up behind your back, ducks when you look at him from the ground, never looks up
//   bossBramble2  BRAMBLEHORN, ROOTBOUND — a sulky old boar who only wants his den back, and never watches where he runs while he is watching you
// He wears a mask of roots. Three ways to his face, all of them earned:
//   · he rips slabs out of the floor and hops the holes when he charges. But his eyes follow YOU: be in the air when he reaches
//     a hole (jump, or hang from a root loop) and he runs straight into it. He sticks there like a cork = OPEN
//   · swing on a root loop and kick him in the face with speed while his horns are busy (states 1 2 3 8 13 17; otherwise you both spring
//     apart unharmed). The mask flies off = OPEN, long enough for two hits. From phase 2 the mask takes two kicks (e.mk = layers left)
//   · from phase 2 he swings from loop to loop himself. Run under him where two arcs meet; at the end he crashes down = OPEN
// States  0 stalk · 1 rip tell .70/.64/.58 · 2 heave .45 · 3 thrown .5 · 4 charge tell .72/.66/.60 (backs off, paws) · 5 charge
//         7 stuck in his own hole OPEN 2.8/2.6/2.4 · 8 bumped the wall .95 (mask holds, touching him is safe) · 9 mask kicked off OPEN 3.2/3.0/2.8
//         10 shakes loose, mask grows back .85 · 11 looks up at the loops .70/.64/.58 · 12 leap .42 · 13 swinging, .92/.86/.80 per arc
//         14 drops · 15 crashed OPEN 1.9 · 16 new phase, roar 1.3 · 17 calls the roots .55 + 1.9 (three lashes, each marked .8 s)
// hp 8 → phases: 1 = rip + charge · 2 = + swings, falling stones after a wall · 3 = + lashes, two holes, double charges
// ============================================================================
// ---------------------------------------------------------------- MOLE  options: dx:[-4,0,4] burrows (tiles from its cell) · per:1 rest underground · ph:0 first wait · look:.45 · range:9 · shy:8 · pw:270 · sp:130 · throw:1 · seq:0
const D1_DEEP = 40;                                // how far below the floor he travels
function d1Floor(W, x, y) {                        // the floor at column x nearest to y (0 = none)
  const c = Math.floor(x / T); let r = Math.floor(y / T); for (let k = 0; k < 6 && sol(W, c, r); k++) r--;
  for (let k = 0; k < 9 && r < W.h; k++, r++) { const t = tAt(W, c, r); if (isSlope(t)) return slopeY(t, c, r, x); if (sol(W, c, r)) return r * T; if (TF[t] & (F_HURT | F_LIQ)) return 0; } return 0;
}
function d1Dig(W, e) { const b = [], q = Array.isArray(e.dx) ? e.dx : e.dx === undefined ? [-4, 0, 4] : [0, e.dx]; for (const d of q) { const x = e.bx + d * T, y = d1Floor(W, x, e.by); if (y && freeAt(W, x - 4, y - 24, 8, 14) && !b.includes(x)) b.push(x, y); } e.bs = b; }   // [x, floor y, x, floor y …], never changed in place
EN.mole = {
  kind: 'foe', w: 14, h: 15, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200, dyn: 1,
  make(e, L, c, r) { e.bx = c * T + 8; e.by = r * T + 8; e.wake = 30 * T; },
  init(W, e) { d1Dig(W, e); e.st = 0; e.tm = -(e.ph || 0); e.bi = -1; e.gy = e.bs[1] || e.by; e.y = e.py = e.gy + D1_DEEP; e.vy = 0; e.see = 0; },
  upd(W, e, P) {
    const go = s => { e.st = s; e.tm = 0; }, dx = P.x + 5 - e.x - 7, ad = Math.abs(dx), ft = P.y + 15; e.tm += DT; e.vy = 0;
    if (e.st && !sol(W, Math.floor((e.x + 7) / T), Math.floor((e.gy + 2) / T)) && !isSlope(tAt(W, Math.floor((e.x + 7) / T), Math.floor((e.gy - 1) / T)))) { d1Dig(W, e); e.y = e.gy + D1_DEEP; go(0); return; }      // his floor was broken away
    if (e.st === 0) {
      e.y = e.gy + D1_DEEP; if (e.tm < (e.per === undefined ? 1 : e.per)) return; const n = e.bs.length / 2; let b = -1, bs = 1e9; if (!n) return;
      if (e.seq) b = (e.bi + 1) % n; else for (let i = 0; i < n; i++) { const d = e.bs[i * 2] - P.x - 5, a = Math.abs(d), s = a + (d * P.face < 0 && a > 34 ? -90 : 0) + (i === e.bi ? 90 : 0) + (a < 22 ? 900 : 0); if (s < bs) { bs = s; b = i; } }
      e.bi = b; e.x = e.px = e.bs[b * 2] - 7; e.gy = e.bs[b * 2 + 1]; e.y = e.py = e.gy + 2; go(1); emit(W, 'crackle', e.x + 7, e.gy, { mole: 1 });
    } else if (e.st === 1) {                        // the mound trembles (stand on it and he cannot come up; pound it and you have him)
      e.y = e.gy + 2; if (ad < 15 && Math.abs(ft - e.gy) < 5) { e.see += DT; e.tm = Math.min(e.tm, .3); if (e.see > 1.3) { e.see = 0; go(0); } return; } if (e.tm > .55) { e.see = 0; go(2); emit(W, 'hop', e.x + 7, e.gy); }
    } else if (e.st === 2) { e.y = e.gy + 2 - 17 * Math.min(1, e.tm / .14); e.vy = -120; if (e.tm > .14) { e.vy = 0; go(3); } }
    else {
      const up = e.st < 6; if (up) { e.y = e.gy - 15; if (ad > 6) e.dir = sgn(dx); }
      const seen = P.ground && !P.ride && P.face === -(sgn(dx) || 1) && ad < (e.shy || 8) * T && Math.abs(ft - e.gy) < 44; e.see = up && seen ? e.see + DT : 0;
      if (e.st === 3) {
        if (e.tm > (e.look || .45)) { if (e.see > .1) return go(6); if (e.throw !== 0 && ad < (e.range || 9) * T && ad > 24 && Math.abs(ft - e.gy) < 7 * T && P.st === 'play') { go(4); emit(W, 'snort', e.x + 7, e.y); } else if (e.tm > 2.4) go(6); }
      } else if (e.st === 4) {
        if (e.tm < .32 && e.see > .14) return go(6);
        if (e.tm > .5) { const vy = -(e.pw || 270), tt = 2 * -vy / 620, m = e.sp || 130; spawn(W, 'moleclod', e.x + 2, e.y - 6, { vx: clamp(dx / tt, -m, m), vy }); emit(W, 'spit', e.x + 7, e.y); go(5); }
      } else if (e.st === 5) { if (e.tm > .55) go(6); }
      else if (e.st === 6) { e.y = e.gy - 15 + 17 * Math.min(1, e.tm / .14); if (e.tm > .14) go(7); }
      else { e.y = e.gy + 2; if (e.tm > .5) go(0); }
    }
  },
  contact(W, e, how) { return e.st < 2 || e.st > 5 || e.st === 2 && how === 'touch'; },
};
EN.moleclod = { kind: 'haz', w: 9, h: 9, m: 1, upd(W, e) { e.vy += 620 * DT; e.x += e.vx * DT; e.y += e.vy * DT; e.tm += DT; if (e.tm > .12 && !freeAt(W, e.x + 2, e.y + 2, 5, 5) || e.tm > 6) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { clod: 1 }); } }, hit(W, e, P) { if (P.dashT > 0 || P.over > 0 || P.roll > 0 || hurt(W, 'clod', e.x + 4)) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { clod: 1 }); } } };

// ---------------------------------------------------------------- BRAMBLEHORN, ROOTBOUND
ARENAS.bossBramble2 = [`
################################
################################
#..............................#
#..............................#
|..............................|
|..............................|
|....e......e......e......e....|
|..............................|
|..............................|
|..............................|
|..............................|
|.......................B......|
################################
################################
################################`, { arena: 1, B: ['bossBramble2'] }];
const D1_SEQ = ['', 'RC', 'SRC', 'LRCSC'];         // Rip, Charge, Swing, Lash
const D1_R = 60, D1_A = 1.204;                     // how he hangs: arm length, swing to each side (56 px)
const d1Open = e => e.st === 7 && e.tm > .15 || e.st === 9 && e.tm > .12 || e.st === 15 && e.tm > .12;
const d1Loops = W => W.ents.filter(h => h.t === 'hook' && h.x > arenaOf(W).x0 && h.x < arenaOf(W).x1).sort((a, b) => a.x - b.x);
// a loop that was used for a kick springs up to the ceiling for a while; when he wants to swing they all come down
function d1Sway(W, e) { const A = arenaOf(W); for (const h of W.ents) if (h.t === 'hook' && h.x > A.x0 && h.x < A.x1) { if (h.hy === undefined) h.hy = h.y; if (e.st > 10 && e.st < 14 || W.arena !== 1) h.wt = 0; if (h.wt > 0) h.wt -= DT; h.y = toward(h.y, h.wt > 0 ? h.hy - 58 : h.hy, (h.wt > 0 ? 260 : e.st === 11 ? 240 : 70) * DT); } }
const d1Holes = W => W.ents.filter(o => o.t === 'rootHole' && !o.dead);
// the floor grows back; whoever stands in the hole is tossed out unharmed
function d1Fill(W, c0, n) {
  const A = arenaOf(W), r0 = A.y1 / T - 3, cells = [], P = W.P; for (let r = r0; r < r0 + 2; r++) for (let c = c0; c < c0 + n; c++) { const i = r * W.w + c; if (W.tiles[i] !== W.L.tiles[i]) { setT(W, i, W.L.tiles[i]); cells.push(i); } }
  if (!cells.length) return; if (P.y + 15 > r0 * T + .5 && P.x + 10 > c0 * T && P.x < (c0 + n) * T) { P.y = r0 * T - 15; P.vy = -290; P.ground = 0; P.pound = 0; P.dashT = 0; P.ride = 0; P.cut = 0; P.jumping = 0; }
  emit(W, 'regrow', (c0 + n / 2) * T, r0 * T, { cells });
}
function d1Mend(W) { const A = arenaOf(W); for (const o of d1Holes(W)) o.dead = 1; d1Fill(W, A.x0 / T, (A.x1 - A.x0) / T); }
const d1Wipe = W => { for (const o of W.ents) if (!o.dead && (o.t === 'rootSlab' || o.t === 'rootLash' || o.t === 'rock' || o.t === 'wave')) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, o.y + o.h / 2); } };
// does Cinder come flying off (or on) a root loop with enough speed for a kick?
const d1Kick = P => !P.ground && Math.hypot(P.vx, P.vy) > 95 && (P.hook || HK.some(h => h.id === P.lastG));
EN.bossBramble2 = {
  kind: 'boss', name: 'Bramblehorn Rootbound', title: 'The Thicket Grew Back', w: 42, h: 34, hp: 8,
  make(e) { e.wake = 60 * T; }, init(W) { d1Mend(W); },          // awake long before you see him: a retry never shows last time's holes
  upd(W, e, P) {
    const A = arenaOf(W), gy = A.y1 - 3 * T, l = A.x0 + 18, r = A.x1 - 18 - e.w, ph = e.ph || 1; bossPen(W, P);
    d1Sway(W, e); if (bossIdle(W, e)) { if (e.dying && !e.fin) { e.fin = 1; d1Mend(W); e.y = Math.min(e.y, gy - e.h); } if (e.y < gy - e.h || !e.gr) fallE(W, e); return; }
    if (!e.go) { e.go = 1; e.k = 0; e.mk = 1; e.dir = -1; e.st = 0; e.tm = -.9; emit(W, 'roar', e.x + 21, e.y + 8); }
    bossMercy(W, e, P, 128, 0); e.tm += DT; const cx = e.x + 21, px = P.x + 5, go = (s, t) => { e.st = s; e.tm = t || 0; }, tell = b => b + .06 - ph * .06;
    if (e.sf > 0) e.sf -= DT; if (e.y + e.h > gy + 4 && e.gr && ![7, 9, 10, 15].includes(e.st)) go(10);      // whatever pushed him into a hole: he climbs out
    if (e.st === 0) {                               // stalks you, muttering
      e.dir = faceP(e, P); if (e.tm > 0 && Math.abs(px - cx) > 50) d1Step(W, e, e.dir * 34 * DT); fallE(W, e);
      if (e.tm > 1 - ph * .12) d1Next(W, e, P, A, go);
    } else if (e.st === 1) {                        // horns under the floor: the slab in front of him jumps and cracks
      fallE(W, e); if (e.tm > tell(.7)) { go(2); d1Rip(W, e, P, gy); }
    } else if (e.st === 2) { fallE(W, e); e.dir = faceP(e, P); if (e.tm > .45) { go(3); emit(W, 'cannon', cx, e.y - 10, { dir: e.dir }); } }
    else if (e.st === 3) { fallE(W, e); if (e.tm > .5) { if (D1_SEQ[ph][e.k % D1_SEQ[ph].length] === 'C') { e.k++; d1Aim(W, e, P, A); } else go(0, .3); } }
    else if (e.st === 4) {                          // backs away for a run-up, eyes on you
      const t0 = e.tm - DT, tl = tell(.72); d1Step(W, e, -e.dir * 84 * DT); e.x = clamp(e.x, l, r); fallE(W, e); if (t0 < .3 && e.tm >= .3) emit(W, 'snort', cx + e.dir * 20, e.y + 8);
      if (e.tm > tl) { go(5); emit(W, 'roar', cx, e.y + 10); }
    } else if (e.st === 5) d1Charge(W, e, P, A, l, r, go);
    else if (e.st === 7) { e.vy = 0; e.y = toward(e.y, gy - 15, 260 * DT); if (e.tm > 3 - ph * .2) { go(10); e.up = 1; emit(W, 'rumble', cx, gy); } }
    else if (e.st === 8) { fallE(W, e); if (e.tm > .95) { if (e.rep) { e.rep = 0; d1Aim(W, e, P, A); } else { go(0, .2); e.sf = .35; } } }
    else if (e.st === 9) { if (e.gr) e.vx = 0; else { moveX(W, e, e.vx * DT); e.x = clamp(e.x, l, r); } fallE(W, e); if (e.tm > 3.4 - ph * .2) go(10); }
    else if (e.st === 10) {                         // out of the hole, the mask grows back
      if (e.y + e.h > gy + 1) e.up = 1; if (e.up) { e.vy = 0; e.y = toward(e.y, gy - e.h, 90 * DT); if (e.y <= gy - e.h + .01) { e.up = 0; for (const o of d1Holes(W)) if (o.x < e.x + e.w && o.x + o.w > e.x) { d1Fill(W, o.c, 3); o.dead = 1; } } } else fallE(W, e);
      if (e.tm > .85 && !e.up) { e.mk = ph > 1 ? 2 : 1; e.sf = .35; go(0, .15); }
    } else if (e.st === 11) { fallE(W, e); if (e.tm > tell(.7)) { go(12); e.sx0 = e.x; e.sy0 = e.y; emit(W, 'dash', cx, e.y, { dx: e.dir, dy: -1, boss: 1 }); } }
    else if (e.st === 12) {                         // up to the first loop
      const h = d1Loops(W)[e.hi], k = Math.min(1, e.tm / .42), tx = h.x + 6 - e.dir * Math.sin(D1_A) * D1_R - 21, ty = h.y + 6 + Math.cos(D1_A) * D1_R - 17; e.x = lerp(e.sx0, tx, k); e.y = lerp(e.sy0, ty, k) - Math.sin(k * Math.PI) * 14; if (k >= 1) { go(13); emit(W, 'hook', h.x + 6, h.y + 6, { boss: 1 }); }
    } else if (e.st === 13) {                       // from loop to loop: lowest under each loop, high where two arcs meet
      const L = d1Loops(W), h = L[e.hi], D = .98 - ph * .06, k = Math.min(1, e.tm / D), a = -Math.cos(k * Math.PI) * D1_A * e.dir, x = h.x + 6 + Math.sin(a) * D1_R - 21, y = h.y + 6 + Math.cos(a) * D1_R - 17; e.vx = (x - e.x) / DT; e.vy = (y - e.y) / DT; e.x = x; e.y = y; e.an = a;
      if (k >= 1) { e.hi += e.dir; if (L[e.hi]) { e.tm = 0; emit(W, 'hook', L[e.hi].x + 6, L[e.hi].y + 6, { boss: 1 }); } else { go(14); e.gr = 0; e.vx = 0; e.vy = -60; emit(W, 'crackle', cx, e.y); } }
    } else if (e.st === 14) { e.x = clamp(e.x, l, r); fallE(W, e); if (e.gr) { go(15); emit(W, 'crush', cx, gy); for (const d of [-1, 1]) spawn(W, 'wave', cx - 6 + d * 24, gy - 16, { vx: d * 140, dir: d }); } }
    else if (e.st === 15) { fallE(W, e); if (e.tm > 1.95) go(10); }
    else if (e.st === 16) { fallE(W, e); if (e.tm > .35 && !e.ro) { e.ro = 1; emit(W, 'roar', cx, e.y); } if (e.tm > 1.3) { e.ro = 0; e.mk = 2; go(0, .2); } }
    else if (e.st === 17) {                         // hooves drum, roots answer: three lashes, each where you stood
      fallE(W, e); e.dir = faceP(e, P); if (e.tm > .55 + e.n * .44 && e.n < 3) { e.n++; spawn(W, 'rootLash', clamp(px, A.x0 + 26, A.x1 - 26) - 7, d1Floor(W, clamp(px, A.x0 + 26, A.x1 - 26), gy - 8) - 46, { warn: .8 }); emit(W, 'thud', cx, gy); }
      if (e.tm > 2.5) go(0, .3);
    }
  },
  contact(W, e, how, P) {
    if (e.dying || W.arena !== 1) return 1; const cx = e.x + 21, st = e.st, open = d1Open(e), rest = st === 10 || st === 16; if (P.roll > 0 && how === 'touch') how = 'dash';
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) d1Hit(W, e, P, how === 'shell' ? 1 : .5); else emit(W, 'clank', cx + e.dir * 12, e.y + 10); return 1; }
    if (open || rest || how === 'over') {
      if (how === 'stomp' || how === 'pound') { if (open) d1Hit(W, e, P, 1); bounceBoss(W, P, e, 280); }
      else if (how === 'touch' && open && e.hitT <= 0 && d1Kick(P)) { d1Hit(W, e, P, 1); P.hook = 0; P.nt = .3; P.vx = faceP(e, P) * 165; P.vy = -250; P.lock = .1; P.dashN = dashMax(W); P.lastG = 0; }
      else if ((how === 'dash' || how === 'over') && !rest) { if (d1Hit(W, e, P, open ? 1 : .5)) { P.dashT = 0; P.vx = faceP(e, P) * 180; P.vy = -170; P.lock = .15; P.dashN = dashMax(W); } }
      return 1;
    }
    if (st === 7 || st === 9 || st === 15) return 1; if (d1Kick(P)) {
      const d = faceP(e, P), face = (st > 0 && st < 4 || st === 8 || st === 13 || st === 17) && e.hitT <= 0; if (face || st === 0 || st === 4 || st === 11) { if (face) { const h = HK.find(o => o.id === (P.hook || P.lastG)); if (h) h.wt = 10; } P.hook = 0; P.nt = .3; P.vx = d * 165; P.vy = -250; P.lock = .1; P.dashN = dashMax(W); P.jumping = 0; P.cut = 0; P.lastG = 0; }
      if (face) {                                   // boot in the face: his horns are busy in the floor, on a loop or in a wall
        e.mk--; e.dir = d; addCombo(W, 'swing', cx + d * 16, e.y + 6, 300, 10); emit(W, 'crush', cx + d * 16, e.y + 8); emit(W, 'shatter', cx + d * 16, e.y + 8, { w: 22, h: 20 }); e.up = 0; e.tm = 0; e.gr = 0;
        if (st === 13) { e.st = 14; e.vx = 0; e.vy = -90; } else if (e.mk > 0) { e.st = 8; e.rep = 0; e.vy = -110; } else { e.st = 9; e.mh = 0; e.vx = -d * 90; e.vy = -140; }
        if (e.mk < 1) { e.mk = 0; emit(W, 'bossBare', cx + d * 16, e.y + 8, { d: -d }); } return 1;
      }
      if (st === 0 || st === 4 || st === 11) { emit(W, 'clank', cx + d * 16, e.y + 10); return 1; }                                   // he saw you coming: horns up, you spring apart unharmed
    }
    if (how === 'stomp' || how === 'pound') { emit(W, 'clank', P.x + 5, e.y); bounceBoss(W, P, e, 250); return 1; }
    if (st === 3 || st === 8 || e.hitT > .5 || e.sf > 0) return 1;
    if (boxHit(P, e, 6)) hurt(W, 'boss', cx); return 1;
  },
};
function d1Hit(W, e, P, n) {
  if (!bossDmg(W, e, n, P.x + 5, e.y)) return 0; if (e.dying) return 1;
  if (e.newPh) { e.newPh = 0; const stuck = e.y > arenaOf(W).y1 - 3 * T - e.h + 1; d1Wipe(W); if (stuck) { e.y = arenaOf(W).y1 - 3 * T - e.h; e.gr = 1; } d1Mend(W); e.st = 16; e.tm = 0; e.k = 0; e.up = 0; return 1; }
  if (n < 1) return 1; if (e.st === 9 && !e.mh) { e.mh = 1; e.tm = Math.min(e.tm, 3.4 - e.ph * .2 - 2); return 1; }      // without his mask he takes a second one
  e.up = e.st === 7 ? 1 : 0; e.st = 10; e.tm = 0; return 1;
}
function d1Next(W, e, P, A, go) {
  const q = D1_SEQ[e.ph], c = q[e.k % q.length]; e.k++;
  if (c === 'R') { if (d1Slab(W, e, A)) { go(1); emit(W, 'rumble', (e.hc + 1.5) * T, A.y1 - 48); } else { d1Aim(W, e, P, A); if (q[e.k % q.length] === 'C') e.k++; } }      // no room for a slab: he just charges
  else if (c === 'C') d1Aim(W, e, P, A);
  else if (c === 'S') { const L = d1Loops(W), m = e.x + 21; if (L.length < 2) return d1Aim(W, e, P, A); const f = d => { for (let i = d > 0 ? 0 : L.length - 1; L[i]; i += d) if ((L[i].x + 6 - m) * d > -30) return d > 0 ? L.length - i > 1 ? i : -1 : i > 0 ? i : -1; return -1; }; let i = f(e.dir); if (i < 0) { e.dir *= -1; i = f(e.dir); } if (i < 0) i = e.dir > 0 ? 0 : L.length - 1; for (const o of d1Holes(W)) if (!o.st) { o.st = 1; o.tm = 0; } e.hi = i; go(11); emit(W, 'snort', m, e.y); }
  else { go(17); e.n = 0; emit(W, 'snort', e.x + 21, e.y); }
}
function d1Aim(W, e, P) { e.dir = faceP(e, P); e.st = 4; e.tm = 0; e.ju = 0; e.rep = e.ph === 3 && !e.rp2 ? 1 : 0; e.rp2 = e.rep; emit(W, 'snort', e.x + 21, e.y); }
const d1Step = (W, e, dx) => { const r = arenaOf(W).y1 / T - 3; if (sol(W, Math.floor((e.x + dx + 6) / T), r) && sol(W, Math.floor((e.x + dx + 36) / T), r)) moveX(W, e, dx); };      // slow steps never leave the floor
// three columns of floor right in front of him; the oldest hole closes when there are too many
function d1Slab(W, e, A) {
  const d = e.dir, c0 = d > 0 ? Math.ceil((e.x + e.w + 3) / T) : Math.floor((e.x - 3) / T) - 3, a = A.x0 / T; if (c0 < a + 2 || c0 + 2 > a + (A.x1 - A.x0) / T - 3) return 0;
  const H = d1Holes(W); for (const o of H) if (Math.abs(o.c - c0) < 10) return 0; if (H.length >= (e.ph === 3 ? 2 : 1)) H[0].st = 1, H[0].tm = 0; e.hc = c0; return 1;
}
function d1Rip(W, e, P, gy) {
  const r0 = gy / T, cells = []; for (let r = r0; r < r0 + 2; r++) for (let c = e.hc; c < e.hc + 3; c++) { const i = r * W.w + c; if (W.tiles[i] === W.L.tiles[i]) { setT(W, i, AIR); cells.push(i); } }
  const x = e.hc * T; spawn(W, 'rootHole', x, gy, { c: e.hc }); spawn(W, 'rootSlab', x + 4, gy - 4, { sx: x + 4, sy: gy - 4 }); emit(W, 'crush', x + 24, gy, { cells });
  if (P.ground && P.y + 15 > gy - 4 && P.x + 10 > x && P.x < x + 48) { P.vy = -330; P.ground = 0; P.jumping = 0; P.cut = 0; P.dashN = dashMax(W); }      // standing on it? up you go
}
function d1Charge(W, e, P, A, l, r, go) {
  const d = e.dir, gy = A.y1 - 48, sp = 178 + e.ph * 24, cx = e.x + 21, fr = d > 0 ? e.x + e.w : e.x; e.vx = d * sp;
  if (e.gr) for (const o of d1Holes(W)) { const ed = d > 0 ? o.x : o.x + 48; if ((ed - fr) * d < 9 && (ed - fr) * d > -30) {
    if (!P.ground && gy - P.y - 15 > 14 && !P.ride) { e.x = o.x + 3; e.vy = 0; go(7); emit(W, 'crush', e.x + 21, gy); emit(W, 'shatter', e.x + 21, gy - 6, { w: 40, h: 12, rock: 1 }); return; }      // he was looking at you
    e.vy = -262; e.gr = 0; emit(W, 'hop', cx, gy); } }
  const b = moveX(W, e, e.vx * DT); fallE(W, e);
  if (b && e.y + e.h > gy + 2) { e.y = gy - e.h; return; }        // never caught on the lip of a hole
  if (e.gr && (b || d < 0 && e.x <= l || d > 0 && e.x >= r)) {
    e.x = clamp(e.x, l, r); go(8); e.vy = -150; e.gr = 0; emit(W, 'crush', cx + d * 20, e.y + 20);
    if (e.ph > 1) for (let k = 0; k < e.ph + 1; k++) spawn(W, 'rock', clamp(P.x + (k - 1) * 46 + (rnd(W) - .5) * 18, A.x0 + 24, A.x1 - 40), A.y0 + 2 * T + 2, { warn: .75 + k * .2 });
  }
}
// ---------------------------------------------------------------- his private hazards
// the hole itself (48×32, a deco): 0 open · 1 roots knit it shut .6 s, then whoever is inside gets tossed out
EN.rootHole = { kind: 'deco', w: 48, h: 32, boss: 1, upd(W, e) { e.tm += DT; if (!e.st && e.tm > 11) { const b = bossOf(W); if (b && (b.st === 5 || b.st === 7 || b.st === 4)) return; e.st = 1; e.tm = 0; } if (e.st && e.tm > .6) { const b = bossOf(W); if (b && b.st === 7 && b.x < e.x + 48 && b.x + 42 > e.x) { e.st = 0; e.tm = 0; return; } e.dead = 1; d1Fill(W, e.c, 3); } } };
// the slab: 0 lifted over his head .45 s (harmless) · 1 flies .85 s to where you stood when he let go (a shadow marks e.tx). A dash breaks it
EN.rootSlab = {
  kind: 'haz', w: 40, h: 12, m: 3, boss: 1, upd(W, e, P) {
    e.tm += DT; const b = bossOf(W); if (!e.st) { if (!b || b.st !== 2 && b.st !== 3) { d1Break(W, e); return; } const k = Math.min(1, e.tm / .3); e.x = lerp(e.sx, b.x + 1, k); e.y = lerp(e.sy, b.y - 16, k); if (b.st === 3) { const A = arenaOf(W), f = .85; e.st = 1; e.tm = 0; e.tx = clamp(P.x + 5, A.x0 + 38, A.x1 - 38); e.vx = (e.tx - e.x - 20) / f; e.vy = (A.y1 - 60 - e.y) / f - 450 * f; } return; }
    e.vy += 900 * DT; e.x += e.vx * DT; e.y += e.vy * DT; if (e.tm > .3 && !freeAt(W, e.x + 14, e.y + 6, 12, 6) || e.tm > 2) d1Break(W, e);
  }, hit(W, e, P) { if (!e.st) return; if (P.dashT > 0 || P.over > 0 || P.roll > 0) { addCombo(W, 'dash', e.x + 20, e.y, 100, 5); d1Break(W, e); } else if (hurt(W, 'rock', e.x + 20)) d1Break(W, e); },
};
function d1Break(W, e) { e.dead = 1; emit(W, 'crush', e.x + 20, e.y + 10); emit(W, 'shatter', e.x + 20, e.y + 6, { w: 40, h: 12, rock: 1 }); }
// a root whips up out of the floor: marked for e.warn, up .42 s
EN.rootLash = { kind: 'haz', w: 14, h: 46, m: 3, boss: 1, upd(W, e) { const t0 = e.tm; e.tm += DT; if (t0 < e.warn && e.tm >= e.warn) { e.st = 1; emit(W, 'crackle', e.x + 7, e.y + 40); } if (e.tm > e.warn + .42) e.st = 2; if (e.tm > e.warn + .7) e.dead = 1; }, hit(W, e) { if (e.st === 1) hurt(W, 'root', e.x + 7); } };
