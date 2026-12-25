// How hard is a boss for a person? A player who sees everything late and cannot know the boss's next random choice:
//   node tools/human.mjs [bossX:theme …|all] [--late .28] [--k 6] [--slop .22] [--seeds 3] [--secs 180]
// The player knows where Cinder is now, but sees everything else as it was --late seconds ago.
// The hero cannot die here (hearts are refilled): the result is hits taken and seconds until the win. Compare with the eight guardians of the first campaign, which people have beaten.
import { loadSim } from './load.mjs';
const S = loadSim(), { IN, DT, T, EN } = S, av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : +av[i + 1]; };
const TH = { bossBramble: 'vale', bossGeodon: 'cave', bossRoc: 'sky', bossSlag: 'forge', bossLumen: 'reef', bossChron: 'clock', bossHoar: 'frost', bossKing: 'void', bossBramble2: 'root', bossGeodon2: 'geode', bossRoc2: 'storm', bossSlag2: 'magma', bossLumen2: 'trench', bossChron2: 'cellar', bossHoar2: 'glacier', bossKing2: 'nul', capKhepra: 'dune', bossSekhara: 'dune', capGulp: 'bog', bossMire: 'bog', capOhm: 'volt', bossOracle: 'volt', capPip: 'fair', bossMirth: 'fair', capRedact: 'ink', bossUnwritten: 'ink', capSyzygy: 'astral', bossUmbra: 'astral', capReflect: 'mirror', bossVitrea: 'mirror', capRegent: 'sun', bossCinderless: 'sun' };
let ids = av.filter(a => /^(boss|cap)/.test(a)).map(a => a.split(':')[0]); if (!ids.length) ids = Object.keys(TH).filter(b => EN[b] && S.ARENAS[b]);
const late = Math.round(val('late', .28) / DT), K = val('k', 6), H = 14, LOOK = 95;
for (const id of ids) {
  const A = S.ARENAS[id], rows = A[0].trim().split('\n'), out = []; S.STAGES['99-2'] = { id: '99-2', world: 99, num: 2, name: id, theme: TH[id] || 'vale', boss: id, main: [rows.map((r, i) => i < rows.length - 3 ? '.'.repeat(99) + (i === rows.length - 4 ? '#.@....' : '#......') : '#'.repeat(106)).join('\n'), A] };
  for (let sd0 = 1; sd0 <= val('seeds', 3); sd0++) {
    let sd = sd0 * 7717 + 5; const R = () => (sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, W = S.newWorld('99-2', { maxHp: 3 }); W.quiet = 1; for (let i = 0; i < 400 && !W.arena; i++) S.stepWorld(W, IN.R);
    const seg = () => { const d = R(); let b = d < .4 ? IN.R : d < .8 ? IN.L : 0; if (R() < .45) b |= IN.J; if (R() < .25) b |= IN.A; if (R() < .12) b |= IN.D; if (R() < .15) b |= IN.U; return [b, 12 + Math.floor(R() * 26)]; }, boss = w => w.ents.find(e => EN[e.t].kind === 'boss'), hpOf = b => b.hp === undefined ? EN[b.t].hp : b.hp;
    const seen = []; let plan = [], hits = 0, falls = 0, last = 0, src = {}; const t0 = W.t; let was = 'play', best = 99, bestT = 0;
    while (W.state === 'play' && W.t - t0 < val('secs', 180)) {
      seen.push(S.cloneW(W)); if (seen.length > late / H + 1) seen.shift(); const old = seen[0]; let bs = -1e9, bp = null;
      for (let k = 0; k < K; k++) {
        const w = S.cloneW(old); w.quiet = 1; w.seed = (w.seed || 1) + 977 * (k + 1) + (sd & 1023); w.P = structuredClone(W.P); w.ev = []; if (w.P.st !== 'play') { bp = bp || [[0, 20]]; }
        const h0 = w.hits, b0 = boss(w), hp0 = b0 ? hpOf(b0) : 0, pl = k === 0 && plan.length ? plan.map(q => q.slice()) : []; let n = 0; const q = []; for (let i = 0; n < LOOK; i++) { const s = pl[i] || seg(); q.push([s[0], s[1]]); for (let j = 0; j < s[1] && n < LOOK; j++, n++) { S.stepWorld(w, s[0]); if (w.state === 'win') n = 999; } }
        const b = boss(w); let v = w.state === 'win' ? 1e6 : -(w.hits - h0) * 900 - (w.P.st === 'dead' || w.P.st === 'bubble' ? 900 : 0); v += Object.values(w.brn || {}).reduce((a, n) => a + n, 0) * 500;                       // a player knows that lamps want to be lit
        if (b) { v += (hp0 - hpOf(b)) * 1500; const dx = Math.abs(w.P.x + 5 - b.x - b.w / 2); let ld = 1e9; for (const o of w.ents) if ((o.t === 'brazier' || o.t === 'regbowl' || o.t === 'cinlamp') && !o.st && !o.dead) ld = Math.min(ld, Math.hypot(o.x + 8 - w.P.x - 5, o.y + 9 - w.P.y - 8)); v -= ld < 1e9 ? ld * 1.2 : Math.abs(dx - 40) * .25; } else if (w.state !== 'win') { const c = w.ents.find(e => e.t === 'core'); if (c) v += 1500 - Math.abs(w.P.x - c.x); } v += R() * 30; if (v > bs) { bs = v; bp = q; }
      }
      if (R() < val('slop', .22)) bp = [seg(), seg()];                       // a thumb that slips
      plan = bp.map(s => s.slice()); for (let n = 0; n < H && plan.length; n++) { const s = plan[0]; W.ev.length = 0; const h = W.hits; W.quiet = 0; S.stepWorld(W, s[0]); W.quiet = 1; if (W.hits > h) { hits++; const e = W.ev.find(e => e.t === 'hurt'); const k = e && e.src || '?'; src[k] = (src[k] || 0) + 1; } if (W.P.st === 'bubble' && was !== 'bubble') falls++; was = W.P.st; W.P.hp = 3; if (W.P.st === 'dead') W.P.st = 'play'; if (--s[1] <= 0) plan.shift(); if (W.state !== 'play') break; }
      const b = boss(W); if (b && hpOf(b) < best) { best = hpOf(b); bestT = W.t - t0; }
    }
    out.push({ win: W.state === 'win', s: Math.round(W.t - t0), hits, falls, left: W.state === 'win' ? 0 : +best.toFixed(1), at: Math.round(bestT), src });
  }
  const w = out.filter(o => o.win), m = k => (out.reduce((a, o) => a + o[k], 0) / out.length), all = {}; for (const o of out) for (const k in o.src) all[k] = (all[k] || 0) + o.src[k];
  console.log(id.padEnd(14), `won ${w.length}/${out.length}`, `hits ${m('hits').toFixed(1)}`, `falls ${m('falls').toFixed(1)}`, `${m('s').toFixed(0)}s`, `${(m('hits') / m('s') * 60).toFixed(1)} hits/min`, w.length < out.length ? `left hp ${out.filter(o => !o.win).map(o => o.left + '@' + o.at + 's').join(' ')}` : '', JSON.stringify(all));
}
