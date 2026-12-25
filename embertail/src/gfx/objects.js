// ============================================================================
// gfx/objects.js : platforms, triggers, items, goal, player shots
// Everything static is baked once into spr() sprites; only motion is drawn live.
// Helpers prefixed obj… are also used by foes.js (loaded right after this file).
// ============================================================================
// ---------------------------------------------------------------- tiny drawing kit
const objC = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
const objE = (g, x, y, a, b, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); };
const objR = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const objP = (g, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
const objL = (g, x0, y0, x1, y1, col, w) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
const objF = (g, c) => { g.fillStyle = c; g.fill(); };
const objS = (g, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
// outline (outside the shape) then fill
const objInk = (g, f, edge, w = 2.2) => { g.lineJoin = 'round'; g.strokeStyle = edge; g.lineWidth = w; g.stroke(); g.fillStyle = f; g.fill(); };
const objG = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
const objRG = (g, x, y, r, ...c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
// bright skies wash additive light out to white, so there halos are laid on as plain colour
// objKin: the older land whose materials a newer one inherits · objBase: set while old painters run that only know the first eight lands
const objKin = K => THEMES[K].base || K; let objBase = 0;
let objLite = 0; const objTK = W => { if (!W || !W.L || !W.P) return 'vale'; const A = areaAt(W, W.P.x), D = W.L.def, k = A.def.theme || D.theme || 'vale', d = A.name === 'main' ? D.dark : A.def.dark; objLite = THEMES[k].dark < .13 && !(d > .2) ? 1 : 0; return objBase ? objKin(k) : k; };
const objPale = new Map();
function objHalo(g, x, y, r, c, a = 1) { if (!objLite) return glow(g, x, y, r, c, a); let p = objPale.get(c); if (!p) objPale.set(c, p = mix(c, '#fffdf0', .42)); const q = g.globalAlpha; g.globalAlpha = Math.min(1, q * a * 1.1); g.drawImage(glowSpr(p).cv, x - r, y - r, r * 2, r * 2); g.globalAlpha = q; }
const objGlow = (g, x, y, r, c, a) => { if (V.fx > 1) objHalo(g, x, y, r, c, a); };
const objLight = (x, y, r, c, a = 1) => light(x, y, r, c, objLite ? a * .4 : a);
const objAdd = g => { g.globalCompositeOperation = objLite ? 'source-over' : 'lighter'; };
const objPulse = (t, sp = 1, ph = 0) => .5 + .5 * Math.sin(t * sp * TAU + ph);
const OBJ_CY = ['#e8ffff', '#5df2ff', '#1aa8d8', '#0c4a78'];      // cyan = bouncy / mobile tech
const OBJ_GO = ['#fffbe0', '#ffd84a', '#f09a1c', '#8a4408'];      // gold = collect
const OBJ_EM = ['#ff5a1e', '#ffb02e', '#fff3c0'];                 // living ember
// remembers when an entity last changed state, so art can animate transitions the sim doesn't time
const objMem = new Map(); let objMemW = null;
function objSince(W, e, s) {
  if (objMemW !== W) { objMemW = W; objMem.clear(); } const k = e.id; if (k === undefined) return 99;
  let m = objMem.get(k); if (!m) { m = { s, t: -99 }; objMem.set(k, m); } else if (m.s !== s) { m.s = s; m.t = V.t; } return V.t - m.t;
}
// eased 0..1 follower per entity
function objEase(W, e, to, sp = 8) { if (objMemW !== W) { objMemW = W; objMem.clear(); } const k = 'e' + e.id; let m = objMem.get(k); if (!m) { m = { v: to }; objMem.set(k, m); } m.v += (to - m.v) * Math.min(1, V.dt * sp); return m.v; }
// three-layer living flame, base at x,y
function objFlame(g, x, y, w, h, t, cols = OBJ_EM) {
  for (let i = 0; i < 3; i++) {
    const k = 1 - i * .3, W2 = w * k / 2, H = h * k * (1 + .1 * Math.sin(t * 13 + i * 2)), s = Math.sin(t * 7.3 + i * .8) * w * .16, y0 = y - i * h * .03;
    g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x - W2 * 1.5, y0, x - W2 * 1.15, y0 - H * .5, x - W2 * .2 + s * .4, y0 - H * .68); g.quadraticCurveTo(x + s * .5, y0 - H * .8, x + s, y0 - H); g.quadraticCurveTo(x + W2 * .5 + s * .4, y0 - H * .72, x + W2 * .9, y0 - H * .46); g.bezierCurveTo(x + W2 * 1.35, y0 - H * .2, x + W2 * .9, y0, x, y0); g.fillStyle = cols[i]; g.fill();
  }
}
// scalloped cap hugging a top edge: moss, snow, foam
function objCap(g, x0, x1, y, h, sd, col, hi, edge) {
  const n = Math.max(2, Math.round((x1 - x0) / 5)), s = (x1 - x0) / n;
  g.beginPath(); g.moveTo(x0, y + h * .6); g.quadraticCurveTo(x0 - .4, y, x0 + 2.4, y); g.lineTo(x1 - 2.4, y); g.quadraticCurveTo(x1 + .4, y, x1, y + h * .6);
  for (let i = n; i > 0; i--) g.quadraticCurveTo(x0 + (i - .5) * s, y + h * (1.1 + 1.3 * hash2(sd + i, 7)), x0 + (i - 1) * s, y + h * .6);
  g.closePath(); objInk(g, col, edge, 1.6); g.lineCap = 'round'; objL(g, x0 + 2.4, y + .9, x1 - 2.4, y + .9, hi, 1.3);
}
// cluster of puffs with one shared outline: clouds, wool. c = [x,y,r,...]
function objPuff(g, c, li, ba, da, edge) {
  g.beginPath(); for (let i = 0; i < c.length; i += 3) { g.moveTo(c[i] + c[i + 2], c[i + 1]); g.arc(c[i], c[i + 1], c[i + 2], 0, TAU); } g.strokeStyle = edge; g.lineWidth = 2.2; g.stroke();
  let a = 1e9, b = -1e9; for (let i = 0; i < c.length; i += 3) { a = Math.min(a, c[i + 1] - c[i + 2]); b = Math.max(b, c[i + 1] + c[i + 2]); }
  g.fillStyle = objG(g, 0, a, 0, b, li, ba, da); g.fill('nonzero');
  for (let i = 0; i < c.length; i += 3) { g.beginPath(); g.arc(c[i], c[i + 1], c[i + 2] * .78, Math.PI * 1.05, Math.PI * 1.6); g.strokeStyle = li; g.lineWidth = c[i + 2] * .22; g.lineCap = 'round'; g.globalAlpha = .7; g.stroke(); g.globalAlpha = 1; }
}
// toothed wheel path (centre 0,0)
function objCog(g, n, r0, r1) { g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, s = TAU / n; g.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a + s * .14) * r1, Math.sin(a + s * .14) * r1); g.lineTo(Math.cos(a + s * .42) * r1, Math.sin(a + s * .42) * r1); g.lineTo(Math.cos(a + s * .56) * r0, Math.sin(a + s * .56) * r0); } g.closePath(); }
// crystal shard standing on x,y pointing along angle a
function objShard(g, x, y, w, h, a, li, ba, da, edge) {
  g.save(); g.translate(x, y); g.rotate(a); objP(g, -w / 2, 0, -w / 2, -h * .62, 0, -h, w / 2, -h * .62, w / 2, 0); objInk(g, ba, edge, 1.8);
  objP(g, -w / 2, 0, -w / 2, -h * .62, 0, -h, -w * .08, 0); objF(g, li); objP(g, w * .22, 0, w * .22, -h * .56, w / 2, -h * .62, w / 2, 0); objF(g, da); g.restore();
}
// bouncing chevron hint (dir 1 down, -1 up)
function objHint(g, x, y, d, t, a) {
  if (a < .02) return; const z = .72 + .28 * Math.min(1, a); g.save(); g.translate(x, y + Math.sin(t * 6) * 1.5 * d); g.scale(z, z * d); g.lineCap = g.lineJoin = 'round'; g.globalAlpha = Math.min(1, a * 1.7); g.beginPath(); for (let i = 0; i < 2; i++) { g.moveTo(-4, i * 4.4 - 2); g.lineTo(0, i * 4.4 + 1.6); g.lineTo(4, i * 4.4 - 2); } objS(g, '#06304a', 4);
  for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(-4, i * 4.4 - 2); g.lineTo(0, i * 4.4 + 1.6); g.lineTo(4, i * 4.4 - 2); objS(g, objPulse(t, 1.4, -i * 1.6) > .55 ? '#ffffff' : OBJ_CY[1], 2); } g.restore();
}

// ---------------------------------------------------------------- platforms
const objDark = K => THEMES[K].dark < .13 ? 0 : 1;
// each painter: top surface at y=0, spans 0..w, ~10 tall
const objPlatArt = {
  vale(g, w, th, n) {                               // moss-topped log raft
    for (const q of [.2, .8]) { g.beginPath(); g.moveTo(w * q - 2, 9); g.quadraticCurveTo(w * q - 3, 14, w * q + 1, 16); g.quadraticCurveTo(w * q + 1, 12, w * q + 3, 9); objInk(g, '#5fae48', th.edge, 1.6); }
    objR(g, 0, 1.2, w, 9.6, 4.8); objInk(g, objG(g, 0, 1, 0, 11, '#d9a463', '#ab6d3e', '#643619'), th.edge); g.lineCap = 'round';
    for (let i = 0; i < n * 3; i++) { const X = 5 + hash2(i, 3) * (w - 18); objL(g, X, 5.6 + hash2(i, 9) * 4, X + 3 + hash2(i, 5) * 5, 5.6 + hash2(i, 9) * 4, 'rgba(70,34,12,.5)', .8); }
    objE(g, w - 3.9, 6, 3, 4, 0); objInk(g, '#f0cd92', th.edge, 1.2); objE(g, w - 3.9, 6, 1.7, 2.4); objS(g, '#b57b42', .7); objE(g, w - 3.9, 6, .5, .8); objF(g, '#b57b42');
    for (const q of [.24, .7]) { objR(g, w * q - 1.9, .8, 3.8, 10.4, 1.4); objInk(g, '#f1e2ae', th.edge, 1.2); objL(g, w * q - 1.6, 5, w * q + 1.6, 4, '#b59c5c', .7); objL(g, w * q - 1.6, 8, w * q + 1.6, 7, '#b59c5c', .7); }
    objCap(g, -.6, w + .6, -.6, 3.4, n * 5, th.top, th.topHi, th.edge);
    g.beginPath(); g.ellipse(w * .47, -2.2, 1.1, 2, -.6, 0, TAU); g.ellipse(w * .47 + 2.6, -2.2, 1.1, 2, .6, 0, TAU); objF(g, th.topHi);
  },
  cave(g, w, th, n) {                               // faceted crystal slab
    for (let i = 0; i < n * 2; i++) { const X = 6 + (w - 12) * (i + .5) / (n * 2), h = 5 + hash2(i, 4) * 8; objShard(g, X, 8, 4.4, h, Math.PI + (hash2(i, 8) - .5) * .5, '#a78bff', '#6f53d8', '#3b2a92', th.edge); }
    objP(g, 0, 1.5, 2.5, -.4, w - 2.5, -.4, w, 1.5, w - 3.5, 9.8, 3.5, 9.8); objInk(g, objG(g, 0, 0, 0, 10, '#c9fbff', '#6ad9ef', '#3b63c8'), th.edge);
    for (let i = 0, X = 3; X < w - 6; i++) { const s = 6 + hash2(i, 6) * 7, x1 = Math.min(w - 4, X + s); objP(g, X, 2.6, x1, 2.6, x1 - 2.5, 9, X + 1.5, 9); objF(g, `rgba(${i % 2 ? '255,255,255' : '20,20,110'},${i % 2 ? .28 : .2})`); X = x1; }
    objP(g, .6, 1.4, 2.6, -.4, w - 2.6, -.4, w - .6, 1.4, w - 1.6, 2.6, 1.6, 2.6); objF(g, '#f2ffff');
  },
  sky(g, w, th, n) {                                // striped kite sail resting on a cloud
    const c = []; for (let i = 0; i <= n * 2; i++) c.push(3 + (w - 6) * i / (n * 2), 7.5 + (i % 2) * 1.4, 3.8 + hash2(i, 2) * 1.7); objPuff(g, c, '#ffffff', '#fbeaf6', '#c9b4e2', th.edge);
    objP(g, -1, .6, 1.4, -.6, w - 1.4, -.6, w + 1, .6, w - 4, 6.2, 4, 6.2); objInk(g, '#fff3da', th.edge); g.save(); g.clip(); const s = w / (n * 3); for (let i = 0; i < n * 3; i += 2) { objP(g, i * s, -1, i * s + s, -1, i * s + s - 1, 7, i * s + 1, 7); objF(g, '#ff8f63'); } g.fillStyle = 'rgba(90,40,90,.16)'; g.fillRect(0, 4, w, 4); g.restore();
    objR(g, -1.8, -1, w + 3.6, 2.5, 1.2); objInk(g, '#ffdf9a', th.edge, 1.6);
  },
  forge(g, w, th, n) {                              // riveted girder
    objR(g, 0, 0, w, 10, 1.6); objInk(g, objG(g, 0, 0, 0, 10, '#8d96a6', '#5b6474', '#363c4a'), th.edge);
    for (let i = 0; i < n * 2; i++) { const X = i * 8, u = i % 2; objP(g, X + 1.6, u ? 7.4 : 3.6, X + 6.4, u ? 7.4 : 3.6, X + 4, u ? 4 : 7); objInk(g, '#15161e', '#15161e', .8); }
    objR(g, 0, 7.8, w, 2.2, 1); objF(g, '#454c5c'); objR(g, -.8, -.6, w + 1.6, 3, 1.2); objInk(g, '#c3ccd8', th.edge, 1.6); objL(g, .6, .2, w - .6, .2, '#f4f8ff', .9);
    for (let i = 0; i <= n; i++) { objC(g, Math.min(w - 2.4, Math.max(2.4, i * 16)), 8.9, .9); objF(g, '#ffd98a'); }
  },
  reef(g, w, th, n) {                               // scallop shell with a foam rim
    g.beginPath(); g.moveTo(0, 1); g.bezierCurveTo(1, 9, w * .3, 13, w * .5, 13); g.bezierCurveTo(w * .7, 13, w - 1, 9, w, 1); g.closePath(); objInk(g, objG(g, 0, 0, 0, 13, '#fff0e2', '#ffa9a0', '#c7527c'), th.edge); g.save(); g.clip();
    for (let i = 1; i < n * 4; i++) { const X = w * i / (n * 4); g.beginPath(); g.moveTo(X, 0); g.quadraticCurveTo(X * .8 + w * .1, 8, w * .5 + (X - w * .5) * .25, 14); objS(g, i % 2 ? 'rgba(150,40,90,.45)' : 'rgba(255,255,255,.5)', 1.1); } g.restore();
    objC(g, w / 2, 12.2, 2.5); objInk(g, objRG(g, w / 2 - .8, 11.4, 3, '#ffffff', '#ffe6f4', '#c49ad0'), th.edge, 1.6);
    g.beginPath(); for (let i = 0; i <= n * 3; i++) { const X = 1.5 + (w - 3) * i / (n * 3); g.moveTo(X + 2.6, .9); g.arc(X, .9, 2.4, 0, TAU); } g.rect(1, -.7, w - 2, 2.6); g.strokeStyle = th.edge; g.lineWidth = 1.8; g.stroke(); objF(g, '#ffe3d2'); objL(g, 1, -.6, w - 1, -.6, '#ffffff', 1.1);
  },
  clock(g, w, th, n) {                              // engraved brass arm
    objR(g, 0, 0, w, 9.4, 3.4); objInk(g, objG(g, 0, 0, 0, 10, '#ffe59a', '#cf9a3c', '#7a4c1c'), th.edge); objR(g, 3, 3.4, w - 6, 3.4, 1.6); objF(g, '#5b3a22');
    for (let i = 0; i < n * 4 - 1; i++) objL(g, 5 + i * 4, 3.9, 5 + i * 4, i % 4 === 0 ? 6.3 : 5.2, '#ffd98a', .8);
    objR(g, .6, -.5, w - 1.2, 2, 1); objF(g, '#fff4c4');
  },
  frost(g, w, th, n) {                              // sledge with curled ice runners
    g.lineCap = 'round'; g.beginPath(); g.moveTo(3, 11.5); g.lineTo(w - 6, 11.5); g.bezierCurveTo(w + 3, 11.5, w + 4, 3.4, w - .8, 4.4); objS(g, th.edge, 4); objS(g, '#8fe9ff', 1.9); g.beginPath(); g.moveTo(4, 11.1); g.lineTo(w - 7, 11.1); objS(g, '#eaffff', .7);
    for (const q of [.16, .5, .84]) { objR(g, w * q - 1.3, 6, 2.6, 5, .6); objInk(g, '#7a5638', th.edge, 1.4); }
    objR(g, 0, 1, w - 1, 6.2, 2); objInk(g, objG(g, 0, 1, 0, 7, '#e0ab74', '#b57a48', '#7d4c2c'), th.edge); for (let i = 1; i < n * 2; i++) objL(g, i * 8, 2, i * 8, 6.8, 'rgba(60,30,20,.4)', .8);
    objCap(g, -.6, w - .4, -.7, 3.2, n * 9, '#ffffff', '#ffffff', th.edge); g.globalAlpha = .5; objL(g, 3, 1.9, w - 4, 1.9, '#bfe2ff', .9); g.globalAlpha = 1;
  },
  void(g, w, th, n) {                               // cut obsidian with a rune seam
    objP(g, 0, 0, w, 0, w - 1.5, 5, w * .8, 9, w * .62, 7.6, w * .46, 12, w * .3, 8.4, w * .14, 9.4, 1.5, 5); objInk(g, objG(g, 0, 0, 0, 12, '#7a5ab8', '#3f2a6a', '#1a0f30'), '#050208', 2.4);
    objP(g, w * .46, 12, w * .3, 8.4, w * .36, 3, w * .5, 3); objF(g, 'rgba(190,140,255,.2)'); objP(g, w * .8, 9, w * .62, 7.6, w * .7, 3, w * .86, 3); objF(g, 'rgba(190,140,255,.15)');
    objR(g, -.6, -.7, w + 1.2, 2.6, 1); objInk(g, '#d9b0ff', '#050208', 1.4); objL(g, 1, -.1, w - 1, -.1, '#ffffff', .9);
    for (let i = 0; i < n * 2; i++) { const X = 5 + i * 8; g.beginPath(); if (i % 2) { g.moveTo(X, 3.6); g.lineTo(X + 2.6, 6.4); g.moveTo(X + 2.6, 3.6); g.lineTo(X, 6.4); } else { g.moveTo(X, 6.4); g.lineTo(X + 1.4, 3.6); g.lineTo(X + 2.8, 6.4); } objS(g, '#7dfcff', .9); }
  },
};
// the lands of the second campaign and the Depths
Object.assign(objPlatArt, {
  dune(g, w, th, n) {                               // woven flying rug
    for (const s of [0, 1]) for (let i = 0; i < 4; i++) { const X = s ? w - .4 : .4, Y = 1.4 + i * 1.7, d = s ? 1 : -1; g.lineCap = 'round'; objL(g, X, Y, X + d * 4, Y + 1.8, th.edge, 2.4); objL(g, X, Y, X + d * 4, Y + 1.8, '#ffe9b0', 1.1); }
    const top = () => { g.beginPath(); g.moveTo(0, .4); g.lineTo(w, .4); g.lineTo(w, 6.4); for (let i = n * 2; i > 0; i--) { const q = w / (n * 2); g.quadraticCurveTo((i - .5) * q, i % 2 ? 9.6 : 5.6, (i - 1) * q, 6.4); } g.closePath(); }; top(); objInk(g, objG(g, 0, 0, 0, 9, '#ff7a6a', '#d83a5a', '#8a1c4a'), th.edge); g.save(); top(); g.clip();
    g.fillStyle = '#ffd86a'; g.fillRect(0, 0, w, 1.7); g.fillStyle = '#1fb0a6'; g.fillRect(0, 1.7, w, 1.3); for (let i = 0; i < n * 2; i++) { const X = i * 8 + 4; objP(g, X, 3, X + 2.6, 5.4, X, 7.8, X - 2.6, 5.4); objF(g, i % 2 ? '#ffe9b0' : '#2fd6c8'); objP(g, X, 4.3, X + 1.2, 5.4, X, 6.5, X - 1.2, 5.4); objF(g, '#7a1840'); } g.fillStyle = 'rgba(60,10,40,.28)'; g.fillRect(0, 6.6, w, 4); g.restore(); objL(g, 1, .7, w - 1, .7, '#fff6d8', 1.1);
  },
  bog(g, w, th, n) {                                // broad lily pad with a flower
    for (let i = 0; i < n; i++) { const X = w * (i + .5) / n; g.beginPath(); g.moveTo(X, 5); g.quadraticCurveTo(X - 3 + (i % 2) * 6, 10, X, 15); g.lineCap = 'round'; objS(g, th.edge, 2.6); objS(g, '#6a9a4a', 1.2); }
    g.beginPath(); g.moveTo(-2, .6); g.quadraticCurveTo(w * .25, -.8, w * .5, -.4); g.quadraticCurveTo(w * .8, -.8, w + 2, .6); g.quadraticCurveTo(w - 2, 7.6, w * .55, 8.4); g.quadraticCurveTo(w * .1, 8, -2, .6); g.closePath(); objInk(g, objG(g, 0, 0, 0, 9, '#c8f884', '#6cc04c', '#2c6a3c'), th.edge); g.save(); g.clip(); for (let i = -n * 2; i <= n * 2; i++) { g.beginPath(); g.moveTo(w * .5 + i * 1.4, 0); g.quadraticCurveTo(w * .5 + i * 5, 3, w * .5 + i * 8, 9); objS(g, 'rgba(20,80,50,.45)', .9); } g.fillStyle = 'rgba(16,50,40,.25)'; g.fillRect(-4, 5, w + 8, 6); g.restore();
    g.lineCap = 'round'; objL(g, 2, .5, w - 2, .3, '#f0ffc0', 1.1); const X = w - 10; for (const a of [-1.05, -.5, 0, .5, 1.05]) { g.save(); g.translate(X, -.2); g.rotate(a); objE(g, 0, -3.2, 1.7, 3.3); objInk(g, Math.abs(a) > .9 ? '#ff8ab0' : '#ffc4d8', th.edge, 1.3); g.restore(); } objC(g, X, -1.6, 1.3); objF(g, '#ffe27a');
  },
  volt(g, w, th, n) {                               // hover plate with a neon rail
    for (const q of [.2, .8]) { objP(g, w * q - 5, 8, w * q + 5, 8, w * q + 3, 12, w * q - 3, 12); objInk(g, '#2a3260', th.edge, 1.8); objR(g, w * q - 2.4, 11, 4.8, 1.8, .8); objF(g, '#7af4ff'); }
    objP(g, 2, 0, w - 2, 0, w, 2, w - 2.6, 8.6, 2.6, 8.6, 0, 2); objInk(g, objG(g, 0, 0, 0, 9, '#5866a8', '#2c3568', '#171c40'), th.edge, 2.4); for (let i = 0; i < n; i++) { objR(g, i * 16 + 4, 4.4, 8, 2.4, 1); objF(g, '#0c1030'); for (let k = 0; k < 3; k++) { objR(g, i * 16 + 5 + k * 2.4, 5, 1.4, 1.2, .3); objF(g, (i + k) % 3 ? '#ff2fa0' : '#ffe04a'); } }
    objR(g, .6, -.7, w - 1.2, 2.2, 1.1); objInk(g, '#6af4ff', th.edge, 1.4); objL(g, 1.6, -.1, w - 1.6, -.1, '#ffffff', .9);
  },
  fair(g, w, th, n) {                               // showman's plank: candy stripes and light bulbs
    g.beginPath(); g.moveTo(0, 1); g.lineTo(w, 1); g.lineTo(w, 6); for (let i = n * 2; i > 0; i--) g.arc((i - .5) * 8, 6, 4, 0, Math.PI); g.closePath(); objInk(g, '#fff2dc', th.edge); g.save(); g.clip(); for (let i = 0; i < n * 2; i += 2) { g.fillStyle = '#ff4a6a'; g.fillRect(i * 8, 0, 8, 12); } g.fillStyle = 'rgba(70,10,50,.2)'; g.fillRect(0, 7, w, 6); g.restore();
    objR(g, -1, -.7, w + 2, 4.6, 2.2); objInk(g, objG(g, 0, -1, 0, 4, '#fff0a0', '#ffc23a', '#c87a1c'), th.edge); for (let i = 0; i < n * 2; i++) { objC(g, i * 8 + 4, 1.7, 1.35); objInk(g, i % 2 ? '#ffffff' : '#fff0a0', '#8a4a10', .9); }
  },
  ink(g, w, th, n) {                                // a fat old book lying flat
    g.beginPath(); g.moveTo(w * .78, 8); g.lineTo(w * .78, 14.6); g.lineTo(w * .78 + 2, 12.8); g.lineTo(w * .78 + 4, 14.6); g.lineTo(w * .78 + 4, 8); g.closePath(); objInk(g, '#e8483a', th.edge, 1.4);
    objR(g, 2, 1.6, w - 3, 6.4, 1.6); objInk(g, objG(g, 0, 1, 0, 8, '#fffaea', '#e8d2a0'), th.edge); for (let i = 0; i < 3; i++) objL(g, 4, 3.2 + i * 1.6, w - 2, 3.2 + i * 1.6, 'rgba(120,80,40,.45)', .5);
    objR(g, 0, 7, w + .6, 2.8, 1.2); objInk(g, '#3a52c8', th.edge, 1.8); objR(g, 0, -.7, w + .6, 3, 1.3); objInk(g, objG(g, 0, -1, 0, 3, '#7a94ff', '#3f5ae0'), th.edge, 1.8); g.beginPath(); g.moveTo(2.4, -.2); g.quadraticCurveTo(-4, 4.4, 2.4, 9.2); objS(g, th.edge, 4); objS(g, '#4a66f0', 2.2); for (const q of [.16, .84]) { objR(g, w * q - 1.6, -.6, 3.2, 2.6, .5); objF(g, '#ffd86a'); } objL(g, 3, -.1, w - 2, -.1, '#c8d4ff', .8);
  },
  astral(g, w, th, n) {                             // slab of moon rock with a constellation
    g.beginPath(); g.moveTo(0, 1); g.quadraticCurveTo(1, -.6, 4, -.6); g.lineTo(w - 4, -.6); g.quadraticCurveTo(w - 1, -.6, w, 1); g.quadraticCurveTo(w - 3, 8, w * .72, 9); g.quadraticCurveTo(w * .5, 13, w * .3, 9.4); g.quadraticCurveTo(3, 8, 0, 1); g.closePath(); objInk(g, objG(g, 0, 0, 0, 12, '#f4f8ff', '#a8b4dc', '#4c5688'), th.edge); g.save(); g.clip(); for (let i = 0; i < n * 2; i++) { const X = 5 + hash2(i, 5) * (w - 10), Y = 5 + hash2(i, 8) * 3, r = 1.2 + hash2(i, 4) * 1.4; objE(g, X, Y, r * 1.3, r * .8); objF(g, 'rgba(50,60,110,.5)'); objE(g, X, Y + .5, r * 1.1, r * .5); objF(g, 'rgba(240,246,255,.5)'); } g.restore();
    let px = 0, py = 0; for (let i = 0; i <= n * 2; i++) { const X = 4 + i * (w - 8) / (n * 2), Y = i % 2 ? 4.4 : 2.8; if (i) objL(g, px, py, X, Y, 'rgba(255,240,180,.8)', .6); px = X; py = Y; } for (let i = 0; i <= n * 2; i++) objSparkle(g, 4 + i * (w - 8) / (n * 2), i % 2 ? 4.4 : 2.8, i % 3 ? 1.6 : 2.4, '#fff3b0'); objL(g, 3, .2, w - 3, .2, '#ffffff', 1.1);
  },
  mirror(g, w, th, n) {                             // bevelled looking glass in a silver frame
    objP(g, 0, 1, 1.8, -.6, w - 1.8, -.6, w, 1, w - 4, 9.6, 4, 9.6); objInk(g, objG(g, 0, 0, w, 10, '#c8f4ff', '#e6d4ff', '#ffd2ec', '#d2fff0', '#c8dcff'), th.edge, 2.4); g.save(); g.clip(); for (let i = 0; i < n * 2; i++) { const X = i * 8 + 1; objP(g, X, 0, X + 3, 0, X - 1, 10, X - 4, 10); objF(g, 'rgba(255,255,255,.55)'); } g.fillStyle = 'rgba(60,60,140,.16)'; g.fillRect(0, 6, w, 5); g.restore(); g.lineWidth = 1; objP(g, 2.6, 3, w - 2.6, 3, w - 5, 8.4, 5, 8.4); objS(g, 'rgba(90,100,170,.6)', .8);
    objR(g, -.6, -1, w + 1.2, 2.6, 1.2); objInk(g, objG(g, 0, 0, w, 0, '#ffffff', '#c8d4f0', '#ffffff', '#b8c4e8', '#ffffff'), th.edge, 1.6); for (const q of [0, 1]) { objP(g, q * w, -3, q * w + 2.4, .3, q * w, 3.6, q * w - 2.4, .3); objInk(g, '#ff8ad8', th.edge, 1.4); }
  },
  sun(g, w, th, n) {                                // basalt cooling around molten gold
    objP(g, 0, 0, w, 0, w - 1, 5.6, w * .84, 9.6, w * .66, 7.8, w * .5, 11, w * .34, 7.8, w * .16, 9.6, 1, 5.6); objInk(g, objG(g, 0, 0, 0, 11, '#9a4a3c', '#5a2028', '#2c0a14'), th.edge, 2.4); g.save(); g.clip(); g.lineCap = g.lineJoin = 'round'; for (const [c, z] of [['#ff6a1a', 2.4], ['#ffd24a', 1.3], ['#fffbe0', .5]]) { g.beginPath(); g.moveTo(-2, 5); for (let i = 0; i <= n * 3; i++) g.lineTo(i * w / (n * 3), i % 2 ? 3.6 + hash2(i, 3) : 6.4 - hash2(i, 5)); for (let i = 1; i < n * 3; i += 3) { g.moveTo(i * w / (n * 3), 4); g.lineTo(i * w / (n * 3) + 3, 10); } objS(g, c, z); } g.restore();
    objR(g, -.6, -.8, w + 1.2, 2.6, 1.2); objInk(g, objG(g, 0, 0, w, 0, '#ffd24a', '#fffbe0', '#ffd24a', '#fffbe0', '#ffd24a'), th.edge, 1.6);
  },
  root(g, w, th, n) {                               // two roots braided under moss
    for (let i = 0; i < n * 2; i++) { const X = 4 + i * 8, l = 11 + hash2(i, 3) * 5; g.beginPath(); g.moveTo(X, 7); g.quadraticCurveTo(X + (hash2(i, 6) - .5) * 8, l - 2, X + (hash2(i, 9) - .5) * 5, l); g.lineCap = 'round'; objS(g, th.edge, 2.4); objS(g, '#8a6038', 1); }
    for (const [o, c, d] of [[0, '#8a5c34', '#c89058'], [Math.PI, '#a8723e', '#e0ac6c']]) { const p = () => { g.beginPath(); for (let X = 0; X <= w; X += 4) { const Y = 5.4 + Math.sin(X / 16 * Math.PI + o) * 2; X ? g.lineTo(X, Y) : g.moveTo(X, Y); } }; g.lineCap = g.lineJoin = 'round'; p(); objS(g, th.edge, 6.4); objS(g, c, 4.2); g.save(); g.translate(0, -1); p(); objS(g, d, 1); g.restore(); }
    objCap(g, -.6, w + .6, -.6, 3.6, n * 7, th.top, th.topHi, th.edge); for (let i = 0; i < n; i++) { const X = 7 + i * 16; objC(g, X, 9.6, 1.5); objInk(g, '#ffe9a0', th.edge, 1.2); }
  },
  geode(g, w, th, n) {                              // a sliced geode: rind outside, crystal inside
    g.beginPath(); g.moveTo(0, .6); g.bezierCurveTo(2, 9, w * .24, 12, w * .5, 12); g.bezierCurveTo(w * .76, 12, w - 2, 9, w, .6); g.closePath(); objInk(g, objG(g, 0, 0, 0, 12, '#9a7a9c', '#5c3a62', '#321a38'), th.edge); g.save(); g.clip(); g.translate(w / 2, 0); g.scale(.86, .74); g.translate(-w / 2, 0); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(2, 9, w * .24, 12, w * .5, 12); g.bezierCurveTo(w * .76, 12, w - 2, 9, w, 0); g.closePath(); objF(g, '#fff0fc'); g.scale(.95, .84); objF(g, objG(g, 0, 0, 0, 11, '#ff9af0', '#c048d0', '#6a1c8c')); g.restore();
    for (let i = 1; i < n * 4; i++) { const X = i * w / (n * 4), d = 1 - Math.abs(X / w - .5) * 1.2, h = (3 + hash2(i, 4) * 3) * d; objP(g, X - 2, 1.4, X, 1.4 + h, X + 2, 1.4); objF(g, i % 2 ? '#ffd0fa' : '#ff7ae8'); objP(g, X - 2, 1.4, X, 1.4 + h, X - .2, 1.4); objF(g, 'rgba(255,255,255,.65)'); } objR(g, -.4, -.8, w + .8, 2.5, 1.2); objInk(g, '#ffe6fc', th.edge, 1.6);
  },
  storm(g, w, th, n) {                              // copper deck riding a dark cloud
    const c = []; for (let i = 0; i <= n * 2; i++) c.push(3 + (w - 6) * i / (n * 2), 7.6 + (i % 2) * 1.5, 3.9 + hash2(i, 2) * 1.7); objPuff(g, c, '#b8c8e8', '#6c7ca4', '#38456a', th.edge);
    objR(g, 0, -.4, w, 5.8, 1.6); objInk(g, objG(g, 0, 0, 0, 6, '#a8f0d8', '#5ab8a0', '#2c6a6a'), th.edge); for (let i = 1; i < n * 2; i++) objL(g, i * 8, .6, i * 8, 5, 'rgba(14,50,60,.5)', .9); for (let i = 0; i < n * 2; i++) { objC(g, i * 8 + 4, 3.4, .8); objF(g, '#ffe84a'); } objL(g, 1.4, .1, w - 1.4, .1, '#f0fff8', 1);
  },
  magma(g, w, th, n) {                              // iron grille over a glowing bed
    objP(g, 1, 3, w - 1, 3, w - 5, 10.4, 5, 10.4); objInk(g, objG(g, 0, 3, 0, 11, '#ffe07a', '#ff7a1e', '#a81c0c'), th.edge); for (let i = 0; i <= n * 3; i++) { const X = 1 + i * (w - 2) / (n * 3), k = (X - w / 2) / w * 8; objL(g, X, 3, X - k, 10.4, th.edge, 2.2); objL(g, X, 3, X - k, 10.4, '#5a3a40', .9); }
    objR(g, 3, 9, w - 6, 2.2, 1); objInk(g, '#3a2228', th.edge, 1.6); objR(g, -.8, -.6, w + 1.6, 4.2, 1.4); objInk(g, objG(g, 0, 0, 0, 4, '#c8a8a0', '#7a5a5c', '#4a3038'), th.edge); for (let i = 0; i <= n; i++) { objC(g, Math.min(w - 2.4, Math.max(2.4, i * 16)), 1.8, .9); objF(g, '#ffd98a'); }
  },
  trench(g, w, th, n) {                             // whale rib crusted with living lights
    g.beginPath(); g.moveTo(-1, 2); g.quadraticCurveTo(-2, -1.6, 3, -.6); g.lineTo(w - 3, -.6); g.quadraticCurveTo(w + 2, -1.6, w + 1, 2); g.quadraticCurveTo(w + 2, 6.6, w - 3, 5.8); g.quadraticCurveTo(w * .5, 10.4, 3, 5.8); g.quadraticCurveTo(-2, 6.6, -1, 2); g.closePath(); objInk(g, objG(g, 0, 0, 0, 9, '#eafcff', '#9cc4d4', '#3c6480'), th.edge); g.save(); g.clip(); for (let i = 1; i < n * 2; i++) objL(g, i * 8, 2, i * 8 + 1, 9, 'rgba(20,60,90,.4)', 1); g.restore();
    for (let i = 0; i < n; i++) { const X = 8 + i * 16, l = 5 + hash2(i, 3) * 3; objL(g, X, 7, X, 7 + l, th.edge, 2); objL(g, X, 7, X, 7 + l, '#3a8ca0', .9); objC(g, X, 7.6 + l, 1.9); objInk(g, i % 2 ? '#ff9af0' : '#c8ff7a', th.edge, 1.4); objC(g, X - .5, 7.1 + l, .6); objF(g, '#ffffff'); } objL(g, 2.6, .3, w - 2.6, .3, '#ffffff', 1);
  },
  cellar(g, w, th, n) {                             // cask staves bound in iron
    objR(g, 0, 0, w, 9.6, 2.6); objInk(g, objG(g, 0, 0, 0, 10, '#c89a64', '#8a6038', '#4a2f1c'), th.edge); for (const Y of [3.2, 6.2]) objL(g, 1, Y, w - 1, Y, 'rgba(40,20,8,.6)', .9); for (let i = 0; i < n * 2; i++) { const X = 4 + hash2(i, 3) * (w - 14); objL(g, X, 1.7 + (i % 3) * 3, X + 4, 1.7 + (i % 3) * 3, 'rgba(255,220,160,.35)', .7); }
    for (const q of [.14, .5, .86]) { objR(g, w * q - 2, -.7, 4, 11, 1); objInk(g, objG(g, 0, 0, 0, 10, '#a8b49a', '#5c6a54', '#343e32'), th.edge, 1.7); objC(g, w * q, 2, .8); objC(g, w * q, 7.8, .8); objF(g, '#d8e8b8'); } objL(g, 3, .4, w * .5 - 3, .4, '#f0d0a0', .8); objL(g, w * .5 + 3, .4, w - 3, .4, '#f0d0a0', .8);
  },
  glacier(g, w, th, n) {                            // old deep ice with light caught inside
    objP(g, 0, 1, 2.4, -.6, w - 2.4, -.6, w, 1, w - 2, 7, w * .74, 9, w * .6, 13, w * .46, 9.4, w * .24, 11, 2, 7); objInk(g, objG(g, 0, 0, 0, 13, '#e8ffff', '#6ad0f4', '#1c6ab4', '#0c3a78'), th.edge, 2.4); g.save(); g.clip(); for (let i = 0; i < n * 2; i++) { const X = i * 8 + hash2(i, 2) * 5; objP(g, X, 1, X + 4, 1, X + 1, 13, X - 2, 11); objF(g, `rgba(255,255,255,${i % 2 ? .3 : .16})`); } for (let i = 0; i < n * 3; i++) { objC(g, 3 + hash2(i, 7) * (w - 6), 3 + hash2(i, 9) * 6, .5 + hash2(i, 4) * .7); objF(g, 'rgba(255,255,255,.75)'); } g.restore(); objR(g, .4, -.9, w - .8, 2.4, 1.2); objInk(g, '#ffffff', th.edge, 1.5);
  },
  nul(g, w, th, n) {                                // a line of white that forgot what it was drawn for
    for (const [c, o] of [['#ff2a5a', -1.4], ['#2affd8', 1.4]]) { objR(g, o, .6, w, 7.6, .6); objF(g, c); } objR(g, 0, 0, w, 8, .6); objInk(g, '#0e0e16', '#000000', 2.4); objR(g, .8, .8, w - 1.6, 6.4, .3); objS(g, '#f0f0ff', 1.3); for (let i = 0; i < n * 4; i++) if (hash2(i, 3) < .62) { const X = 3 + i * 4, Y = 2.6 + Math.floor(hash2(i, 5) * 3) * 1.5; g.fillStyle = hash2(i, 9) < .3 ? '#ff2a5a' : hash2(i, 9) < .5 ? '#2affd8' : '#8a8aa8'; g.fillRect(X, Y, 2.4, 1); }
    for (let i = 0; i < n * 2; i++) { const X = hash2(i, 11) * (w - 3); g.fillStyle = '#f0f0ff'; g.fillRect(X, 9 + hash2(i, 12) * 3, 1.8, 1.2); } g.fillStyle = '#ffffff'; g.fillRect(0, -.5, w, 1.7);
  },
});
const OBJ_SHEEN = ['cave', 'void', 'geode', 'mirror', 'glacier', 'astral', 'volt', 'sun'];     // polished: a glint runs along them
// moving parts behind a slab: (g, x, y, w, n, t, th, vx, vy)
const objPlatLive = {
  volt(g, x, y, w, n, t) { for (const q of [.2, .8]) { const h = 9 + Math.sin(t * 31 + q * 9) * 1.6; g.globalAlpha = .75; objP(g, x + w * q - 2.6, y + 12, x + w * q + 2.6, y + 12, x + w * q, y + 12 + h); objF(g, '#3ad8ff'); objP(g, x + w * q - 1.2, y + 12, x + w * q + 1.2, y + 12, x + w * q, y + 12 + h * .6); objF(g, '#ffffff'); g.globalAlpha = 1; } },
  dune(g, x, y, w, n, t) { g.globalAlpha = .5; for (let i = 0; i < n; i++) { const q = (t * .7 + i * .37) % 1; objSparkle(g, x + 6 + i * 16 + Math.sin(q * 5) * 3, y + 10 + q * 10, 2 * Math.sin(q * Math.PI), '#ffe9a8'); } g.globalAlpha = 1; },
  bog(g, x, y, w, n, t) { for (let i = 0; i < 2; i++) { const q = (t * .5 + i * .5) % 1; g.globalAlpha = Math.sin(q * Math.PI) * .7; objC(g, x + w * (.3 + i * .4), y + 16 + q * 7, 1); objF(g, '#b8ffb0'); } g.globalAlpha = 1; },
  mirror(g, x, y, w, n, t) { const S = spr('mrbeam', 40, 22, g => { const q = objG(g, 0, 0, 40, 0, 'rgba(255,120,200,0)', 'rgba(255,160,220,.5)', 'rgba(255,240,160,.5)', 'rgba(140,255,220,.5)', 'rgba(140,180,255,.5)', 'rgba(140,180,255,0)'); objP(g, 12, 0, 28, 0, 40, 22, 0, 22); g.fillStyle = q; g.fill(); g.globalCompositeOperation = 'destination-in'; g.fillStyle = objG(g, 0, 0, 0, 22, '#000', 'rgba(0,0,0,0)'); g.fillRect(0, 0, 40, 22); }, .5); g.globalAlpha = .7 + .2 * Math.sin(t * 2); put(g, S, x + w / 2 - w * .5, y + 8, w / 40, 1); g.globalAlpha = 1; },
  nul(g, x, y, w, n, t) { const k = Math.floor(t * 11); if (hash2(k, 5) < .16) { g.fillStyle = hash2(k, 2) < .5 ? '#ff2a5a' : '#2affd8'; g.fillRect(x - 5 + hash2(k, 7) * 8, y + 2 + hash2(k, 4) * 5, w, 1.6); } },
};
// faint dotted track with end stops
const objDash = [.1, 5], objNoDash = [];
function objRail(g, e, K, ends) {
  const ax = e.bx + e.w / 2, ay = e.by + 5, bx = ax + e.dx, by = ay + e.dy, dk = objDark(K); g.strokeStyle = dk ? THEMES[K].glow : '#ffffff'; g.globalAlpha = dk ? .34 : .6; g.lineWidth = 1.7; g.lineCap = 'round';
  g.setLineDash(objDash); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash(objNoDash); if (ends) { g.lineWidth = 1.2; g.beginPath(); g.arc(ax, ay, 3, 0, TAU); g.moveTo(bx + 3, by); g.arc(bx, by, 3, 0, TAU); g.stroke(); } g.globalAlpha = 1;
}
const objMiniCog = K => spr('mcog' + K, 13, 13, g => { g.translate(6.5, 6.5); objCog(g, 8, 4, 5.6); objInk(g, '#d9a442', THEMES[K].edge, 1.8); objC(g, 0, 0, 2.6); objF(g, '#8a5a24'); objC(g, 0, 0, 1.2); objF(g, '#ffe9a8'); });
DRAW.plat = (g, e, W, x, y, t) => {
  const K = objTK(W), B = objPlatArt[K] ? K : objKin(K), th = THEMES[K], n = e.n || 3, w = e.w || 48, m = e.mode;
  if (m === 'sin' && (e.dx || e.dy) || m === 'ride' || m === 'loop') objRail(g, e, K, m !== 'loop');
  if (m === 'loop' && e.fade !== undefined) { const f = clamp(e.fade, 0, 1); if (f < .02) return; g.globalAlpha = f; }
  const vx = e.px === undefined ? 0 : e.x - e.px, vy = e.py === undefined ? 0 : e.y - e.py;
  if (!objLite) light(x + w / 2, y + 5, w * .5 + 22, th.bodyHi, .5);
  // living parts behind the slab
  if (objPlatLive[B]) objPlatLive[B](g, x, y, w, n, t, th, vx, vy);
  else if (B === 'sky') for (const s of [0, 1]) { const X = x + (s ? w : 0), d = s ? 1 : -1; g.beginPath(); g.moveTo(X, y + 2); for (let i = 1; i <= 4; i++) g.lineTo(X + d * i * 2.2 - vx * i * 5 + Math.sin(t * 5 - i + s) * i * .5, y + 2 + i * 3 - vy * i * 4 + Math.sin(t * 6 - i * 1.1) * 1.2); g.lineCap = g.lineJoin = 'round'; objS(g, th.edge, 3); objS(g, '#6ff0e0', 1.4); }
  else if (B === 'forge' && !e.gear) { const c = spr('chn', 6, 34, g => { for (let i = 0; i < 6; i++) { g.globalAlpha = Math.min(1, (i + 1) / 5); objR(g, i % 2 ? 2.2 : 1.2, i * 5.4 + 1, i % 2 ? 1.6 : 3.6, 6.4, 1.6); objS(g, '#0d080a', 2.4); objS(g, '#98a2b2', 1.1); } }); put(g, c, x + 1, y - 32); put(g, c, x + w - 7, y - 32); }
  else if (B === 'void') { const s = spr('vshard', 6, 7, g => { objP(g, 3, 6.2, 1, 2.4, 3, .8, 5, 2.4); objInk(g, '#7a4ac0', '#050208', 1.4); }); for (let i = 0; i < n; i++) put(g, s, x + 6 + i * (w - 18) / Math.max(1, n - 1), y + 12 + Math.sin(t * 2 + i * 1.9) * 1.6 + (i % 2) * 2); }
  if (e.gear) { objC(g, x + w / 2, y + 9, 4); objInk(g, th.bodyHi, th.edge, 2); objC(g, x + w / 2, y + 10, 1.4); objF(g, th.edge); }
  put(g, spr('plat' + K + n, w + 12, 26, g => { g.translate(6, 6); objPlatArt[B](g, w, th, n); }), x - 6, y - 6);
  if (B === 'clock') { const c = objMiniCog(K); for (const s of [0, 1]) { g.save(); g.translate(x + (s ? w - 1 : 1), y + 6); g.rotate((x + y) * .12 * (s ? 1 : -1) + t * .6 * (s ? 1 : -1)); putC(g, c, 0, 0); g.restore(); } }
  else if (OBJ_SHEEN.includes(B)) { const q = (t * .45 + (e.id || 0) * .37) % 1; if (q < .5) { g.globalAlpha *= Math.sin(q * TAU) * .8; objR(g, x + 2 + q * 2 * (w - 12), y - .4, 8, 1.6, .8); objF(g, '#ffffff'); g.globalAlpha = m === 'loop' && e.fade !== undefined ? clamp(e.fade, 0, 1) : 1; } }
  // purpose badge: ride = arrow that lights up, drop = sinking chevron
  if (m === 'ride' || m === 'drop') {
    const on = m === 'ride' ? e.st === 1 : (e.vy || 0) > 4, a = m === 'drop' ? Math.PI / 2 : Math.atan2(e.dy, e.dx); g.save(); g.translate(x + w / 2, y + 5.6); objC(g, 0, 0, 4.4); objInk(g, on ? OBJ_CY[1] : '#123a55', '#04121f', 1.8);
    g.rotate(a); g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-.9, -2.1); g.lineTo(1.5, 0); g.lineTo(-.9, 2.1); objS(g, on ? '#ffffff' : OBJ_CY[1], 1.5); g.restore(); if (on) objGlow(g, x + w / 2, y + 5, 15, OBJ_CY[1], .5);
  }
};
// big wheel behind its orbiting platforms
DRAW.gear = (g, e, W, x, y, t) => {
  const K = objTK(W), th = THEMES[K], R = e.r || 48, n = e.n || 4, D = R * 2 + 18;
  const Q = objKin(K), wood = Q === 'vale' || Q === 'sky' || Q === 'frost', b0 = Q === 'clock' ? '#9a7434' : Q === 'forge' ? '#5d6472' : Q === 'reef' ? '#3f8a8c' : Q === 'cave' ? '#5a4ab0' : Q === 'void' ? '#4a2f7a' : '#a57448', b = Q === K ? b0 : mix(b0, th.bodyHi, .55);
  const S = spr('gear' + K + R + n, D, D, g => {
    g.translate(D / 2, D / 2); const li = mix(b, '#ffffff', .28), da = mix(b, th.edge, .55), nt = Math.round(R / 3.6), G = objG(g, 0, -R, 0, R, li, b, da);
    // rim ring with teeth, hole punched, then spokes and hub
    objCog(g, nt, R + 1, R + 6.5); g.arc(0, 0, R - 9, 0, TAU, true); objInk(g, G, th.edge, 2.4);
    objC(g, 0, 0, R - 1.6); objS(g, da, 1.2); objC(g, 0, 0, R - 6.8); objS(g, li, .8);
    for (let k = 0; k < n; k++) { g.save(); g.rotate(k / n * TAU); objP(g, 6, -4.6, R - 8, -2.8, R - 8, 2.8, 6, 4.6); objInk(g, b, th.edge, 2.2); objP(g, 6, -3.4, R - 8, -2, R - 8, -.4, 6, -.6); objF(g, li); objC(g, R - 4.2, 0, 1.9); objInk(g, li, da, 1); g.restore(); }
    for (let k = 0; k < nt; k++) { const a = (k + .8) / nt * TAU; objC(g, Math.cos(a) * (R - 4.2), Math.sin(a) * (R - 4.2), .8); objF(g, da); }
    objC(g, 0, 0, 11); objInk(g, G, th.edge, 2.4); objC(g, 0, 0, 7.4); objF(g, da); objCog(g, 6, 4, 5.4); objF(g, wood ? '#e8c48a' : li); objC(g, 0, 0, 2); objF(g, th.edge);
  }, .8);
  g.translate(x + 8, y + 8); g.rotate(W.t * (e.sp || 0)); putC(g, S, 0, 0);
};
// brittle ledge
const objCrumArt = (g, K, w, n) => {
  const th = THEMES[K], b = { vale: '#e2c391', cave: '#9d8be0', sky: '#f6dcc0', forge: '#8c8088', reef: '#cfe6d8', clock: '#c9a878', frost: '#cfe4fa', void: '#8a74b4' }[K] || mix(th.bodyHi, mix(th.top, '#ffffff', .5), .45), da = mix(b, th.edge, .55), hi = mix(b, '#ffffff', .55);
  for (let i = 0; i < n * 2; i++) { const X = 4 + i * 8 + hash2(i, 1) * 3, d = 10 + hash2(i, 2) * 4; objP(g, X - 2.5, 7, X + 2.5, 7, X + (hash2(i, 3) - .5) * 3, d); objInk(g, da, th.edge, 1.6); }
  g.beginPath(); g.moveTo(0, 1.4); g.lineTo(1.4, 0); g.lineTo(w - 1.4, 0); g.lineTo(w, 1.4); g.lineTo(w - .8, 7); for (let i = n * 4 - 1; i > 0; i--) g.lineTo(i * 4 + (hash2(i, 4) - .5) * 2, 7.6 + (i % 2 ? 1.6 : -.7)); g.lineTo(.8, 7); g.closePath(); objInk(g, objG(g, 0, 0, 0, 9, hi, b, da), th.edge);
  objL(g, 2, .9, w - 2, .9, '#ffffff', 1); g.lineJoin = 'round'; g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const X = i * 16 + 8; g.beginPath(); g.moveTo(X - 1, 0); g.lineTo(X + 1.4, 2.8); g.lineTo(X - 1.2, 4.6); g.lineTo(X + .6, 8); g.moveTo(X + 1.4, 2.8); g.lineTo(X + 4.6, 4.2); g.moveTo(X - 1.2, 4.6); g.lineTo(X - 4.6, 5.8); if (i) { g.moveTo(i * 16, 0); g.lineTo(i * 16 - .8, 4); g.lineTo(i * 16 + .6, 8); } objS(g, th.edge, 1); }
};
DRAW.crumble = (g, e, W, x, y, t) => {
  const K = objTK(W), th = THEMES[K], n = e.n || 1, w = e.w || 16, st = e.st | 0, S = spr('crum' + K + n, w + 6, 20, g => { g.translate(3, 3); objCrumArt(g, K, w, n); });
  if (st === 2 || e.off) { const k = (e.tm || 0) / .55; if (k > 1) return; for (let i = 0; i < n * 2; i++) { g.save(); g.globalAlpha = 1 - k; g.translate(x + i * 8 + 4 + (i % 2 ? 1 : -1) * k * 7, y + 4 + hash2(i, 5) * k * 14); g.rotate((hash2(i, 6) - .5) * k * 4); g.beginPath(); g.rect(-4, -4, 8, 10); g.clip(); put(g, S, -i * 8 - 7, -7); g.restore(); } return; }
  const born = objSince(W, e, st === 2 ? 1 : 0);
  if (st === 1) {
    const k = clamp((e.tm || 0) / (e.hold || .55), 0, 1), a = .35 + k * .9; g.translate(Math.sin(t * 74) * a, Math.sin(t * 61) * a * .5);
    for (let i = 0; i < n * 3; i++) { const q = (t * 2.6 + hash2(i, 8)) % 1; g.globalAlpha = (1 - q) * k; objR(g, x + hash2(i, 9) * w, y + 8 + q * 16, 2, 2, .6); objF(g, mix(th.bodyHi, '#ffffff', .3)); } g.globalAlpha = 1;
  }
  if (!objLite) light(x + w / 2, y + 5, w * .5 + 20, th.bodyHi, .4);
  if (born < .25) { const k = born / .25; g.globalAlpha = k; g.translate(x + w / 2, y + 4); g.scale(.6 + .4 * k, .6 + .4 * k); g.translate(-x - w / 2, -y - 4); }
  put(g, S, x - 3, y - 3);
};
// frost-shot ice raft
DRAW.floe = (g, e, W, x, y, t) => {
  const tm = e.tm || 0, k = Math.min(1, tm / .2), old = clamp((tm - 5) / 2, 0, 1);
  const S = spr('floe', 52, 20, g => { g.translate(4, 4); objP(g, 0, 1, 3, -.6, 41, -.6, 44, 1, 40, 6, 33, 7.4, 28, 12, 20, 8, 13, 10, 5, 6.4); objInk(g, objG(g, 0, 0, 0, 12, '#ffffff', '#9deaff', '#3d9fdc'), '#12406e'); objP(g, 3, -.4, 41, -.4, 43, 1, 38, 2.6, 6, 2.6, 1, 1); objF(g, '#ffffff'); objP(g, 8, 3.4, 16, 3.4, 13, 8.6, 9, 6); objF(g, 'rgba(255,255,255,.45)'); objP(g, 28, 3.4, 33, 3.4, 30, 9); objF(g, 'rgba(255,255,255,.4)'); });
  g.translate(x + 22 + (old > .4 ? Math.sin(t * 60) * old * .7 : 0), y + 4); g.rotate(Math.sin(t * 1.8) * .025); g.scale(k, k); put(g, S, -26, -8);
  if (old > 0) { g.beginPath(); g.moveTo(-8, -4); g.lineTo(-5, 0); g.lineTo(-9, 4); g.moveTo(9, -4); g.lineTo(6, 0); g.lineTo(11, 3); g.moveTo(-5, 0); g.lineTo(0, 1.6); g.globalAlpha = old; objS(g, '#1a5a94', 1); }
};

// ---------------------------------------------------------------- movement helpers (cyan)
DRAW.spring = (g, e, W, x, y, t) => {
  const K = objTK(W), th = THEMES[K], tm = Math.max(0, e.tm || 0), p = tm > 0 ? 1 - tm / .35 : 1, k = tm > 0 ? p < .18 ? 1 - p / .18 * .5 : 1 + Math.sin((p - .18) * 15) * .55 * Math.pow(1 - p, 1.2) : 1 + Math.sin(t * 3 + (e.id || 0)) * .025;
  const S = spr('drum' + K, 24, 20, g => {                 // squat resonant drum: glass-cyan body, brass hoops, taut skin
    g.translate(12, 17); g.beginPath(); g.moveTo(-6, -9); g.quadraticCurveTo(-9.4, -4.5, -7, 0); g.lineTo(7, 0); g.quadraticCurveTo(9.4, -4.5, 6, -9); g.closePath(); objInk(g, objG(g, -8, 0, 8, 0, '#9af6ff', '#2ab8e4', '#0f5f9c'), th.edge);
    g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= 6; i++) g[i ? 'lineTo' : 'moveTo'](-7 + i * 14 / 6, i % 2 ? -2.6 : -7.4); objS(g, '#eaffff', 1.1);
    objR(g, -8, -2.4, 16, 2.9, 1.3); objInk(g, objG(g, -8, 0, 8, 0, '#ffe9a0', '#e2a93c', '#8a5a20'), th.edge, 1.6);
    objE(g, 0, -10, 8.4, 2.9); objInk(g, objG(g, 0, -13, 0, -7, '#ffe9a0', '#d99a34'), th.edge); objE(g, 0, -10.6, 7, 2.1); objF(g, objG(g, 0, -13, 0, -8, '#ffffff', '#7df6ff')); objE(g, -1.6, -11.1, 3.2, .7, -.1); objF(g, '#ffffff');
  });
  g.translate(x + 8, y + 12); if (e.vx0) g.rotate(clamp(e.vx0 / 260, -1, 1) * .5);
  const q = (t * .9) % 1; if (!tm) { g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 2; i++) { const a = (q + i * .5) % 1, Y = -16 - a * 9; g.globalAlpha = Math.sin(a * Math.PI) * .75; g.beginPath(); g.moveTo(-3.4, Y + 2.4); g.lineTo(0, Y); g.lineTo(3.4, Y + 2.4); objS(g, OBJ_CY[1], 1.5); } g.globalAlpha = 1; }
  put(g, S, -12 * (2 - k) ** .6, -17 * k, (2 - k) ** .6, k); objGlow(g, 0, -11 * k, 13 + tm * 40, OBJ_CY[1], .35 + tm * 1.4); objLight(x + 8, y + 4, 34, OBJ_CY[1], .5);
};
DRAW.orb = (g, e, W, x, y, t) => { objTK(W);
  const tm = Math.max(0, e.tm || 0), on = tm <= 0, cx = x + 7, cy = y + 7 + Math.sin(t * 2.4 + (e.id || 0)) * 1.4, back = objSince(W, e, on ? 1 : 0);
  if (!on) {                                               // spent: a thin ring that refills
    g.globalAlpha = .5; objC(g, cx, cy, 6); objS(g, '#0a2438', 3); objS(g, '#7ab6c8', 1.1); g.globalAlpha = .9; g.beginPath(); g.arc(cx, cy, 6, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - tm / 2.6)); g.lineCap = 'round'; objS(g, OBJ_CY[1], 1.6); objC(g, cx, cy, 1.4); objF(g, OBJ_CY[1]); return;
  }
  const S = spr('orb', 18, 18, g => { g.translate(9, 9); objC(g, 0, 0, 6.4); objInk(g, objRG(g, -1.8, -2.4, 9, '#ffffff', '#8bf8ff', '#22b4e6', '#0a4f9a'), '#062a4a'); g.lineCap = g.lineJoin = 'round'; for (const q of [-2.4, 1]) { g.beginPath(); g.moveTo(q, -2.6); g.lineTo(q + 2.4, 0); g.lineTo(q, 2.6); objS(g, '#08406e', 2.6); objS(g, '#ffffff', 1.4); } objE(g, -2.4, -3.8, 2, 1, -.5); objF(g, 'rgba(255,255,255,.9)'); });
  const pop = back < .3 ? 1 + Math.sin(back / .3 * Math.PI) * .35 : 1; objGlow(g, cx, cy, 19 * pop, OBJ_CY[1], .5 + .12 * Math.sin(t * 5)); g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const a = t * 2.2 + i * TAU / 3; g.beginPath(); g.ellipse(cx, cy, 9.6, 9.6, 0, a, a + 1.15); objS(g, '#062a4a', 2.6); objS(g, '#c9fdff', 1.3); }
  putC(g, S, cx, cy, pop); objLight(cx, cy, 46, OBJ_CY[1], .7);
};
// trumpet-flower comet cannon
DRAW.launcher = (g, e, W, x, y, t) => {
  const K = objTK(W), th = THEMES[K], vx = e.vx0 === undefined ? 260 : e.vx0, vy = e.vy0 === undefined ? -420 : e.vy0, a = Math.atan2(vy, vx), tm = e.tm || 0, load = tm > .68, p = load ? (1 - tm) / .32 : tm > .3 ? (tm - .3) / .38 : 0;
  const cx = x + 12, cy = y + 13, k = load ? 1 - .28 * Math.sin(p * Math.PI * .5) : 1 + p * .3 * Math.cos((1 - p) * 14);
  if (!load) for (let i = 1; i < 9; i++) { const q = i * .055 + (t * .06 % .055), X = cx + vx * q, Y = cy + vy * q + 400 * q * q; g.globalAlpha = (1 - i / 9.5) * .75; objC(g, X, Y, 1.5 - i * .1); objF(g, OBJ_CY[1]); } g.globalAlpha = 1;
  const pet = { vale: '#ff86ad', cave: '#ff7ce6', sky: '#ff9b70', forge: '#ffc64a', reef: '#ff8fce', clock: '#ffcf6a', frost: '#ffb0dc', void: '#ff6a9c' }[K] || mix(th.acc2, '#ff86c0', .35);
  const B = spr('lnB' + K, 40, 34, g => {                  // barrel, pointing right, pivot at 14,17
    g.translate(14, 17); g.beginPath(); g.moveTo(-8, -4.4); g.quadraticCurveTo(2, -7.6, 8, -6.2); g.lineTo(8, 6.2); g.quadraticCurveTo(2, 7.6, -8, 4.4); g.quadraticCurveTo(-12, 0, -8, -4.4); objInk(g, objG(g, 0, -7, 0, 7, '#a9f8ff', '#2fb6df', '#0f4f8e'), th.edge); objR(g, -5.4, -6, 3, 12, 1.2); objInk(g, objG(g, 0, -6, 0, 6, '#ffe9a0', '#d99a34', '#7a4a18'), th.edge, 1.4);
    g.beginPath(); g.moveTo(7, -4.2); g.quadraticCurveTo(11, -4.4, 14, -6.4); g.lineTo(14, 6.4); g.quadraticCurveTo(11, 4.4, 7, 4.2); g.closePath(); objInk(g, objG(g, 0, -5, 0, 5, '#fff0a8', '#ffc83e', '#c87a1c'), th.edge);
    // ring of petals seen three-quarter on, far side first, then the glowing throat
    for (const i of [3, 4, 2, 5, 1, 6, 0]) { const q = i / 7 * TAU, cx = Math.cos(q), cy = Math.sin(q); g.save(); g.translate(15 + cx * 1.6, cy * 4); g.transform(cx * .62, cy, -cy * .62, cx, 0, 0); g.beginPath(); g.moveTo(0, -3); g.bezierCurveTo(4, -6, 9.6, -4.4, 9.8, 0); g.bezierCurveTo(9.6, 4.4, 4, 6, 0, 3); g.closePath(); objInk(g, objG(g, 0, 0, 10, 0, mix(pet, '#5a1040', .42), pet, mix(pet, '#ffffff', .6)), th.edge, 2); objL(g, 2, 0, 7, 0, 'rgba(255,255,255,.5)', .8); g.restore(); }
    objE(g, 15.6, 0, 3.2, 4.9); objInk(g, '#ffe07a', th.edge, 1.7); objE(g, 16, 0, 2.1, 3.6); objF(g, '#0b2444'); objE(g, 16.3, 0, 1.3, 2.4); objF(g, '#4ff0ff');
  });
  const F = spr('lnF' + K, 26, 14, g => { g.translate(13, 12); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -1); g.quadraticCurveTo(s * 7, -9, s * 11.6, -5); g.quadraticCurveTo(s * 9, 0, 0, 0); objInk(g, objG(g, 0, -8, 0, 0, '#a8ea6a', '#3f8f48'), th.edge, 1.8); objL(g, s * 1.5, -1.4, s * 8.6, -4.6, 'rgba(255,255,255,.4)', .8); } objR(g, -6, -3.4, 12, 4.4, 2); objInk(g, objG(g, 0, -4, 0, 1, th.bodyHi, th.bodyLo), th.edge); });
  g.save(); g.translate(cx + (load ? Math.sin(t * 80) * p * .9 : 0), cy); const f = Math.cos(a) < 0; g.rotate(a); g.scale(k, (f ? -1 : 1) * (2 - k)); put(g, B, -14, -17); const q = load ? 1 : .5 + .3 * Math.sin(t * 5); objGlow(g, 17, 0, load ? 10 + p * 16 : 9, OBJ_CY[1], q); g.restore();
  put(g, F, cx - 13, y + 24 - 12); objLight(cx, cy, 44, OBJ_CY[1], .6);
};

// ---------------------------------------------------------------- living things
DRAW.bud = (g, e, W, x, y, t) => {                          // sleepy bloom bud: stomp it and the world flowers
  const K = objTK(W), th = THEMES[K], bt = W.bloomT || 0, hit = Math.max(0, e.tm || 0), o = objEase(W, e, bt > 0 ? bt < 1.6 ? .55 + .3 * Math.sin(t * 16) : 1 : 0, 9), cx = x + 8, by = y + 14, sq = hit > .25 ? 1 - (hit - .25) * 1.6 : 1 + Math.sin(t * 2.2 + (e.id || 0)) * .04;
  const pt = (nm, a, b) => spr('budp' + nm, 11, 15, g => { g.translate(5.5, 14); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-6.4, -4, -5, -11, 0, -12.6); g.bezierCurveTo(5, -11, 6.4, -4, 0, 0); objInk(g, objG(g, 0, 0, 0, -12, a, b, '#fff0f6'), '#5a1238', 1.9); g.beginPath(); g.moveTo(0, -1.5); g.quadraticCurveTo(-.7, -6, 0, -9.6); objS(g, 'rgba(255,255,255,.5)', .8); });
  const P1 = pt('a', '#e0408c', '#ff86b8'), P2 = pt('b', '#b82a78', '#ff6aa8');
  put(g, spr('budl' + K, 24, 10, g => { g.translate(12, 9); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(s * 3, -7, s * 9, -7.4, s * 10.8, -3.6); g.bezierCurveTo(s * 8, -.2, s * 4, .4, 0, 0); objInk(g, objG(g, 0, -7, 0, 0, '#b8f27a', '#4aa548'), th.edge, 1.8); objL(g, s * 1.6, -1, s * 8, -4, 'rgba(20,80,30,.5)', .8); } }), cx - 12, by - 9);
  g.save(); g.translate(cx, by - 1.5); g.scale(2 - sq, sq); objGlow(g, 0, -8, 17 + o * 13, '#ff9ad0', .3 + .15 * Math.sin(t * 3) + o * .4);
  const pd = (S, a, s) => { g.save(); g.rotate(a); put(g, S, -5.5 * s, -14 * s, s); g.restore(); };
  if (o > .3) { pd(P2, -1.5 * o, .95); pd(P2, 1.5 * o, .95); } pd(P2, -.75 * o - .06, 1); pd(P2, .75 * o + .06, 1); if (o > .12) { objFlame(g, 0, -4, 7 * o, 13 * o, t, ['#ff9a3c', '#ffd84a', '#fffbe0']); } pd(P1, -.34 - .95 * o, .86); pd(P1, .34 + .95 * o, .86);
  if (o < .55) { g.globalAlpha = 1 - o / .55; put(g, P1, -5.5 * .92, -14 * .92, .92); g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 1.9, -6.3, 1.05, .2, Math.PI - .2); objS(g, '#5a1238', .85); } g.beginPath(); g.arc(0, -4.5, .8, .3, Math.PI - .3); objS(g, '#5a1238', .7); g.globalAlpha = 1; }
  else { objE(g, 0, -3.6, 4.4, 3.2); objInk(g, '#ffd84a', '#8a4408', 1.4); g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 1.6, -3.4, .95, Math.PI + .2, -.2); objS(g, '#5a2a08', .85); } }
  g.restore(); if (hit <= 0 && bt <= 0) objHint(g, cx, y - 10, 1, t, .5); objLight(cx, by - 8, 26 + o * 40, '#ff9ad0', .4 + o * .4);
};
// lantern head shared by checkpoint and lamps: glass box 12×15 hanging from its top centre
const objLant = (K, lit) => { const th = THEMES[K]; return spr('lant' + K + lit, 18, 22, g => {
  const Q = objKin(K), m = Q === 'vale' || Q === 'sky' ? ['#e6b46c', '#a8693c', '#643619'] : Q === 'clock' || Q === 'reef' ? ['#ffe59a', '#c8923a', '#70461c'] : Q === 'frost' ? ['#e8f6ff', '#8fb6dc', '#4a6ea6'] : ['#b9b2cc', '#6a6284', '#38304e']; g.translate(9, 2);
  objC(g, 0, 1, 1.7); objS(g, th.edge, 2.6); objS(g, m[0], 1.2); objP(g, -6.4, 6, -3, 2.4, 3, 2.4, 6.4, 6); objInk(g, objG(g, 0, 2, 0, 6, m[0], m[1]), th.edge);
  objR(g, -5, 6, 10, 9.4, 2.4); objInk(g, lit ? objRG(g, 0, 11, 8, '#fff6c8', '#ffc24a', '#e8701c') : objG(g, 0, 6, 0, 15, '#5a6a86', '#2c3650'), th.edge); if (!lit) { objP(g, -3.6, 7, -1, 7, -3.4, 13.4, -3.8, 13.4); objF(g, 'rgba(220,240,255,.35)'); objC(g, 0, 12.8, 1.1); objF(g, '#ff7a3a'); }
  objL(g, -2.2, 6, -2.2, 15.4, m[2], .9); objL(g, 2.2, 6, 2.2, 15.4, m[2], .9); objR(g, -6.2, 14.6, 12.4, 2.8, 1.2); objInk(g, objG(g, 0, 14, 0, 18, m[0], m[2]), th.edge, 1.8);
}); };
const objPostC = K => { const Q = objKin(K), c = Q === 'vale' || Q === 'sky' || Q === 'frost' ? ['#d39a5c', '#8a522c'] : Q === 'clock' || Q === 'reef' ? ['#e8b858', '#7a4c1e'] : ['#8a84a0', '#3c3654'], th = THEMES[K]; return Q === K ? c : [mix(c[0], th.bodyHi, .3), mix(c[1], th.bodyLo, .35)]; };
DRAW.check = (g, e, W, x, y, t) => {
  const K = objTK(W), th = THEMES[K], lit = e.st ? 1 : 0, s = objSince(W, e, lit), by = y + 32, cx = x + 8, C = objPostC(K);
  const S = spr('post' + K, 30, 48, g => {                 // crooked post with a curled arm and a stone foot
    g.translate(15, 46); g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-6, -2); g.quadraticCurveTo(-8, -20, -5.4, -34); g.quadraticCurveTo(-4, -43, 3.4, -42.4); g.quadraticCurveTo(8.4, -41.6, 8, -37.4); objS(g, th.edge, 5.2); objS(g, C[1], 3); g.translate(-.5, -.3); objS(g, C[0], 1.2); g.translate(.5, .3);
    g.beginPath(); g.moveTo(-7, -24); g.quadraticCurveTo(-1, -26, 0, -32); objS(g, th.edge, 3.6); objS(g, C[1], 1.6); objR(g, -11.4, -4.6, 11.6, 5.6, 2.4); objInk(g, objG(g, 0, -5, 0, 1, th.bodyHi, th.bodyLo), th.edge); objL(g, -9.6, -3.4, -2, -3.4, 'rgba(255,255,255,.35)', 1);
  });
  if (lit) objGlow(g, cx + 7.6, by - 27, 26 + 2 * Math.sin(t * 8), '#ffb24a', .6);
  if (lit && W.rest > .15 && Math.abs(W.P.x - x) < 90) objGlow(g, W.P.x + 5, W.P.y + 6, 30 + 1.5 * Math.sin(t * 3), '#ffd98a', .5 * Math.min(1, (W.rest - .15) * 3));      // resting: its light holds you, and nothing in it hurts
  put(g, S, cx - 15, by - 46); const sw = Math.sin(t * 1.7 + x * .1) * .07 + (s < 1.6 ? Math.sin(s * 13) * .5 * (1 - s / 1.6) : 0), pop = s < .35 && lit ? 1 + Math.sin(s / .35 * Math.PI) * .3 : 1;
  g.save(); g.translate(cx + 7.6, by - 37.6); g.rotate(sw); g.scale(pop, pop); put(g, objLant(K, 0), -9, -2); if (lit) { put(g, objLant(K, 1), -9, -2); objFlame(g, 0, 14.4, 5.6, 9 + Math.sin(t * 9), t); } g.restore();
  const lx = cx + 7.6 - Math.sin(sw) * 11, ly = by - 27; if (lit) { if (!objLite) objGlow(g, lx, ly, 20, '#ffb24a', .45); if (s < .7) { const k = s / .7; g.globalAlpha = 1 - k; objC(g, lx, ly, 8 + k * 30); objS(g, '#ffe6a0', 2.4 * (1 - k) + .4); g.globalAlpha = 1; } objLight(lx, ly, 96, '#ffb45a', .95); } else objLight(lx, ly, 26, '#ff9a5a', .3);
};
DRAW.lamp = (g, e, W, x, y, t) => {                         // stands on ground, hangs from ceilings, or floats on a little balloon-seed
  const K = objTK(W), Q = objKin(K), th = THEMES[K], c = Math.floor(x / T + .5), r = Math.floor(y / T + .5), id = e.id || 0, L = W.tiles, fl = L && (sol(W, c, r + 1) || oneway(W, c, r + 1) || isSlope(tAt(W, c, r + 1))), cl = L && !fl && sol(W, c, r - 1), cx = x + 8; const fk = 1 + .06 * Math.sin(t * 9 + id) + .04 * Math.sin(t * 23 + id);
  let lx = cx, ly = y + 6, col = th.glow;
  if (Q === 'cave' || Q === 'void') {                       // cluster of lit crystal
    const v = Q === 'void', lc = Q === K ? 0 : th.acc2, S = spr('lampx' + K, 22, 24, g => { g.translate(11, 22); const q = lc ? [mix(lc, '#ffffff', .8), lc, mix(lc, '#1a1050', .5)] : v ? ['#ffd0f4', '#d44ae0', '#6a1a9a'] : ['#eaffff', '#54e8f4', '#1c7fc0']; objShard(g, -4.6, 0, 4.6, 11, -.42, ...q, th.edge); objShard(g, 5, 0, 4.4, 9.5, .45, ...q, th.edge); objShard(g, 0, 1, 6.4, 18, .03, ...q, th.edge); }); col = lc || (v ? '#e07dff' : '#6af0ff');
    g.save(); g.translate(cx, fl ? y + 16 : cl ? y : y + 9 + Math.sin(t * 2 + id)); if (cl) g.scale(1, -1); put(g, S, -11, -22); g.restore(); ly = y + (cl ? 8 : 6); objGlow(g, lx, ly, 20 * fk, col, .6);
  } else {
    objGlow(g, cx, fl ? y - 5 : y + 10, 24 * fk, '#ffb850', .6); if (fl) { put(g, spr('lampp' + K, 16, 18, g => { const C = objPostC(K); objR(g, 6.6, 3, 2.8, 14, 1); objInk(g, objG(g, 6, 0, 10, 0, C[0], C[1]), th.edge, 2); objR(g, 3.4, 14.6, 9.2, 2.6, 1.2); objInk(g, C[1], th.edge, 1.8); }), x, y - 1); put(g, objLant(K, 1), cx - 9, y - 17); ly = y - 5; }
    else { const sw = Math.sin(t * 1.4 + id) * .1; g.save(); g.translate(cx, cl ? y : y - 2 + Math.sin(t * 1.6 + id) * 1.5); g.rotate(sw); if (cl) { objL(g, 0, -2, 0, 1, th.edge, 2.4); } else { objPuff2(g, K); } put(g, objLant(K, 1), -9, -1); g.restore(); ly = y + 10; }
    objFlame(g, lx, ly + 3.6, 4.4, 7 * fk, t + id); if (!objLite) objGlow(g, lx, ly, 18 * fk, '#ffb850', .4); col = Q === 'reef' ? '#ffd890' : '#ffc070';
  }
  objLight(lx, ly, (e.r || 88) * fk, col, .9);
};
function objPuff2(g, K) { const Q = objKin(K);
  if (Q === 'reef') { put(g, spr('lbub', 32, 32, g => { g.translate(16, 16); objC(g, 0, 0, 14); objF(g, objRG(g, 0, 0, 14, 'rgba(180,255,240,0)', 'rgba(180,255,240,.05)', 'rgba(180,255,240,.32)')); objS(g, 'rgba(230,255,250,.8)', 1.1); g.beginPath(); g.arc(0, 0, 11, 3.5, 4.4); g.lineCap = 'round'; objS(g, '#ffffff', 1.8); }), -16, -6); return; }
  if (Q === 'forge' || Q === 'clock') { const E = THEMES[K].edge; put(g, spr('lbal' + K, 26, 28, g => { g.translate(13, 27); objL(g, -3, -5, -1, 0, E, 1.2); objL(g, 3, -5, 1, 0, E, 1.2); g.beginPath(); g.moveTo(-3.4, -5.4); g.bezierCurveTo(-14, -14, -8, -25, 0, -25); g.bezierCurveTo(8, -25, 14, -14, 3.4, -5.4); g.closePath(); objInk(g, objG(g, -10, 0, 10, 0, '#ffe6ac', '#d99a4a', '#7e4a24'), E); g.save(); g.clip(); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 1.6, -5); g.quadraticCurveTo(q * 6.4, -15, q * 1.4, -26); objS(g, 'rgba(70,34,20,.55)', 1); } g.restore(); objE(g, -4, -19, 1.7, 3.2, .4); objF(g, 'rgba(255,255,255,.6)'); }), -13, -26); return; }
  put(g, spr('seed' + K, 22, 16, g => { g.translate(11, 15); g.lineCap = 'round'; for (let i = -3; i <= 3; i++) { const a = i * .38; objL(g, 0, 0, Math.sin(a) * 9.4, -Math.cos(a) * 9.4, 'rgba(255,255,255,.75)', .8); objC(g, Math.sin(a) * 10, -Math.cos(a) * 10, 1.5); objF(g, '#ffffff'); } }), -11, -14); }

// ---------------------------------------------------------------- goal: the Ember Beacon
const objBeam = (nm, c0, c1) => spr('beam' + nm, 56, 168, g => { for (let i = 0; i < 56; i++) { const d = Math.abs(i - 27.5) / 28, a = Math.min(1, Math.exp(-d * d * 7) * .55 + Math.exp(-d * d * 40) * .6); const q = g.createLinearGradient(0, 0, 0, 168); q.addColorStop(0, rgba(c1, 0)); q.addColorStop(.18, rgba(c1, a * .4)); q.addColorStop(.7, rgba(mix(c0, c1, .4), a * .75)); q.addColorStop(1, rgba(c0, a)); g.fillStyle = q; g.fillRect(i, 0, 1.05, 168); } }, .35);
DRAW.goal = (g, e, W, x, y, t) => {
  if (W.P && W.L && areaAt(W, x + 8) !== areaAt(W, W.P.x + 5)) return;       // behind the wall of a neighbouring room: nobody sees it
  const K = objTK(W), th = THEMES[K], sec = e.secret, cx = x + 8, by = y + (e.h || 16), won = W.state === 'win' && W.out && W.out.clear ? Math.min(1, (W.stT || 0) / .5) : 0, C = sec ? ['#b06aff', '#f0e0ff', '#ffffff'] : ['#ff9a3c', '#ffe08a', '#fffbe6'];
  const wd = 1 + .06 * Math.sin(t * 3) + won * 1.3; g.save(); objAdd(g); g.globalAlpha = .88 + .08 * Math.sin(t * 2.3) + won * .08; put(g, objBeam((sec ? 's' : 'g') + objLite, objLite && !sec ? '#ffb02e' : C[0], objLite && !sec ? '#fff0a8' : C[1]), cx - 28 * wd, by - 166, wd, 1);
  // two ribbons of light spiralling up the beam
  g.lineCap = g.lineJoin = 'round'; for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i <= 16; i++) { const q = i / 16, X = cx + Math.sin(q * 9 - t * 3 + k * Math.PI) * (7 + won * 5) * (1 - q * .35), Y = by - 12 - q * 128; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.globalAlpha = objLite ? .8 : .4; objS(g, objLite ? '#ffffff' : C[1], 2); }
  // motes
  for (let i = 0; i < 12; i++) { const q = (t * (.1 + hash2(i, 3) * .12) * (1 + won * 2) + hash2(i, 4)) % 1; g.globalAlpha = Math.sin(q * Math.PI) * .95; objC(g, cx + Math.sin(q * 11 + i * 2) * (9 - q * 3), by - 10 - q * 142, .8 + hash2(i, 6) * 1.1); objF(g, C[2]); } g.restore();
  // height halos: leap through higher ones for a bigger bonus
  const HL = [70, 115]; for (let i = 0; i < 2; i++) { const Y = by - HL[i] - Math.sin(t * 1.8 + i * 2) * 1.6, r = 13 - i * 1.5, tl = 3.6 + Math.sin(t * 1.3 + i) * .5, c = sec ? '#e9d2ff' : i ? '#ffd84a' : '#ffeebc'; for (let f = 0; f < 2; f++) { g.beginPath(); g.ellipse(cx, Y, r, tl, 0, f ? .08 : Math.PI + .08, f ? Math.PI - .08 : TAU - .08); g.globalAlpha = f ? 1 : .55; objS(g, sec ? '#2c0f52' : '#6a3208', 3.4); objS(g, c, 1.9); } for (let s = 0; s < 3; s++) { const a = t * (1.6 + i * .5) + s * TAU / 3, z = Math.sin(a); g.globalAlpha = z > 0 ? 1 : .4; objC(g, cx + Math.cos(a) * r, Y + z * tl, 1.7); objInk(g, '#ffffff', sec ? '#2c0f52' : '#6a3208', 1.4); } }
  g.globalAlpha = 1;
  // crown star at the very top
  g.save(); g.translate(cx, by - 137 - Math.sin(t * 2) * 2); g.rotate(Math.sin(t * .9) * .15); const CS = spr('gstar' + (sec ? 's' : 'g'), 26, 26, g => { g.translate(13, 13); g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU - Math.PI / 2, r = i % 2 ? 3.6 : i % 4 ? 6.4 : 11; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); objInk(g, objRG(g, 0, 0, 11, '#ffffff', sec ? '#ecd8ff' : '#ffeaa0', sec ? '#a86aff' : '#ff9d2a'), sec ? '#2c0f52' : '#6a3208', 2.4); objC(g, 0, 0, 2.6); objF(g, '#ffffff'); }); putC(g, CS, 0, 0, 1 + won * .4 + .05 * Math.sin(t * 5)); g.restore(); objHalo(g, cx, by - 137, 24 + won * 20, C[1], .7);
  if (sec) {                                               // comet gate: two crescent horns
    put(g, spr('gateS', 64, 52, g => { g.translate(32, 50); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 9, 0); g.bezierCurveTo(s * 34, -6, s * 32, -38, s * 8, -48); g.bezierCurveTo(s * 20, -34, s * 21, -14, s * 9, 0); objInk(g, objG(g, 0, -48, 0, 0, '#ffffff', '#cfa8ff', '#5a2a9a'), '#1a0836', 2.6); for (let i = 0; i < 3; i++) { objC(g, s * (22.6 - Math.abs(i - 1) * 1.6), -12 - i * 9, 1.7); objInk(g, '#ffffff', '#5a2a9a', 1.2); } } objR(g, -14, -4, 28, 5, 2); objInk(g, '#6a3cb0', '#1a0836'); }), cx - 32, by - 50);
    for (let i = 0; i < 9; i++) { const a = t * 2.6 - i * .16; g.globalAlpha = 1 - i / 9; objC(g, cx + Math.cos(a) * 15, by - 26 + Math.sin(a) * 19, 3 - i * .28); objF(g, i ? '#c79aff' : '#ffffff'); } g.globalAlpha = 1; objHalo(g, cx, by - 24, 34, '#b06aff', .6);
  } else {
    objHalo(g, cx, by - 34, 38 + won * 30, '#ffa040', .75); put(g, spr('braz' + K, 44, 34, g => {                  // stone steps and a wide bronze bowl
      g.translate(22, 32); const s0 = mix(th.bodyHi, '#ffffff', .25), s1 = th.body, s2 = th.bodyLo; objR(g, -18, -5, 36, 6, 1.8); objInk(g, objG(g, 0, -5, 0, 1, s0, s1, s2), th.edge); objR(g, -12.5, -10, 25, 5.6, 1.6); objInk(g, objG(g, 0, -10, 0, -5, s0, s1), th.edge); objL(g, -11, -9, 11, -9, 'rgba(255,255,255,.4)', .9); objL(g, -16.4, -4, 16.4, -4, 'rgba(255,255,255,.4)', .9);
      objP(g, -4, -10, -2.6, -15, 2.6, -15, 4, -10); objInk(g, '#a8641c', th.edge); g.beginPath(); g.moveTo(-15, -25); g.quadraticCurveTo(-12, -13.6, 0, -13.6); g.quadraticCurveTo(12, -13.6, 15, -25); g.closePath(); objInk(g, objG(g, -14, 0, 14, 0, '#ffe08a', '#e0922c', '#8a4a14'), th.edge); objR(g, -16.6, -27, 33.2, 4, 1.9); objInk(g, objG(g, 0, -27, 0, -23, '#fff3c0', '#e8a23a'), th.edge); for (let i = -2; i <= 2; i++) { objC(g, i * 5, -18.6 + Math.abs(i) * .6, 1.2); objF(g, '#fff0b0'); }
    }), cx - 22, by - 32); const f = 1 + won * .9; objFlame(g, cx - 7, by - 25, 9 * f, 15 * f, t + 2); objFlame(g, cx + 7, by - 25, 9 * f, 14 * f, t + 5); objFlame(g, cx, by - 24.4, 15 * f, 27 * f, t); if (!objLite) glow(g, cx, by - 34, 34 + won * 30, '#ffa040', .5);
  }
  if (won > 0 && W.stT < 1.2) { const k = W.stT / 1.2; g.globalAlpha = 1 - k; objC(g, cx, by - 40, 20 + k * 130); objS(g, C[1], 5 * (1 - k) + .5); g.globalAlpha = 1; }
  objLight(cx, by - 30, 110 + won * 60, C[0], 1); objLight(cx, by - 92, 80 + won * 60, C[1], .8); objLight(cx, by - 137, 46, C[1], .9);
};

// ---------------------------------------------------------------- collectables
function objStar(g, r) {                                    // faceted five-point gem, centre 0,0
  const pt = i => { const a = i / 10 * TAU - Math.PI / 2, q = i % 2 ? r * .52 : r; return [Math.cos(a) * q, Math.sin(a) * q]; };
  g.beginPath(); for (let i = 0; i < 10; i++) g.lineTo(...pt(i)); g.closePath(); g.lineJoin = 'round';
}
const objStarSpr = () => spr('relic', 28, 28, g => {
  g.translate(14, 14.6); const r = 11, pt = (i, k = 1) => { const a = i / 10 * TAU - Math.PI / 2, q = (i % 2 ? r * .54 : r) * k; return [Math.cos(a) * q, Math.sin(a) * q]; };
  objStar(g, r); objS(g, '#7a3a06', 4.2); objS(g, '#fff2b8', 1.6); const lit = ['#fffbe0', '#ffc93a', '#ffe88a', '#f39a1c', '#ffd75a', '#d9760e', '#ffb92e', '#c9640c', '#ffe27a', '#fff6c8'];
  for (let i = 0; i < 10; i++) { const a = pt(i), b = pt((i + 1) % 10); g.beginPath(); g.moveTo(0, 0); g.lineTo(...a); g.lineTo(...b); g.closePath(); g.fillStyle = lit[i]; g.fill(); objS(g, lit[i], .2); }
  g.beginPath(); for (let i = 0; i < 10; i++) g.lineTo(...pt(i, .5)); g.closePath(); objF(g, objRG(g, 0, 0, 5.6, '#ffffff', '#fff0b0', '#ffb84a')); for (let i = 0; i < 10; i += 2) { const a = pt(i, .5), b = pt(i, .96); objL(g, ...a, ...b, 'rgba(255,255,255,.75)', .6); }
  objE(g, -2.2, -4.6, 1.5, .8, -.9); objF(g, '#ffffff');
});
const objRays = () => spr('rays', 72, 72, g => { g.translate(36, 36); for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); const l = i % 2 ? 24 : 35; g.beginPath(); g.moveTo(-1.6, 0); g.lineTo(-4.6, -l); g.lineTo(4.6, -l); g.lineTo(1.6, 0); g.fillStyle = objRG(g, 0, 0, l, 'rgba(255,220,120,.6)', 'rgba(255,200,90,.25)', 'rgba(255,190,80,0)'); g.fill(); } }, .5);
DRAW.relic = (g, e, W, x, y, t) => { objTK(W);
  if (e.got) return; const A = g.globalAlpha, id = e.id || 0, cx = x + 8, cy = y + 8 + Math.sin(t * 2 + id) * 2, r = Math.sin(t * .8 + id) * .14;      // A: behind a false wall it fades with everything there
  if (e.ghost) { g.translate(cx, cy); g.rotate(r); put(g, spr('relicg', 28, 28, g => { g.translate(14, 14.6); objStar(g, 11); objF(g, 'rgba(255,240,180,.16)'); objS(g, 'rgba(60,30,10,.35)', 2.8); g.setLineDash([3, 2.2]); g.lineCap = 'round'; objS(g, '#fff0b8', 1.3); g.setLineDash([]); }), -14, -14.6); return; }
  g.save(); g.translate(cx, cy); objAdd(g); const R = objRays();
  g.rotate(t * .35); g.globalAlpha = A * (.75 + .15 * Math.sin(t * 3)); putC(g, R, 0, 0); g.rotate(-t * .8); g.globalAlpha = A * .4; putC(g, R, 0, 0, .8); g.restore(); objHalo(g, cx, cy, 22, '#ffd070', .55 * A);
  g.save(); g.translate(cx, cy); g.rotate(r); const sq = 1 + .05 * Math.sin(t * 4 + id); putC(g, objStarSpr(), 0, 0, sq);
  const q = (t * .42 + id * .3) % 1; if (q < .26) { g.save(); g.scale(sq, sq); objStar(g, 10.4); g.clip(); g.rotate(.5); g.globalAlpha = A * .75; g.fillStyle = '#ffffff'; const X = -16 + q / .26 * 32; g.fillRect(X, -14, 3.4, 28); g.fillRect(X + 4.6, -14, 1.2, 28); g.restore(); } g.restore();
  for (let i = 0; i < 4; i++) { const a = t * 1.5 + i * TAU / 4, s = .6 + .5 * Math.sin(t * 5 + i * 2); objSparkle(g, cx + Math.cos(a) * 14, cy + Math.sin(a) * 9, 2.6 * s, '#fffbe0'); } objLight(cx, cy, 72, '#ffd070', .9 * A);
};
function objSparkle(g, x, y, r, c) { if (r <= .1) return; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); objF(g, c); }
// power-up icons, 16×16 centred
const objIcon = {
  berry(g) {                                                // ember heart
    g.beginPath(); g.moveTo(0, 6.4); g.bezierCurveTo(-9.4, .4, -6.4, -6.4, -2.7, -5.2); g.quadraticCurveTo(-.7, -4.6, 0, -2.6); g.quadraticCurveTo(.7, -4.6, 2.7, -5.2); g.bezierCurveTo(6.4, -6.4, 9.4, .4, 0, 6.4); objInk(g, objRG(g, -1.4, -1.6, 9, '#ffe2a0', '#ff6a5a', '#e0224e', '#8a0f38'), '#4a0a22', 2.2);
    g.beginPath(); g.moveTo(0, -3); g.quadraticCurveTo(.4, -6, 2.4, -7.6); g.quadraticCurveTo(3.4, -4.6, 0, -3); objInk(g, '#8bea5a', '#1e4a1a', 1.4); objE(g, -2.9, -2.4, 1.5, 1, -.7); objF(g, 'rgba(255,255,255,.95)'); g.beginPath(); g.moveTo(0, 4); g.quadraticCurveTo(-2.4, 1.6, -.2, -1); g.quadraticCurveTo(.4, .4, 1.3, .2); g.quadraticCurveTo(2.2, 2.4, 0, 4); objF(g, '#ffe9a0');
  },
  plasma(g) { objC(g, 0, 0, 5); objInk(g, objRG(g, -1, -1.4, 6.6, '#ffffff', '#ff8cf4', '#c02ae0', '#4a0f8a'), '#2c0850', 2.2); g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(1.4, -7.4); g.lineTo(-2.4, .4); g.lineTo(.6, .2); g.lineTo(-1.2, 7.2); g.lineTo(3.2, -1.2); g.lineTo(.4, -1); g.closePath(); objInk(g, '#fff6a8', '#2c0850', 1.9); },
  frost(g) { g.lineCap = 'round'; for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -6.6); g.moveTo(-2, -5.6); g.lineTo(0, -3.8); g.lineTo(2, -5.6); objS(g, k ? '#eaffff' : '#0c3a78', k ? 1.5 : 3.6); g.restore(); } g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(Math.sin(i * TAU / 6) * 2.5, -Math.cos(i * TAU / 6) * 2.5); g.closePath(); objInk(g, '#5fd8ff', '#ffffff', 1); },
  cloak(g) {                                                // leaf cape, open at the front
    g.beginPath(); g.moveTo(-4.8, -7.2); g.lineTo(-1.8, -4.6); g.lineTo(1.8, -4.6); g.lineTo(4.8, -7.2); g.quadraticCurveTo(5.2, -3.6, 6, -1); g.quadraticCurveTo(6.8, 2.4, 8, 4.8); g.quadraticCurveTo(5.8, 4.2, 5, 6.8); g.quadraticCurveTo(2.4, 5, 0, 6.2); g.quadraticCurveTo(-2.4, 5, -5, 6.8); g.quadraticCurveTo(-5.8, 4.2, -8, 4.8); g.quadraticCurveTo(-6.8, 2.4, -6, -1); g.quadraticCurveTo(-5.2, -3.6, -4.8, -7.2); g.closePath(); objInk(g, '#0f5e4e', '#06281f', 2.2);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 4.8, -7.2); g.lineTo(s * .5, -4); g.quadraticCurveTo(s * .9, 1, s * 3.2, 5.8); g.lineTo(s * 5, 6.8); g.quadraticCurveTo(s * 5.8, 4.2, s * 8, 4.8); g.quadraticCurveTo(s * 5.6, -1, s * 4.8, -7.2); g.closePath(); objF(g, objG(g, 0, -7, 0, 7, '#e4ff9a', '#6fe06a', '#22a85e')); g.beginPath(); g.moveTo(s * 3, -3.4); g.quadraticCurveTo(s * 3.6, 1, s * 5.6, 4.4); g.lineCap = 'round'; objS(g, 'rgba(6,80,50,.55)', .9); }
    objC(g, 0, -4.1, 1.8); objInk(g, '#ffd84a', '#5a3208', 1.5); objC(g, -.5, -4.6, .5); objF(g, '#ffffff');
  },
  over(g) {                                                 // nova sun
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); objP(g, -1.7, -4, 0, i % 2 ? -6.4 : -8, 1.7, -4); objInk(g, i % 2 ? '#ff9ad8' : '#8af4ff', '#4a2408', 1.8); g.restore(); } objC(g, 0, 0, 4.6); objInk(g, objRG(g, -1, -1.4, 6, '#ffffff', '#fff2a0', '#ffc02e'), '#4a2408', 2); g.beginPath(); g.arc(-1.5, 0, 1.25, .6, TAU - .6); g.arc(1.5, 0, 1.25, Math.PI + .6, Math.PI - .6 + TAU); g.closePath(); objS(g, '#a04a08', 1);
  },
};
// the powers of the second campaign
Object.assign(objIcon, {
  volt(g) {                                                 // two crossed yellow bolts, sparks flying off: nothing round, so it never passes for plasma
    g.lineJoin = g.lineCap = 'round'; const b = z => { g.save(); g.rotate(z); objP(g, 1.9, -8.6, -4.4, 1, -.9, 1, -2.1, 8.6, 4.4, -1.6, .8, -1.6); }; g.save(); g.scale(-1, 1); b(-.52); objInk(g, '#f0a010', '#1d1440', 2); g.restore(); g.restore(); b(.16); objInk(g, objG(g, 0, -8, 0, 8, '#ffffff', '#fff27a', '#ffd400'), '#1d1440', 2.2); g.restore();
    for (const [x, y, a] of [[-6.4, -4.4, .5], [6.6, 3.6, .5], [6, -5.6, -.7], [-6, 5.2, -.7]]) { objL(g, x, y, x + Math.cos(a) * 1.8 * Math.sign(x), y + Math.sin(a) * 1.8 * Math.sign(x), '#1d1440', 2.2); objL(g, x, y, x + Math.cos(a) * 1.8 * Math.sign(x), y + Math.sin(a) * 1.8 * Math.sign(x), '#ffffff', 1); }
  },
  terra(g) {                                                // boulder wrapped in a green shoot
    objP(g, -6.4, 1.4, -4.8, -4.2, .4, -6.6, 5.6, -4, 6.6, 1.6, 3.4, 6.2, -3.2, 6.2); objInk(g, objRG(g, -2, -3, 11, '#ffd9a8', '#e0915a', '#9a5230', '#5c2c1a'), '#2e130a', 2.4);
    objP(g, -4.8, -4.2, .4, -6.6, 1, -1.6, -3, .4); objF(g, 'rgba(255,240,210,.55)'); objP(g, 1, -1.6, 5.6, -4, 6.6, 1.6, 3.4, 6.2, 1.6, 2.4); objF(g, 'rgba(70,24,10,.28)'); g.lineCap = 'round'; g.beginPath(); g.moveTo(-6, 2.6); g.quadraticCurveTo(-1, 5, 2, .6); g.quadraticCurveTo(3.4, -1.8, 5.6, -2); objS(g, '#1e4a1a', 2.6); objS(g, '#8bea5a', 1.3);
    for (const [x, y, a] of [[-1.6, 3.2, -1.9], [2.4, .2, -.4]]) { objE(g, x + Math.cos(a) * 1.9, y + Math.sin(a) * 1.9, 2, 1.1, a); objInk(g, '#b8ff7a', '#1e4a1a', 1.1); }
  },
  tide(g) {                                                 // a wave curling inside a bubble
    objC(g, 0, 0, 6.8); objInk(g, objRG(g, -1.6, -2.4, 9, '#f0fdff', '#9adcff', '#3f8ef0', '#1c4ab8'), '#0a1e5c', 2.2); g.save(); objC(g, 0, 0, 6.4); g.clip(); g.beginPath(); g.moveTo(-8, 3); g.bezierCurveTo(-5, 2.6, -4.6, -3.8, .4, -3.8); g.bezierCurveTo(3.8, -3.8, 4.6, -.4, 2, 0); g.bezierCurveTo(2.6, -1.8, -.6, -2, -.4, .8); g.bezierCurveTo(-.2, 3, 4, 3.4, 8, 1.4); g.lineTo(8, 9); g.lineTo(-8, 9); g.closePath(); objF(g, '#1c56d0'); objS(g, '#ffffff', 1.2); g.restore();
    objE(g, -2.8, -4.4, 1.8, .9, -.6); objF(g, 'rgba(255,255,255,.95)'); objC(g, 4.4, -3.2, .8); objF(g, '#ffffff');
  },
  echo(g) {                                                 // a tail flame and the two that follow it
    const f = (x, k) => { g.beginPath(); g.moveTo(x, 6.4 * k); g.bezierCurveTo(x - 5.4 * k, 6 * k, x - 4.4 * k, -.6 * k, x - .8 * k, -2.6 * k); g.quadraticCurveTo(x - .2 * k, -4.6 * k, x + 1.4 * k, -7.2 * k); g.quadraticCurveTo(x + 1.6 * k, -3.8 * k, x + 3.4 * k, -.8 * k); g.bezierCurveTo(x + 5 * k, 2.8 * k, x + 4 * k, 6.2 * k, x, 6.4 * k); g.closePath(); };
    f(4.4, .7); objInk(g, '#6a50c8', '#1c0f4a', 1.8); f(1.4, .86); objInk(g, '#a58aff', '#1c0f4a', 1.8); f(-2.2, 1); objInk(g, objG(g, 0, -7, 0, 7, '#ffffff', '#e2d4ff', '#a98cff'), '#1c0f4a', 2.2); f(-2.2, .46); objF(g, '#ffffff');
  },
});
const OBJ_IC = { berry: '#ff6a5a', plasma: '#e060ff', frost: '#6ae4ff', cloak: '#7af08a', over: '#fff0a0', volt: '#ffe83a', terra: '#e8965a', tide: '#4aa8ff', echo: '#b49aff' };
// groups of braziers and bars share a flame colour: [glow, mid, core]
const OBJ_GRP = [['#ff5a1e', '#ffb02e', '#fff3c0'], ['#1e7aff', '#5ad8ff', '#eafcff'], ['#1eb84a', '#9cf05a', '#f4ffd0'], ['#d03cff', '#ff9af0', '#fff0ff'], ['#ff3c7a', '#ff9ab0', '#fff0f0']], objGrp = i => OBJ_GRP[(i | 0) % OBJ_GRP.length];
const objBub = () => spr('bub', 26, 26, g => { g.translate(13, 13); objC(g, 0, 0, 10.6); objF(g, objRG(g, 0, 0, 10.6, 'rgba(255,255,255,.1)', 'rgba(255,255,255,.12)', 'rgba(190,240,255,.5)')); objS(g, 'rgba(8,24,48,.6)', 2.4); objS(g, '#f0fdff', 1.1); g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 8.2, Math.PI * 1.08, Math.PI * 1.42); objS(g, '#ffffff', 1.8); g.beginPath(); g.arc(0, 0, 8.4, .25, .8); objS(g, 'rgba(255,190,240,.9)', 1.2); });
DRAW.item = (g, e, W, x, y, t) => { objTK(W);
  const k = objIcon[e.k] ? e.k : 'berry', id = e.id || 0, tm = e.tm || 0, cx = x + 7, cy = y + 7 + (e.still ? Math.sin(t * 2.2 + id) * 1.4 : 0), s = e.still ? 1 : Math.min(1, .3 + tm * 3.4);
  if (!e.still && tm > 11 && Math.sin(t * 22) > .2) g.globalAlpha = .35; objHalo(g, cx, cy, 20, OBJ_IC[k], .45 + .1 * Math.sin(t * 4));
  g.translate(cx, cy); const w = Math.sin(t * 3.1 + id) * .05; g.scale(s * (1 + w), s * (1 - w)); putC(g, spr('ic' + k, 20, 20, g => { g.translate(10, 10); objIcon[k](g); }), 0, 0, k === 'over' ? 1 + .06 * Math.sin(t * 7) : 1); putC(g, objBub(), 0, 0); putC(g, spr('icr' + k, 26, 26, g => { g.translate(13, 13); objC(g, 0, 0, 10.2); objS(g, rgba(OBJ_IC[k], .95), 1.5); }), 0, 0); objLight(cx, cy, 40, OBJ_IC[k], .6);
};
// a golden key with a flame for its bow; lies along +x, 26×16
const objKeyS = () => spr('okey', 28, 18, g => {
  g.translate(9, 9); g.lineCap = g.lineJoin = 'round'; const p = () => { g.beginPath(); g.moveTo(4, 0); g.lineTo(15.6, 0); g.moveTo(11, 0); g.lineTo(11, 3.8); g.moveTo(14.8, 0); g.lineTo(14.8, 4.6); }; p(); objS(g, '#6a3208', 5); p(); objS(g, '#f5b02a', 2.7); objL(g, 5, -.7, 15, -.7, '#fff3a8', .9);
  g.beginPath(); g.moveTo(5, 0); g.bezierCurveTo(5, 5.6, -4.8, 6.6, -5.2, .6); g.quadraticCurveTo(-5.4, -2.4, -8, -4); g.quadraticCurveTo(-4.4, -4, -2.6, -5.8); g.bezierCurveTo(1.6, -6.2, 5, -4.2, 5, 0); g.closePath(); objInk(g, objG(g, 0, -6, 0, 6, '#fff3a8', '#ffc83a', '#d8841a'), '#6a3208', 2.4); objC(g, -.2, 0, 2.5); objInk(g, objRG(g, -.8, -.8, 3.4, '#ffffff', '#ffb04a', '#ff5a1e'), '#6a3208', 1.4); objE(g, 1.2, -4, 1.7, .7, .3); objF(g, 'rgba(255,255,255,.9)');
});
DRAW.spark = (g, e, W, x, y, t) => { objTK(W);                        // ember coin shaken loose
  const tm = e.tm || 0; if (tm > 4.6 && Math.sin(t * 26) > 0) g.globalAlpha = .3; const S = spr('sparkc', 13, 14, g => { g.translate(6.5, 7); objP(g, 0, -5.6, 4.2, 0, 0, 5.6, -4.2, 0); objInk(g, '#ffd84a', '#7a3c06', 2); objP(g, 0, -5.6, 0, 5.6, -4.2, 0); objF(g, '#fff1a6'); objP(g, 0, 5.6, 4.2, 0, 0, 0); objF(g, '#ee981c'); objP(g, 0, -3, 1.8, 0, 0, 3, -1.8, 0); objF(g, '#ffffff'); });
  const c = Math.cos(tm * 9 + (e.id || 0)); objGlow(g, x + 4.5, y + 4.5, 9, '#ffc040', .45); putC(g, S, x + 4.5, y + 4.5, .35 + .65 * Math.abs(c), 1);
};
DRAW.core = (g, e, W, x, y, t) => { objTK(W);                         // Ember Core: caged heart of a fallen boss
  const cx = x + 8, cy = y + 8 + Math.sin(t * 2.4) * 2, s = Math.min(1, (e.tm === undefined ? 1 : e.tm) * 1.6), be = 1 + .09 * Math.pow(Math.max(0, Math.sin(t * 5)), 4);
  objHalo(g, cx, cy, 54 * s, '#ff8a30', .55); g.translate(cx, cy); g.scale(s, s); g.save(); objAdd(g); g.rotate(-t * .5); g.globalAlpha = .9; putC(g, objRays(), 0, 0, 1.1); g.restore(); objFlame(g, -7, 9, 14, 25, t + 1); objFlame(g, 7, 9, 14, 24, t + 3); objFlame(g, 0, 11, 25, 40, t); objFlame(g, 0, 10, 20, 31, t + 1.4, ['#ffa02a', '#ffe27a', '#ffffff']);
  putC(g, spr('core', 28, 30, g => { g.translate(14, 15); objP(g, 0, -12, 8.6, -5, 9.4, 4, 0, 12.4, -9.4, 4, -8.6, -5); objInk(g, objRG(g, 0, 0, 13, '#ffffff', '#fff0a0', '#ff9a2a', '#e0401a'), '#4a1004', 2.6); objP(g, 0, -12, 0, -4, -5, 0, -8.6, -5); objF(g, 'rgba(255,255,255,.5)'); objP(g, 0, 12.4, 0, 5, 5, 0, 9.4, 4); objF(g, 'rgba(160,20,10,.4)'); objP(g, 0, -4, 5, 0, 0, 5, -5, 0); objF(g, '#ffffff'); }), 0, 0, be);
  for (let i = 0; i < 3; i++) { const a = t * 2.2 + i * TAU / 3; objSparkle(g, Math.cos(a) * 17, Math.sin(a) * 11, 3.2, '#fff6d0'); } objLight(cx, cy, 130, '#ffa050', 1);
};

// ---------------------------------------------------------------- doors, pipes, signs
const objNear = (W, cx, cy, d) => { const P = W.P; return P && P.st === 'play' ? clamp((d - Math.hypot(P.x + 5 - cx, (P.y + 8 - cy) * 1.2)) / 14, 0, 1) : 0; };
DRAW.pipe = (g, e, W, x, y, t) => { objTK(W);
  if (!e.to && !e.warp) return; const cx = x + 16, c = e.warp ? '#c79aff' : OBJ_CY[1], u = objPulse(t, .5);
  g.save(); objAdd(g); g.globalAlpha = .35 + .2 * u; put(g, spr('pbeam' + c, 28, 26, g => { const q = objG(g, 0, 26, 0, 0, rgba(c, .75), rgba(c, .25), rgba(c, 0)); objP(g, 3, 26, 25, 26, 28, 0, 0, 0); g.fillStyle = q; g.fill(); }, .5), x + 2, y - 25); g.restore();
  for (let i = 0; i < 5; i++) { const q = (t * .55 + i / 5) % 1; g.globalAlpha = Math.sin(q * Math.PI) * .9; objC(g, cx + Math.sin(i * 2.4 + q * 2) * (10 - q * 6), y - 22 + q * 21, 1.1); objF(g, '#ffffff'); } g.globalAlpha = 1;
  objHint(g, cx, y - 34, 1, t, .35 + .65 * objNear(W, cx, y - 8, 70)); objLight(cx, y - 4, 46, c, .55);
};
const OBJ_DOOR = { vale: ['#c98a4c', '#7a4722'], cave: ['#7a68d8', '#33246e'], sky: ['#ffb089', '#c25f62'], forge: ['#7f8898', '#3b4150'], reef: ['#4fc0b0', '#1c5f6c'], clock: ['#b0703c', '#5a2f22'], frost: ['#7fa8e0', '#3a5a9c'], void: ['#8a4ad0', '#2c1250'],
  dune: ['#2fb8b0', '#12605f'], bog: ['#8a6a4a', '#46301f'], volt: ['#5a66a8', '#1c2350'], fair: ['#e84a6a', '#7a1838'], ink: ['#8a4a2c', '#46200f'], astral: ['#6a78c8', '#262f6a'], mirror: ['#a8c0f0', '#4a5ea8'], sun: ['#d8621e', '#6a1c0c'], root: ['#9a6a3c', '#4e2f16'], geode: ['#c860c0', '#5a1860'], storm: ['#6a84b0', '#2a3a5e'], magma: ['#8a4030', '#361412'], trench: ['#2a8aa0', '#0c3448'], cellar: ['#8a6a44', '#3e2a18'], glacier: ['#5aa8dc', '#1c4a7c'], nul: ['#5a5a78', '#14141f'] };
DRAW.door = (g, e, W, x, y, t) => {
  const K = objTK(W), th = THEMES[K], D = OBJ_DOOR[K], cx = x + 10, by = y + 30, use = e.to || e.warp, near = use ? objNear(W, cx, by - 12, 58) : 0, P = W.P || {}, go = P.st === 'pipe' && Math.abs(P.x + 5 - cx) < 12 ? 1 : 0, o = objEase(W, e, go ? 1 : near * .22, 9), c = e.warp ? '#c79aff' : th.glow;
  put(g, spr('doorf' + K, 38, 46, g => {                    // arch and dark hallway
    g.translate(19, 44); const arch = (r, h) => { g.beginPath(); g.moveTo(-r, 1); g.lineTo(-r, -h + r); g.arc(0, -h + r, r, Math.PI, 0); g.lineTo(r, 1); g.closePath(); }; arch(15, 39); objInk(g, objG(g, 0, -39, 0, 0, mix(th.bodyHi, '#ffffff', .35), th.bodyHi, th.body), th.edge, 2.4);
    for (let i = 0; i < 7; i++) { const a = Math.PI + (i + .5) * Math.PI / 7; objL(g, Math.cos(a) * 10.6, -24 + Math.sin(a) * 10.6, Math.cos(a) * 15, -24 + Math.sin(a) * 15, rgba(th.edge, .55), 1); } for (const Y of [-20, -12, -4]) for (const s of [-1, 1]) objL(g, s * 10.6, Y, s * 15, Y, rgba(th.edge, .55), 1);
    arch(10.6, 34.6); objInk(g, objG(g, 0, -34, 0, 0, mix(c, '#ffffff', .4), c, mix(c, th.edge, .4)), th.edge, 2); objP(g, -3.6, -41.6, 3.6, -41.6, 2.4, -34, -2.4, -34); objInk(g, e.warp ? '#c79aff' : th.acc, th.edge, 1.8); objR(g, -17, -2.2, 34, 3.4, 1.4); objInk(g, th.bodyHi, th.edge, 2);
  }), cx - 19, by - 44); if (o > .03) objHalo(g, cx, by - 15, 26, c, .7 * Math.min(1, o * 2));
  g.save(); g.translate(cx - 10, by); g.scale(1 - o * .82, 1); g.transform(1, -o * .12, 0, 1, 0, 0); put(g, spr('doorl' + K, 24, 38, g => {   // leaf, hinged left
    g.translate(12, 36); g.beginPath(); g.moveTo(-9.8, 0); g.lineTo(-9.8, -24); g.arc(0, -24, 9.8, Math.PI, 0); g.lineTo(9.8, 0); g.closePath(); objInk(g, objG(g, -10, 0, 10, 0, D[0], mix(D[0], D[1], .5), D[1]), th.edge, 1.8); g.save(); g.clip(); for (const X of [-5, 0, 5]) objL(g, X, 0, X, -36, rgba(th.edge, .45), .9); for (const Y of [-6, -23]) { g.fillStyle = mix(D[1], th.edge, .4); g.fillRect(-10, Y, 20, 3); for (const X of [-7.5, 0, 7.5]) { objC(g, X, Y + 1.5, .8); objF(g, '#ffe6a8'); } } g.restore();
    objC(g, 0, -27.4, 3.4); objInk(g, objRG(g, 0, -27.4, 4, '#ffffff', c), th.edge, 1.8); objL(g, 0, -30.6, 0, -24.2, th.edge, .8); objL(g, -3.2, -27.4, 3.2, -27.4, th.edge, .8); objC(g, 6.4, -13, 1.7); objInk(g, '#ffd84a', th.edge, 1.4);
  }), -2, -36); g.restore(); if (use) objHint(g, cx, y - 20, -1, t, near); objLight(cx, by - 18, use ? 52 : 30, c, use ? .6 : .3);
};
// tutorial sign. (kind 'deco' is drawn behind terrain, which would hide the text bubble, so lift it to the trigger layer; no gameplay effect)
if (EN.sign) EN.sign.kind = 'trig';
const objSignT = new Map(); let objSignG = null;
function objSignLines(s) {
  let L = objSignT.get(s); if (L) return L; if (!objSignG) objSignG = mkCanvas(4, 4).getContext('2d'); objSignG.font = OBJ_FONT; const wd = q => objSignG.measureText(q).width;
  const wrap = mx => { const l = []; for (const part of String(s).split('\n')) { let cur = ''; for (const w of part.split(' ')) { const n = cur ? cur + ' ' + w : w; if (cur && wd(n) > mx) { l.push(cur); cur = w; } else cur = n; } l.push(cur); } return l; };
  let mx = s.length > 60 ? 158 : 128, l = wrap(mx); for (let m = mx - 5; m > 40; m -= 5) { const q = wrap(m); if (q.length > l.length) break; l = q; }   // tightest box with the same line count = balanced lines
  L = { l, w: Math.max(...l.map(wd)) }; objSignT.set(s, L); return L;
}
const OBJ_FONT = '700 7.4px ui-rounded,"SF Pro Rounded",Nunito,Quicksand,Roboto,system-ui,sans-serif';
DRAW.sign = (g, e, W, x, y, t) => {
  const K = objTK(W), th = THEMES[K], C = objPostC(K), cx = x + 8, by = y + 16, P = W.P || {}, on = e.s && P.st === 'play' && Math.abs(P.x + 5 - cx) < 68 && Math.abs(P.y + 8 - y) < 76 ? 1 : 0, o = objEase(W, e, on, 11);
  put(g, spr('sign' + K, 28, 26, g => {
    g.translate(14, 24); objR(g, -1.8, -10, 3.6, 11, 1.2); objInk(g, objG(g, -2, 0, 2, 0, C[0], C[1]), th.edge, 2); g.save(); g.rotate(-.05); objR(g, -10, -20.6, 20, 12, 3); objInk(g, objG(g, 0, -21, 0, -9, mix(C[0], '#ffffff', .25), C[0], C[1]), th.edge, 2.4); objR(g, -8, -18.8, 16, 8.4, 2); objF(g, '#1a1430'); for (const s of [-1, 1]) { objC(g, s * 9, -14.6, .7); objF(g, '#fff0c0'); } g.restore();
    // paw print glyph
    for (const [X, Y, r] of [[0, -13.4, 1.9], [-2.7, -15.4, 1], [-.95, -16.9, 1], [1, -16.9, 1], [2.75, -15.4, 1]]) { objC(g, X - .7, Y + .3, r); objF(g, '#ffe08a'); }
  }), cx - 14, by - 24); objGlow(g, cx - .7, by - 14.6, 10 + 2 * Math.sin(t * 3), '#ffc860', .45); objLight(cx, by - 14, 30, '#ffc860', .4);
  if (o < .03) return; const txt = e.k && typeof Input !== 'undefined' && Input.kind !== 'touch' ? e.k : e.s, L = objSignLines(txt), lh = 9.4, bw = L.w + 16, bh = L.l.length * lh + 9.6, S = spr('st' + txt, bw + 8, bh + 14, g => {
    g.translate(4, 4); objR(g, 0, 0, bw, bh, 6); objS(g, '#ffd27a', 2.6); objP(g, bw / 2 - 4.5, bh - 1, bw / 2, bh + 5.4, bw / 2 + 4.5, bh - 1); objS(g, '#ffd27a', 2.6); objF(g, '#1b1230'); objR(g, 0, 0, bw, bh, 6); objF(g, objG(g, 0, 0, 0, bh, '#2c2048', '#1b1230')); g.font = OBJ_FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff6e0'; L.l.forEach((q, i) => g.fillText(q, bw / 2, 5.2 + lh * (i + .5)));
  });
  const vw = V.vw / V.zoom, X = clamp(cx, V.x + bw / 2 + 8, V.x + vw - bw / 2 - 8), Y = Math.max(y - 13 + Math.sin(t * 2) * .8, V.y + bh + 30); g.globalAlpha = Math.min(1, o * 1.3); g.translate(X, Y); const k = .7 + .3 * o; g.scale(k, k); put(g, S, -bw / 2 - 4, -bh - 9); objLight(X, Y - bh / 2, bw * .62, '#ffe0b0', .75 * o);
};

// ---------------------------------------------------------------- Cinder's shots
DRAW.shot = (g, e, W, x, y, t) => { objTK(W);
  const cx = x + 4, cy = y + 4, vx = e.vx || 0, vy = e.vy || 0, l = Math.hypot(vx, vy) || 1, ux = vx / l, uy = vy / l; g.lineCap = 'round';
  if (e.k === 'frost') {
    for (let i = 3; i > 0; i--) { g.globalAlpha = .5 - i * .12; objC(g, cx - ux * i * 4.4, cy - uy * i * 4.4, 3.4 - i * .7); objF(g, '#bff6ff'); } g.globalAlpha = 1; objHalo(g, cx, cy, 14, '#6ae4ff', .8); g.translate(cx, cy); g.rotate(t * 12 * (vx < 0 ? -1 : 1));
    putC(g, spr('shF', 16, 16, g => { g.translate(8, 8); g.scale(.86, .86); objIcon.frost(g); }), 0, 0); objLight(cx, cy, 44, '#8aeaff', .7);
  } else {
    for (let i = 4; i > 0; i--) { g.globalAlpha = .6 - i * .12; objC(g, cx - ux * i * 3.8 + Math.sin(t * 40 + i) * .8, cy - uy * i * 3.8, 4.2 - i * .75); objF(g, i % 2 ? '#e060ff' : '#7a3cff'); } g.globalAlpha = 1; objHalo(g, cx, cy, 17, '#e060ff', .85); g.translate(cx, cy);
    putC(g, spr('shP', 14, 14, g => { g.translate(7, 7); objC(g, 0, 0, 4.6); objInk(g, objRG(g, 0, 0, 4.8, '#ffffff', '#ffd6ff', '#ff6cf0'), '#4a0f8a', 1.6); }), 0, 0, 1 + .12 * Math.sin(t * 40)); g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 1.7 + Math.floor(t * 24) * 1.3, r = i % 2 ? 7.4 : 4.4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } objS(g, '#fff0a0', .9); objLight(cx, cy, 52, '#e080ff', .8);
  }
};
