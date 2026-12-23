// ============================================================================
// gfx/hero.js : CINDER, the fox kit whose tail ends in the last living flame.
// Vector puppet: pose targets → springs → display list (one shared outline, then
// fills). Tail, scarf, cape and ears are simulated; the tail flame is the HUD of
// the hero: its colour is the power, its size is combo/fever, it gutters at 1 hp.
//   SKINS / TRAILS · Hero.draw / portrait / trailPreview / ghost / event / reset
// ============================================================================
const heroP2 = s => (typeof Path2D === 'undefined' ? null : new Path2D(s));
const HERO_P = {
  head: heroP2('M-1.2-5C2.2-5.4 5.1-4.3 6-1.6C6.3-.5 7.4.1 8.1 1.1C8.6 1.9 8.1 2.9 7 3.3C5.4 4 3.6 4.7 1 4.7C-1.4 4.8-3 4.5-4.2 4L-7.5 5.1C-7.1 3.8-7 3.2-6.6 2.5L-8.3 1.6C-7 .7-6.8-.5-6.4-1.6C-5.6-3.8-3.8-4.9-1.2-5Z'),
  mask: heroP2('M8.2 1.3C7 .7 5.7 1 4.4 2C2.6 1.1-.4 1.7-2 2.3C-3.6 2.6-5.2 1.9-6.6 2.5L-7.5 5.1L-4.2 4C-3 4.5-1.4 4.8 1 4.7C3.6 4.7 5.4 4 7 3.3C8.1 2.9 8.6 2 8.2 1.3Z'),
  crownShade: heroP2('M-6.4-1.6C-5.6-3.8-3.8-4.9-1.2-5C-3.4-3.6-4.6-1-4.6 1.4C-4.6 2.2-5.6 2.2-6.6 2.5L-8.3 1.6C-7 .7-6.8-.5-6.4-1.6Z'),
  ear: heroP2('M-2.9 1C-3.3-3-2.1-6.8-.6-8.8C-.1-9.4.6-9.3.9-8.6C2.2-5.9 3-2.6 2.8 1Z'),
  earIn: heroP2('M-1.6.6C-1.8-2.6-1-5.2 0-7C1-4.8 1.7-2.2 1.6.6Z'),
  earTip: heroP2('M-2.3-4.9C-1.8-6.8-1.2-8-.6-8.8C-.1-9.4.6-9.3.9-8.6C1.5-7.4 1.9-6.2 2.2-5C1.5-5.7 1-4.7.4-5.7C-.2-4.6-.9-5.6-1.4-4.5C-1.7-5-2-5-2.3-4.9Z'),
  body: heroP2('M-3 1C-4-1.2-3.4-4.6-1.8-5.8C0-6.6 2-6.4 2.9-5C3.9-3.2 3.9-.6 3 1C1.7 2.1-1.9 2.1-3 1Z'),
  belly: heroP2('M2.8-5C1.1-4.8.4-3 .5-1.4C.6.4 1.3 1.5 2.4 1.55C3.9.2 4-3 2.8-5Z'),
  foot: heroP2('M-1.7.1C-2.2-2.1.9-2.5 2.4-1.1C3.1-.3 2.8.1 2.2.1Z'),
  band: heroP2('M-3.9-6.2C-1.8-4.8 2.4-4.6 4.6-5.6C5.3-4.4 5.1-3.2 4.3-2.6C2.2-1.4-1.6-1.5-3.8-2.9C-4.7-3.9-4.7-5.3-3.9-6.2Z'),
  crown: heroP2('M-3.6 0L-4.3-4.6L-2-2.4L0-5.6L2-2.4L4.3-4.6L3.6 0C1.4.9-1.4.9-3.6 0Z'),
  leaf: heroP2('M0 0C-1.6-2-1.4-4.4 .4-6.4C2.2-4.6 2-1.8 0 0Z'),
  hat: heroP2('M-7.4.8C-4-.6-3.6-1.4-3.2-3C-2.6-6-1.6-8.4-3.4-11.4C.4-10.6 2-7 3.2-2.6C3.6-1.4 4.4-.8 7 .2C3.4 2.6-3.6 2.8-7.4.8Z'),
  horn: heroP2('M-1.5.6C-2.2-2.6-1.6-6 .8-9C.8-6 1.8-3 1.5.6Z'),
  gear: heroP2(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, r = i % 4 < 2 ? 2.9 : 2.1; return (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(2) + ' ' + (Math.sin(a) * r).toFixed(2); }).join('') + 'Z'),
};

// ---------------------------------------------------------------- skins
// pal: fur, lo (shade), cream (mask/belly), tip (ear tips), inner, eye (iris), scarf, slo, sock, line
const heroPal = (fur, lo, cream, tip, inner, eye, scarf, slo, sock, line = '#2b0f1a') => ({ fur, lo, cream, tip, inner, eye, scarf, slo, sock, line });
const SKINS = [
  { id: 'ember', name: 'Cinder', price: 0, desc: 'The last living ember, on four very small paws.', pal: heroPal('#ff7a2b', '#d94c17', '#fff0d6', '#55212a', '#ff9d8c', '#ffb82e', '#19c3b4', '#0b8791', '#55212a'), extra: '' },
  { id: 'sprout', name: 'Sproutling', price: 100, desc: 'Fell asleep in a flower bed. Woke up like this.', pal: heroPal('#a4d94c', '#6aa832', '#fbffdc', '#3c6b2c', '#ffc2b0', '#6fbf2a', '#ff7f9f', '#cc4a72', '#3c6b2c', '#17301c'), extra: 'sprout' },
  { id: 'moss', name: 'Mossback', price: 200, desc: 'Antlers of oak, a coat of moss, zero hurry.', pal: heroPal('#8f7a54', '#665236', '#ece4c4', '#3f3426', '#d9a58c', '#8fe05a', '#5fae48', '#3a7a33', '#3f3426', '#1c1712'), extra: 'antlers' },
  { id: 'aviator', name: 'Kite Pilot', price: 300, desc: 'Leather, brass and a very optimistic flight plan.', pal: heroPal('#c98548', '#965a2c', '#ffedcf', '#5b3520', '#f0a48c', '#58c8f0', '#f4f1e4', '#bdb39c', '#5b3520', '#2a1712'), extra: 'goggles' },
  { id: 'snow', name: 'Snowdrift', price: 400, desc: 'Arctic coat. Knitted by a grandmother walrus.', pal: heroPal('#f2f8ff', '#b4cbea', '#ffffff', '#8aa8d8', '#ffc4d2', '#4fb4ff', '#e8415c', '#a8213f', '#a9c0e4', '#223a63'), extra: 'winter' },
  { id: 'witch', name: 'Hexling', price: 550, desc: 'Knows exactly one spell. It is fire.', pal: heroPal('#7d5cc9', '#553a98', '#f0dcff', '#2c1a55', '#ff9ac6', '#ffcf3a', '#ff8a2c', '#c4561a', '#2c1a55', '#160b30'), extra: 'hat' },
  { id: 'ghost', name: 'Boo', price: 700, desc: 'Definitely a real ghost. Please do not lift the sheet.', pal: heroPal('#f7f7ff', '#c6c8e6', '#f7f7ff', '#f7f7ff', '#dcdcf2', '#332c52', '#f7f7ff', '#c6c8e6', '#ff7a2b', '#2b2745'), extra: 'sheet' },
  { id: 'diver', name: 'Lantern Diver', price: 850, desc: 'Borrowed a lure from something with many teeth.', pal: heroPal('#1f9e9a', '#12696f', '#d6fff0', '#ff8f7a', '#ffb7a2', '#fff08a', '#ff8f7a', '#cc5a58', '#ff8f7a', '#052530'), extra: 'lure' },
  { id: 'clock', name: 'Ticktock', price: 1000, desc: 'Wind once a day. Never on the thirteenth hour.', pal: heroPal('#d99a3e', '#9c6420', '#fbe6b8', '#7a4a1c', '#8a5a26', '#7dffb0', '#7a3b46', '#552430', '#7a4a1c', '#26140c'), extra: 'clock' },
  { id: 'astro', name: 'Stargazer', price: 1250, desc: 'One small hop for a fox.', pal: heroPal('#ff8b45', '#d95c22', '#fff2dc', '#5a2a34', '#ffa898', '#5fd0ff', '#4f7dff', '#2b4fc4', '#e9edf8', '#1c1d3a'), extra: 'astro' },
  { id: 'shadow', name: 'Umbra', price: 1500, desc: 'What the fire looks like from behind.', pal: heroPal('#3a3154', '#231c38', '#5e5084', '#15102a', '#7a4f9c', '#ff3f6e', '#e02a55', '#94153a', '#15102a', '#07040f'), extra: 'shade' },
  { id: 'robot', name: 'C1-ND3R', price: 1800, desc: 'Beep. Tail temperature nominal. Boop.', pal: heroPal('#c9d3e2', '#8794ad', '#eef3fa', '#ff6a3c', '#5c6a86', '#4ff5ff', '#ff6a3c', '#bb3d1c', '#5c6a86', '#1a2138'), extra: 'robot' },
  { id: 'gold', name: 'Gilded', price: 2500, desc: 'Twenty-four carats of pure mischief.', pal: heroPal('#ffcf33', '#d98f0c', '#fff8d0', '#b3650a', '#ffe9a0', '#ff5a5a', '#d8263c', '#94122c', '#b3650a', '#472006'), extra: 'crown' },
  { id: 'star', name: 'Starborn', price: 0, relics: 30, desc: 'Thirty relics hum under this coat.', pal: heroPal('#3f4fc0', '#28307f', '#cfe2ff', '#161a52', '#8f9cff', '#ffe066', '#ffe066', '#d0a02c', '#161a52', '#090a2a'), extra: 'star' },
  { id: 'aurora', name: 'The Great Ember', price: 0, relics: 96, desc: 'Every star, home again.', pal: heroPal('#fff4dc', '#ffc98a', '#ffffff', '#ff9a5c', '#ffd2e0', '#ff7ad0', '#ffd76a', '#e09a2c', '#ffc98a', '#5a2040'), extra: 'aurora' },
  { id: 'hollow', name: 'Hollow Heir', price: 0, needs: 'done', desc: 'The throne was empty. The crown still fits.', pal: heroPal('#2a2036', '#170f22', '#f2ead8', '#0d0816', '#5a1f4a', '#ff4a5a', '#7a1fb0', '#4a0f78', '#0d0816', '#050208'), extra: 'hollow' },
];
const heroSkin = id => SKINS.find(s => s.id === id) || SKINS[0];
const heroVarC = {};
// derived palettes: 'hit' white-hot blink while invulnerable, 'over' molten gold shimmer
function heroVar(K, v) {
  const key = K.id + v; if (heroVarC[key]) return heroVarC[key]; const p = { ...K.pal }; if (HERO_FL[v] && v !== 'dead') { p.scarf = HERO_FL[v].b; p.slo = HERO_FL[v].a; return heroVarC[key] = p; }   // the scarf wears the power's colour
  const [c, k, l] = v === 'hit' ? ['#ffffff', .72, .45] : v === 'dead' ? ['#6a6478', .55, 0] : [['#ffd84a', '#ffb81e', '#fff0a8', '#ff9a2e'][+v[1] || 0], .46, 0];
  for (const q in p) p[q] = mix(p[q], q === 'line' ? '#7a3a10' : c, q === 'line' ? l : q === 'eye' ? k * .3 : k); return heroVarC[key] = p;
}
// flame colours: a outer · b mid · c core · g glow · d edge
const HERO_FL = {
  ember: { a: '#ff4e12', b: '#ffab1f', c: '#fff3b8', g: '#ff9030', d: '#8f1a08' },
  plasma: { a: '#b81dff', b: '#ff5ce6', c: '#ffe3ff', g: '#e052ff', d: '#430a78' },
  frost: { a: '#2590ff', b: '#79e2ff', c: '#f2feff', g: '#6fd4ff', d: '#0a3486' },
  cloak: { a: '#0fb27c', b: '#67f3b2', c: '#effff6', g: '#5cf0b0', d: '#044a38' },
  dead: { a: '#4a4258', b: '#7a7088', c: '#b0a8bc', g: '#6a6078', d: '#1c1626' },
};
const HERO_PRISM = ['#ffb22e', '#ff7a5c', '#ff5cae', '#c266ff', '#5c9bff', '#3fe0d0', '#7df06a', '#ffd83c'].map(a => ({ a, b: '#ffe98c', c: '#ffffff', g: '#ffc24a', d: '#7a3c08' }));
const heroFlameSet = (pow, over, t) => over ? HERO_PRISM[Math.floor(t * 12) & 7] : HERO_FL[pow] || HERO_FL.ember;

// ---------------------------------------------------------------- maths
// m · T(x,y) · R(r) · shear(k) · S(sx,sy)
const heroM = (m, x, y, r = 0, sx = 1, sy = sx, k = 0) => {
  const c = Math.cos(r), s = Math.sin(r), a = c * sx, b = s * sx, e = (c * k - s) * sy, d = (s * k + c) * sy;
  return [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * e + m[2] * d, m[1] * e + m[3] * d, m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
};
const heroX = (m, x, y) => m[0] * x + m[2] * y + m[4], heroY = (m, x, y) => m[1] * x + m[3] * y + m[5];
const HERO_I = [1, 0, 0, 1, 0, 0];
const heroSet = (g, B, m) => g.setTransform(B[0] * m[0] + B[2] * m[1], B[1] * m[0] + B[3] * m[1], B[0] * m[2] + B[2] * m[3], B[1] * m[2] + B[3] * m[3], B[0] * m[4] + B[2] * m[5] + B[4], B[1] * m[4] + B[3] * m[5] + B[5]);
const heroBase = g => { const m = g.getTransform(); return [m.a, m.b, m.c, m.d, m.e, m.f]; };

// smooth variable-width ribbon through pts [x0,y0,x1,y1…]; from/to = node range (fractions allowed at the start)
function heroRibbon(g, p, w, i0 = 0, zig = 0) {
  const n = p.length / 2, L = [], R = [];
  for (let i = i0; i < n; i++) { const a = Math.max(0, i - 1) * 2, b = Math.min(n - 1, i + 1) * 2, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], d = Math.hypot(dx, dy) || 1, nx = -dy / d * w[i], ny = dx / d * w[i]; L.push(p[i * 2] + nx, p[i * 2 + 1] + ny); R.push(p[i * 2] - nx, p[i * 2 + 1] - ny); }
  const m = L.length / 2, ex = p[n * 2 - 2] + (p[n * 2 - 2] - p[n * 2 - 4]) * .5, ey = p[n * 2 - 1] + (p[n * 2 - 1] - p[n * 2 - 3]) * .5;
  g.moveTo(L[0], L[1]); for (let i = 1; i < m - 1; i++) g.quadraticCurveTo(L[i * 2], L[i * 2 + 1], (L[i * 2] + L[i * 2 + 2]) / 2, (L[i * 2 + 1] + L[i * 2 + 3]) / 2);
  g.quadraticCurveTo(L[m * 2 - 2], L[m * 2 - 1], ex, ey); g.quadraticCurveTo(R[m * 2 - 2], R[m * 2 - 1], (R[m * 2 - 2] + R[m * 2 - 4]) / 2, (R[m * 2 - 1] + R[m * 2 - 3]) / 2);
  for (let i = m - 2; i > 0; i--) g.quadraticCurveTo(R[i * 2], R[i * 2 + 1], (R[i * 2] + R[i * 2 - 2]) / 2, (R[i * 2 + 1] + R[i * 2 - 1]) / 2); g.lineTo(R[0], R[1]);
  if (zig) { const c = i0 * 2, bx = p[c] - p[c - 2], by = p[c + 1] - p[c - 1]; g.lineTo(p[c] * .55 + R[0] * .45 + bx * .25, p[c + 1] * .55 + R[1] * .45 + by * .25); g.lineTo(p[c] - bx * zig, p[c + 1] - by * zig); g.lineTo(p[c] * .55 + L[0] * .45 + bx * .25, p[c + 1] * .55 + L[1] * .45 + by * .25); }
  g.closePath();
}
// one flame tongue: base (x,y), unit direction, radius, length, sideways sway of the tip
function heroTongue(g, x, y, dx, dy, r, L, w) {
  const px = -dy, py = dx, X = (a, b) => x + dx * a + px * b, Y = (a, b) => y + dy * a + py * b;
  g.moveTo(X(0, r), Y(0, r)); g.bezierCurveTo(X(L * .3, r * 1.25), Y(L * .3, r * 1.25), X(L * .6, r * .42 + w * .3), Y(L * .6, r * .42 + w * .3), X(L, w), Y(L, w));
  g.bezierCurveTo(X(L * .62, -r * .42 + w * .7), Y(L * .62, -r * .42 + w * .7), X(L * .3, -r * 1.25), Y(L * .3, -r * 1.25), X(0, -r), Y(0, -r));
  g.bezierCurveTo(X(-r * 1.25, -r), Y(-r * 1.25, -r), X(-r * 1.25, r), Y(-r * 1.25, r), X(0, r), Y(0, r)); g.closePath();
}
const heroRotv = (dx, dy, a) => { const c = Math.cos(a), s = Math.sin(a); return [dx * c - dy * s, dx * s + dy * c]; };
function heroFlame(g, x, y, dx, dy, F, S, t, flat) {
  const n1 = Math.sin(t * 11) * .6 + Math.sin(t * 17.3 + 1) * .4, n2 = Math.sin(t * 13.7 + 2) * .6 + Math.sin(t * 23) * .4, r = 2.5 * F, L = (7.4 + n2 * 1.1) * F;
  const [ax, ay] = heroRotv(dx, dy, .62 + n2 * .12), [bx, by] = heroRotv(dx, dy, -.58 + n1 * .12);
  const body = k => { g.beginPath(); heroTongue(g, x, y, dx, dy, r * k, L * k, n1 * 1.7 * F * k); heroTongue(g, x, y, ax, ay, r * .72 * k, L * k * (.62 + n1 * .1), n2 * F * k); heroTongue(g, x, y, bx, by, r * .72 * k, L * k * (.56 - n2 * .1), -n1 * F * k); };
  body(1); if (flat) { g.fillStyle = flat; g.fill(); return; }
  g.lineJoin = 'round'; g.lineWidth = 1.5; g.strokeStyle = S.d; g.stroke(); g.fillStyle = S.a; g.fill();
  const q = .8 * F; x -= dx * q * .2; y -= dy * q * .2; g.beginPath(); heroTongue(g, x, y, dx, dy, r * .7, L * .68, n1 * 1.1 * F); heroTongue(g, x, y, ax, ay, r * .45, L * .36, 0); g.fillStyle = S.b; g.fill();
  g.beginPath(); heroTongue(g, x, y, dx, dy, r * .4, L * .4, n2 * .6 * F); g.fillStyle = S.c; g.fill();
}

// ---------------------------------------------------------------- display list
// items: [kind, matrix|null, shape, fill, sepColour, limbWidth]   kinds: 0 Path2D · 1 limb [x0,y0,cx,cy,x1,y1] · 2 path fn(g) · 3 fill-only fn(g) · 4 fill-only Path2D
function heroRender(g, B, list, line, lw, flat) {
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (!flat) { g.strokeStyle = line; for (const q of list) { if (q[0] > 2) continue; heroSet(g, B, q[1] || HERO_I); if (q[0] === 1) heroLimb(g, q[2], q[5] + lw * 2, line); else { g.lineWidth = lw * 2; if (q[0] === 0) g.stroke(q[2]); else { g.beginPath(); q[2](g); g.stroke(); } } } }
  for (const q of list) {
    const c = flat || q[3]; if (flat && q[0] > 2) continue; heroSet(g, B, q[1] || HERO_I);
    if (q[0] === 3) { q[2](g); continue; }
    if (q[0] === 4) { g.fillStyle = c; g.fill(q[2]); continue; }
    if (q[4] && !flat) { if (q[0] === 1) heroLimb(g, q[2], q[5] + .9, q[4]); else { g.strokeStyle = q[4]; g.lineWidth = .95; if (q[0] === 0) g.stroke(q[2]); else { g.beginPath(); q[2](g); g.stroke(); } } }
    if (q[0] === 1) heroLimb(g, q[2], q[5], c); else { g.fillStyle = c; if (q[0] === 0) g.fill(q[2]); else { g.beginPath(); q[2](g); g.fill(); } }
  }
}
function heroLimb(g, p, w, c) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); }
const heroDisc = (g, x, y, rx, ry = rx, r = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, TAU); g.fill(); };

// ---------------------------------------------------------------- poses
// numeric channels (sprung/lerped); eye & mouth are discrete
const HERO_K = ['px', 'py', 'rot', 'piv', 'bx', 'by', 'bl', 'hx', 'hy', 'hr', 'nx', 'ny', 'fx', 'fy', 'lx', 'ly', 'lr', 'mx', 'my', 'mr', 'ox', 'oy', 'brow', 'lid', 'ear', 'spr', 'tb', 'tc', 'tw', 'tf'];
const heroRest = () => ({ px: 0, py: 0, rot: 0, piv: 0, bx: 0, by: 0, bl: 0, hx: 0, hy: 0, hr: 0, nx: -.7, ny: 2.6, fx: .9, fy: 2.4, lx: -1.7, ly: 0, lr: 0, mx: 1.9, my: 0, mr: 0, ox: 0, oy: 0, brow: 0, lid: 0, ear: 0, spr: 0, tb: -.05, tc: .27, tw: .16, tf: 2.1, sx: 1, sy: 1, eye: 'o', mouth: 's', ball: 0, spin: 0, glide: 0 });
function heroPose(k, t, a = 0, b = 0) {              // a,b: pose-specific parameters
  const R = heroRest(), s = Math.sin, c = Math.cos;
  if (k === 'idle') { const q = s(t * 2.4); R.by = q * .28; R.hy = s(t * 2.4 - .6) * .3; R.ny += q * .2; R.fy += q * .2; const l = (t * .23) % 1; if (l > .55 && l < .75) { R.ox = -.9; R.hr = -.06; R.hx = -.4; } else if (l > .85) { R.oy = -.7; R.hr = -.1; } }
  else if (k === 'sit') { const q = s(t * 1.8); R.by = 1.5; R.hy = .4 + q * .25; R.hx = -.5; R.bl = -.1; R.mx = 4; R.mr = -.75; R.lx = 2; R.lr = -.75; R.nx = 1.6; R.ny = 2.4; R.fx = 1.2; R.fy = 2.4; R.tb = -.05; R.tc = .2; R.tf = 1.4; R.oy = -.4; if (a > 0) { R.lid = 1; R.hr = .16; R.hy += .7; R.mouth = ''; R.eye = '-'; } else if (s(t * .7) > .3) { R.hr = -.12; R.oy = -.9; } }
  else if (k === 'run') {                           // a = cycle phase, b = 0 trot … 1 sprint
    const A = 4 + b * 2.4, H = 2.6 + b * 1.4, f = p => [c(p) * A, -Math.max(0, s(p)) * H, s(p) > 0 ? -.5 * s(p) + (c(p) < 0 ? .7 : 0) : 0], n = f(a), m = f(a + Math.PI);
    [R.lx, R.ly, R.lr] = n; [R.mx, R.my, R.mr] = m; R.lx -= .8 - b * .2; R.mx += .4 - b; const u = Math.abs(s(a + .5));
    R.py = -u * (1.3 + b * .6); R.bl = .16 + b * .3; R.hr = .02 + s(a * 2) * .05 + b * .06; R.hy = -s(a * 2 + 1) * .35 + b * .5; R.hx = b * 1.1;
    R.nx = lerp(-c(a) * 2.6, -4, b); R.ny = lerp(1.9 - Math.abs(c(a)) * .5, .6 + s(a * 2) * .6, b); R.fx = lerp(c(a) * 2.6 + .4, -3.2, b); R.fy = lerp(1.8, -.1 + c(a * 2) * .6, b);
    R.ear = .22 + b * .5; R.tb = .3 - b * .25; R.tc = .06; R.tw = .22; R.tf = 9; R.brow = b * .6; R.mouth = b > .5 ? 'd' : 's';
  } else if (k === 'skid') { R.bl = .42; R.hr = -.2; R.lx = -4.4; R.lr = -.2; R.mx = -1.4; R.mr = -.1; R.by = 1; R.nx = -2.6; R.ny = -.4; R.fx = 2.8; R.fy = .6; R.brow = 1; R.mouth = 'g'; R.ear = -.35; R.tb = -.1; R.tc = -.1; R.spr = .1; }
  else if (k === 'crouch') { R.by = 1.7; R.bl = .3; R.hy = 2; R.hx = .9; R.hr = .1; R.ear = .5; R.spr = .28; R.nx = 1.6; R.ny = 1.6; R.fx = 1.6; R.fy = 1.6; R.oy = .5; R.tb = 0; R.tc = .1; }
  else if (k === 'slide') { R.by = 1.9; R.bl = -.55; R.hr = .15; R.hy = 1.4; R.mx = 5.6; R.mr = -.5; R.lx = 3.4; R.lr = -.35; R.nx = -2.8; R.ny = 2.2; R.fx = 1.8; R.fy = -1.8; R.ear = .5; R.brow = .8; R.mouth = 'd'; R.tb = .25; R.tc = 0; R.piv = 0; }
  else if (k === 'jump') { R.piv = -7; R.bl = .1; R.nx = -3.3; R.ny = 1; R.fx = 5.6; R.fy = -3.6; R.hr = -.14; R.hy = -.5; R.lx = -2.7; R.ly = 1.1; R.lr = .8; R.mx = 2.2; R.my = -2.1; R.mr = .1; R.ear = .28; R.tb = -.5; R.tc = -.1; R.mouth = 'd'; R.oy = -.6; R.tf = 7; }
  else if (k === 'apex') { R.piv = -7; R.bl = .06; R.nx = -2.2; R.ny = -1.2; R.fx = 3.4; R.fy = -.9; R.lx = -2.4; R.ly = -1.4; R.lr = .5; R.mx = 2.7; R.my = -1.7; R.mr = -.1; R.ear = -.08; R.tb = .1; R.tc = .1; }
  else if (k === 'fall') { R.piv = -7; R.bl = -.06; R.nx = -4.3; R.ny = -.1 + s(t * 22) * .6; R.fx = 5; R.fy = -2 + c(t * 22) * .6; R.hr = .1; R.lx = -2.5; R.ly = -.5; R.lr = .25; R.mx = 2.8; R.my = -1.3; R.mr = -.3; R.ear = -.3; R.spr = -.12; R.tb = .9; R.tc = .1; R.oy = .8; R.mouth = 'o'; R.tf = 8; }
  else if (k === 'wall') { R.piv = -7; R.px = 1.4; R.bl = .12; R.nx = -4; R.ny = .3; R.fx = 3.6; R.fy = .4; R.lx = -4.6; R.ly = -1.4; R.lr = 1.35; R.mx = -3.6; R.my = -4.4; R.mr = 1.35; R.hr = .1; R.hx = .8; R.hy = .3; R.ear = -.35; R.oy = .8; R.tb = 1.25; R.tc = .05; R.brow = .5; R.mouth = 'g'; }
  else if (k === 'kick') { R.piv = -7; R.rot = .22; R.nx = -3; R.ny = -1.6; R.fx = 3.8; R.fy = -2.8; R.lx = -4.8; R.ly = .3; R.lr = .9; R.mx = 1.5; R.my = -2.4; R.mr = .2; R.ear = .45; R.tb = 0; R.tc = 0; R.brow = .8; R.mouth = 'd'; }
  else if (k === 'dash') { R.piv = -7; R.rot = a; R.bl = .5; R.hx = 1.7; R.hy = 1.9; R.hr = -.1; R.nx = -4.4; R.ny = .4; R.fx = -3.4; R.fy = -.6; R.lx = -6.4; R.ly = -2.2; R.lr = .9; R.mx = -5; R.my = -3.8; R.mr = 1; R.ear = 1.05; R.tb = 0; R.tc = 0; R.tw = .08; R.tf = 20; R.brow = 1; R.mouth = 'g'; R.sx = 1.2; R.sy = .86; }
  else if (k === 'swim') { R.piv = -7; R.rot = .85 + a; R.bl = .05; const st = s(b); R.nx = 2 - st * 3.2; R.ny = -2.8 + Math.abs(st) * 2.6; R.fx = 3 - st * 3; R.fy = -2.6 + Math.abs(st) * 2.6; R.hr = -.7 - a * .5; R.hx = .6; R.lx = -2 + s(t * 9) * .8; R.ly = 1.2 + s(t * 9) * .8; R.lr = .9; R.mx = .6 - s(t * 9) * .8; R.my = 1.2 - s(t * 9) * .8; R.mr = .9; R.ear = .4; R.tb = -.2; R.tc = 0; R.tw = .3; R.tf = 5; R.mouth = ''; }
  else if (k === 'glide') { R.piv = -7; R.bl = .14; R.rot = a; R.glide = 1; R.nx = -5.6; R.ny = -1.6 + s(t * 6) * .3; R.fx = 6; R.fy = -2.2 - s(t * 6) * .3; R.lx = -2.6; R.ly = .4 + s(t * 5) * .4; R.lr = .6; R.mx = 1.4; R.my = .6 + c(t * 5) * .4; R.mr = .5; R.ear = -.15; R.tb = -.2; R.tc = .1; R.mouth = 'd'; R.oy = .3; R.hy = -.3; }
  else if (k === 'hurt') { R.piv = -7; R.rot = -.4; R.bl = -.3; R.nx = 3.2; R.ny = -2.4; R.fx = 4.4; R.fy = -1.6; R.lx = 1.5; R.ly = -1.6; R.lr = -.7; R.mx = 4.4; R.my = -2; R.mr = -.7; R.hr = -.25; R.ear = -.7; R.eye = '>'; R.mouth = 'o'; R.tb = -.4; R.tc = -.1; }
  else if (k === 'dead') { R.piv = -7; R.nx = -3; R.ny = -3; R.fx = 4; R.fy = -3; R.lx = -3.4; R.ly = -.6; R.mx = 3.6; R.my = -.6; R.lr = .5; R.mr = -.4; R.ear = -.6; R.spr = -.3; R.eye = 'x'; R.mouth = 'o'; R.tb = -.6; R.tc = -.15; }
  else if (k === 'curl') { R.piv = -7; R.by = -.6; R.bl = .35; R.hy = 1.8; R.hx = -.2; R.hr = .18; R.lx = 1; R.ly = -2.6; R.mx = 3.6; R.my = -2.8; R.lr = R.mr = -.4; R.nx = 2.6; R.ny = 1.8; R.fx = 3; R.fy = 1.2; R.ear = .25; R.lid = 1; R.eye = '-'; R.mouth = 's'; R.tb = -.7; R.tc = -.5; R.tw = .1; }
  else if (k === 'win') {                          // hop, hop, paws up
    const h = Math.abs(s(t * 4.6)), q = 1 - h; R.py = -h * 5; R.top = 1; R.nx = -4.6; R.ny = -4.4 - s(t * 9) * .7; R.fx = 5.6; R.fy = -5 + s(t * 9) * .7; R.hr = s(t * 4.6) * .1 - .06; R.hy = q * .8; R.by = q * .5; R.lx = -2.2; R.ly = h > .3 ? .6 : 0; R.lr = h * .7; R.mx = 2.4; R.my = -h * 1.4; R.sy = 1 + (h - .5) * .12; R.sx = 1 - (h - .5) * .12; R.eye = '^'; R.mouth = 'D'; R.ear = -.2 + h * .3; R.tb = .1; R.tc = .24; R.tw = .4; R.tf = 9; }
  return R;
}

// ---------------------------------------------------------------- puppet painter
// o: {x,y,face (−1..1),t,fl flame set,F flame size,tail[],scarf[],cape,flat,pal,e0,e1 ear bend,lw}
function heroPaint(g, K, R, o) {
  const p = o.pal || K.pal, X = K.extra, B = heroBase(g), flat = o.flat || null, lw = o.lw || 1.05, t = o.t;
  let m0 = heroM(HERO_I, o.x, o.y, 0, o.face, 1); m0 = heroM(m0, R.px, R.py + R.piv, R.rot, R.sx, R.sy); m0 = heroM(m0, 0, -R.piv);
  const mb = heroM(m0, R.bx, -3.5 + R.by, R.bl), mh = heroM(mb, .9 + R.hx, -8.3 + R.hy, R.hr - R.bl * .75, 1, 1);
  const lineC = p.line, tail = o.tail, A = [], C = [], D = [];
  // --- tail & flame
  A.push([2, null, g => heroRibbon(g, tail, HERO_TW), p.fur]);
  A.push([3, null, g => { g.beginPath(); heroRibbon(g, tail, HERO_TW, 3, .5); g.fillStyle = p.cream; g.fill(); g.strokeStyle = rgba(p.lo, .8); g.lineWidth = .7; g.beginPath(); g.moveTo((tail[2] + tail[4]) / 2, (tail[3] + tail[5]) / 2 + 1.3); g.quadraticCurveTo(tail[4], tail[5] + 1.6, (tail[4] + tail[6]) / 2, (tail[5] + tail[7]) / 2 + 1.5); g.stroke(); }]);
  if (HERO_XB[X] && !flat) HERO_XB[X](A, mb, mh, p, o, R);
  heroRender(g, B, A, lineC, lw, flat); heroSet(g, B, HERO_I); heroFlame(g, o.tx, o.ty, o.dx, o.dy, o.F, o.fl, t, flat);
  // --- cape / scarf tails
  if (R.glide) { const f = i => Math.sin(t * 13 + i * 1.3) * .7, c = Math.sin(t * 3) * .8; C.push([2, mb, g => { g.moveTo(-14.5, -8.6 + c); g.bezierCurveTo(-9, -12.5, -4, -8, 0, -7.4); g.bezierCurveTo(4.6, -8, 10, -12.8, 15.5, -9.2 - c); g.quadraticCurveTo(14.6, -5.4, 13 + f(0), -2.6); g.quadraticCurveTo(10.6, -4.6, 8 + f(1) * .4, .8 + f(1)); g.quadraticCurveTo(5.6, -2, 2.8, 2.8 + f(2)); g.quadraticCurveTo(0, -.6, -2.6, 2.9 + f(3)); g.quadraticCurveTo(-5.2, -1.8, -7.6, 1 + f(4)); g.quadraticCurveTo(-9.6, -4.4, -12.2 + f(5), -2.4); g.quadraticCurveTo(-13.8, -5.2, -14.5, -8.6 + c); g.closePath(); }, '#35cf92']); C.push([3, mb, g => { g.fillStyle = '#1f9f70'; g.beginPath(); g.moveTo(-14, -8.2 + c); g.quadraticCurveTo(-6, -8.4, 0, -5.6); g.quadraticCurveTo(7, -8.6, 15, -8.8 - c); g.bezierCurveTo(10, -12.4, 4.6, -8, 0, -7.4); g.bezierCurveTo(-4, -8, -9, -12.1, -14, -8.2 + c); g.fill(); g.strokeStyle = '#c4ffe2'; g.lineWidth = .8; g.lineCap = 'round'; g.beginPath(); for (const [x, y] of [[-11.4, -3.6], [-7.2, -.4], [-2.6, 1.4], [2.8, 1.3], [7.6, -.6], [12.2, -3.8]]) { g.moveTo(x * .42, -6 + y * .1); g.lineTo(x, y); } g.stroke(); }]); }
  else if (o.cape) {
    const q = o.scarf, n = q.length, ux = (q[n - 2] - q[n - 6]) / 7, uy = (q[n - 1] - q[n - 5]) / 7, px = -uy, py = ux, wv = Math.sin(t * 9) * .5, X = (a, b) => q[n - 2] + ux * a + px * b, Y = (a, b) => q[n - 1] + uy * a + py * b;
    C.push([2, null, g => { const L = [], Q = []; for (let i = 0; i < 5; i++) { const a = Math.max(0, i - 1) * 2, b = Math.min(4, i + 1) * 2, dx = q[b] - q[a], dy = q[b + 1] - q[a + 1], d = Math.hypot(dx, dy) || 1, w = HERO_CW[i]; L.push(q[i * 2] - dy / d * w, q[i * 2 + 1] + dx / d * w); Q.push(q[i * 2] + dy / d * w, q[i * 2 + 1] - dx / d * w); }
      g.moveTo(L[0], L[1]); g.quadraticCurveTo(L[2], L[3], (L[2] + L[4]) / 2, (L[3] + L[5]) / 2); g.quadraticCurveTo(L[4], L[5], (L[4] + L[6]) / 2, (L[5] + L[7]) / 2); g.quadraticCurveTo(L[6], L[7], X(1.6 + wv, 4.7), Y(1.6 + wv, 4.7)); g.quadraticCurveTo(X(-.9, 3), Y(-.9, 3), X(1.9 - wv, 1.5), Y(1.9 - wv, 1.5)); g.quadraticCurveTo(X(-.8, 0), Y(-.8, 0), X(1.9 + wv, -1.6), Y(1.9 + wv, -1.6)); g.quadraticCurveTo(X(-.9, -3), Y(-.9, -3), X(1.6 - wv, -4.7), Y(1.6 - wv, -4.7));
      g.quadraticCurveTo(Q[6], Q[7], (Q[4] + Q[6]) / 2, (Q[5] + Q[7]) / 2); g.quadraticCurveTo(Q[4], Q[5], (Q[2] + Q[4]) / 2, (Q[3] + Q[5]) / 2); g.quadraticCurveTo(Q[2], Q[3], Q[0], Q[1]); g.closePath(); }, '#2fc489']);
    C.push([3, null, g => { g.strokeStyle = '#1a8f62'; g.lineWidth = 1; g.lineCap = 'round'; g.beginPath(); for (const b of [-1.5, 1.6]) { g.moveTo(q[2], q[3]); g.quadraticCurveTo(q[4] + px * b * .5, q[5] + py * b * .5, X(-.6, b), Y(-.6, b)); } g.stroke(); g.strokeStyle = '#a4ffd6'; g.lineWidth = .8; g.beginPath(); g.moveTo((q[0] + q[2]) / 2, (q[1] + q[3]) / 2); g.quadraticCurveTo(q[4], q[5], X(-1, 0), Y(-1, 0)); g.stroke(); }]);
  }
  else if (X !== 'sheet') { const q = o.scarf, z = []; for (let i = 0; i < q.length; i += 2) z.push(q[i] * .82 + q[0] * .18, q[i + 1] * .82 + q[1] * .18 + i * .34); const fat = X === 'winter' ? HERO_SW2 : HERO_SW; C.push([2, null, g => heroRibbon(g, z, fat), p.slo]); C.push([2, null, g => heroRibbon(g, q, fat), p.scarf, p.slo]); if (X === 'winter') C.push([3, null, g => { g.strokeStyle = '#fff'; g.lineWidth = 1.1; for (let i = 2; i < q.length - 2; i += 2) { const dx = q[i + 2] - q[i - 2], dy = q[i + 3] - q[i - 1], d = Math.hypot(dx, dy) || 1; g.beginPath(); g.moveTo(q[i] - dy / d * 1.5, q[i + 1] + dx / d * 1.5); g.lineTo(q[i] + dy / d * 1.5, q[i + 1] - dx / d * 1.5); g.stroke(); } }]); }
  if (C.length) heroRender(g, B, C, lineC, lw, flat);
  // --- limbs & body
  const mi = (x, y) => [heroX(mb, x, y), heroY(mb, x, y)], suit = X === 'astro' ? '#f3f5fd' : X === 'robot' ? p.lo : p.fur, suitLo = X === 'astro' ? '#b9c2de' : p.lo;
  const leg = (hx, fx, fy, fr, dim) => { const h = mi(hx, .4), a = heroX(m0, fx, fy - 1.7), b = heroY(m0, fx, fy - 1.7); D.push([1, null, [h[0], h[1], (h[0] + a) / 2 + o.face * .5, (h[1] + b) / 2, a, b], dim ? suitLo : suit, 0, 2.3]); D.push([0, heroM(m0, fx, fy, fr), HERO_P.foot, dim ? mix(p.sock, p.line, .3) : p.sock]); };
  const arm = (sx, sy, dx, dy, dim) => { const c = dim ? suitLo : suit; D.push([1, mb, [sx, sy, sx + dx * .5 - dy * .12, sy + dy * .5 + Math.abs(dx) * .12, sx + dx, sy + dy], c, dim ? 0 : suitLo, 2]); D.push([1, mb, [sx + dx * .86, sy + dy * .86, sx + dx * .95, sy + dy * .95, sx + dx * 1.02, sy + dy * 1.02], dim ? mix(p.sock, p.line, .3) : p.sock, 0, 2.5]); };
  arm(2.7, -4.2, R.fx, R.fy, 1); leg(1.5, R.mx, R.my, R.mr, 1); leg(-1.5, R.lx, R.ly, R.lr, 0);
  D.push([0, mb, HERO_P.body, suit]); if (X !== 'astro') D.push([4, mb, HERO_P.belly, p.cream]);
  if (HERO_XM[X]) HERO_XM[X](D, mb, mh, p, o, R);
  if (X !== 'sheet') {  D.push([0, mb, HERO_P.band, o.cape || R.glide ? '#2fc489' : p.scarf, o.cape || R.glide ? '#12805a' : p.slo]); if (!R.top) arm(-1.6, -3.4, R.nx, R.ny, 0); }
  // --- head: far ear, near ear, skull, face
  const eS = X === 'astro' ? .74 : X === 'antlers' ? .78 : 1, eb = R.ear, ear = (x, y, r, bend, s, far) => { const me = heroM(mh, x, y, r, s, s * eS, bend + eb); if (X === 'clock') { D.push([0, me, HERO_P.ear, p.lo]); D.push([0, heroM(me, 0, -4.6, t * (far ? -1.4 : 1.4)), HERO_P.gear, p.fur, p.line]); D.push([3, heroM(me, 0, -4.6), g => { g.fillStyle = p.line; heroDisc(g, 0, 0, .9); }]); return; } D.push([0, me, HERO_P.ear, far ? mix(p.fur, p.lo, .45) : p.fur, far ? 0 : p.lo]); if (X !== 'sheet') { D.push([4, me, HERO_P.earIn, p.inner]); D.push([4, me, HERO_P.earTip, p.tip]); } };
  ear(3.1, -3.7, .3 - R.spr, o.e1, .93, 1); if (HERO_XE[X] && !flat) HERO_XE[X](D, mb, mh, p, o, R); ear(-3.1, -3.1, -.3 + R.spr * -1, o.e0, 1, 0);
  D.push([0, mh, HERO_P.head, p.fur, p.lo]);
  if (X !== 'sheet') { D.push([4, mh, HERO_P.crownShade, rgba(p.lo, .55)]); D.push([4, mh, HERO_P.mask, p.cream]); }
  if (!flat) D.push([3, mh, g => {                  // sheen on the brow, warm rim light from the tail
    g.fillStyle = 'rgba(255,255,255,.17)'; heroDisc(g, 1.7, -3.75, 2.7, .75, .1); g.strokeStyle = rgba(o.fl.b, .75); g.lineWidth = .62; g.lineCap = 'round'; g.beginPath(); g.moveTo(-7.1, .75); g.bezierCurveTo(-6.3, -.2, -6.2, -3.1, -3.5, -4.1); g.stroke(); heroFace(g, K, p, R, o); }]);
  if (HERO_XF[X]) HERO_XF[X](D, mb, mh, p, o, R);
  if (R.top && X !== 'sheet') arm(-1.6, -3.4, R.nx, R.ny, 0);
  heroRender(g, B, D, lineC, lw, flat);
  if (HERO_XO[X] && !flat) { heroSet(g, B, mh); HERO_XO[X](g, p, o, R); }
  g.setTransform(B[0], B[1], B[2], B[3], B[4], B[5]);
}
const HERO_TW = [1, 1.9, 2.75, 3.1, 2.8, 2.2, 1.6], HERO_SW = [.9, 1, 1.05, 1.15, 1.25], HERO_SW2 = [1.3, 1.6, 1.7, 1.8, 1.8], HERO_CW = [1.8, 2.8, 3.5, 4.1, 4.6];
function heroFace(g, K, p, R, o) {
  const X = K.extra, t = o.t, dark = p.line, robot = X === 'robot', glowy = X === 'shade' || X === 'hollow';
  if (robot) { g.fillStyle = '#101a33'; g.beginPath(); g.roundRect(-2.6, -3.4, 10, 5.4, 2.2); g.fill(); g.fillStyle = 'rgba(120,220,255,.22)'; g.beginPath(); g.roundRect(-2, -3, 8.8, 1.7, .8); g.fill(); }
  // nose, mouth, blush
  if (X !== 'sheet' && !robot) {
    g.fillStyle = dark; g.beginPath(); g.ellipse(7.8, 1.05, 1.1, .85, .35, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; heroDisc(g, 7.6, .75, .3, .2);
    if (!glowy) { g.fillStyle = 'rgba(255,95,95,.34)'; heroDisc(g, -2.6, 2.3, 1.5, .85); }
    g.strokeStyle = dark; g.lineWidth = .62; g.lineCap = 'round'; const q = R.mouth;
    if (q === 's') { g.beginPath(); g.moveTo(6.9, 2); g.quadraticCurveTo(6, 3.4, 4.3, 2.8); g.stroke(); }
    else if (q === 'g') { g.beginPath(); g.moveTo(6.7, 2.6); g.lineTo(4.4, 2.9); g.stroke(); }
    else if (q === 'o') { g.fillStyle = '#7a1c2c'; heroDisc(g, 5.6, 3, .95, 1.1); }
    else if (q === 'd' || q === 'D') { const s = q === 'D' ? 1.3 : 1; g.fillStyle = '#7a1c2c'; g.beginPath(); g.moveTo(7, 2); g.quadraticCurveTo(5.6, 2.6, 3.8, 2.2); g.quadraticCurveTo(4.4, 2.2 + 2.3 * s, 5.9, 2.2 + 1.9 * s); g.quadraticCurveTo(7, 3.6, 7, 2); g.fill(); g.fillStyle = '#ff8a8a'; heroDisc(g, 5.4, 2.9 + .7 * s, .9, .55 * s); }
  }
  // eyes
  const bl = clamp(1 - Math.max(R.lid, o.blink || 0), .12, 1), e = R.eye, w = e === 'w' ? 1.14 : 1, iris = p.eye;
  const eye = (x, y, rx, ry, near) => {
    if (e === '^') { g.strokeStyle = robot || glowy ? iris : dark; g.lineWidth = 1.05; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - rx * 1.05, y + .9); g.quadraticCurveTo(x, y - 2.3, x + rx * 1.05, y + .9); g.stroke(); return; }
    if (e === '>' || e === 'x') { g.strokeStyle = robot || glowy ? iris : dark; g.lineWidth = 1; g.lineCap = 'round'; const s = near ? 1 : -1; g.beginPath(); if (e === 'x') { g.moveTo(x - rx, y - 1.3); g.lineTo(x + rx, y + 1.3); g.moveTo(x + rx, y - 1.3); g.lineTo(x - rx, y + 1.3); } else { g.moveTo(x - rx * s, y - 1.5); g.lineTo(x + rx * s * .8, y); g.lineTo(x - rx * s, y + 1.5); } g.stroke(); return; }
    if (e === '-' || bl < .2) { g.strokeStyle = robot || glowy ? iris : dark; g.lineWidth = .9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - rx, y + .5); g.quadraticCurveTo(x, y + 1.6, x + rx, y + .5); g.stroke(); return; }
    x += R.ox * .45; y += R.oy * .4; ry *= bl;
    if (robot) { g.fillStyle = iris; g.beginPath(); g.roundRect(x - rx * .75, y - ry * .62 - .3, rx * 1.5, ry * 1.25, .6); g.fill(); return; }
    if (glowy) { g.fillStyle = iris; heroDisc(g, x, y, rx, ry * .9); g.fillStyle = mix(iris, '#ffffff', .75); heroDisc(g, x + R.ox * .3 + .2, y, rx * .5, ry * .52); }
    else {
      g.fillStyle = dark; heroDisc(g, x, y, rx * w, ry * w); if (X !== 'sheet') { g.fillStyle = iris; heroDisc(g, x + .1 + R.ox * .15, y + ry * .32, rx * .74, ry * .52); g.fillStyle = dark; heroDisc(g, x + .15 + R.ox * .2, y + ry * .08, rx * .52, ry * .5); }
      g.fillStyle = '#fff'; heroDisc(g, x + rx * .3, y - ry * .42, rx * .42, ry * .3 * Math.max(.5, bl)); if (near) heroDisc(g, x - rx * .4, y + ry * .45, rx * .2, ry * .15);
    }
  };
  eye(1.5, -.7, 1.62, 2.25, 1); eye(5.35, -.75, 1.22, 2.05, 0);
  if (R.brow > .3 && e === 'o') { const k = Math.min(1, R.brow); g.fillStyle = robot ? '#101a33' : X === 'sheet' ? p.fur : mix(p.fur, p.lo, .25); g.beginPath(); g.moveTo(-1.2, -4); g.lineTo(3.6, -4); g.lineTo(3.6, -1.7 * k - .6); g.lineTo(-.8, -2.7); g.fill(); g.beginPath(); g.moveTo(3.4, -1.3 * k - .8); g.lineTo(7, -2.6); g.lineTo(6.4, -4); g.lineTo(3.4, -4); g.fill(); g.strokeStyle = dark; g.lineWidth = .95; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.6, -2.9); g.lineTo(3, -1.5 * k - .6); g.moveTo(4.4, -1.4 * k - .6); g.lineTo(6.7, -2.8); g.stroke(); }
  else if (R.brow < -.3) { g.strokeStyle = dark; g.lineWidth = .8; g.beginPath(); g.moveTo(-.4, -3); g.lineTo(1.6, -3.8); g.moveTo(5, -3.7); g.lineTo(6.6, -2.9); g.stroke(); }
}

// ---------------------------------------------------------------- accessories
// XB behind everything · XM over body, under the near arm · XE between the ears · XF over the face · XO free drawing in head space
const heroRound = (x, y, r, ry = r) => g => { g.ellipse(x, y, r, ry, 0, 0, TAU); };
const heroSpark = (g, x, y, r, c = '#fff') => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, q = i & 1 ? r * .26 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
const HERO_XB = {
  clock(D, mb, mh, p, o) { const k = heroM(mb, -3.4, -2.6, Math.sin(o.t * 1.5) > .4 ? o.t * 3 : 0); D.push([1, mb, [-2.6, -2.6, -3.4, -2.6, -4.6, -2.6], '#8d99a8', 0, 1.1]); D.push([2, heroM(mb, -5.6, -2.6, 0, .45 + .55 * Math.abs(Math.cos(o.t * 2)), 1), g => { g.ellipse(0, -1.5, 1.2, 1.5, 0, 0, TAU); g.moveTo(1.2, 1.5); g.ellipse(0, 1.5, 1.2, 1.5, 0, 0, TAU); }, '#c3ccd8']); },
  aurora(D, mb, mh, p, o) { D.push([3, heroM(mh, 0, -1), g => { const a = g.globalAlpha; g.globalAlpha = a * .8; for (let i = 0; i < 3; i++) { g.strokeStyle = HERO_PRISM[(Math.floor(o.t * 4) + i * 2) & 7].a; g.lineWidth = .7; g.beginPath(); g.arc(0, 0, 11.4 + i * .95, -Math.PI * .92, -Math.PI * .08); g.stroke(); } g.globalAlpha = a; }]); },
};
const HERO_XM = {
  astro(D, mb, mh, p) { D.push([3, mb, g => { g.fillStyle = '#4f7dff'; g.beginPath(); g.roundRect(.6, -2.6, 2.2, 1.7, .5); g.fill(); g.fillStyle = '#ff5f6d'; heroDisc(g, 1.2, -.2, .5); g.fillStyle = '#ffd34a'; heroDisc(g, 2.4, -.2, .5); }]); },
  robot(D, mb, mh, p, o) { D.push([3, mb, g => { g.fillStyle = p.scarf; heroDisc(g, 1.5, -1.9, 1.3); g.fillStyle = Math.sin(o.t * 5) > 0 ? '#ffe28a' : '#fff'; heroDisc(g, 1.5, -1.9, .7); }]); },
  sheet(D, mb, mh, p, o, R) { const f = i => Math.sin(o.t * 7 + i * 1.7) * .45; D.push([2, mb, g => { g.moveTo(-3.4, -6); g.quadraticCurveTo(-5.4, -2, -6 + f(0), 1.4); g.quadraticCurveTo(-4.8, 3.3 + f(1), -3.2, 1.5); g.quadraticCurveTo(-1.8, 3.6 + f(2), 0, 1.6); g.quadraticCurveTo(1.6, 3.6 + f(3), 3.1, 1.5); g.quadraticCurveTo(4.6, 3.2 + f(4), 5.6 + f(5), 1.2); g.quadraticCurveTo(5, -2.4, 4, -6); g.closePath(); }, p.fur]); D.push([3, mb, g => { g.strokeStyle = p.lo; g.lineWidth = .8; g.beginPath(); g.moveTo(-3, -2); g.lineTo(-3.4, 1); g.moveTo(.2, -1.4); g.lineTo(0, 1.2); g.moveTo(3, -2); g.lineTo(3.3, 1); g.stroke(); }]); },
  star(D, mb, mh, p, o) { D.push([3, mb, g => { for (const [x, y, r] of [[-1.6, -2.6, 1], [-.4, .2, .7]]) heroSpark(g, x, y, r * (1 + Math.sin(o.t * 4 + x) * .3), '#dfe8ff'); }]); },
};
const HERO_XE = {
  sprout(D, mb, mh, p, o) { const w = Math.sin(o.t * 3) * .1 - o.e0 * .8; D.push([1, mh, [0, -4.6, .1, -6, w * 3, -7.4], '#5a9c34', 0, 1]); D.push([0, heroM(mh, w * 3, -7.2, -1 + w, .95), HERO_P.leaf, '#7ee04a', '#3f8a26']); D.push([0, heroM(mh, w * 3, -7.2, .85 + w, 1.1), HERO_P.leaf, '#9df05e', '#3f8a26']); },
  antlers(D, mb, mh, p) { const c = '#7a5530', W = 1.5; for (const [x, s, q] of [[2.6, 1, .9], [-.6, -1, 1]]) { const a = heroM(mh, x, -4.2, .1 * s, s * q, q); D.push([1, a, [0, 0, .4, -3.6, 3.4, -6.4], c, 0, W]); D.push([1, a, [.7, -3, 2.6, -3.4, 4.4, -3.2], c, 0, W * .85]); D.push([1, a, [1.8, -5, 1.2, -6.6, 1.4, -8], c, 0, W * .8]); D.push([2, a, heroRound(3.6, -6.8, 1.35, 1), '#79c850']); D.push([2, a, heroRound(1.4, -8, 1, .85), '#8fdd5e']); D.push([2, a, heroRound(4.5, -3.2, .95, .8), '#5fae48']); } },
  hat(D) { },
  lure(D, mb, mh, p, o) { const w = Math.sin(o.t * 2.6) * .8; D.push([1, mh, [.6, -4.4, 1.4, -10.4, 7.4 + w, -9.4], p.fur, 0, 1]); D.push([2, mh, heroRound(8 + w, -8.6, 1.5), '#fff2a0']); D.push([3, mh, g => glow(g, 8 + w, -8.6, 7, '#ffe27a', .6 + Math.sin(o.t * 7) * .12)]); },
  robot(D, mb, mh, p, o) { D.push([1, mh, [0, -4.6, 0, -6, -.4 - o.e0 * 2, -8.2], '#8794ad', 0, .9]); D.push([2, mh, heroRound(-.4 - o.e0 * 2, -8.8, 1.25), Math.sin(o.t * 6) > 0 ? '#ff5a4a' : '#ffd0a0']); },
  hollow(D, mb, mh) { for (const [x, r, s] of [[.4, -.12, .72], [2.2, .22, .55], [-1.4, -.4, .55]]) D.push([0, heroM(mh, x, -4.4, r, s, s), HERO_P.horn, '#e9dfc8', '#8a7a68']); },
};
const HERO_XF = {
  goggles(D, mb, mh, p) { D.push([1, mh, [-6.2, -2.2, -2, -4.6, 5.8, -3.1], '#5b3520', 0, 1.5]); for (const [x, r] of [[.6, 1.95], [4.5, 1.6]]) { D.push([2, mh, heroRound(x, -4.2, r, r * .95), '#d9a441', '#6a4418']); D.push([3, mh, g => { g.fillStyle = '#7fe0ff'; heroDisc(g, x, -4.2, r * .64); g.fillStyle = 'rgba(255,255,255,.85)'; heroDisc(g, x + .4, -4.7, r * .24); }]); } },
  winter(D, mb, mh, p, o) { D.push([1, mh, [-5.8, -1.6, -2, -7.6, 4.6, -3.4], '#e8415c', 0, 1.1]); D.push([2, mh, heroRound(-5.6, .1, 2, 2.2), '#ff6a80', '#a8213f']); D.push([3, mh, g => { g.fillStyle = 'rgba(255,255,255,.55)'; heroDisc(g, -6.1, -.7, .7, .6); }]); },
  hat(D, mb, mh, p, o) { const a = heroM(mh, .4, -4.2, -.12, 1, 1, o.e0 * .3); D.push([0, a, HERO_P.hat, '#3a2470', '#160b30']); D.push([3, a, g => { g.strokeStyle = '#ff8a2c'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-3, -1.5); g.quadraticCurveTo(0, -.1, 3.2, -1.7); g.stroke(); g.fillStyle = '#ffd34a'; g.fillRect(-.7, -1.7, 1.7, 1.5); g.fillStyle = '#3a2470'; g.fillRect(-.2, -1.25, .7, .6); heroSpark(g, -.8, -5.4, .9, '#ffd34a'); }]); },
  crown(D, mb, mh, p, o) { const a = heroM(mh, -.2, -4.4, -.12, .92); D.push([0, a, HERO_P.crown, '#ffe27a', '#a8560a']); D.push([3, a, g => { g.fillStyle = '#ff4a5c'; heroDisc(g, 0, -1.1, .85); g.fillStyle = '#4fd0ff'; heroDisc(g, -2.4, -.8, .5); heroDisc(g, 2.4, -.8, .5); g.fillStyle = '#fff'; heroDisc(g, -.2, -1.4, .28); }]); },
  hollow(D, mb, mh) { D.push([3, mh, g => { g.strokeStyle = 'rgba(80,50,60,.75)'; g.lineWidth = .5; g.beginPath(); g.moveTo(-3.4, 2.6); g.lineTo(-2.6, 3.4); g.lineTo(-2.9, 4.2); g.moveTo(2.6, 2.2); g.lineTo(2.9, 3.4); g.stroke(); }]); },
};
const HERO_XO = {
  astro(g) { g.fillStyle = 'rgba(150,215,255,.16)'; g.strokeStyle = '#1c1d3a'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(.6, -2, 9.8, 9, 0, 0, TAU); g.stroke(); g.strokeStyle = '#e4f4ff'; g.lineWidth = 1.1; g.stroke(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineCap = 'round'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(.6, -2, 7.9, 7.2, 0, -2.75, -2.05); g.stroke(); g.beginPath(); g.ellipse(.6, -2, 7.9, 7.2, 0, -1.85, -1.75); g.stroke(); },
  crown(g, p, o) { for (let i = 0; i < 3; i++) { const k = (o.t * .7 + i / 3) % 1; heroSpark(g, [-5, 5, -1][i], [-1, -6, 4][i], Math.sin(k * Math.PI) * 1.9); } },
  star(g, p, o) { for (let i = 0; i < 3; i++) { const a = o.t * 1.6 + i * TAU / 3, z = Math.sin(a); if (z > -.35) heroSpark(g, .6 + Math.cos(a) * 9, -8.6 + z * 2.2, 1.5 + z * .5, '#ffe98a'); } heroSpark(g, -2.6, -2.4, .8, '#dfe8ff'); },
  aurora(g, p, o) { for (let i = 0; i < 4; i++) { const k = (o.t * .6 + i / 4) % 1; heroSpark(g, [-8, 7, -3, 9][i], [-6, -7, -12, 0][i] - k * 3, Math.sin(k * Math.PI) * 1.6, HERO_PRISM[(i * 2 + Math.floor(o.t * 5)) & 7].a); } },
  shade(g, p, o) { g.fillStyle = 'rgba(58,40,90,.75)'; for (let i = 0; i < 3; i++) { const k = (o.t * .8 + i / 3) % 1; g.globalAlpha *= 1; heroDisc(g, -3.6 - k * 3 + i * 3, -11 - k * 4, (1 - k) * 1.3); } },
};

// ---------------------------------------------------------------- curled-up ball (pound, launcher)
function heroBall(g, K, x, y, r, a, o) {
  const p = o.pal || K.pal, B = heroBase(g), m = heroM(HERO_I, x, y, a), D = [], flat = o.flat;
  const S = o.fl; heroSet(g, B, m); g.lineCap = 'round';
  for (let i = 0; i < 2; i++) { const q = heroRotv(-.96, .28, i * Math.PI); }
  D.push([0, heroM(m, -3.6, -4.4, -1.05, .82), HERO_P.ear, p.fur]); D.push([4, heroM(m, -3.6, -4.4, -1.05, .82), HERO_P.earTip, p.tip]);
  D.push([0, heroM(m, -5.2, -1.6, -1.5, .82), HERO_P.ear, p.fur]); D.push([4, heroM(m, -5.2, -1.6, -1.5, .82), HERO_P.earTip, p.tip]);
  D.push([2, m, heroRound(0, 0, r), p.fur]);
  D.push([3, m, g => {
    g.fillStyle = p.lo; g.beginPath(); g.arc(0, 0, r, .5, Math.PI * .95); g.quadraticCurveTo(0, r * .55, r * .87, r * .48); g.fill();
    g.fillStyle = p.cream; g.beginPath(); g.arc(1, 1.2, r * .66, -.9, 2.2); g.quadraticCurveTo(1.4, 1.2, r * .5, -r * .35); g.fill();
    g.fillStyle = p.sock; heroDisc(g, 1.2, 4.2, 1.5, 1.1, .3); heroDisc(g, 3.9, 2.6, 1.4, 1, -.5);
    g.strokeStyle = o.cape ? '#2fc489' : p.scarf; g.lineWidth = 1.7; g.beginPath(); g.arc(0, 0, r * .72, 2.5, 4.4); g.stroke();
    g.strokeStyle = p.line; g.lineWidth = .8; g.beginPath(); g.arc(1.4, -1.8, 1.3, .3, 2.7); g.stroke(); g.fillStyle = p.line; heroDisc(g, 4.6, -.6, .8);
  }]);
  heroRender(g, B, D, p.line, 1.05, flat); g.setTransform(B[0], B[1], B[2], B[3], B[4], B[5]);
  if (!flat) { g.beginPath(); for (let i = 0; i < 9; i++) { const q = a - i * .3; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * (r + 1.6), y + Math.sin(q) * (r + 1.6)); } g.lineCap = 'round'; g.strokeStyle = S.a; g.lineWidth = 2.6 * o.F; g.stroke(); g.beginPath(); for (let i = 0; i < 6; i++) { const q = a - i * .3; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * (r + 1.6), y + Math.sin(q) * (r + 1.6)); } g.strokeStyle = S.b; g.lineWidth = 1.4 * o.F; g.stroke(); heroFlame(g, x + Math.cos(a) * (r + 1.6), y + Math.sin(a) * (r + 1.6), Math.sin(a), -Math.cos(a), .62 * o.F, S, o.t); }
}

// ---------------------------------------------------------------- trails
// particle trails: {gap px between births, life s, vx,vy,g drift, sway, draw(g,k age 0..1,s seed,t)} · ribbon trails: rib(g,pts,t)
const heroS = (key, w, h, fn) => spr('heT' + key, w, h, g => { g.translate(w / 2, h / 2); fn(g); });
const heroPutR = (g, S, r, sx, sy = sx) => { g.rotate(r); g.drawImage(S.cv, -S.w * sx / 2, -S.h * sy / 2, S.w * sx, S.h * sy); };
const HERO_NOTE = ['#ff6fae', '#ffd34a', '#5fe0ff', '#9df05e'];
const HERO_PIX = ['#ff4e7a', '#ffc53a', '#4fe07a', '#3fb8ff', '#b86bff'];
const TRAILS = [
  { id: 'spark', name: 'Sparks', price: 0, desc: 'What a tail sheds when it is happy.', gap: 8, life: .55, vy: -16, g: 60, sway: 2, draw(g, k, s, t) { const S = heroS('spk', 8, 8, g => heroSpark(g, 0, 0, 3.8, '#ffc23a')), W = heroS('spkw', 8, 8, g => heroSpark(g, 0, 0, 3, '#fff6cf')); heroPutR(g, k < .35 ? W : S, s * 6 + t * 2, (1 - k) * (.8 + s * .6)); } },
  { id: 'petal', name: 'Petals', price: 150, desc: 'Spring follows you around.', gap: 9, life: 1, vy: 14, g: 10, sway: 7, draw(g, k, s, t) { const S = heroS('pet' + (s > .6 ? 1 : 0), 9, 9, g => { g.fillStyle = s > .6 ? '#ffd3e4' : '#ff9ec4'; g.strokeStyle = '#b8447a'; g.lineWidth = .7; g.beginPath(); g.moveTo(0, 3.4); g.bezierCurveTo(-4, .8, -3, -3.4, -.4, -3); g.lineTo(0, -2.2); g.lineTo(.5, -3); g.bezierCurveTo(3.2, -3.2, 3.8, .8, 0, 3.4); g.fill(); g.stroke(); }); heroPutR(g, S, s * 6 + k * 5, .85 * Math.min(1, (1 - k) * 3), .85 * Math.min(1, (1 - k) * 3) * (.45 + .55 * Math.abs(Math.cos(k * 7 + s * 6)))); } },
  { id: 'bubble', name: 'Bubbles', price: 200, desc: 'Pop. Pop. Pop-pop.', gap: 12, life: 1.1, vy: -20, g: -6, sway: 4, draw(g, k, s) { const S = heroS('bub', 12, 12, g => { g.fillStyle = 'rgba(150,230,255,.22)'; heroDisc(g, 0, 0, 5); g.strokeStyle = 'rgba(190,245,255,.95)'; g.lineWidth = .8; g.beginPath(); g.arc(0, 0, 4.9, 0, TAU); g.stroke(); g.fillStyle = '#fff'; heroDisc(g, -1.8, -2, 1.2, .8, -.6); g.fillStyle = 'rgba(255,170,240,.6)'; heroDisc(g, 1.8, 2.2, 1, .5, -.6); }); const z = (.35 + s * .45) * Math.min(1, k * 6) * (k > .92 ? 1.35 : 1); if (k > .92) g.globalAlpha *= (1 - k) * 12; heroPutR(g, S, 0, z); } },
  { id: 'snow', name: 'Flurry', price: 250, desc: 'Six arms each. No two alike, allegedly.', gap: 9, life: 1.1, vy: 10, g: 16, sway: 6, draw(g, k, s, t) { const S = heroS('snw', 10, 10, g => { for (const [c, w] of [['#3f78c8', 1.9], ['#f4fbff', 1]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6, C = Math.cos(a), Z = Math.sin(a); g.moveTo(0, 0); g.lineTo(C * 3.8, Z * 3.8); for (const d of [.6, -.6]) { g.moveTo(C * 2.2, Z * 2.2); g.lineTo(C * 2.2 + Math.cos(a + d) * 1.4, Z * 2.2 + Math.sin(a + d) * 1.4); } } g.stroke(); } }); heroPutR(g, S, s * 6 + k * 3, (.5 + s * .45) * Math.min(1, (1 - k) * 3)); } },
  { id: 'note', name: 'Melody', price: 350, desc: 'You are now your own soundtrack.', gap: 15, life: 1, vy: -26, g: 0, sway: 5, draw(g, k, s, t) { const i = Math.floor(s * 4), two = s * 4 % 1 > .5, S = heroS('not' + i + two, 14, 14, g => { for (const [c, w] of [['#2b0f1a', 2], [HERO_NOTE[i], 0]]) { g.fillStyle = g.strokeStyle = c; g.lineCap = 'round'; g.lineWidth = 1.3 + w; g.beginPath(); if (two) { g.moveTo(-2, 3); g.lineTo(-2, -3.6); g.lineTo(3.6, -4.6); g.lineTo(3.6, 2); } else { g.moveTo(.8, 3); g.lineTo(.8, -4.4); g.quadraticCurveTo(3, -3.4, 3, -.8); } g.stroke(); for (const [x, y] of two ? [[-3, 3.2], [2.6, 2.2]] : [[-.4, 3.2]]) heroDisc(g, x, y, 1.7 + w / 2, 1.3 + w / 2, -.35); } }); heroPutR(g, S, Math.sin(t * 6 + s * 9) * .25, .95 * Math.min(1, k * 7, (1 - k) * 4)); } },
  { id: 'pixel', name: 'Lost Pixels', price: 450, desc: 'Fell out of an older adventure.', gap: 6, life: .6, vy: -6, g: 40, sway: 0, draw(g, k, s) { const i = Math.floor(s * 5), S = heroS('pix' + i, 6, 6, g => { g.fillStyle = '#1a1030'; g.fillRect(-3, -3, 6, 6); g.fillStyle = HERO_PIX[i]; g.fillRect(-2, -2, 4, 4); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(-2, -2, 2, 2); }); heroPutR(g, S, 0, Math.ceil((1 - k) * 4) / 4 * (.6 + (s * 5 % 1) * .4)); } },
  { id: 'star', name: 'Starfall', price: 600, desc: 'Make a wish. Make forty.', gap: 11, life: .9, vy: 6, g: 40, sway: 3, draw(g, k, s, t) { const S = heroS('str' + (s > .5 ? 1 : 0), 12, 12, g => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - Math.PI / 2, r = i & 1 ? 2.2 : 4.8; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 1.6; g.strokeStyle = '#a0600c'; g.stroke(); g.fillStyle = s > .5 ? '#ffe15a' : '#fff6c4'; g.fill(); }); heroPutR(g, S, s * 6 + k * 4, (.5 + s * .4) * Math.min(1, (1 - k) * 2.5)); } },
  { id: 'ink', name: 'Ink Stroke', price: 750, desc: 'Sign every level with a flourish.', life: .6, rib(g, p, t) { heroStrip(g, p, -4.3, 4.3, '#a99af5', .55, 1); heroStrip(g, p, -3.4, 3.4, '#1c1630', .92, 1); heroStrip(g, p, -1.6, .1, '#5a4a8c', .7, 1); for (let i = 2; i < p.length; i += 5) { const q = p[i], k = 1 - q.k; g.fillStyle = '#1c1630'; g.globalAlpha = k; heroDisc(g, q.x + Math.sin(i * 7) * 4, q.y + 5 + q.k * 16 + (i % 3) * 2, 1.5 * k, 1.9 * k); } g.globalAlpha = 1; } },
  { id: 'rainbow', name: 'Prism Ribbon', price: 1200, desc: 'All seven colours, one small fox.', life: .55, rib(g, p) { const c = ['#ff4e6a', '#ff9a2e', '#ffe23f', '#55e06a', '#3fb8ff', '#a56bff']; for (let i = 0; i < 6; i++) heroStrip(g, p, -6 + i * 2, -3.9 + i * 2, c[i], .9, 0); } },
  { id: 'comet', name: 'Comet', price: 1800, desc: 'Cold at the edges, roaring in the middle.', life: .5, gap: 14, vy: 0, g: 0, sway: 4, rib(g, p) { heroStrip(g, p, -6.5, 6.5, '#2a5cff', .4, 1); heroStrip(g, p, -4.2, 4.2, '#5cc8ff', .65, 1); heroStrip(g, p, -1.9, 1.9, '#ffffff', .95, 1); }, draw(g, k, s) { heroPutR(g, heroS('spkw', 8, 8, g => heroSpark(g, 0, 0, 3, '#fff6cf')), s * 6, (1 - k) * (.4 + s * .5)); } },
  { id: 'lantern', name: 'Fireflies', price: 0, relics: 48, desc: 'Forty-eight relics lit them. They remember.', gap: 13, life: 1.4, vy: -8, g: -4, sway: 9, draw(g, k, s, t) { const a = Math.min(1, k * 5, (1 - k) * 3) * (.65 + .35 * Math.sin(t * 9 + s * 20)); glow(g, 0, 0, 6.5, '#c8ff6a', a); g.globalAlpha *= a; g.fillStyle = '#f7ffd0'; heroDisc(g, 0, 0, 1.15); } },
];
const heroTrail = id => TRAILS.find(s => s.id === id) || TRAILS[0];
// tapered strip along history points [{x,y,k age 0..1}], offsets a..b across the path
function heroStrip(g, p, a, b, col, al, taper) {
  const n = p.length; if (n < 3) return; g.beginPath(); const at = (i, o) => { const q = p[i], r = p[Math.max(0, i - 1)], s = p[Math.min(n - 1, i + 1)], dx = s.x - r.x, dy = s.y - r.y, d = Math.hypot(dx, dy) || 1, w = taper ? 1 - q.k : Math.min(1, (1 - q.k) * 1.6); let nx = -dy / d, ny = dx / d; if (!taper && ny < 0) { nx = -nx; ny = -ny; } return [q.x + nx * o * w, q.y + ny * o * w]; };
  for (let i = 0; i < n; i++) { const q = at(i, a); g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); } for (let i = n - 1; i >= 0; i--) { const q = at(i, b); g.lineTo(q[0], q[1]); }
  g.globalAlpha = al; g.fillStyle = col; g.fill(); g.globalAlpha = 1;
}
function heroTrailDot(g, D, x, y, age, s, t) {
  const k = age / D.life; if (k >= 1 || k < 0) return; const o = g.globalAlpha;
  g.save(); g.translate(x + Math.sin(age * 5 + s * 20) * (D.sway || 0) * Math.min(1, age * 3), y + (D.vy || 0) * age + (D.g || 0) * age * age / 2); g.globalAlpha = o * Math.min(1, (1 - k) * 3); D.draw(g, k, s, t); g.restore();
}

// ---------------------------------------------------------------- live state & secondary motion
const HR = {
  R: null, fs: 1, phase: 0, idle: 0, q: 0, qv: 0, e0: 0, v0: 0, e1: 0, v1: 0, tail: new Array(14).fill(0), tp: new Array(14).fill(0), scarf: new Array(10).fill(0), sp: new Array(10).fill(0), ok: 0, x: 0, y: 0,
  hurt: 0, kick: 0, flash: 0, ball: 0, spin: 0, stroke: 0, F: .9, tip: { x: 0, y: 0 }, fx: 0, fy: 0, fl: HERO_FL.ember, slope: 0, duck: 0, dots: [], hist: [], imgs: [], imT: 0, dist: 0, seed: 0, pipeY: 0, pipe: 0, wx: 0, gx: 0, gy: 0, gt: 0, gf: 1, gp: 0, gv: 0,
};
// follow-the-leader chain: p,pp node arrays; rest(i) → direction angle in facing space (0 = behind, + = up)
function heroChain(p, pp, bx, by, L, face, rot, rest, stiff, grav, wind, steps) {
  const n = p.length / 2, C = Math.cos(rot), Z = Math.sin(rot);
  for (let s = 0; s < steps; s++) {
    p[0] = pp[0] = bx; p[1] = pp[1] = by;
    for (let i = 1; i < n; i++) {
      const a = rest(i), rx = -Math.cos(a), ry = -Math.sin(a), dx = (rx * C - ry * Z) * face, dy = rx * Z + ry * C, j = i * 2;
      const vx = (p[j] - pp[j]) * .855, vy = (p[j + 1] - pp[j + 1]) * .855; pp[j] = p[j]; pp[j + 1] = p[j + 1];
      let x = p[j] + vx + wind, y = p[j + 1] + vy + grav; const k = stiff(i); x += (p[j - 2] + dx * L - x) * k; y += (p[j - 1] + dy * L - y) * k;
      const ex = x - p[j - 2], ey = y - p[j - 1], d = Math.hypot(ex, ey) || 1; p[j] = p[j - 2] + ex / d * L; p[j + 1] = p[j - 1] + ey / d * L;
    }
  }
}
const heroRestA = (R, t) => i => R.tb + R.tc * Math.min(i, 5) + Math.sin(t * R.tf - i * .75) * R.tw * (.3 + i * .16);
const heroScarfA = (R, t, sp, cape) => i => (cape ? -1.05 + sp * 1.1 : -.55 + sp) + Math.sin(t * (3 + sp * 9) - i * 1.1) * (.12 + sp * .22);
// stateless chain for portraits & silhouettes
function heroSeat(p, bx, by, L, face, rot, rest) { const C = Math.cos(rot), Z = Math.sin(rot); p[0] = bx; p[1] = by; for (let j = 2; j < p.length; j += 2) { const a = rest(j / 2), rx = -Math.cos(a), ry = -Math.sin(a); p[j] = p[j - 2] + (rx * C - ry * Z) * face * L; p[j + 1] = p[j - 1] + (rx * Z + ry * C) * L; } return p; }
const heroBM = (R, x, y, face) => { let m = heroM(HERO_I, x, y, 0, face, 1); m = heroM(m, R.px, R.py + R.piv, R.rot, R.sx, R.sy); return heroM(heroM(m, 0, -R.piv), R.bx, -3.5 + R.by, R.bl); };
const HERO_TL = 2.6, HERO_SL = 2.7;
function heroTip(o, p, vx, vy) { const n = p.length; let dx = (p[n - 2] - p[n - 4]) / HERO_TL * .75 - vx * .0035, dy = (p[n - 1] - p[n - 3]) / HERO_TL * .75 - .62 - vy * .0022; const d = Math.hypot(dx, dy) || 1; o.dx = dx / d; o.dy = dy / d; o.tx = p[n - 2] - o.dx * .6; o.ty = p[n - 1] - o.dy * .6; }
const heroBlink = t => { const k = t % 3.4, j = t % 9.1; return k < .13 ? Math.sin(k / .13 * Math.PI) : j > .2 && j < .32 ? 1 : 0; };

// draw a skin statelessly (portraits, silhouettes). feet at (x,y), world units
const heroStill_ = { tail: new Array(14), scarf: new Array(10) };
function heroStill(g, K, pose, x, y, t, o = {}) {
  let a = 0, b = 0; if (pose === 'run') { a = o.ph !== undefined ? o.ph : -t * 15; b = o.b !== undefined ? o.b : .75; } const j = pose === 'jump' ? (t * .75) % 1 : 0, P = pose === 'jump' ? (j < .42 ? 'jump' : j < .6 ? 'apex' : 'fall') : pose, R = heroPose(P, t, a, b);
  if (pose === 'jump') R.py -= Math.sin(j * Math.PI) * 9 - 3; const S = heroStill_, m = heroBM(R, x, y, 1), run = pose === 'run' || pose === 'dash';
  heroSeat(S.tail, heroX(m, -2.5, -.9), heroY(m, -2.5, -.9), HERO_TL, 1, R.rot, heroRestA(R, t)); heroSeat(S.scarf, heroX(m, -3.4, -5.7), heroY(m, -3.4, -5.7), o.cape ? 3.7 : HERO_SL, 1, R.rot * .5, heroScarfA(R, t, run ? .62 : pose === 'jump' ? .1 : 0, o.cape));
  const q = { x, y, face: 1, t, fl: o.fl || HERO_FL.ember, F: o.F || (pose === 'win' ? 1.25 : 1), tail: S.tail, scarf: S.scarf, cape: o.cape, flat: o.flat, lw: o.lw, e0: Math.sin(t * 1.3) > .97 ? .25 : 0, e1: 0, blink: pose === 'idle' || pose === 'run' ? heroBlink(t + K.id.length) : 0 };
  heroTip(q, S.tail, run ? 90 : 0, 0); heroPaint(g, K, R, q);
}
// cached flat silhouettes for afterimages and the best-run ghost
const heroSil = (K, pose, i, col) => spr('heroS' + K.id + pose + i + col, 68, 64, g => { g.translate(36, 42); if (pose === 'ball') heroBall(g, K, 0, -7, 6.6, 0, { fl: HERO_FL.ember, F: 1, t: 0, flat: col }); else heroStill(g, K, pose, 0, 0, i * .1, { ph: i * Math.PI / 4, flat: col, b: .8 }); }, .55);
function heroPutSil(g, S, x, y, face, rot, al, sx = 1, sy = 1) { g.save(); g.globalAlpha = al; g.translate(x, y - 7); g.scale(face * sx, sy); g.rotate(rot); g.drawImage(S.cv, -36, -35, 68, 64); g.restore(); }

const Hero = {
  tip: HR.tip,
  reset() { const H = HR; H.ok = 0; H.R = null; H.hurt = H.kick = H.flash = H.ball = H.idle = H.q = H.qv = H.pipe = 0; H.dots.length = H.hist.length = H.imgs.length = 0; H.F = .9; H.gt = 0; },
  event(ev, W) {
    const H = HR, t = ev.t;
    if (t === 'jump') { H.qv += ev.hi ? 11 : 8; H.idle = 0; } else if (t === 'land') H.qv -= clamp(ev.v / 34, 2, 11); else if (t === 'poundLand') { H.qv = -13; H.ball = 0; } else if (t === 'wallJump') { H.kick = .24; H.qv += 5; H.ball = 0; }
    else if (t === 'hurt') { H.hurt = .32; H.flash = .12; H.ball = 0; } else if (t === 'die') H.flash = .16; else if (t === 'power') { H.flash = .2; H.qv += 9; } else if (t === 'stomp' || t === 'spring') { H.qv += 9; H.kick = 0; H.ball = t === 'spring' ? .34 : 0; } else if (t === 'launch') { H.ball = .7; } else if (t === 'dash') { H.ball = H.kick = 0; H.imT = 0; H.q = 0; }
    else if (t === 'stroke') H.stroke = 1; else if (t === 'jet') { H.qv += 10; H.kick = 0; } else if (t === 'bonk') H.qv -= 6; else if (t === 'pipe') { H.pipe = ev.door ? 2 : 1; H.pipeY = ev.y + 7; } else if (t === 'warped') { H.ok = 0; H.pipeY = W.P.ty + 15; H.pipe = W.P.td === 'D' ? 1 : 2; H.hist.length = H.dots.length = 0; } else if (t === 'fever' && ev.on) H.flash = .15;
  },
  // choose the pose for this frame → [pose name, a, b, lerp rate]
  pick(W, P, H, dt) {
    const av = Math.abs(P.vx), t = V.t;
    if (P.st === 'dead') return ['dead', 0, 0, 40]; if (P.st === 'bubble') return ['curl', 0, 0, 20]; if (P.st === 'launch') return ['curl', 0, 0, 60, 1]; if (P.st === 'pipe') return ['idle', 0, 0, 20];
    if (P.st === 'win' && P.ground && (P.sT > .55 || av < 20)) return ['win', 0, 0, 24];
    if (H.hurt > 0) return ['hurt', 0, 0, 40]; if (P.pound) return ['curl', 0, 0, 60, 1];
    if (P.dashT > 0) { const f = P.dx ? sgn(P.dx) : P.face; return ['dash', Math.atan2(P.dy, Math.abs(P.dx)), 0, 200]; }
    if (P.swim) { const up = P.vy < -20, k = av > 20 || up || P.vy > 70 ? 1 : .25; return ['swim', (k - 1) * .75 + clamp(P.vy / 160, -.9, .8) * .7, H.stroke * Math.PI * 1.1 + (H.stroke <= 0 ? Math.sin(t * 5) * .5 * k : 0), 11]; }
    if (!P.ground) {
      if (H.ball > 0) return ['curl', 0, 0, 40, 1]; if (P.wall && P.slideT > .02) return ['wall', 0, 0, 34]; if (P.glide) return ['glide', clamp(P.vx * P.face * .0014, -.1, .24), 0, 20]; if (H.kick > 0) return ['kick', 0, 0, 40];
      return [P.vy < -110 ? 'jump' : P.vy < 90 ? 'apex' : 'fall', 0, 0, P.vy < 0 ? 30 : 14];
    }
    if (P.crouch) return [av > 70 ? 'slide' : 'crouch', 0, 0, 28]; if (P.skid > 0 && P.vx * P.face < 0) return ['skid', 0, 0, 30];
    if (av > 14) { H.idle = 0; return ['run', H.phase, clamp((av - 118) / 60, 0, 1), 60]; }
    H.idle += dt; return H.idle > 6 ? ['sit', H.idle > 15 ? 1 : 0, 0, 9] : ['idle', 0, 0, 18];
  },
  draw(g, W, x, y, dt) {
    const H = HR, P = W.P, K = heroSkin(Save.d.skin), adt = dt * (V.hs > 0 ? .1 : 1), t = V.t, cx = x + 5, fy = y + 15, over = P.over > 0, full = V.fx > 1;
    for (const k of ['hurt', 'kick', 'flash', 'ball']) if (H[k] > 0) H[k] -= k === 'flash' ? dt : adt; if (H.stroke > 0) H.stroke = Math.max(0, H.stroke - adt * 3.4); if (H.ball > 0 && (P.ground || P.wall || P.glide || P.swim || P.vy > 60)) H.ball = 0;
    // --- pose
    H.phase += P.vx * P.face * adt * TAU / (P.vx * P.face > 150 ? 37 : 28); const pk = this.pick(W, P, H, adt), N = heroPose(pk[0], pk[0] === 'idle' || pk[0] === 'sit' ? t : t, pk[1], pk[2]), nf = pk[0] === 'dash' && P.dx ? sgn(P.dx) : pk[0] === 'wall' ? -P.wall : P.face;
    if (!H.R) { H.R = N; H.fs = nf; } const R = H.R, k = 1 - Math.exp(-adt * pk[3]); for (const q of HERO_K) R[q] += (N[q] - R[q]) * k; R.eye = N.eye; R.mouth = N.mouth; R.glide = N.glide;
    if (pk[0] === 'run') for (const q of ['lx', 'ly', 'lr', 'mx', 'my', 'mr']) R[q] = lerp(R[q], N[q], .5);
    if (nf !== sgn(H.fs)) H.fs *= -.35; H.fs = toward(H.fs, nf, adt * 14);
    // squash & stretch spring, slope tilt, low ceiling → ears down
    for (let n = Math.ceil(adt / .009), h = adt / (n || 1); n-- > 0;) { H.qv += (-430 * H.q - 24 * H.qv) * h; H.q = clamp(H.q + H.qv * h, -.42, .4); }
    const st = !P.ground && !P.swim && P.dashT <= 0 ? clamp(Math.abs(P.vy) / 2600, 0, .13) : 0; R.sy = N.sy * (1 + H.q * .8 + st); R.sx = N.sx * (1 - H.q * .62 - st * .8); if (P.st === 'dead' && P.sT < .28) { R.sy = 1.12; R.sx = .92; R.rot = 0; } else if (P.st === 'dead') R.rot = -(P.sT - .28) * 7;
    let sl = 0; if (P.ground && P.slope) { const c = Math.floor(cx / T), r = Math.floor((fy - 2) / T); for (const q of [r, r + 1, r - 1]) { const z = tAt(W, c, q); if (isSlope(z)) { sl = z === SLR ? -.42 : .42; break; } } } H.slope += (sl - H.slope) * Math.min(1, adt * 18); if (P.ground && P.st === 'play' && pk[0] !== 'dash') R.rot = H.slope * nf * (pk[0] === 'slide' ? 1.5 : .75);
    const low = P.st === 'play' && sol(W, Math.floor(cx / T), Math.floor((y - 7) / T)) ? 1 : 0; H.duck += (low - H.duck) * Math.min(1, adt * 16); R.ear += 0; const er = R.ear, sr = R.spr; R.ear += H.duck * .5; R.spr += H.duck * .5;
    if (P.hp === 1 && !P.pow && !over && pk[0] === 'idle') { R.brow = -1; R.mouth = 'g'; }
    // --- ears
    const vx = P.vx * nf, tg = clamp(vx * .0011 - P.vy * .0011, -.55, .6), tw = P.ground && (t * .37) % 1 > .965 ? .5 : 0; for (const [a, b, s] of [['e0', 'v0', 1], ['e1', 'v1', .86]]) for (let n = Math.ceil(adt / .017), h = adt / (n || 1); n-- > 0;) { H[b] += ((tg + (a === 'e0' ? tw : 0) - H[a]) * 300 * s - 15 * H[b]) * h; H[a] = clamp(H[a] + H[b] * h, -.8, .9); }
    // --- flame: colour = power, size = combo / fever, gutters at 1 hp
    const weak = P.hp <= 1 && !P.pow && !over && !W.assist || P.st === 'bubble', F0 = P.st === 'dead' ? .34 : W.fever > 0 ? 1.55 : over ? 1.5 : weak ? .56 + Math.sin(t * 31) * .07 + Math.sin(t * 19) * .05 : 1.02 + Math.min(W.combo, 16) * .03 + W.heat * .001; H.F += (F0 - H.F) * Math.min(1, adt * 9);
    const fl = H.fl = P.st === 'dead' ? HERO_FL.dead : heroFlameSet(P.pow, over, t), cape = P.pow === 'cloak' ? 1 : 0;
    // --- chains
    const ball = pk[4] ? 1 : 0, mb = heroBM(R, cx, fy, H.fs), tx = heroX(mb, -2.5, -.9), ty = heroY(mb, -2.5, -.9), sx = heroX(mb, -3.4, -5.7), sy = heroY(mb, -3.4, -5.7), ra = heroRestA(R, t), sa = heroScarfA(R, t, clamp(Math.abs(P.vx) / 230, 0, .75), P.pow === 'cloak'), sL = P.pow === 'cloak' ? 3.7 : HERO_SL;
    if (!H.ok || Math.hypot(tx - H.x, ty - H.y) > 48) { heroSeat(H.tail, tx, ty, HERO_TL, nf, R.rot, ra); heroSeat(H.scarf, sx, sy, sL, nf, 0, sa); for (let i = 0; i < 14; i++) H.tp[i] = H.tail[i]; for (let i = 0; i < 10; i++) H.sp[i] = H.scarf[i]; H.ok = 1; H.hist.length = 0; }
    const ns = clamp(Math.round(adt * 120), 0, 6), f1 = H.fs || 1, bx0 = H.x, by0 = H.y; H.x = tx; H.y = ty;
    if (ns) { const wind = P.wx * .0006; heroChain(H.tail, H.tp, tx, ty, HERO_TL, nf, R.rot, ra, i => .3 - i * .032, 0, wind, ns); heroChain(H.scarf, H.sp, sx, sy, sL, nf, R.rot * .4, sa, i => .1 - i * .008, P.swim ? 0 : .012, wind * 2, ns); }
    // --- effects behind the body: trail, afterimages, dash comet, speed lines
    if (full || P.dashT > 0) this.trail(g, W, P, cx, y + 8, adt, over); const af = g.globalAlpha;
    if (P.dashT > 0 || over && Math.abs(P.vx) > 60 || P.pound === 2) { H.imT -= adt; if (H.imT <= 0) { H.imT = P.dashT > 0 ? .028 : .055; if (H.imgs.length > 9) H.imgs.shift(); H.imgs.push({ x: cx, y: fy, f: nf, r: ball ? 0 : R.rot, k: 0, p: ball ? 'ball' : pk[0] === 'dash' ? 'dash' : pk[0] === 'run' ? 'run' : 'jump', i: pk[0] === 'run' ? ((Math.floor(H.phase / (Math.PI / 4)) % 8) + 8) % 8 : 0, c: fl.a }); } }
    for (let i = H.imgs.length - 1; i >= 0; i--) { const m = H.imgs[i]; m.k += adt / .24; if (m.k >= 1) { H.imgs.splice(i, 1); continue; } heroPutSil(g, heroSil(HERO_ANON, m.p, m.i, m.c), m.x, m.y, m.f, m.p === 'dash' ? m.r : 0, (1 - m.k) * .5); }
    if (P.dashT > 0 || P.pound === 2) { const dx = P.pound === 2 ? 0 : -P.dx, dy = P.pound === 2 ? -1 : -P.dy, w = Math.sin(t * 60) * 2, hx = cx, hy = fy - 7; for (const [r, L, c, a] of [[8.5, 34, fl.a, .5], [5.6, 24, fl.b, .6], [3, 15, fl.c, .7]]) { g.globalAlpha = af * a; g.fillStyle = c; g.beginPath(); heroTongue(g, hx, hy, dx, dy, r, L, w); g.fill(); } g.globalAlpha = af; }
    const sp = Math.hypot(P.vx, P.vy); if (full && P.st === 'play' && P.dashT <= 0 && (Math.abs(P.vx) > 196 || over && sp > 120 || H.ball > 0 && sp > 260)) { const ux = P.vx / sp, uy = P.vy / sp; g.strokeStyle = over ? '#fff0b0' : '#ffffff'; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const q = (t * 4.3 + i * .39) % 1, o = ((i * 47 + Math.floor(t * 4.3 + i * .39) * 31) % 19) - 9, l = 9 + (i % 3) * 5; g.globalAlpha = af * Math.sin(q * Math.PI) * .55; g.lineWidth = .8 + (i & 1) * .4; const X = cx - ux * (6 + q * 34) - uy * o, Y = fy - 7 - uy * (6 + q * 34) + ux * o; g.beginPath(); g.moveTo(X, Y); g.lineTo(X - ux * l, Y - uy * l); g.stroke(); } g.globalAlpha = af; }
    const day = themeOf(W).dark > .02 || W.L.def.dark ? 0 : 1; if (over) glow(g, cx, fy - 7, 25 + Math.sin(t * 9) * 2, '#ffb52e', day ? .34 : .6); if (H.flash > 0) glow(g, cx, fy - 7, 24, '#ffffff', H.flash * 5);
    // --- the fox
    const inv = P.inv > 0 && P.inv < 60 && P.st === 'play' && !over, pal = H.flash > 0 || inv && Math.floor(t * 18) % 2 ? heroVar(K, 'hit') : over ? heroVar(K, 'o' + (Math.floor(t * 10) & 3)) : P.st === 'dead' && P.sT > .28 ? heroVar(K, 'dead') : P.pow === 'plasma' || P.pow === 'frost' ? heroVar(K, P.pow) : null, o = { x: cx, y: fy, face: H.fs, t, fl, F: H.F, tail: H.tail, scarf: H.scarf, cape, pal, e0: H.e0, e1: H.e1, blink: heroBlink(t) };
    heroTip(o, H.tail, P.st === 'play' ? P.vx : 0, P.st === 'play' ? P.vy : 0);
    { const k = H.fx || H.fy ? Math.min(1, adt * 19) : 1; H.fx += (o.dx - H.fx) * k; H.fy += (o.dy - H.fy) * k; const d = Math.hypot(H.fx, H.fy) || 1; o.dx = H.fx / d; o.dy = H.fy / d; }   // the flame leans with a little lag, it never twitches
    H.tip.x = o.tx + o.dx * 5 * H.F; H.tip.y = o.ty + o.dy * 5 * H.F;
    let clip = 0; if (P.st === 'pipe') { if (H.pipe === 1) { clip = 1; g.save(); g.beginPath(); g.rect(cx - 50, H.pipeY - 90, 100, 90); g.clip(); } else g.globalAlpha = P.warped && !P.stage ? clamp((P.sT - .42) / .3, 0, 1) : clamp(1 - P.sT / .32, 0, 1); }
    if (P.st === 'bubble') this.bubble(g, K, R, o, cx, fy, P, t);
    else if (ball) { H.spin += adt * (P.pound === 1 ? 46 : P.pound === 2 ? 30 : 24) * nf; const u = P.pound === 1 ? 3 * Math.sin(clamp(1 - P.poundT / PH.poundWind, 0, 1) * Math.PI) : 0, z = P.st === 'launch' ? 1 - Math.sin(clamp(P.sT / .32, 0, 1) * Math.PI) * .22 : 1; g.save(); g.translate(cx, fy - 7.5 - u); if (P.pound === 2) g.scale(.88, 1.14); else g.scale(z, z); heroBall(g, K, 0, 0, 6.8, H.spin, o); g.restore(); H.tip.x = cx + Math.cos(H.spin) * 9; H.tip.y = fy - 7 + Math.sin(H.spin) * 9; }
    else if (P.st !== 'win' || !W.out || !W.out.warp) heroPaint(g, K, R, o);
    if (clip) g.restore(); g.globalAlpha = 1; R.ear = er; R.spr = sr;
    if (pk[0] === 'sit' && pk[1] && full) for (let i = 0; i < 2; i++) { const q = (t * .5 + i * .5) % 1; g.save(); g.globalAlpha = Math.sin(q * Math.PI) * .9; g.translate(cx + nf * (8 + q * 5 + Math.sin(q * 7)), fy - 18 - q * 11); const z = .5 + q * .6; g.scale(z, z); g.strokeStyle = '#2b0f1a'; g.lineWidth = 2.4; g.lineJoin = 'round'; for (let j = 0; j < 2; j++) { g.beginPath(); g.moveTo(-2, -2); g.lineTo(2, -2); g.lineTo(-2, 2); g.lineTo(2, 2); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.1; } g.restore(); }
    // --- light: the tail is a lantern
    const fk = 1 + Math.sin(t * 13) * .03 + Math.sin(t * 7.7) * .03; glow(g, H.tip.x, H.tip.y, 13 * H.F * fk, fl.g, .16 + Math.min(.4, themeOf(W).dark * .8)); const lx = H.tip.x * .4 + cx * .6, ly = H.tip.y * .4 + (fy - 8) * .6, lr = (76 + 34 * H.F) * fk * (P.st === 'dead' ? .6 : weak ? .85 : 1);
    light(lx, ly, lr, '#000000', 1); light(lx, ly, lr * 1.15, fl.g, day ? .3 : .4); light(H.tip.x, H.tip.y, 34 * H.F, fl.g, day ? .2 : .5);   // a clear hole in the dark, then warm colour that never washes out the outline
  },
  bubble(g, K, R, o, cx, fy, P, t) {
    const w = Math.sin(t * 9) * .05, a = Math.sin(t * 3) * .25, cy = fy - 8, S = spr('heroOrb', 36, 36, g => { const q = g.createRadialGradient(18, 18, 4, 18, 18, 16); q.addColorStop(0, 'rgba(255,190,90,.05)'); q.addColorStop(.7, 'rgba(255,160,60,.22)'); q.addColorStop(.93, 'rgba(255,210,120,.75)'); q.addColorStop(1, 'rgba(255,240,190,.95)'); g.fillStyle = q; heroDisc(g, 18, 18, 16); g.strokeStyle = '#8f2f10'; g.lineWidth = .9; g.beginPath(); g.arc(18, 18, 16.3, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.arc(18, 18, 12.6, -2.7, -1.95); g.stroke(); g.beginPath(); g.arc(18, 18, 12.6, -1.7, -1.6); g.stroke(); g.lineWidth = 1.1; g.globalAlpha = .6; g.beginPath(); g.arc(18, 18, 13, .5, 1.2); g.stroke(); });
    glow(g, cx, cy, 30, '#ffb050', .5); const grow = clamp(P.sT / .14, 0, 1), pop = clamp((.75 - P.sT) / .06, 0, 1); g.save(); g.translate(cx, cy); g.rotate(a); g.translate(-cx, -cy + 1.5); heroPaint(g, K, R, o); g.restore(); if (pop > 0) { g.globalAlpha = pop; putC(g, S, cx, cy, grow * (1 + w), grow * (1 - w)); g.globalAlpha = 1; }
  },
  // the cosmetic trail: only while fast, dashing or flying through the air
  trail(g, W, P, cx, cy, dt, over) {
    const H = HR, D = heroTrail(Save.d.trail), sp = Math.hypot(P.vx, P.vy), on = P.st === 'play' && (P.dashT > 0 || sp > 158 || over || W.fever > 0 && sp > 60) || P.st === 'launch';
    const lx = H.lx === undefined ? cx : H.lx, ly = H.ly === undefined ? cy : H.ly, d = Math.hypot(cx - lx, cy - ly); H.lx = cx; H.ly = cy; if (d > 60) { H.hist.length = 0; return; }
    if (D.gap && on && dt > 0) { H.dist += d; if (H.dist > D.gap) { H.dist = 0; const s = hash2(H.seed++, 7), s2 = hash2(H.seed, 13); if (H.dots.length > 34) H.dots.shift(); H.dots.push({ x: cx - P.vx * .02 + (s2 - .5) * 5, y: cy + (s - .5) * 11, a: 0, s }); } }
    for (let i = H.dots.length - 1; i >= 0; i--) { const q = H.dots[i]; q.a += dt; if (q.a > D.life) { H.dots.splice(i, 1); continue; } if (D.draw) heroTrailDot(g, D, q.x, q.y, q.a, q.s, V.t); }
    if (D.rib) { const L = H.hist; for (const q of L) q.k += dt / D.life; while (L.length && L[0].k >= 1) L.shift(); if (on && (!L.length || Math.hypot(L[L.length - 1].x - cx, L[L.length - 1].y - cy) > 4)) { if (L.length > 30) L.shift(); L.push({ x: cx, y: cy, k: 0 }); } if (L.length > 2) { D.rib(g, L, V.t); } }
  },
  // shop / menu figure: feet at (x,y), scale = device units per world px. Extra o: {pow, over, F}
  portrait(g, skinId, x, y, scale, t, pose = 'idle', o = {}) { const K = heroSkin(skinId); g.save(); g.translate(x, y); g.scale(scale, scale); heroStill(g, K, pose, 0, 0, t, { fl: heroFlameSet(o.pow, o.over, t), cape: o.pow === 'cloak', F: o.F, lw: scale > 5 ? .84 : 1.05 }); const S = heroStill_.tail; glow(g, S[12], S[13] - 3, 15, heroFlameSet(o.pow, o.over, t).g, .36);
    for (let i = 0; i < 3; i++) { const k = (t * .55 + i / 3) % 1; g.globalAlpha = Math.sin(k * Math.PI) * .95; g.fillStyle = heroFlameSet(o.pow, o.over, t).b; heroDisc(g, S[12] + Math.sin(k * 6 + i * 2.4) * 2.6 - 1, S[13] - 8 - k * 11, .85 * (1 - k * .7)); } g.restore(); },
  // looping demo of a trail, ~64×34 units around (x,y); s scales it
  trailPreview(g, id, x, y, t, s = 1) {
    const D = heroTrail(id), at = q => [Math.sin(q * 1.9) * 25, Math.sin(q * 3.8) * 9]; g.save(); g.translate(x, y); g.scale(s, s);
    if (D.rib) { const p = []; for (let i = 24; i >= 0; i--) { const k = i / 24, [a, b] = at(t - k * D.life * 1.5); p.push({ x: a, y: b, k: k * .999 }); } D.rib(g, p, t); }
    if (D.draw) { const st = (D.gap || 9) / 95, n = Math.floor(t / st); for (let i = Math.ceil(D.life / st); i >= 0; i--) { const b = (n - i) * st, [a, c] = at(b), h = hash2(n - i, 7); heroTrailDot(g, D, a, c + (h - .5) * 9, t - b, h, t); } }
    const [a, b] = at(t), [c, d] = at(t - .03); let ux = c - a, uy = d - b; const q = Math.hypot(ux, uy) || 1; heroFlame(g, a, b, ux / q, uy / q - .35, .8, HERO_FL.ember, t); glow(g, a, b, 12, '#ff9030', .5); g.restore();
  },
  // best-run replay: pale silhouette that runs, leaps and falls from its positions alone
  ghost(g, x, y) {
    const H = HR, dt = clamp(V.t - H.gt, 0, .1), dx = x - H.gx, dy = y - H.gy; if (H.gt && dt > 0 && Math.hypot(dx, dy) < 50) { H.gp += Math.abs(dx) * TAU / 30; if (Math.abs(dx) > .2) H.gf = sgn(dx); H.gv += (dy / dt - H.gv) * .4; H.gu = (H.gu || 0) + (Math.abs(dx) / dt - (H.gu || 0)) * .4; } H.gx = x; H.gy = y; H.gt = V.t;
    const pose = H.gv < -40 ? 'jump' : H.gv > 60 ? 'fall' : H.gu > 14 ? 'run' : 'idle', i = pose === 'run' ? Math.floor(H.gp / (Math.PI / 4)) & 7 : 0, S = heroSil(HERO_ANON, pose, i, '#cfeaff'); heroPutSil(g, S, x + 5, y + 15, H.gf, 0, .34 + Math.sin(V.t * 4) * .05); glow(g, x + 5, y + 8, 16, '#8fd0ff', .3);
  },
};
const HERO_ANON = { id: '_', extra: '', pal: SKINS[0].pal };
