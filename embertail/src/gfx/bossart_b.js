// ============================================================================
// gfx/bossart_b.js : art for LADY LUMEN, THE CHRONARCH, HOARFANG, THE HOLLOW KING
// and their private hazards. Heavy shaded parts are cached sprites (bossBPart),
// everything that bends (fins, mane, cloak, neck) is path-drawn each frame.
// ============================================================================
let bossBF = 0;                                    // 1 while the hit flash paints everything white
const bossBc = c => bossBF ? '#ffffff' : c;
const bossBEase = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// smooth closed blob through the midpoints of a flat [x,y,…] control polygon
function bossBSm(g, p) { const n = p.length; g.beginPath(); g.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2); for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2); } g.closePath(); }
function bossBPoly(g, p) { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
function bossBInk(g, fill, edge, lw = 1.1) { if (fill) { g.fillStyle = bossBc(fill); g.fill(); } if (edge) { g.strokeStyle = bossBF ? '#ffffff' : edge; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); } }
const bossBDot = (g, x, y, r, c) => { g.fillStyle = bossBc(c); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const bossBLine = (g, p, c, lw) => { g.strokeStyle = bossBc(c); g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const bossBRad = (g, x, y, r, cs) => { const q = g.createRadialGradient(x, y, 0, x, y, r); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
const bossBLin = (g, x0, y0, x1, y1, cs) => { const q = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
// cached sprite drawn with its anchor (ax,ay) at x,y; a white twin is made for the hit flash
function bossBPart(g, key, w, h, ax, ay, fn, x = 0, y = 0, rot = 0, sx = 1, sy = 1, res = 1) {
  let S = spr(key, w, h, fn, res); if (bossBF) { const O = S; S = spr(key + '#w', w, h, q => { q.drawImage(O.cv, 0, 0, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); }, res); }
  if (rot || sx < 0 || sy < 0) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx, sy); g.drawImage(S.cv, -ax, -ay, w, h); g.restore(); } else g.drawImage(S.cv, x - ax * sx, y - ay * sy, w * sx, h * sy);
}
// hit flash: white for the first blink, then a fast flicker until the i-frames end
function bossBFlash(g, e) { bossBF = 0; if (e.hitT > 1.02) bossBF = 1; else if (e.hitT > 0 && Math.floor(e.hitT * 18) % 2) g.globalAlpha *= .55; if (e.dying) bossBF = e.dT < .1 || Math.floor(e.dT * (6 + e.dT * 8)) % 5 === 0 ? 1 : 0; }
const bossBFind = W => W.ents.find(e => EN[e.t].kind === 'boss');
// stars circling a dazed head
function bossBStars(g, x, y, r, t, c = '#ffe27a') { for (let i = 0; i < 4; i++) { const a = t * 4 + i * TAU / 4, z = Math.sin(a), s = 2.1 + z * .7; g.save(); g.translate(x + Math.cos(a) * r, y + z * r * .28); g.rotate(t * 3 + i); g.fillStyle = c; g.beginPath(); for (let k = 0; k < 8; k++) { const q = k & 1 ? s * .42 : s * 1.35, b = k / 8 * TAU; g.lineTo(Math.cos(b) * q, Math.sin(b) * q); } g.fill(); g.restore(); } }
// "strike now" marker shared by all four bosses: a soft gold chevron bobbing over the weak point
function bossBOpen(g, x, y, t, k = 1) { const b = Math.sin(t * 7) * 2; g.globalAlpha *= k; glow(g, x, y + b, 18, '#ffd23f', .7); bossBPoly(g, [x - 9, y - 7 + b, x, y - 3 + b, x + 9, y - 7 + b, x, y + 6 + b]); g.fillStyle = '#ffe98a'; g.fill(); g.strokeStyle = '#5a2c06'; g.lineWidth = 1.2; g.stroke(); g.globalAlpha /= k || 1; }
// death throes shared by all four: rays leak out, light swells, one last bloom
function bossBDie(g, x, y, d, col, r = 46) {
  const k = bossBEase(.35, 2, d); if (k <= 0) return; light(x, y, 60 + k * 170, col, .5 + k * .5); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) { const a = i * 2.399 + d * .5, on = clamp((d - .35 - i * .13) * 4, 0, 1); if (!on) continue; const l = r * (1.1 + (i % 3) * .5) * (.6 + k), w = .07 + (i % 2) * .05; g.fillStyle = rgba(i % 2 ? col : '#ffffff', .3 * on); bossBPoly(g, [x, y, x + Math.cos(a - w) * l, y + Math.sin(a - w) * l, x + Math.cos(a + w) * l, y + Math.sin(a + w) * l]); g.fill(); }
  g.globalCompositeOperation = 'source-over'; glow(g, x, y, r * (.4 + k * 1.3), col, .3 + k * .7); if (d > 1.75) { const q = (d - 1.75) / .45; glow(g, x, y, r * (1 + q * 2.6), '#ffffff', 1 - q * .4); g.strokeStyle = rgba('#ffffff', 1 - q); g.lineWidth = 5 * (1 - q) + .5; g.beginPath(); g.arc(x, y, r * q * 2.4, 0, TAU); g.stroke(); }
}

// ---------------------------------------------------------------- 5 · LADY LUMEN
const LUMC = { edge: '#14062c', hi: '#e06ab4', mid: '#8a2f92', lo: '#3a145e', deep: '#1a0a3a', gold: '#ffcf5a', goldLo: '#a85f16', ivory: '#fff4dc', cyan: '#7dffe0' };
const lumDim = { id: null, base: undefined, k: 0 };  // presentation-only darkness for phase 3
function lumBodyArt(g) {
  g.translate(60, 50);
  bossBSm(g, [17, -27, 30, -17, 36, -5, 34, 3, 17, 5, 6, 8, 6, 16, 2, 25, -14, 27, -30, 17, -42, 6, -42, -4, -32, -13, -20, -26, 0, -33]);
  g.fillStyle = bossBRad(g, 8, -18, 58, ['#f08cc4', '#b8449e', '#6a2486', '#2e1152', '#1a0a3a']); g.fill(); g.save(); g.clip();
  g.fillStyle = rgba('#ff9ed2', .34); bossBSm(g, [-34, 2, -10, 12, 8, 12, 4, 30, -22, 30]); g.fill();                                        // warm belly
  g.strokeStyle = rgba('#ff9ed2', .28); g.lineWidth = 1.1; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-26 + i * 7, 12 + i * .5, 13, .5, 1.75); g.stroke(); }  // belly scales
  g.fillStyle = rgba('#2a0e4e', .5); for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(-30 + i * 5.4 + (i % 2) * 2, -12 - Math.sin(i / 8 * 3.1) * 12, 2.6, 1.6, .4, 0, TAU); g.fill(); }   // dapples
  g.strokeStyle = rgba('#ffc4e8', .85); g.lineWidth = 1.5; g.beginPath(); g.arc(3, 3, 35.4, -2.35, -.62); g.stroke(); g.restore();                 // rim light
  bossBSm(g, [17, -27, 30, -17, 36, -5, 34, 3, 17, 5, 6, 8, 6, 16, 2, 25, -14, 27, -30, 17, -42, 6, -42, -4, -32, -13, -20, -26, 0, -33]); g.strokeStyle = LUMC.edge; g.lineWidth = 1.5; g.stroke();
  for (let i = 0; i < 7; i++) { const u = i / 6, x = lerp(9, 33, u), y = lerp(6.4, 1.4, u) - Math.sin(u * 3.1) * 1.2, l = [7, 9, 6, 10, 7, 9, 6][i]; bossBPoly(g, [x - 1.9, y - 1, x + 1.9, y - 1, x + .5, y + l]); g.fillStyle = LUMC.ivory; g.fill(); g.strokeStyle = LUMC.edge; g.lineWidth = .7; g.stroke(); }
  bossBLine(g, [7, 7.4, 16, 5.6, 26, 4.4, 34.5, 1.6], '#ff7ab8', 2.2);                                                                      // painted upper lip
}
function lumJawArt(g) {                            // hinge at (8,12)
  g.translate(12, 12); const p = [-8, -4, 2, 6, 14, 9, 26, 4, 33, -6, 37, 0, 33, 12, 18, 19, 0, 17, -11, 6];
  bossBSm(g, p); g.fillStyle = bossBLin(g, 0, -4, 0, 20, ['#a83c98', '#5a1f7c', '#2a0f4e']); g.fill();
  for (let i = 0; i < 6; i++) { const u = i / 5, x = lerp(6, 31, u), y = 7 - Math.pow(u, 2.4) * 11 + Math.sin(u * 3) * 1.5, l = [6, 9, 7, 11, 8, 6][i]; bossBPoly(g, [x - 1.9, y + 2, x + 1.9, y + 1.4, x + .3, y - l]); g.fillStyle = LUMC.ivory; g.fill(); g.strokeStyle = LUMC.edge; g.lineWidth = .7; g.stroke(); }
  bossBSm(g, p); g.strokeStyle = LUMC.edge; g.lineWidth = 1.5; g.stroke(); bossBLine(g, [2, 8.6, 14, 10.4, 25, 6.6, 32, -2], '#ff7ab8', 1.8);
}
function lumCrownArt(g) {
  g.translate(19, 25); const p = [-13, 0, -16, -11, -9.5, -6, -8, -17, -3, -8, 0, -21, 3, -8, 8, -17, 9.5, -6, 16, -11, 13, 0, 0, 3];
  bossBPoly(g, p); g.fillStyle = bossBLin(g, 0, -20, 0, 3, ['#fff0b0', '#ffc94a', '#c06a1c']); g.fill(); g.strokeStyle = '#4a1f0a'; g.lineWidth = 1.2; g.lineJoin = 'round'; g.stroke();
  g.fillStyle = '#7a3410'; g.beginPath(); g.ellipse(0, -1, 12, 2.6, 0, 0, TAU); g.fill(); bossBLine(g, [-12, -1.4, 0, 1, 12, -1.4], '#fff0b0', 1);
  for (const [x, y, r] of [[-16, -11, 1.7], [-8, -17, 1.8], [0, -21, 2.3], [8, -17, 1.8], [16, -11, 1.7]]) { bossBDot(g, x, y, r + .7, '#4a1f0a'); bossBDot(g, x, y, r, '#fff8ea'); }
  bossBDot(g, 0, -6, 3.2, '#4a1f0a'); bossBDot(g, 0, -6, 2.5, '#38e0c4'); bossBDot(g, -.8, -6.9, .9, '#eafffa');
}
function lumPetalArt(g) {                          // one ruff fin, root at (4,17), points +x
  g.translate(4, 17); bossBSm(g, [-4, -2, 12, -13, 32, -13, 40, -3, 38, 6, 30, 12, 12, 9, -4, 3]); g.fillStyle = bossBLin(g, 0, 0, 38, 0, ['rgba(255,122,200,.95)', 'rgba(190,90,220,.8)', 'rgba(107,255,207,.72)']); g.fill(); g.strokeStyle = rgba(LUMC.edge, .8); g.lineWidth = 1; g.stroke();
  g.strokeStyle = rgba('#ffe6fa', .6); g.lineWidth = .8; for (const a of [-.3, -.1, .1, .27]) { g.beginPath(); g.moveTo(2, a * 6); g.lineTo(35, a * 35); g.stroke(); }
}
function lumFanArt(g) {                            // pectoral fan, root at (6,6)
  g.translate(6, 6); bossBSm(g, [-3, -4, 8, -6, 24, 2, 25, 14, 16, 25, 4, 27, -3, 14]); g.fillStyle = bossBRad(g, 0, 0, 28, ['#ff9ed8', '#d056b4', '#7de8da']); g.fill(); g.strokeStyle = LUMC.edge; g.lineWidth = 1.2; g.stroke();
  g.strokeStyle = rgba('#ffffff', .55); g.lineWidth = .9; for (let i = 0; i < 5; i++) { const a = .12 + i * .3; g.beginPath(); g.moveTo(Math.cos(a) * 4, Math.sin(a) * 4); g.lineTo(Math.cos(a) * 23, Math.sin(a) * 24); g.stroke(); }
}
function lumLampArt(g) {                           // hanging lantern, ring at (9,2)
  g.translate(9, 2); g.strokeStyle = '#5a2c0c'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 1, 2, 0, TAU); g.stroke();
  bossBSm(g, [-5, 5, 5, 5, 8, 12, 5, 19, -5, 19, -8, 12]); g.fillStyle = bossBRad(g, 0, 12, 9, ['#ffffff', '#f4fff0', '#c8fff0']); g.fill();
  g.strokeStyle = '#8a4f14'; g.lineWidth = 1.6; g.stroke(); g.lineWidth = 1; g.beginPath(); g.moveTo(-3, 5); g.quadraticCurveTo(-4.6, 12, -3, 19); g.moveTo(3, 5); g.quadraticCurveTo(4.6, 12, 3, 19); g.stroke();
  bossBPoly(g, [-6, 6, -3.4, 2.6, 3.4, 2.6, 6, 6]); g.fillStyle = '#ffcf5a'; g.fill(); g.strokeStyle = '#4a1f0a'; g.lineWidth = 1; g.stroke(); bossBPoly(g, [-5, 18, 5, 18, 3, 22, -3, 22]); g.fillStyle = '#e09a2c'; g.fill(); g.stroke();
}
function lumVeil(g, x, y, ang, len, wd, t, ph, fill, edge) {     // one flowing layer of her gown
  const n = 6, c = Math.cos(ang), s = Math.sin(ang), up = [], dn = [];
  for (let i = 0; i <= n; i++) { const u = i / n, w = Math.sin(t * 2.6 - u * 3.4 + ph) * 7 * u, h = wd * (.22 + .78 * Math.pow(u, .8)), px = x - u * len * c - w * s, py = y - u * len * s + w * c; up.push(px + s * h * .5, py - c * h * .5); dn.unshift(px - s * h * .5, py + c * h * .5); }
  const ex = x - (len + 9) * c, ey = y - (len + 9) * s, w2 = Math.sin(t * 2.6 - 3.8 + ph) * 8; bossBSm(g, [...up, ex - w2 * s, ey + w2 * c - wd * .3, ex + 8 * c - w2 * s, ey + 8 * s + w2 * c, ex - w2 * s, ey + w2 * c + wd * .3, ...dn]);
  g.fillStyle = bossBc(fill); g.fill(); g.strokeStyle = bossBc(edge); g.lineWidth = .9; g.stroke();
}
DRAW.bossLumen = (g, e, W, x, y, t) => {
  const D = W.L.def, st = e.st, ph = e.ph || 1; if (lumDim.id !== D) { lumDim.id = D; lumDim.base = D.dark; lumDim.k = 0; }
  // phase 3 plunges the trench into darkness: lamps, lures and Cinder's tail are the only light left
  const dk = e.dying || W.arena !== 1 ? 0 : st === 8 || st === 9 ? 1 : ph === 3 ? (st === 3 ? .55 : .92) : ph === 2 ? .3 : .12; lumDim.k += (dk - lumDim.k) * Math.min(1, V.dt * 3); if (e.dying && e.dT > 2) lumDim.k = 0;
  D.dark = lumDim.k < .02 ? lumDim.base : lerp(lumDim.base === undefined ? THEMES[D.theme] ? THEMES[D.theme].dark : .4 : lumDim.base, .965, lumDim.k);
  if (!e.in) { const s = Math.sin(t * 1.4) * 5; g.globalAlpha = .9; glow(g, x + 27, y + 10 + s, 26, '#7dffe0', .7); light(x + 27, y + 10 + s, 60, '#7dffe0', .7); g.translate(x + 27, y + 4 + s); bossBPart(g, 'bossBLumLamp', 18, 26, 9, 2, lumLampArt, 0, 0, Math.sin(t * 2) * .2); return; }
  const fade = st === 8 ? 1 - clamp(e.tm / .8, 0, 1) : st === 9 ? .0 : st === 1 && ph === 3 ? clamp(e.tm / .25, 0, 1) : 1, dir = e.dir;
  bossBFlash(g, e); const open = st === 3, tell = st === 1, chg = st === 2, inh = st === 7 || st === 6, spit = st === 4 || st === 5 && e.tm < 1;
  const jaw = open ? .28 + Math.sin(t * 3) * .05 : chg ? .62 : tell ? bossBEase(0, .3, e.tm) * .75 : st === 7 ? .92 + Math.sin(t * 26) * .05 : st === 6 ? .92 * bossBEase(.2, .7, e.tm) : st === 5 ? .4 + .3 * Math.max(0, Math.sin(e.tm / .2 * TAU)) : st === 4 ? .02 : .08 + Math.sin(t * 1.9) * .04;
  const mood = open ? '#ffd23f' : chg || tell ? '#ff4a5c' : inh ? '#c77dff' : '#7dffe0', puff = st === 4 ? 1 + .1 * bossBEase(0, .5, e.tm) : 1;
  let rot = clamp(e.vy / 420, -.3, .3) + (tell ? -.22 * bossBEase(0, .35, e.tm) : chg ? .06 : open ? .3 + Math.sin(t * 2.4) * .07 : Math.sin(t * 1.7) * .035), qx = 0, qy = 0;
  if (tell) { qx = Math.sin(t * 60) * .8; } if (e.dying) { rot = .5 * Math.min(1, e.dT); qx = Math.sin(t * 50) * 1.4 * (1 - e.dT / 2.4); g.globalAlpha *= 1 - bossBEase(1.5, 2.2, e.dT); }
  const cx = x + 27 + qx, cy = y + 20 + Math.sin(t * 1.9) * (open ? 1 : 2) + qy, sq = chg ? 1.1 : tell ? .94 : 1;
  // lure anchor in world space (used for lights even when she has faded out)
  const lx0 = 13, ly0 = -30, sw = Math.sin(t * 2.1) * 3, back = chg ? -50 : tell ? -10 : 0, lx = lx0 + 33 + sw + back, ly = ly0 - 9 + Math.cos(t * 1.7) * 2.5 + (open ? 16 : 0) - (tell ? 6 : 0) - (chg ? 13 : 0);
  const c = Math.cos(rot), s = Math.sin(rot), wx = cx + dir * (lx * c - ly * s) * 1, wy = cy + lx * s + ly * c, blink = st === 8 ? (Math.floor(e.tm * 14) % 2 ? .2 : 1) * (1 - e.tm / .95) : st === 9 ? 0 : 1;
  if (blink > .02) { light(wx, wy + 12, open ? 150 : ph === 3 ? 70 : 105, mood, .95 * blink); light(cx, cy, 78, '#ff9ed8', .62 * fade * (ph === 3 && !open ? .35 : 1)); }
  if (st === 9) { const b = e.tm > 1.05 ? (e.tm - 1.05) / .45 : 0; if (b > 0) { light(cx + dir * 14, cy - 10, 26, '#ff4a5c', .8 * b); } return; }
  g.translate(cx, cy); g.scale(dir * sq * puff, (2 - sq) * puff); g.rotate(rot); g.globalAlpha *= fade;
  // gown: three translucent layers streaming behind
  const T1 = t * (chg ? 2.2 : 1), dr = chg ? -.05 : open ? .28 : .1;
  lumVeil(g, -34, 0, dr - .42, 58, 34, T1, 0, 'rgba(107,255,207,.42)', 'rgba(200,255,240,.7)'); lumVeil(g, -34, 3, dr + .36, 62, 36, T1, 1.3, 'rgba(255,122,200,.5)', 'rgba(255,210,240,.8)'); lumVeil(g, -32, 1, dr, 74, 34, T1, 2.4, 'rgba(168,84,214,.8)', 'rgba(245,205,255,.85)'); lumVeil(g, -32, 1, dr + .04, 46, 17, T1, 2.7, 'rgba(255,158,216,.55)', 'rgba(255,230,250,.6)');
  // ruff: a queen's collar made of fins, flares when she inhales
  const fl = st === 6 || st === 7 ? 1.18 : tell ? 1.12 : open ? .82 : 1; for (let i = 0; i < 7; i++) { const u = i / 6, a = Math.PI + (u - .5) * 3.15 * fl + Math.sin(t * 2.2 + i * .8) * .06 + (open ? .2 : 0); bossBPart(g, 'bossBLumPetal', 48, 34, 4, 17, lumPetalArt, -9 + Math.cos(a) * 11, -2 + Math.sin(a) * 15, a, .92 + .12 * Math.sin(u * 3.1), .9); }
  // mouth interior + jaw (behind the upper head)
  bossBSm(g, [2, 4, 34, 2, 31, 4 + jaw * 24, 10, 12 + jaw * 14, -2, 14]); g.fillStyle = bossBc(inh || chg ? '#ff3c7a' : '#4a0a3a'); g.fill(); if (inh && !bossBF) { glow(g, 18, 11, 20, '#ff5ca8', .8); }
  bossBPart(g, 'bossBLumJaw', 54, 34, 12, 12, lumJawArt, 0, 9, jaw * .85);
  bossBPart(g, 'bossBLumBody', 120, 100, 60, 50, lumBodyArt);
  // glowing freckles
  if (!bossBF) for (let i = 0; i < 6; i++) { const a = .5 + .5 * Math.sin(t * 2.4 - i * .9); bossBDot(g, -32 + i * 5.8, -3 + Math.sin(i * 1.7) * 6 + 5, 1.3, rgba(LUMC.cyan, .35 + a * .6)); }
  if (ph > 1 && !bossBF) for (let i = 0; i < ph; i++) { g.strokeStyle = rgba(i & 1 ? '#7dffe0' : '#ff8ad8', .55 + .4 * Math.sin(t * 5 - i)); g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath(); g.arc(-14 - i * 6, 1, 14 - i * 1.5, -2.2 - i * .1 + 3.6, -.9 + 3.6 + i * .1); g.stroke(); }
  // pearls
  for (let i = 0; i < 7; i++) { const u = i / 6, px = -13 + Math.sin(u * 3.1) * 5 + 1, py = lerp(-22, 25, u); bossBDot(g, px, py, 2.5, LUMC.edge); bossBDot(g, px, py, 1.9, '#fff2ea'); if (!bossBF) bossBDot(g, px - .5, py - .6, .7, '#ffffff'); }
  // eye: haughty half-lid, wide and red when she attacks, spiral when dazed
  const ex = 17, ey = -10, lid = open ? .35 : tell || chg || inh ? 0 : Math.sin(t * .9) > .97 ? 1 : .42;
  bossBDot(g, ex, ey, 9.4, LUMC.edge); bossBDot(g, ex, ey, 8.3, open ? '#fff7d0' : '#f4fff4');
  if (open) { g.strokeStyle = bossBc('#7a2a8a'); g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < 26; i++) { const a = i * .62 + t * 5, r = i * .27; g.lineTo(ex + Math.cos(a) * r, ey + Math.sin(a) * r); } g.stroke(); }
  else { const P = W.P, pdx = clamp((P.x + 5 - cx) * dir / 40, -1, 1) * 2.4 + 1.4, pdy = clamp((P.y - cy) / 40, -1, 1) * 2.4, ang = tell || chg; bossBDot(g, ex + pdx, ey + pdy, 5.2, ang ? '#ff3c5a' : '#12b8a0'); bossBDot(g, ex + pdx, ey + pdy, ang ? 2 : 3.1, '#12041e'); if (!bossBF) bossBDot(g, ex + pdx - 1.6, ey + pdy - 1.9, 1.3, '#ffffff'); }
  if (lid > 0) { g.save(); g.beginPath(); g.arc(ex, ey, 9, 0, TAU); g.clip(); g.fillStyle = bossBc('#c0489e'); g.fillRect(ex - 10, ey - 10, 20, 20 * lid); g.restore(); bossBLine(g, [ex - 8.8, ey - 10 + 20 * lid - .5 + 1, ex + 8.8, ey - 10 + 20 * lid - .5], LUMC.edge, 1.6); }
  for (let i = 0; i < 4; i++) { const a = -1.15 + i * .42 - (lid > .5 ? -.4 : 0); bossBLine(g, [ex + Math.cos(a) * 9, ey + Math.sin(a) * 9, ex + Math.cos(a) * 13.5 + 1.2, ey + Math.sin(a) * 13.5 - .4], LUMC.edge, 1.5); }
  if (tell || chg) bossBLine(g, [ex - 9, ey - 11, ex + 7, ey - 6], LUMC.edge, 2.6);
  if (!bossBF) { bossBDot(g, 20, 1.2, 1.1, '#2a0a3a'); g.fillStyle = rgba('#ff5c9c', .35); g.beginPath(); g.ellipse(4, 1, 5, 3, 0, 0, TAU); g.fill(); }
  // pectoral fan
  bossBPart(g, 'bossBLumFan', 36, 36, 6, 6, lumFanArt, -8, 6, .5 + Math.sin(t * (chg ? 14 : 3.4)) * (chg ? .25 : .32) + (open ? .5 : 0), .82);
  // crown, knocked askew while dazed
  bossBPart(g, 'bossBLumCrown', 38, 31, 19, 25, lumCrownArt, open ? -1 : 2, open ? -30 + Math.abs(Math.sin(t * 5)) * -2 : -30, open ? -.42 : -.1 + Math.sin(t * 1.7) * .02);
  // lure rod + lantern
  g.lineCap = 'round'; for (const [w, col] of [[3.4, LUMC.edge], [1.9, '#c0489e']]) { g.strokeStyle = bossBc(col); g.lineWidth = w; g.beginPath(); g.moveTo(lx0, ly0 + 4); g.bezierCurveTo(lx0 + 4 + back * .3, ly0 - 20, lx0 + 24 + back, ly0 - 22, lx, ly); g.stroke(); }
  g.save(); g.translate(lx, ly); g.rotate(-rot + Math.sin(t * 2.6) * .22 + (chg ? 1.1 : 0)); if (!bossBF) glow(g, 0, 12, 17, mood, .9); bossBPart(g, 'bossBLumLamp', 18, 26, 9, 2, lumLampArt); if (!bossBF) { g.globalAlpha *= .5; bossBDot(g, 0, 12, 5.5, mood); } g.restore();
  bossBF = 0; g.globalAlpha = 1; g.restore(); g.save();                    // back to world space for effects
  if (inh) { const [mx, my] = lumMouth(e), k = st === 7 ? 1 : e.tm / .7; g.strokeStyle = 'rgba(235,215,255,.9)'; g.lineWidth = 1.6; for (let i = 0; i < 16; i++) { const u = (t * 1.1 + i * .618) % 1, a = (i / 16 - .5) * 1.7, r = (1 - u) * 190 + 14, x1 = mx + dir * Math.cos(a) * r, y1 = my + Math.sin(a) * r * (.5 + .5 * (1 - u)); g.globalAlpha = Math.sin(u * 3.1) * .8 * k; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + dir * Math.cos(a) * 15 * (1.3 - u), y1 + Math.sin(a) * 10 * (1 - u)); g.stroke(); } g.globalAlpha = 1; }
  if (chg && V.fx > 1) for (let i = 0; i < 7; i++) { const u = (t * 3 + i * .37) % 1; g.globalAlpha = (1 - u) * .6; g.strokeStyle = '#d8fff4'; g.lineWidth = 1; g.beginPath(); g.arc(cx - dir * (40 + u * 60), cy - 18 + i * 6 - u * 8, 1.5 + (i % 3), 0, TAU); g.stroke(); } g.globalAlpha = 1;
  if (e.dying) bossBDie(g, cx, cy, e.dT, '#7dffe0');
  else if (open) { bossBStars(g, cx + dir * 4, cy - 44, 20, t); bossBOpen(g, cx, cy - 62, t); light(cx, cy, 90, '#ffd23f', .7); }
};
DRAW.lumlamps = (g, e, W, x, y, t) => {            // a drowned ballroom: chandelier and lanterns on chains
  const A = W.L.arena; if (!A) return; const b = bossBFind(W), dead = !b || b.dying, out = b && b.ph === 3 && !b.dying ? 1 : b && b.ph === 2 ? .45 : 0;
  for (let i = 0; i < 5; i++) {
    const lx = A.x0 + 48 + i * 96, big = i === 2, len = [34, 58, 22, 52, 38][i], sw = Math.sin(t * .8 + i * 1.7) * .09, on = dead ? 1 : clamp(1 - out * (i % 2 ? 1 : 1.2) + (out && out < 1 ? .3 * Math.sin(t * (9 + i)) : 0), 0, 1); g.save(); g.translate(lx, A.y0); g.rotate(sw);
    g.strokeStyle = 'rgba(8,30,44,.95)'; g.lineWidth = 2; g.setLineDash([3, 2.2]); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len); g.stroke(); g.setLineDash([]);
    if (big) { bossBPart(g, 'bossBLumChand', 96, 50, 48, 4, chandArt, 0, len - 4); for (let k = -2; k <= 2; k++) if (on > .05) { const fx = k * 19, fy = len + 12 + (2 - Math.abs(k)) * 5; glow(g, fx, fy - 3, 11 + Math.sin(t * 5 + k) * 1.5, '#7dffe0', .8 * on); bossBDot(g, fx, fy - 2, 2, rgba('#eafff8', on)); } }
    else { g.globalAlpha = .82; bossBPart(g, 'bossBLumLamp', 18, 26, 9, 2, lumLampArt, 0, len - 2); g.globalAlpha = 1; g.fillStyle = rgba('#04202e', .8 * (1 - on)); bossBSm(g, [-7, len + 3, 7, len + 3, 8, len + 10, 6, len + 18, -6, len + 18, -8, len + 10]); g.fill(); if (on > .05) glow(g, 0, len + 10, 20, '#ffd88a', .6 * on); }
    g.restore(); if (on > .05) light(lx + sw * -len, A.y0 + len + 10, big ? 100 : 66, big ? '#7dffe0' : '#ffd88a', (dead ? .9 : .6) * on);
  }
};
function chandArt(g) { g.translate(48, 4); g.strokeStyle = '#0b3340'; g.lineCap = 'round'; for (const [w, c] of [[4.2, '#06202c'], [2.4, '#2c7a80']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 30); for (let k = -2; k <= 2; k++) if (k) { g.moveTo(0, 28); g.quadraticCurveTo(k * 10, 36, k * 19, 18 + (2 - Math.abs(k)) * 5); } g.stroke(); } for (let k = -2; k <= 2; k++) { const x = k * 19, y = 17 + (2 - Math.abs(k)) * 5; bossBPoly(g, [x - 4, y, x + 4, y, x + 2.4, y + 4, x - 2.4, y + 4]); g.fillStyle = '#3a9490'; g.fill(); g.strokeStyle = '#06202c'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#e0f8ea'; g.fillRect(x - 1.3, y - 5, 2.6, 5); } }
function lumMineArt(g) {                           // spiny urchin sealed in a bubble
  g.translate(13, 13); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; bossBPoly(g, [Math.cos(a - .3) * 5, Math.sin(a - .3) * 5, Math.cos(a) * 10.4, Math.sin(a) * 10.4, Math.cos(a + .3) * 5, Math.sin(a + .3) * 5]); g.fillStyle = i % 2 ? '#ff5a3c' : '#ff8a4a'; g.fill(); g.strokeStyle = '#3a0614'; g.lineWidth = .9; g.stroke(); }
  bossBDot(g, 0, 0, 6.4, '#3a0614'); g.fillStyle = bossBRad(g, -1.5, -2, 7, ['#ffb06a', '#e03a4c', '#6a1030']); g.beginPath(); g.arc(0, 0, 5.6, 0, TAU); g.fill();
}
DRAW.lummine = (g, e, W, x, y, t) => {
  const cx = x + 7, cy = y + 7, p = .5 + .5 * Math.sin(t * 6 + e.id), a = Math.min(1, e.tm / .15), end = (e.life || 9) - e.tm; if (end < .8 && Math.floor(t * 14) % 2) g.globalAlpha = .5;
  if (e.lk) {                                      // false lure: her lantern, with teeth
    glow(g, cx, cy + Math.sin(t * 2 + e.id) * 2, 19, '#7dffe0', .5 + p * .2); light(cx, cy, 62, '#7dffe0', .85); g.translate(cx, cy - 10 + Math.sin(t * 2 + e.id) * 2); bossBPart(g, 'bossBLumLamp', 18, 26, 9, 2, lumLampArt, 0, 0, Math.sin(t * 2.4 + e.id) * .2);
    for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + .5, r = 8.5 + p * 1.5; bossBPoly(g, [Math.cos(q - .34) * r, 12 + Math.sin(q - .34) * r, Math.cos(q) * (r + 6), 12 + Math.sin(q) * (r + 6), Math.cos(q + .34) * r, 12 + Math.sin(q + .34) * r]); g.fillStyle = '#ff2f3c'; g.fill(); g.strokeStyle = '#3a0614'; g.lineWidth = 1; g.stroke(); } return;
  }
  if (e.bat > 0) { g.globalAlpha = .5; bossBLine(g, [cx - e.vx * .12, cy - e.vy * .12, cx, cy], '#ffe27a', 7); g.globalAlpha = 1; }
  glow(g, cx, cy, 17 + p * 4, '#ff5a3c', .55); light(cx, cy, 40, '#ff6a4a', .75); const s = (.4 + .6 * a) * (1 + p * .06); bossBPart(g, 'bossBLumMine', 26, 26, 13, 13, lumMineArt, cx, cy, t * 1.2 + e.id, s, s);
  bossBDot(g, cx, cy, 1.6 + p * 1.4, '#fff2c0'); g.strokeStyle = 'rgba(200,255,250,.6)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, 12 * a + p, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.4; g.beginPath(); g.arc(cx, cy, 9.6, -2.5, -1.7); g.stroke();
};

// ---------------------------------------------------------------- 6 · THE CHRONARCH
const CHC = { edge: '#120a22', robe: '#4a2f78', robeHi: '#8a5fc0', robeLo: '#1c1038', gold: '#ffcf6a', goldLo: '#8a5220', ivory: '#fff3d2', ghost: '#8cff9a', cyan: '#aef7d0' };
const CHR_NUM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
function chrGear(g, r, n, d) { g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, w = TAU / n; g.lineTo(Math.cos(a - w * .3) * r, Math.sin(a - w * .3) * r); g.lineTo(Math.cos(a - w * .18) * (r + d), Math.sin(a - w * .18) * (r + d)); g.lineTo(Math.cos(a + w * .18) * (r + d), Math.sin(a + w * .18) * (r + d)); g.lineTo(Math.cos(a + w * .3) * r, Math.sin(a + w * .3) * r); } g.closePath(); }
function chrDialArt(g) {                           // the giant face behind the fight, radius 84
  g.translate(100, 100); chrGear(g, 90, 36, 6); g.fillStyle = '#2b1f3a'; g.fill(); g.strokeStyle = '#0d0818'; g.lineWidth = 2; g.stroke();
  g.fillStyle = bossBRad(g, 0, -20, 92, ['#4a3a6a', '#35295a', '#221a40', '#1a1332']); g.beginPath(); g.arc(0, 0, 84, 0, TAU); g.fill(); g.strokeStyle = '#8a6232'; g.lineWidth = 3; g.stroke(); g.strokeStyle = '#c89a4c'; g.lineWidth = .8; g.beginPath(); g.arc(0, 0, 85.4, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 56, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 81, 0, TAU); g.stroke();
  g.strokeStyle = '#a57c40'; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r = i % 5 ? 78 : 74.5; g.lineWidth = i % 5 ? .7 : 1.8; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * 81, Math.sin(a) * 81); g.stroke(); }
  g.strokeStyle = 'rgba(200,154,76,.28)'; g.lineWidth = 1; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); g.quadraticCurveTo(Math.cos(a + .3) * 34, Math.sin(a + .3) * 34, Math.cos(a) * 55, Math.sin(a) * 55); g.quadraticCurveTo(Math.cos(a - .3) * 34, Math.sin(a - .3) * 34, Math.cos(a) * 10, Math.sin(a) * 10); g.stroke(); }
  chrGear(g, 30, 16, 4); g.strokeStyle = 'rgba(200,154,76,.35)'; g.stroke();
}
const chrNum = (g, i, lit) => { const S = 'bossBNum' + i + (lit ? 'L' : ''); bossBPart(g, S, 34, 24, 17, 12, q => { q.font = 'bold 15px Georgia, "Times New Roman", serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 3; q.strokeStyle = lit ? '#3a1c04' : '#171030'; q.strokeText(CHR_NUM[i], 17, 12.6); q.fillStyle = lit ? '#fff2b8' : '#8a6f5a'; q.fillText(CHR_NUM[i], 17, 12.6); }, Math.sin(i / 12 * TAU) * 65, -Math.cos(i / 12 * TAU) * 65); };
const chrSt = { h: 10, m: 0 };                     // eased hour hand and spinning minute hand (presentation only)
function chrHandShape(g, l, w, fill, edge) { bossBPoly(g, [-w, 8, -w * .55, 0, -w * .8, -l * .5, -w * 2.1, -l * .66, -w * .5, -l * .72, 0, -l, w * .5, -l * .72, w * 2.1, -l * .66, w * .8, -l * .5, w * .55, 0, w, 8]); g.fillStyle = fill; g.fill(); g.strokeStyle = edge; g.lineWidth = 1.1; g.lineJoin = 'round'; g.stroke(); }
DRAW.chrface = (g, e, W, x, y, t) => {
  const A = W.L.arena; if (!A) return; const b = bossBFind(W), hr = b && b.hr || 10, mid = b && (b.st === 8 || b.st === 9), won = !b || b.dying, cx = A.x0 + CHR_CX, cy = A.y0 + CHR_CY;
  if (Math.abs(hr - chrSt.h) > .001) chrSt.h += (hr - chrSt.h) * Math.min(1, V.dt * (hr < chrSt.h ? 5 : 7)); const goal = Math.round(chrSt.h * 100) / 100, bell = mid ? Math.max(0, 1 - (b.st === 8 ? b.tm : b.tm + .8) * .28) : 0, sh = b && b.st === 8 ? Math.sin(t * 70) * 1.2 : 0;
  light(cx, cy, 170, mid || won ? '#ffd23f' : '#ffb868', mid ? .8 : .42); glow(g, cx, cy, 128, mid || won ? '#ffb347' : '#7a5ac8', mid ? .55 : .28); g.translate(cx + sh, cy); bossBPart(g, 'bossBDial', 200, 200, 100, 100, chrDialArt, 0, 0, 0, 1, 1, .8);
  if (b && b.hr && !won) { const s = CHR_HR[b.ph], a0 = s / 12 * TAU - Math.PI / 2, a1 = Math.min(chrSt.h, 12) / 12 * TAU - Math.PI / 2; if (a1 > a0) { g.strokeStyle = mid ? '#ffe27a' : '#ffb84d'; g.lineWidth = 4; g.lineCap = 'round'; g.globalAlpha = .8; g.beginPath(); g.arc(0, 0, 81, a0, a1); g.stroke(); g.globalAlpha = 1; } }
  for (let i = 0; i < 12; i++) chrNum(g, i, won || (hr % 12) === i || i === 0 && mid); if (mid) glow(g, 0, -65, 26, '#ffd23f', .9);
  const ha = (won ? t * .2 : goal / 12 * TAU), ma = won ? t * 2 : (goal % 1) * TAU + (mid ? Math.sin(t * 40) * .02 : 0);
  g.save(); g.rotate(ha); chrHandShape(g, 44, 3.2, '#c8964a', '#1c0f1c'); g.restore(); g.save(); g.rotate(ma); chrHandShape(g, 66, 2.1, '#e8c07a', '#1c0f1c'); g.restore(); bossBDot(g, 0, 0, 5.4, '#1c0f1c'); bossBDot(g, 0, 0, 4, '#ffcf6a');
  if (bell > 0) for (let i = 0; i < 3; i++) { const u = ((1 - bell) * 3 + i / 3) % 1; g.strokeStyle = rgba('#ffd98a', (1 - u) * .7); g.lineWidth = 2.4 * (1 - u) + .4; g.beginPath(); g.arc(0, 0, 84 + u * 130, 0, TAU); g.stroke(); }
};
function chrFaceArt(g) {                           // his porcelain dial face, radius 14, centre (22,22)
  g.translate(22, 22); chrGear(g, 16, 14, 2.6); g.fillStyle = bossBLin(g, 0, -18, 0, 18, ['#ffe6a0', '#d9a24a', '#8a5220']); g.fill(); g.strokeStyle = CHC.edge; g.lineWidth = 1.4; g.stroke();
  g.fillStyle = bossBRad(g, -4, -5, 20, ['#ffffff', '#fff3d2', '#e8cfa0', '#b89870']); g.beginPath(); g.arc(0, 0, 13.6, 0, TAU); g.fill(); g.strokeStyle = '#6a3f18'; g.lineWidth = 1; g.stroke();
  g.strokeStyle = '#7a5530'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 3 ? 11.4 : 10.2; g.lineWidth = i % 3 ? .8 : 1.6; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * 12.8, Math.sin(a) * 12.8); g.stroke(); }
  bossBLine(g, [3, -13.4, 5.4, -9, 3.6, -6.6, 7, -3.6], '#8a6a48', .9); bossBLine(g, [5.4, -9, 8.6, -8], '#8a6a48', .8);
}
function chrRobeArt(g) {                           // hooded mantle and torso, origin (34,20) = neck, hem melts into mist
  g.translate(34, 20); const body = () => { g.beginPath(); g.moveTo(-10, -10); g.quadraticCurveTo(-13, -1, -25, 4); g.quadraticCurveTo(-31, 14, -21, 21); g.quadraticCurveTo(-15, 34, -20, 58); g.lineTo(-13, 50); g.lineTo(-9, 60); g.lineTo(-4, 51); g.lineTo(1, 60); g.lineTo(5, 51); g.lineTo(10, 60); g.lineTo(13, 50); g.lineTo(20, 58); g.quadraticCurveTo(15, 34, 21, 21); g.quadraticCurveTo(31, 14, 25, 4); g.quadraticCurveTo(13, -1, 10, -10); g.closePath(); };
  body(); g.fillStyle = bossBLin(g, 0, -8, 0, 60, ['#a67ae0', '#6a45a8', '#3c2668', 'rgba(60,44,110,.85)', 'rgba(70,150,130,.25)']); g.fill(); g.save(); g.clip();
  g.fillStyle = bossBLin(g, 0, 0, 0, 54, ['rgba(14,6,30,.7)', 'rgba(14,6,30,.5)', 'rgba(14,6,30,0)']); bossBSm(g, [-7, 0, 7, 0, 10, 30, 8, 60, -8, 60, -10, 30]); g.fill(); g.strokeStyle = 'rgba(220,180,255,.22)'; g.lineWidth = 1.3; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 12, 14); g.quadraticCurveTo(k * 11, 32, k * 14, 52); g.stroke(); }
  g.strokeStyle = '#ffcf6a'; g.lineWidth = 1.2; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 7, 0); g.quadraticCurveTo(k * 10.4, 28, k * 8.4, 48); g.stroke(); } g.restore();
  body(); g.strokeStyle = bossBLin(g, 0, 10, 0, 58, [CHC.edge, CHC.edge, 'rgba(18,10,34,.2)']); g.lineWidth = 1.5; g.lineJoin = 'round'; g.stroke();
  for (const k of [-1, 1]) { g.save(); g.translate(k * 19, 7); g.scale(k, 1); bossBSm(g, [-8, 2, -5, -7, 6, -7, 12, 1, 13, 8, 0, 9, -8, 8]); g.fillStyle = bossBLin(g, 0, -8, 0, 9, ['#ffe6a0', '#d9a24a', '#7a4418']); g.fill(); g.strokeStyle = CHC.edge; g.lineWidth = 1.2; g.stroke(); bossBLine(g, [-6, 4, 3, 3, 11, 5], '#7a4418', 1); bossBPoly(g, [2, -6, 8, -15, 8, -4]); g.fillStyle = '#ffcf6a'; g.fill(); g.stroke(); g.restore(); }
  // hourglass in his chest
  g.fillStyle = '#1c1038'; bossBSm(g, [-8, 14, 8, 14, 8, 34, -8, 34]); g.fill(); bossBPoly(g, [-6, 15.5, 6, 15.5, 1, 24, 6, 32.5, -6, 32.5, -1, 24]); g.fillStyle = 'rgba(190,255,210,.3)'; g.fill(); g.strokeStyle = '#ffcf6a'; g.lineWidth = 1.2; g.stroke(); bossBLine(g, [-7.5, 14.6, 7.5, 14.6], '#ffcf6a', 2.2); bossBLine(g, [-7.5, 33.4, 7.5, 33.4], '#ffcf6a', 2.2);
}
function chrCrownArt(g) {                          // half a gear and five spires
  g.translate(20, 24); bossBPoly(g, [-15, 0, -17, -9, -12, -7, -11, -16, -6, -9, 0, -23, 6, -9, 11, -16, 12, -7, 17, -9, 15, 0]); g.fillStyle = bossBLin(g, 0, -22, 0, 0, ['#fff2c0', '#ffc95a', '#a8641e']); g.fill(); g.strokeStyle = CHC.edge; g.lineWidth = 1.3; g.lineJoin = 'round'; g.stroke();
  bossBPoly(g, [-15.5, -4, 15.5, -4, 14, 2, -14, 2]); g.fillStyle = '#d9923a'; g.fill(); g.stroke(); for (let i = -2; i <= 2; i++) { bossBDot(g, i * 5.6, -1, 1.7, CHC.edge); bossBDot(g, i * 5.6, -1, 1.2, i % 2 ? '#8cff9a' : '#ff5a7a'); }
}
function chrGloveArt(g) {                          // skeletal glove, wrist at (4,10), fingers to +x
  g.translate(4, 10); for (const [a, l] of [[-.62, 10], [-.22, 13], [.1, 13.4], [.42, 11.5]]) { const x = Math.cos(a), yy = Math.sin(a); bossBLine(g, [5 + x * 2, yy * 5, 5 + x * l * .6, yy * l * .8, 5 + x * l + 1, yy * l * .72 + 2], CHC.edge, 4.2); bossBLine(g, [5 + x * 2, yy * 5, 5 + x * l * .6, yy * l * .8, 5 + x * l + 1, yy * l * .72 + 2], CHC.ivory, 2.5); }
  bossBSm(g, [0, -5, 9, -5, 11, 0, 8, 5, 0, 5, -2, 0]); g.fillStyle = CHC.ivory; g.fill(); g.strokeStyle = CHC.edge; g.lineWidth = 1.2; g.stroke(); bossBPoly(g, [-4, -5.5, 1, -5, 1, 5, -4, 5.5]); g.fillStyle = '#ffc95a'; g.fill(); g.stroke();
}
DRAW.bossChron = (g, e, W, x, y, t) => {
  const gh = ['', '#8cff9a', '#ffc24a', '#ff6a5a'][e.ph || 1], st = e.st, kn = st === 9, fall = (st === 8 || st === 10) && e.sp === 3, dim = kn || fall; let vis = st === 1 ? 1 - e.tm / .28 : st === 2 ? e.tm / .3 : st === 8 && e.sp !== 3 ? 1 - e.tm / .35 : st === 10 ? 1 - e.tm / .6 : fall ? Math.min(1, (e.tm - .35) / .12) : 1; if (e.dying) vis = 1; vis = clamp(vis, 0, 1); if (vis <= 0) return;
  bossBFlash(g, e); const cast = st === 3 ? bossBEase(0, .4, e.tm) : 0, hold = st === 3 && e.tm < e.du ? cast : 0, bob = dim ? 0 : Math.sin(t * 1.8) * 3, cx = x + 17, cy = y + 24 + bob, dir = e.dir;
  light(cx, cy - 6, kn ? 110 : 84, kn ? '#ffd23f' : gh, .8 * vis); if (V.fx) glow(g, cx, cy, 50, kn ? '#ffc24a' : gh, .4 * vis);
  g.save(); g.translate(cx, cy); g.globalAlpha *= vis; if (vis < 1) g.scale(.25 + vis * .75, 1.25 - vis * .25); if (e.dying) { g.globalAlpha *= 1 - bossBEase(1.6, 2.2, e.dT); g.translate(Math.sin(t * 60) * 1.2, 0); }
  const lean = dim ? .3 * dir : Math.sin(t * 1.3) * .05 + hold * -.08 * dir, sink = dim ? -1 : 0; g.translate(0, sink);
  // ghost tail: layered wisps instead of legs
  for (let k = 0; k < 3; k++) { const c = [rgba(gh, .34), 'rgba(120,90,210,.6)', 'rgba(84,56,150,.75)'][k], w = 18 - k * 3, l = dim ? 9 : 40 - k * 7, p = [], y0 = dim ? 8 : 24; const n = 5; p.push(-w, y0 - 6, w, y0 - 6); for (let i = 0; i <= n; i++) { const u = i / n, xx = lerp(w * (dim ? 1.5 : 1), -w * (dim ? 1.5 : 1), u) + Math.sin(t * 2.4 + i + k) * 2.4, yy = y0 + l * (i & 1 ? .55 : 1) + Math.sin(t * 3 + i * 1.8 + k * 2) * 2.2; p.push(xx, yy); } bossBSm(g, p); g.fillStyle = bossBc(c); g.fill(); }
  g.rotate(lean); bossBPart(g, 'bossBChrRobe', 68, 80, 34, 20, chrRobeArt, 0, -16, 0, 1, dim ? .66 : 1);
  if (!bossBF) { const q = (t * .5) % 1; glow(g, 0, dim ? -2 : 8, 11, kn ? '#ffd23f' : gh, .8); g.fillStyle = kn ? '#ffd23f' : mix(gh, '#ffffff', .5); g.globalAlpha *= .9; bossBPoly(g, [-3.6 * (1 - q), 3.4, 3.6 * (1 - q), 3.4, 0, 7]); if (!dim) { g.fill(); bossBPoly(g, [-1 - 4 * q, 16, 1 + 4 * q, 16, 0, 16 - 6 * q]); g.fill(); } g.globalAlpha /= .9; }
  // hood, face, crown
  const hx = dim ? dir * 5 : dir * 2, hy = dim ? -21 : -29; bossBSm(g, [hx - 19, hy + 14, hx - 21, hy - 6, hx - 10, hy - 21, hx + 10, hy - 21, hx + 21, hy - 6, hx + 19, hy + 14, hx + 8, hy + 20, hx - 8, hy + 20]); bossBInk(g, '#2b1850', CHC.edge, 1.4);
  g.save(); g.translate(hx, hy); g.rotate(dim ? .3 * dir + Math.sin(t * 2) * .04 : Math.sin(t * 1.1) * .05); bossBPart(g, 'bossBChrFace', 44, 44, 22, 22, chrFaceArt);
  const wide = hold > 0 || st === 8; for (const k of [-1, 1]) { const ex = k * 5.4 + dir * 1.2; g.save(); g.translate(ex, -2.6); g.rotate(k * (wide ? .42 : .22)); g.scale(1, kn ? .3 : wide ? 1.15 : .9); g.fillStyle = bossBc('#1a0e2c'); g.beginPath(); g.ellipse(0, 0, 4, 3.3, 0, 0, TAU); g.fill(); g.restore(); if (!kn && !bossBF) { bossBDot(g, ex + dir * .8, -2.4, wide ? 2 : 1.5, mix(gh, '#ffffff', .3)); glow(g, ex + dir * .8, -2.4, wide ? 9 : 6, gh, .9); } }
  if (e.ph > 1) bossBLine(g, [-11, 5, -7, 3, -8, -1, -4, -4], '#6a4a30', 1); if (e.ph > 2) { bossBLine(g, [10, 7, 6, 8, 7, 11], '#6a4a30', 1); bossBLine(g, [-3, -13, -2, -9, -5, -7], '#6a4a30', 1); }
  // his moustache IS a pair of clock hands, and it tells the right time
  const mh = kn ? 0 : hold ? t * 9 : (e.hr || 10) / 12 * TAU + Math.PI; for (const [a, l] of [[Math.PI * .5 + .35 + Math.sin(mh) * .3, 9.6], [-Math.PI * .5 - .35 - Math.sin(mh * 1.3) * .3, 9.6]]) { g.save(); g.translate(0, 4.4); g.rotate(a); bossBPoly(g, [-1.6, 0, -2.4, -l * .55, 0, -l, 2.4, -l * .55, 1.6, 0]); bossBInk(g, '#3a2210', null); g.restore(); } bossBDot(g, 0, 4.2, 1.9, '#d9923a');
  if (kn) { bossBLine(g, [-2.5, 9.6, 0, 8.4, 2.5, 9.6], '#3a2210', 1.2); }
  bossBPart(g, 'bossBChrCrown', 40, 30, 20, 24, chrCrownArt, dim ? dir * 5 : 0, dim ? -11 : -13, dim ? .42 * dir : Math.sin(t * 1.5) * .04); g.restore();
  // floating gloves: rest · raised while casting · on the floor while kneeling
  for (const k of [-1, 1]) {
    const rx = k * 31 + Math.sin(t * 1.7 + k) * 2, ry = 4 + Math.cos(t * 2.1 + k) * 3, up = hold * (.75 + .25 * Math.sin(t * 7 + k)), gx = dim ? k * 25 : lerp(rx, k * 34, hold), gy = dim ? 15 : ry - up * 34, a = dim ? (k > 0 ? .5 : Math.PI - .5) : (k > 0 ? .5 : Math.PI - .5) - k * hold * 1.7;
    if (hold && !bossBF) glow(g, gx, gy, 18, e.k === 'S' || e.k === 'K' ? '#8cff9a' : '#ffb84d', .85); g.save(); g.translate(gx, gy); g.rotate(a); if (k < 0) g.scale(1, -1); bossBPart(g, 'bossBChrGlove', 26, 20, 4, 10, chrGloveArt, 0, 0, 0, 1.05); g.restore();
    if (k === dir && !dim) { g.save(); g.translate(gx, gy); g.rotate(k * (.16 + hold * .3) + Math.sin(t * 1.7) * .05); bossBLine(g, [0, 24, 0, -20], CHC.edge, 3.8); bossBLine(g, [0, 24, 0, -20], '#d9a24a', 2); g.translate(0, -20); if (!bossBF) chrHandShape(g, 17, 2.4, '#ffe6a0', CHC.edge); g.restore(); }
  }
  g.restore(); bossBF = 0;
  if (st === 1 || st === 2 || st === 8 && e.sp !== 3) { const k = st === 2 ? e.tm / .3 : 1 - vis; g.strokeStyle = rgba('#8cff9a', (st === 2 ? 1 - k : 1 - k)); g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 14 + k * 34, -Math.PI / 2, -Math.PI / 2 + TAU * (st === 2 ? 1 : 1 - k)); g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * (20 + k * 34), cy + Math.sin(a) * (20 + k * 34)); g.lineTo(cx + Math.cos(a) * (24 + k * 34), cy + Math.sin(a) * (24 + k * 34)); g.stroke(); } }
  if (e.dying) bossBDie(g, cx, cy, e.dT, '#ffd98a'); else if (kn) { bossBStars(g, cx, cy - 36, 22, t); bossBOpen(g, cx, cy - 50, t); }
};
// pie slice on the dial = "do not stand here"; then a burning clock hand sweeps through it
DRAW.chrhand = (g, e, W, x, y, t) => {
  const cx = x + 8, cy = y + 8, vo = e.k >= 2, c1 = vo ? '#ff4fd0' : '#ff7a2c', c2 = vo ? '#ffd0f6' : '#fff0c0', a = chrAng(e), R = 340, run = e.tm >= e.warn, q = clamp((e.tm - Math.max(0, e.warn - 1.2)) / Math.min(e.warn, 1.2), 0, 1), P2 = a => [cx + Math.sin(a) * R, cy + Math.cos(a) * R], arc = (a0, a1) => { g.beginPath(); g.moveTo(cx, cy); const n = 10; for (let i = 0; i <= n; i++) { const p = P2(lerp(a0, a1, i / n)); g.lineTo(p[0], p[1]); } g.closePath(); }, end = clamp((e.warn + e.dur + .15 - e.tm) / .15, 0, 1);
  if (q <= 0) return;                               // a queued slice shows 1.2 s before it burns
  arc(run ? a : e.a0, e.a1); g.fillStyle = rgba(c1, (run ? .2 : .1 + .13 * q + (q > .6 ? .07 * Math.sin(t * 22) : 0)) * end); g.fill();
  if (!run) { arc(e.a0, lerp(e.a0, e.a1, q)); g.fillStyle = rgba(c1, .15); g.fill(); g.setLineDash([7, 5]); g.lineDashOffset = -t * 30; g.strokeStyle = rgba(c2, .3 + .5 * q); g.lineWidth = 1.5; for (const b of [e.a0, e.a1]) { const p = P2(b); g.beginPath(); g.moveTo(cx, cy); g.lineTo(p[0], p[1]); g.stroke(); } g.setLineDash([]); }
  const sh = run ? 1 : q * .6, sx = Math.sin(a), sy = Math.cos(a); g.save(); g.translate(cx, cy); g.rotate(Math.PI - a); g.globalAlpha = end;
  if (run) { g.globalCompositeOperation = 'lighter'; g.fillStyle = rgba(c1, .35); g.fillRect(-9, -R, 18, R); g.fillStyle = rgba(c1, .6); g.fillRect(-4.5, -R, 9, R); g.globalCompositeOperation = 'source-over'; g.fillStyle = c2; g.fillRect(-1.8 - Math.sin(t * 60) * .5, -R, 3.6 + Math.sin(t * 60), R); for (let r = 40; r < R; r += 56) { bossBPoly(g, [0, -r - 13, 5.5, -r, 0, -r + 7, -5.5, -r]); g.fillStyle = c2; g.fill(); } }
  else { g.globalAlpha = sh; g.fillStyle = c2; g.fillRect(-.8, -R, 1.6, R); } g.restore(); bossBDot(g, cx, cy, run ? 9 : 6, c1); bossBDot(g, cx, cy, run ? 5.5 : 3.5, c2);
  if (run) for (let r = 40; r < 260; r += 55) light(cx + sx * r, cy + sy * r, 48, c1, .8 * end);
};
function chrBladeArt(g) { g.translate(24, 20); bossBPoly(g, [-3, -18, 3, -18, 4, -10, -4, -10]); g.fillStyle = '#d9a24a'; g.fill(); g.beginPath(); g.moveTo(-20, -3); g.quadraticCurveTo(-13, 3, -11, -7); g.lineTo(11, -7); g.quadraticCurveTo(13, 3, 20, -3); g.quadraticCurveTo(19, 17, 0, 18); g.quadraticCurveTo(-19, 17, -20, -3); g.closePath(); g.fillStyle = bossBLin(g, 0, -6, 0, 18, ['#ffb84d', '#ff6a3c', '#ffe8d0']); g.fill(); g.strokeStyle = CHC.edge; g.lineWidth = 1.5; g.stroke(); g.strokeStyle = '#fff6e0'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-18.4, 1); g.quadraticCurveTo(-16, 15.6, 0, 16.4); g.quadraticCurveTo(16, 15.6, 18.4, 1); g.stroke(); bossBDot(g, 0, -2, 8, CHC.edge); bossBDot(g, 0, -2, 6.6, '#ffcf6a'); bossBDot(g, 0, -2, 4.6, '#7a2a1c'); bossBDot(g, 0, -2, 3.4, '#ff5a3c'); bossBDot(g, -1, -3.1, 1.1, '#ffe0c0'); }
DRAW.chrpend = (g, e, W, x, y, t) => {
  const px = x + 8, py = y + 8, a = chrPendA(e), end = e.warn + e.n * Math.PI / CHR_PW, f = clamp((end + .4 - e.tm) / .4, 0, 1) * clamp(e.tm / .2, 0, 1), bx = px + Math.sin(a) * CHR_PL, by = py + Math.cos(a) * CHR_PL; g.globalAlpha = f;
  if (e.tm < e.warn + 1.5) { g.fillStyle = '#ffb84d'; for (let i = -9; i <= 9; i++) { const q = i / 9 * CHR_PA, on = .5 + .5 * Math.sin(t * 9 - i * e.side * -.7); g.globalAlpha = f * (.25 + .55 * on) * (e.tm < e.warn ? 1 : 1 - (e.tm - e.warn) / 1.5); g.beginPath(); g.arc(px + Math.sin(q) * CHR_PL, py + Math.cos(q) * CHR_PL, 1.6, 0, TAU); g.fill(); } g.globalAlpha = f; }
  if (e.tm > e.warn) { const v = -e.side * Math.sin(CHR_PW * (e.tm - e.warn)); for (let i = 1; i < 4; i++) { const q = a - v * i * .06; g.globalAlpha = f * .16 * (4 - i) * Math.abs(v); bossBPart(g, 'bossBChrBlade', 48, 42, 24, 20, chrBladeArt, px + Math.sin(q) * CHR_PL, py + Math.cos(q) * CHR_PL, -q); } g.globalAlpha = f; }
  bossBLine(g, [px, py, bx, by], CHC.edge, 4.4); bossBLine(g, [px, py, bx, by], '#c8924a', 2.2); bossBDot(g, px, py, 6, CHC.edge); bossBDot(g, px, py, 4.4, '#ffcf6a'); glow(g, bx, by, 26, '#ff8a3c', .5 * f); light(bx, by, 52, '#ffa04d', .8 * f); bossBPart(g, 'bossBChrBlade', 48, 42, 24, 20, chrBladeArt, bx, by, -a + (e.tm < e.warn ? Math.sin(t * 40) * .03 : 0));
};
function chrCogArt(g) { g.translate(13, 13); chrGear(g, 8, 9, 4); g.fillStyle = bossBRad(g, 0, 0, 12, ['#ffe6a0', '#ffb04a', '#ff5a2c']); g.fill(); g.strokeStyle = CHC.edge; g.lineWidth = 1.3; g.lineJoin = 'round'; g.stroke(); bossBDot(g, 0, 0, 3.6, CHC.edge); bossBDot(g, 0, 0, 2, '#ff8a3c'); g.strokeStyle = '#a8501c'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 5.8, 0, TAU); g.stroke(); }
DRAW.chrcog = (g, e, W, x, y, t) => {
  const u = chrCogU(e), back = e.tm > 1.4; g.fillStyle = back ? '#8cff9a' : '#ffb84d'; for (let i = 0; i <= 14; i++) { const q = i / 14, on = back ? q < u : e.tm > .95 || q < u + .25; if (!on) continue; g.globalAlpha = back || e.tm > .95 ? .8 : .35; g.beginPath(); g.arc(chrCogX(e, q), chrCogY(e, q), back || e.tm > .95 ? 1.7 : 1.2, 0, TAU); g.fill(); } g.globalAlpha = 1; if (e.tm < 0) { return; }
  const cx = chrCogX(e, u), cy = chrCogY(e, u), stuck = e.tm > .95 && e.tm < 1.4, r = (back ? -1 : 1) * t * 11; glow(g, cx, cy, 20, back ? '#8cff9a' : '#ff8a3c', .6); light(cx, cy, 40, back ? '#8cff9a' : '#ff9a4d', .75); bossBPart(g, 'bossBChrCog', 26, 26, 13, 13, chrCogArt, cx + (stuck ? Math.sin(t * 60) * .9 : 0), cy, stuck ? 1 : r);
  if (back) { g.strokeStyle = 'rgba(190,255,210,.9)'; g.lineWidth = 1.4; g.beginPath(); g.arc(cx, cy, 13.5, r, r + 4); g.stroke(); }
};
DRAW.chrslow = (g, e, W, x, y, t) => {
  const cx = x + 38, cy = y + 38, on = e.tm > .75, a = on ? clamp((4.75 - e.tm) / .4, 0, 1) : .7 + .3 * Math.sin(t * 20), r = on ? 40 : 40 * bossBEase(0, .75, e.tm); g.globalAlpha = a; g.fillStyle = 'rgba(110,255,160,.13)'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.strokeStyle = '#8cff9a'; g.lineWidth = 1.8; if (!on) g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]);
  g.lineWidth = 1; for (let i = 0; i < 2; i++) { const q = 1 - (t * .28 + i / 2) % 1; g.globalAlpha = a * Math.sin(q * 3.1) * .7; g.beginPath(); g.arc(cx, cy, r * q, 0, TAU); g.stroke(); } g.globalAlpha = a * .75; for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; bossBLine(g, [cx + Math.cos(q) * r * .84, cy + Math.sin(q) * r * .84, cx + Math.cos(q) * r * .92, cy + Math.sin(q) * r * .92], '#c8ffd4', i % 3 ? 1 : 2); }
  bossBLine(g, [cx, cy, cx + Math.cos(t * .7) * r * .6, cy + Math.sin(t * .7) * r * .6], '#c8ffd4', 1.6); bossBLine(g, [cx, cy, cx + Math.cos(t * .12) * r * .4, cy + Math.sin(t * .12) * r * .4], '#c8ffd4', 2.4); light(cx, cy, 64, '#8cff9a', .5 * a);
};

// ---------------------------------------------------------------- 7 · HOARFANG
const HOC = { edge: '#0c1c46', ice: '#bfeeff', iceHi: '#ffffff', iceLo: '#5a9ae0', deep: '#24488e', fur: '#f4fbff', furLo: '#a8c8ee', eye: '#7df0ff' };
const hoarPadArt = g => hoarLinkArt(g, 0, 1);
function hoarLinkArt(g, w, plain) {                // armoured body link, radius 14, spine up, centre (22,26)
  g.translate(22, 26); if (plain !== 1) { bossBPoly(g, [-9, -9, -4, -23, 1, -13, 6, -20, 10, -8]); g.fillStyle = bossBLin(g, 0, -23, 0, -6, ['#ffffff', '#9fe6ff', '#4a90dc']); g.fill(); g.strokeStyle = HOC.edge; g.lineWidth = 1.2; g.lineJoin = 'round'; g.stroke(); }
  g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.fillStyle = bossBRad(g, -3, -7, 22, ['#e6f8ff', '#8cc4f4', '#3f74c4', '#1c3478']); g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(226,246,255,.9)'; g.beginPath(); g.ellipse(0, 13, 12, 6.5, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(28,52,120,.55)'; g.lineWidth = 1; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 5 - 2, 7); g.lineTo(i * 5, 15); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 11.6, -2.6, -.9); g.stroke();
  g.fillStyle = 'rgba(190,238,255,.85)'; for (const [x, yy] of [[-6, -3], [3, -5], [8, 1], [-2, 3]]) { bossBPoly(g, [x - 3, yy, x, yy - 3, x + 3, yy, x, yy + 3]); g.fill(); } g.restore(); g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.strokeStyle = HOC.edge; g.lineWidth = 1.5; g.stroke();
}
function hoarSkullArt(g) {                         // upper head facing +x, skull centre at (34,34)
  g.translate(34, 34);
  for (const [k, c] of [[0, ['#7ac0f4', '#3a6cc0']], [1, ['#ffffff', '#8fdcff']]]) { bossBSm(g, k ? [-2, -12, -9, -21, -21, -27, -33, -25, -22, -19, -15, -9] : [6, -11, 2, -19, -8, -27, -19, -29, -10, -21, -4, -9]); g.fillStyle = bossBLin(g, -30, -28, 0, -8, c); g.fill(); g.strokeStyle = HOC.edge; g.lineWidth = 1.3; g.stroke(); }
  const p = [-17, -4, -13, -14, 0, -17, 10, -13, 20, -9, 33, -7, 39, -1, 37, 5, 22, 6, 6, 7, -8, 10, -17, 6];
  bossBSm(g, p); g.fillStyle = bossBLin(g, 0, -17, 0, 10, ['#ffffff', '#cdeeff', '#7ab4ec', '#3f74c4']); g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.75)'; bossBSm(g, [2, -16, 14, -12, 34, -7, 34, -4, 14, -7, 0, -9]); g.fill(); g.strokeStyle = 'rgba(36,72,142,.5)'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(21 + i * 4, -7); g.lineTo(20 + i * 4, -3); g.stroke(); } g.restore();
  for (let i = 0; i < 6; i++) { const x = 35 - i * 5, l = [9, 4, 6, 4, 5, 3.4][i]; bossBPoly(g, [x - 2, 3.4, x + 2, 3.4, x - .6, 3.4 + l]); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = HOC.edge; g.lineWidth = .8; g.stroke(); }
  bossBSm(g, p); g.strokeStyle = HOC.edge; g.lineWidth = 1.5; g.stroke(); bossBSm(g, [33, -8, 38, -6, 40, -2, 35, -3]); g.fillStyle = '#24488e'; g.fill(); bossBPoly(g, [-6, -15, 6, -14.5, 21, -7.5, 20, -5, 7, -8.5, -3, -9]); g.fillStyle = bossBLin(g, 0, -15, 0, -5, ['#ffffff', '#8fdcff']); g.fill(); g.strokeStyle = HOC.edge; g.lineWidth = 1.2; g.lineJoin = 'round'; g.stroke();   // nose, heavy brow
}
function hoarJawArt(g) { g.translate(8, 6); const p = [-8, -4, 4, 0, 18, -1, 30, -4, 33, 1, 24, 8, 8, 10, -8, 7]; bossBSm(g, p); g.fillStyle = bossBLin(g, 0, -4, 0, 10, ['#8cc4f4', '#4a80cc', '#24488e']); g.fill(); for (let i = 0; i < 5; i++) { const x = 28 - i * 5, l = [8, 4, 5, 3.6, 3][i]; bossBPoly(g, [x - 2, .6, x + 2, .2, x + .6, -l]); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = HOC.edge; g.lineWidth = .8; g.stroke(); } bossBSm(g, p); g.strokeStyle = HOC.edge; g.lineWidth = 1.5; g.stroke(); bossBPoly(g, [6, 8, 12, 9, 7, 16]); g.fillStyle = '#dff6ff'; g.fill(); g.stroke(); }
function hoarMane(g, t, r, n, a0, a1, wind, col, edge) {        // ring of fur tufts around the origin
  const p = []; for (let i = 0; i <= n; i++) { const u = i / n, a = lerp(a0, a1, u), l = r * (1 + .16 * Math.sin(i * 2.4)) + Math.sin(t * 4 + i * 1.3) * 1.6, d = (a1 - a0) / n * .5, b = a - d; p.push(Math.cos(b) * r * .52, Math.sin(b) * r * .52, Math.cos(a) * l - wind * (1 + .3 * Math.sin(t * 6 + i)), Math.sin(a) * l + 1.5); } p.push(Math.cos(a1) * r * .4, Math.sin(a1) * r * .4);
  g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) { const mx = p[i], my = p[i + 1]; g.quadraticCurveTo((p[i - 2] + mx) / 2 + (my - p[i - 1]) * .16, (p[i - 1] + my) / 2 - (mx - p[i - 2]) * .16, mx, my); if (i + 3 < p.length) g.quadraticCurveTo((mx + p[i + 2]) / 2, (my + p[i + 3]) / 2 + 1, p[i + 2], p[i + 3]); } g.closePath(); bossBInk(g, col, edge, 1.2);
}
const hoarP2 = [0, 0, 0];
const hoarAt = (W, e, k) => { const h = hoarSeg(W, e, k); hoarP2[0] = h.x; hoarP2[1] = h.y; hoarP2[2] = h.v; return hoarP2; };
function hoarHole(g, x, F, t, k, w) {              // burst floor: cracks, rubble, spray
  g.fillStyle = 'rgba(6,18,54,.85)'; g.beginPath(); g.ellipse(x, F + 2, w, 4.4, 0, 0, TAU); g.fill(); for (let i = 0; i < 7; i++) { const u = i / 6 - .5, h = 6 + hash2(i, 3) * 6, q = x + u * w * 2.2, r = 5.5 + hash2(i, 5) * 2.5; bossBSm(g, [q - r, F + 4, q - r * .8, F - h * .7 * k, q + u * 4, F - h * k, q + r * .8, F - h * .6 * k, q + r, F + 4]); g.fillStyle = i % 2 ? '#f4fbff' : '#c4e6fa'; g.fill(); g.strokeStyle = HOC.edge; g.lineWidth = 1.1; g.stroke(); }
}
function hoarSpray(g, x, F, t, n, h, k) { g.fillStyle = '#ffffff'; for (let i = 0; i < n; i++) { const u = (t * 1.7 + i * .618) % 1, a = (hash2(i, 7) - .5) * 1.9; g.globalAlpha = k * (1 - u); const s = 1 + hash2(i, 1) * 2.4; g.beginPath(); g.arc(x + Math.sin(a) * h * u * 1.1, F - (Math.cos(a) * h * u * 1.6 - 60 * u * u * h / 40), s, 0, TAU); g.fill(); } g.globalAlpha = 1; }
function hoarCracks(g, x, F, t, k) {               // glowing cracks: "here!"
  light(x, F, 50 + k * 30, '#7df0ff', .5 + k * .5); glow(g, x, F, 26 + k * 16, '#7df0ff', .35 + k * .5); const j = Math.sin(t * 60) * k; for (const [c, w] of [['#0c3a8a', 3], ['#eaffff', 1.4]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 7 * Math.PI, l = (12 + hash2(i, 9) * 12) * (.4 + k * .6); g.moveTo(x + j, F + 2); g.lineTo(x + Math.cos(a) * l * .5 + 2, F + 2 + Math.sin(a) * l * .3); g.lineTo(x + Math.cos(a) * l * 1.3, F + 3 + Math.sin(a) * l * .55); } g.stroke(); }
  bossBSm(g, [x - 24, F + 3, x - 12, F - 5 - k * 6, x + j, F - 7 - k * 9, x + 12, F - 5 - k * 6, x + 24, F + 3]); bossBInk(g, '#f4fbff', HOC.edge, 1.2); for (let i = 0; i < 4; i++) bossBPoly(g, [x - 13 + i * 8, F - 2, x - 10 + i * 8 + j, F - 9 - k * 9 - (i % 2) * 4, x - 6 + i * 8, F - 2]), bossBInk(g, '#9fe6ff', HOC.edge, .9); hoarSpray(g, x, F - 4, t, 10, 24, k);
}
function hoarStorm(g, t, k) {                      // phase 3 blizzard, screen-wide but only a few strokes
  const w = V.vw / V.zoom, h = V.vh / V.zoom; g.strokeStyle = '#ffffff'; g.lineCap = 'round'; for (let b = 0; b < 3; b++) { g.lineWidth = .7 + b * .5; g.globalAlpha = k * (.28 + b * .1); g.beginPath(); for (let i = 0; i < 12; i++) { const q = hash2(i, b), u = (t * (.7 + b * .35) + q * 7) % 1.2 - .1, yy = (hash2(b, i) + u * .35) % 1; g.moveTo(V.x + w * (1 - u), V.y + h * yy); g.lineTo(V.x + w * (1 - u) + 14 + b * 9, V.y + h * yy - 4 - b * 2); } g.stroke(); } g.globalAlpha = 1;
}
DRAW.bossHoar = (g, e, W, x, y, t) => {
  if (e.ph === 3 && !e.dying) hoarStorm(g, t, 1);
  const A = W.L.arena, F = A.y1 - 48, st = e.st, tm = e.tm; if (!e.in) { const p = .5 + .5 * Math.sin(t * 1.2); light(e.x + 18, F, 50, '#7df0ff', .4 * p); bossBSm(g, [e.x - 14, F + 3, e.x + 2, F - 6 - p * 2, e.x + 18, F - 10 - p * 3, e.x + 34, F - 6 - p * 2, e.x + 50, F + 3]); bossBInk(g, '#f4fbff', HOC.edge, 1.2); return; }
  if (st === 0 && !e.dying) {                      // the travelling mound
    const v = e.bx - (hoarSt.x || e.bx), d = v >= 0 ? 1 : -1; hoarSt.x = lerp(hoarSt.x || e.bx, e.bx, .3); const m = clamp(tm + 1.1, 0, 1), b = Math.sin(t * 22) * 1.2; light(e.bx, F - 4, 64, '#7df0ff', .7 * m); bossBSm(g, [e.bx - 34 * m - d * 8, F + 3, e.bx - 16, F - 7 * m + b, e.bx + d * 3, F - 17 * m - b, e.bx + 16, F - 7 * m + b, e.bx + 34 * m - d * 8, F + 3]); bossBInk(g, '#f4fbff', HOC.edge, 1.3);
    for (let i = -1; i <= 1; i++) { bossBPoly(g, [e.bx + i * 10 - 4, F - 8 * m, e.bx + i * 10 - d * 5, F - (22 - Math.abs(i) * 5) * m + b, e.bx + i * 10 + 4, F - 8 * m]); bossBInk(g, '#8fdcff', HOC.edge, 1); } hoarSpray(g, e.bx - d * 14, F - 4, t, 9, 18, .9 * m); return;
  }
  if (st === 1 || st === 3 || st === 10) { hoarCracks(g, e.bx, F, t, clamp(tm / .5, 0, 1)); if (st === 1) { g.globalAlpha = .55; g.fillStyle = '#7df0ff'; for (let i = 1; i < 9; i++) { const u = i / 9; g.beginPath(); g.arc(lerp(e.bx, e.tx, u), F - 6 - 78 * Math.sin(Math.PI * u), 1.5, 0, TAU); g.fill(); } g.globalAlpha = 1; } return; }
  if (st === 8) {                                  // eyes in the dark hole, snow blowing out along the lane
    const ex = e.dir > 0 ? A.x0 + 16 : A.x1 - 16, k = clamp(tm / .4, 0, 1), d = e.dir; light(ex, F - 14, 90, '#7df0ff', k); g.fillStyle = 'rgba(6,14,44,.92)'; g.beginPath(); g.ellipse(ex - d * 2, F - 15, 12 * k, 19 * k, 0, 0, TAU); g.fill(); for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI - Math.PI / 2, r = 19 + (i % 2) * 4; bossBPoly(g, [ex + d * Math.cos(a - .2) * 10, F - 15 + Math.sin(a - .2) * 18, ex + d * Math.cos(a) * r * .8, F - 15 + Math.sin(a) * r, ex + d * Math.cos(a + .2) * 10, F - 15 + Math.sin(a + .2) * 18]); bossBInk(g, '#dff6ff', HOC.edge, 1); }
    for (const q of [0, 8]) { glow(g, ex + d * q - d * 3, F - 18, 11, '#7df0ff', k); bossBPoly(g, [ex + d * (q - 5), F - 20, ex + d * (q + 1), F - 18, ex + d * (q - 4), F - 16]); g.fillStyle = '#eaffff'; g.fill(); } g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6; g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const u = (t * 2.2 + i * .618) % 1; g.globalAlpha = Math.sin(u * 3.1) * .8 * k; g.beginPath(); g.moveTo(ex + d * u * 230, F - 4 - hash2(i, 2) * 24); g.lineTo(ex + d * (u * 230 + 20), F - 4 - hash2(i, 2) * 24); g.stroke(); } g.globalAlpha = 1; return;
  }
  // ---- visible wyrm: tail → head
  bossBFlash(g, e); if (e.dying) g.globalAlpha *= 1 - bossBEase(1.7, 2.2, e.dT); const open = st === 7, neck = st !== 2 && st !== 9, n = neck ? 6 : HOAR_N, sk = e.dying ? Math.sin(t * 60) * 1.4 : 0;
  g.save(); g.beginPath(); g.rect(A.x0 + (st === 9 ? 0 : -40), A.y0 - 60, A.x1 - A.x0 + (st === 9 ? 0 : 80), F - A.y0 + 63); g.clip();
  for (let k = n; k > 0; k -= .5) {
    let q = hoarAt(W, e, k), sx = q[0] + sk, sy = q[1]; if (!q[2] && !neck) continue; q = hoarAt(W, e, k - .5); if (!q[2] && !neck) { q[0] = sx + e.dir * 4; q[1] = sy; } const a = Math.atan2(q[1] - sy, q[0] - sx), r = neck ? 14 - k * .1 : hoarR(k) + 1, s = r / 14, flip = Math.cos(a) < 0 ? -1 : 1;
    if (k === 1 || k === 2 && !neck) { g.save(); g.translate(sx, sy); g.rotate(a); hoarMane(g, t + k, 23 * s, 9, -2.9, -.25, 4, k === 1 ? '#ffffff' : HOC.furLo, HOC.edge); g.restore(); }
    const pad = k % 1; bossBPart(g, pad ? 'bossBHoarPad' : 'bossBHoarLink', 44, 44, 22, 26, pad ? hoarPadArt : hoarLinkArt, sx, sy, a, s, s * flip);
    if (!neck && k === HOAR_N) { g.save(); g.translate(sx, sy); g.rotate(a); for (const q of [-.5, 0, .5]) { bossBPoly(g, [-4, -3 + q * 6, -20 - (1 - Math.abs(q)) * 10, q * 22 + Math.sin(t * 9) * 3, -4, 3 + q * 6]); bossBInk(g, '#bfeeff', HOC.edge, 1.1); } g.restore(); }
  }
  g.restore();
  const h = hoarAt(W, e, 0); if (h[2] || neck) {
    const hx = h[0] + sk, hy = h[1], d = e.dir; let a; if (st === 2) { const s = tm / HOAR_LEAP; a = Math.atan2(-118 * Math.PI * Math.cos(Math.PI * s), e.tx - e.bx); } else if (st === 6 || open) a = d > 0 ? 1.15 : Math.PI - 1.15; else if (st === 5) a = d > 0 ? .25 - .5 * bossBEase(.3, .7, tm) : Math.PI - .25 + .5 * bossBEase(.3, .7, tm); else if (st === 11 || st === 12) a = d > 0 ? .28 : Math.PI - .28; else if (st === 13) a = -Math.PI / 2 + d * .6; else if (st === 4) a = -Math.PI / 2 + d * lerp(.2, 1.4, tm / .45); else a = d > 0 ? 0 : Math.PI;
    const jaw = open ? .3 : st === 5 ? .2 + .55 * bossBEase(.05, .35, tm) : st === 6 || st === 2 ? .6 : st === 12 ? .75 + Math.sin(t * 40) * .04 : st === 11 ? .15 + .35 * bossBEase(.4, 1.2, tm) : .5, eye = st === 5 || st === 6 || st === 9 || st === 2 ? '#ff5a7a' : '#7df0ff', left = Math.cos(a) < 0;
    light(hx, hy, open ? 100 : 80, open ? '#ffd23f' : '#9fe8ff', open ? .55 : .8); g.save(); if (st !== 9) { g.beginPath(); g.rect(hx - 90, F - 220, 180, 222); g.clip(); } g.translate(hx, hy - (open ? 7 : 0)); g.rotate(a); if (left) g.scale(1, -1); if (st === 5) g.translate(Math.sin(t * 60) * .7, 0); g.translate(-3, 0);
    hoarMane(g, t, 34, 10, 1.25, TAU - 2.1, st === 2 || st === 9 ? 6 : 1, ['', HOC.furLo, '#8fd0ff', '#d08aea'][e.ph], HOC.edge); hoarMane(g, t + 1.7, 27, 9, 1.4, TAU - 2.2, st === 2 || st === 9 ? 5 : 1, ['', '#ffffff', '#e0f8ff', '#ffe0f6'][e.ph], null);
    bossBSm(g, [2, 2, 30, 2, 28, 4 + jaw * 20, 8, 8 + jaw * 10]); g.fillStyle = bossBc(st === 11 || st === 12 ? '#7df0ff' : '#1a2a6e'); g.fill(); if ((st === 11 || st === 12) && !bossBF) glow(g, 20, 9, 20 + 6 * Math.sin(t * 20), '#c8fbff', st === 11 ? clamp((tm - .4) / .7, 0, 1) : 1);
    bossBPart(g, 'bossBHoarJaw', 44, 26, 8, 6, hoarJawArt, 0, 5, jaw); bossBPart(g, 'bossBHoarSkull', 78, 56, 34, 34, hoarSkullArt);
    if (e.ph > 1) { bossBLine(g, [-10, -10, -5, -6, -7, -2, -2, 2], '#24488e', 1.3); if (e.ph > 2) { bossBLine(g, [24, -8, 21, -3, 25, 0, 23, 4], '#24488e', 1.3); if (!bossBF) glow(g, -5, -5, 9, '#ff6ad0', .7); } }
    if (open) { bossBSm(g, [2, -9, 17, -8, 17, 0, 2, 0]); bossBInk(g, '#eafaff', HOC.edge, 1); bossBLine(g, [6, -7, 13, -2], HOC.edge, 1.9); bossBLine(g, [13, -7, 6, -2], HOC.edge, 1.9); } else { bossBPoly(g, [2, -8.6, 18, -5.4, 13, -1, 5, -1.4]); bossBInk(g, '#0c1236', HOC.edge, 1); bossBPoly(g, [4.4, -7, 16, -4.8, 12, -2, 6, -2.4]); bossBInk(g, eye, null); if (!bossBF) { bossBPoly(g, [9.4, -6.2, 11.4, -5.8, 10.6, -2.2, 9.8, -2.2]); g.fillStyle = '#12082e'; g.fill(); glow(g, 10, -4.4, 17, eye, .9); } }
    for (const q of [0, 1]) { g.strokeStyle = bossBc('#dff6ff'); g.lineWidth = 1.5; g.beginPath(); g.moveTo(33, -3 + q * 4); g.quadraticCurveTo(40, 6 + q * 4 + Math.sin(t * 5 + q) * 3, 28 - q * 4, 17 + Math.sin(t * 4 + q) * 3); g.stroke(); } g.restore();
  }
  bossBF = 0; g.globalAlpha = 1;
  if (open) hoarHole(g, h[0] + e.dir * 7, F, t, 1.15, 25);
  if (neck) { hoarHole(g, e.bx, F, t, st === 13 ? 1 - tm / .7 : 1, 24); if (st === 4) hoarSpray(g, e.bx, F, t, 14, 50, 1 - tm / .6); }
  if (st === 2) { const s = tm / HOAR_LEAP, tail = s - HOAR_N * HOAR_DS; if (tail < .06) { hoarHole(g, e.bx, F, t, 1, 22); hoarSpray(g, e.bx, F, t, 14, 46, clamp(1 - s, 0, 1)); } if (s > .88) { hoarHole(g, e.tx, F, t, 1, 22); hoarSpray(g, e.tx, F, t, 14, 40, clamp(1.7 - s, 0, 1)); } }
  if (st === 9) hoarSpray(g, hoarAt(W, e, 0)[0] + e.dir * 16, F, t, 12, 26, 1);
  if (st === 12) {                                 // breath: a cone of rime rolling along the floor
    const q = hoarAt(W, e, 0), mx = q[0] + e.dir * 22, my = q[1] + 10, k = Math.min(1, tm / .15) * clamp((2.3 - tm) / .3, 0, 1), fx = clamp(e.bx + e.dir * (60 + e.i * 18), A.x0 + 10, A.x1 - 10); g.globalAlpha = .34 * k; g.fillStyle = '#dffaff'; g.beginPath(); g.moveTo(mx, my - 4); g.quadraticCurveTo((mx + fx) / 2, F - 44 + Math.sin(t * 30) * 2, fx, F - 24); g.lineTo(fx, F); g.quadraticCurveTo((mx + fx) / 2, F - 4, mx, my + 6); g.fill(); g.globalAlpha = 1; g.fillStyle = '#ffffff'; for (let i = 0; i < 20; i++) { const u = (t * 2.4 + i * .618) % 1; g.globalAlpha = k * (1 - u * .6); g.beginPath(); g.arc(lerp(mx, fx, u), lerp(my, F - 12, Math.min(1, u * 1.7)) + (hash2(i, 4) - .5) * 24 * u, 1 + u * 2.4, 0, TAU); g.fill(); } g.globalAlpha = 1; light(fx, F - 12, 60, '#bff4ff', .7 * k);
  }
  if (e.dying) { const q = hoarAt(W, e, 0); bossBDie(g, q[0], q[1], e.dT, '#9fe8ff'); }
 else if (open) { const q = hoarAt(W, e, 0); bossBStars(g, q[0], F - 36, 20, t); bossBOpen(g, q[0], F - 58, t); }
};
const hoarSt = { x: 0 };
function hoarFangArt(g) { g.translate(11, 27); for (const [x, h, w, c] of [[-5, 13, 3.6, '#8fdcff'], [5.4, 15, 3.6, '#8fdcff'], [0, 25, 5, '#dff8ff']]) { bossBPoly(g, [x - w, 0, x + x * .18, -h, x + w, 0]); g.fillStyle = bossBLin(g, 0, -h, 0, 0, ['#ff1f58', '#ff5c86', c, '#3a78d0']); g.fill(); g.strokeStyle = HOC.edge; g.lineWidth = 1.2; g.lineJoin = 'round'; g.stroke(); bossBLine(g, [x - w * .2, -h * .6, x - w * .4, -h * .2], 'rgba(255,255,255,.9)', 1); } }
DRAW.hoarspk = (g, e, W, x, y, t) => {
  const w = e.warn || .4, cx = x + 8, F = y + 24; if (e.tm < 0) return; if (e.tm < w) { const k = e.tm / w; glow(g, cx, F, 14 + k * 6, '#ff7a9a', .35 + k * .4); g.strokeStyle = rgba('#ffffff', .4 + k * .6); g.lineWidth = 1.6; g.beginPath(); g.ellipse(cx, F, 9 * k + 2, 2.6, 0, 0, TAU); g.stroke(); bossBPoly(g, [cx - 4, F, cx, F - 5 * k, cx + 4, F]); g.fillStyle = '#dff8ff'; g.fill(); return; }
  const k = e.tm < w + .08 ? (e.tm - w) / .08 : clamp((w + .62 - e.tm) / .14, 0, 1); light(cx, F - 10, 34, '#ff7a9a', .4 * k); glow(g, cx, F - 20, 11, '#ff2a62', .5 * k); bossBPart(g, 'bossBHoarFang', 22, 28, 11, 27, hoarFangArt, cx, F + 1, 0, 1, Math.max(.02, k * 1.06));
};
function hoarIclArt(g) { g.translate(9, 2); bossBPoly(g, [-7, -1, 7, -1, 5, 9, 0, 27, -5, 9]); g.fillStyle = bossBLin(g, 0, 0, 0, 27, ['#ffffff', '#a8e6ff', '#ff7a9e', '#ff1f58']); g.fill(); g.strokeStyle = HOC.edge; g.lineWidth = 1.3; g.lineJoin = 'round'; g.stroke(); bossBLine(g, [-3, 2, -1.6, 14], 'rgba(255,255,255,.95)', 1.3); }
DRAW.hoaricl = (g, e, W, x, y, t) => { const F = W.L.arena.y1 - 48, cx = x + 6, warn = e.tm < e.warn, k = clamp(e.tm / e.warn, 0, 1), j = warn ? Math.sin(t * 55) * k * 1.4 : 0; if (warn) { g.strokeStyle = rgba('#ff7a9a', .18 + k * .35); g.lineWidth = 1; g.setLineDash([3, 5]); g.beginPath(); g.moveTo(cx, y + 26); g.lineTo(cx, F); g.stroke(); g.setLineDash([]); } g.fillStyle = rgba('#ff5a7a', .25 + k * .4); g.beginPath(); g.ellipse(cx, F + 1, 11 * (1.3 - k * .3), 2.6, 0, 0, TAU); g.fill(); glow(g, cx, y + 12, 18, '#9fe8ff', .5); light(cx, y + 14, 36, '#9fe8ff', .5); if (!warn) { g.globalAlpha = .4; g.fillStyle = '#dff8ff'; g.fillRect(cx - 3, y - 26, 6, 28); g.globalAlpha = 1; } bossBPart(g, 'bossBHoarIcl', 18, 30, 9, 2, hoarIclArt, cx + j, y - 1, j * .04, 1, warn ? .5 + .5 * Math.min(1, e.tm / .25) : 1); };

// ---------------------------------------------------------------- 8 · THE HOLLOW KING
const KGC = { edge: '#050208', cloak: '#150a28', rim: '#8a3cff', mag: '#ff3c9a', gold: '#ffc04a', mask: '#f4ecff' };
const KING_LIGHTS = ['#9be86a', '#4dfff0', '#ffd0a0', '#ff7a1a', '#7dffe0', '#ffb84d', '#aee8ff', '#ffe27a'];   // one stolen light per world
function kingSkyArt(g) {                           // the swallowed night inside his cloak
  g.fillStyle = bossBRad(g, 60, 66, 62, ['#6a2ab8', '#3a1488', '#1a0a4a', '#08031a']); g.fillRect(0, 0, 120, 120); g.globalCompositeOperation = 'lighter'; for (const [x, y, r, c] of [[44, 44, 30, 'rgba(255,60,154,.3)'], [80, 74, 34, 'rgba(60,140,255,.26)'], [56, 94, 26, 'rgba(255,120,220,.24)']]) { g.fillStyle = bossBRad(g, x, y, r, [c, 'rgba(0,0,0,0)']); g.fillRect(0, 0, 120, 120); }
  for (let i = 0; i < 90; i++) { const a = hash2(i, 1), s = .35 + a * a * 1.1; g.fillStyle = `rgba(255,255,255,${.35 + a * .65})`; g.beginPath(); g.arc(hash2(i, 2) * 120, hash2(i, 3) * 120, s, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over';
}
function kingMaskArt(g) {                          // porcelain mask, centre (17,18)
  g.translate(17, 18); bossBSm(g, [-11, -13, 0, -16, 11, -13, 13, -2, 9, 9, 0, 19, -9, 9, -13, -2]); g.fillStyle = bossBLin(g, -8, -14, 8, 16, ['#ffffff', '#ece0ff', '#a88cd0']); g.fill(); g.strokeStyle = KGC.edge; g.lineWidth = 1.5; g.stroke();
  g.strokeStyle = 'rgba(120,80,170,.5)'; g.lineWidth = .9; g.beginPath(); g.moveTo(0, -3); g.lineTo(-1.4, 5); g.lineTo(.8, 5.6); g.stroke(); g.strokeStyle = KGC.mag; g.lineWidth = 1.6; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 5.6, 1.6); g.quadraticCurveTo(k * 6.4, 7, k * 4.4, 11); g.stroke(); }
}
function kingCrownArt(g) {                         // crown of dead suns, base centre (24,34)
  g.translate(24, 34); const p = [-14, 0, -21, -16, -13, -10, -12, -25, -6, -12, 0, -32, 6, -12, 12, -25, 13, -10, 21, -16, 14, 0, 0, 3]; bossBPoly(g, p); g.fillStyle = bossBLin(g, 0, -32, 0, 3, ['#ffe9a0', '#e08a2c', '#5a1c4a', '#1c0a30']); g.fill(); g.strokeStyle = KGC.edge; g.lineWidth = 1.5; g.lineJoin = 'round'; g.stroke();
  bossBLine(g, [-12, -1.6, 0, .8, 12, -1.6], '#ffc04a', 1.6); for (const [x, y] of [[-12, -13], [12, -13]]) bossBLine(g, [x, y, x, y - 8], 'rgba(255,240,190,.8)', 1); bossBLine(g, [-1, -14, -1, -25], 'rgba(255,250,210,.9)', 1.2); bossBDot(g, 0, -7, 4.4, KGC.edge); bossBDot(g, 0, -7, 3.4, '#ff3c9a'); bossBDot(g, -1, -8.2, 1.2, '#ffe0f0');
}
function kingSwordArt(g) {                         // greatsword, grip centre (16,16), blade to +y
  g.translate(16, 16); bossBPoly(g, [-5.6, 6, 5.6, 6, 6.4, 40, 4, 54, 0, 64, -4, 54, -6.4, 40]); g.fillStyle = bossBLin(g, -6, 0, 6, 0, ['#ff5cb0', '#2a1040', '#12061f', '#2a1040', '#ff5cb0']); g.fill(); g.strokeStyle = KGC.edge; g.lineWidth = 1.5; g.stroke(); bossBLine(g, [0, 12, 0, 50], '#ff9ad0', 1.2); for (const y of [18, 28, 38]) bossBPoly(g, [-2.6, y, 0, y - 3.4, 2.6, y, 0, y + 3.4]), g.fillStyle = '#ffd0ec', g.fill();
  bossBSm(g, [-15, -2, -10, 6, 0, 7, 10, 6, 15, -2, 9, 1, 0, 2.4, -9, 1]); g.fillStyle = bossBLin(g, 0, -2, 0, 7, ['#ffe9a0', '#c8752a']); g.fill(); g.strokeStyle = KGC.edge; g.lineWidth = 1.2; g.stroke(); bossBLine(g, [0, 1, 0, -10], KGC.edge, 4.6); bossBLine(g, [0, 1, 0, -10], '#7a3a9a', 2.6); bossBDot(g, 0, -12, 3.4, KGC.edge); bossBDot(g, 0, -12, 2.4, '#ffc04a');
}
function kingClawArt(g) {                          // gauntlet, wrist (6,12), fingers +x
  g.translate(6, 12); for (const [a, l] of [[-.7, 13], [-.28, 17], [.08, 17], [.46, 14]]) { const c = Math.cos(a), s = Math.sin(a); bossBPoly(g, [2 + c * 3 - s * 2, s * 4 + c * 2 - 1, 2 + c * l * .62 - s * 1.6, s * l * .85 - 1.4, 2 + c * l + 2, s * l * .75 + 3, 2 + c * l * .55 + s * 1.6, s * l * .7 + 2]); g.fillStyle = '#2a1646'; g.fill(); g.strokeStyle = KGC.edge; g.lineWidth = 1.1; g.lineJoin = 'round'; g.stroke(); bossBDot(g, 2 + c * l + 1, s * l * .75 + 2, 1.2, '#ff5cb0'); }
  bossBSm(g, [-4, -6, 6, -6.5, 9, 0, 6, 6.5, -4, 6]); g.fillStyle = bossBLin(g, 0, -6, 0, 6, ['#5a3a8a', '#1c0e34']); g.fill(); g.strokeStyle = KGC.edge; g.lineWidth = 1.3; g.stroke(); bossBPoly(g, [-6, -6.6, -2, -6, -2, 6, -6, 6.6]); g.fillStyle = '#e8a03c'; g.fill(); g.stroke();
}
function kingCloak(g, t, spread, hem, wind, fill, edge) { // tattered bell of cloth, anchored at the shoulders
  const n = 9, w = 23 + spread * 13; g.beginPath(); g.moveTo(-13, -17); g.quadraticCurveTo(-21, -15, -22 - spread * 4, -5); for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(-w, w, u) - wind * 12 * (1 - Math.abs(u - .5)), y = hem + (i & 1 ? -9 : 0) + Math.sin(t * 3 + i * 1.9) * 2.6 + Math.abs(u - .5) * -3; if (i === 0) g.quadraticCurveTo(-24 - spread * 9, hem * .45, x, y); else g.lineTo(x + Math.sin(t * 2.4 + i) * 1.4, y); } g.quadraticCurveTo(24 + spread * 9, hem * .45, 22 + spread * 4, -5); g.quadraticCurveTo(21, -15, 13, -17); g.closePath(); bossBInk(g, fill, edge, 1.5);
}
function kingSmall(g, e, W, cx, cy, t) {           // phase 4: what was inside the armour all along
  const st = e.st, sob = st === 22 || e.dying, dart = st === 20, tell = st === 19 || st === 21, d = e.dir, F = W.L.arena.y1 - 48; g.save(); g.translate(cx, cy);
  if (dart) { const a = Math.atan2(e.vy, e.vx); g.rotate(a); g.scale(1.35, .72); g.rotate(-a); } else if (tell) g.translate(Math.sin(t * 60) * .9, 0); else if (sob && !e.dying) g.translate(0, Math.abs(Math.sin(t * 7)) * -1);
  for (let i = 0; i < 4; i++) { const a = Math.PI * .5 + (i - 1.5) * .42, l = 15 + Math.sin(t * 5 + i) * 2, wx = dart ? -e.vx * .055 : Math.sin(t * 3 + i) * 3, wy = dart ? -e.vy * .055 : 0; bossBPoly(g, [-6 + i * 3.4, 2, Math.cos(a) * l + wx, Math.sin(a) * l * (sob ? .75 : 1) + wy, -2 + i * 3.4, 3]); bossBInk(g, i % 2 ? '#2a1450' : '#1a0c34', KGC.edge, 1); }
  bossBSm(g, [-9, 0, -7, -5, 7, -5, 9, 0, 8, 12, 0, 13, -8, 12]); bossBInk(g, '#12082a', '#8a5cff', 1.1);
  // the last light, held close
  const L = e.dying ? 1 + e.dT * .3 : 1, lx = e.dying ? 0 : d * 5, ly = e.dying ? -6 - e.dT * 13 : sob ? 5 : 4; if (!bossBF) { glow(g, lx, ly, (sob ? 22 : 15) * L, '#ffd98a', .95); bossBDot(g, lx, ly, 3.4 * L, '#fff6d8'); } light(cx + lx, cy + ly, (sob ? 90 : 74) * L, '#ffd98a', e.dying ? .55 : .85);
  if (e.dying) { for (const k of [-1, 1]) { bossBLine(g, [k * 7, 1, k * 8, -6, k * 4, ly + 5], KGC.edge, 4); bossBLine(g, [k * 7, 1, k * 8, -6, k * 4, ly + 5], '#3a2070', 2.2); } } else for (const k of [-1, 1]) { bossBLine(g, [k * 7, 1, lx + k * 5, ly + 5], KGC.edge, 4); bossBLine(g, [k * 7, 1, lx + k * 5, ly + 5], '#3a2070', 2.2); }
  const hy = sob && !e.dying ? -8 : -10, tilt = sob && !e.dying ? d * .16 : Math.sin(t * 2.4) * .05; g.translate(0, hy); g.rotate(tilt); bossBSm(g, [-11, -4, -9, -12, 0, -14, 9, -12, 11, -4, 9, 5, 0, 8, -9, 5]); bossBInk(g, '#160a30', '#8a5cff', 1.3);
  const px = clamp((W.P.x - cx) / 60, -1, 1) * 1.5, py = e.dying ? -1.4 : clamp((W.P.y - cy) / 60, -1, 1), wide = tell || dart; for (const k of [-1, 1]) { const ex = k * 4.7 + px * .5; if (sob && !e.dying) { bossBLine(g, [ex - 3, -2.5, ex, -.4, ex + 3, -2.5], '#e8dcff', 1.7); } else { g.fillStyle = bossBc('#f0e6ff'); g.beginPath(); g.ellipse(ex, -2.4, 3.5, wide ? 4.8 : 4, 0, 0, TAU); g.fill(); bossBDot(g, ex + px * .9, -2 + py, wide ? 1.3 : 2.1, '#1a0a3a'); if (!bossBF) { glow(g, ex, -2.4, 8, '#c8a8ff', .6); bossBDot(g, ex + px - .8, -3.2 + py, .8, '#ffffff'); } } if (tell && !bossBF) bossBLine(g, [ex - 3.4, -8 + (k > 0 ? 0 : -1.6), ex + 3.4, -8 + (k > 0 ? -1.6 : 0)], '#e8dcff', 1.2); }
  if (e.dying) bossBLine(g, [-2.4, 3.2, 0, 4.4, 2.4, 3.2], '#e8dcff', 1.3); else if (sob) { g.fillStyle = bossBc('#1a0a3a'); bossBDot(g, 0, 3.4, 1.8, '#c8a8ff'); for (let i = 0; i < 4; i++) { const u = (t * 1.3 + i * .25) % 1, k = i % 2 ? 1 : -1; g.globalAlpha = 1 - u; bossBDot(g, k * (5 + u * 7), u * 16 + u * u * 6 - 1, 1.7, '#bfe6ff'); g.globalAlpha = 1; } } else bossBLine(g, [-2, 4, 0, 3, 2, 4], '#e8dcff', 1.2);
  const kc = e.dying ? bossBEase(.15, .8, e.dT) : 0; g.save(); g.translate(d * (sob ? 3 : 1) + kc * 26, -9 + kc * 30 - Math.sin(kc * 3.1) * 22); g.rotate(d * (sob ? .3 : .14) + kc * 5); bossBPart(g, 'bossBKingCrown', 48, 40, 24, 34, kingCrownArt, 0, 0, 0, .8); g.restore(); g.restore();
  if (e.dying) for (let i = 0; i < 8; i++) { const u = clamp((e.dT - .35 - i * .13) / 1.25, 0, 1); if (u <= 0) continue; for (let q = 3; q >= 0; q--) { const v = Math.max(0, u - q * .035), a = i / 8 * TAU + v * 3.4, r = Math.sin(Math.min(1, v * 2) * 1.57) * 52, x = cx + Math.cos(a) * r, y = cy - 20 - v * v * 150 + Math.sin(a) * r * .34; if (q) { g.globalAlpha = .5 - q * .13; bossBDot(g, x, y, 2.6 - q * .4, KING_LIGHTS[i]); g.globalAlpha = 1; } else { glow(g, x, y, 13, KING_LIGHTS[i], .8); bossBDot(g, x, y, 2.6, KING_LIGHTS[i]); bossBDot(g, x, y, 1.5, '#ffffff'); if (i % 3 === 0) light(x, y, 44, KING_LIGHTS[i], .5); } } }
  if (st === 19 && e.tx !== undefined) { const k = clamp(e.tm / .4, 0, 1), lock = e.tm > (e.c ? .32 : .39); g.strokeStyle = rgba(lock ? '#ff3c7a' : '#ff9ad0', .35 + k * .55); g.lineWidth = lock ? 3 : 1.6; g.setLineDash(lock ? [] : [6, 5]); g.lineDashOffset = -t * 60; g.beginPath(); g.moveTo(cx, cy); g.lineTo(e.tx, e.ty); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(e.tx, e.ty, 9 - k * 2, 0, TAU); g.stroke(); }
}
DRAW.bossKing = (g, e, W, x, y, t) => {
  const st = e.st, ph = e.ph || 1, F = W.L.arena.y1 - 48, tm = e.tm, cx = x + e.w / 2, d = e.dir; let cy = y + e.h / 2; const open = kingOpen(e), sit = !e.in;
  bossBFlash(g, e); if (e.w < 30) { dartTrail(g, e, cx, cy); kingSmall(g, e, W, cx, cy, t); bossBF = 0; if (e.dying && e.dT > 1.7) { const q = (e.dT - 1.7) / .5; glow(g, cx, cy - 30, 20 + q * 130, '#fff0c0', q); light(cx, cy, 80 + q * 160, '#ffe9b0', q * .7); g.strokeStyle = rgba('#fff6d8', 1 - q); g.lineWidth = 4 * (1 - q); g.beginPath(); g.arc(cx, cy - 16, q * 150, 0, TAU); g.stroke(); } else if (open) bossBOpen(g, cx, cy - 46, t); return; }
  if (st === 9 || st === 10) {                     // shadow pool with eyes
    const k = st === 10 ? clamp(tm / .5, 0, 1) : 0, w = 30 + Math.sin(t * 7) * 2 + k * 5, j = Math.sin(t * 60) * k * 1.4; glow(g, cx, F, 44, '#8a3cff', .5 + k * .4); light(cx, F - 6, 70, k ? '#ff3c9a' : '#8a3cff', .7 + k * .3); g.fillStyle = '#07020f'; g.beginPath(); g.ellipse(cx + j, F + 1, w, 6 + k * 2, 0, 0, TAU); g.fill(); g.strokeStyle = k ? '#ff3c9a' : '#8a3cff'; g.lineWidth = 1.6; g.stroke();
    for (const q of [-7, 7]) { bossBPoly(g, [cx + q - 4 + j, F - 1.6, cx + q + 4 + j, F - 1.6 + (q > 0 ? -1.4 : 1.4) * .6, cx + q + j, F + 2.4]); g.fillStyle = '#ffd0f0'; g.fill(); } for (let i = 0; i < 9; i++) { const u = (t * (1 + k * 2) + i * .618) % 1; g.globalAlpha = 1 - u; bossBDot(g, cx + (hash2(i, 1) - .5) * w * 1.7, F - u * (14 + k * 34), 2.8 * (1 - u) + .6, i % 3 ? '#2a1050' : '#ff5cb0'); } g.globalAlpha = 1; bossBF = 0; return;
  }
  const sink = st === 8 || st === 11 || ph === 1 && y > F - 56; if (sink) { g.fillStyle = '#07020f'; g.beginPath(); g.ellipse(cx, F + 1, 32, 6, 0, 0, TAU); g.fill(); g.strokeStyle = '#8a3cff'; g.lineWidth = 1.4; g.stroke(); g.save(); g.beginPath(); g.rect(cx - 120, F - 260, 240, 262); g.clip(); }
  const raise = st === 2 ? bossBEase(0, .4, tm) : 0, slash = st === 3 ? clamp(tm / .1, 0, 1) : 0, stuck = st === 5, castK = st === 12 ? bossBEase(0, .4, tm) : st === 13 || st === 6 || st === 7 || st === 17 || st === 15 ? 1 : 0, tired = st === 14 || st === 18, trans = st === 31, bob = open || sit ? 0 : Math.sin(t * 2) * 3; cy += bob;
  const slump = stuck ? 7 : tired ? 9 : sit ? 5 : 0, lean = stuck ? d * .3 : raise * -d * .16 + slash * d * .26 + (tired ? d * .14 + Math.sin(t * 2) * .02 : 0), sh = trans || e.hitT > .7 ? Math.sin(t * 60) * 1.2 : 0;
  light(cx, cy, open ? 110 : 90, open ? '#ffd23f' : '#b06cff', .85); if (V.fx) glow(g, cx, cy - 4, 62, open ? '#ffb84d' : '#7a2ad0', .5);
  g.save(); g.translate(cx + sh, cy + slump); g.rotate(lean);
  // phase 3: the cloak has grown roots of darkness
  if (ph === 3) for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * .5, l = 58 + (i % 3) * 14 + Math.sin(t * 2 + i) * 6, s = Math.sin(t * 1.6 + i * 1.3) * 11, c = Math.cos(a), v = Math.sin(a); g.beginPath(); g.moveTo(c * 6 - v * 7, v * 6 + c * 7); g.quadraticCurveTo(c * l * .55 - v * s, v * l * .55 + c * s, c * l, v * l); g.quadraticCurveTo(c * l * .55 - v * (s - 7), v * l * .55 + c * (s - 7), c * 6 + v * 7, v * 6 - c * 7); g.closePath(); bossBInk(g, '#12082a', '#6a2ad0', 1); }
  // raised collar behind the head
  bossBPoly(g, [-15, -10, -27, -38, -16, -31, -13, -46, -5, -30, 5, -30, 13, -46, 16, -31, 27, -38, 15, -10]); bossBInk(g, '#24104a', KGC.edge, 1.5); bossBPoly(g, [-12, -14, -20, -32, -12, -26, -9, -36, -4, -26, 4, -26, 9, -36, 12, -26, 20, -32, 12, -14]); bossBInk(g, '#5a1a7a', null);
  // cloak, then the stolen sky inside it
  const spread = castK * .9 + (tired ? .55 : 0) + (sit ? .3 : 0) + (st === 11 ? .1 : 0) + Math.sin(t * 1.4) * .06, wind = clamp((e.vx || 0) / 160, -1, 1), hem = tired || sit ? 25 : stuck ? 26 : 36; kingCloak(g, t, spread, hem, wind, KGC.cloak, '#7a34d8');
  g.save(); g.beginPath(); const iw = 7 + spread * 21; g.moveTo(0, -15); g.quadraticCurveTo(-iw * .8, -4, -iw, hem - 5); g.lineTo(-iw * .4, hem - 1); g.lineTo(0, hem - 6); g.lineTo(iw * .4, hem - 1); g.lineTo(iw, hem - 5); g.quadraticCurveTo(iw * .8, -4, 0, -15); g.closePath(); if (bossBF) { g.fillStyle = '#fff'; g.fill(); } else { g.clip(); const S = spr('bossBKingSky', 120, 120, kingSkyArt, .8); g.drawImage(S.cv, -60 + Math.sin(t * .4) * 10, -56 + Math.cos(t * .3) * 8, 120, 120); const n = [0, 8, 6, 4][ph]; for (let i = 0; i < n; i++) { const a = t * (.7 + i * .07) + i * 2.4, r = 6 + (i % 3) * 5 + spread * 8, lx = Math.cos(a) * r * .8, ly = 9 + Math.sin(a * 1.3) * 14; glow(g, lx, ly, 8 + (tired ? 3 : 0), KING_LIGHTS[i], 1); bossBDot(g, lx, ly, 1.5, '#ffffff'); } } g.restore();
  g.strokeStyle = bossBc('#ffc04a'); g.lineWidth = 1.3; g.beginPath(); g.moveTo(-iw, hem - 5); g.quadraticCurveTo(-iw * .8, -4, 0, -15); g.quadraticCurveTo(iw * .8, -4, iw, hem - 5); g.stroke();
  // spiked shoulders
  for (const k of [-1, 1]) { g.save(); g.translate(k * 18, -13); g.scale(k, 1); bossBPoly(g, [-7, 4, -6, -5, 1, -7, 5, -17, 8, -5, 19, -9, 12, 2, 11, 8, 2, 6]); bossBInk(g, '#36206a', KGC.edge, 1.4); bossBLine(g, [-4, -3, 2, -4, 5, -11], '#a87aff', 1.2); bossBLine(g, [-6, 4.6, 3, 5, 10, 6.6], '#ffc04a', 1.2); g.restore(); }
  // head: a mask on nothing
  const hx = d * (stuck || tired ? 4 : 1.5), hy = -27 + (stuck ? 4 : tired ? 5 : sit ? 2 : 0); g.save(); g.translate(hx, hy); g.rotate(stuck || tired ? d * .22 : sit ? d * .1 : Math.sin(t * 1.3) * .04 - raise * d * .1); bossBSm(g, [-14, -10, 0, -18, 14, -10, 15, 6, 8, 17, -8, 17, -15, 6]); bossBInk(g, '#0a0416', KGC.edge, 1.3); bossBPart(g, 'bossBKingMask', 34, 40, 17, 18, kingMaskArt, d * 1.5, 1);
  const ang = raise || st === 3 || castK, eo = tired || stuck ? .28 : sit ? .45 : ang ? 1.1 : .85; for (const k of [-1, 1]) { const ex = k * 5.2 + d * 1.5; g.save(); g.translate(ex, -2); g.rotate(k * (ang ? .55 : .36)); g.scale(1, eo); g.fillStyle = bossBc('#10041c'); g.beginPath(); g.ellipse(0, 0, 5.2, 3.5, 0, 0, TAU); g.fill(); g.restore(); if (!bossBF && eo > .3) { bossBDot(g, ex + d * .7, -2, ang ? 1.5 : 1.1, '#ffd0ec'); glow(g, ex + d * .7, -2, ang ? 8 : 5.5, '#ff3c9a', .8); } }
  if (ph > 1 || trans) { const cr = [d * 1.5 + 3, -15, d * 1.5 + .5, -9, d * 1.5 + 4, -6, d * 1.5 + 2, -1]; bossBLine(g, cr, '#1a0830', 1.4); if (ph === 3) { bossBLine(g, [d * 1.5 - 9, 6, d * 1.5 - 4, 8, d * 1.5 - 5, 13], '#1a0830', 1.4); bossBLine(g, [d * 1.5 + 4, -6, d * 1.5 + 9, -8], '#1a0830', 1.2); const o = st === 15 ? 1 : .35; g.save(); g.translate(d * 1.5, -9.5); g.scale(1, .35 + o * .65); bossBDot(g, 0, 0, 4.4, '#10041c'); if (!bossBF) { bossBDot(g, 0, 0, 2.6, '#ffd0ec'); glow(g, 0, 0, 16 * o + 6, '#ff3c9a', 1); } g.restore(); } }
  bossBPart(g, 'bossBKingCrown', 48, 40, 24, 34, kingCrownArt, d * 1, -13, stuck || tired ? d * .12 : 0, 1.02); if (!bossBF) { const f = 1 + Math.sin(t * 13) * .15; glow(g, d, -40, 13 * f, '#ff8a3c', .55); } g.restore();
  // hands and sword
  const sw = ph === 1 && !sit; for (const k of [-1, 1]) {
    const main = k === d; let hx2 = k * 31 + Math.sin(t * 1.8 + k) * 1.6, hy2 = 8 + Math.cos(t * 2 + k) * 2.5, a = k > 0 ? .9 : Math.PI - .9; if (castK) { hx2 = lerp(hx2, k * 42, castK); hy2 = lerp(hy2, -20 + Math.sin(t * 6 + k) * 2, castK); a = k > 0 ? lerp(.9, -.6, castK) : lerp(Math.PI - .9, Math.PI + .6, castK); } if (sit) { hx2 = k * 27; hy2 = 10; } if (tired) { hx2 = k * 28; hy2 = 22; a = k > 0 ? .4 : Math.PI - .4; }
    let sa = d * 3.49; if (sw && main) { if (raise) { hx2 = lerp(hx2, -d * 15, raise); hy2 = lerp(hy2, -44, raise); sa = lerp(3.49, 2.54, raise) * d; a = -Math.PI / 2; } else if (slash) { hx2 = lerp(-d * 15, d * 26, slash); hy2 = lerp(-44, 12, slash); sa = lerp(2.54, 5.53, slash) * d; } else if (stuck) { hx2 = d * 24; hy2 = -2; sa = d * -.12 - lean; } else if (st === 11) { hx2 = d * 4; hy2 = -42; sa = Math.PI; a = -Math.PI / 2; } }
    if (sw && main && st !== 6 && st !== 7) { if (slash && tm < .3) for (const [r0, r1, c, q] of [[77, 44, '#a83cff', .4], [77, 58, '#ff5cb0', .6], [77, 70, '#ffffff', .95]]) { g.globalAlpha = q * (1 - tm / .3); g.fillStyle = c; g.beginPath(); g.arc(0, -4, r0, d > 0 ? -1.9 : Math.PI + 1.9, d > 0 ? .6 : Math.PI - .6, d < 0); g.quadraticCurveTo(d * r1 * 1.12, -r1 * .7, d > 0 ? Math.cos(-1.9) * r0 : -Math.cos(-1.9) * r0, -4 + Math.sin(-1.9) * r0); g.closePath(); g.fill(); g.globalAlpha = 1; } if (!bossBF) { g.save(); g.translate(hx2, hy2); g.rotate(sa); glow(g, 0, 36, 32, '#ff3c9a', .4 + raise * .4); g.restore(); } bossBPart(g, 'bossBKingSword', 32, 84, 16, 16, kingSwordArt, hx2, hy2, sa); if (raise > .8 && !bossBF) { const gx = hx2 - Math.sin(sa) * 56, gy = hy2 + Math.cos(sa) * 56; glow(g, gx, gy, 20 * Math.abs(Math.sin(tm * 9)), '#ffffff', 1); } }
    if (castK && !bossBF) glow(g, hx2, hy2, 20, kingCastCol(e), .9 * castK); g.save(); g.translate(hx2, hy2); g.rotate(a); if (k < 0) g.scale(1, -1); bossBPart(g, 'bossBKingClaw', 34, 28, 6, 12, kingClawArt); g.restore();
  }
  g.restore(); if (sink) g.restore(); bossBF = 0;
  if (e.k === 'V' && st === 13) { const k = clamp(tm / .4, 0, 1) * clamp((e.du - tm) / .3, 0, 1); for (let i = 0; i < 3; i++) { const u = 1 - (t * .8 + i / 3) % 1; g.strokeStyle = rgba('#b06cff', (1 - u) * k); g.lineWidth = 2.4; g.beginPath(); g.ellipse(cx, cy, 14 + u * 130, 10 + u * 84, 0, 0, TAU); g.stroke(); } g.strokeStyle = 'rgba(240,210,255,.8)'; g.lineWidth = 1.5; g.lineCap = 'round'; for (let i = 0; i < 18; i++) { const u = (t * 1.1 + i * .618) % 1, s = i & 1 ? 1 : -1, r = (1 - u) * 230 + 20, yy = F - 6 - hash2(i, 5) * 70 * (1 - u * .4); g.globalAlpha = Math.sin(u * 3.1) * k; g.beginPath(); g.moveTo(cx + s * r, yy); g.lineTo(cx + s * (r + 16), yy - 1); g.stroke(); } g.globalAlpha = 1; }
  if (st === 15 || ph === 3) for (const o of W.ents) if (o.t === 'kingbeam' && !o.dead) kingBeam(g, o, cx + d * 1.5 - 8, cy - 27 - 8.5 - 8, t);
  if (open) { bossBStars(g, cx, cy - 50 + slump, 22, t, '#e8c8ff'); bossBOpen(g, cx, cy - 72 + slump, t); }
};
const kingCastCol = e => ({ A: '#9be86a', N: '#4dfff0', H: '#ffb84d', V: '#b06cff', I: '#aee8ff', Z: '#ff3c9a', G: '#8a3cff' })[e.k] || '#ff3c9a';
function dartTrail(g, e, cx, cy) { if (e.st !== 20) return 0; for (let i = 1; i < 6; i++) { g.globalAlpha = .34 * (1 - i / 6); g.fillStyle = i & 1 ? '#8a5cff' : '#ff5cb0'; g.beginPath(); g.ellipse(cx - e.vx * i * .02, cy - e.vy * i * .02, 11 - i, 11 - i, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; return 1; }
function kingThroneArt(g) {                        // obsidian throne, base centre (70,150)
  g.translate(70, 150); const ob = bossBLin(g, 0, -140, 0, 0, ['#4a2a7a', '#2a1650', '#150a2c']); g.lineJoin = 'round'; for (const [p, c] of [[[-60, 0, -52, -12, 52, -12, 60, 0], '#1c1038'], [[-46, -12, -40, -22, 40, -22, 46, -12], '#281850']]) { bossBPoly(g, p); g.fillStyle = c; g.fill(); g.strokeStyle = '#6a3ab0'; g.lineWidth = 1; g.stroke(); }
  bossBPoly(g, [-26, -22, -34, -84, -40, -126, -28, -98, -22, -140, -12, -104, 0, -92, 12, -104, 22, -140, 28, -98, 40, -126, 34, -84, 26, -22]); g.fillStyle = ob; g.fill(); g.strokeStyle = '#7a48c8'; g.lineWidth = 1.2; g.stroke(); bossBPoly(g, [-17, -30, -22, -80, -13, -94, 0, -84, 13, -94, 22, -80, 17, -30]); g.fillStyle = '#3a0e3a'; g.fill(); g.strokeStyle = '#a83c7a'; g.stroke();
  for (const k of [-1, 1]) { bossBPoly(g, [k * 24, -22, k * 24, -44, k * 38, -48, k * 42, -40, k * 36, -22]); g.fillStyle = '#2a1650'; g.fill(); g.strokeStyle = '#7a48c8'; g.stroke(); bossBDot(g, k * 37, -44, 3, '#c8752a'); } g.strokeStyle = 'rgba(200,150,255,.35)'; g.lineWidth = 1; for (const x of [-10, 0, 10]) { g.beginPath(); g.moveTo(x, -34); g.lineTo(x * 1.3, -82); g.stroke(); }
}
DRAW.kingthrone = (g, e, W, x, y, t) => {          // throne and the eclipse he hung above it: it opens again when he lets go
  const A = W.L.arena; if (!A) return; const b = bossBFind(W), C = (A.x0 + A.x1) / 2, F = A.y1 - 48, ph = b ? b.ph || 1 : 5, free = !b ? 1 : b.dying ? bossBEase(.6, 2.1, b.dT) : 0, sy = F - 136, r = 30, cr = free ? 1 : .35 + ph * .13;
  light(C, sy, 120 + free * 160, free ? '#ffe9a0' : '#ff8a4a', .5 + free * .5); glow(g, C, sy, 74 + Math.sin(t * 1.3) * 4 + free * 90, free ? '#ffd98a' : ph > 2 ? '#ff4a8a' : '#ff8a4a', .5 + cr * .4); g.save(); g.translate(C, sy); g.fillStyle = free ? '#fff0b8' : ph > 2 ? '#ff6a9a' : '#ffb06a'; g.globalAlpha = cr; g.beginPath(); for (let i = 0; i <= 36; i++) { const a = i / 36 * TAU + t * .05, q = r + 2 + (i & 1 ? 6 + 5 * Math.sin(t * 1.6 + i * 1.7) + free * 12 : 0); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); g.globalAlpha = 1; bossBDot(g, 0, 0, r + 1.6, free ? '#fff6d8' : '#ffd0a0'); if (free < 1) { g.globalAlpha = 1 - free; bossBDot(g, free * 44, -free * 20, r, '#07020f'); g.globalAlpha = 1; } g.restore();
  bossBPart(g, 'bossBThrone', 140, 152, 70, 150, kingThroneArt, C, F + 1);
};
function kingWaveArt(g) { g.translate(14, 26); g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-6, -8, -8, -20); g.quadraticCurveTo(2, -17, 4, -26); g.quadraticCurveTo(13, -14, 11, 0); g.closePath(); g.fillStyle = bossBLin(g, 0, -24, 0, 0, ['#ffe0f4', '#ff4fa8', '#7a1cc0']); g.fill(); g.strokeStyle = KGC.edge; g.lineWidth = 1.4; g.lineJoin = 'round'; g.stroke(); g.beginPath(); g.moveTo(-5, -1); g.quadraticCurveTo(1, -7, 1, -15); g.quadraticCurveTo(8, -9, 7, -1); g.closePath(); g.fillStyle = '#fff2fa'; g.fill(); }
DRAW.kingwave = (g, e, W, x, y, t) => { const cx = x + 7, F = y + 18, d = e.vx > 0 ? 1 : -1; glow(g, cx, F - 8, 24, '#ff3c9a', .7); light(cx, F - 8, 50, '#ff5cb0', .8); for (let i = 2; i >= 0; i--) { g.globalAlpha = [1, .4, .18][i]; bossBPart(g, 'bossBKingWave', 28, 28, 14, 26, kingWaveArt, cx - d * i * 11, F + 1, 0, d * (1 - i * .16), (1 - i * .16) * (1 + .1 * Math.sin(t * 24 + i))); } g.globalAlpha = 1; };
DRAW.kingorb = (g, e, W, x, y, t) => { const cx = x + 5, cy = y + 5, k = e.wait ? Math.min(1, e.tm / .4) : 1, hot = e.wait && e.wait - e.tm < .3; if (!e.wait) for (let i = 1; i < 5; i++) { g.globalAlpha = .3 * (1 - i / 5); bossBDot(g, cx - e.vx * i * .025, cy - e.vy * i * .025, 6.5 - i, '#ff3c9a'); } g.globalAlpha = 1; glow(g, cx, cy, 19 * k + (hot ? 6 : 0), '#ff3c9a', .85); light(cx, cy, 36, '#ff5cb0', .6); bossBDot(g, cx, cy, 6.4 * k, hot ? '#ffffff' : '#ff8ad0'); bossBDot(g, cx, cy, 4.9 * k, '#12041f'); g.strokeStyle = '#ffd0ec'; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, 3.2 * k, t * 9 + e.id, t * 9 + e.id + 2.4); g.stroke(); };
function kingRamArt(g) {                           // violet memory of Bramblehorn, galloping toward +x, feet at (38,50)
  g.translate(38, 50); g.lineJoin = 'round'; const ln = '#e0b8ff', leg = p => { bossBSm(g, p); g.fillStyle = '#2c1258'; g.fill(); g.strokeStyle = ln; g.lineWidth = 1.4; g.stroke(); };
  leg([-24, -18, -14, -18, -15, -8, -22, -1, -29, 0, -26, -8]); leg([6, -16, 14, -16, 20, -8, 27, -3, 21, 1, 12, -6]);
  bossBSm(g, [-31, -16, -30, -30, -16, -39, 0, -40, 13, -35, 22, -26, 20, -12, 8, -9, -8, -11, -22, -8]); g.fillStyle = bossBLin(g, 0, -40, 0, -8, ['#a05af0', '#5626a8', '#260e52']); g.fill(); g.strokeStyle = ln; g.lineWidth = 1.5; g.stroke();
  for (let i = 0; i < 6; i++) { const x = -26 + i * 7, y = -30 - Math.sin(i / 5 * 3 + .1) * 9; bossBPoly(g, [x - 4, y + 4, x - 4, y - 9, x + 4, y + 2]); g.fillStyle = '#ff5cb0'; g.fill(); g.stroke(); }
  leg([-18, -14, -9, -15, -7, -7, -11, 0, -18, 0, -15, -7]); leg([-2, -14, 7, -14, 9, -7, 15, 0, 7, 1, 2, -6]);
  bossBSm(g, [10, -30, 20, -34, 31, -28, 37, -19, 34, -12, 25, -11, 14, -15]); g.fillStyle = bossBLin(g, 0, -34, 0, -11, ['#8a46dc', '#3a1680']); g.fill(); g.stroke(); bossBDot(g, 34, -18, 1.4, '#ffd0ec'); bossBLine(g, [36, -13, 30, -13.6], ln, 1.1);
  g.beginPath(); g.moveTo(15, -29); g.quadraticCurveTo(6, -46, 21, -48); g.quadraticCurveTo(37, -48, 38, -33); g.quadraticCurveTo(31, -41, 23, -39); g.quadraticCurveTo(19, -37, 23, -29); g.closePath(); g.fillStyle = bossBLin(g, 10, -48, 38, -30, ['#ffffff', '#d8a8ff']); g.fill(); g.strokeStyle = '#5626a8'; g.stroke(); for (const q of [[14, -38], [18, -45], [27, -46]]) bossBLine(g, [q[0], q[1], q[0] + 4, q[1] + 5], '#8a46dc', 1.2);
}
DRAW.kingram = (g, e, W, x, y, t) => { const cx = x + 21, F = y + 32, w = e.tm < e.warn, k = clamp(e.tm / .5, 0, 1), run = !w; g.save(); g.translate(cx + (w ? Math.sin(t * 50) * k : 0), F + (run ? -Math.abs(Math.sin(t * 16)) * 3 : 0)); if (run) for (let i = 2; i > 0; i--) { g.globalAlpha = .22 / i; bossBPart(g, 'bossBKingRam', 82, 56, 38, 50, kingRamArt, -e.dir * i * 15, 0, 0, e.dir, 1); } g.globalAlpha = .25 + .7 * k; glow(g, 0, -18, 44, '#8a3cff', .6); if (w) g.rotate(-e.dir * .1 * k); bossBPart(g, 'bossBKingRam', 82, 56, 38, 50, kingRamArt, 0, 0, 0, e.dir, w ? 1 : 1 + Math.sin(t * 32) * .04); g.globalAlpha = 1; glow(g, e.dir * 25, -23, 13, '#ffffff', k); bossBPoly(g, [e.dir * 20, -26, e.dir * 29, -22, e.dir * 21, -20]); g.fillStyle = '#fff'; g.fill(); g.restore(); light(cx, F - 16, 74, '#b06cff', .8 * k); if (w && e.tm > .2) { g.fillStyle = 'rgba(200,150,255,.6)'; for (let i = 0; i < 6; i++) { const u = (t * 2 + i * .618) % 1; g.globalAlpha = 1 - u; g.beginPath(); g.arc(cx - e.dir * (12 + u * 26), F - u * 13, 3 - u * 2, 0, TAU); g.fill(); } g.globalAlpha = 1; } };
const kingShardArt = c => g => { g.translate(10, 14); bossBPoly(g, [-6, -8, 0, -13, 6, -8, 5, 2, 0, 13, -5, 2]); g.fillStyle = bossBLin(g, 0, -13, 0, 13, ['#ffffff', c, '#ff2a6a']); g.fill(); g.strokeStyle = KGC.edge; g.lineWidth = 1.4; g.lineJoin = 'round'; g.stroke(); bossBPoly(g, [-3.6, -7, 0, -10.5, -.6, 5]); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); };
DRAW.kingrain = (g, e, W, x, y, t) => { const F = W.L.arena.y1 - 48, cx = x + 6, i = e.k % 4, c = ['#4dfff0', '#b48cff', '#ff8ae0', '#7db8ff'][i], w = e.tm < e.warn, k = clamp(e.tm / e.warn, 0, 1); if (e.tm < 0) return; g.fillStyle = rgba('#ff3c7a', .22 + k * .45); g.beginPath(); g.ellipse(cx, F + 1, 12 * (1.35 - k * .35), 2.8, 0, 0, TAU); g.fill(); if (w) { g.strokeStyle = rgba('#ff7ab0', .15 + k * .4); g.lineWidth = 1; g.setLineDash([3, 5]); g.beginPath(); g.moveTo(cx, y + 24); g.lineTo(cx, F); g.stroke(); g.setLineDash([]); } else { g.globalAlpha = .4; g.fillStyle = c; bossBPoly(g, [cx - 4, y + 4, cx, y - 34, cx + 4, y + 4]); g.fill(); g.globalAlpha = 1; } glow(g, cx, y + 10, 20, c, .7); light(cx, y + 10, 42, c, .7); const s = Math.min(1, e.tm / .25); bossBPart(g, 'bossBKingShard' + i, 20, 28, 10, 14, kingShardArt(c), cx + (w ? Math.sin(t * 50) * k : 0), y + 10, 0, s, s); };
function kingArmArt(g) {                           // dark arm clawing up, floor at y=44, x centre 20
  g.translate(20, 44); g.lineJoin = 'round'; g.beginPath(); g.moveTo(-8, 1); g.quadraticCurveTo(-4, -8, -6, -19); g.lineTo(6, -19); g.quadraticCurveTo(4, -8, 8, 1); g.closePath(); g.fillStyle = bossBLin(g, 0, -20, 0, 0, ['#4a1f86', '#12062a']); g.fill(); g.strokeStyle = '#a45cff'; g.lineWidth = 1.2; g.stroke();
  for (const [x0, x1, x2, h] of [[-6, -13, -9, 32], [-2.4, -5, -2.6, 40], [2.4, 5, 3.4, 40], [6, 13, 10, 32]]) { g.beginPath(); g.moveTo(x0 - 2.6, -17); g.quadraticCurveTo(x1 - 2.4, -h * .72, x2, -h); g.quadraticCurveTo(x1 + 2.6, -h * .66, x0 + 2.8, -16); g.closePath(); g.fillStyle = '#2a1050'; g.fill(); g.strokeStyle = '#a45cff'; g.stroke(); bossBPoly(g, [x2 - 1.8, -h + 7, x2, -h - 1, x2 + 1.8, -h + 7]); g.fillStyle = '#ff3c7a'; g.fill(); }
  bossBSm(g, [-8, -14, 0, -23, 8, -14, 5, -9, -5, -9]); g.fillStyle = '#36186a'; g.fill(); g.strokeStyle = '#a45cff'; g.stroke();
}
DRAW.kinghand = (g, e, W, x, y, t) => { const cx = x + 12, F = y + 34, w = e.warn, tm = e.tm, k = clamp(tm / w, 0, 1); let up; if (tm < w) up = .16 + k * .1 + Math.sin(t * 14 + e.k * 1.3) * .03 * k; else up = tm < w + .08 ? lerp(.26, 1, (tm - w) / .08) : tm > w + .82 ? clamp((w + 1 - tm) / .18, 0, 1) : 1 + Math.sin(t * 20 + e.k) * .03; glow(g, cx, F, 20, tm < w ? '#ff3c9a' : '#8a3cff', .35 + k * .45); g.fillStyle = '#07020f'; g.beginPath(); g.ellipse(cx, F + 1, 13, 3.6, 0, 0, TAU); g.fill(); g.save(); g.beginPath(); g.rect(cx - 24, F - 60, 48, 62); g.clip(); bossBPart(g, 'bossBKingArm', 40, 48, 20, 44, kingArmArt, cx, F + 1 + 42 * (1 - up), Math.sin(t * 6 + e.k * 2) * .07); g.restore(); if (e.k % 3 === 0) light(cx, F - 10, 60, tm < w ? '#ff3c9a' : '#a45cff', .5 + k * .3); };
DRAW.kingbeam = () => {};                          // drawn by the king himself so it leaves his eye, not his back
function kingBeam(g, e, x, y, t) {
  const ox = x + 8, oy = y + 8, run = e.tm >= e.warn, lock = e.tm > e.warn - .35, L = 420, dx = Math.sin(e.a) * L, dy = Math.cos(e.a) * L, f = run ? clamp((e.warn + .4 - e.tm) / .12, 0, 1) : 1, k = clamp(e.tm / e.warn, 0, 1); g.lineCap = 'round';
  if (!run) { g.strokeStyle = rgba(lock ? '#ff3c7a' : '#ff9ad0', lock ? .85 : .25 + k * .4); g.lineWidth = lock ? 2.6 : 1.2; if (!lock) { g.setLineDash([8, 6]); g.lineDashOffset = -t * 80; } g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + dx, oy + dy); g.stroke(); g.setLineDash([]); glow(g, ox, oy, 12 + k * 14, '#ff3c9a', k); return; }
  g.globalCompositeOperation = 'lighter'; for (const [c, w] of [['rgba(255,60,154,.35)', 20], ['rgba(255,90,180,.7)', 11]]) { g.strokeStyle = c; g.lineWidth = w * f; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + dx, oy + dy); g.stroke(); } g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#fff0fa'; g.lineWidth = (4.6 + Math.sin(t * 70)) * f; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + dx, oy + dy); g.stroke(); glow(g, ox, oy, 30 * f, '#ffd0ec', 1); for (let i = 1; i < 6; i++) light(ox + dx * i * .11, oy + dy * i * .11, 50, '#ff5cb0', .8 * f);
}
