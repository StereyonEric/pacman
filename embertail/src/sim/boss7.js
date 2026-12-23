// ============================================================================
// sim/boss7.js : HOARFANG, the frost-maned wyrm under the ice (world 7)
// He swims beneath the floor: a travelling mound of snow shows where he is.
// The long body is NOT stored: hoarSeg(W,e,k) computes link k (0 = head) in closed
// form from the state clock, so snapshots stay flat and the art shares the maths.
//   L leap    mound locks, floor cracks .65/.60/.55 s, he arcs out and dives 150 px on. Safe under the arch.
//   S slam    cracks .55 s beside you, rears up .45 s, aims .75 s (aim locks .40 s before), strikes .2 s.
//             On ICE his fangs stick = vulnerable 2.8-2.4 s. On the SNOW banks by the walls he just burrows away.
//   W slide   tell .85 s (wall bursts, eyes glint), whole body rushes across the floor: jump or cling to a wall
//   B breath  rises by a wall .5 s, inhales .85 s, then a wave of ice fangs runs along the floor (each marked .4 s)
//   R rain    roar, icicles tremble .8 s over marked spots, then fall
// Landing on his armoured back only bounces you: it never hurts.
// ============================================================================
ARENAS.bossHoar = [`
##############################
##############################
#............................#
#............................#
|............................|
|............................|
|............................|
|............................|
|............................|
|............................|
|............................|
|...................B........|
####IIIIIIIIIIIIIIIIIIIIII####
##############################
##############################`, { arena: 1, B: ['bossHoar'] }];
const HOAR_PAT = ['', 'LLSLS', 'BSRLSWS', 'WSRLLSBRS'], HOAR_N = 10, HOAR_LEAP = 1.18, HOAR_DS = .068;
const HS = { x: 0, y: 0, v: 0 };                   // scratch result of hoarSeg: centre, visible
const hoarF = W => arenaOf(W).y1 - 48;             // floor height
const hoarR = k => k === 0 ? 15 : k < 3 ? 13.5 : 13.5 - (k - 2) * 1.25;
const hoarBez = (a, b, c, t) => a * (1 - t) * (1 - t) + 2 * b * t * (1 - t) + c * t * t;
function hoarSeg(W, e, k) {
  const F = hoarF(W), st = e.st, t = e.tm; HS.v = 0; HS.x = e.bx || 0; HS.y = F + 40;
  if (st === 2) {                                  // leaping arch
    const s = t / HOAR_LEAP - k * HOAR_DS; if (s <= 0 || s >= 1) return HS; HS.x = lerp(e.bx, e.tx, s); HS.y = F + 24 - 118 * Math.sin(Math.PI * s); HS.v = HS.y < F + 16 ? 1 : 0;
  } else if (st >= 4 && st <= 7 || st === 11 || st === 12 || st === 13) {   // neck out of a hole: base → head curve
    let hx, hy; const b = e.bx, d = e.dir, br = st >= 11 && st !== 13 || st === 13 && e.fb, rx = br ? b + d * 26 : b - d * 14, ry = br ? F - 56 : F - 92;
    const sway = Math.sin(W.t * 3) * 3; hx = rx; hy = ry + sway;
    if (st === 4) { const u = Math.min(1, t / .45), q = 1 - (1 - u) * (1 - u); hx = lerp(b, rx, q); hy = lerp(F + 24, ry + sway, q); }
    else if (st === 5) { const u = clamp((t - .35) / .4, 0, 1); hx = rx - d * 12 * u; hy = ry + sway - 6 * u; }
    else if (st === 6) { const u = clamp(t / .2, 0, 1), q = u * u; hx = lerp(rx - d * 12, e.tx, q); hy = lerp(ry - 6, F - 8, q); }
    else if (st === 7) { hx = e.tx; hy = F - 8 + (t < .2 ? 0 : Math.sin(W.t * 24) * (Math.sin(W.t * 2.7) > .3 ? 1.6 : .3)); }
    else if (st === 11) { const u = Math.min(1, t / .4), q = 1 - (1 - u) * (1 - u); hx = lerp(b, rx - d * 10 * clamp((t - .5) / .5, 0, 1), q); hy = lerp(F + 24, ry + sway, q); }
    else if (st === 13) { const u = clamp(t / .5, 0, 1), q = u * u; hx = lerp(e.hx0, b, q); hy = lerp(e.hy0, F + 34, q) - Math.sin(u * Math.PI) * 26; }
    const n = 6; if (k > n) return HS; const s = 1 - k / n, mx = st === 6 || st === 7 ? (b + hx) / 2 : b - d * (br ? 16 : 34), my = st === 6 || st === 7 ? F - 104 + 20 * (st === 7 ? 1 : 0) : (F + hy) / 2 - 8;
    HS.x = hoarBez(b, mx, hx, s); HS.y = hoarBez(F + 22, my, hy, s); HS.v = HS.y < F + 14 ? 1 : 0;
  } else if (st === 9) { HS.x = e.bx + e.dir * (e.sp * t - k * 15.5); HS.y = F - 14 + Math.sin(t * 11 - k * .9) * 2.5; const A = arenaOf(W); HS.v = HS.x > A.x0 - 8 && HS.x < A.x1 + 8 ? 1 : 0; }
  return HS;
}
EN.hoarspk = {                                     // ice fang growing from the floor. tm<.4 = frost ring warning
  kind: 'haz', w: 16, h: 24, m: 3, boss: 1, upd(W, e) { const t0 = e.tm; e.tm += DT; const w = e.warn || .4; if (t0 < w && e.tm >= w && e.snd) emit(W, 'crackle', e.x + 8, e.y + 8); if (e.tm > w + .62) e.dead = 1; },
  hit(W, e) { const w = e.warn || .4; if (e.tm > w + .04 && e.tm < w + .5) hurt(W, 'fang', e.x + 8); },
};
EN.hoaricl = {                                     // falling icicle: trembles e.warn seconds with a mark on the floor
  kind: 'haz', w: 12, h: 24, m: 2, boss: 1, upd(W, e) {
    const t0 = e.tm; e.tm += DT; if (e.tm < e.warn) return; if (t0 < e.warn) emit(W, 'crackle', e.x + 6, e.y); e.vy = Math.min(e.vy + 760 * DT, 330); e.y += e.vy * DT;
    if (e.y + 22 > hoarF(W)) { e.dead = 1; emit(W, 'shatter', e.x + 6, e.y + 18, { w: 12, h: 18 }); }
  }, hit(W, e) { if (e.tm > e.warn) hurt(W, 'icicle', e.x + 6); },
};
function hoarRain(W, P, n) { const A = arenaOf(W), o = rnd(W) * 30; for (let i = 0; i < n; i++) { const x = i === 0 ? P.x - 1 : A.x0 + 40 + ((i - 1) + .5) * (400 / (n - 1)) + (rnd(W) - .5) * 24 - 6; if (i && Math.abs(x - P.x) < 34) continue; spawn(W, 'hoaricl', clamp(x, A.x0 + 20, A.x1 - 32), A.y0 + 32 - (i % 2) * 5, { warn: .8 + i * .07 }); } }
EN.bossHoar = {
  kind: 'boss', name: 'Hoarfang', title: 'The Winter That Swims', w: 36, h: 26, hp: 6,
  upd(W, e, P) {
    const A = arenaOf(W), F = hoarF(W);
    if (bossIdle(W, e)) { if (!e.dying) { e.y = F + 12; e.bx = e.x + 18; } return; }
    e.tm += DT; const px = P.x + 5, ph = e.ph;
    if (!e.in) { e.in = 1; e.st = 0; e.tm = -1.3; e.n = 0; e.bx = e.tx = e.x + 18; emit(W, 'rumble', e.bx, F); }
    if (e.newPh) { e.newPh = 0; e.n = 0; }
    if (e.st === 0) {                              // tunnelling mound follows you
      if (e.tm > -.9) e.bx = clamp(e.bx + clamp((px - e.bx) * 4, -165, 165) * DT, A.x0 + 26, A.x1 - 26); if (e.tm > 0 && e.tm % .3 < DT) emit(W, 'rumble', e.bx, F);
      if (e.tm > 1.05 - ph * .13) {
        const k = HOAR_PAT[ph][e.n++ % HOAR_PAT[ph].length]; e.tm = 0; e.k = k;
        if (k === 'L') { e.st = 1; const r = (A.x1 - e.bx) > (e.bx - A.x0) ? 1 : -1; e.dir = Math.abs(e.bx - (A.x0 + A.x1) / 2) < 60 ? (P.vx >= 0 ? 1 : -1) : r; e.tx = clamp(e.bx + e.dir * 152, A.x0 + 26, A.x1 - 26); }
        else if (k === 'S') { e.st = 3; e.dir = px + 86 < A.x1 - 26 && (px - 86 < A.x0 + 26 || e.bx > px) ? -1 : 1; e.bx = px - e.dir * 86; e.tx = px; }
        else if (k === 'W') { e.st = 8; e.dir = px > A.x0 + 240 ? 1 : -1; e.bx = e.dir > 0 ? A.x0 - 24 : A.x1 + 24; e.sp = 205 + ph * 14; e.rep = ph === 3 ? 1 : 0; }
        else if (k === 'B') { e.st = 10; e.dir = px > A.x0 + 240 ? 1 : -1; e.bx = e.dir > 0 ? A.x0 + 36 : A.x1 - 36; }
        else { e.tm = -.55; hoarRain(W, P, 4 + ph); emit(W, 'roar', e.bx, F); }
        if (k !== 'R') emit(W, 'crackle', e.bx, F);
      }
    } else if (e.st === 1) { if (e.tm > .7 - ph * .05) { e.st = 2; e.tm = 0; emit(W, 'crush', e.bx, F); hoarShards(W, e.bx, F, ph); } }
    else if (e.st === 2) {
      const t0 = e.tm - DT; if (t0 < HOAR_LEAP * .9 && e.tm >= HOAR_LEAP * .9) emit(W, 'crush', e.tx, F);
      if (e.tm > HOAR_LEAP * (1 + HOAR_DS * HOAR_N)) { e.st = 0; e.tm = .1; e.bx = e.tx; }
    } else if (e.st === 3) { if (e.tm > .55) { e.st = 4; e.tm = 0; emit(W, 'crush', e.bx, F); } }
    else if (e.st === 4) { if (e.tm > .45) { e.st = 5; e.tm = 0; emit(W, 'roar', e.bx, F - 90); } }
    else if (e.st === 5) { if (e.tm < .35) e.tx = clamp(px, e.dir > 0 ? e.bx + 36 : Math.max(e.bx - 128, A.x0 + 22), e.dir > 0 ? Math.min(e.bx + 128, A.x1 - 22) : e.bx - 36); if (e.tm > .75) { e.st = 6; e.tm = 0; } }
    else if (e.st === 6) {
      if (e.tm > .2) {
        const ice = tAt(W, Math.floor(e.tx / T), Math.floor(F / T)) === ICE; emit(W, 'crush', e.tx, F);
        if (ice) { e.st = 7; e.tm = 0; emit(W, 'freeze', e.tx, F); if (ph === 3) for (const d of [-1, 1]) for (let i = 0; i < 3; i++) spawn(W, 'hoarspk', e.tx + d * (34 + i * 20) - 8, F - 24, { tm: -i * .1, warn: .45, snd: i === 0 }); }
        else hoarOut(W, e);
      }
    } else if (e.st === 7) { if (e.tm > 3 - ph * .2) { emit(W, 'shatter', e.tx, F - 6, { w: 30, h: 20 }); hoarOut(W, e); } }
    else if (e.st === 8) { if (e.tm > (e.rb ? .6 : .85)) { e.st = 9; e.tm = 0; emit(W, 'roar', e.bx, F - 14); } }
    else if (e.st === 9) { if (e.sp * e.tm > A.x1 - A.x0 + 48 + HOAR_N * 15.5) { if (e.rep) { e.rep = 0; e.rb = 1; e.st = 8; e.tm = 0; e.dir *= -1; e.bx = e.dir > 0 ? A.x0 - 24 : A.x1 + 24; emit(W, 'crackle', e.bx, F); } else { e.rb = 0; e.st = 0; e.tm = .2; e.bx = clamp(e.bx + e.dir * 600, A.x0 + 40, A.x1 - 40); } } }
    else if (e.st === 10) { if (e.tm > .5) { e.st = 11; e.tm = 0; emit(W, 'crush', e.bx, F); } }
    else if (e.st === 11) { if (e.tm > .5 && e.tm - DT <= .5) emit(W, 'snort', e.bx, F - 56); if (e.tm > 1.35) { e.st = 12; e.tm = 0; e.i = 0; emit(W, 'screech', e.bx, F - 56); } }
    else if (e.st === 12) {
      const x = e.bx + e.dir * (52 + e.i * 18); if (e.tm > e.i * .1 && x > A.x0 + 14 && x < A.x1 - 14) { spawn(W, 'hoarspk', x - 8, F - 24, { v: e.i, snd: e.i % 3 === 0 ? 1 : 0 }); e.i++; }
      if (e.tm > 2.3) { e.fb = 1; hoarOut(W, e); }
    } else if (e.st === 13) { if (e.tm > .55) { e.st = 0; e.tm = 0; e.fb = 0; } }
    // follow the head, and test the armoured links against the player
    const h = hoarSeg(W, e, 0); e.x = h.x - 18; e.y = h.v ? Math.min(h.y - 13, F + 12) : F + 12;
    if (P.st !== 'play' || e.st !== 2 && e.st !== 9 || e.hitT > .3) return;
    for (let k = 1; k <= HOAR_N; k++) {
      const s = hoarSeg(W, e, k); if (!s.v) continue; const r = hoarR(k) - 3, dx = clamp(s.x, P.x + 1, P.x + 9) - s.x, dy = clamp(s.y, P.y + 1, P.y + 14) - s.y; if (dx * dx + dy * dy > r * r) continue;
      if (P.vy > 0 && P.py + 15 < s.y + 2) { emit(W, 'clank', P.x + 5, P.y + 15); bounceOff(W, P, s.y - r); } else hurt(W, 'boss', s.x); return;
    }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const open = e.st === 7, up = e.st === 2 || e.st === 6 || e.st === 9 || e.st === 4 || e.st === 5 || e.st === 11 || e.st === 12, x = P.x + 5;
    if (!open && !up) return how === 'shot' || how === 'frost' || how === 'shell' ? 0 : 1;
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) bossDmg(W, e, how === 'shell' ? 1 : .5); else emit(W, 'clank', e.x + 18, e.y + 8); return 1; }
    if (how === 'stomp' || how === 'pound' || how === 'over' || how === 'dash' && open) {
      if (open || how === 'over') { if (bossDmg(W, e, 1, x, P.y + 8)) { emit(W, 'shatter', e.x + 18, e.y + 14, { w: 30, h: 20 }); if (!e.dying) hoarOut(W, e); } } else if (e.hitT <= 0) emit(W, 'clank', x, e.y);
      if (how === 'dash') { P.dashT = 0; P.vx = faceP(e, P) * 180; P.vy = -170; P.lock = .15; P.dashN = 1; } else bounceBoss(W, P, e); return 1;
    }
    if (open || e.hitT > .3) return 1; if (boxHit(P, e, 6)) hurt(W, 'boss', e.x + 18); return 1;
  },
};
function hoarOut(W, e) { const h = hoarSeg(W, e, 0); e.hx0 = h.x; e.hy0 = h.y; e.st = 13; e.tm = 0; }   // rip free and dive back down the hole
function hoarShards(W, x, F, ph) { if (ph < 2) return; const n = ph; for (let i = 0; i < n; i++) for (const d of [-1, 1]) spawn(W, 'hoarspk', x + d * (36 + i * 20) - 8, F - 24, { tm: -.05 - i * .1, warn: .45, snd: i === 0 && d > 0 ? 1 : 0 }); }
