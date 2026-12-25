// The whole proof, spread over the cores. Every job is its own process with its own time limit.
//   node tools/prove.mjs [ids…] [--jobs 4] [--only solve,jump,slow,fuzz,softlock,boss,walk] [--secs 40]
// solve = finish + 3 relics there and back + secret exit, no damage · jump = still possible with 6% less jump · slow = inputs change only every 150 ms · softlock = no traps · boss = bot wins
import { spawn } from 'child_process'; import fs from 'fs'; import path from 'path'; import { ROOT, loadSim } from './load.mjs';
const S = loadSim(), av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1]; }, only = val('only', 'solve,jump,slow,fuzz,softlock,boss').split(','), secs = val('secs', '40'); let ids = av.filter(a => /^\d+-\d+$/.test(a)); if (!ids.length) ids = S.STAGE_IDS.filter(i => S.STAGES[i]);
const dir = path.join(ROOT, 'test/tapes'); fs.mkdirSync(dir, { recursive: true }); const bd = path.join(ROOT, 'test/boss'), bad = []; fs.mkdirSync(bd, { recursive: true });       // seconds the boss bot needed, one small file per stage
const SCALE = (() => { const i = process.argv.indexOf('--secs'); return i < 0 ? 1 : process.argv[i + 1] / 40; })();       // a bigger budget also means more patience
const run = (kind, id, args) => new Promise(r => { const t0 = Date.now(), p = spawn('node', [path.join(ROOT, 'tools', args[0]), ...args.slice(1)]); let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d); const k = setTimeout(() => { o += '\nTIME LIMIT'; p.kill(); }, 900000 * Math.max(1, SCALE)); p.on('close', c => { clearTimeout(k); r({ kind, id, c, o: o.trim(), s: ((Date.now() - t0) / 1000).toFixed(0) }); }); });
const judge = R => {
  let ok = R.c === 0, note = R.o.split('\n').slice(0, 5).join(' | ').slice(0, 400);
  if (R.kind === 'solve' || ['jump', 'walk', 'slow'].includes(R.kind)) { try { const j = JSON.parse(R.o.split('\n').pop()); ok = !!j.ok && (R.kind !== 'solve' || j.relics.length === 3 && j.relics.every(x => x.ok && x.back) && (!j.secret || j.secret.ok)); if (ok) note = `${j.time}s` + (j.relics ? ' relics 3/3' : '') + (j.secret ? ` secret ${j.secret.time}s` : ''); } catch (e) { ok = false; } }
  if (R.kind === 'boss') try { const j = JSON.parse(R.o.split('\n').pop()); ok = j.win; if (ok) { fs.writeFileSync(path.join(bd, R.id + '.json'), j.secs + '\n'); note = `${j.secs}s hits ${j.hits}`; } } catch (e) { ok = false; }
  console.log(ok ? 'ok  ' : 'FAIL', R.kind.padEnd(8), R.id, note, `[${R.s}s]`); if (!ok) bad.push(R.kind + ' ' + R.id);
};
const A = [], B = [];
for (const id of ids) {
  if (only.includes('solve')) A.push(['solve', id, ['solve.mjs', id, '--relics', '--secs', secs, '--json', path.join(dir, id + '.json')]]);
  if (only.includes('jump')) A.push(['jump', id, ['solve.mjs', id, '--jump', '.94', '--secs', secs]]);
  if (only.includes('slow')) A.push(['slow', id, ['solve.mjs', id, '--step', '18', '--secs', secs]]);
  if (only.includes('walk')) A.push(['walk', id, ['solve.mjs', id, '--walk', '--secs', secs]]);
  if (only.includes('fuzz')) B.push(['fuzz', id, ['fuzz.mjs', id, '--runs', '12', '--secs', '30']]);
  if (only.includes('boss') && S.STAGES[id].boss) B.push(['boss', id, ['bossbot.mjs', id, '--secs', '140', '--k', '16', '--from', path.join(dir, id + '.json'), '--json', path.join(dir, id + '.full.json')]]);
  if (only.includes('softlock')) for (let k = 0; k < 2; k++) B.push(['softlock', id, ['softlock.mjs', id, '--part', k + '/2', '--wall', String(300 * Math.max(1, SCALE))]]);
}
for (const q of [A, B]) await Promise.all(Array.from({ length: +val('jobs', 4) }, async () => { while (q.length) judge(await run(...q.shift())); }));
console.log(bad.length ? `${bad.length} FAILED: ${bad.join(', ')}` : 'ALL PROVEN'); process.exit(bad.length ? 1 : 0);
