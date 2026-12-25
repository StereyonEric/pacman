// ============================================================================
// sim/deep7.js : Glacier's Belly (the Depth of world 7)
//   snowroller  a stout little digger who trundles along behind a snowball. It grows as it rolls and
//               bursts on walls. Hop on and run: the ball is yours, and it throws you up when it breaks.
//   bossHoar2   HOARFANG THE ELDER, mother of the wyrm: old, heavy, too proud to look where she treads.
//               Snow is her strength, ICE her undoing, and she makes the ice herself. Every opening is
//               earned by standing on her own ice when she comes for you (or under her own icicle).
// ============================================================================
// ---------------------------------------------------------------- SNOWROLLER
const glacIn = P => (P.pin & IN.R ? 1 : 0) - (P.pin & IN.L ? 1 : 0);
EN.snowroller = {
  kind: 'foe', w: 14, h: 14, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200, dyn: 1,
  init(W, e) { if (e.d) e.dir = e.d; },
  upd(W, e, P) {
    e.tm += DT; if (e.st !== 1) { e.vx = 0; fallE(W, e); }
    if (e.st === 0) {                              // stoops and pats a handful of snow together
      if (e.tm > .3 && !e.ball) {
        const room = d => freeAt(W, d > 0 ? e.x + e.w : e.x - 12, e.y + 1, 12, 11); if (!room(e.dir)) { if (!room(-e.dir)) { e.tm = 0; return; } e.dir *= -1; }
        const q = spawn(W, 'snowball', e.x, e.y + e.h - 8, { own: e.id, dir: e.dir, r: 4, w: 6, h: 8, max: e.max || 20, grow: e.grow || .06 }); q.x = q.px = e.dir > 0 ? e.x + e.w - 1 : e.x - q.w + 1; e.ball = q.id;
      }
      if (e.tm > (e.wait || .8)) { e.st = 1; e.tm = 0; }
    } else if (e.st === 1) {                       // trundles along behind it
      const d = e.dir; walk(W, e, e.sp || 44, 1);
      if (e.dir !== d) { const b = glacBall(W, e); if (b) glacFree(b, d * (e.sp || 44), 1); e.ball = 0; e.st = 0; e.tm = 0; return; }       // turned at a ledge
      const b = e.tm > .5 && !e.calm && Math.abs(P.x + 5 - e.x - 7) < (e.see === undefined ? 8.5 : e.see) * T && Math.abs(P.y + 15 - e.y - e.h) < 2.6 * T && faceP(e, P) === e.dir && P.st === 'play' ? glacBall(W, e) : null;
      if (b && b.r >= 8 && P.ride !== b.id) { e.st = 2; e.tm = 0; emit(W, 'snort', e.x + 7, e.y); }
    } else if (e.st === 2) { if (e.tm > .5) { const b = glacBall(W, e); if (b) { glacFree(b, e.dir * (e.v || 150), 1); emit(W, 'kick', b.x + b.w / 2, b.y + b.h / 2); } e.ball = 0; e.st = 3; e.tm = 0; } }   // digs in his heels … and shoves
    else if (e.tm > [0, 0, 0, .8, 1.1, 1][e.st]) { if (e.st === 4) e.dir *= -1; else e.dir = faceP(e, P); e.st = 0; e.tm = 0; }                        // 3 out of breath · 4 sits in the snow, dizzy · 5 hopping mad: you took his ball
  },
  contact(W, e, how) { return how === 'touch' && e.st >= 4; },
};
const glacBall = (W, o) => o.ball ? W.ents.find(q => q.id === o.ball && !q.dead) : null;
function glacFree(b, vx, wild) { b.own = 0; b.vx = vx; b.wild = wild; b.tm = 0; if (vx) b.dir = sgn(vx); }
const glacToss = r => 290 + (r - 6) * 8;           // how hard a bursting ball throws its rider: 3.5 tiles (small) … 6.5 tiles (r 20)
function glacBurst(W, e, P, up) {
  const cx = e.x + e.w / 2, cy = e.y + e.h - e.r; emit(W, 'shatter', cx, cy, { w: e.r * 2, h: e.r * 2, snow: 1 });
  if (e.own) { const o = W.ents.find(q => q.id === e.own); if (o && o.aw && !o.dead) { o.ball = 0; o.tm = 0; o.st = up === 2 ? 5 : 4; } }
  if (P.ride === e.id || up === 1) { P.ride = 0; P.ground = 0; P.coy = 0; P.pound = 0; P.dashT = 0; P.vx *= .3; P.vy = -glacToss(e.r); P.jumping = P.cut = 0; P.lock = 0; P.landT = 0; P.buf = 0; P.dashN = dashMax(W); P.jets = 1; P.lastWall = 0; P.wk = 0; addCombo(W, 'pop', cx, cy, 100, 5); emit(W, 'launch', P.x + 5, P.y + 15, { vx: 0, vy: P.vy }); }
  if (e.hx === undefined) e.dead = 1; else { e.st = 9; e.tm = 0; e.off = 1; e.vx = e.vy = 0; }
}
// The ball. Mostly a moving platform (kind plat): only the side it rolls towards hurts, and only until you have ridden it.
// Level authors may also lay one down by itself: ['snowball',{r:10}] waits to be ridden and comes back 2.5 s after it broke.
EN.snowball = {
  kind: 'plat', w: 18, h: 24,
  make(e) { const cx = e.x + e.w / 2, b = e.y + e.h; e.r = e.r || 10; e.w = e.r * 1.5; e.h = e.r * 2; e.x = cx - e.w / 2; e.y = b - e.h; e.hx = e.x; e.hy = e.y; e.r0 = e.r; e.max = e.max || 20; e.grow = e.grow || .06; e.own = 0; e.rot = 0; },
  land(W, e, P) { if (P.pound === 2) e.pop = 1; if (!e.own) e.wild = 0; e.tm = 0; },
  upd(W, e, P) {
    e.tm += DT; const on = P.ride === e.id && P.st === 'play';
    if (e.st === 9) { if (e.tm > 2.5 && !(Math.abs(P.x - e.hx) < 26 && Math.abs(P.y - e.hy) < 34)) { e.r = e.r0; e.w = e.r * 1.5; e.h = e.r * 2; e.x = e.px = e.hx; e.y = e.py = e.hy; e.vx = e.vy = 0; e.st = 0; e.off = 0; e.wild = 0; e.ice = 0; e.gone = 0; emit(W, 'regrow', e.x + e.w / 2, e.y); } return; }
    if (e.pop) { e.pop = 0; return glacBurst(W, e, P, 1); }
    let o = null, dx; if (e.own) { o = W.ents.find(q => q.id === e.own); if (!o || o.dead) { glacFree(e, e.dir * 60, 0); o = null; } else if (!o.aw) return; }
    if (e.ice > 0) { e.ice -= DT; e.vx = 0; fallE(W, e); if (e.ice <= 0) glacBurst(W, e, P); return; }
    const k = on ? glacIn(P) : 0;
    if (o && on && k) { o.ball = 0; o.st = 5; o.tm = 0; emit(W, 'snort', o.x + 7, o.y); glacFree(e, e.dir * 44, 0); e.gone = 1; e.exo = o.id; addCombo(W, 'kick', e.x + e.w / 2, e.y, 100, 4); o = null; }      // run on it and it is yours
    if (o) { e.dir = o.dir; if (o.fz > 0) { e.vx = 0; fallE(W, e); return; } if (e.r < 6) glacGrow(W, e, 16 * DT); dx = (o.dir > 0 ? o.x + o.w - 1 : o.x - e.w + 1) - e.x; if (o.st === 2) dx += Math.sin(o.tm * 60) * .4; dx = clamp(dx, -3, 3); e.vx = o.st === 1 ? o.vx : 0; }
    else {
      if (on) { if (k) e.vx = toward(e.vx, k * (P.pin & IN.A ? 190 : 140), 430 * DT); e.gone = 1; }
      else if (!e.wild) e.vx = toward(e.vx, 0, 45 * DT);
      if (e.slope && e.gr) { const s = slopeDir(W, { x: e.x + e.w / 2 - 5, y: e.y + e.h - 15 }); if (s) e.vx = clamp(e.vx + s * 260 * DT, -260, 260); }
      dx = e.vx * DT; if (Math.abs(e.vx) > 5) e.dir = sgn(e.vx);
      if (!on && e.gone && (e.tm > 6 || Math.abs(e.x - P.x) > 26 * T) || !on && e.wild && (e.tm > 9 || Math.abs(e.x - P.x) > 30 * T)) return glacBurst(W, e, P);
    }
    const x0 = e.x; if (moveX(W, e, dx) && !glacPlow(W, e, sgn(dx))) { if (!o && Math.abs(e.vx) < 25) e.vx = 0; else return glacBurst(W, e, P); }
    const mv = e.x - x0; e.rot = (e.rot || 0) + mv / e.r; const vy0 = e.vy; fallE(W, e, mv); if (e.dead) { e.dead = 0; return glacBurst(W, e, P); } if (e.gr) { if (vy0 > 190) emit(W, 'thud', e.x + e.w / 2, e.y + e.h); if (!o || o.st === 1) glacGrow(W, e, Math.abs(mv) * e.grow); }
    else if (o && e.vy > 25) { o.ball = 0; glacFree(e, o.dir * 60, 1); o = null; }                                                    // over the edge with it
    if (e.y > W.h * T + 30) return glacBurst(W, e, P); const cx = e.x + e.w / 2, cy = e.y + e.h - e.r; if (liqAt(W, cx, cy)) { emit(W, 'splash', cx, cy, { v: 160 }); return glacBurst(W, e, P); }
    if (on) { if (!o) { P.vx = e.vx; moveX(W, P, (-P.vx + clamp((cx - P.x - 5) * 6, -90, 90)) * DT); } }                                 // your paws turn the ball, the ball carries you
    // what it meets on the way
    const far = Math.abs(cx - P.x) > 22 * T; if (!far) for (const q of W.ents) {
      if (q === e || !q.aw || q.dead || q === o || q.off || q.id === e.exo && e.tm < .6) continue; const K = EN[q.t]; if (q.t !== 'snowball' && K.kind !== 'foe' && K.kind !== 'boss') continue;
      const ex = clamp(cx, q.x, q.x + q.w) - cx, ey = clamp(cy, q.y, q.y + q.h) - cy; if (ex * ex + ey * ey > (e.r - 1) * (e.r - 1)) continue;
      if (q.t === 'snowball') { if (Math.abs(e.vx - q.vx) < 20 && !on) continue; glacBurst(W, q, P); return glacBurst(W, e, P); }
      if (q.t === 'roller' && q.st === 2) return glacBurst(W, e, P);
      if (e.wild || o || Math.abs(e.vx) < 40) continue; if (K.kind === 'boss') { if (K.contact(W, q, 'shell', P)) return glacBurst(W, e, P); } else if (K.big) return glacBurst(W, e, P); else killFoe(W, q, 'shell');
    }
    if (on || P.st !== 'play' || W.state !== 'play') return;
    const hx = clamp(cx, P.x, P.x + 10) - cx, hy = clamp(cy, P.y, P.y + 15) - cy, ft = P.y + 15; if (hx * hx + hy * hy > (e.r - 1.5) * (e.r - 1.5)) return;
    if (P.dashT > 0 || P.over > 0 || P.roll > 0) { if (P.vy < 0 && ft < e.y + 8) return; addCombo(W, 'dash', cx, cy, 50, 3); P.dashN = dashMax(W); return glacBurst(W, e, P); }
    if (P.vy >= 0 && P.grav > 0 && !P.ground && ft < e.y + e.r && P.x + 10 > e.x && P.x < e.x + e.w && freeAt(W, P.x, e.y - 15.4, 10, 15)) { P.y = e.y - 15.3; return; }    // a near miss still lands on top
    if ((e.wild || o) && Math.abs(e.vx) > 30 && (P.x + 5 - cx) * e.vx > 0 && hurt(W, 'snowball', cx)) glacBurst(W, e, P);
  },
  shot(W, e, s, P) { if (e.st === 9 || e.ice > 0) return 0; if (s.k === 'frost') { if (e.own) { const o = W.ents.find(q => q.id === e.own); if (o && o.aw) { o.ball = 0; o.st = 5; o.tm = 0; } } glacFree(e, 0, 0); e.ice = 7; emit(W, 'freeze', e.x + e.w / 2, e.y + e.h / 2, { w: e.r * 2, h: e.r * 2 }); } else glacBurst(W, e, P); return 1; },
};
function glacGrow(W, e, d) { const r = Math.min(e.max, e.r + d); if (r <= e.r) return; const x = e.x - (r - e.r) * .75, y = e.y - (r - e.r) * 2; if (!freeAt(W, x + 1, y, r * 1.5 - 2, r)) return; e.r = r; e.x = x; e.y = y; e.w = r * 1.5; e.h = r * 2; }
function glacPlow(W, e, d) {                       // a grown ball (r 12+) ploughs through bricks and cracked walls and loses a little snow each time
  if (e.r < 12) return 0; const c = Math.floor((d > 0 ? e.x + e.w + 1 : e.x - 1) / T); let any = 0; for (let r = Math.floor((e.y + 1) / T); r <= Math.floor((e.y + e.h - 1) / T); r++) any |= breakTile(W, c, r, 'shell'); if (!any || !freeAt(W, d > 0 ? e.x + e.w : e.x - 4, e.y + 1, 4, e.h - 3)) return 0;
  const r = Math.max(10, e.r - 1.5), k = e.r - r; e.r = r; e.x += k * .75; e.y += k * 2; e.w = r * 1.5; e.h = r * 2; return 1;
}

// ---------------------------------------------------------------- HOARFANG THE ELDER
//  one rule: on SNOW she is sure-footed, on ICE she is lost. Her breath turns snow to ice, falling ice brings the snow back.
//   B breath   tell .8 s (rears back, snow streams into her jaws), then 1-2 rolling gusts along the floor: jump them. Ice stays behind.
//   P pounce   crouches .7/.65/.6 s (picks her spot .14 s before the leap), leaps .62 s to it. Snow: lands firm (phase 2+: fangs run out). Ice: claws scrabble .35 s, she slides
//              into the wall → dazed (open 2.6-2.2 s, longer when you are far away). Phase 3: on snow she pounces twice.
//   D dive     (phase 2+) digs in .55 s, the mound follows 1.2 s, cracks .6 s, bursts out. Under ice she only gets her head through → stuck (open 2.8 s)
//   H howl     (phase 2+) sits, breathes in .85 s, then the ceiling comes down: small icicles and one GREAT icicle over the spot where you stand
//              when the howl begins. Stand close to her and it is her own head it lands on → dazed.
ARENAS.bossHoar2 = [`
#################################
#################################
#...............................#
#...............................#
|...............................|
|...............................|
|.......e.......e.......e.......|
|...............................|
|...............................|
|...............................|
|...............................|
|.......................B.......|
#################################
#################################
#################################`, { arena: 1, B: ['bossHoar2'] }];
const GLAC_PAT = ['', 'BPP', 'BDHBPP', 'BPHBDP'], GLAC_LEAP = .62;
const glacF = W => arenaOf(W).y1 - 48;             // floor height
const glacIce = (W, x) => tAt(W, Math.floor(x / T), Math.round(glacF(W) / T)) === ICE;
function glacFloor(W, a, b, ice) {                 // freeze (or snow over) the floor between two x positions
  const A = arenaOf(W), r = Math.round(glacF(W) / T), c0 = Math.max(Math.floor(a / T), A.x0 / T + 1), c1 = Math.min(Math.floor(b / T), A.x1 / T - 2), cells = []; let n = 0, k = -9;
  for (let c = c0; c <= c1; c++) { const i = r * W.w + c, t = W.tiles[i]; if (t === (ice ? SOLID : ICE)) { setT(W, i, ice ? ICE : SOLID); n++; if (c > k) { cells.push(i + 1); k = c + 2; } } }
  if (n) emit(W, 'firn', cells[0] % W.w * T, glacF(W), { cells }); return n;        // the picture of the floor is painted once: say where it changed (one cell repaints its neighbours too)
}
EN.glacgust = {                                    // a breath of frost: gathers .3 s before her jaws, then rolls along the floor and leaves ice behind. Jump it
  kind: 'haz', w: 30, h: 22, m: 4, boss: 1,
  upd(W, e) { e.tm += DT; if (e.tm < .3) return; const x = e.x + 15; e.x += e.vx * DT; e.len -= Math.abs(e.vx) * DT; if (glacFloor(W, Math.min(x, e.x + 15) - 4, Math.max(x, e.x + 15) + 4, 1) && (e.k = (e.k || 0) + 1) % 3 === 1) emit(W, 'freeze', e.x + 15, glacF(W)); const A = arenaOf(W); if (e.len <= 0 || e.x < A.x0 + 12 || e.x + 30 > A.x1 - 12) { e.dead = 1; emit(W, 'puff', e.x + 15, e.y + 12); } },
  hit(W, e) { if (e.tm > .3) hurt(W, 'frost', e.x + 15); },
};
EN.glacicl = {                                     // icicle, trembling e.warn seconds over its mark. big: the great one, 22 × 46
  kind: 'haz', w: 12, h: 24, m: 2, boss: 1,
  upd(W, e) {
    const t0 = e.tm; e.tm += DT; if (e.tm < e.warn) return; if (t0 < e.warn) emit(W, 'crackle', e.x + e.w / 2, e.y); e.vy = Math.min(e.vy + 780 * DT, 340); e.y += e.vy * DT; const F = glacF(W), cx = e.x + e.w / 2;
    if (e.big) { const b = bossOf(W); if (b && !b.dying && b.t === 'bossHoar2' && (b.st === 8 || b.st === 9) && Math.abs(cx - b.x - b.w / 2) < 47 && e.y + e.h > b.y + 4) { e.dead = 1; emit(W, 'shatter', cx, b.y, { w: 30, h: 40 }); glacDaze(W, b, 1); return; } }
    if (e.y + e.h - 2 > F) { e.dead = 1; emit(W, 'shatter', cx, F - 10, { w: e.w, h: e.h * .7 }); glacFloor(W, cx - (e.big ? 34 : 20), cx + (e.big ? 34 : 20), 0); }
  },
  hit(W, e) { if (e.tm > e.warn) hurt(W, 'icicle', e.x + e.w / 2); },
};
function glacDaze(W, e, ck) { e.st = 7; e.tm = 0; e.ck = ck || 0; e.du = 2.8 - e.ph * .2 + clamp((Math.abs(W.P.x - e.x - 23) - 70) / 150, 0, 2); e.rep = 0; e.y = glacF(W) - e.h; e.vx = 0; emit(W, 'crush', e.x + 28 + (ck ? 0 : e.dir * 26), e.y + 16); emit(W, 'thud', e.x + 28, e.y + 30, { big: 1 }); }
function glacHowl(W, P, ph, first) {               // one great icicle where you stand, small ones around it with room to walk between
  const A = arenaOf(W), px = P.x + 5, w0 = A.x1 - A.x0 - 72, n = ph + 2, o = rnd(W) * 40;
  spawn(W, 'glacicl', clamp(px - 11, A.x0 + 18, A.x1 - 40), A.y0 + 32, { w: 22, h: 46, big: 1, warn: 1 });
  for (let i = 0; i < n; i++) { const x = A.x0 + 36 + (i * w0 / n + o) % w0; if (Math.abs(x - px) < 58) continue; spawn(W, 'glacicl', x - 6, A.y0 + 32, { warn: .9 + (i % 3) * .16 + (first ? 0 : .1), k: i }); }
}
EN.bossHoar2 = {
  kind: 'boss', name: 'Hoarfang the Elder', title: 'Mother of Winters', w: 56, h: 38, hp: 7,
  make(e) { e.wake = 60 * T; },                    // wakes off-screen so a retry never shows the old ice
  init(W) { const A = arenaOf(W); glacFloor(W, A.x0, A.x1, 0); },
  upd(W, e, P) {
    const A = arenaOf(W), F = glacF(W), ph = e.ph;
    if (bossIdle(W, e)) { if (e.dying) e.y = toward(e.y, F - e.h, 150 * DT); else e.y = F - e.h; return; }
    e.tm += DT; const px = P.x + 5, cx = e.x + 28, st = e.st, next = (s, t) => { e.st = s; e.tm = t || 0; }, lo = A.x0 + 18, hi = A.x1 - 18 - e.w, roomy = x => x < lo + 22 ? Math.min(lo + 22, Math.max(x, e.x + 70 * DT)) : x > hi - 22 ? Math.max(hi - 22, Math.min(x, e.x - 70 * DT)) : x;      // roomy: her back is longer than she is wide, so she steps away from a wall before she turns to you
    if (!e.in) { e.in = 1; next(20); e.n = 0; emit(W, 'rumble', cx, F); return; }
    if (st === 20) { e.dir = faceP(e, P); if (e.tm > .9 && !e.ro) { e.ro = 1; emit(W, 'roar', cx, e.y); } if (e.tm > 2) next(0, .3); }                         // she shakes off a century of snow
    else if (st === 21) { e.y = toward(e.y, F - e.h, 170 * DT); if (e.tm > .5 && !e.sn) { e.sn = 1; glacFloor(W, A.x0, A.x1, 0); emit(W, 'roar', cx, e.y); emit(W, 'rumble', cx, F); } if (e.tm > 1.2 && ph === 3 && P.hp < W.maxHp && !e.gift) { e.gift = 1; spawn(W, 'item', (A.x0 + A.x1) / 2 - 7, F - 14, { k: 'berry', still: 1 }); } if (e.tm > 1.8) { e.sn = 0; next(0, .2); } }
    else if (st === 0) {                           // prowls: keeps five to eight tiles between you
      e.dir = faceP(e, P); const d = Math.abs(px - cx), sp = 62 + ph * 8, go = d < 90 ? -1 : d > 135 ? 1 : 0; e.vx = toward(e.vx, e.dir * go * sp, 500 * DT); e.x = roomy(e.x + e.vx * DT);
      if (e.tm > [0, 1.05, .85, .7][ph]) {
        let k = GLAC_PAT[ph][e.n++ % GLAC_PAT[ph].length]; if (k === 'D' && glacIce(W, cx)) k = 'P'; e.k = k; e.vx = 0; e.c = 0;
        if (k === 'B') { next(1); emit(W, 'snort', cx, e.y); } else if (k === 'P') { next(3); e.rep = ph === 3 ? 1 : 0; emit(W, 'snort', cx, e.y); } else if (k === 'D') { next(10); emit(W, 'rumble', cx, F); } else { next(8); emit(W, 'snort', cx, e.y); }
      }
    } else if (st === 1) { if (e.tm < .3) e.dir = faceP(e, P); if (e.tm > .8) { next(2); emit(W, 'screech', cx + e.dir * 28, e.y + 14); } }
    else if (st === 2) {
      const n = ph > 1 ? 2 : 1; if (e.c < n && e.tm > e.c * .84) { e.c++; spawn(W, 'glacgust', e.dir > 0 ? e.x + 44 : e.x - 18, F - 22, { vx: e.dir * (140 + ph * 9), dir: e.dir, len: [0, 190, 220, 260][ph] }); } if (e.tm > .95 + (n - 1) * .84) next(0, .25);
    } else if (st === 3) {
      const tl = e.re ? .55 : .75 - ph * .05; if (e.tm < .3) e.dir = faceP(e, P); if (e.tm < tl - .14) e.tx = clamp(px - 28, lo, hi); if (e.tm > tl) { next(4); e.fx = e.x; e.dir = sgn(e.tx - e.x) || e.dir; emit(W, 'dash', cx, e.y + 20, { dx: e.dir, dy: -.5 }); }
    } else if (st === 4) {
      const u = Math.min(1, e.tm / GLAC_LEAP); e.x = lerp(e.fx, e.tx, u); e.y = F - e.h - Math.sin(Math.PI * u) * 74; e.vy = (u - .5) * 420;
      if (u >= 1) { e.y = F - e.h; e.vy = 0; e.re = 0; emit(W, 'crush', cx, F); if (glacIce(W, cx)) { next(6); e.vx = e.dir * 45; emit(W, 'skid', cx, F); } else { next(5); if (ph > 1) glacFangs(W, cx, F, ph); } }
    } else if (st === 5) { if (e.tm > (e.rep ? .4 : .75)) { if (e.rep) { e.rep = 0; e.re = 1; next(3); emit(W, 'snort', cx, e.y); } else next(0, .2); } }
    else if (st === 6) {                           // no grip: claws scrabble, then off she goes
      e.vx = e.tm < .35 ? e.dir * 45 : toward(e.vx, e.dir * 300, 800 * DT); e.x += e.vx * DT; if (e.x < lo || e.x > hi) { e.x = clamp(e.x, lo, hi); glacDaze(W, e); }
    } else if (st === 7) { if (e.tm > e.du) { next(15); glacFloor(W, A.x0, A.x1, 0); } }
    else if (st === 8) { if (e.tm > .85) { next(9); e.c = 0; emit(W, 'roar', cx, e.y); } }
    else if (st === 9) { const n = ph === 3 ? 2 : 1; if (e.c < n && e.tm >= e.c * 1.5) { e.c++; glacHowl(W, P, ph, e.c === 1); emit(W, 'rumble', cx, A.y0 + 40); } if (e.tm > 1.75 + (n - 1) * 1.5) next(15, .15); }
    else if (st === 10) { e.y = F - e.h + clamp((e.tm - .3) / .25, 0, 1) * 44; if (e.tm > .55) { next(11); e.y = F + 6; emit(W, 'crush', cx, F); } }
    else if (st === 11) { e.y = F + 6; e.x = clamp(e.x + clamp((px - cx) * 5, -155, 155) * DT, lo, hi); if (e.tm % .3 < DT) emit(W, 'rumble', cx, F); if (e.tm > 1.2) { next(12); emit(W, 'crackle', cx, F); } }
    else if (st === 12) { e.y = F + 6; if (e.tm > .6) { emit(W, 'crush', cx, F); if (glacIce(W, cx)) { next(14); e.y = F - 24; emit(W, 'shatter', cx, F - 6, { w: 40, h: 16 }); emit(W, 'thud', cx, F, { big: 1 }); } else { next(13); e.vy = -400; } } }
    else if (st === 13) { e.vy += 900 * DT; e.y += e.vy * DT; if (e.vy > 0 && e.y >= F - e.h) { e.y = F - e.h; e.vy = 0; next(5); emit(W, 'crush', cx, F); if (ph === 3) glacFangs(W, cx, F, 2); } }
    else if (st === 14) { e.y = F - 24; if (e.tm > 2.8) { next(15); glacFloor(W, A.x0, A.x1, 0); emit(W, 'shatter', cx, F - 6, { w: 40, h: 16 }); } }
    else if (st === 15) { e.x = roomy(e.x); e.y = toward(e.y, F - e.h, 90 * DT); if (e.tm < .1) e.dir = faceP(e, P); if (e.tm > .9) next(0, .1); }                                      // gets up, shakes herself: harmless
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const st = e.st, open = st === 7 || st === 14, shot = how === 'shot' || how === 'frost' || how === 'shell', x = P.x + 5; if (st === 11 || st === 12 || st >= 20) return shot ? 0 : 1;
    if (shot) { if (open) glacHurt(W, e, how === 'shell' ? 1 : .5, x, P.y); else emit(W, 'clank', e.x + 28, e.y + 10); return 1; }
    if (how === 'stomp' || how === 'pound' || how === 'over' || how === 'dash' && open) {
      if (open || how === 'over') glacHurt(W, e, 1, x, P.y + 8); else if (e.hitT <= 0) emit(W, 'clank', x, e.y);
      if (how === 'dash') { P.dashT = 0; P.vx = faceP(e, P) * 180; P.vy = -170; P.lock = .15; P.dashN = Math.max(1, P.dashN); } else bounceBoss(W, P, e); return 1;
    }
    if (open || st === 8 || st === 9 || st === 15 || st === 10 || e.hitT > .3 || st === 6 && (x - e.x - 28) * e.dir < 0) return 1; if (boxHit(P, e, 8)) hurt(W, 'boss', e.x + 28); return 1;
  },
};
function glacHurt(W, e, n, x, y) {
  const p0 = e.ph; if (!bossDmg(W, e, n, x, y) || e.dying) return; if (e.ph !== p0) { e.newPh = 0; e.n = 0; e.st = 21; e.tm = 0; e.sn = 0; e.rep = 0; for (const o of W.ents) if (!o.dead && EN[o.t].boss) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, o.y + o.h / 2); } }
  else if (n >= 1) { e.st = 15; e.tm = 0; const A = arenaOf(W); glacFloor(W, A.x0, A.x1, 0); const p = GLAC_PAT[e.ph]; while (p[e.n % p.length] !== 'B' && p[e.n % p.length] !== 'H') e.n++; }   // the blow shakes snow from the ceiling: a new round begins with her breath or her howl
}
function glacFangs(W, x, F, ph) { for (const d of [-1, 1]) for (let i = 0; i < ph; i++) spawn(W, 'hoarspk', x + d * (46 + i * 20) - 8, F - 24, { tm: -i * .1, warn: .45, snd: i === 0 && d > 0 ? 1 : 0 }); }
