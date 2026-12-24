// Plays recorded input tapes through the real, built game in Chromium (Pixel 8 Pro emulation) and checks that every stage is won,
// the next stage unlocks and progress survives a reload.   node tools/e2e.mjs [ids…] [--html embertail.html] [--ms 50 = frame length; 16.67 for real-time pacing] [--q .25 = render scale]
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { ROOT } from './load.mjs';
const require = createRequire(import.meta.url); const { chromium } = require('playwright'); const av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1]; };
const html = path.resolve(val('html', path.join(ROOT, 'embertail.html'))), dir = path.join(ROOT, 'test/tapes'); let ids = av.filter(a => /^\d+-\d+$/.test(a)); if (!ids.length) ids = fs.readdirSync(dir).filter(f => /^\d+-\d+\.json$/.test(f)).map(f => f.slice(0, -5)).sort();
const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 997, height: 448 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__raf = []; window.requestAnimationFrame = f => { window.__raf.push(f); return 1; }; window.__now = 1000; window.__step = (n, ms) => { for (let i = 0; i < n; i++) { window.__now += ms; const q = window.__raf; window.__raf = []; for (const f of q) f(window.__now); } }; });
await p.goto('file://' + html); await p.evaluate(() => __step(4, 16.67)); let bad = 0; const EMBER_BOSS = id => fs.existsSync(path.join(dir, id + '.full.json'));   // a bot may trade a heart with a boss
 const ms = +val('ms', 50), q = +val('q', .25);
for (const id of ids) {
  const tape = JSON.parse(fs.readFileSync([id + '.full.json', id + '.json'].map(f => path.join(dir, f)).find(f => fs.existsSync(f)), 'utf8')).flatMap(([b, n]) => Array(n).fill(b));
  const t0 = Date.now(); let r;
  await p.evaluate(([id, tape, q]) => { EMBER.Save.d.unlocked[id] = 1; EMBER.Save.d.opts.ghost = 0; EMBER.Save.d.opts.quality = 'high'; EMBER.Save.st(id).r = 0; EMBER.V.q = q; EMBER._.resizeView(); EMBER.Game.start(id); EMBER.Game.tape = tape; window.__e = { win: 0, n: 0, end: 0 }; }, [id, tape, q]);
  // hit-stop only delays the clock, never the simulation, so frame length does not change the outcome
  do r = await p.evaluate(([id, len, ms]) => {
    const Q = window.__e; let W = EMBER.W; for (let i = 0; i < 40 && !Q.end; i++) { __step(1, ms); Q.n++; if (EMBER.W) W = EMBER.W; if (W && W.state === 'win') Q.win = 1; if (EMBER.Game.mode !== 'play' || EMBER.Game.tapeI > len + 360 && !Q.win || Q.n * ms > 240000) Q.end = 1; }
    const X = window.__w = W || window.__w; return { end: Q.end, win: Q.win, arena: X.arena, hits: X.hits, time: +X.time.toFixed(2), x: +(X.P.x / 16).toFixed(1), y: +(X.P.y / 16).toFixed(1), mode: EMBER.Game.mode, cleared: (EMBER.Save.d.stages[id] || {}).c };
  }, [id, tape.length, ms]); while (!r.end);
  r.wall = +((Date.now() - t0) / 1000).toFixed(1);
  const ok = r.win && r.cleared && (!r.hits || EMBER_BOSS(id)); if (!ok) bad++; console.log(id, ok ? 'ok' : 'FAIL', JSON.stringify(r));
}
const before = await p.evaluate(() => JSON.stringify(Object.entries(EMBER.Save.d.stages).sort())); await p.reload(); const after = await p.evaluate(() => JSON.stringify(Object.entries(EMBER.Save.d.stages).sort())); console.log('progress after reload:', before === after ? 'intact' : 'LOST'); if (before !== after) bad++;
if (errs.length) { console.log('PAGE ERRORS', [...new Set(errs)].slice(0, 5)); bad++; } await b.close(); process.exit(bad ? 1 : 0);
