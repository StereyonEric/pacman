// ============================================================================
// sim/land12.js : MIDNIGHT CARNIVAL (world 12, theme `fair`)
//   jackbox   a box that springs open when you come near. The box is furniture, the jack on the spring is the foe:
//             take him out by any means and his box is a trampoline
//   juggler   three balls on one fixed road: hand → landing spot → hand. Every ball is a stepping stone
//   hoop      a burning ring rolling along: the rim hurts, a jump through the middle puts it out (combo)
//   unirider  rides to and fro, faster every time he turns; at full tilt a wall floors him (and opens what he hits)
//   capPip    PIP & POP, the captain · bossMirth  MAESTRO MIRTH, the guardian      (state tables: docs/land_fair.md)
// ============================================================================
// the floor under a point: solid ground, a ledge or a slope within n tiles (0 = nothing)
function fairFloor(W, x, y, n) { const c = Math.floor(x / T); let r = Math.floor(y / T), k = 0; while (k < 4 && sol(W, c, r)) { r--; k++; } for (k = 0; k <= n; k++, r++) { const t = tAt(W, c, r); if (isSlope(t)) return slopeY(t, c, r, x); if (sol(W, c, r) || oneway(W, c, r)) return r * T; } return 0; }
const fairTall = (e, h) => { e.y += e.h - h; e.h = h; };          // change the height, feet stay put

// ---------------------------------------------------------------- JACKBOX   e.st 0 shut · 1 rattling · 2 jack out · 3 trampoline.  e.ct clock of the state · e.tm squash after a bounce
EN.jackbox = {
  kind: 'trig', w: 16, h: 14, dyn: 1, top: e => e.st < 2,
  make(e) { e.range = e.range || 3.5; e.tell = Math.max(.4, e.tell || .5); e.hold = e.hold || 1.7; if (e.rest === undefined) e.rest = 1; e.pop = e.pop || 2; e.pw = e.pw || 1.1; e.per = e.per || 0; e.ph = e.ph || 0; e.stay = e.stay || 0; e.jid = 0; e.ct = 9; },
  upd(W, e, P) {
    const cx = e.x + 8; e.ct += DT; if (e.tm > 0) e.tm -= DT; fallE(W, e);
    if (e.st === 0) { if (e.ct > (e.per ? 0 : e.rest) && (e.per ? (W.t + e.ph) % e.per < DT * 1.5 : P.st === 'play' && Math.abs(P.x + 5 - cx) < e.range * T && P.y > e.y - 6 * T && P.y < e.y + 2 * T)) { e.st = 1; e.ct = 0; emit(W, 'crackle', cx, e.y); } }
    else if (e.st === 1) { if (e.ct > e.tell) { e.st = 2; e.ct = 0; e.jid = spawn(W, 'fairJack', e.x + 1, e.y - 4, { by: e.y + 6, top: e.pop * T + 10, hold: e.hold }).id; if (P.ride === e.id) P.ride = 0; emit(W, 'spring', cx, e.y, { hi: 0, n: 0, jack: 1 }); } }
    else if (e.st === 2) {
      const j = W.ents.find(o => o.id === e.jid);
      if (!j || j.dead) { e.st = 3; e.ct = 0; e.tm = .25; emit(W, 'load', cx, e.y); }                       // the jack is gone: lid down, spring wound
      else if (j.st === 2 && j.tm > .3 && !(j.fz > 0)) { j.dead = 1; e.st = 0; e.ct = 0; }
    } else if (e.stay && e.ct > e.stay) { e.st = 0; e.ct = 0; }
  },
  hit(W, e, P) { if (e.st === 3) EN.spring.hit(W, e, P); },
};
// the jack: st 0 shooting up (.14 s: tosses you, never hurts) · 1 swaying on his spring · 2 going home (harmless)
EN.fairJack = {
  kind: 'foe', w: 14, h: 10, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 150,
  upd(W, e) {
    e.tm += DT; const t = e.tm; let k;
    if (e.st === 0) { k = Math.min(1, t / .14); if (k >= 1) { e.st = 1; e.tm = 0; } } else if (e.st === 1) { k = 1 + .16 * Math.exp(-t * 5) * Math.cos(t * 24) + .04 * Math.sin(t * 5); if (t > e.hold) { e.st = 2; e.tm = 0; } } else { k = Math.max(.1, 1 - t / .3); if (t > .6) e.dead = 1; }
    const h = 10 + (e.top - 10) * k, y = e.by - h; e.vy = clamp((y - e.y) / DT, -300, 300); e.h = h; e.y = y;
  },
  contact(W, e, how, P) {
    if (how === 'dash' || how === 'over' || how === 'pound') return 0;
    if (e.st === 0) { if (P.vy > -200) { P.y = Math.min(P.y, e.y - 8); if (!freeAt(W, P.x, P.y, 10, 15)) P.y = P.py; P.vy = -365; P.ground = 0; P.jumping = 0; P.cut = 0; P.ride = 0; P.coy = 0; P.dashN = dashMax(W); P.jets = 1; } return 1; }
    return e.st === 2 && how !== 'stomp' ? 1 : 0;
  },
};
// ---------------------------------------------------------------- JUGGLER   e.st 0 idle · 1 winding up · 2 throwing · 3 waiting to catch
EN.juggler = {
  kind: 'foe', w: 14, h: 20, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 250, dyn: 1,
  make(e) { e.reach = e.reach || 6; e.high = e.high || 4; e.n = e.n || 3; e.beat = e.beat || .42; e.fl = e.fl || 1.25; if (e.rest === undefined) e.rest = .9; e.range = e.range || 12; e.tell = Math.max(.4, e.tell || .6); e.k = 0; e.dir = e.d || -1; },
  upd(W, e, P) {
    fallE(W, e); e.tm += DT;
    if (e.st === 0) { if (!e.d) e.dir = faceP(e, P); if (e.tm > e.rest && P.st === 'play' && Math.abs(P.x - e.x) < e.range * T && Math.abs(P.y - e.y) < 11 * T) { e.st = 1; e.tm = 0; emit(W, 'snort', e.x + 7, e.y); } }
    else if (e.st === 1) { if (e.tm > e.tell) { e.st = 2; e.tm = 0; e.k = 0; } }
    else if (e.st === 2) {
      if (e.tm > e.k * e.beat) {
        const x0 = e.x + 1 + e.dir * 8, y0 = e.y - 8, x1 = x0 + e.dir * e.reach * T, f = fairFloor(W, x1 + 6, e.y, 9);
        spawn(W, 'fairBall', x0, y0, { x0, y0, x1, y1: f ? f - 12 : e.y + 10 * T, H: e.high * T, fl: e.fl, own: e.id, k: e.k % 3, dir: e.dir, far: f ? 0 : 1 }); emit(W, 'spit', x0 + 6, y0); e.k++;
        if (e.k >= e.n) { e.st = 3; e.tm = 0; }
      }
    } else if (e.tm > e.fl * 2 + .15) { e.st = 0; e.tm = 0; }
  },
};
// a ball: st 0 out · 1 back to the hand · 2 loose (its juggler is gone, frozen or it left the arc)
EN.fairBall = {
  kind: 'foe', w: 12, h: 12, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 50,
  upd(W, e) {
    e.tm += DT; const u = Math.min(1, e.tm / e.fl);
    if (e.st === 2) { e.vy = Math.min(e.vy + 620 * DT, 300); e.y += e.vy * DT; e.x += e.vx * DT; if (e.tm > .05 && !freeAt(W, e.x + 2, e.y + 2, 8, 9) || e.tm > 5) { e.dead = 1; emit(W, 'puff', e.x + 6, e.y + 6); } return; }
    const a = e.st ? 1 - u : u, x = lerp(e.x0, e.x1, a), y = lerp(e.y0, e.y1, a) - 4 * e.H * a * (1 - a); e.vx = (x - e.x) / DT; e.vy = clamp((y - e.y) / DT, -320, 320); e.x = x; e.y = y;
    if (e.tm > .1 && u < .97 && !freeAt(W, x + 2, y + 2, 8, 8)) { e.dead = 1; emit(W, 'puff', x + 6, y + 6); return; }
    if (u < 1) return;
    if (e.st === 0) { e.tm = 0; if (e.far) { e.st = 2; e.vx = 0; e.vy = 260; } else { e.st = 1; emit(W, 'hop', x + 6, y + 12); } }
    else { const o = W.ents.find(o => o.id === e.own); if (o && !o.dead && !(o.fz > 0) && Math.abs(o.x + 1 + o.dir * 8 - x) < 26 && Math.abs(o.y - 8 - y) < 30) e.dead = 1; else { e.st = 2; e.tm = 0; e.vx = -e.dir * 40; e.vy = 60; } }
  },
};
// ---------------------------------------------------------------- HOOP   e.st 0 rolling · 9 stand that lets a new hoop go every e.every s (e.tm > e.every - .5: about to)
EN.hoop = {
  kind: 'foe', w: 16, h: 72, stomp: 0, dash: 1, fire: 1, frz: 1, pts: 150, dyn: 1,
  make(e) { e.sp = e.sp || 72; e.dir = e.d || -1; e.hop = e.hop || 0; e.edge = e.edge || 0; e.every = e.every || 0; e.life = e.life || 0; if (e.every) { e.st = 9; e.tm = e.every - 1 - (e.ph || 0); } },
  upd(W, e, P) {
    e.tm += DT;
    if (e.st === 9) { fallE(W, e); if (e.tm > e.every) { e.tm = 0; let n = 0; for (const o of W.ents) if (o.own === e.id && !o.dead) n++; if (n < 4 && Math.abs(P.x - e.x) < 26 * T) { spawn(W, 'hoop', e.x, e.y, { sp: e.sp, dir: e.dir, hop: e.hop, edge: e.edge, every: 0, h: e.h, own: e.id, life: e.life || 14, v: 0 }); emit(W, 'load', e.x + 8, e.y + e.h / 2); } } return; }
    const cx = e.x + 8, t = e.slope ? tAt(W, Math.floor(cx / T), Math.floor((e.y + e.h - 1) / T)) : 0, dn = t === SLR ? -1 : t === SLL ? 1 : 0;
    e.v = toward(e.v === undefined ? e.sp : e.v, e.sp * (dn ? dn === e.dir ? 1.6 : .7 : 1), 160 * DT);
    if (e.hop && e.gr) { e.vy = -Math.sqrt(1900 * e.hop * T); e.gr = 0; emit(W, 'hop', cx, e.y + e.h); }
    const vy = e.vy; walk(W, e, e.v, e.edge); if (e.hop && !e.gr && vy < 0 && e.vy === 0) e.vy = 30;
    if (e.life && e.tm > e.life || e.own && Math.abs(e.x - P.x) > 30 * T) { e.dead = 1; emit(W, 'puff', cx, e.y + e.h / 2); }
  },
  contact(W, e, how, P) {
    if (e.st === 9) return how === 'dash' || how === 'over' || how === 'pound' ? 0 : 1;
    const x = P.x + 5 - e.x - 8, rim = Math.abs(x) < 9 && (P.y < e.y + 6 || P.y + 15 > e.y + e.h - 7);
    if (rim || how === 'over') return 0;
    if (P.y >= e.y + 6 && P.y + 15 <= e.y + e.h - 7 && (Math.abs(x) < 1.5 || x * (P.px + 5 - e.px - 8) <= 0)) { P.dashN = dashMax(W); killFoe(W, e, 'hoop'); }
    return 1;
  },
};
// ---------------------------------------------------------------- UNIRIDER   e.st 0 riding (e.v speed, e.leg turns so far) · 1 wobbling before he turns · 2 on the ground = open · 3 climbing back on
const fairRide = e => Math.min(e.sp + e.add * e.leg, e.max);
EN.unirider = {
  kind: 'foe', w: 14, h: 26, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 300, dyn: 1,
  make(e) { e.sp = e.sp || 55; e.add = e.add === undefined ? 28 : e.add; e.max = e.max || 185; e.crash = e.crash || 110; e.down = e.down || 2; e.rg = (e.rg || 0) * T; e.bx = e.x; e.leg = e.leg || 0; e.v = 0; e.dir = e.d || -1; e.gt = 0; },
  upd(W, e) {
    e.tm += DT; if (e.gt > 0) e.gt -= DT;
    if (e.st === 0) {
      e.v = toward(e.v, fairRide(e), 220 * DT); const fx = e.dir > 0 ? e.x + e.w + 1 : e.x - 1, c = Math.floor(fx / T), r = Math.floor((e.y + e.h + 2) / T);
      if (e.gr && (!e.slope && !sol(W, c, r) && !oneway(W, c, r) && !isSlope(tAt(W, c, r)) && !isSlope(tAt(W, c, r - 1)) || e.rg && (e.x - e.bx) * e.dir > e.rg)) { e.st = 1; e.tm = 0; e.vx = 0; fallE(W, e); return; }
      e.vx = e.dir * e.v; const b = moveX(W, e, e.vx * DT); fallE(W, e, e.vx * DT);
      if (b) {
        if (e.v >= e.crash) { for (let q = Math.floor(e.y / T); q <= Math.floor((e.y + e.h - 1) / T); q++) bonk(W, Math.floor((b > 0 ? e.x + e.w + 1 : e.x - 1) / T), q, 'shell'); e.st = 2; e.vx = -b * 45; e.vy = -130; e.gr = 0; fairTall(e, 14); emit(W, 'thud', b > 0 ? e.x + e.w : e.x, e.y + 6, { big: 1 }); } else { e.st = 1; emit(W, 'clank', fx, e.y + 14); }
        e.tm = 0;
      }
    } else if (e.st === 1) { e.vx = 0; fallE(W, e); if (e.tm > .42) { e.st = 0; e.tm = 0; e.v = 0; e.dir *= -1; e.leg++; } }
    else if (e.st === 2) { if (e.gr) e.vx = toward(e.vx, 0, 160 * DT); moveX(W, e, e.vx * DT); fallE(W, e, e.vx * DT); if (e.tm > e.down) { e.st = 3; e.tm = 0; } }
    else { fallE(W, e); if (e.tm > .5 && freeAt(W, e.x, e.y - 12, e.w, 12)) { fairTall(e, 26); e.st = 0; e.tm = 0; e.v = 0; e.leg = 0; e.dir *= -1; e.gt = .15; } }
  },
  contact(W, e, how, P) {
    if (how === 'over' || how === 'pound') return 0;
    if (e.st === 2 || e.st === 3) return e.gt > 0 || how === 'touch' ? 1 : 0;
    if (how === 'stomp') { bounceOff(W, P, e.y); e.leg += 2; e.gt = .25; addCombo(W, 'stomp', e.x + 7, e.y, 50, 3); emit(W, 'stomp', e.x + 7, e.y, { n: W.combo }); return 1; }      // his hat holds: a safe step, and he pedals harder
    if (e.gt > 0) return 1;
    if (how === 'dash') { e.st = 2; e.tm = 0; e.gt = .3; e.v = 0; e.vx = (P.dx ? sgn(P.dx) : P.face) * 60; e.vy = -110; e.gr = 0; fairTall(e, 14); addCombo(W, 'dash', e.x + 7, e.y, 50, 2); emit(W, 'kick', e.x + 7, e.y + 10); P.dashN = dashMax(W); return 1; }
    return 0;
  },
};

// ============================================================================
// PIP & POP, the jester twins (12-4). Two show-offs who share one job and one red hat: whoever wears it is dangerous,
// the other only plays along, and can never resist watching. Use one twin to floor the other.
//   Pop red  he shells you from the cannon. The ring on the floor follows you, then locks: Pip stops to laugh at you.
//            Have it lock at Pip's feet and step away: the ball knocks the stilts from under him → stomp
//   Pip red  he stabs at you with his stilts. Pop has climbed out to take a bow: hop into HIS cannon and fire yourself at Pip
// Two hits later (phase 2) the blue twin copies the red one's tricks with confetti: trust the hats, not the hands.
// ============================================================================
ARENAS.capPip = [`
#............................#
#............................#
#............................#
#............................#
|............................|
|............................|
|............................|
|............................|
|............................|
|............................|
|............................|
|.............B..............|
##############################
##############################
##############################`, { arena: 1, B: ['capPip'] }];
const FPIP = { stilt: 52, body: 28, toss: 1.25, lie: 2.6, reach: 32, v: 440 };      // stilts, body height, hat toss, seconds on the floor, how near a shell must land to floor Pip, cannon speed
const fairFloorY = W => arenaOf(W).y1 - 48;
// a shell: st 0 ring follows you (.9 s) · 1 ring locked (.35 s) · 2 ball in the air (.85 s, bx/by) · 3 bang (.15 s) then smoke.  red 1 real | 0 confetti
EN.fairBomb = {
  kind: 'haz', w: 48, h: 8, m: 99, boss: 1,
  upd(W, e, P) {
    const A = arenaOf(W), F = fairFloorY(W); e.tm += DT;
    if (e.st === 0) { const x = clamp(P.x + 5, A.x0 + 40, A.x1 - 40); e.x = e.tm < DT * 2 ? x - 24 : e.x + clamp(x - 24 - e.x, -330 * DT, 330 * DT); if (e.tm > e.follow) { e.st = 1; e.tm = 0; emit(W, 'tick', e.x + 24, F); } }
    else if (e.st === 1) { if (e.tm > .35) { e.st = 2; e.tm = 0; emit(W, e.red ? 'cannon' : 'spit', e.x0, e.y0, { dir: sgn(e.x + 24 - e.x0) || 1 }); } }
    else if (e.st === 2) { const u = Math.min(1, e.tm / e.fl); e.bx = lerp(e.x0, e.x + 24, u); e.by = lerp(e.y0, F - 6, u) - 4 * 74 * u * (1 - u); if (u >= 1) { e.st = 3; e.tm = 0; emit(W, e.red ? 'thud' : 'puff', e.bx, F - 4, { big: 1 }); if (e.red) emit(W, 'shatter', e.bx, F - 8, { w: 14, h: 14, rock: 1 }); } }
    else { if (e.red && e.tm < .15 && Math.abs(P.x + 5 - e.x - 24) < 24 && P.y + 15 > F - 32) hurt(W, 'bomb', e.x + 24); if (e.tm > .45) e.dead = 1; }
  },
};
// Pop and his cannon. st 0 inside, blue · 1 inside, red: aiming · 2 out taking a bow, cannon free · 3 aghast.  ang = where the barrel points (degrees clockwise from up)
EN.fairPop = { kind: 'haz', w: 40, h: 40, m: 99, boss: 1, upd(W, e) { e.tm += DT; } };
const fairPopSt = (q, s) => { if (q.st !== s) { q.st = s; q.tm = 0; } };
function fairStab(W, e, F, x) { return { x: x - 7, y: F - FPIP.stilt, w: 14, h: FPIP.stilt }; }
EN.capPip = {
  kind: 'boss', name: 'Pip & Pop', title: 'One Red Hat Between Them', w: 22, h: 28, hp: 5, m: 1,
  upd(W, e, P) {
    const A = arenaOf(W), F = fairFloorY(W), top = F - FPIP.stilt - FPIP.body, ph = (e.ph || 1) > 1 ? 2 : 1, cx = e.x + 11, px = P.x + 5, l = A.x0 + 60, r = A.x1 - 16 - 118;
    bossPen(W, P);
    if (e.hat === undefined) { e.hat = 0; e.y = top; e.py = top; e.n = 0; e.dir = -1; e.sd = -1; e.cd = 0; spawn(W, 'fairPop', A.x1 - 98, F - 40, { boss: 1, ang: -60, dir: -1 }); }
    let q = null, b = null, nb = 0, bang = null, lock = 0; for (const o of W.ents) { if (o.dead) continue; if (o.t === 'fairPop') q = o; else if (o.t === 'barrel' && o.cap) b = o; else if (o.t === 'fairBomb') { nb++; if (o.red && o.st) { if (o.st < 3) lock = 1; else if (o.tm < .1) bang = o; } } }
    const mine = b && P.st === 'barrel' && P.bid === b.id; if (mine) e.shT = 0, e.sh = 1; else if (e.sh) { e.sh = 0; e.shT = P.st === 'play' && P.fly > 0 ? .8 : 0; } else if (e.shT > 0) e.shT = P.ground ? 0 : e.shT - DT;      // shT: the hero is a cannonball right now
    if (bossIdle(W, e)) { if (e.dying) { if (e.y < F - 20) { e.vy = Math.min((e.vy || 0) + 500 * DT, 260); e.y = Math.min(F - 20, e.y + e.vy * DT); } if (q) fairPopSt(q, 3); } return; }
    if (!e.go) { e.go = 1; e.st = 0; e.tm = -1.7; emit(W, 'roar', cx, e.y); }      // the first toss of the hat waits until his name card has left the sky
    e.tm += DT; if (e.cd > 0) e.cd -= DT; if (e.st !== 2 && e.st !== 4) e.dir = faceP(e, P);
    const aim = () => { const x0 = b.x + 13, y0 = b.y + 13, dx = cx - x0, dy = e.y + 16 - y0, d = Math.hypot(dx, dy), a = Math.atan2(dx, -dy) * 180 / Math.PI; b.a = toward(b.a, a, 260 * DT); b.ft = d / FPIP.v + .08; q.ang = b.a; };
    const stride = (tx, v) => { const s = clamp(tx - cx, -1, 1); e.vx = toward(e.vx, s * v, 320 * DT); e.x = clamp(e.x + e.vx * DT, l - 11, r + 7); };
    const shell = red => spawn(W, 'fairBomb', px - 24, F - 8, { boss: 1, red, follow: red && nb ? .5 : .9, fl: .85, x0: q.x + 20 + (red ? -14 : 0), y0: q.y + 2, bx: 0, by: 0 });
    const free = e.hat === 1 && e.st >= 6 && e.st < 10; if (free && !b) spawn(W, 'barrel', A.x1 - 91, F - 31, { boss: 1, cap: 1, a: -60, sw: 0, sp: 1, v: FPIP.v, ft: .3, ang: -60, tm: .4 }); else if (b && !free && !mine) { b.dead = 1; b = null; }   // the cannon is an ordinary barrel for as long as Pop is out of it
    const swap = () => { e.st = 0; e.tm = 0; e.hat ^= 1; e.n = 0; };
    if (e.st === 0) {                               // the red hat flies from one head to the other
      e.vx = 0; if (e.tm > FPIP.toss - ph * .1) { e.tm = 0; e.cd = 0; e.st = e.hat ? 6 : 1; fairPopSt(q, e.hat ? 2 : 1); emit(W, e.hat ? 'snort' : 'load', e.hat ? cx : q.x + 20, e.y); }
    } else if (!e.hat && (e.st === 1 || e.st === 2 || e.st >= 6 && e.st < 10)) {                                      // Pop's turn at the cannon
      q.ang = toward(q.ang, clamp((px - q.x - 20) * .35, -75, 40), 120 * DT);
      if (bang && Math.abs(bang.x + 24 - cx) < FPIP.reach) { e.st = 3; e.tm = 0; e.vx = 0; e.vy = 0; for (const o of W.ents) if (o.t === 'fairBomb' && o.st < 3) { o.dead = 1; emit(W, 'puff', o.x + 24, F - 4); } emit(W, 'crumble', cx, F - 30); return; }
      if (lock) { if (e.st !== 2) { e.st = 2; e.tm = 0; e.vx = 0; } e.dir = faceP(e, P); }
      else if (e.st === 2) { e.st = 1; e.tm = 0; }
      if (e.st !== 2) { if (cx < l + 4) e.sd = 1; else if (cx > r - 4) e.sd = -1; if (ph === 1) stride(cx + e.sd * 40, 40); else fairStilts(W, e, P, F, ph, stride, 0); }
      if (!lock && !nb && e.cd <= 0) { if (e.n >= 3) return swap(); e.n++; shell(1); e.two = ph === 2 ? 1 : 0; e.cd = .5; }
      else if (e.two && lock) { e.two = 0; shell(1); }
    } else if (e.st === 3) { e.vy = Math.min(e.vy + 620 * DT, 300); e.y += e.vy * DT; if (e.y > F - 28) { fairTall(e, 20); e.y = F - 20; e.st = 4; e.tm = 0; emit(W, 'thud', cx, F, { big: 1 }); fairPopSt(q, 3); } }
    else if (e.st === 4) { if (e.tm > FPIP.lie - ph * .2) { e.st = 5; e.tm = 0; } }
    else if (e.st === 5 || e.st === 10) {            // back up on the stilts (10: head over heels after a hit)
      const d = e.st === 5 ? .6 : 1; if (e.h !== FPIP.body) fairTall(e, FPIP.body); if (e.tm < DT * 1.5) e.y0 = e.y; const u = Math.min(1, e.tm / d); e.y = lerp(e.y0, top, u) - (e.st === 10 ? Math.sin(u * Math.PI) * 26 : 0); e.x = clamp(e.x, l - 11, r + 7);
      if (u >= 1) { e.y = top; if (e.newPh) { e.newPh = 0; if (e.ph === 2 && P.hp < W.maxHp && !P.pow) spawn(W, 'item', A.x0 + 70, F - 14, { k: 'berry', still: 1 }); } swap(); }
    } else {                                          // Pip's turn on the stilts
      if (b) aim(); if (mine) { stride(cx, 0); if (e.st !== 6 && e.st !== 9) { e.st = 9; e.tm = 0; } if (e.st === 6) e.tm = 0; fairPopSt(q, 3); return; } fairPopSt(q, 2);
      if (e.shT > 0) { e.vx = 0; return; } if (e.n >= 4 + ph && e.st === 6) return swap();
      if (ph === 2 && !nb && e.cd <= 0) { e.cd = 1.1; shell(0); }
      fairStilts(W, e, P, F, ph, stride, 1);
    }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const open = e.st === 4 || e.st === 3, x = P.x + 5, hit = n => { const d = bossDmg(W, e, n, x, P.y + 8); if (d && !e.dying) { for (const o of W.ents) if (o.t === 'fairBomb' || o.t === 'wave') o.dead = 1; e.st = 10; e.tm = 0; e.vx = 0; } return d; };
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) bossDmg(W, e, how === 'shell' ? 1 : .5); else emit(W, 'clank', e.x + 11, e.y + 10); return 1; }
    if (e.shT > 0 && e.hat && e.st >= 6 && e.st < 10) { hit(1); e.shT = 0; P.fly = 0; P.vx = -sgn(P.vx) * 130; P.vy = -210; P.lock = .2; P.inv = Math.max(P.inv, .5); return 1; }
    if (how === 'stomp' || how === 'pound') { if (open) hit(1); else if (e.hitT <= 0) emit(W, 'clank', x, e.y); bounceBoss(W, P, e, 260); return 1; }
    if (how === 'over' && e.st && e.st !== 5 && e.st !== 10 || how === 'dash' && open) { if (hit(open ? 1 : .5)) { P.dashT = 0; P.vx = faceP(e, P) * 170; P.vy = -170; P.lock = .15; } return 1; }
    return 1;                                         // he is all hat: only shells and stilt tips hurt
  },
};
// st 6 striding to you · 7 one stilt lifted over the spot e.tx (.7/.62 s; the spot stops following .3 s before) · 8 stab (.14 s) · 9 stilt stuck (.55/.45 s)
function fairStilts(W, e, P, F, ph, stride, red) {
  const cx = e.x + 11, px = P.x + 5, tell = .78 - ph * .08; if (e.st < 6) { e.st = 6; e.tm = 0; }
  if (e.st === 6) { stride(px, 62 + ph * 10); if (e.tm > .35 && Math.abs(px - cx) < 40 || e.tm > 1.5) { e.st = 7; e.tm = 0; e.tx = px; emit(W, 'snort', cx, e.y); } }
  else if (e.st === 7) { stride(e.tx, 80); if (e.tm < tell - .3) e.tx = clamp(px + (ph === 2 && e.n & 1 ? clamp(P.vx, -124, 124) * .3 : 0), Math.max(cx - 52, arenaOf(W).x0 + 24), cx + 52); if (e.tm > tell) { e.st = 8; e.tm = 0; e.vx = 0; emit(W, red ? 'crush' : 'puff', e.tx, F); } }
  else if (e.st === 8) { if (red && boxHit(P, fairStab(W, e, F, e.tx), 1)) hurt(W, 'stilt', e.tx); if (e.tm > .14) { e.st = 9; e.tm = 0; e.wv = red && ph === 2 ? 1 : 0; } }
  else { if (e.wv && e.tm > .18) { e.wv = 0; for (const d of [-1, 1]) spawn(W, 'wave', e.tx - 6 + d * 16, F - 14, { vx: d * 120, dir: d, tm: 2.9 }); } if (e.tm > .65 - ph * .1) { e.st = 6; e.tm = 0; if (red) e.n++; } }
}

// ============================================================================
// MAESTRO MIRTH (12-8). A ringmaster who would rather lose the fight than the applause: he announces every act, bows after
// every trick, and cannot bear anyone touching his hat. The hat is the only thing that hurts him, it is always out of reach
// of a plain jump, and he holds it down whenever a hand is free (e.hold 1 = safe): bowing, cracking the whip, throwing ONE
// knife. Hit it while both hands are busy: swinging, fanning three knives, calling the light or the audience. Each act brings its own way up.
//   I   TRAPEZE      he swings through the ring dropping clubs · balloons carry you above him
//   II  KNIFE WHEEL  he throws knives from a podium · the turning wheel is your lift and your shield
//   III THE FINALE   drums, whip, spotlight fireworks; the audience throws tomatoes … and beach balls to bounce on
// hp 8: three hits, three, two. Between acts the curtain falls: every hazard is swept away and nothing can hurt for 2 s
// ============================================================================
ARENAS.bossMirth = [`
#............................#
#............................#
#............................#
#............................#
|............................|
|............................|
|............................|
|............................|
|............................|
|............................|
|............................|
|.................B..........|
##############################
##############################
##############################`, { arena: 1, B: ['bossMirth'] }];
const FM = { px: 362, rope: 300, am: .43, om: 1.75, feet: 66, pod: 92, wr: 52, wy: 72, knife: 250 };   // pivot height above the floor, rope, swing angle and speed · feet height of podium and drums · podium distance from the wall · wheel radius and hub height · knife speed
const FM_PAT = 'WASWSA';                           // act III: Whip (hat held), Audience, Spotlight
const fairClear = (W, all) => { for (const o of W.ents) if (!o.dead && EN[o.t].boss && (all || o.t !== 'fairToss' || o.k !== 2)) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, o.y + o.h / 2); } };
const fairAct = (W, e, P, act) => {                // set the stage for an act: balloons up, wheel out, or a bare ring
  const A = arenaOf(W), F = fairFloorY(W), mid = (A.x0 + A.x1) / 2; for (const o of W.ents) if (o.boss && !o.dead && (o.t === 'balloon' || o.t === 'plat')) { o.dead = 1; if (P.ride === o.id) P.ride = 0; emit(W, 'puff', o.x + o.w / 2, o.y + 6); }
  e.act = act; if (act === 1) for (const d of [-158, -70, 70, 158]) spawn(W, 'balloon', mid + d - 9, F - 68, { boss: 1, by: F - 68, fp: d, back: 1.8 });
  if (act === 2) for (let k = 0; k < 4; k++) spawn(W, 'plat', mid - 16, F - FM.wy, { boss: 1, n: 2, w: 32, h: 8, mode: 'circ', bx: mid, by: F - FM.wy, r: FM.wr, sp: -e.side * .95, ph: k * Math.PI / 2, per: 1, gear: 1, dx: 0, dy: 0, k: 0 });
};
const fairSpot = (W, e, act) => { const A = arenaOf(W), F = fairFloorY(W), mid = (A.x0 + A.x1) / 2; if (act === 1) return [mid + Math.sin(e.a) * FM.rope, F - FM.px + Math.cos(e.a) * FM.rope]; return [act === 2 ? (e.side < 0 ? A.x0 + FM.pod : A.x1 - FM.pod) : mid, F - FM.feet]; };   // where his feet belong
// a blow to the hat: up on the trapeze he hangs on to it for a whole pass, on the ground it slips over his eyes
function fairHat(W, e, n, x, y) { const d = bossDmg(W, e, n, x, y); if (d && !e.dying) { e.ah += n; if (!e.newPh && e.hp % 1 === 0) { if (e.act > 1) { fairClear(W, 0); e.st = 11; e.tm = 0; } else e.shy = 2; e.hold = 1; } } return d; }
EN.bossMirth = {
  kind: 'boss', name: 'Maestro Mirth', title: 'Ringmaster of the Midnight Show', w: 26, h: 40, hp: 8, m: 1,
  upd(W, e, P) {
    const A = arenaOf(W), F = fairFloorY(W), mid = (A.x0 + A.x1) / 2, px = P.x + 5, ph = e.ph || 1, hard = e.ah >= (ph < 3 ? 2 : 1) ? 1 : 0;
    const put = (x, y) => { x -= 13; y -= 40; e.vx = (x - e.x) / DT; e.vy = clamp((y - e.y) / DT, -400, 400); e.x = x; e.y = y; };
    bossPen(W, P); if (e.sw === undefined) { e.sw = 0; e.a = FM.am; e.side = -1; e.pass = 0; e.k = 0; e.ah = 0; e.shy = 0; e.hold = 1; e.left = 0; e.dir = -1; const [x, y] = fairSpot(W, e, 1); put(x, y); e.px = e.x; e.py = e.y; e.vx = e.vy = 0; fairAct(W, e, P, 1); }
    if (bossIdle(W, e)) { if (e.dying && e.y < F - 40) { e.vy = Math.min(Math.max(0, e.vy) + 420 * DT, 240); e.y = Math.min(F - 40, e.y + e.vy * DT); } return; }
    if (!e.go) { e.go = 1; e.st = 1; e.tm = -1.9; emit(W, 'roar', e.x + 13, e.y); }
    e.tm += DT; e.hold = e.st === 1 ? (e.shy > 0 || e.tm < 0 ? 1 : 0) : (e.st === 3 || e.st === 4) && e.nk > 1 || e.st === 8 || e.st === 9 ? 0 : 1; const cx = e.x + 13, go = (s, t) => { e.st = s; e.tm = t || 0; };
    if (e.newPh && e.st !== 10) { e.newPh = 0; e.ah = 0; e.shy = 0; e.hold = 1; e.k = 0; fairClear(W, 1); e.x0 = e.x + 13; e.y0 = e.y + 40; e.side = px < mid ? 1 : -1; go(10); emit(W, 'roar', cx, e.y); fairAct(W, e, P, 0); }
    if (e.st === 10 || e.st === 12) {               // 10 curtain between two acts · 12 leap to the other podium
      const d = e.st === 10 ? 1.9 : .95, u = clamp((e.tm - (e.st === 10 ? .5 : .1)) / (e.st === 10 ? 1 : .8), 0, 1), s = u * u * (3 - 2 * u), [x, y] = fairSpot(W, e, ph); put(lerp(e.x0, x, s), lerp(e.y0, y, s) - Math.sin(u * Math.PI) * 60);
      if (e.st === 10 && e.act !== ph && e.tm > 1.2) { fairAct(W, e, P, ph); if (P.hp < W.maxHp && !P.pow) spawn(W, 'item', (px < mid ? A.x0 + 40 : A.x1 - 40) - 7, F - 14, { k: 'berry', still: 1 }); }
      if (e.tm > d) go(ph === 2 ? 2 : 5, ph === 2 ? .2 : 0); return;
    }
    if (e.st === 11) { e.vx = e.vy = 0; if (e.tm > 1) { if (ph === 2) { e.side *= -1; e.x0 = cx; e.y0 = e.y + 40; for (const o of W.ents) if (o.t === 'plat' && o.boss) { const a = W.t * o.sp + o.ph; o.sp = -e.side * 1.1; o.ph = a - W.t * o.sp; } go(12); emit(W, 'hop', cx, e.y + 40); } else go(5, .2); } return; }   // hat over his eyes
    e.dir = faceP(e, P);
    if (e.st === 1) {                               // ACT I: the trapeze
      const s0 = e.sw; if (e.tm > 0) e.sw += (FM.om + hard * .2) * DT * Math.min(1, e.tm * 2); e.a = Math.cos(e.sw) * FM.am; const [x, y] = fairSpot(W, e, 1), d = Math.sin(e.sw) > 0 ? -1 : 1; put(x, y); if (e.tm > 0) e.dir = d;
      const w = e.sw % Math.PI; e.arm = w > Math.PI - .75 && e.pass % 3 !== 2 || e.left > 0 ? 1 : 0;      // arm raised: clubs on the next pass. Every third pass he only waves
      if (Math.floor(s0 / Math.PI) !== Math.floor(e.sw / Math.PI)) { e.pass++; if (e.shy > 0) e.shy--; e.left = e.nn = e.pass % 3 === 0 ? 0 : e.pass % 3 === 2 ? 3 : 2; e.tx = e.nn > 2 ? clamp(px, A.x0 + 84, A.x1 - 84) : px; emit(W, 'screech', cx, e.y); }
      if (e.left > 0 && w > .8) { const t = clamp(e.tx + d * ((e.nn - e.left) - (e.nn > 2 ? 1 : e.pass & 1)) * 58, A.x0 + 26, A.x1 - 26); if ((x - clamp(t, mid - 112, mid + 112)) * d >= 0) { e.left--; spawn(W, 'fairClub', x - 5, y - 6, { boss: 1, tx: t - 5, gy: F, vx: 0, dir: d }); emit(W, 'spit', x, y); } }
    } else if (e.st === 2) { put(...fairSpot(W, e, 2)); if (e.tm > .95 - hard * .15) { go(3); e.nk = e.k & 1 ? 3 : 1; emit(W, 'snort', cx, e.y); } }          // ACT II: bows, then takes aim
    else if (e.st === 3) {                          // the dotted line follows you and locks .5 s before he throws
      const hx = cx + e.dir * 12, hy = e.y + 20; if (e.tm < .5 || e.ang === undefined) { e.ang = Math.atan2(P.y + 8 - hy, clamp(px + clamp(P.vx, -130, 130) * .45, A.x0 + 20, A.x1 - 20) - hx); e.lk = 0; } else if (!e.lk) { e.lk = 1; emit(W, 'tick', cx, e.y); }
      if (e.tm > 1) { for (let i = 0; i < e.nk; i++) { const a = e.ang + (i - (e.nk - 1) / 2) * .27; spawn(W, 'fairKnife', hx - 5, hy - 5, { boss: 1, vx: Math.cos(a) * FM.knife, vy: Math.sin(a) * FM.knife, a }); } emit(W, 'spit', hx, hy); e.k++; go(4); }
    } else if (e.st === 4) { if (e.tm > .45) go(2); }
    else if (e.st === 5) { put(...fairSpot(W, e, 3)); if (e.tm > .75 - hard * .15) { const c = FM_PAT[e.k++ % FM_PAT.length]; go(c === 'W' ? 6 : c === 'S' ? 8 : 9); emit(W, c === 'W' ? 'snort' : 'load', cx, e.y); } }                                       // ACT III: the finale
    else if (e.st === 6) { if (e.tm > .7) { go(7); emit(W, 'crush', mid, F); for (const d of [-1, 1]) spawn(W, 'wave', mid - 6 + d * 34, F - 14, { vx: d * (118 + hard * 14), dir: d }); } }
    else if (e.st === 7) { if (e.tm > 1.3) go(5); }
    else if (e.st === 8) { if (e.tm - DT < .3 && e.tm >= .3) spawn(W, 'fairBeam', px - 16, A.y0, { boss: 1, h: F - A.y0 }); if (e.tm > 1.9) go(5); }
    else if (e.st === 9) {                          // the audience: tomatoes around you, one beach ball next to the drums
      if (e.tm - DT < .3 && e.tm >= .3) { const s = px < mid ? -1 : 1, n = 3 + hard; for (let i = 0; i < n; i++) { const x = clamp(px + ((i & 1 ? 1 : -1) * Math.ceil(i / 2)) * 58, A.x0 + 28, A.x1 - 28); spawn(W, 'fairToss', x - 8, F - 16, { boss: 1, k: 0, warn: .95 + i * .12, i }); } let q = 0; for (const o of W.ents) if (o.t === 'fairToss' && o.k === 2 && !o.dead) q++; if (q < 2) spawn(W, 'fairToss', mid + s * 74 - 11, F - 20, { boss: 1, k: 2, w: 22, h: 20, warn: .95, i: 9 }); }
      if (e.tm > 2) go(5);
    }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const calm = e.st >= 10 || e.tm < 0 && e.st === 1, x = P.x + 5, high = P.y + 8 < e.y + 14, free = !calm && (!e.hold || how === 'over'), hit = n => fairHat(W, e, n, x, e.y);
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (high && free) hit(.5); else emit(W, 'clank', e.x + 13, e.y + 14); return 1; }      // from the side only the hat counts
    if (how === 'stomp' || how === 'pound') { if (free) hit(1); else if (e.hitT <= 0) emit(W, 'clank', x, e.y); bounceBoss(W, P, e, 300); return 1; }
    if ((how === 'over' || how === 'dash' && high) && free) { if (hit(how === 'over' && !high ? .5 : 1)) { P.dashT = 0; P.vx = faceP(e, P) * 170; P.vy = -190; P.lock = .15; P.dashN = dashMax(W); } return 1; }
    if (calm || e.hitT > .3) return 1; if (e.st === 1 && P.y > e.y + 20) { if (P.vy < 0 && !P.ground) { P.vy = 30; P.cut = 0; P.jumping = 0; if (P.dashT > 0) P.dashT = 0; emit(W, 'bonk', x, P.y); } return 1; }          // his boots only bump: the way up to the balloons is not a trap
    if (P.vy < 0 && P.y + 15 < e.y + 19) return 1; if (boxHit(P, e, 6)) hurt(W, 'boss', e.x + 13); return 1;                    // and nobody is hurt on the way up past his hat
  },
  shot(W, e, s, P) { if (s.y + 4 < e.y + 15 && !e.hold && e.st < 10) fairHat(W, e, .5, s.x, s.y); else emit(W, 'clank', s.x, s.y); emit(W, 'puff', s.x + 4, s.y + 4, { k: s.k }); return 1; },
};
// juggling club: st 0 tossed over its spot (.4 s) · 1 falls · 2 broken (harmless)
EN.fairClub = {
  kind: 'haz', w: 10, h: 18, m: 2, boss: 1,
  upd(W, e) { e.tm += DT; if (e.st === 0) { const u = Math.min(1, e.tm / .4); if (e.x0 === undefined) { e.x0 = e.x; e.y0 = e.y; } e.x = lerp(e.x0, e.tx, u); e.y = e.y0 - Math.sin(u * Math.PI) * 14; if (u >= 1) { e.st = 1; e.vy = 40; } } else if (e.st === 1) { e.vy = Math.min(e.vy + 480 * DT, 215); e.y += e.vy * DT; if (e.y > e.gy - 16) { e.y = e.gy - 14; e.st = 2; e.tm = 0; emit(W, 'clank', e.x + 5, e.gy - 4); } } else if (e.tm > .4) e.dead = 1; },
  hit(W, e) { if (e.st === 1) hurt(W, 'club', e.x + 5); },
};
// throwing knife: flies straight along e.a, sticks (st 1, harmless) in floor, walls and the paddles of the wheel
EN.fairKnife = {
  kind: 'haz', w: 10, h: 10, m: 99, boss: 1,
  upd(W, e, P) {
    e.tm += DT; if (e.st) { if (e.own) { const o = W.ents.find(q => q.id === e.own); if (o) { e.x = o.x + e.ox; e.y = o.y + e.oy; } else e.dead = 1; } if (e.tm > 1.2) e.dead = 1; return; } e.x += e.vx * DT; e.y += e.vy * DT; const x = e.x + 5, y = e.y + 5;
    if (!freeAt(W, x - 1, y - 1, 2, 2)) { e.st = 1; e.tm = 0; emit(W, 'clank', x, y); return; }
    for (const o of W.ents) if (o.t === 'plat' && o.boss && x > o.x - 2 && x < o.x + o.w + 2 && y > o.y - 3 && y < o.y + o.h + 3) { e.st = 1; e.tm = 0; e.own = o.id; e.ox = e.x - o.x; e.oy = e.y - o.y; emit(W, 'clank', x, y); return; }
    hz(W, x, y, 4.5, P, 'knife'); if (e.tm > 4) e.dead = 1;
  },
};
// spotlight: st 0 follows you (.8 s) · 1 locked (.5 s) · 2 fireworks up the whole column (.28 s) · 3 smoke
EN.fairBeam = {
  kind: 'haz', w: 32, h: 192, m: 3, boss: 1,
  upd(W, e, P) { const A = arenaOf(W); e.tm += DT; if (e.st === 0) { e.x += clamp(clamp(P.x - 11, A.x0 + 20, A.x1 - 52) - e.x, -240 * DT, 240 * DT); if (e.tm > .8) { e.st = 1; e.tm = 0; emit(W, 'tick', e.x + 16, e.y + e.h); } } else if (e.st === 1) { if (e.tm > .5) { e.st = 2; e.tm = 0; emit(W, 'laser', e.x + 16, e.y + e.h, { st: 2, bolt: 1 }); emit(W, 'thud', e.x + 16, e.y + e.h, { big: 1 }); } } else if (e.st === 2) { if (e.tm > .28) { e.st = 3; e.tm = 0; } } else if (e.tm > .4) e.dead = 1; },
  hit(W, e) { if (e.st === 2) hurt(W, 'firework', e.x + 16); },
};
// gifts from the audience. k 0 tomato · 2 beach ball.  st 0 on its way (mark on the floor, e.warn s) · 1 landed: a tomato hurts for .12 s and is a stain afterwards, a ball stays 7 s and throws you up
EN.fairToss = {
  kind: 'haz', w: 16, h: 16, m: 0, boss: 1,
  upd(W, e) { if (!e.tm) emit(W, 'squeak', e.x + 8, e.y); e.tm += DT; if (e.sq > 0) e.sq -= DT; if (e.st === 0) { if (e.tm > e.warn) { e.st = 1; e.tm = 0; emit(W, e.k ? 'hop' : 'splash', e.x + e.w / 2, e.y + e.h, { v: 90, tomato: 1 }); } } else if (e.tm > (e.k ? 7 : .7)) { e.dead = 1; if (e.k) emit(W, 'pop', e.x + 11, e.y + 10, { c: 1 }); } },
  hit(W, e, P) {
    if (e.st !== 1) return; if (!e.k) { if (e.tm < .12) hurt(W, 'tomato', e.x + 8); return; }
    if (e.sq > .2 || P.vy < 20 || P.ground || P.py + 15 > e.y + 12) return; const hi = P.pin & IN.J || P.pound === 2; e.sq = .35; P.vy = -(hi ? 425 : 365); P.dashT = 0; P.pound = 0; P.dashN = dashMax(W); P.jets = 1; P.jumping = 0; P.cut = 0; P.ride = 0; P.lastWall = 0; W.comboT = Math.max(W.comboT, .9); emit(W, 'spring', e.x + 11, e.y, { hi, n: W.combo });
  },
};
