// ============================================================================
// gfx/bossart_a.js : bosses 1-4 (Bramblehorn, Geodon, Tempest Roc, Slagmaw) + their private hazards
// Every boss is a puppet of cached, richly shaded parts (bossAPart) posed per frame with plain transforms.
// Shared visual language: a stolen EMBER hides in every boss. Ember visible & golden = hit it now.
// ============================================================================
const bossAP = {};
// define a part: size w×h, pivot ax,ay, painter(g) in pivot-relative world units
function bossAPart(k, w, h, ax, ay, fn) {
  const f = g => { g.lineJoin = g.lineCap = 'round'; g.translate(ax, ay); fn(g); };
  bossAP[k] = { w, h, ax, ay, k: 'bossA_' + k, kw: 'bossA_w_' + k, f, fw: (g, W, H) => { g.save(); f(g); g.restore(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); } };
}
// place a part. fl = white flash 0..1
function bossAPut(g, k, x, y, r = 0, sx = 1, sy = sx, fl = 0) {
  const p = bossAP[k]; g.save(); g.translate(x, y); if (r) g.rotate(r); if (sx !== 1 || sy !== 1) g.scale(sx, sy);
  g.drawImage(spr(p.k, p.w, p.h, p.f).cv, -p.ax, -p.ay, p.w, p.h);
  if (fl > .02) { g.globalAlpha *= Math.min(1, fl); g.drawImage(spr(p.kw, p.w, p.h, p.fw, .4).cv, -p.ax, -p.ay, p.w, p.h); } g.restore();
}
// paint one missing part per frame while the boss waits, so phase changes never hitch; drop the previous boss's parts
let bossAWas = '';
function bossAWarm(pre) {
  if (bossAWas !== pre) { bossAWas = pre; for (const k of [...SPR.keys()]) if (k.startsWith('bossA_')) SPR.delete(k); }
  for (const k in bossAP) if (pre.includes(k.slice(0, 2))) { const p = bossAP[k]; if (!SPR.has(p.k)) return spr(p.k, p.w, p.h, p.f); if (!SPR.has(p.kw)) return spr(p.kw, p.w, p.h, p.fw, .4); }
}
// ---- path helpers
const bossAPoly = (g, p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
const bossABlob = (g, p) => { const n = p.length; g.beginPath(); g.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2); for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2); } g.closePath(); };
const bossAEll = (g, x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a > 0 ? a : 0, b > 0 ? b : 0, r, 0, TAU); };   // radii guarded: a throw here would stop the game loop
const bossALin = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
const bossARad = (g, x, y, r, ...c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
// outline (outside) + fill for the current path
const bossAInk = (g, fill, edge, lw = 2.2) => { g.lineWidth = lw; g.strokeStyle = edge; g.stroke(); g.fillStyle = fill; g.fill(); };
const bossALine = (g, col, lw, ...p) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
// ---- shared effects
const bossAEase = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
const bossAFl = e => e.hitT > 0 && !e.dying ? Math.max(e.hitT > .92 ? 1 : 0, (Math.sin(e.hitT * 38) > .2 ? .42 : 0)) : 0;           // hit flash, then i-frame flicker
const bossAShadow = (g, x, y, r, a = .32) => { g.globalAlpha *= a; g.fillStyle = '#04020a'; bossAEll(g, x, y, r, r * .14); g.fill(); g.globalAlpha /= a; };
bossAPart('halo', 72, 72, 36, 36, g => { g.fillStyle = bossARad(g, 0, 0, 36, 'rgba(255,214,110,.95)', 'rgba(255,160,50,.6)', 'rgba(255,120,30,.22)', 'rgba(255,100,20,0)'); g.fillRect(-36, -36, 72, 72); });
bossAPart('ember', 26, 26, 13, 13, g => {               // the stolen ember: faceted gold heart of fire
  bossAPoly(g, [0, -8.5, 5.5, -3, 6, 3, 0, 8, -6, 3, -5.5, -3]); bossAInk(g, bossALin(g, 0, -8, 0, 8, '#fffbe0', '#ffd95a', '#ff8a24'), '#7a2c08', 1.6);
  g.fillStyle = 'rgba(255,255,255,.85)'; bossAPoly(g, [0, -7, 2.4, -2.5, 0, 4, -3.4, -2]); g.fill(); g.fillStyle = 'rgba(255,120,20,.45)'; bossAPoly(g, [0, 7.4, 5.4, 2.7, 5, -2.4, 1.6, 1]); g.fill();
});
function bossAEmber(g, x, y, k, t) {                    // k 0..1 how exposed
  if (k <= .02) return; const p = .5 + .5 * Math.sin(t * 9); bossAPut(g, 'halo', x, y, 0, (.72 + p * .16) * k); bossAPut(g, 'ember', x, y + Math.sin(t * 5) * .8, Math.sin(t * 2.2) * .12, (1.15 + p * .15) * k);
  g.save(); g.globalAlpha *= .6 * k; g.strokeStyle = '#fff0b0'; g.lineWidth = 1.2; const q = (t * 1.3) % 1; bossAEll(g, x, y, 8 + q * 16, 8 + q * 16); g.globalAlpha *= 1 - q; g.stroke(); g.restore(); light(x, y, 62 * k, '#ff9a2c', .8 * k);
}
function bossAStars(g, x, y, r, t, k = 1) {             // dizzy stars
  for (let i = 0; i < 4; i++) { const a = t * 4.2 + i * TAU / 4, s = (Math.sin(a) + 2.2) * .85 * k; g.save(); g.translate(x + Math.cos(a) * r, y + Math.sin(a) * r * .28); g.rotate(a); g.fillStyle = Math.sin(a) > 0 ? '#fff6c8' : '#c9b26a'; g.beginPath(); for (let j = 0; j < 8; j++) { const q = j * TAU / 8, d = j & 1 ? s * .42 : s; g.lineTo(Math.cos(q) * d, Math.sin(q) * d); } g.fill(); g.restore(); }
}
for (const c of ['#fff2c0', '#ffb03c', '#ff8af0', '#8fdcff', '#ff9a3c']) bossAPart('ray' + c, 100, 24, 0, 12, g => { g.beginPath(); g.moveTo(0, 0); g.lineTo(100, -11); g.lineTo(100, 11); g.closePath(); g.fillStyle = bossALin(g, 0, 0, 100, 0, rgba(c, .95), rgba(c, .7), rgba(c, .28), rgba(c, 0)); g.fill(); });
// asleep until you step into the room
const bossAZzz = (g, x, y, t, col = '#fff') => { g.fillStyle = col; g.strokeStyle = 'rgba(20,10,40,.55)'; g.lineWidth = 1.6; g.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const q = (t * .42 + i / 3) % 1; g.globalAlpha = Math.sin(q * Math.PI) * .9; g.font = `800 ${(5 + q * 8).toFixed(1)}px system-ui,sans-serif`; const zx = x + q * 16 + Math.sin(q * 7) * 3, zy = y - q * 30; g.strokeText('z', zx, zy); g.fillText('z', zx, zy); } g.globalAlpha = 1; };
// death throes: call before drawing the body → returns shake; bossADieFx after it
const bossAQuake = e => e.dying ? Math.sin(e.dT * 90) * Math.min(3, .8 + e.dT * 1.6) : 0;
function bossADieFx(g, e, x, y, col, t) {
  const k = clamp(e.dT / 2.2, 0, 1); g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) { const s = clamp(k * 1.7 - i * .09, 0, 1); if (s <= 0) continue; const a = i * 2.4 + t * .5, L = 30 + s * 130; g.globalAlpha = .75 * s * (1 - Math.max(0, k - .9) * 6); bossAPut(g, 'ray' + (i & 1 ? '#fff2c0' : col), x, y, a, L / 78, (.6 + s * 1.1)); }
  g.restore(); glow(g, x, y, 20 + k * k * 110, '#fff0c0', .4 + k * .6); glow(g, x, y, 40 + k * 90, col, .5 * k); light(x, y, 80 + k * 160, col, .6 + k * .4);
  for (let i = 0; i < 3; i++) { const q = (e.dT * 1.6 + i / 3) % 1; g.globalAlpha = (1 - q) * .7; g.strokeStyle = '#fff6d8'; g.lineWidth = 2.4 * (1 - q) + .3; bossAEll(g, x, y, q * 74, q * 74); g.stroke(); } g.globalAlpha = 1;
}
const bossAFade = e => e.dying ? 1 - clamp((e.dT - 1.75) / .42, 0, 1) : 1;
// hazards are painted before the boss, so after dimming the room redraw them at full brightness
const bossARedraw = (g, W, pre, t) => { for (const o of W.ents) if (o.aw && !o.dead && o.t.startsWith(pre) && DRAW[o.t]) { g.save(); DRAW[o.t](g, o, W, o.x, o.y, t); g.restore(); } };
const bossADim = (g, col, a) => { if (a < .01) return; g.globalAlpha = a; g.fillStyle = col; g.fillRect(V.x - 4, V.y - 4, V.vw / V.zoom + 8, V.vh / V.zoom + 8); g.globalAlpha = 1; };

// ============================================================================ 1 · BRAMBLEHORN — a walking thicket
const BR_E = '#20160c', BR_LEAF = [null, ['#1f5a2c', '#2f8a3a', '#58b944', '#a4e05a'], ['#4a5a1c', '#7c8a26', '#c98a2a', '#f0c24a'], ['#4a1a14', '#8a2a18', '#d2491e', '#ff9a3c']];
const bossALeaf = (g, x, y, r, l, w, fill, vein) => { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w, l * .35, 0, l); g.quadraticCurveTo(-w, l * .35, 0, 0); g.fillStyle = fill; g.fill(); if (vein) { g.strokeStyle = vein; g.lineWidth = .5; g.beginPath(); g.moveTo(0, 1); g.lineTo(0, l * .8); g.stroke(); } g.restore(); };
const bossAThorn = (g, x, y, r, l, w, c0 = '#f4e2b8', c1 = '#a8743c') => { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(-w * .2, -l * .5, 0, -l); g.quadraticCurveTo(w * .5, -l * .4, w, 0); g.closePath(); bossAInk(g, bossALin(g, 0, 0, 0, -l, c1, c0), BR_E, 1.5); g.restore(); };
for (let ph = 1; ph <= 3; ph++) {
  const C = BR_LEAF[ph];
  bossAPart('brBody' + ph, 84, 66, 42, 42, g => {         // hump of leaves with thorny vines
    bossABlob(g, [-27, 8, -30, -10, -18, -26, 2, -29, 20, -22, 28, -6, 25, 10, 6, 15, -14, 15]); bossAInk(g, bossALin(g, 0, -28, 0, 14, C[1], C[0], mix(C[0], '#0a0806', .55)), BR_E, 3);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 13; i++) {            // overlapping leaves, bottom rows first
      const u = (i + (j & 1) * .5) / 12.5 * 2 - 1, v = 1 - j / 5.4, rx = 28 * Math.sqrt(Math.max(.05, 1 - Math.pow(1 - v, 2) * .55)), x = u * rx - 1, y = 9 - j * 7 + u * u * 9 - 3, h = hash2(i * 7 + ph, j * 13); if (y > 12) continue;
      bossALeaf(g, x, y - 4, -u * 1.05 + (h - .5) * .7, 10 + h * 4, 5.2, mix(C[clamp(Math.floor(j / 2 + h * 1.6), 0, 3)], C[0], clamp((y + 4) / 26, 0, .6)), 'rgba(10,20,8,.35)');
    }
    g.lineWidth = 3.4; g.strokeStyle = BR_E; const vine = () => { g.beginPath(); g.moveTo(-27, 2); g.bezierCurveTo(-14, -16, -6, 8, 6, -8); g.bezierCurveTo(12, -18, 20, -4, 26, -6); }; vine(); g.stroke(); g.lineWidth = 2; g.strokeStyle = ph === 3 ? '#b04a1c' : '#9a6a3a'; vine(); g.stroke(); g.lineWidth = .7; g.strokeStyle = ph === 3 ? '#ffb060' : '#d8a86a'; vine(); g.stroke();
    for (const [x, y, r] of [[-20, -5, -.7], [-9, -4, .2], [3, -4, -.4], [13, -11, .3], [21, -7, .7]]) bossAThorn(g, x, y, r, 5 + ph, 1.8);
    for (let i = 0; i < 5 + ph * 2; i++) { const a = -2.85 + i / (4 + ph * 2) * 2.3; bossAThorn(g, Math.cos(a) * 25, -4 + Math.sin(a) * 21, a + Math.PI / 2, 6 + ph * 1.6, 2.4); }   // dorsal thorns grow with rage
    if (ph === 1) for (const [x, y] of [[-15, -17], [12, -19], [-22, -4]]) { g.fillStyle = '#ffd6e6'; for (let k = 0; k < 5; k++) { bossAEll(g, x + Math.cos(k * 1.257) * 2, y + Math.sin(k * 1.257) * 2, 1.6, 1.6); g.fill(); } g.fillStyle = '#ffc83c'; bossAEll(g, x, y, 1.2, 1.2); g.fill(); }
    if (ph === 3) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const h = hash2(i, 5), q = hash2(i, 9); g.fillStyle = bossARad(g, -24 + h * 46, -20 + q * 28, 4, 'rgba(255,150,50,.8)', 'rgba(255,70,10,0)'); g.fillRect(-42, -42, 84, 66); } }
  });
  bossAPart('brHead' + ph, 50, 46, 14, 26, g => {          // carved-wood skull mask, pivot at the neck
    bossABlob(g, [-8, -10, 2, -16, 14, -14, 22, -6, 28, 2, 27, 10, 18, 13, 6, 11, -6, 8]); bossAInk(g, bossALin(g, 0, -15, 4, 13, '#d8a466', '#9a6434', '#54301a'), BR_E, 2.6);
    g.save(); g.clip(); bossALine(g, 'rgba(60,30,14,.55)', .8, -4, -8, 8, -11, 20, -5, 27, 3); bossALine(g, 'rgba(60,30,14,.5)', .7, -4, -3, 6, -6, 13, -4); bossALine(g, 'rgba(255,220,160,.5)', 1.2, 0, -13.5, 12, -12.5, 21, -5); g.fillStyle = 'rgba(40,18,8,.45)'; bossAEll(g, 12, 13, 16, 5); g.fill(); g.restore();
    g.fillStyle = '#2a140a'; bossAEll(g, 24.5, 3.2, 1.9, 1.4, .5); g.fill(); bossALine(g, '#2a140a', 1.3, 27, 7.4, 19, 8.4, 13, 6.6);     // nostril, mouth
    for (const [x, y] of [[23, 8], [18, 8.6]]) { bossAPoly(g, [x - 1.5, y - .6, x + 1.5, y - .8, x + .2, y - 5]); bossAInk(g, '#fff0cc', BR_E, .9); }                      // tusks
    g.fillStyle = '#180a06'; bossAPoly(g, [5, -5.5, 15, -3.6, 13, 1.4, 7, 1.2]); g.fill();                                  // eye socket
    for (let i = 0; i < 8; i++) bossALeaf(g, -7 + i * 1.7, -10 - Math.sin(i * .5) * 5, 2.5 + i * .16, 9, 4, C[1 + (i % 3)], 'rgba(10,20,8,.3)');   // fringe
  });
  bossAPart('brHorn' + ph, 56, 50, 24, 42, g => {          // twisted bramble horn, pivot at the root
    const L = 1 + ph * .07, pts = [], bz = (k, a, b, c, d) => { const q = 1 - k; return q * q * q * a + 3 * q * q * k * b + 3 * q * k * k * c + k * k * k * d; }; for (let i = 0; i <= 26; i++) { const k = i / 26; pts.push([bz(k, 0, -17, -13, 21) * L, bz(k, 0, -9, -33, -24) * L, (1 - Math.pow(k, 1.3)) * 5.4 + .5]); }
    const ring = (dw, col) => { g.strokeStyle = col; for (let i = 0; i < 26; i++) { g.lineWidth = pts[i][2] * 1.75 + dw; g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i + 1][0], pts[i + 1][1]); g.stroke(); } };
    for (let i = 4; i < 24; i += 4) { const a = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]), w = pts[i][2] * .7; bossAThorn(g, pts[i][0] + Math.sin(a) * w, pts[i][1] - Math.cos(a) * w, a + .2, 5 + ph, 1.8); }
    ring(2.4, BR_E); ring(0, ph === 3 ? '#8a3418' : '#8a5a34'); g.globalAlpha = .9; for (let i = 0; i < 25; i++) { const w = pts[i][2], a = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]), nx = Math.sin(a) * w * .7, ny = -Math.cos(a) * w * .7; bossALine(g, i % 3 ? '#b98350' : ph === 3 ? '#ffb45a' : '#e6bd80', .9, pts[i][0] + nx, pts[i][1] + ny, pts[i + 1][0] - nx * .3, pts[i + 1][1] - ny * .3); } g.globalAlpha = 1;
  });
}
bossAPart('brLeg', 20, 26, 9, 5, g => {                    // gnarled root leg with a stone hoof
  bossABlob(g, [-6, -4, 5, -5, 6, 4, 3, 12, 4, 16, -4, 16, -4, 9, -7, 3]); bossAInk(g, bossALin(g, -6, 0, 6, 4, '#b07a44', '#6e4424', '#3a2212'), BR_E, 2.2); bossALine(g, 'rgba(30,14,6,.5)', .8, -2, -1, -1, 7, -2, 13); bossALine(g, 'rgba(255,210,150,.4)', .8, -4.5, -1, -3, 8);
  bossAPoly(g, [-5.5, 19, -4, 14, 4.5, 14, 7, 19]); bossAInk(g, bossALin(g, 0, 14, 0, 19, '#8c8794', '#4a4550'), BR_E, 1.8);
});
for (let ph = 1; ph <= 3; ph++) bossAPart('brTail' + ph, 30, 22, 27, 8, g => { const v = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-8, -6, -12, 8, -21, 2); }; v(); g.lineWidth = 4; g.strokeStyle = BR_E; g.stroke(); v(); g.lineWidth = 2.2; g.strokeStyle = '#8a5a34'; g.stroke(); for (let i = 0; i < 6; i++) bossALeaf(g, -21, 2, .6 + i * .75, 7, 3.4, BR_LEAF[ph][1 + (i & 1)], 'rgba(10,20,8,.3)'); });
bossAPart('brPetal', 14, 20, 7, 18, g => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-8, -5, -5, -14, 0, -17); g.bezierCurveTo(5, -14, 8, -5, 0, 0); bossAInk(g, bossALin(g, 0, 0, 0, -16, '#7a1c4a', '#e0487e', '#ffb0c8'), BR_E, 1.8); bossALine(g, 'rgba(255,230,240,.55)', .8, 0, -2, 0, -13); });
DRAW.bossBramble = (g, e, W, x, y, t) => {
  bossAWarm('br em ha ra');
  const ph = e.ph || 1, d = e.dir || -1, nap = W.arena === 0, st = e.dying ? 9 : e.st, tm = Math.max(0, e.tm), fl = bossAFl(e), cx = x + 21 + bossAQuake(e), gy = y + 34, open = st === 3 || st === 6; let sq = 1, lean = 0, hd = 0, hy = 0, bob = Math.sin(t * 2.6) * .8, leg = 0, amp = 0;
  if (st === 1) { const k = Math.min(1, tm / .3); lean = -.13 * k; hd = .38 * k; hy = 3 * k; sq = 1 - .05 * k; bob = Math.sin(t * 60) * .5 * k; }
  else if (st === 2) { lean = .1; hd = .3; hy = 2; bob = Math.abs(Math.sin(t * 17)) * -3; leg = t * 17; amp = .95; }
  else if (st === 3 || st === 9) { const k = bossAEase(tm / .25); sq = 1 - .1 * k + Math.sin(t * 5) * .012; hd = .5 * k + Math.sin(t * 3) * .06; hy = 5 * k; bob = 0; }
  else if (st === 4) { sq = 1 - .24 * bossAEase(tm / .3); hd = -.1; bob = Math.sin(t * 60) * .4; } else if (st === 5) { sq = 1.1; lean = clamp(e.vy / 1400, -.22, .2); hd = -.25; amp = .5; leg = 1; } else if (st === 6) { sq = .78 + .16 * bossAEase(tm / .35) + Math.sin(t * 5) * .012; hd = .3; hy = 3; }
  if (nap) { hd = .42 + Math.sin(t * 1.5) * .04; hy = 4; sq = .95 + Math.sin(t * 1.5) * .015; bob = 0; }
  bossAShadow(g, cx, gy, 30 * (1 - clamp((groundY(W, cx, gy - 4) - gy) / 120, 0, .7)));
  g.globalAlpha = bossAFade(e); g.save(); g.translate(cx, gy); g.scale(d * (2 - sq), sq); g.rotate(lean);
  const B = -18 + bob, L = (i, x, f) => bossAPut(g, 'brLeg', x, -17 + (st === 2 ? Math.max(0, Math.cos(leg + i)) * -3 : 0) + (sq < .9 ? 2 : 0), amp * Math.sin(leg + i) + (st === 1 && f ? Math.sin(t * 14) * .5 - .2 : 0) + (st === 5 ? (x > 0 ? -.7 : .8) : 0), .95, .95, fl);
  bossAPut(g, 'brTail' + ph, -24, B - 4, Math.sin(t * (st === 2 ? 14 : 3.2)) * .35, 1, 1, fl);
  L(0, -13); L(2.4, 17); bossAPut(g, 'brHorn' + ph, 21, B - 12 + hy, hd * .7 - .25, .9, .9, fl);                // far legs + far horn
  // ember bud on the back: petals open when it is dazed
  const o = open ? bossAEase((st === 3 ? tm - .1 : tm) / .25) : st === 9 ? 1 : 0, bx = -7, by = B - 25;
  bossAPut(g, 'brBody' + ph, 0, B, 0, 1 + Math.sin(t * 2.6) * .012, 1 - Math.sin(t * 2.6) * .012, fl);
  for (const s of [-1, 1, -.4, .4]) { if (s === -.4 && o > 0) bossAEmber(g, bx, by - 7 * o, o, t); bossAPut(g, 'brPetal', bx + s * 2, by + 5 + o * 2, s * (.28 + o * (Math.abs(s) < .5 ? 2.1 : .85)), .82, .82, fl); }
  L(3.4, -17); L(5.6, 12, 1);
  const hx = 20, hyy = B - 5 + hy; bossAPut(g, 'brHead' + ph, hx, hyy, hd, 1, 1, fl);
  g.save(); g.translate(hx, hyy); g.rotate(hd);                                                                  // eyes: amber → furious
  const bl = nap || (t * .37 % 1) > .965; if (nap) bossALine(g, '#ffc23c', 1.2, 7, -1.6, 10, -.2, 13.4, -1); if (open || st === 9) { g.strokeStyle = '#ffd98a'; g.lineWidth = 1.1; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * .75 + t * 6, r = i * .17; g.lineTo(10 + Math.cos(a) * r, -2 + Math.sin(a) * r); } g.stroke(); }
  else if (!bl) { const hot = st === 1 || st === 2 || ph === 3; g.fillStyle = hot ? '#ff4a24' : '#ffc23c'; bossAPoly(g, [6.4, -4.4, 14, -2.8, 12.6, .8, 7.6, .6]); g.fill(); g.fillStyle = '#fff7d0'; bossAEll(g, 11 + (st === 0 ? Math.sin(t * .9) : 0), -1.4, 1.3, 1.5); g.fill(); glow(g, 10, -2, hot ? 15 : 9, hot ? '#ff4a24' : '#ffb03c', hot ? .8 : .45); }
  if (st === 1 || st === 2) for (let i = 0; i < 3; i++) { const q = (t * 2.6 + i / 3) % 1; g.globalAlpha = (1 - q) * .55; g.fillStyle = '#fff'; bossAEll(g, 27 + q * 12, 4 - q * 5 + i, 1.5 + q * 4, 1.2 + q * 3.2); g.fill(); } g.globalAlpha = bossAFade(e); g.restore();
  bossAPut(g, 'brHorn' + ph, hx + 1 - hy * .2, hyy - 5, hd - .05, 1, 1, fl);
  g.restore();
  if (nap) bossAZzz(g, cx + d * 40 - 8, gy - 24, t, '#fff6d8'); if (open) bossAStars(g, cx + d * 22, gy - 34, 14, t); if (ph === 3 && st !== 9) { glow(g, cx, gy - 20, 44, '#ff5a1e', .22 + .08 * Math.sin(t * 7)); light(cx, gy - 20, 70, '#ff7a30', .5); for (let i = 0; i < 6; i++) { const q = (t * .8 + i * .17) % 1; g.globalAlpha = 1 - q; g.fillStyle = '#ffb45a'; g.fillRect(cx - 24 + hash2(i, 3) * 48 + Math.sin(t * 3 + i) * 4, gy - 24 - q * 34, 1.4, 1.4); } g.globalAlpha = 1; }
  if (st === 2) { g.globalAlpha = .5; g.strokeStyle = '#fff'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { const q = (t * 5 + i * .37) % 1, yy = gy - 6 - i * 7; g.beginPath(); g.moveTo(cx - d * (26 + q * 18), yy); g.lineTo(cx - d * (40 + q * 30), yy); g.stroke(); } g.globalAlpha = 1; }
  if (st === 1) { g.globalAlpha = .55; g.fillStyle = '#e8d8b8'; for (let i = 0; i < 4; i++) { const q = (t * 2.2 + i / 4) % 1; bossAEll(g, cx - d * (6 + q * 22), gy - 2 - q * 8, 2 + q * 4, 1.6 + q * 3); g.globalAlpha = .5 * (1 - q); g.fill(); } g.globalAlpha = 1; }
  if (e.dying) bossADieFx(g, e, cx, gy - 20, '#ffb03c', t);
};

// ============================================================================ 2 · GEODON — armoured in amethyst, hollow with light
const GE_E = '#0d0620', GE_S = ['#2a1a58', '#51389a', '#7e62d8', '#bba6ff'], GE_L = ['#171a3c', '#2e3767', '#4c5a96', '#8b9cd6'];   // shell violet / limb slate, dark→light
const GE_C = [null, ['#5a1466', '#b02ab8', '#ff6ce4', '#ffd0fa'], ['#6a1050', '#d42a90', '#ff5fae', '#ffd2ea'], ['#7a0c34', '#f0284e', '#ff6a6a', '#ffe0c8']];   // crystals heat up per phase
// crystal prism: base at x,y, pointing along angle a (0 = up)
function bossACry(g, x, y, a, l, w, C, lw = 1.9) {
  g.save(); g.translate(x, y); g.rotate(a); const s = l * .28, p = [-w * .8, 1, -w, -l + s * 1.3, -w * .15, -l, w, -l + s, w * .8, 1]; bossAPoly(g, p); bossAInk(g, C[1], GE_E, lw);
  g.fillStyle = bossALin(g, 0, 0, 0, -l, C[1], C[2]); bossAPoly(g, [-w * .8, 1, -w, -l + s * 1.3, -w * .15, -l, -w * .1, 1]); g.fill();
  g.fillStyle = C[3]; bossAPoly(g, [-w, -l + s * 1.3, -w * .15, -l, w * .15, -l + s * 1.7, -w * .25, -l + s * 1.9]); g.fill(); g.fillStyle = bossALin(g, 0, 0, 0, -l, C[0], C[1]); bossAPoly(g, [w * .15, -l + s * 1.7, w, -l + s, w * .8, 1, w * .2, 1]); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .6; g.beginPath(); g.moveTo(-w * .15, -l); g.lineTo(w * .15, -l + s * 1.7); g.lineTo(w * .2, -1); g.stroke(); g.restore();
}
// faceted stone plate inside the current path (clip) — broken low-poly shading
const bossARock = (g, x0, y0, x1, y1, seed, sz = 9, G = GE_L) => { for (let y = y0; y < y1; y += sz) for (let x = x0; x < x1; x += sz) { const h = hash2(x + seed, y * 3 + seed), k = (y - y0) / (y1 - y0), c = k + h * .5 - .2; g.fillStyle = c < .25 ? G[3] : c < .55 ? G[2] : c < .85 ? G[1] : G[0]; g.globalAlpha = .55; const j = (n) => (hash2(x + n, y + seed + n) - .5) * sz * .9; bossAPoly(g, [x + j(1), y + j(2), x + sz + j(3), y + j(4), x + sz * .6 + j(5), y + sz + j(6)]); g.fill(); } g.globalAlpha = 1; };
const bossACracks = (g, list, C, w = 1) => { for (const [lw, c] of [[3.4 * w, rgba(C[1], .5)], [1.8 * w, C[2]], [.7 * w, C[3]]]) for (const p of list) bossALine(g, c, lw, ...p); };
for (let ph = 1; ph <= 3; ph++) {
  const C = GE_C[ph];
  bossAPart('geBall' + ph, 76, 76, 38, 38, g => {          // curled up: overlapping plates, crystals all round
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .2, l = 11 + hash2(i, ph) * 5 + ph; bossACry(g, Math.sin(a) * 19, -Math.cos(a) * 19, a, l, 3.6 + hash2(i, 4) * 1.4, C); }
    bossAEll(g, 0, 0, 23, 23); bossAInk(g, bossALin(g, -10, -22, 12, 22, GE_S[3], GE_S[2], GE_S[1], GE_S[0]), GE_E, 3); g.save(); g.clip(); bossARock(g, -24, -24, 24, 24, 5 + ph, 9, GE_S);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; g.save(); g.rotate(a); g.beginPath(); g.moveTo(-9, -24); g.quadraticCurveTo(-7, -11, 0, -8.5); g.quadraticCurveTo(7, -11, 9, -24); g.strokeStyle = GE_E; g.lineWidth = 1.5; g.stroke(); g.strokeStyle = 'rgba(190,175,255,.4)'; g.lineWidth = .8; g.beginPath(); g.moveTo(-7.4, -21); g.quadraticCurveTo(-6, -12, -1, -9.6); g.stroke(); g.restore(); } g.restore();
    const cr = [[-20, -6, -11, -3, -9, 4, -1, 6], [16, -13, 8, -8, 9, 0, 3, 4], [-4, 20, -1, 12, 6, 9], [-12, -16, -5, -10, -6, -5], [18, 8, 11, 9, 8, 14]]; bossACracks(g, cr.slice(0, [0, 1, 3, 5][ph]), C);
    bossAEll(g, 0, 0, 7.6, 7.6); bossAInk(g, GE_S[0], GE_E, 1.6); for (const [r, c] of [[6.8, C[0]], [5, C[1]], [3.4, C[2]], [1.6, '#fff']]) { bossAEll(g, 0, 0, r, r); g.fillStyle = c; g.fill(); }   // agate eye in the hub
  });
  bossAPart('geDome' + ph, 48, 58, 6, 50, g => {           // one half of the shell; hinge at 0,0 (lower outer rim at right)
    for (const [x, y, a, l, w] of [[8, -31, .12, 14, 4.4], [19, -28, .5, 15, 4.6], [28, -19, .95, 13, 4.2], [32, -9, 1.35, 10, 3.6], [13, -30, .3, 9, 3]]) bossACry(g, x - 2, y, a, l + ph * 1.6, w, C);
    g.beginPath(); g.moveTo(0, -33); g.bezierCurveTo(16, -33, 34, -22, 34, 0); g.quadraticCurveTo(26, 5, 14, 4); g.lineTo(9, -5); g.lineTo(3, -9); g.lineTo(6, -18); g.lineTo(-1, -24); g.closePath(); bossAInk(g, bossALin(g, 8, -33, 20, 4, GE_S[3], GE_S[2], GE_S[1], GE_S[0]), GE_E, 2.8);
    g.save(); g.clip(); bossARock(g, -2, -34, 36, 6, 11 + ph, 9, GE_S); g.lineWidth = 1.4; g.strokeStyle = GE_E; for (const [a, b] of [[12, 16], [22, 26]]) { g.beginPath(); g.moveTo(a - 4, -36); g.quadraticCurveTo(b + 2, -16, a + 2, 6); g.stroke(); } g.strokeStyle = 'rgba(200,188,255,.6)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(1, -31); g.bezierCurveTo(16, -31, 30, -21, 32, -4); g.stroke(); g.restore();
    bossACracks(g, [[2, -20, 9, -17, 13, -22, 18, -20], [30, -12, 24, -10, 22, -4, 16, -2], [7, -8, 12, -10, 15, -6]].slice(0, ph), C);
  });
  bossAPart('geHollow' + ph, 60, 50, 30, 42, g => {        // the crystal-lined inside, seen when it cracks open
    bossABlob(g, [-24, 2, -25, -14, -16, -28, 0, -33, 16, -28, 25, -14, 24, 2, 10, 6, -10, 6]); bossAInk(g, bossARad(g, 0, -14, 28, '#fff2d0', C[2], C[1], C[0], '#1a0830'), GE_E, 2.4); g.save(); g.clip();
    for (let r = 0; r < 3; r++) for (let i = 0; i < 13; i++) { const a = -2.9 + i / 12 * 2.66 + r * .1, d = 27 - r * 5.5; bossACry(g, Math.cos(a) * d, -9 + Math.sin(a) * d * .92, a - Math.PI / 2, 8 + hash2(i, r) * 4, 2.6, r === 0 ? [C[0], C[0], C[1], C[2]] : C, .9); } g.restore();
  });
  bossAPart('geFist' + ph, 40, 60, 20, 17, g => {           // gorilla arm: pivot at the shoulder, knuckles down
    for (const [x, y, a, l] of [[-6, 4, -1.15, 12], [-5, -1, -.75, 12], [2, -2, -.1, 13]]) bossACry(g, x, y, a, l + ph, 3.2, C, 1.6);
    bossABlob(g, [-9, -5, 6, -7, 10, 4, 8, 16, 11, 22, -10, 22, -8, 12, -11, 4]); bossAInk(g, bossALin(g, -8, -4, 8, 22, GE_L[2], GE_L[1], GE_L[0]), GE_E, 2.6); g.save(); g.clip(); bossARock(g, -12, -8, 14, 24, 21); g.restore();
    bossABlob(g, [-12, 21, -8, 16, 8, 15, 15, 20, 16, 30, 12, 37, -9, 37, -13, 31]); bossAInk(g, bossALin(g, -4, 16, 4, 37, GE_L[3], GE_L[2], GE_L[1]), GE_E, 2.6); g.save(); g.clip(); bossARock(g, -14, 16, 18, 38, 33, 8); g.restore();
    for (const x of [-3.5, 3, 9]) bossALine(g, GE_E, 1.5, x, 37, x - .5, 30); bossACracks(g, [[-9, 23, -2, 25, 3, 21, 10, 24]], C, .8);
  });
  bossAPart('geHead' + ph, 42, 34, 10, 19, g => {          // low brow, crystal crest, heavy jaw. pivot = neck
    for (const [x, y, a, l, w] of [[2, -9, -.75, 11, 3.2], [8, -11, -.35, 13, 3.6], [14, -10, .1, 9, 3]]) bossACry(g, x, y, a, l + ph, w, C, 1.7);
    bossABlob(g, [-7, -8, 4, -13, 16, -12, 24, -6, 28, 2, 26, 9, 14, 12, 0, 11, -8, 5]); bossAInk(g, bossALin(g, 4, -12, 8, 12, GE_L[3], GE_L[2], GE_L[1], GE_L[0]), GE_E, 2.6); g.save(); g.clip(); bossARock(g, -8, -13, 29, 12, 41, 7); g.fillStyle = 'rgba(13,6,32,.5)'; g.fillRect(-10, 5, 40, 10); g.restore();
    bossAPoly(g, [6, -7, 21, -5.4, 26, -1.5, 25, 2.6, 9, 2]); g.fillStyle = '#0a0418'; g.fill(); bossAPoly(g, [3, -10, 22, -8, 28, -1.4, 21, -4.2, 6, -5.6]); bossAInk(g, GE_S[3], GE_E, 1.2);      // eye slot + brow ridge
    bossALine(g, GE_E, 1.5, 27, 6, 18, 7.4, 8, 6.4); for (const [x, u] of [[23, 1], [18, -1], [13, 1]]) { bossAPoly(g, [x - 1.6, 6.9, x + 1.6, 6.7, x, 6.8 - u * 3.4]); g.fillStyle = '#e8e0ff'; g.fill(); }
  });
}
bossAPart('geFoot', 26, 26, 12, 7, g => { bossABlob(g, [-9, -4, 7, -5, 9, 5, 13, 15, 11, 18, -9, 18, -10, 8]); bossAInk(g, bossALin(g, 0, -4, 0, 18, GE_L[2], GE_L[1], GE_L[0]), GE_E, 2.4); g.save(); g.clip(); bossARock(g, -11, -5, 14, 19, 51, 8); g.restore(); for (const x of [1, 6]) bossALine(g, GE_E, 1.3, x, 18, x, 13.5); });
bossAPart('geBelly', 56, 40, 28, 26, g => { bossABlob(g, [-22, -14, 0, -22, 21, -14, 24, 2, 14, 11, -14, 11, -24, 2]); bossAInk(g, bossALin(g, 0, -20, 0, 11, GE_L[2], GE_L[1], GE_L[0]), GE_E, 2.8); g.save(); g.clip(); bossARock(g, -25, -22, 25, 12, 61); for (let i = 0; i < 3; i++) bossALine(g, 'rgba(13,6,32,.55)', 1.4, -20, -4 + i * 5, 0, -1 + i * 5, 20, -4 + i * 5); g.restore(); });
DRAW.bossGeodon = (g, e, W, x, y, t) => {
  bossAWarm('ge gd em ha ra');
  const ph = e.ph || 1, C = GE_C[ph], d = e.dir || -1, st = e.dying ? 9 : e.st, tm = Math.max(0, e.tm), fl = bossAFl(e), cx = x + 24 + bossAQuake(e), gy = y + 44, fy = arenaOf(W) ? arenaOf(W).y1 - 3 * T : gy;
  if (e.dk > .01) { bossADim(g, '#05020f', .5 * e.dk); bossARedraw(g, W, 'geo', t); }
  bossAShadow(g, cx, fy, 32 * (1 - clamp((fy - gy) / 130, 0, .65)), .4); g.globalAlpha = bossAFade(e);
  const pulse = .5 + .5 * Math.sin(t * (3 + ph * 2)); light(cx, gy - 24, 70 + ph * 10, C[2], .55 + pulse * .15);
  const nap = W.arena === 0; if (nap || st === 2 || st === 1 && tm > .22) {                                     // ---- the geode
    const roll = st === 2, sp = roll ? e.vx : 0, jx = roll || nap ? 0 : Math.sin(t * 95) * Math.min(1.6, tm * 2.4), by = gy - 23 + (roll ? 0 : 1); g.save(); g.beginPath(); g.rect(cx - 150, by - 150, 300, fy + 1.5 - by + 150); g.clip();
    if (roll) for (let i = 3; i > 0; i--) { g.globalAlpha = .1 * (4 - i); bossAPut(g, 'geBall' + ph, cx - sp * .035 * i, by + e.vy * .02 * i, e.rot - sp * .0018 * i); } g.globalAlpha = bossAFade(e);
    glow(g, cx, by, 44, C[2], .3 + pulse * .2 + (roll ? .1 : nap ? -.15 : tm * .4)); const k = nap ? 1 + Math.sin(t * 1.6) * .018 : roll ? 1 : .86 + .14 * bossAEase((tm - .22) / .15); bossAPut(g, 'geBall' + ph, cx + jx, by, e.rot, k, k, fl); if (!roll && !nap) glow(g, cx + jx, by, 18 + tm * 14, C[2], .5 * tm);
    // fixed rim light: keeps the ball reading as a sphere while it spins
    g.strokeStyle = 'rgba(230,215,255,.6)'; g.lineWidth = 1.6; g.beginPath(); g.arc(cx + jx, by, 20.5, -2.6, -1.1); g.stroke(); g.restore();
    if (roll && fy - gy < 3) for (let i = 0; i < 7; i++) { const q = (t * 4 + i / 7) % 1; g.globalAlpha = 1 - q; g.fillStyle = i & 1 ? C[3] : '#cbbcff'; g.fillRect(cx - sgn(sp) * (8 + q * 34), gy - 2 - Math.sin(q * 3.1) * (6 + hash2(i, 2) * 14), 1.8, 1.8); }
    if (nap) bossAZzz(g, cx + 14, gy - 48, t, '#ffd0fa'); else if (!roll) for (let i = 0; i < 6; i++) { const q = (t * 3 + i / 6) % 1; g.globalAlpha = .5 * (1 - q); g.fillStyle = '#8d7fd6'; bossAEll(g, cx + (i & 1 ? 1 : -1) * (12 + q * 26), gy - 2 - q * 7, 2 + q * 4, 1.5 + q * 3); g.fill(); } g.globalAlpha = 1; return;
  }
  // ---- standing puppet
  const o = st === 3 ? bossAEase((tm - .1) / .25) * (1 - bossAEase((tm - geoOpenT(ph) + .2) / .2)) : st === 5 ? bossAEase((tm - .05) / .14) * (1 - bossAEase((tm - 1.5) / .15)) : st === 9 ? 1 : 0;
  let B = 0, lean = 0, sq = 1 + Math.sin(t * 2.2) * .012, hd = Math.sin(t * 1.7) * .05, af = 0, an = 0, ay = 0, ayn = 0;
  if (st === 0 && e.tm < 0 && !e.k) { const k = clamp(1 + e.tm / .7, 0, 1); sq = .7 + .3 * bossAEase(k * 1.6); hd = -.5 * Math.sin(k * 3.1); }
  if (st === 0 || st === 7) { const w = t * 5; B = -Math.abs(Math.sin(w)) * 1.6; af = Math.sin(w) * .28; an = -af; ayn = -Math.max(0, Math.cos(w)) * 3; ay = -Math.max(0, -Math.cos(w)) * 3; }
  if (st === 1) { const k = bossAEase(tm / .22); sq = 1 - .3 * k; hd = k * .8; }
  if (st === 3 || st === 9) { sq = 1 - .08 + Math.sin(t * 4) * .015; hd = .35 + Math.sin(t * 3.1) * .12; an = 1.02; af = -.4; B = 1; }
  if (st === 4) { const k = bossAEase(tm / .3), s = Math.sin(t * 70) * .015 * k; lean = -.38 * k + s; B = -5 * k; an = af = -2.5 * k; hd = -.3 * k; }           // rears up, both fists overhead
  if (st === 5) { const k = bossAEase(tm / .1); lean = -.38 + .46 * k; sq = 1 - .12 * k; an = -2.5 + 2.35 * k; af = -2.5 + 2.7 * k; hd = .2; }
  if (st === 6) { const k = bossAEase(tm / .25); lean = -.1 * k; an = -2.2 * k + Math.sin(t * 60) * .04; hd = -.12 * k; } if (st === 7 && tm < .35) { an = .25; ayn = 0; lean = .12; hd = .2; }
  if (st === 8) { const k = 1 - bossAEase(Math.max(0, e.tm + .1) / .5); hd = .25 * k; lean = -.12 * k; }
  g.save(); g.translate(cx, gy); g.scale(d * (2 - sq), sq);
  bossAPut(g, 'geFoot', -15, -16, 0, .9, .9, fl); bossAPut(g, 'geFoot', 8, -16, 0, .9, .9, fl);
  g.rotate(lean); g.translate(0, B); bossAPut(g, 'geFist' + ph, 23, -29 + ay, af - .12, .76, .76, fl);
  bossAPut(g, 'geBelly', 0, -15, 0, 1, 1, fl);
  if (o > .01) { bossAPut(g, 'geHollow' + ph, -1, -13, 0, .96, .96, fl); bossAEmber(g, -1, -34 - o * 7, o, t); }
  const hinge = o * .52; for (const s of [-1, 1]) { g.save(); g.translate(-1 + s * 25, -13); g.rotate(s * hinge); g.translate(-s * 25, o * 1.5); g.scale(s, 1); bossAPut(g, 'geDome' + ph, 0, 0, 0, .84, .92, fl); g.restore(); }
  bossAPut(g, 'geHead' + ph, 21, -18, hd, .95, .95, fl); g.save(); g.translate(21, -18); g.rotate(hd); g.scale(.95, .95);
  if (o > .3) { g.strokeStyle = '#cfe9ff'; g.lineWidth = 1; for (const ex of [13, 21]) { g.beginPath(); for (let i = 0; i < 13; i++) { const a = i * .8 + t * 7, r = i * .19; g.lineTo(ex + Math.cos(a) * r, -1.6 + Math.sin(a) * r); } g.stroke(); } }
  else if ((t * .31 % 1) < .965) { const c = st === 4 || st === 6 || ph === 3 ? '#ff4a5e' : '#8dfcff'; g.fillStyle = c; bossAPoly(g, [9.5, -4.6, 15.5, -3.6, 14.6, -.2, 10.4, -.8]); g.fill(); bossAPoly(g, [19, -3.4, 24, -1.8, 23, .6, 19.6, 0]); g.fill(); g.fillStyle = '#fff'; g.fillRect(12, -3, 1.6, 1.6); g.fillRect(21, -2, 1.4, 1.4); glow(g, 16, -2, 16, c, .7); } g.restore();
  const op = st === 3 || st === 9, fx = op ? -9 : st === 5 ? 15 : -4, fyy = op ? -25 : -31 + ayn; if (st === 6 || st === 4) glow(g, fx, fyy - 24, 26, C[2], .7 * Math.min(1, tm * 3)); bossAPut(g, 'geFist' + ph, st === 7 && tm < .35 ? 14 : fx, fyy, an - .05, .84, .84, fl); g.restore();
  if (o > .3) bossAStars(g, cx + d * 20, gy - 36, 13, t, o); if (st === 5 && tm < .4) { const q = tm / .4; g.globalAlpha = 1 - q; g.strokeStyle = C[3]; g.lineWidth = 3 * (1 - q); bossAEll(g, cx, gy, 20 + q * 50, 5 + q * 9); g.stroke(); g.globalAlpha = 1; }
  if (ph > 1) glow(g, cx, gy - 26, 40, C[2], .1 + pulse * .1 * (ph - 1)); if (e.dying) bossADieFx(g, e, cx, gy - 26, '#ff8af0', t);
};
bossAPart('gdDrop', 22, 30, 11, 14, g => { const C = GE_C[2]; bossACry(g, -3.6, -6, Math.PI + .2, 11, 2.6, C, 1.6); bossACry(g, 3.6, -6, Math.PI - .2, 12, 2.6, C, 1.6); bossACry(g, 0, -8, Math.PI, 21, 4.4, C, 2); });
DRAW.geoDrop = (g, e, W, x, y, t) => {
  const cx = x + 6, k = clamp(e.tm / e.warn, 0, 1); if (e.st) { for (let i = 3; i > 0; i--) { g.globalAlpha = .16 * (4 - i); bossAPut(g, 'gdDrop', cx, y + 9 - i * 9); } g.globalAlpha = 1; glow(g, cx, y + 9, 20, '#ff5fae', .55); bossAPut(g, 'gdDrop', cx, y + 9); light(cx, y + 9, 34, '#ff6cb0', .7); }
  else { const j = Math.sin(t * 70 + e.id) * k * 1.4; glow(g, cx, y + 8, 10 + k * 12, '#ff5fae', .3 + k * .5); bossAPut(g, 'gdDrop', cx + j, y + 2 + k * 5, 0, .45 + k * .55); light(cx, y + 9, 26, '#ff6cb0', .4 + k * .3); g.fillStyle = '#ffd0ea'; for (let i = 0; i < 3; i++) { const q = (t * 1.8 + i / 3) % 1; g.globalAlpha = (1 - q) * k; g.fillRect(cx - 4 + i * 4, y + 14 + q * 34, 1.2, 2.4); } }
  g.globalAlpha = .35 + .4 * k + (k > .7 ? .25 * Math.sin(t * 40) : 0); g.strokeStyle = '#ff5a7a'; g.lineWidth = 1.5; bossAEll(g, cx, e.gy - 1, 16 - k * 8, 3.6 - k * 1.4); g.stroke(); g.globalAlpha *= .5; g.fillStyle = '#ff5a7a'; g.fill(); g.globalAlpha = 1; light(cx, e.gy - 2, 18, '#ff5a7a', .35 * k);
};
bossAPart('gdSpike', 30, 34, 15, 31, g => { const C = ['#7a0c34', '#e0285a', '#ff6f8e', '#ffe2e0']; bossACry(g, -6, 0, -.42, 14, 3, C, 1.7); bossACry(g, 6, 0, .4, 16, 3.2, C, 1.7); bossACry(g, 0, 1, 0, 26, 4.6, C, 2); });
DRAW.geoSpike = (g, e, W, x, y, t) => {
  const cx = x + 6, gy = y + 22, k = clamp(e.tm / e.warn, 0, 1), q = e.tm - e.warn; if (!e.st) { g.globalAlpha = .3 + .7 * k; const w = 5 + k * 3; bossALine(g, 'rgba(255,60,100,.55)', 2.8 + k * 1.4, cx - w, gy - .5, cx - 1, gy - 1.6, cx + 2, gy, cx + w, gy - 1); bossALine(g, '#ffd2dc', 1, cx - w, gy - .5, cx - 1, gy - 1.6, cx + 2, gy, cx + w, gy - 1); g.globalAlpha = 1; glow(g, cx, gy, 8 + k * 9 + (e.warn - e.tm < .14 ? 6 : 0), '#ff3c6a', .35 + k * .45); light(cx, gy, 20, '#ff5a7a', .3 + k * .3); return; }
  const h = e.st === 1 ? 1 + .25 * Math.max(0, 1 - q / .1) - (1 - Math.min(1, q / .045)) : 1 - bossAEase((q - .42) / .2); g.beginPath(); g.rect(cx - 16, gy - 48, 32, 49); g.clip(); glow(g, cx, gy - 8, 24, '#ff3c6a', .5 * h); bossAPut(g, 'gdSpike', cx, gy + 2, 0, .92 * (e.sz || 1), Math.max(.01, h * (e.sz || 1))); light(cx, gy - 10, 34, '#ff5a7a', .6 * h);
};
bossAPart('gdBit', 16, 16, 8, 8, g => { bossAPoly(g, [0, -6, 4.6, -1, 2.4, 5.4, -3.4, 4.6, -4.8, -1.6]); bossAInk(g, bossALin(g, 0, -6, 0, 5, '#ffe2e0', '#ff5a7a', '#a01440'), GE_E, 1.8); g.fillStyle = 'rgba(255,255,255,.8)'; bossAPoly(g, [0, -5, 1, -1, -3.4, -1.4]); g.fill(); });
DRAW.geoBit = (g, e, W, x, y, t) => { for (let i = 2; i > 0; i--) { g.globalAlpha = .2 * (3 - i); bossAPut(g, 'gdBit', x + 4 - e.vx * .02 * i, y + 4 - e.vy * .02 * i, t * 11); } g.globalAlpha = 1; glow(g, x + 4, y + 4, 14, '#ff4a78', .7); bossAPut(g, 'gdBit', x + 4, y + 4, t * 11 + e.id); light(x + 4, y + 4, 26, '#ff6a8a', .7); };

// ============================================================================ 3 · TEMPEST ROC — a thunderhead with wings
const RO_E = '#120e30', RO_F = ['#211b52', '#3a3490', '#5f5cd0', '#a7a9ff'], RO_D = ['#17133c', '#272366', '#3f3b94', '#6d6cc4'];
const RO_T = [null, ['#a7a9ff', '#e4e6ff'], ['#7de8ff', '#f2ffff'], ['#ffb46a', '#fff6d8']];              // feather tips charge up per phase
const bossAFeather = (g, x, y, r, l, w, C, tip) => {
  g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(-w * .5, 0); g.bezierCurveTo(-w * 1.1, l * .4, -w * .9, l * .8, 0, l); g.bezierCurveTo(w * .9, l * .75, w * .9, l * .35, w * .5, 0); g.closePath();
  bossAInk(g, bossALin(g, 0, 0, 0, l, C[0], C[1], C[2], tip[0]), RO_E, 1.7); g.strokeStyle = 'rgba(230,232,255,.45)'; g.lineWidth = .7; g.beginPath(); g.moveTo(0, 1); g.lineTo(0, l * .86); g.stroke();
  g.fillStyle = tip[1]; g.globalAlpha = .8; g.beginPath(); g.moveTo(0, l - .4); g.quadraticCurveTo(-w * .6, l * .86, -w * .3, l * .78); g.quadraticCurveTo(0, l * .88, w * .4, l * .8); g.quadraticCurveTo(w * .5, l * .9, 0, l - .4); g.fill(); g.restore();
};
for (let ph = 1; ph <= 3; ph++) for (const far of [0, 1]) {
  const C = far ? RO_D : RO_F, tip = far ? [mix(RO_T[ph][0], '#201a50', .45), mix(RO_T[ph][1], '#201a50', .4)] : RO_T[ph], q = (far ? 'F' : '') + ph;
  bossAPart('roArm' + q, 62, 44, 52, 12, g => {            // inner wing, lies along -x, feathers hang +y
    for (let i = 0; i < 6; i++) bossAFeather(g, -30 + i * 5.2, 1, .28 - i * .07, 25 - i * 1.2, 4.6, C, tip); for (let i = 0; i < 6; i++) bossAFeather(g, -31 + i * 5.6, -1, .2 - i * .05, 14, 4, [C[1], C[1], C[2]], [C[3], C[3]]);
    g.beginPath(); g.moveTo(1, -6); g.quadraticCurveTo(-14, -9, -34, -4); g.quadraticCurveTo(-39, 0, -33, 3); g.quadraticCurveTo(-14, 1, 0, 6.5); g.quadraticCurveTo(8, 7, 7.5, 0); g.quadraticCurveTo(7, -5.5, 1, -6); g.closePath(); bossAInk(g, bossALin(g, 0, -7, 0, 5, C[3], C[2], C[1]), RO_E, 2.2); g.fillStyle = 'rgba(255,255,255,.22)'; bossAEll(g, -15, -4.4, 15, 1.4, .02); g.fill();
  });
  bossAPart('roHand' + q, 72, 62, 62, 14, g => {           // outer wing: fan of long primaries
    for (let i = 0; i < 6; i++) bossAFeather(g, -4 - i * 1.6, 1 - i * .6, .12 + i * .27, 30 + i * 1.6, 4.3, C, tip); for (let i = 0; i < 4; i++) bossAFeather(g, -3 - i * 2, 0, .2 + i * .33, 14, 4, [C[1], C[1], C[2]], [C[3], C[3]]);
    bossABlob(g, [5, -4, -6, -6, -13, -3, -12, 2, -4, 4, 5, 4]); bossAInk(g, bossALin(g, 0, -6, 0, 4, C[3], C[2]), RO_E, 2);
  });
}
for (let ph = 1; ph <= 3; ph++) {
  const tip = RO_T[ph];
  bossAPart('roTail' + ph, 46, 34, 42, 15, g => { for (const [r, l] of [[1.98, 30], [1.18, 30], [1.8, 35], [1.36, 35], [1.58, 38]]) bossAFeather(g, 0, 0, r, l, 5, RO_F, tip); });
  bossAPart('roBody' + ph, 62, 44, 32, 23, g => {          // storm-cloud breast, dark mantle
    bossABlob(g, [-26, -3, -14, -13, 4, -16, 20, -13, 25, -2, 19, 10, 4, 16, -14, 11]); bossAInk(g, bossALin(g, 0, -15, 0, 15, RO_F[1], RO_F[2], '#c3c2f4', '#8f88d6'), RO_E, 2.8); g.save(); g.clip();
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const x = 24 - i * 6.4 + (r & 1) * 3, y = 11 - r * 5.6; g.beginPath(); g.moveTo(x + 4, y - 4); g.quadraticCurveTo(x + 2, y + 4, x - 5, y + 3); g.quadraticCurveTo(x - 4, y - 3, x + 4, y - 4); g.fillStyle = mix(['#efeaff', '#d5d2ff', '#a4a2ea', '#7370cc'][r], '#5a50b0', hash2(i, r) * .35); g.fill(); g.strokeStyle = 'rgba(40,30,100,.35)'; g.lineWidth = .7; g.stroke(); }
    g.fillStyle = RO_F[0]; g.beginPath(); g.moveTo(-30, -6); g.quadraticCurveTo(-4, -4, 22, -9); g.lineTo(24, -20); g.lineTo(-30, -20); g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = i & 1 ? RO_F[1] : RO_F[2]; bossAEll(g, 18 - i * 5, -8.4 + (i & 1), 4.4, 2.6, .25); g.fill(); } g.strokeStyle = 'rgba(190,195,255,.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-22, -7); g.quadraticCurveTo(-6, -15, 16, -12.6); g.stroke();
    if (ph > 1) for (const p of [[-14, 6, -7, 3, -8, 8, 0, 5, -1, 10, 8, 7], [6, -2, 11, 1, 9, 4, 16, 3]].slice(0, ph - 1)) { bossALine(g, rgba(tip[0], .6), 2.6, ...p); bossALine(g, tip[1], 1, ...p); } g.restore();
  });
  bossAPart('roHead' + ph, 48, 40, 20, 24, g => {          // hooked beak, lightning crest. pivot = neck
    for (const [r, l] of [[2.55, 17 + ph], [2.05, 19 + ph * 1.5], [1.6, 15 + ph]]) bossAFeather(g, 0, -7, r, l, 3.4, RO_F, tip);
    bossABlob(g, [-9, 6, -10, -5, -2, -14, 8, -13, 13, -6, 11, 3, 4, 8]); bossAInk(g, bossALin(g, 0, -13, 0, 8, RO_F[2], RO_F[1], '#8f8ce0'), RO_E, 2.6);
    g.fillStyle = '#efeaff'; bossABlob(g, [-6, 5, -5, -1, 4, -1, 10, 0, 8, 6, 1, 8]); g.fill();
    g.beginPath(); g.moveTo(8, -8); g.quadraticCurveTo(18, -10, 24, -1); g.quadraticCurveTo(25.5, 5, 22, 8.4); g.quadraticCurveTo(21, 3, 9, 3.4); g.closePath(); bossAInk(g, bossALin(g, 10, -9, 16, 7, '#ffe08a', '#ffab2e', '#c45a12'), RO_E, 2.2); bossALine(g, 'rgba(255,255,255,.7)', 1, 11, -6.2, 17, -5.8, 21.6, -1.6); bossALine(g, RO_E, 1.2, 9, .4, 16, -.6, 21, 1.8); g.fillStyle = RO_E; bossAEll(g, 13.4, -4, 1, .8); g.fill();
    bossAPoly(g, [-2, -8.6, 10.5, -5.4, 9.6, -2.2, -1, -3.4]); g.fillStyle = RO_E; g.fill(); bossAPoly(g, [-4, -11, 12, -7.2, 10.8, -5, -2, -7.6]); bossAInk(g, RO_F[3], RO_E, 1);
  });
}
bossAPart('roJaw', 18, 12, 4, 4, g => { g.beginPath(); g.moveTo(-1, -1.6); g.quadraticCurveTo(8, -1.4, 11, .6); g.quadraticCurveTo(6, 4.6, -1, 3); g.closePath(); bossAInk(g, bossALin(g, 0, -1, 0, 4, '#ff9c2a', '#b04c10'), RO_E, 1.8); });
bossAPart('roClaw', 18, 24, 8, 4, g => { bossALine(g, RO_E, 5, 0, 0, 1, 8); bossALine(g, '#e8952a', 3, 0, 0, 1, 8); for (const [a, l] of [[-.6, 8], [0, 9], [.7, 8]]) { g.save(); g.translate(1, 8); g.rotate(a); g.beginPath(); g.moveTo(-1.8, 0); g.quadraticCurveTo(-2.4, l * .6, 1.6, l); g.quadraticCurveTo(1.4, l * .5, 1.8, 0); g.closePath(); bossAInk(g, bossALin(g, 0, 0, 0, l, '#ffb84a', '#fff2cc'), RO_E, 1.5); g.restore(); } });
// jagged arc, re-rolled 20×/s
function bossABolt(g, x0, y0, x1, y1, amp, n, seed, t, col, w) {
  const k = Math.floor(t * 20) + seed * 17, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1; g.beginPath(); g.moveTo(x0, y0); for (let i = 1; i < n; i++) { const o = (hash2(i + seed * 31, k) - .5) * 2 * amp; g.lineTo(x0 + dx * i / n - dy / L * o, y0 + dy * i / n + dx / L * o); } g.lineTo(x1, y1);
  g.lineJoin = 'round'; g.lineCap = 'round'; const a = g.globalAlpha; g.globalAlpha = a * .45; g.strokeStyle = col; g.lineWidth = w * 3.4; g.stroke(); g.globalAlpha = a; g.strokeStyle = '#fff'; g.lineWidth = w; g.stroke();
}
function bossAWing(g, q, x, y, a, h, s, fl) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, a < -.1 ? s * .8 : s); bossAPut(g, 'roHand' + q, -33, -1, h, 1, 1, fl); bossAPut(g, 'roArm' + q, 0, 0, 0, 1, 1, fl); g.restore(); }
DRAW.bossRoc = (g, e, W, x, y, t) => {
  bossAWarm('ro rd rg em ha ra');
  const ph = e.ph || 1, tip = RO_T[ph], d = e.dir || -1, st = e.dying ? 12 : W.arena === 0 ? 13 : e.st, tm = Math.max(0, e.tm), fl = bossAFl(e), cx = x + 23 + bossAQuake(e), cy = y + 15, A = arenaOf(W), gy = A ? A.y1 - 3 * T : y + 28, zap = !e.dying && W.arena === 1 && rocZap(e);
  // ---- weather thickens with each phase
  if (ph > 1) { const k = e.dying ? 1 - bossAEase(e.dT / 1.6) : 1; bossADim(g, '#1a1450', (ph === 2 ? .2 : .36) * k * bossAEase((e.hitT > 0 && e.hp > 4.5 ? 1.1 - e.hitT : 1))); bossARedraw(g, W, 'roc', t);
    if (ph === 3 && V.fx > 1) { const wx = st === 6 ? -e.side * .9 : .22; g.globalAlpha = .34 * k; g.strokeStyle = '#cfe0ff'; g.lineWidth = .8; g.beginPath(); for (let i = 0; i < 46; i++) { const yy = V.y + ((hash2(i, 1) * 260 + t * 420) % 260), xx = V.x + ((hash2(i, 2) * 560 + t * 420 * wx) % 560 + 560) % 560 - 30; g.moveTo(xx, yy); g.lineTo(xx - wx * 15, yy - 14); } g.stroke(); g.globalAlpha = 1; } }
  bossAShadow(g, cx, gy, 26 * (1 - clamp((gy - y - 28) / 220, 0, .6)), .28);
  if (st === 3 && e.lk) { const k = bossAEase(tm / .25); for (let i = 1; i < 16; i++) { const [px, py] = rocPath(e, i / 16), b = .5 + .5 * Math.sin(t * 14 - i * .9); g.globalAlpha = k * (.35 + .5 * b); g.fillStyle = '#ff5a3c'; bossAEll(g, px + 23, py + 15, 2 + b, 2 + b); g.fill(); g.fillStyle = '#ffe2c8'; bossAEll(g, px + 23, py + 15, 1, 1); g.fill(); } }   // the dive, announced
  g.globalAlpha = bossAFade(e);
  // ---- pose
  let a = .55, h = .1, r = 0, hd = 0, jaw = .1, legs = .9, by = 0, bo = 1; const f = t * (st === 1 || st === 11 ? 15 : 8.5), fs = Math.sin(f);
  if (st === 0 || st === 10 || st === 7) { a = .62 + fs * .62; h = -Math.cos(f) * .4; by = -Math.sin(f + .6) * 2.4; }
  else if (st === 1) { a = 1.25 + Math.sin(t * 40) * .06; h = .25; hd = .25; jaw = .3; } else if (st === 2) { a = .42 + Math.sin(t * 6) * .06; h = -.12; r = .06; hd = .3; jaw = .3; }
  else if (st === 3) { if (e.lk) { a = 1.45 + Math.sin(t * 46) * .05; h = .4; r = -.28; hd = .55; jaw = .5; legs = -.2; } else { a = .62 + fs * .7; h = -Math.cos(f) * .4; } }
  else if (st === 4) { const s = clamp(e.vy / 300, -.75, .75); a = .2 + Math.max(0, -s) * .5; h = -.18 - Math.max(0, s) * .25; r = s * .75; hd = -s * .3; jaw = .45; legs = -.7; }
  else if (st === 5) { a = 1.3 + Math.sin(t * 30) * .05; h = .4; r = -.35; hd = .35; legs = -.3; } else if (st === 6) { const q = t * 13; a = .55 + Math.sin(q) * 1.0; h = -Math.cos(q) * .55; r = -.38 + Math.sin(q) * .06; hd = .35; jaw = .55; legs = -.5; by = -Math.sin(q + .6) * 3; }
  else if (st === 8) { a = .8 + Math.sin(t * 11) * .5; h = -.2; r = .1; hd = .3; jaw = .3; } else if (st === 9) { const p = Math.sin(t * 5.5); a = -.16 + p * .05; h = .06; r = .02; hd = .5 + Math.sin(t * 2.7) * .1; jaw = .45 + p * .12; legs = 1.2; by = -2 + p * .7; bo = 1 + p * .025; }
  else if (st === 11) { a = .75 + fs * .8; h = -Math.cos(f) * .4; r = Math.sin(t * 24) * .1; jaw = .6; } else if (st === 12) { a = .4 + Math.sin(t * 23) * .5; h = Math.sin(t * 19) * .4; r = Math.sin(t * 13) * .16; hd = -.5; jaw = .7; legs = .3; }
  else if (st === 13) { a = .02 + Math.sin(t * 1.5) * .02; h = -.05; r = .05; hd = .62 + Math.sin(t * 1.5) * .03; jaw = 0; legs = 1.2; by = -1 + Math.sin(t * 1.5) * .5; bo = 1 + Math.sin(t * 1.5) * .02; }
  g.save(); g.translate(cx, cy + by); g.scale(d, 1); g.rotate(r);
  bossAWing(g, 'F' + ph, 5, -8, a + .22, h * .8, .84, fl); const ly = st === 9 || st === 13 ? -by - 2 : 8, la = ly < 8 ? -r : legs * .8 - .5; bossAPut(g, 'roClaw', 1, ly, la, .9, .9, fl);
  bossAPut(g, 'roTail' + ph, -19, 0, Math.sin(t * 3) * .1 - r * .3 + (st === 9 ? .25 : 0), .95, .95, fl); bossAPut(g, 'roClaw', -6, ly, la, 1, ly < 8 ? .9 : 1, fl);
  bossAPut(g, 'roBody' + ph, 0, 0, 0, bo, 2 - bo, fl);
  const ek = st === 9 || st === 12 ? 1 : st === 4 || st === 6 ? .82 : st === 5 || st === 8 ? .7 : st === 3 && e.lk ? .7 : 0; 
  g.save(); g.translate(18, -6 + (st === 9 ? 3 : 0)); g.rotate(hd - r * .5); bossAPut(g, 'roJaw', 8, 3, jaw, 1, 1, fl); if (st === 9) { g.strokeStyle = '#ff7a9a'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(11, 4); g.quadraticCurveTo(15, 7, 14, 11 + Math.sin(t * 5.5) * 1.4); g.stroke(); }
  bossAPut(g, 'roHead' + ph, 0, 0, 0, 1, 1, fl); if (st === 9 || st === 12) { g.strokeStyle = '#ffe9a8'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 14; i++) { const q = i * .8 + t * 7, rr = i * .17; g.lineTo(5 + Math.cos(q) * rr, -5.4 + Math.sin(q) * rr); } g.stroke(); }
  else if (st === 13) bossALine(g, '#a7a9ff', 1.1, 1.4, -5, 4.6, -3.8, 8.6, -4); else if ((t * .29 % 1) < .97) { const c = ph === 3 || st === 3 || st === 4 ? '#ff5a2c' : '#ffd84a'; g.fillStyle = c; bossAPoly(g, [.6, -7.2, 9, -5.2, 8.4, -2.8, 1.4, -3.8]); g.fill(); g.fillStyle = '#fff'; bossAEll(g, 6, -4.9, 1.1, 1.3); g.fill(); glow(g, 5, -5, st === 3 && e.lk ? 15 + 6 * Math.sin(t * 24) : 9, c, .75); } g.restore();
  bossAWing(g, ph, -2, -9, a, h, 1, fl); if (ek) bossAEmber(g, -5, st === 9 ? -20 : -18, ek * .95, t);
  if (zap || st === 7) { const n = st === 7 || st === 10 ? 5 : 3; for (let i = 0; i < n; i++) if (hash2(i, Math.floor(t * 9)) > (n > 3 ? .15 : .35)) { const p = hash2(i + 3, Math.floor(t * 9)) * TAU, q = p + 1.2 + hash2(i, 7); bossABolt(g, Math.cos(p) * 24, -3 + Math.sin(p) * 15, Math.cos(q) * 27, -5 + Math.sin(q) * 18, 4, 5, i + e.id, t, '#4fd8ff', .9); } glow(g, 0, -6, n > 3 ? 46 : 32, '#5fdcff', n > 3 ? .5 : .28); light(cx, cy, n > 3 ? 100 : 60, '#7de8ff', n > 3 ? .7 : .35); }
  g.restore();
  if (st === 6) { g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const q = (t * (1.1 + hash2(i, 3) * .5) + hash2(i, 1)) % 1, yy = gy - 6 - hash2(i, 5) * 130, xx = cx - e.side * (20 + q * 420), l = 20 + hash2(i, 8) * 34; g.globalAlpha = .5 * Math.sin(q * 3.14) * Math.min(1, tm * 3, (3.4 - tm) * 3); g.lineWidth = 1 + hash2(i, 6) * 1.2; g.beginPath(); g.moveTo(xx, yy); g.bezierCurveTo(xx + e.side * l * .4, yy - 4, xx + e.side * l * .7, yy + 4, xx + e.side * l, yy); g.stroke(); } g.globalAlpha = 1; }   // the wind you can see
  if (st === 13) bossAZzz(g, cx + d * 26, cy - 14, t); if (st === 9) { bossAStars(g, cx + d * 20, cy - 20, 12, t); for (let i = 0; i < 2; i++) { const q = (t * .9 + i * .5) % 1; g.globalAlpha = (1 - q) * .8; g.fillStyle = '#cfe8ff'; bossAEll(g, cx + d * 30 + q * d * 6, cy - 8 + q * q * 16, 1.3, 2); g.fill(); } g.globalAlpha = 1; }
  if (st === 4) { g.globalAlpha = .4; g.strokeStyle = tip[1]; g.lineWidth = 1.2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx - e.vx * .06 - i * d * 5, cy - 14 + i * 7 - e.vy * .06); g.lineTo(cx - e.vx * .17 - i * d * 7, cy - 14 + i * 7 - e.vy * .17); g.stroke(); } g.globalAlpha = 1; }
  if (e.dying) bossADieFx(g, e, cx, cy, '#8fdcff', t);
};
// a quill turned weapon: split vanes, bone shaft, white-hot nib (points down)
const bossAQuill = g => {
  g.beginPath(); g.moveTo(0, 24); g.quadraticCurveTo(-3, 19, -4.6, 13); g.lineTo(-2.6, 13.6); g.lineTo(-6.2, 6.4); g.lineTo(-3.4, 7.6); g.quadraticCurveTo(-7, 0, -5.6, -5); g.quadraticCurveTo(-2.4, -3, 0, 1); g.quadraticCurveTo(2.4, -3, 5.6, -5); g.quadraticCurveTo(7, 1, 3.8, 9.6); g.lineTo(6, 9); g.quadraticCurveTo(4.4, 17, 0, 24); g.closePath();
  bossAInk(g, bossALin(g, 0, -5, 0, 24, '#4a1a5e', '#a82a4e', '#ff5a34', '#ffd27a'), RO_E, 2); g.fillStyle = 'rgba(255,190,160,.35)'; g.beginPath(); g.moveTo(0, 22); g.quadraticCurveTo(-3, 17, -4, 13); g.quadraticCurveTo(-5.4, 4, -5, -3); g.quadraticCurveTo(-2, 0, 0, 3); g.fill();
  for (let i = 0; i < 4; i++) { bossALine(g, 'rgba(60,10,40,.5)', .7, 0, 5 + i * 3.6, -4, 1.5 + i * 3.6); bossALine(g, 'rgba(60,10,40,.5)', .7, 0, 5 + i * 3.6, 4, 1.5 + i * 3.6); } bossALine(g, '#fff0dc', 1.3, 0, -6, 0, 21); bossAPoly(g, [-1.8, 18, 1.8, 18, 0, 24.6]); g.fillStyle = '#fffbe8'; g.fill();
};
bossAPart('rdFeather', 20, 36, 10, 8, bossAQuill);
DRAW.rocDart = (g, e, W, x, y, t) => {
  const cx = x + 4; if (e.st === 0) { const k = clamp(e.tm / e.hang, 0, 1); glow(g, cx, y + 10, 14, '#ff6a3c', .4 + k * .4); bossAPut(g, 'rdFeather', cx, y - 2, (1 - bossAEase(k * 1.6)) * 1.3 + Math.sin(t * 60) * .06 * k, .6 + k * .4); g.globalAlpha = .28 * k; g.strokeStyle = '#ff5a3c'; g.lineWidth = 1.2; g.setLineDash([4, 5]); g.lineDashOffset = -t * 40; g.beginPath(); g.moveTo(cx, y + 24); g.lineTo(cx, e.gy); g.stroke(); g.setLineDash([]); g.globalAlpha = .7 * k; bossAEll(g, cx, e.gy - 1, 7, 2); g.stroke(); g.globalAlpha = 1; }
  else if (e.st === 1) { for (let i = 3; i > 0; i--) { g.globalAlpha = .15 * (4 - i); bossAPut(g, 'rdFeather', cx, y - 2 - i * 8, 0, 1 - i * .08, 1); } g.globalAlpha = 1; glow(g, cx, y + 14, 16, '#ff6a3c', .7); bossAPut(g, 'rdFeather', cx, y - 2); light(cx, y + 12, 26, '#ff8a4c', .5); }
  else { g.globalAlpha = 1 - e.tm / .45; bossAPut(g, 'rdFeather', cx, y - 2, Math.sin(e.tm * 60) * .12 * (1 - e.tm * 2)); g.globalAlpha = 1; }
};
bossAPart('rgBlade', 46, 30, 26, 15, g => { for (const [y, r] of [[-3, -.42], [3, .42], [0, 0]]) { g.save(); g.translate(-8, y); g.rotate(-Math.PI / 2 + r); g.scale(.86, .86); bossAQuill(g); g.restore(); } });
DRAW.rocGale = (g, e, W, x, y, t) => {
  const cx = x + 9, cy = y + 4.5, dd = e.dir; if (!e.st) { const k = clamp(e.tm / e.warn, 0, 1), b = .5 + .5 * Math.sin(t * 26); g.globalAlpha = .55 * k; g.strokeStyle = '#ff5a3c'; g.lineWidth = 1.4; g.setLineDash([7, 6]); g.lineDashOffset = -t * 60 * dd; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + dd * 150 * k, cy); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; glow(g, cx, cy, 14 + b * 7, '#ff5a3c', .7); g.fillStyle = b > .5 ? '#fff0d8' : '#ff5a3c'; for (let i = 0; i < 2; i++) { bossAPoly(g, [cx + dd * (3 + i * 7), cy - 5, cx + dd * (9 + i * 7), cy, cx + dd * (3 + i * 7), cy + 5]); g.fill(); } light(cx, cy, 30, '#ff7a4c', .5); return; }
  g.globalAlpha = .35; g.strokeStyle = '#ffd8b8'; g.lineWidth = 1.4; for (const o of [-3, 0, 3]) { g.beginPath(); g.moveTo(cx - dd * 14, cy + o); g.lineTo(cx - dd * (34 + Math.abs(o) * 4), cy + o); g.stroke(); } g.globalAlpha = 1; glow(g, cx, cy, 20, '#ff6a3c', .55); bossAPut(g, 'rgBlade', cx, cy + Math.sin(t * 20) * .8, 0, dd, Math.cos(t * 16) * .35 + .85); light(cx, cy, 30, '#ff8a4c', .5);
};
DRAW.rocBolt = (g, e, W, x, y, t) => {
  const cx = x + 9, gy = y + e.h, k = clamp(e.tm / e.warn, 0, 1), q = e.tm - e.warn;
  if (!e.st) { const b = .5 + .5 * Math.sin(t * (12 + k * 26)); g.globalAlpha = (.1 + .14 * k) * (.6 + .4 * b); g.fillStyle = '#ff7a3c'; g.fillRect(x, y, 18, e.h); g.globalAlpha = .3 + .5 * k; g.strokeStyle = '#ff6a3c'; g.lineWidth = 1.3; g.setLineDash([5, 7]); g.lineDashOffset = -t * 70; g.beginPath(); g.moveTo(x, y); g.lineTo(x, gy); g.moveTo(x + 18, y); g.lineTo(x + 18, gy); g.stroke(); g.setLineDash([]); g.globalAlpha = .6 + .4 * b; g.lineWidth = 1.8; bossAEll(g, cx, gy - 1, 14 - k * 4, 3.4 - k); g.stroke(); g.globalAlpha = 1; if (k > .6) bossABolt(g, cx, gy, cx + (hash2(e.id, Math.floor(t * 20)) - .5) * 14, gy - 26 * (k - .5) * 2, 4, 5, e.id, t, '#ff9a4c', .8); glow(g, cx, gy - 2, 10 + k * 14, '#ff7a3c', .3 + .4 * k); light(cx, gy - 4, 30, '#ff8a4c', .4); return; }
  const f = e.st === 1 ? 1 : 1 - clamp((q - .2) / .3, 0, 1); g.globalAlpha = f; if (e.st === 1) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .2; g.fillStyle = '#ffa45a'; g.fillRect(x - 3, y, 24, e.h); g.restore(); }
  if (e.st === 1) { bossABolt(g, cx, y, cx - 1, gy, 6, 9, e.id + 1, t, '#ff8a3c', 1.1); bossABolt(g, cx, y, cx, gy, 8, 11, e.id, t, '#ff8a3c', 3); } else bossABolt(g, cx, y, cx, gy, 5, 11, e.id, t, '#ff8a3c', f); g.globalAlpha = 1; glow(g, cx, gy - 6, 34 * f, '#ffd8a0', .9 * f); light(cx, gy - 30, 130, '#ffe0b0', .9 * f);
  g.strokeStyle = '#fff'; g.globalAlpha = f; g.lineWidth = 2.4 * f; bossAEll(g, cx, gy, 8 + q * 60, 2 + q * 10); g.stroke(); g.globalAlpha = 1;
};

// ============================================================================ 4 · SLAGMAW — a furnace that learned to be hungry
const SL_E = '#0b0608', SL_I = ['#1d171f', '#3b323f', '#665a69', '#a99db0'], SL_H = ['#5a1206', '#d2400c', '#ff9a2c', '#fff0b4'];   // iron, heat
const bossARivet = (g, x, y, r = 1.3) => { g.fillStyle = SL_E; bossAEll(g, x, y + .4, r + .5, r + .5); g.fill(); g.fillStyle = SL_I[3]; bossAEll(g, x, y, r, r); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; bossAEll(g, x - r * .3, y - r * .35, r * .35, r * .35); g.fill(); };
for (let ph = 1; ph <= 3; ph++) {
  bossAPart('slShell' + ph, 116, 96, 58, 22, g => {        // riveted boiler carapace. pivot = top centre of the hitbox
    for (const [x, h, w] of [[-37, 21, 5.5], [-27, 26, 5], [27, 26, 5], [37, 21, 5.5]]) { const b = 22 - Math.abs(x) * .1; bossAPoly(g, [x - w, b, x - w * .85, b - h, x + w * .85, b - h, x + w, b]); bossAInk(g, bossALin(g, x - w, 0, x + w, 0, SL_I[1], SL_I[2], SL_I[0]), SL_E, 2.4); bossAPoly(g, [x - w * 1.15, b - h - 1, x - w * 1.15, b - h + 3.4, x + w * 1.15, b - h + 3.4, x + w * 1.15, b - h - 1]); bossAInk(g, bossALin(g, x - w, 0, x + w, 0, '#6a3a1a', '#e8a048', '#7a4418'), SL_E, 1.6); }   // exhaust stacks
    g.beginPath(); g.moveTo(-16, 1); g.bezierCurveTo(-40, 4, -52, 24, -50, 44); g.bezierCurveTo(-48, 60, -34, 70, 0, 70); g.bezierCurveTo(34, 70, 48, 60, 50, 44); g.bezierCurveTo(52, 24, 40, 4, 16, 1); g.quadraticCurveTo(0, 5, -16, 1); g.closePath(); bossAInk(g, bossALin(g, 0, 0, 0, 70, SL_I[3], SL_I[2], SL_I[1], '#4a2018', '#c2410f'), SL_E, 3);
    g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.moveTo(-42, 26); g.bezierCurveTo(-36, 9, -20, 5, -10, 6); g.bezierCurveTo(-24, 11, -34, 20, -37, 32); g.closePath(); g.fill();
    for (const s of [-1, 1]) { g.lineWidth = 1.5; g.strokeStyle = SL_E; g.beginPath(); g.moveTo(s * 15, 2); g.bezierCurveTo(s * 27, 16, s * 31, 40, s * 28, 72); g.stroke(); g.strokeStyle = 'rgba(200,185,210,.35)'; g.lineWidth = .8; g.beginPath(); g.moveTo(s * 15 - 1.4, 3); g.bezierCurveTo(s * 27 - 1.4, 16, s * 31 - 1.4, 40, s * 28 - 1.4, 72); g.stroke(); for (let i = 0; i < 5; i++) bossARivet(g, s * (24.5 + Math.sin(i * .8) * 5 + (i > 1 ? 1 : -2)) + s * 4.6, 12 + i * 10); }
    g.fillStyle = bossALin(g, 0, 8, 0, 15, '#7a4a20', '#e0a050', '#6a3812'); g.beginPath(); g.moveTo(-60, 26); g.quadraticCurveTo(0, 4, 60, 26); g.lineTo(60, 32); g.quadraticCurveTo(0, 10, -60, 32); g.fill(); g.strokeStyle = SL_E; g.lineWidth = 1.3; g.stroke(); for (let i = -4; i <= 4; i++) bossARivet(g, i * 11, 18.2 + i * i * .62, 1.1);      // brass brow band
    g.fillStyle = bossARad(g, 0, 76, 46, 'rgba(255,150,40,.75)', 'rgba(255,90,20,.3)', 'rgba(255,60,10,0)'); g.fillRect(-60, 20, 120, 60);
    const cr = [[-46, 40, -39, 44, -41, 51, -34, 56], [44, 30, 38, 36, 41, 43, 35, 48], [-30, 8, -27, 14, -32, 19, -30, 24], [20, 60, 27, 57, 33, 62], [34, 14, 29, 20, 33, 25]].slice(0, [0, 0, 3, 5][ph]); for (const p of cr) { bossALine(g, SL_E, 4.4, ...p); bossALine(g, SL_H[1], 2.8, ...p); bossALine(g, SL_H[2], 1.4, ...p); bossALine(g, SL_H[3], .6, ...p); } g.restore();
  });
}
bossAPart('slHeat', 116, 96, 58, 22, g => { g.beginPath(); g.moveTo(-16, 1); g.bezierCurveTo(-40, 4, -52, 24, -50, 44); g.bezierCurveTo(-48, 60, -34, 70, 0, 70); g.bezierCurveTo(34, 70, 48, 60, 50, 44); g.bezierCurveTo(52, 24, 40, 4, 16, 1); g.closePath(); g.fillStyle = bossALin(g, 0, 0, 0, 70, 'rgba(255,120,30,.55)', 'rgba(255,70,10,.6)', 'rgba(255,170,50,.8)'); g.fill(); });
bossAPart('slHull', 96, 74, 48, 6, g => {                  // hot lower hull: ribbed skirt that vanishes into the lava
  bossAPoly(g, [-38, 0, 38, 0, 41, 20, 35, 62, -35, 62, -41, 20]); bossAInk(g, bossALin(g, 0, 0, 0, 58, SL_I[0], '#4a1c18', '#b8380c', '#ff9a2c'), SL_E, 2.8); g.save(); g.clip(); for (let i = -3; i <= 3; i++) { bossALine(g, SL_E, 2.2, i * 11.5, -2, i * 10.5, 64); bossALine(g, 'rgba(255,190,110,.35)', .9, i * 11.5 + 2, -2, i * 10.5 + 2, 64); } bossAPoly(g, [-46, 15, 46, 15, 46, 22, -46, 22]); bossAInk(g, bossALin(g, 0, 15, 0, 22, '#e0a050', '#6a3812'), SL_E, 1.8); for (let i = -4; i <= 4; i++) bossARivet(g, i * 9, 18.5, 1.1); g.restore();
});
bossAPart('slMaw', 58, 40, 29, 14, g => {                  // furnace door frame: the opening is transparent
  g.beginPath(); g.moveTo(-23, -5); g.quadraticCurveTo(0, -13, 23, -5); g.quadraticCurveTo(26, 6, 20, 15); g.quadraticCurveTo(0, 23, -20, 15); g.quadraticCurveTo(-26, 6, -23, -5); g.closePath(); g.moveTo(-18, -2.5); g.quadraticCurveTo(-20, 6, -16, 11.6); g.quadraticCurveTo(0, 17.6, 16, 11.6); g.quadraticCurveTo(20, 6, 18, -2.5); g.quadraticCurveTo(0, -8.4, -18, -2.5); g.closePath(); bossAInk(g, bossALin(g, 0, -12, 0, 20, SL_I[3], SL_I[2], SL_I[1]), SL_E, 2.4); for (let i = 0; i < 7; i++) { const a = .35 + i * .41; bossARivet(g, Math.cos(a) * 21.4, 4.6 + Math.sin(a) * 12.8, 1); }
});
bossAPart('slTeeth', 44, 22, 22, 3, g => { for (let i = -3; i <= 3; i++) { const l = 9.5 - Math.abs(i) * .8, x = i * 5.2, y = Math.abs(i) * .7 - 2; bossAPoly(g, [x - 2.5, y, x + 2.5, y, x + 1.5, y + l * .7, x, y + l, x - 1.5, y + l * .7]); bossAInk(g, bossALin(g, 0, y, 0, y + l, SL_I[2], SL_I[3], '#ffcf8a'), SL_E, 1.7); } });
bossAPart('slLid', 60, 40, 12, 28, g => {                  // iron cranium, hinge at the left rim (0,0)
  g.beginPath(); g.moveTo(-2, 2); g.bezierCurveTo(-1, -14, 11, -17, 17, -17); g.bezierCurveTo(24, -17, 35, -13, 36, 2); g.quadraticCurveTo(17, 7, -2, 2); g.closePath(); bossAInk(g, bossALin(g, 0, -16, 0, 4, SL_I[3], SL_I[2], SL_I[1]), SL_E, 2.6); g.fillStyle = bossALin(g, 0, -1, 0, 4, '#e0a050', '#6a3812'); g.beginPath(); g.moveTo(-3, -1); g.quadraticCurveTo(17, 4, 37, -1); g.lineTo(37, 3); g.quadraticCurveTo(17, 8, -3, 3); g.closePath(); bossAInk(g, g.fillStyle, SL_E, 1.4); for (const x of [2, 10, 17, 24, 32]) bossARivet(g, x, 2.6 - Math.abs(x - 17) * .06, 1); bossALine(g, 'rgba(255,255,255,.35)', 1.6, 4, -7, 8, -11.5, 14, -13.8);
  for (const [x, a, l] of [[8, -.5, 8], [17, 0, 11], [26, .5, 8]]) { g.save(); g.translate(x, -14 + Math.abs(x - 17) * .25); g.rotate(a); bossAPoly(g, [-3, 2, -1.4, -l * .6, 0, -l, 1.4, -l * .6, 3, 2]); bossAInk(g, bossALin(g, -3, 0, 3, 0, SL_I[3], SL_I[1]), SL_E, 1.6); g.restore(); }
});
bossAPart('slEye', 26, 26, 13, 13, g => { bossAEll(g, 0, 0, 9, 9); bossAInk(g, bossALin(g, 0, -9, 0, 9, '#ffd890', '#c07a2c', '#5a2c0c'), SL_E, 2.4); bossAEll(g, 0, 0, 6.2, 6.2); g.fillStyle = '#140505'; g.fill(); g.strokeStyle = SL_E; g.lineWidth = 1; g.stroke(); });
bossAPart('slBrow', 24, 14, 12, 7, g => { bossAPoly(g, [-10, -4, 9, -1, 9.6, 3.4, -9, 1.4]); bossAInk(g, bossALin(g, 0, -4, 0, 3, SL_I[3], SL_I[1]), SL_E, 1.8); });
bossAPart('slBone', 44, 20, 4, 10, g => { bossAPoly(g, [0, -5.4, 34, -4, 34, 4, 0, 5.4]); bossAInk(g, bossALin(g, 0, -5, 0, 5, SL_I[3], SL_I[2], SL_I[0]), SL_E, 2.4); bossAPoly(g, [7, -2, 28, -1.6, 28, 1.6, 7, 2]); g.fillStyle = SL_E; g.fill(); bossALine(g, '#d08a3c', 1.8, 9, 0, 26, 0); });
bossAPart('slJoint', 18, 18, 9, 9, g => { bossAEll(g, 0, 0, 6.4, 6.4); bossAInk(g, bossALin(g, 0, -6, 0, 6, '#ffcf80', '#c07a2c', '#6a3812'), SL_E, 2.4); bossARivet(g, 0, 0, 2.2); });
bossAPart('slLeg', 40, 58, 8, 22, g => { bossABlob(g, [-4, 3, 6, -14, 18, -18, 26, -8, 29, 10, 28, 32, 23, 32, 19, 10, 14, -4, 6, 8]); bossAInk(g, bossALin(g, 0, -18, 10, 32, SL_I[2], SL_I[1], '#a8380e'), SL_E, 2.6); bossAEll(g, 19, -11, 5, 5); bossAInk(g, bossALin(g, 0, -16, 0, -6, '#e0a050', '#6a3812'), SL_E, 1.8); });
bossAPart('slClaw', 58, 54, 26, 22, g => {                 // hammer pincer; striking face glows at the bottom. pivot = wrist-ish centre
  bossABlob(g, [-15, -16, 2, -21, 17, -15, 24, -2, 21, 9, 8, 5, -16, 6, -21, -5]); bossAInk(g, bossALin(g, 0, -20, 0, 8, SL_I[3], SL_I[2], SL_I[1]), SL_E, 2.8); bossALine(g, 'rgba(255,255,255,.35)', 1.8, -11, -13, 1, -17, 12, -12.5);
  bossAPoly(g, [-20, 3, 20, 3, 18, 21, -18, 21]); bossAInk(g, bossALin(g, 0, 3, 0, 21, SL_I[2], SL_I[1], '#a8320a', '#ff9a2c'), SL_E, 2.8); bossAPoly(g, [-21, 2, 21, 2, 21, 8, -21, 8]); bossAInk(g, bossALin(g, 0, 2, 0, 8, '#ffcf80', '#c07a2c', '#6a3812'), SL_E, 1.8); for (const x of [-16, -8, 0, 8, 16]) bossARivet(g, x, 5, 1.1); for (const x of [-9, 0, 9]) bossALine(g, 'rgba(11,6,8,.6)', 1.3, x, 10, x, 20);
  g.beginPath(); g.moveTo(17, -13); g.quadraticCurveTo(32, -8, 26, 8); g.quadraticCurveTo(25, -1, 15, -4); g.closePath(); bossAInk(g, bossALin(g, 16, -12, 28, 6, SL_I[3], SL_I[1]), SL_E, 2.2); bossARivet(g, 2, -8, 3);
});
bossAPart('slClawHot', 58, 54, 26, 22, g => { bossAPoly(g, [-19, 9, 19, 9, 18, 21, -18, 21]); g.fillStyle = bossALin(g, 0, 9, 0, 21, 'rgba(255,90,20,.3)', '#ffb84a', '#fff6cc'); g.fill(); });
// tongues of fire: fat teardrops, orange skin with a yellow heart
const bossATongue = (g, x, y, w, h, bend) => { g.beginPath(); g.moveTo(x - w * .32, y); g.bezierCurveTo(x - w * .75, y - h * .38, x - w * .16, y - h * .5, x + bend, y - h); g.bezierCurveTo(x + w * .2, y - h * .62, x + w * .78, y - h * .36, x + w * .32, y); g.closePath(); g.fill(); };
function bossAFlame(g, x, y, w, h, t, seed) { const n = w > 14 ? 5 : 3, q = w / n * 1.5; for (const [c, k] of [['#e8480c', 1], ['#ff9a24', .74], ['#ffe68a', .44]]) { g.fillStyle = c; for (let i = 0; i < n; i++) { const o = i / (n - 1) - .5, f = .72 + .28 * Math.sin(t * (9 + i * 2.3) + seed + i * 2.1); bossATongue(g, x + o * (w - q), y, q * (.55 + k * .45), h * f * k * (1 - Math.abs(o) * .55), Math.sin(t * 7 + i + seed) * q * .35 * k); } } }
bossAPart('puffW', 24, 24, 12, 12, g => { g.fillStyle = bossARad(g, 0, 0, 12, 'rgba(255,246,238,.9)', 'rgba(255,236,224,.55)', 'rgba(255,220,200,.16)', 'rgba(255,220,200,0)'); g.fillRect(-12, -12, 24, 24); });
bossAPart('puffD', 24, 24, 12, 12, g => { g.fillStyle = bossARad(g, 0, 0, 12, 'rgba(120,92,100,.85)', 'rgba(96,70,80,.55)', 'rgba(80,56,66,.16)', 'rgba(80,56,66,0)'); g.fillRect(-12, -12, 24, 24); });
const bossASmoke = (g, x, y, t, seed, k, a, n = 4, up = 34, sz = 5) => { const A0 = g.globalAlpha; for (let i = 0; i < n; i++) { const q = (t * .9 + i / n + Math.abs(seed) * .37) % 1; g.globalAlpha = A0 * a * (1 - q) * Math.min(1, q * 6); bossAPut(g, k, x + Math.sin(q * 5 + seed) * 6 * q, y - q * up, seed + q * 2, sz * (.5 + q * 1.3) / 7); } g.globalAlpha = A0; };
DRAW.bossSlag = (g, e, W, x, y, t) => {
  bossAWarm('sl sh sb pu em ha ra');
  const ph = e.ph || 1, st = e.dying ? 9 : e.st, tm = Math.max(0, e.tm), fl = bossAFl(e), A = arenaOf(W), gy = A ? A.y1 - 3 * T : y + 62, ht = e.ht || 0, hot = st === 4 ? Math.min(1, ht + tm) : st === 5 ? .35 : ht * .55, shk = bossAQuake(e) + (st === 4 ? Math.sin(t * 88) * (1 + tm) : 0) + (st === 7 && tm < 1.5 ? Math.sin(t * 70) * 1.4 : 0);
  const cx = x + 29 + shk, by = y + Math.sin(t * 1.9) * 1.2, F = bossAFade(e), open = e.lid || (st === 9 ? 1 : 0), P = W.P, maw = st === 2 ? bossAEase(tm / .3) : st === 3 ? 1 - .35 * Math.abs(Math.sin(tm * 15)) : st === 7 ? .8 : st === 9 ? .9 : st === 5 ? .35 : .12 + .06 * Math.sin(t * 2);
  g.beginPath(); g.rect(cx - 300, by - 320, 600, gy + 15.5 - by + 320); g.clip();                         // nothing shows through the trough's floor
  light(cx, by + 40, 120, '#ff7a24', .55 + hot * .3); glow(g, cx, by + 48, 78, '#ff5a14', .32 + hot * .25); g.globalAlpha = F;
  bossAPut(g, 'slHull', cx, by + 52, 0, 1, 1, fl); for (const s of [-1, 1]) for (const [ox, oy, r] of [[35, 46, -.08], [24, 54, .16]]) { g.save(); g.translate(cx + s * ox, by + oy); g.scale(s, 1); bossAPut(g, 'slLeg', 0, 0, r + Math.sin(t * 2 + ox + s) * .04, 1, 1, fl); g.restore(); }
  for (const [dx, h] of [[-37, -1], [-27, -5], [27, -5], [37, -1]]) { if (st === 4 || st === 5 || ph === 3 || st === 9) { g.save(); g.globalAlpha = F * (st === 4 ? Math.min(1, tm * 3) : .85); bossAFlame(g, cx + dx, by + h + 1, 6, st === 4 ? 26 : 13, t, dx); g.restore(); } bossASmoke(g, cx + dx, by + h - 4, t + dx, dx, st === 5 ? 'puffW' : 'puffD', st === 5 || st === 4 ? .8 : .6, 3, st === 5 ? 48 : 30, st === 5 ? 9 : 7); }
  // the throat behind the grate, then shell
  bossAPut(g, 'slShell' + ph, cx, by, 0, 1, 1, fl); if (hot > .03) { g.globalAlpha = F * hot * (.8 + .2 * Math.sin(t * 20)); bossAPut(g, 'slHeat', cx, by); g.globalAlpha = F; }
  const my = by + 44; g.save(); g.translate(cx, my); g.scale(1, .72 + maw * .42); g.save(); g.beginPath(); g.moveTo(-19, -3); g.quadraticCurveTo(-20, 6, -16, 12); g.quadraticCurveTo(0, 18, 16, 12); g.quadraticCurveTo(20, 6, 19, -3); g.quadraticCurveTo(0, -9, -19, -3); g.clip(); g.fillStyle = '#3a0a04'; g.fillRect(-22, -10, 44, 30); glow(g, 0, 10, 30, '#ff6a14', .9); bossAFlame(g, 0, 19, 34, 17 + maw * 16, t, 1); if (maw > .5) glow(g, 0, 5, 16 + maw * 10, '#ffd070', .9 * maw); g.restore();
  bossAPut(g, 'slTeeth', 0, -5, 0, 1, 1 - maw * .3, fl); g.save(); g.translate(0, 14.5 + maw * 2); g.scale(1, -1); bossAPut(g, 'slTeeth', 2.6, 0, 0, .8, .8 - maw * .3, fl); g.restore(); bossAPut(g, 'slMaw', 0, 0, 0, 1, 1, fl); g.restore(); if (maw > .5) light(cx, my, 80, '#ffa23c', maw * .7);
  // lid + the ember in its skull
  if (open > .02) { g.save(); g.translate(cx, by + 2); g.scale(1, .32); g.fillStyle = '#2a0804'; bossAEll(g, 0, 0, 17, 17); g.lineWidth = 3; g.strokeStyle = SL_E; g.stroke(); g.fill(); g.fillStyle = '#ff7a1a'; bossAEll(g, 0, 3, 12, 11); g.fill(); g.restore(); g.save(); g.globalAlpha = F * .9; bossAFlame(g, cx, by + 3, 22, 15 * open, t, 4); g.restore(); bossASmoke(g, cx - 10, by - 4, t, 1, 'puffW', .8 * open, 5, 64, 11); bossASmoke(g, cx + 11, by - 4, t, 2.4, 'puffW', .8 * open, 5, 70, 11); bossAEmber(g, cx, by - 9 * open, open, t); }
  bossAPut(g, 'slLid', cx - 17, by + 1.5, -open * 1.9 - (st === 4 ? Math.abs(Math.sin(t * 34)) * .16 : 0), 1, 1, fl);
  // eyes: porthole lamps that follow Cinder
  for (const s of [-1, 1]) { const ex = cx + s * 21, ey = by + 24 + (st === 5 ? 2 : 0); bossAPut(g, 'slEye', ex, ey, 0, 1, 1, fl); if (st === 5 || st === 9) { g.strokeStyle = '#ffd08a'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 18; i++) { const a = i * .75 + t * 6 * s, r = i * .27; g.lineTo(ex + Math.cos(a) * r, ey + Math.sin(a) * r); } g.stroke(); }
    else { const a = Math.atan2(P.y + 7 - ey, P.x + 5 - ex), c = st === 1 || st === 2 || st === 3 || ph === 3 ? '#ff3c14' : '#ffb02e', bl = W.arena === 0 ? .14 + .1 * Math.max(0, Math.sin(t * .8)) : (t * .27 % 1) > .97 ? .1 : 1; g.fillStyle = c; bossAEll(g, ex, ey, 5, 5 * bl); g.fill(); g.fillStyle = '#fffbe0'; bossAEll(g, ex + Math.cos(a) * 2.2, ey + Math.sin(a) * 2.2, 2.1, 2.1 * bl); g.fill(); glow(g, ex, ey, 15, c, .75); }
    g.save(); g.translate(ex, ey - 8 + (st === 5 ? 3 : 0)); g.scale(-s, 1); bossAPut(g, 'slBrow', 0, 0, st === 5 || st === 9 ? -.42 : st === 1 || st === 2 || st === 3 || ph === 3 ? .34 : .16, 1, 1, fl); g.restore(); }
  // piston arms reach for the hammer claws
  for (const c of W.ents) if (c.t === 'slagClaw' && !c.dead) { const s = c.s, x0 = cx + s * 42, y0 = by + 34, x1 = c.x + 16 - s * 5, y1 = c.y + 6, dx = x1 - x0, dy = y1 - y0, D = Math.max(8, Math.hypot(dx, dy)), k = Math.max(1, D / 68), L = 35 * k, a = Math.atan2(dy, dx), b = Math.acos(clamp(D / (2 * L), -1, 1)), u = a - s * b, ex = x0 + Math.cos(u) * L, ey = y0 + Math.sin(u) * L; bossAPut(g, 'slBone', x0, y0, u, k, 1.1, fl); bossAPut(g, 'slBone', ex, ey, Math.atan2(y1 - ey, x1 - ex), Math.hypot(x1 - ex, y1 - ey) / 35, .9, fl); bossAPut(g, 'slJoint', x0, y0, 0, 1.1, 1.1, fl); bossAPut(g, 'slJoint', ex, ey, 0, 1, 1, fl); bossAClaw(g, c, c.x, c.y, t, fl, F); }
  if (W.arena === 0) bossAZzz(g, cx + 24, by - 4, t, '#ffd9a0'); if (st === 5) { bossAStars(g, cx, by - 24, 22, t); } if (e.dying) bossADieFx(g, e, cx, by + 26, '#ff9a3c', t);
  if (ph === 3 && !e.dying) { bossASmoke(g, cx - 40, by + 40, t, 5, 'puffD', .5, 3, 40, 8); bossASmoke(g, cx + 42, by + 34, t, 3, 'puffD', .5, 3, 40, 8); }
};
function bossAClaw(g, e, x, y, t, fl, F) {
  const s = e.s, st = e.st, cx = x + 16, k = st === 1 ? bossAEase(e.tm / .45) * .6 : st === 2 ? .6 + e.tm : st === 3 ? 1 : st === 4 ? 1 - e.tm * .8 : .15, j = st === 2 ? Math.sin(t * 90) * 1.1 : 0;
  if (st === 3) for (let i = 3; i > 0; i--) { g.globalAlpha = .13 * (4 - i); bossAPut(g, 'slClaw', cx, y + 5 - i * 11, 0, s, 1); } g.globalAlpha = F; bossAPut(g, 'slClaw', cx + j, y + 5, st === 0 || st === 5 ? Math.sin(t * 2.2 + s) * .1 + s * .12 : 0, s, 1, fl); g.globalAlpha = F * Math.min(1, k); g.save(); g.translate(cx + j, y + 5); g.scale(s, 1); bossAPut(g, 'slClawHot', 0, 0, st === 0 || st === 5 ? Math.sin(t * 2.2 + s) * .1 * s + .12 : 0); g.restore(); g.globalAlpha = F; if (k > .3) { glow(g, cx, y + 23, 30, '#ff7a1e', .6 * k); light(cx, y + 22, 46, '#ff8a2c', .6 * k); }
}
DRAW.slagClaw = (g, e, W, x, y, t) => {                    // body draws the claw itself (arms go behind it); here only the warning on the ground
  if (e.st !== 1 && e.st !== 2 && e.st !== 3) return; const b = bossOf(W), A = arenaOf(W); if (!b || !A) return; let fy = W.rise && W.rise.on && b.my > .5 ? W.rise.y : A.y1 - 3 * T; if (b.my > .5) for (const o of W.ents) if (o.t === 'slagLift' && x + 26 > o.x && x + 6 < o.x + o.w) fy = o.y;
  const cx = x + 16, k = e.st === 1 ? e.tm / .45 * .45 : e.st === 2 ? .45 + e.tm / .4 * .55 : 1, f = e.st === 2 ? .7 + .3 * Math.sin(t * 40) : 1; g.globalAlpha = .75 * k * f; g.fillStyle = '#ff4a14'; bossAEll(g, cx, fy, 23 - k * 5, 4); g.fill(); g.globalAlpha = k * f; g.strokeStyle = '#ffe0a0'; g.lineWidth = 1.3; g.stroke(); if (e.st >= 2) { g.globalAlpha = .13 * f; g.fillStyle = '#ff6a1e'; g.fillRect(cx - 15, y + 28, 30, Math.max(0, fy - y - 28)); } g.globalAlpha = 1; light(cx, fy, 32, '#ff6a2c', .6 * k);
};
bossAPart('shPool', 60, 22, 30, 12, g => { bossABlob(g, [-25, 3, -20, -2, -8, -4, 6, -3.4, 19, -3, 25, 2, 18, 5, -16, 5]); bossAInk(g, bossALin(g, 0, -4, 0, 5, '#fff3b0', '#ff9a2c', '#d83a0a'), '#5a1206', 2); g.fillStyle = 'rgba(255,255,235,.8)'; for (const [x, w] of [[-13, 4], [2, 5], [14, 3]]) { bossAEll(g, x, -1.2, w, 1); g.fill(); } });
bossAPart('shCrust', 60, 22, 30, 12, g => { bossABlob(g, [-25, 3, -20, -2, -8, -4, 6, -3.4, 19, -3, 25, 2, 18, 5, -16, 5]); bossAInk(g, bossALin(g, 0, -4, 0, 5, '#5a4650', '#2a1c22'), SL_E, 2); for (const p of [[-18, 1, -10, 0, -6, 3], [0, -2, 6, 1, 14, 0]]) bossALine(g, '#a8380e', .9, ...p); });
DRAW.slagHot = (g, e, W, x, y, t) => {
  const cx = x + e.w / 2, gy = y + 7, k = clamp((e.life - e.tm) / .9, 0, 1), s = e.w / 48 * Math.min(1, .4 + e.tm * 8), hotK = clamp((e.life - .5 - e.tm) / .4, 0, 1); g.globalAlpha = clamp((e.life - e.tm) * 4, 0, 1); bossAPut(g, 'shCrust', cx, gy - 1, 0, s, 1); g.globalAlpha *= hotK; glow(g, cx, gy - 2, e.w * .6, '#ff6a14', .5 + .15 * Math.sin(t * 8)); bossAPut(g, 'shPool', cx, gy - 1, 0, s, 1 + Math.sin(t * 9) * .08);
  if (hotK > .2) { g.save(); bossAFlame(g, cx, gy - 1, e.w * .7, 9 + 3 * Math.sin(t * 5), t, e.id); g.restore(); light(cx, gy - 4, e.w, '#ff8a2c', .6 * hotK); } g.globalAlpha = 1; void k;
};
bossAPart('sbBall', 24, 24, 12, 12, g => { bossABlob(g, [-6, -3, -1, -7, 6, -4, 7, 3, 2, 7, -5, 6, -7, 1]); bossAInk(g, bossARad(g, -1, -1, 8, '#fffbe0', '#ffc24a', '#ff6a14', '#b82a06'), '#4a1006', 2.2); g.fillStyle = 'rgba(60,20,16,.75)'; for (const p of [[3, -3, 5, 0, 3, 1.4], [-4, 3, -1, 4.4, -3, 5]]) { bossAPoly(g, p); g.fill(); } });
DRAW.slagBall = (g, e, W, x, y, t) => { const cx = x + 5, cy = y + 5; for (let i = 4; i > 0; i--) { g.globalAlpha = .16 * (5 - i); g.fillStyle = i > 2 ? '#d83a0a' : '#ff9a2c'; bossAEll(g, cx - e.vx * .018 * i, cy - e.vy * .018 * i, 6 - i, 6 - i); g.fill(); } g.globalAlpha = 1; glow(g, cx, cy, 20, '#ff7a1e', .75); bossAPut(g, 'sbBall', cx, cy, t * 8 + e.id); light(cx, cy, 40, '#ff8a2c', .7);
  const dn = W.rise && W.rise.on ? W.rise.y : e.gy, k = clamp(e.tm / .4, 0, 1); g.globalAlpha = .7 * k; g.strokeStyle = '#ff5a1e'; g.lineWidth = 1.5; const r = 8 + 9 * clamp((dn - y) / 130, 0, 1); bossAEll(g, e.tx, dn - 1, r, r * .24); g.stroke(); g.globalAlpha = .3 * k; g.fillStyle = '#ff5a1e'; g.fill(); g.globalAlpha = 1; };
bossAPart('slPlate', 72, 24, 36, 6, g => { bossAPoly(g, [-30, 0, 30, 0, 27, 9, -27, 9]); bossAInk(g, bossALin(g, 0, 0, 0, 9, SL_I[3], SL_I[2], SL_I[0]), SL_E, 2.4); g.save(); g.clip(); g.fillStyle = '#4dfff0'; for (let i = -4; i < 6; i++) { bossAPoly(g, [i * 9, 3, i * 9 + 4, 3, i * 9 + 1.6, 7, i * 9 - 2.4, 7]); g.globalAlpha = .75; g.fill(); } g.globalAlpha = 1; g.restore(); bossALine(g, '#fff', 1.2, -29, .4, 29, .4); for (const s of [-1, 1]) { bossAEll(g, s * 26, -1, 3.6, 3.6); bossAInk(g, '#d08a3c', SL_E, 1.6); } });
bossAPart('slChain', 10, 220, 5, 218, g => { for (let i = 0; i < 27; i++) { const y = -4 - i * 8; if (i & 1) { bossALine(g, SL_E, 3.2, 0, y - 3, 0, y + 3); bossALine(g, SL_I[3], 1.4, 0, y - 3, 0, y + 3); } else { bossAEll(g, 0, y, 2.6, 5); g.strokeStyle = SL_E; g.lineWidth = 3.4; g.stroke(); g.strokeStyle = SL_I[2]; g.lineWidth = 1.6; g.stroke(); } } });
DRAW.slagLift = (g, e, W, x, y, t) => { const cx = x + e.w / 2; for (const s of [-1, 1]) bossAPut(g, 'slChain', cx + s * 26, y - 1); bossAPut(g, 'slPlate', cx, y); const b = .5 + .5 * Math.sin(t * 6); glow(g, cx, y + 5, 26, '#4dfff0', .2 + b * .15); light(cx, y + 2, 44, '#6df4ea', .4); };
