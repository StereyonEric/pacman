// ============================================================================
// ui/input.js : touch (D-pad or floating stick + three action buttons), a keyboard whose
// every action can be moved to other keys, gamepad and haptics. Input.take() is called once per 120 Hz simulation step and
// returns the IN.* bitmask. Presses and releases are latched, so a tap shorter than
// a frame, or a release + re-press inside one frame, always reaches the game.
// ============================================================================
// --- keyboard: what each action is played with. Three places per action; Save.d.opts.keys holds the player's own table (x_keys.js is its screen)
const INPACT = ['L', 'R', 'U', 'D', 'J', 'A', 'F', 'pause', 'again', 'full', 'mute'];
const INPDEF = { L: ['ArrowLeft', 'KeyA'], R: ['ArrowRight', 'KeyD'], U: ['ArrowUp', 'KeyW'], D: ['ArrowDown', 'KeyS'], J: ['Space', 'KeyZ', 'KeyK'], A: ['KeyX', 'KeyJ', 'Shift'], F: ['KeyC', 'KeyL', 'KeyF'], pause: ['KeyP'], again: ['KeyR'], full: ['KeyG'], mute: ['KeyM'] };
// keys that may be given away. Not Esc (always pause and back), not Tab, F1-F12, Ctrl, Alt or the system keys: those belong to the browser
const INPOK = /^(Key[A-Z]|Digit\d|Arrow(Left|Right|Up|Down)|Space|Shift|Enter|Numpad(\d|Add|Subtract|Multiply|Divide|Decimal|Enter|Comma|Equal)|Comma|Period|Slash|Semicolon|Quote|Bracket(Left|Right)|Backslash|Backquote|Minus|Equal|Intl(Backslash|Ro|Yen)|Insert|Delete|Home|End|Page(Up|Down))$/;
const INPSAY = { ArrowLeft: 'Left arrow', ArrowRight: 'Right arrow', ArrowUp: 'Up arrow', ArrowDown: 'Down arrow', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Backquote: '`', Minus: '-', Equal: '=', IntlBackslash: '<', IntlRo: '\\', IntlYen: '¥', Insert: 'Ins', Delete: 'Del', PageUp: 'PgUp', PageDown: 'PgDn', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .', NumpadEnter: 'Num Enter', NumpadComma: 'Num ,', NumpadEqual: 'Num =' };
// the physical key of an event. Both Shift keys are one key; keyboards that send no code (some remote and on-screen ones) are read by their letter
const inpCode = e => { const c = e.code || (/^[a-z]$/i.test(e.key) ? 'Key' + e.key.toUpperCase() : /^\d$/.test(e.key) ? 'Digit' + e.key : e.key === ' ' ? 'Space' : e.key || ''); return c === 'ShiftLeft' || c === 'ShiftRight' ? 'Shift' : c; };
// anything found in a save → a complete table without double or unknown keys, or null = the defaults
function inpFix(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null; const m = {}, used = new Set(), own = a => Object.prototype.hasOwnProperty.call(o, a), add = (a, L) => { m[a] = m[a] || []; for (const c of L) if (m[a].length < 3 && typeof c === 'string' && INPOK.test(c) && !used.has(c)) { used.add(c); m[a].push(c); } };
  for (const a of INPACT) if (own(a)) add(a, Array.isArray(o[a]) ? o[a].slice(0, 8) : []); for (const a of INPACT) if (!m[a] || !m[a].length) add(a, INPDEF[a]);
  if (INPACT.some(a => !m[a].length) || INPACT.every(a => m[a].join() === INPDEF[a].join())) return null; return INPACT.reduce((r, a) => (r[a] = m[a], r), {});
}
// menus: the first table always works, the second only where the player has not given the key another job
const INPNAV = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D', Enter: 'ok', NumpadEnter: 'ok', Escape: 'back', Backspace: 'back', Tab: 'tab', PageUp: 'pgl', PageDown: 'pgr' }, INPNAV2 = { KeyA: 'L', KeyD: 'R', KeyW: 'U', KeyS: 'D', Space: 'ok', KeyZ: 'ok', KeyX: 'back', KeyQ: 'pgl', KeyE: 'pgr' };
// where the browser does not tell what is printed on the caps (inside another page, Firefox, Safari), one letter in an odd place gives the French or the German keyboard away
const INPCAPS = [{ KeyA: 'Q', KeyQ: 'A', KeyW: 'Z', KeyZ: 'W', Semicolon: 'M', KeyM: ',' }, { KeyY: 'Z', KeyZ: 'Y' }];
// vibration per simulation event (ms, or on/off pattern)
const INPHAP = {
  jump: 8, wallJump: 10, dash: 12, stomp: 18, kick: 14, brick: 10, spring: 14, launch: 22, jet: 10, orb: 10, poundLand: 24, crush: 22, clank: 10, thud: 8, pipe: 10, bloom: [10, 30, 16],
  hurt: [30, 30, 40], die: [60, 40, 80], bubble: 20, power: [12, 30, 20], relic: [15, 40, 15, 40, 30], secret: [10, 30, 16], check: [12, 40, 18], goal: [20, 50, 20, 50, 60],
  kill: 14, shoot: 6, bonk: 6, powerEnd: 10, warp: [10, 30, 10, 30, 30], riseStart: [30, 40, 60], wallStart: [30, 40, 60], roar: 26, toll: 40,
  hook: 12, grind: 8, pop: 12, boost: 16, portal: 14, grav: [8, 24, 14], roll: 16, zap: 10, echoSet: 6, echo: 12, key: [12, 30, 16], unlock: [10, 24, 20], light: 14, barsOpen: [16, 30, 30], letter: [10, 24, 12],
  bossStart: [20, 60, 40], bossHit: 35, bossPhase: [25, 30, 45], bossDying: [30, 30, 30, 30, 60], bossDead: [20, 40, 20, 40, 90],
};
const INPV = { L: null, R: null, el: {}, ptr: new Map(), raw: new Map(), up: null, top: 60, bzT: 0, pow: '', hint: 0, vis: 0, playing: 0, edit: 0, mask: 0, padOn: 0, probe: 0, prev: 0, rep: 0, repK: '', cx: 0, cy: 0, btn: [], split: 0, u: 1, act: 0, lock: 0, km: INPDEF, kmap: null, kref: 0, kv: 0, lab: {}, lk: {}, cap: null, gid: '', gi: 0, pads: {}, gw: null, gk: 0, held: new Map(), ctl: 0, dpr: 0, cur: 0, cur0: 0, dash: '', dashT: 0, back: 0, fs: -1e4 };

// size of the in-game display and the menus: 1 on the phone, follows the window up to a laptop's, more slowly on large monitors
const inpScale = (w, h) => { const k = Math.min(h / 448, w / 900); return k > 1.8 ? Math.min(1.8 + (k - 1.8) * .6, 3) : k; };
const Input = {
  down: 0, latch: 0, rel: 0, last: 0, kb: 0, tc: 0, gp: 0, kind: 'touch',

  init() {
    const coarse = (() => { try { const m = q => matchMedia(q).matches; return m('(pointer:coarse)') || 'ontouchstart' in window && navigator.maxTouchPoints > 0 && !(m('(hover:hover)') && m('(pointer:fine)')); } catch (e) { return true; } })();      // a laptop with a touch screen starts with the keyboard; the first touch changes that
    this.kind = coarse ? 'touch' : 'key';
    // --- controls DOM: only transforms and opacities ever change while playing
    const pad = document.createElement('div'); pad.id = 'pad'; pad.className = 'off';
    const b = (k, ic, label) => `<div class="tb tb${k}" data-k="${k}"><i class="tg"></i>${uiIcon(ic)}${label ? `<b>${label}</b>` : ''}</div>`;
    pad.innerHTML = `<div id="padL" class="tgrp">${b('L', 'left')}${b('R', 'right')}${b('U', 'up')}${b('D', 'down')}<div id="stk"><i class="nub nU"></i><i class="nub nD"></i><i class="nub nL"></i><i class="nub nR"></i><div id="knob"></div></div></div><div id="padR" class="tgrp">${b('J', 'jump', 'Jump')}${b('A', 'dash', 'Dash')}${b('F', 'none', 'Power')}</div>`; for (const [k, ic, s] of [['hook', 'hook', 'Swing'], ['fire', 'fire', 'Fire']]) pad.querySelector('.tbA').insertAdjacentHTML('beforeend', `<span class="alt ${k}">${uiIcon(ic)}<b>${s}</b></span>`);
    document.body.appendChild(pad); INPV.pad = pad; INPV.L = pad.querySelector('#padL'); INPV.R = pad.querySelector('#padR'); INPV.stk = pad.querySelector('#stk'); INPV.knob = pad.querySelector('#knob');
    pad.querySelectorAll('.tb').forEach(e => INPV.el[e.dataset.k] = e);
    const sa = document.createElement('div'); sa.id = 'sap'; document.body.appendChild(sa); INPV.sa = sa;
    // the camera hole changes sides when the phone is turned right round: no resize is sent for that, and the browser may tell the new margins late
    sa.innerHTML = '<i style="position:absolute;width:calc(env(safe-area-inset-left,0px)*3 + env(safe-area-inset-right,0px));height:calc(env(safe-area-inset-top,0px)*3 + env(safe-area-inset-bottom,0px))"></i>'; try { let n = 0; new ResizeObserver(() => { if (n++) this.layout(); }).observe(sa.firstChild); } catch (e) {}
    // --- touch
    const o = { passive: false };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); if (e.pointerType === 'mouse' && !INPV.edit && this.kind !== 'touch') return; this.pdown(e); }, o);
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') this.mouse(e); const q = INPV.raw.get(e.pointerId); if (q) { q.x = e.clientX; q.y = e.clientY; } if (INPV.playing || INPV.edit) this.pmove(e); }, true);
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, e => this.pup(e));
    addEventListener('pointerup', e => this.pup(e)); addEventListener('pointercancel', e => this.pup(e));
    // every finger on the glass, wherever it landed: show() hands a resting thumb to the D-pad, and a tap made while another finger rests
    // (the browser sends no click for those) still presses its menu button
    addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; if (e.isPrimary) { INPV.raw.clear(); if (INPV.ptr.size) this.dropTouch(); }      // the only finger down: forget any whose lift got lost
      const m = INPV.raw.size > 0, t = e.target.closest && e.target.closest('#ui [data-a]'); for (const q of INPV.raw.values()) q.m = 1; INPV.raw.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, m, t: t && !UI.fresh(t) && t, a: t ? t.dataset.a : '', p: INPV.playing }); }, true);
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const q = INPV.raw.get(e.pointerId); if (!q) return; INPV.raw.delete(e.pointerId); q.id = e.pointerId; INPV.up = q; if (n === 'pointerup' && q.m && q.t && q.t.isConnected && Math.hypot(e.clientX - q.x0, e.clientY - q.y0) < 16) { UIZ.syn = e.pointerId; this.wake(); q.t.click(); } }, true);
    // a thumb that went down on the controls, or on another button, and lifts over a menu that has opened under it presses nothing there
    addEventListener('click', e => { const q = INPV.up; if (!e.isTrusted || !q || q.id !== e.pointerId) return; const t = e.target.closest && e.target.closest('#ui [data-a]'); if (q.p && !INPV.playing || t && t.dataset.a !== q.a) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    // any touch brings the on-screen controls back, and is played at once; the first gesture unlocks audio
    addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { const k = this.kind; this.use('touch'); if (k !== 'touch' && INPV.playing && !(e.target.closest && e.target.closest('#hudb,#ui'))) this.pdown(e); } else if (!INPV.edit) document.documentElement.classList.remove('nav'); }, true);
    addEventListener('pointerup', () => this.wake(), true); addEventListener('click', () => this.wake(), true);
    // --- keyboard
    addEventListener('keydown', e => {
      if (!e.altKey && !e.metaKey) this.wake(); if (e.key === 'Control') INPV.ctl = 1; const c = inpCode(e), m = this.binds(), a = INPV.kmap[c]; if (INPV.cap) { e.preventDefault(); if (!e.repeat) INPV.cap(c, e); return; }
      if ((e.ctrlKey || e.metaKey || e.altKey) && !(e.ctrlKey && !e.metaKey && !e.altKey && !UI.active() && (IN[a] & 15 || /^(Space|Shift)$/.test(c) && IN[a]))) return;      // the finger that meant Shift may lie on Ctrl: walking and jumping go on, and no page is saved or bookmarked in mid-jump
      if (!e.shiftKey || /^Key/.test(c)) this.learn(c, e.key); if (this.keys.Shift && !e.shiftKey && c !== 'Shift') delete this.keys.Shift;
      const tx = /^(TEXTAREA|INPUT)$/.test((e.target && e.target.tagName) || '') && e.target.type !== 'range';
      if (tx) { if (c === 'Escape') { e.target.blur(); e.preventDefault(); } return; }
      if (a === 'mute') { if (!e.repeat) UI.mute(); return; } if (a === 'full') { e.preventDefault(); if (!e.repeat) { this.use('key'); INPV.fs = performance.now(); if (uiCanFull()) UI.full(); else UI.toast('Full screen is not possible here'); } return; }
      if (e.key === '/' || e.key === "'") e.preventDefault();                    // the quick search of Firefox, wherever this keyboard has those two
      if (UI.active()) {
        if (!e.repeat) INPV.held.set(c, null); const n = INPNAV[c] || (m[a] && ({ L: 'L', R: 'R', U: 'U', D: 'D', J: 'ok', A: c === 'Shift' ? '' : 'back' })[a]) || !a && INPNAV2[c];
        if (n === 'tab') { e.preventDefault(); this.use('key'); UI.nav(e.shiftKey ? 'prev' : 'next'); } else if (n) { e.preventDefault(); this.use('key'); if (!e.repeat || 'LRUD'.includes(n)) UI.nav(n); }
        else if (a === 'pause' && !e.repeat) UI.nav('pause'); else if (a === 'again' && !e.repeat && Game.paused && UIZ.stack.length === 1 && UIZ.stack[0].name === 'pause' && UIZ.ovl.querySelector('[data-a="restart"]')) { this.use('key'); UI.act('restart', []); } return;
      }
      if (c === 'Escape' || a === 'pause' || c === 'Enter' && !a) { e.preventDefault(); if (!e.repeat) { this.use('key'); Game.pause(); } return; }
      if (a === 'again') { e.preventDefault(); if (!e.repeat) { this.use('key'); clearTimeout(INPV.rt); INPV.rc = c; const W = Game.W; const go = () => { if (W !== Game.W || !this.canAgain() || W.P.st === 'dead') { INPV.rc = 0; return; } if (W.P.st !== 'play' || W.t <= .5) { INPV.rt = setTimeout(go, 100); return; } INPV.rc = 0; this.again(); }; INPV.rt = setTimeout(go, 380); } return; }      // held, not tapped: it sits next to the walking keys
      const b = IN[a]; if (!b) { if (/^(Space|Tab|Arrow|Page|Home|End|Quote|Slash)/.test(c)) e.preventDefault(); return; } e.preventDefault(); this.use('key'); INPV.lk[a] = c; if (!e.repeat) INPV.held.set(c, Game.W);      // whatever is on the keys: no scrolling of a page around the game, no walk to the round buttons, no quick search
      if (!e.repeat || b & 15 && !(this.kb & b)) { if (!e.repeat && this.kb & b & ~15) this.tap(b); this.keys[c] = b; this.sync(); }
    }, o);
    addEventListener('blur', () => { INPV.held.clear(); INPV.ctl = 0; clearTimeout(INPV.rt); INPV.rc = 0; }); addEventListener('keyup', e => { const c = inpCode(e); INPV.held.delete(c); if (INPV.rc === c) { clearTimeout(INPV.rt); INPV.rc = 0; if (this.canAgain()) UI.toast(`Hold ${this.keyName(c)} to ${Game.run && Game.run.kind === 'rush' ? 'start this foe again' : 'go back to the last lantern'}`, 2.2); } if (e.key === 'Control') INPV.ctl = 0; if (e.key === 'Meta') { this.keys = {}; INPV.held.clear(); } else if (this.keys[c]) delete this.keys[c]; else return; this.sync(); });      // a Mac forgets to say which keys were let go while Cmd was down
    try { navigator.keyboard.getLayoutMap().then(q => { for (const [c, k] of q) this.learn(c, k); }).catch(() => {}); } catch (e) {}                                          // what is printed on the caps, where the browser tells
    // leaving fullscreen pauses the game (a phone's Back does that), but not when it was the player's own key
    for (const n of ['fullscreenchange', 'webkitfullscreenchange']) addEventListener(n, e => { if (performance.now() - INPV.fs < 1500) { e.stopImmediatePropagation(); setTimeout(() => dispatchEvent(new Event('resize')), 60); } }, true);
    // --- gamepad
    addEventListener('gamepadconnected', () => { INPV.padOn = 1; }); addEventListener('gamepaddisconnected', e => { INPV.probe = 0; const i = e.gamepad ? e.gamepad.index : INPV.gi; delete INPV.pads[i]; if (i !== INPV.gi) return; INPV.nav = 0; this.src('gp', 0); if (this.kind === 'pad') Game.pause(); });      // a second pad going to sleep is nobody's business
    // --- keep the browser's own gestures out of the way
    const no = e => { if (!(e.target && e.target.closest && e.target.closest('textarea,input'))) e.preventDefault(); };
    for (const n of ['contextmenu', 'dblclick', 'gesturestart', 'gesturechange', 'gestureend', 'selectstart', 'dragstart']) document.addEventListener(n, no, o);
    document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !(e.target.closest && e.target.closest('.scroll,.tabs,.cats,input'))) { if (e.cancelable) e.preventDefault(); } }, o);
    document.addEventListener('wheel', e => { if (e.ctrlKey ? !INPV.ctl : INPV.playing) e.preventDefault(); }, o);           // nothing scrolls in play. A pinch on a trackpad arrives as Ctrl+wheel without a Ctrl key; with the key down it is the browser's own zoom
    this.layout(); this.vis();
  },
  // --- the player's keys
  binds() { const o = Save.d.opts.keys; if (INPV.kref !== o || !INPV.kmap) { const m = inpFix(o); if (o) Save.d.opts.keys = m; INPV.kref = Save.d.opts.keys; INPV.km = m || INPDEF; INPV.kmap = {}; for (const a of INPACT) for (const c of INPV.km[a]) INPV.kmap[c] = a; INPV.lk = {}; INPV.kv++; } return INPV.km; },
  learn(c, k) { if (/^(Key|Digit|Semi|Quote|Bracket|Back[sq]|Comma|Period|Slash|Minus|Equal|Intl)/.test(c) && /^[!-~¡-ɏ]$/.test(k || '')) { const s = k.toUpperCase(); if (/^Digit/.test(c) ? /\d/.test(s) : INPV.lab[c] !== s && !(INPV.lab[c] && !/^Key/.test(c))) { INPV.lab[c] = s.length === 1 ? s : k; INPV.kv++; for (const q of INPCAPS) if (q[c] === s) for (const n in q) if (!INPV.lab[n]) INPV.lab[n] = q[n]; } } },
  keyName(c) { return INPV.lab[c] || INPSAY[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num '); },
  // the pair that turns the lands of the map over: Q E (A E in France), or the one that always works when those two have another job
  pages() { if (this.kind === 'pad') return 'LB RB'; this.binds(); const m = INPV.kmap; return m.KeyQ || m.KeyE ? 'PgUp PgDn' : this.keyName('KeyQ') + ' ' + this.keyName('KeyE'); },
  // the key to talk about: the one the player uses, else one the free hand can reach (arrows leave the left hand, WASD the right); directions come from the set he walks with
  keyFor(a) { const L = this.binds()[a] || [], u = INPV.lk[a]; if (u && L.includes(u)) return u; const w = INPV.lk.R || INPV.lk.L || ''; if (w && 'LRUD'.includes(a)) return L.find(c => /^Arrow/.test(c) === /^Arrow/.test(w)) || L[0]; return /^Key[A-G]|^Key[Q-Z]/.test(w) && 'JAF'.includes(a) && L.find(c => /^(Space|Enter|Arrow|Num|Key[H-PUY])/.test(c)) || L[0] || ''; },
  // a control by name, for the device in hand: Jump · Space · A
  btn(a) { return this.kind === 'touch' ? { J: 'Jump', A: 'Dash', F: 'Power', U: 'Up', D: 'Down', L: 'Left', R: 'Right' }[a] : this.kind === 'pad' ? inpPad(a) : this.keyName(this.keyFor(a)); },
  how(a) { return (this.kind === 'touch' ? 'tap ' : 'press ') + this.btn(a); },
  // back to the last lantern, straight from the game (a mode without lanterns has none to go back to, and a pause opened meanwhile stays)
  canAgain() { const W = Game.W, M = Game.run; return !!W && !UI.active() && W.state === 'play' && !(M && !(M.acts || []).some(a => a[0] === 'restart')) && !bossWon(W); },
  again() { const W = Game.W; if (this.canAgain() && W.P.st === 'play' && W.t > .5) Game.checkpoint(); },
  // the mouse pointer rests while the game runs and shows itself when the mouse is moved
  mouse(e) { if (!INPV.playing) return; const d = Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); if (d < 2) return; INPV.cur = V.t + 1.5; this.cursor(); },
  cursor() { const h = INPV.playing && V.t > INPV.cur ? 1 : 0; if (h !== INPV.cur0) { INPV.cur0 = h; document.documentElement.classList.toggle('nocur', !!h); } },
  keys: {},
  sync() { let b = 0; for (const k in this.keys) b = this.join(b, this.keys[k]); this.src('kb', b); },
  join(b, n) { return (n & 3 ? b & ~3 : b) | n; },                                                                    // Left against Right: the newer one wins
  // one source (kb | tc | gp) changed: update held bits and latch the edges
  src(k, v) { const o = this[k]; if (o === v) return; this[k] = v; this.latch |= v & ~o; this.rel |= o & ~v; this.down = this.kb | this.tc | this.gp; },
  // force a fresh press of a bit that may already be held (thumb slid back onto the button)
  tap(b) { this.latch |= b; this.rel |= b; },
  take() {
    let b = this.down | this.latch; const again = this.last & this.rel & this.latch;    // released and pressed again since the last step: show the gap first
    this.latch = again; this.rel = 0; b &= ~again; return this.last = b;
  },
  clear() { this.keys = {}; this.kb = this.tc = this.gp = this.down = this.latch = this.rel = 0; INPV.lock = 0; INPV.mask = -1; INPV.ptr.clear(); this.draw(); this.knob(0, 0, 0); },
  wake() { if (!INPV.act) { INPV.act = 1; try { AU.init(); UI.audio(); } catch (e) {} } UI.guard(); },
  // the device in use decides which controls and prompts are visible
  use(k) { if (this.kind === k) { if (k !== 'touch') document.documentElement.classList.add('nav'); return; } this.kind = k; if (k === 'touch') { document.documentElement.classList.remove('nav'); } else { document.documentElement.classList.add('nav'); this.dropTouch(); } this.vis(); UI.kind(k); },
  dropTouch() { INPV.ptr.clear(); this.src('tc', 0); this.draw(); },
  show(on) { INPV.playing = on ? 1 : 0; INPV.cur = 0; this.cursor(); if (on) UI.playing(); else this.dropTouch(); this.vis(); if (!on) return; if (V.touch) for (const [id, q] of INPV.raw) if (q.x < INPV.split) this.pdown({ pointerId: id, clientX: q.x, clientY: q.y, bx: q.bx, by: q.by });   // a thumb already resting on the left steers at once
    this.binds(); let k = 0; for (const [c, w] of INPV.held) { const b = IN[INPV.kmap[c]]; if (b && (b & 15 || w && w === Game.W)) { this.keys[c] = b; k = 1; } } if (k) this.sync(); },                             // so does a key held since before the pause; one pressed in the menu only if it is a direction
  vis() { V.touch = this.kind === 'touch' ? 1 : 0; const on = INPV.edit || INPV.playing && V.touch; if (!INPV.pad) return; INPV.pad.classList.toggle('off', !on); INPV.pad.classList.toggle('edit', !!INPV.edit); },

  // ------------------------------------------------------------- layout (runs on resize and option changes only)
  layout() {
    if (!INPV.pad) return; const o = Save.d.opts, W = V.cw || innerWidth, H = V.ch || innerHeight, cs = getComputedStyle(INPV.sa), px = s => parseFloat(s) || 0;
    V.sa = { l: px(cs.paddingLeft), r: px(cs.paddingRight), t: px(cs.paddingTop), b: px(cs.paddingBottom) };
    const root = document.documentElement.style, k = Math.max(.8, inpScale(W, H)); INPV.k = k; root.setProperty('--u', k.toFixed(4)); root.setProperty('--vh', H + 'px');
    for (const s of 'lrtb') root.setProperty('--sa' + s, V.sa[s] + 'px');
    const big = clamp(Math.min(H / 448, W / 997), .94, 1.35), u = INPV.u = clamp(+o.size || 1, .8, 1.35) * big, el = INPV.el, P = o.pos || {}, E = 28;
    const box = (e, x, y, w, h) => { const s = e.style; s.width = w + 'px'; s.height = h + 'px'; s.left = x - w / 2 + 'px'; s.top = y - h / 2 + 'px'; s.fontSize = u * 16 + 'px'; };
    // left: split D-pad. LR are 78×86, up/down sit in the seam so a running thumb never brushes them
    const lw = 78 * u, lh = 86 * u, gx = 12 * u, vw = 58 * u, vh = 42 * u, gy = 9 * u, hw = lw + gx / 2, hh = lh / 2 + gy + vh;
    let cx = V.sa.l + E + hw, cy = H - V.sa.b - 12 - hh; cx = clamp(cx + (P.lx || 0) * W, V.sa.l + E + hw, W * .5 - hw); cy = clamp(cy + (P.ly || 0) * H, 62 + hh, H - V.sa.b - 8 - hh);
    if (62 + hh > H - 8 - hh) cy = H - V.sa.b - 8 - hh; INPV.cx = cx; INPV.cy = cy; INPV.hw = hw; INPV.hh = hh;
    box(el.L, cx - gx / 2 - lw / 2, cy, lw, lh); box(el.R, cx + gx / 2 + lw / 2, cy, lw, lh); box(el.U, cx, cy - lh / 2 - gy - vh / 2, vw, vh); box(el.D, cx, cy + lh / 2 + gy + vh / 2, vw, vh);
    const sr = 58 * u; box(INPV.stk, cx, H - V.sa.b - 26 - sr + (cy - (H - V.sa.b - 12 - hh)), sr * 2, sr * 2); INPV.sx = cx; INPV.sy = H - V.sa.b - 26 - sr + (cy - (H - V.sa.b - 12 - hh)); INPV.sr = sr; INPV.pad.classList.toggle('stick', !!o.stick);
    // right: an arc under the thumb. The corner button is the one you press most (Jump), Dash sits where the thumb tip rests
    const rj = 47 * u, ra = 39 * u, rf = 32 * u, gap = 13 * u, corner = o.swap ? 'A' : 'J', other = o.swap ? 'J' : 'A', r0 = o.swap ? ra * 1.08 : rj, r1 = o.swap ? rj * .96 : ra;
    let jx = W - V.sa.r - E - r0, jy = H - V.sa.b - 20 - r0; const d1 = r0 + r1 + gap, a1 = 168 * Math.PI / 180, d2 = r0 + rf + gap, a2 = 104 * Math.PI / 180, bw = d1 + r1, bh = d2 + rf;
    jx = clamp(jx + (P.rx || 0) * W, W * .5 + bw, W - V.sa.r - E - r0); jy = clamp(jy + (P.ry || 0) * H, 62 + bh, H - V.sa.b - 10 - r0); if (62 + bh > H - 10 - r0) jy = H - V.sa.b - 10 - r0;
    const put = (n, x, y, r) => { box(el[n], x, y, r * 2, r * 2); return { b: IN[n], n, x, y, r }; };
    INPV.btn = [put(corner, jx, jy, r0), put(other, jx + Math.cos(a1) * d1, jy - Math.sin(a1) * d1, r1), put('F', jx + Math.cos(a2) * d2, jy - Math.sin(a2) * d2, rf)];
    INPV.rb = { x0: jx - bw, x1: jx + r0, y0: jy - bh, y1: jy + r0 }; INPV.jx = jx; INPV.jy = jy; INPV.split = (cx + hw + INPV.rb.x0) / 2;
    INPV.top = Math.min(H * .16, cy - hh - 4, jy - bh - 4); root.setProperty('--ta', Math.pow(clamp(+o.alpha || .55, .15, 1), .62).toFixed(3)); UI.resized && UI.resized();
  },

  // ------------------------------------------------------------- touch
  pdown(e) {
    const x = e.clientX, y = e.clientY; if (INPV.edit) { INPV.ptr.set(e.pointerId, { ed: x < INPV.split ? 'l' : 'r', x, y }); return; }
    if (y < INPV.top) return; const u = INPV.u, ex = clamp(20 * u - x, 0, 10 * u), ey = clamp(y - (V.ch || innerHeight) + 20 * u, 0, 10 * u), k = ex && ey ? .7 : 1, p = { id: e.pointerId, side: x < INPV.split ? 0 : 1, bits: 0, n: '', x, y, x0: x, y0: y, t: V.t, bx: e.bx === undefined ? x + ex * k : e.bx, by: e.by === undefined ? y - ey * k : e.by }, stick = !p.side && Save.d.opts.stick, busy = this.busy(p); INPV.ptr.set(e.pointerId, p);
    if (busy && (stick || this.off(p) > (p.side ? 34 : 16) * INPV.u)) { p.dead = 1; return; }          // the thumb on this side is at work: a palm or a stray finger beside the buttons waits until it slides onto one, or the thumb is gone
    if (stick) this.stickAt(p.bx, p.by);                                                                                    // its middle keeps a little off the edges: from there, too, Left and Down can be reached
    this.steer(p, x, y, 1); if (p.bits & this.tc & ~15) this.tap(p.bits & this.tc & ~15); this.touchSync();          // the bit may already be down (sprint lock, a second finger): still a fresh press
  },
  pmove(e) {
    let p = INPV.ptr.get(e.pointerId);
    if (!p) { if (!INPV.playing || INPV.edit || this.kind !== 'touch' || e.pointerType === 'mouse' || !(e.buttons & 1)) return; this.pdown(e); return; }      // adopt a thumb that was already down (but not a hand that rests on the glass while keys or a gamepad play)
    if (p.ed) { this.editDrag(p, e.clientX, e.clientY); return; }
    if (p.dead) { p.x = e.clientX; p.y = e.clientY; if (Math.hypot(p.x - p.x0, p.y - p.y0) < 14 || !(!p.side && Save.d.opts.stick) && this.off(p) > (p.side ? 34 : 16) * INPV.u && this.busy(p)) return; p.dead = 0; if (!p.side && Save.d.opts.stick) { for (const q of INPV.ptr.values()) if (q !== p && !q.side) { q.dead = 1; q.x0 = q.x; q.y0 = q.y; } this.stickAt(p.bx, p.by); } } this.steer(p, e.clientX, e.clientY, 0); this.touchSync();
  },
  // is another finger at work on this side?
  busy(p) { for (const q of INPV.ptr.values()) if (q !== p && q.side === p.side && !q.dead) return 1; return 0; },
  // how far a finger is from the nearest button of its side
  off(p) { let d = 1e9; if (p.side) { for (const q of INPV.btn) d = Math.min(d, Math.hypot(p.x - q.x, p.y - q.y) - q.r); return d; } for (const k of 'LRUD') { const s = INPV.el[k].style, x = parseFloat(s.left), y = parseFloat(s.top); d = Math.min(d, Math.hypot(Math.max(x - p.x, 0, p.x - x - parseFloat(s.width)), Math.max(y - p.y, 0, p.y - y - parseFloat(s.height)))); } return d; },
  pup(e) {
    const p = INPV.ptr.get(e.pointerId); if (!p) return; INPV.ptr.delete(e.pointerId); if (p.ed) { Save.write(); return; }
    let q = null, live = 0; for (const r of INPV.ptr.values()) if (r.side === p.side) { if (!r.dead) live = 1; else { q = r; r.x0 = r.x; r.y0 = r.y; } } if (!p.side) { if (!q && !live) INPV.lock = 0; if (!p.dead && !live) this.knob(0, 0, 0); }
    if (!live && q && !p.dead && (!p.side && Save.d.opts.stick || V.t - q.t < .4)) { q.dead = 0; if (!p.side && Save.d.opts.stick) this.stickAt(q.bx, q.by); this.steer(q, q.x, q.y, 1); if (q.bits & this.tc & ~15) this.tap(q.bits & this.tc & ~15); }      // the thumb changed: the waiting one takes over
    this.touchSync();
  },

  touchSync() {
    let b = 0; for (const p of INPV.ptr.values()) if (!p.dead) b = this.join(b, p.bits || 0);
    // optional sprint lock: one tap on Dash keeps Cinder sprinting while a direction is held
    if (Save.d.opts.sprint) { if (b & IN.A) INPV.lock = 1; else if (!(b & (IN.L | IN.R))) INPV.lock = 0; if (INPV.lock) b |= IN.A; }
    this.src('tc', b); this.draw();
  },
  steer(p, x, y, first) {
    p.x = x; p.y = y; const u = INPV.u, W = Game.W, swim = W && W.P.swim;
    if (!p.side) {
      const stick = Save.d.opts.stick; let dx, dy, b = 0;
      if (stick) { dx = x - p.bx; dy = y - p.by; const d = Math.hypot(dx, dy), R = 40 * u; if (d > R) { p.bx += dx * (1 - R / d); p.by += dy * (1 - R / d); dx = x - p.bx; dy = y - p.by; this.stickAt(p.bx, p.by); } { const r = INPV.raw.get(p.id); if (r) { r.bx = p.bx; r.by = p.by; } } this.knob(dx, dy, 1); if (d < 11 * u) { p.bits = 0; return; } b = this.dir(dx, dy, p.bits, swim, 0); }
      else { dx = x - INPV.cx; dy = y - INPV.cy; b = this.dir(dx, dy, p.bits, swim, 1); }
      p.bits = b; return;
    }
    // nearest button wins, with a little stickiness so a resting thumb never flickers between two
    let best = null, bd = 1e9; for (const q of INPV.btn) { const d = Math.hypot(x - q.x, y - q.y) - q.r - (p.n === q.n ? 9 * u : 0); if (d < bd) { bd = d; best = q; } }
    if (best.n === p.n) return; const from = p.n; p.n = best.n; let b = best.b;
    if (!first && from === 'A') b |= IN.A;                                                                          // rolling off Dash keeps the sprint
    else if (!first && p.bits & IN.A && best.n !== 'A') b |= IN.A;
    if (best.n === 'A' && !first) this.tap(IN.A);                                                                   // sliding back onto Dash dashes again
    p.bits = b;
  },
  // vector → direction bits. pad: absolute zones of the D-pad, otherwise a stick vector
  dir(dx, dy, old, swim, pad) {
    const u = INPV.u, ax = Math.abs(dx), up = old & IN.U, dn = old & IN.D, h = dx < 0 ? IN.L : IN.R;
    if (pad) {
      if (dy > (dn ? 38 : 46) * u && ax < dy * (dn ? .95 : .78)) return IN.D | (swim && ax > dy * .42 ? h : 0);       // down needs a deliberate move: ±38° cone below the pad
      if (swim && dy > 46 * u) return IN.D | h;
      const keep = old & (IN.L | IN.R), hz = keep && keep !== h && ax < 5 * u ? keep : h;                               // hysteresis around the centre line
      if (dy < -(up ? 44 : 52) * u) return IN.U | (ax > (old & (IN.L | IN.R) ? 20 : 27) * u ? hz : 0);
      return hz;
    }
    const a = Math.atan2(ax, dy) * 180 / Math.PI;                                                                       // 0 = straight down, 180 = straight up
    if (a < (dn ? 46 : 38)) return IN.D | (swim && a > 22 ? h : 0); if (swim && a < 68) return IN.D | h;
    if (a > (up ? 124 : 130)) return IN.U | (a < 157 ? h : 0); return h;
  },
  stickAt(x, y) { INPV.stk.style.transform = `translate3d(${x - INPV.sx}px,${y - INPV.sy}px,0)`; },
  knob(x, y, on) { if (!INPV.knob) return; const m = 40 * INPV.u, d = Math.hypot(x, y), k = d > m ? m / d : 1; INPV.knob.style.transform = `translate3d(${x * k}px,${y * k}px,0) scale(${on ? 1 : .92})`; INPV.stk.classList.toggle('on', !!on); if (!on) INPV.stk.style.transform = ''; },
  // reflect pressed state on the buttons (class changes only when something changed)
  draw() { const n = this.tc, d = n ^ INPV.prev; if (!d) return; INPV.prev = n; for (const k in INPV.el) if (d & IN[k]) INPV.el[k].classList.toggle('dn', !!(n & IN[k])); if (d & 15 && INPV.stk) for (const k of 'LRUD') INPV.stk.classList.toggle('s' + k, !!(n & IN[k])); },
  // called by the HUD every frame: power icon, contextual Up/Down hints and what Dash would do right now ('' | hook | fire)
  status(pow, hint, dash = '', back = 0) {
    if (dash !== INPV.dash && (dash || V.t > INPV.dashT)) { const c = INPV.el.A.classList; if (INPV.dash) c.remove(INPV.dash, 'go'); if (dash) { c.add(dash, 'go'); if (dash === 'hook') this.buzz(6); } INPV.dash = dash; } if (dash) INPV.dashT = V.t + .12;      // held a moment, so the button never flickers at the edge of a hook's reach
    if (back !== INPV.back) { INPV.back = back; const c = INPV.el.F; c.classList.toggle('back', !!back); c.querySelector('b').textContent = back ? 'Return' : 'Power'; }
    if (pow !== INPV.pow) { INPV.pow = pow; const e = INPV.el.F; if (e) { e.querySelector('svg').outerHTML = uiIcon(pow || 'none'); e.className = e.className.replace(/ ?pw\w*/g, '') + (pow ? ' pw pw' + pow : ''); } }
    if (hint !== INPV.hint) { INPV.hint = hint; for (const k of 'UD') { const on = !!(hint & IN[k]); INPV.el[k].classList.toggle('hint', on); INPV.stk.classList.toggle('h' + k, on); } }
  },

  // ------------------------------------------------------------- layout editor (drag a group; positions are stored relative to the screen)
  edit(on) { INPV.edit = on ? 1 : 0; this.dropTouch(); this.vis(); this.status(on ? 'plasma' : '', 0); },
  editDrag(p, x, y) { const o = Save.d.opts, P = o.pos = { lx: 0, ly: 0, rx: 0, ry: 0, ...(o.pos || {}) }, q = p.ed; P[q + 'x'] += (x - p.x) / V.cw; P[q + 'y'] += (y - p.y) / V.ch; p.x = x; p.y = y; this.settle(q); },
  // forget the part of an offset that the screen edges clamped away, so dragging back responds at once
  settle(q) { const P = Save.d.opts.pos, keep = { ...P }; P[q + 'x'] = P[q + 'y'] = 0; this.layout(); const bx = q === 'l' ? INPV.cx : INPV.jx, by = q === 'l' ? INPV.cy : INPV.jy; P[q + 'x'] = keep[q + 'x']; P[q + 'y'] = keep[q + 'y']; this.layout(); P[q + 'x'] = ((q === 'l' ? INPV.cx : INPV.jx) - bx) / V.cw; P[q + 'y'] = ((q === 'l' ? INPV.cy : INPV.jy) - by) / V.ch; },

  // ------------------------------------------------------------- gamepads (standard mapping), polled once per frame. With several connected the one that is touched plays
  // what one pad says: game bits, and menu buttons above bit 7. On a device without the standard mapping an axis counts from its first change on: pedals and throttles rest at their end, not in the middle
  padRead(G) {
    let q = INPV.pads[G.index]; if (!q || q.id !== G.id) q = INPV.pads[G.index] = { id: G.id, a: G.mapping === 'standard' ? [] : [...G.axes], b: 0 };
    const B = i => G.buttons[i] && (G.buttons[i].pressed || G.buttons[i].value > .5), A = i => { const v = G.axes[i] || 0; if (q.a[i] === v) return 0; q.a[i] = null; return v; }, o = q.b, W = Game.W, swim = W && W.P.swim;
    let x = A(0), y = A(1), h = G.mapping !== 'standard' && G.axes.length > 9 ? A(9) : 0, b = 0; if (h && Math.abs(h) < 1.02) { const a = (Math.round((h + 1) * 3.5) - 2) * Math.PI / 4; x = Math.round(Math.cos(a) * .8); y = Math.round(Math.sin(a) * .8); }      // plain USB pads send their D-pad as one axis, clockwise from up
    const ax = Math.abs(x), dn = swim ? y > .4 : y > (o & IN.D ? .5 : .55) && ax < y * (o & IN.D ? .92 : .8);          // every zone lets go a little later than it takes hold: a stick resting on the line does not chatter
    if (B(14) || x < -(o & IN.L ? .3 : .36)) b |= IN.L; if (B(15) || x > (o & IN.R ? .3 : .36)) b |= IN.R; if ((b & 3) === 3) b &= ~(x > 0 || B(15) && !B(14) ? IN.L : IN.R); if (B(12) || y < -(o & IN.U ? .44 : .5)) b |= IN.U; if (B(13) || dn) { b |= IN.D; if (!swim && !B(14) && !B(15)) b &= ~(IN.L | IN.R); }
    if (B(0)) b |= IN.J; if (B(2) || B(1) || B(5) || B(7)) b |= IN.A; if (B(3) || B(4) || B(6)) b |= IN.F; q.b = b;
    return b | (B(0) ? 1 : 0) << 8 | (B(1) ? 1 : 0) << 9 | (B(9) ? 1 : 0) << 10 | (B(4) ? 1 : 0) << 11 | (B(5) ? 1 : 0) << 12;
  },
  poll() {
    this.cursor(); if (devicePixelRatio !== INPV.dpr) { const f = INPV.dpr; INPV.dpr = devicePixelRatio; if (f) dispatchEvent(new Event('resize')); }      // a window pulled over to another monitor
    if (!INPV.padOn && INPV.probe-- > 0) return; INPV.probe = 90; let G = null, s = 0; try { for (const q of navigator.getGamepads ? navigator.getGamepads() : []) if (q && q.connected && q.buttons.length) { const v = this.padRead(q); if (!G || !s && v || q.index === INPV.gi && v) { G = q; s = v; } else if (!s && q.index === INPV.gi) G = q; } } catch (e) {} if (!G) { INPV.padOn = 0; INPV.nav = 0; this.src('gp', 0); return; } INPV.padOn = 1; INPV.gi = G.index; INPV.gid = G.id || '';
    const b = s & 127, nav = b & 15 | s >> 4 & 496, was = INPV.nav || 0, ed = nav & ~was; INPV.nav = nav; if (s) this.use('pad');
    if (UI.active()) {
      const k = nav & 1 ? 'L' : nav & 2 ? 'R' : nav & 4 ? 'U' : nav & 8 ? 'D' : ''; if (k && k !== INPV.repK) { INPV.rep = .32; UI.nav(k); } else if (k && (INPV.rep -= V.dt) <= 0) { INPV.rep = .11; UI.nav(k); } INPV.repK = k;
      INPV.gk &= b; INPV.mask = b & ~15 & ~INPV.gk; if (ed & 16) UI.nav('ok'); else if (ed & 32) UI.nav('back'); else if (ed & 64) UI.nav('pause'); else if (ed & 128) UI.nav('pgl'); else if (ed & 256) UI.nav('pgr'); return;
    }
    if (ed & 64) { Game.pause(); INPV.mask = b; return; }
    if (INPV.gw !== Game.W) { INPV.gw = Game.W; INPV.gk = 0; } if (INPV.mask === -1) INPV.mask = b & ~15 & ~INPV.gk; INPV.mask &= b; INPV.gk = b & ~INPV.mask; this.src('gp', INPV.gk);          // buttons still held from a menu do not leak into the game; held since before the pause they go on
  },

  // ------------------------------------------------------------- haptics
  buzz(p) { try { const n = performance.now(), d = p.length ? p.reduce((a, b) => a + b, 0) : p; if (d < (INPV.bzT || 0) - n) return; INPV.bzT = n + d; if (Save.d.opts.haptic && navigator.vibrate && this.kind === 'touch' && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (e) {} },
  haptic(e) {
    const t = e.t, p = t === 'land' ? e.v > 335 && 12 : t === 'fever' ? e.on && [14, 30, 14, 30, 24] : t === 'thud' && !e.big || t === 'kill' && e.how === 'stomp' ? 0 : t === 'coin' ? e.n >= 10 && [8, 20, 10] : t === 'box' ? 8 : INPHAP[t]; if (p) this.buzz(p);
  },
};
// gamepad buttons by name. PlayStation pads print shapes, not letters: there we say where the button sits
const inpPS = () => /054c|playstation|dualsense|dualshock/i.test(INPV.gid);
const inpPad = a => ({ J: ['A', 'the bottom button'], A: ['X', 'the left button'], F: ['Y', 'the top button'], U: ['Up', 'Up'], D: ['Down', 'Down'], L: ['Left', 'Left'], R: ['Right', 'Right'] })[a][inpPS() ? 1 : 0];
