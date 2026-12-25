// ============================================================================
// gfx/mechart.js : art of the second wave of moves and machines (sim/mech.js)
//   swing hooks · rails · portals · balloons · barrels ·
//   boosters · keys · braziers · seals · letters · tide bubble
// Colour code: cyan = it moves you · gold = collect it · ember = light it.
// Locks, bars, quicksand and odd gravity are tiles: see gfx/tiles.js.
// ============================================================================
// lands without creature art of their own wear their older cousin's (this file is the last of the art to load)
for (const k in THEMES) { const b = THEMES[k].base; if (b) for (const R of [objPlatArt, OBJ_DOOR, FOEC, foeWear]) if (!R[k] && R[b]) R[k] = R[b]; }
{ const f = DRAW.shade; DRAW.shade = (g, e, W, x, y, t) => { objBase = 1; try { f(g, e, W, x, y, t); } finally { objBase = 0; } }; }

const mechTh = W => THEMES[objTK(W)];
const mechMetal = th => [mix(th.bodyHi, '#e4ecff', .62), mix(th.bodyHi, '#8892b4', .6), mix(th.bodyLo, '#3a4060', .5)];     // light, mid, dark of any land's iron
// ---------------------------------------------------------------- what a level's machines look like, worked out once: portal colours, rail posts, hook hangers
let MECHI = null;
const MECH_PORT = ['#a86bff', '#22e0c0', '#ff6ab4', '#a4f04a', '#3fa8ff', '#ffb648', '#f2f2ff'];
function mechInfo(W) {
  if (MECHI && MECHI.L === W.L) return MECHI; const I = MECHI = { L: W.L, port: {}, post: new Map(), hang: new Map() }, E = W.L.ents.filter(e => e.t === 'portal'), th = THEMES[W.L.def.theme] || THEMES.vale;
  // portals that lead to each other share a colour; the colours that stand out most in this land come first
  const far = c => { let d = 1e9; for (const q of [th.body, th.top, th.bodyHi, th.sky[2]]) { const a = hex(c), b = hex(q); d = Math.min(d, Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])); } return Math.min(d, 210); }, cols = MECH_PORT.map((c, i) => [c, far(c) - i * 4]).sort((a, b) => b[1] - a[1]).map(q => q[0]), id = {}; let n = 0;
  const root = k => { while (id[k] !== undefined && id[k] !== k) k = id[k]; return k; }; for (const e of E) { id[e.name] ??= e.name; id[e.to] ??= e.to; const a = root(e.name), b = root(e.to); if (a !== b) id[b] = a; }
  const num = {}; for (const e of E) { const r = root(e.name); if (num[r] === undefined) num[r] = n++; I.port[e.id] = num[r]; } I.cols = cols; return I;
}

// ---------------------------------------------------------------- SWING HOOK: a glass ring on a chain, vine or rope; without a ceiling it hovers on little wings
const mechDashP = [new Path2D('M13 5.5l6.5 6.5-6.5 6.5M4 12h14M4 6.4h4.4M4 17.6h4.4')];
const mechDashS = () => spr('mkdash', 30, 30, g => { g.translate(15, 15); objC(g, 0, 0, 12.4); objF(g, 'rgba(8,16,40,.9)'); objS(g, '#ffffff', 1.7); g.scale(.68, .68); g.translate(-12, -12); g.lineCap = g.lineJoin = 'round'; objS2(g, '#ffffff', 3); });
const objS2 = (g, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(mechDashP[0]); };
const mechHookS = K => spr('mkhook' + K, 26, 30, g => {
  const th = THEMES[K], m = mechMetal(th); g.translate(13, 17); g.lineCap = g.lineJoin = 'round'; objP(g, -3.4, -13.4, 3.4, -13.4, 2.4, -7, -2.4, -7); objInk(g, objG(g, -3, 0, 3, 0, m[0], m[1], m[2]), th.edge, 2);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 2, -8.4); g.quadraticCurveTo(s * 9.6, -9.6, s * 10.4, -3); g.quadraticCurveTo(s * 7.4, -5.6, s * 4, -5.6); g.closePath(); objInk(g, s < 0 ? m[0] : m[1], th.edge, 2); }
  objC(g, 0, 0, 6.6); objS(g, th.edge, 6); objS(g, objG(g, 0, -8, 0, 8, '#d8ffff', '#4fe6fa', '#0f8ec4'), 3.7); g.beginPath(); g.arc(0, 0, 6.9, Math.PI * 1.08, Math.PI * 1.62); objS(g, '#ffffff', 1.2); g.beginPath(); g.arc(0, 0, 6.2, .3, 1); objS(g, 'rgba(255,255,255,.7)', .8); objC(g, 0, -10.4, 1.4); objF(g, '#ffd84a');
});
const mechWing = () => spr('mkwing', 16, 14, g => { g.translate(2, 11); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(0, -7, 6, -10.4, 12, -8.6); g.quadraticCurveTo(11.6, -6, 9.4, -5); g.quadraticCurveTo(9.6, -2.6, 6.6, -2); g.quadraticCurveTo(5, .6, 0, 0); g.closePath(); objInk(g, objG(g, 0, -10, 0, 0, '#ffffff', '#b8f4ff', '#58c8ea'), '#123a5a', 1.8); });
function mechHang(W, e) {                            // [length to the ceiling, style], or 0
  const I = mechInfo(W); let h = I.hang.get(e.id); if (h !== undefined) return h; const c = Math.floor((e.x + 6) / T); let r = Math.floor(e.y / T); const wood = objTK(W) === 'bog'; for (let i = 0; i < (wood ? 80 : 9) && r >= 0; i++, r--) if (sol(W, c, r)) break; h = wood && r < 0 ? e.y : r >= 0 && sol(W, c, r) ? e.y - 8 - (r + 1) * T : -1; if (h < 0) h = r >= 0 && sol(W, c, r) ? 0 : -1; I.hang.set(e.id, h); return h;
}
const MECH_VINE = { vale: 1, root: 1, bog: 1, reef: 1, trench: 1 }, MECH_ROPE = { sky: 1, storm: 1, fair: 1, dune: 1, ink: 1 };
DRAW.hook = (g, e, W, x, y, t) => {
  const K = objTK(W), th = THEMES[K], P = W.P, cx = x + 6, cy = y + 6, on = P.hook === e.id, air = P.st === 'play' && !P.hook && !P.ground && !P.swim && !P.rail && P.grav > 0 && P.dashT <= 0, near = air && hookNear(W, P) === e, len = mechHang(W, e), d = Math.hypot(P.x + 5 - cx, P.y + 8 - cy), id = e.id || 0, sw = on ? clamp(P.ha, -1.4, 1.4) * .2 : Math.sin(t * 1.3 + id) * .05, k = objEase(W, e, near ? 1 : 0, 16);
  if (len >= 0) {                                          // hanger
    const y0 = cy - 13 - len, bow = Math.sin(t * 1.1 + id * 2) * Math.min(2.4, len * .05); const pth = () => { g.beginPath(); g.moveTo(cx, y0 - 2); g.quadraticCurveTo(cx + bow + sw * 6, y0 + len * .55, cx + sw * 9, cy - 10); }; g.lineCap = 'round';
    if (MECH_VINE[K]) { const c = K === 'reef' || K === 'trench' ? ['#3f9a80', '#8af0c8'] : ['#4a7a34', '#a4e060']; pth(); objS(g, th.edge, 4); objS(g, c[0], 2.3); objS(g, c[1], .7); for (let i = Math.max(1, Math.floor((V.y - y0) / 11)); i < len / 11; i++) { const q = i * 11 / len, s = i % 2 ? 1 : -1, X = cx + (bow + sw * 6) * 2 * q * (1 - q) + sw * 9 * q * q; g.beginPath(); g.ellipse(X + s * 3.2, y0 + i * 11, 3.4, 1.5, s * (.5 + Math.sin(t * 1.7 + i) * .12), 0, TAU); objInk(g, i % 3 ? c[1] : th.top, th.edge, 1.2); } }
    else if (MECH_ROPE[K]) { pth(); objS(g, th.edge, 3.8); objS(g, '#c89a5a', 2.2); g.setLineDash(MECH_D1); objS(g, '#fff0c0', 1); g.setLineDash(objNoDash); }
    else { const m = mechMetal(th); pth(); g.setLineDash(MECH_D2); objS(g, th.edge, 4.6); objS(g, m[1], 2.6); g.setLineDash(MECH_D3); g.lineDashOffset = 3.4; objS(g, th.edge, 2.6); objS(g, m[0], 1.2); g.setLineDash(objNoDash); g.lineDashOffset = 0; }
    objR(g, cx - 4.6, y0 - 2.6, 9.2, 3.8, 1.4); objInk(g, th.bodyHi, th.edge, 1.8);
  } else { const f = Math.sin(t * 9 + id) * .35; for (const s of [-1, 1]) { g.save(); g.translate(cx + s * 6, cy - 7); g.scale(s, 1); g.rotate(-.25 + f); put(g, mechWing(), -2, -11); g.restore(); } }
  // reach: a dotted bowl, seen only when Cinder is close enough to care
  const far = clamp((e.r * 1.75 - d) / 46, 0, 1) * (P.st === 'play' && !P.hook && P.y + 8 > cy - 6 ? 1 : 0); if (far > .02 && !near) { g.globalAlpha = far * (objLite ? .6 : .42); g.setLineDash(MECH_D4); g.lineDashOffset = -t * 7; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, e.r, .12, Math.PI - .12); objS(g, objLite ? '#0f6a9c' : OBJ_CY[1], 1.5); g.setLineDash(objNoDash); g.lineDashOffset = 0; g.globalAlpha = 1; }
  objGlow(g, cx, cy, 18 + k * 10, on ? '#ffa040' : OBJ_CY[1], .45 + .1 * Math.sin(t * 3 + id) + k * .35); objLight(cx, cy, 52 + k * 20, on ? '#ffb060' : OBJ_CY[1], .7);
  g.save(); g.translate(cx, cy); g.rotate(sw); const z = 1 + k * .12 * (1 + Math.sin(t * 16) * .4); put(g, mechHookS(K), -13 * z, -17 * z, z); g.restore();
  if (k > .02 && near) {                                   // DASH NOW
    const px = P.x + 5, py = P.y + 7, dx = px - cx, dy = py - cy, l = Math.hypot(dx, dy) || 1, q = (t * 2.2) % 1; g.lineCap = 'round'; g.setLineDash(MECH_D5); g.lineDashOffset = t * 46; g.beginPath(); g.moveTo(px - dx / l * 11, py - dy / l * 11); g.lineTo(cx + dx / l * 13, cy + dy / l * 13); g.globalAlpha = k; objS(g, 'rgba(6,24,54,.75)', 4); objS(g, '#fff3c0', 2); g.setLineDash(objNoDash); g.lineDashOffset = 0;
    const R = 15 + Math.sin(t * 14) * 1; for (const [c, w] of [['rgba(6,24,54,.85)', 5.4], ['#ffffff', 2.8]]) for (let i = 0; i < 4; i++) { const a = t * 2.6 + i * TAU / 4; g.beginPath(); g.arc(cx, cy, R, a, a + 1.02); objS(g, c, w); } g.globalAlpha = k * (1 - q); objC(g, cx, cy, 34 - q * 19); objS(g, '#ffe27a', 2.2); g.globalAlpha = k;
    if (V.touch) putC(g, mechDashS(), cx + (dx > 0 ? -1 : 1) * 24, cy - 6, (.84 + .1 * Math.sin(t * 14)) * (.6 + .4 * k)); g.globalAlpha = 1;
  }
};
const MECH_D1 = [2.4, 2.2], MECH_D2 = [4.6, 5], MECH_D3 = [2.2, 7.4], MECH_D4 = [.1, 6.2], MECH_D5 = [5, 6];

// ---------------------------------------------------------------- GRIND RAIL: twin-toned steel on posts, with a light that runs along it
function mechPosts(W, e) {                          // [x, y on the rail, length, kind 1 stands | -1 hangs | 0 floats]
  const I = mechInfo(W); let L = I.post.get(e.id); if (L) return L; L = []; const p = e.pts, x0 = p[0][0], x1 = p[p.length - 1][0], n = Math.max(1, Math.round((x1 - x0) / 74)); for (let i = 0; i <= n; i++) {
    const x = clamp(x0 + (x1 - x0) * i / n, x0 + 5, x1 - 5), y = railY(e, x), c = Math.floor(x / T); let a = 0, b = 0; for (let r = Math.floor((y + 1) / T), k = 0; k < 11 && r < W.h; k++, r++) if (sol(W, c, r) || isSlope(tAt(W, c, r))) { a = r * T + (isSlope(tAt(W, c, r)) ? 8 : 0) - y; break; } else if (tAt(W, c, r) !== WATER && tAt(W, c, r) !== QSAND && TF[tAt(W, c, r)] & (F_HURT | F_LIQ)) { a = (r + 1) * T - y; break; } for (let r = Math.floor((y - 18) / T), k = 0; k < 9 && r >= 0; k++, r--) if (sol(W, c, r)) { b = y - (r + 1) * T; break; }
    L.push(x, y, a > 0 && (a < 100 || !b) ? a : b, a > 0 && (a < 100 || !b) ? 1 : b > 0 ? -1 : 0); } I.post.set(e.id, L); return L;
}
const mechFoot = K => spr('mkfoot' + K, 18, 8, g => { const th = THEMES[K], m = mechMetal(th); g.translate(9, 7); objP(g, -6.4, 0, -4.2, -4, 4.2, -4, 6.4, 0); objInk(g, objG(g, 0, -4, 0, 0, m[1], m[2]), th.edge, 1.8); });
const mechClamp = K => spr('mkclamp' + K, 14, 14, g => { const th = THEMES[K], m = mechMetal(th); g.translate(7, 5); objP(g, -4.6, -.4, 4.6, -.4, 2.4, 6.4, -2.4, 6.4); objInk(g, objG(g, -4, 0, 4, 0, m[0], m[1], m[2]), th.edge, 2); objC(g, 0, 2.6, 1.2); objF(g, '#ffd84a'); });
const mechKnob = K => spr('mkknob' + K, 14, 14, g => { const th = THEMES[K]; g.translate(7, 7); objC(g, 0, 0, 4.2); objInk(g, objRG(g, -1.2, -1.4, 5.6, '#ffffff', '#6af0ff', '#1488c0'), th.edge, 2.2); });
DRAW.rail = (g, e, W, x, y, t) => {
  if (!e.pts) return; const K = objTK(W), th = THEMES[K], m = mechMetal(th), p = e.pts, vx0 = V.x - 12, vx1 = V.x + V.vw / V.zoom + 12, L = mechPosts(W, e), P = W.P, on = P.rail === e.id;
  for (let i = 0; i < L.length; i += 4) { const X = L[i], Y = L[i + 1], l = L[i + 2], k = L[i + 3]; if (X < vx0 || X > vx1) continue; g.lineCap = 'butt';
    if (k > 0) { g.beginPath(); g.moveTo(X, Y + 3); g.lineTo(X, Y + l); objS(g, th.edge, 5); objS(g, m[2], 2.8); g.beginPath(); g.moveTo(X - .7, Y + 3); g.lineTo(X - .7, Y + l); objS(g, m[1], .9); put(g, mechFoot(K), X - 9, Y + l - 7); }
    else if (k < 0) { g.beginPath(); g.moveTo(X, Y + 3); g.quadraticCurveTo(X + 9, Y + 5, X + 9, Y - 5); g.lineTo(X + 9, Y - l); objS(g, th.edge, 3.8); objS(g, m[1], 1.7); }
    else { g.save(); g.translate(X, Y + 12 + Math.sin(t * 2 + X) * 1.2); objP(g, 0, 5, -3.4, 0, 0, -4, 3.4, 0); objInk(g, objPulse(t, .7, X) > .5 ? '#c9fdff' : '#6af0ff', th.edge, 2); g.restore(); objGlow(g, X, Y + 12, 11, OBJ_CY[1], .5); }
    put(g, mechClamp(K), X - 7, Y - 1.6); }
  // only the visible stretch is drawn, however long the ride
  let a = 0, b = p.length - 1; while (a < b - 1 && p[a + 1][0] < vx0) a++; while (b > a + 1 && p[b - 1][0] > vx1) b--; const path = o => { g.beginPath(); for (let i = a; i <= b; i++) i === a ? g.moveTo(p[i][0], p[i][1] + o) : g.lineTo(p[i][0], p[i][1] + o); };
  g.lineCap = g.lineJoin = 'round'; if (!objLite) { g.globalAlpha = .28; path(2); objS(g, OBJ_CY[1], 11); g.globalAlpha = 1; } path(2.2); objS(g, mix(th.edge, '#060a18', .35), 7); objS(g, m[1], 4.7); path(3.4); objS(g, m[2], 1.7); path(.9); objS(g, '#38d8f4', 1.9); path(.5); objS(g, '#eaffff', .8);
  for (const i of [0, p.length - 1]) if (p[i][0] > vx0 && p[i][0] < vx1) putC(g, mechKnob(K), p[i][0], p[i][1] + 2);
  // running glints: spaced along the whole rail, they wake up and race ahead when someone rides it
  const ln = p[p.length - 1][0] - p[0][0], sp = on ? Math.sign(P.rv) * 300 : 58, gap = 104, S = spr('mkglint', 34, 7, g => { g.fillStyle = objG(g, 0, 0, 34, 0, 'rgba(255,255,255,0)', '#ffffff', 'rgba(255,255,255,0)'); objE(g, 17, 3.5, 17, 1.7); g.fill(); }); for (let o = ((t * sp) % gap + gap) % gap + Math.floor((vx0 - p[0][0]) / gap) * gap; o < ln; o += gap) { const X = p[0][0] + o; if (o < 12 || X < vx0 || X > vx1 || X > p[p.length - 1][0] - 12) continue; const Y = railY(e, X), s = RLs; g.save(); g.translate(X, Y + 1); g.rotate(Math.atan(s)); g.globalAlpha = on ? 1 : .8; put(g, S, -17, -3.5); g.restore(); }
  if (on) { const X = P.x + 5, Y = railY(e, X) + 1, s = RLs, d = Math.sign(P.rv) || 1; g.save(); g.translate(X, Y); g.rotate(Math.atan(s)); g.scale(d, 1); const F = HR.fl || HERO_FL.ember; for (const [w, l, c] of [[4.4, 46, F.a], [2.6, 34, F.b], [1.2, 22, F.c]]) { objP(g, 2, -w / 2, 2, w / 2, -l * (.85 + .15 * Math.sin(t * 40)), 0); objF(g, c); } for (let i = 0; i < 6; i++) { const u = (t * 5 + i / 6) % 1, h = hash2(i, Math.floor(t * 5 + i / 6)); g.globalAlpha = 1 - u; objL(g, -u * 26, -u * (4 + h * 14) + u * u * 9, -u * 26 - 5, -u * (3 + h * 12) + u * u * 9, i % 2 ? '#ffffff' : F.b, 1.2); } g.restore(); g.globalAlpha = 1; objGlow(g, X, Y, 18, F.g, .8); objLight(X, Y, 46, F.g, .8); }
  const mx = clamp(P.x + 5, p[0][0], p[p.length - 1][0]); if (!objLite) { for (let X = Math.max(p[0][0], vx0) + 20; X < Math.min(p[p.length - 1][0], vx1); X += 72) light(X, railY(e, X), 40, OBJ_CY[1], .38); } else objLight(mx, railY(e, mx), 30, OBJ_CY[1], .3);
};

// ---------------------------------------------------------------- PORTALS: a pool of light in a carved frame. Same colour and same sign = same pair
const MECH_SIGN = [g => objC(g, 0, 0, 2.3), g => objP(g, 0, -2.7, 2.6, 2, -2.6, 2), g => { g.beginPath(); g.rect(-2.1, -2.1, 4.2, 4.2); }, g => objP(g, 0, -3, 2.4, 0, 0, 3, -2.4, 0), g => { g.beginPath(); g.arc(0, 0, 2.7, .9, TAU - .9); g.quadraticCurveTo(-.4, 0, 1.68, 2.1); g.closePath(); }, g => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 1.3 : 3; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }, g => { g.beginPath(); g.rect(-2.8, -.9, 5.6, 1.8); g.rect(-.9, -2.8, 1.8, 5.6); }];
const mechSwirl = (c, v) => spr('mkswirl' + c + v, 64, 64, g => {
  g.translate(32, 32); if (!v) { objC(g, 0, 0, 31); objF(g, objRG(g, 0, 0, 31, '#ffffff', mix(c, '#ffffff', .55), c, mix(c, '#0a0428', .45), mix(c, '#06021a', .75))); }
  g.lineCap = 'round'; for (let k = 0; k < (v ? 3 : 5); k++) { g.save(); g.rotate(k * TAU / (v ? 3 : 5)); g.beginPath(); for (let i = 0; i <= 26; i++) { const q = i / 26, a = q * (v ? 4.4 : 3.6), r = 3 + q * 26; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } objS(g, v ? 'rgba(255,255,255,.8)' : rgba(mix(c, '#ffffff', .35), .55), v ? 1.8 : 5); g.restore(); }
});
// frame for a door that stands on a wall: seen half from the side, opening toward +x, pivot at the middle of its back
const mechPortF = (K, c, n) => spr('mkpf' + K + c + n, 30, 52, g => {
  const th = THEMES[K], m = mechMetal(th); g.translate(9, 26); g.beginPath(); g.ellipse(4.6, 0, 8.6, 18.6, 0, 0, TAU); objS(g, th.edge, 8.4); objS(g, objG(g, 0, -20, 0, 20, m[0], m[1], m[2]), 5.8); g.beginPath(); g.ellipse(4.6, 0, 8.6, 18.6, 0, 0, TAU); objS(g, mix(c, '#ffffff', .25), 1.6);
  objR(g, -7, -21.4, 7, 42.8, 2.4); objInk(g, objG(g, -7, 0, 0, 0, m[2], m[1]), th.edge, 2.2); for (const s of [-1, 1]) { g.save(); g.translate(4.6, s * 20); objC(g, 0, 0, 4.4); objInk(g, '#120a22', th.edge, 2); MECH_SIGN[n % 7](g); objF(g, mix(c, '#ffffff', .4)); g.restore(); }
});
// free-standing hoop
const mechPortO = (K, c, n) => spr('mkpo' + K + c + n, 40, 52, g => {
  const th = THEMES[K], m = mechMetal(th); g.translate(20, 26); objE(g, 0, 0, 13, 19.4); objS(g, th.edge, 8.4); objS(g, objG(g, -12, -20, 12, 20, m[0], m[1], m[2]), 5.8); objE(g, 0, 0, 13, 19.4); objS(g, mix(c, '#ffffff', .25), 1.6); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; objC(g, Math.cos(a) * 13, Math.sin(a) * 19.4, 1.8); objInk(g, mix(c, '#ffffff', .7), th.edge, 1.4); }
  for (const s of [-1, 1]) { g.save(); g.translate(0, s * 20); objC(g, 0, 0, 4.8); objInk(g, '#120a22', th.edge, 2.2); MECH_SIGN[n % 7](g); objF(g, mix(c, '#ffffff', .4)); g.restore(); }
});
const MECH_ROT = { R: 0, D: Math.PI / 2, L: Math.PI, U: -Math.PI / 2 };
DRAW.portal = (g, e, W, x, y, t) => {
  const K = objTK(W), I = mechInfo(W), n = I.port[e.id] || 0, c = I.cols[n % I.cols.length], cx = x + e.w / 2, cy = y + e.h / 2, hot = Math.max(0, e.tm || 0) / .34, P = W.P, near = clamp(1.4 - Math.hypot(P.x + 5 - cx, P.y + 8 - cy) / 60, 0, 1), z = 1 + hot * .22 + Math.sin(t * 3 + n) * .02;
  objGlow(g, cx, cy, 40 + hot * 30, c, .55 + near * .2); objLight(cx, cy, 86 + hot * 40, c, .85); g.save(); g.translate(cx, cy);
  if (e.d) {
    g.rotate(MECH_ROT[e.d]); const b = e.d === 'R' || e.d === 'L' ? e.w / 2 : e.h / 2; g.translate(-b + 1, 0);
    g.save(); g.translate(4.6, 0); g.scale(8.4 / 31 * z, 18.4 / 31 * z); g.rotate(-t * 1.7); putC(g, mechSwirl(c, 0), 0, 0); g.rotate(-t * 1.3); g.globalAlpha = .8; putC(g, mechSwirl(c, 1), 0, 0); g.restore(); put(g, mechPortF(K, c, n), -9, -26);
    // motes drawn in, from the side you have to come from
    for (let i = 0; i < 7; i++) { const u = (t * (.5 + hash2(i, 4) * .4) + hash2(i, 9)) % 1, q = 1 - u, s = (hash2(i, 2) - .5) * 40; g.globalAlpha = Math.sin(u * Math.PI) * .9; objC(g, 9 + q * q * 34, s * (.35 + q * .65), .8 + q * .8); objF(g, i % 2 ? '#ffffff' : mix(c, '#ffffff', .5)); }
    g.globalAlpha = .5 + .3 * Math.sin(t * 5); for (let i = 0; i < 2; i++) { const X = 25 - ((t * 11 + i * 7) % 14); g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(X + 3, -4.4); g.lineTo(X, 0); g.lineTo(X + 3, 4.4); objS(g, 'rgba(10,6,30,.6)', 3.6); objS(g, mix(c, '#ffffff', .6), 1.6); } g.globalAlpha = 1;
  } else {
    g.save(); g.scale(12.6 / 31 * z, 19 / 31 * z); g.rotate(-t * 1.7); putC(g, mechSwirl(c, 0), 0, 0); g.rotate(-t * 1.3); g.globalAlpha = .8; putC(g, mechSwirl(c, 1), 0, 0); g.restore(); put(g, mechPortO(K, c, n), -20, -26); for (let i = 0; i < 6; i++) { const a = t * 1.4 + i * TAU / 6, r = 1 + .12 * Math.sin(t * 3 + i); objSparkle(g, Math.cos(a) * 18 * r, Math.sin(a) * 25 * r, 2.2, i % 2 ? '#ffffff' : mix(c, '#ffffff', .5)); }
  }
  g.restore();
};

// ---------------------------------------------------------------- BALLOONS
const MECH_BAL = [['#ffd0de', '#ff5c8c', '#a8184e'], ['#d6faff', '#3cc8f8', '#1260a8'], ['#e6ffd0', '#6ed84a', '#1f7a3c'], ['#ecdcff', '#a070ff', '#4a22a8']];
const mechBalS = v => spr('mkbal' + v, 28, 30, g => { const c = MECH_BAL[v]; g.translate(14, 13); g.beginPath(); g.moveTo(-2.6, 13.6); g.lineTo(0, 10.4); g.lineTo(2.6, 13.6); g.closePath(); objInk(g, c[1], '#2a0f2e', 1.8); g.beginPath(); g.moveTo(0, 11.4); g.bezierCurveTo(-6, 9.4, -10.4, 3.6, -10.4, -1.4); g.bezierCurveTo(-10.4, -8, -5.6, -11.4, 0, -11.4); g.bezierCurveTo(5.6, -11.4, 10.4, -8, 10.4, -1.4); g.bezierCurveTo(10.4, 3.6, 6, 9.4, 0, 11.4); g.closePath(); objInk(g, objRG(g, -3, -4.6, 17, '#ffffff', c[0], c[1], c[1], c[2]), '#2a0f2e', 2.2);
  objE(g, -4.4, -5.6, 2.2, 3.4, .5); objF(g, 'rgba(255,255,255,.92)'); objC(g, -6, -.4, .9); objF(g, 'rgba(255,255,255,.7)'); g.beginPath(); g.arc(0, -1, 8.2, .3, 1.35); g.lineCap = 'round'; objS(g, 'rgba(255,255,255,.45)', 1.5); g.save(); g.translate(1.4, .6); objStar(g, 3.8); objF(g, 'rgba(255,255,255,.5)'); g.restore(); });
DRAW.balloon = (g, e, W, x, y, t) => { objTK(W);
  const v = ((e.id | 0) % 4 + 4) % 4, tm = Math.max(0, e.tm || 0), cx = x + 9, cy = y + 9, back = objSince(W, e, tm > 0 ? 0 : 1), c = MECH_BAL[v];
  if (e.dx && e.bx !== undefined) { const X = e.bx + 9; g.globalAlpha = objLite ? .5 : .3; g.setLineDash(objDash); g.lineCap = 'round'; objL(g, X - e.dx * T, e.by + 10, X + e.dx * T, e.by + 10, objLite ? '#ffffff' : c[0], 1.6); g.setLineDash(objNoDash); g.globalAlpha = 1; }
  if (tm > 0) { const k = 1 - tm / (e.back || 3); g.globalAlpha = .55; objE(g, cx, cy, 9, 10); g.setLineDash(MECH_D6); objS(g, 'rgba(20,10,40,.5)', 2.8); objS(g, c[0], 1.2); g.setLineDash(objNoDash); g.globalAlpha = .9; g.beginPath(); g.ellipse(cx, cy, 9, 10, 0, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.lineCap = 'round'; objS(g, c[1], 1.8); if (tm < .5) { const s = 1 - tm / .5; g.globalAlpha = .6; putC(g, mechBalS(v), cx, cy + 2, s * .9); } g.globalAlpha = 1; return; }
  const pop = back < .28 ? 1 + Math.sin(back / .28 * Math.PI) * .22 : 1, w = Math.sin(t * 2.6 + v * 2) * .035, sw = Math.sin(t * 1.3 + (e.id || 0)) * .09 - clamp((e.x - e.px) * .2, -.2, .2); g.save(); g.translate(cx, cy + 12); g.rotate(sw);
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.sin(t * 2 + v) * 4, 5, Math.sin(t * 2 + v + 1) * 2.4, 11); g.lineCap = 'round'; objS(g, 'rgba(30,14,46,.7)', 2.2); objS(g, '#fff4e0', .9); g.translate(0, -12); g.scale(pop * (1 + w), pop * (1 - w)); put(g, mechBalS(v), -14, -13); g.restore(); objGlow(g, cx, cy, 17, c[1], .22); objLight(cx, cy, 34, c[1], .5);
};
const MECH_D6 = [3, 3];

// ---------------------------------------------------------------- AIMABLE BARREL: a cask with one bright mouth. The arrow on its side and the dots both say where you will fly
const mechBarS = K => spr('mkbar' + K, 40, 48, g => {     // points up, pivot at 20,26
  const th = THEMES[K], wd = mix('#c07a3e', th.bodyHi, .22), li = mix(wd, '#ffe6b8', .55), da = mix(wd, th.edge, .62); g.translate(20, 26); g.beginPath(); g.moveTo(-8.8, 13); g.quadraticCurveTo(-14.4, 2, -9.8, -8.6); g.lineTo(9.8, -8.6); g.quadraticCurveTo(14.4, 2, 8.8, 13); g.quadraticCurveTo(0, 16.2, -8.8, 13); g.closePath(); objInk(g, objG(g, -12, 0, 12, 0, da, wd, li, wd, da), th.edge, 2.6); g.save(); g.clip(); for (const X of [-7, -2.6, 2.6, 7]) { g.beginPath(); g.moveTo(X * .8, 17); g.quadraticCurveTo(X * 1.3, 2, X * .86, -13); objS(g, rgba(da, .75), .9); } g.restore();
  for (const [Y, r] of [[8.8, 11.2], [-4.6, 11.6]]) { g.beginPath(); g.moveTo(-r, Y); g.quadraticCurveTo(0, Y + 3, r, Y); objS(g, th.edge, 5); objS(g, objG(g, -r, 0, r, 0, '#a8681c', '#ffd24a', '#fff3b0', '#f0a82a', '#8a5414'), 2.9); }
  // the mouth
  objP(g, -10.6, -7.6, -12.8, -13.8, 12.8, -13.8, 10.6, -7.6); objInk(g, objG(g, -12, 0, 12, 0, '#12689c', '#4fe4fa', '#e6ffff', '#3cc8ec', '#0f5a8c'), th.edge, 2.4); objE(g, 0, -13.8, 12.8, 3.6); objInk(g, '#d8ffff', th.edge, 2.2); objE(g, 0, -13.6, 9.9, 2.3); objF(g, '#0a1c3a');
  // arrow
  for (const [c, w] of [['#06263f', 6], ['#ffffff', 2.9]]) { g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, 7); g.lineTo(0, -1); g.moveTo(-4.6, 3.4); g.lineTo(0, -1.4); g.lineTo(4.6, 3.4); objS(g, c, w); }
});
const mechCrad = K => spr('mkcrad' + K, 40, 26, g => { const th = THEMES[K], m = mechMetal(th); g.translate(20, 6); g.lineCap = 'round'; g.beginPath(); g.moveTo(-15.4, 0); g.bezierCurveTo(-15, 14, 15, 14, 15.4, 0); objS(g, th.edge, 5.6); objS(g, m[1], 3.2); g.beginPath(); g.moveTo(-14.8, 2); g.bezierCurveTo(-13, 11, 4, 12.6, 9, 9); objS(g, m[0], .9); for (const s of [-1, 1]) { objC(g, s * 15.4, 0, 3); objInk(g, '#ffd24a', th.edge, 2); } });
// first part of the flight, in dots: straight, then as gravity takes over
function mechAim(g, W, cx, cy, a, e, t, k) {
  const ux = Math.sin(a), uy = -Math.cos(a), fl = flowAt(W, cx, cy), G = fl === FL_ANTI ? -1 : 1, lo = fl === FL_LOW ? .42 : 1; let x = cx + ux * 18, y = cy + uy * 18, vx = ux * e.v, vy = uy * e.v; const st = .034, o = (t * 1.6 % 1) * st; let q = o; x += vx * o; y += vy * o;
  for (let i = 0; i < 13; i++) { if (sol(W, Math.floor(x / T), Math.floor(y / T))) break; const f = 1 - (i + o / st) / 13.5, r = .8 + f * 1.7; g.globalAlpha = k * Math.min(1, f * 1.5) * (i ? 1 : o / st); objC(g, x, y, r + 1); objF(g, 'rgba(6,26,54,.7)'); objC(g, x, y, r); objF(g, i % 3 ? '#9af6ff' : '#ffffff'); q += st; if (q > e.ft) { vy += (vy * G < 0 ? PH.gUp : PH.gDn) * lo * G * st; vx *= .985; } x += vx * st; y += vy * st; } g.globalAlpha = 1;
}
DRAW.barrel = (g, e, W, x, y, t) => {
  const K = objTK(W), P = W.P, cx = x + 13, cy = y + 13, a = (e.ang || 0) * Math.PI / 180, inn = P.st === 'barrel' && P.bid === e.id, s = objSince(W, e, inn ? 1 : 0), tm = Math.max(0, e.tm || 0);
  if (e.dx || e.dy) { const ax = (e.bx === undefined ? e.x : e.bx) + 13, ay = (e.by === undefined ? e.y : e.by) + 13, bx = ax + (e.dx || 0) * T, by = ay + (e.dy || 0) * T; g.globalAlpha = objLite ? .6 : .36; g.setLineDash(objDash); g.lineCap = 'round'; objL(g, ax, ay, bx, by, objLite ? '#ffffff' : THEMES[K].glow, 1.8); g.setLineDash(objNoDash); g.lineWidth = 1.3; g.beginPath(); g.arc(ax, ay, 3.4, 0, TAU); g.moveTo(bx + 3.4, by); g.arc(bx, by, 3.4, 0, TAU); g.stroke(); g.globalAlpha = 1; }
  if (e.sw) { const b = e.a * Math.PI / 180 - Math.PI / 2, w = Math.min(Math.PI, e.sw * Math.PI / 180); g.globalAlpha = .5; g.lineCap = 'round'; g.setLineDash(MECH_D4); g.beginPath(); g.arc(cx, cy, 27, b - w, b + w); objS(g, objLite ? '#0f5a8c' : '#8af4ff', 1.6); g.setLineDash(objNoDash); g.globalAlpha = 1; }
  mechAim(g, W, cx, cy, a, e, t, inn ? 1 : .5 + .1 * Math.sin(t * 3)); objGlow(g, cx + Math.sin(a) * 14, cy - Math.cos(a) * 14, inn ? 24 : 15, OBJ_CY[1], inn ? .9 : .5 + .15 * Math.sin(t * 4)); objLight(cx, cy, 56, OBJ_CY[1], .7);
  put(g, mechCrad(K), cx - 20, cy - 2); mechBarrel(g, W, e, cx, cy, t, s, inn, tm);
};
function mechBarrel(g, W, e, cx, cy, t, s, inn, tm) {
  const K = objTK(W), P = W.P; let k = 1; if (inn) k = s < .16 ? 1 - .22 * Math.sin(s / .16 * Math.PI) : 1 + Math.sin(t * 22) * .02; else if (tm > 0) k = 1 + .24 * Math.sin(clamp((.55 - tm) / .3, 0, 1) * Math.PI); g.save(); g.translate(cx, cy); g.rotate((e.ang || 0) * Math.PI / 180); if (tm > .3) g.translate(0, (tm - .3) * 22); g.scale(2 - k, k); put(g, mechBarS(K), -20, -26); g.restore();
  if (inn) { const u = clamp(P.sT / (e.auto ? .3 : 2.8), 0, 1); g.lineCap = 'round'; objC(g, cx, cy, 21.5); objS(g, 'rgba(6,20,44,.55)', 4.6); g.beginPath(); g.arc(cx, cy, 21.5, -Math.PI / 2 + TAU * u, TAU - Math.PI / 2); objS(g, u > .7 && Math.sin(t * 30) > 0 ? '#ff7a3a' : '#ffe27a', 2.6); }
}

// ---------------------------------------------------------------- BOOSTER PADS
const mechBoostS = K => spr('mkboost' + K, 20, 9, g => { const th = THEMES[K], m = mechMetal(th); g.translate(2, 1); objR(g, 0, .6, 16, 6.8, 1.6); objInk(g, objG(g, 0, 0, 0, 7, m[1], m[2]), th.edge, 2); objR(g, 1, 1.4, 14, 4.6, 1); objF(g, '#0a2038'); objL(g, 1.4, .9, 14.6, .9, m[0], .8); });
const mechBoostC = d => spr('mkboostc' + d, 32, 14, g => { g.lineCap = g.lineJoin = 'round'; for (let i = -1; i < 5; i++) { const x = i * 8 + 4; g.beginPath(); g.moveTo(x - d * 2.2, 1.6); g.lineTo(x + d * 2.2, 7); g.lineTo(x - d * 2.2, 12.4); objS(g, '#0b5c8c', 3.8); objS(g, '#8af8ff', 2); } });
DRAW.boost = (g, e, W, x, y, t) => {
  const K = objTK(W), d = e.d || 1, hit = Math.max(0, e.tm || 0) / .25, C = mechBoostC(d), k = C.cv.width / C.w, o = (((t * -(64 + hit * 90) * d) % 8) + 8) % 8, id = e.id || 0; put(g, mechBoostS(K), x - 2, y);
  // chevrons race across the plate and again, as light, in the air above it
  g.drawImage(C.cv, o * k, 0, 14 * k, C.cv.height, x + 1, y + 2.2, 14, 4.8); g.save(); objAdd(g); g.globalAlpha = .5 + .16 * Math.sin(t * 6 + id) + hit * .5; g.drawImage(C.cv, o * k, 0, 16 * k, C.cv.height, x, y - 10 - hit * 3, 16, 9 + hit * 3); g.restore();
  objGlow(g, x + 8, y + 1, 15 + hit * 12, OBJ_CY[1], .35 + hit * .6); objLight(x + 8, y, 34, OBJ_CY[1], .6);
};

// ---------------------------------------------------------------- KEYS
DRAW.key = (g, e, W, x, y, t) => { objTK(W);
  const id = e.id || 0, cx = x + 7, cy = y + 7 + Math.sin(t * 2.3 + id) * 2; g.save(); g.translate(cx, cy); objAdd(g); g.rotate(t * .4); g.globalAlpha = .6; putC(g, objRays(), 0, 0, .72); g.restore(); objHalo(g, cx, cy, 20, '#ffc83a', .6 + .1 * Math.sin(t * 4)); g.save(); g.translate(cx, cy); g.rotate(-.62 + Math.sin(t * 1.7 + id) * .12); putC(g, objKeyS(), 1, 0, 1.06); g.restore();
  for (let i = 0; i < 3; i++) { const a = t * 1.6 + i * TAU / 3; objSparkle(g, cx + Math.cos(a) * 14, cy + Math.sin(a) * 10, 2.3 + Math.sin(t * 5 + i * 2), '#fffbe0'); } objLight(cx, cy, 60, '#ffd070', .85);
};
const MECHK = { W: null, p: [], n: 0 };             // the keys Cinder carries follow in a little row
function mechKeys(g, W, x, y, dt, t) {
  const M = MECHK, P = W.P, n = Math.min(5, W.keys | 0); if (M.W !== W) { M.W = W; M.p.length = 0; } while (M.p.length > n) M.p.pop(); if (!n) return; while (M.p.length < n) M.p.push({ x: x + 5, y: y - 4, vx: 0 });
  let tx = x + 5 - P.face * 15, ty = y - 1; for (let i = 0; i < n; i++) { const q = M.p[i]; if (Math.hypot(tx - q.x, ty - q.y) > 130) { q.x = tx; q.y = ty; } const k = 1 - Math.exp(-dt * (10 - i)); q.vx += ((tx - q.x) * k / Math.max(dt, .004) - q.vx) * .2; q.x += (tx - q.x) * k; q.y += (ty + Math.sin(t * 3 - i * 1.1) * 2 - q.y) * k; objGlow(g, q.x, q.y, 10, '#ffc83a', .5); g.save(); g.translate(q.x, q.y); g.scale(P.face, 1); g.rotate(clamp(q.vx * P.face * .0016, -.5, .6) - .35 + Math.sin(t * 2.4 + i) * .1); putC(g, objKeyS(), 0, 0, .74); g.restore(); objLight(q.x, q.y, 26, '#ffd070', .5); tx = q.x - P.face * 15; ty = q.y; }
}

// ---------------------------------------------------------------- BRAZIERS: cold bowl with a wisp of smoke → a flame that stays, or burns down for all to see
const mechBraz = (K, gr, lit) => spr('mkbraz' + K + gr + lit, 26, 24, g => {
  const th = THEMES[K], m = mechMetal(th), c = objGrp(gr); g.translate(13, 22); g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 1.4, -8); g.quadraticCurveTo(s * 3, -3, s * 6.4, 0); objS(g, th.edge, 4.4); objS(g, m[1], 2.2); } objR(g, -1.7, -9, 3.4, 9, 1); objInk(g, m[2], th.edge, 2);
  g.beginPath(); g.moveTo(-9.6, -15); g.quadraticCurveTo(-8, -7, 0, -7); g.quadraticCurveTo(8, -7, 9.6, -15); g.closePath(); objInk(g, objG(g, -9, 0, 9, 0, m[0], m[1], m[2]), th.edge, 2.4); objR(g, -10.4, -17.2, 20.8, 3.6, 1.7); objInk(g, objG(g, 0, -17, 0, -13, mix(m[0], '#ffffff', .4), m[1]), th.edge, 2.2); g.save(); g.translate(0, -10.8); objP(g, 0, -2.4, 1.9, 0, 0, 2.4, -1.9, 0); objInk(g, lit ? c[2] : c[1], th.edge, 1.4); g.restore();
  objE(g, 0, -16.8, 7.6, 1.6); objF(g, lit ? c[1] : '#1a1420'); if (!lit) for (const [X, Y] of [[-4, -17.6], [0, -18.2], [4, -17.5]]) { objE(g, X, Y, 2.7, 1.7, X * .1); objInk(g, '#4a3a40', '#1a1018', 1.2); }
});
// a copper grate in the floor; while it breathes, a soft column of steam stands on it
const ventS = n => spr('ob:vent' + n, n * T + 4, 12, g => {
  const w = n * T - 4; g.translate(4, 3); objR(g, -2.2, -1.4, w + 4.4, 9, 2.4); objF(g, '#1c0f1c'); objR(g, -1, -.2, w + 2, 6.4, 1.6); objF(g, objG(g, 0, 0, 0, 6, '#f2b478', '#b86a3c', '#6c3524'));
  for (let i = 0; i < n * 3; i++) { objR(g, 2 + i * (w - 4) / (n * 3), 1.3, (w - 4) / (n * 3) - 1.8, 3, .9); objF(g, '#2a1216'); } g.fillStyle = 'rgba(255,236,206,.75)'; g.fillRect(0, .1, w, .7);
}), ventP = () => spr('ob:ventp', 26, 26, g => { g.fillStyle = objRG(g, 13, 13, 13, 'rgba(255,255,255,.62)', 'rgba(244,240,255,.26)', 'rgba(232,228,255,0)'); g.fillRect(0, 0, 26, 26); });
DRAW.steamvent = (g, e, W, x, y, t) => {
  const n = e.n || 3, H = (e.hgt || 9) * T, k = (((W.t + (e.ph || 0)) % e.per) + e.per) % e.per, on = k < e.on, a = on ? Math.min(1, k * 7, (e.on - k) * 5) : 0, cx = x + e.w / 2; put(g, ventS(n), x - 4, y - 3);
  if (a > 0) { const S = ventP(), m = n * 5; for (let i = 0; i < m; i++) { const h = (i * .618) % 1, u = (t * (1.1 + h * .5) + h * 5 + i / m) % 1; g.globalAlpha = a * Math.min(1, u * 8, (1 - u) * 2.4) * .8; putC(g, S, cx + (h - .5) * (e.w - 10) + Math.sin(t * 3 + i * 2) * 2.4, y - 4 - u * (H - 10), .62 + u * .9); } g.globalAlpha = 1; objGlow(g, cx, y, 26, '#ffd9b0', a * .35); }
  else if (e.per - k < .62) { const S = ventP(); for (let i = 0; i < 3; i++) { const u = (t * 2.2 + i / 3) % 1; g.globalAlpha = (1 - u) * .8; putC(g, S, cx + (i - 1) * 9, y - 2 - u * 12, .3 + u * .3); } g.globalAlpha = 1; }
};
DRAW.bars = () => {};                                // tiles.js draws them, as one gate
// in the city they are dynamos: a coil under a globe. Asleep = an outlined bolt, awake = arcs around the globe
const mechDyn = (gr, lit) => spr('mkdyn' + gr + lit, 26, 32, g => {
  const c = objGrp(gr), E = '#0c0f24'; g.translate(13, 30); objR(g, -9, -6.4, 18, 6.4, 1.6); objInk(g, objG(g, 0, -6, 0, 0, '#5b678e', '#2b3354'), E, 2.2); for (const X of [-5.6, 5.6]) { objC(g, X, -3.2, 1.2); objF(g, lit ? c[2] : '#171c36'); }
  objR(g, -3.2, -17, 6.4, 11, 1); objInk(g, '#232a48', E, 2); g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const Y = -7.8 - i * 2.5; objL(g, -4.6, Y, 4.6, Y - .9, E, 2.9); objL(g, -4.6, Y, 4.6, Y - .9, lit ? c[1] : '#b3683c', 1.6); }
  objC(g, 0, -21, 5.4); objInk(g, lit ? objRG(g, -1.4, -22.4, 7, '#ffffff', c[2], c[1]) : objRG(g, -1.4, -22.4, 7, '#7b86ae', '#3b4468', '#20274a'), E, 2.2); objC(g, -1.8, -22.8, 1.3); objF(g, 'rgba(255,255,255,.8)');
});
function dynamoDraw(g, e, W, x, y, t) {
  const c = objGrp(e.g), lit = e.st ? 1 : 0, all = W.br && W.br[e.g], left = lit && e.dur && !all ? clamp((e.tm || 0) / e.dur, 0, 1) : 1, cx = x + 8, by = y + 18, gy = by - 21, id = e.id || 0, s = objSince(W, e, lit), f = Math.floor(t * 18); put(g, mechDyn((e.g | 0) % OBJ_GRP.length, lit), cx - 13, by - 30);
  if (!lit) { const u = objPulse(t, .8, id); g.globalAlpha = .55 + .45 * u; g.save(); g.translate(cx, gy - 14 - u); g.lineJoin = 'round'; objP(g, 1.6, -7, -4.2, 1, -.6, 1, -1.8, 7, 4.2, -1.2, .6, -1.2, 2.6, -7); objS(g, 'rgba(10,10,30,.8)', 3); objS(g, c[1], 1.4); g.restore(); g.globalAlpha = 1; if (e.dur) objC2(g, cx + 10, gy - 14, c[1]); objLight(cx, gy, 30, c[1], .4); return; }
  const z = .55 + .45 * left, low = left < .3 && !all && e.dur ? Math.sin(t * 26) > -.3 : 1; objGlow(g, cx, gy, 30 * z, c[0], .55); g.lineCap = g.lineJoin = 'round';
  if (low) for (let k = 0; k < (all ? 4 : 3); k++) { const a = hash2(f + k * 7, id) * TAU, r0 = 5, r1 = (11 + hash2(f, k) * 6) * z, m = (r0 + r1) / 2, w = (hash2(f, k + 9) - .5) * 1.1; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, gy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a + w) * m, gy + Math.sin(a + w) * m); g.lineTo(cx + Math.cos(a) * r1, gy + Math.sin(a) * r1); objS(g, c[0], 2.6); objS(g, '#ffffff', .9); }
  if (s < .5) { const k = s / .5; g.globalAlpha = 1 - k; objC(g, cx, gy, 6 + k * 30); objS(g, c[2], 3 * (1 - k) + .4); g.globalAlpha = 1; }
  if (e.dur && !all) { const R = 13.4; g.beginPath(); g.arc(cx, gy, R, 0, TAU); objS(g, 'rgba(10,10,30,.55)', 4.2); g.beginPath(); g.arc(cx, gy, R, -Math.PI / 2, -Math.PI / 2 + TAU * left); objS(g, left < .3 && Math.sin(t * 26) > 0 ? '#ffffff' : c[1], 2.4); }
  objLight(cx, gy, 84 * z, c[0], .9);
}
DRAW.brazier = (g, e, W, x, y, t) => {        // in a room whose down is up it hangs from the ceiling: the same thing mirrored
  const c = Math.floor((x + 8) / T), r = Math.floor((y + 9) / T), k = Math.floor((y - 8) / T), up = W.L && (W.flow || W.L.flow)[r * W.w + c] === FL_ANTI && sol(W, c, k); if (up) { g.save(); g.translate(0, (k + 1) * T + y + 18); g.scale(1, -1); } brazStand(g, e, W, x, y, t); if (up) g.restore();
};
const brazStand = (g, e, W, x, y, t) => {
  if (objTK(W) === 'volt') return dynamoDraw(g, e, W, x, y, t);
  const K = objTK(W), c = objGrp(e.g), lit = e.st ? 1 : 0, all = W.br && W.br[e.g], left = lit && e.dur && !all ? clamp((e.tm || 0) / e.dur, 0, 1) : 1, cx = x + 8, by = y + 18, fy = by - 16, s = objSince(W, e, lit), id = e.id || 0; objBraz(g, K, e, cx, by, lit);
  if (!lit) {                                              // unlit: an outline of the flame that belongs here
    const u = objPulse(t, .8, id); g.globalAlpha = .34 + .3 * u; g.save(); g.translate(cx, fy + .4); const z = .9 + .08 * u; g.scale(z, z); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-8.4, -1, -6.6, -8.4, -2.4, -11); g.quadraticCurveTo(-.2, -13, .6, -17); g.quadraticCurveTo(2.6, -13.6, 4.4, -10.4); g.bezierCurveTo(8, -5, 6, -.6, 0, 0); g.closePath(); objF(g, c[0]); g.globalAlpha = .75 + .25 * u; g.lineJoin = 'round'; objS(g, 'rgba(14,8,26,.75)', 3); objS(g, c[1], 1.3); g.restore(); g.globalAlpha = 1; if (e.dur) objC2(g, cx, fy - 7, c[1]);
    if (s < 1.2 && s > 0) for (let i = 0; i < 4; i++) { const k = s / 1.2; g.globalAlpha = (1 - k) * .6; objC(g, cx + Math.sin(k * 5 + i * 2) * 4, fy - 4 - k * 20 - i * 3, 2 + k * 3); objF(g, '#8a8098'); } g.globalAlpha = 1; objGlow(g, cx, fy, 10, c[0], .3 + .2 * u); objLight(cx, fy, 30, c[1], .4); return;
  }
  const pop = s < .4 ? 1 + Math.sin(s / .4 * Math.PI) * .7 : 1, low = left < .3 && !all && e.dur ? .75 + .25 * Math.sin(t * 26) : 1, z = (.42 + .58 * left) * pop * low * (all ? 1.12 : 1); objGlow(g, cx, fy - 7 * z, 30 * z, c[0], .5); objFlame(g, cx - 4, fy + .6, 7 * z, 12 * z, t + id, c); objFlame(g, cx + 4, fy + .6, 7 * z, 11 * z, t + id + 3, c); objFlame(g, cx, fy + 1.4, 12 * z, 22 * z, t + id + 1, c); if (s < .5) { const k = s / .5; g.globalAlpha = 1 - k; objC(g, cx, fy - 5, 6 + k * 30); objS(g, c[2], 3 * (1 - k) + .4); g.globalAlpha = 1; }
  if (e.dur && !all) {                                     // burn-down dial
    const Y = by - 5.6, R = 14.6; g.lineCap = 'round'; g.beginPath(); g.arc(cx, fy - 6, R, 0, TAU); objS(g, 'rgba(14,8,26,.55)', 4.4); g.beginPath(); g.arc(cx, fy - 6, R, -Math.PI / 2, -Math.PI / 2 + TAU * left); objS(g, left < .3 && Math.sin(t * 26) > 0 ? '#ffffff' : c[1], 2.4); const a = -Math.PI / 2 + TAU * left; objC(g, cx + Math.cos(a) * R, fy - 6 + Math.sin(a) * R, 2); objF(g, c[2]);
  }
  if (all) for (let i = 0; i < 4; i++) { const u = (t * .7 + i / 4) % 1; g.globalAlpha = Math.sin(u * Math.PI); objSparkle(g, cx + Math.sin(u * 6 + i * 2) * 8, fy - 8 - u * 22, 2.2, c[2]); } g.globalAlpha = 1; objLight(cx, fy - 6, 84 * z, c[0], .9);
};
const objBraz = (g, K, e, cx, by, lit) => put(g, mechBraz(K, (e.g | 0) % OBJ_GRP.length, lit), cx - 13, by - 22);
const objC2 = (g, x, y, c) => { g.lineCap = 'round'; objC(g, x, y, 3); objS(g, 'rgba(14,8,26,.7)', 3); objS(g, c, 1.1); g.beginPath(); g.moveTo(x, y - 1.7); g.lineTo(x, y); g.lineTo(x + 1.4, y + .6); objS(g, c, .9); };   // a tiny clock: this one burns out

// ---------------------------------------------------------------- SEALS: a two-faced medal, sun and moon, that turns over when struck
const mechSealS = k => spr('mkseal' + k, 26, 26, g => {
  const [c, hi, lo, e] = [['#ff6aa8', '#ffd0e4', '#b0245e', '#4a0a2c'], ['#5a86ff', '#cfe0ff', '#2a40b8', '#0c1650']][k]; g.translate(13, 13); objCog(g, 12, 9.4, 11.4); objInk(g, objG(g, 0, -11, 0, 11, '#fff3b0', '#f0b63a', '#9a5c18'), '#3a1c08', 2.2); objC(g, 0, 0, 8); objInk(g, objRG(g, -2, -3, 12, hi, c, lo), e, 1.8);
  if (!k) { objC(g, 0, 0, 2.8); objF(g, '#ffffff'); g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; objL(g, Math.cos(a) * 4.3, Math.sin(a) * 4.3, Math.cos(a) * 5.7, Math.sin(a) * 5.7, '#ffffff', 1.3); } } else { g.beginPath(); g.arc(-.4, 0, 5, .75, TAU - .75); g.quadraticCurveTo(-.6, 0, 3.26, 3.4); g.closePath(); objF(g, '#ffffff'); }
});
DRAW.seal = (g, e, W, x, y, t) => {
  const K = objTK(W), th = THEMES[K], ph = W.phase ? 1 : 0, hit = Math.max(0, e.tm || 0) / .45, cx = x + 8, cy = y + 8 + Math.sin(t * 2 + (e.id || 0)) * .8, s = objSince(W, e, ph), turn = s < .42 ? s / .42 : 1, a = turn * Math.PI * 3, f = turn < 1 ? Math.cos(a) : 1, face = turn < 1 && Math.cos(a) * (turn < .5 ? 1 : 1) < 0 ? 1 - ph : ph, c = ph ? '#7aa0ff' : '#ff8abc';
  if (sol(W, Math.floor(cx / T), Math.floor((y + 20) / T))) put(g, spr('mksealp' + K, 20, 12, g => { const m = mechMetal(th); g.translate(10, 11); objP(g, -7, 0, -4, -5, 4, -5, 7, 0); objInk(g, objG(g, 0, -5, 0, 0, m[1], m[2]), th.edge, 2); }), cx - 10, y + 5);
  objGlow(g, cx, cy, 20 + hit * 16, c, .5 + hit * .5); g.save(); g.translate(cx, cy); g.scale(Math.max(.12, Math.abs(f)) * (1 + hit * .12), 1 + hit * .12); putC(g, mechSealS(face), 0, 0); g.restore();
  // two little arrows chase each other: hit me and the colours trade places
  g.lineCap = 'round'; for (let i = 0; i < 2; i++) { const b = t * 1.9 + i * Math.PI, R = 14.6, q = b + 1.5; for (const [k, w] of [['rgba(12,8,30,.6)', 3.6], [i ? '#7aa0ff' : '#ff8abc', 1.7]]) { g.beginPath(); g.arc(cx, cy, R, b, q); g.moveTo(cx + Math.cos(q) * (R - 3), cy + Math.sin(q) * (R - 3)); g.lineTo(cx + Math.cos(q + .16) * R, cy + Math.sin(q + .16) * R); g.lineTo(cx + Math.cos(q) * (R + 3), cy + Math.sin(q) * (R + 3)); objS(g, k, w); } }
  if (hit > 0) { g.globalAlpha = hit; objC(g, cx, cy, 12 + (1 - hit) * 26); objS(g, '#ffffff', 2.6 * hit); g.globalAlpha = 1; } objLight(cx, cy, 52, c, .75);
};

// ---------------------------------------------------------------- E · M · B · E · R
const MECH_GLY = ['M4.4 0H0V8H4.4M0 4H3.6', 'M0 8V0L3.4 4.4L6.8 0V8', 'M0 0V8H2.8Q5.4 8 5.4 5.8Q5.4 3.8 2.8 3.8H0M2.6 3.8Q4.8 3.8 4.8 1.9Q4.8 0 2.6 0H0', 'M4.4 0H0V8H4.4M0 4H3.6', 'M0 8V0H2.8Q5.2 0 5.2 2.2Q5.2 4.4 2.8 4.4H0M2.6 4.4L5.4 8'], MECH_GW = [4.4, 6.8, 5.4, 4.4, 5.4];
const mechLetS = i => spr('mklet' + i, 20, 20, g => { const p = new Path2D(MECH_GLY[i]); g.translate(10 - MECH_GW[i] / 2, 6); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 6.2; g.strokeStyle = '#5a1c06'; g.stroke(p); g.save(); g.translate(0, .8); g.lineWidth = 5.4; g.stroke(p); g.restore(); g.lineWidth = 3.4; g.strokeStyle = objG(g, 0, -1, 0, 9, '#fffbd8', '#ffd84a', '#ff9a22'); g.stroke(p); g.lineWidth = .8; g.strokeStyle = 'rgba(255,255,255,.8)'; g.save(); g.translate(-.7, -.8); g.stroke(p); g.restore(); });
DRAW.letter = (g, e, W, x, y, t) => { objTK(W);
  const i = e.i || 0, cx = x + 6, cy = y + 6 + Math.sin(t * 2.4 + i * 1.3) * 2, q = Math.sin(t * 1.6 + i) * .1, s = 1 + .05 * Math.sin(t * 4 + i); objHalo(g, cx, cy, 20, '#ffa83a', .65); objFlame(g, cx, cy + 9, 17, 23 + Math.sin(t * 7 + i) * 2, t + i, ['rgba(255,90,30,.55)', 'rgba(255,170,50,.5)', 'rgba(255,240,180,.35)']); g.save(); g.translate(cx, cy); g.rotate(q); putC(g, mechLetS(i), 0, 0, s * 1.08); g.restore();
  for (let k = 0; k < 3; k++) { const a = t * 1.9 + k * TAU / 3 + i; objSparkle(g, cx + Math.cos(a) * 12, cy + Math.sin(a) * 9, 2.4 + Math.sin(t * 6 + k * 2), '#fffbe0'); } objLight(cx, cy, 58, '#ffc050', .9);
};

// ---------------------------------------------------------------- TIDE bubble
const mechBubS = () => spr('mkbub', 32, 32, g => { g.translate(16, 16); objC(g, 0, 0, 11.4); objF(g, objRG(g, 0, 0, 11.4, 'rgba(140,220,255,.1)', 'rgba(120,205,255,.16)', 'rgba(110,190,255,.6)')); objS(g, 'rgba(8,34,96,.75)', 3); objS(g, '#d8f6ff', 1.6); g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 8.6, Math.PI * 1.08, Math.PI * 1.44); objS(g, '#ffffff', 2.4); g.beginPath(); g.arc(0, 0, 8.6, Math.PI * 1.56, Math.PI * 1.62); objS(g, '#ffffff', 2); g.beginPath(); g.arc(0, 0, 8.8, .3, .95); objS(g, 'rgba(255,190,240,.85)', 1.4); });
DRAW.bub = (g, e, W, x, y, t) => { objTK(W); const tm = e.tm || 0, cx = x + 10, cy = y + 10, s = Math.min(1, .35 + tm * 5), w = Math.sin(t * 7 + (e.id || 0)) * .05 + clamp((e.vx || 0) * .0012, -.1, .1), old = tm > 3.4 ? .5 + .5 * Math.sin(t * 34) : 1; objGlow(g, cx, cy, 18, '#5ab8ff', .4); g.globalAlpha = .55 + .45 * old; g.save(); g.translate(cx, cy); g.scale(s * (1 + w), s * (1 - w)); putC(g, mechBubS(), 0, 0); g.restore(); for (let i = 0; i < 3; i++) { const u = (tm * 1.3 + i / 3) % 1; g.globalAlpha = (1 - u) * .8; objC(g, cx - Math.sign(e.vx || 0) * (10 + u * 9) + Math.sin(i * 3 + u * 5) * 3, cy + 5 - u * 9 - i * 2, 1.5 * (1 - u * .4)); objS(g, '#d8f6ff', .8); } g.globalAlpha = 1; objLight(cx, cy, 40, '#6ac0ff', .6); };

// ---------------------------------------------------------------- the carried keys move with the hero, to the pixel. (hero.js draws the burning tail on a hook, the head in a barrel and the echo; fx.js the volt arc)
{ const f = Hero.draw; Hero.draw = function (g, W, x, y, dt) { const A = g.globalAlpha; objTK(W); mechKeys(g, W, x, y, dt, V.t); g.globalAlpha = A; f.call(this, g, W, x, y, dt); }; }
