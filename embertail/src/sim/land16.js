// ============================================================================
// sim/land16.js : world 16, THE FIRST FLAME (theme sun)
//   foes     emberling (follows) · sunspore (bursts) · ashknight (slashes) · flarebat (swoops)
//   captain  capRegent, the Ash Regent · guardian bossCinderless, the Fire That Forgot
// One rule runs through this land: what burns bright hurts, and whatever has just spent its fire is grey, harmless and yours for the taking.
// Cheat sheet for level authors and artists: docs/land_sun.md
// ============================================================================
const sunPy = (W, P) => MIR ? W.h * T - P.y - P.h : P.y;               // the hero's top as seen by a walker on the ceiling
function sunHurt(W, src, x) { const m = MIR; MIR = 0; const r = hurt(W, src, x); MIR = m; return r; }
function sunClear(W, x0, y0, x1, y1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 7)); for (let k = 0; k <= n; k++) if (!freeAt(W, x0 + (x1 - x0) * k / n - 1, y0 + (y1 - y0) * k / n - 1, 2, 2)) return 0; return 1; }
const sunAbove = (e, P) => P.grav < 0 ? P.vy < e.vy + 20 && P.py >= e.py + e.h - Math.max(6, e.h * .5) && !P.ground : P.vy > e.vy - 20 && P.py + 15 <= e.py + Math.max(6, e.h * .5) && !P.ground;   // coming down on it?

// ---------------------------------------------------------------- EMBERLING  a lost ember. It follows you, moves into the first cold brazier it finds, and goes off like a cracker when you dash through it
// st 0 asleep at home · 1 following · 2 startled, swelling (.5 s) · 3 flaring (.3 s, radius e.fl) · 4 spent and grey (2 s) · 5 flying into a brazier
EN.emberling = {
  kind: 'foe', big: 1, w: 10, h: 10, stomp: 0, dash: 0, fire: 0, frz: 1, pts: 50,
  make(e) { e.y -= 4; e.by = e.y; e.rg = e.rg || 5; e.seek = e.seek || 4; e.fl = e.fl || 28; e.sp = e.sp || 175; },
  upd(W, e, P) {
    e.tm += DT; const cx = e.x + 5, cy = e.y + 5, dx = P.x + 5 - cx, dy = P.y + 7 - cy, d = Math.hypot(dx, dy), go = (x, y, v, a) => { const X = x - cx, Y = y - cy, D = Math.hypot(X, Y) || 1, k = Math.min(v, D * 7); e.vx = toward(e.vx, X / D * k, a * DT); e.vy = toward(e.vy, Y / D * k, a * DT); e.x += e.vx * DT; e.y += e.vy * DT; return D; };
    if (e.st === 0) { e.y = e.by + Math.sin(foeT(W, e) * 2 + e.id) * 2; if (d < e.rg * T && P.st === 'play') { e.st = 1; e.tm = 0; e.wake = 1e9; e.vx = e.vy = 0; emit(W, 'orbBack', cx, cy); } return; }
    if (e.st === 1) {
      if (d > 22 * T) { e.x = P.x; e.y = P.y - 14; e.vx = e.vy = 0; emit(W, 'orbBack', e.x + 5, e.y + 5); return; }                  // it comes along through doors, pipes and portals
      let n = 0; for (const o of W.ents) if (o.t === 'emberling' && o.st === 1 && o.id < e.id) n++;                                 // several of them queue up behind you
      go(P.x + 5 - P.face * (13 + n * 13), P.y - 12 * P.grav + (P.grav < 0 ? 15 : 0) + Math.sin(W.t * 3 + e.id) * 3, e.sp + Math.max(0, d - 60) * 1.5, 900); e.dir = P.face;
      if (e.tm > .3) { let b = null, bd = e.seek * T; for (const o of W.ents) if (o.t === 'brazier' && !o.st && o.aw && !o.dead) { const q = Math.hypot(o.x + 8 - cx, o.y + 4 - cy); if (q < bd && sunClear(W, cx, cy, o.x + 8, o.y + 2)) { bd = q; b = o; } } if (b) { e.st = 5; e.tm = 0; e.b = b.id; } }
    } else if (e.st === 2) { e.vx = toward(e.vx, 0, 700 * DT); e.vy = toward(e.vy, 0, 700 * DT); e.x += e.vx * DT; e.y += e.vy * DT; if (e.tm > .5) { e.st = 3; e.tm = 0; sunFlare(W, e, P); } }
    else if (e.st === 3) { if (e.tm < .2 && P.st === 'play') hz(W, cx, cy, e.fl, P, 'flare'); if (e.tm > .3) { e.st = 4; e.tm = 0; } }
    else if (e.st === 4) { e.y += Math.sin(e.tm * 9) * 8 * DT; if (e.tm > 2) { e.st = 1; e.tm = 0; e.vx = e.vy = 0; emit(W, 'orbBack', cx, cy); } }
    else {
      const b = W.ents.find(o => o.id === e.b); if (!b || b.st || b.dead || e.tm > 4) { e.st = 1; e.tm = 0; return; }
      if (go(b.x + 8, b.y + 3, 150, 700) < 6) { lightUp(W, b); if (e.keep) { e.st = 1; e.tm = 0; } else e.dead = 1; }              // home at last
    }
  },
  contact(W, e, how, P) { if ((how === 'dash' || how === 'pound') && (e.st === 1 || e.st === 5 || e.st === 0)) sunStartle(W, e); return 1; },
  shot(W, e, s) { if (s.k === 'frost') return 0; if (e.st < 2 || e.st === 5) sunStartle(W, e); return 1; },
};
function sunStartle(W, e) { e.st = 2; e.tm = 0; e.wake = 1e9; e.vx *= .2; e.vy *= .2; emit(W, 'snort', e.x + 5, e.y + 5); }
function sunFlare(W, e, P) {                         // kills foes, lights braziers, breaks brick and cracked wall: a friend and a firework
  const x = e.x + 5, y = e.y + 5, r = e.fl; emit(W, 'flare', x, y, { r }); emit(W, 'thud', x, y, { big: 1 });
  for (const o of W.ents) if (o !== e && o.aw && !o.dead) { const k = EN[o.t]; if (Math.hypot(clamp(x, o.x, o.x + o.w) - x, clamp(y, o.y, o.y + o.h) - y) > r) continue; if (k.kind === 'foe' && !k.big) killFoe(W, o, 'flare'); else if (o.t === 'brazier') lightUp(W, o); else if (o.t === 'emberling' && (o.st < 2 || o.st === 5)) sunStartle(W, o); }
  for (let R = Math.floor((y - r) / T); R <= Math.floor((y + r) / T); R++) for (let C = Math.floor((x - r) / T); C <= Math.floor((x + r) / T); C++) if (C >= 0 && R >= 0 && C < W.w && R < W.h && Math.hypot(clamp(x, C * T, C * T + T) - x, clamp(y, R * T, R * T + T) - y) < r * .8) breakTile(W, C, R, 'shell');
}

// ---------------------------------------------------------------- SUNSPORE  a seed that swells and bursts into a ring of sparks. Pop it before it does and it throws you up
// st 0 ripe and calm · 1 swelling (.9 s; e.a = where the first spark will fly) · 3 a tiny seed again (.8 s, harmless) · 4 popped, growing back (only with back)
EN.sunspore = {
  kind: 'foe', dyn: 1, w: 14, h: 14, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 150,
  make(e) { e.y -= 1; e.bx = e.x; e.by = e.y; e.per = Math.max(2.4, e.per || 3.2); e.ph = e.ph || 0; e.n = e.n || 4; e.rg = e.rg || 4; e.v = e.v || 100; e.ax = e.ax || 0; if (e.ay === undefined) e.ay = .3; e.sp = e.sp || 1.1; e.a0 = (e.a || 0) * Math.PI / 180; e.a = e.a0; e.t0 = 0; e.k = 0; },
  upd(W, e, P) {
    const ft = foeT(W, e), w = ft * e.sp + e.ph * 2, x = e.bx + Math.sin(w) * e.ax * T, y = e.by + Math.sin(e.ax ? w * 1.7 : w * 1.6) * e.ay * T; e.vy = clamp((y - e.y) / DT, -90, 90); e.x = x; e.y = y; e.tm += DT;
    if (e.st === 4) { if (e.tm > e.back) { e.st = 3; e.tm = 0; e.t0 = ft + e.ph; emit(W, 'orbBack', x + 7, y + 7); } return; }
    const t = (ft + e.ph - e.t0) % e.per, st = t < .8 ? 3 : t > e.per - .9 ? 1 : 0; if (st === e.st) return;
    if (e.st === 1 && e.tm > .5) {                   // never a burst without the swelling before it
      if (Math.abs(P.x - x) < 24 * T) for (let k = 0; k < e.n; k++) { const a = e.a + k / e.n * TAU; spawn(W, 'sunspark', x + 3 + Math.cos(a) * 7, y + 3 + Math.sin(a) * 7, { vx: Math.cos(a) * e.v, vy: Math.sin(a) * e.v, life: e.rg * T / e.v }); }
      emit(W, 'burst', x + 7, y + 7, { n: e.n }); emit(W, 'crackle', x + 7, y + 7); if (e.alt) e.a = e.a0 + (++e.k & 1) * Math.PI / e.n;
    }
    e.st = st; e.tm = 0; if (st === 1) emit(W, 'tick', x + 7, y + 7);
  },
  contact(W, e, how, P) {
    if (e.st > 2) return 1; const top = how === 'stomp' || how === 'pound'; if (how === 'touch') return 0;
    if (e.back) { e.st = 4; e.tm = 0; addCombo(W, top ? 'stomp' : how === 'dash' ? 'dash' : 'over', e.x + 7, e.y + 7, 100, 5); emit(W, 'pop', e.x + 7, e.y + 7, { c: 0, hi: P.pin & IN.J }); if (how === 'dash') P.dashN = dashMax(W); }
    else { if (!top) return 0; killFoe(W, e, how); emit(W, 'pop', e.x + 7, e.y + 7, { c: 0, hi: P.pin & IN.J }); }
    if (top) { bounceOff(W, P, e.y); P.vy *= 1.12; } return 1;
  },
  shot(W, e) { return e.st > 2 ? 0 : e.back ? (e.st = 4, e.tm = 0, addCombo(W, 'plasma', e.x + 7, e.y + 7, 100, 5), emit(W, 'pop', e.x + 7, e.y + 7, { c: 0 }), 1) : 0; },
};
// a spark: flies straight, dies on walls or after e.life seconds. A dash swats it. g = pull of gravity (0), used by the guardian, too
EN.sunspark = {
  kind: 'haz', w: 8, h: 8, m: 1,
  upd(W, e) { e.tm += DT; if (e.g) e.vy = clamp(e.vy + e.g * DT, -230, 230); e.x += e.vx * DT; e.y += e.vy * DT; if (e.tm > (e.life || 5) || e.tm > .06 && !freeAt(W, e.x + 2, e.y + 2, 4, 4)) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { spit: 1 }); } },
  hit(W, e, P) { if (P.dashT > 0 || P.over > 0 || P.roll > 0) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { spit: 1 }); return; } if (hurt(W, 'spark', e.x + 4)) e.dead = 1; },
};

// ---------------------------------------------------------------- ASHKNIGHT  one slow, wide blow. While the sword is up it guards his head and his front; once it is stuck in the ground he is nobody
// st 0 on patrol · 1 lifting the sword (.6 s, direction locked) · 2 the slash (.2 s, e.rch px in front, 34 px high) · 3 sword stuck, open (1.3 s, harmless) · 4 pulling it out (.35 s)
EN.ashknight = {
  kind: 'foe', walker: 1, w: 16, h: 22, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 300,
  make(e) { if (e.d) e.dir = e.d; e.tell = Math.max(.45, e.tell || .6); e.open = e.open || 1.3; e.see = e.see || 4.5; e.rch = e.rch || 44; e.cd = 0; e.tn = 0; },
  upd(W, e, P) {
    e.tm += DT; if (e.cd > 0) e.cd -= DT; const cx = e.x + 8, py = sunPy(W, P), dx = P.x + 5 - cx, ad = Math.abs(dx), f = sgn(dx) || e.dir;
    if (e.st === 0) {
      if (e.post) { fallE(W, e); e.vx = 0; } else walk(W, e, e.sp || 24, 1);
      if (P.st !== 'play' || ad > e.see * T || py + 15 < e.y - 26 || py > e.y + 34 || !sunClear(W, cx, e.y + 8, P.x + 5, py + 8)) { e.tn = 0; return; }
      if (f !== e.dir) { e.tn += DT; if (e.tn > .35) { e.dir = f; e.tn = 0; } return; }
      if (e.gr && e.cd <= 0 && ad < Math.min(e.see * T, e.rch + 34)) { e.st = 1; e.tm = 0; e.vx = 0; emit(W, 'snort', cx, e.y); }
    } else {
      fallE(W, e);
      if (e.st === 1) { if (e.tm > e.tell) { e.st = 2; e.tm = 0; emit(W, 'slash', cx + e.dir * 22, e.y + 8, { d: e.dir }); emit(W, 'dash', cx + e.dir * 10, e.y + 6, { dx: e.dir, dy: 1 }); } }
      else if (e.st === 2) {
        if (e.tm < .16 && P.st === 'play' && boxHit({ x: P.x, y: py, w: 10, h: 15 }, { x: e.dir > 0 ? cx : cx - e.rch, y: e.y - 12, w: e.rch, h: 34 }, 2) && sunClear(W, cx, e.y + 10, P.x + 5, py + 8)) sunHurt(W, 'sword', cx);
        if (e.tm > .2) { e.st = 3; e.tm = 0; emit(W, 'thud', cx + e.dir * (e.rch - 6), e.y + 20); }
      } else if (e.st === 3) { if (e.tm > e.open) { e.st = 4; e.tm = 0; } }
      else if (e.tm > .35) { e.st = 0; e.tm = 0; e.cd = e.wait || .5; }
    }
  },
  contact(W, e, how, P) {
    if (how === 'over' || how === 'pound') return 0; const up = e.st === 1 || e.st === 2;
    if (how === 'stomp' && up) { bounceOff(W, P, e.y); P.vx = (faceP(e, P)) * 110; emit(W, 'clank', P.x + 5, P.y + 14); return 1; }
    if (how === 'dash' && e.st < 3 && faceP(e, P) === e.dir && !sunAbove(e, P)) { P.dashT = 0; P.vx = e.dir * 180; P.vy = -120 * P.grav; P.lock = .15; emit(W, 'clank', e.x + 8 + e.dir * 8, e.y + 8); return 1; }
    return how === 'touch' && e.st > 2;
  },
};

// ---------------------------------------------------------------- FLAREBAT  sleeps in the light. It draws its whole flight in the air first, then flies exactly that line, and flutters home burnt out
// st 0 hanging · 1 drawing the curve (.65 s) · 2 diving along it · 3 burnt out, fluttering home (harmless) · 4 it met a wall: dazed on the floor (1.5 s, harmless)
const sunCurve = (e, u) => { const v = 1 - u; return [v * v * e.x0 + 2 * u * v * e.cx + u * u * e.x2, v * v * e.y0 + 2 * u * v * e.cy + u * u * e.y2]; };   // centre of the bat at u 0..e.u1 (drawn by the artist, flown by the bat)
EN.flarebat = {
  kind: 'foe', w: 16, h: 12, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 250,
  make(e) { e.y -= 4; e.hx = e.x; e.hy = e.y; e.rg = e.rg || 6.5; e.tell = Math.max(.45, e.tell || .65); e.dur = Math.max(.8, e.dur || 1.05); e.wait = e.wait || .9; e.u = 0; e.u1 = 1; e.tm = .4; },
  upd(W, e, P) {
    e.tm += DT; const cx = e.x + 8, cy = e.y + 6;
    if (e.st === 0) {
      e.vy = 0; const dx = P.x + 5 - cx, dy = P.y + 8 - cy; e.dir = sgn(dx) || 1;
      if (e.tm < e.wait || P.st !== 'play' || Math.abs(dx) > e.rg * T || dy < 20 || dy > 9 * T || !sunClear(W, cx, cy + 6, P.x + 5, P.y + 8)) return;
      const tx = P.x + 5 + clamp(P.vx * .2, -26, 26), s = Math.max(44, Math.abs(tx - cx)), ty = P.y + 7; e.dir = sgn(tx - cx) || 1; e.x0 = cx; e.y0 = cy; e.x2 = cx + e.dir * s * 2; e.y2 = cy + 4; e.cx = cx + e.dir * s; e.cy = 2 * ty - cy - 2;
      e.u1 = 1; for (let k = 1; k <= 30; k++) { const [x, y] = sunCurve(e, k / 30); if (!freeAt(W, x - 6, y - 4, 12, 8)) { e.u1 = (k - 1) / 30; break; } }
      if (e.u1 < .3) { e.tm = e.wait - .3; return; } e.st = 1; e.tm = 0; e.u = 0; emit(W, 'screech', cx, cy);
    } else if (e.st === 1) { if (e.tm > e.tell) { e.st = 2; e.tm = 0; emit(W, 'dash', cx, cy, { dx: e.dir, dy: 1, air: 1 }); } }
    else if (e.st === 2) {
      e.u = Math.min(e.u1, e.u + DT / e.dur * Math.min(1, .45 + e.tm * 3)); const [x, y] = sunCurve(e, e.u); e.vx = (x - cx) / DT; e.vy = clamp((y - cy) / DT, -300, 300); e.x = x - 8; e.y = y - 6;
      if (e.u >= e.u1) { e.tm = 0; if (e.u1 < 1) { e.st = 4; e.vy = -70; e.vx = -e.dir * 30; e.gr = 0; emit(W, 'thud', x + e.dir * 8, y, { big: 1 }); } else { e.st = 3; e.tm = 0; emit(W, 'snuff', x, y); } }
    } else if (e.st === 3) {
      e.u = Math.max(0, e.u - DT / (e.dur * 2.2)); const [x, y] = sunCurve(e, e.u), b = Math.sin(e.tm * 11) * 2.5, dx = clamp(x - cx, -140 * DT, 140 * DT), dy = clamp(y + b - cy, -140 * DT, 140 * DT); e.x += dx; e.y += dy; e.vy = clamp(dy / DT, -120, 120); e.dir = sgn(e.x0 - cx) || e.dir;
      if (e.u <= 0 && Math.hypot(e.x0 - e.x - 8, e.y0 - e.y - 6) < 4) { e.x = e.hx; e.y = e.hy; e.st = 0; e.tm = 0; e.vx = e.vy = 0; emit(W, 'orbBack', e.x + 8, e.y + 6); }
    } else { if (!e.gr) moveX(W, e, e.vx * DT); fallE(W, e); if (e.tm > (e.lie || 1.5)) { e.st = 3; e.tm = 0; } if (e.y > e.y0 + 14 * T) { e.st = 3; e.tm = 0; } }
  },
  contact(W, e, how) { return how === 'touch' && e.st > 2; },
};

// ---------------------------------------------------------------- shared by the two bosses of this land
// bossDmg with our own phase borders: phase = 1 + how many of the numbers in cuts the health has reached
function sunDmg(W, e, n, x, y, cuts) {
  const max = EN[e.t].hp, b0 = e.hp, h = (e.hp = e.left === undefined ? max : e.left) - n, p0 = e.ph; e.ph = clamp(1 + Math.floor((max - h) / max * 3 + .001), 1, 3);
  if (!bossDmg(W, e, n, x, y)) { e.ph = p0; e.hp = b0; return 0; } e.left = e.hp; let ph = 1; for (const c of cuts) if (e.hp <= c) ph++; e.ph = ph; e.newPh = 0;
  if (!e.dying && ph !== p0) { e.newPh = 1; emit(W, 'bossPhase', e.x + e.w / 2, e.y, { ph }); } return 1;
}
// Every light that burns melts a notch of the health bar, every light put out freezes it again: the bar shows how warm the hall is. e.left = the hits that really remain
const sunWarm = (e, n) => { if (e.left === undefined) e.left = EN[e.t].hp; if (!e.dying) e.hp = Math.max(.05, e.left - .2 * Math.min(n, 4)); };
const sunWipe = W => { for (const o of W.ents) if (!o.dead && (EN[o.t].wipe || o.boss === 1)) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, o.y + o.h / 2); } };
const sunBusy = (W, t) => { for (const o of W.ents) if (o.t === t && !o.dead) return 1; return 0; };
const sunFloor = W => arenaOf(W).y1 - 48;
function sunBounce(W, P, e, v = 300) { bounceOff(W, P, e.y); P.vy = -v * P.grav; P.vx = (P.x + 5 < e.x + e.w / 2 ? -1 : 1) * 120; P.lock = .12; }
const sunFire = P => P.dashT > 0 || P.over > 0 || P.pound === 2 || P.roll > 0;    // is the hero's flame bright enough to light something right now?
const sunVolt = (P, x, y) => P.pow === 'volt' && P.cd === .34 && Math.hypot(x - P.x - 5, y - P.y - 7) < 100 && (x - P.x - 5) * P.face > -14;   // lightning struck this very step

// ============================================================================
// THE ASH REGENT (captain, 16-4) 4 hp, two phases (2 + 2 hits).
// Somebody has to keep the hall in order until the fire comes home, and it has been him for a thousand years: he never hurries, never raises his voice, and puts out
// every light, because a light left burning is a waste. His weapon is a candle snuffer on a long pole.
// Three (then four) cold bowls stand in the hall. Light them (dash through, pound, plasma, volt); THREE burning at once warm the hall and he sinks to his knees = open.
//   S snuff     glides to a burning bowl, holds the snuffer over it .85/.7 s (a stomp on his crown makes him miss), then puts it out
//   W sweep     lifts the pole .8/.7 s, strikes the floor: an ash roller runs towards you and chokes every bowl on the floor (phase 2: both ways, and a second one .95 s later)
//   F cinders   raises a hand .5 s; marked columns, .9 s later ash clumps fall there
//   C curtain   (phase 2) draws a curtain over the part of the hall you stand in, four and a half tiles to either side of you: 1.5 s to walk out, then it comes down and snuffs every bowl behind it
// ============================================================================
ARENAS.capRegent = [`
##..........................##
#............................#
#............................#
#............................#
|............................|
|............................|
|............................|
|............................|
|............................|
|..=====..............=====..|
|............................|
|.............BE.............|
##############################
##############################
##############################`, { arena: 1, B: ['capRegent'], E: ['regthrone'] }];
const REG_BOWLS = [[[7, 12], [15, 12], [23, 12]], [[4.5, 9], [15, 12], [25.5, 9]], [[4.5, 9], [11, 12], [19, 12], [25.5, 9]], [[4.5, 9], [8, 12], [22, 12], [25.5, 9]]], REG_BURN = [0, 17, 16];   // tile column (middle), row of the ground under it · seconds a bowl burns
const REG_PAT = ['', 'WFW', 'CWFW'];
EN.regthrone = { kind: 'deco' };                   // art only: the empty throne in the middle of the hall
// a bowl. st 0 cold · 1 burning (e.tm seconds left, of e.max) · 2 sinking away (.5 s). It waits below (e.up < 0: only a glowing crack in the floor), then rises for .7 s (e.up 0..1) and can be lit
EN.regbowl = {
  kind: 'trig', w: 16, h: 18, m: -2, boss: 1,
  upd(W, e, P) {
    e.up = Math.min(1, (e.up || 0) + DT / (e.up < 0 ? 1 : .7)); if (e.st === 2) { e.tm += DT; if (e.tm > .5) e.dead = 1; return; }
    if (e.st === 1) { e.tm -= DT; if (e.tm <= 0) regSnuff(W, e); } else if (e.up >= 1 && sunVolt(P, e.x + 8, e.y + 4)) regLight(W, e);
  },
  hit(W, e, P) { if (e.up >= 1 && sunFire(P)) regLight(W, e); },
  shot(W, e, s) { if (e.st || e.up < 1 || s.k !== 'plasma') return 0; regLight(W, e); return 1; },
};
function regLight(W, e) { if (e.st || W.arena !== 1) return; const n = regLit(W) + 1; e.st = 1; e.max = e.tm = REG_BURN[clamp((bossOf(W) || {}).ph || 1, 1, 2)]; addCombo(W, 'light', e.x + 8, e.y + 6, 100, 5); emit(W, 'light', e.x + 8, e.y + 6, { n, all: Math.max(3, n) }); }
function regSnuff(W, e) { if (e.st !== 1) return; e.st = 0; e.tm = 0; emit(W, 'snuff', e.x + 8, e.y + 4); }
const regLit = W => { let n = 0; for (const o of W.ents) if (o.t === 'regbowl' && o.st === 1) n++; return n; };
function regSet(W, k) { const A = arenaOf(W); for (const o of W.ents) if (o.t === 'regbowl' && o.st < 2) { if (o.st === 1) emit(W, 'snuff', o.x + 8, o.y + 4); o.st = 2; o.tm = 0; } REG_BOWLS[clamp(k, 0, 3)].forEach(([c, r], i) => spawn(W, 'regbowl', A.x0 + c * T - 8, A.y0 + r * T - 18, { k: i, up: -1.7 - i * .2 })); emit(W, 'rumble', (A.x0 + A.x1) / 2, sunFloor(W)); }
EN.regash = { kind: 'haz', w: 16, h: 15, m: 3, boss: 1, wipe: 1, upd(W, e) { e.tm += DT; for (const o of W.ents) if (o.t === 'regbowl' && o.st === 1 && boxHit(e, o, 4)) regSnuff(W, o); if (moveX(W, e, e.vx * DT) || e.tm > 5) { e.dead = 1; emit(W, 'puff', e.x + 8, e.y + 8); } }, hit(W, e, P) { hurt(W, 'wave', e.x + 8); } };       // ash roller: chokes every bowl on the floor it runs over
EN.regcinder = {                                   // e.warn seconds marked (column and floor), then it falls
  kind: 'haz', w: 14, h: 14, m: 2, boss: 1, wipe: 1,
  upd(W, e) { const t0 = e.tm; e.tm += DT; if (e.tm < e.warn) return; if (t0 < e.warn) emit(W, 'crackle', e.x + 7, e.y); e.vy = Math.min(e.vy + 700 * DT, 310); e.y += e.vy * DT; if (e.y + 14 > sunFloor(W)) { e.dead = 1; emit(W, 'shatter', e.x + 7, e.y + 8, { w: 14, h: 12, rock: 1 }); } },
  hit(W, e) { if (e.tm > e.warn) hurt(W, 'rock', e.x + 7); },
};
EN.regcurtain = {                                  // e.w wide, whole height. st 0 drawn (threads, 1.5 s) · 1 falling (.45 s, hurts) · 2 settling (.4 s)
  kind: 'haz', w: 150, h: 192, m: 5, boss: 1, wipe: 1,
  upd(W, e) { e.tm += DT; if (e.st === 0 && e.tm > e.warn) { e.st = 1; e.tm = 0; emit(W, 'crush', e.x + e.w / 2, sunFloor(W)); for (const o of W.ents) if (o.t === 'regbowl' && o.st === 1 && o.x + 8 > e.x && o.x + 8 < e.x + e.w) regSnuff(W, o); } else if (e.st === 1 && e.tm > .45) { e.st = 2; e.tm = 0; } else if (e.st === 2 && e.tm > .4) e.dead = 1; },
  hit(W, e, P) { if (e.st === 1) hurt(W, 'curtain', e.x + e.w / 2); },
};
EN.capRegent = {
  kind: 'boss', name: 'The Ash Regent', title: 'Keeper of the Cold Throne', w: 30, h: 46, hp: 4,
  make(e) { e.wake = 60 * T; },
  upd(W, e, P) {
    const A = arenaOf(W), F = sunFloor(W), mid = (A.x0 + A.x1) / 2; if (bossIdle(W, e)) { e.y = F - e.h; if (e.dying) { e.st = 23; } return; }
    e.tm += DT; const cx = e.x + 15, px = P.x + 5, ph = e.ph, next = (s, t) => { e.st = s; e.tm = t || 0; }, glide = (x, v) => { const d = clamp(x - cx, -v * DT, v * DT); e.x += d; if (Math.abs(x - cx) > 2) e.dir = sgn(x - cx); return Math.abs(x - cx) < 3; };
    e.y = F - e.h; if (!e.in) { e.in = 1; e.n = 0; next(20); regSet(W, 0); emit(W, 'stone', cx, e.y); }
    const lit = regLit(W); sunWarm(e, lit); e.wt = e.st > 9 ? 0 : (e.wt || 0) + DT; if (e.st < 9 && lit >= 3) { sunWipe(W); next(10); e.warm = 1; emit(W, 'fanfare', cx, e.y); emit(W, 'thud', cx, F, { big: 1 }); return; }
    if (e.st === 20) { e.dir = faceP(e, P); if (e.tm > 2.2) next(0, .2); }
    else if (e.st === 0) {                           // a dignified pause, then the next duty. Every other time he puts out the oldest light (until he has stood for 24 s: then his legs are tired); otherwise he goes to guard a cold bowl and works from there
      e.dir = faceP(e, P); if (e.tm < (ph > 1 ? .45 : .65)) return;
      let lit = null, cold = null, bd = 1e9; for (const o of W.ents) if (o.t === 'regbowl' && o.st < 2) { if (o.st === 1) { if (!lit || o.tm < lit.tm) lit = o; } else { const d = Math.abs(o.x + 8 - cx); if (d < bd) { bd = d; cold = o; } } }
      if (e.last && lit && e.wt < 24) { e.last = 0; e.b = lit.id; next(1); return; }
      if (cold && bd > 34 && !e.gd) { e.gd = 1; e.b = cold.id; next(8); return; }
      const k = REG_PAT[ph][e.n % REG_PAT[ph].length]; if (sunBusy(W, 'regash') && k !== 'W') return;       // one thing after another
      e.last = (e.last || 0) + 1; e.gd = 0; e.n++; e.k = k; if (k === 'W') { next(4); emit(W, 'snort', cx, e.y); } else if (k === 'F') { next(6); e.c = 0; emit(W, 'snort', cx, e.y); } else { next(7); const x = Math.max(A.x0 + T, px - 72), w = Math.min(A.x1 - T, px + 72) - x; spawn(W, 'regcurtain', x, A.y0, { w, h: F - A.y0, warn: 1.5 }); emit(W, 'rumble', x + w / 2, A.y0 + 40); }
    } else if (e.st === 1 || e.st === 2) {
      const b = W.ents.find(o => o.id === e.b); if (!b || b.st !== 1) { next(0, .3); return; }
      if (e.st === 1) { if (glide(b.x + 8 + (cx < b.x + 8 ? -26 : 26), 80) || e.tm > 3.4) { e.dir = sgn(b.x + 8 - e.x - 15) || 1; next(2); emit(W, 'tick', b.x + 8, b.y); } }
      else if (e.tm > (ph > 1 ? .7 : .85)) { regSnuff(W, b); next(3); emit(W, 'thud', b.x + 8, b.y + 16); e.bx = b.x + 8; e.by = b.y; }
    } else if (e.st === 8) { const b = W.ents.find(o => o.id === e.b); if (!b || glide(b.x + 8, 92) || e.tm > 2.4) next(0, ph > 1 ? .2 : .35); }
    else if (e.st === 3) { if (e.tm < .15 && boxHit(P, { x: e.bx - 13, y: e.by - 16, w: 26, h: 34 }, 2)) hurt(W, 'snuffer', e.bx); if (e.tm > .5) next(0); }
    else if (e.st === 4) { if (e.tm < .3) e.dir = faceP(e, P); if (e.tm > (ph > 1 ? .7 : .8)) { next(5); e.c = 0; regSweep(W, e, F, ph); } }
    else if (e.st === 5) { if (ph > 1 && !e.c && e.tm > .95) { e.c = 1; e.dir = faceP(e, P); regSweep(W, e, F, 1); } if (e.tm > (ph > 1 ? 1.7 : .8)) next(0); }
    else if (e.st === 6) { if (e.tm > .5 && !e.c) { e.c = 1; const m = ph > 1 ? 6 : 5; for (let i = 0; i < m; i++) { const x = i ? px + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 58 : px; if (x > A.x0 + 26 && x < A.x1 - 26) spawn(W, 'regcinder', x - 7, A.y0 + 40, { warn: .9 + i * .14, k: i }); } } if (e.tm > 2.4) next(0); }
    else if (e.st === 7) { if (e.tm > 2.4) next(0); }
    else if (e.st === 10) { if (e.tm > 5) { regSet(W, 4 - Math.ceil(e.left)); next(0, -.6); } }                                  // nobody struck: he rises and fresh cold bowls come up
    else if (e.st === 11) { if (e.tm > .35) glide(mid, 190); if (e.tm > 1.2 && Math.abs(cx - mid) < 4 || e.tm > 2.4) { next(0); if (P.hp < W.maxHp && ph > 1 && !e.gift) { e.gift = 1; spawn(W, 'item', mid - 7, F - 14, { k: 'berry', still: 1 }); } } }
    e.x = clamp(e.x, A.x0 + 18, A.x1 - 18 - e.w);
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const open = e.st === 10, x = P.x + 5; if (e.st === 20 || e.st === 11) return how === 'shot' || how === 'frost' || how === 'shell' ? 0 : 1;
    const hit = n => { const d = sunDmg(W, e, n, x, P.y + 8, [2]); if (d && n >= 1 && !e.dying) { e.st = 11; e.tm = 0; e.last = e.gd = 0; if (e.newPh) e.n = e.newPh = 0; regSet(W, 4 - Math.ceil(e.left)); } return d; };
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) hit(how === 'shell' ? 1 : .5); else emit(W, 'clank', e.x + 15, e.y + 12); return 1; }
    if (how === 'stomp' || how === 'pound' || how === 'over' || how === 'dash' && open) {
      if (open || how === 'over') hit(1); else if (e.hitT <= 0) { emit(W, 'clank', x, e.y); if (e.st === 1 || e.st === 2) { e.st = 0; e.tm = -.5; } }        // his crown slips: this light stays on
      if (how === 'dash') { P.dashT = 0; P.vx = -faceP(e, P) * -180; P.vy = -160; P.lock = .15; P.dashN = 1; } else sunBounce(W, P, e); return 1;
    }
    if (open || e.hitT > .3) return 1; if (boxHit(P, e, 7)) hurt(W, 'boss', e.x + 15); return 1;
  },
};
function regSweep(W, e, F, ph) { const cx = e.x + 15; emit(W, 'crush', cx + e.dir * 20, F); for (const d of ph > 1 ? [-1, 1] : [e.dir]) spawn(W, 'regash', cx - 8 + d * 20, F - 15, { vx: d * 125, dir: d }); }

// ============================================================================
// CINDERLESS, THE FIRE THAT FORGOT (guardian, 16-8, last fight of the campaign) 7 hp: three acts of 2 hits, and a seventh that is no hit at all.
// When the Hollow King swallowed the lights, one shadow was left over with nobody to belong to: Cinder's own. It does whatever you do, half a heartbeat later and the
// wrong way round, and it has forgotten why. It cannot be beaten, only reminded. Every act brings a machine from an earlier land; wake every lamp on that machine and its
// light nails the shadow to the ground (open). The last lamp is Cinderless itself.
//   idle        your mirror image: stands where you would stand on the other side of the hall, and jumps .22 s after you
//   (idle and crouching it is only cold air: it hurts while it runs, leaps or rides; a stomp on it just bounces off)
//   I   HOOKS   "it remembers how to run"   2 lanterns: hang from each hook once
//       D dash    crouches .7 s with the line drawn along the floor, then runs through the whole hall (second round: and back, .5 s tell)
//       P pounce  crouches .65 s, leaps to where you were, two flames run out from the landing (second round: and once more)
//       T breath  rears up 1.1 s while the floor glimmers, then cold flames lick over the whole floor for .28 s: jump, or hang on a hook
//   II  RAILS   "it remembers the road"     3 lanterns along the rail: grind past them
//       R ride    hovers over one end .8 s, drops onto the rail and rides it to the other end (second round: and back); cold drops fall behind it and burn on the floor for .55 s (jump over it, or stand between the drops)
//       S sparks  swells .7 s, a fan of five sparks (second round: four more in the gaps, .55 s later)
//   III GRAVITY "it remembers how to fall"  one half of the hall is upside down: a bowl on the floor and a bowl on the ceiling: dash through both
//       J leap    draws a straight line to you .7 s, leaps along it (second round: twice)
//       O embers  swells .75 s, seven embers that fall the way things fall where they are
//   IV  THE LAST LIGHT  a kit as small as you, cold, with its back to you. It attacks no more. Go and stand beside it. A dash or a blow only frightens it away; and if you just wait, it comes to you
// ============================================================================
ARENAS.bossCinderless = [`
################################
################################
################################
################################
|..............................|
|..............................|
|..............................|
|..............................|
|..............................|
|..............................|
|..............................|
|...............E..B...........|
################################
################################
################################`, { arena: 1, B: ['bossCinderless'], E: ['cinhearth'] }];
const CIN_PAT = ['', 'DPT', 'RSR', 'JOJ'], CIN_NEED = [9, 2, 3, 2, 9], CIN_BURN = [0, 11, 10, 16];
EN.cinhearth = { kind: 'deco' };                   // art only: the cold hearth of the First Flame
const cinC = W => { const A = arenaOf(W); return (A.x0 + A.x1) / 2; }, cinTop = W => arenaOf(W).y0 + 64;
// turn a range of columns upside down (c0 = c1 = 0: everything normal). The flow map is replaced, never changed in place: worlds are cloned
function cinGrav(W, c0, c1) { if (c0 >= c1) { W.flow = null; return; } const A = arenaOf(W), f = W.L.flow.slice(), x = A.x0 / T, y = A.y0 / T; for (let r = y; r < A.y1 / T - 3; r++) for (let c = c0; c < c1; c++) f[r * W.w + x + c] = FL_ANTI; W.flow = f; }
// a lamp to wake. k 0 = lantern on a hook · 1 = lantern on the rail · 2 = bowl on the floor · 3 = bowl on the ceiling. st 0 cold · 1 burning (e.tm s left of e.max). Dreamt up slowly: only a glint while e.up < 0 (2.2 s), then it grows in (.6 s, e.up 0..1) and can be lit
EN.cinlamp = {
  kind: 'trig', w: 16, h: 16, m: -2, boss: 1,
  upd(W, e, P) {
    e.up = Math.min(1, (e.up || 0) + DT / (e.up < 0 ? 1 : .6)); if (e.st) { e.tm -= DT; if (e.tm <= 0) { e.st = 0; emit(W, 'snuff', e.x + 8, e.y + 8); } return; } if (e.up < 1) return;
    if (e.k === 0 ? P.hook === e.hid : e.k === 1 ? P.rail === e.hid && Math.abs(P.x + 5 - e.x - 8) < 10 : 0) cinWake(W, e); else if (sunVolt(P, e.x + 8, e.y + 8)) cinWake(W, e);
  },
  hit(W, e, P) { if (e.up >= 1 && sunFire(P)) cinWake(W, e); },
  shot(W, e, s) { if (e.st || e.up < 1 || s.k !== 'plasma') return 0; cinWake(W, e); return 1; },
};
const cinLit = W => { let n = 0; for (const o of W.ents) if (o.t === 'cinlamp' && o.st === 1 && !o.dead) n++; return n; };
function cinWake(W, e) { if (e.st || W.arena !== 1) return; const b = bossOf(W), ph = b && b.ph || 1; e.st = 1; e.max = e.tm = CIN_BURN[ph]; addCombo(W, 'light', e.x + 8, e.y + 6, 100, 5); emit(W, 'light', e.x + 8, e.y + 6, { n: cinLit(W), all: CIN_NEED[ph] }); }
// the machine of the act: old one away, new one in
function cinStage(W, ph, k) {
  const A = arenaOf(W), C = cinC(W), F = sunFloor(W); for (const o of W.ents) if (o.cin && !o.dead) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, o.y + 8); }
  cinGrav(W, 0, 0); const lamp = (k, x, y, hid) => spawn(W, 'cinlamp', x - 8, y - 8, { k, hid: hid || 0, cin: 1, up: -2.2 });
  if (ph === 1) for (const d of [-1, 1]) { const x = C + d * (k ? 158 : 108), h = spawn(W, 'hook', x - 6, F - 118, { r: 80, cin: 1 }); lamp(0, x, F - 112, h.id); }
  else if (ph === 2) { const lo = F - 46, hi = F - 75, p = [[A.x0 + 30, k ? hi : lo], [A.x0 + 142, lo], [C, k ? lo : hi], [A.x1 - 142, lo], [A.x1 - 30, k ? hi : lo]], r = spawn(W, 'rail', p[0][0], hi, { w: p[4][0] - p[0][0], h: lo - hi + 2, pts: p, cin: 1 }); for (const x of [A.x0 + 92, C, A.x1 - 92]) lamp(1, x, railY(r, x) - 8, r.id); }
  else if (ph === 3) { const s = k ? -1 : 1; spawn(W, 'cinveil', s > 0 ? C : A.x0 + T, cinTop(W), { w: (A.x1 - A.x0) / 2 - T, h: F - cinTop(W), s, warn: 1.3, cin: 1 }); lamp(2, C - s * 122, F - 8); lamp(3, C + s * 122, cinTop(W) + 8); }
}
// the upside-down half. st 0 announced (e.warn s, light streams upwards) · 1 turned over
EN.cinveil = { kind: 'deco', w: 16, h: 16, upd(W, e) { const t0 = e.tm; e.tm += DT; if (!e.st) { if (Math.floor(e.tm / .32) !== Math.floor(t0 / .32)) emit(W, 'tick', e.x + e.w / 2, e.y + e.h / 2); if (e.tm > e.warn) { e.st = 1; const a = e.s > 0 ? 16 : 1; cinGrav(W, a, a + 15); emit(W, 'phase', e.x + e.w / 2, e.y + e.h / 2, { p: 1, seal: 1 }); } } } };
EN.cinflame = { kind: 'haz', w: 13, h: 14, m: 3, boss: 1, wipe: 1, upd(W, e) { e.tm += DT; if (moveX(W, e, e.vx * DT) || e.tm > 3.2) { e.dead = 1; emit(W, 'puff', e.x + 6, e.y + 8); } }, hit(W, e) { hurt(W, 'wave', e.x + 6); } };
EN.cintide = {                                     // a cold breath over the whole floor: e.warn s of glimmer, then .28 s of black flames 8 px high. Be in the air, or on a hook
  kind: 'haz', w: 16, h: 8, m: 0, boss: 1, wipe: 1, upd(W, e) { const t0 = e.tm; e.tm += DT; if (t0 < e.warn && e.tm >= e.warn) emit(W, 'crush', e.x + e.w / 2, e.y); e.st = e.tm < e.warn ? 0 : 1; if (e.tm > e.warn + .55) e.dead = 1; },
  hit(W, e, P) { if (e.st && e.tm < e.warn + .28) hurt(W, 'tide', P.x + 5 - P.face); },
};
EN.cindrop = {                                     // st 0 swells under the rail for .35 s (harmless), then falls · 1 a small flame on the floor, 16 px wide, for .55 s
  kind: 'haz', w: 9, h: 11, m: 1, boss: 1, wipe: 1,
  upd(W, e) { e.tm += DT; if (e.st) { if (e.tm > .55) e.dead = 1; return; } if (e.tm < .35) return; e.vy = Math.min(e.vy + 620 * DT, 260); e.y += e.vy * DT; if (e.y + 11 > sunFloor(W)) { e.st = 1; e.tm = 0; e.x -= 3.5; e.w = 16; e.h = 10; e.y = sunFloor(W) - 10; emit(W, 'puff', e.x + 8, e.y + 6, { spit: 1 }); } },
  hit(W, e, P) { if (!e.st && e.tm < .35) return; if (P.dashT > 0 || P.over > 0 || P.roll > 0) { e.dead = 1; emit(W, 'puff', e.x + e.w / 2, e.y + 5, { spit: 1 }); return; } if (hurt(W, 'drop', e.x + e.w / 2)) e.dead = 1; },
};
EN.cinember = {                                    // falls the way things fall where it is
  kind: 'haz', w: 9, h: 9, m: 1, boss: 1, wipe: 1,
  upd(W, e) { e.tm += DT; const g = flowAt(W, e.x + 4, e.y + 4) === FL_ANTI ? -1 : 1; e.vy = clamp(e.vy + g * 210 * DT, -180, 180); e.x += e.vx * DT; e.y += e.vy * DT; if (e.tm > .1 && !freeAt(W, e.x + 2, e.y + 2, 5, 5) || e.tm > 4) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { spit: 1 }); } },
  hit(W, e, P) { if (P.dashT > 0 || P.over > 0 || P.roll > 0) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 4, { spit: 1 }); return; } if (hurt(W, 'ember', e.x + 4)) e.dead = 1; },
};
const cinAnti = (W, x) => flowAt(W, x, cinTop(W) + 70) === FL_ANTI;
const cinRail = W => W.ents.find(o => o.t === 'rail' && o.cin && !o.dead);
EN.bossCinderless = {
  kind: 'boss', name: 'Cinderless', title: 'The Fire That Forgot', w: 36, h: 26, hp: 7, soft: 1,
  make(e) { e.wake = 60 * T; },
  init(W) { W.flow = null; },
  upd(W, e, P) {
    const A = arenaOf(W), F = sunFloor(W), Z = cinTop(W), C = cinC(W), idle = bossIdle(W, e);
    if (idle) { if (e.dying) { e.st = 23; e.y = Math.min(e.y + 80 * DT, F - e.h); } else e.y = F - e.h; return; }
    e.tm += DT; const cx = e.x + e.w / 2, cy = e.y + e.h / 2, px = P.x + 5, py = P.y + 8, ph = e.ph, next = (s, t) => { e.st = s; e.tm = t || 0; };
    if (!e.in) { e.in = 1; e.n = 0; next(40); emit(W, 'unstone', cx, cy); }
    if (ph === 4) return cinLast(W, e, P, A, F, C, cx, px);
    const lit = cinLit(W); sunWarm(e, lit); if (e.st < 40 && lit >= CIN_NEED[ph]) { sunWipe(W); next(50); e.vx = 0; e.vy = 0; e.up = cinAnti(W, cx) ? 1 : 0; emit(W, 'fanfare', cx, cy); emit(W, 'thud', cx, cy, { big: 1 }); return; }
    const st = e.st, lim = () => { e.x = clamp(e.x, A.x0 + 17, A.x1 - 17 - e.w); }, drop = () => { if (e.up) { e.y = Math.max(Z, e.y - 300 * DT); } else e.y = Math.min(F - e.h, e.y + 300 * DT); };
    if (st === 40) { e.dir = faceP(e, P); e.y = F - e.h; if (e.tm > 1.4 && !e.g1) { e.g1 = 1; cinStage(W, 1, 0); emit(W, 'roar', cx, cy); } if (e.tm > 2.6) next(0, .3); }
    else if (st === 41) {                            // between two acts it curls up in the middle and dreams the next one
      e.x += clamp(C - cx, -170 * DT, 170 * DT); e.y += clamp(Z + 26 - e.y, -170 * DT, 170 * DT); if (e.tm > 1.1 && !e.g1) { e.g1 = 1; cinStage(W, ph, 0); emit(W, 'roar', cx, cy); if (P.hp < W.maxHp) spawn(W, 'item', C - 7, F - 14, { k: 'berry', still: 1 }); }
      if (e.tm > 2.5) { e.n = 0; next(ph === 2 ? 9 : 0); e.side = px < C ? 1 : -1; }
    } else if (st === 50) { drop(); lim(); if (e.tm > 3.8) { for (const o of W.ents) if (o.t === 'cinlamp') { if (o.st) emit(W, 'snuff', o.x + 8, o.y + 8); o.st = 0; } next(51); } }         // nailed down by the light
    else if (st === 51) {                            // smoke: it slips back to its own side of the hall
      const tx = ph === 2 ? (e.side > 0 ? A.x1 - 48 : A.x0 + 48) : clamp(2 * C - px, A.x0 + 40, A.x1 - 40); e.x += clamp(tx - cx, -330 * DT, 330 * DT); e.up = cinAnti(W, e.x + 18) ? 1 : 0; if (ph === 2) e.y += clamp(F - 116 - e.y, -200 * DT, 200 * DT); else drop(); lim(); if (e.tm > 1) next(ph === 2 ? 9 : 0);
    }
    else if (ph === 1) cinRun(W, e, P, A, F, C, cx, px, next, lim);
    else if (ph === 2) cinRide(W, e, P, A, F, C, cx, cy, px, py, next);
    else cinFall(W, e, P, A, F, Z, C, cx, cy, px, py, next, lim, drop);
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const st = e.st, open = st === 50, x = P.x + 5, shot = how === 'shot' || how === 'frost' || how === 'shell';
    if (e.ph === 4) { if (st === 61 && (e.hops || 0) < 3 && (shot || how === 'dash' || how === 'pound')) { e.hops = (e.hops || 0) + 1; e.st = 62; e.tm = 0; e.vy = -170; e.dir = (P.x + 5 < e.x + e.w / 2 ? 1 : -1); const A = arenaOf(W); if (e.dir > 0 ? e.x > A.x1 - 90 : e.x < A.x0 + 80) e.dir *= -1; emit(W, 'hop', e.x + 6, e.y + 14); } return 1; }
    if (st >= 40 && !open) return shot ? 0 : 1;
    const hit = n => { const p0 = e.ph, d = sunDmg(W, e, n, x, P.y + 8, [5, 3, 1]); if (d && !e.dying) { if (e.ph !== p0 || e.left % 1 === 0) for (const o of W.ents) if (o.t === 'cinlamp') o.dead = 1; if (e.ph !== p0) { sunWipe(W); e.st = e.ph === 4 ? 60 : 41; e.tm = 0; e.g1 = 0; } else if (n >= 1 || e.left % 1 === 0) { sunWipe(W); e.st = 51; e.tm = 0; cinStage(W, e.ph, 1); e.side = -(e.side || 1); } } return d; };
    if (shot) { if (open) hit(how === 'shell' ? 1 : .5); else emit(W, 'clank', e.x + 18, e.y + 8); return 1; }
    if (how === 'stomp' && P.hook && st === 4) { if (boxHit(P, e, 4)) hurt(W, 'boss', e.x + e.w / 2); return 1; }          // feet dangling from a hook are no stomp
    if (how === 'stomp' || how === 'pound' || how === 'over' || how === 'dash' && open) {
      if (open || how === 'over') hit(1); else if (e.hitT <= 0) emit(W, 'clank', x, e.y);
      if (how === 'dash') { P.dashT = 0; P.vx = (x < e.x + e.w / 2 ? -1 : 1) * 180; P.vy = -160 * P.grav; P.lock = .15; P.dashN = 1; } else sunBounce(W, P, e); return 1;
    }
    if (e.hitT > .3 || !cinHot(e)) return 1; if (boxHit(P, e, 6)) hurt(W, 'boss', e.x + e.w / 2); return 1;
  },
};
const cinHot = e => e.st === 2 || e.st === 4 || e.st === 11 || e.st === 16;     // a shadow is only cold air: it hurts while it burns, that is while it runs, leaps or rides
// ---- act I: it runs
function cinRun(W, e, P, A, F, C, cx, px, next, lim) {
  const st = e.st, two = e.left <= 6; e.hg = P.hook ? (e.hg || 0) + DT : Math.max(0, (e.hg || 0) - 2 * DT);      // who hangs on a hook for more than 2.5 s is jumped at, up there
  if (st === 0) {
    const far = Math.abs(px - C) < 46 ? C + (cx < C ? -1 : 1) * 96 : 2 * C - px, dx = clamp(clamp(far, A.x0 + 40, A.x1 - 40) - cx, -140 * DT, 140 * DT); moveX(W, e, dx); e.dir = Math.abs(dx) > .3 ? sgn(dx) : faceP(e, P);
    if (P.vy < -240 && !P.ground && e.gr && !(e.mj > 0) && !e.mk) e.mj = .22; e.mk = P.ground ? 0 : 1; if (e.mj > 0) { e.mj -= DT; if (e.mj <= 0) { e.vy = -270; e.gr = 0; emit(W, 'hop', cx, e.y + 26); } } fallE(W, e, dx);
    if (e.tm > (two ? .6 : .85) && e.gr && !sunBusy(W, 'cinflame')) { const k = CIN_PAT[1][e.n++ % (two ? 3 : 2)]; e.dir = faceP(e, P); e.rep = two ? 1 : 0; next(k === 'D' ? 1 : k === 'P' ? 3 : 6); emit(W, k === 'T' ? 'rumble' : 'snort', cx, e.y); if (k === 'T') spawn(W, 'cintide', A.x0 + T, F - 8, { w: A.x1 - A.x0 - 2 * T, warn: 1.1 }); }
  }
  else if (st === 1) { fallE(W, e); if (e.tm > .7) { next(2); emit(W, 'dash', cx, e.y + 14, { dx: e.dir, dy: 0 }); } }
  else if (st === 2) { const b = moveX(W, e, e.dir * 300 * DT); fallE(W, e); if (b || e.x < A.x0 + 17 || e.x + e.w > A.x1 - 17 || e.tm > 1.7) { emit(W, 'thud', cx + e.dir * 18, e.y + 14); if (e.rep) { e.rep = 0; e.dir *= -1; next(1, .2); } else next(5); } }
  else if (st === 3) { fallE(W, e); e.dir = faceP(e, P); if (e.tm > .65) { const up = e.hg > 2.5, h = up ? clamp(F - P.y - 6, 60, 140) : 60; e.tx = clamp(px + (up ? (px - cx) * .4 : 0), A.x0 + 40, A.x1 - 40); e.vy = -Math.sqrt(1500 * h); e.vx = (e.tx - cx) * 375 / -e.vy; e.gr = 0; next(4); emit(W, 'dash', cx, e.y + 10, { dx: e.dir, dy: -1, air: 1 }); } }
  else if (st === 4) { moveX(W, e, e.vx * DT); e.vy += 750 * DT; if (moveY(W, e, e.vy * DT) > 0) { e.vy = 0; e.gr = 1; next(5); if (e.rep) e.rep = e.rep === 1 ? 2 : 0; emit(W, 'crush', cx, F); for (const d of [-1, 1]) spawn(W, 'cinflame', cx - 6 + d * 18, F - 14, { vx: d * 128, dir: d }); } }
  else if (st === 5) { fallE(W, e); if (e.tm > .5) { if (e.rep === 2) { e.rep = 0; next(3, .1); } else next(0, two ? .15 : 0); } }
  else if (st === 6) { fallE(W, e); if (e.tm > 1.1) { next(5, -.3); e.rep = 0; emit(W, 'crush', cx, F); } }
  lim();
}
// ---- act II: it rides
function cinFan(W, x, y, px, py, n) { const a = Math.atan2(py - y, px - x); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * .3; spawn(W, 'sunspark', x - 4 + Math.cos(a) * 12, y - 4 + Math.sin(a) * 12, { vx: Math.cos(b) * 118, vy: Math.sin(b) * 118, boss: 1 }); } emit(W, 'spit', x, y); }
function cinRide(W, e, P, A, F, C, cx, cy, px, py, next) {
  const st = e.st, R = cinRail(W), two = e.left <= 4, ex = s => s > 0 ? A.x1 - 50 : A.x0 + 50, hov = (x, y, v) => { e.x += clamp(x - cx, -v * DT, v * DT); e.y += clamp(y - cy, -v * DT, v * DT); }; if (!R) return;
  if (st === 9 || st === 0) { hov(ex(e.side), F - 104 + Math.sin(W.t * 2.6) * 4, 230); e.dir = -e.side; if (e.tm > (two ? .55 : .85) && Math.abs(cx - ex(e.side)) < 6 && !sunBusy(W, 'cindrop') && !sunBusy(W, 'sunspark')) { const k = CIN_PAT[2][e.n++ % 3]; next(k === 'R' ? 10 : 13); emit(W, 'snort', cx, cy); } }
  else if (st === 10) { const k = clamp((e.tm - .45) / .35, 0, 1); hov(ex(e.side), lerp(F - 104, railY(R, clamp(cx, R.x + 1, R.x + R.w - 1)) - 13, k), 260); if (e.tm > .8) { next(11); e.c = 0; emit(W, 'grind', cx, e.y + 26, { d: -e.side }); } }
  else if (st === 11) {
    const v = two ? 185 : 160; e.x += -e.side * v * DT; e.dir = -e.side; const x = e.x + 18; e.y = railY(R, clamp(x, R.x + 1, R.x + R.w - 1)) - 26; if (e.tm > .25 + e.c * .38) { e.c++; spawn(W, 'cindrop', x - 4 + e.side * 6, e.y + 24, { k: e.c }); }
    if (e.side > 0 ? x < A.x0 + 50 : x > A.x1 - 50) { e.side *= -1; if (two && !e.rep) { e.rep = 1; next(10, .25); } else { e.rep = 0; next(9); } emit(W, 'grindOff', x, e.y + 26); }
  } else if (st === 13) { hov(ex(e.side), F - 104, 230); if (e.tm > .7) { cinFan(W, cx, cy, px, py, 5); next(14); e.c = 0; } }
  else if (st === 14) { hov(ex(e.side), F - 104, 230); if (two && !e.c && e.tm > .55) { e.c = 1; cinFan(W, cx, cy, px, py, 4); } if (e.tm > 1.1) next(9, .3); }
}
// ---- act III: it falls
function cinFall(W, e, P, A, F, Z, C, cx, cy, px, py, next, lim, drop) {
  const st = e.st, two = e.left <= 2;
  if (st === 0) {
    const far = Math.abs(px - C) < 40 ? C + (cx < C ? -1 : 1) * 90 : 2 * C - px; e.x += clamp(clamp(far, A.x0 + 40, A.x1 - 40) - cx, -150 * DT, 150 * DT); lim(); e.up = cinAnti(W, e.x + 18) ? 1 : 0; drop(); e.dir = faceP(e, P);
    if (e.tm > (two ? .6 : .85) && !sunBusy(W, 'cinember') && W.flow) { const k = CIN_PAT[3][e.n++ % 3]; e.c = 0; next(k === 'J' ? 15 : 17); emit(W, 'snort', cx, cy); }
  } else if (st === 15) {
    if (e.tm < .5) { const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy) || 1, L = d + 40; e.tx = clamp(cx + dx / d * L, A.x0 + 38, A.x1 - 38); e.ty = clamp(cy + dy / d * L, Z + 13, F - 13); e.dir = sgn(dx) || 1; }
    if (e.tm > .7) { const dx = e.tx - cx, dy = e.ty - cy, d = Math.hypot(dx, dy) || 1; e.vx = dx / d * 310; e.vy = dy / d * 310; e.du = d / 310; next(16); emit(W, 'dash', cx, cy, { dx: dx / d, dy: dy / d, air: 1 }); }
  } else if (st === 16) { e.x += e.vx * DT; e.y += e.vy * DT; e.y = clamp(e.y, Z, F - e.h); lim(); if (e.tm >= e.du) { e.vx = e.vy = 0; if (two && !e.c) { e.c = 1; next(15, -.1); } else next(18); } }
  else if (st === 18) { e.up = cinAnti(W, cx) ? 1 : 0; drop(); if (e.tm > .6) next(0, .1); }
  else if (st === 17) { if (e.tm > .75) { for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .62; spawn(W, 'cinember', cx - 4, cy - 4, { vx: Math.cos(a) * 150, vy: Math.sin(a) * 115 * (e.up ? -1 : 1), k: i }); } emit(W, 'spit', cx, cy); next(18, -.3); } }
}
// ---- the last light
function cinLast(W, e, P, A, F, C, cx, px) {
  const next = (s, t) => { e.st = s; e.tm = t || 0; }, near = P.st === 'play' && Math.abs(px - cx) < 21 && Math.abs(P.y + 15 - F) < 44;
  if (e.st === 60) {                                 // the darkness falls off it, and what is left is no bigger than you
    if (!e.g1) { e.g1 = 1; for (const o of W.ents) if (o.cin) o.dead = 1; W.flow = null; emit(W, 'gravEnd', cx, e.y); } if (e.tm < 1) { e.x += clamp(C - cx, -200 * DT, 200 * DT); e.y += clamp(F - 70 - e.y, -200 * DT, 200 * DT); }
    if (e.tm > 1 && e.w !== 12) { e.x = cx - 6; e.y += 12; e.w = 12; e.h = 14; e.vy = -90; e.vx = 0; emit(W, 'shatter', cx, e.y + 6, { w: 36, h: 26, stone: 1 }); } if (e.tm > 1) fallE(W, e); if (e.tm > 2.4) { next(61); e.wm = 0; e.dir = faceP(e, P) * -1; } return;
  }
  fallE(W, e); e.left = 1; e.hp = 1 - .9 * Math.min(1, e.wm || 0);
  if (e.st === 61) {                                 // it sits. Stand next to it for a second
    if (e.tm > 1.5) e.dir = faceP(e, P); if (near && P.dashT <= 0 && P.pound !== 2) { e.wm += DT / 1.1; if (Math.floor(e.wm * 4) !== Math.floor((e.wm - DT / 1.1) * 4)) emit(W, 'tick', cx, e.y); } else { e.wm = Math.max(0, e.wm - DT * .08); if (e.tm > 4) moveX(W, e, clamp(px - cx, -1, 1) * (e.tm > 10 ? 48 : 26) * DT); }
    if (e.wm >= 1) { next(63); emit(W, 'light', cx, e.y + 6, { n: 1, all: 1 }); emit(W, 'bloom', cx, e.y, { d: 3 }); }
  } else if (e.st === 62) { moveX(W, e, e.dir * 120 * DT); if (e.tm > .6) next(61, .8); }
  else if (e.st === 63 && e.tm > .9) { e.hitT = 0; sunDmg(W, e, 1, cx, e.y, [5, 3, 1]); }
}
