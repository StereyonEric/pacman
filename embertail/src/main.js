// ============================================================================
// main.js : game state machine, fixed-step loop with interpolation, rewards
// ============================================================================
// a rehearsal for each stage, spread over its first second or two: sprites get painted now, not when they are first needed
const WARM2 = { check: [{ st: 1 }], brazier: [{ st: 1 }], relic: [{ ghost: 1 }], letter: [0, 1, 2, 3, 4].map(i => ({ i })), foe: [1, 2, 3, 4, 5].map(st => ({ st, tm: .3 })) };       // the other faces of a thing, drawn once each
function* warmUp(W) {
  const seen = new Set(), P = W.P, as = (e, k, f) => { if (seen.has(k)) return 0; seen.add(k); const { x, y } = P, ow = W.state, vx = V.x, vy = V.y, n = V.lights.length; P.x = clamp(e.x, 0, W.w * T); P.y = e.y; V.x = P.x - V.vw / 2; V.y = P.y - V.vh / 2; try { f(); } catch (q) {} finally { P.x = x; P.y = y; V.x = vx; V.y = vy; W.state = ow; lightsWarm(n); } return 1; };   // rooms may have lands of their own: stand where the thing is
  for (const c of ['#ffffff', '#fff0b0', '#ffb52e', '#ffcf6a', '#ffb45a', '#ffc05a', '#ffb02e', '#ffb84a', '#ff9a5a', '#ffd23f', '#ffe9a0', '#fff0a0', '#ffc040', '#ffb04a', '#ffa040']) glowSpr(c); yield; const far = e => Math.abs(e.x - P.x) + Math.abs(e.y - P.y), E = W.ents.map(e => [far(e), e]).sort((a, b) => a[0] - b[0]), n = E.findIndex(q => q[0] > 900), all = function* (L) { for (const [, e] of L) {      // what stands nearest first
    const d = DRAW[e.t], K = EN[e.t].kind, a = areaAt(W, e.x), th = a.def.theme || W.L.def.theme; if (!d || K === 'boss') continue; const o = (z, n) => d(NOG, { ...e, id: e.t === 'portal' ? e.id : -1 - seen.size, aw: 1, ...z }, W, e.x, e.y, W.t + (n || 0));
    if (as(e, [e.t, th, e.n, e.r, e.w, e.h, e.g, e.d, e.secret, e.t === 'sign' ? e.id : e.t === 'portal' ? e.name : ''].join(), () => o())) yield; const more = WARM2[e.t] || (K === 'foe' || K === 'haz' ? WARM2.foe : 0); if (more && as(e, e.t === 'brazier' ? e.t + th + e.g : e.t, () => { for (const z of more) o(z, 1); })) yield;
  } };
  yield* all(n < 0 ? E : E.slice(0, n));
  const pw = new Set(['berry', W.L.def.power, ...Object.values(W.L.boxes)]); for (const [t, l] of [['spark', [{}]], ['item', [...pw].filter(k => k && k !== 'auto' && k !== 'coin' && k !== 'multi').map(k => ({ k }))], ['shot', ['plasma', 'frost'].filter(k => pw.has(k)).map(k => ({ k, vx: 200 }))], ['core', W.L.arena ? [{}] : []]])      // what will be thrown in later
    for (const z of l) { try { DRAW[t](NOG, { t, id: -999, x: P.x, y: P.y, w: EN[t].w, h: EN[t].h, vx: 0, vy: 0, tm: 1, dir: 1, ...z }, W, P.x, P.y, W.t); } catch (q) {} yield; }
  yield* FX.warm(W); yield* Tiles.tour(W); if (n >= 0) yield* all(E.slice(n)); for (let c = 0, h = CN / 2; c < W.w; c += CN) for (let r = 0; r < W.h; r += CN) if (!CH.has(c / CN + ',' + r / CN)) {
    const k = areaAt(W, c * T + 80).def.theme || W.L.def.theme, m = seen[k] = (seen[k] || 0) + 1; if (m > 3) Tiles.warm(W, c, r, CN); else for (let q = 0; q < 4; q++) { const a = c + (q >> 1) * h, b = r + (q & 1) * h; Tiles.warm(W, c, r, CN, a, b, a + h - 1, b + h - 1); yield; } yield; }      // the first blocks of a land bring most of its pictures: in quarters
  yield* HUD.warm(); while (CH.size + CHP.length < 20) { const c = mkCanvas(CN * T * V.s, CN * T * V.s); c.getContext('2d').clearRect(0, 0, 9, 9); CHP.push(c); yield; }      // room for the land to come
}
// Game.run is a side mode (ui/x_modes.js) or null for the journey. A mode builds its own worlds under the id 'run'; whatever happens there touches the purse only:
// no stage record, relic, letter, medal, ghost, road, statistic or feat. run = {sp, world(), began(W), step(W), event(e,W), won(W), keep(W), quit(W), hud(g,W,dt)}
const Game = {
  run: null, mode: 'boot', W: null, id: null, acc: 0, last: 0, paused: false, rec: [], ghost: null, ghostT: 0, away: 0, snapCam: 1, tape: null, tapeI: 0, wonT: 0, warm: null, vs: 1 / 60, miss: 0, ev: 0, sent: 0,
  boot() {
    landDefaults(); Save.load(); V.q = clamp(Save.d.opts.q || 1, .4, 1); initView(document.getElementById('cv')); Input.init(); UI.init(); applyOpts(); if (typeof modesBoot !== 'undefined') modesBoot();
    addEventListener('resize', () => { resizeView(); this.snapCam = 1; Input.layout(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.pause(); this.keep(); AU.suspend(); } else { this.last = 0; if (!viewAlive()) V.lost = 1; this.sync(); AU.resume(); } });
    V.cv.addEventListener('contextlost', () => this.pause());
    addEventListener('pagehide', () => this.keep()); addEventListener('blur', () => { this.away = 1; Input.clear(); this.pause(); }); addEventListener('storage', e => { if (e.key === SKEY) this.sync(); });
    UI.go('title'); requestAnimationFrame(t => this.frame(t));
  },
  start(id) {
    const M = id === 'run' ? this.run : null; if (!STAGES[id] || id === 'run' && !M) return; if (!M) this.run = null; Save.sync(); retune(); ageCaches(); this.id = id; const s = M ? { r: 0 } : Save.st(id), as = Save.d.opts.assist; this.had = s.r; this.fv = 0;
    this.W = M ? M.world() : newWorld(id, { relics: s.r, maxHp: as ? 5 : 3, assist: as, charms: this.worn() }); this.acc = 0; this.paused = false; this.snapCam = 1; this.sent = 0; this.wonT = 0; this.rec = []; this.ghost = !M && Save.d.opts.ghost ? Save.ghost(id) : null; this.tape = null; this.tapeI = 0;
    if (!M) { Save.d.last = id; Save.write(); } clearChunks(); FX.reset(); V.hs = V.trauma = V.flash = 0; Hero.reset(); Input.clear(); HUD.reset && HUD.reset(this.W); if (M) { delete Save.d.stages.run; M.began(this.W); } this.mode = 'play'; Input.show(true);
    AU.music(this.track()); AU.mood({ fever: 0, combo: 0, paused: 0 });
    this.warm = warmUp(this.W); keepAwake(); if (UIZ.rot || this.away && !document.hasFocus()) this.pause();                        // the phone was turned upright, or the focus went elsewhere, while the stage opened
  },
  worn() { const ch = {}; for (const c of Save.d.worn) ch[c] = 1; return ch; },
  // a mode leads the hero into another world without stopping: every cache that belongs to the old one lets go
  swap(W, cut) { this.W = W; clearChunks(); ageCaches(); this.warm = warmUp(W); if (cut) { this.acc = 0; this.snapCam = 1; FX.reset(); Hero.reset(); HUD.reset(W); delete Save.d.stages.run; this.sent = 0; this.wonT = 0; } AU.music(this.track()); },
  track() { const W = this.W, D = W.L.def; if (this.id === 'run' && this.run && this.run.kind === 'endless' && W.arena !== 1) return 'endless'; if (W.arena === 1) return ['boss' + D.id, D.id === '8-4' ? 'final' : '', isDeep(D.id) || nOf(D.id) === 4 || D.world > DEEPW ? 'boss' + D.world : ''].find(k => k && AUD[k]) || 'boss'; const a = areaAt(W, W.P.x).def; return THEMES[a.theme || D.theme].music; },
  pause() { if (this.mode === 'play' && !this.paused && this.W && this.W.state === 'play') { this.paused = true; Input.clear(); Input.show(false); AU.mood({ paused: 1 }); UI.pause(true); keepAwake(0); } },
  resume() { if (!this.paused) return; this.paused = false; this.last = 0; this.acc = 0; Input.clear(); Input.show(true); AU.mood({ paused: 0 }); UI.pause(false); keepAwake(); },
  retry() { this.bank(); UI.pause(false); this.start(this.id); },
  checkpoint() { UI.pause(false); this.paused = false; this.last = 0; Input.show(true); AU.mood({ paused: 0 }); keepAwake(); const P = this.W.P; if (P.st !== 'dead') { die(this.W, 'reset'); } },
  // leaving after the last blow on a boss: that win counts
  quit() { UI.pause(false); this.paused = false; if (this.run && this.id === 'run') { this.bank(); this.run.quit(this.W); return; } if (this.W && bossWon(this.W)) { winStage(this.W, 0, 1); this.finish(); return; } this.bank(); this.W = null; Input.show(false); UI.go('map'); },
  // coins and relics are kept even if you leave or die
  bank() { const W = this.W; if (!W) return; Save.sync(); const c = W.coinsGot - this.sent; if (c > 0) { Save.d.coins += c; Save.d.earned += c; this.sent = W.coinsGot; } if (this.id !== 'run') Save.st(this.id).r |= W.relics; Save.write(); },
  // the page may be about to go away: a stage that is already won (or a boss that has taken the last blow) counts now, otherwise keep what was picked up
  keep() { const W = this.W; if (W && this.id === 'run') { this.bank(); this.run.keep(W); return; } if (W && W.state !== 'win' && bossWon(W)) { UI.pause(false); this.paused = false; winStage(W, 0, 1); } if (W && W.state === 'win') this.finish(); else this.bank(); },
  sync() { if (Save.sync()) { applyOpts(); if (this.mode !== 'play' && !UIZ.stack.length && !UIZ.wipe && !['results', 'ending', 'grand'].includes(this.mode)) UI.redraw(); } },
  finish() {
    if (this.id === 'run') { this.bank(); this.run.won(this.W); return; }
    Save.sync(); const W = this.W, id = this.id, s = Save.st(id), ms = Math.round(W.time * 1000), old = { t: s.t, s: s.s, k: s.k || 0, r: this.had, medal: Save.medal(id) };                 // relics are banked the moment they are touched: compare with what was there at the start
    if (W.out.warp) { Save.unlock(W.out.warp); Save.d.secrets[id] = 1; this.bank(); this.W = null; Input.show(false); Save.d.last = W.out.warp; Save.write(); if (typeof Feats !== 'undefined') Feats.check(); UI.toast('Warped to world ' + wOf(W.out.warp)); UI.go('map', { from: id, to: W.out.warp }); return; }
    const timeBonus = Math.max(0, Math.round((PAR[id][2] * 1.3 - W.time) * 50)); W.score += timeBonus;
    const timed = !W.out.secret, best = timed && (!s.t || ms < s.t); if (best) { s.t = ms; Save.setGhost(id, this.rec); } s.s = Math.max(s.s, W.score); s.k = Math.max(s.k || 0, W.best); s.d = (s.d || 0) + W.deaths; const first = !s.c; s.c = 1;
    const st = Save.d.stats; st.deaths += W.deaths; st.kills += W.kills; st.time += ms / 1000; st.combo = Math.max(st.combo, W.best);
    const nx = Save.next(id), un = []; for (const n of nextOf(id).slice().reverse()) if (Save.unlock(n)) un.push(n); if (W.glyphs === 31) s.g = 1; let sec = null; if (W.out.secret) { sec = W.L.def.secretTo || null; Save.d.secrets[id] = 1; if (sec && Save.unlock(sec)) un.push(sec); }
    if (un.length) Save.d.last = un[un.length - 1]; else if (first) Save.d.last = Save.onward(id); if (id === '8-4') Save.d.done = Math.max(1, Save.d.done); if (id === '16-8') Save.d.done = 2; const medal = timed ? Save.medal(id, ms) : 0, bonus = (first ? 25 : 0) + (medal > old.medal ? [0, 10, 25, 50][medal] : 0); W.coinsGot += bonus; const got = W.relics; this.bank();
    const r = { id, to: Save.d.last, name: W.L.def.name, ms, best, timed, old, medal, score: W.score, combo: W.best, fever: this.fv, coins: W.coinsGot, bonus, relics: s.r, newRelics: got & ~old.r, deaths: W.deaths, first, unlocked: un, secret: sec, glyphs: W.glyphs, next: W.out.secret && sec ? sec : nx, timeBonus, par: PAR[id] };
    if (typeof Feats !== 'undefined') r.feats = Feats.finish(r, W);
    this.W = null; Input.show(false); UI.results(r);
  },
  frame(ts) {
    requestAnimationFrame(t => this.frame(t)); if (V.lost) { viewLost(); this.snapCam = 1; }
    let dt = this.last ? (ts - this.last) / 1000 : 1 / 60; this.last = ts; const raw = dt; dt = clamp(dt, 0, .1);
    // learn the screen's period; where it is a whole number of steps (120, 60, 40 Hz) absorb timestamp jitter, elsewhere (90, 100, 144 Hz) interpolate
    const m = Math.max(1, Math.round(raw / this.vs)); if (Math.abs(raw - m * this.vs) < this.vs * .25) { this.vs += (raw / m - this.vs) * .04; this.miss = 0; } else if (raw < .1 && ++this.miss > 5) { this.vs = Math.max(raw, .002); this.miss = 0; }
    const u = Math.round(this.vs * HZ), k = Math.round(raw / this.vs) * u, even = k > 0 && Math.abs(this.vs - u / HZ) < .0003 && Math.abs(dt - k / HZ) < .0035; if (even) dt = k / HZ;
    V.dt = dt; V.t += dt; Input.poll(); tune(raw, this.mode === 'play' && !this.paused);
    if (this.mode === 'play' && this.W) {
      if (!this.paused) this.tick(dt, even);
      if (this.W && this.mode === 'play') {
        const W = this.W, a = this.paused ? 1 : clamp(this.acc / DT, 0, 1), cut = this.snapCam; if (cut || !this.paused) camera(W, dt, a, cut === 1); this.snapCam = 0;       // 2: only the number of pixels changed, the view stays where it is
        drawWorld(W, a, this.paused ? 0 : dt); this.drawGhost(W); if (this.id === 'run') this.run.hud(V.g, W, dt); else HUD.draw(V.g, W, dt);
        if (cut) this.last = 0;                        // a new view may take a while to paint: do not make up for that time
        else if (this.warm && !this.paused) { const t0 = performance.now(), ms = W.t < .15 ? 6 : V.dt > .012 ? 3 : 1.5; try { do if (this.warm.next().done) { this.warm = null; break; } while (performance.now() - t0 < ms); } catch (x) { this.warm = null; } }
      }
    } else UI.frame(V.g, dt);
  },
  tick(dt, even) {
    const W = this.W, M = this.id === 'run' ? this.run : null; let sp = (Save.d.opts.assist ? Save.d.opts.speed || 1 : 1) * (M ? M.sp : 1); if (V.hs > 0) { V.hs -= dt; sp = .02; }
    this.ev = even && sp === 1 ? this.ev + 1 : 0; if (this.ev > 20) this.acc += (DT * .96 - this.acc) * .1;   // on a steady screen show the newest step, not the one before it (8 ms less lag)
    this.acc += dt * sp; let n = 0;
    while (this.acc >= DT && n++ < 14) {
      const b = this.tape ? this.tape[this.tapeI++] || 0 : Input.take(); stepWorld(W, b); this.acc -= DT;
      if (!M && W.moved && W.state === 'play' && Math.floor(W.time * 10) > this.rec.length / 2 && this.rec.length < 12000) this.rec.push(W.P.x, W.P.y);
      if (W.ev.length) { const ev = W.ev; W.ev = []; for (const e of ev) this.event(e, W); if (this.W !== W) return; }
      if (M && M.step(W)) return;
    }
    if (n >= 14) this.acc = 0;
    FX.update(V.hs > 0 ? dt * .25 : dt, W); AU.mood({ fever: W.fever > 0 ? 1 : 0, combo: W.combo, over: W.P.over > 0 ? 1 : 0, under: W.P.swim, low: W.P.hp === 1 && !W.P.pow && W.P.over <= 0 && W.state === 'play' && !bossWon(W) ? 1 : 0 });
    if (W.state === 'win') { this.wonT += dt; if (this.wonT > (W.out.warp ? .5 : 2.1)) this.finish(); }
  },
  event(e, W) {
    if (e.t === 'box' || e.t === 'brick') tileChanged(W, Math.floor(e.x / T), Math.floor((e.y + (e.t === 'box' ? 2 : 0)) / T));
    if (e.cells) for (const i of e.cells) tileChanged(W, i % W.w, Math.floor(i / W.w));
    if (e.t === 'respawn' || e.t === 'warped' || e.t === 'bubble' && e.far || (e.t === 'portal' || e.t === 'echo') && (e.far || Math.abs(e.y - e.fy) > 240 || areaAt(W, e.x) !== areaAt(W, e.fx))) { this.snapCam = 1; retune(); if (e.t === 'respawn') { clearChunks(); FX.reset(); Hero.reset(); this.bank(); } AU.music(this.track()); }
    if (e.t === 'bossStart' || e.t === 'bossDead') AU.music(e.t === 'bossStart' ? this.track() : 'none');
    if (this.id !== 'run') {
      if (e.t === 'relic' || e.t === 'check' || e.t === 'letter' && e.all) { if (W.glyphs === 31) Save.st(this.id).g = 1; }
      if (e.t === 'relic' || e.t === 'check') this.bank(); if (e.t === 'fever' && e.on) { this.fv++; Save.d.stats.fever++; }
      if (typeof Feats !== 'undefined') Feats.event(e, W);
    } else { if (e.t === 'check') this.bank(); this.run.event(e, W); if (this.W !== W) return; }
    FX.event(e, W); Hero.event(e, W); HUD.event(e, W); AU.event(e, W); if (Save.d.opts.haptic) Input.haptic(e);
  },
  drawGhost(W) { const G = this.ghost, i = Math.floor(W.time * 10); if (!G || !W.moved || W.state !== 'play' || i * 2 + 3 >= G.length) return; const f = W.time * 10 - i, x = lerp(G[i * 2], G[i * 2 + 2], f), y = lerp(G[i * 2 + 1], G[i * 2 + 3], f); worldXf(V.g); if (Hero.ghost) Hero.ghost(V.g, x, y); },
};
function applyOpts() { const o = Save.d.opts; AU.setMute(!!o.mute); AU.setVol(o.music, o.sfx); V.noShake = !o.shake; { const b = o.quality === 'ultra' ? 3 : 0; if (b !== V.big) { V.big = b; resizeView(); } } const b = Math.min(devicePixelRatio || 1, 3), q = { ultra: 1, high: Math.max(.75, Math.min(1, 1 / b)), battery: Math.max(.5, Math.min(1, .7 / b)) }[o.quality];      // a plain screen (one pixel per pixel) stays sharp on High
  setQ(q || clamp(o.q || 1, .4, 1)); Input.layout(); }
function setQ(q) { if (Math.abs(q - V.q) > .01) { V.q = q; resizeView(); Game.snapCam ||= 2; } V.fx = Save.d.opts.quality === 'battery' || V.q < .55 ? 1 : 2; TU.n = TU.want = TU.ok = 0; }
// adaptive resolution: trade pixels for smoothness only while that helps, change them only when the screen is dark (stage start, respawn, door), and give them back.
// A verdict takes 2.2 s of play at any speed (at least 30 pictures); a really slow screen goes down two notches at once.
const TU = { n: 0, w: 0, slow: 0, sum: 0, best: 1, d: 1, run: 0, want: 0, was: 0, a0: 0, ok: 0, need: 5, up: 0, hold: 0, pr: 0, tried: 0 };
function tune(dt, on) {
  const U = TU; if (dt > 0 && dt < .1) { U.best = Math.min(U.best, Math.max(dt, U.d, 1 / 125)); const d = U.d; U.d = dt; U.run = Math.abs(dt - d) < .0012 ? U.run + 1 : 0; }
  if (!on || Save.d.opts.quality !== 'auto' || dt > .35 || document.hidden) { U.n = U.w = 0; return; }
  if (U.hold && U.run > 90 && dt < .02) U.best = dt;       // an even 60 that fewer pixels did not cure is the display's own choice (battery saver, heat)
  if (!U.n) { U.w += dt; if (U.w < .5) return; U.w = U.slow = U.sum = 0; } U.n++; U.sum += dt; if (dt > U.best * 1.6 || dt > .0225) U.slow++;
  if (U.sum < 2.2 || U.n < 30) return; const r = U.slow / U.n, avg = U.sum / U.n; U.n = 1; U.slow = U.sum = 0;
  if (r > .25) { const lo = (devicePixelRatio || 1) < 1.5 ? .7 : .49;      // a plain screen has no pixels to spare
    U.ok = 0; if (U.pr && V.q > .99) { const same = avg < U.pr * 1.15; U.pr = 0; if (same) { U.hold = 1; return; } }      // the sharp picture was tried once more and is no slower: keep it
    if (U.was && V.q < U.was - (lo > .6 ? .25 : .3) && avg > U.a0 * .85) { U.want = U.was; U.was = 0; U.hold = 1; }      // two notches down and no faster: not the pixels' fault
    else if (!U.hold && V.q > lo + .01) { if (!U.was) { U.was = V.q; U.a0 = avg; } if (U.up) { U.up = 0; U.need = Math.min(U.need * 4, 320); } U.want = Math.max(lo, V.q - (avg > .04 ? .34 : .17)); }
    else if (lo > .6 && !U.hold && !U.tried && V.q < .99) { U.tried = 1; U.pr = avg; U.was = 0; U.want = 1; }      // a soft picture left over from an earlier visit, and still slow: see once whether pixels are to blame at all
    if (U.want && avg > .025) retune();                    // under 40 fps: do not wait for a quiet moment
  } else { U.was = U.want = U.pr = 0; if (++U.ok > 20) U.hold = 0; }
}
function retune() {
  const U = TU; if (Save.d.opts.quality !== 'auto') return; let q = U.want; if (!q && U.ok >= U.need && V.q < .99) { q = Math.min(1, V.q + .17); U.up = 1; } if (!q) return; const w = U.was; setQ(q); U.was = w; Save.d.opts.q = V.q; Save.write();
}
// the screen stays on while a stage runs, and may sleep again on menus and the pause screen
let wl = null, wlOn = 0; function keepAwake(on = 1) { wlOn = on; try { if (!on) { if (wl) wl.release().catch(() => {}); wl = null; return; } if (wl && !wl.released || !navigator.wakeLock || document.hidden) return; navigator.wakeLock.request('screen').then(l => { if (wlOn && !(wl && !wl.released)) wl = l; else l.release().catch(() => {}); }).catch(() => {}); } catch (e) {} }
if (typeof window !== 'undefined') window.EMBER = { nextOf, wOf, nOf, isDeep, stageLabel, Game, V, Save, Input, UI, IN, STAGES, STAGE_IDS, EN, get W() { return Game.W; }, stepWorld, newWorld, givePower, _: { Tiles, DRAW, V, THEMES, FX, Hero, Sky, AU, HUD, ARENAS, spawn, areaAt, drawWorld, spr, SKINS, TRAILS, PAR, resizeView, SPR, CH, CHP, ...(typeof modesBoot !== 'undefined' ? { dailyPlan, dailyDone, dailyRun, dailyStreak, endlessRun, rushRun, runStretch, runCompile, CHUNKS } : {}) } };
Game.boot();
