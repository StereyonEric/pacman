// ============================================================================
// sim/land09.js : world 9, SUNKEN SANDS (theme dune)
//   foes     scarab (pushes) · burrower (hunts below) · djinn (blows) · wrapling (snares)
//   captain  capKhepra, the Sunroller · guardian bossSekhara, the Dune Wyrm
// Cheat sheet for level authors and artists: docs/land_dune.md
// ============================================================================
const duneById = (W, id) => { for (const o of W.ents) if (o.id === id) return o.dead ? null : o; return null; };
const duneLedge = (W, e, d) => { const c = Math.floor((d > 0 ? e.x + e.w + 1 : e.x - 1) / T), r = Math.floor((e.y + e.h + 2) / T); return e.gr && !e.slope && !sol(W, c, r) && !oneway(W, c, r) && !isSlope(tAt(W, c, r)) && !isSlope(tAt(W, c, r - 1)); };
const duneHill = (W, e) => { if (!e.slope) return 0; const c = Math.floor((e.x + e.w / 2) / T), r = Math.floor((e.y + e.h - 2) / T); for (const k of [0, 1, -1]) { const t = tAt(W, c, r + k); if (isSlope(t)) return t === SLR ? -1 : 1; } return 0; };   // downhill direction
const duneOver = (P, e, d) => P.grav < 0 ? P.vy < e.vy + 20 && P.py >= e.py + e.h - d && !P.ground : P.vy > e.vy - 20 && P.py + 15 <= e.py + d && !P.ground;   // is the hero coming down on it?

// ---------------------------------------------------------------- SCARAB  pushes a sun-ball in front of itself: a shield from the front, a bowling ball once nobody holds it
// st 0 pushing · 1 climbing over the ball to turn (.7 s, exposed on top) · 2 ball gone: a startled hop, then it scurries about
EN.scarab = {
  kind: 'foe', dyn: 1, w: 16, h: 13, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200,
  make(e, L, c, r, add) { if (e.d) e.dir = e.d; if (e.edge === undefined) e.edge = 1; if (e.ball === 0) { e.st = 2; e.tm = 1; return; } const b = add('duneball', c, r, { dir: e.dir }); b.own = e.id; b.x = b.px = e.x + 8 + e.dir * 17 - 8; e.bid = b.id; },
  init(W, e) { const b = e.bid && duneById(W, e.bid); if (b && !freeAt(W, b.x, b.y, 16, 15)) { const q = { ...b, dir: -b.dir }; e.dir = q.dir; q.x = q.px = e.x + 8 + e.dir * 17 - 8; W.ents[W.ents.indexOf(b)] = q; } },
  upd(W, e, P) {
    const b = e.bid ? duneById(W, e.bid) : null, sp = e.sp || 26;
    if (e.bid && (!b || b.st)) { e.bid = 0; e.st = 2; e.tm = 0; e.vy = -130; e.gr = 0; }
    if (e.st === 2) { e.tm += DT; if (e.tm > .7) walk(W, e, e.run || 56, 1); else fallE(W, e); return; }
    if (!b.aw) return;
    if (e.st === 1) {                                // up and over, tugging the ball back from the edge or wall so that there is room behind it
      e.tm += DT; if (e.tm < .7) { moveX(W, b, -e.dir * 27 * DT); fallE(W, b, -e.dir * 27 * DT); if (b.dead) return; } const k = Math.min(1, e.tm / .7), a = k * Math.PI, top = b.y - 6.5, foot = b.y + 16 - 6.5; e.x = b.x + 8 - e.dir * Math.cos(a) * 17 - 8; e.y = lerp(foot, top, Math.sin(a)) - 6.5; e.vy = 0;
      if (k >= 1) { e.st = 0; e.dir *= -1; b.dir = e.dir; e.gr = 0; if (!freeAt(W, e.x + 1, e.y, 14, 12)) { e.dir *= -1; b.dir = e.dir; e.x = b.x + 8 - e.dir * 17 - 8; } } return;
    }
    if (e.edge && duneLedge(W, b, e.dir)) { e.st = 1; e.tm = 0; return; }
    const v = sp * (duneHill(W, b) === -e.dir ? .7 : 1) * DT * e.dir, bx = moveX(W, b, v); fallE(W, b, v); if (b.dead) return;
    const tx = b.x + 8 - e.dir * 17 - 8, dx = clamp(tx - e.x, -sp * 3 * DT, sp * 3 * DT); moveX(W, e, dx); fallE(W, e, dx);
    if (bx) { e.st = 1; e.tm = 0; } else if (Math.abs(tx - e.x) > 12 || Math.abs(b.y + 16 - e.y - 13) > 22 || !b.gr && b.vy > 120) duneLoose(W, b, e.dir * 50);     // over the edge it goes
  },
};
// The sun-ball. st 0 pushed · 1 loose: rocks for .4 s (harmless), then rolls until it bursts. From above you bounce, a dash bats it away
function duneLoose(W, b, vx) { if (b.st) return; b.st = 1; b.tm = 0; b.own = 0; b.vx = vx; b.dir = sgn(vx) || b.dir; b.n = 0; emit(W, 'rumble', b.x + 8, b.y + 16); }
function dunePop(W, b) { b.dead = 1; emit(W, 'shatter', b.x + 8, b.y + 8, { w: 16, h: 16, rock: 1 }); for (let k = 0; k < 3; k++) spawn(W, 'spark', b.x + 4, b.y, { vx: (k - 1) * 46, vy: -150 - (k & 1) * 40 }); }
EN.duneball = {
  kind: 'haz', w: 16, h: 16, m: 2,
  upd(W, e, P) {
    if (e.gt > 0) e.gt -= DT; if (!e.st) { if (!duneById(W, e.own)) duneLoose(W, e, e.dir * 50); return; }
    e.tm += DT; const hl = duneHill(W, e), slow = e.tm < .4 && !e.hot; if (hl) e.vx += hl * 420 * DT; else if (!slow) e.vx = toward(e.vx, (sgn(e.vx) || e.dir) * 185, 460 * DT); e.vx = clamp(e.vx, -260, 260); if (e.vx) e.dir = sgn(e.vx);
    const hd = sgn(e.vx), bx = moveX(W, e, e.vx * DT); fallE(W, e, e.vx * DT); if (e.dead) return;
    if (e.skip && tAt(W, Math.floor((e.x + 8) / T), Math.floor((e.y + 16.5) / T)) === QSAND && Math.abs(e.vx) > 90) { const r = Math.floor((e.y + 16.5) / T); if (e.y + 16 > r * T - 1 && e.vy >= 0) { e.y = r * T - 16; e.vy = 0; e.gr = 1; } }          // a captain's ball skims over the sand
    if (liqAt(W, e.x + 8, e.y + 12)) { e.dead = 1; emit(W, 'splash', e.x + 8, e.y + 12, { sand: 1, v: 160 }); return; }          // quenched or swallowed
    if (bx) {
      const c = Math.floor((hd > 0 ? e.x + 17 : e.x - 1) / T); let any = 0; for (let r = Math.floor(e.y / T); r <= Math.floor((e.y + 15) / T); r++) if (bonk(W, c, r, 'shell')) any = 1;
      emit(W, 'thud', hd > 0 ? e.x + 16 : e.x, e.y + 8, { big: 1 }); if (!any) { if (++e.n > 1) return dunePop(W, e); e.vx = -hd * 120; e.dir = -hd; }          // it smashes through brick and cracked walls
    }
    if (!slow) for (const o of W.ents) if (o !== e && o.aw && !o.dead && boxHit(e, o)) {
      const k = EN[o.t]; if (k.kind === 'foe' && !k.big) killFoe(W, o, 'shell'); else if (k.kind === 'boss' && k.contact && (e.bat || !e.boss)) { k.contact(W, o, 'shell', P); return dunePop(W, e); }
      else if (o.t === 'duneball' && !o.st) { duneLoose(W, o, e.dir * 200); o.hot = 1; e.vx = -e.dir * 90; emit(W, 'clank', o.x + 8, o.y + 8); }
    }
    if (e.tm > 7 || Math.abs(e.x - P.x) > 32 * T) { e.dead = 1; emit(W, 'puff', e.x + 8, e.y + 8); }
  },
  hit(W, e, P) {
    if (P.over > 0) return dunePop(W, e);
    if (P.dashT > 0 && P.dx || P.roll > 0) { if (e.gt > 0) return; const d = P.roll > 0 ? P.face : sgn(P.dx); e.st = 0; duneLoose(W, e, d * 255); e.hot = 1; e.bat = 1; e.gt = .4; emit(W, 'kick', e.x + 8, e.y + 8); addCombo(W, 'kick', e.x + 8, e.y, 50, 3); return; }
    if (duneOver(P, e, 9)) { if (P.pound === 2) { dunePop(W, e); bounceOff(W, P, e.y); } else { bounceOff(W, P, e.y); e.gt = .2; emit(W, 'thud', e.x + 8, e.y); } return; }
    if (e.gt > 0 || e.st && (e.tm < .4 && !e.hot || (e.x + 3 - P.x) * e.vx > 0)) return;         // still rocking, or rolling away from you
    if (boxHit(P, e, 3)) hurt(W, 'sunball', e.x + 8);
  },
  shot(W, e, s) { emit(W, 'clank', s.x + 4, s.y + 4); return 1; },
};

// ---------------------------------------------------------------- BURROWER  a travelling mound: never stand still on sand while it is about
// st 0 lurking · 1 hunting · 2 trembling under you (.55 s) · 3 leaping · 4 stranded on its back · 5 digging in (.45 s)
// It swims through plain ground (#), slopes and quicksand, never through stone X, brick, ice or ledges: those are safe places
function duneSand(W, x, y) {                       // top of the sand at x, near height y; NaN where it cannot dig
  const c = Math.floor(x / T); for (let r = Math.floor((y - 12) / T); r <= Math.floor((y + 12) / T); r++) { const t = tAt(W, c, r); if (isSlope(t)) return slopeY(t, c, r, x); if ((t === SOLID || t === QSAND) && Math.abs(r * T - y) <= 12) { const a = tAt(W, c, r - 1); if (!sol(W, c, r - 1) && a !== QSAND && !(TF[a] & F_HURT)) return r * T; } }
  return NaN;
}
const duneSink = (e, h) => { e.y += e.h - h; e.h = h; };
EN.burrower = {
  kind: 'foe', dyn: 1, w: 16, h: 14, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 250, make(e) { e.gy = e.y + e.h; e.hx = e.x; e.tm = -(e.ph || 0); duneSink(e, 6); },
  upd(W, e, P) {
    e.tm += DT; if (e.st < 3) for (const o of W.ents) if ((o.t === 'shot' || o.t === 'bub') && !o.dead && Math.abs(o.x + o.w / 2 - e.x - 8) < 13 && o.y + o.h > e.gy - 24 && o.y < e.gy) { o.dead = 1; EN.burrower.shot(W, e); return; }
    const cx = e.x + 8, rg = (e.rg || 8) * T, px = P.x + 5, on = P.st === 'play', near = on && Math.abs(px - cx) < rg && Math.abs(P.y + 15 - e.gy) < 5 * T;
    const swim = (tx, sp) => { const dx = clamp(tx - cx, -sp * DT, sp * DT); if (!dx) return 1; const s = sgn(dx), a = duneSand(W, cx + dx + s * 7, e.gy), g = duneSand(W, cx + dx, e.gy); if (!(a >= 0) || !(g >= 0)) return 0; e.x += dx; e.gy = g; e.y = g - e.h; e.dir = s; return 1; };
    if (e.st === 0) { if (near && e.tm > .5) { e.st = 1; e.tm = 0; emit(W, 'rumble', cx, e.gy); } else if (Math.abs(e.x - e.hx) > 2) swim(e.hx + 8, 40); }
    else if (e.st === 1) {
      const tx = px + clamp(P.vx * .12, -14, 14), ok = swim(tx, e.sp || 84); e.bl = ok ? 0 : (e.bl || 0) + DT; if (Math.floor(e.tm / .32) !== Math.floor((e.tm - DT) / .32)) emit(W, 'crackle', cx, e.gy);
      if (Math.abs(px - e.x - 8) < 11 && P.y + 15 > e.gy - 72 && P.y < e.gy + 24 && e.tm > .3) { e.st = 2; e.tm = 0; emit(W, 'rumble', cx, e.gy); }
      else if (Math.abs(px - cx) > rg + 3 * T || e.bl > 1 || !on) { e.st = 0; e.tm = -.4; e.bl = 0; }
    } else if (e.st === 2) { if (e.tm > (e.tell || .55)) { e.st = 3; e.tm = 0; duneSink(e, 16); e.vy = -(e.pw || 270); emit(W, 'splash', cx, e.gy, { sand: 1, v: 260 }); } }
    else if (e.st <= 4) {
      e.vy += 700 * DT; const d = e.vy * DT; if (d < 0) { if (moveY(W, e, d) < 0) e.vy = 0; } else e.y += d; const lo = e.gy - 16;
      if (e.y >= lo && e.vy >= 0) { e.y = lo; e.vy = 0; if (e.st === 3) { e.st = 4; e.tm = 0; emit(W, 'thud', cx, e.gy); } else if (e.tm > (e.lie || 1.4)) { e.st = 5; e.tm = 0; } }
    } else { duneSink(e, 16 - 10 * Math.min(1, e.tm / .45)); if (e.tm > .45) { duneSink(e, 6); e.st = 0; e.tm = -(e.wait || .7); emit(W, 'splash', cx, e.gy, { sand: 1, v: 90 }); } }
  },
  contact(W, e, how) { if (how === 'over') return 0; if (e.st < 3) return 1; return how === 'touch' && e.st > 3; },   // the mound itself is harmless, and so is a stranded one
  shot(W, e) { if (e.st > 2) return 0; e.st = 4; e.tm = 0; duneSink(e, 16); e.vy = -170; emit(W, 'splash', e.x + 8, e.gy, { sand: 1, v: 200 }); return 1; },                // any shot flushes it out
};

// ---------------------------------------------------------------- DJINN  a lamp whose spirit leans out and blows. No harm in itself: it is the edge behind you that hurts
// st 0 asleep in the lamp · 1 breathing in (.65 s) · 2 blowing (e.len = reach in px right now). d 1|-1 fixed side, 'U' = a column straight up, none = faces you
EN.djinn = {
  kind: 'foe', dyn: 1, w: 18, h: 12, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 250, make(e) { e.per = e.per || 3.6; e.on = e.on || 1.5; e.ph = e.ph || 0; e.rg = e.rg || 7; e.pw = e.pw || 96; e.up = e.d === 'U' ? 1 : 0; if (e.d && !e.up) e.dir = e.d; e.len = 0; e.wake = 32 * T; },
  upd(W, e, P) {
    fallE(W, e); const t = (foeT(W, e) + e.ph) % e.per, cx = e.x + 9; let st = t < e.on ? 2 : t > e.per - .65 ? 1 : 0; if (st === 2 && !e.st) st = 0;     // never a gust without the breath before it
    if (st !== e.st) { e.st = st; e.tm = 0; if (st === 1) { if (!e.d) e.dir = faceP(e, P); emit(W, 'snort', cx, e.y); } else if (st === 2) emit(W, 'gust', cx, e.y, { dir: e.up ? 0 : e.dir }); } else e.tm += DT;
    if (st !== 2) { e.len = 0; return; }
    let n = 0; const c = Math.floor(cx / T), r = Math.floor((e.y - 4) / T), d = e.dir; if (e.up) while (n < e.rg && !sol(W, c, r - n)) n++; else while (n < e.rg && !sol(W, c + d * (n + 1), r)) n++; e.len = n * T + 6;
    const k = Math.min(1, e.tm * 4, (e.on - t) * 5), z = e.up ? { x: cx - 18, y: e.y - e.len, w: 36, h: e.len + 4 } : { x: d > 0 ? cx : cx - e.len, y: e.y - 42, w: e.len, h: 54 };
    if (P.st === 'play' && W.state === 'play' && P.over <= 0 && P.dashT <= 0 && !P.hook && !P.rail && boxHit(P, z)) { if (e.up) { if (P.vy > -195 && P.pound !== 2) P.vy -= (PH.gDn + 760) * k * DT; } else { const f = e.pw * k * (W.ch.anchor ? .45 : 1); if (P.wx * d < f) P.wx = d * f; } }
    for (const o of W.ents) if ((o.t === 'duneball' && o.st || o.t === 'dunewrap' && !o.st || o.t === 'bub') && boxHit(o, z)) { if (e.up) o.vy -= 500 * k * DT; else o.vx += d * 420 * k * DT; }
  },
  contact(W, e, how) { return how === 'touch'; },   // the lamp is only brass: walk past it, or jump on the lid
};

// ---------------------------------------------------------------- WRAPLING  throws its own bandage: the wrap slows you for 1.5 s, a dash tears it. After e.n throws there is nothing left to throw
// st 0 pottering about · 1 twirling (.55 s) · 2 thrown (.35 s) · 3 bare: looks down at itself (.6 s), then flees and cowers
EN.wrapling = {
  kind: 'foe', dyn: 1, w: 13, h: 15, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200, make(e) { if (e.d) e.dir = e.d; if (e.n === undefined) e.n = 3; e.left = e.n || 1e6; e.tm = e.ph || 0; },
  upd(W, e, P) {
    e.tm += DT; const dx = P.x + 5 - e.x - 6.5, ad = Math.abs(dx);
    if (e.st === 0) { walk(W, e, e.sp || 22, 1); if (e.tm > (e.wait || 1.5) && e.gr && ad < (e.rg || 8) * T && ad > 26 && Math.abs(P.y - e.y) < 4 * T && P.st === 'play') { e.st = 1; e.tm = 0; e.dir = sgn(dx) || 1; emit(W, 'snort', e.x + 6, e.y); } }
    else if (e.st === 1) { fallE(W, e); if (e.tm < .35 && dx) e.dir = sgn(dx); if (e.tm > .55) { e.st = 2; e.tm = 0; e.left--; const v = e.v || 165, tt = clamp(ad / v, .25, .9), vy = clamp((P.y + 4 - e.y - 3) / tt - 130 * tt, -210, 90); spawn(W, 'dunewrap', e.x + 1 + e.dir * 8, e.y + 1, { vx: e.dir * v, vy, dir: e.dir }); emit(W, 'spit', e.x + 6, e.y + 4); } }
    else if (e.st === 2) { fallE(W, e); if (e.tm > .35) { e.st = e.left > 0 ? 0 : 3; e.tm = 0; } }
    else { const d = -sgn(dx) || 1; if (e.tm > .6 && ad < 7 * T && e.gr) { e.dir = d; if (!duneLedge(W, e, d)) moveX(W, e, d * 64 * DT); } fallE(W, e, d * DT); }
  },
  contact(W, e, how) { return how === 'touch' && e.st === 3; },
};
// The wrap. st 0 flying · 1 round the hero (e.tm of 1.5 s): slower legs and a lower jump. Dash, roll, hook, rail or star power tear it
EN.dunewrap = {
  kind: 'haz', w: 12, h: 8, m: 1,
  upd(W, e, P) {
    e.tm += DT;
    if (!e.st) { e.vy += 260 * DT; e.x += e.vx * DT; e.y += e.vy * DT; if (!freeAt(W, e.x + 3, e.y + 2, 6, 4) || e.tm > 1.8) { e.dead = 1; emit(W, 'puff', e.x + 6, e.y + 4, { wrap: 1 }); } return; }
    e.x = P.x - 1; e.y = P.y + 4; const torn = P.dashT > 0 || P.roll > 0 || P.over > 0 || P.hook || P.rail; if (torn || e.tm > 1.5 || P.st !== 'play' || P.inv > 1.45) { e.dead = 1; emit(W, 'puff', e.x + 6, e.y + 4, { wrap: 1, torn: torn ? 1 : 0 }); if (torn) W.comboT = Math.max(W.comboT, .5); return; }
    const m = P.ground ? 52 : 86; if (Math.abs(P.vx) > m) P.vx = toward(P.vx, sgn(P.vx) * m, 1500 * DT); if (P.jumping && P.vy * P.grav < -268) P.vy = -268 * P.grav;
  },
  hit(W, e, P) { if (e.st || P.inv > 0) return; if (P.dashT > 0 || P.roll > 0 || P.over > 0) { e.dead = 1; emit(W, 'puff', e.x + 6, e.y + 4, { wrap: 1, torn: 1 }); return; } for (const o of W.ents) if (o.t === 'dunewrap' && o.st) o.dead = 1; e.st = 1; e.tm = 0; e.vx = e.vy = 0; emit(W, 'snare', P.x + 5, P.y + 8); },
  shot(W, e) { if (e.st) return 0; e.dead = 1; emit(W, 'puff', e.x + 6, e.y + 4, { wrap: 1 }); return 1; },
};

// ============================================================================
// CAPTAIN · KHEPRA, THE SUNROLLER : a beetle queen far too proud to look down
// She stands on a blazing disc that rolls along floor, wall, ceiling and wall again. While her crown burns nobody
// touches her head. In phase 1 the wind of her own ride blows it out on the floor; later only the spray of the sand
// pool does. It takes her a while to get it burning again (e.ba s), also when she already stands still and poses: land
// on her while her head is bare and she is tipped off: she lies on her back while the disc rolls on without her. What does not burn does not hurt.
//   st 0 posing 1.05-.85 s · 1 spinning up .85/.8/.75 s · 2 riding · 3 skidding .5 s, then back the other way
//      4 drumming .75 s, then 2-3 sun-balls (bat one back into the disc and she falls, crown or not)
//      5 on her back = open 3.1/2.9/2.7 s (+.9 when a ball did it) · 6 wings out .35 s, flies back to her disc (nobody can touch her)
// Rides: C across the floor · L floor first, then all the way round · U wall and ceiling first · F feint, turns after the pool · B balls
// ============================================================================
ARENAS.capKhepra = [`
##############################
#............................#
#............................#
#............................#
|............................|
|............................|
|............................|
|............................|
|.......===........===.......|
|............................|
|............................|
|......................K.....|
###########~~~~~~~~###########
###########~~~~~~~~###########
##############################`, { arena: 1, K: ['capKhepra'] }];
const KH_PAT = ['', 'CLBU', 'LFBUC', 'FUBL'], KH_R = 15, KH_V = [0, 150, 164, 180], KH_BARE = [0, 1.4, 2, 1.8], KH = { x: 0, y: 0, nx: 0, ny: -1, s: 0, pool: 0, w: 0, len: 0 };   // KH = scratch result of khAt
// the disc's place after u px of its track: 0 floor to the right, 1 right wall up, 2 ceiling to the left, 3 left wall down; n = where its rider stands
function khAt(W, u) {
  const A = arenaOf(W), l = A.x0 + 16 + KH_R, r = A.x1 - 16 - KH_R, t = A.y0 + 16 + KH_R, b = A.y1 - 48 - KH_R, w = r - l, h = b - t, L = 2 * (w + h); let q = (u % L + L) % L, s = 0, n = w;
  if (q >= w) { q -= w; s = 1; n = h; if (q >= h) { q -= h; s = 2; n = w; if (q >= w) { q -= w; s = 3; n = h; } } }
  KH.x = s === 0 ? l + q : s === 1 ? r : s === 2 ? r - q : l; KH.y = s === 0 ? b : s === 1 ? b - q : s === 2 ? t : t + q; KH.s = s; KH.w = w; KH.len = L;
  const a = (s + (q < 26 ? -.5 * (1 - q / 26) : q > n - 26 ? .5 * (1 - (n - q) / 26) : 0)) * Math.PI / 2; KH.nx = -Math.sin(a); KH.ny = -Math.cos(a);
  const p = s ? 0 : clamp(Math.min(KH.x - A.x0 - 11 * T, A.x0 + 19 * T - KH.x) / 18 + .5, 0, 1); KH.pool = p > .4 ? 1 : 0; KH.y += p * 8; return KH;
}
const khSeat = (W, e) => { const k = khAt(W, e.u); e.x = k.x + k.nx * (KH_R + 10) - 11; e.y = k.y + k.ny * (KH_R + 10) - 11; };
// tipped off by a stomp the disc rolls on without her; a batted ball (far) knocks it back up its own wall, out of your way, and she lies longer
function khTip(W, e, x, far) {
  const A = arenaOf(W), side = khAt(W, e.u).x > (A.x0 + A.x1) / 2 ? 1 : -1, flat = KH.s === 0; e.lie = 3.3 - (e.ph || 1) * .2 + (far ? .9 : 0); if (far && flat && !KH.pool) e.d = side; else if (e.go <= 8) e.d = -side;
  e.vx = -(far && flat ? side : e.go > 8 ? e.d : -side) * 74; e.st = 5; e.tm = 0; e.cr = 0; e.vy = -170; e.v = Math.min(e.v, 60); for (const o of W.ents) if (o.t === 'duneball' && o.boss && !o.dead) { o.dead = 1; emit(W, 'puff', o.x + 8, o.y + 8); }
  addCombo(W, 'kick', x, e.y, 200, 6); emit(W, 'crush', e.x + 11, e.y + 20); emit(W, 'screech', e.x + 11, e.y);
}
EN.capKhepra = {
  kind: 'boss', hi: 1, name: 'Khepra', title: 'The Sunroller', w: 22, h: 22, hp: 5, make(e) { e.wake = 60 * T; },
  init(W, e) { khAt(W, 0); e.u = KH.w - 30; e.d = -1; e.n = e.v = e.go = e.dz = e.ba = 0; e.cr = 1; khSeat(W, e); e.did = spawn(W, 'khdisc', KH.x - KH_R, KH.y - KH_R, { wake: 60 * T }).id; },
  upd(W, e, P) {
    bossPen(W, P); const A = arenaOf(W), gy = A.y1 - 48, ph = e.ph || 1;
    if (bossIdle(W, e)) { if (!e.dying) { khSeat(W, e); e.dir = faceP(e, P); } else { e.vy = Math.min(e.vy + 700 * DT, 300); e.y = Math.min(e.y + e.vy * DT, gy - 22); const c = e.x + 11 - A.x0 - 15 * T; if (Math.abs(c) < 78) e.x += (sgn(c) || 1) * 42 * DT; } return; }      // washed ashore: her core is not taken from the quicksand
    bossMercy(W, e, P, 152, 64); if (!e.go0) { e.go0 = 1; e.tm = -1; emit(W, 'roar', e.x + 11, e.y); }
    e.tm += DT; if (e.dz > 0) e.dz -= DT; if (e.ba > 0) e.ba -= DT; const roll = v => { const k = khAt(W, e.u); e.v = toward(e.v, v * (k.pool ? .62 : k.s === 2 ? 1.7 : k.s ? 1.25 : 1), 620 * DT); const s = Math.min(e.v * DT, e.st === 2 ? Math.max(0, e.left) : 1e9); e.u += e.d * s; e.go += s; e.left -= s; if (k.pool) { if (!e.wet) { e.wet = 1; emit(W, 'splash', k.x, gy, { sand: 1, v: 260 }); } e.dz = 1.9; } else e.wet = 0; if (k.pool || ph === 1 && k.s === 0 && e.st === 2 && e.go > 40) e.ba = KH_BARE[ph]; return k; };
    if (e.st === 0) {
      e.dir = faceP(e, P); e.v = 0; khSeat(W, e); if (P.st !== 'play') e.tm = Math.min(e.tm, .4);          // she waits for a fallen hero to come back
      if (e.tm > 1.15 - ph * .1) { const c = KH_PAT[ph][e.n++ % KH_PAT[ph].length], right = khAt(W, e.u).x > (A.x0 + A.x1) / 2; e.k = c; e.tm = 0; e.go = 0; e.em = 0; e.dir = right ? -1 : 1; if (c === 'B') { e.st = 4; e.i = 0; emit(W, 'snort', e.x + 11, e.y); } else { e.st = 1; e.d = c === 'U' ? -e.dir : e.dir; e.left = c === 'C' ? KH.w - 60 : c === 'F' ? 290 : KH.len; emit(W, 'rumble', e.x + 11, gy); } }
    } else if (e.st === 1) { khSeat(W, e); if (e.tm > .9 - ph * .05) { e.st = 2; e.tm = 0; emit(W, 'roar', e.x + 11, e.y); } }
    else if (e.st === 2) {
      const k = roll(KH_V[ph]); if (k.s === 2 && (e.k !== 'C' || e.re)) { const a = Math.floor(Math.abs(k.x - A.x0) / (ph === 1 ? 112 : 96)); if (a !== e.em) { if (e.em && k.x > A.x0 + 40 && k.x < A.x1 - 40) spawn(W, 'khember', k.x - 5, k.y + 18, { gy, warn: .55 }); e.em = a; }
        if (P.st === 'play' && P.ground && P.y + 15 < gy - 20 && (k.x - P.x - 5) * (e.pk || 0) < 0) spawn(W, 'khember', P.x, k.y + 18, { gy: P.y + 15, warn: .65 }); e.pk = k.x - P.x - 5; } else e.pk = 0;          // the ledges are no place to sleep: passing overhead she drips one on whoever stands there
      khSeat(W, e); if (khAt(W, e.u).s === 0) e.dir = e.d;
      if (e.left <= 0) { if (e.k === 'F') { e.st = 3; e.tm = 0; e.v = 0; emit(W, 'skid', e.x + 11, gy); } else { e.st = 0; e.tm = 0; e.re = e.go = 0; emit(W, 'thud', e.x + 11, gy, { big: 1 }); } }
    } else if (e.st === 3) { khSeat(W, e); if (e.tm > .5) { e.d *= -1; e.dir = e.d; e.left = 290; e.k = 'C'; e.st = 2; e.tm = 0; e.go = 60; emit(W, 'roar', e.x + 11, e.y); } }
    else if (e.st === 4) {
      khSeat(W, e); const k = khAt(W, e.u), n = ph === 1 ? 2 : 3; e.dir = k.x > (A.x0 + A.x1) / 2 ? -1 : 1; if (e.i < n && e.tm > .75 + e.i * .85) { e.i++; spawn(W, 'duneball', k.x + e.dir * 21 - 8, gy - 16, { boss: 1, st: 1, vx: e.dir * 24, dir: e.dir, skip: 1, n: 1 }); emit(W, 'spit', k.x + e.dir * 18, gy - 12); }
      if (e.tm > .75 + n * .85 + .5) { e.st = 0; e.tm = 0; }
    } else if (e.st === 5) {                         // tipped off: the disc goes round without her
      roll(e.tm < .35 ? 40 : KH_V[ph] * (khAt(W, e.u).s ? 1.2 : 1)); e.vy = Math.min(e.vy + 700 * DT, 300); e.y += e.vy * DT; const lo = gy - 22 + (e.x + 11 > A.x0 + 11 * T && e.x + 11 < A.x0 + 19 * T ? 4 : 0); if (e.y > lo) { e.y = lo; e.vy = 0; e.vx = toward(e.vx, 0, 260 * DT); } e.x = clamp(e.x + e.vx * DT, A.x0 + 20, A.x1 - 42);
      if (e.tm > e.lie) khFly(W, e);
    } else {                                         // …until she has her wings out
      const k = roll(KH_V[ph]), sx = k.x + k.nx * (KH_R + 10) - 11, sy = k.y + k.ny * (KH_R + 10) - 11; if (e.tm < .35) { e.y -= 30 * DT; return; } const dx = sx - e.x, dy = sy - e.y, d = Math.hypot(dx, dy) || 1, v = (230 + e.tm * 90) * DT; e.dir = sgn(dx) || 1;
      if (d <= v + 3) { e.st = 2; e.tm = 0; e.re = 1; e.k = 'L'; e.em = 0; const L = k.len, u = (e.u % L + L) % L, a = [30, k.w - 30].map(c => ((c - u) * e.d % L + L) % L).sort((p, q) => p - q); e.left = a[0] > 90 ? a[0] : a[1]; khSeat(W, e); emit(W, 'thud', e.x + 11, e.y + 11); } else { e.x += dx / d * v; e.y += dy / d * v; }
    }
    const cr = e.st === 5 ? 0 : e.st === 6 ? 1 : !(e.ba > 0); if (+cr !== e.cr) { e.cr = +cr; emit(W, cr ? 'crackle' : 'puff', e.x + 11, e.y); }
  },
  contact(W, e, how, P) {
    if (e.dying || e.st === 6) return 1; const open = e.st === 5, x = P.x + 5;
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) { if (bossDmg(W, e, how === 'shell' ? 1 : .5) && !e.dying && how === 'shell') khFly(W, e); } else if (how === 'shell') khTip(W, e, e.x + 11, 1); else emit(W, 'clank', e.x + 11, e.y + 8); return 1; }
    if (how === 'over') { if (!open) khTip(W, e, x); if (bossDmg(W, e, 1) && !e.dying) khFly(W, e); P.vx = faceP(e, P) * 180; P.vy = -160; P.lock = .15; return 1; }
    if (how === 'stomp' || how === 'pound' || how === 'dash' && (open || !e.cr)) {
      if (open) { if (e.tm > .2 && bossDmg(W, e, 1, x, e.y) && !e.dying) khFly(W, e); } else if (!e.cr) khTip(W, e, x); else emit(W, 'clank', x, e.y);
      if (how === 'dash') { P.dashT = 0; P.vx = faceP(e, P) * 170; P.vy = -190; P.lock = .15; P.dashN = 1; } else { bounceOff(W, P, e.y); P.vy = Math.min(P.vy, -290); if (e.cr) { P.vx = (x < e.x + 11 ? -1 : 1) * 120; P.lock = .12; } } return 1;
    }
    if (!e.cr || e.hitT > .3 || !e.n) return 1; if (boxHit(P, e, 5)) hurt(W, 'boss', e.x + 11); return 1;
  },
};
function khFly(W, e) { e.st = 6; e.tm = 0; e.ba = 0; e.vx = e.vy = 0; emit(W, 'jet', e.x + 11, e.y + 20); }
// The disc: 30 px across, burns all round, but its rim carries a fox who lands on top, and a dash only makes both of them bounce
EN.khdisc = {
  kind: 'haz', w: 30, h: 30, m: 99, boss: 1,
  upd(W, e, P) {
    const b = bossOf(W); if (!b || b.t !== 'capKhepra') { e.dead = 1; return; } const k = khAt(W, b.u), x = k.x, y = k.y; e.x = x - 15; e.y = y - 15; e.rot = b.u / KH_R; e.st = b.st; e.dir = b.d; if (W.arena !== 1 || !b.n) return;          // nothing burns before her first ride
    for (const o of W.ents) if (o.t === 'duneball' && o.bat && !o.dead && Math.hypot(o.x + 8 - x, o.y + 8 - y) < 24) { dunePop(W, o); if (b.st < 5) khTip(W, b, x, 1); }
    if (P.st !== 'play' || e.gt > 0 && (e.gt -= DT) > 0) return; const dx = clamp(x, P.x + 1, P.x + 9) - x, dy = clamp(y, P.y + 1, P.y + 14) - y; if (dx * dx + dy * dy > 135) return;
    if (P.over > 0 || P.roll > 0 || P.dashT > 0) { e.gt = .35; if (P.over <= 0) { P.dashT = P.roll = 0; P.vx = (P.x + 5 < x ? -1 : 1) * 200; P.vy = -170; P.lock = .16; P.dashN = 1; } b.v *= .3; emit(W, 'clank', x, y); return; }
    if (b.st >= 5 && P.vy > 0 && P.py + 15 < y - 4) { bounceOff(W, P, y - 15); e.gt = .25; emit(W, 'thud', x, y - 15); return; }
    hurt(W, 'disc', x);
  },
};
// ember: drips from the disc on the ceiling (hangs e.warn s, marked on the floor), falls, burns .55 s on stone; the pool swallows it
EN.khember = {
  kind: 'haz', w: 10, h: 12, m: 2, boss: 1,
  upd(W, e) { e.tm += DT; if (e.st) { if (e.tm > .55) e.dead = 1; return; } if (e.tm < e.warn) return; e.vy = Math.min(e.vy + 420 * DT, 230); e.y += e.vy * DT; if (e.y + 12 >= e.gy) { if (liqAt(W, e.x + 5, e.gy + 4)) { e.dead = 1; emit(W, 'splash', e.x + 5, e.gy, { sand: 1, v: 80 }); } else { e.st = 1; e.tm = 0; e.y = e.gy - 12; emit(W, 'puff', e.x + 5, e.gy - 4); } } },
  hit(W, e) { if (e.st || e.vy > 0) hurt(W, 'ember', e.x + 5); },
};

// ============================================================================
// GUARDIAN · SEKHARA, THE DUNE WYRM : a vain old desert mother who rings her crown before every dive and cannot bear being sat on
// She stitches herself through the three sand pools (and holes in the two banks), and her back is a moving road: under the
// arch you are safe, on top you can ride (run against her to stay up). Riding tires her (e.tire 0..1), a pound on the back
// counts half, a pound on the crown at once. Tired out she sinks, comes up beside you and lays her head on the sand: stomp
// the crown (1) or pound it (2). Every finished stitch tires her a little by itself, so nobody is ever stuck.
//   st 0 lurking 1-.8 s (e.bx = where the sand moves) · 1 the sand boils at e.tx .9/.85/.8 s · 2 stitching, e.nh = 1/2/3-4 hops
//      3 neck rises .5 s · 4 breathes in .65 s · 5 spits 3-5 globs, each lands where it is marked 1.05 s later
//      6 jaws open in a pool .95 s · 7 all the sand flows into them 2.4 s (74 px/s, you run 124)
//      8 the pool bubbles gold .6 s · 9 head on the bank = open 3.4/3.2/3 s · 10 slides back .5 s
// Phase 3: the floor itself flows towards her the whole time (42 px/s), and rests only while she does.
// The body is not stored: sekSeg(W,e,k) gives link k (0 = head) in closed form, for the rules and the art alike.
// ============================================================================
ARENAS.bossSekhara = [`
################################
#..............................#
#..............................#
#..............................#
|..............................|
|..............................|
|..............................|
|..............................|
|.............====.............|
|..............................|
|..............................|
|.......................S......|
######~~~~####~~~~####~~~~######
######~~~~####~~~~####~~~~######
################################`, { arena: 1, S: ['bossSekhara'] }];
const SEK_X = [24, 128, 256, 384, 488], SEK_PAT = ['', 'SPS', 'SMSP', 'SPSM'], SEK_N = 17, SEK_DS = .105, SEK_D = [0, 1.2, 1.1, 1.02], SK = { x: 0, y: 0, r: 0, v: 0 };   // SK = scratch result of sekSeg
const sekF = W => arenaOf(W).y1 - 48;
const sekX = (W, p) => { const i = clamp(Math.floor(p), 0, 3); return arenaOf(W).x0 + lerp(SEK_X[i], SEK_X[i + 1], p - i); };                               // place on the seam: 0 left bank hole, 1-3 pools, 4 right bank hole
const sekP = (W, x) => { x -= arenaOf(W).x0; let i = 0; while (i < 3 && x > SEK_X[i + 1]) i++; return clamp(i + (x - SEK_X[i]) / (SEK_X[i + 1] - SEK_X[i]), 0, 4); };
const sekY = p => Math.pow(Math.max(0, Math.sin(Math.PI * (p - Math.floor(p)))), .7) * 70 - 24;                                                            // height of the spine over the floor
const sekR = k => k < 1 ? 13 : k < 10 ? 12 : Math.max(3, 12 - (k - 9) * 1.15);
function sekSeg(W, e, k) {
  const F = sekF(W), st = e.st, t = e.tm; SK.v = 0; SK.x = e.bx; SK.y = F + 40; SK.r = sekR(k);
  if (st === 2) { const u = t / e.D - k * SEK_DS; if (u <= 0 || u >= e.nh) return SK; const p = e.a + e.d * u; SK.x = sekX(W, p); SK.y = F - sekY(p) + (e.fall ? 340 * e.fall * e.fall : 0); SK.v = SK.y < F + 12 ? 1 : 0; return SK; }
  if (st < 3 || st > 10 || st > 5 && st < 9 || k > 7) return SK; const s = 1 - k / 7, d = e.dir; let hx, hy, mx, my;
  if (st < 6) { const q = st === 3 ? 1 - Math.pow(1 - Math.min(1, t / .5), 2) : st === 5 && e.i > 90 ? 1 - Math.pow(Math.min(1, t / .45), 2) : 1, sw = Math.sin(W.t * 2.6) * 4; hx = e.bx + d * (12 - (st === 4 ? 10 * Math.min(1, t / .5) : 0)) * q + sw * q; hy = F + 30 - 108 * q; mx = e.bx - d * 26 * q; my = (F + hy) / 2; }
  else { const q = st === 9 ? Math.min(1, t / .35) : 1 - Math.min(1, t / .5), w = q * (2 - q); hx = e.bx + d * 54 * w; hy = lerp(F + 30, F - 12, w) - Math.sin(q * Math.PI) * 20 + (st === 9 && t > .5 ? Math.sin(t * 7) * 1.2 : 0); mx = e.bx + d * 14; my = F - 34 * w; }
  const a = (1 - s) * (1 - s), b = 2 * s * (1 - s), c = s * s; SK.x = e.bx * a + mx * b + hx * c; SK.y = (F + 26) * a + my * b + hy * c; SK.v = SK.y < F + 12 ? 1 : 0; return SK;
}
function sekSpit(W, x, y, tx, gy, tt) { spawn(W, 'sekglob', x - 6, y - 6, { tx, gy, vx: (tx - x) / tt, vy: (gy - 6 - y - 230 * tt * tt) / tt }); }
// height (world y) of her back at x, NaN where there is none to stand on
function sekTop(W, e, x, tm) { if (e.st !== 2 || e.fall) return NaN; const p = sekP(W, x), u = (p - e.a) * e.d, uh = tm / e.D; if (u < 0 || u > e.nh || u > uh + .05 || u < uh - SEK_N * SEK_DS) return NaN; const y = sekY(p) + sekR(Math.max(0, uh - u) / SEK_DS); return y < 16 ? NaN : sekF(W) - y; }
const sekVx = (W, e, x) => { const i = clamp(Math.floor(sekP(W, x)), 0, 3); return e.d * (SEK_X[i + 1] - SEK_X[i]) / e.D; };
function sekTire(W, e, n) { if (e.st !== 2 || e.fall || W.arena !== 1) return; e.tire += n; if (e.tire >= 1) { e.tire = 1; e.fall = DT; emit(W, 'screech', e.x + 17, e.y); } }
// the piece of her back under the hero: one small platform that is always where he is
EN.sekback = {
  kind: 'plat', w: 14, h: 6, boss: 1,
  upd(W, e, P) {
    const b = bossOf(W), on = P.ride === e.id, x0 = P.x + 5; if (!b || b.t !== 'bossSekhara') { e.dead = 1; return; } const x1 = on ? x0 + sekVx(W, b, x0) * DT : x0, y1 = b.dying ? NaN : sekTop(W, b, x1, b.tm + DT);
    if (!(y1 > 0) || !on && b.rg > 0 && y1 > sekF(W) - 30) {          // where she dives she tosses you clear, on towards the next arch
      e.off = 1; if (on) { P.ride = 0; const f = sekP(W, x1) % 1; if (!b.fall && !b.dying && (b.d > 0 ? f > .8 : f < .2)) { b.rg = .75; P.ground = 0; P.vy = -235; P.jumping = 0; P.cut = 0; P.coy = .1; emit(W, 'hop', P.x + 5, P.y + 15); } else b.rg = .3; } return;
    } e.off = 0; e.x = x1 - 7; e.y = y1; if (on) { e.px = x0 - 7; e.py = P.y + 15; } else { const y0 = sekTop(W, b, x0, b.tm); e.px = e.x; e.py = y0 > 0 ? y0 : y1; }
  },
  land(W, e, P) { const b = bossOf(W); if (!b) return; const crown = Math.abs(P.x + 5 - b.x - 17) < 20; if (P.pound === 2) { emit(W, 'crush', P.x + 5, P.y + 15); sekTire(W, b, crown ? 1 : .5); } else emit(W, 'thud', P.x + 5, P.y + 15); },
};
EN.bossSekhara = {
  kind: 'boss', name: 'Sekhara', title: 'The Dune Wyrm', w: 34, h: 24, hp: 6, make(e) { e.wake = 60 * T; },
  init(W, e) { e.bx = e.tx = sekX(W, 3); e.tire = e.n = e.flow = e.fall = e.rg = 0; e.fx = e.bx; e.a = 3; e.d = -1; e.nh = 1; e.D = 1.2; e.back = spawn(W, 'sekback', e.x, e.y, { off: 1 }).id; e.y = sekF(W) + 20; },
  upd(W, e, P) {
    bossPen(W, P); const A = arenaOf(W), F = sekF(W), ph = e.ph || 1, px = P.x + 5; if (bossIdle(W, e)) { e.flow = 0; return; }
    bossMercy(W, e, P, 64, 2); if (!e.go) { e.go = 1; e.tm = -1.2; emit(W, 'rumble', e.bx, F); }
    e.tm += DT; if (e.rg > 0) e.rg -= DT; const node = clamp(Math.round(sekP(W, px)), 1, 3), ride = P.ride === e.back, to = (st, s, y) => { e.st = st; e.tm = 0; if (s) emit(W, s, e.bx, y === undefined ? F : y); };
    if (e.st === 0) {                                // a ripple in the sand comes after you
      e.fall = 0; e.bx = toward(e.bx, sekX(W, node), 230 * DT); e.tx = e.bx; if (P.st !== 'play') e.tm = Math.min(e.tm, .3); if (e.tm > 0 && e.tm % .3 < DT) emit(W, 'crackle', e.bx, F);
      if (e.tm > 1.1 - ph * .1) {
        const c = SEK_PAT[ph][e.n++ % SEK_PAT[ph].length], far = px < (A.x0 + A.x1) / 2 ? 3 : 1; e.dir = 1;
        if (c === 'S') { const j = clamp(Math.floor(sekP(W, px)), 0, 3), n = ph === 3 ? 3 + (e.n >> 1 & 1) : ph; e.d = e.n & 2 ? 1 : -1; e.nh = n; e.a = e.d > 0 ? clamp(j - n + 1, 0, 4 - n) : clamp(j + n, n, 4); e.D = SEK_D[ph]; e.tx = sekX(W, e.a); to(1, 'rumble'); }
        else if (c === 'P') { e.bx = e.tx = sekX(W, far); e.dir = far > 1 ? -1 : 1; e.i = 0; to(3, 'crush'); } else { e.bx = e.tx = sekX(W, node); to(6, 'rumble'); }
      }
    } else if (e.st === 1) { e.bx = toward(e.bx, e.tx, 900 * DT); const b = Math.floor(e.tm / .24); if (b !== Math.floor((e.tm - DT) / .24) && b < 4) emit(W, 'tick', e.tx, F); if (e.tm > .95 - ph * .05) { e.bx = e.tx; to(2, 'crush'); emit(W, 'splash', e.bx, F, { sand: 1, v: 320 }); } }
    else if (e.st === 2) {
      const uh = e.tm / e.D, u0 = uh - DT / e.D; for (let i = 1; i <= e.nh; i++) if (u0 < i && uh >= i || i < e.nh && u0 < i + .1 && uh >= i + .1) { const x = sekX(W, e.a + e.d * i); emit(W, 'splash', x, F, { sand: 1, v: 260 }); if (ph === 3 && u0 < i) for (const d of [-1, 1]) if (x + d * 50 > A.x0 + 20 && x + d * 50 < A.x1 - 20) sekSpit(W, x + d * 8, F - 8, x + d * 50, F, .95); }
      if (ride) { e.rg = .2; sekTire(W, e, DT / (.8 + ph * .15)); if (e.tm % .25 < DT) emit(W, 'crackle', px, P.y + 15); }
      if (e.fall) { e.fall += DT; if (e.fall > .5) { e.bx = e.tx = sekX(W, node); e.dir = px > e.bx ? 1 : -1; to(8, 'rumble'); } }
      else if (uh > e.nh + SEK_N * SEK_DS) { e.bx = e.tx = sekX(W, e.a + e.d * e.nh); e.tire = Math.min(1, e.tire + .34); if (e.tire >= 1) { e.bx = e.tx = sekX(W, node); e.dir = px > e.bx ? 1 : -1; to(8, 'rumble'); } else to(0); }
    } else if (e.st === 3) { if (e.tm > .5) to(4, 'snort', F - 78); } else if (e.st === 4) { if (e.tm > .65) to(5, 'roar', F - 78); }
    else if (e.st === 5) {
      const n = 2 + ph; if (e.i < n && e.tm > e.i * .2) { const h = sekSeg(W, e, 0), i = e.i++, tx = clamp(px + clamp(P.vx * .35, -40, 40) + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 58, A.x0 + 26, A.x1 - 26), x = h.x + e.dir * 14, y = h.y + 2, gy = !(i & 1) && P.ground && !P.ride && P.y + 15 < F - 20 && Math.abs(tx - px) < 40 ? P.y + 15 : F; sekSpit(W, x, y, tx, gy, 1.05); emit(W, 'spit', x, y); }
      if (e.i <= 90 && e.tm > n * .2 + .75) { e.i = 99; e.tm = 0; } else if (e.i > 90 && e.tm > .45) to(0, 'splash');
    } else if (e.st === 6) { if (e.tm % .2 < DT) emit(W, 'crackle', e.bx, F); if (e.tm > .95) to(7, 'roar'); } else if (e.st === 7) { if (e.tm > 2.4) to(0, 'splash'); }
    else if (e.st === 8) { if (e.tm > .6) to(9, 'thud'); }
    else if (e.st === 9) { if (e.tm > 3.6 - ph * .2) { e.tire = .4; to(10); } } else if (e.tm > .5) to(0, 'splash');
    // the sand flows: into the jaws, and in phase 3 always towards her
    const fs = e.st === 7 ? 70 + ph * 3 : ph === 3 && e.st < 8 && e.hitT < .5 ? 42 : 0, fx = e.st === 2 ? sekX(W, e.a + e.d * e.nh) : e.tx; if (Math.abs(fx - e.fx) > 40 && e.flow > 0) e.flow = Math.max(0, e.flow - 260 * DT); else { e.fx = fx; e.flow = toward(e.flow, fs, 150 * DT); }
    if (e.flow > 1 && P.st === 'play' && P.ground && !P.ride && P.y + 15 > F - 2 && Math.abs(e.fx - px) > 8) P.wx = sgn(e.fx - px) * e.flow * (W.ch.anchor ? .45 : 1);
    // the box follows the head, or the jaws
    if (e.st === 7 || e.st === 6 && e.tm > .8) { e.x = e.bx - 17; e.y = F - 9; } else { const h = sekSeg(W, e, 0); e.x = h.x - 17; e.y = h.v ? h.y - 12 : F + 20; }
    if (e.st !== 2 || e.fall || ride || e.rg > 0 || P.st !== 'play') return;
    for (let k = 1; k <= SEK_N; k++) { const f = Math.abs((e.tm / e.D - k * SEK_DS) % 1 - .5), s = sekSeg(W, e, k); if (!s.v || f < .3) continue;          // only the rising and diving columns hurt: the arch between them is a road, and you may jump up through it
      const r = s.r - 3, dx = clamp(s.x, P.x + 1, P.x + 9) - s.x, dy = clamp(s.y, P.y + 1, P.y + 14) - s.y; if (dx * dx + dy * dy > r * r || P.y + 15 < s.y - r + 7) continue; hurt(W, 'boss', s.x); return; }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const open = e.st === 9 && e.tm > .2, x = P.x + 5, sh = how === 'shot' || how === 'frost' || how === 'shell';
    if (e.st === 7) { if (sh) return 0; if (P.over > 0) { if (bossDmg(W, e, 1) && !e.dying) { e.st = 10; e.tm = .4; } } else if (boxHit(P, e, 5)) hurt(W, 'maw', e.bx); return 1; }
    if (!open && !(e.st > 1 && e.st < 6 && !e.fall)) return sh ? 0 : 1;
    if (sh) { if (open) { if (bossDmg(W, e, how === 'shell' ? 1 : .5) && how === 'shell' && !e.dying) { e.st = 10; e.tm = 0; e.tire = 0; } } else emit(W, 'clank', e.x + 17, e.y + 8); return 1; }
    if (P.ride === e.back) return 1;                 // sitting right behind her crown
    if (open && how !== 'touch' || how === 'over') { if (bossDmg(W, e, how === 'pound' ? Math.min(2, Math.ceil(e.hp)) : 1, x, e.y) && !e.dying) { e.st = e.st === 2 ? 2 : 10; if (e.st === 10) e.tm = 0; e.tire = .34; } }
    else if (how !== 'stomp' && how !== 'pound') { if (open || e.st > 8 || e.hitT > .3) return 1; if (boxHit(P, e, 7)) hurt(W, 'boss', e.x + 17); return 1; } else if (e.hitT <= 0) emit(W, 'clank', x, e.y);
    if (how === 'dash' || how === 'over') { P.dashT = 0; P.vx = faceP(e, P) * 180; P.vy = -180; P.lock = .15; P.dashN = 1; } else bounceBoss(W, P, e); return 1;
  },
};
// spat sand: marked on the floor where it lands (e.tx), 1.05 s in the air, a burst 22 px wide for .2 s
EN.sekglob = {
  kind: 'haz', w: 12, h: 12, m: 2, boss: 1,
  upd(W, e) { e.tm += DT; if (e.st) { if (e.tm > .4) e.dead = 1; return; } e.vy += 460 * DT; e.x += e.vx * DT; e.y += e.vy * DT; if (e.y + 12 >= e.gy) { e.x = e.tx - 11; e.w = 22; e.h = 16; e.y = e.gy - 16; e.st = 1; e.tm = 0; emit(W, 'splash', e.tx, e.gy, { sand: 1, v: 200 }); } },
  hit(W, e) { if (!e.st || e.tm < .2) hurt(W, 'glob', e.x + e.w / 2); },
};
