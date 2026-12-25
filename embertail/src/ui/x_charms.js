// ============================================================================
// ui/x_charms.js : charms, small perks strung on a garland of glass beads. Up to
// three hang on Cinder's collar (Save.d.worn, read by Game.start). Beads, string
// and collar live on the canvas; clear buttons above them take tap, key and pad.
//   UI.go('charms') · charmGifts() earned and waiting · charmSlots() open slots
// ============================================================================
const chmP = (g, d, f, lw = 3.6, ink = HUDINK) => { const p = new Path2D(d); g.lineJoin = g.lineCap = 'round'; if (lw) { g.lineWidth = lw; g.strokeStyle = ink; g.stroke(p); } if (f) { g.fillStyle = f; g.fill(p); } };
const chmL = (g, d, c, w, o = 2.6) => { const p = new Path2D(d); g.lineJoin = g.lineCap = 'round'; if (o) { g.lineWidth = w + o; g.strokeStyle = HUDINK; g.stroke(p); } g.lineWidth = w; g.strokeStyle = c; g.stroke(p); };
const chmFl = (g, x, y, r) => { hudFlameP(g, x, y, r); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = HUDINK; g.stroke(); g.fillStyle = hudLin(g, 0, y - r * 1.2, 0, y + r, '#ffe37a', '#ff8a3c', '#f2304e'); g.fill(); hudFlameP(g, x, y + r * .38, r * .52); g.fillStyle = '#fff6c4'; g.fill(); };
// art on a 32×32 box
const CHMA = {
  fur(g) { chmP(g, 'M16 29 13.4 25.2 10.6 26 9.9 22.4 6.2 21.6 6.7 18.2 3.4 15.6C2.6 8.6 6.4 5 10.4 5 13 5 15 6.4 16 8.8 17 6.4 19 5 21.6 5 25.6 5 29.4 8.6 28.6 15.6L25.3 18.2 25.8 21.6 22.1 22.4 21.4 26 18.6 25.2Z', hudLin(g, 0, 4, 0, 29, '#ffb27a', '#ff6a4a', '#d92f4e')); chmP(g, 'M16 29 13.4 25.2 10.6 26 9.9 22.4 6.2 21.6 6.7 18.2C10 20.4 13 20.6 16 19 19 20.6 22 20.4 25.3 18.2L25.8 21.6 22.1 22.4 21.4 26 18.6 25.2Z', '#fff0d6', 0); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(9.4, 10.6, 2.8, 1.8, -.6, 0, TAU); g.fill(); },
  magnet(g) { g.save(); g.translate(16, 16); g.rotate(.5); g.translate(-16, -16); chmP(g, 'M6 4H13V15A3 3 0 0 0 19 15V4H26V15A10 10 0 0 1 6 15Z', hudLin(g, 6, 0, 26, 0, '#ff7a6a', '#e8344e')); chmP(g, 'M6 4H13V9H6ZM19 4H26V9H19Z', '#f2f6ff', 0); g.restore(); chmL(g, 'M4.5 25.5 2.4 28M9 28.6 8.4 31', '#ffe27a', 1.8, 2.2); },
  feather(g) { chmP(g, 'M6.4 28.4C4 17 11 5 28 3.4 29 15 22 25.4 9.6 24.4Z', hudLin(g, 6, 28, 28, 4, '#9ad8ff', '#ffffff')); chmL(g, 'M5 30C9 20 16 12 24 7', '#4a86c8', 1.6, 0); chmL(g, 'M14 16.4 13 11.4M18.4 12 18.4 7.6M14.2 19.4 20.4 19.8M18 14.6 24 14.6', '#7ab8e8', 1.3, 0); },
  claw(g) { for (const x of [-7.4, 0, 7.4]) chmP(g, `M${14 + x} 3.4C${11 + x} 12 ${12 + x} 21 ${18 + x} 29.4 ${19.6 + x} 21 ${19 + x} 11 ${14 + x} 3.4Z`, hudLin(g, 0, 3, 0, 29, '#ffffff', '#ffe0c2', '#ffab7a'), 3.2); },
  luck(g) { chmL(g, 'M16 17C17 23 20 26 24 28.4', '#4fb84a', 2.6); g.save(); g.translate(16, 14.4); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2 + Math.PI / 4); chmP(g, 'M0 0C-7.4-3.6-7.2-12-2.6-11.8-1-11.7 0-10 0-9.4 0-10 1-11.7 2.6-11.8 7.2-12 7.4-3.6 0 0Z', hudLin(g, 0, -12, 0, 0, '#c6ff8a', '#4fcf5a'), 3); g.restore(); } for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2 + Math.PI / 4); chmL(g, 'M0-1.6V-7', '#2f9c4a', 1.1, 0); g.restore(); } g.restore(); },
  keeper(g) { chmP(g, 'M10 15.4C12 14 20 14 22 15.4V28.4H10Z', hudLin(g, 10, 0, 22, 0, '#ffffff', '#ffe6c4', '#e8b48a')); chmP(g, 'M10 15.4C12 14 20 14 22 15.4V20A1.6 1.6 0 0 1 18.8 20V18.6A1.4 1.4 0 0 0 16 18.6V22A1.7 1.7 0 0 1 12.6 22V19.4A1.3 1.3 0 0 0 10 19.4Z', '#fffaf0', 0); chmL(g, 'M16 14.6C15.4 11.6 18.4 11.4 17.8 9.4', '#6a3a2a', 1.5, 0); chmFl(g, 17.6, 6, 4.8); },
  kindle(g) { chmL(g, 'M4.6 24.4 27 27.4', '#c98548', 3.6); chmL(g, 'M27.4 23.2 5 28.6', '#e0a468', 3.6); chmL(g, 'M9 26 6.6 21.6M23.4 25 26 20.4', '#e0a468', 1.8, 2.2); chmFl(g, 16, 13.4, 9); },
  blaze(g) { chmP(g, 'M4 25.4C4 22 8 21 10 22.4 11.6 19.6 16 19.6 17.4 22 20 19.8 24 20.4 24.6 23 27.6 22.6 29 25.6 28 28.4H5C4 28 4 26.6 4 25.4Z', hudLin(g, 0, 20, 0, 29, '#6a5468', '#3a2a42')); chmFl(g, 9, 13.6, 5.4); chmFl(g, 23.4, 14, 5); chmFl(g, 16.2, 10.6, 8); chmL(g, 'M9 26H12M16 25H20M23 26.4H25', '#ff9a3c', 1.8, 0); },
  grip(g) { chmL(g, 'M16 17 8.6 28M16 17 23.4 28', '#ff7a6a', 4); chmL(g, 'M16 16C8 3.4 1.6 9 4 14.6 6 19.4 12 18.6 16 16ZM16 16C24 3.4 30.4 9 28 14.6 26 19.4 20 18.6 16 16Z', '#ff8f7a', 4); chmP(g, 'M12.6 13.2H19.4V20H12.6Z', '#ffd0b8', 3.2); chmL(g, 'M8.4 11C9.8 10.4 11 11.4 12 12.8M23.6 11C22.2 10.4 21 11.4 20 12.8', '#ffd8c6', 1.4, 0); },
  wind(g) { chmL(g, 'M3 11.4H18A4.3 4.3 0 1 0 13.8 6.4M3 17H25.4A4.4 4.4 0 1 1 20.8 22.4M5 22.6H14.6A3 3 0 1 1 11.8 26.8', '#f2ffff', 3); },
  cushion(g) { chmP(g, 'M4.4 8.6C10 11 22 11 27.6 8.6 26.4 13 26.4 19 27.6 24.6 22 22.4 10 22.4 4.4 24.6 5.6 19 5.6 13 4.4 8.6Z', hudLin(g, 0, 8, 0, 25, '#d6ff9e', '#7fd05e', '#4a9c4e')); chmL(g, 'M12.4 13.4 19.6 19.6M19.6 13.4 12.4 19.6', '#3a8246', 1.3, 0); chmP(g, 'M16 14.4A2.1 2.1 0 1 0 16 18.6 2.1 2.1 0 1 0 16 14.4Z', '#fff3b0', 1.6); chmL(g, 'M9 13C11 13.6 12.6 13.7 14 13.7', '#f6ffd9', 1.5, 0); },
  tail(g) { for (const a of [.62, -.3]) { g.save(); g.translate(9, 29); g.rotate(a); g.translate(-9, -29); chmP(g, 'M9 29.6C2.6 22 3.6 13.4 10 9.4 13.4 7.2 14.4 4.4 13 .8 21.4 3.6 23.6 13 19.2 19.4 16 24 12 25.6 9 29.6Z', hudLin(g, 0, 2, 0, 29, '#ffc05c', '#ff8a2b', '#d94c17')); chmP(g, 'M13 .8C21.4 3.6 22.4 9 21.4 13 19.4 11 18 13.4 16 11.6 14 13 12.4 10.8 10 9.4 13.4 7.2 14.4 4.4 13 .8Z', '#fff4e0', 0); g.restore(); } },
  anchor(g) { chmP(g, 'M3.6 23.4C3.6 18 8.6 15.6 16 15.6S28.4 18 28.4 23.4 24 29 16 29 3.6 28.6 3.6 23.4Z', hudLin(g, 0, 15, 0, 29, '#d2def0', '#8c9cba', '#5f6e90')); chmP(g, 'M8 11.6C8 7 11 3.6 16.6 3.6S24.6 7 24.6 11.4 21.4 16.8 16.2 16.8 8 16 8 11.6Z', hudLin(g, 0, 3, 0, 17, '#f4f8ff', '#b4c2dc', '#8494b6')); chmL(g, 'M8.4 23.6C13 21 20 21 24.4 23.2', '#f4f8ff', 1.7, 0); chmL(g, 'M12 8.4C13.4 6.8 15.4 6.4 17.4 6.6', '#ffffff', 1.7, 0); },
  quake(g) { chmL(g, 'M3 27.6 7.4 25 10.6 28.4 14 25.4 18 28.8 21.4 25.4 24.8 28.2 29 25.4', '#ffe27a', 2.2, 2.4); chmP(g, 'M16 10C21 10 25 14 24.4 18.4 24 22 20 22.4 16 21.4 12 22.4 8 22 7.6 18.4 7 14 11 10 16 10Z', hudLin(g, 0, 9, 0, 22, '#ffb27a', '#e0683a')); for (const [x, y, r] of [[6.6, 10.4, 2.5], [12.4, 5.6, 2.8], [19.6, 5.6, 2.8], [25.4, 10.4, 2.5]]) { g.beginPath(); g.ellipse(x, y, r, r * 1.25, 0, 0, TAU); g.lineWidth = 2.8; g.strokeStyle = HUDINK; g.stroke(); g.fillStyle = '#ff9a5c'; g.fill(); } g.fillStyle = 'rgba(255,240,220,.6)'; g.beginPath(); g.ellipse(13, 13, 3, 1.6, -.4, 0, TAU); g.fill(); },
};
// c = glass colour [light, body, deep] · price in coins, or need = how it is earned
const CHARMS = [
  { id: 'magnet', name: 'Lodestone', text: 'Coins leap into your paws from further away.', need: ['clears', 3], c: ['#b8c8ff', '#5a6ce0', '#2a2a8a'] },
  { id: 'feather', name: 'Goose Feather', text: 'You fall slower, so there is more time to aim.', price: 150, c: ['#a8e0ff', '#2f8ae0', '#123a86'] },
  { id: 'claw', name: 'Thorn Claws', text: 'Slide down walls at a crawl.', price: 200, c: ['#ffb0b8', '#d8344e', '#6a0c2c'] },
  { id: 'luck', name: 'Lucky Clover', text: 'Every fourth coin brings a friend along.', price: 250, c: ['#ffe9a0', '#d89a20', '#7a4208'] },
  { id: 'fur', name: 'Thick Fur', text: 'One more heart.', need: ['relics', 12], c: ['#c8b0ff', '#7a4ad0', '#34187a'] },
  { id: 'keeper', name: 'Long Wick', text: 'Combos take longer to burn out.', price: 300, c: ['#d8b0ff', '#9a3cc8', '#4a0f78'] },
  { id: 'kindle', name: 'Dry Tinder', text: 'The Fever meter fills faster.', price: 350, c: ['#b0f0d0', '#1f9c7a', '#0a4a44'] },
  { id: 'anchor', name: 'River Stone', text: 'Wind and quicksand pull on you less.', price: 350, c: ['#a0f0f0', '#1f8aa0', '#0a3a5a'] },
  { id: 'quake', name: 'Heavy Paws', text: 'Your ground pound knocks out foes further away.', price: 400, c: ['#c0e0a0', '#5a8a3a', '#24481e'] },
  { id: 'blaze', name: 'Banked Coals', text: 'Fever burns three seconds longer.', price: 500, c: ['#a8b8f0', '#3f4fa8', '#181f5a'] },
  { id: 'grip', name: 'Double Knot', text: 'A hit loosens your power first. Only the next one takes it.', price: 600, c: ['#a8e8e0', '#20807a', '#0c3a44'] },
  { id: 'wind', name: 'Second Wind', text: 'Once in every stage, your last breath catches again.', need: ['bosses', 4], c: ['#b0f0ff', '#2aa0d8', '#0c4080'] },
  { id: 'cushion', name: 'Moss Pillow', text: 'Falling off the world costs no heart.', price: 900, c: ['#ffc0e0', '#d04a90', '#6a1450'] },
  { id: 'tail', name: 'Second Tail', text: 'Dash twice before you land.', need: ['relics', 72], c: ['#c0b0ff', '#5a3ab8', '#22106a'] },
];
Object.assign(UII, { chm_bead: ['M12 7.4a6.6 6.6 0 1 0 0 13.2 6.6 6.6 0 0 0 0-13.2z', 'M12 7V4.6', 'M4 5.4c5-1.6 11-1.6 16 0'] });      // for buttons that lead here
const CHMSLOT = [0, 24, 96];                       // relics that open each slot
const charmSlots = () => { const r = Save.relicCount(); return CHMSLOT.filter(n => r >= n).length; };
const chmOf = id => CHARMS.find(c => c.id === id);
const chmHave = k => k === 'relics' ? Save.relicCount() : STAGE_IDS.filter(id => (Save.d.stages[id] || {}).c && (k === 'clears' || nOf(id) === 8 || nOf(id) === 4)).length;
const chmMet = c => !c.need || chmHave(c.need[0]) >= c.need[1];
const chmOwn = c => Save.d.charms.includes(c.id);
const charmGifts = () => CHARMS.filter(c => c.need && !chmOwn(c) && chmMet(c));
const chmState = c => chmOwn(c) ? 'own' : !c.need ? (Save.d.coins >= c.price ? 'buy' : 'poor') : chmMet(c) ? 'gift' : 'lock';
const chmNeed = c => { const n = c.need[1] - chmHave(c.need[0]), s = n > 1 ? 's' : ''; return c.need[0] === 'relics' ? `Find ${n} more Star Relic${s} to earn it` : c.need[0] === 'bosses' ? `Beat ${n} more guardian${s} to earn it` : `Clear ${n} more stage${s} to earn it`; };

// ---------------------------------------------------------------- sprites (HUD units, bead radius 27 in a 72 box)
function chmBead(id, v) {                          // v: on | off (can be bought) | lock
  const c = chmOf(id); return hudS('chm' + id + v, 72, 76, g => {
    g.translate(36, 40); const on = v === 'on', [a, b, d] = on ? c.c : v === 'off' ? [mix(c.c[0], '#8f82a8', .62), mix(c.c[1], '#4a3c66', .66), mix(c.c[2], '#1d1030', .6)] : ['#6a5c84', '#3c3054', '#1c1230'];
    g.lineWidth = 6; g.strokeStyle = HUDINK; g.beginPath(); g.ellipse(0, -29, 5.4, 6, 0, 0, TAU); g.stroke(); g.lineWidth = 3; g.strokeStyle = on ? '#ffd35c' : '#9a8cb4'; g.stroke();                            // brass eyelet
    uiDisc(g, 'rgba(10,3,22,.4)', 0, 4, 28); uiDisc(g, HUDINK, 0, 0, 28.6); const r = g.createRadialGradient(-9, -12, 2, 0, 0, 27); r.addColorStop(0, a); r.addColorStop(.5, b); r.addColorStop(1, d); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.clip(); const q = g.createRadialGradient(6, 20, 1, 4, 16, 20); q.addColorStop(0, rgba(a, on ? .75 : .3)); q.addColorStop(1, rgba(a, 0)); g.fillStyle = q; g.fillRect(-27, -27, 54, 54); g.restore();                                       // light pools at the far side of the glass
    g.save(); g.globalAlpha = on ? 1 : v === 'off' ? .62 : .16; g.translate(-18.4, -17.2); g.scale(1.15, 1.15); CHMA[id](g); g.restore(); if (v === 'lock') uiIconG(g, 'lock', 0, -1, 25, '#cbbbe0');
    g.lineCap = 'round'; g.lineWidth = 3.4; g.strokeStyle = `rgba(255,255,255,${on ? .8 : .35})`; g.beginPath(); g.arc(0, 0, 21.6, 3.75, 4.5); g.stroke(); g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(-4.2, -21, 1.8, 0, TAU); g.fill(); g.lineWidth = 1.6; g.strokeStyle = `rgba(255,255,255,${on ? .34 : .14})`; g.beginPath(); g.arc(0, 0, 24.6, .5, 1.9); g.stroke();
  });
}
const chmTag = (ic, s, st) => { const w = 30 + hudWid(s, 13); return hudS('cht' + ic + s + st + hudFontOk, w, 22, g => { g.beginPath(); g.roundRect(1, 1, w - 2, 20, 10); g.fillStyle = HUDINK; g.fill(); g.lineWidth = 1.4; g.strokeStyle = st === 'gold' ? '#ffbe6a' : 'rgba(180,150,210,.55)'; g.stroke(); g.save(); g.translate(4, 3); g.scale(.5, .5); HUDA[ic](g); g.restore(); g.font = `900 13px ${HUDFONT}`; g.textBaseline = 'middle'; g.fillStyle = st === 'gold' ? '#ffd873' : '#b9a6d4'; g.fillText(s, 22, 12); }); };

// ============================================================================
uiS.charms = {
  music: 'map', b: {}, sl: [null, null, null], at: 0, sel: '', n: 1, party: 0, burst: [], pop: [9, 9, 9], no: [9, 9, 9], geo: null, st: {}, have: {},
  html() {
    const bt = (a, l) => `<button class="f chh" data-a="${a}" aria-label="${uiEsc(l)}"></button>`;
    return `<div class="scr chm"><div class="top">${uiBtn('back', 'back', '', 'round ghost', 'aria-label="Back"')}<div class="h h1">Charms</div><div class="sp"></div>${uiWallet()}</div>${CHMSLOT.map((n, i) => bt('slot:' + i, 'Slot ' + (i + 1))).join('')}${CHARMS.map(c => bt('bead:' + c.id, c.name)).join('')}<div class="panel chmd in" id="chmD" role="status"></div></div>`;
  },
  enter(d, root) {
    const S = this; S.root = root; S.back0 = d.again ? S.back0 : d.from || ''; S.load(); S.party = 0; S.burst.length = 0; if (!d.again) for (const c of CHARMS) S.b[c.id] = { a: 0, w: (hash2(CHARMS.indexOf(c), 4) - .5) * 5, f: 1, x: 0, y: 0, fx: 0, fy: 0, s: 1, hop: 0 };
    const g = charmGifts()[0]; if (!d.again) S.sel = (g || chmOf(Save.d.worn[0]) || CHARMS.find(chmOwn) || CHARMS.find(c => chmState(c) === 'buy') || CHARMS[0]).id; S.size(); S.info(); const e = S.hit(S.sel); if (e) e.classList.add('def');
  },
  leave() { this.root = null; },
  back() { const m = typeof uiM !== 'undefined' && uiM.fox && STAGE_IDS[uiM.sel]; if (this.back0 && uiS[this.back0]) UI.go(this.back0); else UI.go(uiFresh() ? 'title' : 'map', m ? { to: m } : {}); },
  font() { this.info(); },
  load() { const n = this.n = charmSlots(), w = Save.d.worn.filter(id => chmOf(id)); if (w.length > n) { Save.d.worn = w.slice(0, n); Save.write(); } const now = this.sl.filter(Boolean).join(), k = w.slice(0, n); if (now !== k.join()) this.sl = [0, 1, 2].map(i => k[i] || null); this.aim(); },
  aim() { const S = this; if (S.sl[S.at] || S.at >= S.n) { const e = S.sl.findIndex((q, i) => i < S.n && !q); if (e >= 0) S.at = e; else if (S.at >= S.n) S.at = 0; } },
  hit(id) { return this.root && this.root.querySelector(`[data-a="bead:${id}"]`); },
  // --- everything is laid out in units (1 = 448 px tall phone); buttons follow the picture
  size() {
    if (!this.root) return; const k = INPV.k, W = V.cw / k, H = V.ch / k, l = V.sa.l / k, r = V.sa.r / k, t = V.sa.t / k, gw = Math.min(W - l - r - 60, 1010), x0 = l + (W - l - r - gw) / 2, n = CHARMS.length / 2, room = H - t - V.sa.b / k - 90 - 96, pitch = clamp(room / 2, 112, 168), y0 = t + 90 + (room - pitch * 2) / 2 + 32;
    const G = this.geo = { k, W, H, x0, gw, rows: [y0, y0 + pitch], n, sag: 13, cx: l + (W - l - r) / 2, sy: t + 47, at: i => { const q = (i % n + .5) / n; return [x0 + gw * q, y0 + pitch * Math.floor(i / n) + 4 * 13 * q * (1 - q)]; }, slot: i => [l + (W - l - r) / 2 + (i - 1) * 96, t + 47 + (i === 1 ? 6 : 0)] };
    const put = (e, x, y, w, h) => { const s = e.style; s.left = (x - w / 2) * k + 'px'; s.top = (y - h / 2) * k + 'px'; s.width = w * k + 'px'; s.height = h * k + 'px'; }; CHARMS.forEach((c, i) => { const [x, y] = G.at(i), w = Math.min(92, gw / n - 8); put(this.hit(c.id), x, y + 10, w, 100); }); for (let i = 0; i < 3; i++) { const [x, y] = G.slot(i); put(this.root.querySelector(`[data-a="slot:${i}"]`), x, y, 76, 76); }
    for (const c of CHARMS) { const b = this.b[c.id]; if (b) { const p = this.home(c.id); b.x = p[0]; b.y = p[1]; } }
  },
  home(id) { const s = this.sl.indexOf(id); return s >= 0 ? this.geo.slot(s) : this.geo.at(CHARMS.findIndex(c => c.id === id)); },
  // --- the card at the bottom
  info() {
    for (const q of CHARMS) { this.st[q.id] = chmState(q); if (q.need) this.have[q.id] = Math.min(chmHave(q.need[0]), q.need[1]); }
    const c = chmOf(this.sel), e = document.getElementById('chmD'); if (!c || !e) return; const st = this.st[c.id], on = this.sl.includes(c.id), had = UIZ.foc && e.contains(UIZ.foc), full = !on && this.n > 1 && this.sl.slice(0, this.n).every(Boolean), out = full && chmOf(this.sl[this.at]);
    const sub = st === 'lock' ? `<span class="dim">${chmNeed(c)}</span>` : st === 'poor' ? `<span class="dim">${c.price - Save.d.coins} more coins to go</span>` : st === 'gift' ? '<span class="gold">You earned this one!</span>' : st === 'buy' ? '<span class="dim">Yours to keep. Swap charms as often as you like.</span>' : on ? '<span class="gold">On your collar. It works from the next stage you enter.</span>' : out ? `<span class="dim">Takes the place of ${uiEsc(out.name)}</span>` : '<span class="dim">Tap the bead to wear it</span>';
    const btn = st === 'own' ? uiBtn('chm', on ? 'x' : 'check', on ? 'Take off' : 'Wear', on ? 'ghost' : 'pri') : st === 'gift' ? uiBtn('chm', 'check', 'Take it', 'pri') : `<button class="btn f ${st === 'buy' ? 'pri' : ''}" data-a="chm" ${st === 'buy' ? '' : 'disabled'}>${st === 'lock' ? uiIcon('lock') : uiImg('coin')}<span>${st === 'lock' ? `${this.have[c.id]}/${c.need[1]}` : 'Buy for ' + c.price}</span></button>`;
    e.innerHTML = `<div class="tx"><b class="h">${uiEsc(c.name)}</b><span>${uiEsc(c.text)}</span>${sub}</div>${btn}`; if (had) UI.focus(e.querySelector('.f:not([disabled])') || this.hit(c.id), 1);
    for (const q of CHARMS) { const h = this.hit(q.id), s = this.st[q.id]; if (h) { h.setAttribute('aria-label', `${q.name}. ${q.text} ${s === 'own' ? this.sl.includes(q.id) ? 'Worn' : 'Owned' : s === 'gift' ? 'Earned, take it' : s === 'lock' ? chmNeed(q) : q.price + ' coins'}`); h.setAttribute('aria-pressed', this.sl.includes(q.id)); } }
    for (let i = 0; i < 3; i++) { const h = this.root && this.root.querySelector(`[data-a="slot:${i}"]`); if (h) h.setAttribute('aria-label', i >= this.n ? `Slot ${i + 1} opens at ${CHMSLOT[i]} Star Relics` : this.sl[i] ? `Slot ${i + 1}: ${chmOf(this.sl[i]).name}. Take off` : `Slot ${i + 1}: empty`); }
    const w = document.getElementById('uiCoins'); if (w) w.textContent = Save.d.coins;
  },
  pick(id) { if (this.sel === id) return; this.sel = id; const b = this.b[id]; if (b) b.w += 3; this.info(); },
  act(n, a, el, ev) {
    const S = this; if (n === 'slot') { const i = +a[0]; if (i >= S.n) { S.no[i] = 0; uiSfx('ui_no'); Input.buzz(12); const m = CHMSLOT[i] - Save.relicCount(); UI.toast(`${m} more Star Relic${m > 1 ? 's' : ''} open this slot`); return; } S.at = i; if (S.sl[i]) { S.sel = S.sl[i]; S.off(i); } else { uiSfx('ui_move'); S.pop[i] = .3; } S.info(); return; }
    const id = n === 'bead' ? a[0] : n === 'chm' ? S.sel : ''; const c = chmOf(id); if (!c) return; if (ev && ev.isTrusted) { const q = S.tp, t = ev.timeStamp; if (q && q.id === id && t - q.t < 340) return; S.tp = { id, t }; } if (Save.sync()) S.load(); const was = S.sel === id; S.sel = id; const st = chmState(c), hand = n === 'bead' && ev && ev.isTrusted;      // a finger or mouse only looks at a bead it cannot wear yet; buying takes the button (or OK on a key or pad)
    if (st === 'own') { const i = S.sl.indexOf(id); if (i >= 0) { S.at = i; S.off(i); } else S.wear(id); }
    else if (st === 'gift' || st === 'buy' && !hand) { if (st === 'buy') Save.d.coins -= c.price; Save.d.charms.push(id); Save.write(); uiSfx(st === 'buy' ? 'buy' : 'unlock'); Input.buzz([12, 40, 20, 40, 30]); const p = S.home(id); S.sparks(p[0], p[1], 20, c.c[0]); S.b[id].hop = 1; if (S.sl.slice(0, S.n).includes(null)) S.wear(id, 1); S.feat(); }
    else if (st === 'buy') { uiSfx('ui_move'); if (!was) S.b[id].w += 4; } else { uiSfx('ui_no'); Input.buzz(12); S.b[id].w += was ? 7 : 4; }
    S.info();
  },
  store() { Save.d.worn = this.sl.filter(Boolean); Save.write(); },
  fly(id) { const b = this.b[id]; b.fx = b.x; b.fy = b.y; b.f = 0; },
  wake(id, k) { const n = this.geo.n, i = CHARMS.findIndex(c => c.id === id); CHARMS.forEach((c, j) => { const d = Math.abs(i - j); if (d && Math.floor(i / n) === Math.floor(j / n)) this.b[c.id].w += Math.sign(j - i) * k * Math.exp(-(d - 1) * .55); }); },      // the string twangs, the neighbours swing
  wear(id, quiet) { const S = this; S.aim(); const i = S.at, old = S.sl[i]; if (old) { S.fly(old); S.b[old].late = 1; } S.fly(id); S.sl[i] = id; S.wake(id, 7); S.land = i; if (!quiet) { uiSfx('charmOn'); Input.buzz(14); } S.party = 1.2; S.at = old ? (i + 1) % S.n : i; S.aim(); S.store(); S.feat(); },
  off(i) { const S = this, id = S.sl[i]; S.fly(id); S.sl[i] = null; S.b[id].late = 1; S.at = i; uiSfx('charmOff'); Input.buzz(8); S.store(); },
  feat() { try { if (typeof Feats !== 'undefined' && Feats.check) Feats.check(1); } catch (e) {} },
  sparks(x, y, n, c) { for (let i = 0; i < n && this.burst.length < 80; i++) { const a = i / n * TAU + Math.random() * .5, v = 50 + Math.random() * 90; this.burst.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, c: i % 3 ? c : '#fff6c4' }); } },
  // --- the picture
  frame(g, dt, T) {
    const S = this, G = S.geo; dt = Math.min(dt, .05); const th = landOf(Save.d.last || '1-1') || 'vale'; try { Sky.menu(g, th, T, T * 26); } catch (e) {} uiCss(g); uiShade(g, .6, 't'); uiShade(g, .8); g.globalAlpha = .34; g.fillStyle = '#12061f'; g.fillRect(0, 0, V.cw, V.ch); g.globalAlpha = 1; if (!G || !S.root) return;
    const f = UIZ.foc; if (f !== S.ff) { S.ff = f; const m = f && f.dataset.a && f.dataset.a.split(':'); if (m && m[0] === 'bead') S.pick(m[1]); }
    if (Math.abs(G.k - INPV.k) > 1e-3 || Math.abs(G.W * G.k - V.cw) > 1) S.size(); S.party = Math.max(0, S.party - dt); g.scale(G.k, G.k);
    // garlands: a cord per row between two brass nails, with little lights
    const {x0, gw, n} = S.geo; for (let r = 0; r < 2; r++) {
      const y0 = G.rows[r] - 33, pt = q => [x0 - 12 + (gw + 24) * q, y0 + 4 * G.sag * q * (1 - q) + Math.sin(q * 9 + T * 1.3 + r) * .9]; for (const [w, c, o] of [[5.4, HUDINK, 1.2], [3, '#8a5a34', 0], [1.2, '#d9a05a', -.6]]) { g.beginPath(); for (let i = 0; i <= 28; i++) { const p = pt(i / 28); g.lineTo(p[0], p[1] + o); } g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = c; g.stroke(); }
      for (const q of [0, 1]) { const p = pt(q); uiDisc(g, HUDINK, p[0], p[1], 7); uiDisc(g, '#d99a3e', p[0], p[1] - .6, 5); uiDisc(g, '#fff0a6', p[0] - 1.4, p[1] - 2, 1.6); }
      for (let i = 1; i < n; i++) { const p = pt((12 + gw * i / n) / (gw + 24)), a = .55 + .35 * Math.sin(T * (2 + i % 3) + i * 2 + r * 3), c = ['#ffc060', '#ff8ab0', '#8fe8ff'][(i + r) % 3]; glow(g, p[0], p[1] + 7, 15, c, a); uiDisc(g, HUDINK, p[0], p[1] + 6.5, 3.7); uiDisc(g, mix(c, '#ffffff', .4), p[0], p[1] + 6.5, 2.4); }
    }
    // the collar
    const col = [-1.9, -1, 0, 1, 1.9].map(i => [G.cx + i * 96, G.sy - 48 + (1 - i * i / 3.61) * 17]); for (const [w, c, o] of [[15, HUDINK, 1], [10, '#0b8791', 0], [6, '#19c3b4', -1.4]]) { g.beginPath(); g.moveTo(col[0][0], col[0][1] + o); for (let i = 1; i < 4; i++) g.quadraticCurveTo(col[i][0], col[i][1] + o, i < 3 ? (col[i][0] + col[i + 1][0]) / 2 : col[4][0], (i < 3 ? (col[i][1] + col[i + 1][1]) / 2 : col[4][1]) + o); g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = c; g.stroke(); }
    for (let i = 0; i < 3; i++) {
      const [x, y] = G.slot(i), open = i < S.n; S.pop[i] += dt; S.no[i] += dt; const nx = S.no[i] < .35 ? Math.sin(S.no[i] * 60) * 5 * (1 - S.no[i] / .35) : 0, p = S.pop[i] < .45 ? 1 + .16 * Math.sin(S.pop[i] / .45 * Math.PI) : 1;
      const K = hudS('chsl' + open, 84, 84, q => { q.translate(42, 42); uiDisc(q, HUDINK, 0, 1.4, 35); uiDisc(q, open ? '#b8761e' : '#4a3c62', 0, 1, 33); uiDisc(q, open ? '#ffd35c' : '#6a5a86', 0, -.6, 32.4); uiDisc(q, HUDINK, 0, 0, 28.4); q.fillStyle = hudLin(q, 0, -28, 0, 28, '#0f0620', open ? '#3a1f5e' : '#241636'); q.beginPath(); q.arc(0, .6, 27, 0, TAU); q.fill(); q.lineCap = 'round'; q.lineWidth = 2; q.strokeStyle = open ? '#fff3b8' : 'rgba(255,255,255,.25)'; q.beginPath(); q.arc(0, 0, 30.6, 3.6, 4.9); q.stroke(); });
      if (S.pop[i] < .5) glow(g, x, y, 74, '#ffd070', 1 - S.pop[i] * 2); g.drawImage(K.cv, x + nx - 42 * p, y - 42 * p, 84 * p, 84 * p);
      if (!open) { const R = Save.relicCount(), t = chmTag('relic', R + '/' + CHMSLOT[i], 'dim'); uiIconG(g, 'lock', x + nx, y - 8, 20, '#9a86b8'); g.drawImage(t.cv, x + nx - t.w / 2, y + 6, t.w, t.h); }
      else if (S.n > 1 && i === S.at && !(S.sl[i] && !S.sl.slice(0, S.n).every(Boolean))) { g.save(); g.translate(x, y); g.rotate(T * .7); g.setLineDash([8, 7]); g.lineWidth = 3; g.strokeStyle = '#7df0ff'; g.globalAlpha = .6 + .3 * Math.sin(T * 4); g.beginPath(); g.arc(0, 0, 36.6, 0, TAU); g.stroke(); g.restore(); }
      if (open && !S.sl[i]) uiIconG(g, 'chm_bead', x, y, 22, 'rgba(195,174,222,.4)');
    }
    // beads: those on the string first, then the collar, the ones in flight on top
    const ord = S.ord || (S.ord = CHARMS.map((c, i) => i)); for (let pass = 0; pass < 2; pass++) for (const i of ord) {
      const c = CHARMS[i], b = S.b[c.id], sl = S.sl.indexOf(c.id), up = sl >= 0 || b.f < 1; if (up !== !!pass) continue; const st = S.st[c.id], h = sl >= 0 ? G.slot(sl) : G.at(i), here = S.sel === c.id;
      if (!pass || sl >= 0) { const [x, y] = G.at(i); if (sl >= 0) { g.setLineDash([4, 5]); g.lineWidth = 2; g.strokeStyle = 'rgba(255,220,150,.5)'; g.beginPath(); g.arc(x, y, 25, 0, TAU); g.stroke(); g.setLineDash([]); g.lineWidth = 2.4; g.strokeStyle = '#d9a05a'; g.beginPath(); g.ellipse(x, y - 29, 3.8, 4.6, 0, 0, TAU); g.stroke(); uiIconG(g, 'check', x, y, 20, 'rgba(255,220,150,.7)'); } }
      const [lx, ly] = G.at(i); hudText(g, c.name, lx, ly + 53, 12.5, here ? 'gold' : st === 'own' || st === 'gift' ? 'w' : 'dim', .5);
      b.w += (-b.a * 70 - b.w * 2.6 + Math.sin(T * 1.1 + i * .9) * .5) * dt; b.a = clamp(b.a + b.w * dt, -.7, .7); b.hop = Math.max(0, b.hop - dt * 2.4);
      if (b.f < 1) { b.f = Math.min(1, b.f + dt / .36); const q = uiEase(b.f); b.x = lerp(b.fx, h[0], q); b.y = lerp(b.fy, h[1], q) - Math.sin(q * Math.PI) * (sl >= 0 ? 26 : -8); b.s = 1 + Math.sin(q * Math.PI) * .22; if (b.f >= 1) { b.s = 1; if (sl >= 0) { S.pop[sl] = 0; uiSfx('equip'); S.sparks(h[0], h[1], 12, c.c[0]); } else { b.w += 4; S.wake(c.id, 3); } } } else { b.x = h[0]; b.y = h[1]; b.s = 1; }
      const B = chmBead(c.id, st === 'own' || st === 'gift' ? 'on' : st === 'lock' ? 'lock' : 'off'), z = b.s * (sl >= 0 && b.f >= 1 ? .94 : 1.1) * (1 + Math.sin(b.hop * Math.PI) * .25), an = sl >= 0 && b.f >= 1 ? b.a * .3 : b.a * .6;
      if (st === 'gift') glow(g, b.x, b.y, 58 + Math.sin(T * 5) * 7, '#ffd070', .85); else if (st === 'own' && b.f >= 1) glow(g, b.x, b.y, 44, c.c[1], sl >= 0 ? .75 : .45);
      if (here && b.f >= 1) { g.save(); g.translate(b.x, b.y); g.rotate(T * .8); g.setLineDash([10, 7.2]); g.lineWidth = 5; g.strokeStyle = HUDINK; g.beginPath(); g.arc(0, 0, sl < 0 ? 35.4 : 33, 0, TAU); g.stroke(); g.lineWidth = 2.8; g.strokeStyle = '#fff3b0'; g.stroke(); g.restore(); }
      g.save(); g.translate(b.x, b.y - 33); g.rotate(-an); g.drawImage(B.cv, -36 * z, 33 - 40 * z, 72 * z, 76 * z); g.restore();
      if (st !== 'own' && b.f >= 1) { const t = st === 'gift' ? chmTag('relic', 'Yours!', 'gold') : st === 'lock' ? chmTag(c.need[0] === 'relics' ? 'relic' : c.need[0] === 'bosses' ? 'boss' : 'flame', S.have[c.id] + '/' + c.need[1], 'dim') : chmTag('coin', String(c.price), st === 'buy' ? 'gold' : 'dim'); g.drawImage(t.cv, b.x - t.w / 2, b.y + 21, t.w, t.h); }
    }
    for (let i = S.burst.length; i--;) { const b = S.burst[i], q = (b.t += dt) / .7; if (q >= 1) { S.burst.splice(i, 1); continue; } const e = 1 - (1 - q) * (1 - q); glow(g, b.x + b.vx * e, b.y + b.vy * e + q * q * 34, 9 * (1 - q) + 2, b.c, 1 - q); }
    // Cinder watches from beside the card
    const fx = G.x0 + 34, fy = G.H - V.sa.b / G.k - 14; glow(g, fx, fy - 26, 70, '#ff9a4a', .6); uiFox(g, fx, fy, 3.3, T, S.party > 0 ? 'win' : 'idle'); uiCss(g); uiEmbers(g, T, 16);
  },
};
