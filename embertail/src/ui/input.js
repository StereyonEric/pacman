// ============================================================================
// ui/input.js : touch (D-pad or floating stick + three action buttons), keyboard,
// gamepad and haptics. Input.take() is called once per 120 Hz simulation step and
// returns the IN.* bitmask. Presses and releases are latched, so a tap shorter than
// a frame, or a release + re-press inside one frame, always reaches the game.
// ============================================================================
const INPK = {
  ArrowLeft: IN.L, KeyA: IN.L, ArrowRight: IN.R, KeyD: IN.R, ArrowUp: IN.U, KeyW: IN.U, ArrowDown: IN.D, KeyS: IN.D,
  Space: IN.J, KeyZ: IN.J, KeyK: IN.J, KeyX: IN.A, ShiftLeft: IN.A, ShiftRight: IN.A, KeyJ: IN.A, KeyC: IN.F, KeyL: IN.F, KeyF: IN.F,
};
const INPNAV = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D', Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', KeyZ: 'ok', Escape: 'back', Backspace: 'back', KeyX: 'back', Tab: 'tab', KeyQ: 'pgl', KeyE: 'pgr', PageUp: 'pgl', PageDown: 'pgr' };
// vibration per simulation event (ms, or on/off pattern)
const INPHAP = {
  jump: 8, wallJump: 10, dash: 12, stomp: 18, kick: 14, brick: 10, spring: 14, launch: 22, jet: 10, orb: 10, poundLand: 24, crush: 22, clank: 10, thud: 8, pipe: 10, bloom: [10, 30, 16],
  hurt: [30, 30, 40], die: [60, 40, 80], bubble: 20, power: [12, 30, 20], relic: [15, 40, 15, 40, 30], secret: [10, 30, 16], check: [12, 40, 18], goal: [20, 50, 20, 50, 60],
  kill: 14, shoot: 6, bonk: 6, powerEnd: 10, warp: [10, 30, 10, 30, 30], riseStart: [30, 40, 60], wallStart: [30, 40, 60], roar: 26, toll: 40,
  bossStart: [20, 60, 40], bossHit: 35, bossPhase: [25, 30, 45], bossDying: [30, 30, 30, 30, 60], bossDead: [20, 40, 20, 40, 90],
};
const INPV = { L: null, R: null, el: {}, ptr: new Map(), raw: new Map(), top: 60, bzT: 0, pow: '', hint: 0, vis: 0, playing: 0, edit: 0, mask: 0, padOn: 0, probe: 0, prev: 0, rep: 0, repK: '', cx: 0, cy: 0, btn: [], split: 0, u: 1, act: 0, lock: 0 };

const Input = {
  down: 0, latch: 0, rel: 0, last: 0, kb: 0, tc: 0, gp: 0, kind: 'touch',

  init() {
    const coarse = (() => { try { return matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window && navigator.maxTouchPoints > 0; } catch (e) { return true; } })();
    this.kind = coarse ? 'touch' : 'key';
    // --- controls DOM: only transforms and opacities ever change while playing
    const pad = document.createElement('div'); pad.id = 'pad'; pad.className = 'off';
    const b = (k, ic, label) => `<div class="tb tb${k}" data-k="${k}"><i class="tg"></i>${uiIcon(ic)}${label ? `<b>${label}</b>` : ''}</div>`;
    pad.innerHTML = `<div id="padL" class="tgrp">${b('L', 'left')}${b('R', 'right')}${b('U', 'up')}${b('D', 'down')}<div id="stk"><i class="nub nU"></i><i class="nub nD"></i><i class="nub nL"></i><i class="nub nR"></i><div id="knob"></div></div></div><div id="padR" class="tgrp">${b('J', 'jump', 'Jump')}${b('A', 'dash', 'Dash')}${b('F', 'none', 'Power')}</div>`;
    document.body.appendChild(pad); INPV.pad = pad; INPV.L = pad.querySelector('#padL'); INPV.R = pad.querySelector('#padR'); INPV.stk = pad.querySelector('#stk'); INPV.knob = pad.querySelector('#knob');
    pad.querySelectorAll('.tb').forEach(e => INPV.el[e.dataset.k] = e);
    const sa = document.createElement('div'); sa.id = 'sap'; document.body.appendChild(sa); INPV.sa = sa;
    // --- touch
    const o = { passive: false };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); if (e.pointerType === 'mouse' && !INPV.edit && this.kind !== 'touch') return; this.pdown(e); }, o);
    addEventListener('pointermove', e => { const q = INPV.raw.get(e.pointerId); if (q) { q.x = e.clientX; q.y = e.clientY; } if (INPV.playing || INPV.edit) this.pmove(e); }, true);
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, e => this.pup(e));
    addEventListener('pointerup', e => this.pup(e)); addEventListener('pointercancel', e => this.pup(e));
    // every finger on the glass, wherever it landed: show() hands a resting thumb to the D-pad, and a tap made while another finger rests
    // (the browser sends no click for those) still presses its menu button
    addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; if (e.isPrimary) { INPV.raw.clear(); if (INPV.ptr.size) this.dropTouch(); }      // the only finger down: forget any whose lift got lost
      const m = INPV.raw.size > 0, t = e.target.closest && e.target.closest('#ui [data-a]'); for (const q of INPV.raw.values()) q.m = 1; INPV.raw.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, m, t: t && !UI.fresh(t) && t }); }, true);
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const q = INPV.raw.get(e.pointerId); if (!q) return; INPV.raw.delete(e.pointerId); if (n === 'pointerup' && q.m && q.t && q.t.isConnected && Math.hypot(e.clientX - q.x0, e.clientY - q.y0) < 16) { UIZ.syn = e.pointerId; this.wake(); q.t.click(); } }, true);
    // any touch brings the on-screen controls back; the first gesture unlocks audio
    addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') this.use('touch'); else if (!INPV.edit) document.documentElement.classList.remove('nav'); }, true);
    addEventListener('pointerup', () => this.wake(), true); addEventListener('click', () => this.wake(), true);
    // --- keyboard
    addEventListener('keydown', e => {
      this.wake(); if (e.ctrlKey || e.metaKey || e.altKey) return; const tx = /^(TEXTAREA|INPUT)$/.test((e.target && e.target.tagName) || '') && e.target.type !== 'range';
      if (tx) { if (e.code === 'Escape') { e.target.blur(); e.preventDefault(); } return; }
      if (e.code === 'KeyM') { if (!e.repeat) UI.mute(); return; }
      if (UI.active()) { const n = INPNAV[e.code]; if (n && !(n === 'tab')) { e.preventDefault(); this.use('key'); if (!e.repeat || 'LRUD'.includes(n)) UI.nav(n); } else if (n === 'tab') { e.preventDefault(); this.use('key'); UI.nav(e.shiftKey ? 'prev' : 'next'); } else if (e.code === 'KeyP' && !e.repeat) UI.nav('pause'); return; }
      if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) { this.use('key'); Game.pause(); } return; }
      const b = INPK[e.code]; if (!b) return; e.preventDefault(); this.use('key');
      if (!e.repeat || (b & ~(IN.J | IN.F)) && !(this.kb & b)) { if (!e.repeat && this.kb & b & ~15) this.tap(b); this.keys[e.code] = b; this.sync(); }
    }, o);
    addEventListener('keyup', e => { if (this.keys[e.code]) { delete this.keys[e.code]; this.sync(); } });
    // --- gamepad
    addEventListener('gamepadconnected', () => { INPV.padOn = 1; }); addEventListener('gamepaddisconnected', () => { INPV.padOn = 0; INPV.probe = 0; this.src('gp', 0); if (this.kind === 'pad') Game.pause(); });
    // --- keep the browser's own gestures out of the way
    const no = e => { if (!(e.target && e.target.closest && e.target.closest('textarea,input'))) e.preventDefault(); };
    for (const n of ['contextmenu', 'dblclick', 'gesturestart', 'gesturechange', 'gestureend', 'selectstart', 'dragstart']) document.addEventListener(n, no, o);
    document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !(e.target.closest && e.target.closest('.scroll,input'))) { if (e.cancelable) e.preventDefault(); } }, o);
    document.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, o);
    this.layout(); this.vis();
  },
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
  show(on) { INPV.playing = on ? 1 : 0; if (on) UI.playing(); else this.dropTouch(); this.vis(); if (on && V.touch) for (const [id, q] of INPV.raw) if (q.x < INPV.split) this.pdown({ pointerId: id, clientX: q.x, clientY: q.y }); },   // a thumb already resting on the left steers at once
  vis() { V.touch = this.kind === 'touch' ? 1 : 0; const on = INPV.edit || INPV.playing && V.touch; if (!INPV.pad) return; INPV.pad.classList.toggle('off', !on); INPV.pad.classList.toggle('edit', !!INPV.edit); },

  // ------------------------------------------------------------- layout (runs on resize and option changes only)
  layout() {
    if (!INPV.pad) return; const o = Save.d.opts, W = V.cw || innerWidth, H = V.ch || innerHeight, cs = getComputedStyle(INPV.sa), px = s => parseFloat(s) || 0;
    V.sa = { l: px(cs.paddingLeft), r: px(cs.paddingRight), t: px(cs.paddingTop), b: px(cs.paddingBottom) };
    const root = document.documentElement.style, k = clamp(Math.min(H / 448, W / 900), .8, 1.9); INPV.k = k; root.setProperty('--u', k.toFixed(4)); root.setProperty('--vh', H + 'px');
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
    if (y < INPV.top) return; const p = { side: x < INPV.split ? 0 : 1, bits: 0, n: '', x, y, bx: x, by: y }; INPV.ptr.set(e.pointerId, p);
    if (!p.side && Save.d.opts.stick) { for (const q of INPV.ptr.values()) if (q !== p && !q.side) q.dead = 1; this.stickAt(x, y); }
    this.steer(p, x, y, 1); if (p.bits & this.tc & ~15) this.tap(p.bits & this.tc & ~15); this.touchSync();          // the bit may already be down (sprint lock, a second finger): still a fresh press
  },
  pmove(e) {
    let p = INPV.ptr.get(e.pointerId);
    if (!p) { if (!INPV.playing || INPV.edit || e.pointerType === 'mouse' || !(e.buttons & 1)) return; this.pdown(e); return; }      // adopt a thumb that was already down
    if (p.ed) { this.editDrag(p, e.clientX, e.clientY); return; }
    if (p.dead) { p.x = e.clientX; p.y = e.clientY; return; } this.steer(p, e.clientX, e.clientY, 0); this.touchSync();
  },
  pup(e) { const p = INPV.ptr.get(e.pointerId); if (!p) return; INPV.ptr.delete(e.pointerId); if (p.ed) { Save.write(); return; } if (!p.side) { let q = null; for (const r of INPV.ptr.values()) if (!r.side) q = r; if (!q) INPV.lock = 0; if (!q || !p.dead) this.knob(0, 0, 0); if (q && q.dead) { q.dead = 0; this.stickAt(q.bx, q.by); this.steer(q, q.x, q.y, 0); } } this.touchSync(); },   // a stray palm lifts: the thumb below it takes over again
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
      if (stick) { dx = x - p.bx; dy = y - p.by; const d = Math.hypot(dx, dy), R = 40 * u; if (d > R) { p.bx += dx * (1 - R / d); p.by += dy * (1 - R / d); dx = x - p.bx; dy = y - p.by; this.stickAt(p.bx, p.by); } this.knob(dx, dy, 1); if (d < 11 * u) { p.bits = 0; return; } b = this.dir(dx, dy, p.bits, swim, 0); }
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
  // called by the HUD every frame: power icon and contextual Up/Down hints
  status(pow, hint) {
    if (pow !== INPV.pow) { INPV.pow = pow; const e = INPV.el.F; if (e) { e.querySelector('svg').outerHTML = uiIcon(pow || 'none'); e.className = e.className.replace(/ ?pw\w*/g, '') + (pow ? ' pw pw' + pow : ''); } }
    if (hint !== INPV.hint) { INPV.hint = hint; for (const k of 'UD') { const on = !!(hint & IN[k]); INPV.el[k].classList.toggle('hint', on); INPV.stk.classList.toggle('h' + k, on); } }
  },

  // ------------------------------------------------------------- layout editor (drag a group; positions are stored relative to the screen)
  edit(on) { INPV.edit = on ? 1 : 0; this.dropTouch(); this.vis(); this.status(on ? 'plasma' : '', 0); },
  editDrag(p, x, y) { const o = Save.d.opts, P = o.pos = { lx: 0, ly: 0, rx: 0, ry: 0, ...(o.pos || {}) }, q = p.ed; P[q + 'x'] += (x - p.x) / V.cw; P[q + 'y'] += (y - p.y) / V.ch; p.x = x; p.y = y; this.settle(q); },
  // forget the part of an offset that the screen edges clamped away, so dragging back responds at once
  settle(q) { const P = Save.d.opts.pos, keep = { ...P }; P[q + 'x'] = P[q + 'y'] = 0; this.layout(); const bx = q === 'l' ? INPV.cx : INPV.jx, by = q === 'l' ? INPV.cy : INPV.jy; P[q + 'x'] = keep[q + 'x']; P[q + 'y'] = keep[q + 'y']; this.layout(); P[q + 'x'] = ((q === 'l' ? INPV.cx : INPV.jx) - bx) / V.cw; P[q + 'y'] = ((q === 'l' ? INPV.cy : INPV.jy) - by) / V.ch; },

  // ------------------------------------------------------------- gamepad (standard mapping), polled once per frame
  poll() {
    if (!INPV.padOn && INPV.probe-- > 0) return; INPV.probe = 90; let G = null; try { for (const q of navigator.getGamepads ? navigator.getGamepads() : []) if (q && q.connected) { G = q; break; } } catch (e) {} if (!G) { INPV.padOn = 0; INPV.nav = 0; this.src('gp', 0); return; } INPV.padOn = 1;
    const B = i => G.buttons[i] && (G.buttons[i].pressed || G.buttons[i].value > .5), x = G.axes[0] || 0, y = G.axes[1] || 0, ax = Math.abs(x); let b = 0;
    if (B(14) || x < -.35) b |= IN.L; if (B(15) || x > .35) b |= IN.R; if (B(12) || y < -.5) b |= IN.U; if (B(13) || y > .55 && ax < y * .8) b |= IN.D; if (B(13) || y > .55 && ax < y * .8 && !B(14) && !B(15)) { if (!B(14) && !B(15)) b &= ~(IN.L | IN.R); }
    if (B(0)) b |= IN.J; if (B(2) || B(1) || B(5) || B(7)) b |= IN.A; if (B(3) || B(4) || B(6)) b |= IN.F;
    const nav = b & 15 | (B(0) ? 16 : 0) | (B(1) ? 32 : 0) | (B(9) ? 64 : 0) | (B(4) ? 128 : 0) | (B(5) ? 256 : 0), was = INPV.nav || 0, ed = nav & ~was; INPV.nav = nav; if (nav) this.use('pad');
    if (UI.active()) {
      const k = nav & 1 ? 'L' : nav & 2 ? 'R' : nav & 4 ? 'U' : nav & 8 ? 'D' : ''; if (k && k !== INPV.repK) { INPV.rep = .32; UI.nav(k); } else if (k && (INPV.rep -= V.dt) <= 0) { INPV.rep = .11; UI.nav(k); } INPV.repK = k;
      if (ed & 16) UI.nav('ok'); else if (ed & 32) UI.nav('back'); else if (ed & 64) UI.nav('pause'); else if (ed & 128) UI.nav('pgl'); else if (ed & 256) UI.nav('pgr'); INPV.mask = b & ~15; return;
    }
    if (ed & 64) { Game.pause(); INPV.mask = b; return; }
    if (INPV.mask === -1) INPV.mask = b & ~15; INPV.mask &= b; this.src('gp', b & ~INPV.mask);          // buttons still held from a menu do not leak into the game
  },

  // ------------------------------------------------------------- haptics
  buzz(p) { try { const n = performance.now(), d = p.length ? p.reduce((a, b) => a + b, 0) : p; if (d < (INPV.bzT || 0) - n) return; INPV.bzT = n + d; if (Save.d.opts.haptic && navigator.vibrate && this.kind === 'touch' && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (e) {} },
  haptic(e) {
    const t = e.t, p = t === 'land' ? e.v > 335 && 12 : t === 'fever' ? e.on && [14, 30, 14, 30, 24] : t === 'thud' && !e.big || t === 'kill' && e.how === 'stomp' ? 0 : t === 'coin' ? e.n >= 10 && [8, 20, 10] : t === 'box' ? 8 : INPHAP[t]; if (p) this.buzz(p);
  },
};
