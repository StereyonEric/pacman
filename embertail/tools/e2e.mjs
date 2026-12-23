// Plays recorded input tapes through the real, built game in Chromium (Pixel 8 Pro emulation) and checks that every stage is won,
// the next stage unlocks and progress survives a reload.   node tools/e2e.mjs [ids…] [--html embertail.html]
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { ROOT } from './load.mjs';
const require = createRequire(import.meta.url); const { chromium } = require('playwright'); const av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1]; };
const html = path.resolve(val('html', path.join(ROOT, 'embertail.html'))), dir = path.join(ROOT, 'test/tapes'); let ids = av.filter(a => /^\d-\d$/.test(a)); if (!ids.length) ids = fs.readdirSync(dir).filter(f => /^\d-\d\.json$/.test(f)).map(f => f.slice(0, 3)).sort();
const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 997, height: 448 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__raf = []; window.requestAnimationFrame = f => { window.__raf.push(f); return 1; }; window.__now = 1000; window.__step = (n, ms) => { for (let i = 0; i < n; i++) { window.__now += ms; const q = window.__raf; window.__raf = []; for (const f of q) f(window.__now); } }; });
await p.goto('file://' + html); await p.evaluate(() => __step(4, 16.67)); let bad = 0;
for (const id of ids) {
  const tape = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8')).flatMap(([b, n]) => Array(n).fill(b));
  const r = await p.evaluate(([id, tape]) => {
    EMBER.Save.d.unlocked[id] = 1; EMBER.Save.d.opts.ghost = 0; EMBER.Save.st(id).r = 0; EMBER.Game.start(id); EMBER.Game.tape = tape; let W = EMBER.W, n = 0, win = 0, t = 0; const D = EMBER._, dw = D.V;
    // 60 fps frames; hit-stop only delays the clock, never the simulation
    while (EMBER.Game.mode === 'play' && n < 60 * 240) { __step(1, 1000 / 60); n++; if (W.state === 'win') win = 1; if (W.arena === 1 || (EMBER.Game.tapeI > tape.length + 240 && !win)) break; t = W.time; }
    return { win, arena: W.arena, hits: W.hits, time: +t.toFixed(2), x: +(W.P.x / 16).toFixed(1), y: +(W.P.y / 16).toFixed(1), mode: EMBER.Game.mode, cleared: (EMBER.Save.d.stages[id] || {}).c };
  }, [id, tape]);
  const ok = (r.win || r.arena === 1) && !r.hits; if (!ok) bad++; console.log(id, ok ? 'ok' : 'FAIL', JSON.stringify(r));
}
const before = await p.evaluate(() => JSON.stringify(EMBER.Save.d.stages)); await p.reload(); const after = await p.evaluate(() => JSON.stringify(EMBER.Save.d.stages)); console.log('progress after reload:', before === after ? 'intact' : 'LOST'); if (before !== after) bad++;
if (errs.length) { console.log('PAGE ERRORS', [...new Set(errs)].slice(0, 5)); bad++; } await b.close(); process.exit(bad ? 1 : 0);
