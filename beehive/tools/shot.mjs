#!/usr/bin/env node
/* Headless test driver: load the page, run scripted steps, take screenshots,
 * report console/page errors, module errors, stats, perf and per-module timings.
 *
 * Usage:
 *   node tools/shot.mjs [options] [--step <step>]...
 * Options:
 *   --page dev.html|index.html   page to load (default dev.html)
 *   --real a,b                   dev.html: real modules only for these (stubs for the rest)
 *   --stub a,b                   dev.html: stubs for these modules
 *   --seed N                     garden seed
 *   --w 1440 --h 900 --dpr 1     viewport
 *   --out file.png               screenshot path when no --step is given
 *   --quality high|medium|low|auto  render quality (default high: the governor never
 *                                interferes with tests; 'auto' lets it run)
 *   --intro                      play the opening shot (whole garden, then the glide to the
 *                                apiary); by default tests start at the apiary (?intro=0)
 *   --strict                     exit 1 on console errors, page errors or module errors
 *   --quiet                      only print the JSON summary
 * Steps (executed in order):
 *   wait:<ms>                    let the page run in real time
 *   js:<code>                    evaluate code in the page (BH is global; a returned promise is
 *                                awaited); result printed
 *   shot:<path.png>              screenshot
 *   hour:<h>                     jump clock to hour h        (BH.debug.setHour)
 *   advance:<h>                  simulate until hour h       (BH.debug.advanceToHour)
 *   ff:<simSeconds>              simulate N sim seconds      (BH.debug.fastForward)
 *   speed:<s>                    set sim speed
 *   focus:<x>,<y>,<zoom>         camera to world point
 *   hive:<zoom>                  camera to the hive
 *   reset                        default camera (the apiary 'home' framing, instantly)
 *   view:home|overview|toggle    camera framing (home/overview instantly; toggle glides)
 *   click:<sx>,<sy>              click at screen point
 *   key:<Key>                    press a key (Playwright names: 0, ArrowRight, Shift+Equal…)
 *   viewport:<w>,<h>             resize the window
 *   perf:<ms>                    sample fps/frame times over ms, print them
 * Examples:
 *   node tools/shot.mjs --real bees --step hour:9 --step wait:3000 --step shot:/tmp/a.png
 *   node tools/shot.mjs --page index.html --step advance:12 --step hive:3 --step wait:800 --step shot:/tmp/hive.png
 */
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Playwright is installed globally (resolved via NODE_PATH, which ESM imports ignore).
const { chromium } = createRequire(import.meta.url)('playwright');
const argv = process.argv.slice(2);
const opts = { page: 'dev.html', w: 1440, h: 900, dpr: 1, steps: [], out: null, quiet: false, quality: 'high', intro: false, strict: false };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  const val = () => { const v = argv[++i]; if (v === undefined) throw new Error('missing value for ' + a); return v; };
  if (a.startsWith('--') && a.includes('=')) { const [k, v] = a.slice(2).split(/=(.*)/s); argv.splice(i + 1, 0, v); argv[i] = '--' + k; i--; continue; }
  switch (a) {
    case '--page': opts.page = val(); break;
    case '--real': opts.real = val(); break;
    case '--stub': opts.stub = val(); break;
    case '--seed': opts.seed = val(); break;
    case '--w': opts.w = +val(); break;
    case '--h': opts.h = +val(); break;
    case '--dpr': opts.dpr = +val(); break;
    case '--out': opts.out = val(); break;
    case '--step': opts.steps.push(val()); break;
    case '--quiet': opts.quiet = true; break;
    case '--quality': opts.quality = val(); break;
    case '--intro': opts.intro = true; break;
    case '--strict': opts.strict = true; break;
    default: throw new Error('unknown option ' + a);
  }
}
if (!opts.steps.length) opts.steps = ['wait:2500', 'shot:' + (opts.out || resolve(root, 'shots/shot.png'))];

const q = new URLSearchParams();
if (opts.real) q.set('real', opts.real);
if (opts.stub) q.set('stub', opts.stub);
if (opts.seed) q.set('seed', opts.seed);
if (opts.quality) q.set('quality', opts.quality);
if (!opts.intro) q.set('intro', '0');
const url = pathToFileURL(resolve(root, opts.page)).href + (q.toString() ? '?' + q : '');

const log = (...m) => { if (!opts.quiet) console.log(...m); };
const consoleErrors = [], pageErrors = [], results = [];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: opts.w, height: opts.h }, deviceScaleFactor: opts.dpr });
const page = await ctx.newPage();
page.on('console', (msg) => {
  if (msg.type() === 'error' || msg.type() === 'warning') consoleErrors.push(`[${msg.type()}] ${msg.text()}`.slice(0, 600));
});
page.on('pageerror', (err) => pageErrors.push(String(err && err.stack || err).slice(0, 1200)));

log('→', url);
await page.goto(url);
try {
  await page.waitForFunction(() => window.BH && window.BH.ready, null, { timeout: 15000 });
} catch {
  console.log(JSON.stringify({ fatal: 'BH.ready never became true', consoleErrors, pageErrors }, null, 2));
  await browser.close();
  process.exit(2);
}

for (const step of opts.steps) {
  const idx = step.indexOf(':');
  const kind = idx < 0 ? step : step.slice(0, idx);
  const arg = idx < 0 ? '' : step.slice(idx + 1);
  const t0 = Date.now();
  let r;
  switch (kind) {
    case 'wait': await page.waitForTimeout(+arg); break;
    case 'js': r = await page.evaluate(async (code) => { try { const v = await (0, eval)(code); return v === undefined ? null : JSON.parse(JSON.stringify(v)); } catch (e) { return { error: String(e && e.stack || e) }; } }, arg); break;
    case 'shot': { const p = resolve(arg); mkdirSync(dirname(p), { recursive: true }); await page.screenshot({ path: p }); r = p; break; }
    case 'hour': await page.evaluate((h) => BH.debug.setHour(h), +arg); break;
    case 'advance': await page.evaluate((h) => BH.debug.advanceToHour(h), +arg); break;
    case 'ff': await page.evaluate((s) => BH.debug.fastForward(s), +arg); break;
    case 'speed': await page.evaluate((s) => BH.setSpeed(s), +arg); break;
    case 'focus': { const [x, y, z] = arg.split(',').map(Number); await page.evaluate(([x, y, z]) => BH.debug.focus(x, y, z), [x, y, z]); break; }
    case 'hive': await page.evaluate((z) => BH.debug.focusHive(z), +(arg || 2.5)); break;
    case 'reset': await page.evaluate(() => { BH.camera.reset(true); }); break;
    case 'view': r = await page.evaluate((v) => { const C = BH.camera; return v === 'toggle' ? C.toggleView() : C[v === 'overview' ? 'overview' : 'home'](0); }, arg); break;
    case 'click': { const [x, y] = arg.split(',').map(Number); await page.mouse.click(x, y); break; }
    case 'key': await page.keyboard.press(arg); break;
    case 'viewport': { const [w, h] = arg.split(',').map(Number); await page.setViewportSize({ width: w, height: h }); break; }
    case 'perf': {
      r = await page.evaluate(async (ms) => {
        const times = []; let last = performance.now();
        await new Promise((res) => { const end = last + ms; (function f(t) { times.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else res(); })(last); });
        times.shift(); times.sort((a, b) => a - b);
        const avg = times.reduce((a, b) => a + b, 0) / times.length;
        return { frames: times.length, avgFrameMs: +avg.toFixed(2), p95FrameMs: +times[Math.floor(times.length * 0.95)].toFixed(2), fps: +(1000 / avg).toFixed(1), perf: BH.debug.perf };
      }, +arg);
      break;
    }
    default: throw new Error('unknown step ' + step);
  }
  results.push({ step: step.length > 120 ? step.slice(0, 117) + '...' : step, ms: Date.now() - t0, result: r === undefined ? undefined : r });
  log('  ✓', step.length > 100 ? step.slice(0, 97) + '...' : step, r !== undefined && r !== null ? JSON.stringify(r).slice(0, 400) : '');
}

const summary = await page.evaluate(() => {
  const t = BH.debug.timings;
  const top = Object.keys(t).sort((a, b) => t[b] - t[a]).slice(0, 16).map((k) => [k, +t[k].toFixed(3)]);
  return { stats: BH.debug.stats(), moduleErrors: BH.debug.errors.slice(0, 20).map((e) => e.key + ': ' + e.message + (e.stack ? '\n' + e.stack.split('\n').slice(1, 4).join('\n') : '')), timingsMs: top };
});
console.log(JSON.stringify({ url, consoleErrors: consoleErrors.slice(0, 30), pageErrors: pageErrors.slice(0, 10), ...summary, steps: results }, null, 2));
await browser.close();
if (opts.strict && (consoleErrors.some((m) => m.startsWith('[error]')) || pageErrors.length || summary.moduleErrors.length)) process.exit(1);
