// Proof for the endless run, boss rush and daily trial.
//   node tools/endless.mjs [chunk names…]            every chunk alone between two flat pieces: finish unhurt with the normal jump, 6% weaker jumps and slow hands (inputs held 150 ms)
//        --only solve,jump,slow,moon,turbo (the last two: under the rules of a daily trial) · --secs 12 · --part 0/4 · --tapes dir (writes the finishing input tapes) · --list (names, difficulty, width)
//   node tools/endless.mjs --seq 40 [--from 0] [--len 8]   random sequences of 8 chunks in one world, solved from gate to gate (each also with 6% weaker jumps)
//   node tools/endless.mjs --run 12 [--seed x]       a real run: stretch after stretch as the game builds them, state carried through the gates, charms picked up
//   node tools/endless.mjs --clumsy 12 [--seed c] [--late .25] [--slop .18] [--k 6] [--assist] [--mod moon|turbo|glass] [--ways file]   how far does a clumsy person with real hearts get (the player of tools/clumsy.mjs)? Prints gates, metres and what ended each run, then hits per stretch and per chunk
//        --chunks [names] : every chunk alone instead, hits per visit against the difficulty written on it (--part 0/4)
//   node tools/endless.mjs --daily [1-1 …] [--quick] [--write]  which stages stay finishable under which modifiers (moon, turbo); --write puts the table into src/levels/zz_chunks.js · --known only asks again what the table promises (after a stage was changed) · --tapes dir keeps the finishing tapes
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { ROOT, simFiles } from './load.mjs'; import { S, search, field, goalCells, travel, tapeOf, packTape, solveStage } from './solve.mjs';
const av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1]; }, flag = n => av.includes('--' + n), { T, IN, DT } = S, CG = 12, [part, parts] = val('part', '0/1').split('/').map(Number);
// the side modes' own names live outside what load.mjs hands out: read them from a second copy (plain data only)
export const X = vm.runInThisContext('(()=>{' + simFiles().map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n;\n') + '\nreturn {CHUNKS,runBoons,runStretch,runRows,runCompile,runCarry,runHash,runRng,RUNLAND,BOONS,rushDef,newWorld,stepWorld,cloneW,EN,STAGES,DAILYOK,runSpeed:typeof runSpeed===\'undefined\'?null:runSpeed}})()', { filename: 'sim2.js' });
const names = av.filter((a, i) => /^[a-z][\w]*$/.test(a) && !/^--(only|secs|part|tapes|seq|from|len|run|seed|mod|clumsy|late|slop|k|ways|max)$/.test(av[i - 1] || '')), secs = +val('secs', 12);
const nw = S.newWorld, mods = m => { S.newWorld = m ? (id, o) => { const W = nw(id, { ...o, mods: { [m]: 1 } }); W.ents = W.ents.filter(e => e.t !== 'relic' && e.t !== 'letter'); return W; } : nw; };      // solveStage() makes its worlds through S.newWorld
const jump = k => { S.PH.jump = 324 * k; S.PH.jumpRun = 26 * k; };
const flat = n => ('#'.repeat(n) + '\n').repeat(5);
export function alone(c) { return { id: '99-5', world: 99, num: 5, name: c.k, theme: 'vale', power: 'plasma', h: 18, bloom: 9, phase: c.ph === 'tick' ? { period: 2 } : c.ph || undefined, main: ['.@......\n' + flat(8), [X.runRows(c.txt, c.roof, c.g), c.keys], '......G...\n' + flat(10)] }; }
function check(c) { const e = [], r = X.runRows(c.txt, c.roof, c.g).split('\n'), w = r[0].length; if (w < 16 || w > 34) e.push('width ' + w); r.forEach((q, i) => { if (q.length !== w) e.push(`row ${i} is ${q.length} wide`); }); for (const x of [0, 1, 2, w - 3, w - 2, w - 1]) { for (const y of [13, 14, 15, 16, 17]) if (r[y][x] !== '#') e.push(`no ground at ${x},${y}`); for (const y of [9, 10, 11, 12]) if (r[y][x] !== '.') e.push(`not clear at ${x},${y}`); } S.STAGES['99-5'] = alone(c); const L = S.compileStage('99-5'); for (const p of L.ents) if (p.t === 'portal' && !L.ents.some(q => q.t === 'portal' && q.name === p.to)) e.push('portal without a partner'); if (L.ents.some(q => q.t === 'bars') && !L.ents.some(q => q.t === 'brazier')) e.push('bars without a brazier'); if (L.tiles.includes(S.LOCK) && !L.ents.some(q => q.t === 'key')) e.push('lock without a key'); return e; }
const walkWay = (x0, x1) => { const pos = [], st = []; for (let x = x0; x < x1; x += 1.6) { if (st.length % CG === 0) pos.push([Math.round(x), 193]); st.push(IN.R); } return { st: packTape(st), pos }; };
const dice = s0 => { let sd = s0 * 9173 + 11; return () => (sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; };
if (process.argv[1] && process.argv[1].endsWith('endless.mjs')) {
  let bad = 0, n = 0; const t0 = Date.now(), only = val('only', 'solve,jump,slow').split(',');
  const list = X.CHUNKS.filter(c => !names.length || names.includes(c.k));
  if (val('clumsy')) { clumsy(+val('clumsy')); process.exit(0); }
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
    for (const id of ids.length ? ids : S.STAGE_IDS.filter(q => S.STAGES[q] && !S.STAGES[q].boss && !(q in X.DAILYOK))) { const t = []; for (const [i, m] of ['moon', 'turbo'].entries()) { if (flag('known') && !(X.DAILYOK[id] || [0, 0])[i]) { t.push(0); continue; } mods(m); let r; try { r = guided(id, m); if (!r.ok && !flag('quick')) r = solveStage(id, { secs, nodes: 12e4 }); } catch (x) { r = { ok: 0, best: x.message }; } mods(); n++; t.push(r.ok ? Math.ceil(r.time) : 0); if (r.ok && r.tape && val('tapes')) { fs.mkdirSync(val('tapes'), { recursive: true }); fs.writeFileSync(path.join(val('tapes'), id + '.' + m + '.json'), JSON.stringify(packTape(r.tape))); } } out[id] = t; console.log(id, 'moon', t[0] || 'not proven', '· turbo', t[1] || 'not proven');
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
function guided(id, m) { let r; for (const gap of [1.6, 1.3, 1]) { r = guided1(id, m, gap); if (r.ok) break; } return r; }
function guided1(id, m, gap) {
  const f = path.join(ROOT, 'test/tapes', id + '.json'); if (!fs.existsSync(f)) return { ok: 0, best: 'no tape' };
  const w0 = nw(id), way = []; let last = 0; for (const [b, k] of JSON.parse(fs.readFileSync(f, 'utf8'))) for (let i = 0; i < k; i++) { S.stepWorld(w0, b); w0.ev = []; const P = w0.P; if (w0.state === 'win') break; if (P.ground && P.st === 'play' && w0.time - last > gap) { last = w0.time; way.push([P.x + 5, P.y + P.h - 6]); } }
  let W = S.newWorld(id), time = 0, skip = 0; const tape = [], win = w => w.state === 'win' && w.out && w.out.clear && !w.out.secret && !w.out.warp, end = goalCells(W); if (!end.length) return { ok: 0, best: 'no gate' };
  for (let i = 0; i <= way.length; i++) {
    const fin = i === way.length, [x, y] = fin ? [0, 0] : way[i], c = Math.floor(x / T), q = Math.floor(y / T); let r = null;
    for (const o of fin ? [{ secs, nodes: 2e5 }, { secs: secs * 2, nodes: 4e5, acts: 'full' }] : [{ secs: secs * .4, nodes: 5e4 }]) { r = travel(W, fin ? end : [[c, q]], fin ? win : w => w.P.ground && w.P.st === 'play' && !w.hits && Math.abs(w.P.x + 5 - x) < 26 && Math.abs(w.P.y + w.P.h - 6 - y) < 20, o); if (r.ok && !r.W.hits) break; }
    if (!r.ok || r.W.hits) { if (fin || ++skip > 3) return { ok: 0, best: 'stuck at ' + [c, q] }; continue; }
    skip = 0; tape.push(...r.tape); time += r.time; W = r.W; if (W.state === 'win') break;
  }
  const w = S.newWorld(id); for (const b of tape) { S.stepWorld(w, b); w.ev = []; if (w.state === 'win') break; }
  return win(w) && !w.hits ? { ok: 1, time: w.time, tape } : { ok: 0, best: 'does not replay' };
}

// ---------------------------------------------------------------- a clumsy person: sees everything late, mistimes, slips; the chunks' own solutions are his idea of the way
function chunkWay(c, ways, file) {        // where a solver walks through a chunk (from its left edge) and what it presses
  const id = c.k + '-' + X.runHash(c.txt + JSON.stringify(c.keys) + c.ph).toString(36); if (ways[id]) return ways[id]; S.STAGES['99-5'] = alone(c); let r; for (const o of [{ secs, nodes: 2e5 }, { secs: secs * 4, nodes: 6e5 }]) { r = solveStage('99-5', o); if (r.ok) break; } if (!r.ok) throw new Error('no way through ' + c.k);
  const w = S.newWorld('99-5'), wd = X.runRows(c.txt, c.roof, c.g).split('\n')[0].length, st = [], pos = []; for (const b of r.tape) { if (w.P.x >= (8 + wd) * T) break; if (w.P.x >= 8 * T) { if (st.length % CG === 0) pos.push([Math.round(w.P.x - 8 * T), Math.round(w.P.y)]); st.push(b); } S.stepWorld(w, b); w.ev = []; }
  ways[id] = { w: wd, st: packTape(st), pos }; if (file) fs.writeFileSync(file, JSON.stringify(ways)); return ways[id];
}
function road() { const way = [], steps = []; return { way, steps, add(p, ox) { const b0 = steps.length; p.pos.forEach(([px, py], i) => way.push([px + ox, py, b0 + i * CG])); for (const [b, k] of p.st) for (let i = 0; i < k; i++) steps.push(b); } }; }
// play W along a road until over(W) or death; on(W) before every decision, hurt(W, what) at every loss, shown(x) when nothing worked for 15 s and he is helped on
function person(W, Q, R, { over, on, hurt, shown, max = 3000, sp = 1 }) {      // sp: how fast the game runs, his eyes and thumbs do not
  const H = 14, LOOK = 90, K = +val('k', 6), late = Math.round(+val('late', .25) * sp / DT), SLOP = +val('slop', .18), { way, steps } = Q, NW = way.length; let t = 0, plan = [], seen = [], done = [];
  const near = (w, a, b) => { let v = -1e9, bk = Math.max(0, a); for (let k = Math.max(0, a); k <= Math.min(NW - 1, b); k++) { const d = Math.hypot(way[k][0] - w.P.x, way[k][1] - w.P.y), q = k * 17 - d * 1.4; if (q > v) { v = q; bk = k; } } return [v, bk]; };
  const seg = () => { const d = R(); let b = d < .5 ? IN.R : d < .75 ? IN.L : 0; if (R() < .45) b |= IN.J; if (R() < .4) b |= IN.A; if (R() < .1) b |= IN.D; if (R() < .1) b |= IN.U; return [b, 8 + Math.floor(R() * 26)]; };
  const known = k => { const o = []; let i = way[Math.min(k, NW - 1)][2], n = 0; while (n < LOOK && i < steps.length) { let j = i; while (j < steps.length && steps[j] === steps[i]) j++; const q = Math.max(1, Math.round((j - i) * (.8 + R() * .4))); o.push([steps[i], q]); n += q; i = j; } return o; };
  let k0 = near(W, 0, 20)[1], kBest = k0, tBest = t; W.quiet = 1;
  while (W.P.st !== 'dead' && !over(W) && t < max) {
    if (on) on(W); seen.push(X.cloneW(W)); if (seen.length > late / H + 1) seen.shift(); const past = seen[0], own = done.slice(done.length - (seen.length - 1) * H); let bs = -1e9, bp = null;
    if (W.P.st !== 'play') bp = [[0, H]]; else for (let k = 0; k < K; k++) {
      const w = X.cloneW(past); w.quiet = 1; w.seed = (w.seed || 1) + 977 * (k + 1); for (const b of own) X.stepWorld(w, b); const h0 = w.hits, pl = k === 0 ? plan.map(q => q.slice()) : k < 3 ? known(k0 + (k === 2 ? 1 : 0)) : [], q = []; let n = 0;
      for (let i = 0; n < LOOK; i++) { const s = pl[i] || seg(); q.push([s[0], s[1]]); for (let j = 0; j < s[1] && n < LOOK; j++, n++) { X.stepWorld(w, s[0]); if (over(w)) n = 999; } }
      const v = (n > 900 ? 1e6 : near(w, k0 - 2, k0 + 14)[0]) - (w.hits - h0) * 400 - (w.P.st === 'dead' || w.P.st === 'bubble' ? 500 : 0) + R() * 12; if (v > bs) { bs = v; bp = q; }
    }
    if (W.P.st === 'play' && R() < SLOP) bp = [[bp[0][0] ^ (R() < .5 ? IN.J : R() < .5 ? IN.A : 0), 6 + Math.floor(R() * 14)], ...bp.slice(1)];      // a thumb that slips
    plan = bp.map(s => s.slice()); for (let j = 0; j < H; j++) { const s = plan[0] || [0, H]; done.push(s[0]); W.quiet = 0; W.ev = []; const h = W.hits, st = W.P.st; X.stepWorld(W, s[0]); W.quiet = 1; t += DT; if (W.hits > h || W.P.st === 'bubble' && st !== 'bubble' || W.P.st === 'dead' && st !== 'dead') { const e = W.ev.find(e => e.t === 'hurt' || e.t === 'bubble' || e.t === 'die'); hurt(W, e && e.src || 'fall', t); } if (plan[0] && --plan[0][1] <= 0) plan.shift(); if (over(W) || W.P.st === 'dead') break; }
    done = done.slice(-late - 2 * H); W.ev = []; k0 = near(W, k0 - 40, k0 + 14)[1]; if (k0 > kBest) { kBest = k0; tBest = t; }
    if (t - tBest > 15 && W.P.st === 'play') { const j = Math.min(NW - 1, kBest + 8); shown(way[kBest][0]); W.P.x = W.P.px = way[j][0]; W.P.y = W.P.py = way[j][1]; W.P.vx = W.P.vy = 0; k0 = kBest = j; tBest = t; seen = []; done = []; plan = []; }
  }
  return t;
}
function clumsy(N) {
  const file = val('ways', ''), ways = file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, mod = val('mod', ''), tot = {}, met = {}, ends = [], byN = [], first = [], note = (nm, src) => { const q = tot[nm] || (tot[nm] = { h: 0, s: {} }); if (src !== 'shown') q.h++; q.s[src] = (q.s[src] || 0) + 1; };
  const mods = mod ? { [mod]: 1 } : {}, opt = { maxHp: flag('assist') ? 5 : 3, assist: flag('assist') ? 1 : 0, mods }, ground = [['head', 0]];
  // every chunk alone, N times, hearts refilled: hits per visit against the difficulty written on it
  if (flag('chunks')) {
    const L = X.CHUNKS.filter(c => !names.length || names.includes(c.k)), out = []; for (let i = 0; i < L.length; i++) { if (i % parts !== part) continue; const c = L[i], p = chunkWay(c, ways, file), Q = road(); Q.add(walkWay(16, 128), 0); Q.add(p, 128); Q.add(walkWay(0, 90), 128 + p.w * T); const ph = c.ph; let h = 0, t = 0, sh = 0; const s = {};
      for (let k = 1; k <= N; k++) { const W = X.newWorld(X.runCompile({ ...alone({ ...c, ph }), id: 'run' }), opt); t += person(W, Q, dice(k), { over: w => w.P.x > (9 + p.w) * T && w.P.ground, hurt(w, src) { h++; s[src] = (s[src] || 0) + 1; w.P.hp = Math.max(w.P.hp, 3); if (w.P.st === 'dead') { w.P.st = 'play'; w.P.hp = 3; } }, shown() { sh++; }, max: 90 }); }
      out.push([c, h / N, t / N, sh / N]); console.log(c.k.padEnd(12), 'd' + c.d, 'hits', (h / N).toFixed(2), 'secs', (t / N).toFixed(1), sh ? 'helped ' + (sh / N).toFixed(1) : '', JSON.stringify(s)); }
    for (const d of [1, 2, 3, 4]) { const q = out.filter(o => Math.round(o[0].d) === d); if (q.length) console.log(`difficulty ${d}: ${q.length} chunks, ${(q.reduce((a, o) => a + o[1], 0) / q.length).toFixed(2)} hits each`); } return;
  }
  for (let s0 = 1; s0 <= N; s0++) {
    const seed = val('seed', 'c') + s0, R = dice(s0), hits = []; let W = null, own = {}, n = 0, m = 0, t = 0, help = 0;
    for (; n < +val('max', 25); n++) {
      const q = X.runStretch(seed, n, own, mod === 'moon' || mod === 'turbo' ? mod : ''), B = X.newWorld(X.runCompile(q.def), { ...opt, maxHp: W ? W.maxHp : opt.maxHp }); if (W) X.runCarry(W, B); W = B; W.gate = 0;
      const Q = road(), at = [...ground], head = X.runRows(q.def.main[0][0], 0, 5).split('\n')[0].length * T, x0 = n ? 18.5 * T : W.P.x; let x = head; Q.add(walkWay(n ? x0 : 130, head), 0); for (const k of q.chunks) { const p = chunkWay(X.CHUNKS.find(c => c.k === k), ways, file); at.push([k, x]); Q.add(p, x); x += p.w * T; met[k] = (met[k] || 0) + 1; } at.push(['camp', x]); const camp = x; Q.add(walkWay(0, 40 * T), x);
      const here = px => at.filter(q => q[1] <= px).pop()[0], hn = hits.length, dist = () => m + Math.max(0, W.P.x - x0) / T;
      t += person(W, Q, R, { over: w => w.gate, max: 600, sp: X.runSpeed ? X.runSpeed(n) : Math.min(1.24, 1 + .03 * n), shown(px) { help++; note(here(px), 'shown'); }, hurt(w, src) { const nm = here(w.P.x); if (!hits.length) first.push(Math.round(dist())); hits.push(nm + ':' + src); note(nm, src); },
        on(w) { if (w.boon || w.P.x < camp + 12 * T) return; const b = w.ents.filter(e => e.t === 'boon'), i = w.P.hp < w.maxHp && b.findIndex(e => e.k === 'heal') >= 0 ? b.findIndex(e => e.k === 'heal') : R() < .5 ? 0 : 1; if (R() < .9) X.EN.boon.hit(w, b[i]); else w.boon = 'none'; } });      // nine times out of ten he manages to take a gift
      { const q = byN[n] || (byN[n] = [0, 0, 0]); q[0]++; q[1] += hits.length - hn; if (!W.gate) q[2]++; } m = dist(); own = W.ch; if (!W.gate) break;
    }
    ends.push([n, m, t]); console.log(`run ${seed.padEnd(5)} gates ${String(n).padStart(2)}  ${String(Math.round(m)).padStart(5)} m  ${(t / 60).toFixed(1)} min  helped ${help}  ended by ${W.gate ? 'nothing' : hits[hits.length - 1]}  charms ${Object.keys(own).join(',')}  hits ${hits.length}: ${hits.slice(-6).join(' ')}`);
  }
  ends.sort((a, b) => a[0] - b[0]); const md = i => ends[ends.length >> 1][i]; console.log(`median ${md(0)} gates, ${Math.round(md(1))} m · all ${ends.map(e => e[0]).join(' ')} · first heart lost after ${first.sort((a, b) => a - b).join(' ')} m`); console.log('stretch: runs that saw it × hits on it, runs it ended · ' + byN.map((q, i) => `${i + 1}: ${q[0]} × ${(q[1] / q[0]).toFixed(1)}, ${q[2]}`).join(' · '));
  for (const [k, q] of Object.entries(tot).sort((a, b) => b[1].h / (met[b[0]] || 9) - a[1].h / (met[a[0]] || 9)).slice(0, 24)) console.log(k.padEnd(12), 'd' + ((X.CHUNKS.find(c => c.k === k) || {}).d || '-'), `met ${met[k] || '-'} hits ${q.h}`, JSON.stringify(q.s));
}
