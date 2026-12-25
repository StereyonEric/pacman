// How hard is a stage for a person? Somebody who knows roughly where to go (the proven tape is the signpost) but sees everything late, mistimes jumps and slips now and then:
//   node tools/clumsy.mjs 9-1 [4-5 …|all|new|old] [--late .25] [--k 6] [--slop .18] [--seeds 2]
// Hearts are refilled, so the result is hits and falls on the way, seconds against the tape, the places that hurt more than once and the places where nothing worked for 15 s.
// Compare with the 32 stages of the first campaign (--old), which people have played.
import fs from 'fs'; import path from 'path'; import { loadSim, ROOT } from './load.mjs';
const S = loadSim(), { IN, DT, T } = S, av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : +av[i + 1]; };
const all = Object.keys(S.STAGES).filter(i => /^\d+-\d+$/.test(i) && fs.existsSync(path.join(ROOT, 'test/tapes', i + '.json'))), old = i => +i.split('-')[0] < 9 && +i.split('-')[1] < 5;
let ids = av.filter(a => /^\d+-\d+$/.test(a)); if (av.includes('all')) ids = all; if (av.includes('new')) ids = all.filter(i => !old(i)); if (av.includes('old')) ids = all.filter(old);
const late = Math.round(val('late', .25) / DT), K = val('k', 6), H = 14, LOOK = 90, G = 12, SLOP = val('slop', .18);
for (const id of ids) {
  const tape = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/tapes', id + '.json'), 'utf8')), steps = tape.flatMap(([b, n]) => Array(n).fill(b)), way = [], keep = [];
  { const w = S.newWorld(id); w.quiet = 1; for (let i = 0; i < steps.length && w.state === 'play' && w.arena !== 1; i++) { if (i % G === 0) { way.push([w.P.x, w.P.y, i]); keep.push(S.cloneW(w)); } S.stepWorld(w, steps[i]); } way.push([w.P.x, w.P.y, steps.length]); if (w.state !== 'win' && w.arena !== 1) { console.log(id, 'the tape no longer reaches the goal: prove the stage first'); continue; } }
  const N = way.length, spots = new Map(), stuck = new Map(); let hits = 0, falls = 0, secs = 0, runs = 0;
  for (let s0 = 1; s0 <= val('seeds', 2); s0++) {
    let sd = s0 * 9173 + 11; const R = () => (sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; let W = S.newWorld(id); W.quiet = 1; let k0 = 0, kBest = 0, tBest = 0, t = 0, plan = [], seen = [], done = [];
    const seg = () => { const d = R(); const aim = way[Math.min(N - 1, k0 + 4)][0] < W.P.x - 4 ? IN.L : IN.R; let b = d < .55 ? aim : d < .75 ? IN.R + IN.L - aim : 0; if (R() < .45) b |= IN.J; if (R() < .4) b |= IN.A; if (R() < .1) b |= IN.D; if (R() < .1) b |= IN.U; return [b, 8 + Math.floor(R() * 26)]; };
    const known = k => { const o = []; let i = way[Math.min(k, N - 1)][2], n = 0; while (n < LOOK && i < steps.length) { let j = i; while (j < steps.length && steps[j] === steps[i]) j++; const q = Math.max(1, Math.round((j - i) * (.8 + R() * .4))); o.push([steps[i], q]); n += q; i = j; } return o; };       // what the signposts say, with a person's timing
    const wall = (w, k, d) => { let n = 0; const m = Math.min(40, Math.ceil(d / 10)); for (let i = 1; i < m; i++) if (S.sol(w, Math.floor((w.P.x + 5 + (way[k][0] - w.P.x) * i / m) / T), Math.floor((w.P.y + 7 + (way[k][1] - w.P.y) * i / m) / T))) n++; return Math.min(n, 5) * 60; };       // a signpost behind a wall is not yet his
    const near = (w, a, b) => { let v = -1e9, bk = a; for (let k = Math.max(0, a); k <= Math.min(N - 1, b); k++) { const d = Math.hypot(way[k][0] - w.P.x, way[k][1] - w.P.y), q = k * 17 - d * 1.4; if (q > v) { const u = q - wall(w, k, d); if (u > v) { v = u; bk = k; } } } return [v, bk]; };
    while (W.state === 'play' && W.arena !== 1 && t < 400) {
      seen.push(S.cloneW(W)); if (seen.length > late / H + 1) seen.shift(); const past = seen[0], own = done.slice(done.length - (seen.length - 1) * H); let bs = -1e9, bp = null;
      if (W.P.st !== 'play') bp = [[0, H]]; else for (let k = 0; k < K; k++) {
        const w = S.cloneW(past); w.quiet = 1; w.seed = (w.seed || 1) + 977 * (k + 1); for (const b of own) S.stepWorld(w, b); const h0 = w.hits, pl = k === 0 ? plan.map(q => q.slice()) : k < 3 ? known(k0 + (k === 2 ? 1 : 0)) : [], q = []; let n = 0;
        for (let i = 0; n < LOOK; i++) { const s = pl[i] || seg(); q.push([s[0], s[1]]); for (let j = 0; j < s[1] && n < LOOK; j++, n++) { S.stepWorld(w, s[0]); if (w.state === 'win' || w.arena === 1) n = 999; } }
        const v = (n > 900 ? 1e6 : near(w, k0 - 2, k0 + 14)[0]) - (w.hits - h0) * 400 - (w.P.st === 'dead' || w.P.st === 'bubble' ? 500 : 0) + R() * 12; if (v > bs) { bs = v; bp = q; }
      }
      if (W.P.st === 'play' && R() < SLOP) bp = [[bp[0][0] ^ (R() < .5 ? IN.J : R() < .5 ? IN.A : 0), 6 + Math.floor(R() * 14)], ...bp.slice(1)];      // a thumb that slips
      plan = bp.map(s => s.slice()); for (let n = 0; n < H; n++) { const s = plan[0] || [0, H]; done.push(s[0]); W.quiet = 0; W.ev = []; const h = W.hits, st = W.P.st, x0 = W.P.x, y0 = W.P.y; S.stepWorld(W, s[0]); W.quiet = 1; t += DT; if (W.hits > h || W.P.st === 'bubble' && st !== 'bubble') { const e = W.ev.find(e => e.t === 'hurt' || e.t === 'bubble'), src = e && e.src || (W.P.st === 'dead' ? 'dead' : 'fall'); if (W.P.st === 'bubble') falls++; hits++; const q = `${src}@${Math.round(x0 / T / 3) * 3},${Math.round(y0 / T / 3) * 3}`; spots.set(q, (spots.get(q) || 0) + 1); } W.P.hp = Math.max(W.P.hp, 3); if (plan[0] && --plan[0][1] <= 0) plan.shift(); if (W.state !== 'play' || W.arena === 1) break; }
      done = done.slice(-late - 2 * H); W.ev = []; k0 = near(W, k0 - 40, k0 + 14)[1]; if (k0 > kBest) { kBest = k0; tBest = t; }
      if (t - tBest > 15 && W.P.st === 'play') { const q = `${Math.round(way[kBest][0] / T)},${Math.round(way[kBest][1] / T)}`; stuck.set(q, (stuck.get(q) || 0) + 1); const j = Math.min(N - 2, kBest + 6); W = S.cloneW(keep[j]); W.quiet = 1; k0 = kBest = j; tBest = t; seen = []; done = []; plan = []; }                      // shown how, and on we go
    }
    secs += t; runs++;
  }
  const f = n => (n / runs).toFixed(1); console.log(id.padEnd(5), `hits ${f(hits - falls)} falls ${f(falls)} stuck ${f([...stuck.values()].reduce((a, b) => a + b, 0))}`.padEnd(34), `${f(secs)}s (tape ${(steps.length * DT).toFixed(0)}s)`.padEnd(22), `per min ${(hits / secs * 60).toFixed(1)}`.padEnd(12), [...spots].filter(q => q[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 5).map(q => q[0] + '×' + q[1]).join(' '), stuck.size ? 'STUCK ' + [...stuck].map(q => q[0] + '×' + q[1]).join(' ') : '');
}
