// ============================================================================
// sim/boss6.js : THE CHRONARCH, ghost of the midnight clock (world 6)
// The giant dial behind him IS the fight: every attack he finishes moves the clock on
// one hour. At XII the bell tolls, his spells shatter and he kneels = vulnerable.
// Stomping him while he casts is safe and knocks the clock on an extra hour.
//   H hands      pie-slice warning on the dial 1.32/1.26/1.2 s, then a beam sweeps ONLY that slice
//   C cogs       tell .70 s; cogs arc down beside you, bite .45 s, then REWIND along the same dotted path
//   P pendulum   blade held .85 s at one side, 2-3 swings (jump it, or stand by a wall)
//   D two hands  both side slices, then the middle slice (tells 1.15 s)
//   S slow time  bubble marks your spot .75 s, inside it you move at half speed for 4 s; cogs follow
//   K shades     one or two petrifying ghosts plus a pendulum
// ============================================================================
ARENAS.bossChron = [`
#................................#
#................................#
#................................#
#................................#
|................................|
|................F...............|
|................................|
|................B...............|
|..====....................====..|
|................................|
|................................|
|................................|
##################################
##################################
##################################`, { arena: 1, B: ['bossChron'], F: ['chrface'] }];
const CHR_PAT = ['', 'CHPH', 'SHKH', 'DCKDSK'], CHR_HR = [0, 10, 10, 9];   // spells per phase, hour the clock restarts at
const CHR_CX = 272, CHR_CY = 94;                   // dial centre, relative to the arena's top-left
const chrSpots = [[272, 90], [156, 88], [388, 88], [272, 166]];   // XII, X, II, kneeling spot on the floor
const chrAt = (W, e, s) => { const A = arenaOf(W); e.x = e.px = A.x0 + chrSpots[s][0] - 17; e.y = e.py = A.y0 + chrSpots[s][1] - 24 + (s === 3 ? 2 : 0); e.sp = s; };
const chrClear = W => { for (const o of W.ents) if (o.aw && !o.dead && (o.t === 'shade' || EN[o.t].boss)) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, o.y + o.h / 2); } };
function chrHand(W, a0, a1, warn, dur, k) { const A = arenaOf(W); spawn(W, 'chrhand', A.x0 + CHR_CX - 8, A.y0 + CHR_CY - 8, { a0, a1, warn, dur, k: k || 0 }); }
EN.chrface = { kind: 'deco' };                     // art only: the dial (reads the boss for the hour)
// beam from the dial centre. angle 0 = straight down, + = right. Harmless until e.warn has passed.
const chrAng = e => lerp(e.a0, e.a1, clamp((e.tm - e.warn) / e.dur, 0, 1));
EN.chrhand = {
  kind: 'haz', w: 16, h: 16, m: 99,
  boss: 1, upd(W, e, P) {
    const t0 = e.tm; e.tm += DT; if (t0 < e.warn && e.tm >= e.warn) emit(W, 'laser', e.x + 8, e.y + 8, { st: 2 });
    if (e.tm > e.warn + e.dur + .15) { e.dead = 1; return; } if (e.tm < e.warn || e.tm > e.warn + e.dur) return;
    const a = chrAng(e), sx = Math.sin(a), cy = Math.cos(a), dx = P.x + 5 - e.x - 8, dy = P.y + 8 - e.y - 8;
    if (dx * sx + dy * cy > 16 && Math.abs(dx * cy - dy * sx) < 1.5 + 4 * Math.abs(cy) + 6 * Math.abs(sx)) hurt(W, 'hand', e.x + 8 + (dx - sgn(e.a1 - e.a0) * 4));
  },
};
const CHR_PL = 158, CHR_PA = 1.12, CHR_PW = 2.05;  // pendulum length, amplitude, angular speed
const chrPendA = e => e.side * CHR_PA * (e.tm < e.warn ? Math.min(1, e.tm / .35) : Math.cos(CHR_PW * (e.tm - e.warn)));
EN.chrpend = {
  kind: 'haz', w: 16, h: 16, m: 99, boss: 1, upd(W, e, P) {
    const t0 = e.tm; e.tm += DT; if (t0 < e.warn && e.tm >= e.warn) emit(W, 'cannon', e.x + 8, e.y + 8, { dir: -e.side }); const end = e.warn + e.n * Math.PI / CHR_PW;
    if (e.tm > end + .4) { e.dead = 1; return; } if (e.tm < .35 || e.tm > end) return; const a = chrPendA(e);
    hz(W, e.x + 8 + Math.sin(a) * CHR_PL, e.y + 8 + Math.cos(a) * CHR_PL, 11, P, 'blade');
  },
};
// cog: out .95 s → bites the floor .45 s → rewinds .95 s along the same arc
const chrCogU = e => e.tm < .95 ? Math.max(0, e.tm / .95) : e.tm < 1.4 ? 1 : 1 - (e.tm - 1.4) / .95;
const chrCogX = (e, u) => lerp(e.sx, e.tx, u), chrCogY = (e, u) => lerp(e.sy, e.ty, u) - Math.sin(u * Math.PI) * 46;
EN.chrcog = {
  kind: 'haz', w: 16, h: 16, m: 99, boss: 1, upd(W, e, P) {
    const t0 = e.tm; e.tm += DT; if (e.tm < 0) return; if (t0 < .95 && e.tm >= .95) emit(W, 'clank', e.tx, e.ty); if (t0 < 1.4 && e.tm >= 1.4) emit(W, 'tick', e.tx, e.ty);
    if (e.tm > 2.35) { e.dead = 1; return; } const u = chrCogU(e); e.x = chrCogX(e, u) - 8; e.y = chrCogY(e, u) - 8; if (e.tm > .12) hz(W, e.x + 8, e.y + 8, 7, P, 'cog');
  },
};
EN.chrslow = {                                     // half-speed time: positions and gravity both run at .5
  kind: 'haz', w: 76, h: 76, m: 99, boss: 1, upd(W, e, P) {
    e.tm += DT; if (e.tm > 4.75) { e.dead = 1; return; } if (e.tm < .75 || P.st !== 'play') { e.on = 0; return; }
    const inside = Math.hypot(P.x + 5 - e.x - 38, P.y + 8 - e.y - 38) < 40;
    if (inside && P.over <= 0) { P.x = P.px + (P.x - P.px) * .5; if (!P.ground) P.y = P.py + (P.y - P.py) * .5; if (e.on) { const d = P.vy - e.pv; if (Math.abs(d) < 25 && !P.ground) P.vy = e.pv + d * .5; } e.pv = P.vy; if (!e.on) emit(W, 'tick', P.x, P.y); }
    e.on = inside ? 1 : 0;
  },
};
EN.bossChron = {
  kind: 'boss', name: 'The Chronarch', title: 'Keeper of the Last Hour', w: 34, h: 48, hp: 6,
  upd(W, e, P) {
    if (bossIdle(W, e)) return; e.tm += DT; const A = arenaOf(W), px = P.x + 5, ph = e.ph, cx = e.x + 17;
    if (!e.in) { e.in = 1; e.hr = CHR_HR[1]; e.n = 0; e.st = 0; e.tm = -1.4; e.sp = 0; emit(W, 'roar', cx, e.y); }
    if (e.st !== 9) e.dir = faceP(e, P);
    if (e.st === 0) {                              // choose the next hour's spell, fade out
      if (e.tm > .42 - ph * .06) { e.k = CHR_PAT[ph][e.n % CHR_PAT[ph].length]; e.st = 1; e.tm = 0; e.nud = 0; }
    } else if (e.st === 1) {
      if (e.tm > .28) { chrAt(W, e, e.k === 'C' || e.k === 'S' ? (px < A.x0 + CHR_CX ? 2 : 1) : 0); e.st = 2; e.tm = 0; emit(W, 'unstone', e.x + 17, e.y + 24); }
    } else if (e.st === 2) { if (e.tm > .3) { e.st = 3; e.tm = 0; chrCast(W, e, P, A); } }
    else if (e.st === 3) {                         // spell running
      if (e.th && e.tm > e.th) { const n = e.nc || 3; e.th = 0; for (let i = 0; i < n; i++) spawn(W, 'chrcog', cx - 8, e.y, { tm: -i * .14, sx: cx + e.dir * 18, sy: e.y + 10, tx: clamp(px + (i - (n - 1) / 2) * 54, A.x0 + 26, A.x1 - 26), ty: A.y1 - 48 - 7, k: i }); emit(W, 'spit', cx, e.y); }
      if (e.tm > e.du) chrHour(W, e, 1);
    } else if (e.st === 8) {                       // midnight: he is dragged to the floor
      if (e.tm > .35 && e.sp !== 3) { chrAt(W, e, 3); emit(W, 'thud', e.x + 17, A.y1 - 48, { big: 1 }); }
      if (e.tm > .8) { e.st = 9; e.tm = 0; emit(W, 'stone', e.x + 17, e.y + 20); }
    } else if (e.st === 9) { if (e.tm > 3.5 - ph * .25) { e.st = 10; e.tm = 0; } }
    else if (e.st === 10) { if (e.tm > .7) { chrAt(W, e, 0); emit(W, 'unstone', e.x + 17, e.y + 24); e.hr = CHR_HR[ph]; if (e.newPh) { e.newPh = 0; e.n = 0; if (P.hp < W.maxHp && !P.pow) { const A = arenaOf(W); spawn(W, 'item', A.x0 + CHR_CX - 7, A.y1 - 48 - 14, { k: 'berry', still: 1 }); } } e.st = 0; e.tm = 0; emit(W, 'tick', cx, e.y); } }  // the clock winds back
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const open = e.st === 9, solid = e.st === 3 || e.st === 0, x = P.x + 5;
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (!open && !solid) return 0; if (open) bossDmg(W, e, how === 'shell' ? 1 : .5); else emit(W, 'clank', e.x + 17, e.y + 12); return 1; }
    if (!open && !solid && how !== 'over') return 1;
    if (how === 'stomp' || how === 'pound' || how === 'over' || how === 'dash' && open) {
      if (open || how === 'over') { if (bossDmg(W, e, 1, x, P.y + 8)) { chrClear(W); e.st = 10; e.tm = 0; } }
      else if (e.hitT <= 0) { emit(W, 'clank', x, e.y); if (!e.nud && e.st === 3 && e.hr < 11) { e.nud = 1; e.hr++; e.n++; emit(W, 'tick', e.x + 17, e.y); } }
      if (how === 'dash') { P.dashT = 0; P.vx = faceP(e, P) * 170; P.vy = -170; P.lock = .15; P.dashN = 1; } else bounceBoss(W, P, e); return 1;
    }
    if (open || e.hitT > .3) return 1; if (boxHit(P, e, 7)) hurt(W, 'boss', e.x + 17); return 1;
  },
};
function chrHour(W, e, n) {
  e.hr += n; e.n++; emit(W, 'tick', e.x + 17, e.y); e.tm = 0;
  if (e.hr >= 12) { e.hr = 12; e.st = 8; chrClear(W); emit(W, 'toll', e.x + 17, e.y + 20); emit(W, 'rumble', e.x + 17, e.y + 20); } else e.st = 0;
}
function chrCast(W, e, P, A) {
  const ph = e.ph, L = 1.66, far = P.x + 5 < A.x0 + CHR_CX ? -1 : 1, warn = 1.38 - ph * .06; e.th = 0;
  const pend = n => spawn(W, 'chrpend', A.x0 + CHR_CX - 8, A.y0 + 6, { side: -far, warn: .85, n });
  emit(W, 'snort', e.x + 17, e.y);
  if (e.k === 'C') { e.th = .7; e.nc = 2 + ph; e.du = .7 + 1.9 + e.nc * .14; }
  else if (e.k === 'H') { chrHand(W, far * L, far * .06, warn, 1.1); e.du = warn + 1.1; if (ph > 1) { chrHand(W, -far * L, -far * .06, warn * 2 + .35, 1.1, 1); e.du = warn * 2 + 1.45; } }
  else if (e.k === 'D') { chrHand(W, -L, -.52, 1.15, .95); chrHand(W, L, .52, 1.15, .95); chrHand(W, far * .74, -far * .74, 3, 1.05, 1); e.du = 4.05; }
  else if (e.k === 'P') { pend(2); e.du = .85 + 2.6; }
  else if (e.k === 'S') { spawn(W, 'chrslow', clamp(P.x + 5, A.x0 + 50, A.x1 - 50) - 38, A.y1 - 48 - 66, {}); e.th = .95; e.nc = 1 + ph; e.du = .95 + 1.9 + e.nc * .14; }
  else { for (let i = 0; i < ph - 1; i++) { let n = 0; for (const o of W.ents) if (o.t === 'shade' && !o.dead) n++; if (n < 2) { const s = i ? -far : far; spawn(W, 'shade', A.x0 + CHR_CX - s * 215 - 8, A.y0 + 40, { sp: 40 }); emit(W, 'screech', A.x0 + CHR_CX - s * 215, A.y0 + 48); } } pend(ph > 2 ? 3 : 2); e.du = .85 + (ph > 2 ? 3.6 : 2.6); }
}
