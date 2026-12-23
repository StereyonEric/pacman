// Physics-accurate route finder: weighted A* over the REAL game simulation.
//   node tools/solve.mjs 1-1 [--walk] [--relics] [--secs 25 (budget per search)] [--nodes 120000] [--json out.json] [--jump .95] [--step 18 (hold every input 150 ms: slow hands)] [--quiet]
// Proves a stage is completable without taking damage and returns the exact input tape.
import { loadSim } from './load.mjs'; import fs from 'fs';
export const S = loadSim();
const { T, IN, DT, TF, F_SOL } = S;
let STEP = 9;   // sim steps (120 Hz) each input is held: 9 = 75 ms
class Heap { constructor() { this.a = []; } push(n) { const a = this.a; a.push(n); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break;[a[p], a[i]] = [a[i], a[p]]; i = p; } } pop() { const a = this.a, r = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1].f < a[c].f) c++; if (a[i].f <= a[c].f) break;[a[c], a[i]] = [a[i], a[c]]; i = c; } } return r; } get size() { return this.a.length; } }

// distance-to-target field over tiles (ignores gravity; knows pipes, doors, breakables)
export function field(W, targets) {
  const w = W.w, h = W.h, D = new Float64Array(w * h).fill(1e9), q = new Heap();
  for (const [c, r] of targets) if (c >= 0 && r >= 0 && c < w && r < h) { D[r * w + c] = 0; q.push({ f: 0, i: r * w + c }); }
  const links = {}; for (const e of W.L.ents) if ((e.t === 'pipe' || e.t === 'door') && e.to) { const o = W.L.ents.find(x => (x.t === 'pipe' || x.t === 'door') && x.name === e.to); if (!o) continue; const cell = p => p.t === 'pipe' ? [Math.floor((p.x + 16) / T), Math.floor(p.y / T) - 1] : [Math.floor((p.x + p.w / 2) / T), Math.floor((p.y + p.h - 4) / T)]; const [oc, or] = cell(o), [ec, er] = cell(e); (links[or * w + oc] ||= []).push(er * w + ec); if (o.t === 'pipe') (links[or * w + oc - 1] ||= []).push(er * w + ec); }
  const cost = (c, r) => { if (c < 0 || c >= w || r < 0 || r >= h) return 0; const t = W.tiles[r * w + c]; if (t === S.BRICK || t === S.CRACK) return 4; if (t === S.GATE) return 1; if (TF[t] & F_SOL) return 0; if (t === S.LAVA || t === S.SPIKE || t === S.SPIKED) return 0; return 1; };
  while (q.size) {
    const { f, i } = q.pop(); if (f > D[i]) continue; const c = i % w, r = (i / w) | 0;
    for (const [dc, dr, k] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1.35], [0, -1, .75], [1, 1, 1.6], [-1, 1, 1.6], [1, -1, 1.3], [-1, -1, 1.3]]) {   // from neighbour (c+dc,r+dr) INTO (c,r): below→up costs more
      const C = c + dc, R = r + dr, k2 = cost(C, R); if (!k2) continue; if (dc && dr && (!cost(C, r) || !cost(c, R))) continue;
      const nd = f + k * k2, j = R * w + C; if (nd < D[j]) { D[j] = nd; q.push({ f: nd, i: j }); }
    }
    for (const j of links[i] || []) if (f + 6 < D[j]) { D[j] = f + 6; q.push({ f: f + 6, i: j }); }
  }
  return D;
}
const fieldAt = (D, W, x, y) => { const c = Math.floor(x / T), r = Math.max(0, Math.min(W.h - 1, Math.floor(y / T))); if (c < 0 || c >= W.w) return 1e9; let v = D[r * W.w + c]; if (v > 1e8) { for (const [a, b] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { const q = D[Math.max(0, Math.min(W.h - 1, r + b)) * W.w + Math.max(0, Math.min(W.w - 1, c + a))]; if (q < 1e8) { v = q + 1.5; break; } } if (v > 1e8 && y < 0) v = D[c] ; } return v; };

const { L, R, U, D: DN, J, A, F } = IN;
export const ACTS = { full: [[R | A], [R | A | J], [R], [R | J], [L | A], [L | A | J], [L], [L | J], [0], [J], [R | A, 1], [L | A, 1], [U | A, 1], [R | U | A, 1], [L | U | A, 1], [DN], [U]], walk: [[R], [R | J], [L], [L | J], [0], [J], [DN], [U]] };
// run one macro: returns list of inputs actually applied
function macro(W, [bits, fresh], tape) {
  const P = W.P, canJ = P.ground || P.wallT > 0 || P.swim || P.coy > 0;
  for (let k = 0; k < STEP; k++) {
    let b = bits;
    if (k === 0) { if ((bits & J) && (P.pin & J) && (canJ || P.vy > 0)) b &= ~J; if (fresh && (P.pin & A)) b &= ~A; }
    tape.push(b); S.stepWorld(W, b);
    if (W.state !== 'play' || W.hits || W.P.st === 'dead' || W.P.st === 'bubble') break;
  }
  for (let k = 0; k < 200 && W.state === 'play' && (W.P.st === 'pipe' || W.P.st === 'launch'); k++) { tape.push(0); S.stepWorld(W, 0); }   // ride out transitions
}
const dynamicStage = W => W.L.def.phase || W.L.ents.some(e => ['plat', 'chain', 'pendulum', 'saw', 'skipper', 'laser', 'gear', 'crusher', 'cannon', 'jelly'].includes(e.t));
// goal test receives world; heuristics from distance field
export function search(W0, D, done, { nodes = 120000, acts = 'full', weight = 2.2, secs = 25 } = {}) {
  const cpu = () => process.cpuUsage().user / 1000, tEnd = cpu() + secs * 1000, wEnd = Date.now() + secs * 2500;   // CPU budget: a busy machine must not look like an unsolvable stage
  const open = new Heap(), seen = new Set(), list = ACTS[acts], dyn = dynamicStage(W0), sp = acts === 'walk' ? 124 : 185, V0 = T / sp;
  const h = W => { const P = W.P; return fieldAt(D, W, P.x + 5, P.y + 8) * V0; };
  const key = W => { const P = W.P; return [Math.round(P.x / 6), Math.round(P.y / 6), Math.round(P.vx / 60), Math.round(P.vy / 90), P.ground, P.dashN, P.wallT > 0 ? P.wj : 0, P.pow ? 1 : 0, P.st === 'play' ? 0 : 1, dyn ? Math.floor(W.t / .4) % 12 : 0, W.phase, W.bloomT > 0 ? 1 : 0].join(); };
  W0 = S.cloneW(W0); W0.quiet = 1; W0.hits = 0;
  if (h(W0) > 1e6) return { ok: 0, n: 0, best: 'target sealed off from start: no open path of tiles', at: null };
  open.push({ f: h(W0) * weight, g: 0, W: W0, p: null, tape: [] }); let n = 0, best = 1e9, bestN = null;
  while (open.size && n < nodes) {
    const N = open.pop(); n++; if ((n & 63) === 0 && (cpu() > tEnd || Date.now() > wEnd)) break;
    for (const a of (N.W.P.st === 'play' ? list : [[0]])) {
      const W = S.cloneW(N.W), tape = []; W.quiet = 1; macro(W, a, tape);
      const nn = { g: N.g + tape.length * DT, W, p: N, tape };
      if (done(W)) return { ok: 1, n, time: nn.g, W, node: nn };
      if (W.hits || W.state !== 'play' || W.P.st === 'dead' || W.P.st === 'bubble') continue;
      const k = key(W); if (seen.has(k)) continue; seen.add(k);
      const hh = h(W); if (hh < best) { best = hh; bestN = nn; } nn.f = nn.g + hh * weight; open.push(nn);
    }
    N.W2 = N.W; if (N.p && !N.keep) N.W = null;
  }
  const P = bestN && (bestN.W || bestN.W2).P; return { ok: 0, n, best: +(best / V0).toFixed(1), at: P ? [+(P.x / T).toFixed(1), +(P.y / T).toFixed(1)] : null, node: bestN };
}
export function tapeOf(node) { const parts = []; for (let n = node; n; n = n.p) parts.push(n.tape); return parts.reverse().flat(); }
export const packTape = t => { const o = []; for (const b of t) { if (o.length && o[o.length - 1][0] === b) o[o.length - 1][1]++; else o.push([b, 1]); } return o; };
export function goalCells(W, secret) { const g = W.L.ents.filter(e => e.t === 'goal' && !!e.secret === !!secret); return g.flatMap(e => { const c = Math.floor(e.x / T) + 1, r = Math.floor((e.y + e.h - 2) / T); const o = []; for (let k = 0; k < 9; k++) o.push([c, r - k]); return o; }); }

export function solveStage(id, o = {}) {
  if (o.step) STEP = o.step;
  if (o.jump) { S.PH.jump = 324 * o.jump; S.PH.jumpRun = 26 * o.jump; }
  const W = S.newWorld(id), res = { id };
  const t0 = Date.now();
  let targets = goalCells(W), done = w => w.state === 'win' && w.out && w.out.clear && !w.out.secret;
  const arena = W.L.arena; if (arena && !targets.length) { const r = Math.floor(arena.y1 / T) - 4; targets = []; for (let k = 0; k < 6; k++) targets.push([Math.floor(arena.x0 / T) + 5, r - k]); done = w => w.arena === 1; }
  const D = field(W, targets); const r = search(W, D, done, o);
  Object.assign(res, { ok: r.ok, nodes: r.n, time: r.time && +r.time.toFixed(2), best: r.best, at: r.at, ms: Date.now() - t0 }); if (r.ok) {
    res.tape = tapeOf(r.node); const w = S.newWorld(id); for (const b of res.tape) { S.stepWorld(w, b); w.ev = []; if (w.state === 'win') break; }
    if (!done(w) || w.hits) { res.ok = 0; res.replay = 'tape does not reproduce the solution'; delete res.tape; }   // a proof only counts if a fresh world replays it
  }
  if (o.relics) {
    // replay main tape, keep snapshots, then branch to each relic (and check we can still finish)
    const snaps = []; if (res.tape) { let w = S.newWorld(id); w.quiet = 1; res.tape.forEach((b, i) => { if (i % 40 === 0) snaps.push(S.cloneW(w)); S.stepWorld(w, b); }); } else snaps.push(S.newWorld(id));
    res.relics = [];
    for (const e of W.L.ents.filter(e => e.t === 'relic')) {
      const tg = [[Math.floor((e.x + 8) / T), Math.floor((e.y + 8) / T)]], F2 = field(W, tg), bit = 1 << e.i;
      const cand = snaps.filter(s => s.P.st === 'play').map((s, i) => ({ s, i, d: fieldAt(F2, s, s.P.x + 5, s.P.y + 8) })).sort((a, b) => a.d - b.d); let got = null;
      const tries = [cand[0], cand[Math.min(3, cand.length - 1)], cand.find(x => x.i <= cand[0].i - 3), cand.find(x => x.i <= cand[0].i - 8), cand.find(x => x.i === 0)].filter(Boolean);
      let miss = null;
      for (const c of tries) { const s = S.cloneW(c.s); if (e.gate) S.givePower(s, e.gate); if (s.relics & bit) { got = { ok: 1, W: s }; break; } const q = search(s, F2, w => (w.relics & bit) && w.P.st === 'play' && !(w.wall && w.wall.on && w.P.x < w.wall.x + 3 * T), { ...o, nodes: Math.min(o.nodes || 1e9, 50000), secs: Math.max(8, (o.secs || 25) * .4), acts: 'full' }); if (q.ok) { got = q; break; } if (!miss || q.best < miss.best) miss = q; }
      const rr = { i: e.i, col: tg[0][0], row: tg[0][1], ok: got ? 1 : 0, gate: e.gate };
      if (got) { const b = search(got.W, D, done, { ...o, nodes: 60000, secs: Math.max(25, o.secs || 25), acts: 'full' }); rr.back = b.ok; if (!b.ok) rr.backAt = b.at; } else { rr.best = miss.best; rr.at = miss.at; }
      res.relics.push(rr);
    }
  }
  if (W.L.ents.some(e => e.t === 'goal' && e.secret)) { const t2 = goalCells(W, 1), F3 = field(W, t2), q = search(W, F3, w => w.state === 'win' && w.out.secret, { ...o, acts: 'full' }); res.secret = q.ok ? { ok: 1, time: +q.time.toFixed(2) } : { ok: 0, best: q.best, at: q.at }; }
  return res;
}
if (process.argv[1] && process.argv[1].endsWith('solve.mjs')) {
  const av = process.argv.slice(2), flag = n => av.includes('--' + n), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1]; };
  const ids = av.filter((a, i) => /^\d-\d$/.test(a)); let bad = 0;
  for (const id of ids) {
    const o = { acts: flag('walk') ? 'walk' : 'full', relics: flag('relics'), nodes: +val('nodes', 120000), jump: +val('jump', 1), step: +val('step', 9), secs: +val('secs', 25) };
    const r = solveStage(id, o); const { tape, ...pr } = r; console.log(JSON.stringify(pr)); if (!r.ok) bad++;
    if (val('json') && tape) fs.writeFileSync(val('json'), JSON.stringify(packTape(tape)));
  }
  process.exit(bad ? 1 : 0);
}
