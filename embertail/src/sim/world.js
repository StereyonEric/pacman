// ============================================================================
// sim/world.js : world state, tile collision, player controller, combo/fever
// ============================================================================
let GH = 0;                                    // "ghost through phase blocks" flag for the actor being moved
let W_ = null;                                 // world being stepped (for terse helpers)
let MIR = 0;                                   // inside upside-down gravity the hero is stepped in a vertically mirrored world: rows, y and vy are flipped, the rules stay the same

const NOCH = Object.freeze({});                 // no charms, no modifiers
function newWorld(id, opt = {}) {
  const L = typeof id === 'string' ? compileStage(id) : id, D = L.def;
  const W = {
    id: L.id, L, w: L.w, h: L.h, tiles: L.tiles.slice(), coins: L.coins.slice(), shared: 0,
    ents: L.ents.map(e => EN[e.t].kind === 'relic' && (opt.relics || 0) & (1 << e.i) ? { ...e, ghost: 1 } : e),
    eid: L.eid, t: 0, time: 0, seed: 1234567, ev: [],
    state: 'play', out: null, stT: 0,
    phase: 0, phT: 0, bloomT: 0, rest: 0, rise: null, wall: null, arena: 0, boss: null, slow: 0,
    score: 0, coinsGot: 0, relics: 0, deaths: 0, kills: 0, hits: 0,
    combo: 0, comboT: 0, best: 0, heat: 0, fever: 0, streak: 0, gT: 0, moved: 0,
    cp: { x: L.start.x, y: L.start.y, n: 0 }, maxHp: (opt.maxHp || 3) + (opt.charms && opt.charms.fur ? 1 : 0), assist: opt.assist || 0, P: null,
    ch: opt.charms || NOCH, mods: opt.mods || NOCH, keys: 0, kg: 0, had: opt.relics || 0, br: null, brn: null, glyphs: opt.glyphs || 0, wind2: opt.charms && opt.charms.wind ? 1 : 0,
  };
  if (W.mods.glass) W.maxHp = 1;
  spawnPlayer(W); initHazards(W);
  return W;
}
function initHazards(W) {
  const D = W.L.def;
  W.rise = D.rise ? { on: 0, y: D.rise.from * T, to: D.rise.to * T, spd: D.rise.speed, trig: (D.rise.trigger || 0) * T, vert: D.rise.vert ? 1 : 0, kind: D.rise.kind || 'magma' } : null;
  W.wall = D.wall ? { on: 0, x: (D.wall.from || 0) * T, to: D.wall.to * T, spd: D.wall.speed, trig: (D.wall.trigger || 0) * T } : null;
  if (W.rise && W.L.areas.length > 1) { const A = W.L.areas, o = D.rise.vert ? A[0] : A.find(a => W.rise.trig < a.r) || A[0]; W.rise.a0 = o.l; W.rise.a1 = o.r; }      // it rises in one room only: the rooms beside it stay dry
  if (W.rise && W.cp.n && riseAt(W, W.cp.x)) W.rise.y = Math.min(W.L.h * T, Math.max(W.rise.y, 0), W.cp.y + 9 * T) || W.rise.y;
  if (W.rise && W.cp.n && riseAt(W, W.cp.x)) W.rise.y = Math.max(W.cp.y + 10 * T, W.rise.to);
  if (W.wall && W.cp.n) { W.wall.x = W.cp.x - 15 * T; W.wall.trig = W.cp.x > W.L.areas[0].r ? 1e9 : Math.max(W.wall.trig, W.cp.x + 10); }   // the chaser waits for your first step to the right
  W.calm = 1;                                                    // at the start and back at a checkpoint the chase waits for your first input, and nothing hurts you
}
const riseAt = (W, x) => W.rise.a1 === undefined || x > W.rise.a0 && x < W.rise.a1;
// through a door or pipe: a chasing wall never follows into another room. Back on the main road it waits 15 tiles behind for your first step
function warpWall(W, P) {
  const V = W.wall, D = W.L.def.wall; if (!V) return; V.on = 0;
  if (P.x > W.L.areas[0].r) V.trig = 1e9; else if (P.x > (D.trigger || 0) * T) { V.x = P.x - 15 * T; V.trig = P.x + 10; } else V.trig = (D.trigger || 0) * T;
}
function spawnPlayer(W) {
  W.P = {
    x: W.cp.x, y: W.cp.y, w: 10, h: 15, px: W.cp.x, py: W.cp.y, vx: 0, vy: 0, face: 1, ground: 1, slope: 0, ice: 0, conv: 0,
    coy: 0, buf: 0, wall: 0, wallT: 0, slideT: 0, lock: 0, cut: 0, jumping: 0, drop: 0, wx: 0,
    dashT: 0, dx: 0, dy: 0, dashN: 1, dashCd: 0, pound: 0, poundT: 0, landT: 0, crouch: 0,
    grav: 1, low: 0, sand: 0, hook: 0, hx: 0, hy: 0, hl: 0, ha: 0, hw: 0, rail: 0, rv: 0, roll: 0, pt: 0, nt: 0, ex: 0, ey: 0, et: 0, fly: 0, lastG: 0, sub: 0, bid: 0, grip: 0, hk0: 0,
    hp: W.maxHp, pow: null, over: 0, inv: 1, cd: 0, jets: 1, glide: 0, swim: 0, strokeT: 0,
    sb: 0, rvy: 0, ab: 0, lastWall: 0, wk: 0, st: 'play', sT: 0, sx: W.cp.x, sy: W.cp.y, fx: 0, fy: 0, pin: 0, nd: 0, ride: 0, ghost: 0, pipe: 0, skid: 0, wj: 0,
  };
}
// respawn at checkpoint: enemies & platforms reset, coins/relics/bricks persist
function respawn(W) {
  const L = W.L, won = bossWon(W);
  W.ents = L.ents.map(e => EN[e.t].kind === 'relic' && (W.relics | W.had) & 1 << e.i ? { ...e, ghost: 1, got: W.relics >> e.i & 1 } : e).filter(e => !(e.t === 'key' && W.kg & 1 << e.i || e.t === 'letter' && W.glyphs & 1 << e.i));
  for (const k in L.boxes) if (W.tiles[k] === USED && L.boxes[k] !== 'coin' && L.boxes[k] !== 'multi') setT(W, +k, L.tiles[k]);
  W.flow = null; W.brn = null; W.arena = 0; W.boss = null; W.bloomT = 0; W.combo = 0; W.comboT = 0; W.fever = 0; W.heat *= .5; W.streak = 0;
  spawnPlayer(W); initHazards(W);
  if (won) { W.arena = 2; W.ents = W.ents.filter(e => EN[e.t].kind !== 'boss'); spawn(W, 'core', (L.arena.x0 + L.arena.x1) / 2 - 8, L.arena.y1 - 7 * T, {}); }   // a beaten boss stays beaten: its core comes to you
  emit(W, 'respawn', W.P.x + 5, W.P.y + 8);
}
const emit = (W, t, x, y, o) => { if (!W.quiet) W.ev.push({ t, x, y: MIR ? W.h * T - y : y, ...(o || {}) }); };
function rnd(W) { W.seed = (W.seed * 1103515245 + 12345) & 0x7fffffff; return W.seed / 0x7fffffff; }
function setT(W, i, v) { if (W.shared) { W.tiles = W.tiles.slice(); W.coins = W.coins.slice(); W.shared = 0; } W.tiles[i] = v; }
function setC(W, i, v) { if (W.shared) { W.tiles = W.tiles.slice(); W.coins = W.coins.slice(); W.shared = 0; } W.coins[i] = v; }
// cheap copy-on-write snapshot (used by the solver)
function cloneW(W) {
  const o = { ...W, P: { ...W.P }, cp: { ...W.cp }, ev: [], ents: W.ents.map(e => e.aw ? { ...e } : e) }; o.awkE = W.awkE === W.ents ? o.ents : null;
  if (W.rise) o.rise = { ...W.rise }; if (W.wall) o.wall = { ...W.wall };
  W.shared = o.shared = 1; return o;
}
const areaAt = (W, x) => { for (const a of W.L.areas) if (x >= a.l && x < a.r) return a; return W.L.areas[0]; };

// ---------------------------------------------------------------- tile queries
function tAt(W, c, r) {
  if (c < 0 || c >= W.w) return SOLID;
  if (MIR) r = W.h - 1 - r;
  if (r < 0) return TF[W.tiles[c]] & F_SOL ? SOLID : AIR;
  if (r >= W.h) return AIR;
  const t = W.tiles[r * W.w + c]; return MIR && (t === SLR || t === SLL) ? SOLID : t;
}
function sol(W, c, r) {
  const t = tAt(W, c, r), f = TF[t];
  if (f & F_SOL) return 1;
  if (f & F_DYN) return t === PHA ? (!GH && W.phase === 0) : t === PHB ? (!GH && W.phase === 1) : t === GATE ? W.arena === 1 : 0;
  return 0;
}
const oneway = (W, c, r) => { const t = tAt(W, c, r); return t === ONEWAY || (t === LEAF && W.bloomT > 0); };
const isSlope = t => t === SLR || t === SLL;
const slopeY = (t, c, r, x) => { const f = clamp(x - c * T, 0, T); return (r + 1) * T - (t === SLR ? f : T - f); };
const liqAt = (W, x, y) => { const t = tAt(W, Math.floor(x / T), Math.floor(y / T)); return TF[t] & F_LIQ ? t : 0; };
const boxHit = (a, b, m = 0) => a.x < b.x + b.w - m && a.x + a.w > b.x + m && a.y < b.y + b.h - m && a.y + a.h > b.y + m;
const freeAt = (W, x, y, w, h) => {
  for (let r = Math.floor((y + EPS) / T); r <= Math.floor((y + h - EPS) / T); r++)
    for (let c = Math.floor((x + EPS) / T); c <= Math.floor((x + w - EPS) / T); c++) if (sol(W, c, r)) return 0;
  return 1;
};
function moveX(W, e, dx) {
  if (!dx) return 0;
  const n = Math.ceil(Math.abs(dx) / 8), s = dx / n;
  for (let i = 0; i < n; i++) {
    const pc = s > 0 ? Math.floor((e.x + e.w - EPS) / T) : Math.floor((e.x + EPS) / T);
    e.x += s;
    const c = s > 0 ? Math.floor((e.x + e.w - EPS) / T) : Math.floor((e.x + EPS) / T);
    const r0 = Math.floor((e.y + EPS) / T), r1 = Math.floor((e.y + e.h - EPS) / T), ft = e.y + e.h;
    for (let r = r0; r <= r1; r++) {
      const t = tAt(W, c, r); let b = 0;
      if (sol(W, c, r)) {
        b = !((e.slope || pc === c || isSlope(tAt(W, Math.floor((e.x + e.w / 2) / T), r1))) && r === r1 && ft - r * T <= e.w / 2 + 4 && !sol(W, c, r - 1));   // (also when jumping off a slope: the next block's corner never kills your run-up)
        if (b && pc === c) { e.x -= s; return sgn(s); }              // was already overlapping (slope corner): stop, never teleport
      }
      else if (t === SLR && s < 0) b = ft > r * T + 7 && !e.slope && Math.floor((e.x + e.w / 2) / T) > c;
      else if (t === SLL && s > 0) b = ft > r * T + 7 && !e.slope && Math.floor((e.x + e.w / 2) / T) < c;
      if (b) { e.x = s > 0 ? c * T - e.w : (c + 1) * T; return sgn(s); }
    }
  }
  return 0;
}
// returns 1 landed, -1 bonked, 0 nothing. e.slope is updated.
function moveY(W, e, dy, thru) {
  const c0 = Math.floor((e.x + EPS) / T), c1 = Math.floor((e.x + e.w - EPS) / T);
  if (dy >= 0) {
    const f0 = e.y + e.h, f1 = f0 + dy; let best = Infinity, sl = 0;
    for (let r = Math.floor((f0 - EPS) / T); r * T <= f1; r++) {
      if (r * T < f0 - EPS * 2) continue;
      for (let c = c0; c <= c1; c++) if (sol(W, c, r) || (!thru && oneway(W, c, r))) { best = r * T; break; }
      if (best < Infinity) break;
    }
    const cx = e.x + e.w / 2, cc = Math.floor(cx / T);
    for (let r = Math.floor((f0 - 9) / T); r <= Math.floor(f1 / T); r++) {
      const t = tAt(W, cc, r);
      if (isSlope(t)) { const y = slopeY(t, cc, r, cx); if (f1 >= y && f0 <= y + 9 && y <= best) { best = y; sl = 1; break; } }
    }
    if (best <= f1) { e.y = best - e.h; e.slope = sl; return 1; }
    e.y += dy; e.slope = 0; return 0;
  }
  const h1 = e.y + dy, r = Math.floor((h1 + EPS) / T); e.slope = 0;
  for (let c = c0; c <= c1; c++) if (sol(W, c, r) && e.y >= (r + 1) * T - EPS) { e.y = (r + 1) * T; return -1; }
  e.y = h1; return 0;
}
// keep feet glued to slopes when walking over them
function glue(W, e, dx) {
  const cx = e.x + e.w / 2, cc = Math.floor(cx / T), ft = e.y + e.h, up = Math.abs(dx) + (e.slope ? 8 : 5), dn = Math.abs(dx) + 3;
  for (let r = Math.floor((ft - up) / T); r <= Math.floor((ft + dn) / T); r++) {
    const t = tAt(W, cc, r);
    if (isSlope(t)) { const y = slopeY(t, cc, r, cx); if (y >= ft - up && y <= ft + dn) { e.y = y - e.h; e.slope = 1; return 1; } }
    else if (e.slope && sol(W, cc, r) && r * T >= ft - up && r * T <= ft + dn && !sol(W, cc, r - 1)) { e.y = r * T - e.h; e.slope = 0; return 1; }
  }
  return 0;
}

// ---------------------------------------------------------------- combo / fever / score
const comboMult = W => Math.min(1 + Math.floor(W.combo / 2), 10);
function addCombo(W, kind, x, y, pts, heat = 5) {
  W.combo++; W.comboT = W.ch.keeper ? 1.6 : 1.1; W.best = Math.max(W.best, W.combo);
  const m = comboMult(W) * (W.fever > 0 ? 2 : 1); W.score += pts * m;
  if (W.fever > 0) W.fever = Math.min(W.fever + .35, W.ch.blaze ? 12 : 9);
  else { W.heat += (heat + Math.min(W.combo, 8) * 1.6) * (W.ch.kindle ? 1.4 : 1); if (W.heat >= 100) { W.heat = 0; W.fever = W.ch.blaze ? 11 : 8; emit(W, 'fever', x, y, { on: 1 }); } }
  emit(W, 'combo', x, y, { n: W.combo, m, kind, pts: pts * m });
}
function getCoins(W, n, x, y, quiet) {
  let k = W.fever > 0 ? n * 2 : n; if (W.ch.luck && (W.lk = (W.lk || 0) + k) >= 4) { k += W.lk >> 2; W.lk &= 3; } W.coinsGot += k; W.score += 50 * k;
  if (!quiet) emit(W, 'coin', x, y, { n: k, s: W.streak });
}
function coinPickup(W, n, x, y) {
  W.streak++; getCoins(W, n, x, y);
  if (!W.P.ground) { W.comboT = Math.max(W.comboT, .7); if (W.streak % 4 === 0) addCombo(W, 'coins', x, y, 50, 3); }
  else W.heat = Math.min(99, W.heat + .5);
}
function stepCombo(W) {
  const P = W.P; if (P.st === 'pipe') return;      // clocks stand still while a pipe or door carries you
  if (P.ground) W.gT += DT; else W.gT = 0;
  if (W.combo > 0) {
    if (P.ground && W.gT > .12) W.comboT -= DT * 2.6;
    if (W.comboT <= 0) {
      const n = W.combo; W.combo = 0; W.streak = 0;
      if (n >= 3) { const b = Math.min(75, Math.floor(n * n / 6) + 1); W.score += 100 * n; getCoins(W, b, P.x + 5, P.y, 1); emit(W, 'comboEnd', P.x + 5, P.y, { n, coins: b }); }
    }
  } else if (P.ground) W.streak = 0;
  if (W.fever > 0) { W.fever -= DT; if (W.fever <= 0) { W.fever = 0; emit(W, 'fever', P.x, P.y, { on: 0 }); } }
  else if (P.ground && !W.combo) W.heat = Math.max(0, W.heat - DT * 2.2);
}

// ---------------------------------------------------------------- box bonking & breaking
function breakTile(W, c, r, how) {
  const i = i_(W, c, r), t = W.tiles[i];
  if (c < 0 || c >= W.w || t !== BRICK && t !== CRACK) return 0;
  setT(W, i, AIR); W.score += 50; emit(W, 'brick', c * T + 8, r * T + 8, { how, crack: t === CRACK });
  bumpAbove(W, c, r); return 1;
}
function bumpAbove(W, c, r) {                       // things standing on a bonked block get knocked out
  const b = { x: c * T, y: r * T - 6, w: T, h: 8 }; if (MIR) b.y = W.h * T - b.y - 8;
  { const mir = MIR; MIR = 0; for (const e of W.ents) if (e.aw && EN[e.t].kind === 'foe' && !e.dead && boxHit(e, b)) killFoe(W, e, 'bump', 1); MIR = mir; }
  if (r > 0 && W.coins[i_(W, c, r - 1)]) { const i = i_(W, c, r - 1), n = W.coins[i]; setC(W, i, 0); coinPickup(W, n === 2 ? 10 : 1, c * T + 8, r * T - 8); }
}
const i_ = (W, c, r) => (MIR ? W.h - 1 - r : r) * W.w + c;
function bonk(W, c, r, how) {
  if (r < 0 || c < 0 || c >= W.w || r >= W.h) return 0;
  const i = i_(W, c, r), t = W.tiles[i], x = c * T + 8, y = r * T;
  if (t === BRICK || t === CRACK && how !== 'head') return breakTile(W, c, r, how);
  if (t !== BOX && t !== HIDDEN) return 0;
  let item = W.L.boxes[i] || 'coin'; const dn = how === 'pound';
  if (item === 'multi') {
    W['m' + i] = (W['m' + i] || 0) + 1; getCoins(W, 1, x, y - 8); if (how === 'pound') getCoins(W, 2, x, y - 8, 1);
    if (W['m' + i] >= 8) setT(W, i, USED); emit(W, 'box', x, y, { i, item, dn }); bumpAbove(W, c, r); return 1;
  }
  setT(W, i, USED); emit(W, 'box', x, y, { i, item, dn }); bumpAbove(W, c, r);
  if (item === 'coin') { getCoins(W, 1, x, y - 8); if (!W.P.ground) W.comboT = Math.max(W.comboT, .5); return 1; }
  if (item === 'auto') item = W.P.hp < W.maxHp ? 'berry' : (W.L.def.power || 'plasma');
  spawn(W, 'item', x - 7, dn ? y + T + 1 : y - 14, { k: item, vy: dn ? 20 : -190, vx: (W.P.x + 5 > x ? 1 : -1) * 30, tm: 0 });
  return 1;
}

// ---------------------------------------------------------------- damage / death
const bossWon = W => { if (W.arena === 2) return 1; const b = W.arena === 1 && bossOf(W); return b && b.dying ? 1 : 0; };   // the last blow has landed: nothing can take the win away
function hurt(W, src, fromX) {
  const P = W.P;
  if (P.inv > 0 || P.over > 0 || P.roll > 0 || P.st !== 'play' || W.state !== 'play' || W.calm || W.rest > .15 || bossWon(W)) return 0;          // calm: nothing touches you until you make the first move; rest: nor while you stand still in the light of a lantern
  P.hook = 0; P.rail = 0;
  W.hits++; W.combo = 0; W.comboT = 0; W.streak = 0;
  if (P.pow) { const keep = W.ch.grip && !P.grip; emit(W, 'hurt', P.x + 5, P.y + 8, { [keep ? 'loose' : 'lost']: P.pow, src }); if (keep) P.grip = 1; else { P.pow = null; P.grip = 0; } }
  else { P.hp--; emit(W, 'hurt', P.x + 5, P.y + 8, { hp: P.hp, src }); if (P.hp <= 0) { if (!W.wind2) return die(W, src); W.wind2 = 0; P.hp = 1; emit(W, 'wind2', P.x + 5, P.y + 8); } }
  P.inv = W.assist ? 2.6 : 1.6; P.dashT = 0; P.pound = 0; P.fly = 0; P.vy = -190 * P.grav; P.vx = (fromX !== undefined ? sgn(P.x + 5 - fromX) || 1 : -P.face) * 120; P.lock = .22; P.ground = 0; P.ride = 0; P.cut = 0;
  return 1;
}
function die(W, src) {
  const P = W.P; if (P.st === 'dead') return 1;
  P.st = 'dead'; P.sT = 0; P.hp = 0; P.hook = P.rail = P.roll = 0; P.pow = null; P.over = 0; W.deaths++; P.vx = 0; P.vy = -260; P.ride = 0; W.combo = 0; W.streak = 0; W.fever = 0;
  emit(W, 'die', P.x + 5, P.y + 8, { src }); return 1;
}
function pitFall(W, src) {                          // fell / melted: float back to safe ground for one heart
  const P = W.P, won = bossWon(W); if (P.st !== 'play') return;
  if (freeAt(W, P.sx, P.sy + 2, P.w, P.h)) { P.sx = W.cp.x; P.sy = W.cp.y; }      // that ground has been smashed since: use the checkpoint
  W.combo = 0; W.comboT = 0; W.streak = 0; if (!won) W.hits++;
  const doomed = W.rise && W.rise.on && riseAt(W, P.sx) && W.rise.y < P.sy + 40;
  if (!W.assist && !won) { if (P.pow) P.pow = null; if (!W.ch.cushion) P.hp--; }
  if (P.hp <= 0 && W.wind2 && !doomed) { W.wind2 = 0; P.hp = 1; emit(W, 'wind2', P.x + 5, P.y); }
  if (P.hp <= 0 || doomed) return die(W, src);
  if (W.wall) W.wall.x = Math.min(W.wall.x, P.sx - 8 * T);   // the chaser gives you the ground back: a fall costs a heart, not the run
  P.st = 'bubble'; P.sT = 0; P.fx = P.x; P.fy = Math.min(P.y, W.h * T + 10); P.vx = P.vy = 0; P.dashT = P.pound = 0; P.ride = 0; P.over = 0; P.hook = P.rail = P.roll = 0; P.grav = 1; P.sand = 0;
  const far = areaAt(W, P.fx) !== areaAt(W, P.sx) ? 1 : 0; if (far) { P.x = P.px = P.fx = P.sx; P.y = P.py = P.fy = P.sy - 60; }      // fell in another room than the one he last stood in: he comes down right above the safe ground, no flight through the rock
  emit(W, 'bubble', P.x + 5, P.y, { src, far });
}

// ---------------------------------------------------------------- player
// run f in real coordinates, also from inside the mirrored step
const unMir = (W, P, f) => { if (!MIR) return f(W, P); MIR = 0; flipP(W, P); f(W, P); flipP(W, P); MIR = 1; };
const flipP = (W, P) => { P.y = W.h * T - P.y - 15; P.vy = -P.vy; P.dy = -P.dy; };
const swapUD = b => b & ~(IN.U | IN.D) | (b & IN.U ? IN.D : 0) | (b & IN.D ? IN.U : 0);
const dashMax = W => W.ch.tail ? 2 : 1;
// which way is down here? Then one step of the hero: upside-down zones run the very same rules in a mirrored world
function stepPlayer(W, inp) {
  const P = W.P;
  if (P.st === 'play') {
    const fl = flowAt(W, P.x + 5, P.y + 8), g = fl === FL_ANTI ? -1 : 1; P.low = fl === FL_LOW || W.mods.moon && g > 0 ? 1 : 0;
    if (g !== P.grav) { P.grav = g; P.ground = P.coy = P.slope = P.ride = P.pound = P.jumping = P.cut = P.rail = P.hook = 0; P.dashN = Math.max(P.dashN, 1); P.jets = 1; emit(W, 'grav', P.x + 5, P.y + 8, { g }); }
    if (g < 0) { flipP(W, P); P.pin = swapUD(P.pin); MIR = 1; stepHero(W, swapUD(inp)); MIR = 0; flipP(W, P); P.pin = inp; } else stepHero(W, inp);
  } else stepHero(W, inp);
  GH = 0; touchTiles(W, P, inp);
}
function stepHero(W, inp) {
  const P = W.P, pr = inp & ~P.pin, D = W.L.def; P.pin = inp;
  P.sT += DT;
  for (const k of ['inv', 'over', 'cd', 'dashCd', 'landT', 'drop', 'lock', 'wallT', 'strokeT', 'skid', 'nt', 'fly', 'roll', 'et']) if (P[k] > 0) { P[k] = Math.max(0, P[k] - DT); if (k === 'over' && !P.over) emit(W, 'powerEnd', P.x, P.y); }
  if (!(inp & (IN.U | IN.D))) P.nd = 0;               // a door or pipe takes you again only after the stick was let go
  if (P.st !== 'play') return stepSpecial(W, P, inp, pr);
  const dir = (inp & IN.R ? 1 : 0) - (inp & IN.L ? 1 : 0), up = inp & IN.U, dn = inp & IN.D, boost = (W.fever > 0 ? 1.08 : 1) * (P.over > 0 ? 1.15 : 1) * (W.mods.turbo ? 1.15 : 1);
  if (dir || pr) W.moved = 1;
  // phase-block ghosting: never crush the player inside a block that just appeared
  // (feet on a slope always overlap the next block's corner by a few px: that is standing, not being crushed)
  const bh = P.h - (P.slope || isSlope(tAt(W, Math.floor((P.x + 5) / T), Math.floor((P.y + 14.9) / T))) ? 9 : 2);
  GH = 0; if (P.ghost) { P.ghost = 0; if (!freeAt(W, P.x, P.y, P.w, bh + 2)) { P.ghost = 1; GH = 1; } }
  else if (!freeAt(W, P.x + 1, P.y + 1, P.w - 2, bh)) { GH = 1; if (freeAt(W, P.x + 1, P.y + 1, P.w - 2, bh)) P.ghost = 1; else { GH = 0; unstick(W, P); } }
  const cx = P.x + 5, cy = P.y + 8, liq = liqAt(W, cx, cy) === WATER, fl = flowAt(W, cx, cy);
  if (liq !== !!P.swim) { P.swim = liq ? 1 : 0; emit(W, 'splash', cx, P.y + (liq ? 4 : 12), { v: P.vy }); if (liq) { P.vy *= .35; P.pound = 0; P.dashN = dashMax(W); P.jets = 1; } }
  const sandy = tAt(W, Math.floor(cx / T), Math.floor((P.y + 12) / T)) === QSAND;
  if (sandy && !P.sand) { emit(W, 'splash', cx, P.y + 13, { sand: 1, v: P.vy }); P.vy = Math.min(P.vy * .2, 60); P.pound = 0; P.dashT = 0; P.dashN = Math.max(P.dashN, 1); }
  P.sand = sandy ? 1 : 0;
  // --- jump buffering
  if (pr & IN.J) P.buf = PH.buf; else P.buf -= DT;
  P.coy = P.ground ? PH.coy : P.coy - DT;
  // --- dash
  if (pr & IN.A) P.ab = .12; else if (P.ab > 0) P.ab -= DT;
  if (P.hook) return stepHook(W, P, inp, pr, dir);
  if (P.rail && stepRail(W, P, inp, pr, dir)) return;
  if (P.ab > 0 && !P.ground && !P.swim && !MIR && P.dashT <= 0 && HK.length && grabHook(W, P)) return stepHook(W, P, inp, 0, dir);
  if (P.ab > 0 && P.dashCd <= 0 && P.dashT <= 0 && P.pound !== 1 && (P.ground || P.swim || P.dashN > 0)) {
    let dx = dir, dy = up ? -1 : (dn && !P.ground) ? 1 : 0;
    if (P.wall && !P.ground && !dir) dx = -P.wall;
    if (!dx && !dy) dx = P.face; if (P.ground && dy) { dy = up && !dir ? -1 : dy; }
    const m = dx && dy ? .7071 : 1; P.dx = dx * m; P.dy = dy * m; P.ab = 0;
    P.dashT = PH.dashT; P.dashCd = PH.dashCd; if (!P.ground && !P.swim) P.dashN--; if (dx) P.face = dx;
    P.pound = 0; P.jumping = 0; P.cut = 0; P.ride = 0; emit(W, 'dash', cx, cy, { dx: P.dx, dy: P.dy, air: !P.ground });
  }
  // --- ground pound
  if ((pr & IN.D) && !P.ground && !P.swim && !P.pound && P.dashT <= 0 && P.lock <= 0) { P.pound = 1; P.poundT = PH.poundWind; P.vx *= .25; P.vy = -40; emit(W, 'pound', cx, cy); }
  if (P.pound === 1) { P.poundT -= DT; if (P.poundT <= 0) { P.pound = 2; P.vy = PH.pound; } }
  // --- power button
  if (inp & IN.F) usePower(W, P, pr & IN.F, up);
  // --- horizontal
  const sprint = inp & IN.A, max = P.sand ? 54 : (P.swim ? (sprint ? PH.swimSprint : PH.swimRun) : (sprint ? PH.sprint : PH.run)) * boost;
  P.crouch = dn && P.ground && !P.swim ? 1 : 0;
  if (P.dashT > 0) {
    P.dashT -= DT; const sp = PH.dash * (P.swim ? .72 : P.dy < 0 ? .86 : 1); P.vx = P.dx * sp; P.vy = P.dy * sp;
    if (P.dashT <= 0) { P.vx = sgn(P.dx) * Math.max(max, PH.sprint * Math.abs(P.dx)); if (P.dy < 0) P.vy = -165; else if (P.dy > 0) P.vy = 200; }
  } else if (P.roll > 0) { P.vx = toward(P.vx, P.face * 255 * boost, 2400 * DT); if (dir) P.face = dir; }
  else if (P.lock > 0 || P.pound === 1) { /* committed */ }
  else {
    const slip = P.ground && P.ice, d = P.crouch ? 0 : dir, av = Math.abs(P.vx);
    if (d) {
      P.face = d;
      if (P.vx * d < 0) { P.vx = toward(P.vx, 0, (P.ground ? PH.skid * (slip ? .3 : 1) : PH.air * 1.6) * DT); if (P.ground && av > 90 && !P.skid) { P.skid = .2; emit(W, 'skid', cx, P.y + 15); } }
      else if (av > max) { if (!(P.ground && P.slope && P.ice && slopeDir(W, P) === d)) P.vx = toward(P.vx, d * max, (P.ground ? 420 : 110) * DT); }   // steering downhill on ice never slows a sled
      else P.vx = toward(P.vx, d * max, (av > PH.run * boost && !P.swim ? PH.sprAcc : P.ground ? PH.acc * (slip ? .42 : 1) : PH.air) * DT);
    } else P.vx = toward(P.vx, 0, (P.ground ? (P.crouch ? 260 : PH.fric) * (slip ? .09 : 1) : P.swim ? 420 : PH.airFric) * DT);
    if (P.ground && P.slope && (P.ice || P.crouch)) {          // slide down slopes
      const t = slopeDir(W, P); if (t) P.vx = clamp(P.vx + t * (P.crouch ? 900 : 420) * DT, -260, 260);
    }
  }
  // --- wall contact
  if (!P.ground && !P.swim && !P.sand && P.dashT <= 0) {
    const L1 = P.x > 3 && !freeAt(W, P.x - 2, P.y + 2, 2, 11), R1 = P.x < W.w * T - 13 && !freeAt(W, P.x + 10, P.y + 2, 2, 11);   // the edge of the map is not a climbable wall
    P.wall = R1 && (dir > 0 || !L1) ? 1 : L1 ? -1 : 0; if (P.wall) { P.wj = P.wall; P.wallT = PH.wallCoy; }
  } else P.wall = 0;
  const sliding = P.wall && dir === P.wall && P.vy > 0 && !P.pound;
  P.slideT = sliding ? P.slideT + DT : 0;
  // --- jump
  if (P.sb > 0) { P.sb -= DT; if (P.buf > 0) { P.vy = -PH.stompHi; P.jumping = 1; P.cut = 0; P.buf = 0; P.sb = 0; } }
  if (P.buf > 0) {
    if (P.sand) { const top = tAt(W, Math.floor(cx / T), Math.floor((P.y + 3) / T)) !== QSAND; P.vy = top ? -300 : -190; P.buf = 0; P.jumping = top ? 1 : 0; P.cut = 0; emit(W, top ? 'jump' : 'stroke', cx, cy, { sand: 1 }); }
    else if (P.swim) {
      if (P.strokeT <= 0) { const surf = liqAt(W, cx, P.y - 7) !== WATER; P.vy = surf ? -300 : -PH.stroke; P.strokeT = PH.strokeCd; P.buf = 0; P.jumping = surf ? 1 : 0; P.cut = 0; emit(W, surf ? 'jump' : 'stroke', cx, cy); }
    } else if (P.coy > 0 && P.ground && dn && onThru(W, P)) { P.drop = .18; P.buf = 0; P.ground = 0; P.coy = 0; P.ride = 0; }
    else if (P.coy > 0) {
      const hi = P.landT > 0; P.vy = -(PH.jump + PH.jumpRun * clamp(Math.abs(P.vx) / PH.sprint, 0, 1)) * (hi ? 1.16 : 1);
      if (P.dashT > 0) { P.dashT = 0; P.vx = sgn(P.dx || P.face) * 232; }
      if (P.rvy < 0) P.vy += P.rvy * .5;
      P.ground = 0; P.coy = 0; P.buf = 0; P.jumping = 1; P.cut = 0; P.ride = 0; P.slope = 0; P.pound = 0; phaseJump(W); emit(W, 'jump', cx, P.y + 15, { hi });
    } else if (P.wallT > 0 && !P.pound) {
      P.vx = -P.wj * PH.wallVx * boost; P.vy = -PH.wallVy; P.face = -P.wj; P.lock = PH.wallLock; P.buf = 0; P.wallT = 0; P.jumping = 1; P.cut = 0; P.dashT = 0;
      phaseJump(W); emit(W, 'wallJump', P.wj > 0 ? P.x + 10 : P.x, cy, { d: -P.wj });
      if (P.lastWall !== P.wj && P.wk < 4) { P.wk++; addCombo(W, 'wall', cx, cy, 50, 2); } P.lastWall = P.wj;   // alternate walls; 4 scoring kicks until you land or stomp
    }
  }
  // --- gravity
  if (P.dashT <= 0 && P.pound !== 1 && !(P.fly > 0)) {
    P.glide = 0;
    if (P.swim) {
      const v = up ? -PH.swimRun * .85 : dn ? 125 : PH.swimFall; P.vy += PH.swimG * DT;
      if (up) P.vy = toward(P.vy, v, 700 * DT); else if (dn) P.vy = toward(P.vy, v, 500 * DT); else if (P.vy > v) P.vy = toward(P.vy, v, 900 * DT);
    } else if (P.pound === 2) P.vy = PH.pound;
    else if (P.sand) { P.vy = P.vy < 0 ? P.vy + 620 * DT : toward(P.vy, W.ch.anchor ? 15 : 25, 900 * DT); }
    else {
      const held = inp & IN.J; if (P.jumping && !held && P.vy < -70) P.cut = 1;
      const g = P.vy < 0 ? (P.cut && P.vy < -70 ? PH.gCut : PH.gUp) : PH.gDn;
      P.vy += g * (held && Math.abs(P.vy) < 42 ? PH.hang : 1) * (P.low ? .42 : 1) * DT;
      let vmax = P.low ? 165 : W.ch.feather ? PH.fall * .72 : PH.fall;
      if (sliding && !onIceWall(W, P)) vmax = W.ch.claw ? 22 : PH.slide;
      if (P.pow === 'cloak' && held && P.vy > 0) { P.glide = 1; vmax = PH.glide; }
      if (P.vy > vmax) P.vy = toward(P.vy, vmax, 2600 * DT);
    }
  } else P.glide = 0;
  if (fl) {
    if (fl === FL_UP) { const tv = P.swim ? -150 : P.pow === 'cloak' && inp & IN.J ? -230 : -185; if (P.vy > tv && P.pound !== 2) P.vy -= (PH.gDn + 700) * DT; }
    else if (fl === FL_DOWN) P.vy = Math.min(P.vy + 700 * DT, 260);
  }
  P.wx = toward(P.wx, (fl === FL_RIGHT ? 62 : fl === FL_LEFT ? -62 : 0) * (W.ch.anchor ? .45 : 1), 420 * DT);
  if (P.ground && P.conv) P.wx = P.conv * 58;
  // --- move X
  const wasG = P.ground, dxm = (P.vx + P.wx) * DT;
  if (moveX(W, P, dxm)) {
    const hd = sgn(dxm), c = Math.floor((hd > 0 ? P.x + 11 : P.x - 1) / T);
    if (P.dashT > 0 && P.dx || P.roll > 0) {
      let any = 0; for (let r = Math.floor(P.y / T); r <= Math.floor((P.y + 14) / T); r++) any |= breakTile(W, c, r, 'dash') && tAt(W, c, r) === AIR;
      if (!any) {                                    // dash ledge-snap
        const lift = P.y + 15 - Math.floor((P.y + 15) / T) * T;
        if (lift <= 7 && freeAt(W, P.x + hd * 2, P.y - lift - .1, P.w, P.h)) { P.y -= lift + .05; }
        else { P.dashT = 0; P.vx = 0; if (P.roll > 0) { P.face = -hd; P.vx = -hd * 160; if (P.vy > -60) P.vy = -90; } emit(W, 'thud', hd > 0 ? P.x + 10 : P.x, cy); }
      }
    } else {
      const lift = P.y + 15 - Math.floor((P.y + 15) / T) * T;    // tiny ledge forgiveness while airborne
      if (!wasG && P.vy >= -60 && lift <= 4 && lift > 0 && dir === hd && freeAt(W, P.x + hd * 2, P.y - lift - .1, P.w, P.h)) { P.y -= lift + .05; P.vy = Math.min(P.vy, 0); }
      else if (P.vx * hd > 0) P.vx = 0;
    }
  }
  // --- move Y
  P.ice = 0; P.conv = 0; let landed = 0; const vy0 = P.vy;
  if (wasG && P.vy >= 0 && P.dashT <= 0 && glue(W, P, dxm)) { landed = 1; }
  else {
    const y0 = P.y, res = moveY(W, P, P.vy * DT, P.drop > 0);
    if (res > 0) landed = 1;
    else if (res < 0) headBump(W, P);
    else if (P.vy < 0) hidBump(W, P, y0);
  }
  if (!landed) { landed = platLand(W, P, vy0); if (!landed && RL.length && P.vy >= 0 && P.nt <= 0 && !MIR && P.drop <= 0 && railLand(W, P, dxm)) return; } else P.ride = 0;
  if (landed) {
    if (!P.ground && !wasG) emit(W, 'land', P.x + 5, P.y + 15, { v: vy0, pound: P.pound === 2 });
    if (P.pound === 2) poundLand(W, P); else if (P.pound) P.pound = 0;
    P.ground = 1; P.vy = 0; P.dashN = dashMax(W); P.jets = 1; P.jumping = 0; P.cut = 0; P.lastWall = 0; P.wk = 0; P.lastG = 0; P.fly = 0; if (P.dashT > 0 && P.dy > 0) P.dashT = 0;
    if (!P.ride) {
      const r = Math.floor((P.y + 15.5) / T);
      for (const c of [Math.floor((P.x + 5) / T), Math.floor((P.x + 1) / T), Math.floor((P.x + 9) / T)]) { const t = tAt(W, c, P.slope ? r + 1 : r); if (t === ICE || (P.slope && tAt(W, c, r) !== AIR && D.iceSlopes)) P.ice = 1; if (t === CONVR) P.conv = 1; if (t === CONVL) P.conv = -1; if (t) break; }
      const c0 = Math.floor(P.x / T), c1 = Math.floor((P.x + 9.9) / T);
      if (!P.slope && TF[tAt(W, c0, r)] & F_SOL && TF[tAt(W, c1, r)] & F_SOL && TF[tAt(W, c0 - 1, r)] & F_SOL && TF[tAt(W, c1 + 1, r)] & F_SOL && TF[tAt(W, c0 + sgn(P.wx) * 3, r)] & F_SOL && W.gT > .15 && !P.conv && !P.sand && !MIR &&
        !(TF[tAt(W, c0 - 1, r - 1)] & F_HURT) && !(TF[tAt(W, c1 + 1, r - 1)] & F_HURT) && !(BO.length && BO.some(e => Math.abs(e.x + 8 - P.x - 5) < 40 && Math.abs(e.y - P.y - 7) < 14))) { P.sx = P.x; P.sy = P.y; }
    }
  } else { if (P.ground) { P.slope = 0; } P.ground = 0; P.ride = 0; }
}
const flowAt = (W, x, y) => { const c = Math.floor(x / T); let r = Math.floor(y / T); if (MIR) r = W.h - 1 - r; if (r < 0 && c >= 0 && c < W.w && (W.flow || W.L.flow)[c] === FL_ANTI) return FL_ANTI; return c < 0 || r < 0 || c >= W.w || r >= W.h ? 0 : W.flow ? W.flow[r * W.w + c] : W.L.flow[r * W.w + c]; };
const slopeDir = (W, P) => { const c = Math.floor((P.x + 5) / T), r = Math.floor((P.y + 14) / T); for (const k of [0, 1, -1]) { const t = tAt(W, c, r + k); if (isSlope(t)) return t === SLR ? -1 : 1; } return 0; };   // downhill direction
const onIceWall = (W, P) => tAt(W, Math.floor((P.wall > 0 ? P.x + 11 : P.x - 1) / T), Math.floor((P.y + 7) / T)) === ICE;
function onThru(W, P) { if (P.ride) return 1; const r = Math.floor((P.y + 15.5) / T), a = Math.floor(P.x / T), b = Math.floor((P.x + 9.9) / T); return (oneway(W, a, r) || oneway(W, b, r)) && !sol(W, a, r) && !sol(W, b, r); }
function phaseJump(W) { if (W.L.def.phase === 'jump') { W.phase ^= 1; emit(W, 'phase', W.P.x, W.P.y, { p: W.phase }); if (!freeAt(W, W.P.x, W.P.y, 10, 15)) { W.P.ghost = 1; GH = 1; } } }
function unstick(W, P) {
  for (let d = 1; d <= 28; d++) for (const [x, y] of [[0, -d], [-d, 0], [d, 0], [0, d], [-d, -d], [d, -d]]) if (freeAt(W, P.x + x, P.y + y, P.w, P.h)) { P.x += x; P.y += y; return; }
  die(W, 'crush');
}
function headBump(W, P) {
  // corner correction: slide around block corners instead of bonking
  const r = Math.floor((P.y - 1) / T);
  for (let k = 1; k <= PH.corner; k++) for (const s of [P.vx >= 0 ? 1 : -1, P.vx >= 0 ? -1 : 1]) if (freeAt(W, P.x + s * k, P.y - 2, P.w, P.h)) { P.x += s * k; P.y += P.vy * DT; return; }
  const a = Math.floor((P.x + 5) / T), order = [a, Math.floor((P.x + 1) / T), Math.floor((P.x + 9) / T)]; let hit = 0;
  for (const c of order) if (sol(W, c, r)) { hit = bonk(W, c, r, 'head'); break; }
  emit(W, 'bonk', P.x + 5, P.y, { hit }); P.vy = hit ? 30 : 20; P.cut = 0; P.jumping = 0; if (P.dashT > 0 && P.dy < 0) P.dashT = 0;
}
// an unseen box lets everything through, except a head that comes from below
function hidBump(W, P, y0) {
  const r = Math.floor(P.y / T), y = (r + 1) * T; if (y0 < y - EPS) return;
  for (const x of [5, 2, 8]) { const c = Math.floor((P.x + x) / T); if (tAt(W, c, r) !== HIDDEN) continue; P.y = y; emit(W, 'bonk', P.x + 5, y, { hit: bonk(W, c, r, 'head') }); P.vy = 30; P.cut = 0; P.jumping = 0; if (P.dashT > 0 && P.dy < 0) P.dashT = 0; return; }
}
function poundLand(W, P) {
  const r = Math.floor((P.y + 15.5) / T), a = Math.floor((P.x + 1) / T), b = Math.floor((P.x + 9) / T); let through = 0;
  for (let c = a; c <= b; c++) { if (breakTile(W, c, r, 'pound')) through = 1; else bonk(W, c, r, 'pound'); }
  P.landT = .16; P.lock = through ? 0 : .07; P.vx = 0;
  emit(W, 'poundLand', P.x + 5, P.y + 15, { through });
  if (through) { P.vy = 220; return; }
  P.pound = 0;
  const q = W.ch.quake ? 34 : 0, bx = { x: P.x - 24 - q, y: P.y - 4, w: 58 + q * 2, h: 24 }, mir = MIR; if (MIR) bx.y = W.h * T - bx.y - 24; MIR = 0;
  for (const e of W.ents) if (e.aw && !e.dead && EN[e.t].kind === 'foe' && e.fz <= 0 && !EN[e.t].big && boxHit(e, bx)) killFoe(W, e, 'quake');
  MIR = mir;
}
function usePower(W, P, tap, up) {
  const cx = P.x + 5, cy = P.y + 7;
  if (P.pow === 'plasma' && tap && P.cd <= 0) { let n = 0; for (const e of W.ents) if (e.t === 'shot') n++; if (n < 4) { P.cd = .2; spawn(W, 'shot', cx + P.face * 6 - 4, cy - 5, { k: 'plasma', vx: P.face * 265 + P.vx * .25, vy: up ? -240 : 40 }); emit(W, 'shoot', cx, cy, { k: 'plasma', d: P.face }); } }
  else if (P.pow === 'frost' && tap && P.cd <= 0) { let n = 0; for (const e of W.ents) if (e.t === 'shot') n++; if (n < 3) { P.cd = .32; spawn(W, 'shot', cx + P.face * 6 - 4, cy - 4, { k: 'frost', vx: P.face * 235 + P.vx * .25, vy: up ? -150 : 10 }); emit(W, 'shoot', cx, cy, { k: 'frost', d: P.face }); } }
  else if (P.pow === 'cloak' && tap && P.jets > 0 && P.dashT <= 0) { P.jets--; P.vy = -PH.jet; P.jumping = 0; P.cut = 0; P.pound = 0; P.ground = 0; P.coy = 0; P.ride = 0; P.dashN = Math.max(P.dashN, 1); emit(W, 'jet', cx, P.y + 15); }
  else if (P.pow === 'volt' && tap && P.cd <= 0) { P.cd = .34; unMir(W, P, zap); }
  else if (P.pow === 'terra' && tap && P.cd <= 0 && !P.swim) { P.cd = 1.25; P.roll = .85; P.pound = 0; P.vx = P.face * 235; if (P.ground) { P.vy = 0; } emit(W, 'roll', cx, P.y + 12, { d: P.face }); }
  else if (P.pow === 'tide' && tap && P.cd <= 0 && (P.ground || P.swim || P.jets > 0)) { const air = !P.ground && !P.swim; if (air) P.jets--; P.cd = .4; blowBubble(W, P, air || up); }
  else if (P.pow === 'echo' && tap && P.cd <= 0) unMir(W, P, echo);
}
function givePower(W, k) {
  const P = W.P, x = P.x + 5, y = P.y + 6;
  if (k === 'berry') { P.hp = Math.min(P.hp + 1, W.maxHp); }
  else if (k === 'over') { P.over = 9; W.combo = Math.max(W.combo, 0); }
  else { P.pow = k; P.grip = 0; }
  W.score += 500; emit(W, 'power', x, y, { k });
}
function touchTiles(W, P, inp) {
  if (P.st !== 'play') return;
  const mag = W.fever > 0 || P.over > 0 ? 20 : W.ch.magnet ? 14 : 3;
  for (let r = Math.floor((P.y - mag) / T); r <= Math.floor((P.y + 15 + mag) / T); r++) for (let c = Math.floor((P.x - mag) / T); c <= Math.floor((P.x + 10 + mag) / T); c++) {
    if (r < 0 || c < 0 || r >= W.h || c >= W.w) continue;
    const i = r * W.w + c; if (W.coins[i]) { const n = W.coins[i]; setC(W, i, 0); coinPickup(W, n === 2 ? 10 : 1, c * T + 8, r * T + 8); }
  }
  // spikes use a forgiving inset hitbox
  for (let r = Math.floor((P.y + 2) / T); r <= Math.floor((P.y + 14.5) / T); r++) for (let c = Math.floor((P.x + 2) / T); c <= Math.floor((P.x + 8) / T); c++) {
    const t = tAt(W, c, r);
    if (P.roll > 0) continue;
    if (t === SPIKE && P.y + 15 > r * T + 7 && P.vy * P.grav >= 0) hurt(W, 'spike', c * T + 8);
    else if (t === SPIKED && P.y < r * T + 9) hurt(W, 'spike', c * T + 8);
  }
  if (P.st !== 'play') return;
  if (tAt(W, Math.floor((P.x + 5) / T), Math.floor((P.y + 8) / T)) === FAKE) { if (!(W.fkT > W.t - 6)) emit(W, 'secret', P.x + 5, P.y + 8); W.fkT = W.t; }
  const ly = P.y + 11, lq = liqAt(W, P.x + 5, ly);
  if (lq === LAVA && P.over <= 0) return pitFall(W, 'lava');
  if (lq === LAVA && P.over > 0) { P.vy = -330; P.pound = 0; P.dashN = dashMax(W); P.jumping = 0; P.cut = 0; P.ground = 0; emit(W, 'splash', P.x + 5, P.y + 15, { lava: 1, v: 200 }); }
  if (P.y > W.h * T + 12) return pitFall(W, 'pit');
  if (P.y < -34 ? P.grav < 0 : P.y < areaAt(W, P.x).y0 - 24 && !P.ground && P.st === 'play' && tAt(W, Math.floor((P.x + 5) / T), Math.max(0, Math.floor(areaAt(W, P.x).y0 / T))) === AIR && flowAt(W, P.x + 5, areaAt(W, P.x).y0 + 8) === FL_ANTI) return pitFall(W, 'sky');      // out through the open top of an upside-down room
  if (P.sand && tAt(W, Math.floor((P.x + 5) / T), Math.floor((P.y + 2) / T)) === QSAND) { P.sub = (P.sub || 0) + DT; if (P.sub > (W.ch.anchor ? 2.2 : 1.3)) { P.sub = 0; return pitFall(W, 'sand'); } } else P.sub = 0;
  if (W.keys > 0) tryLock(W, P);
  if (W.rise && W.rise.on && P.y + 12 > W.rise.y && riseAt(W, P.x)) { if (P.over > 0) { P.vy = -360; P.pound = 0; P.dashN = dashMax(W); } else return pitFall(W, 'lava'); }
  if (W.wall && W.wall.on && P.x < W.wall.x) return die(W, 'void');
}
function stepSpecial(W, P, inp, pr) {
  P.ab = P.buf = 0;                                  // a dash or jump pressed just before is not replayed on return
  if (P.st === 'dead') { if (P.sT > .28) { P.vy += 900 * DT; P.y += P.vy * DT; } if (P.sT > 1.05) respawn(W); return; }
  if (P.st === 'bubble') {
    const k = clamp(P.sT / .75, 0, 1), s = k * k * (3 - 2 * k); P.x = lerp(P.fx, P.sx, s); P.y = lerp(P.fy, P.sy, s) - Math.sin(k * Math.PI) * 40;
    if (k >= 1) { P.st = 'play'; P.inv = 1.4; P.vx = P.vy = 0; P.y = P.sy; P.x = P.sx; P.px = P.x; P.py = P.y; P.ground = 1; P.wx = P.conv = 0; P.dashN = dashMax(W); P.jets = 1; } return;
  }
  if (P.st === 'pipe') {                             // sinking into / rising out of a pipe or door
    if (P.sT < .42) { P.y += (P.pd || 0) * 40 * DT; }
    else if (!P.warped) {
      P.warped = 1; if (P.stage) { W.state = 'win'; W.out = { warp: P.stage }; emit(W, 'warp', P.x, P.y); return; }
      P.x = P.tx; P.y = P.ty + (P.td === 'D' ? 16 : 0); P.sx = P.x; P.sy = P.ty; P.px = P.x; P.py = P.y; warpWall(W, P); if (W.rise && W.rise.on && riseAt(W, P.x)) W.rise.y = Math.max(W.rise.y, P.ty + 15 + 5 * T);      // no door leads straight into the rising heat
      emit(W, 'warped', P.x, P.y);
    } else if (P.sT < .84) { if (P.td === 'D') P.y = Math.max(P.ty, P.y - 40 * DT); }
    else { P.st = 'play'; P.warped = 0; P.y = P.ty; P.vx = P.vy = 0; P.inv = Math.max(P.inv, .5); if (!inp && W.arena !== 1) W.calm = 1; shield(W, 64); P.ground = 1; }
    return;
  }
  if (P.st === 'barrel') return stepBarrel(W, P, pr);
  if (P.st === 'launch') { P.x = P.fx; P.y = P.fy; if (P.sT > .32 || (inp & IN.J && P.sT > .1)) { P.st = 'play'; P.vx = P.tx; P.vy = P.ty; P.lock = P.tl; P.dashN = dashMax(W); P.jets = 1; P.jumping = 0; P.cut = 0; P.ground = 0; addCombo(W, 'launch', P.x + 5, P.y + 8, 100, 4); emit(W, 'launch', P.x + 5, P.y + 8, { vx: P.vx, vy: P.vy }); } return; }
  if (P.st === 'win') {                              // whoever has won sinks no more: quicksand, lava and the open bottom of the map bear him up, and he celebrates on top
    const soft = d => { const k = tAt(W, Math.floor((P.x + 5) / T), Math.floor((P.y + d) / T)); return k === QSAND || k === LAVA; }, low = P.y + 15 - (W.h - 1) * T, up = soft(10) || low > 4, on = up || soft(14) || low >= 0;
    P.vx = toward(P.vx, W.L.def.boss || P.sT > .5 ? 0 : 70, 400 * DT); moveX(W, P, P.vx * DT); P.vy = up ? -60 : on ? 0 : P.vy + 700 * DT; if (moveY(W, P, P.vy * DT) > 0) { P.vy = 0; P.ground = 1; } else P.ground = on ? 1 : 0; return;
  }
}
function winStage(W, secret, h) {
  if (W.state !== 'play') return;
  W.state = 'win'; W.stT = 0; W.out = { clear: 1, secret: secret ? 1 : 0, h: h || 0 };
  if (W.combo > 0) W.comboT = 0; W.P.st = 'win'; W.P.sT = 0; W.P.over = 0; W.P.dashT = 0; W.P.pound = 0; W.P.vx = clamp(W.P.vx, 0, 90); W.fever = 0;
  if (h > .55) getCoins(W, h > .85 ? 25 : 10, W.P.x, W.P.y, 1);
  W.score += Math.round(h * 50) * 100; emit(W, 'goal', W.P.x + 5, W.P.y + 8, { h, secret });
}

// ---------------------------------------------------------------- main step
// who steps out among foes that could not be seen before (a door, a portal, a lantern) has a moment to look
function shield(W, d) { const P = W.P; if (P.inv < .9 && W.ents.some(e => !e.dead && Math.abs(e.x + e.w / 2 - P.x - 5) < d && Math.abs(e.y + e.h / 2 - P.y - 7) < 48 && ['foe', 'haz', 'shot'].includes(EN[e.t].kind))) P.inv = .9; }
function stepWorld(W, inp) {
  W.t += DT; if (W.state === 'play') { if (W.moved) W.time += DT; } else W.stT += DT;
  const D = W.L.def, P = W.P;
  if (D.phase && D.phase.period) {
    const per = D.phase.period || 2, k = Math.floor(W.t / per) & 1, left = per - W.t % per;
    if (left < .5 && Math.floor(left / .167) !== W.phT) { W.phT = Math.floor(left / .167); emit(W, 'tick', P.x, P.y); }
    if (k !== W.phase) { W.phase = k; W.phT = 9; emit(W, 'phase', P.x, P.y, { p: k }); }
  }
  if (W.bloomT > 0) { W.bloomT -= DT; if (W.bloomT <= 0) { W.bloomT = 0; emit(W, 'bloomEnd', P.x, P.y); } }
  if (W.calm && inp) { W.calm = 0; shield(W, 48); }
  if (inp || !P.ground || P.st !== 'play' || W.arena === 1) { if (W.rest) { if (W.rest > .15) shield(W, 48); W.rest = 0; } }
  else W.rest = W.ents.some(e => e.t === 'check' && e.st && Math.abs(e.x + 3 - P.x) < (W.rest ? 90 : 48) && Math.abs(e.y + 17 - P.y) < (W.rest ? 60 : 30)) ? W.rest + DT : 0;      // a lit lantern is a safe place to catch your breath
  if (W.rise && !W.calm && riseAt(W, P.x)) { const R = W.rise; if (!R.on) { if (P.st === 'play' && (R.vert ? P.y < R.trig : P.x > R.trig)) { R.on = 1; emit(W, 'riseStart', P.x, P.y); } } else if (P.st !== 'dead' && P.st !== 'bubble' && W.state === 'play') { const far = R.y - P.y; R.y = Math.max(R.to, R.y - R.spd * (W.assist ? .6 : 1) * (far > 13 * T ? 2.6 : far < 5.5 * T ? .4 : 1) * DT); } }
  if (W.wall && !W.calm) { const V = W.wall; if (!V.on) { if (P.x > V.trig) { V.on = 1; V.x = Math.max(V.x, P.x - 13 * T); emit(W, 'wallStart', P.x, P.y); } } else if (P.st === 'play') { const far = P.x - V.x; V.x = Math.min(V.to, V.x + V.spd * (W.assist ? .6 : 1) * (far > 9.5 * T ? 2.4 : far < 7 * T ? .45 : 1) * DT); } }
  P.px = P.x; P.py = P.y; P.rvy = 0;
  stepEnts(W, 1);
  stepPlayer(W, inp);
  stepEnts(W, 0);
  stepCombo(W);
  const A = W.L.arena;
  if (A && W.arena === 1 && P.st === 'play') { const x = clamp(P.x, A.x0 + 1, A.x1 - 11); if (x !== P.x) { P.x = x; P.vx = 0; } }   // no climbing out over a gate
  if (A && W.arena === 0 && P.st === 'play' && P.ground && P.y > A.y0 && P.x > A.x0 + 3.5 * T && P.x < A.x1) { W.arena = 1; P.et = 0; if (P.sx < A.x0 + T) { P.sx = A.x0 + 2 * T; P.sy = A.y1 - 3 * T - 15; } emit(W, 'bossStart', P.x, P.y); }
}
