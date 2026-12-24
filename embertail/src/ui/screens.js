// ============================================================================
// ui/screens.js : title, world map, shop, settings, pause, results, ending.
// Menus are light DOM over a canvas scene. One click handler (data-a="name:arg"),
// one focus system (.f elements) shared by keyboard and gamepad.
// ============================================================================
// ---------------------------------------------------------------- line icons (24×24; "!" = filled path)
const UII = {
  left: ['!M15.5 5.2 7.4 11a1.3 1.3 0 0 0 0 2l8.1 5.8z'], right: ['!M8.5 5.2l8.1 5.8a1.3 1.3 0 0 1 0 2l-8.1 5.8z'], up: ['!M5.2 15.5 11 7.4a1.3 1.3 0 0 1 2 0l5.8 8.1z'], down: ['!M5.2 8.5l5.8 8.1a1.3 1.3 0 0 0 2 0l5.8-8.1z'],
  jump: ['M5 13.2 12 6l7 7.2', 'M7.6 19.2 12 14.8l4.4 4.4'], dash: ['M13 5.5l6.5 6.5-6.5 6.5', 'M4 12h14', 'M4 6.4h4.4', 'M4 17.6h4.4'], none: ['M12 4.5v15', 'M4.5 12h15', 'M6.8 6.8l10.4 10.4', 'M17.2 6.8 6.8 17.2'],
  plasma: ['M12 7.4a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2z', 'M4 17.4C.9 21.2 23 9.4 20 6.2'], frost: ['M12 3v18', 'M4.2 7.5l15.6 9', 'M19.8 7.5l-15.6 9', 'M9.6 4.6 12 7l2.4-2.4', 'M9.6 19.4 12 17l2.4 2.4'], cloak: ['M4 19C4 10 10 4.6 20 4.6c-.6 3-2 4-3.4 4.6.3 2-1.6 4.4-4.6 4.6-.6 2.4-4 3.8-8 5.2z', 'M7.4 14.6 13 9'],
  pause: ['M8.2 6v12', 'M15.8 6v12'], play: ['!M8 5.4v13.2a1 1 0 0 0 1.6.8l9-6.6a1 1 0 0 0 0-1.6l-9-6.6A1 1 0 0 0 8 5.4z'], sound: ['!M4 9.6v4.8h3.4L12 18.6V5.4L7.4 9.6z', 'M15.6 9.2a4 4 0 0 1 0 5.6', 'M18.4 6.6a7.6 7.6 0 0 1 0 10.8'], mute: ['!M4 9.6v4.8h3.4L12 18.6V5.4L7.4 9.6z', 'M16 9.6l5 4.8', 'M21 9.6l-5 4.8'],
  gear: ['M12 8.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z', 'M12 3.4v2.4M12 18.2v2.4M3.4 12h2.4M18.2 12h2.4M5.9 5.9l1.7 1.7M16.4 16.4l1.7 1.7M18.1 5.9l-1.7 1.7M7.6 16.4l-1.7 1.7'], shop: ['M5 9h14l-1.2 10.4H6.2z', 'M8.6 9c0-6 6.8-6 6.8 0'], map: ['M4 7l5-2.4 6 2.8 5-2.4v12L15 19.4l-6-2.8L4 19z', 'M9 5v11M15 7.8v11'],
  back: ['M19 12H5.6', 'M11 5.8 4.8 12l6.2 6.2'], next: ['M5 12h13.4', 'M13 5.8l6.2 6.2-6.2 6.2'], replay: ['M18.6 8.4A7.6 7.6 0 1 0 19.6 13', 'M19.4 3.8v5h-5'], full: ['M4.4 9V4.4H9', 'M15 4.4h4.6V9', 'M19.6 15v4.6H15', 'M9 19.6H4.4V15'], lock: ['!M6 11h12v8.6H6z', 'M8.6 10.6V8a3.4 3.4 0 0 1 6.8 0v2.6'], check: ['M5 12.8l4.8 4.6L19.2 7'],
  flag: ['M6 20.4V4.4', '!M6.4 5h11.4l-2.6 3.8 2.6 3.8H6.4z'], home: ['M4.4 11.6 12 4.8l7.6 6.8', 'M6.8 10.6v8.6h10.4v-8.6'], hand: ['M8 12.4V6.2a1.7 1.7 0 0 1 3.4 0V11', 'M11.4 11V4.8a1.7 1.7 0 0 1 3.4 0V11', 'M14.8 11.4V7a1.7 1.7 0 0 1 3.4 0v7.4c0 3.6-2.4 5.8-5.6 5.8-3 0-4.4-1.4-5.6-3.6L4.6 13c-.7-1.6 1.2-2.6 2.2-1.4L8 13.4'],
  clock: ['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', 'M12 7.8V12l3 2.2'], heart: ['!M12 19.6C6.6 15.8 4 12.8 4 9.4 4 6.8 6 5 8.2 5c1.6 0 3 .8 3.8 2.2C12.8 5.8 14.2 5 15.8 5 18 5 20 6.8 20 9.4c0 3.4-2.6 6.4-8 10.2z'], eye: ['M3.4 12C7.6 5.4 16.4 5.4 20.6 12 16.4 18.6 7.6 18.6 3.4 12z', 'M12 9.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z'], save: ['M5 5h11l3 3v11H5z', 'M8.6 5v4.4h6V5', 'M8.4 19v-5.4h7.2V19'], x: ['M6.4 6.4l11.2 11.2', 'M17.6 6.4 6.4 17.6'], info: ['M12 11v6.4', 'M12 6.8v.1'],
};
function uiIcon(n) { return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${(UII[n] || UII.info).map(p => p[0] === '!' ? `<path class="s" d="${p.slice(1)}"/>` : `<path d="${p}"/>`).join('')}</svg>`; }
const uiPath = {}; function uiIconG(g, n, x, y, z, col) { const P = uiPath[n] || (uiPath[n] = (UII[n] || []).map(p => [p[0] === '!', new Path2D(p[0] === '!' ? p.slice(1) : p)])); g.save(); g.translate(x - z / 2, y - z / 2); g.scale(z / 24, z / 24); g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = col; for (const [f, p] of P) { if (f) g.fill(p); g.stroke(p); } g.restore(); }
const uiEsc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const uiEase = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const uiSec = s => (s = Math.round(s)) >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + 's';
const uiName = id => (STAGES[id] && STAGES[id].name) || 'Uncharted';
const uiMedalN = ['No medal', 'Bronze', 'Silver', 'Gold'];
const uiPips = (r, was = r) => `<span class="pips">${[0, 1, 2].map(i => uiImg(r >> i & 1 ? 'relic' : was >> i & 1 ? 'relic1' : 'relic0')).join('')}</span>`;
const uiBtn = (a, ic, label, cls = '', extra = '') => `<button class="btn f ${cls}" data-a="${a}" ${extra}>${ic ? uiIcon(ic) : ''}${label ? `<span>${label}</span>` : ''}</button>`;
const uiFull = () => { try { const d = document; return !!(d.fullscreenElement || d.webkitFullscreenElement); } catch (e) { return false; } };
const uiCanFull = () => { try { const e = document.documentElement; return !!(e.requestFullscreen || e.webkitRequestFullscreen) && (document.fullscreenEnabled !== false || !!document.webkitFullscreenEnabled); } catch (e) { return false; } };
// my event names → audio.js interface sounds
const UISND = { ui_open: 'ui', ui_ok: 'ui', ui_move: 'ui', ui_back: 'uiBack', ui_start: 'start', ui_no: 'deny', ui_land: 'ui', tick: 'count', equip: 'star' };
function uiSfx(n, o) { try { AU.sfx(UISND[n] || n, o || (n === 'ui_ok' || n === 'ui_open' ? { n: 7 } : n === 'equip' ? { n: 3 } : undefined)); } catch (e) {} }
// scene helpers: transforms, soft vignette, rising embers
const uiCss = g => { g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
function uiShade(g, a, dir = 'b') { const S = hudS('shade' + dir, 32, 64, q => { q.fillStyle = dir === 'b' ? hudLin(q, 0, 0, 0, 64, 'rgba(13,5,24,0)', 'rgba(13,5,24,.35)', 'rgba(13,5,24,1)') : dir === 't' ? hudLin(q, 0, 64, 0, 0, 'rgba(13,5,24,0)', 'rgba(13,5,24,.3)', 'rgba(13,5,24,1)') : hudLin(q, 0, 0, 32, 0, 'rgba(13,5,24,0)', 'rgba(13,5,24,.6)', 'rgba(13,5,24,1)'); q.fillRect(0, 0, 32, 64); }); g.globalAlpha = a; g.drawImage(S.cv, 0, 0, V.cw, V.ch); g.globalAlpha = 1; }
const uiEmb = Array.from({ length: 34 }, (_, i) => ({ x: hash2(i, 3), y: hash2(i, 5), s: .5 + hash2(i, 7), p: hash2(i, 9) * 6 }));
function uiEmbers(g, t, n = 34, col = '#ffb050') { for (let i = 0; i < n && i < uiEmb.length; i++) { const e = uiEmb[i], y = 1 - ((e.y + t * .05 * e.s) % 1), x = (e.x + Math.sin(t * .6 * e.s + e.p) * .03 + t * .006) % 1, a = Math.min(1, y * 3, (1 - y) * 5) * (.55 + .45 * Math.sin(t * 5 * e.s + e.p)); if (a > .02) glow(g, x * V.cw, y * V.ch, 7 * e.s * INPV.k, col, a); } }
const uiFox = (g, x, y, s, t, pose, face = 1, skin) => { g.save(); g.translate(x, y); g.scale(face, 1); try { Hero.portrait(g, skin || Save.d.skin, 0, 0, s, t, pose); } catch (e) {} g.restore(); };

// ---------------------------------------------------------------- the EMBERTAIL wordmark (vector strokes shared with the typeface)
function uiGlyph(g, ch, k) {                       // traces a glyph's centre line, y up from the baseline
  for (const s of HUDF[ch].split('|').slice(1)) {
    const m = s.match(/^(c?)([\d.]*):(.*)$/), c = m && m[1], R = m ? +m[2] || 0 : 0, P = (m ? m[3] : s).split(' ').map(q => q.split(',').map(Number)), n = P.length; g.beginPath();
    const at = p => [p[0] * k, -p[1] * k], r = p => (p[2] !== undefined ? p[2] : R) * k;
    if (c) { const a = at(P[n - 1]), b = at(P[0]); g.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); for (let i = 0; i < n; i++) { const p = at(P[i]), q = at(P[(i + 1) % n]); g.arcTo(p[0], p[1], q[0], q[1], r(P[i])); } g.closePath(); }
    else { g.moveTo(...at(P[0])); for (let i = 1; i < n - 1; i++) { const p = at(P[i]), q = at(P[i + 1]); g.arcTo(p[0], p[1], q[0], q[1], r(P[i])); } g.lineTo(...at(P[n - 1])); }
    g.stroke();
  }
}
const uiLG = (() => { const w = { E: 5, M: 7.8, B: 5.7, R: 5.7, T: 6, A: 6.6, I: 0, L: 4.7 }, out = []; let x = 0; for (const c of 'EMBERTAIL') { out.push([c, x]); x += w[c] + (c === 'T' ? 2.35 : c === 'L' ? 0 : c === 'A' ? 3.7 : c === 'I' ? 4 : 3.35); } return { l: out, w: x }; })();
function uiLogo(g, cx, cy, W, t) {
  const k = W / (uiLG.w + 3), pen = k * 2.75, x0 = cx - uiLG.w * k / 2, key = Math.round(W), pad = pen * 1.6, H = 10.6 * k; g.lineCap = g.lineJoin = 'round';
  const spr2 = (c, lay) => hudS('lg' + key + c + lay, 9 * k + pad * 2, H + pad * 2 + k * 1.6, q => {
    q.translate(pad, H + pad); q.lineCap = q.lineJoin = 'round'; const sc = c === 'I' ? 'M' : c, tr = () => { if (c === 'I') { q.beginPath(); q.moveTo(0, 0); q.lineTo(0, -6 * k); q.stroke(); } else uiGlyph(q, sc, k); };
    if (!lay) { q.lineWidth = pen + k * 1.5; q.strokeStyle = '#1b0820'; for (const y of [0, .7, 1.4]) { q.save(); q.translate(0, y * k); tr(); q.restore(); } return; }
    q.lineWidth = pen; q.strokeStyle = '#8f1c42'; q.save(); q.translate(0, k * .85); tr(); q.restore(); q.strokeStyle = '#c22b4c'; q.save(); q.translate(0, k * .42); tr(); q.restore();
    q.strokeStyle = hudLin(q, 0, -10 * k - pen / 2, 0, pen / 2, '#fff8c9', '#ffd75e', '#ff9b38', '#ff5b3f', '#ee3560'); tr(); q.save(); q.translate(-pen * .17, -pen * .2); q.lineWidth = pen * .17; q.strokeStyle = 'rgba(255,255,255,.62)'; tr(); q.restore();
  });
  const pos = i => { const e = hudBack((t - .1 - i * .055) / .5), u = i / 8 - .5; return [x0 + uiLG.l[i][1] * k, cy + H / 2 - (1 - e) * 160 * (W / 560) + Math.sin(t * 1.7 - i * .55) * k * .22 + u * u * k * 5.5 - k * .6, e]; };
  // the tail: a tapering ember brush-stroke that underlines the word and curls up past the L
  const q = uiEase((t - .55) / .8), bx = x0 - k * .5, by = cy + H / 2 + k * 3.1, ex = x0 + uiLG.w * k;
  if (q > 0) {
    // centre line: under the word, round the corner, then an S-shaped flick; the width swells like a fox's brush and ends in a point
    const N = 44, L = [], Rr = [], sw = Math.sin(t * 2.3) * k * .7, c = [[bx, by - k * .6], [bx + W * .34, by + k * 2.2], [ex - k * 9, by + k * 2.9], [ex + k * 4.4, by + k * .2], [ex + k * 7.6 + sw * .6, by - k * 5.4], [ex + k * 6.2 + sw * 1.5, by - k * 10.4], [ex + k * 9.6 + sw * 3, by - k * 15]];
    const at = u => { const f = clamp(u, 0, .9999) * 6, i = Math.floor(f), v = f - i, p = [c[Math.max(0, i - 1)], c[i], c[i + 1], c[Math.min(6, i + 2)]]; return [0, 1].map(d => .5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * v + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * v * v + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * v * v * v)); };
    const wd = u => k * (u < .5 ? .25 + u * 2.1 : u < .8 ? 1.3 + Math.sin((u - .5) / .3 * Math.PI / 2) * 2.1 : 3.4 * Math.pow(1 - (u - .8) / .2, .8)), n = Math.max(2, Math.round(N * q)); let tip = null;
    for (let i = 0; i <= n; i++) { const u = i / N, a = at(u), b = at(u + .008), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = wd(u); L.push([a[0] + (b[1] - a[1]) / d * r, a[1] - (b[0] - a[0]) / d * r]); Rr.push([a[0] - (b[1] - a[1]) / d * r, a[1] + (b[0] - a[0]) / d * r]); tip = a; }
    const shape = (i0, i1) => { g.beginPath(); for (let i = i0; i <= i1; i++) g.lineTo(L[i][0], L[i][1]); for (let i = i1; i >= i0; i--) g.lineTo(Rr[i][0], Rr[i][1]); g.closePath(); }; shape(0, n); g.lineWidth = k * 1.5; g.strokeStyle = '#1b0820'; g.stroke(); g.fillStyle = hudLin(g, bx, 0, ex + k * 8, 0, '#d9285a', '#f2504a', '#ff8a3c', '#ffb23c'); g.fill();
    const m = 35; if (n > m + 1) { g.beginPath(); for (let i = m; i <= n; i++) g.lineTo(L[i][0], L[i][1]); for (let i = n; i >= m; i--) g.lineTo(Rr[i][0], Rr[i][1]); const A = Rr[m], B = L[m]; for (const [f, h] of [[.17, 1.5], [.34, -.4], [.5, 1.9], [.67, -.4], [.84, 1.4]]) g.lineTo(lerp(A[0], B[0], f), lerp(A[1], B[1], f) + h * k); g.closePath(); g.fillStyle = '#fff3c0'; g.fill(); }
    g.lineWidth = k * .42; g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); for (let i = 7; i <= Math.min(n, 30); i++) g.lineTo(lerp(L[i][0], Rr[i][0], .26), lerp(L[i][1], Rr[i][1], .26)); g.stroke(); if (q >= 1) glow(g, tip[0] - k, tip[1] + k * 2.4, k * 7, '#ffc060', .5 + Math.sin(t * 9) * .08);
  }
  for (let lay = 0; lay < 2; lay++) for (let i = 0; i < 9; i++) { const [x, y, e] = pos(i); if (e <= 0) continue; const S = spr2(uiLG.l[i][0], lay); g.drawImage(S.cv, x - pad, y - H - pad, S.w, S.h); }
  // the I is a candle
  { const [x, y, e] = pos(7); if (e > .5) { const fy = y - 9.2 * k, f = 1 + Math.sin(t * 11) * .07 + Math.sin(t * 23) * .04; glow(g, x, fy, k * 6.5, '#ffb040', .85); g.save(); g.translate(x, fy); g.scale(1 / Math.sqrt(f), f); hudFlameP(g, 0, 0, k * 2.05); g.lineWidth = k * 1.3; g.strokeStyle = '#1b0820'; g.stroke(); g.fillStyle = hudLin(g, 0, -k * 2.6, 0, k * 2, '#ffe27a', '#ff8a3c', '#f2304e'); g.fill(); hudFlameP(g, 0, k * .6, k * 1.05); g.fillStyle = '#fff6c4'; g.fill(); g.restore(); } }
}
// ============================================================================
// world map: eight floating islands, 600 units apart (448 units = screen height)
// ============================================================================
const UIRW = 600, UIN = [
  [[92, 236], [214, 262], [334, 212], [474, 234]], [[96, 232], [206, 200], [336, 256], [476, 222]], [[90, 222], [212, 256], [346, 246], [470, 206]], [[96, 246], [218, 210], [342, 254], [480, 226]],
  [[92, 218], [212, 256], [340, 218], [476, 246]], [[98, 246], [212, 208], [336, 246], [474, 214]], [[94, 216], [216, 250], [330, 206], [476, 236]], [[96, 244], [210, 212], [326, 250], [478, 214]],
];
const uiNode = i => { const w = i >> 2, p = UIN[w][i & 3]; return [w * UIRW + p[0], p[1]]; };
const uiTh = w => THEMES[WORLD_THEME[w + 1]];
// --- little painters (all in map units)
const uiBlob = (g, x, y, rx, ry, seed, wob = .08, n = 22) => { const P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = 1 + (hash2(i, seed) - .5) * wob * 2; P.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]); } g.beginPath(); for (let i = 0; i <= n; i++) { const p = P[i % n], q = P[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? g.quadraticCurveTo(p[0], p[1], m[0], m[1]) : g.moveTo(m[0], m[1]); } g.closePath(); return P; };
const uiPoly = (g, c, ...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = c; g.fill(); };
const uiDisc = (g, c, x, y, rx, ry = rx) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = c; g.fill(); };
const uiSoft = (g, c, x, y, rx, ry, a) => { const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, rgba(c, a)); r.addColorStop(1, rgba(c, 0)); g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); };
const uiShadow = (g, x, y, r) => uiDisc(g, 'rgba(20,6,40,.28)', x + r * .2, y, r, r * .3);
function uiTree(g, x, y, s, c, hi) { uiShadow(g, x, y, 13 * s); uiPoly(g, '#5a3320', x - 2.6 * s, y, x + 2.6 * s, y, x + 1.6 * s, y - 14 * s, x - 1.6 * s, y - 14 * s); for (const [dx, dy, r] of [[-8, -17, 8.5], [8, -17, 8.5], [0, -26, 11]]) uiDisc(g, mix(c, '#10203a', .28), x + dx * s, y + dy * s + 2 * s, r * s); for (const [dx, dy, r] of [[-7, -19, 7.4], [8, -19, 7.4], [0, -28, 9.8]]) uiDisc(g, c, x + dx * s, y + dy * s, r * s); uiDisc(g, hi, x - 3 * s, y - 32 * s, 4.6 * s, 3 * s); uiDisc(g, hi, x - 10 * s, y - 22 * s, 2.6 * s, 1.8 * s); }
function uiPine(g, x, y, s, c, sn) { uiShadow(g, x, y, 11 * s); uiPoly(g, '#4a3040', x - 2 * s, y, x + 2 * s, y, x + 2 * s, y - 6 * s, x - 2 * s, y - 6 * s); for (let i = 0; i < 3; i++) { const w = (13 - i * 3.2) * s, b = y - (5 + i * 9) * s; uiPoly(g, c, x - w, b, x + w, b, x, b - 16 * s); uiPoly(g, mix(c, '#08142c', .3), x + w * .15, b, x + w, b, x, b - 16 * s); if (sn) uiPoly(g, sn, x - w * .62, b - 6 * s, x - w * .1, b - 4 * s, x + w * .5, b - 6.6 * s, x, b - 16 * s); } }
function uiCrys(g, x, y, s, c, a = 0) { g.save(); g.translate(x, y); g.rotate(a); uiPoly(g, mix(c, '#12062e', .35), 0, 0, 5 * s, -3 * s, 5.6 * s, -20 * s, 0, -29 * s, -5 * s, -18 * s, -4.4 * s, -2 * s); uiPoly(g, c, 0, -1 * s, -4.4 * s, -2 * s, -5 * s, -18 * s, 0, -29 * s, 1 * s, -18 * s); uiPoly(g, mix(c, '#ffffff', .65), -3.4 * s, -5 * s, -4 * s, -17 * s, -1 * s, -25 * s, -1.6 * s, -15 * s); g.restore(); }
function uiRock(g, x, y, s, c) { uiShadow(g, x, y, 11 * s); uiPoly(g, mix(c, '#0c0620', .3), x - 11 * s, y, x - 8 * s, y - 9 * s, x + 1 * s, y - 13 * s, x + 9 * s, y - 7 * s, x + 11 * s, y); uiPoly(g, c, x - 10 * s, y - 1, x - 7.4 * s, y - 8 * s, x + .6 * s, y - 12 * s, x + 1.6 * s, y - 5 * s, x - 3 * s, y - 1); }
function uiPeak(g, x, y, w, h, c, sn) { uiPoly(g, c, x - w, y, x - w * .32, y - h * .66, x, y - h, x + w * .36, y - h * .58, x + w, y); uiPoly(g, mix(c, '#0a0a2a', .32), x, y - h, x + w * .36, y - h * .58, x + w, y, x + w * .1, y, x + w * .18, y - h * .4); if (sn) uiPoly(g, sn, x, y - h, x + w * .3, y - h * .66, x + w * .14, y - h * .6, x + w * .02, y - h * .7, x - w * .14, y - h * .56, x - w * .3, y - h * .68); }
const uiWin = (g, x, y, w = 3, h = 4) => { uiSoft(g, '#ffb84a', x, y, w * 4, h * 3.4, .5); g.fillStyle = '#ffe08a'; g.fillRect(x - w / 2, y - h / 2, w, h); };
const uiBrows = ['#fff', '#ff9ac0', '#ffe066', '#c8a6ff'];

function uiIsle(w, g) {
  const th = uiTh(w), cx = 288, cy = 226, rx = 262, ry = 64, H = hash2;
  const pal = { body: th.body, lo: th.bodyLo, hi: th.bodyHi, top: th.top, topHi: th.topHi };
  if (w === 1) Object.assign(pal, { top: '#54429e', topHi: '#7d68d0', body: '#3b2b78', hi: '#5a46a8' }); if (w === 3) Object.assign(pal, { top: '#57505e', topHi: '#837a88', body: '#4a3a42', lo: '#1e1216', hi: '#6a5560' });
  if (w === 4) Object.assign(pal, { top: '#1b8fa2', topHi: '#5fe0d6', body: '#e0a58a', lo: '#7a4a58', hi: '#ffd0ac' }); if (w === 5) Object.assign(pal, { top: '#5d4e70', topHi: '#8d7aa0', body: '#4a3a4e', lo: '#231a2c', hi: '#6e587a' }); if (w === 6) Object.assign(pal, { top: '#dcecff', topHi: '#ffffff', body: '#7f9fd2', lo: '#3c558e', hi: '#a9c6ee' }); if (w === 7) Object.assign(pal, { top: '#3d2160', topHi: '#6a3aa0', body: '#2a1840', lo: '#0f0818', hi: '#4a2c70' });
  uiSoft(g, th.glow, cx, cy + 10, 330, 170, w === 7 ? .22 : .2);
  // --- back scenery that rises behind the plateau
  g.save();
  if (w === 0) { uiDisc(g, '#3f8f62', 170, 214, 120, 78); uiDisc(g, '#57ad62', 330, 220, 150, 66); uiDisc(g, '#7cc86a', 300, 224, 110, 50); for (let i = 0; i < 9; i++) uiTree(g, 80 + i * 24 + H(i, 1) * 10, 176 + Math.abs(i - 4) * 3.4 - H(i, 2) * 6, .62 + H(i, 3) * .22, i % 3 ? '#4da85a' : '#6cc065', '#b8ec7c'); }
  if (w === 1) { g.beginPath(); g.moveTo(40, 226); g.bezierCurveTo(60, 120, 150, 84, 236, 92); g.bezierCurveTo(330, 84, 420, 116, 520, 226); g.closePath(); g.fillStyle = hudLin(g, 0, 84, 0, 226, '#3d2c80', '#1d1248'); g.fill(); uiPoly(g, '#2a1b60', 236, 92, 300, 130, 280, 226, 380, 226, 420, 160, 340, 100); g.beginPath(); g.moveTo(230, 226); g.bezierCurveTo(230, 150, 270, 136, 292, 138); g.bezierCurveTo(330, 140, 350, 166, 350, 226); g.fillStyle = '#0b0524'; g.fill(); uiSoft(g, '#4dfff0', 290, 206, 60, 50, .55); for (const [x, y, s, c, a] of [[120, 150, 1.5, '#ff5ce1', -.3], [140, 156, 1.1, '#c77dff', .2], [420, 160, 1.7, '#4dfff0', .25], [398, 166, 1.1, '#7da8ff', -.25], [276, 224, .9, '#4dfff0', -.2], [312, 226, 1.1, '#ff5ce1', .2]]) { uiSoft(g, c, x, y - 18 * s, 42 * s, 42 * s, .4); uiCrys(g, x, y, s, c, a); } }
  if (w === 2) { for (const [x, y, s] of [[130, 120, 1], [400, 100, .8], [500, 146, .6]]) { uiPoly(g, '#9a7f86', x - 34 * s, y, x + 34 * s, y, x + 10 * s, y + 26 * s, x - 6 * s, y + 34 * s); uiDisc(g, '#9be86a', x, y, 36 * s, 8 * s); uiDisc(g, '#dbff9e', x - 6 * s, y - 2 * s, 20 * s, 3 * s); uiTree(g, x + 8 * s, y - 1, .6 * s, '#6cc065', '#dbff9e'); } g.fillStyle = 'rgba(255,255,255,.9)'; for (const [x, y, r] of [[60, 206, 26], [96, 196, 32], [140, 206, 26], [430, 200, 30], [476, 190, 36], [520, 206, 28]]) uiDisc(g, '#f7e6f2', x, y, r, r * .7); }
  if (w === 3) { uiPeak(g, 150, 226, 130, 146, '#3e2630'); uiPoly(g, '#ff7a1a', 138, 88, 164, 90, 158, 100, 172, 130, 158, 168, 170, 226, 146, 226, 148, 170, 156, 132, 146, 104); uiPoly(g, '#ffd23f', 146, 90, 158, 91, 154, 104, 164, 132, 152, 168, 160, 226, 152, 226, 153, 168, 158, 132, 150, 104); uiSoft(g, '#ff8a3c', 151, 92, 70, 54, .7); for (const [x, y, ww, h] of [[330, 214, 40, 74], [376, 214, 54, 52], [440, 216, 36, 88]]) { uiPoly(g, '#2c1c26', x, y, x + ww, y, x + ww, y - h, x, y - h); uiPoly(g, '#40303c', x, y, x + ww * .4, y, x + ww * .4, y - h, x, y - h); for (let k = 0; k < 6; k++) if (H(k, x) > .3) uiWin(g, x + 8 + (k % 3) * (ww - 16) / 2, y - 14 - Math.floor(k / 3) * 18, 5, 7); } for (const [x, h] of [[338, 118], [360, 104], [452, 128]]) { uiPoly(g, '#221620', x, 160, x + 10, 160, x + 8, 214 - h, x + 2, 214 - h); uiPoly(g, '#ff6a2a', x + 1.4, 217 - h, x + 8.6, 217 - h, x + 8.4, 221 - h, x + 1.6, 221 - h); } }
  if (w === 4) { uiDisc(g, '#0b4a60', 200, 210, 150, 60); uiDisc(g, '#0d5c70', 400, 214, 130, 52); for (const [x, y, s, c] of [[90, 200, 1.2, '#ff7a90'], [120, 190, .9, '#ffb06a'], [470, 196, 1.2, '#c77dff'], [498, 204, .9, '#ff7a90']]) { g.strokeStyle = c; g.lineCap = 'round'; for (let k = -2; k <= 2; k++) { g.lineWidth = 5 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + k * 5 * s, y - 16 * s, x + k * 11 * s, y - (34 - Math.abs(k) * 6) * s); g.stroke(); } } uiPoly(g, '#3a5a72', 262, 206, 312, 206, 304, 126, 270, 126); uiPoly(g, '#4d7a90', 262, 206, 282, 206, 284, 126, 270, 126); uiPoly(g, '#2a4458', 258, 128, 316, 128, 287, 98); uiDisc(g, '#08202e', 287, 146, 12, 15); uiPoly(g, '#ffc65c', 279, 150, 295, 150, 291, 138, 283, 138); uiSoft(g, '#6bffcf', 287, 146, 46, 46, .5); }
  if (w === 5) { for (const [x, y, ww, h, l] of [[70, 208, 44, 50, 1], [126, 200, 36, 70, 0], [410, 200, 40, 64, 1], [462, 208, 46, 46, 0]]) { uiPoly(g, '#2a2038', x, y, x + ww, y, x + ww + (l ? 5 : -5), y - h, x + (l ? 5 : -5), y - h); uiPoly(g, '#5b3650', x - 6 + (l ? 5 : -5), y - h, x + ww + 6 + (l ? 5 : -5), y - h, x + ww / 2 + (l ? 12 : -8), y - h - 28); uiWin(g, x + ww * .35, y - h * .6, 6, 9); uiWin(g, x + ww * .72, y - h * .34, 6, 8); } uiPoly(g, '#322544', 246, 206, 326, 206, 318, 74, 254, 74); uiPoly(g, '#46345c', 246, 206, 276, 206, 280, 74, 254, 74); uiPoly(g, '#7a4a5c', 244, 76, 328, 76, 286, 26); uiPoly(g, '#9c6470', 244, 76, 280, 76, 286, 26); uiDisc(g, '#b8893c', 286, 112, 31); uiDisc(g, '#1a1026', 286, 112, 27.5); uiDisc(g, '#ffe9b8', 286, 112, 25); uiSoft(g, '#ffd98a', 286, 112, 78, 78, .45); g.fillStyle = '#4a2c3c'; for (let k = 0; k < 12; k++) { const a = k * TAU / 12; g.fillRect(286 + Math.cos(a) * 20 - 1.3, 112 + Math.sin(a) * 20 - 1.3, 2.6, 2.6); } uiWin(g, 286, 172, 11, 17); }
  if (w === 6) { uiPeak(g, 130, 224, 110, 108, '#6f94cc', '#ffffff'); uiPeak(g, 420, 224, 130, 128, '#5f86c4', '#ffffff'); uiPeak(g, 290, 224, 140, 152, '#86aade', '#ffffff'); for (let i = 0; i < 7; i++) uiPine(g, 70 + i * 74 + H(i, 5) * 20, 200 - H(i, 6) * 10, .8 + H(i, 7) * .3, '#2f6a78', '#eef8ff'); }
  if (w === 7) { uiSoft(g, '#ff3c7a', 300, 120, 200, 130, .4); for (const [x, h, ww] of [[190, 96, 20], [226, 128, 20], [376, 130, 20], [412, 92, 22], [150, 60, 18], [450, 56, 20]]) { uiPoly(g, '#1a0c2c', x - ww, 214, x + ww, 214, x + ww * .5, 214 - h * .7, x, 214 - h, x - ww * .6, 214 - h * .6); uiPoly(g, '#38205c', x - ww, 214, x - 2, 214, x, 214 - h, x - ww * .6, 214 - h * .6); } uiPoly(g, '#140822', 246, 214, 356, 214, 346, 110, 364, 60, 330, 92, 301, 30, 272, 92, 238, 60, 256, 110); uiPoly(g, '#2e1850', 246, 214, 301, 214, 301, 30, 272, 92, 238, 60, 256, 110); uiPoly(g, '#ff3c7a', 292, 150, 310, 150, 314, 214, 288, 214); uiSoft(g, '#ff3c7a', 301, 180, 40, 54, .7); for (const s of [-1, 1]) uiPoly(g, '#ffb03c', 301 + s * 8, 116, 301 + s * 26, 104, 301 + s * 22, 120); }
  g.restore();
  // --- hanging rock underneath
  const R = []; for (let i = 0; i <= 18; i++) { const u = i / 18, x = cx - rx * .97 + u * rx * 1.94, d = Math.pow(Math.sin(u * Math.PI), .62) * 118 + (i & 1 ? 26 : -4) * Math.sin(u * Math.PI) + H(i, w + 11) * 30 * Math.sin(u * Math.PI); R.push([x, cy + 22 + d]); }
  g.beginPath(); g.moveTo(cx - rx, cy); for (const p of R) g.lineTo(p[0], p[1]); g.lineTo(cx + rx, cy); g.closePath(); g.fillStyle = hudLin(g, 0, cy + 20, 0, cy + 160, pal.hi, pal.body, pal.lo, mix(pal.lo, '#0d0518', .6)); g.fill();
  g.save(); g.clip(); for (let i = 0; i < 18; i += 2) { const a = R[i], b = R[Math.min(18, i + 1)], c = R[Math.min(18, i + 2)]; uiPoly(g, rgba(pal.lo, .5), a[0], cy, b[0] + 4, cy + 40 + H(i, 3) * 20, b[0], b[1] + 4, a[0], a[1]); uiPoly(g, rgba(pal.hi, .28), c[0] - 6, cy + 30, c[0] + 8, cy + 30, c[0] + 2, c[1] - 24); } g.strokeStyle = rgba(pal.lo, .5); g.lineWidth = 3; for (const y of [92, 116]) { g.beginPath(); for (let x = 20; x < 560; x += 20) g.lineTo(x, cy + y - 14 + Math.sin(x * .05 + y) * 5 - Math.abs(x - cx) * .12); g.stroke(); }
  if (w === 3) for (const [x, y] of [[180, 300], [300, 318], [400, 296]]) { uiPoly(g, '#ff7a1a', x, y, x + 14, y + 16, x + 6, y + 34, x + 16, y + 56, x + 2, y + 36, x + 8, y + 18); uiSoft(g, '#ff8a3c', x + 6, y + 26, 34, 40, .55); }
  if (w === 1) for (const [x, y, c] of [[150, 300, '#4dfff0'], [330, 322, '#ff5ce1'], [440, 292, '#4dfff0']]) { uiSoft(g, c, x, y, 40, 40, .5); uiCrys(g, x, y - 4, .9, c, 2.8); uiCrys(g, x + 9, y - 6, .6, c, 3.4); }
  if (w === 7) { g.strokeStyle = '#ff3c7a'; g.lineWidth = 3; for (const x of [170, 300, 420]) { g.beginPath(); g.moveTo(x, 270); g.lineTo(x + 12, 292); g.lineTo(x - 4, 314); g.lineTo(x + 10, 346); g.stroke(); uiSoft(g, '#ff3c7a', x + 4, 306, 34, 44, .45); } }
  g.restore();
  // --- plateau: rim with hanging lip, then the top surface
  g.save(); g.translate(0, 13); uiBlob(g, cx, cy, rx, ry, w + 40, .05); g.fillStyle = mix(pal.top, pal.lo, .5); g.fill(); g.restore();
  for (let i = 0; i < 26; i++) { const a = (i + .5) / 26 * Math.PI, x = cx + Math.cos(a) * rx * .985, y = cy + Math.sin(a) * ry + 11, r = 9 + H(i, w) * 7; if (w === 6) uiPoly(g, '#eef8ff', x - 5, y, x + 5, y, x, y + 14 + r); else uiDisc(g, mix(pal.top, pal.lo, w === 4 ? .15 : .5), x, y, r * .8, r); }
  uiBlob(g, cx, cy, rx, ry, w + 40, .05); g.fillStyle = hudLin(g, 0, cy - ry, 0, cy + ry, mix(pal.top, pal.topHi, .55), pal.top, mix(pal.top, pal.body, .12)); g.fill(); g.save(); g.clip();
  for (let i = 0; i < 26; i++) { const a = H(i, w * 9 + 1) * TAU, r = Math.sqrt(H(i, w * 9 + 2)) * .92; uiDisc(g, rgba(i & 1 ? pal.topHi : pal.lo, i & 1 ? .26 : .1), cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, 14 + H(i, 5) * 24, 4 + H(i, 6) * 5); }
  if (w === 3) { g.strokeStyle = '#ff7a1a'; g.lineWidth = 4; g.lineJoin = 'round'; for (const L of [[158, 160, 166, 200, 150, 226, 176, 250, 168, 300], [400, 170, 420, 196, 404, 222, 424, 250, 412, 296]]) { g.beginPath(); for (let i = 0; i < L.length; i += 2) g.lineTo(L[i], L[i + 1]); g.stroke(); } g.strokeStyle = '#ffe07a'; g.lineWidth = 1.4; g.stroke(); }
  if (w === 4) { g.strokeStyle = 'rgba(210,255,245,.5)'; g.lineWidth = 2; g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = 70 + H(i, 2) * 440, y = 180 + H(i, 3) * 92; g.beginPath(); g.moveTo(x - 9, y); g.quadraticCurveTo(x, y - 5, x + 9, y); g.stroke(); } for (const p of UIN[4]) { uiDisc(g, '#ffd0ac', p[0], p[1] + 5, 44, 19); uiDisc(g, '#ffe4c4', p[0] - 3, p[1] + 2, 37, 14); } }
  if (w === 7) { g.strokeStyle = rgba('#d29cff', .4); g.lineWidth = 1.6; for (let i = 0; i < 9; i++) { const x = 60 + i * 56; g.beginPath(); g.moveTo(x, 150); g.lineTo(x + 24, 210); g.lineTo(x + 4, 250); g.lineTo(x + 20, 300); g.stroke(); } }
  g.restore(); uiBlob(g, cx, cy, rx - 1.5, ry - 1.5, w + 40, .05); g.lineWidth = 2.4; g.strokeStyle = rgba(pal.topHi, .7); g.stroke();
  // --- props between the nodes
  const free = (x, y) => UIN[w].every(p => Math.hypot(p[0] - x, (p[1] - y) * 1.6) > 38);
  for (let i = 0, k = 0; i < 60 && k < 13; i++) {
    const a = H(i, w * 7 + 3) * TAU, r = .3 + H(i, w * 7 + 4) * .62, x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r; if (!free(x, y) || !uiFarPath(w, x, y)) continue; k++; const s = .55 + (y - 150) / 260;
    if (w === 0) k % 3 === 0 ? uiTree(g, x, y, s * 1.05, '#55b35c', '#c8f77a') : (() => { for (let j = 0; j < 4; j++) { const X = x + (H(j, i) - .5) * 26, Y = y + (H(i, j) - .5) * 9; uiDisc(g, '#2f7f5c', X, Y + 1.5, 3, 1.2); uiDisc(g, uiBrows[(i + j) % 4], X, Y - 2, 2.7); uiDisc(g, '#ffb03c', X, Y - 2, 1); } })();
    if (w === 1) { const c = ['#4dfff0', '#ff5ce1', '#c77dff'][k % 3]; uiSoft(g, c, x, y - 8, 26 * s, 24 * s, .45); uiCrys(g, x - 4, y, s * .75, c, -.25); uiCrys(g, x + 5, y + 1, s * .55, c, .3); }
    if (w === 2) k % 3 ? (() => { uiDisc(g, 'rgba(255,255,255,.85)', x, y, 15 * s, 6 * s); uiDisc(g, '#fff', x + 9 * s, y - 3, 11 * s, 6 * s); })() : uiTree(g, x, y, s, '#7ccf60', '#e6ffb0');
    if (w === 3) uiRock(g, x, y, s, k % 2 ? '#6a5560' : '#7d6e78');
    if (w === 4) k % 2 ? (() => { g.strokeStyle = '#2a4458'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 24 * s); g.stroke(); uiSoft(g, '#ffd98a', x, y - 28 * s, 26 * s, 26 * s, .7); uiDisc(g, '#ffe9a8', x, y - 28 * s, 4.6 * s, 5.6 * s); })() : uiDisc(g, '#7dffe0', x, y, 10, 3);
    if (w === 5) k % 2 ? (() => { g.save(); g.translate(x, y); g.scale(1, .5); g.fillStyle = '#b8893c'; for (let j = 0; j < 8; j++) { g.save(); g.rotate(j * TAU / 8); g.fillRect(-3, -15 * s, 6, 7); g.restore(); } uiDisc(g, '#b8893c', 0, 0, 11 * s); uiDisc(g, '#6a4a2c', 0, 0, 5 * s); g.restore(); })() : (() => { g.strokeStyle = '#1a1026'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 20 * s); g.stroke(); uiSoft(g, '#8cff9a', x, y - 23 * s, 24 * s, 24 * s, .6); uiDisc(g, '#d8ffd0', x, y - 23 * s, 3.6 * s, 4.6 * s); })();
    if (w === 6) k % 2 ? uiPine(g, x, y, s, '#357884', '#f4fbff') : uiCrys(g, x, y, s * .7, '#a9ecff', (k % 3 - 1) * .25);
    if (w === 7) { uiSoft(g, '#c77dff', x, y - 8, 22 * s, 20 * s, .35); uiCrys(g, x, y, s * .8, k % 3 ? '#7a3cc8' : '#ff3c7a', (k % 3 - 1) * .3); }
  }
}
// path geometry: a smooth curve through all 32 nodes, 26 samples per hop
const uiP = { seg: [] };
(() => { const N = Array.from({ length: 32 }, (_, i) => uiNode(i)); for (let i = 0; i < 31; i++) { const a = N[Math.max(0, i - 1)], b = N[i], c = N[i + 1], d = N[Math.min(31, i + 2)], out = [], over = (i & 3) === 3; for (let k = 0; k <= 26; k++) { const t = k / 26, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); out.push(over ? [lerp(b[0], c[0], t), lerp(b[1], c[1], t) - Math.sin(t * Math.PI) * 26] : [f(0), clamp(f(1), 186, 276)]); } let L = 0; for (let k = 1; k <= 26; k++) L += Math.hypot(out[k][0] - out[k - 1][0], out[k][1] - out[k - 1][1]); out.L = L; uiP.seg.push(out); } })();
function uiFarPath(w, x, y) { for (let i = w * 4; i < w * 4 + 4 && i < 31; i++) for (const p of uiP.seg[i]) if (Math.hypot(p[0] - w * UIRW - x, (p[1] - y) * 1.5) < 17) return false; return true; }
const uiSegAt = (i, t) => { const s = uiP.seg[i], f = clamp(t, 0, 1) * 26, k = Math.min(25, Math.floor(f)); return [lerp(s[k][0], s[k + 1][0], f - k), lerp(s[k][1], s[k + 1][1], f - k)]; };
// secret exits: a comet links the stage to wherever it leads
function uiSecrets(id) { const D = STAGES[id]; if (!D) return []; if (D.secretTo) return [D.secretTo]; const out = []; const look = A => { for (const s of A.main || []) if (Array.isArray(s) && s[1]) for (const k in s[1]) { const v = s[1][k]; if (Array.isArray(v) && v[1] && v[1].warp) out.push(v[1].warp); } }; look(D); for (const n in D.rooms || {}) look(D.rooms[n]); return out; }

const uiSx = {}, uiHidden = id => (id in uiSx ? uiSx[id] : uiSx[id] = uiSecrets(id).length) && !Save.d.secrets[id];      // a second way out nobody has found yet

// ---------------------------------------------------------------- map state & drawing
const uiM = { cam: 0, v: 0, sel: 0, at: 0, fox: null, route: null, drag: null, spr: new Map(), burst: [], nodeT: new Float32Array(32).fill(9), unlock: null, ms: 1, face: 1, t: 0, want: null };
const uiMapW = 8 * UIRW - 20;
const uiOpen = i => i >= 0 && i < 32 && !!Save.d.unlocked[STAGE_IDS[i]] && !!STAGES[STAGE_IDS[i]];
const uiCamMax = () => Math.max(0, uiMapW - V.cw / uiM.ms);
const uiCamFor = i => clamp(uiNode(i)[0] - V.cw / uiM.ms * .47, -10, uiCamMax());
function uiIsleSpr(w, make) {
  const R = Math.min(V.dpr, 2.4) * uiM.ms, k = w; let S = uiM.spr.get(k); if (S && Math.abs(S.R - R) < .01) { S.u = uiM.t; return S; } if (!make) return null;
  const cv = mkCanvas(640 * R, 392 * R), g = cv.getContext('2d'); g.scale(R, R); g.translate(20, -12); uiIsle(w, g); S = { cv, R, u: uiM.t }; uiM.spr.set(k, S); if (uiM.spr.size > 4) { let o = null; for (const [q, s] of uiM.spr) if (q !== k && (!o || s.u < uiM.spr.get(o).u)) o = q; uiM.spr.delete(o); } return S;
}
// living details drawn over each island sprite
function uiIsleAnim(g, w, x, t) {
  g.save(); g.translate(x, 0);
  if (w === 0) { for (let i = 0; i < 3; i++) { const q = (t * .06 + i / 3) % 1, X = 70 + q * 440, Y = 150 + Math.sin(q * 20 + i) * 12, f = Math.abs(Math.sin(t * 13 + i)) * 4 + 1; uiDisc(g, uiBrows[1 + i % 3], X - f * .6, Y, f, 3); uiDisc(g, uiBrows[1 + i % 3], X + f * .6, Y, f, 3); } }
  if (w === 1) for (const [X, Y, c, p] of [[120, 124, '#ff5ce1', 0], [420, 130, '#4dfff0', 2], [290, 200, '#4dfff0', 4]]) glow(g, X, Y, 40, c, .25 + .22 * Math.sin(t * 1.6 + p));
  if (w === 2) { g.save(); g.translate(262, 158); uiPoly(g, '#8a6a70', -7, 50, 7, 50, 4, 0, -4, 0); uiPoly(g, '#f3e5c6', -7, 50, 0, 50, 0, 0, -4, 0); g.rotate(t * .9); for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); uiPoly(g, '#ff8a5c', 1, -3, 9, -8, 11, -42, 1, -42); uiPoly(g, '#fff0d0', 1, -3, 1, -42, -1.6, -42, -1.6, 0); } uiDisc(g, '#5a4460', 0, 0, 5); g.restore(); const kx = 380 + Math.sin(t * .8) * 16, ky = 128 + Math.cos(t * 1.1) * 9; g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(350, 214); g.quadraticCurveTo(368, 190, kx, ky + 12); g.stroke(); uiPoly(g, '#ff7096', kx, ky - 14, kx + 10, ky, kx, ky + 14, kx - 10, ky); uiPoly(g, '#ffd23f', kx, ky - 14, kx + 10, ky, kx, ky); }
  if (w === 3) { for (const [X, Y, p] of [[343, 92, 0], [365, 106, .4], [457, 82, .7]]) for (let i = 0; i < 4; i++) { const q = (t * .22 + p + i / 4) % 1; g.globalAlpha = (1 - q) * .5; uiDisc(g, '#7a5a68', X + q * 26, Y - q * 56, 4 + q * 15); } g.globalAlpha = 1; glow(g, 151, 94, 46 + Math.sin(t * 3) * 6, '#ff8a3c', .6); }
  if (w === 4) { for (let i = 0; i < 7; i++) { const q = (t * .13 + i / 7) % 1; g.globalAlpha = Math.sin(q * Math.PI) * .8; uiDisc(g, '#c8fff0', 80 + i * 66 + Math.sin(q * 9 + i) * 6, 262 - q * 90, 2.5 + i % 3); } g.globalAlpha = 1; const s = Math.sin(t * 1.4) * .22; g.save(); g.translate(287, 136); g.rotate(s); uiPoly(g, '#ffc65c', -9, 18, 9, 18, 5, 2, -5, 2); uiDisc(g, '#8a5a20', 0, 19, 3); g.restore(); }
  if (w === 5) { g.save(); g.translate(286, 112); g.strokeStyle = '#3a2030'; g.lineCap = 'round'; for (const [r, l, wd] of [[t * .12, 13, 3.6], [t * 1.44, 19, 2.4]]) { g.save(); g.rotate(r); g.lineWidth = wd; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, -l); g.stroke(); g.restore(); } uiDisc(g, '#ff7a5c', 0, 0, 2.6); g.restore(); }
  if (w === 6) { for (let i = 0; i < 18; i++) { const q = (t * (.07 + i % 3 * .02) + hash2(i, 1)) % 1; g.globalAlpha = Math.sin(q * Math.PI) * .9; uiDisc(g, '#fff', 30 + hash2(i, 2) * 520 + Math.sin(t + i) * 10, 70 + q * 210, 1.6 + i % 2); } g.globalAlpha = 1; }
  if (w === 7) { const r = 1 + Math.sin(t * 1.2) * .04; g.lineWidth = 4; g.strokeStyle = '#ffb03c'; g.beginPath(); g.ellipse(301, 66, 44 * r, 44 * r, 0, 0, TAU); g.globalAlpha = .75; g.stroke(); g.globalAlpha = 1; glow(g, 301, 66, 90, '#ff3c7a', .4 + Math.sin(t * 1.7) * .08); for (let i = 0; i < 6; i++) { const a = t * .3 + i * TAU / 6; uiCrys(g, 301 + Math.cos(a) * 118, 92 + Math.sin(a) * 20 + Math.sin(t + i) * 5, .5, i & 1 ? '#8a3cff' : '#ff3c7a', a); } }
  g.restore();
}
const uiClouds = () => hudS('cloudrow', 700, 90, q => { for (let i = 0; i < 30; i++) uiDisc(q, '#fff', hash2(i, 8) * 640 + 30, 62 + hash2(i, 9) * 20, 34 + hash2(i, 10) * 26, 16 + hash2(i, 11) * 14); });
function uiSkyMap(g, t) {                         // night sky tinted by the lands below it, with the Great Ember slowly re-forming
  const W = V.cw, H = V.ch, f = clamp((uiM.cam + W / uiM.ms / 2) / UIRW - .5, 0, 7), a = Math.floor(f), b = Math.min(7, a + 1), u = f - a, c = i => mix(mix(uiTh(a).sky[i], uiTh(b).sky[i], u), '#0c0524', [.62, .5, .42, .46][i]); g.fillStyle = hudLin(g, 0, 0, 0, H, c(0), c(1), c(2), c(3)); g.fillRect(0, 0, W, H);
  const S = hudS('stars', 512, 300, q => { for (let i = 0; i < 150; i++) { q.globalAlpha = .25 + hash2(i, 1) * .6; uiDisc(q, i % 7 ? '#fff' : '#ffd9a0', hash2(i, 2) * 512, hash2(i, 3) * 300, .5 + hash2(i, 4) * .9); } }), k = uiM.ms, sw = 512 * k, o = -((uiM.cam * .12 * k) % sw); for (let x = o; x < W; x += sw) g.drawImage(S.cv, x, 0, sw + .5, 300 * k);
  const ex = W * .5 + (1 - f / 7 - .5) * W * .5, ey = 92 * k, r = 34 * k; glow(g, ex, ey, r * 4.4, '#ff9a4a', .5 + Math.sin(t) * .05); for (let i = 0; i < 8; i++) { const lit = (Save.d.stages[i + 1 + '-4'] || {}).c, a0 = i * TAU / 8 - Math.PI / 2, ca = Math.cos(a0), sa = Math.sin(a0), o = (lit ? 1.6 : 9 + Math.sin(t * .9 + i) * 2.6) * k, R = r * (i & 1 ? 1.02 : 1.5), h = R * .4, q = r * .3, pt = (d, e) => [ex + ca * (o + d) - sa * e, ey + sa * (o + d) + ca * e]; g.globalAlpha = lit ? 1 : .6; uiPoly(g, lit ? '#ffc04a' : '#7d4a72', ...pt(0, 0), ...pt(h, -q), ...pt(R, 0), ...pt(h, q)); uiPoly(g, lit ? '#fff0a8' : '#a86a8c', ...pt(0, 0), ...pt(h, -q), ...pt(R, 0)); } g.globalAlpha = 1; glow(g, ex, ey, r * .9, '#fff2c0', .7);
  const C = uiClouds();
  for (const [sp, y, al, z] of [[.3, 300, .07, 1], [.55, 336, .1, 1.25]]) { const cw = 640 * k * z, off = -(((uiM.cam * sp + t * 5 * z) * k) % cw); g.globalAlpha = al; for (let x = off - 40; x < W; x += cw) g.drawImage(C.cv, x, y * k, 700 * k * z, 90 * k * z); } g.globalAlpha = 1;
}
function uiMapDraw(g, t) {
  const M = uiM, k = M.ms; uiSkyMap(g, t); const cam = M.cam, vw = V.cw / k; g.setTransform(V.dpr * k, 0, 0, V.dpr * k, -cam * k * V.dpr, 0);
  const w0 = clamp(Math.floor((cam - 40) / UIRW), 0, 7), w1 = clamp(Math.floor((cam + vw + 20) / UIRW), 0, 7); let made = 0;
  for (let w = w0; w <= w1; w++) { let S = uiIsleSpr(w, 0); if (!S && !made) { S = uiIsleSpr(w, 1); made = 1; } const bob = 0; if (S) g.drawImage(S.cv, w * UIRW - 20, 12 + bob, 640, 392); uiIsleAnim(g, w, w * UIRW, t); }
  if (!made) for (const w of [w1 + 1, w0 - 1]) if (w >= 0 && w < 8 && !uiIsleSpr(w, 0) && M.spr.size < 4) { uiIsleSpr(w, 1); break; }
  // --- path
  const i0 = Math.max(0, w0 * 4 - 1), i1 = Math.min(30, w1 * 4 + 3), un = M.unlock; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = i0; i <= i1; i++) {
    const s = uiP.seg[i], id = STAGE_IDS[i], cl = Save.d.stages[id] && Save.d.stages[id].c && uiOpen(i + 1), sky = (i & 3) === 3, part = un && un.seg === i ? un.k : 1, st = 0;
    g.beginPath(); for (let j = st; j <= 26; j++) g.lineTo(s[j][0], s[j][1] + 3); g.lineWidth = 13; g.strokeStyle = sky ? 'rgba(20,8,40,.35)' : 'rgba(26,10,40,.5)'; g.stroke(); g.setLineDash([1, 13]); g.lineWidth = 6.5; g.strokeStyle = sky ? 'rgba(255,255,255,.34)' : 'rgba(255,244,228,.5)'; g.stroke(); g.setLineDash([]);
    if (cl) { const n = Math.floor(26 * part); g.beginPath(); for (let j = 0; j <= n; j++) g.lineTo(s[j][0], s[j][1] + 3); g.lineWidth = 8; g.strokeStyle = '#e8483a'; g.stroke(); g.lineWidth = 4.6; g.strokeStyle = '#ffb23c'; g.stroke(); g.setLineDash([3, 21]); g.lineDashOffset = -t * 30; g.lineWidth = 3.4; g.strokeStyle = '#fff6c4'; g.stroke(); g.setLineDash([]); if (part < 1) { const p = uiSegAt(i, part); glow(g, p[0], p[1], 30, '#ffc060', 1); } }
  }
  // --- comet paths of secret exits
  for (let i = 0; i < 32; i++) { const id = STAGE_IDS[i]; if (!Save.d.secrets[id]) continue; for (const to of uiSecrets(id)) { const j = STAGE_IDS.indexOf(to); if (j < 0 || !Save.d.unlocked[to]) continue; uiComet(g, i, j, t, un && un.comet && un.i === i ? un.k : 1); } }
  // --- nodes, signs, Cinder
  for (let w = w0; w <= w1; w++) uiSign(g, w, w * UIRW + 288, 312);
  for (let i = i0; i <= Math.min(31, i1 + 1); i++) uiNodeDraw(g, i, t);
  const f = M.fox; if (f) { const run = !!M.route; glow(g, f[0], f[1] - 14, 46, '#ffb060', .55); g.fillStyle = 'rgba(20,6,40,.35)'; g.beginPath(); g.ellipse(f[0], f[1] + 1, 12, 3.6, 0, 0, TAU); g.fill(); uiFox(g, f[0], f[1] - (f[2] || 0), 2.15, t, run ? 'run' : 'idle', M.face); }
  for (const b of M.burst) { const q = b.t / .8; if (q < 1) { const e = 1 - (1 - q) * (1 - q), x = b.x + b.vx * e, y = b.y + b.vy * e + q * q * 30; glow(g, x, y, 9 * (1 - q) + 2, b.c, 1 - q); } }
  uiCss(g);
  const F = uiClouds(), cw = 640 * k * 1.5, off = -(((cam * 1.25 + t * 9) * k) % cw); g.globalAlpha = .13; for (let x = off - 60; x < V.cw; x += cw) g.drawImage(F.cv, x, 378 * k, 700 * k * 1.5, 90 * k * 1.5); g.globalAlpha = 1;
  uiEmbers(g, t, 18);
}
function uiCometPt(a, b, q) { const h = Math.min(170, 70 + Math.abs(b[0] - a[0]) * .16); return [lerp(a[0], b[0], q), lerp(a[1], b[1], q) - 16 - Math.sin(q * Math.PI) * h]; }
function uiComet(g, i, j, t, part) {
  const a = uiNode(i), b = uiNode(j), n = 54; g.fillStyle = '#d8f6ff'; for (let q = 1; q < n * part; q++) { const p = uiCometPt(a, b, q / n), s = 1.3 + Math.sin(q * 1.9 + t * 3) * .8; g.globalAlpha = .75; g.beginPath(); g.arc(p[0], p[1], Math.max(.5, s), 0, TAU); g.fill(); } g.globalAlpha = 1;
  const q = part < 1 ? part : (t * .16 + i * .13) % 1, [x, y] = uiCometPt(a, b, q); for (let s = 0; s < 9; s++) { const p = uiCometPt(a, b, Math.max(0, q - s * .008)); glow(g, p[0], p[1], 13 - s * 1.2, s ? '#7df0ff' : '#ffffff', 1 - s * .1); } void x; void y;
}
function uiSign(g, w, x, y) {
  const open = STAGE_IDS.slice(w * 4, w * 4 + 4).some(id => Save.d.unlocked[id]), rel = Save.relicCount(w + 1), key = 'sign' + w + open + rel + hudFontOk, name = WORLD_NAMES[w + 1];
  const S = hudS(key, 270, 40, q => { const tw = Math.min(196, hudWid(name, 15)), bw = tw + 74, l = 135 - bw / 2; q.lineJoin = 'round'; q.beginPath(); q.moveTo(l - 9, 7); q.lineTo(l + bw + 9, 7); q.lineTo(l + bw + 2, 20); q.lineTo(l + bw + 9, 33); q.lineTo(l - 9, 33); q.lineTo(l - 2, 20); q.closePath(); q.fillStyle = open ? 'rgba(34,14,52,.93)' : 'rgba(22,12,36,.86)'; q.lineWidth = 4; q.strokeStyle = HUDINK; q.stroke(); q.fill(); q.lineWidth = 1.5; q.strokeStyle = open ? '#ffbe6a' : 'rgba(180,150,210,.5)'; q.stroke(); q.font = `900 15px ${HUDFONT}`; q.textBaseline = 'middle'; q.fillStyle = open ? '#fff4e4' : '#a08cbd'; q.fillText(name, l + 8, 21); q.save(); q.translate(l + tw + 14, 11); q.scale(.58, .58); HUDA[rel ? 'relic' : 'relic0'](q); q.restore(); q.font = `900 13px ${HUDFONT}`; q.fillStyle = rel >= 12 ? '#ffd15c' : open ? '#ffe9cf' : '#a08cbd'; q.fillText(rel + '/12', l + tw + 34, 21); });
  g.drawImage(S.cv, x - 135, y - 20, 270, 40);
}
function uiNodeDraw(g, i, t) {
  const [x, y] = uiNode(i), id = STAGE_IDS[i], s = Save.d.stages[id] || {}, open = uiOpen(i), boss = (i & 3) === 3, sel = uiM.sel === i, pop = uiM.nodeT[i], sc = pop < .5 ? .4 + .6 * hudBack(pop / .5) : 1, r = boss ? 23 : 18.5;
  const kind = !open ? 'l' : s.c ? 'c' : 'o', S = hudS('nd' + kind + (boss ? 'b' : i & 3), 64, 64, q => {
    q.translate(32, 32); q.save(); q.scale(1, .8); uiDisc(q, 'rgba(16,5,30,.45)', 0, 11, r + 5); q.restore(); uiDisc(q, HUDINK, 0, 2, r + 3.4); uiDisc(q, kind === 'l' ? '#4c4060' : boss ? '#7a1530' : '#8a3a20', 0, 3, r + .6);
    q.beginPath(); q.arc(0, -1, r, 0, TAU); q.fillStyle = kind === 'l' ? hudLin(q, 0, -r, 0, r, '#7a6c92', '#4c4064') : kind === 'c' ? hudLin(q, 0, -r, 0, r, '#fff0a6', '#ffb53c', '#ff6a3a') : boss ? hudLin(q, 0, -r, 0, r, '#ff9a8a', '#e0344e', '#a01840') : hudLin(q, 0, -r, 0, r, '#ffffff', '#9ceaff', '#4aa8ee'); q.fill();
    uiDisc(q, kind === 'l' ? '#5b4e74' : kind === 'c' ? '#ff9a34' : boss ? '#5a0c2a' : '#e9fbff', 0, -1, r - 4.6); q.strokeStyle = 'rgba(255,255,255,.65)'; q.lineWidth = 1.8; q.lineCap = 'round'; q.beginPath(); q.arc(0, -1, r - 2.2, 3.6, 4.7); q.stroke();
    if (kind === 'l') uiIconG(q, 'lock', 0, -2, r * 1.15, '#c3b4d8'); else if (boss) { q.save(); const z = 27 / 32; q.translate(-13.5, -15.6); q.scale(z, z); HUDA.boss(q, kind === 'c' ? '#ffd873' : '#ff6a72'); q.restore(); } else { q.font = `900 20px ${HUDFONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 4; q.lineJoin = 'round'; if (kind === 'c') { q.strokeStyle = '#a8361e'; q.strokeText((i & 3) + 1, 0, .5); } q.fillStyle = kind === 'c' ? '#fff' : '#17406e'; q.fillText((i & 3) + 1, 0, .5); }
  });
  if (open && !s.c) glow(g, x, y, 46 + Math.sin(t * 3.4) * 6, boss ? '#ff4a5e' : '#7df0ff', .55); else if (s.c) glow(g, x, y, 36, '#ff9a3c', .4);
  if (sel) { const q = t * .8; g.save(); g.translate(x, y); g.scale(1, .92); g.rotate(q); g.setLineDash([11, 8]); g.lineWidth = 3.4; g.strokeStyle = '#1d0a22'; g.beginPath(); g.arc(0, 0, r + 9, 0, TAU); g.stroke(); g.lineWidth = 2.4; g.strokeStyle = '#fff3b0'; g.stroke(); g.setLineDash([]); g.restore(); }
  g.drawImage(S.cv, x - 32 * sc, y - 32 * sc, 64 * sc, 64 * sc); if (!open) return;
  if (s.r || s.c) for (let k = 0; k < 3; k++) hudIcon(g, s.r >> k & 1 ? 'relic' : 'relic0', x + (k - 1) * 13, y + r + 5 - (k === 1 ? 0 : 2.4), 14); const m = Save.medal(id); if (m) hudIcon(g, 'medal' + m, x + r * .86, y - r * .7, 19);
  if (s.c && uiHidden(id)) { const S = hudS('nq' + hudFontOk, 22, 22, q => { uiDisc(q, HUDINK, 11, 11, 9.6); uiDisc(q, '#17406e', 11, 11, 7.8); q.font = `900 13px ${HUDFONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#a8f4ff'; q.fillText('?', 11, 11.5); }), X = x - r * .86, Y = y - r * .7; glow(g, X, Y, 17, '#7df0ff', .45 + Math.sin(t * 2.6) * .2); g.drawImage(S.cv, X - 11, Y - 11, 22, 22); }
}
const uiBurst = (x, y, n, c) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random() * .4, v = 34 + Math.random() * 60; uiM.burst.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, t: 0, c: i % 3 ? c : '#fff6c4' }); } };
// ============================================================================
// UI: screen state machine, focus, dialogs
// ============================================================================
const UIZ = { base: '', data: null, t: 0, stack: [], scr: null, ovl: null, root: null, foc: null, wipe: null, toastT: 0, rot: 0, music: '', arm: 0, tm: [] };
const uiS = {}, uiO = {};
const uiOpts = () => Save.d.opts;
const uiWallet = () => `<span class="pill">${uiImg('coin')}<span id="uiCoins">${Save.d.coins}</span></span><span class="pill">${uiImg('relic')}<span>${Save.relicCount()}</span></span>`;
const UI = {
  init() {
    hudLoadFont(); const r = document.getElementById('ui'); UIZ.root = r;
    r.innerHTML = '<div id="scr"></div><div id="ovl"></div><div id="fade"></div><div id="toast" role="status"></div><div id="rot"></div>'; UIZ.scr = r.querySelector('#scr'); UIZ.ovl = r.querySelector('#ovl'); UIZ.fade = r.querySelector('#fade'); UIZ.toast = r.querySelector('#toast');
    const h = document.createElement('div'); h.id = 'hudb'; h.innerHTML = `<button aria-label="Mute" data-a="mute"><span>${uiIcon('sound')}</span></button><button aria-label="Pause" data-a="hudpause"><span>${uiIcon('pause')}</span></button>`; document.body.appendChild(h); UIZ.hudb = h;
    const click = e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || e.isTrusted && (this.fresh(b) || UIZ.syn && e.pointerId === UIZ.syn)) return; const [n, ...a] = b.dataset.a.split(':'); if (b.classList.contains('f')) this.focus(b, 1); this.act(n, a, b, e); }; r.addEventListener('click', click);
    h.addEventListener('pointerdown', e => { const b = e.target.closest('[data-a]'); if (!b) return; e.preventDefault(); this.act(b.dataset.a, [], b, e); });       // pause must react on touch-down
    r.addEventListener('input', e => { const o = e.target.dataset && e.target.dataset.o; if (o) this.slide(e.target, o); });
    const S = document.getElementById('rot'); S.innerHTML = `<canvas width="360" height="360"></canvas><div class="h h1">Turn me sideways!</div><p>Cinder needs room to run. Rotate your phone to landscape.</p>${uiBtn('full', 'full', 'Play fullscreen', 'pri big')}<p id="rotmsg" class="dim"></p>`;
    try { screen.orientation && screen.orientation.addEventListener && screen.orientation.addEventListener('change', () => setTimeout(() => dispatchEvent(new Event('resize')), 60)); } catch (e) {}
    for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { if (!uiFull()) Game.pause(); setTimeout(() => dispatchEvent(new Event('resize')), 60); });       // Android's Back leaves fullscreen first: the view jumps, so wait for the player
    addEventListener('popstate', e => {
      const n = e.state && e.state.ember || 0, Z = UIZ; Z.arm = 0; if (!Save.ok) Save.link(1); if (Z.out) { Z.out = 0; return; }
      if (Z.base === 'title' && !Z.stack.length && !Z.wipe) { this.toast('Go back once more to leave'); if (n) { Z.out = 1; history.go(-n); } return; }     // never hold anybody hostage on the title
      this.hback(); try { history.pushState({ ember: n + 1 }, ''); } catch (x) {}
    });
    this.resized();
  },
  // --- Android back gesture: keep one history entry in hand and spend it on "pause / go back one screen"
  guard() { if (UIZ.arm) return; UIZ.arm = 1; UIZ.out = 0; try { history.pushState({ ember: (history.state && history.state.ember || 0) + 1 }, ''); } catch (e) {} },
  hback() { if (Game.mode === 'play' && !Game.paused) { Game.pause(); return; } this.back(); },
  audio() { if (UIZ.music && Game.mode !== 'play') AU.music(UIZ.music); },
  music(id) { UIZ.music = id; try { AU.music(id); AU.mood({ fever: 0, combo: 0, paused: 0, under: 0, low: 0, over: 0 }); } catch (e) {} },
  active() { return Game.mode !== 'play' || Game.paused || UIZ.stack.length > 0 || !!UIZ.rot; },
  kind(k) { if (k !== 'touch' && this.active() && !UIZ.foc) this.focus(this.first()); },
  // --- screens
  go(name, data) {
    if (name === 'play' || !uiS[name]) return; const Z = UIZ, S = uiS[name]; keepAwake(name === 'ending' ? 1 : 0); if (uiS[Z.base] && uiS[Z.base].leave) uiS[Z.base].leave(); Z.base = name; Z.data = data || {}; Game.mode = name; Z.stack.length = 0; Z.ovl.innerHTML = ''; Z.wipe = null; Z.foc = null; Z.hudb.classList.remove('on'); hudScale();
    Z.scr.innerHTML = S.html(Z.data); Z.scr.style.visibility = ''; Z.scr.classList.remove('gone'); if (S.music) this.music(typeof S.music === 'function' ? S.music(Z.data) : S.music); S.enter && S.enter(Z.data, Z.scr.firstElementChild); this.focus(this.first(), 1); this.flash();
  },
  flash() { const f = UIZ.fade; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); },
  redraw() { const S = uiS[UIZ.base]; UIZ.scr.innerHTML = S.html(UIZ.data); S.enter && S.enter({ ...UIZ.data, again: 1 }, UIZ.scr.firstElementChild); this.focus(this.first(), 1); },
  playing() { const Z = UIZ; if (uiS[Z.base] && uiS[Z.base].leave) uiS[Z.base].leave(); Z.base = 'play'; Z.stack.length = 0; Z.scr.innerHTML = Z.ovl.innerHTML = ''; Z.foc = null; Z.wipe = null; Z.hudb.classList.add('on'); this.muteIcon(); },
  open(name, data) { const Z = UIZ; Z.stack.push({ name, data: data || {}, foc: Z.foc }); this.paint(); uiSfx('ui_open'); },
  paint() { const Z = UIZ, top = Z.stack[Z.stack.length - 1]; Z.foc = null; if (!top) { Z.ovl.innerHTML = ''; Z.scr.style.visibility = ''; return; } const O = uiO[top.name]; Z.ovl.innerHTML = O.html(top.data); Z.scr.style.visibility = O.dlg ? '' : 'hidden'; O.enter && O.enter(top.data, Z.ovl.firstElementChild); this.focus(this.first(), 1); },
  close() { const Z = UIZ, top = Z.stack.pop(); if (!top) return; const O = uiO[top.name]; O.leave && O.leave(); this.paint(); if (!Z.stack.length && uiS[Z.base] && uiS[Z.base].resume) uiS[Z.base].resume(); if (top.foc && top.foc.isConnected) this.focus(top.foc, 1); else if (top.from) { const e = this.top().querySelector(`[data-a="${top.from}"]`); if (e) this.focus(e, 1); } },
  back() { const Z = UIZ, top = Z.stack[Z.stack.length - 1]; uiSfx('ui_back'); if (top) { if (top.name === 'pause') { Game.resume(); return; } this.close(); return; } const S = uiS[Z.base]; if (S && S.back) S.back(); },
  top() { return UIZ.stack.length ? UIZ.ovl : UIZ.scr; },
  // --- focus: spatial navigation shared by arrows and gamepad
  first() { const r = this.top(); return r.querySelector('.f.def') || r.querySelector('.f:not([disabled])'); },
  focus(e, quiet) { const Z = UIZ; if (Z.foc && Z.foc !== e) Z.foc.classList.remove('foc'); Z.foc = e || null; if (!e) return; e.classList.add('foc'); if (e.tagName !== 'TEXTAREA') try { e.focus({ preventScroll: true }); } catch (x) {} if (!quiet) { uiSfx('ui_move'); try { e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (x) {} } },
  nav(k) {
    const Z = UIZ; if (Z.rot) return; if (Z.foc && !Z.foc.isConnected) Z.foc = null; const S = Z.stack.length ? uiO[Z.stack[Z.stack.length - 1].name] : uiS[Z.base]; if (!S) return; if (S.nav && S.nav(k, Z.foc)) return;
    if (k === 'back') { this.back(); return; } if (k === 'pause') { if (Game.paused) Game.resume(); else this.nav('ok'); return; } if (k === 'ok') { const f = Z.foc || this.first(); if (f) { f.classList.add('prs'); setTimeout(() => f.classList.remove('prs'), 90); f.click(); } return; }
    if (k === 'pgl' || k === 'pgr') { const t = [...this.top().querySelectorAll('[data-tab]')]; if (t.length) { const i = t.findIndex(e => e.classList.contains('on')), n = t[(i + (k === 'pgr' ? 1 : t.length - 1)) % t.length]; if (n) n.click(); } return; }
    const L = [...this.top().querySelectorAll('.f')].filter(e => !e.disabled && e.offsetParent !== null), f = Z.foc; if (!L.length) return; if (!f || !L.includes(f)) { this.focus(L[0]); return; }
    if (k === 'next' || k === 'prev') { this.focus(L[(L.indexOf(f) + (k === 'next' ? 1 : L.length - 1)) % L.length]); return; }
    if (f.type === 'range' && (k === 'L' || k === 'R')) { f.value = +f.value + (k === 'R' ? 1 : -1) * (+f.step || 1); this.slide(f, f.dataset.o); return; }
    const a = f.getBoundingClientRect(), ax = (a.left + a.right) / 2, ay = (a.top + a.bottom) / 2; let best = null, bs = 1e9;
    for (const e of L) { if (e === f) continue; const b = e.getBoundingClientRect(), x = (b.left + b.right) / 2, y = (b.top + b.bottom) / 2, dx = x - ax, dy = y - ay, m = k === 'L' ? a.left - b.left : k === 'R' ? b.right - a.right : k === 'U' ? a.top - b.top : b.bottom - a.bottom; if (m < 4) continue; const h = k === 'L' || k === 'R', al = Math.abs(h ? dx : dy), ov = h ? Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)) : Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right)), s = al + ov * 4 + (ov ? 1000 : 0) + Math.abs(h ? dy : dx) * .35; if (s < bs - 2) { bs = s; best = e; } }     // ties go to the first one, not to a rounding error
    if (best) this.focus(best);
  },
  // --- actions
  act(n, a, el, ev) {
    const o = uiOpts();
    switch (n) {
      case 'hudpause': Game.pause(); return; case 'mute': this.mute(); return; case 'back': this.back(); return; case 'full': this.full(); return;
      case 'go': uiSfx('ui_ok'); this.go(a[0]); return; case 'open': uiSfx('ui_ok'); this.open(a[0]); { const t = UIZ.stack[UIZ.stack.length - 1]; t.from = el.dataset.a; } return;
      case 'resume': uiSfx('ui_ok'); Game.resume(); return; case 'restart': uiSfx('ui_ok'); Game.checkpoint(); return; case 'retry': uiSfx('ui_ok'); Game.bank(); this.play(Game.id); return; case 'quit': uiSfx('ui_back'); Game.quit(); return;
      case 'play': uiSfx('ui_start'); this.play(a.join(':')); return;
      case 'tog': o[a[0]] = o[a[0]] ? 0 : 1; el.classList.toggle('on', !!o[a[0]]); el.setAttribute('aria-checked', !!o[a[0]]); uiSfx('ui_move'); if (a[0] === 'haptic') Input.buzz([15, 40, 15, 40, 30]); this.changed(a[0]); return;
      case 'set': { let v = a[1]; if (v !== '' && !isNaN(+v)) v = +v; o[a[0]] = v; if (a[0] === 'quality' && v === 'auto') o.q = 1; for (const b of el.parentNode.children) b.classList.toggle('on', b === el); uiSfx('ui_move'); this.changed(a[0]); return; }
      case 'yes': { const t = UIZ.stack[UIZ.stack.length - 1], f = t && t.data.yes; this.close(); if (f) f(); return; }
    }
    const T = UIZ.stack.length ? uiO[UIZ.stack[UIZ.stack.length - 1].name] : null; if (T && T.act && T.act(n, a, el, ev)) return; const S = uiS[UIZ.base]; if (S && S.act) S.act(n, a, el, ev);
  },
  slide(e, o) { const v = +e.value; uiOpts()[o] = v; e.style.setProperty('--p', (v - e.min) / (e.max - e.min) * 100); const out = e.parentNode.querySelector('output'); if (out) out.textContent = Math.round(v * 100) + '%'; this.changed(o); if (o === 'sfx') { const n = performance.now(); if (n - (this.bl || 0) > 130) { this.bl = n; uiSfx('coin'); } } },
  changed(k) { Save.write(); if (k === 'size' || k === 'alpha' || k === 'swap' || k === 'stick') Input.layout(); else applyOpts(); if (k === 'mute') this.muteIcon(); },
  mute() { const o = uiOpts(); o.mute = o.mute ? 0 : 1; Save.write(); AU.setMute(!!o.mute); this.muteIcon(); this.toast(o.mute ? 'Sound off' : 'Sound on'); },
  muteIcon() { for (const b of document.querySelectorAll('[data-a="mute"]')) { const s = b.querySelector('svg'); if (s) s.outerHTML = uiIcon(uiOpts().mute ? 'mute' : 'sound'); } },
  confirm(title, text, yes, fn, cls = 'dang') { this.open('confirm', { title, text, label: yes, yes: fn, cls }); },
  toast(msg, sec = 2.2) { const e = UIZ.toast; if (!e) return; e.textContent = msg; e.classList.toggle('low', UIZ.base === 'title' && Game.mode !== 'play'); e.classList.add('on'); UIZ.toastT = sec; },
  // leave a menu for a stage: iris closes, then the stage opens
  play(id) { if (!STAGES[id]) { this.toast('This path is still being charted'); return; } if (UIZ.wipe) return; if (Game.mode === 'play') { UIZ.stack.length = 0; UIZ.ovl.innerHTML = ''; Game.paused = false; this.begin(id); return; } Game.away = 0; UIZ.scr.classList.add('gone'); UIZ.scr.style.visibility = 'hidden'; const f = uiS[UIZ.base]; UIZ.wipe = { t: 0, id, p: f && f.at ? f.at() : [V.cw / 2, V.ch / 2] }; },
  begin(id) { UIZ.wipe = null; try { Game.start(id); } catch (e) { console.error(e); this.toast('This path is still being charted'); if (Game.mode !== 'play') { UIZ.scr.style.visibility = ''; UIZ.scr.classList.remove('gone'); } else this.go('map'); } },
  fresh(b) { return b.dataset.a !== 'resume' && performance.now() - (UIZ.pz || -1e4) < 380; },      // the pause menu opens right under steering thumbs: taps meant for the D-pad must not leave the stage
  pause(on) { const Z = UIZ; if (on) { Z.pz = performance.now(); Z.hudb.classList.remove('on'); if (!Z.stack.length) this.open('pause'); } else { while (Z.stack.length) { const O = uiO[Z.stack.pop().name]; O.leave && O.leave(); } Z.ovl.innerHTML = ''; Z.foc = null; if (Game.mode === 'play') Z.hudb.classList.add('on'); } },
  results(r) { this.go('results', r); },
  async full(on) {
    const d = document, e = d.documentElement, say = m => { const x = document.getElementById('rotmsg'); if (UIZ.rot && x) x.textContent = m; else this.toast(m); };
    try {
      if (uiFull() && !on && !UIZ.rot) { await (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen()); return; }
      if (!uiFull()) { if (!uiCanFull()) { say('This browser keeps its bars. Just rotate and play!'); return; } await (e.requestFullscreen ? e.requestFullscreen({ navigationUI: 'hide' }) : e.webkitRequestFullscreen()); }
    } catch (x) { say('No fullscreen here, but rotating works just fine!'); return; }
    try { await screen.orientation.lock('landscape'); } catch (x) { if (UIZ.rot) say('Now turn your phone sideways.'); }
  },
  // --- layout: portrait prompt, map scale
  resized() { const W = innerWidth, H = innerHeight, por = H > W * 1.04 && Input.kind === 'touch', Z = UIZ; if (!Z.root) return; if (por !== !!Z.rot) { Z.rot = por ? 1 : 0; document.getElementById('rot').classList.toggle('on', por); const m = document.getElementById('rotmsg'); if (m) m.textContent = ''; if (por) Game.pause(); } uiM.ms = V.ch / 448; const S = uiS[Z.base]; if (S && S.size) S.size(); },
  fontReady() { uiM.spr.clear(); const S = uiS[UIZ.base]; if (S && S.font) S.font(); },
  tick(dt) { const Z = UIZ; if (Z.toastT > 0 && (Z.toastT -= dt) <= 0) Z.toast.classList.remove('on'); if (Z.rot) uiRot(V.t); },
  frame(g, dt) {
    const Z = UIZ, S = uiS[Z.base]; Z.t += dt; hudScale(); if (S) S.frame(g, dt, Z.t); const top = Z.stack[Z.stack.length - 1]; if (top && uiO[top.name].frame) uiO[top.name].frame(g, dt, Z.t);
    if (Z.wipe) { const w = Z.wipe; w.t += dt; const k = 1 - uiEase(w.t / .42), r = k * Math.hypot(Math.max(w.p[0], V.cw - w.p[0]), Math.max(w.p[1], V.ch - w.p[1])); uiCss(g); g.fillStyle = '#0d0518'; g.beginPath(); g.rect(-2, -2, V.cw + 4, V.ch + 4); if (r > 0) { g.moveTo(w.p[0] + r, w.p[1]); g.arc(w.p[0], w.p[1], r, 0, TAU, true); } g.fill('evenodd'); if (r > 1) { g.lineWidth = 5; g.strokeStyle = '#ff9a3c'; g.beginPath(); g.arc(w.p[0], w.p[1], r, 0, TAU); g.stroke(); } if (w.t > .46) { const id = w.id; this.begin(id); } }
    this.tick(dt);
  },
};
// the portrait prompt: a phone tipping over with Cinder running inside
function uiRot(t) {
  const c = document.querySelector('#rot canvas'); if (!c) return; const z = Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (z && c.width !== z) c.width = c.height = z; const g = c.getContext('2d'), k = c.width / 300; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, 300, 300);
  const q = (t % 3.2) / 3.2, a = -Math.PI / 2 * uiEase(clamp((q - .18) / .22, 0, 1)) + 0, back = uiEase(clamp((q - .9) / .1, 0, 1)); g.save(); g.translate(150, 150); g.save(); g.rotate(a * (1 - back)); g.fillStyle = '#1d0a22'; g.beginPath(); g.roundRect(-62, -118, 124, 236, 22); g.fill(); g.lineWidth = 5; g.strokeStyle = '#ffb35c'; g.stroke(); g.beginPath(); g.roundRect(-52, -108, 104, 216, 14); g.fillStyle = hudLin(g, 0, -108, 0, 108, '#3a2a80', '#ff8a5c'); g.fill(); uiDisc(g, '#1d0a22', 0, -98, 4); g.restore();
  const r = a * (1 - back); g.save(); g.rotate(r); g.beginPath(); g.roundRect(-52, -108, 104, 216, 14); g.clip(); g.rotate(-r); uiDisc(g, '#2a1450', 0, 92, 190, 58); uiDisc(g, '#7a3f8f', 0, 88, 190, 52); uiDisc(g, '#2a1450', 0, 93, 190, 52); for (let i = 0; i < 7; i++) { const x = 130 - ((t * 60 + i * 44) % 280); uiDisc(g, '#ffd35c', x, 2 - (i % 3) * 11, 3.4); } uiFox(g, 0, 39, 3.1, t, 'run', 1); g.restore(); g.restore();
}

// ---------------------------------------------------------------- small shared overlays
uiO.confirm = { dlg: 1, html: d => `<div class="ovl dlg fadein"><div class="panel in"><div class="h" style="font-size:1.5em">${d.title}</div><p>${d.text}</p><div class="row" style="justify-content:center">${uiBtn('back', '', d.no || 'Keep playing', 'def')}${uiBtn('yes', '', d.label, d.cls)}</div></div></div>` };
uiO.pause = {
  html() {
    const W = Game.W, id = Game.id, s = Save.st(id), D = W.L.def, p = PAR[id] || [0, 0, 0], ms = W.time * 1000, m = Save.medal(id, Math.max(1, ms));
    return `<div class="ovl dimmed pause fadein"><div class="panel menu in"><div class="row" style="margin-bottom:.75em"><div class="h h1">Paused</div></div><div class="grid2">${uiBtn('resume', 'play', 'Resume', 'pri wide def big')}${uiBtn('restart', 'flag', 'Checkpoint')}${uiBtn('retry', 'replay', 'Restart')}${uiBtn('open:layout', 'hand', 'Controls')}${uiBtn('open:settings', 'gear', 'Settings')}${uiBtn('quit', 'map', 'Leave to map', 'ghost')}<div class="row">${uiBtn('mute', uiOpts().mute ? 'mute' : 'sound', '', 'round ghost', 'aria-label="Mute"')}${uiCanFull() ? uiBtn('full', 'full', '', 'round ghost', 'aria-label="Fullscreen"') : ''}</div></div></div>
      <div class="col in" style="gap:.7em;animation-delay:.06s"><div class="dim h" style="font-size:1em">${WORLD_NAMES[D.world] || ''}</div><div class="h" style="font-size:1.75em;color:#fff;max-width:11em">${uiEsc(D.name)}</div>
      <div class="stat">${uiPips(W.relics, W.relics | s.r)}</div><div class="stat">${uiImg('coin')}${W.coinsGot}</div><div class="stat">${uiImg('medal' + m)}${uiTime(ms)}</div>${m ? `<div class="dim" style="font-size:.9em">${uiMedalN[m]} pace, ${uiSec(Math.max(0, p[3 - m] - W.time))} left</div>` : ''}</div></div>`;
  },
};
// controls editor: the real buttons are shown and change at once; drag either side to move it
uiO.layout = {
  html() { const o = uiOpts(), sl = (k, a, b) => `<div class="sl" style="flex:1;width:auto"><input type="range" class="f" data-o="${k}" min="${a}" max="${b}" step=".05" value="${o[k]}" style="--p:${(o[k] - a) / (b - a) * 100}"><output>${Math.round(o[k] * 100)}%</output></div>`;
    return `<div class="ovl lay fadein"><div class="bar panel in"><div class="row"><div class="h" style="font-size:1.25em">Controls</div><div class="dim sp" style="font-size:.86em">Drag a side to move it</div>${uiBtn('back', 'check', 'Done', 'pri def')}</div>
      <div class="opt"><b class="h" style="width:4.6em">Size</b>${sl('size', .8, 1.35)}</div><div class="opt"><b class="h" style="width:4.6em">Opacity</b>${sl('alpha', .15, 1)}</div>
      <div class="row" style="justify-content:space-between;margin-top:.3em"><div class="seg"><button class="f ${o.stick ? '' : 'on'}" data-a="set:stick:0">D-pad</button><button class="f ${o.stick ? 'on' : ''}" data-a="set:stick:1">Stick</button></div>${uiBtn('swap', 'replay', 'Swap', 'ghost')}${uiBtn('lreset', '', 'Reset', 'ghost')}</div></div></div>`; },
  enter() { Input.edit(1); }, leave() { Input.edit(0); },
  act(n) { const o = uiOpts(); if (n === 'swap') { o.swap = o.swap ? 0 : 1; UI.changed('swap'); uiSfx('ui_move'); return 1; } if (n === 'lreset') { Object.assign(o, { size: 1, alpha: .55, swap: 0, pos: null }); UI.changed('size'); UI.paint(); Input.edit(1); uiSfx('ui_move'); return 1; } },
};

// ============================================================================
// screens
// ============================================================================
const uiFresh = () => !Object.keys(Save.d.stages).some(id => Save.d.stages[id].c) && !Save.d.earned;
uiS.title = {
  music: 'title', fr: 0,
  html() {
    const fresh = uiFresh(), id = Save.d.last || '1-1';
    return `<div class="scr title fadein" data-a="tap"><div class="corner">${uiBtn('mute', uiOpts().mute ? 'mute' : 'sound', '', 'round ghost', 'aria-label="Mute"')}${uiCanFull() ? uiBtn('full', 'full', '', 'round ghost', 'aria-label="Fullscreen"') : ''}${uiBtn('open:settings', 'gear', '', 'round ghost', 'aria-label="Settings"')}</div>
      ${Save.ok ? Save.lost ? `<div class="warn">${uiFresh() ? 'Your saved journey was damaged and could not be read. If you kept a save code, load it in Settings.' : 'Your last save was damaged. This is your journey as it was when the game last opened.'}</div>` : '' : `<div class="warn">${Save.tab ? 'This browser gives me no storage here. Your journey lives in this tab until you close it: copy a save code in Settings first.' : 'This browser is not letting me save. Your journey lasts until the page closes; keep a save code from Settings to take it with you.'}</div>`}
      <div class="tap">${fresh ? 'Tap to begin' : 'Tap to continue'}</div>
      <div class="row" style="margin-bottom:.9em">${fresh ? uiBtn('begin', 'play', 'Begin the journey', 'pri big def') : uiBtn('cont', 'play', 'Continue', 'pri big def') + uiBtn('new', '', 'New journey', 'ghost') + uiBtn('go:shop', 'shop', 'Shop', 'ghost' + (uiGifts().length || uiDeal() ? ' gift' : '')) + (Save.d.done ? uiBtn('go:ending', 'heart', 'Credits', 'ghost') : '')}</div><span hidden>${uiEsc(id)}</span></div>`;
  },
  enter() { this.t = UIZ.data.again ? 3 : 0; this.th = WORLD_THEME[+(Save.d.last || '1-1')[0]] || 'vale'; },
  at() { return [V.cw * .2, V.ch * .8]; },
  back() {},
  act(n) {
    if (n === 'tap') { uiFresh() ? this.act('begin') : this.act('cont'); return; } if (n === 'begin') { uiSfx('ui_start'); UI.play('1-1'); return; } if (n === 'cont') { uiSfx('ui_ok'); UI.go('map'); return; }
    if (n === 'new') { uiSfx('ui_ok'); UI.confirm('Start a new journey?', 'Every medal, relic, coin and outfit you have now will be let go. You can copy a save code first in Settings.', 'Start over', () => { uiReset(); UI.play('1-1'); }); }
  },
  frame(g, dt) {
    const t = this.t += dt, k = INPV.k, W = V.cw, H = V.ch; try { Sky.menu(g, this.th, UIZ.t, UIZ.t * 60); } catch (e) { uiCss(g); g.fillStyle = '#1a0b30'; g.fillRect(0, 0, W, H); }
    uiCss(g); uiShade(g, .3, 't'); uiHill(g, this.th, UIZ.t); uiShade(g, .5); const fx = W * .15 + V.sa.l * .5, fy = H - 40 * k; glow(g, fx, fy - 26 * k, 130 * k, '#ff9a4a', .6); const sc = 4.1 * k, inx = (1 - uiEase((t - .2) / .9)) * -W * .3; uiFox(g, fx + inx, fy, sc, UIZ.t, 'run'); uiEmbers(g, UIZ.t, 34);
    uiLogo(g, W / 2 - 22 * k, H * .33, Math.min(580 * k, W * .7), t);
  },
};
// rolling foreground hill the title fox runs on
function uiHill(g, key, t) {
  const th = THEMES[key], k = INPV.k, H = V.ch, x0 = t * 230 * k, f = x => H - 40 * k + Math.sin(x / (210 * k)) * 7 * k + Math.sin(x / (87 * k)) * 3 * k - (Math.sin(x0 / (210 * k) + V.cw * .15 / (210 * k)) * 7 * k + Math.sin(x0 / (87 * k) + V.cw * .15 / (87 * k)) * 3 * k);
  const line = d => { g.beginPath(); g.moveTo(-10, H + 10); for (let x = -10; x <= V.cw + 20; x += 14 * k) g.lineTo(x, f(x + x0) + d); g.lineTo(V.cw + 20, H + 10); g.closePath(); }; line(-2 * k); g.fillStyle = th.edge; g.fill(); line(0); g.fillStyle = th.topHi; g.fill(); line(4 * k); g.fillStyle = th.top; g.fill(); line(13 * k); g.fillStyle = mix(th.body, th.edge, .25); g.fill(); line(26 * k); g.fillStyle = mix(th.bodyLo, th.edge, .4); g.fill();
}
function uiReset() { const o = Save.d.opts; for (const id of STAGE_IDS) try { localStorage.removeItem('embertail.ghost.' + id); } catch (e) {} Save.d = { ...newSave(), opts: o }; Save.write(); uiM.fox = null; uiM.sel = 0; }

// ---------------------------------------------------------------- map screen
uiS.map = {
  music: 'map',
  html() {
    const tabs = WORLD_THEME.slice(1).map((k, w) => { const op = STAGE_IDS.slice(w * 4, w * 4 + 4).some((id, j) => uiOpen(w * 4 + j)); return `<button class="f ${op ? '' : 'no'}" data-tab="${w}" data-a="world:${w}" aria-label="${WORLD_NAMES[w + 1]}" style="--c1:${mix(THEMES[k].acc, '#ffffff', .15)};--c2:${mix(THEMES[k].mid, THEMES[k].acc, .35)}"><i>${w + 1}</i></button>`; }).join('');
    return `<div class="scr map"><div class="top">${uiBtn('back', 'home', '', 'round ghost', 'aria-label="Title"')}<div class="tabs">${tabs}</div><div class="sp"></div><div class="pill">${uiImg('relic')}<span>${Save.relicCount()}</span>${uiImg('coin')}<span>${Save.d.coins}</span></div>${uiBtn('mute', uiOpts().mute ? 'mute' : 'sound', '', 'round ghost', 'aria-label="Mute"')}${uiBtn('go:shop', 'shop', '', 'round ghost' + (uiGifts().length || uiDeal() ? ' gift' : ''), 'aria-label="Shop"')}${uiBtn('open:settings', 'gear', '', 'round ghost', 'aria-label="Settings"')}</div><div class="card panel" id="uiCard"></div></div>`;
  },
  enter(d, root) {
    const M = uiM; uiM.ms = V.ch / 448; this.root = root; if (d.again && M.fox) { M.drag = null; if (!uiOpen(M.sel)) this.place(0); this.card(M.sel); this.bind(root); return; } let i = STAGE_IDS.indexOf(d.to && !d.from ? d.to : d.from || Save.d.last); if (i < 0 || !uiOpen(i)) i = 0; M.route = null; M.burst.length = 0; M.drag = null; M.unlock = null; M.v = 0; M.nodeT.fill(9); this.place(i); M.cam = uiCamFor(i); M.want = null; this.card(i); this.root = root;
    if (d.to && d.from && d.from !== d.to) { const j = STAGE_IDS.indexOf(d.to); if (j >= 0) { const comet = d.comet || j !== i + 1; M.unlock = { i, j, k: 0, comet, seg: comet ? -1 : i }; M.nodeT[j] = -.9; } }
    this.bind(root); if (!Save.ok && !uiFresh() && !this.told) { this.told = 1; UI.toast(Save.tab ? 'This tab is your only save. Copy a save code in Settings before you close it' : 'Nothing is saved here. Copy a save code in Settings before you leave', 6); }
  },
  // drag to scroll with inertia, tap a node to pick it
  bind(root) {
    const M = uiM; root.addEventListener('pointerdown', e => { if (e.target !== root) return; M.drag = { x: e.clientX, y: e.clientY, sx: e.clientX, cam: M.cam, t: performance.now(), v: 0, moved: 0, id: e.pointerId }; M.v = 0; M.want = null; try { root.setPointerCapture(e.pointerId); } catch (x) {} });
    root.addEventListener('pointermove', e => { const D = M.drag; if (!D || D.id !== e.pointerId) return; const dx = e.clientX - D.x, n = performance.now(), q = Math.max(1, n - D.t); if (Math.abs(e.clientX - D.sx) > 9) D.moved = 1; if (D.moved) M.cam = clamp(M.cam - dx / M.ms, -60, uiCamMax() + 60); D.v = D.v * .6 + -dx / M.ms / q * 1000 * .4; D.x = e.clientX; D.t = n; });
    const up = e => { const D = M.drag; if (!D || D.id !== e.pointerId) return; M.drag = null; if (D.moved) { M.v = performance.now() - D.t < 70 ? clamp(D.v, -2600, 2600) : 0; return; } if (e.type !== 'pointerup') return; const x = e.clientX / M.ms + M.cam, y = e.clientY / M.ms; let b = -1, bd = 46; for (let k = 0; k < 32; k++) { const n = uiNode(k), r = Math.hypot(n[0] - x, n[1] - 6 - y); if (r < bd) { bd = r; b = k; } } if (b >= 0) this.pick(b, 1); };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('wheel', e => { M.want = null; M.v = 0; M.cam = clamp(M.cam + (e.deltaY + e.deltaX) / M.ms, -10, uiCamMax()); }, { passive: true });
  },
  size() { uiM.want = uiCamFor(uiM.sel); }, font() { UI.redraw(); },
  resume() { const c = Save.d.coins; void c; UI.redraw(); },
  at() { const f = uiM.fox; return f ? [(f[0] - uiM.cam) * uiM.ms, (f[1] - 14) * uiM.ms] : [V.cw / 2, V.ch / 2]; },
  back() { UI.go('title'); },
  place(i) { const n = uiNode(i); uiM.at = uiM.sel = i; uiM.fox = [n[0], n[1] - 13, 0]; },
  pick(i, tap) {
    const M = uiM; if (M.unlock) this.skip(); if (!uiOpen(i)) { uiSfx('ui_no'); Input.buzz(12); M.nodeT[i] = .2; const p = i ? STAGE_IDS[i - 1] : ''; UI.toast(uiOpen(i - 1) ? `Clear ${p} ${uiName(p)} to light this path` : 'The path has not reached here yet'); return; }
    if (M.sel === i && tap && !M.route) { UI.play(STAGE_IDS[i]); uiSfx('ui_start'); return; } uiSfx('ui_move'); M.sel = i; this.card(i); M.want = uiCamFor(i); M.v = 0; this.walk(i);
  },
  walk(j) {
    const M = uiM, a = M.fox ? [M.fox[0], M.fox[1] + 13] : uiNode(M.at); let i = M.at, pts = [a], ok = 1; const d = j > i ? 1 : -1; for (let k = i; k !== j; k += d) if (!uiOpen(k)) ok = 0; if (j === i) { M.route = null; this.place(j); return; }
    if (ok && Math.abs(j - i) <= 8) { for (let k = i; k !== j; k += d) { const s = uiP.seg[d > 0 ? k : k - 1]; for (let q = 0; q <= 26; q++) pts.push(s[d > 0 ? q : 26 - q]); } if (M.route) pts = [a, ...pts.slice(1).filter(p => d > 0 ? p[0] > a[0] - 4 : p[0] < a[0] + 4)]; } else { const b = uiNode(j); pts = Array.from({ length: 30 }, (_, k) => uiCometPt(a, b, k / 29).map((v, n) => n ? v + 16 : v)); pts.fly = 1; }
    let L = 0; const acc = [0]; for (let k = 1; k < pts.length; k++) { L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); acc.push(L); } M.route = { pts, acc, L, d: 0, sp: clamp(L / (pts.fly ? .85 : 1), 250, 1700), j }; M.at = j;
  },
  skip() { const M = uiM, u = M.unlock; if (!u) return; M.unlock = null; M.nodeT[u.j] = Math.max(M.nodeT[u.j], 0); },
  card(i) {
    const c = document.getElementById('uiCard'); if (!c) return; const id = STAGE_IDS[i], s = Save.d.stages[id] || {}, p = PAR[id] || [0, 0, 0], m = Save.medal(id), tg = [3, 2, 1].map((q, k) => `<span class="${m >= q ? 'got' : 'no1'}">${uiImg('medal' + q)}${uiSec(p[k])}</span>`).join('');
    c.innerHTML = `<div class="no">${id}</div><div class="sp" style="min-width:0"><div class="nm">${uiEsc(uiName(id))}</div><div class="dim" style="font-size:.86em">${(i & 3) === 3 ? 'Guardian of the ' + WORLD_NAMES[(i >> 2) + 1].replace(/^The /, '') : WORLD_NAMES[(i >> 2) + 1]}${s.c && uiHidden(id) ? '<br><span style="color:#7df0ff">Another way out is hidden here</span>' : ''}</div></div><div class="cell"><span>Star Relics</span>${uiPips(s.r || 0)}</div><div class="cell"><span>${s.t ? 'Best ' + uiTime(s.t) : 'Medal times'}</span><div class="mt">${tg}</div></div>${s.s ? `<div class="cell"><span>Hi-score</span><b class="h nw">${s.s.toLocaleString('en')}</b></div>` : ''}${uiBtn('play:' + id, 'play', 'Play', 'pri def big')}`;
    c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); for (const b of document.querySelectorAll('.map [data-tab]')) b.classList.toggle('on', +b.dataset.tab === i >> 2); if (UIZ.stack.length === 0) UI.focus(c.querySelector('.def'), 1);
  },
  act(n, a) { if (n !== 'world') return; const w = +a[0]; let b = -1; for (let k = 3; k >= 0; k--) if (uiOpen(w * 4 + k)) { b = w * 4 + k; break; } for (let k = 0; k < 4 && b >= 0; k++) if (uiOpen(w * 4 + k) && !(Save.d.stages[STAGE_IDS[w * 4 + k]] || {}).c) { b = w * 4 + k; break; } if (b < 0) { uiSfx('ui_no'); uiM.want = uiCamFor(w * 4 + 1); UI.toast(`${WORLD_NAMES[w + 1]} is still in the dark`); return; } this.pick(b); },
  nav(k, f) {                                       // arrows walk the map while Play is focused; Up reaches the top bar
    if (f && !f.classList.contains('def')) { if (k === 'D') { UI.focus(document.querySelector('#uiCard .def')); return 1; } return 0; }
    if (k === 'L' || k === 'R') { const d = k === 'R' ? 1 : -1; let j = uiM.sel + d; while (j >= 0 && j < 32 && !uiOpen(j)) j += d; if (j >= 0 && j < 32) this.pick(j); else if (d > 0 && uiM.sel < 31) this.pick(uiM.sel + 1); return 1; } return 0;
  },
  frame(g, dt, T) {
    const M = uiM; M.t = T; M.ms = V.ch / 448; dt = Math.min(dt, .05); for (let i = 0; i < 32; i++) M.nodeT[i] += dt; for (let i = M.burst.length; i--;) if ((M.burst[i].t += dt) > .8) M.burst.splice(i, 1);
    const u = M.unlock; if (u) {
      u.w = (u.w || 0) + dt; if (u.w < .55) { M.nodeT[u.j] = -.2; } else { u.k = Math.min(1, u.k + dt / (u.comet ? 1.5 : .8)); M.nodeT[u.j] = -.2; const p = u.comet ? uiCometPt(uiNode(u.i), uiNode(u.j), u.k) : uiSegAt(u.i, u.k); M.want = clamp(p[0] - V.cw / M.ms * .47, -10, uiCamMax()); if (Math.random() < .5) M.burst.push({ x: p[0], y: p[1], vx: (Math.random() - .5) * 30, vy: -10 - Math.random() * 20, t: .2, c: u.comet ? '#7df0ff' : '#ffb050' }); }
      if (u.k >= 1) { const j = u.j, n = uiNode(j); M.unlock = null; M.nodeT[j] = 0; uiBurst(n[0], n[1], 26, u.comet ? '#7df0ff' : '#ffb050'); uiSfx('unlock'); Input.buzz([15, 40, 25]); M.sel = j; this.card(j); M.want = uiCamFor(j); this.walk(j); }
    }
    if (M.route) { const r = M.route; r.d += r.sp * dt; let k = 1; while (k < r.acc.length - 1 && r.acc[k] < r.d) k++; const a = r.pts[k - 1], b = r.pts[k], f = clamp((r.d - r.acc[k - 1]) / Math.max(.01, r.acc[k] - r.acc[k - 1]), 0, 1); if (Math.abs(b[0] - a[0]) > .3) M.face = b[0] > a[0] ? 1 : -1; M.fox = [lerp(a[0], b[0], f), lerp(a[1], b[1], f) - lerp(4, 13, Math.pow(Math.abs(r.d / r.L * 2 - 1), 6)), r.pts.fly ? 0 : Math.abs(Math.sin(r.d * .045)) * 5]; if (r.d >= r.L) { M.route = null; this.place(r.j); uiSfx('ui_land'); } }
    if (!M.drag) { if (M.want !== null) { M.cam += (M.want - M.cam) * (1 - Math.exp(-dt * 5.5)); if (Math.abs(M.want - M.cam) < .3) M.want = null; } else if (Math.abs(M.v) > 2) { M.cam += M.v * dt; M.v *= Math.exp(-dt * 3.2); } const mx = uiCamMax(); if (M.cam < -10) { M.cam += (-10 - M.cam) * Math.min(1, dt * 12); M.v = 0; } if (M.cam > mx) { M.cam += (mx - M.cam) * Math.min(1, dt * 12); M.v = 0; } }
    uiMapDraw(g, T);
  },
};

// ---------------------------------------------------------------- shop
const uiShop = { tab: 'skins', sel: null, cv: [] };
const uiLock = it => it.needs === 'done' && !Save.d.done ? 'crown' : (it.relics || 0) > Save.relicCount() ? 'relic' : '';   // what still bars an item
const uiGifts = () => [...SKINS.filter(q => !Save.d.skins.includes(q.id)), ...TRAILS.filter(q => !Save.d.trails.includes(q.id))].filter(q => !q.price && !uiLock(q));   // earned with relics or the ending, not picked up yet
const uiWares = () => [...SKINS.filter(q => !Save.d.skins.includes(q.id)), ...TRAILS.filter(q => !Save.d.trails.includes(q.id))].filter(q => q.price && !uiLock(q)).sort((a, b) => a.price - b.price);
const uiBest = L => L.filter(q => SKINS.includes(q)).pop() || L.pop(), uiDeal = () => uiBest(uiWares().filter(q => q.price <= Save.d.coins && q.price > (Save.d.seen.shop || 0)));      // the best thing the purse can buy now but could not on the last visit
const uiWish = () => uiWares().find(q => q.price > Save.d.coins), uiWare = q => uiEsc(q.name) + (SKINS.includes(q) ? '' : ' trail');
uiS.shop = {
  music: 'map',
  html() { return `<div class="scr shop"><div class="left"><div class="row">${uiBtn('back', 'back', '', 'round ghost', 'aria-label="Back"')}<div class="h h1">Shop</div></div><div id="uiBuy" class="col" style="align-items:center;gap:.35em;margin-bottom:.3em"></div></div><div class="right panel"><div class="row" style="padding-right:.6em"><div class="seg"><button class="f" data-tab="skins" data-a="shop:skins">Outfits</button><button class="f" data-tab="trails" data-a="shop:trails">Trails</button></div><div class="sp"></div>${uiWallet()}</div><div class="cards scroll" id="uiCards"></div></div></div>`; },
  enter(d, root) { const q = d.again ? 0 : uiBest(uiGifts()) || uiDeal(); if (q) uiShop.tab = SKINS.includes(q) ? 'skins' : 'trails'; uiShop.sel = q ? q.id : this.cur(); this.root = root; this.fill(); if (q) document.querySelector('.it.sel').scrollIntoView({ block: 'nearest' }); },
  leave() { Save.sync(); Save.d.seen.shop = Save.d.coins; Save.write(); },
  back() { UI.go(uiFresh() ? 'title' : 'map', uiM.fox ? { to: STAGE_IDS[uiM.sel] } : {}); },
  list() { return uiShop.tab === 'skins' ? SKINS : TRAILS; }, own(id) { return (uiShop.tab === 'skins' ? Save.d.skins : Save.d.trails).includes(id); }, cur() { return uiShop.tab === 'skins' ? Save.d.skin : Save.d.trail; },
  fill() {
    const L = this.list(); for (const b of document.querySelectorAll('.shop [data-tab]')) b.classList.toggle('on', b.dataset.tab === uiShop.tab);
    const h = L.map(it => { const own = this.own(it.id), eq = this.cur() === it.id, nd = it.relics, lk = !own && uiLock(it); return `<button class="it f ${it.id === uiShop.sel ? 'sel def' : ''} ${eq ? 'eq' : ''} ${lk ? 'lock' : ''}" data-a="item:${it.id}"><canvas width="10" height="10" data-c="${it.id}"></canvas><span class="nm">${uiEsc(it.name)}</span><span class="pr">${own ? `<span class="dim">${eq ? 'Wearing' : 'Owned'}</span>` : lk ? (lk === 'crown' ? uiImg('boss') + '8-4' : uiImg('relic') + nd) : it.price ? uiImg('coin') + it.price : 'Free'}</span>${eq || lk ? `<span class="tag">${uiIcon(lk ? 'lock' : 'check')}</span>` : ''}</button>`; }).join('');
    const c = document.getElementById('uiCards'); c.innerHTML = h; const dp = Math.min(devicePixelRatio || 1, 2.5); uiShop.cv = [...c.querySelectorAll('canvas')].map(e => { e.width = Math.round(e.clientWidth * dp); e.height = Math.round(e.clientHeight * dp); return [e, e.getContext('2d'), e.dataset.c, dp]; }); this.buy();
  },
  buy() {
    const it = this.list().find(q => q.id === uiShop.sel) || this.list()[0]; if (!it) return; uiShop.sel = it.id; const own = this.own(it.id), eq = this.cur() === it.id, nd = it.relics || 0, R = Save.relicCount(), lk = !own && uiLock(it), poor = !own && !lk && it.price > Save.d.coins;
    document.getElementById('uiBuy').innerHTML = `<div class="h" style="font-size:1.5em;color:#fff;text-shadow:0 .08em .3em var(--ink)">${uiEsc(it.name)}</div><div style="font-size:.88em;text-align:center;max-width:19em;text-shadow:0 .1em .3em #000;min-height:1.3em">${lk === 'crown' ? 'Set the Hollow King free to claim this' : lk ? `Find ${nd - R} more Star Relic${nd - R > 1 ? 's' : ''} to unlock` : poor ? `${it.price - Save.d.coins} more coins to go` : uiEsc(it.desc || it.text || it.d || '')}</div>${own ? (eq ? uiBtn('', 'check', 'Wearing', 'ghost', 'disabled') : uiBtn('wear', 'check', 'Wear', 'pri')) : `<button class="btn f pri" data-a="buy" ${lk || poor ? 'disabled' : ''}>${uiImg(lk === 'crown' ? 'boss' : nd ? 'relic' : 'coin')}<span>${lk === 'crown' ? 'Locked' : lk ? nd + ' relics' : it.price ? 'Buy for ' + it.price : 'Take it'}</span></button>`}`;
  },
  act(n, a) {
    const S = uiShop; if (n === 'shop') { S.tab = a[0]; S.sel = this.cur(); uiSfx('ui_ok'); this.fill(); return; }
    if (n === 'item') { if (S.sel === a[0]) { const own = this.own(a[0]); if (own && this.cur() !== a[0]) { this.act('wear'); return; } } S.sel = a[0]; S.jt = 0; uiSfx('ui_move'); for (const b of document.querySelectorAll('.it')) b.classList.toggle('sel', b.dataset.a === 'item:' + a[0]); this.buy(); return; }
    const it = this.list().find(q => q.id === S.sel); if (!it) return; const sk = S.tab === 'skins';
    if (n === 'buy') { if (this.own(it.id) || Save.d.coins < (it.price || 0) || uiLock(it)) { uiSfx('ui_no'); return; } Save.d.coins -= it.price || 0; (sk ? Save.d.skins : Save.d.trails).push(it.id); if (sk) Save.d.skin = it.id; else Save.d.trail = it.id; Save.write(); uiSfx('buy'); Input.buzz([12, 40, 20, 40, 30]); S.party = 1.1; document.getElementById('uiCoins').textContent = Save.d.coins; this.fill(); const b = document.querySelector(`[data-a="item:${it.id}"]`); if (b) { b.classList.add('bought'); UI.focus(b, 1); } return; }
    if (n === 'wear') { if (sk) Save.d.skin = it.id; else Save.d.trail = it.id; Save.write(); uiSfx('equip'); Input.buzz(14); S.party = .5; this.fill(); const b = document.querySelector(`[data-a="item:${it.id}"]`); if (b) UI.focus(b, 1); }
  },
  frame(g, dt, T) {
    const S = uiShop, W = V.cw, H = V.ch, k = INPV.k, th = WORLD_THEME[+(Save.d.last || '1-1')[0]] || 'vale'; S.jt = (S.jt || 0) + dt; S.party = Math.max(0, (S.party || 0) - dt); try { Sky.menu(g, th, T, T * 40); } catch (e) {} uiCss(g); uiShade(g, .45, 't'); uiHill(g, th, T * .8); uiShade(g, .7);
    const x = V.sa.l + 26 * k + (W - 52 * k) * .18, y = H * .6, skin = S.tab === 'skins' ? S.sel : Save.d.skin, tr = S.tab === 'trails' ? S.sel : Save.d.trail; glow(g, x, y - 40 * k, 170 * k, '#ff9a4a', .65); const D = hudS('dais', 180, 40, q => { uiDisc(q, '#1d0a22', 90, 22, 88, 17); uiDisc(q, '#6a3fa6', 90, 19, 84, 15); uiDisc(q, '#8f62d0', 90, 17, 72, 11.5); }); g.drawImage(D.cv, x - 90 * k, y - 18 * k, 180 * k, 40 * k);
    const j = S.jt < .3 ? Math.sin(S.jt / .3 * Math.PI) * 14 * k : 0; if (S.tab === 'trails') { try { Hero.trailPreview(g, tr, x, y - 62 * k, T, 4.2 * k); } catch (e) {} uiCss(g); uiFox(g, x, y - j, 3.4 * k, T, S.party > 0 ? 'win' : 'idle', 1, skin); } else uiFox(g, x, y - j, 6.4 * k, T, S.party > 0 ? 'win' : S.jt < 2.2 ? 'run' : 'idle', 1, skin); if (S.party > 0) for (let i = 0; i < 18; i++) { const a = i * 2.4, q = 1 - S.party / 1.1; glow(g, x + Math.cos(a) * 150 * k * q, y - 50 * k + Math.sin(a) * 110 * k * q, 12 * k * (1 - q), i % 2 ? '#ffd35c' : '#ff7ac0', 1 - q); } uiEmbers(g, T, 20);
    const box = document.getElementById('uiCards'); if (!box) return; const top = box.scrollTop, bh = box.clientHeight; S.cv.forEach(([c, q, id, dp], i) => { const p = c.parentNode; if (p.offsetTop + p.offsetHeight < top - 10 + box.offsetTop - box.offsetTop || p.offsetTop - box.offsetTop > top + bh + 10) return; q.setTransform(dp, 0, 0, dp, 0, 0); q.clearRect(0, 0, c.width, c.height); const w = c.width / dp, h = c.height / dp, s = h / 28.5; if (S.tab === 'trails') { q.save(); try { Hero.trailPreview(q, id, w / 2, h * .5, T + i * .7, Math.min(w / 72, h / 38)); } catch (e) {} q.restore(); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; } else uiFox(q, w / 2 + s, h * .92, s, T + i * .37, id === S.sel ? 'run' : 'idle', 1, id); });
  },
};

// ---------------------------------------------------------------- settings
function uiTally() { const d = Save.d, t = d.stats, n = STAGE_IDS.filter(id => (d.stages[id] || {}).c).length, m = STAGE_IDS.filter(id => Save.medal(id) === 3).length, h = Math.floor(t.time / 3600), c = (a, v, l) => `<div>${a}<b>${v}</b><span>${l}</span></div>`; return c(uiImg('flame'), n + '/32', 'stages') + c(uiImg('relic'), Save.relicCount() + '/96', 'relics') + c(uiImg('medal3'), m, 'gold medals') + c(uiImg('boss'), t.kills, 'foes bonked') + c(uiImg('coin'), d.earned, 'coins found') + c(uiImg('heart'), t.deaths, 'retries') + c(uiImg('over'), h ? h + ' h ' + Math.floor(t.time / 60 % 60) + ' m' : Math.floor(t.time / 60) + ' min', 'on the run'); }
const uiSet = { tab: 'controls', msg: '', ok: 0 };
uiO.settings = {
  html() { const T = [['controls', 'hand', 'Controls'], ['sound', 'sound', 'Sound'], ['picture', 'eye', 'Picture'], ['assist', 'heart', 'Assist'], ['save', 'save', 'Save code']]; return `<div class="ovl set fadein"><div class="side">${uiBtn('back', 'back', 'Back', 'ghost')}${T.map(([k, i, n]) => `<button class="btn f ${k === uiSet.tab ? 'on def' : ''}" data-tab="${k}" data-a="stab:${k}">${uiIcon(i)}<span>${n}</span></button>`).join('')}</div><div class="main panel"><div class="body scroll" id="uiSetB"></div></div></div>`; },
  enter() { this.body(); },
  body() {
    const o = uiOpts(), lb = (t, s) => `<div class="lb"><b>${t}</b>${s ? `<span>${s}</span>` : ''}</div>`, tog = (k, t, s) => `<div class="opt">${lb(t, s)}<button class="sw f ${o[k] ? 'on' : ''}" role="switch" aria-checked="${!!o[k]}" aria-label="${t}" data-a="tog:${k}"></button></div>`;
    const sl = (k, a, b, t, s, st = .05) => `<div class="opt">${lb(t, s)}<div class="sl"><input type="range" class="f" aria-label="${t}" data-o="${k}" min="${a}" max="${b}" step="${st}" value="${o[k]}" style="--p:${(o[k] - a) / (b - a) * 100}"><output>${Math.round(o[k] * 100)}%</output></div></div>`;
    const seg = (k, t, s, L) => `<div class="opt">${lb(t, s)}<div class="seg">${L.map(([v, n]) => `<button class="f ${String(o[k]) === String(v) ? 'on' : ''}" data-a="set:${k}:${v}">${n}</button>`).join('')}</div></div>`;
    const B = {
      controls: () => seg('stick', 'Left thumb', 'The stick appears wherever your thumb lands', [[0, 'D-pad'], [1, 'Stick']]) + sl('size', .8, 1.35, 'Button size') + sl('alpha', .15, 1, 'Button opacity') + tog('swap', 'Swap Jump and Dash', 'Puts Dash in the corner') + tog('sprint', 'Sprint lock', 'One tap on Dash keeps Cinder sprinting while you hold a direction') + tog('haptic', 'Vibration') + `<div class="opt">${lb('Button positions', 'See the real buttons and drag them where you like')}${uiBtn('open:layout', 'hand', 'Arrange')}</div><div class="opt">${lb('Keyboard and gamepad', 'Arrows or WASD to move. Z or Space jumps, X or Shift dashes, C uses your power, Esc pauses, M mutes. On a gamepad: A jumps, X or B dashes, Y is power.')}</div>`,
      sound: () => sl('music', 0, 1, 'Music') + sl('sfx', 0, 1, 'Sound effects') + tog('mute', 'Mute everything'),
      picture: () => seg('quality', 'Picture quality', 'Auto lowers the resolution only if your phone cannot keep up', [['auto', 'Auto'], ['ultra', 'Ultra'], ['high', 'High'], ['battery', 'Battery']]) + tog('shake', 'Screen shake', 'Off also softens the flashes') + tog('timer', 'Show the clock', 'Its colour is the medal still within reach') + tog('ghost', 'Race your best run', 'A pale Cinder replays your fastest time') + (uiCanFull() ? `<div class="opt">${lb('Fullscreen')}${uiBtn('full', 'full', uiFull() ? 'Leave' : 'Enter')}</div>` : ''),
      assist: () => `<div style="padding:.2em 0 .7em;color:#eadcf6;font-size:.94em">Embertail should be fun for every pair of thumbs. Assist mode gives Cinder five hearts, longer safety after a hit and softer falls, and lets you slow the world down. You still earn every relic, medal and ending.</div>` + tog('assist', 'Assist mode', 'Hearts change when you next enter a stage') + sl('speed', .7, 1, 'Game speed', 'Used while assist mode is on'),
      save: () => `<div style="font-size:.94em;color:#eadcf6;padding:.1em 0 .6em">${Save.ok ? 'Your journey saves itself on this device after every lantern, relic and stage. A save code moves it to another phone or browser.' : `This browser gives the game no storage here. ${Save.tab ? 'This tab remembers your journey only while it stays open: copy' : 'Copy'} your code before you leave and load it next time.`}</div><textarea id="uiCode" class="f" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Paste a save code here to load it" aria-label="Save code"></textarea><div class="msg ${uiSet.ok ? 'ok' : 'err'}" id="uiMsg" role="status" style="margin:.4em 0">${uiSet.msg}</div><div class="row" style="flex-wrap:wrap">${uiBtn('copy', 'save', 'Copy my code', 'pri')}${uiBtn('import', 'next', 'Load this code')}<div class="sp"></div>${uiBtn('wipe', 'x', 'Erase journey', 'dang')}</div><div class="tally">${uiTally()}</div>`,
    };
    document.getElementById('uiSetB').innerHTML = B[uiSet.tab](); uiSet.msg = '';
  },
  say(m, ok) { const e = document.getElementById('uiMsg'); if (e) { e.textContent = m; e.className = 'msg ' + (ok ? 'ok' : 'err'); } },
  act(n, a) {
    if (n === 'stab') { uiSet.tab = a[0]; for (const b of document.querySelectorAll('.set [data-tab]')) b.classList.toggle('on', b.dataset.tab === a[0]); uiSfx('ui_move'); this.body(); return 1; } const tx = document.getElementById('uiCode');
    if (n === 'copy') { const code = Save.code(), done = ok => this.say(ok ? 'Copied! Paste it somewhere safe, or into Embertail on another device.' : 'Select the code above and copy it by hand.', ok); tx.value = code; const old = () => { try { tx.focus(); tx.select(); tx.setSelectionRange(0, code.length); const r = document.execCommand('copy'); if (r) tx.blur(); done(r); } catch (e) { done(0); } }; try { navigator.clipboard.writeText(code).then(() => done(1), old); } catch (e) { old(); } uiSfx('ui_ok'); return 1; }
    if (n === 'import') {
      const v = tx.value.trim(); if (!v) { this.say('Paste a code into the box first.'); uiSfx('ui_no'); return 1; } let d; try { d = Save.parse(v); } catch (e) { this.say(/^(That|The)/.test(e.message) ? e.message : 'That code could not be read. Copy all of it and try again.'); uiSfx('ui_no'); return 1; }
      const now = Save.d, sum = q => { let c = 0, r = 0; for (const id in q.stages) { const s = q.stages[id]; c += s.c ? 1 : 0; r += (s.r & 1) + (s.r >> 1 & 1) + (s.r >> 2 & 1); } return `${c} of 32 stages, ${r} relics, ${q.coins} coins`; };
      UI.confirm('Load this journey?', `<b class="gold">In the code:</b> ${sum(d)}<br><span class="dim">Here now: ${sum(now)}</span><br>Loading it replaces the journey on this device.`, 'Load it', () => { d.opts.q = now.opts.q; Save.d = d; Save.write(); applyOpts(); uiM.fox = null; UIZ.stack.length = 0; if (Game.mode === 'play') { Game.W = null; Game.paused = false; Input.show(false); } uiSfx('unlock'); UI.go('map'); UI.toast('Welcome back, Cinder'); }, 'pri'); return 1;
    }
    if (n === 'wipe') { UI.confirm('Erase the whole journey?', 'All stages, relics, medals, coins and outfits on this device will be gone. Your settings stay.', 'Erase it', () => { uiReset(); UIZ.stack.length = 0; if (Game.mode === 'play') { Game.W = null; Game.paused = false; Input.show(false); } UI.go('title'); UI.toast('A new ember is lit'); }); return 1; }
  },
};

// ---------------------------------------------------------------- results
uiS.results = {
  music: 'win',
  html(r) {
    const w = wOf(r.id), k = 3 - r.medal, gift = uiBest(uiGifts()), deal = uiDeal(), wish = uiWish(), falls = r.deaths ? `<span class="dim" style="font-size:.8em">${r.deaths} retr${r.deaths > 1 ? 'ies' : 'y'}</span>` : '<span class="best">No falls!</span>', gap = r.medal < 3 ? r.ms / 1000 - r.par[2 - r.medal] : 0, rl = [0, 1, 2].filter(i => r.newRelics >> i & 1).length, best = r.first ? '<span class="best">First clear!</span>' : r.best ? '<span class="best">New best!</span>' : ''; void k;
    const row = (l, v, x = '') => `<div class="rw hid"><span>${l}</span>${v}<div class="sp"></div>${x}</div>`, un = r.unlocked.map(id => `${id === r.secret ? 'Secret path' : 'Path'} open: ${id} ${uiEsc(uiName(id))}`).join(' · ') || (gift ? 'A gift is waiting in the Shop: ' + uiEsc(gift.name) : ''), sx = uiHidden(r.id) ? (un ? ' · ' : '') + 'Another way out is hidden here' : '';
    return `<div class="scr res" data-a="skip"><div class="panel in" style="position:relative"><div class="dim h" style="font-size:.95em">${r.id} · ${WORLD_NAMES[w]}</div><div class="h" style="font-size:1.75em;color:#fff;margin:.1em 6.4em .35em 0">${uiEsc(r.name)}</div><img class="stamp" src="${uiArt('medal' + r.medal, 224)}" alt="${uiMedalN[r.medal]}" style="visibility:hidden">
      ${row('Time', `<span id="rT" class="${r.medal ? 'gold' : ''}">0:00.00</span>${best}`, `<span class="hintt">${!r.timed ? 'Medals are timed on the main path' : r.medal === 3 ? r.best ? uiOpts().ghost ? 'Next time, race your own ghost' : 'Nobody runs faster' : 'Your best is ' + uiTime(r.old.t) : `${gap < 10 ? gap.toFixed(1) + 's' : uiSec(gap)} from ${uiMedalN[r.medal + 1]}`}</span>`)}${row('Star Relics', uiPips(r.relics), rl ? `<span class="best">+${rl} new</span>` : r.relics === 7 ? '<span class="dim" style="font-size:.8em">All found!</span>' : `<span class="dim" style="font-size:.8em">${3 - (r.relics & 1) - (r.relics >> 1 & 1) - (r.relics >> 2 & 1)} still hidden</span>`)}
      ${row('Best combo', `<span id="rC">0</span>${r.fever ? `<span class="best fv">Fever${r.fever > 1 ? ' ×' + r.fever : ''}!</span>` : ''}`, r.old.k && r.combo > r.old.k ? '<span class="best">New record!</span>' : r.old.k ? `<span class="hintt">Record: ${r.old.k}</span>` : r.fever ? '' : '<span class="hintt">Chain hits in the air to catch Fever</span>')}${row('Score', `<span id="rS">0</span>${r.score > r.old.s && r.old.s ? '<span class="best">Hi-score!</span>' : ''}`, falls)}${row('Coins', `${uiImg('coin')}<span id="rM">0</span>${r.bonus ? `<span class="gold" style="font-size:.85em">+${r.bonus} bonus</span>` : ''}`, deal ? `<span class="best">${uiWare(deal)} is in reach!</span>` : wish ? `<span class="hintt">${wish.price - Save.d.coins} more for ${uiWare(wish)}</span>` : '')}
      <div class="row rw hid" style="border:0;margin-top:.55em;gap:.6em">${uiBtn('next', 'next', r.id === '8-4' ? 'The dawn' : 'Next', 'pri big def')}${uiBtn('play:' + r.id, 'replay', 'Replay')}${uiBtn('tomap', 'map', 'Map')}<div class="sp"></div>${gift || deal ? uiBtn('go:shop', 'shop', '', 'round ghost gift', 'aria-label="Shop"') : ''}</div>${un + sx ? `<div class="rw hid" style="border:0;min-height:0;font-size:.92em;color:#7df0ff;padding-top:.5em">${un + sx}</div>` : ''}</div></div>`;
  },
  enter(r, root) { uiM.fox = null; this.r = r; this.t = 0; this.n = 0; this.rn = 0; this.rows = [...root.querySelectorAll('.rw')]; this.st = root.querySelector('.stamp'); this.fin = 0; this.el = ['rT', 'rC', 'rS', 'rM'].map(i => document.getElementById(i)); },
  back() { this.act('tomap'); }, at() { return [V.cw * .17, V.ch * .7]; },
  act(n) {
    const r = this.r; if (n === 'skip') { if (!this.fin) this.t = 9; return; } if (n === 'tomap') { uiSfx('ui_ok'); const to = r.unlocked[r.unlocked.length - 1]; UI.go('map', to ? { from: r.id, to, comet: !!r.secret } : { to: r.id }); return; }
    if (n === 'next') { if (!this.fin) { this.t = 9; return; } uiSfx('ui_ok'); if (r.id === '8-4') { UI.go('ending'); return; } if (r.first || !r.next) { this.act('tomap'); return; } if (STAGES[r.next]) UI.play(r.next); else this.act('tomap'); }
  },
  frame(g, dt, T) {
    const r = this.r, t = this.t += dt, k = INPV.k, W = V.cw, H = V.ch, th = WORLD_THEME[wOf(r.id)] || 'vale'; try { Sky.menu(g, th, T, T * 26); } catch (e) {} uiCss(g); uiShade(g, .35, 't'); uiHill(g, th, 3); uiShade(g, .5);
    const n = this.rows.length; let vis = Math.min(n, Math.floor((t - .3) / .3) + 1); while (this.n < vis) { this.rows[this.n].classList.remove('hid'); if (this.n < n - 1) uiSfx('tick', { p: this.n / 6 }); this.n++; }
    const cnt = (i, v, f, at) => { const q = clamp((t - .3 - at * .3) / .55, 0, 1), e = this.el[i]; if (!e || e._q === q) return; e._q = q; e.textContent = f(v * uiEase(q)); }; cnt(0, r.ms, uiTime, 0); cnt(1, r.combo, v => String(Math.round(v)), 2); cnt(2, r.score, v => Math.round(v).toLocaleString('en'), 3); cnt(3, r.coins, v => String(Math.round(v)), 4);
    const rl = (r.relics & 1) + (r.relics >> 1 & 1) + (r.relics >> 2 & 1); while (this.rn < rl && t > .72 + this.rn * .14) uiSfx('star', { n: ++this.rn });
    if (!this.fin && t > 1.95) { this.fin = 1; if (r.medal) { this.st.style.visibility = ''; this.st.classList.add('go'); uiSfx('medal', { n: r.medal }); Input.buzz([0, 170, 35]); this.hit = t; } UI.focus(UI.first(), 1); }
    const fx = W * .165 + V.sa.l * .5, fy = H - 40 * k; glow(g, fx, fy - 56 * k, 190 * k, '#ff9a4a', .7); uiFox(g, fx, fy, Math.min(8 * k, (fx - V.sa.l) / 21), T, 'win'); if (this.hit) { const q = (t - this.hit - .2) / 1.1; if (q > 0 && q < 1) { const b = this.st.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; for (let i = 0; i < 22; i++) { const a = i * 2.4, R = (60 + i % 5 * 26) * k * (1 - Math.pow(1 - q, 3)) + 40 * k; glow(g, x + Math.cos(a) * R, y + Math.sin(a) * R + q * q * 40 * k, 13 * k * (1 - q), i % 3 ? '#ffd35c' : '#ffffff', 1 - q); } } } uiEmbers(g, T, 34);
  },
};

// ---------------------------------------------------------------- ending
const uiEndLines = ['The Hollow King lets go.', 'He had only ever been cold.', 'Light by light, eight lands remember their colours.', 'And the smallest ember, the one that kept running,', 'becomes the sun.'];
uiS.ending = {
  music: 'title',
  html() { return '<div class="scr end" data-a="skip"><div id="uiEnd"></div></div>'; }, enter() { this.t = 0; this.k = -1; }, back() { UI.go('map'); },
  act(n) { if (n === 'skip') { if (this.k >= uiEndLines.length) return; this.t = Math.max(this.t, (this.k + 1) * 3.3 + .9); } if (n === 'done') { uiSfx('ui_ok'); UI.go('map', { to: '8-4' }); } },
  frame(g, dt, T) {
    const t = this.t += dt, k = INPV.k, W = V.cw, H = V.ch, N = uiEndLines.length, dawn = uiEase((t - 3) / 13); try { Sky.menu(g, dawn > .5 ? 'vale' : 'void', T, T * 30); } catch (e) {} uiCss(g); const mid = 1 - Math.abs(dawn - .5) * 2; g.globalAlpha = clamp(mid * 2.2, 0, 1); g.fillStyle = '#ffdca0'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; uiShade(g, .35 + .45 * (1 - dawn)); uiHill(g, dawn > .5 ? 'vale' : 'void', T * .8);
    const sy = lerp(H * .95, H * .3, dawn), sr = (30 + dawn * 46) * k; glow(g, W * .5, sy, sr * 5, '#ffb050', .5 + dawn * .4); glow(g, W * .5, sy, sr * 1.7, '#fff3c0', 1); const fx = W * lerp(.12, .3, uiEase(t / 16)); glow(g, fx, H - 70 * k, 120 * k, '#ff9a4a', .6); uiFox(g, fx, H - 40 * k, 4.4 * k, T, 'run'); uiEmbers(g, T, 34, dawn > .5 ? '#fff0a0' : '#ff9a4a');
    const i = Math.floor((t - .9) / 3.3); if (i === this.k || i < 0) return; const e = document.getElementById('uiEnd'); if (!e) return; if (i < N) { this.k = i; e.innerHTML = `<div class="ln">${uiEndLines[i]}</div>`; return; } if (this.k >= N) return; this.k = N;
    const st = Save.d.stats, rel = Save.relicCount(); let gold = 0, tot = 0; for (const id of STAGE_IDS) { if (Save.medal(id) === 3) gold++; tot += (Save.d.stages[id] || {}).t || 0; }
    e.parentNode.style.alignItems = 'flex-start';        // the last picture keeps Cinder in full view under the card
    e.innerHTML = `<div class="panel in" style="padding:1.1em 1.8em 1.2em;min-width:30em"><div class="h h1" style="color:var(--gold)">Thank you for running</div><div class="row" style="justify-content:center;gap:1.5em;margin:.9em 0 .7em"><span class="stat">${uiImg('relic')}${rel}/96</span><span class="stat">${uiImg('medal3')}${gold}/32</span><span class="stat">${uiImg('flame')}×${st.combo || 0} combo</span><span class="stat">${uiIcon('clock')}${uiTime(tot).slice(0, -3)}</span></div><p style="margin:.2em 0 1em;color:#eadcf6;line-height:1.45">Embertail was drawn, composed and played entirely in code: no pictures, no recordings, only light.<br>${rel < 96 ? `${96 - rel} Star Relics are still waiting out there.` : 'You found every single Star Relic. The sky is whole.'}</p>${uiBtn('done', 'map', 'Back to the lands', 'pri big def')}</div>`; UI.focus(UI.first(), 1);
  },
};
