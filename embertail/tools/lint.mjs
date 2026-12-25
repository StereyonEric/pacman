// Static checks for blueprints: node tools/lint.mjs [1-1 …|all]
import { loadSim } from './load.mjs'; const S = loadSim(), { T, TF, F_SOL } = S; let av = process.argv.slice(2).filter(a => /^\d+-\d+$/.test(a)); if (!av.length) av = S.STAGE_IDS; let bad = 0;
for (const id of av) {
  const er = [], wn = []; if (!S.STAGES[id]) { console.log(id, 'MISSING'); bad++; continue; }
  let L; try { L = S.compileStage(id); } catch (e) { console.log(id, 'COMPILE', e.message); bad++; continue; }
  const D = L.def, E = L.ents, main = L.areas[0], cols = main.x1 / T, warps = E.filter(e => e.t === 'pipe' || e.t === 'door'), n = t => E.filter(e => e.t === t).length;
  if (n('relic') !== 3) er.push(`${n('relic')} relics (need 3)`);
  if (!D.boss && !E.some(e => e.t === 'goal' && !e.secret)) er.push('no goal'); if (D.boss && !L.arena) er.push('boss stage without arena');
  if (D.secretTo && !E.some(e => e.t === 'goal' && e.secret) && !warps.some(e => e.warp)) er.push('secretTo but no secret goal S');
  if (E.some(e => e.t === 'goal' && e.secret) && !D.secretTo) er.push('secret goal without secretTo');
  const names = new Set(warps.map(e => e.name).filter(Boolean)); for (const e of warps) if (e.to && !names.has(e.to)) er.push(`${e.t} at col ${e.x / T | 0} → unknown "${e.to}"`);
  if (new Set(warps.map(e => e.name).filter(Boolean)).size !== warps.filter(e => e.name).length) er.push('duplicate pipe/door names');
  if (!D.boss && n('check') < 1) er.push('no checkpoint'); if (cols > 90 && n('check') < 2 && !D.boss) wn.push('only one checkpoint for ' + cols + ' cols');
  for (const e of E) {
    const c = Math.floor((e.x + e.w / 2) / T), r = Math.floor((e.y + e.h / 2) / T), t = r >= 0 ? L.tiles[r * L.w + c] : 0, inSolid = TF[t] & F_SOL && !['chain', 'cannon', 'laser', 'pipe', 'snap', 'gear', 'plat', 'bars', 'bookworm'].includes(e.t);
    if (inSolid) er.push(`${e.t} inside solid at ${c},${r}`);
    if (['check', 'goal', 'door', 'bud', 'spring', 'sign', 'burr', 'roller', 'ram', 'spitter', 'grub', 'boost', 'brazier'].includes(e.t) && !e.free && !L.flow[r * L.w + c]) { const q = Math.floor((e.y + e.h + 2) / T), b = q < L.h ? L.tiles[q * L.w + c] : 0; if (!(TF[b] & (F_SOL | 2 | 4 | 32)) && !E.some(o => S.EN[o.t].kind === 'plat' && Math.abs(o.y - e.y - e.h) < 6 && o.x < e.x + e.w && o.x + o.w > e.x)) (e.t === 'grub' || e.t === 'spring' ? wn : er).push(`${e.t} floating at ${c},${r}`); }
  }
  if (!D.name || !D.theme) er.push('name/theme missing'); if (S.STAGE_IDS.indexOf(id) >= 32) { const rs = Object.entries(D.rooms || {}); if (rs.length < (D.boss ? 1 : 2)) er.push(`${rs.length} sublevels (need ${D.boss ? 1 : 2})`); for (const [k, r] of rs) { if (!r.name) er.push(`room ${k} has no name`); if (!warps.some(e => e.x >= L.areas.find(a => a.name === k).x0 && e.x < L.areas.find(a => a.name === k).x1) && !E.some(e => e.t === 'portal' && e.x >= L.areas.find(a => a.name === k).x0 && e.x < L.areas.find(a => a.name === k).x1)) er.push(`room ${k} has no pipe, door or portal`); } }
  for (const e of E.filter(e => e.t === 'portal')) if (!e.name || !e.to || !E.some(o => o.t === 'portal' && o.name === e.to)) er.push(`portal ${e.name} → unknown ${e.to}`);
  if (D.phase === 'seal' && !n('seal')) er.push("phase 'seal' without a seal"); for (const g in L.bars || {}) if (!L.br[g]) er.push(`bars of group ${g} without a brazier`); { let locks = 0; const seen = new Set(); L.tiles.forEach((t, i) => { if (t !== S.LOCK || seen.has(i)) return; locks++; const q = [i]; while (q.length) { const j = q.pop(); if (seen.has(j) || L.tiles[j] !== S.LOCK) continue; seen.add(j); q.push(j - 1, j + 1, j - L.w, j + L.w); } }); if (locks > L.keys) er.push(`${locks} locks but only ${L.keys} keys`); if (locks < L.keys) wn.push(`${L.keys} keys for ${locks} locks`); } if (!E.some(e => e.k === 'berry' || 0) && !Object.values(L.boxes).some(b => b === 'auto' || b === 'berry')) wn.push('no healing (M/H/+)');
  const coins = L.coins.reduce((a, b) => a + (b ? 1 : 0), 0); console.log(id, er.length ? 'FAIL' : 'ok', `${cols}×${(main.y1 - main.y0) / T}`, `coins ${coins}`, `foes ${E.filter(e => S.EN[e.t].kind === 'foe').length}`, `cp ${n('check')}`, er.length ? '\n   ERR ' + er.join('\n   ERR ') : '', wn.length ? '\n   warn ' + wn.join('\n   warn ') : ''); if (er.length) bad++;
}
process.exit(bad ? 1 : 0);
