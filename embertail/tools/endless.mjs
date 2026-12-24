// Proof for the endless run, boss rush and daily trial.
//   node tools/endless.mjs [chunk names…]            every chunk alone between two flat pieces: finish unhurt with the normal jump, 6% weaker jumps and slow hands (inputs held 150 ms)
//        --only solve,jump,slow,moon,turbo (the last two: under the rules of a daily trial) · --secs 12 · --part 0/4 · --tapes dir (writes the finishing input tapes) · --list (names, difficulty, width)
//   node tools/endless.mjs --seq 40 [--from 0] [--len 8]   random sequences of 8 chunks in one world, solved from gate to gate (each also with 6% weaker jumps)
//   node tools/endless.mjs --run 12 [--seed x]       a real run: stretch after stretch as the game builds them, state carried through the gates, charms picked up
//   node tools/endless.mjs --daily [1-1 …] [--quick] [--write]  which stages stay finishable under which modifiers (moon, turbo); --write puts the table into src/levels/zz_chunks.js
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { ROOT, simFiles } from './load.mjs'; import { S, search, field, goalCells, travel, tapeOf, packTape, solveStage } from './solve.mjs';
const av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1]; }, flag = n => av.includes('--' + n), { T } = S;
// the side modes' own names live outside what load.mjs hands out: read them from a second copy (plain data only)
export const X = vm.runInThisContext('(()=>{' + simFiles().map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n;\n') + '\nreturn {CHUNKS,runStretch,runRows,runCompile,runCarry,runHash,runRng,RUNLAND,BOONS,rushDef,newWorld,stepWorld,cloneW,EN,STAGES,DAILYOK}})()', { filename: 'sim2.js' });
const names = av.filter((a, i) => /^[a-z][\w]*$/.test(a) && !/^--(only|secs|part|tapes|seq|from|len|run|seed)$/.test(av[i - 1] || '')), secs = +val('secs', 12);
const nw = S.newWorld, mods = m => { S.newWorld = m ? (id, o) => nw(id, { ...o, mods: { [m]: 1 } }) : nw; };      // solveStage() makes its worlds through S.newWorld
const jump = k => { S.PH.jump = 324 * k; S.PH.jumpRun = 26 * k; };
const flat = n => ('#'.repeat(n) + '\n').repeat(5);
export function alone(c) { return { id: '99-5', world: 99, num: 5, name: c.k, theme: 'vale', power: 'plasma', h: 18, bloom: 9, phase: c.ph === 'tick' ? { period: 2 } : c.ph || undefined, main: ['.@......\n' + flat(8), [X.runRows(c.txt, c.roof, c.g), c.keys], '......G...\n' + flat(10)] }; }
function check(c) { const e = [], r = X.runRows(c.txt, c.roof, c.g).split('\n'), w = r[0].length; if (w < 16 || w > 34) e.push('width ' + w); r.forEach((q, i) => { if (q.length !== w) e.push(`row ${i} is ${q.length} wide`); }); for (const x of [0, 1, 2, w - 3, w - 2, w - 1]) { for (const y of [13, 14, 15, 16, 17]) if (r[y][x] !== '#') e.push(`no ground at ${x},${y}`); for (const y of [9, 10, 11, 12]) if (r[y][x] !== '.') e.push(`not clear at ${x},${y}`); } S.STAGES['99-5'] = alone(c); const L = S.compileStage('99-5'); for (const p of L.ents) if (p.t === 'portal' && !L.ents.some(q => q.t === 'portal' && q.name === p.to)) e.push('portal without a partner'); if (L.ents.some(q => q.t === 'bars') && !L.ents.some(q => q.t === 'brazier')) e.push('bars without a brazier'); if (L.tiles.includes(S.LOCK) && !L.ents.some(q => q.t === 'key')) e.push('lock without a key'); return e; }
if (process.argv[1] && process.argv[1].endsWith('endless.mjs')) {
  let bad = 0, n = 0; const t0 = Date.now(), [part, parts] = val('part', '0/1').split('/').map(Number), only = val('only', 'solve,jump,slow').split(',');
  const list = X.CHUNKS.filter(c => !names.length || names.includes(c.k));
  if (flag('list')) { for (const c of list) console.log(c.k.padEnd(12), c.d, c.tag.padEnd(6), c.ph.padEnd(5), X.runRows(c.txt, c.roof, c.g).split('\n')[0].length, check(c).join(' · ')); console.log(list.length, 'chunks'); process.exit(0); }
  if (val('seq')) {
    const N = +val('seq'), len = +val('len', 8);
    for (let i = +val('from', 0); i < +val('from', 0) + N; i++) { if (i % parts !== part) continue;
      const R = X.runRng(X.runHash('seq' + i)), ph = ['tick', 'jump', 'seal'][i % 3], pool = X.CHUNKS.filter(c => !c.ph || c.ph === ph), L = []; while (L.length < len) { const c = pool[Math.floor(R() * pool.length)]; if (!L.includes(c)) L.push(c); }
      S.STAGES['99-5'] = { ...alone({ k: '', txt: '#\n#\n#', keys: {}, ph }), main: ['.@......\n' + flat(8), ...L.map(c => [X.runRows(c.txt, c.roof, c.g), c.keys]), '......G...\n' + flat(10)] };
      for (const k of flag('nojump') ? [1] : [1, .94]) { jump(k); const r = chain(L); n++; if (!r.ok) bad++; console.log(r.ok ? 'ok  ' : 'FAIL', 'seq', i, k === 1 ? '    ' : '94% ', r.ok ? r.time.toFixed(1) + 's' : r.why, L.map(c => c.k).join(' '), ph, `[${r.ms} ms]`); } jump(1); }
  } else if (val('run')) {
    const seed = val('seed', 'proof'), mod = val('mod', ''), all = []; let W = null, own = {}, time = 0; mods(mod);
    for (let i = 0; i < +val('run'); i++) {
      const q = X.runStretch(seed, i, own, mod), L = S.compileStage(((S.STAGES.run = q.def), 'run')), N = S.newWorld(L); if (W) X.runCarry(W, N); W = N; W.hits = 0; const e = L.ents.find(e => e.t === 'egate' && !e.st), b = L.ents.filter(e => e.t === 'boon')[i & 1], c = Math.floor((e.x + 8) / T) + 1, bc = [[Math.floor((b.x + 9) / T), Math.floor((b.y + 9) / T)]], tg = []; for (let r = 4; r < 13; r++) tg.push([c, r]);
      const o = { secs: secs * 5, nodes: 4e5 }, r1 = travel(W, bc, w => w.boon && w.P.ground && w.P.st === 'play', o), r = r1.ok ? travel(r1.W, tg, w => w.gate, o) : r1; n++; if (r.ok) { let w = S.cloneW(r1.W), k = 0; while (!w.gate && k < r.tape.length) S.stepWorld(w, r.tape[k++]); w.ev = []; r.W = w; r.tape.length = k; all.push(...r1.tape, ...r.tape); }   /* the game changes worlds on the very step of the gate */ time += r1.time + (r.time || 0); const ok = r.ok && !r.W.hits; if (!ok) bad++;
      console.log(ok ? 'ok  ' : 'FAIL', 'stretch', i + 1, q.land.padEnd(8), r.ok ? (r1.time + r.time).toFixed(1) + ' s' : JSON.stringify([r.best, r.at]), q.chunks.join(' '), '·', r.ok ? r.W.boon + (r.W.hits ? ' HIT ' + r.W.hits : '') : ''); if (!r.ok) break; W = r.W; own = W.ch; }
    if (val('tapes')) { fs.mkdirSync(val('tapes'), { recursive: true }); fs.writeFileSync(path.join(val('tapes'), 'run-' + seed + '.json'), JSON.stringify(packTape(all))); } console.log(`${time.toFixed(0)} s of play`);
  } else if (flag('daily')) {
    const ids = av.filter(a => /^\d+-\d+$/.test(a)), f = path.join(ROOT, 'src/levels/zz_chunks.js'), out = {};
    for (const id of ids.length ? ids : S.STAGE_IDS.filter(q => S.STAGES[q] && !S.STAGES[q].boss && !(q in X.DAILYOK))) { const t = []; for (const m of ['moon', 'turbo']) { mods(m); let r; try { r = guided(id, m); if (!r.ok && !flag('quick')) r = solveStage(id, { secs, nodes: 12e4 }); } catch (x) { r = { ok: 0, best: x.message }; } mods(); n++; t.push(r.ok ? Math.ceil(r.time) : 0); } out[id] = t; console.log(id, 'moon', t[0] || 'not proven', '· turbo', t[1] || 'not proven');
      if (flag('write')) { const q = fs.readFileSync(f, 'utf8'), R = /\/\*DAILY\*\/const DAILYOK = (.*);\/\*END\*\//; fs.writeFileSync(f, q.replace(R, (_, o) => `/*DAILY*/const DAILYOK = ${JSON.stringify({ ...JSON.parse(o.replace(/(['"])?([\d]+-\d+)\1?:/g, '"$2":')), ...out })};/*END*/`)); }; }
  } else for (let i = 0; i < list.length; i++) {
    if (i % parts !== part) continue; const c = list[i], e = check(c), out = []; if (e.length) { bad++; console.log('FAIL', c.k, e.join(' · ')); continue; }
    S.STAGES['99-5'] = alone(c); let ok = 1;
    for (const how of only) { let r; if (c.not.includes(how)) { out.push(how + ' left out'); continue; } try { if (how === 'jump') jump(.94); if (how === 'moon' || how === 'turbo') mods(how); r = solveOne(how === 'slow' ? 18 : 9); } catch (x) { r = { ok: 0, best: x.message }; } jump(1); mods(); n++; if (!r.ok) { ok = 0; bad++; } out.push(`${how} ${r.ok ? r.time + 's' : 'NO ' + JSON.stringify([r.best, r.at, r.replay])}`); if (r.ok && how === 'solve' && val('tapes')) { fs.mkdirSync(val('tapes'), { recursive: true }); fs.writeFileSync(path.join(val('tapes'), c.k + '.json'), JSON.stringify(packTape(r.tape))); } }
    console.log(ok ? 'ok  ' : 'FAIL', c.k.padEnd(11), 'd' + c.d, out.join(' · '));
  }
  console.log(bad ? `${bad} of ${n} FAILED` : `all ${n} proven`, `[${((Date.now() - t0) / 1000).toFixed(0)} s]`); process.exit(bad ? 1 : 0);
}
function solveOne(step) { const r = solveStage('99-5', { secs, step, nodes: 2e5 }); return r; }
// one sequence in one world, chunk after chunk: the state the hero leaves a chunk in (speed, clock, blocks, foes behind him) is the state he meets the next one with. The whole tape is then replayed in a fresh world.
function chain(L) {
  const t0 = Date.now(), tape = []; let W = S.newWorld('99-5'), x = 8, time = 0;
  const tries = [{ secs, nodes: 2e5 }, { secs: secs * 4, nodes: 6e5, acts: 'full' }];
  for (let i = 0; i <= L.length; i++) {
    const end = i === L.length; if (!end) x += X.runRows(L[i].txt, L[i].roof, L[i].g).split('\n')[0].length;
    const col = x + 1, tg = end ? goalCells(W) : [[col, 12], [col, 11]], done = end ? w => w.state === 'win' : w => w.P.x > x * T && w.P.ground && w.P.st === 'play' && !w.hits; let r;
    for (const o of tries) { r = travel(W, tg, done, o); if (r.ok && !r.W.hits) break; }
    if (!r.ok || r.W.hits) return { ok: 0, why: `stuck in ${end ? 'the end' : L[i].k} ${JSON.stringify(r.ok ? 'hit' : [r.best, r.at])}`, ms: Date.now() - t0 };
    tape.push(...r.tape); time += r.time; W = r.W;
  }
  const w = S.newWorld('99-5'); for (const b of tape) { S.stepWorld(w, b); w.ev = []; if (w.state === 'win') break; }
  return w.state === 'win' && !w.hits ? { ok: 1, time, ms: Date.now() - t0 } : { ok: 0, why: 'the tape does not replay', ms: Date.now() - t0 };
}
// the stage under other rules, along the road of its stored tape: from one resting place of that tape to the next, so each search stays small. Proof = the whole new tape replayed in a fresh world, unhurt.
function guided(id, m) {
  const f = path.join(ROOT, 'test/tapes', id + '.json'); if (!fs.existsSync(f)) return { ok: 0, best: 'no tape' };
  const w0 = nw(id), way = []; let last = 0; for (const [b, k] of JSON.parse(fs.readFileSync(f, 'utf8'))) for (let i = 0; i < k; i++) { S.stepWorld(w0, b); w0.ev = []; const P = w0.P; if (w0.state === 'win') break; if (P.ground && P.st === 'play' && w0.time - last > 1.6) { last = w0.time; way.push([P.x + 5, P.y + P.h - 6]); } }
  let W = S.newWorld(id), time = 0, skip = 0; const tape = [], win = w => w.state === 'win' && w.out && w.out.clear && !w.out.secret && !w.out.warp, end = goalCells(W); if (!end.length) return { ok: 0, best: 'no gate' };
  for (let i = 0; i <= way.length; i++) {
    const fin = i === way.length, [x, y] = fin ? [0, 0] : way[i], c = Math.floor(x / T), q = Math.floor(y / T); let r = null;
    for (const o of fin ? [{ secs, nodes: 2e5 }, { secs: secs * 2, nodes: 4e5, acts: 'full' }] : [{ secs: secs * .4, nodes: 5e4 }]) { r = travel(W, fin ? end : [[c, q]], fin ? win : w => w.P.ground && w.P.st === 'play' && !w.hits && Math.abs(w.P.x + 5 - x) < 26 && Math.abs(w.P.y + w.P.h - 6 - y) < 20, o); if (r.ok && !r.W.hits) break; }
    if (!r.ok || r.W.hits) { if (fin || ++skip > 3) return { ok: 0, best: 'stuck at ' + [c, q] }; continue; }
    skip = 0; tape.push(...r.tape); time += r.time; W = r.W; if (W.state === 'win') break;
  }
  const w = S.newWorld(id); for (const b of tape) { S.stepWorld(w, b); w.ev = []; if (w.state === 'win') break; }
  return win(w) && !w.hits ? { ok: 1, time: w.time } : { ok: 0, best: 'does not replay' };
}
