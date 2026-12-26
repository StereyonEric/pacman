// ============================================================================
// sim/mech.js : the second wave of moves and machines
//   swing hooks · grind rails · portals · balloons · aimable barrels · boosters
//   keys & locks · braziers & bars · seals · the volt, terra, tide and echo powers
// ============================================================================
// ---------------------------------------------------------------- SWING HOOK  press Dash in the air near it; Left/Right pump, Up/Down climb the tail, Jump lets go
EN.hook = { kind: 'trig', w: 12, h: 12, make(e) { e.r = e.r || 80; } };
const hookSees = (W, e, P) => { const x = e.x + 6, y = e.y + 8, dx = P.x + 5 - x, dy = P.y + 8 - y; for (let k = 1; k < 6; k++) if (!freeAt(W, x + dx * k / 6 - 1, y + dy * k / 6 - 1, 2, 2)) return 0; return 1; };
function hookNear(W, P) {                          // the hook a dash would grab right now (the view uses this for its hint, too)
  let b = null, bd = 1e9; for (const e of HK) { const dx = e.x + 6 - P.x - 5, dy = e.y + 6 - P.y - 8, d = Math.hypot(dx, dy); if (d > e.r || dy > 2 || P.nt > 0 && P.lastG === e.id) continue; const s = d - (sgn(dx) === P.face ? 14 : 0); if (s < bd && hookSees(W, e, P)) { bd = s; b = e; } }
  return b;
}
function grabHook(W, P) {
  const e = hookNear(W, P); if (!e) return 0; const dx = P.x + 5 - e.x - 6, dy = P.y + 8 - e.y - 6, l = Math.max(20, Math.hypot(dx, dy));
  P.hook = e.id; P.hk0 = 0; P.hx = e.x + 6; P.hy = e.y + 6; P.hl = l; P.ha = Math.atan2(dx, dy); P.hw = (P.vx * Math.cos(P.ha) - P.vy * Math.sin(P.ha)) / l; P.ab = 0; P.dashT = 0; P.pound = 0; P.ride = 0; P.jumping = 0; P.cut = 0; P.roll = 0;
  if (Math.abs(P.hw * l) < 60 && Math.abs(P.ha) < .3) P.hw = P.face * 110 / l;
  emit(W, 'hook', P.hx, P.hy); if (P.lastG !== e.id) addCombo(W, 'swing', P.hx, P.hy, 100, 5); P.lastG = e.id; return 1;
}
function stepHook(W, P, inp, pr, dir) {
  const up = inp & IN.U, dn = inp & IN.D, tl = up ? 26 : dn ? 74 : clamp(P.hl, 26, 64); P.hl = toward(P.hl, tl, (P.hl > 74 ? 170 : 70) * DT);
  let l = P.hl; P.hw += (-(960 / l) * Math.sin(P.ha) + dir * Math.cos(P.ha) * 230 / l) * DT; P.hw *= 1 - .22 * DT; P.hw = clamp(P.hw, -335 / l, 335 / l); if (dir) P.face = dir;
  P.buf = pr & IN.J ? PH.buf : P.buf - DT; P.wall = 0; P.ground = 0; P.coy = 0; P.glide = 0;
  if (P.buf > 0) {
    const vx = l * P.hw * Math.cos(P.ha), vy = -l * P.hw * Math.sin(P.ha); P.hook = 0; P.nt = .3; P.buf = 0; P.vx = clamp(vx * 1.1 + dir * 30, -310, 310); P.vy = dn ? 0 : clamp(Math.min(vy, 0) * .75 - 235, -400, 0); P.jumping = 1; P.cut = 0; P.dashN = dashMax(W); P.jets = 1; P.lastWall = 0; if (Math.abs(P.vx) > 20) P.face = sgn(P.vx);
    emit(W, 'jump', P.x + 5, P.y + 15, { swing: 1 }); return;
  }
  if (pr & IN.A && P.hk0) { P.hook = 0; P.nt = .3; P.ab = .12; P.dashN = dashMax(W); P.vx = l * P.hw * Math.cos(P.ha); P.vy = -l * P.hw * Math.sin(P.ha); return; }
  P.hk0 = 1; const a = P.ha + P.hw * DT, x = P.hx + Math.sin(a) * l - 5, y = P.hy + Math.cos(a) * l - 8, ox = P.x, oy = P.y, bx = moveX(W, P, x - P.x), by = moveY(W, P, y - P.y, 1);
  if (bx || by) { const dx = P.x + 5 - P.hx, dy = P.y + 8 - P.hy; P.hl = clamp(Math.hypot(dx, dy), 14, 90); P.ha = Math.atan2(dx, dy); P.hw *= -.3; if (by > 0) { P.hook = 0; P.nt = .2; P.vx = P.vy = 0; return; } } else P.ha = a;
  P.vx = (P.x - ox) / DT; P.vy = (P.y - oy) / DT;
  for (const e of HK) if (e.id === P.hook) return; P.hook = 0;                              // its hook went to sleep or away
}
// ---------------------------------------------------------------- GRIND RAIL  land on it; Jump leaps off, Dash boosts, Down drops through
EN.rail = { kind: 'trig' };
function railY(e, x) { const p = e.pts; let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const a = p[i], b = p[i + 1]; RLs = (b[1] - a[1]) / (b[0] - a[0]); return a[1] + (x - a[0]) * RLs; }
let RLs = 0;                                       // slope at the last railY call
function railLand(W, P, dxm) {
  const cx = P.x + 5, ft = P.y + 15, pf = ft - P.vy * DT; for (const e of RL) {
    if (cx < e.x || cx > e.x + e.w) continue; const y = railY(e, cx), s = RLs; if (ft < y - .6 || pf > y - dxm * s + 3.5) continue;
    const d = Math.abs(P.vx) > 25 ? sgn(P.vx) : P.face; P.rail = e.id; P.rv = d * clamp(Math.abs(P.vx) + Math.max(0, d * s) * 60, 150, 320); P.y = y - 15; P.vy = 0; P.pound = 0; P.jumping = P.cut = 0; P.dashN = dashMax(W); P.jets = 1; P.ride = 0; P.ground = 0; P.slope = 0; P.roll = 0; P.hook = 0;
    emit(W, 'grind', cx, y, { d }); if (P.lastG !== e.id) addCombo(W, 'grind', cx, y, 100, 5); P.lastG = e.id; return 1;
  } return 0;
}
function stepRail(W, P, inp, pr, dir) {
  const e = RL.find(o => o.id === P.rail); if (!e) { P.rail = 0; return 0; }
  P.buf = pr & IN.J ? PH.buf : P.buf - DT; P.coy = 0; P.ground = 0; P.wall = 0; const y0 = railY(e, P.x + 5), s = RLs, d = sgn(P.rv) || 1, n = Math.hypot(1, s); let v = P.rv + clamp(s, -1.2, 1.2) * 400 * DT;
  if (P.dashT > 0) P.dashT -= DT; else { const c = dir === -d ? 125 : 205, a = Math.abs(v); v = sgn(v) * (a > c ? Math.max(c, a - (dir === -d ? 400 : 55) * DT) : Math.min(c, a + 240 * DT)); }
  if (sgn(v) !== d) v = d * 40; if (P.ab > 0 && P.dashCd <= 0) { P.ab = 0; P.dashT = .2; P.dashCd = .45; P.dx = d; P.dy = 0; v = d * 335; emit(W, 'dash', P.x + 5, P.y + 8, { dx: d, dy: 0, rail: 1 }); }
  v = clamp(v, -335, 335); P.rv = v; P.vx = v / n; P.vy = v * s / n; P.face = d; W.comboT = Math.max(W.comboT, .5);
  if (P.buf > 0) { P.rail = 0; P.nt = .12; P.buf = 0; P.dashT = 0; P.vy = -(PH.jump + 14) + Math.min(0, P.vy) * .45; P.jumping = 1; P.cut = 0; P.dashN = dashMax(W); phaseJump(W); emit(W, 'jump', P.x + 5, P.y + 15, { rail: 1 }); return 1; }
  if (pr & IN.D) { P.rail = 0; P.nt = .25; P.vy = 60; return 1; }
  const x = P.x + 5 + P.vx * DT; if (x <= e.x + .5 || x >= e.x + e.w - .5) { P.rail = 0; P.nt = .06; P.coy = .1; P.y = y0 - 15; moveX(W, P, P.vx * DT); emit(W, 'grindOff', P.x + 5, P.y + 15); return 1; }
  const y = railY(e, x); if (!freeAt(W, x - 5, y - 15, 10, 13)) { P.rail = 0; P.nt = .2; P.vx = 0; P.vy = 0; P.dashT = 0; return 1; }
  P.x = x - 5; P.y = y - 15; return 1;
}
// ---------------------------------------------------------------- PORTALS  come in pairs: name / to. d = the way it faces (R L U D); without d you simply keep flying
const PDIR = { R: [1, 0], L: [-1, 0], U: [0, -1], D: [0, 1] };
EN.portal = {
  kind: 'trig', w: 14, h: 28, make(e, L, c, r) { if (e.d === 'U' || e.d === 'D') { e.w = 28; e.h = 14; } e.x = c * T + 8 - e.w / 2; e.y = (r + 1) * T - e.h; if (e.d === 'R') e.x = c * T - 2; else if (e.d === 'L') e.x = (c + 1) * T + 2 - e.w; else if (e.d === 'D') e.y = r * T - 2; else if (e.d === 'U') e.y = (r + 1) * T + 2 - e.h; e.wake = 34 * T; },
  upd(W, e, P) { if (e.tm > 0) e.tm -= DT; if (P.pt === e.id && !boxHit(P, e, 0)) P.pt = 0; },
  hit(W, e, P) {
    if (P.pt === e.id ||      // a free-standing portal lets you step out before it takes you again
      P.nt > 0 || e.tm > 0 || P.st !== 'play') return; const n0 = e.d ? PDIR[e.d] : null; if (n0 && P.vx * n0[0] + P.vy * n0[1] > 30) return;
    const o = W.ents.find(q => q.t === 'portal' && q.name === e.to); if (!o) return; const n1 = o.d ? PDIR[o.d] : null, sp = Math.hypot(P.vx, P.vy); let vx = P.vx, vy = P.vy;
    if (n1) { const k = Math.max(n1[1] < 0 ? 330 : 150, n0 ? Math.abs(P.vx * n0[0] + P.vy * n0[1]) : sp); vx = n1[0] ? n1[0] * k : clamp(P.vx, -160, 160) * .6; vy = n1[1] ? n1[1] * Math.min(k, 470) : Math.min(0, P.vy) * .5; }
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2; let x = cx - 5 + (n1 ? n1[0] * 9 : 0), y = n1 && n1[1] ? cy - 7.5 + n1[1] * 11 : Math.min(cy - 7.5 + (n0 && !n0[1] || !n1 ? clamp(P.y + 7.5 - e.y - e.h / 2, -6, 6) : 0), o.y + o.h - 15.1);
    if (!freeAt(W, x, y, 10, 15)) { y = o.y + o.h - 15.1; if (!freeAt(W, x, y, 10, 15)) x = cx - 5; }
    P.x = P.px = x; P.y = P.py = y; P.vx = vx; P.vy = vy; P.nt = .34; P.pt = o.d ? 0 : o.id; if (o.aw) o.tm = .34; P.lock = n1 && n1[0] ? .12 : .05; P.ride = 0; P.ground = 0; P.coy = 0; P.pound = 0; P.dashN = dashMax(W); P.jets = 1; P.jumping = 0; P.cut = 0; P.hook = P.rail = 0; if (vx) P.face = sgn(vx) || P.face;
    if (P.dashT > 0 && n1) { P.dx = n1[0]; P.dy = n1[1]; P.dashT = Math.min(P.dashT, .1); } if (W.arena !== 1) { if (!P.pin) W.calm = 1; shield(W, 64); }
    emit(W, 'portal', x + 5, y + 8, { fx: e.x + e.w / 2, fy: e.y + e.h / 2, far: Math.abs(o.x - e.x) > 300 ? 1 : 0 });
  },
};
// ---------------------------------------------------------------- BALLOONS, BARRELS, BOOSTERS
EN.balloon = { kind: 'trig', w: 18, h: 20, m: 0, make(e) { e.by = e.y; e.fp = e.id * .8 % 6; }, upd(W, e) { if (e.tm > 0) { e.tm -= DT; if (e.tm <= 0) emit(W, 'orbBack', e.x + 9, e.y + 9); } e.y = e.by + Math.sin(W.t * 1.7 + e.fp) * 3; if (e.dx) { if (e.bx === undefined) e.bx = e.x; e.x = e.bx + Math.sin(W.t * TAU / (e.per || 4) + e.fp) * e.dx * T; } }, hit(W, e, P) { if (e.tm > 0 || P.ground || P.vy * P.grav < -60 && P.dashT <= 0) return; e.tm = e.back || 3; const hi = P.pin & IN.J || P.pound === 2; P.vy = -(hi ? 385 : 300) * P.grav; P.dashT = 0; P.pound = 0; P.dashN = dashMax(W); P.jets = 1; P.jumping = 0; P.cut = 0; P.lastWall = 0; P.wk = 0; P.fly = 0; addCombo(W, 'pop', e.x + 9, e.y + 9, 50, 3); emit(W, 'pop', e.x + 9, e.y + 9, { hi, c: e.id % 4 }); }, shot(W, e) { if (e.tm > 0) return 0; e.tm = e.back || 3; emit(W, 'pop', e.x + 9, e.y + 9, { c: e.id % 4 }); return 1; } };
// a = degrees clockwise from straight up, sw = sweep to each side, sp = sweep speed, v = shot speed, ft = seconds of straight flight
EN.barrel = { kind: 'trig', w: 26, h: 26, m: 5, make(e) { e.a = e.a || 0; e.sw = e.sw || 0; e.sp = e.sp || 1.6; e.v = e.v || 400; e.ft = e.ft === undefined ? .16 : e.ft; if (e.dx || e.dy) { e.bx = e.x; e.by = e.y; } e.ang = e.a; }, upd(W, e) { if (e.tm > 0) e.tm -= DT; e.ang = e.a + (e.sw ? Math.sin(W.t * e.sp + (e.ph || 0)) * e.sw : 0); if (e.dx || e.dy) { const k = .5 - .5 * Math.cos(W.t * TAU / (e.per || 4)); e.x = e.bx + (e.dx || 0) * T * k; e.y = e.by + (e.dy || 0) * T * k; } }, hit(W, e, P) { if (e.tm > 0 || P.st !== 'play') return; P.st = 'barrel'; P.sT = 0; P.bid = e.id; P.dashT = P.pound = P.ride = P.ground = P.hook = P.rail = P.roll = P.fly = 0; P.vx = P.vy = 0; if (P.lastG !== e.id) addCombo(W, 'barrel', e.x + 13, e.y + 13, 100, 4); P.lastG = e.id; emit(W, 'load', e.x + 13, e.y + 13, { barrel: 1 }); } };
function stepBarrel(W, P, pr) {
  const e = W.ents.find(o => o.id === P.bid && o.t === 'barrel'); if (!e) { P.st = 'play'; return; } P.x = e.x + 8; P.y = e.y + 5;
  if (!(P.sT > .12 && pr & (IN.J | IN.A) || P.sT > (e.auto ? .3 : 2.8))) return; const a = e.ang * Math.PI / 180; e.tm = .55; P.st = 'play'; P.vx = Math.sin(a) * e.v; P.vy = -Math.cos(a) * e.v; P.fly = e.ft; P.lock = e.ft + .06; P.dashN = dashMax(W); P.jets = 1; P.jumping = 0; P.cut = 0; P.lastWall = 0; P.wk = 0; P.inv = Math.max(P.inv, .15); if (Math.abs(P.vx) > 20) P.face = sgn(P.vx); emit(W, 'launch', e.x + 13, e.y + 13, { vx: P.vx, vy: P.vy, barrel: 1 });
}
EN.boost = { kind: 'trig', w: 16, h: 8, upd(W, e) { if (e.tm > 0) e.tm -= DT; }, hit(W, e, P) { if (e.tm > 0 || P.y + 15 < e.y + 1) return; e.tm = .25; const d = e.d || 1; P.vx = d * (e.v || 315); P.face = d; P.lock = Math.max(P.lock, .06); if (P.dashT > 0 && P.dx * d <= 0) P.dashT = 0; W.comboT = Math.max(W.comboT, .5); emit(W, 'boost', e.x + 8, e.y + 4, { d }); } };
// ---------------------------------------------------------------- KEYS & LOCKS  any key opens any lock, and stays opened after a fall
EN.key = { kind: 'trig', w: 14, h: 14, m: -2, make(e) { e.wake = 40 * T; }, hit(W, e, P) { e.dead = 1; W.keys++; W.kg |= 1 << e.i; W.score += 500; addCombo(W, 'key', e.x + 7, e.y + 7, 200, 6); emit(W, 'key', e.x + 7, e.y + 7, { n: W.keys }); } };
function tryLock(W, P) {
  for (const [x, y] of [[-3, 7], [13, 7], [5, -3], [5, 18], [-3, 1], [13, 1]]) { const c = Math.floor((P.x + x) / T), r = Math.floor((P.y + y) / T); if (tAt(W, c, r) !== LOCK) continue;
    const q = [r * W.w + c], x0 = c * T + 8, y0 = r * T + 8, cells = []; while (q.length) { const i = q.pop(); if (W.tiles[i] !== LOCK) continue; setT(W, i, AIR); cells.push(i); q.push(i - 1, i + 1, i - W.w, i + W.w); } W.keys--; addCombo(W, 'unlock', x0, y0, 200, 5); emit(W, 'unlock', x0, y0, { cells }); return; }
}
// ---------------------------------------------------------------- BRAZIERS & BARS  light every brazier of group g and its bars sink away for good. dur = they burn out again after that many seconds unless all are lit
EN.bars = { kind: 'deco', make(e, L, c, r) { L.tiles[r * L.w + c] = BARS; e.g = e.g || 0; (L.bars ||= {}); (L.bars[e.g] ||= []).push(r * L.w + c); } };
EN.brazier = {
  kind: 'trig', w: 16, h: 18, m: -2, make(e) { e.g = e.g || 0; e.wake = 34 * T; }, init(W, e) { if (W.br && W.br[e.g]) e.st = 1; },
  upd(W, e) { if (e.st && e.dur && !(W.br && W.br[e.g])) { e.tm -= DT; if (e.tm <= 0) { e.st = 0; W.brn = { ...W.brn, [e.g]: Math.max(0, (W.brn && W.brn[e.g] || 0) - 1) }; emit(W, 'snuff', e.x + 8, e.y + 4); } } },
  hit(W, e, P) { if (P.dashT > 0 || P.over > 0 || P.pound === 2 || P.roll > 0) lightUp(W, e); }, shot(W, o, e) { if (o.st || e.k !== 'plasma') return 0; lightUp(W, o); return 1; },
};
function lightUp(W, e) {
  if (e.st) return; e.st = 1; e.tm = e.dur || 0; const n = (W.brn && W.brn[e.g] || 0) + 1, all = W.L.br[e.g]; W.brn = { ...W.brn, [e.g]: n }; addCombo(W, 'light', e.x + 8, e.y + 6, 100, 5); emit(W, 'light', e.x + 8, e.y + 6, { n, all });
  if (n >= all && !(W.br && W.br[e.g])) { W.br = { ...W.br, [e.g]: 1 }; const cells = W.L.bars && W.L.bars[e.g] || []; for (const i of cells) setT(W, i, AIR); W.score += 1000; const i = cells[0] || 0; emit(W, 'barsOpen', i % W.w * T + 8, Math.floor(i / W.w) * T + 8, { cells }); }
}
// ---------------------------------------------------------------- SEALS  dash, pound, stomp or shoot one to swap the two colours of phase blocks (stage phase: 'seal')
EN.seal = { kind: 'trig', w: 16, h: 16, m: 0, upd(W, e) { if (e.tm > 0) e.tm -= DT; }, hit(W, e, P) { if (e.tm > 0) return; const top = P.grav < 0 ? P.vy < 0 && P.py >= e.y + 8 : P.vy > 0 && P.py + 15 <= e.y + 8; if (!(P.dashT > 0 || P.over > 0 || P.roll > 0 || top)) return; if (top && P.dashT <= 0) { bounceOff(W, P, e.y); } hitSeal(W, e); }, shot(W, e) { if (e.tm > 0) return 0; hitSeal(W, e); return 1; } };
function hitSeal(W, e) { e.tm = .45; W.phase ^= 1; W.comboT = Math.max(W.comboT, .6); emit(W, 'phase', e.x + 8, e.y + 8, { p: W.phase, seal: 1 }); }
// ---------------------------------------------------------------- E·M·B·E·R letters: points, coins and a heart, but no combo and no speed: whoever picks one up in mid-leap lands where he would have landed without it
EN.letter = { kind: 'trig', w: 12, h: 12, m: -3, hit(W, e, P) { e.dead = 1; W.glyphs |= 1 << e.i; W.score += 500; const all = W.glyphs === 31; emit(W, 'letter', e.x + 6, e.y + 6, { i: e.i, all }); if (all) { getCoins(W, 50, e.x + 6, e.y, 1); if (P.hp < W.maxHp) P.hp++; } } };
// ---------------------------------------------------------------- POWERS
// volt: lightning jumps to the nearest target and on to two more; also lights braziers and flips seals
function zap(W, P) {
  let x = P.x + 5, y = P.y + 7; const pts = [x, y], hit = new Set(); let n = 0;
  for (let k = 0; k < 3; k++) {
    let b = null, bd = k ? 82 : 100; for (const e of W.ents) { if (!e.aw || e.dead || hit.has(e.id)) continue; const df = EN[e.t], ok = df.kind === 'boss' || df.kind === 'foe' && !(df.contact && (e.t === 'snap' || e.t === 'skipper') && df.contact(W, e, 'x', P)) || e.t === 'brazier' && !e.st || e.t === 'seal' && !(e.tm > 0); if (!ok) continue; const ex = clamp(x, e.x, e.x + e.w), ey = clamp(y, e.y, e.y + e.h), d = Math.hypot(ex - x, ey - y); if (!k && (e.x + e.w / 2 - x) * P.face < -14 && d > 30) continue; if (d < bd) { let clear = 1; for (let j = 1; j < 6; j++) if (!freeAt(W, x + (e.x + e.w / 2 - x) * j / 6 - 1, y + (e.y + e.h / 2 - y) * j / 6 - 1, 2, 2)) { clear = 0; break; } if (clear || e.w > 24) { bd = d; b = e; } } }
    if (!b) break; hit.add(b.id); x = b.x + b.w / 2; y = b.y + b.h / 2; pts.push(x, y); n++;
    const df = EN[b.t]; if (df.kind === 'boss') df.contact(W, b, 'shot', P); else if (b.t === 'brazier') lightUp(W, b); else if (b.t === 'seal') hitSeal(W, b); else if (df.big || b.t === 'crusher') emit(W, 'clank', x, y); else killFoe(W, b, 'zap');
  }
  if (!n) pts.push(x + P.face * 46, y + (P.pin & IN.U ? -26 : 0)); emit(W, 'zap', P.x + 5, P.y + 7, { pts, n });
}
// tide: a drifting bubble. Swallows the first foe it meets, and pops into a bounce under your feet
function blowBubble(W, P, under) { let n = 0, old = null; for (const e of W.ents) if (e.t === 'bub') { n++; if (!old || e.tm > old.tm) old = e; } if (n > 1) old.dead = 1; if (under && !P.ground) spawn(W, 'bub', P.x + 5 - 10, P.y + 17, { vy: 14 }); else spawn(W, 'bub', P.x + 5 - 10 + P.face * 16, P.y - 5, { vx: P.face * 88 + P.vx * .3 }); emit(W, 'shoot', P.x + 5, P.y + 7, { k: 'tide', d: P.face }); }
EN.bub = {
  kind: 'shot', w: 20, h: 20,
  upd(W, e, P) {
    e.tm += DT; const inW = liqAt(W, e.x + 10, e.y + 10); e.vx = toward(e.vx, 0, 90 * DT); e.vy = toward(e.vy, inW ? -46 : -9, 60 * DT); if (moveX(W, e, e.vx * DT)) e.vx = 0; if (moveY(W, e, e.vy * DT, 1)) e.vy = 0; if (e.tm > 4.2) { e.dead = 1; emit(W, 'pop', e.x + 10, e.y + 10, { b: 1 }); return; }
    if (P.st === 'play' && e.tm > .06 && P.vy * P.grav > 20 && (P.grav > 0 ? P.y + 15 > e.y && P.py + 15 < e.y + 12 : P.y < e.y + 20 && P.py > e.y + 8) && P.x + 10 > e.x && P.x < e.x + 20) { e.dead = 1; const hi = P.pin & IN.J; P.vy = -(hi ? 350 : 285) * P.grav; P.jumping = hi ? 1 : 0; P.cut = 0; P.pound = 0; P.dashT = 0; P.dashN = Math.max(1, P.dashN); P.ground = 0; P.ride = 0; W.comboT = Math.max(W.comboT, .6); emit(W, 'pop', e.x + 10, e.y + 10, { b: 1, hi }); return; }
    for (const o of W.ents) if (o.aw && !o.dead && o.fz <= 0 && boxHit(e, o, 1)) { const df = EN[o.t]; if (df.kind === 'boss') { if (df.contact(W, o, 'frost', P)) { e.dead = 1; emit(W, 'pop', e.x + 10, e.y + 10, { b: 1 }); return; } } else if (df.kind === 'foe' && !df.big && o.t !== 'crusher' && !(o.t === 'sunspore' && o.st === 4)) { if (df.contact && (o.t === 'snap' || o.t === 'skipper') && df.contact(W, o, 'x', P)) continue; e.dead = 1; killFoe(W, o, 'bubble'); emit(W, 'pop', e.x + 10, e.y + 10, { b: 1 }); if (o.dead) for (let k = 0; k < 2; k++) spawn(W, 'spark', o.x + 3, o.y, { vx: (rnd(W) - .5) * 120, vy: -120 - rnd(W) * 60 }); return; } }
  },
};
// echo: leave an afterimage, press again to snap back to it with a burst of light
function echo(W, P) {
  if (P.et > 0) { const x = P.x, y = P.y; if (freeAt(W, P.ex, P.ey, 10, 15)) { P.x = P.px = P.ex; P.y = P.py = P.ey; P.vx = 0; P.vy = -120 * P.grav; P.dashT = 0; P.pound = 0; P.ground = 0; P.ride = 0; P.dashN = dashMax(W); P.jets = 1; P.inv = Math.max(P.inv, .35); const b = { x: P.x - 26, y: P.y - 22, w: 62, h: 58 }; for (const e of W.ents) if (e.aw && !e.dead && EN[e.t].kind === 'foe' && !EN[e.t].big && boxHit(e, b)) killFoe(W, e, 'echo'); emit(W, 'echo', P.x + 5, P.y + 8, { fx: x + 5, fy: y + 8, far: Math.abs(P.x - x) > 300 ? 1 : 0 }); } P.et = 0; P.cd = .5; }
  else { P.ex = P.x; P.ey = P.y; P.et = 5; P.cd = .15; emit(W, 'echoSet', P.x + 5, P.y + 8); }
}
