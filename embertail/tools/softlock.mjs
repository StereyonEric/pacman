// Softlock hunt: wander randomly, then ask the solver to finish from every distinct spot reached.
//   node tools/softlock.mjs 2-3 [--spots 24] [--secs 4 per spot]
import { S, search, field, goalCells } from './solve.mjs'; const { T, IN } = S, av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : +av[i + 1]; }; let bad = 0;
for (const id of av.filter(a => /^\d-\d$/.test(a))) {
  const W0 = S.newWorld(id); let tg = goalCells(W0), done = w => w.state === 'win' && w.out && w.out.clear; const A = W0.L.arena; if (A && !tg.length) { const r = Math.floor(A.y1 / T) - 4; tg = []; for (let k = 0; k < 6; k++) tg.push([Math.floor(A.x0 / T) + 5, r - k]); done = w => w.arena === 1; }
  const D = field(W0, tg), spots = new Map();
  for (let r = 0; r < 60 && spots.size < 400; r++) {
    let sd = r * 7919 + 31; const R = () => (sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; const W = S.newWorld(id); W.quiet = 1;
    if (r % 6) { const e = W.L.ents[Math.floor(R() * W.L.ents.length)]; if (e && S.freeAt(W, e.x, e.y - 18, 10, 15)) { W.P.x = e.x; W.P.y = e.y - 18; } } if (r % 4 === 1) S.givePower(W, ['plasma', 'frost', 'cloak'][r % 3]); let inp = 0, left = 0;
    for (let i = 0; i < 120 * 25 && W.state === 'play' && W.arena !== 1; i++) { if (left-- <= 0) { left = 4 + R() * 50; inp = 0; const d = R(); if (d < .5) inp |= IN.R; else if (d < .85) inp |= IN.L; if (R() < .5) inp |= IN.J; if (R() < .3) inp |= IN.A; if (R() < .2) inp |= IN.D; if (R() < .12) inp |= IN.U; } W.hits = 0; W.P.hp = 3; S.stepWorld(W, inp); if (i % 60 === 0 && W.P.st === 'play' && W.P.ground && !W.rise?.on && !W.wall?.on) { const k = Math.round(W.P.x / 40) + ',' + Math.round(W.P.y / 32); if (!spots.has(k)) { const c = S.cloneW(W); c.P.inv = 0; spots.set(k, c); } } }
  }
  const all = [...spots.values()], n = Math.min(val('spots', 24), all.length), stuck = [], t0 = Date.now(); let tested = 0;
  for (let i = 0; i < n && Date.now() - t0 < 55000; i++) { const w = all[Math.floor(i * all.length / n)]; tested++; let q = search(w, D, done, { secs: val('secs', 4), weight: 3 }); if (!q.ok && q.best > 3) q = search(w, D, done, { secs: 2 * val('secs', 4), weight: 1.4 }); if (!q.ok) stuck.push(`${(w.P.x / T).toFixed(1)},${(w.P.y / T).toFixed(1)} → closest ${q.best} at ${q.at}`); }
  console.log(id, stuck.length ? 'POSSIBLE SOFTLOCKS' : 'ok', `${tested}/${all.length} spots tested`); stuck.forEach(s => console.log('   ', s)); bad += stuck.length;
}
process.exit(bad ? 1 : 0);
