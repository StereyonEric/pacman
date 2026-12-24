// Plays recorded input tapes through the real, built game in Chromium and checks that every stage is won, its successors unlock and progress survives a reload.
//   node tools/e2e.mjs [ids…] [--html embertail.html] [--size phone|laptop|1920x1080] [--jobs 3] [--ms 50 = frame length; 16.67 for real-time pacing] [--q .25 = render scale]
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { ROOT } from './load.mjs';
const require = createRequire(import.meta.url); const { chromium } = require('playwright'); const av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1]; };
const html = path.resolve(val('html', path.join(ROOT, 'embertail.html'))), dir = path.join(ROOT, 'test/tapes'), ord = id => { const [w, n] = id.split('-'); return w * 100 + +n; }; let ids = av.filter(a => /^\d+-\d+$/.test(a)); if (!ids.length) ids = fs.readdirSync(dir).filter(f => /^\d+-\d+\.json$/.test(f)).map(f => f.slice(0, -5)); ids.sort((a, b) => ord(a) - ord(b));
const size = val('size', 'phone'), [vw, vh] = { phone: '997x448', laptop: '1440x789' }[size]?.split('x').map(Number) || size.split('x').map(Number), touch = size === 'phone', ms = +val('ms', 50), q = +val('q', .25), jobs = Math.min(+val('jobs', 1), ids.length);
const boss = id => fs.existsSync(path.join(dir, id + '.full.json'));      // a bot may trade a heart with a boss
const b = await chromium.launch(), queue = [...ids], failed = []; let won = 0;
await Promise.all(Array.from({ length: jobs }, async () => {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => { window.__raf = []; window.requestAnimationFrame = f => { window.__raf.push(f); return 1; }; window.__now = 1000; window.__step = (n, ms) => { for (let i = 0; i < n; i++) { window.__now += ms; const q = window.__raf; window.__raf = []; for (const f of q) f(window.__now); } }; });
  await p.goto('file://' + html); await p.evaluate(() => __step(4, 16.67));
  for (let id; id = queue.shift();) {
    const f = [id + '.full.json', id + '.json'].map(f => path.join(dir, f)).find(f => fs.existsSync(f)); if (!f) { failed.push(id); console.log(id, 'FAIL no tape'); continue; }
    const tape = JSON.parse(fs.readFileSync(f, 'utf8')).flatMap(([b, n]) => Array(n).fill(b)), t0 = Date.now(); let r; const e0 = errs.length;
    await p.evaluate(([id, tape, q]) => { EMBER.Save.d.unlocked[id] = 1; for (const n of EMBER.nextOf(id)) delete EMBER.Save.d.unlocked[n]; EMBER.Save.d.opts.ghost = 0; EMBER.Save.d.opts.quality = 'high'; Object.assign(EMBER.Save.st(id), { r: 0, c: 0 }); EMBER.V.q = q; EMBER._.resizeView(); EMBER.Game.start(id); EMBER.Game.tape = tape; window.__e = { win: 0, n: 0, end: 0 }; }, [id, tape, q]);
    // hit-stop only delays the clock, never the simulation, so frame length does not change the outcome
    do r = await p.evaluate(([id, len, ms]) => {
      const Q = window.__e; let W = EMBER.W; for (let i = 0; i < 40 && !Q.end; i++) { __step(1, ms); Q.n++; if (EMBER.W) W = EMBER.W; if (W && W.state === 'win') Q.win = 1; if (EMBER.Game.mode !== 'play' || EMBER.Game.tapeI > len + 360 && !Q.win || Q.n * ms > 400000) Q.end = 1; }
      const X = window.__w = W || window.__w; return { end: Q.end, win: Q.win, arena: X.arena, hits: X.hits, time: +X.time.toFixed(2), x: +(X.P.x / 16).toFixed(1), y: +(X.P.y / 16).toFixed(1), mode: EMBER.Game.mode, cleared: (EMBER.Save.d.stages[id] || {}).c, shut: EMBER.nextOf(id).filter(n => EMBER.STAGES[n] && !EMBER.Save.d.unlocked[n]) };
    }, [id, tape.length, ms]); while (!r.end);
    r.wall = +((Date.now() - t0) / 1000).toFixed(1); const ok = r.win && r.cleared && !r.shut.length && (!r.hits || boss(id)) && errs.length === e0; if (ok) won++; else failed.push(id); console.log(id, ok ? 'ok' : 'FAIL', JSON.stringify(r), errs.length > e0 ? [...new Set(errs.slice(e0))].slice(0, 3).join(' | ') : '');
  }
  const S = () => p.evaluate(() => JSON.stringify([Object.entries(EMBER.Save.d.stages).sort(), Object.keys(EMBER.Save.d.unlocked).sort(), EMBER.Save.d.coins])), before = await S(); await p.reload(); if (before !== await S()) { failed.push('reload'); console.log('progress after reload: LOST'); } else console.log('progress after reload: intact');
  if (errs.length && !failed.length) failed.push('page errors'); if (errs.length) console.log('PAGE ERRORS', [...new Set(errs)].slice(0, 5));
}));
await b.close(); console.log(`${size} ${vw}x${vh}: ${won}/${ids.length} won${failed.length ? ', FAILED ' + failed.join(' ') : ', nothing failed'}`); process.exit(failed.length ? 1 : 0);
