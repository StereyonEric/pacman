// ============================================================================
// sim/entities.js : every interactive object. Entities are FLAT plain objects
// (numbers/strings only) so snapshots are cheap; behaviour lives in EN[type].
//   kind : foe | plat | item | trig | haz | shot | boss | deco
//   make(e,L,c,r,add) compile-time setup · upd(W,e,P) per-step · hit(W,e,P) on player overlap
//   foe flags: stomp, dash, fire, frz (can be stomped / dash-killed / burned / frozen), pts, big
//   top(e) → true when the entity's top surface can be stood on (one-way)
//   contact(W,e,how) → optional override; return true when handled
// ============================================================================
const EN = {};
const WAKE = 26 * T, SLEEP = 44 * T;
let PL = [], RL = [], HK = [], BO = [];            // platforms solid this step; grind rails, swing hooks and booster pads in reach

function spawn(W, t, x, y, o) {
  const df = EN[t], e = { t, id: W.eid++, x, y, w: df.w || T, h: df.h || T, vx: 0, vy: 0, dir: 1, st: 0, tm: 0, fz: 0, aw: 1, ...(o || {}) };
  if (MIR) { e.y = y = W.h * T - y - e.h; e.vy = -e.vy; }
  e.px = x; e.py = y; W.ents.push(e); return e;
}
// Sleeping things cost nothing: a full pass over all entities notes who is awake (W.awk: indexes, never changed in place because clones share it) and how far
// the hero has to move before the next sleeper could wake (W.wsl). Until then, and as long as nobody was removed, woken or put to sleep, only those are visited.
// W.awkE = the list of entities the notes belong to, W.awkN = how many there were.
let AWR = null;
function stepEnts(W, platPass) {
  const P = W.P, E = W.ents;
  if (platPass) {
    PL = []; RL = []; HK = []; BO = [];
    const all = W.awkE !== E || Math.max(Math.abs(P.x - W.awkX), Math.abs(P.y - W.awkY)) >= W.wsl - 8, old = all ? null : W.awk, n0 = all ? 0 : W.awkN; let A = all ? [] : old, sl = 1e9, stir = 0;
    if (all) { W.awkX = P.x; W.awkY = P.y; }
    const m = all ? 0 : old.length;
    for (let k = 0; k < m + E.length - n0; k++) {
      const i = k < m ? old[k] : n0 + k - m; let e = E[i]; const d = Math.abs(e.x + e.w / 2 - P.x), df = EN[e.t];
      if (!e.aw) { const dy = Math.abs(e.y - P.y) - 24 * T - (e.t === 'rail' ? e.h : 0), dx = d - (e.wake || WAKE); if (dx > 0 || dy > 0) { const q = Math.max(dx, dy); if (q < sl) sl = q; if (!all) stir = 1; continue; } e = E[i] = { fz: 0, ...e, aw: 1 }; if (df.init) df.init(W, e, P); }
      else if (d > Math.max(SLEEP, (e.wake || 0) + 2 * T) + (e.w > 400 ? e.w : 0) && df.kind !== 'boss' && e.t !== 'core') { e.aw = 0; stir = 1; if (k >= m) { if (A === old) A = old.slice(); A.push(i); } continue; }
      if (k >= m) { if (A === old) A = old.slice(); A.push(i); }
      e.px = e.x; e.py = e.y; if (e.t === 'rail') RL.push(e); else if (e.t === 'hook') HK.push(e); else if (e.t === 'boost') BO.push(e);
      if (df.kind === 'plat') {
        df.upd(W, e, P); if (!e.off) PL.push(e);
        if (P.ride === e.id) {
          const dx = e.x - e.px, dy = e.y - e.py;
          if (dx) moveX(W, P, dx);
          if (dy < 0 && !freeAt(W, P.x, e.y - 15, 10, 15)) { P.ride = 0; if (freeAt(W, P.x, P.y, 10, 15)) e.blocked = 1; }
          else if (dy > 0 && !freeAt(W, P.x, e.y - 15, 10, 15)) P.ride = 0;      // it sinks past a floor or a corner: you stay up there
          else { P.y = e.y - 15; P.rvy = dy / DT; }
        }
      }
    }
    W.awk = A; W.awkN = E.length; W.awkE = stir ? null : E; AWR = E; if (all) W.wsl = sl;
    for (let k = 0; k < A.length; k++) { const e = E[A[k]]; if (e.aw && !e.dead && EN[e.t].kind !== 'plat' && (e.fz > 0 || (EN[e.t].top && EN[e.t].top(e)))) PL.push(e); }
    return;
  }
  let dead = 0; const same = AWR === E, A = W.awk, m = same ? A.length : 0, n0 = same ? W.awkN : 0; AWR = null;      // the hero may have come back to a checkpoint in between: another list
  for (let k = 0, n = m + E.length - n0; k < n; k++) {               // what is born in this pass moves from the next step on
    const e = E[k < m ? A[k] : n0 + k - m]; if (!e.aw || e.dead) { dead |= e.dead; continue; }
    const df = EN[e.t]; if (df.kind === 'plat') continue;
    if (e.fz > 0) { e.fz -= DT; e.fo = (e.fo || 0) + DT; if (e.fz <= 0) { e.fz = 0; emit(W, 'thaw', e.x + e.w / 2, e.y + e.h / 2); if (P.ride === e.id && !df.stomp) bounceOff(W, P, e.y); } }      // thawing under your feet tosses you clear
    else if (df.walker && flowAt(W, e.x + e.w / 2, e.y + e.h / 2) === FL_ANTI) { flipE(W, e); MIR = 1; df.upd(W, e, P); MIR = 0; flipE(W, e); e.up = 1; }       // walkers in upside-down gravity stroll along the ceiling
    else { if (df.walker) e.up = 0; if (df.upd) df.upd(W, e, P); }
    if (!e.dead && P.st === 'play' && W.state === 'play') {
      if (df.kind === 'foe' || df.kind === 'boss') foeContact(W, e, P, df);
      else if (df.hit && boxHit(P, e, df.m || 0)) df.hit(W, e, P);
    }
    if ((e.y > W.h * T + 60 || df.walker && e.y < -120) && df.kind !== 'haz' && df.kind !== 'deco') e.dead = 1;
    dead |= e.dead;
  }
  if (dead) W.ents = W.ents.filter(e => !e.dead);
}
const flipE = (W, e) => { e.y = W.h * T - e.y - e.h; e.vy = -e.vy; };
function platLand(W, P, vy0) {
  if (P.vy < 0 || P.drop > 0 || MIR) return 0;
  const ft = P.y + 15, pf = ft - Math.max(vy0, P.vy) * DT;
  for (const e of PL) {
    if (P.x + 10 <= e.x || P.x >= e.x + e.w || e.dead) continue;
    const rise = Math.max(0, e.py - e.y);
    if (ft >= e.y - .6 && pf <= e.y + 2 + rise) {
      if (!freeAt(W, P.x, e.y - 15, 10, 14)) continue;
      P.y = e.y - 15; if (P.ride !== e.id) { const df = EN[e.t]; if (df.land) df.land(W, e, P); }
      P.ride = e.id; P.slope = 0; return 1;
    }
  }
  return 0;
}
// ---------------------------------------------------------------- foe helpers
function killFoe(W, e, how, quiet) {
  if (e.dead) return; const df = EN[e.t], x = e.x + e.w / 2, y = e.y + e.h / 2;
  if (df.kind === 'boss') return;
  if (e.t === 'sunspore' && e.back) { if (e.st !== 4) { e.st = 4; e.tm = e.fz = 0; addCombo(W, how, x, y, 100, 5); emit(W, 'pop', x, y, { c: 0 }); } return; }
  e.dead = 1; W.kills++; addCombo(W, how, x, y, df.pts || 100, how === 'stomp' ? 7 : 5);
  emit(W, 'kill', x, y, { e: e.t, how, dir: sgn(x - W.P.x) || 1, w: e.w, h: e.h, fz: e.fz > 0 });
  if (W.fever > 0) for (let k = 0; k < 3; k++) spawn(W, 'spark', x - 4, y - 4, { vx: (rnd(W) - .5) * 160, vy: -140 - rnd(W) * 90 });
}
function bounceOff(W, P, y) {
  if (P.grav > 0 && P.y > y - 15 && freeAt(W, P.x, y - 15, 10, 15)) P.y = y - 15; const hi = P.pin & IN.J; P.vy = -(hi ? PH.stompHi : PH.stomp) * P.grav; P.jumping = hi ? 1 : 0; P.cut = 0; P.sb = hi ? 0 : .1;
  P.dashN = dashMax(W); P.jets = 1; P.ground = 0; P.pound = 0; P.ride = 0; P.lastWall = 0; P.wk = 0; P.lock = 0; P.buf = 0;
}
function foeContact(W, e, P, df) {
  const m = e.fz > 0 ? -1 : df.m !== undefined ? df.m : 2;
  if (!boxHit(P, e, 0) && !boxHit(P, e, m)) return;
  if (e.fz > 0) { if (P.dashT > 0 || P.pound === 2 || P.over > 0 || P.roll > 0) { emit(W, 'shatter', e.x + e.w / 2, e.y + e.h / 2, { w: e.w, h: e.h }); killFoe(W, e, 'shatter'); if (P.pound === 2) bounceOff(W, P, e.y); } return; }
  const above = P.grav < 0 ? P.vy < e.vy + 20 && P.py >= e.py + e.h - Math.max(6, e.h * .5) && !P.ground : P.vy > e.vy - 20 && P.py + 15 <= e.py + Math.max(6, e.h * .5) && !P.ground;
  const how = P.over > 0 || P.roll > 0 && df.kind === 'foe' ? 'over' : P.pound === 2 && above ? 'pound' : P.dashT > 0 ? 'dash' : above ? 'stomp' : 'touch';
  if (df.contact) { if (df.contact(W, e, how, P)) return; }
  if (df.kind === 'boss') return;
  if (how === 'over') return killFoe(W, e, 'over');
  if (how === 'pound' && df.pound !== 0) { killFoe(W, e, 'pound'); bounceOff(W, P, e.y); return; }
  if ((how === 'stomp' || how === 'pound') && df.stomp) return stompFoe(W, e, P);
  if (how === 'dash') { if (df.dash) { killFoe(W, e, 'dash'); P.dashN = dashMax(W); return; } if (df.stomp && above) return stompFoe(W, e, P); }
  if (boxHit(P, e, m)) hurt(W, e.t, e.x + e.w / 2);
}
function stompFoe(W, e, P) { bounceOff(W, P, e.y); emit(W, 'stomp', e.x + e.w / 2, e.y, { n: W.combo + 1 }); killFoe(W, e, 'stomp'); }
// generic walker. edge=1 → turns at ledges
function walk(W, e, sp, edge) {
  if (edge && e.gr && !e.slope) { const c = Math.floor((e.dir > 0 ? e.x + e.w + 1 : e.x - 1) / T), r = Math.floor((e.y + e.h + 2) / T); if (!sol(W, c, r) && !oneway(W, c, r) && !isSlope(tAt(W, c, r)) && !isSlope(tAt(W, c, r - 1))) e.dir *= -1; }
  e.vx = e.dir * sp; const bx = moveX(W, e, e.vx * DT); if (bx) e.dir = -bx; fallE(W, e, e.vx * DT);
}
function fallE(W, e, dx) {
  if (e.gr && e.vy >= 0 && glue(W, e, dx || 0)) { e.vy = 0; return; }
  const inW = liqAt(W, e.x + e.w / 2, e.y + e.h / 2) === WATER; e.vy = Math.min(e.vy + (inW ? 260 : 950) * DT, inW ? 70 : 340);
  if (!inW && tAt(W, Math.floor((e.x + e.w / 2) / T), Math.floor((e.y + e.h - 4) / T)) === QSAND) { e.vy = Math.min(e.vy, 24); if (tAt(W, Math.floor((e.x + e.w / 2) / T), Math.floor((e.y - 2) / T)) === QSAND) { e.dead = 1; emit(W, 'splash', e.x + e.w / 2, e.y, { sand: 1, v: 60 }); return; } }      // walkers sink into quicksand and are gone
  const r = moveY(W, e, e.vy * DT); e.gr = r > 0 ? 1 : 0; if (r) e.vy = 0;
  if (liqAt(W, e.x + e.w / 2, e.y + e.h - 3) === LAVA) { e.dead = 1; emit(W, 'splash', e.x + e.w / 2, e.y + e.h, { lava: 1, v: 100 }); }
}
const faceP = (e, P) => P.x + 5 < e.x + e.w / 2 ? -1 : 1;

// ---------------------------------------------------------------- FOES
EN.grub = { kind: 'foe', walker: 1, w: 14, h: 12, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 100, init(W, e, P) { if (e.d) e.dir = e.d; }, upd(W, e) { walk(W, e, e.sp || 34, e.edge); } };
EN.burr = { kind: 'foe', walker: 1, w: 14, h: 13, stomp: 0, dash: 0, fire: 1, frz: 1, pound: 1, pts: 200, upd(W, e) { walk(W, e, e.sp || 26, 1); } };
EN.roller = {
  kind: 'foe', w: 14, h: 13, fire: 1, frz: 1, pts: 200,
  upd(W, e, P) {
    if (e.gt > 0) e.gt -= DT;
    if (e.st === 0) walk(W, e, e.sp || 30, 1);
    else if (e.st === 1) { e.tm += DT; e.vx = 0; fallE(W, e); if (e.tm > 6) { e.st = 0; e.tm = 0; } }
    else {
      const hd = e.dir, bx = moveX(W, e, e.dir * 255 * DT); fallE(W, e, e.dir * 255 * DT);
      if (bx) { const c = Math.floor((hd > 0 ? e.x + e.w + 1 : e.x - 1) / T); for (let r = Math.floor(e.y / T); r <= Math.floor((e.y + e.h - 1) / T); r++) bonk(W, c, r, 'shell'); e.dir = -hd; emit(W, 'thud', hd > 0 ? e.x + e.w : e.x, e.y + 6); }
      for (const o of W.ents) if (o !== e && o.aw && !o.dead && boxHit(e, o)) { const k = EN[o.t]; if (k.kind === 'foe' && !k.big) killFoe(W, o, 'shell'); else if (k.kind === 'boss' && k.contact) k.contact(W, o, 'shell', P); }
      if (Math.abs(e.x - P.x) > 30 * T) e.dead = 1;
    }
  },
  contact(W, e, how, P) {
    if (how === 'over') return 0;
    if (how === 'stomp' || how === 'pound') {
      if (how === 'pound') { killFoe(W, e, 'pound'); bounceOff(W, P, e.y); return 1; }
      bounceOff(W, P, e.y); addCombo(W, 'stomp', e.x + 7, e.y, 100, 5); emit(W, 'stomp', e.x + 7, e.y, { n: W.combo });
      if (e.st === 1) { e.st = 2; e.dir = faceP(e, P) * -1; e.gt = .25; emit(W, 'kick', e.x + 7, e.y + 6); } else { e.st = 1; e.tm = 0; } return 1;
    }
    if (e.st === 1) { e.st = 2; e.dir = faceP(e, P) * -1; e.gt = .3; emit(W, 'kick', e.x + 7, e.y + 6); addCombo(W, 'kick', e.x, e.y, 50, 2); return 1; }
    if (e.gt > 0) return 1;                          // just kicked: still overlapping, never score twice
    if (how === 'dash') { e.st = 2; e.dir = P.dx ? sgn(P.dx) : P.face; e.gt = .3; emit(W, 'kick', e.x + 7, e.y + 6); addCombo(W, 'dash', e.x, e.y, 50, 2); return 1; }
    return 0;
  },
};
const foeT = (W, e) => W.t - (e.fo || 0);           // a foe's own clock: stops while it is frozen, so it thaws where it was
EN.flit = {
  kind: 'foe', w: 14, h: 12, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200,
  make(e) { e.bx = e.x; e.by = e.y; if (e.ax === undefined) e.ax = 2.5; if (e.ay === undefined) e.ay = .3; e.fp = (e.id * .7) % 6; },
  upd(W, e) { const a = foeT(W, e) * (e.sp || 1.3) + (e.ph !== undefined ? e.ph : e.fp); const x = e.bx + Math.sin(a) * e.ax * T; e.dir = x > e.x ? 1 : -1; e.x = x; const ny = e.by + Math.sin(e.ax ? a * 2.3 : a) * e.ay * T; e.vy = clamp((ny - e.y) / DT, -90, 90); e.y = ny; },
};
EN.hopper = {
  kind: 'foe', walker: 1, w: 14, h: 13, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200,
  upd(W, e, P) { if (e.gr) { e.tm += DT; e.vx = 0; if (e.tm > (e.wait || .9)) { e.tm = 0; e.dir = faceP(e, P); e.vy = -(e.pw || 285); e.vx = e.dir * 62; e.gr = 0; emit(W, 'hop', e.x + 7, e.y + 12); } } const bx = moveX(W, e, e.vx * DT); if (bx) e.vx = -e.vx; fallE(W, e, e.vx * DT); },
};
EN.diver = {
  kind: 'foe', w: 14, h: 12, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200, make(e) { e.y -= 3; e.by = e.y; },
  upd(W, e, P) {
    const dx = P.x + 5 - e.x - 7;
    if (e.st === 0) { if (Math.abs(dx) < 62 && P.y > e.y + 8 && P.y < e.y + 7.5 * T) { e.st = 1; e.tm = 0; e.dir = sgn(dx) || 1; emit(W, 'screech', e.x + 7, e.y); } }
    else if (e.st === 1) { e.tm += DT; if (e.tm > .28) { e.st = 2; e.tm = 0; e.vy = 230; e.ty = P.y + 2; } }
    else if (e.st === 2) { e.x += e.dir * 58 * DT; e.vy = toward(e.vy, e.y > e.ty ? 0 : 230, 620 * DT); if (!freeAt(W, e.x, e.y + e.vy * DT, 14, 12)) e.vy = -40; e.y += e.vy * DT; if (e.y >= e.ty && e.vy < 20 || e.vy < 0) { e.st = 3; e.tm = 0; } }
    else { e.tm += DT; e.x += e.dir * 96 * DT; e.vy = Math.sin(e.tm * 5) * 26 - 10; e.y += e.vy * DT; if (e.tm > 6) e.dead = 1; }
  },
};
EN.spitter = {
  kind: 'foe', w: 14, h: 15, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200,
  upd(W, e, P) { fallE(W, e); e.dir = faceP(e, P); const d = Math.abs(P.x - e.x); if (d < 15 * T) e.tm += DT; if (e.tm > (e.per || 2.2)) { e.tm = 0; const vy = -(e.pw || 300), tt = 2 * -vy / 620; spawn(W, 'spit', e.x + 3, e.y - 6, { vx: clamp((P.x - e.x) / tt, -125, 125), vy }); emit(W, 'spit', e.x + 7, e.y); } },
};
EN.ram = {
  kind: 'foe', w: 18, h: 15, stomp: 1, dash: 0, fire: 1, frz: 1, pts: 300,
  upd(W, e, P) {
    if (e.st === 0) { walk(W, e, 28, 1); if (Math.abs(P.x - e.x) < 9.5 * T && Math.abs(P.y - e.y) < 26 && faceP(e, P) === e.dir) { e.st = 1; e.tm = 0; emit(W, 'snort', e.x + 9, e.y); } }
    else if (e.st === 1) { e.tm += DT; fallE(W, e); if (e.tm > .5) { e.st = 2; e.tm = 0; } }
    else if (e.st === 2) { e.tm += DT; e.vx = e.dir * 205; const b = moveX(W, e, e.vx * DT); fallE(W, e, e.vx * DT); if (b) { e.st = 3; e.tm = 0; e.vy = -120; emit(W, 'thud', e.x + 9 + e.dir * 9, e.y + 8, { big: 1 }); } else if (e.tm > 1.5) { e.st = 0; } }
    else { e.tm += DT; fallE(W, e); if (e.tm > 1) { e.st = 0; e.dir *= -1; } }
  },
  contact(W, e, how, P) { if (how === 'dash') { if (faceP(e, P) !== e.dir || e.st === 3) { killFoe(W, e, 'dash'); return 1; } P.dashT = 0; P.vx = faceP(e, P) * 180; P.vy = -120; P.lock = .15; emit(W, 'clank', e.x + 9, e.y + 6); return 1; } return 0; },
};
EN.shade = {                                        // petrifies while you look at it → becomes a step-stone
  kind: 'foe', w: 16, h: 16, stomp: 0, dash: 0, fire: 1, frz: 1, pts: 300, top: e => e.st === 1,
  upd(W, e, P) {
    const see = P.face === (e.x + 8 > P.x + 5 ? 1 : -1) && Math.abs(e.x - P.x) < 13 * T || P.ride === e.id || e.st === 1 && P.y + 15 < e.y + 5 && Math.abs(e.x + 3 - P.x) < 16;   // landing on one never wakes it
    e.lk = clamp((e.lk || 0) + (see ? DT : -DT * 2), 0, .12); const st = e.lk > .06 ? 1 : 0; if (st !== e.st) { e.st = st; emit(W, st ? 'stone' : 'unstone', e.x + 8, e.y + 8); }
    if (!e.st) { const dx = P.x - 3 - e.x, dy = P.y - 2 - e.y, d = Math.hypot(dx, dy) || 1; e.dir = sgn(dx) || 1; const s = e.sp || 46; e.vx = toward(e.vx, dx / d * s, 120 * DT); e.vy = toward(e.vy, dy / d * s, 120 * DT); e.x += e.vx * DT; e.y += e.vy * DT; } else { e.vx = e.vy = 0; }
  },
  contact(W, e, how, P) { if (how === 'over') return 0; if (e.st === 1) { if (how === 'dash' || how === 'pound') { emit(W, 'shatter', e.x + 8, e.y + 8, { w: 16, h: 16, stone: 1 }); killFoe(W, e, 'shatter'); if (how === 'pound') bounceOff(W, P, e.y); } return 1; } return 0; },
};
EN.fish = { kind: 'foe', w: 15, h: 11, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200, make(e) { e.by = e.y; }, upd(W, e, P) { const sp = e.sp || 46, nx = e.x + e.dir * sp * DT, fx = e.dir > 0 ? nx + e.w : nx; if (liqAt(W, fx, e.y + 5) !== WATER || !freeAt(W, nx, e.y, e.w, e.h) || (e.rg && Math.abs(nx - (e.bx === undefined ? (e.bx = e.x) : e.bx)) > e.rg * T)) e.dir *= -1; else e.x = nx; e.y = e.by + Math.sin(foeT(W, e) * 2.6 + e.id) * 4; } };
EN.jelly = { kind: 'foe', w: 14, h: 14, stomp: 0, dash: 0, fire: 1, frz: 1, pts: 250, make(e) { e.by = e.y; if (e.ay === undefined) e.ay = 2; e.fp = (e.id * .9) % 6; }, upd(W, e) { const a = foeT(W, e) * (e.sp || 1.2) + (e.ph !== undefined ? e.ph : e.fp), y = e.by + Math.sin(a) * e.ay * T; e.vy = (y - e.y) / DT; e.y = y; } };
EN.crusher = {
  kind: 'foe', w: 28, h: 30, big: 1, stomp: 0, dash: 0, fire: 0, frz: 0, top: e => 1, make(e) { e.by = e.y; },
  upd(W, e, P) {
    const dx = Math.abs(P.x + 5 - e.x - 14);
    if (e.st === 0) { if (dx < 34 && P.y > e.y + 10) { e.st = 1; e.tm = 0; emit(W, 'rumble', e.x + 14, e.y + 30); } }
    else if (e.st === 1) { e.tm += DT; if (e.tm > .22) { e.vy = Math.min(e.vy + 1500 * DT, 420); if (moveY(W, e, e.vy * DT, 1) > 0) { e.st = 2; e.tm = 0; e.vy = 0; emit(W, 'crush', e.x + 14, e.y + 30); } } }
    else if (e.st === 2) { e.tm += DT; if (e.tm > .7) e.st = 3; }
    else { e.y -= 52 * DT; if (e.y <= e.by) { e.y = e.by; e.st = 0; } }
  },
  contact(W, e, how, P) {
    if (e.y >= P.y + 10) return 1;
    if (e.st === 1 && e.vy > 30 && P.y > e.y + 12) { if (P.over <= 0) hurt(W, 'crush', e.x + 14); return 1; }
    const s = P.x + 5 < e.x + 14 ? -1 : 1, tx = s < 0 ? e.x - 10 : e.x + e.w; if (P.y + 4 < e.y + e.h) { const d = tx - P.x; if (Math.abs(d) < 14) moveX(W, P, clamp(d, -3, 3)); } return 1;
  },
};
EN.snap = {                                         // pipe plant
  kind: 'foe', w: 14, h: 20, stomp: 0, dash: 0, fire: 1, frz: 1, pts: 200, make(e) { e.by = e.y; },
  upd(W, e, P) { const near = Math.abs(P.x + 5 - e.x - 7) < 24; e.tm += DT; if (e.st === 0) { e.y = e.by + 22; if (e.tm > 1.3 && !near) { e.st = 1; e.tm = 0; } } else if (e.st === 1) { e.y = e.by + 22 * (1 - Math.min(1, e.tm / .35)); if (e.tm > 1.7) { e.st = 2; e.tm = 0; } } else { e.y = e.by + 22 * Math.min(1, e.tm / .35); if (e.tm > .4) { e.st = 0; e.tm = 0; } } },
  contact(W, e, how) { return e.st === 0 || e.y > e.by + 16; },
};
// ---------------------------------------------------------------- HAZARDS
const hz = (W, x, y, r, P, src) => { const dx = clamp(x, P.x + 1, P.x + 9) - x, dy = clamp(y, P.y + 1, P.y + 14) - y; if (dx * dx + dy * dy < r * r) { hurt(W, src, x); return 1; } return 0; };
EN.chain = { kind: 'haz', make(e, L, c, r) { L.tiles[r * L.w + c] = HARD; if (!e.n) e.n = 4; if (!e.sp) e.sp = 1.7; e.ph = e.ph || 0; }, upd(W, e, P) { const a = W.t * e.sp + e.ph; for (let k = 1; k <= e.n; k++) if (hz(W, e.x + 8 + Math.cos(a) * k * 12, e.y + 8 + Math.sin(a) * k * 12, 4.5, P, 'chain')) break; } };
const pendA = (W, e) => Math.sin(W.t * e.sp + e.ph) * e.am;
EN.pendulum = { kind: 'haz', make(e) { e.len = (e.len || 5) * T; e.sp = e.sp || 1.9; e.am = e.am || 1.05; e.ph = e.ph || 0; }, upd(W, e, P) { const a = pendA(W, e); hz(W, e.x + 8 + Math.sin(a) * e.len, e.y + 2 + Math.cos(a) * e.len, 11, P, 'blade'); } };
const sawPos = (W, e) => { const k = Math.sin(W.t * TAU / e.per + e.ph); return [e.x + 8 + (e.dx || 0) * T * (k * .5 + .5), e.y + 8 + (e.dy || 0) * T * (k * .5 + .5)]; };
EN.saw = { kind: 'haz', make(e) { e.per = e.per || 3; e.ph = e.ph || 0; e.r = e.r || 11; }, upd(W, e, P) { const [x, y] = sawPos(W, e); hz(W, x, y, e.r - 1.5, P, 'saw'); } };
EN.skipper = {                                      // leaps out of lava / water / pits
  kind: 'foe', w: 13, h: 13, stomp: 0, dash: 0, fire: 0, frz: 1, pts: 200, make(e) { e.by = e.y + 8; e.hgt = (e.hgt || 5) * T; e.per = e.per || 2.6; e.ph = e.ph || 0; },
  upd(W, e) { const g = 560, v = Math.sqrt(2 * g * e.hgt), air = 2 * v / g, t = (foeT(W, e) + e.ph) % (Math.max(e.per, air + .5)); const y = t < air ? e.by - (v * t - g * t * t / 2) : e.by + 20; if (t < DT * 1.5 && Math.abs(W.P.x - e.x) < 20 * T) emit(W, 'splash', e.x + 6, e.by, { lava: 1, v: 120 }); e.vy = clamp((y - e.y) / DT, -400, 400); e.y = y; e.st = t < air ? 1 : 0; },
  contact(W, e, how) { return e.st === 0; },
};
EN.cannon = { kind: 'haz', make(e, L, c, r) { L.tiles[r * L.w + c] = HARD; e.per = e.per || 2.6; e.ph = e.ph || 0; }, upd(W, e, P) { const d = Math.abs(P.x - e.x), k = (W.t + e.ph) % e.per; if (k < DT && d > 2.5 * T && d < 20 * T) { const dir = e.d || faceP(e, P); spawn(W, 'bolt', e.x + 8 - 7 + dir * 12, e.y + 2, { dir, vx: dir * (e.sp || 112) }); emit(W, 'cannon', e.x + 8 + dir * 10, e.y + 8, { dir }); } } };
EN.bolt = { kind: 'foe', w: 14, h: 12, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200, upd(W, e, P) { e.x += e.vx * DT; e.tm += DT; if (e.tm > .15 && !freeAt(W, e.x + 2, e.y + 2, 10, 8)) { e.dead = 1; emit(W, 'puff', e.x + 7, e.y + 6); } if (Math.abs(e.x - P.x) > 30 * T) e.dead = 1; } };
EN.spit = { kind: 'haz', w: 8, h: 8, m: 1, upd(W, e) { e.vy += (e.g === undefined ? 620 : e.g) * DT; e.x += e.vx * DT; e.y += e.vy * DT; e.tm += DT; if (e.tm > .12 && !freeAt(W, e.x + 2, e.y + 2, 4, 4) || e.tm > 6) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { spit: 1 }); } }, hit(W, e, P) { if (P.dashT > 0 || P.over > 0) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { spit: 1 }); return; } if (hurt(W, 'spit', e.x + 4)) e.dead = 1; } };
const LZD = { D: [0, 1], U: [0, -1], R: [1, 0], L: [-1, 0] };
EN.laser = {
  kind: 'haz', make(e, L, c, r) { L.tiles[r * L.w + c] = HARD; e.d = e.d || 'D'; e.per = e.per || 3; e.on = e.on || 1.2; e.ph = e.ph || 0; e.c = c; e.r = r; e.len = 0; },
  upd(W, e, P) {
    const [dx, dy] = LZD[e.d]; let n = 0; const far = W.L.def && W.L.def.world < 9 && W.L.def.num < 5 ? 24 : 40; while (n < far && !sol(W, e.c + dx * (n + 1), e.r + dy * (n + 1)) && e.r + dy * (n + 1) < W.h && e.r + dy * (n + 1) >= 0) n++; e.len = n;
    const k = (W.t + e.ph) % e.per, st = k < e.on ? 2 : k > e.per - .55 ? 1 : 0; if (st !== e.st) { if (Math.abs(P.x - e.x) < 16 * T) emit(W, st === 2 ? 'laser' : 'laserOff', e.x + 8, e.y + 8, { st }); e.st = st; }
    if (st === 2) { const x0 = dx < 0 ? e.x - n * T : dx > 0 ? e.x + T : e.x + 5, y0 = dy < 0 ? e.y - n * T : dy > 0 ? e.y + T : e.y + 5; if (boxHit(P, { x: x0, y: y0, w: dx ? n * T : 6, h: dy ? n * T : 6 }, 0)) hurt(W, 'laser', e.x + 8); }
  },
};
EN.icicle = {
  kind: 'haz', w: 10, h: 16, m: 2, make(e) { e.by = e.y; },
  upd(W, e, P) {
    if (e.st === 0) { if (Math.abs(P.x - e.x) < 22 && P.y > e.y && P.y < e.y + 13 * T) { e.st = 1; e.tm = 0; emit(W, 'crackle', e.x + 5, e.y); } }
    else if (e.st === 1) { e.tm += DT; if (e.tm > .38) { e.vy = Math.min(e.vy + 900 * DT, 340); e.y += e.vy * DT; if (!freeAt(W, e.x + 2, e.y + 10, 6, 6) || e.y > W.h * T) { e.st = 2; e.tm = 0; emit(W, 'shatter', e.x + 5, e.y + 12, { w: 10, h: 14 }); } } }
    else { e.tm += DT; if (e.tm > 3.5) { e.st = 0; e.y = e.by; e.vy = 0; e.py = e.y; } }
  },
  hit(W, e, P) { if (e.st === 1 && e.vy > 0 || e.st === 0) hurt(W, 'icicle', e.x + 5); },
};
// ---------------------------------------------------------------- PLATFORMS (one-way tops)
EN.plat = {                                         // w tiles; dx,dy travel in tiles; per seconds; mode sin|ride|drop|loop|circ
  kind: 'plat', h: 8, make(e, L, c, r) { e.n = e.n || 3; e.w = e.n * T; e.x = c * T; e.y = r * T; e.bx = e.x; e.by = e.y; e.dx = (e.dx || 0) * T; e.dy = (e.dy || 0) * T; e.per = e.per || Math.max(2.4, Math.hypot(e.dx, e.dy) / 26); e.ph = e.ph || 0; e.mode = e.mode || 'sin'; e.k = 0; },
  upd(W, e, P) {
    if (e.mode === 'sin') { const k = .5 - .5 * Math.cos(W.t * TAU / e.per + e.ph * TAU); e.x = e.bx + e.dx * k; e.y = e.by + e.dy * k; }
    else if (e.mode === 'loop') { const k = (W.t / e.per + e.ph) % 1; const nx = e.bx + e.dx * k, ny = e.by + e.dy * k; if (Math.abs(nx - e.x) + Math.abs(ny - e.y) > 24) { e.px = nx; e.py = ny; if (P.ride === e.id) P.ride = 0; } e.x = nx; e.y = ny; e.fade = Math.min(k, 1 - k) * 12; }
    else if (e.mode === 'circ') { const a = W.t * e.sp + e.ph; e.x = e.bx + Math.cos(a) * e.r - e.w / 2; e.y = e.by + Math.sin(a) * e.r; }
    else if (e.mode === 'ride') { const on = P.ride === e.id; e.idle = on ? 0 : (e.idle || 0) + DT; const v = (e.spd || 62) / Math.hypot(e.dx, e.dy) * DT; if (on) e.st = 1; if (e.idle > 2.2) e.st = 0; e.k = clamp(e.k + (e.st ? v : -v * 1.5), 0, 1); e.x = e.bx + e.dx * e.k; e.y = e.by + e.dy * e.k; }
    else if (e.mode === 'drop') { if (P.ride === e.id) e.vy = Math.min(e.vy + 260 * DT, 95); else e.vy = toward(e.vy, e.y > e.by ? -45 : 0, 300 * DT); e.y = Math.max(e.by, e.y + e.vy * DT); if (e.y > W.h * T + 40) { e.y = e.by; e.vy = 0; e.py = e.y; } }
  },
};
EN.gear = { kind: 'deco', make(e, L, c, r, add) { e.r = (e.r || 3) * T; e.n = e.n || 4; e.sp = e.sp || .75; e.pw = e.pw || 2; for (let k = 0; k < e.n; k++) { const q = add('plat', c, r, { n: e.pw, mode: 'circ', sp: e.sp, ph: k / e.n * TAU, per: 1, gear: 1 }); q.r = e.r; q.bx = c * T + 8; q.by = r * T + 8; } e.wake = 40 * T; } };
EN.crumble = {
  kind: 'plat', h: 8, make(e, L, c, r) { e.n = e.n || 1; e.w = e.n * T; e.x = c * T; e.y = r * T; e.by = e.y; },
  land(W, e) { if (e.st === 0) { e.st = 1; e.tm = 0; emit(W, 'crumble', e.x + e.w / 2, e.y); } },
  upd(W, e, P) { if (e.st === 1) { e.tm += DT; if (e.tm > (e.hold || .55)) { e.st = 2; e.tm = 0; e.vy = 0; if (P.ride === e.id) P.ride = 0; e.off = 1; } } else if (e.st === 2) { e.vy += 600 * DT; e.y += e.vy * DT; e.tm += DT; if (e.tm > 2.6) { e.st = 0; e.y = e.by; e.py = e.y; e.off = 0; emit(W, 'regrow', e.x + e.w / 2, e.y); } } },
};
EN.floe = { kind: 'plat', w: 44, h: 8, upd(W, e, P) { e.tm += DT; if (P.ride === e.id) e.sink = Math.min((e.sink || 0) + DT * 8, 3); else e.sink = Math.max(0, (e.sink || 0) - DT * 8); e.y = e.by + e.sink; if (e.tm > 7) { e.off = 1; e.dead = 1; emit(W, 'shatter', e.x + 22, e.y + 4, { w: 40, h: 8 }); } } };
// ---------------------------------------------------------------- TRIGGERS
EN.spring = {
  kind: 'trig', w: 16, h: 12, m: 0, upd(W, e) { if (e.tm > 0) e.tm -= DT; },
  hit(W, e, P) { if (P.vy < 0 && !e.vx0 || e.tm > .3 || P.py + 15 > e.y + 9 && P.vy < 200) return; const hi = P.pin & IN.J || P.pound === 2; e.tm = .35; P.y = Math.min(P.y, e.y - 15); P.vy = -(hi ? PH.springHi : PH.spring) * (e.pw || 1); if (e.vx0) { P.vx = e.vx0; P.lock = .25; } P.dashN = dashMax(W); P.jets = 1; P.ground = 0; P.jumping = 0; P.cut = 0; P.pound = 0; P.ride = 0; P.dashT = 0; P.lastWall = 0; P.coy = 0; if (W.combo > 0 || !P.ground) W.comboT = Math.max(W.comboT, .9); W.streak++; emit(W, 'spring', e.x + 8, e.y, { hi, n: W.combo }); },
};
EN.orb = { kind: 'trig', w: 14, h: 14, m: -2, upd(W, e) { if (e.tm > 0) { e.tm -= DT; if (e.tm <= 0) emit(W, 'orbBack', e.x + 7, e.y + 7); } }, hit(W, e, P) { if (e.tm > 0 || P.ground) return; e.tm = 2.6; P.dashN = dashMax(W); P.jets = 1; if (P.dashT <= 0) { P.vy = P.grav < 0 ? Math.max(P.vy, 170) : Math.min(P.vy, -170); P.pound = 0; P.cut = 0; } P.lastWall = 0; addCombo(W, 'orb', e.x + 7, e.y + 7, 50, 3); emit(W, 'orb', e.x + 7, e.y + 7); } };
EN.launcher = { kind: 'trig', w: 24, h: 24, m: 4, make(e) { if (e.vx0 === undefined) e.vx0 = 260; if (e.vy0 === undefined) e.vy0 = -420; e.lk = e.lk || .45; }, upd(W, e) { if (e.tm > 0) e.tm -= DT; }, hit(W, e, P) { if (e.tm > 0) return; e.tm = 1; P.st = 'launch'; P.sT = 0; P.fx = e.x + 7; P.fy = e.y + 4; P.tx = e.vx0; P.ty = e.vy0; P.tl = e.lk; P.dashT = 0; P.pound = 0; P.ride = 0; P.ground = 0; P.hook = P.rail = P.roll = 0; P.face = sgn(e.vx0) || P.face; emit(W, 'load', e.x + 12, e.y + 12); } };
EN.bud = { kind: 'trig', w: 16, h: 14, upd(W, e) { if (e.tm > 0) e.tm -= DT; }, hit(W, e, P) { if (e.tm > 0) return; if (P.vy > 0 && P.py + 15 <= e.y + 8 || P.dashT > 0) { e.tm = .5; W.bloomT = e.dur || W.L.def.bloom || 8; if (P.dashT <= 0) { bounceOff(W, P, e.y); P.vy = -PH.stomp; } emit(W, 'bloom', e.x + 8, e.y, { d: W.bloomT }); } } };
// a lantern lights when you pass it: on foot, in the air up to 7 tiles above it with nothing solid between, or swimming. The respawn point is always at its foot
EN.check = {
  kind: 'trig', w: 16, h: 32, make(e) { e.wake = 60 * T; },
  upd(W, e, P) {
    if (e.st || P.st !== 'play' || W.state !== 'play' || Math.abs(P.x - e.x - 3) > 22 || P.y > e.y + 31 || P.y < e.y - 7 * T) return;
    for (let c = Math.floor((e.x + 8) / T), r = Math.floor((P.y + 7) / T); r * T < e.y; r++) if (sol(W, c, r)) return;
    e.st = 1; W.cpd = { ...W.cpd, [e.id]: 1 }; W.cp = { x: e.x + 3, y: e.y + 17, n: W.cp.n + 1 }; P.sx = W.cp.x; P.sy = W.cp.y; if (P.hp < W.maxHp) P.hp++; getCoins(W, 5, e.x + 8, e.y, 1); emit(W, 'check', e.x + 8, e.y + 4);
  },
  init(W, e) { if (W.cpd && W.cpd[e.id]) e.st = 1; }
};
EN.goal = { kind: 'trig', w: 16, h: 16, make(e) { e.wake = 60 * T; }, upd(W, e, P) { const gy = e.y + e.h; if (P.st === 'play' && P.x + 5 > e.x + 4 && P.x < e.x + 40 && P.y + 15 <= gy + 4 && P.y > gy - 15 * T) { const h = clamp((gy - P.y - 15) / (8 * T), 0, 1); winStage(W, e.secret, h); } } };
EN.relic = { kind: 'relic', w: 16, h: 16, m: -1, make(e) { e.wake = 40 * T; }, hit(W, e, P) { if (e.got) return; e.got = 1; W.relics |= 1 << e.i; W.score += 2000; addCombo(W, 'relic', e.x + 8, e.y + 8, 500, 14); getCoins(W, 10, e.x + 8, e.y, 1); emit(W, 'relic', e.x + 8, e.y + 8, { i: e.i, again: e.ghost }); } };
EN.item = {
  kind: 'trig', walker: 1, w: 14, h: 14, m: -1,
  upd(W, e, P) { e.tm += DT; if (e.still) return; if (e.tm < .25 && e.vy < 0) { e.vy += 500 * DT; if (moveY(W, e, e.vy * DT)) e.vy = 0; return; } const b = moveX(W, e, e.vx * DT); if (b) e.vx = -e.vx; e.vy = Math.min(e.vy + 700 * DT, 200); const inW = liqAt(W, e.x + 7, e.y + 7) === WATER; if (inW) e.vy = Math.min(e.vy, 30); if (moveY(W, e, e.vy * DT) > 0) { e.vy = -90; } if (e.tm > 14) e.dead = 1; },
  hit(W, e, P) { if (!e.still && e.tm < .18) return; e.dead = 1; givePower(W, e.k); },
};
EN.spark = { kind: 'trig', w: 9, h: 9, m: -3, upd(W, e, P) { e.tm += DT; e.vy = Math.min(e.vy + 620 * DT, 240); if (W.fever > 0 && e.tm > .4) { const dx = P.x - e.x, dy = P.y + 3 - e.y, d = Math.hypot(dx, dy) || 1; if (d < 110) { e.vx = dx / d * 220; e.vy = dy / d * 220; e.x += e.vx * DT; e.y += e.vy * DT; return; } } if (moveX(W, e, e.vx * DT)) e.vx *= -.6; const r = moveY(W, e, e.vy * DT); if (r > 0) { e.vy *= -.55; e.vx *= .8; } else if (r < 0) e.vy = 0; if (e.tm > 6) e.dead = 1; }, hit(W, e) { if (e.tm < .25) return; e.dead = 1; coinPickup(W, 1, e.x + 4, e.y + 4); } };
EN.sign = { kind: 'trig' };
EN.lamp = { kind: 'deco' };
EN.start = { kind: 'deco', w: 10, h: 15 };
// pipes: 2 tiles wide, auto-extend down to ground. opts: to:'id' (another pipe's name), name, warp:'4-1', plant:1
EN.pipe = {
  kind: 'trig', w: 32, h: 16,
  make(e, L, c, r, add) {
    e.x = c * T; e.y = r * T; e.k = 'pipe';
    for (let q = r; q < L.h && !(TF[L.tiles[q * L.w + c]] & F_SOL && q > r); q++) { L.tiles[q * L.w + c] = PIPE; L.tiles[q * L.w + c + 1] = PIPE; e.len = q - r + 1; }
    if (e.plant) { const s = add('snap', c, r, {}); s.x = c * T + 9; s.y = r * T - 20; s.by = s.y; }
  },
  upd(W, e, P) { if ((e.to || e.warp) && P.st === 'play' && P.ground && (P.pin & IN.D) && !P.nd && Math.abs(P.y + 15 - e.y) < 2 && P.x > e.x + 3 && P.x + 10 < e.x + 29) enter(W, e, P, 1); },
};
EN.door = {
  kind: 'trig', w: 20, h: 30, make(e, L, c, r) { e.k = 'door'; },
  hit(W, e, P) { if ((e.to || e.warp) && (P.ground || P.swim) && (P.pin & IN.U) && !P.nd && P.x + 5 > e.x && P.x + 5 < e.x + 20) enter(W, e, P, 0); },
};
function enter(W, e, P, pd) {
  P.st = 'pipe'; P.sT = 0; P.nd = 1; P.warped = 0; P.pd = pd; P.x = e.x + e.w / 2 - 5; P.vx = P.vy = 0; P.dashT = P.pound = 0; P.ride = P.hook = P.rail = P.roll = 0; P.stage = e.warp || null; P.inv = 1; P.ground = 1;
  if (!e.warp) { const q = W.L.ents.find(o => (o.t === 'pipe' || o.t === 'door') && o.name === e.to); if (!q) throw new Error(W.id + ': pipe target missing ' + e.to); P.tx = q.x + q.w / 2 - 5; P.ty = q.t === 'pipe' ? q.y - 15 : q.y + q.h - 15; P.td = q.t === 'pipe' ? 'D' : 'O'; }
  emit(W, 'pipe', P.x + 5, P.y + 8, { door: !pd });
}
// ---------------------------------------------------------------- PLAYER SHOTS
EN.shot = {
  kind: 'shot', w: 8, h: 8,
  upd(W, e, P) {
    e.tm += DT; const fr = e.k === 'frost', inW = liqAt(W, e.x + 4, e.y + 4);
    e.vy += (fr ? 90 : 640) * DT;
    if (inW && fr && !e.nof) { const r = Math.floor((e.y + 4) / T), c = Math.floor((e.x + 4) / T); if (!liqAt(W, e.x + 4, (r - 1) * T + 8)) { let q = 0; for (const o of W.ents) if (o.t === 'floe') q++; if (q < 3) { spawn(W, 'floe', c * T - 14, r * T + 1, { by: r * T + 1 }); emit(W, 'freeze', e.x, e.y, { floe: 1 }); } e.dead = 1; return; } }
    if (inW === LAVA) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { k: e.k }); return; }
    if (inW) e.vy = toward(e.vy, 0, 900 * DT);
    if (moveX(W, e, e.vx * DT)) { const c = Math.floor((e.vx > 0 ? e.x + 9 : e.x - 1) / T), r = Math.floor((e.y + 4) / T); if (!fr) breakTile(W, c, r, 'shot') || breakTile(W, c, r + 1, 'shot'); e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { k: e.k }); return; }
    const m = moveY(W, e, e.vy * DT); if (m > 0) { if (fr) { if (++e.st > 2) e.dead = 1; e.vy = -90; } else e.vy = -165; } else if (m < 0) e.vy = 40;
    if (e.tm > 1.7) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { k: e.k }); return; }
    for (const o of W.ents) if (o.aw && !o.dead && boxHit(e, o, -1)) {
      const df = EN[o.t]; if (df.shot && df.shot(W, o, e, P)) { e.dead = 1; return; }
      if (df.kind === 'boss') { if (df.contact(W, o, e.k === 'frost' ? 'frost' : 'shot', P)) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { k: e.k }); return; } }
      else if (df.kind === 'foe' && o.fz <= 0 && !(o.t === 'sunspore' && o.st === 4)) {
        if (df.contact && (o.t === 'snap' || o.t === 'skipper') && df.contact(W, o, 'x', P)) continue;
        e.dead = 1; if (fr && df.frz) { o.fz = 7; if (o.t !== 'bolt') o.vx = 0; o.vy = 0; W.score += 50; addCombo(W, 'freeze', o.x + o.w / 2, o.y, 50, 3); emit(W, 'freeze', o.x + o.w / 2, o.y + o.h / 2, { w: o.w, h: o.h }); }
        else if (!fr && df.fire) killFoe(W, o, 'plasma'); else emit(W, 'clank', e.x, e.y); return;
      }
    }
  },
};
