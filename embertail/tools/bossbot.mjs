// Monte-Carlo rollout bot that fights a boss through the real simulation.
//   node tools/bossbot.mjs bossGeodon [--secs 100] [--runs 1] [--pow plasma] [--theme cave] [--k 26]   (or a stage id: 2-4)
// Reports win time, damage taken and the time of each phase. Tape via --json f.json. --from test/tapes/2-4.json fights straight after that run-up, so the tape covers the whole stage. Runs on one core; use --seed n to run copies in parallel.
import { loadSim } from './load.mjs'; import fs from 'fs';
const S = loadSim(), { IN, DT, T, EN } = S, av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1]; };
let id = av[0]; const pack = t => { const o = []; for (const b of t) { if (o.length && o[o.length - 1][0] === b) o[o.length - 1][1]++; else o.push([b, 1]); } return o; };
if (/^(boss|cap)/.test(id)) { const A = S.ARENAS[id], rows = A[0].trim().split('\n'); S.STAGES['99-2'] = { id: '99-2', world: 99, num: 2, name: id, theme: val('theme', 'vale'), boss: id, main: [rows.map((r, i) => i < rows.length - 3 ? '.'.repeat(99) + (i === rows.length - 4 ? '#.@....' : '#......') : '#'.repeat(106)).join('\n'), A] }; id = '99-2'; }
export function fight(W, { secs = 100, K = 26, seed = 1, H = 11 } = {}) {
  let sd = seed * 7717 + 5; const R = () => (sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; const tape = [], log = []; const { L, R: Rt, J, A, D, U, F } = IN;
  const seg = () => { const d = R(); let b = d < .4 ? Rt : d < .8 ? L : 0; if (R() < .45) b |= J; if (R() < .3) b |= A; if (R() < .12) b |= D; if (R() < .15) b |= U; if (R() < .3) b |= F; return [b, 6 + Math.floor(R() * 30)]; };
  const boss = w => w.ents.find(e => EN[e.t].kind === 'boss'); const evalW = (w, W) => { if (w.state === 'win') return 1e6; if (w.P.st === 'dead') return -1e6; const b = boss(w), b0 = boss(W); let v = -(w.hits - W.hits) * 900; if (!b || b.dying) v += 3000 - Math.abs(w.P.x - (b ? b.x : w.P.x)); else { v += ((b0.hp === undefined ? EN[b.t].hp : b0.hp) - (b.hp === undefined ? EN[b.t].hp : b.hp)) * 1500; const dx = Math.abs(w.P.x + 5 - b.x - b.w / 2), dy = b.y - w.P.y; v -= Math.abs(dx - 60) * .35; v -= Math.max(0, -dy) * .1; } const c = w.ents.find(e => e.t === 'core'); if (c) v += 4000 - Math.hypot(w.P.x - c.x, w.P.y - c.y) * 5; return v; };
  let bestPlan = null; const q0 = W.quiet; const t0 = W.t; let hp = null; let hits = 0;
  while (W.t - t0 < secs && W.state === 'play' && W.P.st !== 'dead') {
    let bs = -Infinity, bp = null; const base = W;
    for (let k = 0; k < K; k++) { const w = S.cloneW(base); w.quiet = 1; const plan = k === 0 && bestPlan ? bestPlan : k < 5 && bestPlan ? bestPlan.slice(0, 1 + (k & 1)) : []; let n = 0; const pl = []; for (let i = 0; n < 165; i++) { const s = plan[i] || seg(); pl.push(s); for (let j = 0; j < s[1] && n < 165; j++, n++) { S.stepWorld(w, s[0]); if (w.state === 'win' || w.P.st === 'dead') { n = 999; break; } } } const v = evalW(w, base) - (w.state === 'win' ? 0 : 0); if (v > bs) { bs = v; bp = pl; } }
    let n = H; const rest = bp.map(s => s.slice()); while (n > 0 && rest.length) { const s = rest[0]; tape.push(s[0]); S.stepWorld(W, s[0]); W.ev.length = 0; n--; if (--s[1] <= 0) rest.shift(); if (W.state !== 'play') break; }
    bestPlan = rest; const b = boss(W); if (b && b.hp !== hp) { hp = b.hp; log.push([+(W.t - t0).toFixed(1), hp, 'ph' + (b.ph || 1)]); }
  }
  return { win: W.state === 'win', secs: +(W.t - t0).toFixed(1), hits: W.hits, dead: W.P.st === 'dead', log, tape };
}
if (process.argv[1].endsWith('bossbot.mjs')) for (let r = 0; r < +val('runs', 1); r++) {
  const W = S.newWorld(id, { maxHp: 3 }); W.quiet = 1; const pre = [];
  if (val('from')) { for (const b of JSON.parse(fs.readFileSync(val('from'), 'utf8')).flatMap(([b, n]) => Array(n).fill(b))) { if (W.arena === 1) break; pre.push(b); S.stepWorld(W, b); } if (W.arena !== 1) throw new Error('that tape does not reach the arena'); if (val('pow')) S.givePower(W, val('pow')); }   // whole stage in one tape
  else { if (val('pow')) S.givePower(W, val('pow')); if (id !== '99-2') { const A = W.L.arena; W.P.x = A.x0 + 40; W.P.y = A.y1 - 3 * T - 40; W.cp.x = W.P.x; W.cp.y = W.P.y; } for (let i = 0; i < 400 && W.arena === 0; i++) { pre.push(IN.R); S.stepWorld(W, IN.R); } }
  const t = Date.now(), f = fight(W, { secs: +val('secs', 100), K: +val('k', 26), seed: +val('seed', 1) + r }); if (val('json')) fs.writeFileSync(val('json'), JSON.stringify(pack([...pre, ...f.tape]))); delete f.tape; console.log(JSON.stringify({ boss: av[0], ...f, wall: ((Date.now() - t) / 1000).toFixed(0) + 's' }));
}
