// Softlock hunt: wander at random from points along the proven route (test/tapes/ID.json), then ask the solver whether every
// distinct spot reached can get back onto that route. Chasing hazards are switched off so the geometry itself is what is tested.
//   node tools/softlock.mjs 2-3 [--part 0/4] [--secs 3] [--wall 50 = seconds in total] [--goal 25 = seconds for the last search]     exit 1 = a spot that could not rejoin
import fs from 'fs'; import path from 'path'; import { S, search, field, goalCells } from './solve.mjs'; import { ROOT } from './load.mjs'; const { T, IN } = S, av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1]; }; let bad = 0; const [part, parts] = val('part', '0/1').split('/').map(Number);
for (const id of av.filter(a => /^\d+-\d+$/.test(a))) {
  const tape = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/tapes', id + '.json'), 'utf8')).flatMap(([b, n]) => Array(n).fill(b)), route = new Set(), rc = [], snaps = [];
  const cell = w => Math.floor((w.P.x + 5) / T) + ',' + Math.floor((w.P.y + 8) / T), rest = w => w.P.st === 'play' && (w.P.ground || w.P.swim), calm = w => { w.rise = null; w.wall = null; return w; };
  { const w = calm(S.newWorld(id)); w.quiet = 1; let last = -99; tape.forEach((b, i) => { if (w.state !== 'play' || w.arena === 1) return; if (i - last >= 60 && rest(w)) { snaps.push(S.cloneW(w)); last = i; } S.stepWorld(w, b); calm(w); if (rest(w) && !w.P.ride && w.tiles[Math.floor((w.P.y + 16) / T) * w.w + Math.floor((w.P.x + 5) / T)] !== S.PHA && w.tiles[Math.floor((w.P.y + 16) / T) * w.w + Math.floor((w.P.x + 5) / T)] !== S.PHB) {   // moving or vanishing footing is no landmark
      const q = cell(w); if (!route.has(q)) { route.add(q); rc.push(q.split(',').map(Number)); } } }); }
  const spots = new Map();
  snaps.forEach((s0, si) => { for (let r = 0; r < 3; r++) {
    let sd = si * 7919 + r * 104729 + 31; const R = () => (sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, W = S.cloneW(s0), left = r === 1; if (r === 2) S.givePower(W, ['plasma', 'frost', 'cloak'][si % 3]); let inp = 0, n = 0;
    for (let i = 0; i < 120 * 9 && W.state === 'play' && W.arena !== 1; i++) { if (n-- <= 0) { n = 4 + R() * 50; inp = 0; const d = R(); if (d < (left ? .3 : .5)) inp |= IN.R; else if (d < .85) inp |= IN.L; if (R() < .5) inp |= IN.J; if (R() < .3) inp |= IN.A; if (R() < .2) inp |= IN.D; if (R() < .12) inp |= IN.U; if (r === 2 && R() < .3) inp |= IN.F; } W.hits = 0; W.P.hp = 3; S.stepWorld(W, inp); W.ev = []; calm(W); if (i % 40 === 0 && rest(W)) { const k = Math.round(W.P.x / 40) + ',' + Math.round(W.P.y / 32); if (!spots.has(k)) { const c = S.cloneW(W); c.P.inv = .9; spots.set(k, c); } } }
  } });
  const W0 = S.newWorld(id), A = W0.L.arena; let tg = goalCells(W0), done = w => w.state === 'win'; if (A && !tg.length) { const y = Math.floor(A.y1 / T) - 4; tg = Array.from({ length: 6 }, (_, k) => [Math.floor(A.x0 / T) + 5, y - k]); done = w => w.arena === 1; } const G = field(W0, tg);
  const F = field(calm(S.newWorld(id)), rc), on = w => rest(w) && route.has(cell(w)) || w.state === 'win', all = [...spots.values()].filter((_, i) => i % parts === part), stuck = [], t0 = Date.now(); let n = 0;
  for (const w of all) { if (Date.now() - t0 > val('wall', 50) * 1000) break; n++; if (on(w)) continue; let q = search(w, F, on, { secs: +val('secs', 3), weight: 2 }); if (!q.ok) q = search(w, F, on, { secs: 2 * val('secs', 3), weight: 1.2 }); if (!q.ok) q = search(w, G, done, { secs: +val('goal', 25) }); if (!q.ok) stuck.push(`${(w.P.x / T).toFixed(1)},${(w.P.y / T).toFixed(1)} → closest ${q.best} at ${q.at}`); }
  console.log(id, stuck.length ? 'POSSIBLE SOFTLOCKS' : 'ok', `${n}/${all.length} spots tested`, `(route ${rc.length} cells)`); stuck.forEach(s => console.log('   ', s)); bad += stuck.length;
}
process.exit(bad ? 1 : 0);
