// ============================================================================
// sim/deep2.js : GEODE HEART (depths of world 2)
//   geodling      curls into a spiky ball when you come near; pound the ball and it becomes a smooth marble you can ride
//   bossGeodon2   GEODON PRIME — the vault's old giant put back together by someone in a hurry: vain about his new cut, always turning
//                 his good side to you, and too heavy to turn quickly
// THE SEALS ARE THE FIGHT. A seal (stomp, dash, pound, shoot, or bait a fist onto it) swaps the two colours of the vault:
//   rose (phase 0): the two shelves are solid, and so is his rose half · blue (phase 1): the two floor pillars and his blue half
// He keeps his SOLID half between you and his heart (e.fr = colour in front). Swap the seal and the half facing you is only glass until
// he has turned round: strike from that side (e.bs) = OPEN. He whips round at once, unless BOTH his fists are away (6, e.n > 1) or both arms are up for the chord (9): then it takes him 1.76/1.68/1.6 s.
// Rolling he needs the floor clear, so he tunes the vault to rose first. Raise the pillars in front of him: he crashes, cracked = OPEN
// States  0 drift · 1 tunes the vault .75 (then rose) · 2 folds up .90/.82/.74 · 3 rolling gem · 4 cracked OPEN 3.0/2.8/2.6
//         5 puts himself together .8 (harmless) · 6 fists · 8 raises both arms .55 · 9 the chord rings · 10 halves shudder .65
//         11 halves away, bare heart floats high in the middle = OPEN · 21 new phase 1.3
// hp 8 → phases: 1 = fists + roll · 2 = + clap of the two halves, two-tone chord · 3 = quicker, three fists, splinters off the walls, double clap
// ============================================================================
// ---------------------------------------------------------------- GEODLING  options: sp:22 · near:3.5 (tiles) · roll:62 (ridden +20) · life:7 · d:-1
EN.geodling = {
  kind: 'foe', walker: 1, w: 16, h: 15, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 250, top: e => e.st === 4 || e.st === 5, init(W, e) { if (e.d) e.dir = e.d; },
  upd(W, e, P) {
    const py = MIR ? W.h * T - P.y - 15 : P.y, dx = P.x + 5 - e.x - 8, near = P.st === 'play' && Math.abs(dx) < (e.near || 3.5) * T && Math.abs(py - e.y) < 42; e.tm += DT;
    if (e.st === 0) { walk(W, e, e.sp || 22, 1); if (near) { e.st = 1; e.tm = 0; e.vx = 0; emit(W, 'crackle', e.x + 8, e.y + 4, { small: 1 }); } }
    else if (e.st === 1) { fallE(W, e); if (e.tm > .42) { e.st = 2; e.tm = 0; emit(W, 'stone', e.x + 8, e.y + 8); } }                       // spikes creep out: still soft
    else if (e.st === 2) { fallE(W, e); if (near) e.tm = 0; if (e.tm > .6) { e.st = 3; e.tm = 0; emit(W, 'unstone', e.x + 8, e.y + 8); } }
    else if (e.st === 3) { fallE(W, e); if (e.tm > .45) { e.st = 0; e.tm = 0; } else if (near && e.tm > .3) { e.st = 1; e.tm = 0; } }
    else if (e.st < 6) {                             // a polished marble: rolls the way you were looking, carries you over spikes, bowls foes over
      const ox = e.x, oy = e.y, on = P.ride === e.id; if (e.st === 4 && e.tm > .35) e.st = 5; e.vx = e.st === 5 ? e.dir * ((e.roll || 62) + (on ? 20 : 0)) : 0;
      const b = moveX(W, e, e.vx * DT); fallE(W, e, e.vx * DT); if (b) { e.dir = -b; emit(W, 'thud', b > 0 ? e.x + 16 : e.x, e.y + 8); } if (e.dead) { if (on) P.ride = 0; return; }
      if (on) { if (e.x !== ox) moveX(W, P, e.x - ox); if (freeAt(W, P.x, e.y - 15, 10, 15)) P.y = e.y - 15; else if (e.y < oy) P.ride = 0; }
      if (e.st === 5) for (const o of W.ents) if (o !== e && o.aw && !o.dead && EN[o.t].kind === 'foe' && !EN[o.t].big && boxHit(e, o, 2)) { if (o.t === 'geodling' && o.st > 3) { e.dir = sgn(e.x - o.x) || 1; o.dir = -e.dir; } else killFoe(W, o, 'shell'); }
      if (e.tm > (e.life || 7) && !(on && TF[tAt(W, Math.floor((e.x + 8) / T), Math.floor((e.y + 8) / T))] & F_HURT)) { e.st = 6; e.tm = 0; e.vx = 0; emit(W, 'crackle', e.x + 8, e.y + 4); if (on) bounceOff(W, P, e.y); }
    } else { fallE(W, e); if (e.tm > 1.1) { e.st = 0; e.tm = 0; } }        // dizzy and soft
  },
  contact(W, e, how, P) {
    const cx = e.x + 8; if (how === 'over') return 0; if (e.st === 6) return how === 'touch'; if (e.st === 4 || e.st === 5) {
      if (how === 'pound' && e.tm > .3) { emit(W, 'shatter', cx, e.y + 8, { w: 16, h: 16, stone: 1 }); killFoe(W, e, 'shatter'); bounceOff(W, P, e.y); } else if (how === 'dash' && P.dx) e.dir = sgn(P.dx); return 1;
    }
    if (e.st !== 2) return 0;
    if (how === 'pound') { e.st = 4; e.tm = 0; e.dir = P.face; bounceOff(W, P, e.y); addCombo(W, 'pound', cx, e.y, 150, 6); emit(W, 'shatter', cx, e.y + 6, { w: 18, h: 12 }); emit(W, 'kick', cx, e.y + 6); return 1; }
    if (how === 'dash') { const d = faceP(e, P); P.dashT = 0; P.vx = d * 190; P.vy = -130; P.lock = .15; emit(W, 'clank', cx + d * 8, e.y + 6); return 1; }
    if (boxHit(P, e, 2)) hurt(W, 'geodling', cx); return 1;
  },
  shot(W, e, s) { if (s.k !== 'plasma' || e.st !== 2 && e.st !== 4 && e.st !== 5) return 0; emit(W, 'clank', s.x + 4, s.y + 4); return 1; },
};

// ---------------------------------------------------------------- GEODON PRIME
ARENAS.bossGeodon2 = [`
################################
################################
################################
|..............................|
|..............................|
|..............................|
|..............................|
|..............................|
|..............................|
|....1111.S..........S.1111....|
|...........22....22...........|
|...........22..G.22...........|
################################
################################
################################`, { arena: 1, G: ['bossGeodon2'], S: ['seal'] }];
const D2_SEQ = ['', 'FR', 'CFRK', 'KCRFC'];        // Fists, Roll, Clap, chord (K)
const D2_PIL = [[192, 224], [288, 320]];           // the blue pillars, px from the arena's left edge
const d2Mid = W => { const A = arenaOf(W); return (A.x0 + A.x1) / 2; }, d2Gy = W => arenaOf(W).y1 - 3 * T;
const d2Glass = e => e.st !== 1 && (e.st === 0 || e.st > 5 && e.st < 10) && e.fr !== undefined && e.gd > .06;   // the half facing you is glass
const d2Open = e => e.st === 4 && e.tm > .12 || e.st === 11 && e.tm > .8 && e.tm < e.du;
function d2Size(e, w, h) { const a = (e.w - w) / 2, b = e.h - h; e.x += a; e.px += a; e.y += b; e.py += b; e.w = w; e.h = h; }      // same feet, same middle
const d2Wipe = W => { for (const o of W.ents) if (!o.dead && (o.t.startsWith('gem') || o.t === 'geoBit' || o.t === 'wave')) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, o.y + o.h / 2); } };
function d2Tune(W, e, c) { if (W.phase !== c) { W.phase = c; emit(W, 'phase', e.x + e.w / 2, e.y, { p: c, seal: 1, boss: 1 }); } e.fr = c; e.gd = 0; }
EN.bossGeodon2 = {
  kind: 'boss', name: 'Geodon Prime', title: 'Twice-Cut Heart of the Geode', w: 44, h: 46, hp: 8,
  upd(W, e, P) {
    const A = arenaOf(W), gy = d2Gy(W), C = d2Mid(W), ph = e.ph || 1; bossPen(W, P);
    if (bossIdle(W, e)) { if (e.dying) { if (e.w !== 44) d2Size(e, 44, 46); e.x += clamp(C - e.x - 22, -60, 60) * DT; } if (e.y < gy - e.h) { e.vy = Math.min(e.vy + 500 * DT, 260); e.y = Math.min(gy - e.h, e.y + e.vy * DT); } return; }
    if (!e.go) { e.go = 1; e.k = 0; e.rot = 0; e.fr = W.phase; e.gd = 0; e.bs = 0; e.dir = -1; e.st = 5; e.tm = -.7; emit(W, 'roar', e.x + 22, e.y + 10); }
    bossMercy(W, e, P, 40, 0); e.tm += DT; if (e.sf > 0) e.sf -= DT; const px = P.x + 5, cx = e.x + e.w / 2, go = (s, t) => { e.st = s; e.tm = t || 0; }, slow = [0, .16, .08, 0][ph];
    // drifts just above the floor, higher over a raised pillar
    const hover = (x, sp, hh) => { const nx = clamp(x, A.x0 + 42, A.x1 - 42); e.vx = toward(e.vx, clamp((nx - cx) * 2.4, -sp, sp), 260 * DT); e.x += e.vx * DT; const up = W.phase === 1 && D2_PIL.some(([a, b]) => cx + 28 > A.x0 + a && cx - 28 < A.x0 + b), ty = gy - e.h - (hh || (up ? 38 : 5)) + Math.sin(W.t * 2.3) * 2.5; e.vy = toward(e.vy, clamp((ty - e.y) * 5, -150, 120), 900 * DT); e.y = Math.min(e.y + e.vy * DT, gy - e.h); };
    if (e.st === 6 && e.n > 1 || e.st === 9 || e.gd && (!e.st || e.st === 6 || e.st === 8)) {   // his good side: solid half towards you. Busy with both hands he cannot turn quickly
      if (e.fr !== W.phase) { if (!e.gd) { e.bs = faceP(e, P); e.tt = 1.6 + slow; emit(W, 'crackle', cx, e.y + 10); emit(W, 'bossBare', cx + e.bs * 14, e.y + 20, { d: e.bs }); } e.gd += DT; if (e.gd > e.tt) { e.fr = W.phase; e.gd = 0; e.sf = .4; emit(W, 'clank', cx, e.y + 10); } } else { e.gd = 0; e.dir = faceP(e, P); }
    } else { if (!e.st || e.st > 5 && e.st < 9) { if (e.fr !== W.phase) emit(W, 'clank', cx, e.y + 10); e.dir = faceP(e, P); } e.fr = W.phase; e.gd = 0; }
    if (e.st === 0) {
      hover(px + (px < cx ? 40 : -40), e.gd ? 8 : 36); if (e.tm > 1.05 - ph * .1) {
        const q = D2_SEQ[ph], c = q[e.k++ % q.length]; if (e.gd) { e.k--; e.tm -= .2; return; }                    // turning round comes first
        if (c === 'R') { go(W.phase ? 1 : 2); emit(W, W.phase ? 'snort' : 'rumble', cx, e.y); } else if (c === 'F') { go(6); e.n = 0; emit(W, 'snort', cx, e.y); } else if (c === 'K') { go(8); emit(W, 'snort', cx, e.y); } else { go(10); e.n = ph === 3 && !(e.k & 1) ? 1 : 0; emit(W, 'rumble', cx, e.y); }
      }
    } else if (e.st === 1) { hover(cx, 10); if (e.tm > .75) { d2Tune(W, e, 0); go(2); emit(W, 'rumble', cx, e.y); } }
    else if (e.st === 2) {                          // folds up into a gem and spins on the spot
      e.vx = 0; e.vy = 0; e.dir = faceP(e, P); if (e.w > 40 && e.tm > .25) { d2Size(e, 30, 30); emit(W, 'clank', cx, e.y + 15); } e.y = toward(e.y, gy - e.h, 160 * DT); e.rot += e.dir * e.tm * 16 * DT;
      if (e.tm > .82 + slow && W.phase) { if (!e.rt) { e.rt = 1; e.tm -= .5; emit(W, 'snort', cx, e.y); return; } d2Tune(W, e, 0); }      // pillars up already? he tunes them away first
      if (e.tm > .82 + slow) { e.rt = 0; if (e.w > 40) d2Size(e, 30, 30); e.y = gy - 30; go(3); e.vx = e.dir * 30; e.n = ph === 3 ? 3 : 2; emit(W, 'roar', cx, e.y); }
    } else if (e.st === 3) d2Roll(W, e, A, gy, C, go);
    else if (e.st === 4) { if (e.gl) { const d = e.gl - e.x; e.x += clamp(d, -240 * DT, 240 * DT); if (Math.abs(d) < .5) e.gl = 0; } e.vy = Math.min(e.vy + 700 * DT, 300); e.y = Math.min(e.y + e.vy * DT, gy - e.h); if (e.tm > 3.2 - ph * .2) { go(5); emit(W, 'clank', cx, e.y); } }
    else if (e.st === 5) { if (e.w !== 44) { d2Size(e, 44, 46); e.x = clamp(e.x, A.x0 + 18, A.x1 - 62); e.y = Math.min(e.y, gy - 46); e.vx = e.vy = 0; } hover(cx, 20); if (e.tm > .8) { go(0, .1); e.sf = .3; } }
    else if (e.st === 6) {                          // a fist comes loose, hangs over you, locks, drops
      hover(px + (px < cx ? 74 : -74), 18); const gap = 1.12 - ph * .08, N = ph === 3 ? 3 : 2; if (e.n < N && e.tm > .35 + e.n * gap) { spawn(W, 'gemFist', cx - 13, e.y + 4, { k: e.n & 1, gy, wv: ph > 1 && e.n === N - 1 ? 1 : 0 }); e.n++; } if (e.tm > .35 + N * gap + .75) go(0, .1);
    } else if (e.st === 8) { hover(cx, 10); if (e.tm > .55) { go(9); e.n = ph + 1; for (let i = 0; i < e.n; i++) spawn(W, 'gemChord', A.x0 + 16, gy - 22, { c: (i + (e.k & 1)) & 1, warn: .85 + i * .95, w: A.x1 - A.x0 - 32 }); emit(W, 'toll', cx, e.y, { hi: 1 }); } }
    else if (e.st === 9) { hover(cx, 10); if (e.tm > .85 + e.n * .95) go(0, .2); }
    else if (e.st === 10) {                         // the halves shudder, he rises to the middle
      hover(C, 170, 48); if (e.tm > .65 && Math.abs(cx - C) < 24 || e.tm > 2.2) { go(11); e.du = 9; d2Size(e, 26, 26); e.y -= 8; emit(W, 'unstone', cx, e.y + 13); for (const s of [-1, 1]) spawn(W, 'gemHalf', cx - 12, e.y - 6, { sd: s, c: (s > 0) === (px > C) ? W.phase : 1 - W.phase, sx: cx - 12, sy: e.y - 6, gy }); }
    } else if (e.st === 11) {                       // bare heart, out of reach from the floor: use the crystals that are solid
      e.vx = 0; e.x = toward(e.x, C - 13, 60 * DT); e.y = toward(e.y, gy - 92 + Math.sin(e.tm * 3) * 3, 60 * DT); if (!W.ents.some(o => o.t === 'gemHalf' && !o.dead)) { if (e.n > 0) { e.n = 0; go(10, .2); d2Size(e, 44, 46); } else go(5); emit(W, 'clank', cx, e.y); }
    } else if (e.st === 21) { hover(C, 90); if (e.tm > .4 && !e.ro) { e.ro = 1; emit(W, 'roar', cx, e.y); } if (e.tm > 1.3) { e.ro = 0; go(0, .2); } }
  },
  contact(W, e, how, P) {
    if (e.dying || W.arena !== 1) return 1; const cx = e.x + e.w / 2, off = P.x + 5 - cx, open = d2Open(e), glass = d2Glass(e), shot = how === 'shot' || how === 'frost' || how === 'shell'; if (P.roll > 0 && how === 'touch') how = 'dash';
    const side = shot && P.st === 'play' ? sgn(off) === e.bs : Math.abs(off) < 9 || sgn(off) === e.bs, hit = open || glass && side;
    if (shot) { if (hit) d2Hit(W, e, P, how === 'shell' ? 1 : .5); else emit(W, 'clank', off < 0 ? e.x : e.x + e.w, e.y + 12); return 1; }
    if (hit || how === 'over') {
      if (how === 'touch') return 1; d2Hit(W, e, P, hit ? 1 : .5); if (how === 'dash' || how === 'over') { P.dashT = 0; P.vx = (sgn(off) || 1) * 180; P.vy = -170; P.lock = .15; P.dashN = dashMax(W); } else bounceBoss(W, P, e, 280); return 1;
    }
    if (how === 'stomp' || how === 'pound') { if (e.st !== 5) emit(W, 'clank', P.x + 5, e.y); bounceBoss(W, P, e, 250); return 1; }
    if (glass || e.st === 4 || e.st === 5 || e.st === 10 || e.st === 11 || e.st === 21 || e.st === 2 && e.tm < .3 || e.hitT > .5 || e.sf > 0) return 1;
    if (boxHit(P, e, e.st === 3 ? 4 : 7)) hurt(W, 'boss', cx); return 1;
  },
};
function d2Hit(W, e, P, n) {
  if (!bossDmg(W, e, n, P.x + 5, e.y)) return 0; if (e.dying) { d2Wipe(W); return 1; }
  if (e.newPh) { e.newPh = 0; d2Wipe(W); if (e.w !== 44) d2Size(e, 44, 46); e.k = 0; e.st = 21; e.tm = 0; e.gl = 0; return 1; }
  if (n < 1) return 1; d2Wipe(W); e.st = 5; e.tm = 0; e.gl = 0; e.n = 0; return 1;
}
function d2Roll(W, e, A, gy, C, go) {
  const cx = e.x + 15, d = sgn(e.vx) || e.dir; e.y = gy - 30; e.vx = toward(e.vx, d * (150 + e.ph * 16), 330 * DT);
  if (W.phase === 1) for (const [a, b] of D2_PIL) if (e.x + 30 + d * 2 > A.x0 + a && e.x + d * 2 < A.x0 + b) {              // a pillar he did not expect
    if (Math.abs(e.vx) < 115) { e.vx = 0; e.x = clamp(e.x, A.x0 + 17, A.x1 - 47); go(1); e.y = gy - 30; emit(W, 'thud', cx, gy - 16); return; }            // no run-up, no crack: he tunes again
    const L = d > 0; d2Size(e, 44, 34); e.gl = L ? A.x0 + a - 44 : A.x0 + b; e.vx = 0; e.vy = -120; go(4); emit(W, 'crush', L ? A.x0 + a : A.x0 + b, gy - 16); emit(W, 'shatter', cx, gy - 20, { w: 40, h: 30 }); emit(W, 'bossBare', cx, gy - 20, { d: -d }); return;
  }
  e.x += e.vx * DT; e.rot += e.vx * DT / 15; const l = A.x0 + 17, r = A.x1 - 47;
  if (e.x < l && d < 0 || e.x > r && d > 0) {
    e.x = clamp(e.x, l, r); e.vx = -e.vx; e.n--; emit(W, 'crush', d > 0 ? e.x + 30 : e.x, e.y + 15);
    if (e.ph === 3) for (let i = 0; i < 2; i++) spawn(W, 'geoBit', cx - d * 6 - 4, e.y, { boss: 1, vx: -d * (70 + i * 74), vy: -255 - i * 20 });
  }
  if (e.n <= 0 && Math.abs(cx - C) < 30 || e.tm > 12) { go(5); emit(W, 'clank', cx, e.y); }
}
// ---------------------------------------------------------------- his private hazards
// loose fist: 0 hangs over you .8 s · 1 locked, shaking .4 s (a shadow shows where) · 2 falls · 3 stuck .5 s (harmless) · 4 flies home. Lands on solid crystals, and on seals
EN.gemFist = {
  kind: 'haz', w: 26, h: 26, m: 4, boss: 1, upd(W, e, P) {
    e.tm += DT; if (e.st === 0) { e.x += clamp((P.x + 5 - e.x - 13) * 7, -210, 210) * DT; e.y = toward(e.y, e.gy - 132, 190 * DT); if (e.tm > .8) { e.st = 1; e.tm = 0; emit(W, 'rumble', e.x + 13, e.y + 20); } }
    else if (e.st === 1) { if (e.tm > .4) { e.st = 2; e.tm = 0; e.vy = 60; } }
    else if (e.st === 2) {
      e.vy = Math.min(e.vy + 1500 * DT, 430); for (const s of W.ents) if (s.t === 'seal' && s.aw && !(s.tm > 0) && boxHit(e, s, 3)) { hitSeal(W, s); e.st = 3; e.tm = 0; e.vy = 0; return; }
      if (moveY(W, e, e.vy * DT, 1) > 0) { e.st = 3; e.tm = 0; e.vy = 0; emit(W, 'crush', e.x + 13, e.y + 26); if (e.wv && e.y + 26 > e.gy - 2) for (const d of [-1, 1]) spawn(W, 'wave', e.x + 7 + d * 16, e.gy - 16, { vx: d * 132, dir: d }); }
    } else if (e.st === 3) { if (e.tm > .5) { e.st = 4; e.tm = 0; } } else { const b = bossOf(W); if (b) { e.x += (b.x + b.w / 2 - 13 - e.x) * 7 * DT; e.y += (b.y + 10 - e.y) * 7 * DT; } if (e.tm > .45) e.dead = 1; }
  }, hit(W, e) { if (e.st === 2 && e.tm > .03) hurt(W, 'crush', e.x + 13); },
};
// two-tone chord: the floor is striped, 3 tiles rose / 3 tiles blue. The stripes of colour e.c glow for e.warn, then stand up .42 s, 20 px high. Pillars and shelves are safe
const d2Stripe = (W, x) => Math.floor((x - arenaOf(W).x0 - 16) / 48) & 1;
EN.gemChord = { kind: 'haz', h: 22, m: 99, boss: 1, upd(W, e, P) { const t0 = e.tm; e.tm += DT; if (t0 < e.warn && e.tm >= e.warn) { e.st = 1; emit(W, 'crackle', P.x + 5, e.y + 20); } if (e.tm > e.warn + .42) e.st = 2; if (e.tm > e.warn + .65) e.dead = 1; if (e.st === 1 && P.y + 15 > e.y + 4 && d2Stripe(W, P.x + 2) === e.c && d2Stripe(W, P.x + 8) === e.c) hurt(W, 'crystal', P.x + 5 - P.face); } };
// half of his armour: 0 flies to its wall .8 s · 1 lines up, hums .55 s · 2 sweeps to the middle. Only the colour that is solid right now hurts, the glass one passes through you
EN.gemHalf = {
  kind: 'haz', w: 24, h: 34, m: 4, boss: 1, upd(W, e) {
    e.tm += DT; const A = arenaOf(W), wx = e.sd < 0 ? A.x0 + 20 : A.x1 - 44, mx = (A.x0 + A.x1) / 2 - 12; e.sol = e.c === W.phase ? 1 : 0;
    if (e.st === 0) { const k = Math.min(1, e.tm / .8), s = k * k * (3 - 2 * k); e.x = lerp(e.sx, wx, s); e.y = lerp(e.sy, e.gy - 34, k * k); if (k >= 1) { e.st = 1; e.tm = 0; emit(W, 'thud', e.x + 12, e.gy); } }
    else if (e.st === 1) { if (e.tm > .55) { e.st = 2; e.tm = 0; if (e.sd > 0) emit(W, 'roar', e.x, e.y); } }
    else { e.vx = toward(e.vx, -e.sd * 205, 520 * DT); e.x += e.vx * DT; const up = W.phase === 1 && D2_PIL.some(([a, b]) => e.x + 36 > A.x0 + a && e.x - 12 < A.x0 + b); e.y = toward(e.y, e.gy - 34 - (up ? 32 : 0), 330 * DT); if ((e.x - mx) * e.sd < 13) { e.dead = 1; if (e.sd > 0) emit(W, 'crush', mx + 12, e.y + 20); } }
  }, hit(W, e) { if (e.st === 2 && e.sol) hurt(W, 'crush', e.x + 12); },
};
