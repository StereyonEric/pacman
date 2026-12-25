// ============================================================================
// ui/x_keys.js : the key table (every action on any key), tutorial signs that show
// the control of the device in hand, and a few extra line icons.
// ============================================================================
for (const [k, p] of Object.entries({
  hook: ['M8.4 3.4h7.2', 'M12 3.6 7.2 12.6', '!M6 12.4a3 3 0 1 0 .1 6 3 3 0 0 0-.1-6z', 'M12 20c4-.2 6.8-2.4 8-6', 'M22 17.2 20.2 13l-4.2 1.8'],
  fire: ['M12 16.4V5.6', 'M6.6 10.6 12 5l5.4 5.6', 'M6.4 20.2h11.2', 'M4 15.4l1.6-1.6', 'M20 15.4l-1.6-1.6'],
  volt: ['!M13.6 3 5.8 13.2h5L9.4 21l8.8-10.6h-5.4z'], terra: ['M7.4 5.4 14.8 4l5 5.6-1 7.4-6.4 3.4-7.6-3L4 10.4z', 'M8.6 9.4l5 2.2 4.6-1.8', 'M13.6 11.6l-1.2 5'], tide: ['M11.4 5.4a7.2 7.2 0 1 0 0 14.4 7.2 7.2 0 0 0 0-14.4z', 'M7.8 11.6a4 4 0 0 1 2.8-2.8', 'M19.4 4.4v.1'],
  echo: ['M13 4.8a7.2 7.2 0 1 1-5.4 12', 'M14 12H4.4', 'M7.8 8.4 4.2 12l3.6 3.6'], keyb: ['M3.4 6.6h17.2v10.8H3.4z', 'M7 10.2v.1', 'M10.4 10.2v.1', 'M13.8 10.2v.1', 'M17.2 10.2v.1', 'M8.6 13.8h6.8'],
})) if (!UII[k]) UII[k] = p;

// ---------------------------------------------------------------- the key table: pick a cap, press a key
const KEYSN = { L: ['Left'], R: ['Right'], U: ['Up', 'doors, climbing'], D: ['Down', 'duck, sled, pound'], J: ['Jump', 'hold to go higher'], A: ['Dash', 'hold to sprint'], F: ['Power'], pause: ['Pause'], again: ['Last lantern', 'hold to go back to it'], full: ['Full screen'], mute: ['Sound on or off'] };
const keysCap = c => { const ar = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[c]; return ar ? uiIcon(ar) : uiEsc(Input.keyName(c)); };
uiO.keys = {
  a: '', i: 0,
  html() {
    const pd = (b, t) => `<span><b>${b}</b>${t}</span>`, q = a => uiEsc(inpPad(a).replace(/^the | button$/g, ''));
    return `<div class="ovl keyt fadein"><div class="panel in"><div class="row"><div class="h" style="font-size:1.45em;color:#fff">Keys</div><div class="kmsg sp" id="uiKm" role="status"></div>${uiBtn('kreset', 'replay', 'Defaults', 'ghost')}${uiBtn('back', 'check', 'Done', 'pri def')}</div><div class="kgrid scroll" id="uiKg"></div>
      <div class="kpad"><b class="h" style="all:unset;font:900 1.05em var(--disp);color:var(--txt)">Gamepad</b>${pd('Stick', 'or D-pad moves')}${pd(q('J'), 'jumps')}${pd(q('A'), 'dashes')}${pd(q('F'), 'uses your power')}${pd('Start', 'pauses')}</div></div></div>`;
  },
  enter() { this.stop(); this.grid(); this.hint(); }, leave() { this.stop(); INPV.cap = null; },
  hint() { this.say(Input.kind === 'touch' ? 'For any keyboard you connect. Pick a key to change it' : 'Pick a key to change it'); },
  say(m, k = '') { const e = document.getElementById('uiKm'); if (e) { e.textContent = m; e.className = 'kmsg sp ' + k; } },
  grid(a, i) {
    const m = Input.binds(), g = document.getElementById('uiKg'); if (!g) return; g.innerHTML = INPACT.map(k => `<div class="krow"><b>${KEYSN[k][0]}${KEYSN[k][1] ? `<small>${KEYSN[k][1]}</small>` : ''}</b>${k === 'pause' ? '<span class="kc fix"><i>Esc</i></span>' : ''}${[0, 1, 2].slice(k === 'pause' ? 1 : 0).map((_, j) => { const c = m[k][j]; return `<button class="kc f ${c ? '' : 'no'} ${k === a && j === i ? 'new' : ''}" data-a="bind:${k}:${j}" aria-label="${KEYSN[k][0]}: ${c ? uiEsc(Input.keyName(c)) : 'add a key'}"><i>${c ? keysCap(c) : '+'}</i></button>`; }).join('')}</div>`).join('');
  },
  slot(a, i) { return document.querySelector(`#uiKg [data-a="bind:${a}:${i}"]`); },
  ask(a, i) { this.stop(); const e = this.slot(a, i); if (!e) return; this.a = a; this.i = i; INPV.cap = (c, ev) => this.got(c, ev); e.classList.add('ask'); e.firstElementChild.textContent = '…'; const n = Input.binds()[a].length; this.say(`Press the new key for ${KEYSN[a][0]}. Esc keeps the old one${n > 1 && i < n ? ', Backspace takes it away' : ''}`); uiSfx('ui_ok'); },
  stop() { if (!INPV.cap) return; INPV.cap = null; this.grid(); const e = this.slot(this.a, this.i); if (e) UI.focus(e, 1); },
  // a key was pressed while a cap was waiting for one. Nobody ever ends up without a key: two actions trade places, or the change is refused
  got(c, ev) {
    Input.use('key'); const { a, i } = this, m = {}, N = k => KEYSN[k][0], K = Input.keyName(c); for (const k of INPACT) m[k] = Input.binds()[k].slice(); const old = m[a][i];
    if (c === 'Escape' || c === old) { this.stop(); this.hint(); uiSfx('ui_back'); return; }
    if (c === 'Backspace') { if (!old) { this.stop(); this.hint(); return; } if (m[a].length < 2) { this.say(`${N(a)} needs at least one key`, 'warn'); uiSfx('ui_no'); return; } m[a].splice(i, 1); this.set(m, a, 0, `${Input.keyName(old)} no longer does ${N(a)}`); return; }
    if (!INPOK.test(c)) { this.say('That key belongs to the browser. Try another one', 'warn'); uiSfx('ui_no'); return; }
    Input.learn(c, ev && !ev.shiftKey ? ev.key : ''); const b = INPV.kmap[c]; let t = `${K} now does ${N(a)}`;
    if (b === a) { const j = m[a].indexOf(c); if (old) m[a][j] = old; else m[a].splice(j, 1); if (old) m[a][i] = c; else m[a].push(c); t = `${K} already did ${N(a)}`; }
    else {
      if (b) { const j = m[b].indexOf(c); if (old) { m[b][j] = old; t = `${K} was ${N(b)}. They traded places: ${N(b)} is now ${Input.keyName(old)}`; } else if (m[b].length > 1) { m[b].splice(j, 1); t = `${K} was ${N(b)}, which keeps ${m[b].map(q => Input.keyName(q)).join(' and ')}`; } else { this.say(`${K} is the only key for ${N(b)}. Give ${N(b)} another key first`, 'warn'); uiSfx('ui_no'); return; } }
      if (old) m[a][i] = c; else m[a].push(c);
    }
    this.set(m, a, Math.min(i, m[a].indexOf(c)), t);
  },
  set(m, a, i, t) { INPV.cap = null; Save.d.opts.keys = inpFix(m); INPV.kref = 0; Input.binds(); Save.write(); this.grid(a, i); const e = this.slot(a, i); if (e) UI.focus(e, 1); this.say(t, 'ok'); uiSfx('equip'); },
  nav(k) { if (!INPV.cap) return 0; if (k === 'back') { this.stop(); this.hint(); uiSfx('ui_back'); } return 1; },      // a gamepad while a cap is waiting
  act(n, a) {
    if (n === 'bind') { const w = INPV.cap && this.a === a[0] && this.i === +a[1]; this.stop(); if (w) this.hint(); else this.ask(a[0], +a[1]); return 1; }
    if (n === 'kreset') { this.stop(); Save.d.opts.keys = null; INPV.kref = 0; Input.binds(); Save.write(); this.grid(); this.say('Every key is back where it was', 'ok'); uiSfx('ui_move'); return 1; }
  },
};
// it opens over whatever is there (a paused stage, too), also when asked for as a screen
uiS.keys = { html: () => '', frame() {} };
{ const go = UI.go; UI.go = function (n, d) { if (n === 'keys') { this.open('keys', d); return; } return go.call(this, n, d); }; }
// "Controls" in the pause menu means the touch buttons on a phone and the keys on a laptop
{ const open = UI.open; UI.open = function (n, d) { const q = UIZ.stack[UIZ.stack.length - 1]; return open.call(this, n === 'layout' && Input.kind !== 'touch' && q && q.name === 'pause' ? 'keys' : n, d); }; }
// the map's footer names the caps of this keyboard (Q E are A E in France), or the pair that always works when those two have another job
if (uiS.map) { const h = uiS.map.html; uiS.map.html = function (d) { Input.binds(); const m = INPV.kmap, n = m.KeyQ || m.KeyE ? 'PgUp PgDn' : Input.keyName('KeyQ') + ' ' + Input.keyName('KeyE'); return h.call(this, d).replaceAll('<b>Q E</b>', `<b>${uiEsc(n)}</b>`); }; }
// Settings: a row that leads here, unless the settings page brings its own; it comes first when a keyboard is in use
if (uiO.settings && uiO.settings.body) {
  const body = uiO.settings.body; uiO.settings.body = function () {
    body.call(this); const b = document.getElementById('uiSetB'); if (uiSet.tab !== 'controls' || !b) return; if (Input.kind !== 'touch') { const e = b.querySelector('[data-a="tog:sprint"]'), t = e && e.closest('.opt').querySelector('.lb span'); if (t) t.textContent = 'For the touch buttons: one tap on Dash keeps Cinder sprinting'; } const q = b.querySelector('[data-a$=":keys"]'), o = q && q.closest('.opt'); if (o && Input.kind !== 'touch') b.prepend(o); if (q) return;
    b.insertAdjacentHTML(Input.kind === 'touch' ? 'beforeend' : 'afterbegin', `<div class="opt"><div class="lb"><b>Keyboard</b><span>Put any action on any key</span></div>${uiBtn('open:keys', 'keyb', 'Keys')}</div>`);
  };
}

// ---------------------------------------------------------------- tutorial signs: the words Jump, Dash, Power, Up, Down… are tinted like their buttons and followed by the control itself
const KEYSC = { J: '#ffc06a', A: '#8fe8ff', F: '#ffa8f2' }, KEYSF = "900 7.4px ui-rounded,'SF Pro Rounded',Nunito,Quicksand,Roboto,system-ui,sans-serif", KEYSF0 = KEYSF.replace('900', '700');
// text → words; a word is a list of parts: [text, action or ''] or [null, action] = its picture
function keysWords(s) {
  const seen = {}, on = (w, a, i) => { const pre = s.slice(0, i), post = s.slice(i + w.length), verb = /(press|push|hold|holding|tap|use)\s+$/i.test(pre); if (/[a-z]/.test(w[0])) return 'JAF'.includes(a) && verb; if (a === 'J' || a === 'A') return 1; if (a === 'F') return verb || /^ button/i.test(post); return verb || /(then|steer|keep|pull|with|and|or|\+)\s+$/i.test(pre) || /^ (lets go|drops)/.test(post) || !pre && /^ (in mid-air|on a|to )/.test(post); };
  const t = s.replace(/\{([LRUDJAF])\}|\b(jump|dash|power|up|down|left|right)\b/gi, (m, tok, w, i) => { if (tok) return '\u0001' + tok; const a = { j: 'J', d: /^da/i.test(w) ? 'A' : 'D', p: 'F', u: 'U', l: 'L', r: 'R' }[w[0].toLowerCase()]; if (!on(w, a, i) || seen[a]) return m; seen[a] = 1; return '\u0002' + a + w + '\u0003' + (Input.kind === 'touch' && KEYSC[a] ? '' : '\u0001' + a); });
  return t.split(' ').map(w => { const o = []; let k = '', cur = ''; const cut = () => { if (cur) o.push([cur, k]); cur = ''; }; for (let i = 0; i < w.length; i++) { const c = w[i]; if (c === '\u0001') { cut(); o.push([null, w[++i]]); } else if (c === '\u0002') { cut(); k = w[++i]; } else if (c === '\u0003') { cut(); k = ''; } else cur += c; } cut(); return o; });
}
let keysMg = null; const keysL = new Map(), KEYSH = 8.8;
function keysLines(s, key) {                       // tightest box with the fewest lines
  let L = keysL.get(key); if (L) return L; if (keysL.size > 60) keysL.clear(); if (!keysMg) keysMg = mkCanvas(4, 4).getContext('2d'); const wd = (q, b) => { keysMg.font = b ? KEYSF : KEYSF0; return keysMg.measureText(q).width; }, sp = wd(' ');
  const W = keysWords(s).map(o => { let x = 0; const ps = o.map(([q, a], i) => { const g = q === null && i ? 1.8 : 0, w = q === null ? hudCtl(null, a, KEYSH) : wd(q, KEYSC[a]); x += g; const r = [q, a, x]; x += w + (q === null && i < o.length - 1 ? .8 : 0); return r; }); return { ps, w: x }; });
  const wrap = mx => { const l = [[]]; let x = 0; for (const w of W) { if (x && x + sp + w.w > mx) { l.push([]); x = 0; } if (x) x += sp; l[l.length - 1].push([w, x]); x += w.w; l[l.length - 1].w = x; } return l; };
  let mx = s.length > 60 ? 164 : 136, l = wrap(mx); for (let m = mx - 4; m > 40; m -= 4) { const q = wrap(m); if (q.length > l.length || q.some(r => r.w > m)) break; l = q; } L = { l, w: Math.max(...l.map(q => q.w || 0)) }; keysL.set(key, L); return L;
}
// the words wait until doors, lamp posts and rails are painted, so that none of them stands in the text; foes and Cinder still pass in front
const keysQ = [], keysOut = g => { for (const [S, X, Y, k, o, bw, bh] of keysQ) { g.save(); g.globalAlpha = Math.min(1, o * 1.3); g.translate(X, Y); g.scale(k, k); put(g, S, -bw / 2 - 4, -bh - 9); g.restore(); } keysWas.push(...keysQ); keysQ.length = 0; }, keysWas = [];
if (DRAW.sign) {
  const front = Tiles.front; Tiles.front = (g, W, th) => { front(g, W, th); for (const q of keysWas) { const [, X, Y, , , bw, bh] = q; if (Tiles.crossed(W, X - bw / 2, Y - bh, X + bw / 2, Y) || [-.5, -.25, 0, .25, .5].some(k => Tiles.veil(W, X + bw * k, Y - 6) > .05 || Tiles.veil(W, X + bw * k, Y - bh + 4) > .05)) keysQ.push(q); } keysWas.length = 0; if (keysQ.length) { keysOut(g); keysWas.length = 0; } };       // neither a false wall beside a sign nor a border of odd gravity covers its words
  for (const t in DRAW) if (EN[t] && ORDER[EN[t].kind] > 3) { const f = DRAW[t]; DRAW[t] = (g, ...a) => { if (keysQ.length && g !== NOG && !(a[0] && (a[0].dead || a[0].ko))) keysOut(g); f(g, ...a); }; }
  const hero = Hero.draw; Hero.draw = function (g, ...a) { if (keysQ.length) keysOut(g); return hero.call(this, g, ...a); };
  const post = DRAW.sign, bare = { t: 'sign', id: 0, s: '', k: '' }, ez = { id: '' }; DRAW.sign = (g, e, W, x, y, t) => {
    g.save(); bare.id = e.id; bare.x = e.x; bare.y = e.y; post(g, bare, W, x, y, t); g.restore(); if (!e.s) return;
    const P = W.P || {}, cx = x + 8, on = P.st === 'play' && W.arena !== 1 && Math.abs(P.x + 5 - cx) < 68 && Math.abs(P.y + 8 - y) < 76 ? 1 : 0; ez.id = 'k' + e.id; const o = objEase(W, ez, on, 11); if (o < .03) return;
    const kd = Input.kind, txt = /\ban arrow\b/.test(e.s) ? kd === 'pad' ? 'Push the left stick to run' : e.s.replace(/\ban arrow\b/, '{L} {R}') : kd !== 'touch' && e.k || e.s, key = 'sk' + kd + INPV.kv + (kd === 'key' ? Input.keyFor('U') + Input.keyFor('J') + Input.keyFor('A') + Input.keyFor('F') : inpPS()) + hudFontOk + txt, L = keysLines(txt, key), lh = 11, bw = L.w + 16, bh = L.l.length * lh + 8;
    const S = spr(key, bw + 8, bh + 14, g => {
      g.translate(4, 4); objR(g, 0, 0, bw, bh, 6); objS(g, '#ffd27a', 2.6); objP(g, bw / 2 - 4.5, bh - 1, bw / 2, bh + 5.4, bw / 2 + 4.5, bh - 1); objS(g, '#ffd27a', 2.6); objF(g, '#1b1230'); objR(g, 0, 0, bw, bh, 6); objF(g, objG(g, 0, 0, 0, bh, '#2c2048', '#1b1230')); g.textBaseline = 'middle';
      L.l.forEach((ln, i) => { const y0 = 4 + lh * (i + .5), x0 = (bw - ln.w) / 2; for (const [w, wx] of ln) for (const [q, a, px] of w.ps) { if (q === null) { g.save(); g.translate(x0 + wx + px, y0 - KEYSH / 2 - .2); hudCtl(g, a, KEYSH); g.restore(); } else { g.font = KEYSC[a] ? KEYSF : KEYSF0; g.fillStyle = KEYSC[a] || '#fff6e0'; g.fillText(q, x0 + wx + px, y0 + .3); } } });
    });
    const vw = V.vw / V.zoom, X = clamp(cx, V.x + bw / 2 + 8, V.x + vw - bw / 2 - 8), Y = Math.max(y - 13 + Math.sin(t * 2) * .8, V.y + bh + 30), k = .7 + .3 * o; if (g !== NOG) { keysQ.push([S, X, Y, k, o, bw, bh]); V.sg = V.t; } objLight(X, Y - bh / 2, bw * .62, '#ffe0b0', .75 * o);
  };
}
