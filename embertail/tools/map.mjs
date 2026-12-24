// Whole-stage picture using the real art: node tools/map.mjs 1-1 out.png [--k 1.6] [--strip 80] [--html path]
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs'; import { execSync } from 'child_process'; import { ROOT } from './load.mjs';
const require = createRequire(import.meta.url); const { chromium } = require('playwright'); const av = process.argv.slice(2), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1]; };
let html = val('html'); if (!html) { html = `/tmp/embertail_${process.pid}.html`; execSync(`node ${path.join(ROOT, 'build.mjs')} ${html}`, { stdio: ['ignore', 'ignore', 'inherit'] }); }
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 997, height: 448 } }); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('file://' + html); await p.waitForTimeout(200);
const url = await p.evaluate(([id, k, strip, as]) => {
  if (as) { const D = EMBER.STAGES[id]; D.theme = as; for (const q in D.rooms || {}) if (D.rooms[q].theme) D.rooms[q].theme = as; } const { Tiles, DRAW, V, THEMES, areaAt } = EMBER._; EMBER.Game.mode = 'map'; const W = EMBER.newWorld(id); W.bloomT = 0; const n = Math.ceil(W.w / strip), cv = document.createElement('canvas'); cv.width = strip * 16 * k; cv.height = n * (W.h + 1.5) * 16 * k; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
  const old = { ...V }; V.s = k; V.zoom = 1;
  for (let i = 0; i < n; i++) {
    g.save(); g.setTransform(k, 0, 0, k, -i * strip * 16 * k, i * (W.h + 1.5) * 16 * k); g.beginPath(); g.rect(i * strip * 16, 0, strip * 16, W.h * 16); g.clip(); W.P.x = i * strip * 16 + 64; const th = THEMES[W.L.def.theme]; const gr = g.createLinearGradient(0, 0, 0, W.h * 16); th.sky.forEach((c, j) => gr.addColorStop(j / 3, c)); g.fillStyle = gr; g.fillRect(i * strip * 16, 0, strip * 16, W.h * 16);
    V.x = i * strip * 16; V.y = 0; V.vw = strip * 16; V.vh = W.h * 16; V.lights = [];
    try { Tiles.chunk(g, W, i * strip, 0, Math.max(strip, W.h), i * strip, 0, i * strip + strip - 1, W.h - 1); Tiles.dynamic(g, W, th); } catch (e) { console.error(e); }
    for (const e of W.ents) { if (e.x < V.x - 60 || e.x > V.x + V.vw + 60 || !DRAW[e.t]) continue; g.save(); try { DRAW[e.t](g, { fz: 0, ...e }, W, e.x, e.y, 1); } catch (q) {} g.restore(); }
    try { Tiles.front(g, W, th); } catch (e) {}
    g.font = '7px sans-serif'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = .5; for (let c = i * strip; c < (i + 1) * strip; c += 10) { g.fillText(c, c * 16 + 1, 8); g.beginPath(); g.moveTo(c * 16, 0); g.lineTo(c * 16, W.h * 16); g.stroke(); } for (let r = 0; r < W.h; r += 5) g.fillText('r' + r, i * strip * 16 + 1, r * 16 + 14); g.restore();
  }
  Object.assign(V, old); return cv.toDataURL('image/png');
}, [av[0], +val('k', 1.6), +val('strip', 80), val('as')]);
fs.writeFileSync(av[1], Buffer.from(url.split(',')[1], 'base64')); await b.close(); if (!val('html')) fs.unlinkSync(html);
