// ============================================================================
// sim/bosses.js : shared boss framework + Bramblehorn (world 1, reference boss)
// A boss is EN['boss…'] with kind:'boss', hp, name and:
//   init(W,e,P)  when it wakes · upd(W,e,P) each step · contact(W,e,how,P) → true when handled
//   how ∈ touch | stomp | pound | dash | over | shot | frost | shell
// Call bossDmg(W,e,n) to deal damage: it handles i-frames, phases (e.ph 1..3), death & the Ember Core.
// ============================================================================
// ARENAS[type] = blueprint segment for the boss room (used as the last segment of each x-4 stage).
// keys must include arena:1; '|' columns are gates that slam shut; the boss char maps to its type.
const ARENAS = {};
const arenaOf = W => W.L.arena;
const bossOf = W => W.ents.find(e => EN[e.t].kind === 'boss' && e.aw);
function bossDmg(W, e, n = 1, x, y) {
  if (e.hitT > 0 || e.dying || W.arena !== 1) return 0;
  const max = EN[e.t].hp; if (e.hp === undefined) e.hp = max; e.hp -= n; e.hitT = 1.1;
  addCombo(W, 'boss', x || e.x + e.w / 2, y || e.y, 500, 10); emit(W, 'bossHit', x || e.x + e.w / 2, y || e.y + 6, { hp: e.hp });
  const ph = clamp(1 + Math.floor((max - e.hp) / max * 3 + .001), 1, 3);
  if (e.hp <= 0) { e.dying = 1; e.dT = 0; e.vx = 0; for (const o of W.ents) if (o !== e && o.aw && !o.dead && (EN[o.t].kind === 'foe' || EN[o.t].boss || o.boss)) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, o.y + o.h / 2); } emit(W, 'bossDying', e.x + e.w / 2, e.y + e.h / 2); }
  else if (ph !== e.ph) { e.ph = ph; e.newPh = 1; emit(W, 'bossPhase', e.x + e.w / 2, e.y, { ph }); }
  return 1;
}
// call first in upd: returns true while the boss should do nothing else
function bossIdle(W, e) {
  if (e.hp === undefined) { e.hp = EN[e.t].hp; e.ph = 1; e.hitT = 0; }
  if (e.hitT > 0) e.hitT -= DT;
  if (e.dying) { e.dT += DT; if (e.dT > 2.2) { e.dead = 1; W.arena = 2; W.score += 10000; emit(W, 'bossDead', e.x + e.w / 2, e.y + e.h / 2); spawn(W, 'core', e.x + e.w / 2 - 8, e.y + e.h / 2 - 8, {}); } return 1; }
  return W.arena !== 1;
}
const bounceBoss = (W, P, e, vy) => { bounceOff(W, P, e.y); P.vy = Math.min(P.vy, -(vy || 300)); P.vx = (P.x + 5 < e.x + e.w / 2 ? -1 : 1) * 120; P.lock = .12; };
EN.core = { kind: 'trig', w: 16, h: 16, m: -4, upd(W, e, P) { const A = arenaOf(W); e.tm += DT; const tx = e.tm > 3 ? P.x : clamp(e.x, A.x0 + 40, A.x1 - 56), ty = e.tm > 3 ? P.y : A.y1 - 7 * T; e.x += (tx - e.x) * 1.8 * DT; e.y += (ty - e.y) * 1.8 * DT; }, hit(W, e) { if (e.tm < .6) return; e.dead = 1; winStage(W, 0, 1); } };
// shared boss hazards
EN.wave = { kind: 'haz', w: 12, h: 14, m: 2, boss: 1, upd(W, e) { e.tm += DT; if (moveX(W, e, e.vx * DT)) e.dead = 1; e.vy = 200; e.gr = moveY(W, e, e.vy * DT) > 0; if (!e.gr && e.tm > .3) e.dead = 1; if (e.tm > 4) e.dead = 1; }, hit(W, e, P) { hurt(W, 'wave', e.x + 6); } };
EN.rock = { kind: 'haz', w: 14, h: 14, m: 2, boss: 1, upd(W, e) { e.tm += DT; if (e.tm < (e.warn || .7)) return; e.vy = Math.min(e.vy + 700 * DT, 300); e.y += e.vy * DT; if (e.y > (e.gy || 1e9) - 14 || (!e.gy && e.tm > 1 && !freeAt(W, e.x + 3, e.y + 10, 8, 4))) { e.dead = 1; emit(W, 'shatter', e.x + 7, e.y + 7, { w: 14, h: 14, rock: 1 }); } }, hit(W, e, P) { if (e.tm > (e.warn || .7)) hurt(W, 'rock', e.x + 7); } };
const groundY = (W, x, y) => { let r = Math.floor(y / T); const c = Math.floor(x / T); while (r < W.h && !sol(W, c, r)) r++; return r * T; };

// ---------------------------------------------------------------- 1 · BRAMBLEHORN
ARENAS.bossBramble = [`
##..........................##
#............................#
#............................#
#............................#
|............................|
|............................|
|............................|
|..===..................===..|
|............................|
|............................|
|............................|
|.....................B......|
##############################
##############################
##############################`, { arena: 1, B: ['bossBramble'] }];
EN.bossBramble = {
  kind: 'boss', name: 'Bramblehorn', title: 'Terror of the Thicket', w: 42, h: 34, hp: 6,
  upd(W, e, P) {
    if (bossIdle(W, e)) { if (!e.dying || !e.gr) fallE(W, e); return; }
    e.tm += DT; const A = arenaOf(W), sp = 175 + e.ph * 28;
    if (e.st === 0) { e.dir = faceP(e, P); fallE(W, e); if (e.tm > 1.2 - e.ph * .15) { e.tm = 0; e.n = (e.n || 0) + 1; e.st = e.ph > 1 && e.n % 3 === 0 ? 4 : 1; e.rep = e.ph === 3 ? 1 : 0; emit(W, 'snort', e.x + 21, e.y); } }
    else if (e.st === 1) { fallE(W, e); if (e.tm > .62) { e.st = 2; e.tm = 0; emit(W, 'roar', e.x + 21, e.y + 10); } }
    else if (e.st === 2) {                         // charge
      const b = moveX(W, e, e.dir * sp * DT); fallE(W, e);
      if (b || e.x < A.x0 + 18 || e.x + e.w > A.x1 - 18) {
        emit(W, 'crush', e.x + 21 + e.dir * 20, e.y + 20); e.tm = 0;
        if (e.ph > 1) for (let k = 0; k < e.ph + 1; k++) spawn(W, 'rock', clamp(P.x + (k - 1) * 44 + (rnd(W) - .5) * 20, A.x0 + 24, A.x1 - 40), A.y1 - 15 * T, { warn: .7 + k * .18 });
        if (e.rep) { e.rep = 0; e.dir *= -1; e.st = 1; e.tm = .08; } else { e.st = 3; e.vy = -150; }
      }
    } else if (e.st === 3) { fallE(W, e); if (e.tm > 2.4 - e.ph * .25) { e.st = 0; e.tm = 0; } }   // stunned = vulnerable
    else if (e.st === 4) { fallE(W, e); if (e.tm > .55) { e.st = 5; e.tm = 0; e.vy = -370; e.gr = 0; e.vx = clamp((P.x - e.x - 16) / .8, -190, 190); emit(W, 'roar', e.x + 21, e.y); } }
    else if (e.st === 5) { moveX(W, e, e.vx * DT); fallE(W, e); if (e.gr) { e.st = 6; e.tm = 0; emit(W, 'crush', e.x + 21, e.y + 34); for (const d of [-1, 1]) spawn(W, 'wave', e.x + 15 + d * 24, e.y + 18, { vx: d * 135, dir: d }); } }
    else if (e.st === 6) { fallE(W, e); if (e.tm > 1.5) { e.st = 0; e.tm = .4; } }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const open = e.st === 3 || e.st === 6;
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open || how === 'shell') bossDmg(W, e, how === 'shell' ? 1 : .5); else emit(W, 'clank', e.x + 21, e.y + 10); return 1; }
    if (how === 'stomp' || how === 'pound') { if (open || e.hitT > 0) { const d = bossDmg(W, e, 1, P.x + 5, e.y); if (d) { e.st = 0; e.tm = -.4; } } else emit(W, 'clank', P.x + 5, e.y); bounceBoss(W, P, e); return 1; }
    if (how === 'over' || how === 'dash' && open) { if (bossDmg(W, e, 1)) { e.st = 0; e.tm = -.4; } P.dashT = 0; P.vx = -faceP(e, P) * -180; P.vy = -160; P.lock = .15; return 1; }
    if (open || e.hitT > .5) return 1;
    if (boxHit(P, e, 5)) hurt(W, 'boss', e.x + 21); return 1;
  },
};
