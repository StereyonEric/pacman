// ============================================================================
// ui/hud.js : the Ember typeface, shared icon art, and the in-game HUD (canvas).
// The HUD keeps to a slim top strip; all text and icons are cached sprites, so a
// frame costs a few dozen drawImage calls.
// ============================================================================
// ---------------------------------------------------------------- the "Ember" typeface
// A chunky rounded display face drawn as strokes and compiled to a real TrueType font at boot, so that every
// device shows the same lettering without shipping a font file. Lowercase letters are small caps.
// glyph = width|stroke|stroke…  stroke = [c = closed][corner radius]:x,y[,own radius] …   (cap height = 10)
const HUDF = {
  A: '6.6|.9:0,0 3.3,10.5,1.1 6.6,0|1.3,3.1 5.3,3.1', B: '5.7|0,0 0,10|2.3:0,10 5,10 5,5.3 0,5.3|2.5:0,5.3 5.7,5.3 5.7,0 0,0', C: '6|3:6,7.4 6,10 0,10 0,0 6,0 6,2.6', D: '6.2|c.4:0,0 0,10 6.2,10,4.4 6.2,0,4.4',
  E: '5|.7:5,10 0,10 0,0 5,0|0,5.1 4.2,5.1', F: '5|.7:5,10 0,10 0,0|0,4.8 4.1,4.8', G: '6.2|3:6.1,7.6 6.1,10 0,10 0,0 6.2,0 6.2,4.6,.4 3.6,4.6', H: '6|0,0 0,10|6,0 6,10|0,5 6,5', I: '0|0,0 0,10',
  J: '4.4|2.2:4.4,10 4.4,0 0,0 0,2.6', K: '5.7|0,0 0,10|5.4,10 .2,4.7|2,6.4 5.7,0', L: '4.7|.7:0,10 0,0 4.7,0', M: '7.8|.5:0,0 .4,10.3 3.9,3.6 7.4,10.3 7.8,0', N: '6|.4:0,0 0,10 6,0 6,10',
  O: '6.6|c3.3:0,0 6.6,0 6.6,10 0,10', P: '5.5|0,0 0,10|2.8:0,10 5.5,10 5.5,4.3 0,4.3', Q: '6.6|c3.3:0,0 6.6,0 6.6,10 0,10|4.2,2.4 6.9,-.9', R: '5.7|0,0 0,10|2.7:0,10 5.4,10 5.4,4.5 0,4.5|2.7,4.5 5.7,0',
  S: '5.5|2.4:5.3,7.9 5.3,10 .1,10 .1,5.2 5.5,5.2 5.5,0 0,0 0,2.1', T: '6|0,10 6,10|3,10 3,0', U: '6|3:0,10 0,0 6,0 6,10', V: '6.2|.9:0,10 3.1,-.4 6.2,10', W: '9|.6:0,10 2.1,0 4.5,7.4 6.9,0 9,10',
  X: '5.8|0,0 5.8,10|0,10 5.8,0', Y: '6|0,10 3,4.7 6,10|3,4.7 3,0', Z: '5.5|.6:0,10 5.5,10 0,0 5.5,0',
  0: '5.4|c2.7:0,0 5.4,0 5.4,10 0,10', 1: '5.4|.5:1,7.9 3.3,10 3.3,0', 2: '5.4|2.6:0,7.7 0,10 5.3,10 5.3,5.4 0,0,.4 5.4,0', 3: '5.4|2.3:0,8.2 0,10 5,10 5,5.3 2.2,5.3|2.5:2.2,5.3 5.4,5.3 5.4,0 0,0 0,1.9',
  4: '5.6|.5:4.1,0 4.1,10 0,2.9 5.7,2.9', 5: '5.4|.5:5,10 .5,10 .4,6|2.8:.4,6 5.4,6 5.4,0 0,0 0,1.8', 6: '5.4|2.6:5,8.3 5,10 0,10 0,0 5.4,0 5.4,5.8 0,5.8', 7: '5.4|.5:0,10 5.4,10 1.9,0',
  8: '5.4|c2.3:.3,5.3 5.1,5.3 5.1,10 .3,10|c2.5:0,0 5.4,0 5.4,5.3 0,5.3', 9: '5.4|2.6:.4,1.7 .4,0 5.4,0 5.4,10 0,10 0,4.2 5.4,4.2',
  '.': '0|0,0 0,0', ',': '.5|.5,.1 0,-1.7', ':': '0|0,1.6 0,1.6|0,6.4 0,6.4', ';': '.5|.5,.1 0,-1.7|.4,6.4 .4,6.4', '!': '0|0,10 0,3.6|0,0 0,0', '?': '4.8|2.4:0,8.2 0,10 4.8,10 4.8,5.3 2.3,5.3,1.4 2.3,3.4|2.3,0 2.3,0',
  "'": '0|0,10 0,8.2', '’': '.5|.5,10 0,8', '"': '2.4|0,10 0,8.2|2.4,10 2.4,8.2', '-': '3|0,4.6 3,4.6', '–': '4.6|0,4.6 4.6,4.6', '—': '8|0,4.6 8,4.6', '+': '4.8|0,4.6 4.8,4.6|2.4,2.2 2.4,7', '×': '4|0,2.6 4,6.6|0,6.6 4,2.6',
  '/': '4|0,-.6 4,10.6', '%': '8|1,0 7,10|c1.4:0,7.2 2.8,7.2 2.8,10 0,10|c1.4:5.2,0 8,0 8,2.8 5.2,2.8', '(': '2|2.2:2,11 0,8.6 0,1.4 2,-1', ')': '2|2.2:0,11 2,8.6 2,1.4 0,-1', '&': '6.4|1.8:6.4,4.4 4.6,0 0,0 0,4.6 4.4,6.8 4.4,10 .8,10 .8,6.8 6.2,0',
  '#': '6|1.6,0 2.4,10|4.4,0 5.2,10|0,3.2 6,3.2|.6,6.9 6.6,6.9', '=': '4.6|0,2.9 4.6,2.9|0,6.3 4.6,6.3', '<': '3.6|.3:3.6,8 0,4.7 3.6,1.4', '>': '3.6|.3:0,8 3.6,4.7 0,1.4', '*': '4|2,10 2,5.6|0,9 4,6.6|0,6.6 4,9', '…': '6.4|0,0 0,0|3.2,0 3.2,0|6.4,0 6.4,0', '•': '.6|0,4.6 .6,4.6', '_': '5|0,-1 5,-1',
  '→': '6|0,4.7 6,4.7|.3:3.2,7.7 6,4.7 3.2,1.7',
};
function hudFontBytes() {
  const c5 = Math.cos(.55), s5 = Math.sin(.55), RX = 82, RY = 70, N = 7;   // slanted elliptic pen = brushed contrast
  const pen_ = a => { const x = Math.cos(a) * RX, y = Math.sin(a) * RY; return [x * c5 - y * s5, x * s5 + y * c5]; };
  const flat = (pts, closed, R) => {               // polyline with rounded corners → short segments
    const n = pts.length, out = []; if (n < 3) return pts.map(p => [p[0], p[1]]);
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]; if (!closed && (i === 0 || i === n - 1)) { out.push([p[0], p[1]]); continue; }
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ea = !closed && i === 1 ? 1 : .5, eb = !closed && i === n - 2 ? 1 : .5;
      const r = Math.min(p[2] !== undefined ? p[2] : R, la * ea, lb * eb), A = [p[0] + (a[0] - p[0]) / la * r, p[1] + (a[1] - p[1]) / la * r], B = [p[0] + (b[0] - p[0]) / lb * r, p[1] + (b[1] - p[1]) / lb * r];
      const k = r > 1 ? 7 : 3, c = .56; for (let j = 0; j <= k; j++) { const t = j / k, u = 1 - t, C1 = [A[0] + (p[0] - A[0]) * c, A[1] + (p[1] - A[1]) * c], C2 = [B[0] + (p[0] - B[0]) * c, B[1] + (p[1] - B[1]) * c]; out.push([0, 1].map(d => u * u * u * A[d] + 3 * u * u * t * C1[d] + 3 * u * t * t * C2[d] + t * t * t * B[d])); }
    }
    if (closed) out.push(out[0]); return out;
  };
  const glyph = (def, k, pen) => {                 // → {adv, contours}
    const [w, ...st] = def.split('|'), side = 108 * (pen + .12), ox = side, cs = [];
    for (const s of st) {
      const m = s.match(/^(c?)([\d.]*):(.*)$/), pts = (m ? m[3] : s).split(' ').map(q => q.split(',').map(Number)), P = flat(pts, m && m[1], m ? +m[2] || 0 : 0).map(p => [p[0] * k + ox, p[1] * k + 72 * pen]);
      for (let i = 0; i < Math.max(1, P.length - 1); i++) {
        const a = P[i], b = P[i + 1] || a, dx = b[0] - a[0], dy = b[1] - a[1]; if (i && Math.abs(dx) + Math.abs(dy) < .5) continue;
        const nx = dy || .001, ny = -dx, a0 = Math.atan2((-nx * s5 + ny * c5) * RY, (nx * c5 + ny * s5) * RX), c = [];   // capsule: two half pens joined at their tangents
        for (let j = 0; j <= 2 * N + 1; j++) { const h = j > N, v = pen_(a0 + (h ? j - 1 : j) / N * Math.PI), e = h ? a : b; c.push([Math.round(e[0] + v[0] * pen), Math.round(e[1] + v[1] * pen)]); }
        cs.push(c.reverse());
      }
    }
    return { adv: Math.round(+w * k + side * 2), cs };
  };
  const list = [[0, { adv: 500, cs: [] }], [32, { adv: 300, cs: [] }], [160, { adv: 300, cs: [] }]];
  for (const ch in HUDF) { const u = ch.codePointAt(0); list.push([u, glyph(HUDF[ch], 56, 1)]); if (ch >= 'A' && ch <= 'Z') list.push([u + 32, glyph(HUDF[ch], 44, .9)]); }
  list.sort((a, b) => a[0] - b[0]);
  // ---- sfnt writer
  const u16 = (o, ...v) => { for (const x of v) o.push(x >> 8 & 255, x & 255); }, u32 = (o, ...v) => { for (const x of v) o.push(x >>> 24 & 255, x >>> 16 & 255, x >>> 8 & 255, x & 255); };
  const glyf = [], loca = [], hmtx = []; let mp = 0, mc = 0;
  for (const [, G] of list) {
    u32(loca, glyf.length); const xs = G.cs.flat().map(p => p[0]), ys = G.cs.flat().map(p => p[1]); G.x0 = xs.length ? Math.min(...xs) : 0; u16(hmtx, G.adv, G.x0 & 65535); if (!xs.length) continue;
    u16(glyf, G.cs.length, G.x0 & 65535, Math.min(...ys) & 65535, Math.max(...xs) & 65535, Math.max(...ys) & 65535); let e = -1; for (const c of G.cs) { e += c.length; u16(glyf, e); } u16(glyf, 0); mp = Math.max(mp, xs.length); mc = Math.max(mc, G.cs.length);
    for (let i = 0; i < xs.length; i++) glyf.push(1); let q = 0; for (const x of xs) { u16(glyf, (x - q) & 65535); q = x; } q = 0; for (const y of ys) { u16(glyf, (y - q) & 65535); q = y; } while (glyf.length & 3) glyf.push(0);
  }
  u32(loca, glyf.length); const ng = list.length, tb = {}, t = n => tb[n] = [];
  { const o = t('OS/2'); u16(o, 3, 520, 800, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0); for (let i = 0; i < 10; i++) o.push(0); u32(o, 3, 0, 0, 0); o.push(69, 77, 66, 82); u16(o, 64, 32, 0x2192, 830, 65366, 0, 900, 200); u32(o, 1, 0); u16(o, 545, 700, 0, 32, 1); }
  { const o = t('cmap'), S = []; for (let i = 1; i < ng; i++) { const u = list[i][0], l = S[S.length - 1]; if (l && u === l[1] + 1) l[1] = u; else S.push([u, u, i]); } S.push([65535, 65535, 0]); const n = S.length, p = Math.floor(Math.log2(n)); u16(o, 0, 1, 3, 1); u32(o, 12); u16(o, 4, 16 + n * 8, 0, n * 2, 2 << p, p, n * 2 - (2 << p)); S.forEach(s => u16(o, s[1])); u16(o, 0); S.forEach(s => u16(o, s[0])); S.forEach(s => u16(o, s[2] - s[0] & 65535)); S.forEach(() => u16(o, 0)); }
  tb.glyf = glyf;
  { const o = t('head'); u32(o, 65536, 65536, 0, 0x5F0F3CF5); u16(o, 3, 1000); u32(o, 0, 0, 0, 0); u16(o, 65336, 65236, 1200, 950, 0, 8, 2, 1, 0); }
  { const o = t('hhea'); u32(o, 65536); u16(o, 830, 65366, 0, 1200, 0, 0, 1200, 1, 0, 0, 0, 0, 0, 0, 0, ng); }
  tb.hmtx = hmtx; tb.loca = loca;
  { const o = t('maxp'); u32(o, 65536); u16(o, ng, mp, mc, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0); }
  { const o = t('name'), R = [[1, 'Ember'], [2, 'Regular'], [4, 'Ember'], [6, 'Ember']]; u16(o, 0, R.length, 6 + 12 * R.length); let f = 0; for (const [id, s] of R) { u16(o, 3, 1, 1033, id, s.length * 2, f); f += s.length * 2; } for (const [, s] of R) for (const c of s) u16(o, c.charCodeAt(0)); }
  { const o = t('post'); u32(o, 196608, 0); u16(o, 65436, 50); u32(o, 0, 0, 0, 0, 0); }
  const names = Object.keys(tb).sort((a, b) => a < b ? -1 : 1), n = names.length, P = Math.floor(Math.log2(n)), H = []; u32(H, 65536); u16(H, n, 16 << P, P, n * 16 - (16 << P)); let off = 12 + n * 16;
  const body = []; for (const k of names) { const d = tb[k], len = d.length; while (d.length & 3) d.push(0); let c = 0; for (let i = 0; i < d.length; i += 4) c = c + ((d[i] << 24 | d[i + 1] << 16 | d[i + 2] << 8 | d[i + 3]) >>> 0) >>> 0; for (const x of k) H.push(x.charCodeAt(0)); u32(H, c, off, len); off += d.length; body.push(d); }
  const out = new Uint8Array(off); out.set(H); let at = H.length; for (const d of body) { out.set(d, at); at += d.length; } return out;
}

const HUDFONT = `Ember, 'Trebuchet MS', 'Segoe UI', Roboto, 'Baloo 2', system-ui, sans-serif`;
let hudFontOk = 0;
function hudLoadFont() {
  try { const f = new FontFace('Ember', hudFontBytes().buffer); f.load().then(() => { document.fonts.add(f); hudFontOk = 1; HUDV.c.clear(); UI.fontReady && UI.fontReady(); }).catch(() => {}); } catch (e) { /* the system stack is fine */ }
}

// ---------------------------------------------------------------- sprite cache in HUD units (R = device px per unit)
const HUDV = { R: 1, k: 1, W: 997, H: 448, c: new Map() };
function hudScale() { const k = Math.max(.84, inpScale(V.cw, V.ch)), R = V.dpr * k; HUDV.k = k; HUDV.W = V.cw / k; HUDV.H = V.ch / k; if (Math.abs(R - HUDV.R) > 1e-4) { HUDV.R = R; HUDV.c.clear(); } }
function hudS(key, w, h, fn) { let S = HUDV.c.get(key); if (S) { S.u = V.t; return S; } if (HUDV.c.size > 320) for (const [k, q] of HUDV.c) if (q.u < V.t - 9) HUDV.c.delete(k); const R = HUDV.R, cv = mkCanvas(w * R, h * R), g = cv.getContext('2d'); g.scale(R, R); fn(g, w, h); S = { cv, w, h, u: V.t }; HUDV.c.set(key, S); return S; }
const hudLin = (g, x0, y0, x1, y1, ...st) => { const r = g.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => r.addColorStop(i / (st.length - 1), c)); return r; };
const HUDINK = '#1d0a22';
// text styles: [gradient stops, outline]
const HUDT = {
  w: [['#ffffff', '#ffe9cf'], HUDINK], gold: [['#fff6c2', '#ffc83d', '#ff9a2e'], '#3a1210'], ember: [['#fff1a8', '#ffab3d', '#ff5a3c'], '#3d0b1c'], pink: [['#ffe3f4', '#ff8ad0', '#ff4aa2'], '#3a0a34'], cyan: [['#f0ffff', '#8df4ff', '#3cc4ff'], '#0b1f42'],
  violet: [['#ffffff', '#dcb0ff', '#9a5cff'], '#230a48'], silver: [['#ffffff', '#d6e2f2', '#98aeca'], '#1c2436'], bronze: [['#ffe4c9', '#f0a56a', '#b8643a'], '#33140c'], dim: [['#cdbbe6', '#b39fd2'], HUDINK], red: [['#ffd6cc', '#ff7a66', '#ff3b4a'], '#36060f'], green: [['#f2ffd9', '#a6f27a', '#4fcf6a'], '#0d2f22'],
};
let hudMg = null; const hudWid = (s, z) => { if (!hudMg) hudMg = mkCanvas(1, 1).getContext('2d'); hudMg.font = `900 ${z}px ${HUDFONT}`; return hudMg.measureText(s).width; };
function hudTxt(s, z, st, lay = 0) {             // lay 1 = outline only, 2 = fill only (digits are composed in two passes so outlines never bite into a neighbour)
  const k = 't' + lay + st + z + '|' + s, S = HUDV.c.get(k); if (S) { S.u = V.t; return S; } return hudS(k, hudWid(s, z) + z * .5, z * 1.45, (g, w, h) => { const [f, o] = HUDT[st]; g.font = `900 ${z}px ${HUDFONT}`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const x = z * .25, y = h * .74; if (lay < 2) { g.lineWidth = z * .3; g.strokeStyle = o; g.strokeText(s, x, y); g.strokeText(s, x, y + z * .06); } if (lay !== 1) { g.fillStyle = hudLin(g, 0, y - z * .72, 0, y, ...f); g.fillText(s, x, y); } });
}
// draw text; al 0 left, .5 centre, 1 right; y = vertical centre
function hudText(g, s, x, y, z, st = 'w', al = 0, sc = 1) { const S = hudTxt(s, z, st), w = S.w * sc, h = S.h * sc; g.drawImage(S.cv, x - w * al + (al === 0 ? -z * .25 : al === 1 ? z * .25 : 0), y - h * .5, w, h); return w - z * .5; }
// changing numbers: one cached sprite per character, fixed digit advance
function hudNum(g, s, x, y, z, st = 'w', al = 0) { const dw = Math.round(hudWid2('0', z) * 100) / 100; let w = 0; for (const c of s) w += c >= '0' && c <= '9' ? dw : hudWid2(c, z); for (let lay = 1; lay < 3; lay++) { let q = x - w * al; for (const c of s) { const S = hudTxt(c, z, st, lay), a = c >= '0' && c <= '9' ? dw : hudWid2(c, z); g.drawImage(S.cv, q + a / 2 - S.w / 2, y - S.h / 2, S.w, S.h); q += a; } } return w; }
const hudWc = {}, hudWid2 = (c, z) => hudWc[c + z + hudFontOk] || (hudWc[c + z + hudFontOk] = hudWid(c, z));
const uiTime = ms => { const c = Math.floor(ms / 10), m = Math.floor(c / 6000), s = Math.floor(c / 100) % 60; return m + ':' + String(s).padStart(2, '0') + '.' + String(c % 100).padStart(2, '0'); };

// ---------------------------------------------------------------- icon art on a 32×32 box (shared by HUD, map, menus)
const hudStarP = (g, x, y, r, r2, n = 5, a0 = -Math.PI / 2) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = a0 + i * Math.PI / n, q = i & 1 ? r2 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
const hudFlameP = (g, x, y, r) => { g.beginPath(); g.moveTo(x + r * .1, y - r * 1.25); g.bezierCurveTo(x + r * .1, y - r * .55, x + r, y - r * .35, x + r * .92, y + r * .25); g.bezierCurveTo(x + r * .85, y + r * .85, x + r * .4, y + r, x, y + r); g.bezierCurveTo(x - r * .5, y + r, x - r * .95, y + r * .7, x - r * .92, y + r * .15); g.bezierCurveTo(x - r * .9, y - r * .2, x - r * .62, y - r * .3, x - r * .55, y - r * .62); g.bezierCurveTo(x - r * .25, y - r * .45, x + r * .02, y - r * .75, x + r * .1, y - r * 1.25); g.closePath(); };
const hudHeartP = g => { g.beginPath(); g.moveTo(16, 28); g.bezierCurveTo(7, 21.5, 3, 17, 3, 11.8); g.bezierCurveTo(3, 7.6, 6, 5, 9.6, 5); g.bezierCurveTo(12.4, 5, 14.8, 6.4, 16, 8.8); g.bezierCurveTo(17.2, 6.8, 20, 5.6, 20.6, 1.6); g.bezierCurveTo(24.2, 3.4, 29, 6.6, 29, 12.2); g.bezierCurveTo(29, 17.4, 24.8, 21.8, 16, 28); g.closePath(); };
const HUDA = {
  heart(g) { hudHeartP(g); g.lineWidth = 4; g.strokeStyle = '#2c0818'; g.lineJoin = 'round'; g.stroke(); g.fillStyle = hudLin(g, 0, 3, 0, 28, '#ffd35c', '#ff7a3c', '#f2304e'); g.fill(); g.save(); g.clip(); g.translate(16, 20); hudFlameP(g, 0, 0, 6.5); g.fillStyle = 'rgba(255,240,150,.85)'; g.fill(); g.restore(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(9.2, 10, 2.8, 1.8, -.6, 0, TAU); g.fill(); },
  heart0(g) { hudHeartP(g); g.lineWidth = 3.4; g.strokeStyle = 'rgba(20,6,26,.8)'; g.lineJoin = 'round'; g.stroke(); g.fillStyle = 'rgba(58,32,72,.72)'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(190,150,215,.55)'; g.stroke(); },
  coin(g) { g.beginPath(); g.arc(16, 16, 12.4, 0, TAU); g.fillStyle = '#3a1608'; g.fill(); g.beginPath(); g.arc(16, 16, 10.8, 0, TAU); g.fillStyle = hudLin(g, 0, 5, 0, 27, '#fff3a6', '#ffc42e', '#e8871a'); g.fill(); g.beginPath(); g.arc(16, 16.4, 8, 0, TAU); g.fillStyle = '#f2a21e'; g.fill(); hudFlameP(g, 16, 17.4, 5); g.fillStyle = '#fff0a0'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath(); g.arc(16, 16, 9.4, 3.5, 4.5); g.stroke(); },
  relic(g) { hudStarP(g, 16, 17, 13.2, 6.7); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#38103c'; g.stroke(); g.lineWidth = 2.4; g.strokeStyle = '#ffd45a'; g.fillStyle = hudLin(g, 0, 4, 0, 28, '#ffffff', '#ffe98a', '#ff9ac2'); g.fill(); g.stroke(); hudStarP(g, 16, 17, 6.6, 3.4); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill(); },
  relic0(g) { hudStarP(g, 16, 17, 13, 6.7); g.lineJoin = 'round'; g.lineWidth = 4.4; g.strokeStyle = 'rgba(20,6,26,.8)'; g.stroke(); g.fillStyle = 'rgba(58,32,72,.72)'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = 'rgba(200,165,225,.6)'; g.stroke(); },
  relic1(g) { HUDA.relic0(g); hudStarP(g, 16, 17, 10.4, 5.2); g.fillStyle = 'rgba(255,214,110,.62)'; g.fill(); },               // found on an earlier run
  medal(g, a = '#fff3a6', b = '#ffc42e', c = '#d97a14', d = '#7a3608', n = 0) {
    g.lineJoin = 'round'; g.fillStyle = '#7a2ad0'; g.strokeStyle = HUDINK; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(16 + s * 2, 4); g.lineTo(16 + s * 9, 1); g.lineTo(16 + s * 11, 9); g.lineTo(16 + s * 5, 14); g.closePath(); g.fillStyle = s < 0 ? '#ff5a6e' : '#d92f5c'; g.stroke(); g.fill(); }
    g.beginPath(); for (let i = 0; i < 16; i++) { const an = i / 16 * TAU, r = i & 1 ? 11.2 : 12.4; g.lineTo(16 + Math.cos(an) * r, 18.4 + Math.sin(an) * r); } g.closePath(); g.lineWidth = 2.6; g.strokeStyle = HUDINK; g.stroke(); g.fillStyle = hudLin(g, 0, 6, 0, 30, a, b, c); g.fill(); g.beginPath(); g.arc(16, 18.4, 8.4, 0, TAU); g.fillStyle = c; g.fill(); g.beginPath(); g.arc(16, 18.9, 7.7, 0, TAU); g.fillStyle = b; g.fill();
    hudFlameP(g, 16, 20, 5); g.fillStyle = a; g.fill(); g.strokeStyle = d; g.lineWidth = 1; g.stroke(); void n; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath(); g.arc(16, 18.4, 10, 3.6, 4.6); g.stroke();
  },
  medal3(g) { HUDA.medal(g); }, medal2(g) { HUDA.medal(g, '#ffffff', '#cbd8ea', '#8398b8', '#3f5272'); }, medal1(g) { HUDA.medal(g, '#ffdcb8', '#e08c4e', '#a3522a', '#5a2410'); },
  medal0(g) { g.beginPath(); g.arc(16, 18, 11, 0, TAU); g.fillStyle = 'rgba(50,28,66,.7)'; g.fill(); g.setLineDash([3.4, 3.2]); g.lineWidth = 1.6; g.strokeStyle = 'rgba(200,165,225,.6)'; g.stroke(); },
  plasma(g) { const r = g.createRadialGradient(15, 14, 1, 16, 16, 11); r.addColorStop(0, '#ffffff'); r.addColorStop(.35, '#ffb0f4'); r.addColorStop(.75, '#f23cd0'); r.addColorStop(1, '#8a1cc8'); g.fillStyle = r; g.beginPath(); g.arc(16, 16, 9.5, 0, TAU); g.fill(); g.lineWidth = 2.2; g.strokeStyle = '#ffd0fb'; g.lineCap = 'round'; g.beginPath(); g.ellipse(16, 16, 14, 5, -.6, .5, 4.1); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(27, 9.2, 1.9, 0, TAU); g.fill(); },
  frost(g) { g.save(); g.translate(16, 16); g.lineCap = 'round'; for (const [w, c] of [[5, '#1a5fb0'], [2.6, '#d8fbff']]) { g.lineWidth = w; g.strokeStyle = c; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -11.5); g.moveTo(-3.4, -10.4); g.lineTo(0, -7); g.lineTo(3.4, -10.4); g.stroke(); g.restore(); } } g.restore(); },
  cloak(g) { g.beginPath(); g.moveTo(4, 24); g.bezierCurveTo(4, 12, 12, 4, 28, 4); g.bezierCurveTo(26, 8, 27, 9, 25, 12); g.bezierCurveTo(24, 13, 23, 13, 21, 13.4); g.bezierCurveTo(22, 15, 20, 18.6, 15.4, 18.6); g.bezierCurveTo(16, 21, 10, 24.4, 4, 28); g.closePath(); g.fillStyle = hudLin(g, 4, 28, 28, 4, '#1f9c6a', '#6df08c', '#eaffc4'); g.fill(); g.lineJoin = 'round'; g.lineWidth = 1.6; g.strokeStyle = '#0d4a3a'; g.stroke(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(6, 23); g.quadraticCurveTo(12, 12, 23, 7.6); g.stroke(); },
  volt(g) { g.beginPath(); g.moveTo(18.6, 2.4); g.lineTo(6.6, 18); g.lineTo(14, 18); g.lineTo(11.6, 29.6); g.lineTo(25.4, 13); g.lineTo(17.4, 13); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3.4; g.strokeStyle = '#5a3a06'; g.stroke(); g.fillStyle = hudLin(g, 0, 2, 0, 30, '#ffffff', '#fff06a', '#ffb52e'); g.fill(); g.lineWidth = 1.5; g.lineCap = 'round'; g.strokeStyle = '#ffe95c'; for (const p of [[4, 8, 7, 10], [28, 22, 25, 20.6], [4.6, 25, 7.4, 23.4]]) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); } },
  terra(g) { g.beginPath(); for (const [x, y] of [[9, 6], [19, 3.6], [27.4, 10], [28, 20.4], [20, 27.8], [9.4, 26.8], [3.6, 17.4]]) g.lineTo(x, y); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3.4; g.strokeStyle = '#3a1a0c'; g.stroke(); g.fillStyle = hudLin(g, 6, 3, 24, 29, '#ffdcae', '#d48a4e', '#7e4426'); g.fill(); g.lineWidth = 1.7; g.lineCap = 'round'; g.strokeStyle = 'rgba(70,28,12,.75)'; g.beginPath(); g.moveTo(9, 14); g.lineTo(16, 17.4); g.lineTo(23.4, 13.6); g.moveTo(16, 17.4); g.lineTo(14.6, 24); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(9.6, 9.4); g.lineTo(17.6, 6.8); g.stroke(); },
  tide(g) { const r = g.createRadialGradient(12, 11, 1, 16, 16, 13); r.addColorStop(0, '#ffffff'); r.addColorStop(.28, '#b6fbff'); r.addColorStop(.7, '#38b8e6'); r.addColorStop(1, '#1560b4'); g.beginPath(); g.arc(15.4, 17, 11.6, 0, TAU); g.lineWidth = 3; g.strokeStyle = '#0a2a4e'; g.stroke(); g.fillStyle = r; g.fill(); g.lineCap = 'round'; g.lineWidth = 2.2; g.strokeStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(15.4, 17, 8, 3.5, 4.6); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(8, 20.6); g.quadraticCurveTo(12, 17.6, 15.6, 20.4); g.quadraticCurveTo(19.4, 23, 23, 20); g.stroke(); g.beginPath(); g.arc(27.4, 5.2, 2.6, 0, TAU); g.fillStyle = '#a8f2ff'; g.fill(); },
  echo(g) { for (const [x, c, d] of [[-7, 'rgba(160,120,255,.5)', 0], [-3.4, 'rgba(190,160,255,.75)', 0], [2.4, '#f4ecff', 1]]) { hudFlameP(g, 16 + x, 18, 9.6); if (d) { g.lineWidth = 3; g.strokeStyle = '#2a1258'; g.stroke(); } g.fillStyle = d ? hudLin(g, 0, 5, 0, 28, '#ffffff', '#d8c2ff', '#8a5cff') : c; g.fill(); } g.fillStyle = '#5a2fc0'; for (const x of [15.8, 21]) { g.beginPath(); g.ellipse(x, 18.6, 1.3, 2.1, 0, 0, TAU); g.fill(); } },
  key(g) { const k = q => { g.beginPath(); g.arc(11, 10.6, 5.6, 0, TAU); g.lineWidth = 3.6 + q; g.stroke(); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 3.4 + q; g.beginPath(); g.moveTo(15, 14.6); g.lineTo(26, 25.8); g.moveTo(21.2, 21); g.lineTo(24.6, 17.6); g.moveTo(25, 24.8); g.lineTo(28, 21.8); g.stroke(); }; g.strokeStyle = '#3a1608'; k(3.6); g.strokeStyle = hudLin(g, 4, 4, 28, 28, '#fff6b8', '#ffc42e', '#f08a1e'); k(0); hudFlameP(g, 11, 11.4, 2.7); g.fillStyle = '#ff6a3a'; g.fill(); },
  lit(g) { g.lineJoin = 'round'; g.beginPath(); g.moveTo(7, 20); g.lineTo(25, 20); g.lineTo(20.6, 28.6); g.lineTo(11.4, 28.6); g.closePath(); g.lineWidth = 3; g.strokeStyle = HUDINK; g.stroke(); g.fillStyle = '#b0744a'; g.fill(); hudFlameP(g, 16, 13.4, 7.6); g.fillStyle = hudLin(g, 0, 3, 0, 22, '#ffe37a', '#ff8a3c', '#f2304e'); g.fill(); hudFlameP(g, 16, 16.4, 4); g.fillStyle = '#fff2a8'; g.fill(); },
  lit0(g) { g.lineJoin = 'round'; g.beginPath(); g.moveTo(7, 20); g.lineTo(25, 20); g.lineTo(20.6, 28.6); g.lineTo(11.4, 28.6); g.closePath(); g.lineWidth = 3; g.strokeStyle = HUDINK; g.stroke(); g.fillStyle = '#75597e'; g.fill(); hudFlameP(g, 16, 13.4, 7); g.setLineDash([2.6, 2.6]); g.lineWidth = 1.6; g.strokeStyle = 'rgba(225,200,240,.75)'; g.stroke(); },
  over(g) { hudStarP(g, 16, 16, 14, 7, 8); g.fillStyle = hudLin(g, 0, 2, 0, 30, '#fff', '#ffe66a', '#ff8a3c'); g.fill(); g.beginPath(); g.arc(16, 16, 5.4, 0, TAU); g.fillStyle = '#fff'; g.fill(); },
  boss(g, c = '#ff4a5e') { g.lineJoin = 'round'; g.beginPath(); g.moveTo(8, 13); g.bezierCurveTo(3, 11, 2, 6, 4, 2); g.bezierCurveTo(6, 6, 10, 7, 13, 8); g.lineTo(19, 8); g.bezierCurveTo(22, 7, 26, 6, 28, 2); g.bezierCurveTo(30, 6, 29, 11, 24, 13); g.bezierCurveTo(26, 20, 22, 25, 16, 30); g.bezierCurveTo(10, 25, 6, 20, 8, 13); g.closePath(); g.fillStyle = '#1c0a24'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = c; g.stroke(); g.fillStyle = c; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(16 + s * 1.6, 17.4); g.lineTo(16 + s * 6.4, 13.4); g.lineTo(16 + s * 5.4, 18.6); g.closePath(); g.fill(); } },
  flame(g) { hudFlameP(g, 16, 18, 10.5); g.fillStyle = hudLin(g, 0, 4, 0, 29, '#ffe37a', '#ff8a3c', '#f2304e'); g.fill(); hudFlameP(g, 16, 22, 5.6); g.fillStyle = '#fff2a8'; g.fill(); },
};
const hudIcon = (g, n, x, y, z, sc = 1) => { const S = hudS('i' + n + z, z, z, (q, w) => { q.scale(w / 32, w / 32); (HUDA[n] || HUDA.flame)(q); }), w = z * sc; g.drawImage(S.cv, x - w / 2, y - w / 2, w, w); };
// the same art as an <img> for menus
const hudUrls = {}; const uiArt = (n, z = 96) => hudUrls[n] || (hudUrls[n] = (() => { const c = mkCanvas(z, z), g = c.getContext('2d'); g.scale(z / 32, z / 32); HUDA[n](g); return c.toDataURL(); })());
// one control of the device in hand, drawn as the thing you press: a keycap, a round pad button, an arrow of the D-pad. h high; returns its width, g = null only measures
function hudCtl(g, a, h) {
  const kd = Input.kind, tri = (x, y, r, d, c) => { g.save(); g.translate(x, y); g.rotate([Math.PI, 0, -Math.PI / 2, Math.PI / 2][d]); g.beginPath(); g.moveTo(-r * .62, -r * .86); g.lineTo(r * .92, 0); g.lineTo(-r * .62, r * .86); g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * .4; g.strokeStyle = g.fillStyle = c; g.stroke(); g.fill(); g.restore(); }, box = (x, y, w, q, r, c) => { g.beginPath(); g.roundRect(x, y, w, q, r); g.fillStyle = c; g.fill(); }, d = 'LRUD'.indexOf(a), say = (t, x, y, z, c) => { g.font = `900 ${z}px ${HUDFONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = c; g.fillText(t, x, y); g.textAlign = 'left'; };
  if (kd === 'key') {
    const c = Input.keyFor(a), ar = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(c), t = ar < 0 ? Input.keyName(c) : '', w = Math.max(h * 1.06, t.length > 1 ? hudWid(t, 100) * h * .0058 + h * .6 : 0); if (!g) return w;
    box(0, 0, w, h, h * .26, '#1d0a22'); box(h * .07, h * .07, w - h * .14, h * .86, h * .2, '#a87684'); box(h * .07, h * .07, w - h * .14, h * .7, h * .2, hudLin(g, 0, 0, 0, h * .77, '#fffdf6', '#f0dcc6')); if (ar >= 0) tri(w / 2, h * .42, h * .23, ar, '#3a1426'); else say(t, w / 2, h * .64, h * .58, '#3a1426'); return w;
  }
  if (!g) return h; const R = h / 2;
  if (d >= 0 && kd === 'pad') { const n = h * .36, m = (h - n) / 2; for (const c of ['#1d0a22', '#8a78a8']) { const o = c[1] === '1' ? 0 : h * .07; box(m + o, o, n - o * 2, h - o * 2, h * .1, c); box(o, m + o, h - o * 2, n - o * 2, h * .1, c); } tri(R + [-1, 1, 0, 0][d] * h * .32, R + [0, 0, -1, 1][d] * h * .32, h * .15, d, '#fff4a8'); return h; }
  if (d >= 0) { box(0, 0, h, h, h * .3, '#fff0dc'); box(h * .08, h * .08, h * .84, h * .84, h * .24, '#3a2050'); tri(R, R, h * .24, d, '#fff6e8'); return h; }
  g.beginPath(); g.arc(R, R, R, 0, TAU); g.fillStyle = '#1d0a22'; g.fill(); const c = { J: '#ffb04a', A: '#7fe4ff', F: '#ff9af0' }[a]; g.beginPath(); g.arc(R, R, R * .86, 0, TAU); g.fillStyle = c; g.fill(); g.beginPath(); g.arc(R, R, R * .68, 0, TAU); g.fillStyle = '#2c1746'; g.fill();
  if (inpPS()) for (const [k, x, y] of [['J', 0, 1], ['A', -1, 0], ['F', 0, -1], ['', 1, 0]]) { g.beginPath(); g.arc(R + x * R * .36, R + y * R * .36, R * (k === a ? .22 : .13), 0, TAU); g.fillStyle = k === a ? '#ffffff' : 'rgba(210,190,235,.55)'; g.fill(); } else say(inpPad(a), R, h * .7, h * .56, '#ffffff'); return h;
}
const uiImg = (n, cls = '') => `<img class="art ${cls}" src="${uiArt(n)}" alt="" draggable="false">`;

// ---------------------------------------------------------------- the HUD
const HUDZ = { hp: 3, hpT: 0, heal: 0, coins: 0, coinT: 9, rel: 0, relT: [9, 9, 9], n: 0, nT: 9, m: 1, mShow: 0, bank: 0, bankT: 9, intro: 0, iris: 0, bossI: 9, bossHp: 1, bossLag: 1, bossT: 9, tier: 3, tierT: 9, toast: null, toastT: 9, q: [], had: 0, pow: '', powT: 9, fev: 0, ix: 0, iy: 0, keyT: 9, letT: 9, li: 0, brg: null, brT: 9, brd: 0, bra: 0, actO: 0, area: 'main', room: '', roomT: 9, rooms: {}, act: '', actT: 9, ax: 0, ay: 0, edge: 0 };
const HUDUSE = { plasma: 'KEY to throw fire', frost: 'KEY to freeze foes, then step on them', cloak: 'hold Jump to glide, KEY to soar', volt: 'KEY and lightning leaps from foe to foe', terra: 'KEY to roll through foes and over spikes', tide: 'KEY to blow a bubble. Trap a foe, or bounce on it', echo: 'KEY to leave an echo, once more to snap back' };      // KEY = the button in hand
const HUDPOW = { plasma: 'Plasma Ember', frost: 'Frost Ember', cloak: 'Gale Cloak', over: 'Overdrive', berry: 'Emberberry', volt: 'Volt Ember', terra: 'Boulder Ember', tide: 'Tide Ember', echo: 'Echo Ember' };
const HUDCD = { terra: 1.25, tide: .4, volt: .34, echo: .5 };           // seconds until a power is ready again (only the slow ones are worth a dial)
const hudBack = t => { const s = 1.9; t = clamp(t, 0, 1) - 1; return t * t * ((s + 1) * t + s) + 1; };
const HUD = {
  *warm() { for (const [st, z] of [['w', 17], ['ember', 12], ...(Save.d.opts.timer ? [['gold', 17], ['silver', 17], ['bronze', 17], ['dim', 17]] : [])]) for (const c of '0123456789.:') { hudTxt(c, z, st, 1); hudTxt(c, z, st, 2); yield; } glowSpr('#ff5470'); glowSpr('#ffb04a'); for (const c of 'EMBER') { hudTxt(c, 16, 'ember', 1); hudTxt(c, 14, 'dim', 1); yield; } },
  reset(W) { const Z = HUDZ; hudScale(); Z.hp = W.maxHp; Z.hpT = Z.heal = Z.coinT = Z.nT = Z.bankT = Z.bossI = Z.bossT = Z.tierT = Z.toastT = Z.powT = 9; Z.coins = 0; Z.rel = 0; Z.relT = [9, 9, 9]; Z.n = 0; Z.mShow = 0; Z.intro = 0; Z.iris = 0; Z.bossHp = Z.bossLag = 1; Z.tier = 3; Z.toast = null; Z.q.length = 0; Z.had = Save.st(W.id).r; Z.pow = ''; Z.fev = 0; Z.goal = HUD.goal(W.id); Z.keyT = Z.letT = Z.brT = Z.roomT = Z.actT = 9; Z.brg = null; Z.room = Z.act = ''; Z.actO = 0; Z.rooms = {}; Z.area = areaAt(W, W.P.x).name; },
  goal(id) { const s = Save.st(id), p = PAR[id], m = Save.medal(id); return s.c && s.t && p ? `Best ${uiTime(s.t)}${m < 3 ? ` • ${uiMedalN[m + 1]} ${uiSec(p[2 - m])}` : ''}` : ''; },
  say(s, ic, st, sec = 1.9) { const Z = HUDZ, m = [s, ic, st, sec]; if (Z.toast && Z.toastT < Z.toast[3] - .6 && Z.q.length < 3) { Z.q.push(m); return; } Z.toast = m; Z.toastT = 0; },
  event(e, W) {
    const Z = HUDZ;
    switch (e.t) {
      case 'hurt': case 'bubble': case 'die': Z.hpT = 0; break;
      case 'combo': Z.nT = 0; break;
      case 'comboEnd': Z.bank = e.coins; Z.bankT = 0; break;
      case 'coin': Z.coinT = 0; break;
      case 'check': Z.coinT = 0; this.say('Lantern lit', 'flame', 'gold'); break;
      case 'secret': this.say('Secret found!', 'relic1', 'gold'); break;
      case 'relic': { Z.relT[e.i] = 0; let n = 0; for (let i = 0; i < 3; i++) if ((W.relics | Z.had) & 1 << i) n++; this.say(e.again ? 'Relic revisited' : `Star Relic ${n} of 3`, 'relic', 'gold'); break; }
      case 'power': { Z.powT = 0; if (e.k === 'berry') { Z.heal = 0; break; } const s = Save.d.seen, key = Input.how('F'); if (e.k !== 'over' && !s[e.k]) { s[e.k] = 1; this.say(`${HUDPOW[e.k]}: ${(HUDUSE[e.k] || 'KEY').replace('KEY', key).replace('Jump', Input.btn('J'))}`, e.k, 'w', 3.8); } else if (HUDPOW[e.k]) this.say(HUDPOW[e.k], e.k, 'w'); break; }
      case 'bossStart': Z.bossI = 0; Z.bossHp = Z.bossLag = 1; break;
      case 'bossHit': Z.bossT = 0; break;
      case 'key': { Z.keyT = 0; const s = Save.d.seen; if (!s.key) { s.key = 1; this.say('A key! It opens any lock you touch', 'key', 'gold', 3); } break; }
      case 'unlock': Z.keyT = 0; break;
      case 'letter': Z.letT = 0; Z.li = e.i; if (e.all) this.say('EMBER! All five letters', 'flame', 'ember', 2.6); break;
      case 'light': case 'snuff': { const b = W.ents.find(o => o.t === 'brazier' && Math.abs(o.x + 8 - e.x) < 3 && Math.abs(o.y + 5 - e.y) < 4); if (b && !(W.br && W.br[b.g] && e.t === 'snuff')) { Z.brg = b.g; Z.brT = 0; Z.brd = b.dur || 0; Z.bra = Math.min(W.L.br[b.g] > 20 ? W.ents.filter(o => o.t === 'brazier' && o.g === b.g && !o.dead).length : W.L.br[b.g], 20); } break; }
      case 'barsOpen': this.say('The bars sink away', 'lit', 'gold'); break;
      case 'respawn': Z.brg = null; Z.iris = 0; Z.nT = Z.bankT = 9; Z.mShow = 0; break;
      case 'warped': Z.iris = .12; break;
      case 'fever': if (e.on) this.say('Blazing! Everything counts double', 'flame', 'ember'); break;
    }
  },
  draw(g, W, dt) {
    const Z = HUDZ, P = W.P, O = Save.d.opts; hudScale(); const R = HUDV.R, w = HUDV.W, k = HUDV.k, L = V.sa.l / k + 18, Rr = w - V.sa.r / k - 14, T0 = V.sa.t / k + 8, paused = Game.paused, d = paused ? 0 : dt;
    UI.tick(dt); g.setTransform(R, 0, 0, R, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true;
    for (const f of ['hpT', 'heal', 'coinT', 'nT', 'bankT', 'bossI', 'bossT', 'tierT', 'toastT', 'powT', 'intro', 'keyT', 'letT', 'brT', 'roomT', 'actT']) Z[f] += d; for (let i = 0; i < 3; i++) Z.relT[i] += d;
    this.irisDraw(g, W, d); g.setTransform(R, 0, 0, R, 0, 0);
    if (Z.won !== (W.state === 'win')) { Z.won = W.state === 'win'; const q = document.getElementById('pad'); if (q) q.classList.toggle('won', Z.won); }   // the buttons leave the stage to the celebration
    const win = W.state === 'win', fade = win ? clamp(1 - W.stT * 2.5, 0, 1) : clamp(Z.intro * 3 - .2, 0, 1); if (fade <= 0) { this.banner(g, W); return; } g.globalAlpha = fade;
    // --- hearts
    let x = L + 11, y = T0 + 14; const hp = Math.max(0, P.hp), low = hp === 1 && W.maxHp > 1;
    const hs = W.maxHp > 5 ? 20 : 24, hz = W.maxHp > 5 ? 22 : 25, hw = W.maxHp * hs;                // six hearts sit closer together
    for (let i = 0; i < W.maxHp; i++) {
      const full = i < hp, just = i === hp && Z.hpT < .6; let s = 1, oy = 0; if (full && low) s = 1 + Math.max(0, Math.sin(V.t * 7)) * .16; else if (full) oy = Math.sin(V.t * 2.4 - i * .7) * .5; if (full && i === hp - 1 && Z.heal < .4) s = .6 + .4 * hudBack(Z.heal / .4);
      hudIcon(g, full ? 'heart' : 'heart0', x + i * hs, y + oy, hz, s);
      if (just) { const q = Z.hpT / .6; g.globalAlpha = fade * (1 - q); hudIcon(g, 'heart', x + i * hs + Math.sin(q * 40) * 2, y - q * 5, hz, 1 + q * .9); g.globalAlpha = fade; }
    }
    // --- fever meter
    const fx = L, fw = Math.max(72, hw), fy = T0 + 32; const blaze = W.fever > 0, fv = blaze ? W.fever / 8 : W.heat / 100; Z.fev += (Math.min(1, fv) - Z.fev) * Math.min(1, dt * 12);
    const bar = hudS('fb' + fw, fw + 4, 10, q => { q.fillStyle = 'rgba(20,6,26,.78)'; q.beginPath(); q.roundRect(0, 0, fw + 4, 10, 5); q.fill(); q.fillStyle = 'rgba(190,150,215,.22)'; q.beginPath(); q.roundRect(2, 2, fw, 6, 3); q.fill(); });
    g.drawImage(bar.cv, fx - 2, fy - 2, bar.w, bar.h);
    if (!blaze) { g.globalAlpha = fade * (.4 + Z.fev * .6); hudIcon(g, 'flame', fx + fw + 9, fy + 1.5, 14, Z.fev > .72 ? 1.1 + Math.sin(V.t * 9) * .12 : 1); g.globalAlpha = fade; }
    if (Z.fev > .02) { const fl = hudS((blaze ? 'fh' : 'fc') + fw, fw, 6, q => { q.fillStyle = blaze ? hudLin(q, 0, 0, fw, 0, '#ff4a7a', '#ffb23c', '#fff3a6') : hudLin(q, 0, 0, fw, 0, '#c8324e', '#ff7a3c', '#ffd04a'); q.beginPath(); q.roundRect(0, 0, fw, 6, 3); q.fill(); q.fillStyle = 'rgba(255,255,255,.45)'; q.beginPath(); q.roundRect(2, 1, fw - 4, 1.8, 1); q.fill(); }), p = Math.max(.06, Z.fev); g.drawImage(fl.cv, 0, 0, fl.cv.width * p, fl.cv.height, fx, fy, fw * p, 6); const tip = fx + fw * p; if (blaze || Z.fev > .72) glow(g, tip, fy + 3, blaze ? 13 + Math.sin(V.t * 20) * 2.5 : 8, '#ffb04a', blaze ? .9 : .55); if (blaze) hudIcon(g, 'flame', tip, fy - 1 + Math.sin(V.t * 17), 15, 1 + Math.sin(V.t * 23) * .1); }
    if (blaze) hudNum(g, W.fever.toFixed(1), fx + fw + 10, fy + 3.5, 12, 'ember');
    // --- power chip
    x = L + hw + 15; const pk = P.over > 0 ? 'over' : P.pow; if (pk) {
      const s = Z.powT < .4 ? .4 + .6 * hudBack(Z.powT / .4) : 1, chip = hudS('chip', 28, 28, q => { q.fillStyle = 'rgba(20,6,26,.7)'; q.beginPath(); q.arc(14, 14, 13, 0, TAU); q.fill(); q.lineWidth = 1.6; q.strokeStyle = 'rgba(255,225,190,.55)'; q.stroke(); }); g.drawImage(chip.cv, x - 14 * s, y - 14 * s, 28 * s, 28 * s); const loose = pk !== 'over' && P.grip ? Math.sin(V.t * 7) : 0; if (loose) g.globalAlpha = fade * (.72 + loose * .28); hudIcon(g, pk, x + loose * 1.6, y + Math.abs(loose) * 1.2, 19, s); g.globalAlpha = fade;       // the Double Knot is loose: the next hit takes it
      if (P.over > 0) { g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = P.over < 2.5 && Math.sin(V.t * 24) > 0 ? '#fff' : '#ffd04a'; g.beginPath(); g.arc(x, y, 13, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, P.over / 9)); g.stroke(); }
      else if (pk === 'echo' && P.et > 0) { g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = P.et < 1.4 && Math.sin(V.t * 22) > 0 ? '#fff' : '#c39cff'; g.beginPath(); g.arc(x, y, 13, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, P.et / 5)); g.stroke(); }      // the echo is out there: this is how long it waits
      else if (P.cd > .05 && HUDCD[pk] >= .4) { const q = clamp(P.cd / HUDCD[pk], 0, 1); g.fillStyle = 'rgba(20,6,26,.62)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 12.4, -Math.PI / 2, -Math.PI / 2 - TAU * q, true); g.closePath(); g.fill(); }
    }
    // --- coins + relics
    x = L + hw + 45; const cs = Z.coinT < .16 ? 1 + .28 * Math.sin(Z.coinT / .16 * Math.PI) : 1; hudIcon(g, 'coin', x, y, 21, cs); const cw = hudNum(g, String(W.coinsGot), x + 14, y + .5, 17, 'w'); x += Math.max(cw, 20) + 34;
    for (let i = 0; i < 3; i++) { const now = W.relics >> i & 1, was = Z.had >> i & 1, q = Z.relT[i]; if (q < .5) glow(g, x + i * 19, y, 26 * (1 - q), '#ffe08a', 1 - q); hudIcon(g, now ? 'relic' : was ? 'relic1' : 'relic0', x + i * 19, y, 21, q < .5 ? .5 + .5 * hudBack(q / .5) : now ? 1 + Math.sin(V.t * 3 + i) * .03 : 1); }
    x += 57; const nk = W.keys || 0; if (nk > 0 || Z.keyT < .3) { const q = Z.keyT, s = q < .4 ? nk ? .4 + .6 * hudBack(q / .4) : 1 - q / .3 : 1 + Math.sin(V.t * 3.4) * .03; if (q < .5 && nk) glow(g, x + 10, y, 30 * (1 - q), '#ffd35c', 1 - q); for (let i = Math.min(nk, 3) - 1; i > 0; i--) hudIcon(g, 'key', x + 10 + i * 5, y, 22); hudIcon(g, 'key', x + 10, y, 22, s); x += 24 + (Math.min(nk, 3) - 1) * 5; if (nk > 1) x += hudText(g, '×' + nk, x, y + 1, 14, 'gold') + 6; }
    Z.edge = x;
    // --- the letters found on this run, under the coins
    if (W.glyphs) for (let i = 0; i < 5; i++) { const got = W.glyphs >> i & 1, X = L + fw + 51 + i * 15, Y = fy + 5, q = i === Z.li ? Z.letT : 9; if (got) { if (q < .5) glow(g, X, Y, 26 * (1 - q), '#ffb04a', 1 - q); hudText(g, 'EMBER'[i], X, Y + (W.glyphs === 31 ? Math.sin(V.t * 5 - i * .8) * 1.2 : 0), 16, 'ember', .5, q < .4 ? .5 + .5 * hudBack(q / .4) + (1 - q / .4) * .5 : 1); } else { g.globalAlpha = fade * .5; hudText(g, 'EMBER'[i], X, Y, 14, 'dim', .5); g.globalAlpha = fade; } }
    // --- timer, coloured by the medal still within reach
    if (O.timer) {
      const p = PAR[W.id], t = W.time, tier = !p ? 0 : t <= p[0] ? 3 : t <= p[1] ? 2 : t <= p[2] ? 1 : 0; if (tier !== Z.tier) { Z.tier = tier; if (t > .1) Z.tierT = 0; }
      const tx = Rr - 108; hudNum(g, uiTime(t * 1000), tx, y + .5, 17, ['dim', 'bronze', 'silver', 'gold'][tier], 1); hudIcon(g, 'medal' + tier, tx - hudWid2('0', 17) * 5 - hudWid2(':', 17) - hudWid2('.', 17) - (t >= 600 ? hudWid2('0', 17) : 0) - 14, y, 20, Z.tierT < .5 ? 1 + .7 * Math.sin(Z.tierT / .5 * Math.PI) : 1);
    }
    // --- centre column: boss bar, toast, combo
    let cy = T0 + 4; const mid = w / 2; { const u = w * V.zoom / V.vw, on = (P.y - V.y) * u < T0 + (W.arena === 1 ? 88 : 46) + (Z.toast ? 34 : 0) && Math.abs((P.x + 5 - V.x) * u - mid) < (W.arena === 1 ? Math.min(330, w * .34) / 2 + 24 : 84); Z.ov = (Z.ov || 0) + ((on ? 1 : 0) - (Z.ov || 0)) * Math.min(1, dt * 9); }   // see-through while Cinder is up there
    if (W.arena === 1) { const b = bossOf(W); if (b) { this.boss(g, W, b, mid, cy, dt); cy += 46; } }
    const card = Z.bossI < 2.4 ? clamp(1 - Z.bossI * 8, 0, 1) : clamp((Z.bossI - 2.4) * 5, 0, 1);   // nothing shares the centre with a boss's title card
    if (Z.toast && !paused) { const D = Z.toast[3]; if (Z.toastT > D || Z.toastT > D - .6 && Z.q.length) { Z.toast = Z.q.shift() || null; Z.toastT = 0; } else { const [s, ic, st] = Z.toast, q = Z.toastT, low = mid - hudWid(s, 15) / 2 - 27 < Z.edge || mid + hudWid(s, 15) / 2 + 27 > (O.timer || Game.run ? Rr - 208 : Rr - 100) ? (Z.intro < 2.5 && W.t < 3.2 ? Math.max(86, HUDV.H * .205) + 42 : T0 + 46) - cy : 0, a = clamp((q - .07) / .12, 0, 1) * clamp((D - .1 - q) / .2, 0, 1) * card, tw = hudWid(s, 15), bw = tw + 46, S = hudS('pill' + Math.round(bw), bw, 30, u => { u.fillStyle = 'rgba(24,9,34,.82)'; u.beginPath(); u.roundRect(1, 1, bw - 2, 28, 14); u.fill(); u.lineWidth = 1.5; u.strokeStyle = 'rgba(255,190,110,.6)'; u.stroke(); }); g.globalAlpha = fade * a; cy += Math.max(0, low); const yy = cy + 14 - (1 - hudBack(q / .25)) * 14; g.drawImage(S.cv, mid - bw / 2, yy - 15, bw, 30); if (ic) hudIcon(g, ic, mid - bw / 2 + 18, yy, 19); hudText(g, s, mid - bw / 2 + 32, yy + .5, 15, st); g.globalAlpha = fade; cy += 34 * clamp(q / .1, 0, 1) * clamp((D - q) / .1, 0, 1) * card; } }
    // braziers: one flame for each of the group just lit; those that burn out again show how long they have left
    if (Z.brg !== null && !paused) {
      const g0 = Z.brg, done = W.br && W.br[g0], nl = W.brn && W.brn[g0] || 0, hold = Z.brd && nl > 0 && !done; if (!hold && Z.brT > 2.6) Z.brg = null; else {
        const N = Z.bra || 1, st = Math.min(27, 260 / N), bw = Math.round(N * st + 16), a = hold ? clamp(Z.brT * 8, 0, 1) : clamp(Z.brT * 8, 0, 1) * clamp((2.6 - Z.brT) * 4, 0, 1), S = hudS('brp' + bw, bw, 32, u => { u.fillStyle = 'rgba(24,9,34,.78)'; u.beginPath(); u.roundRect(1, 1, bw - 2, 30, 15); u.fill(); u.lineWidth = 1.5; u.strokeStyle = 'rgba(255,190,110,.5)'; u.stroke(); }); g.globalAlpha = fade * a * card * (1 - .5 * Z.ov); g.drawImage(S.cv, mid - bw / 2, cy, bw, 32);
        let i = 0; if (hold) { for (const e of W.ents) if (e.t === 'brazier' && e.g === g0 && i < N) { const X = mid - bw / 2 + 8 + st * (i + .5), Y = cy + 16, k = e.st ? clamp(e.tm / (e.dur || 1), 0, 1) : 0; hudIcon(g, e.st ? 'lit' : 'lit0', X, Y - 1.5, 24, e.st && k < .3 ? 1 + Math.sin(V.t * 18) * .12 : 1); if (e.st) { g.lineWidth = 2.4; g.lineCap = 'round'; g.strokeStyle = k < .3 ? '#ff6a5c' : '#ffd35c'; g.beginPath(); g.moveTo(X - 8, Y + 11.8); g.lineTo(X - 8 + 16 * k, Y + 11.8); g.stroke(); } i++; } } else for (; i < N; i++) hudIcon(g, i < nl || done ? 'lit' : 'lit0', mid - bw / 2 + 8 + st * (i + .5), cy + 15, 25, i === nl - 1 && Z.brT < .35 ? .5 + .5 * hudBack(Z.brT / .35) + (1 - Z.brT / .35) * .4 : 1);
        g.globalAlpha = fade; cy += 36; }
    }
    // combo multiplier: pops on every hit, bar shows how long you have left
    const n = W.combo, m = comboMult(W) * (blaze ? 2 : 1); if (n >= 2) { Z.n = n; Z.m = m; Z.mShow = 1; } else Z.mShow = Math.max(0, Z.mShow - d * 5);
    if (Z.mShow > 0 && Z.n >= 2) {
      const s = 1 + .55 * Math.pow(1 - clamp(Z.nT / .2, 0, 1), 2), st = Z.m >= 12 ? 'violet' : Z.m >= 7 ? 'pink' : Z.m >= 4 ? 'ember' : Z.m >= 2 ? 'gold' : 'w', a = fade * Z.mShow * card * Math.min(1 - .62 * Z.ov, W.arena === 1 ? Z.bA || 1 : 1); g.globalAlpha = a; const yy = cy + 17;
      hudText(g, '×' + Z.m, mid - 4, yy, 32, st, 1, s); hudText(g, Z.n + ' hits', mid + 3, yy - 3, 14, 'w', 0); const t = clamp(W.comboT / 1.1, 0, 1); g.fillStyle = 'rgba(20,6,26,.7)'; g.beginPath(); g.roundRect(mid + 3, yy + 7, 48, 5, 2.5); g.fill(); g.fillStyle = HUDT[st][0][1] || '#fff'; g.beginPath(); g.roundRect(mid + 4, yy + 8, Math.max(3, 46 * t), 3, 1.5); g.fill(); g.globalAlpha = fade;
    } else if (Z.bankT < 1 && Z.bank) { g.globalAlpha = fade * clamp((1 - Z.bankT) * 3, 0, 1); hudText(g, `Combo  +${Z.bank}`, mid - 9, cy + 15 - Z.bankT * 8, 18, 'gold', .5); hudIcon(g, 'coin', mid - 9 + hudWid(`Combo  +${Z.bank}`, 18) / 2 + 13, cy + 15 - Z.bankT * 8, 18); g.globalAlpha = fade; }
    g.globalAlpha = 1; { const A = areaAt(W, P.x), nm = A.name !== 'main' && A.def.name; if (A.name !== Z.area) { Z.area = A.name; if (nm) { if (!(W.time - Z.rooms[A.name] < 8)) { Z.room = nm; Z.roomT = 0; } Z.rooms[A.name] = W.time; } else Z.roomT = Math.max(Z.roomT, 1.9); } const cy2 = cy + (Z.mShow > 0 && Z.n >= 2 || Z.bankT < 1 && Z.bank ? 34 : 0); Z.cy = Z.roomT < .3 || cy2 > Z.cy ? cy2 : Z.cy; } this.banner(g, W);
    // --- what the hero can do right here: Up at a door, Down on a pipe, a hook in reach, a barrel to fire. On touch the buttons themselves say so, else a key or pad button floats at the spot
    if (!paused) {
      let h = 0, act = '', ax = P.x + 5, ay = P.y - 13; if (P.st === 'play' && P.ground) for (const e of W.ents) if (e.aw && (e.t === 'pipe' || e.t === 'door') && (e.to || e.warp)) { if (e.t === 'door' ? Math.abs(P.x + 5 - e.x - e.w / 2) < 14 && Math.abs(P.y + 15 - e.y - e.h) < 6 : Math.abs(P.y + 15 - e.y) < 2 && P.x > e.x + 1 && P.x + 10 < e.x + 31) { h = e.t === 'door' ? IN.U : IN.D; act = e.t === 'door' ? 'U' : 'D'; if (act === 'D') ay = e.y + 17; break; } }
      let dash = ''; if (P.st === 'barrel') { dash = 'fire'; act = 'J'; ay = P.y - 24; } else if (P.st === 'play' && !P.ground && !P.swim && !P.hook && !P.rail && P.grav > 0 && P.dashT <= 0 && W.state === 'play') { const k = hookNear(W, P); if (k) { dash = 'hook'; act = 'A'; ax = k.x + 6; ay = k.y - 21; } }
      if (V.touch) Input.status(P.pow || '', h, dash, P.pow === 'echo' && P.et > 0 ? 1 : 0); else this.prompt(g, W, act, ax, ay, d);
    }
  },
  // a floating key or pad button in the world; lingers for a blink so that it never flickers
  prompt(g, W, act, wx, wy, d) {
    const Z = HUDZ; if (act) { if (act !== Z.act) { Z.act = act; Z.actT = 0; } Z.ax = wx; Z.ay = wy; Z.actO = Math.min(1, (Z.actO || 0) + d * 9); } else if ((Z.actO = Math.max(0, (Z.actO || 0) - d * 7)) <= 0) { Z.act = ''; return; }
    const z = V.s * V.zoom / HUDV.R, a = Z.act, h = 23, w = hudCtl(null, a, h), S = hudS('ctl' + Input.kind + a + (Input.kind === 'key' ? Input.keyName(Input.keyFor(a)) : inpPS()) + hudFontOk, w + 2, h + 2, q => { q.translate(1, 1); hudCtl(q, a, h); }), k = .6 + .4 * hudBack(Z.actT / .22), dn = Math.sin(V.t * 9) > .3 && a !== 'U' ? 1.5 : 0, x = clamp((Z.ax - V.x) * z, w / 2 + 6, HUDV.W - w / 2 - 6), y = Math.max((Z.ay - V.y) * z + dn, 64);
    g.globalAlpha = Z.actO; glow(g, x, y, h * 1.15, '#7df0ff', .32); g.drawImage(S.cv, x - S.w * k / 2, y - S.h * k / 2, S.w * k, S.h * k); g.globalAlpha = 1;
  },
  boss(g, W, b, mid, y, dt) {                   // the bar gives way when many hearts, coins and keys reach for the middle
    const Z = HUDZ, E = EN[b.t], max = E.hp || 1, hp = clamp((b.hp === undefined ? max : b.hp) / max, 0, 1), bw = Math.min(330, HUDV.W * .34, Math.max(180, 2 * (mid - Z.edge - 5))), en = clamp(Z.bossI / .9, 0, 1); Z.bossHp = hp; Z.bossLag += (hp - Z.bossLag) * Math.min(1, dt * (Z.bossT < .35 ? 0 : 4)); if (Z.bossLag < hp) Z.bossLag = hp;
    const u = HUDV.W * V.zoom / V.vw, over = (b.y - V.y - 14) * u < y + 32 && Math.abs((b.x + b.w / 2 - V.x) * u - mid) < bw / 2 + b.w * u / 2, al = g.globalAlpha; Z.bA = (Z.bA === undefined ? 1 : Z.bA) + ((over ? .5 : 1) - (Z.bA === undefined ? 1 : Z.bA)) * Math.min(1, dt * 6); g.globalAlpha = al * Math.min(Z.bA, 1 - .55 * Z.ov);   // see-through while a tall boss stands behind it
    const sh = Z.bossT < .25 ? Math.sin(Z.bossT * 90) * 3 * (1 - Z.bossT / .25) : 0, x = mid - bw / 2 + sh, by = y + 21; { const nm = E.name || 'Boss', nw = hudWid(nm, 16); hudText(g, nm, mid + sh, y + 8, 16, 'red', .5, Math.min(1, (bw + 60) / nw)); }
    const fr = hudS('bb' + Math.round(bw) + max, bw + 8, 18, q => { q.fillStyle = 'rgba(20,4,20,.85)'; q.beginPath(); q.roundRect(1, 1, bw + 6, 16, 8); q.fill(); q.lineWidth = 1.6; q.strokeStyle = '#ffb35c'; q.stroke(); }); g.drawImage(fr.cv, x - 4, by - 4, fr.w, fr.h);
    const fl = hudS('bf' + Math.round(bw), bw, 10, q => { q.fillStyle = hudLin(q, 0, 0, bw, 0, '#ff2d55', '#ff5a3c', '#ffb23c'); q.beginPath(); q.roundRect(0, 0, bw, 10, 5); q.fill(); q.fillStyle = 'rgba(255,255,255,.35)'; q.beginPath(); q.roundRect(3, 1.6, bw - 6, 2.4, 1.2); q.fill(); });
    const lag = clamp(Z.bossLag, 0, 1) * en, p = hp * en; if (lag > p) { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, by, Math.max(6, bw * lag), 10, 5); g.fill(); } if (p > 0) g.drawImage(fl.cv, 0, 0, fl.cv.width * p, fl.cv.height, x, by, bw * p, 10);
    if (max <= 14) { g.fillStyle = 'rgba(20,4,20,.75)'; for (let i = 1; i < max; i++) g.fillRect(x + bw * i / max - .9, by, 1.8, 10); }
    g.globalAlpha = al;
  },
  // stage intro and boss title cards
  banner(g, W) {
    if (Game.paused) return; const Z = HUDZ, w = HUDV.W, h = HUDV.H, D = W.L.def, mid = w / 2, band = (y, bh, a) => { const S = hudS('band', 64, 8, q => { q.fillStyle = hudLin(q, 0, 0, 64, 0, 'rgba(18,6,30,0)', 'rgba(18,6,30,.78)', 'rgba(18,6,30,.78)', 'rgba(18,6,30,0)'); q.fillRect(0, 0, 64, 8); }); g.globalAlpha = a; g.drawImage(S.cv, mid - w * .42, y - bh / 2, w * .84, bh); };
    const line = (y, r, a) => { const S = hudS('bline', 256, 3, q => { q.fillStyle = hudLin(q, 0, 0, 256, 0, 'rgba(255,150,60,0)', '#ffc45c', 'rgba(255,150,60,0)'); q.fillRect(0, .5, 256, 2); }); g.globalAlpha = a; g.drawImage(S.cv, mid - r, y - 1.5, r * 2, 3); };
    if (Z.intro < 2.5 && W.t < 3.2) {
      const t = Z.intro - .15, a = clamp(t * 4, 0, 1) * clamp((2.3 - t) * 3.5, 0, 1); if (a <= 0) return; const e = 1 - Math.pow(1 - clamp(t / .5, 0, 1), 3), y = Math.max(86, h * .205), out = clamp((t - 2) * 3, 0, 1); if (W.moved) Z.intro += V.dt * .9; if (V.t - (V.sg || -9) < .2 && t > 1) Z.intro += V.dt * 2.5;   // sits above the action and hurries off once you move
      band(y, 66 * e, a * .8); line(y - 33 * e, w * .3 * e, a); line(y + 33 * e, w * .3 * e, a); g.globalAlpha = a; const name = D.name || '', lab = STAGE_IDS.includes(W.id) ? stageLabel(W.id) : '', lw = lab ? hudWid(lab, 28) + 13 : 0, nw = hudWid(name, 28) || 1, k = Math.min(1, w * .74 / (lw + nw)), x0 = mid + 30 * (1 - e) + out * 40 - (lw + nw) * k / 2;
      hudText(g, Z.goal || (isDeep(W.id) ? DEEP_NAMES : WORLD_NAMES)[D.world] || '', mid - 30 * (1 - e) - out * 40, y - 18, 13, 'gold', .5); if (lab) hudText(g, lab, x0 + 7 * (1 - k), y + 8, 28, 'gold', 0, k); hudText(g, name, x0 + lw * k + 7 * (1 - k), y + 8, 28, 'w', 0, k);
    } else if (Z.roomT < 2 && Z.room && Z.bossI > 2.6) {               // a new room says its name
      const t = Z.roomT - .22, a = clamp(t * 5, 0, 1) * clamp((1.72 - t) * 4, 0, 1); if (a > 0) { const e = 1 - Math.pow(1 - clamp(t / .4, 0, 1), 3), y = Math.max(84, h * .195, (Z.cy || 0) + 30), nw = Math.min(w * .7, hudWid(Z.room, 22)), k = nw / hudWid(Z.room, 22); band(y, 42 * e, a * .72); line(y - 21 * e, (nw * .5 + 46) * e, a); line(y + 21 * e, (nw * .5 + 46) * e, a); g.globalAlpha = a; hudText(g, Z.room, mid, y + 1, 22, 'w', .5, k); }
    }
    if (Z.bossI < 2.6) {
      const t = Z.bossI, b = bossOf(W), E = b && EN[b.t], a = clamp(t * 5, 0, 1) * clamp((2 - t) * 3.5, 0, 1); if (!E || a <= 0) { g.globalAlpha = 1; return; } const e = 1 - Math.pow(1 - clamp(t / .4, 0, 1), 3), y = Math.max(100, h * .225); band(y, 62 * e, a * .5); line(y - 35 * e, w * .3 * e, a); line(y + 35 * e, w * .3 * e, a); g.globalAlpha = a;
      hudText(g, E.name, mid, y - 6, 32, 'red', .5, (1 + .6 * (1 - e)) * Math.min(1, w * .8 / hudWid(E.name || ' ', 32))); if (E.title) hudText(g, E.title, mid, y + 21, 14, 'w', .5);
    }
    g.globalAlpha = 1;
  },
  // circular wipe centred on Cinder: opens stages and respawns, closes on death and stage clear
  irisDraw(g, W, dt) {
    const Z = HUDZ, P = W.P; Z.iris += dt; let k = clamp(Z.iris / .55, 0, 1); k = k * k * (3 - 2 * k); let shut = 0; if (P.st === 'dead') shut = clamp((P.sT - .62) / .36, 0, 1); if (P.st === 'pipe') shut = Math.max(shut, P.sT < .42 ? clamp((P.sT - .2) / .22, 0, 1) : 0); if (W.state === 'win') shut = Math.max(shut, W.out && W.out.warp ? clamp((W.stT - .1) / .35, 0, 1) : clamp((W.stT - 1.55) / .45, 0, 1));
    k = Math.min(k, 1 - shut); if (k >= .999) return; const z = V.s * V.zoom / HUDV.R, x = (P.x + 5 - V.x) * z, y = clamp((P.y + 8 - V.y) * z, 0, HUDV.H), w = HUDV.W, h = HUDV.H, r = k * Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) * 1.02;
    g.fillStyle = '#0d0518'; g.beginPath(); g.rect(-2, -2, w + 4, h + 4); if (r > 0) g.moveTo(x + r, y), g.arc(x, y, r, 0, TAU, true); g.fill('evenodd'); if (r > 1) { g.lineWidth = 5; g.strokeStyle = '#ff9a3c'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
  },
};
