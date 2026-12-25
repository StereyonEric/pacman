// Random-input torture test: node tools/fuzz.mjs [stage…|all|sink|--arena bossX --theme key] [--runs 20] [--secs 60]
// Fails on exceptions, NaN, being embedded in solid ground, leaving the map, 3 s without control, or a rescue bubble that drops you back into trouble.
import fs from 'fs'; import path from 'path'; import { loadSim, ROOT } from './load.mjs';
const S = loadSim(), { T, IN } = S, av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : +av[i + 1]; };
let ids = av.filter(a => /^\d+-\d+$/.test(a)); if (av.includes('all')) ids = S.STAGE_IDS.filter(i => S.STAGES[i]);
if (av.includes('sink') || !ids.length) { const src = fs.readFileSync(path.join(ROOT, 'test/sink.js'), 'utf8'); new Function('stage', src)((id, d) => { d.id = id; d.world = 99; d.num = 1; S.STAGES[id] = d; }); ids.push('99-1'); }
if (av.includes('--arena')) { const b = av[av.indexOf('--arena') + 1], A = S.ARENAS[b], th = av.includes('--theme') ? av[av.indexOf('--theme') + 1] : 'vale', rows = A[0].trim().split('\n'); S.STAGES['99-2'] = { id: '99-2', world: 99, num: 2, name: b, theme: th, boss: b, main: [rows.map((r, i) => i < rows.length - 3 ? '.'.repeat(99) + (i === rows.length - 4 ? '#.@....' : '#......') : '#'.repeat(106)).join('\n'), A] }; ids = ['99-2']; }       // --arena bossX --theme key: a boss room, 100 columns from the edge of the map as in a real stage: what a boss leaves at 0,0 is asleep here, too
const runs = val('runs', 20), secs = val('secs', 60); let bad = 0; const pows = [null, 'plasma', 'volt', 'frost', 'terra', 'cloak', 'tide', 'over', 'echo'];
for (const id of ids) {
  let steps = 0; const t0 = Date.now(); const issues = {};
  for (let r = 0; r < runs; r++) {
    let seed = r * 7919 + 13; const R = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const W = S.newWorld(id); W.quiet = 1; const P0 = W.L.areas; let inp = 0, left = 0, was = ''; const note = k => { if (!issues[k]) issues[k] = `run ${r} t=${W.t.toFixed(2)} P=${(W.P.x / T).toFixed(2)},${(W.P.y / T).toFixed(2)} v=${W.P.vx.toFixed(0)},${W.P.vy.toFixed(0)} st=${W.P.st}`; };
    if (r % 3) { const e = W.L.ents[Math.floor(R() * W.L.ents.length)]; if (e && e.t !== 'relic' && S.freeAt(W, e.x, e.y - 20, 10, 15)) { W.P.x = e.x; W.P.y = e.y - 20; W.P.sx = W.cp.x; } }
    if (r % 9) S.givePower(W, pows[r % 9]); let emb = 0, idle = 0;
    for (let i = 0; i < secs * 120 && W.state === 'play'; i++) {
      if (left-- <= 0) { left = 3 + R() * 50; inp = 0; const d = R(); if (d < .55) inp |= IN.R; else if (d < .85) inp |= IN.L; if (R() < .5) inp |= IN.J; if (R() < .3) inp |= IN.A; if (R() < .12) inp |= IN.D; if (R() < .15) inp |= IN.U; if (R() < .2) inp |= IN.F; }
      try { S.stepWorld(W, inp); } catch (e) { note('THROW ' + e.message + ' ' + (e.stack.split('\n')[1] || '')); break; } steps++;
      const P = W.P; if (!isFinite(P.x + P.y + P.vx + P.vy)) { note('NaN'); break; } for (const e of W.ents) if (!isFinite(e.x + e.y)) { note('NaN ent ' + e.t); break; }
      if (P.st !== 'play') { if (++idle > 360) note('NO CONTROL for 3 s: ' + P.st); } else idle = 0;
      if (was === 'bubble' && P.st === 'play' && !W.rise && !W.wall) { const q = S.cloneW(W); q.quiet = 1; for (let j = 0; j < 60; j++) S.stepWorld(q, 0); if (q.P.st !== 'play') note('RESCUED INTO DANGER ' + (P.sx / T).toFixed(1) + ',' + (P.sy / T).toFixed(1)); } was = P.st;
      if (P.st === 'play' && !P.ghost && (!S.freeAt(W, P.x + .6, P.y + .6, 8.8, 5) || !S.freeAt(W, P.x + 4, P.y + .6, 2, 10) || (!P.slope && !S.freeAt(W, P.x + .6, P.y + .6, 8.8, 13.8)))) { if (++emb > (P.slope ? 3 : 14)) note('EMBEDDED slope=' + P.slope); } else emb = 0;
      if (P.x < -1 || P.x > W.w * T + 1 || P.y < -40 * T) note('OUT');
      if (W.ents.length > 400) note('ENT LEAK');
    }
  }
  const k = Object.keys(issues); if (k.length) bad++; console.log(id, k.length ? 'ISSUES' : 'ok', `${steps} steps, ${((Date.now() - t0) * 1000 / steps).toFixed(1)}us/step`); for (const q of k) console.log('  ', q, issues[q]);
}
process.exit(bad ? 1 : 0);
