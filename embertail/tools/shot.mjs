// Screenshots of the real game in emulated Pixel 8 Pro landscape Chromium.
//   node tools/shot.mjs out.png [--stage 1-1] [--at x,y (tiles)] [--t secs] [--keys "R:1,R+J:.4,R:.5"] [--tape f.json] [--pow plasma]
//        [--eval "js expression run before the shot"] [--dpr 1.5] [--w 997 --h 448] [--fever] [--god] [--build] [--html path] [--as dune = show that stage in another land's art] [--sink = test/sink.js stage] [--arena bossX --theme cave = boss room only] [--seq n,dt]
// Prints console errors. --seq 4,.15 writes out-0.png… for animation checks.
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs'; import { execSync } from 'child_process'; import { ROOT } from './load.mjs';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1]; }, flag = n => av.includes('--' + n);
const out = av[0]; let html = val('html'); if (!html) { html = `/tmp/embertail_${process.pid}.html`; execSync(`node ${path.join(ROOT, 'build.mjs')} ${html}`, { stdio: ['ignore', 'ignore', 'inherit'] }); }
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: +val('w', 997), height: +val('h', 448) }, deviceScaleFactor: +val('dpr', 1.5), hasTouch: true, isMobile: true });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.stack || e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.addInitScript(() => { window.__raf = []; window.requestAnimationFrame = f => { window.__raf.push(f); return window.__raf.length; }; window.__now = 1000; window.__step = (n, ms = 1000 / 60) => { for (let i = 0; i < n; i++) { window.__now += ms; const q = window.__raf; window.__raf = []; for (const f of q) f(window.__now); } }; });
await p.goto('file://' + html); await p.waitForTimeout(150);
// long stretches run in big frames at a tiny resolution (the simulation is the same), then the last .4 s in full quality: --slow draws everything
const step = async n => { n = Math.max(0, Math.round(n)); const far = flag('slow') || n < 90 ? 0 : Math.floor((n - 24) / 3); if (far) { await p.evaluate(() => { window.__q = EMBER.V.q; EMBER.V.q = .2; EMBER._.resizeView(); }); for (let i = 0; i < far; i += 40) await p.evaluate(k => __step(k, 50), Math.min(40, far - i)); await p.evaluate(() => { EMBER.V.q = window.__q; EMBER._.resizeView(); }); } await p.evaluate(n => __step(n), n - far * 3); };
await step(3); let st = val('stage');
if (flag('sink')) { st = '99-1'; await p.evaluate(src => { new Function('stage', src)((id, d) => { d.id = id; d.world = 99; d.num = 1; EMBER.STAGES[id] = d; }); }, fs.readFileSync(path.join(ROOT, 'test/sink.js'), 'utf8')); }
if (val('arena')) { st = '99-2'; await p.evaluate(([b, th]) => { EMBER.STAGES['99-2'] = { id: '99-2', world: 99, num: 2, name: b, theme: th, boss: b, main: [EMBER._.ARENAS[b][0].trim().split('\n').map((r, i, a) => i < a.length - 3 ? '.'.repeat(99) + (i === a.length - 4 ? '#.@....' : '#......') : '#'.repeat(106)).join('\n'), EMBER._.ARENAS[b]] }; }, [val('arena'), val('theme', 'vale')]); }
if (st) { await p.evaluate(([st, at, pow, as]) => { if (as) { const D = EMBER.STAGES[st]; D.theme = as; for (const k in D.rooms || {}) if (D.rooms[k].theme) D.rooms[k].theme = as; } EMBER.Game.start(st); const W = EMBER.W; if (at) { const [x, y] = at.split(',').map(Number); W.P.x = x * 16; W.P.y = y * 16; W.cp.x = W.P.x; W.cp.y = W.P.y; } if (pow) EMBER.givePower(W, pow); }, [st, val('at'), val('pow'), val('as')]); }
if (flag('god')) await p.evaluate(() => { EMBER.W.P.inv = 1e9; }); if (flag('fever')) await p.evaluate(() => { EMBER.W.fever = 8; });
if (val('tape')) { const tp = JSON.parse(fs.readFileSync(val('tape'), 'utf8')).flatMap(([b, n]) => Array(n).fill(b)); await p.evaluate(t => { EMBER.Game.tape = t; }, tp); }
if (val('keys')) for (const s of val('keys').split(',')) { const [k, d] = s.split(':'); await p.evaluate(k => { let b = 0; for (const c of k.split('+')) b |= EMBER.IN[c] || 0; EMBER.Input.down = b; EMBER.Input.latch = b; }, k); await step(+d * 60); }
if (val('t')) await step(+val('t') * 60); if (val('eval')) { const r = await p.evaluate(val('eval')); if (r !== undefined) console.log(JSON.stringify(r)); await step(+val('after', 0) * 60 + 1); }
if (val('seq')) { const [n, d] = val('seq').split(',').map(Number); for (let i = 0; i < n; i++) { await p.screenshot({ path: out.replace(/\.png$/, `-${i}.png`) }); await step(d * 60); } } else await p.screenshot({ path: out });
if (st) console.log(await p.evaluate(() => { const W = EMBER.W; return W ? `P ${(W.P.x / 16).toFixed(1)},${(W.P.y / 16).toFixed(1)} st=${W.P.st} hp=${W.P.hp} state=${W.state} t=${W.time.toFixed(2)}` : 'no world'; }));
if (errs.length) { console.log('ERRORS:\n' + [...new Set(errs)].slice(0, 6).join('\n')); process.exitCode = 1; } await b.close(); if (!val('html')) fs.unlinkSync(html);
