// ============================================================================
// sim/zz_endless.js : the side modes, simulation side (endless run, boss rush, daily trial).
// No clock, no dates, no chance of its own: everything follows from a seed.
//   An endless run is a chain of ordinary compiled worlds ("stretches"):
//     [the gate you came through] six to ten chunks [camp: two charms, a berry, the next gate]
//   Gate and ground are at the same height everywhere, so the hero runs from one world
//   into the next without losing a step (runCarry). Memory stays that of one small stage.
// ============================================================================
const CHUNKS = [], RUN_H = 18, RUN_G = 5, RUN_N = i => 6 + Math.min(4, Math.max(0, i - 2) >> 1);          // rows of a run, how many of them lie below the surface, chunks between two camps: six, from the fourth gate on slowly more, ten in the end
// name · difficulty 1-4 · tag the land must carry, or its name ('' = at home everywhere) · blueprint (first and last three columns are plain ground, its surface in the third row from below)
// · keys · {ph:'tick'|'jump'|'seal' how its phase blocks change, need:['foe'] left out while that foe does not exist, roof:1 solid above, g:rows below the surface if not 3, not:'moon turbo' trials it is left out of}
function echunk(k, d, tag, txt, keys, o = {}) { CHUNKS.push({ k, d, tag, txt, keys: keys || {}, ph: o.ph || '', need: o.need || null, roof: o.roof || 0, g: o.g || 3, not: o.not || '' }); }
// the lands a run passes through: from which tier on, what their ground can carry, how their phase blocks tick
const RUNLAND = {
  vale: [1, 'leaf water'], sky: [1, 'wind'], bog: [1, 'leaf water'], dune: [1, 'sand wind'], root: [1, 'leaf'], reef: [1, 'water'],
  cave: [2, 'water moon'], frost: [2, 'ice'], ink: [2, 'leaf', 'seal'], geode: [2, 'moon', 'seal'], fair: [2, 'wind', 'tick'], storm: [2, 'wind'], astral: [2, 'moon anti'],
  clock: [3, 'wind', 'tick'], forge: [3, 'lava'], volt: [3, 'lava', 'seal'], cellar: [3, 'water', 'tick'], trench: [3, 'water'], glacier: [3, 'ice water'], mirror: [3, 'anti ice', 'jump'],
  void: [4, 'anti lava', 'jump'], magma: [4, 'lava'], nul: [4, 'anti moon', 'jump'], sun: [4, 'lava wind'],
};
const RUNPOW = ['plasma', 'frost', 'cloak', 'volt', 'terra', 'tide', 'echo'];
// what a camp can offer: effects of W.ch (the shop's charms do the same), and two gifts that work at once. Not the cushion: where pits cost nothing, a run would never end
const BOONS = ['keeper', 'blaze', 'kindle', 'luck', 'claw', 'feather', 'grip', 'tail', 'quake', 'magnet', 'fur', 'wind', 'heal', 'purse'];
const runSpeed = n => 1 + .03 * Math.min(n, 8) + .01 * clamp(n - 8, 0, 12);           // the whole game runs a little faster behind every gate, up to a third
const runHash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 13) >>> 0; };
const runRng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// bring a piece to the full height of a run: more earth below, more air (or rock) above
const runRows = (txt, roof, g = 3) => { const r = txt.split('\n').filter(q => q.trim()), w = Math.max(...r.map(q => q.length)), o = r.map(q => q.padEnd(w, '.')); for (; g < RUN_G; g++) o.push(o[o.length - 1].replace(/[^.]/g, '#')); while (o.length < RUN_H) o.unshift((roof ? '#' : '.').repeat(w)); return o.join('\n'); };
const RUNG = n => ('#'.repeat(n) + '\n').repeat(3), RUNGX = 18;                                          // plain ground; column of the open gate at the head of a stretch, with ten steps behind it to see the new land coming
const runHead = n => n ? '.'.repeat(RUNGX) + 'A.@........\n' + RUNG(RUNGX + 11) : '........@....T..........\n' + RUNG(24);
// the camp: a lantern, two gifts hanging too high to be taken by accident, a berry (from the fourth camp on in every second one), the gate, and as much ground behind it as a screen can show
const RUNCAMP = `
................................................................
................................................................
................................................................
.............E.........F........................................
................................................................
.....T........................+.......G.....T...................
` + RUNG(64);
// the two gifts of camp n; owned = charms already carried
function runBoons(seed, n, owned = {}) { const R = runRng(runHash(seed + ':gifts' + n)), L = BOONS.filter(b => !owned[b]); return [0, 1].map(() => L.splice(Math.floor(R() * L.length), 1)[0] || 'purse'); }
// stretch number n (0, 1, 2 …) of the run with this seed; mod: 'moon' or 'turbo' leaves out what cannot be done that way; only: a fixed list of chunks for the tools
function runStretch(seed, n, owned, mod, only) {
  // what came before decides what may come next, so walk the road from its start: cheap, and any stretch can be rebuilt on its own
  const last = [], used = [];
  for (let i = 0; ; i++) {
    const R = runRng(runHash(seed + ':' + i)), tier = Math.min(4, 1 + Math.floor(i * .75)), pick = L => L[Math.floor(R() * L.length)];
    const land = pick(Object.keys(RUNLAND).filter(k => RUNLAND[k][0] <= tier && RUNLAND[k][0] >= tier - 2 && !last.includes(k))), [, tg, tk] = RUNLAND[land], tags = tg.split(' '); last.push(land); if (last.length > 5) last.shift();
    const swap = tk || (i > 1 && R() < .4 ? pick(['tick', 'jump', 'seal']) : ''), lo = Math.min(3.6, .8 + i * .5), hi = Math.min(4.4, 1.5 + i * .65), L = [];
    const pool = CHUNKS.filter(c => (!mod || !c.not.includes(mod)) && (!c.need || c.need.every(t => EN[t])) && (!c.tag || c.tag === land || tags.includes(c.tag)) && (!c.ph || c.ph === swap));
    for (let j = 0, N = RUN_N(i); j < N; j++) {
      const want = lo + (hi - lo) * j / (N - 1); let best = null, bs = 1e9;
      for (const c of pool) { if (L.includes(c)) continue; const old = used.lastIndexOf(c.k), s = Math.abs(c.d - want) * 1.5 + R() * 1.6 + (old < 0 ? 0 : 4.5 - (used.length - old) * .07) - (c.tag === land ? 1.6 : c.tag ? .7 : 0) - (c.ph ? 1 : 0); if (s < bs) { bs = s; best = c; } }
      L.push(best); used.push(best.k); if (used.length > 64) used.shift();
    }
    if (i < n) continue;
    const ch = only || L, two = runBoons(seed, n, owned);
    return {
      n, land, chunks: ch.map(c => c.k), boons: two, def: {
        id: 'run', name: '', world: 0, num: n + 1, theme: land, power: pick(RUNPOW), phase: swap === 'tick' ? { period: 2 } : swap || undefined, bloom: 9, h: RUN_H,
        main: [[runRows(runHead(n)), { A: ['egate', { st: 2 }] }], ...ch.map(c => [runRows(c.txt, c.roof, c.g), c.keys]), [runRows(n > 2 && n % 2 ? RUNCAMP.replace('+', '.') : RUNCAMP), { E: ['boon', { k: two[0] }], F: ['boon', { k: two[1] }], G: ['egate', {}] }]],
      },
    };
  }
}
// compile a blueprint that is not one of the 128 stages
function runCompile(def) { const old = STAGES.run; STAGES.run = def; try { return compileStage('run'); } finally { if (old) STAGES.run = old; else delete STAGES.run; } }
// the hero walks through the gate: the new world takes over everything that is not a place
function runCarry(A, B) {
  for (const k of ['score', 'coinsGot', 'combo', 'comboT', 'best', 'heat', 'fever', 'streak', 'gT', 'kills', 'hits', 'time', 'ch', 'maxHp', 'wind2', 'lk']) B[k] = A[k]; B.moved = 1;
  const P = A.P, Q = B.P, dx = (RUNGX + .5) * T - (A.L.ents.find(e => e.t === 'egate' && !e.st).x + 8); const y = Q.y, x = Q.x; Object.assign(Q, P); Q.x = P.x + dx; Q.px = P.px + dx; Q.sx = x; Q.sy = y;
  for (const k of ['ride', 'hook', 'rail', 'bid', 'lastG', 'et', 'ghost', 'pipe', 'lastWall']) Q[k] = 0; return dx;
}
EN.egate = { kind: 'trig', w: 16, h: 64, make(e) { e.wake = 60 * T; }, upd(W, e, P) { if (e.st || P.st !== 'play' || P.x + 5 < e.x + 8) return; e.st = 1; W.gate = 1; emit(W, 'egate', e.x + 8, P.y + 8); } };
EN.boon = {
  kind: 'trig', w: 18, h: 18, m: 0, make(e) { e.wake = 60 * T; },
  hit(W, e) {
    if (W.boon) return; W.boon = e.k; const P = W.P, k = e.k;
    if (k === 'heal') P.hp = W.maxHp; else if (k === 'purse') getCoins(W, 40, e.x + 9, e.y, 1); else W.ch = { ...W.ch, [k]: 1 };
    if (k === 'fur') { W.maxHp++; P.hp++; } if (k === 'wind') W.wind2 = 1; W.score += 1000; emit(W, 'boon', e.x + 9, e.y + 9, { k });
  },
};
// ---------------------------------------------------------------- boss rush: the arena of one guardian or captain, with a few steps of ground before it
function rushDef(id) {
  const D = STAGES[id], seg = (D.main || []).find(s => Array.isArray(s) && s[1] && s[1].arena) || ARENAS[D.boss]; if (!seg) return null; const n = seg[0].split('\n').filter(q => q.trim()).length;
  const pre = Array.from({ length: n }, (_, r) => r < n - 3 ? r === n - 4 ? '.@....' : '......' : '######').join('\n'); return { ...D, main: [pre, seg], rooms: undefined, stack: undefined, rise: undefined, wall: undefined, secretTo: undefined, fill: undefined };
}
// daily trial on a real stage: the same blueprint under other rules
function trialLevel(id, mods) { const L = compileStage(id); L.id = 'run'; return mods.dark ? runDark(L) : L; }
function runDark(L) { const k = Math.max(.86, L.def.dark || 0), of = d => ({ ...d, dark: k }); L.def = of(L.def); for (const a of L.areas) a.def = of(a.def); return L; }
