// ============================================================================
// main.js : game state machine, fixed-step loop with interpolation, rewards
// ============================================================================
const Game = {
  mode: 'boot', W: null, id: null, acc: 0, last: 0, paused: false, rec: [], ghost: null, ghostT: 0, snapCam: 1, tape: null, tapeI: 0, wonT: 0, sent: 0,
  boot() {
    Save.load(); V.q = clamp(Save.d.opts.q || 1, .4, 1); initView(document.getElementById('cv')); Input.init(); UI.init(); applyOpts();
    addEventListener('resize', () => { resizeView(); this.snapCam = 1; Input.layout(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.pause(); AU.suspend(); Save.write(); } else { this.last = 0; AU.resume(); } });
    addEventListener('pagehide', () => Save.write()); addEventListener('blur', () => Input.clear());
    UI.go('title'); requestAnimationFrame(t => this.frame(t));
  },
  start(id) {
    if (!STAGES[id]) return; this.id = id; const s = Save.st(id), as = Save.d.opts.assist;
    this.W = newWorld(id, { relics: s.r, maxHp: as ? 5 : 3, assist: as }); this.acc = 0; this.paused = false; this.snapCam = 1; this.sent = 0; this.wonT = 0; this.rec = []; this.ghost = Save.d.opts.ghost ? Save.ghost(id) : null; this.tape = null; this.tapeI = 0;
    Save.d.last = id; Save.write(); CH.clear(); FX.reset(); Hero.reset(); Input.clear(); HUD.reset && HUD.reset(this.W); this.mode = 'play'; Input.show(true);
    AU.music(this.track()); AU.mood({ fever: 0, combo: 0, paused: 0 });
    keepAwake();
  },
  track() { const W = this.W, D = W.L.def; if (W.arena === 1) return D.id === '8-4' ? 'final' : 'boss'; const a = areaAt(W, W.P.x).def; return THEMES[a.theme || D.theme].music; },
  pause() { if (this.mode === 'play' && !this.paused && this.W && this.W.state === 'play') { this.paused = true; Input.clear(); Input.show(false); AU.mood({ paused: 1 }); UI.pause(true); } },
  resume() { if (!this.paused) return; this.paused = false; this.last = 0; this.acc = 0; Input.clear(); Input.show(true); AU.mood({ paused: 0 }); UI.pause(false); keepAwake(); },
  retry() { this.bank(); UI.pause(false); this.start(this.id); },
  checkpoint() { UI.pause(false); this.paused = false; this.last = 0; Input.show(true); AU.mood({ paused: 0 }); const P = this.W.P; if (P.st !== 'dead') { die(this.W, 'reset'); } },
  quit() { UI.pause(false); this.paused = false; this.bank(); this.W = null; Input.show(false); UI.go('map'); },
  // coins and relics are kept even if you leave or die
  bank() { const W = this.W; if (!W) return; const s = Save.st(this.id), c = W.coinsGot - this.sent; if (c > 0) { Save.d.coins += c; Save.d.earned += c; this.sent = W.coinsGot; } s.r |= W.relics; Save.write(); },
  finish() {
    const W = this.W, id = this.id, s = Save.st(id), ms = Math.round(W.time * 1000), old = { t: s.t, s: s.s, r: s.r, medal: Save.medal(id) };
    if (W.out.warp) { Save.unlock(W.out.warp); Save.d.secrets[id] = 1; this.bank(); this.W = null; Input.show(false); Save.d.last = W.out.warp; Save.write(); UI.toast('Warped to world ' + W.out.warp[0]); UI.go('map', { from: id, to: W.out.warp }); return; }
    const timeBonus = Math.max(0, Math.round((PAR[id][2] * 1.3 - W.time) * 50)); W.score += timeBonus;
    const best = !s.t || ms < s.t; if (best) { s.t = ms; Save.setGhost(id, this.rec); } s.s = Math.max(s.s, W.score); s.k = Math.max(s.k || 0, W.best); s.d = (s.d || 0) + W.deaths; const first = !s.c; s.c = 1;
    const st = Save.d.stats; st.deaths += W.deaths; st.kills += W.kills; st.time += ms / 1000; st.combo = Math.max(st.combo, W.best);
    const nx = Save.next(id), un = []; if (nx && Save.unlock(nx)) un.push(nx); let sec = null; if (W.out.secret) { sec = W.L.def.secretTo || null; Save.d.secrets[id] = 1; if (sec && Save.unlock(sec)) un.push(sec); }
    if (id === '8-4') Save.d.done = 1; const medal = Save.medal(id, ms), bonus = (first ? 25 : 0) + (medal > old.medal ? [0, 10, 25, 50][medal] : 0); W.coinsGot += bonus; const got = W.relics; this.bank();
    const r = { id, name: W.L.def.name, ms, best, old, medal, score: W.score, combo: W.best, coins: W.coinsGot, bonus, relics: s.r, newRelics: got & ~old.r, deaths: W.deaths, first, unlocked: un, secret: sec, next: W.out.secret && sec ? sec : nx, timeBonus, par: PAR[id] };
    this.W = null; Input.show(false); UI.results(r);
  },
  frame(ts) {
    requestAnimationFrame(t => this.frame(t));
    let dt = this.last ? (ts - this.last) / 1000 : 1 / 60; this.last = ts; const raw = dt; dt = Math.min(dt, .1);
    const k = Math.round(dt * HZ); if (k > 0 && Math.abs(dt - k / HZ) < .0018) dt = k / HZ;      // absorb vsync jitter
    V.dt = dt; V.t += dt; Input.poll(); tune(raw, this.mode === 'play' && !this.paused);
    if (this.mode === 'play' && this.W) {
      if (!this.paused) this.tick(dt);
      if (this.W && this.mode === 'play') { const W = this.W, a = this.paused ? 1 : clamp(this.acc / DT, 0, 1); if (this.snapCam || !this.paused) camera(W, dt, a, this.snapCam); this.snapCam = 0; drawWorld(W, a, this.paused ? 0 : dt); this.drawGhost(W); HUD.draw(V.g, W, dt); }
    } else UI.frame(V.g, dt);
  },
  tick(dt) {
    const W = this.W; let sp = Save.d.opts.assist ? Save.d.opts.speed || 1 : 1; if (V.hs > 0) { V.hs -= dt; sp = .02; }
    this.acc += dt * sp; let n = 0;
    while (this.acc >= DT && n++ < 14) {
      const b = this.tape ? this.tape[this.tapeI++] || 0 : Input.take(); stepWorld(W, b); this.acc -= DT;
      if (W.moved && W.state === 'play' && Math.floor(W.time * 10) > this.rec.length / 2 && this.rec.length < 12000) this.rec.push(W.P.x, W.P.y);
      if (W.ev.length) { const ev = W.ev; W.ev = []; for (const e of ev) this.event(e, W); if (this.W !== W) return; }
    }
    if (n >= 14) this.acc = 0;
    FX.update(V.hs > 0 ? dt * .25 : dt, W); AU.mood({ fever: W.fever > 0 ? 1 : 0, combo: W.combo, over: W.P.over > 0 ? 1 : 0, under: W.P.swim, low: W.P.hp === 1 ? 1 : 0 });
    if (W.state === 'win') { this.wonT += dt; if (this.wonT > (W.out.warp ? .5 : 2.1)) this.finish(); }
  },
  event(e, W) {
    if (e.t === 'box' || e.t === 'brick') tileChanged(W, Math.floor(e.x / T), Math.floor((e.y + (e.t === 'box' ? 2 : 0)) / T));
    if (e.t === 'respawn' || e.t === 'warped') { this.snapCam = 1; if (e.t === 'respawn') { CH.clear(); FX.reset(); Hero.reset(); this.bank(); } AU.music(this.track()); }
    if (e.t === 'bossStart' || e.t === 'bossDead') AU.music(e.t === 'bossStart' ? this.track() : 'none');
    if (e.t === 'relic' || e.t === 'check') this.bank();
    FX.event(e, W); Hero.event(e, W); HUD.event(e, W); AU.event(e, W); if (Save.d.opts.haptic) Input.haptic(e);
  },
  drawGhost(W) { const G = this.ghost, i = Math.floor(W.time * 10); if (!G || !W.moved || W.state !== 'play' || i * 2 + 3 >= G.length) return; const f = W.time * 10 - i, x = lerp(G[i * 2], G[i * 2 + 2], f), y = lerp(G[i * 2 + 1], G[i * 2 + 3], f); worldXf(V.g); if (Hero.ghost) Hero.ghost(V.g, x, y); },
};
function applyOpts() { const o = Save.d.opts; AU.setMute(!!o.mute); AU.setVol(o.music, o.sfx); V.noShake = !o.shake; const q = { ultra: 1, high: .75, battery: .5 }[o.quality]; const nq = q || clamp(o.q || 1, .4, 1); if (Math.abs(nq - V.q) > .01) { V.q = nq; resizeView(); Game.snapCam = 1; } V.fx = o.quality === 'battery' ? 1 : 2; Input.layout(); }
// adaptive resolution: if this phone can't hold its refresh rate, trade pixels for smoothness
const TU = { n: 0, slow: 0, min: 1 };
function tune(dt, on) {
  if (!on || Save.d.opts.quality !== 'auto' || dt > .1 || document.hidden) { TU.n = TU.slow = 0; TU.min = 1; return; }
  if (TU.n > 20) TU.min = Math.min(TU.min, Math.max(dt, 1 / 125)); TU.n++; if (TU.n > 30 && dt > TU.min * 1.6) TU.slow++;
  if (TU.n >= 260) { if (TU.slow > 65 && V.q > .45) { V.q = Math.max(.45, V.q - .17); Save.d.opts.q = V.q; Save.write(); resizeView(); if (V.q < .6) V.fx = 1; } TU.n = TU.slow = 0; TU.min = 1; }
}
let wl = null; function keepAwake() { try { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(l => { wl = l; }).catch(() => {}); } catch (e) {} }
if (typeof window !== 'undefined') window.EMBER = { Game, V, Save, Input, UI, IN, STAGES, STAGE_IDS, EN, get W() { return Game.W; }, stepWorld, newWorld, givePower, _: { Tiles, DRAW, V, THEMES, FX, Hero, Sky, AU, HUD, ARENAS, spawn, areaAt, drawWorld, spr, SKINS, TRAILS, PAR, resizeView } };
Game.boot();
