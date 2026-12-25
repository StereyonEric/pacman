// Physics-accurate route finder: weighted A* over the REAL game simulation.
//   node tools/solve.mjs 1-1 [--walk] [--relics] [--secs 25 (budget per search)] [--nodes 120000] [--json out.json] [--jump .95] [--step 18 (hold every input 150 ms: slow hands)] [--quiet]
//   … [--charms feather,anchor] [--pow cloak | --pow none (whatever he picks up is taken away again)] [--assist]      what Cinder wears, carries and is allowed
//   node tools/solve.mjs 9-7 8-7 --legs [--charms feather] …     quick: from every lantern of the recorded road (test/tapes) to the next one, first with the tape's own inputs, then by search along that road
// Proves a stage is completable without taking damage and returns the exact input tape.
import { loadSim, ROOT } from './load.mjs'; import fs from 'fs'; import path from 'path';
export const S = loadSim();
const { T, IN, DT, TF, F_SOL } = S;
let BARE = 0;   // --pow none: whatever he picks up is taken away again
let STEP = 9;   // sim steps (120 Hz) each input is held: 9 = 75 ms
class Heap { constructor() { this.a = []; } push(n) { const a = this.a; a.push(n); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break;[a[p], a[i]] = [a[i], a[p]]; i = p; } } pop() { const a = this.a, r = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1].f < a[c].f) c++; if (a[i].f <= a[c].f) break;[a[c], a[i]] = [a[i], a[c]]; i = c; } } return r; } get size() { return this.a.length; } }

// distance-to-target field over tiles (ignores gravity; knows pipes, doors, breakables)
export function field(W, targets, open = 0) {
  const w = W.w, h = W.h, D = new Float64Array(w * h).fill(1e9), q = new Heap();
  for (const [c, r] of targets) if (c >= 0 && r >= 0 && c < w && r < h) { D[r * w + c] = 0; q.push({ f: 0, i: r * w + c }); }
  const links = {}; for (const e of W.L.ents) if (e.t === 'portal') { const o = W.L.ents.find(x => x.t === 'portal' && x.name === e.to), cell = p => [Math.floor((p.x + p.w / 2 + (S.PDIR[p.d] ? S.PDIR[p.d][0] * 9 : 0)) / T), Math.floor((p.y + p.h / 2 + (S.PDIR[p.d] ? S.PDIR[p.d][1] * 9 : 0)) / T)]; if (o) { const [oc, or] = cell(o), [ec, er] = cell(e); (links[or * w + oc] ||= []).push(er * w + ec); } }
  for (const e of W.L.ents) if ((e.t === 'pipe' || e.t === 'door') && e.to) { const o = W.L.ents.find(x => (x.t === 'pipe' || x.t === 'door') && x.name === e.to); if (!o) continue; const cell = p => p.t === 'pipe' ? [Math.floor((p.x + 16) / T), Math.floor(p.y / T) - 1] : [Math.floor((p.x + p.w / 2) / T), Math.floor((p.y + p.h - 4) / T)]; const [oc, or] = cell(o), [ec, er] = cell(e); (links[or * w + oc] ||= []).push(er * w + ec); if (o.t === 'pipe') (links[or * w + oc - 1] ||= []).push(er * w + ec); }
  const cost = (c, r) => { if (c < 0 || c >= w || r < 0 || r >= h) return 0; const t = W.tiles[r * w + c]; if (t === S.BRICK || t === S.CRACK) return 4; if (t === S.GATE) return 1; if (open && open.has(r * w + c)) return 2; if (TF[t] & F_SOL) return 0; if (t === S.LAVA || t === S.SPIKE || t === S.SPIKED) return 0; return 1; };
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
export const ACTS = { full: [[R | A], [R | A | J], [R], [R | J], [L | A], [L | A | J], [L], [L | J], [0], [J], [R | A, 1], [L | A, 1], [U | A, 1], [R | U | A, 1], [L | U | A, 1], [DN], [U], [DN | J]], walk: [[R], [R | J], [L], [L | J], [0], [J], [DN], [U]] };
// run one macro: returns list of inputs actually applied
function macro(W, [bits, fresh], tape) {
  const P = W.P, canJ = P.ground || P.wallT > 0 || P.swim || P.coy > 0;
  for (let k = 0; k < STEP; k++) {
    let b = bits;
    if (fresh === 2 && k < 2) b = 0; else if (k === 0) { if ((bits & J) && (P.pin & J) && (canJ || P.vy > 0)) b &= ~J; if (fresh && (P.pin & A)) b &= ~A; }
    tape.push(b); S.stepWorld(W, b); if (BARE) W.P.pow = null;
    if (W.state !== 'play' || W.hits || W.P.st === 'dead' || W.P.st === 'bubble') break;
  }
  for (let k = 0; k < 200 && W.state === 'play' && (W.P.st === 'pipe' || W.P.st === 'launch' || W.P.st === 'barrel' && W.P.sT < .13); k++) { tape.push(0); S.stepWorld(W, 0); }   // ride out transitions
}
const dynamicStage = W => W.L.def.phase && W.L.def.phase.period || W.L.ents.some(e => !(e.t === 'laser' && e.on >= e.per) && ['plat', 'chain', 'pendulum', 'saw', 'skipper', 'laser', 'gear', 'crusher', 'cannon', 'jelly', 'barrel', 'balloon'].includes(e.t) || e.t === 'brazier' && e.dur || S.EN[e.t].dyn);
// goal test receives world; heuristics from distance field
export function search(W0, D, done, { nodes = 120000, acts = 'full', weight = 2.2, secs = 25 } = {}) {
  const cpu = () => process.cpuUsage().user / 1000, tEnd = cpu() + secs * 1000, wEnd = Date.now() + secs * 6000;   // CPU budget: a busy machine must not look like an unsolvable stage
  const open = new Heap(), seen = new Set(), list = ACTS[acts], dyn = dynamicStage(W0), sp = acts === 'walk' ? 124 : 185, V0 = T / sp;
  const h = W => { const P = W.P; return fieldAt(D, W, P.x + 5, P.y + 8) * V0; };
  const key = W => { const P = W.P; return [Math.round(P.x / 6), Math.round(P.y / 6), Math.round(P.vx / 60), Math.round(P.vy / 90), P.ground, P.dashN, P.wallT > 0 ? P.wj : 0, P.pow ? 1 : 0, P.st === 'play' ? 0 : 1, dyn ? Math.floor(W.t / .4) % 12 : 0, W.phase, W.bloomT > 0 ? 1 : 0, P.hook ? Math.round(P.hl / 12) + 1 : P.rail ? 99 : 0, P.st === 'barrel' ? Math.floor(W.t / .07) % 64 : 0, W.kg, W.brn ? JSON.stringify(W.brn) : ''].join(); };
  W0 = S.cloneW(W0); W0.quiet = 1; W0.hits = 0;
  if (h(W0) > 1e6) return { ok: 0, n: 0, best: 'target sealed off from start: no open path of tiles', at: null };
  open.push({ f: h(W0) * weight, g: 0, W: W0, p: null, tape: [] }); let n = 0, best = 1e9, bestN = null;
  while (open.size && n < nodes) {
    const N = open.pop(); n++; if ((n & 63) === 0 && (cpu() > tEnd || Date.now() > wEnd)) break;
    for (const a of (N.W.P.st === 'play' ? list : N.W.P.st === 'barrel' ? [[0], [J, 2]] : [[0]])) {
      if (a[0] === (DN | J) && !(N.W.P.ground && S.oneway(N.W, Math.floor((N.W.P.x + 5) / T), Math.floor((N.W.P.y + 15.5) / T)))) continue;      // down + jump only means something on a ledge you can drop through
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
// ---- keys, locks, braziers and bars: which barrier has to go first? A small planner over sets of opened barriers; then the real search walks each leg.
const cellOf = e => [Math.floor((e.x + e.w / 2) / T), Math.floor((e.y + e.h / 2) / T)];
export const barriers = W => { const out = [], seen = new Set(); W.tiles.forEach((t, i) => { if (t !== S.LOCK || seen.has(i)) return; const q = [i], cells = []; while (q.length) { const j = q.pop(); if (seen.has(j) || W.tiles[j] !== S.LOCK) continue; seen.add(j); cells.push(j); q.push(j - 1, j + 1, j - W.w, j + W.w); } out.push({ k: 'lock', cells }); }); for (const g in W.L.bars || {}) { const cells = W.L.bars[g].filter(i => W.tiles[i] === S.BARS); if (cells.length) out.push({ k: 'bars', g, cells }); } return out; };
function plan(W, targets) {
  const w = W.w, h = W.h, B = barriers(W); if (!B.length) return []; const own = new Map(); B.forEach((b, k) => b.cells.forEach(i => own.set(i, k)));
  const go = {}; for (const e of W.L.ents) if (['pipe', 'door', 'portal'].includes(e.t) && e.to) { const o = W.L.ents.find(x => x.name === e.to && ['pipe', 'door', 'portal'].includes(x.t)); if (!o) continue; const c = p => p.t === 'pipe' ? [Math.floor((p.x + 16) / T), Math.floor(p.y / T) - 1] : cellOf(p); const [ec, er] = c(e), [oc, or] = c(o); (go[er * w + ec] ||= []).push(or * w + oc); if (e.t === 'pipe') (go[er * w + ec - 1] ||= []).push(or * w + oc); }
  const keys = W.ents.filter(e => e.t === 'key' && !e.dead).map(e => { const [c, r] = cellOf(e); return r * w + c; }), bz = {}; for (const e of W.ents) if (e.t === 'brazier' && !e.st) { const [c, r] = cellOf(e); (bz[e.g] ||= []).push(r * w + c); }
  const pc = Math.max(0, Math.floor((W.P.x + 5) / T)), pr = clampR(Math.floor((W.P.y + 8) / T), h), tg = targets.map(([c, r]) => r * w + c);
  const flood = open => { const R = new Uint8Array(w * h), q = [pr * w + pc], touch = new Set(); R[q[0]] = 1; while (q.length) { const i = q.pop(), c = i % w, r = (i / w) | 0; const nb = [...(go[i] || [])]; if (c) nb.push(i - 1); if (c < w - 1) nb.push(i + 1); if (r) nb.push(i - w); if (r < h - 1) nb.push(i + w); for (const j of nb) { if (R[j]) continue; const t = W.tiles[j], b = own.get(j); if (b !== undefined && !(open >> b & 1)) { touch.add(b); continue; } if (b === undefined && (TF[t] & F_SOL && t !== S.BRICK && t !== S.CRACK || t === S.LAVA || t === S.SPIKE || t === S.SPIKED)) continue; R[j] = 1; q.push(j); } } return { R, touch }; };
  const Q = [{ open: 0, seq: [] }], seen = new Set([0]); while (Q.length) { const s = Q.shift(), { R, touch } = flood(s.open); if (tg.some(i => i >= 0 && R[i])) return s.seq.map(k => B[k]); let used = 0; s.seq.forEach(k => { if (B[k].k === 'lock') used++; }); const have = W.keys + keys.filter(i => R[i]).length - used;
    B.forEach((b, k) => { if (s.open >> k & 1) return; if (b.k === 'lock' ? have > 0 && touch.has(k) : (bz[b.g] || []).length && bz[b.g].every(i => R[i])) { const o = s.open | 1 << k; if (!seen.has(o)) { seen.add(o); Q.push({ open: o, seq: [...s.seq, k] }); } } }); }
  return null;
}
const clampR = (r, h) => Math.max(0, Math.min(h - 1, r));
// like search(), but fetches keys and lights braziers on the way when the target is behind a barrier
export function travel(W0, targets, done, o = {}) {
  let W = S.cloneW(W0), tape = [], n = 0, time = 0; W.quiet = 1; const legs = []; const add = q => { n += q.n; if (q.ok) { tape.push(...tapeOf(q.node)); time += q.time; W = q.W; } return q; };
  for (let hop = 0; hop < 24; hop++) {
    const seq = plan(W, targets); if (seq === null) return { ok: 0, n, best: 'locked away: no order of keys and braziers opens the way', at: null };
    if (!seq.length) { const q = add(search(W, field(W, targets), done, o)); return q.ok ? { ok: 1, n, time, W, tape, legs } : { ...q, n, legs }; }
    const b = seq[0]; let q; const near = es => { let r = null, bd = 1e9; for (const e of es) { const F = field(W, [cellOf(e)]), d = fieldAt(F, W, W.P.x + 5, W.P.y + 8); if (d < bd) { bd = d; r = { e, F }; } } return r; };
    if (b.k === 'lock' && W.keys < 1) { const t = near(W.ents.filter(e => e.t === 'key' && !e.dead)); if (!t) return { ok: 0, n, best: 'no key in reach', at: null }; const bit = 1 << t.e.i; q = search(W, t.F, w => w.kg & bit && w.P.st === 'play', o); legs.push('key'); }
    else if (b.k === 'lock') { const c = b.cells[0]; q = search(W, field(W, b.cells.map(i => [i % W.w, (i / W.w) | 0]), new Set(b.cells)), w => w.tiles[c] !== S.LOCK, o); legs.push('lock'); }
    else { const t = near(W.ents.filter(e => e.t === 'brazier' && !e.st && e.g == b.g)); if (!t) return { ok: 0, n, best: 'no brazier in reach', at: null }; const id = t.e.id, g = b.g; q = search(W, t.F, w => w.br && w.br[g] || (w.ents.find(e => e.id === id) || {}).st === 1, o); legs.push('fire'); }
    add(q); if (!q.ok) return { ...q, n, legs };
  }
  return { ok: 0, n, best: 'too many legs', at: null };
}
export function tapeOf(node) { const parts = []; for (let n = node; n; n = n.p) parts.push(n.tape); return parts.reverse().flat(); }
export const packTape = t => { const o = []; for (const b of t) { if (o.length && o[o.length - 1][0] === b) o[o.length - 1][1]++; else o.push([b, 1]); } return o; };
export function goalCells(W, secret) { const g = W.L.ents.filter(e => e.t === 'goal' && !!e.secret === !!secret); return g.flatMap(e => { const c = Math.floor(e.x / T) + 1, r = Math.floor((e.y + e.h - 2) / T); const o = []; for (let k = 0; k < 9; k++) o.push([c, r - k]); return o; }); }

// what he wears and carries: { charms: {feather: 1}, pow: 'cloak' | 'none', assist: 1 }
export function dressed(id, o = {}) { const W = S.newWorld(id, { charms: o.charms, assist: o.assist ? 1 : 0, maxHp: o.assist ? 5 : 3 }); if (o.pow && o.pow !== 'none') S.givePower(W, o.pow); W.ev = []; return W; }
const bitsOf = x => { let n = 0; for (; x; x &= x - 1) n++; return n; }, fires = w => { let n = 0; for (const g in w.br || {}) n += 100 * w.br[g]; for (const g in w.brn || {}) n += w.brn[g]; return n; }, there = w => w.state === 'win' || w.arena === 1;
// A* whose compass is the recorded road itself: R = its points {i step, x, y, kg keys, br fires}. From W0 at point k0 to point k1 (or the end)
export function follow(W0, R, k0, k1, { secs = 12, weight = 3 } = {}) {
  const last = k1 ?? R.length - 1, open = new Heap(), seen = new Set(), cpu = () => process.cpuUsage().user / 1e6, tEnd = cpu() + secs;
  const los = (W, a, b, c, d) => { const n = Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b)) / 7); for (let k = 1; k < n; k++) if (S.sol(W, Math.floor((a + (c - a) * k / n) / T), Math.floor((b + (d - b) * k / n) / T))) return 0; return 1; };
  const adv = (W, p) => { const { x, y } = W.P, kg = bitsOf(W.kg), br = fires(W); let q = p; for (let k = p + 1; k <= Math.min(last, p + 110); k++) { const r = R[k]; if (r.kg > kg || r.br > br) break; const d = Math.abs(r.x - x) + Math.abs(r.y - y); if (d < 34 && (d < 14 || los(W, x + 5, y + 8, r.x + 5, r.y + 8))) q = k; } return q; };
  const h = (W, p) => (R[R.length - 1].i - R[p].i) / 120 + Math.hypot(R[p].x - W.P.x, R[p].y - W.P.y) / 150, key = (W, p) => { const P = W.P; return [p >> 4, Math.round(P.x / 7), Math.round(P.y / 7), Math.round(P.vx / 60), Math.round(P.vy / 90), P.ground, P.dashN, P.wallT > 0 ? P.wj : 0, P.st, Math.floor(W.t / .5) % 12, W.phase, W.bloomT > 0 ? 1 : 0, P.hook ? Math.round(P.hl / 12) + 1 : P.rail ? 99 : 0, P.st === 'barrel' ? Math.floor(W.t / .07) % 64 : 0, W.kg, W.brn ? JSON.stringify(W.brn) : ''].join(); };
  W0 = S.cloneW(W0); W0.quiet = 1; W0.hits = 0; let n = 0, top = { k: adv(W0, k0), W: W0, g: 0, tape: [] }, bh = 1e9; open.push({ ...top, f: 0, p: null });
  while (open.size) {
    const N = open.pop(); if ((++n & 31) === 0 && cpu() > tEnd) break; const st = N.W.P.st;
    for (const a of st === 'play' ? ACTS.full : st === 'barrel' ? [[0], [J, 2]] : [[0]]) {
      if (a[0] === (DN | J) && !(N.W.P.ground && S.oneway(N.W, Math.floor((N.W.P.x + 5) / T), Math.floor((N.W.P.y + 15.5) / T)))) continue;
      const W = S.cloneW(N.W), tape = []; W.quiet = 1; macro(W, a, tape); const nn = { g: N.g + tape.length * DT, W, p: N, tape };
      if (!W.hits && (W.arena === 1 || W.state === 'win' && !W.out.secret)) return { ok: 1, n, time: nn.g, node: nn, W }; if (W.hits || W.state !== 'play' || W.P.st === 'dead' || W.P.st === 'bubble') continue;
      const k = nn.k = adv(W, N.k); if (k1 !== undefined && k >= k1 && W.P.st === 'play') return { ok: 1, n, time: nn.g, node: nn, W }; const q = key(W, k); if (seen.has(q)) continue; seen.add(q); const hh = h(W, k); if (hh < bh) { bh = hh; top = { k, W }; } nn.f = nn.g + hh * weight; open.push(nn);
    }
    if (N.p) N.W = null;
  }
  return { ok: 0, n, sec: +(R[top.k].i / 120).toFixed(1), at: [+(top.W.P.x / T).toFixed(1), +(top.W.P.y / T).toFixed(1)] };
}
export function legs(id, tape, o = {}) {
  const w = S.newWorld(id), R = [], snaps = [{ i: 0, W: S.cloneW(w) }], bad = []; w.quiet = 1; let i = 0, tried = 0; const dot = () => R.push({ i, x: w.P.x, y: w.P.y, kg: bitsOf(w.kg), br: fires(w) }), bare = BARE = o.pow === 'none' ? 1 : 0;
  for (const b of tape) { if (i % 3 === 0) dot(); const n = w.cp.n; S.stepWorld(w, b); i++; if (there(w)) break; if (w.cp.n !== n) snaps.push({ i, W: S.cloneW(w) }); } dot();
  snaps.forEach((a, k) => { const e = snaps[k + 1], start = () => { const v = S.cloneW(a.W); v.quiet = 1; v.hits = 0; v.ch = o.charms || {}; if (o.assist) { v.assist = 1; v.maxHp = v.P.hp = 5; } if (o.pow) v.P.pow = bare ? null : o.pow; return v; };
    const v = start(); let j = a.i; for (; j < tape.length && !v.hits && v.P.st !== 'dead' && v.cp.n === a.W.cp.n && !there(v); j++) { S.stepWorld(v, tape[j]); if (bare) v.P.pow = null; } if (!v.hits && (there(v) || v.cp.n > a.W.cp.n)) return;
    tried++; let q; for (const [weight, secs] of [[3, 12], [1.6, 18], [1.15, 30]]) { q = follow(start(), R, Math.floor(a.i / 3), e && Math.floor(e.i / 3), { weight, secs }); if (q.ok) break; }
    if (!q.ok) bad.push({ lantern: k, from: [+(a.W.P.x / T).toFixed(0), +(a.W.P.y / T).toFixed(0)], tapeBroke: [+(v.P.x / T).toFixed(0), +(v.P.y / T).toFixed(0)], at: q.at, sec: q.sec }); });
  return { id, ok: bad.length ? 0 : 1, legs: snaps.length, searched: tried, ...(bad.length ? { bad } : {}) };
}

export function solveStage(id, o = {}) {
  if (o.step) STEP = o.step; BARE = o.pow === 'none' ? 1 : 0;
  if (o.jump) { S.PH.jump = 324 * o.jump; S.PH.jumpRun = 26 * o.jump; }
  const W = dressed(id, o), res = { id };
  const t0 = Date.now();
  let targets = goalCells(W), done = w => w.state === 'win' && w.out && w.out.clear && !w.out.secret;
  const arena = W.L.arena; if (arena && !targets.length) { const r = Math.floor(arena.y1 / T) - 4; targets = []; for (let k = 0; k < 6; k++) targets.push([Math.floor(arena.x0 / T) + 5, r - k]); done = w => w.arena === 1; }
  const r = travel(W, targets, done, o);
  Object.assign(res, { ok: r.ok, nodes: r.n, time: r.time && +r.time.toFixed(2), best: r.best, at: r.at, ms: Date.now() - t0 }); if (r.ok) {
    if (r.legs && r.legs.length) res.legs = r.legs.join(' '); res.tape = r.tape; const w = dressed(id, o); for (const b of res.tape) { S.stepWorld(w, b); if (BARE) w.P.pow = null; w.ev = []; if (w.state === 'win') break; }
    if (!done(w) || w.hits) { res.ok = 0; res.replay = 'tape does not reproduce the solution'; delete res.tape; }   // a proof only counts if a fresh world replays it
  }
  if (o.relics) {
    // replay main tape, keep snapshots, then branch to each relic (and check we can still finish)
    const snaps = []; if (res.tape) { let w = dressed(id, o); w.quiet = 1; res.tape.forEach((b, i) => { if (i % 40 === 0) snaps.push(S.cloneW(w)); S.stepWorld(w, b); if (BARE) w.P.pow = null; }); } else snaps.push(dressed(id, o));
    res.relics = [];
    for (const e of W.L.ents.filter(e => e.t === 'relic')) {
      const tg = [[Math.floor((e.x + 8) / T), Math.floor((e.y + 8) / T)]], F2 = field(W, tg), bit = 1 << e.i, FC = new Map();
      const cand = snaps.filter(s => s.P.st === 'play').map((s, i) => { const p = plan(s, tg), k = p ? p.length : 99; return { s, i, d: k ? 1e6 * k + i : fieldAt(s.tiles === W.tiles ? F2 : (FC.get(s.tiles) || (FC.set(s.tiles, field(s, tg)), FC.get(s.tiles))), s, s.P.x + 5, s.P.y + 8) }; }).sort((a, b) => a.d - b.d); let got = null;
      const tries = [cand[0], cand[Math.min(3, cand.length - 1)], cand.find(x => x.i <= cand[0].i - 3), cand.find(x => x.i <= cand[0].i - 8), cand.find(x => x.i === 0)].filter(Boolean);
      let miss = null;
      for (const c of tries) { const s = S.cloneW(c.s); if (e.gate) S.givePower(s, e.gate); if (s.relics & bit) { got = { ok: 1, W: s }; break; } const q = travel(s, tg, w => (w.relics & bit) && w.P.st === 'play' && !(w.wall && w.wall.on && w.P.x < w.wall.x + 3 * T), { ...o, nodes: Math.min(o.nodes || 1e9, 50000), secs: Math.max(8, (o.secs || 25) * .4), acts: 'full' }); if (q.ok) { got = q; break; } if (!miss || q.best < miss.best) miss = q; }
      const rr = { i: e.i, col: tg[0][0], row: tg[0][1], ok: got ? 1 : 0, gate: e.gate };
      if (got) { const b = travel(got.W, targets, done, { ...o, nodes: 60000, secs: Math.max(25, o.secs || 25), acts: 'full' }); rr.back = b.ok; if (!b.ok) rr.backAt = b.at; } else { rr.best = miss.best; rr.at = miss.at; }
      res.relics.push(rr);
    }
  }
  if (W.L.ents.some(e => e.t === 'goal' && e.secret)) { const t2 = goalCells(W, 1), q = travel(W, t2, w => w.state === 'win' && w.out.secret, { ...o, acts: 'full' }); res.secret = q.ok ? { ok: 1, time: +q.time.toFixed(2) } : { ok: 0, best: q.best, at: q.at }; }
  return res;
}
if (process.argv[1] && process.argv[1].endsWith('solve.mjs')) {
  const av = process.argv.slice(2), flag = n => av.includes('--' + n), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1]; };
  const ids = av.filter((a, i) => /^\d+-\d+$/.test(a)); let bad = 0;
  for (const id of ids) {
    const o = { acts: flag('walk') ? 'walk' : 'full', relics: flag('relics'), nodes: +val('nodes', 120000), jump: +val('jump', 1), step: +val('step', 9), secs: +val('secs', 25), assist: flag('assist'), pow: val('pow'), charms: val('charms') ? Object.fromEntries(val('charms').split(',').map(c => [c, 1])) : undefined };
    if (flag('legs')) { const q = legs(id, JSON.parse(fs.readFileSync(path.join(ROOT, 'test/tapes', id + '.json'), 'utf8')).flatMap(([b, n]) => Array(n).fill(b)), o); console.log(JSON.stringify(q)); if (!q.ok) bad++; continue; }
    const r = solveStage(id, o); const { tape, ...pr } = r; console.log(JSON.stringify(pr)); if (!r.ok) bad++;
    if (val('json') && tape) fs.writeFileSync(val('json'), JSON.stringify(packTape(tape)));
  }
  process.exit(bad ? 1 : 0);
}
