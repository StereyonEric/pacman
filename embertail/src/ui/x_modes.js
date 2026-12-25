// ============================================================================
// ui/x_modes.js : side modes. Endless Ember, Daily Trial, Boss Rush.
// A mode is Game.run (see main.js): it builds worlds under the id 'run' and keeps its results in Save.d.rec
// (whole numbers only): eScore eDist eRuns eLand · dDay dStk dTop dN (won: last day, days in a row, longest row, total) dTry dBest (tried: day, best) dOn dSt (the trial of day dOn: stage number + 1, 0 = road) · rN rT rH (Boss Rush: foes, ms, hits) · cN cI cT cH cF cC cM (a round that waits: foes in it, next foe, ms, hits, falls, coins, which foes: one bit each)
// ============================================================================
const MOD_INFO = { glass: ['Glass', 'One heart, no more'], moon: ['Moonlight', 'You weigh half as much'], turbo: ['Tailwind', 'You run faster'], dark: ['Lights Out', 'Only embers and lanterns glow'] };
// what a camp can offer. Charms look as they do on the garland (ui/x_charms.js); the short line is for reading while you run
const BOON_INFO = {
  keeper: 'Combos hold longer', blaze: 'Fever burns 3 s longer', kindle: 'Fever fills faster', luck: 'Every 4th coin counts twice', claw: 'Slide down walls slowly', feather: 'Fall more slowly', cushion: 'Pits cost no heart',
  grip: 'Keep your power through one hit', tail: 'Dash twice in the air', quake: 'Pounds hit much wider', magnet: 'Coins come to you', fur: 'One more heart', wind: 'Stand up once more', heal: 'All hearts back', purse: '40 coins at once',
};
const boonC = k => { const c = typeof chmOf !== 'undefined' && chmOf(k); return c ? c.c : k === 'heal' ? ['#ffd0c0', '#ff5a6e', '#7a1030'] : ['#fff0b0', '#e8a020', '#7a3a08']; };
const boonName = k => { const c = typeof chmOf !== 'undefined' && chmOf(k); return c ? c.name : k === 'heal' ? 'Warm Soup' : k === 'purse' ? 'Coin Purse' : k; };
const BOONA = {
  heal(g) { g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(4, 16); g.lineTo(28, 16); g.bezierCurveTo(28, 24, 23, 28, 16, 28); g.bezierCurveTo(9, 28, 4, 24, 4, 16); g.closePath(); g.lineWidth = 4; g.strokeStyle = HUDINK; g.stroke(); g.fillStyle = hudLin(g, 0, 15, 0, 28, '#ffffff', '#ffd0a0'); g.fill(); for (const x of [11, 17, 23]) { g.beginPath(); g.moveTo(x, 13); g.bezierCurveTo(x - 4, 10, x + 3, 7, x - 1, 3); g.lineWidth = 4.4; g.strokeStyle = HUDINK; g.stroke(); g.lineWidth = 2.2; g.strokeStyle = '#fff'; g.stroke(); } },
  purse(g) { HUDA.coin(g); },
};
for (const k in BOON_INFO) HUDA['boon_' + k] = g => { const [a, b, d] = boonC(k), A = BOONA[k] || typeof CHMA !== 'undefined' && CHMA[k]; uiDisc(g, HUDINK, 16, 16, 15.4); const r = g.createRadialGradient(12, 10, 1, 16, 16, 14); r.addColorStop(0, a); r.addColorStop(.55, b); r.addColorStop(1, d); g.fillStyle = r; g.beginPath(); g.arc(16, 16, 13.4, 0, TAU); g.fill(); g.save(); g.translate(16, 16); g.scale(.62, .62); g.translate(-16, -16); if (A) A(g); else { hudStarP(g, 16, 17, 12, 5); g.fillStyle = '#fff'; g.fill(); } g.restore(); };
const landName = k => (THEMES[k] || {}).name || '';
const runCnt = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const runNum = n => Math.round(n).toLocaleString('en');
const runRec = (k, v) => { const R = Save.d.rec; if (!(R[k] >= v)) { R[k] = Math.round(v); return 1; } return 0; };
const runHearts = () => ({ maxHp: Save.d.opts.assist ? 5 : 3, assist: Save.d.opts.assist });
const bossList = () => STAGE_IDS.filter(id => STAGES[id] && STAGES[id].boss && (Save.d.stages[id] || {}).c && rushDef(id)).sort((a, b) => wOf(a) * 10 + nOf(a) - wOf(b) * 10 - nOf(b));
const clearedN = () => STAGE_IDS.filter(id => (Save.d.stages[id] || {}).c).length;

// ---------------------------------------------------------------- drawing: gate, gifts, the flag of the best run
FX_EV.boon = (e, W, P) => { const c = boonC(e.k)[1]; fxFlash(.2, c); hitstop(.06); fxRing(e.x, e.y, 6, 60, 5, c, .45, { lay: 1 }); fxRing(e.x, e.y, 4, 34, 4, '#ffffff', .3, { lay: 1 }); fxShape({ k: 'aura', x: P.x + 5, y: P.y + 15, l: .8, r: 16, col: c, lay: 0 }); fxB(18, fxK('star4', c), e.x, e.y, 0, 3.14, 40, 190, { l: .8, s0: 1, dr: 2, vr: 4, lay: 1 }); };
FX_EV.egate = (e, W) => { const c = themeOf(W).glow || '#ffe08a'; fxFlash(.62, '#fff6d8'); shake(.16); for (let i = 0; i < 3; i++) fxAt(i * .07, () => fxRing(e.x, e.y - 10, 8, 120 + i * 50, 7 - i * 2, i & 1 ? '#ffffff' : c, .5, { lay: 1 })); fxB(24, [fxK('star4', c), fxK('line', '#fff0b0')], e.x, e.y - 12, 0, 1.2, 80, 340, { l: .6, s0: 1.1, dr: 2, dir: 0, lay: 1 }); };
DRAW.egate = (g, e, W, x, y, t) => {
  const cx = x + 8, by = y + e.h, used = e.st ? 1 : 0, col = used ? '#b9a8d8' : '#ffcf6a', S = spr('egate', 64, 84, q => {
    q.translate(32, 82); q.lineCap = q.lineJoin = 'round'; const arch = r => { q.beginPath(); q.moveTo(-r, 0); q.lineTo(-r, -46); q.arc(0, -46, r, Math.PI, 0); q.lineTo(r, 0); };
    arch(22); q.lineWidth = 12; q.strokeStyle = '#1d0a22'; q.stroke(); q.lineWidth = 8.4; q.strokeStyle = hudLin(q, 0, -72, 0, 0, '#ffe9b0', '#e79a4a', '#8a4a3a'); q.stroke(); q.lineWidth = 2; q.strokeStyle = 'rgba(255,255,255,.5)'; arch(24.4); q.stroke();
    for (const s of [-1, 1]) { q.beginPath(); q.roundRect(s * 22 - 8, -7, 16, 8, 2.5); q.fillStyle = '#b06a42'; q.fill(); q.lineWidth = 2; q.strokeStyle = '#1d0a22'; q.stroke(); } hudStarP(q, 0, -69, 8.5, 4); q.lineWidth = 4; q.strokeStyle = '#1d0a22'; q.stroke(); q.fillStyle = '#fff3a6'; q.fill();
  });
  if (!used) { glow(g, cx, by - 40, 60 + Math.sin(t * 3) * 4, col, .55); light(cx, by - 40, 150, '#ffd890', 1); const V0 = spr('egatev', 40, 70, q => { q.beginPath(); q.moveTo(1, 70); q.lineTo(1, 20); q.arc(20, 20, 19, Math.PI, 0); q.lineTo(39, 70); q.closePath(); q.fillStyle = hudLin(q, 0, 0, 0, 70, 'rgba(255,255,240,.95)', 'rgba(255,214,120,.75)', 'rgba(255,150,70,.35)'); q.fill(); }); g.globalAlpha = .62 + Math.sin(t * 2.6) * .14; g.drawImage(V0.cv, cx - 20, by - 68, 40, 70); g.globalAlpha = 1; for (let i = 0; i < 7; i++) { const q = (t * .45 + i / 7) % 1; g.globalAlpha = Math.sin(q * Math.PI); uiDisc(g, '#fffbe0', cx + Math.sin(i * 2.4 + t) * 14, by - 4 - q * 58, 1.3); } g.globalAlpha = 1; }
  g.drawImage(S.cv, cx - 32, by - 82, 64, 84);
};
DRAW.boon = (g, e, W, x, y, t) => {
  const took = W.boon, mine = took === e.k, cx = x + 9, cy = y + 9 + Math.sin(t * 2.2 + x) * 1.5, c = boonC(e.k)[1]; e.fd = took ? Math.min(1, (e.fd || 0) + V.dt * (mine ? 6 : 2)) : 0; if (e.fd >= 1) return; g.globalAlpha = 1 - e.fd;
  g.strokeStyle = 'rgba(29,10,34,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy - 13); g.lineTo(cx, cy - 26); g.stroke(); const B = spr('boonb', 26, 18, q => { q.translate(13, 17); q.beginPath(); q.moveTo(0, -1); q.bezierCurveTo(-15, -4, -11, -15, 0, -15); q.bezierCurveTo(11, -15, 15, -4, 0, -1); q.fillStyle = hudLin(q, 0, -15, 0, 0, '#fff3c8', '#ff9a5a'); q.fill(); q.lineWidth = 1.8; q.strokeStyle = '#1d0a22'; q.stroke(); }); g.drawImage(B.cv, cx - 13, cy - 42, 26, 18);
  glow(g, cx, cy, 34 + Math.sin(t * 4) * 3, c, .75); light(cx, cy, 80, c, 1); const S = spr('boon' + e.k, 32, 32, q => HUDA['boon_' + e.k](q)), z = 24 * (1 + (mine ? e.fd * .8 : 0)); g.drawImage(S.cv, cx - z / 2, cy - z / 2, z, z); g.globalAlpha = 1;
};

// ---------------------------------------------------------------- what every mode shares
const runBlank = () => ({ cv: mkCanvas(1, 1), w: 1, h: 1, u: 1e9 });
const RUNBASE = {
  sp: 1, name: '', began() { HUDZ.goal = this.sub || ''; }, step() { return 0; }, event() {}, keep() {}, won() { this.quit(Game.W); }, quit() { this.leave(); UI.go('modes'); }, leave() { Game.W = null; Input.show(false); },
  // the ordinary HUD without relics and stage clock; the mode's own numbers go where the clock was
  hud(g, W, dt) {
    const o = Save.d.opts, tm = o.timer, c = HUDV.c, k = 'irelic021', was = (hudScale(), c.get(k)); o.timer = 0; c.set(k, this.bl || (this.bl = runBlank())); try { HUD.draw(g, W, dt); } finally { o.timer = tm; if (was) c.set(k, was); else c.delete(k); }
    if (Game.paused || W.state === 'win') return; g.setTransform(HUDV.R, 0, 0, HUDV.R, 0, 0); g.globalAlpha = clamp(HUDZ.intro * 3 - .2, 0, 1); this.info(g, W, HUDV.W - V.sa.r / HUDV.k - 122, V.sa.t / HUDV.k + 22, dt); g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0);
  }, info() {},
  acts: [['retry', 'replay', 'Start over']], stats() { return ''; },
  ask() { return ''; },          // ask('quit' | 'retry'): what would be lost by leaving or starting over: then the pause menu asks first
  pauseHtml() {
    const ask = k => (this.ask(k) ? 'ask:' : '') + k;
    return `<div class="ovl dimmed pause fadein"><div class="panel menu in"><div class="row" style="margin-bottom:.75em"><div class="h h1">Paused</div></div><div class="grid2">${uiBtn('resume', 'play', 'Resume', 'pri wide def big')}${this.acts.map(a => uiBtn(a[0] === 'retry' ? ask('retry') : a[0], a[1], a[2])).join('')}${uiBtn('open:layout', Input.kind === 'touch' ? 'hand' : 'keyb', 'Controls')}${uiBtn('open:settings', 'gear', 'Settings')}${uiBtn(ask('quit'), 'flag', this.quitTxt || 'Leave', 'ghost')}<div class="row">${uiBtn('mute', uiOpts().mute ? 'mute' : 'sound', '', 'round ghost', 'aria-label="Mute"')}${uiCanFull() ? uiBtn('full', 'full', '', 'round ghost', 'aria-label="Fullscreen"') : ''}</div></div></div>
      <div class="col in" style="gap:.7em;animation-delay:.06s"><div class="dim h" style="font-size:1em">${this.name}</div>${this.stats()}</div></div>`;
  },
};
const runStat = (img, txt) => `<div class="stat">${img}${txt}</div>`;
// a name and what it does, floating over a gift while the hero is near
function runTag(g, W, e) {
  const d = Math.abs(W.P.x - e.x), a = clamp((230 - d) / 60, 0, 1) * (1 - (e.fd || 0)); if (a <= 0 || W.boon) return; const z = V.s * V.zoom / HUDV.R, x = (e.x + 9 - V.x) * z, y = (e.y - 40 - V.y) * z, I = [boonName(e.k), BOON_INFO[e.k]], b = Math.max(hudWid(I[0], 15), hudWid(I[1], 11)) + 24;
  g.globalAlpha = a; const S = hudS('tag' + Math.round(b), b, 40, q => { q.fillStyle = 'rgba(24,9,34,.86)'; q.beginPath(); q.roundRect(1, 1, b - 2, 38, 12); q.fill(); q.lineWidth = 1.5; q.strokeStyle = 'rgba(255,214,160,.6)'; q.stroke(); }); g.drawImage(S.cv, x - b / 2, y - 40, b, 40); hudText(g, I[0], x, y - 27, 15, 'gold', .5); hudText(g, I[1], x, y - 11, 11, 'w', .5); g.globalAlpha = 1;
}

// ============================================================================
// Endless Ember
// ============================================================================
function endlessRun(o = {}) {
  return Object.assign(Object.create(RUNBASE), {
    kind: 'endless', name: 'Endless Ember', quitTxt: 'End the run', acts: [['retry', 'replay', 'New run']], o, mods: o.mods || {}, W: null,
    world() {
      if (Game.W && Game.W === this.W) this.keep(Game.W); this.seed = o.seed || this.fixed || 'e' + Math.floor(Math.random() * 1e9).toString(36); this.n = 0; this.base = 0; this.top = 0; this.sp = runSpeed(0); this.bk = 0; this.nx = null; this.done = 0; this.flag = 0; this.pay = null; this.old = { s: Save.d.rec.eScore || 0, m: Save.d.rec.eDist || 0 }; this.x0 = 0;
      const q = runStretch(this.seed, 0, this.no(), this.mod()); this.land = q.land; return this.W = this.make(q, runHearts());
    },
    no(own) { const m = this.mods; return { ...own, ...m.glass && { fur: 1, heal: 1 }, ...m.moon && { feather: 1 } }; },      // gifts that would do nothing under the rules of the day, or break them (one heart, no more)
    mod() { return this.mods.moon ? 'moon' : this.mods.turbo ? 'turbo' : ''; },
    make(q, h) { const L = runCompile(q.def); L.def.name = o.day ? 'Daily Trial' : 'Endless Ember'; if (this.mods.dark) runDark(L); const W = newWorld(L, { ...h, mods: this.mods }); this.gx = L.ents.find(e => e.t === 'egate' && !e.st).x + 8; return W; },
    began(W) { this.x0 = W.P.x + 5; HUDZ.goal = o.day ? this.sub : this.old.m ? `Your best: ${runNum(this.old.m)} m` : 'How far can one ember run?'; },
    ask() { return !o.day && this.dist() >= 300 ? `You are ${runNum(this.dist())} m into this run. Its best marks are kept, but the run itself ends here.` : ''; },
    dist() { return Math.floor(this.top); }, score(W) { return W.score + this.dist() * 10; },
    step(W) {
      const P = W.P, m = this.base + (P.x + 5 - this.x0) / T; if (m > this.top) { this.top = m; if (!this.flag && !o.day && this.old.m > 20 && m > this.old.m) { this.flag = 1; HUD.say('Further than ever!', 'relic', 'gold', 2.4); AU.sfx('star', { n: 3 }); } }
      if (this.bk !== this.n && P.x > this.x0 + 6 * T) { this.bk = this.n; Game.bank(); }      // the coins of the last stretch are safe, a moment after the gate
      if (o.day && !this.pay && this.dist() >= o.goal) { this.pay = dailyDone(o, 1, this.dist()); HUD.say('Trial passed! Run on as far as you like', 'relic', 'gold', 3.2); AU.sfx('star', { n: 4 }); }      // counts at once, whatever happens now
      if (P.st === 'dead' && P.sT > 1) { this.end(W); return 1; } return 0;
    },
    event(e, W) {
      if (e.t === 'boon') { HUD.say(`${boonName(e.k)}: ${BOON_INFO[e.k].toLowerCase()}`, 'boon_' + e.k, 'w', 2.6); AU.sfx('power', { k: 'berry' }); }
      if (e.t === 'egate') this.next(W);
    },
    // the camp is quiet: build the next stretch there, one piece per frame
    prep(W, all) {
      const N = this.nx || (this.nx = { k: 0 }); if (N.k === 0) { N.q = runStretch(this.seed, this.n + 1, {}, this.mod()); N.k = 1; if (!all) return; }
      if (N.k === 1) { const g = this.gx; N.W = this.make(N.q, { maxHp: W.maxHp, assist: W.assist }); N.gx = this.gx; this.gx = g; N.k = 2; if (!all) return; }
      if (N.k === 2) { const S = skySet(N.q.land); if (S.done) N.k = 3; else { skyWork(S, 1.5); S.first = 1; } }
      // the ground you will see on the first frame beyond the gate, one piece per frame like any other ground
      else if (N.k === 3 && !all) { if (!N.ch) { N.ch = new Map(); N.s = V.s; } if (N.ch.size >= 10 || N.s !== V.s) { N.k = 4; return; } const i = N.ch.size, x = i >> 1, y = 1 - (i & 1), z = CN * T, cv = CHP.pop() || mkCanvas(z * V.s, z * V.s), g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(V.s, V.s); g.translate(-x * z, -y * z); Tiles.chunk(g, N.W, x * CN, y * CN, CN); N.ch.set(x + ',' + y, { cv, u: V.t }); }
    },
    next(W) {
      this.prep(W, 1); const N = this.nx, B = N.W, own = W.ch, two = runBoons(this.seed, this.n + 1, this.no(own)); this.base += (this.gx - this.x0) / T; let i = 0; for (const e of B.ents) if (e.t === 'boon') e.k = two[i++];
      const dx = runCarry(W, B); this.x0 = B.P.x + 5 - (W.P.x + 5 - this.gx); this.gx = N.gx; this.nx = null; this.n++; this.land = N.q.land; this.W = B; this.sp = runSpeed(this.n); AU.sfx('warp');
      V.x0 += dx; V.tx += dx; V.x += dx; for (let k = 0; k < fxN; k++) fxA[k].x += dx; for (const L of [fxO, HR.dots, HR.hist]) for (const q of L) q.x += dx; for (const q of fxT) if (q.k !== 'w') q.x += dx; for (const k of ['x', 'lx']) if (HR[k] !== undefined) HR[k] += dx; HR.ok = 0;
      Game.swap(B); if (N.ch && N.s === V.s) for (const [k, c] of N.ch) { c.u = V.t; CH.set(k, c); } HUD.say(`${landName(this.land)}`, 'flame', 'gold', 2.2); this.keep(B);
    },
    hud(g, W, dt) {
      if (!Game.paused && W.P.x > this.gx - 42 * T) this.prep(W);
      if (!o.day && !this.flag && this.old.m > 20) { const x = this.x0 + (this.old.m - this.base) * T; if (x > V.x - 20 && x < V.x + V.vw / V.zoom + 20) { worldXf(g); const S = spr('runflag', 44, 90, q => { q.strokeStyle = 'rgba(29,10,34,.8)'; q.lineWidth = 4; q.beginPath(); q.moveTo(4, 4); q.lineTo(4, 90); q.stroke(); q.strokeStyle = '#ffe9b0'; q.lineWidth = 2; q.stroke(); q.beginPath(); q.moveTo(5, 5); q.lineTo(40, 13); q.lineTo(5, 23); q.closePath(); q.fillStyle = '#ff5a6e'; q.fill(); q.lineWidth = 2; q.strokeStyle = '#1d0a22'; q.stroke(); hudStarP(q, 15, 13.5, 5, 2.3); q.fillStyle = '#fff3a6'; q.fill(); }); g.drawImage(S.cv, x - 4, (RUN_H - RUN_G) * T - 90, 44, 90); } }
      RUNBASE.hud.call(this, g, W, dt); if (Game.paused) return; g.setTransform(HUDV.R, 0, 0, HUDV.R, 0, 0); for (const e of W.ents) if (e.t === 'boon' && e.x > V.x - 40 && e.x < V.x + V.vw + 40) runTag(g, W, e); g.setTransform(1, 0, 0, 1, 0, 0);
    },
    info(g, W, x, y) {
      const goal = o.goal, m = this.dist(); hudText(g, ' m', x, y, 17, 'gold', 1); hudNum(g, runNum(m) + (goal ? ' / ' + goal : ''), x - 24, y + .5, 19, goal && m >= goal ? 'gold' : 'w', 1); hudNum(g, runNum(this.score(W)), x, y + 21, 13, 'dim', 1); let i = 0; for (const k in W.ch) if (BOON_INFO[k]) { hudIcon(g, 'boon_' + k, x - 10 - i % 6 * 23, y + 43 + Math.floor(i / 6) * 23, 20); i++; }
    },
    stats() { const W = Game.W; return `<div class="h" style="font-size:1.75em;color:#fff">${landName(this.land)}</div>${runStat(uiIcon('flag'), runNum(this.dist()) + ' m')}${runStat(uiImg('relic'), runNum(this.score(W)))}${runStat(uiImg('coin'), W.coinsGot)}<div class="row" style="flex-wrap:wrap;max-width:14em">${Object.keys(W.ch).filter(k => BOON_INFO[k]).map(k => uiImg('boon_' + k)).join('')}</div>`; },
    // kept at every gate, on leaving and when the page goes away; the same run may be kept many times
    keep(W) { const R = Save.d.rec; if (o.day) { if (this.dist() > 5) dailyDone(o, 0, this.dist()); return; } if (!this.done && this.dist() > 5) { this.done = 1; R.eRuns = (R.eRuns || 0) + 1; } runRec('eScore', this.score(W)); runRec('eDist', this.dist()); runRec('eLand', this.n + 1); Save.write(); },
    quit(W) { this.end(W); },
    end(W) {
      Game.bank(); this.keep(W); const s = this.score(W), m = this.dist(), r = { kind: 'endless', run: this, th: this.land, title: o.day ? 'Daily Trial' : 'Endless Ember', head: o.day ? m >= o.goal ? 'Trial passed!' : 'Not yet' : m > this.old.m || s > this.old.s ? 'A new best!' : 'The ember rests', happy: o.day ? m >= o.goal : m > this.old.m || s > this.old.s, rows: [
        ['Distance', runNum(m) + ' m', o.day ? `Goal: ${o.goal} m` : m > this.old.m ? '!New best' : `Best: ${runNum(this.old.m)} m`], ['Score', runNum(s), o.day ? '' : s > this.old.s ? '!New best' : `Best: ${runNum(this.old.s)}`], ['Best combo', String(W.best), `${W.kills} foe${W.kills === 1 ? '' : 's'}`], ['Lands', String(this.n + 1), landName(this.land)], ['Coins', uiImg('coin') + W.coinsGot, '']], again: o.day ? 'Try again' : 'Run again' };
      if (o.day) dailyRows(o, m >= o.goal, this.pay || dailyDone(o, m >= o.goal, m), r); this.leave(); UI.go('runend', r);
    },
  });
}

// ============================================================================
// Boss Rush
// ============================================================================
// an unfinished round goes on with the foes it began with, also when more guardians are beaten meanwhile
const rushAll = () => STAGE_IDS.filter(id => STAGES[id] && STAGES[id].boss), rushMask = L => rushAll().reduce((m, id, i) => m + (L.includes(id) ? 2 ** i : 0), 0);
const rushList = () => { const L = bossList(), m = Save.d.rec.cM; if (!m) return L; const A = rushAll(), O = L.filter(id => Math.floor(m / 2 ** A.indexOf(id)) % 2); return O.length === Save.d.rec.cN ? O : L; };
const rushWaits = () => { const R = Save.d.rec; return R.cI > 0 && R.cN === rushList().length && R.cI < R.cN ? R.cI : 0; };      // the foe an unfinished round waits at
function rushRun() {
  return Object.assign(Object.create(RUNBASE), {
    kind: 'rush', name: 'Boss Rush', acts: [['restart', 'flag', 'This foe again'], ['retry', 'replay', 'New round']],
    world() {
      const R = Save.d.rec, go = this.begun ? 0 : rushWaits(); this.begun = 1; this.list = go ? rushList() : bossList(); this.i = go; this.time = go ? R.cT / 1000 : 0; this.hits = go ? R.cH : 0; this.falls = go ? R.cF : 0; this.coins = go ? R.cC : 0; this.kept = 0; if (!go) this.wait();
      this.old = Save.d.rec.rN === this.list.length ? Save.d.rec.rT : 0; return this.make(); },
    make() { const id = this.list[this.i], L = runCompile(rushDef(id)); L.def = { ...L.def, name: EN[L.def.boss].name || L.def.name }; for (const a of L.areas) if (a.name === 'main') a.def = L.def; const h = runHearts(); return newWorld(L, { ...h, relics: 7, charms: Game.worn() }); },
    began() { HUDZ.goal = `Foe ${this.i + 1} of ${this.list.length}`; },
    ask(k) { return this.i && k === 'retry' ? `${this.i} of ${this.list.length} foes are beaten already. This would begin the whole round again.` : ''; },
    // a round may take longer than a sitting: after every foe, on leaving and when the page goes away it is written down and waits there
    wait(W) { const R = Save.d.rec, on = this.i > 0 && this.i < this.list.length; R.cN = on ? this.list.length : 0; R.cM = on ? rushMask(this.list) : 0; R.cI = on ? this.i : 0; R.cT = on ? this.ms(W) : 0; R.cH = on ? this.bad(W) : 0; R.cF = on ? this.fall(W) : 0; R.cC = on ? this.coins + (W ? W.coinsGot : 0) : 0; Save.write(); },
    note(tot, hits) { const R = Save.d.rec, n = this.list.length, best = !(R.rN > n) && (R.rN !== n || !R.rT || tot < R.rT); if (best) { R.rN = n; R.rT = tot; R.rH = hits; } if (!this.kept) { this.kept = 1; R.rRuns = (R.rRuns || 0) + 1; } Save.write(); return best; },
    // the page goes away after the last blow: that foe is beaten, and after the last foe the round counts (his core would have been a few steps away)
    keep(W) {
      if (W.state !== 'win' && !bossWon(W)) { this.wait(W); return; } this.i++; this.wait(W); this.i--;
      if (this.i === this.list.length - 1) this.note(Math.round(this.ms(W) + (W.state === 'win' ? 0 : 4000) + this.bad(W) * 5000), this.bad(W));
    },
    quit(W) { this.keep(W); this.leave(); UI.go('modes'); },
    ms(W) { return Math.round((this.time + (W ? W.time : 0)) * 1000); }, bad(W) { return this.hits + (W ? W.hits : 0); }, fall(W) { return this.falls + (W ? W.deaths : 0); },
    won(W) {
      this.time += W.time; this.hits += W.hits; this.falls += W.deaths; this.coins += W.coinsGot; this.i++; this.wait(); if (this.i < this.list.length) { Game.swap(this.make(), 1); this.began(); return; }
      const n = this.list.length, tot = Math.round(this.ms() + this.hits * 5000), old = this.old, best = this.note(tot, this.hits) || !old || tot < old;
      const r = { kind: 'rush', run: this, th: landOf(this.list[n - 1]), title: 'Boss Rush', head: best && old ? 'A new best!' : `All ${n} beaten!`, happy: 1, rows: [['Clock', uiTime(this.ms()), `${n} foes`], ['Hits taken', String(this.hits), this.hits ? `+${this.hits * 5} s` : '!Untouched'], ['Result', uiTime(tot), best ? '!New best' : `Best: ${uiTime(old || R.rT)}`], ['Falls', String(this.falls), ''], ['Coins', uiImg('coin') + this.coins, '']], again: 'Once more' }; this.leave(); UI.go('runend', r);
    },
    info(g, W, x, y) { hudNum(g, uiTime(this.ms(W)), x, y + .5, 17, 'w', 1); hudText(g, `Foe ${this.i + 1}/${this.list.length}`, x - 76, y + 21, 13, 'gold', 1); hudText(g, runCnt(this.bad(W), 'hit'), x, y + 21, 13, this.bad(W) ? 'pink' : 'dim', 1); },
    stats() { const W = Game.W; return `<div class="h" style="font-size:1.75em;color:#fff">${uiEsc(W.L.def.name)}</div>${runStat(uiIcon('flag'), `Foe ${this.i + 1} of ${this.list.length}`)}${runStat(uiIcon('play'), uiTime(this.ms(W)))}${runStat(uiImg('heart'), `${runCnt(this.bad(W), 'hit')} · ${runCnt(this.fall(W), 'fall')}`)}<div style="font-size:.9em;max-width:15em;color:#e9dcf6;text-shadow:0 1px 3px #1d0a22,0 0 6px #1d0a22">Every hit adds 5 seconds. You can leave between two foes or in a fight: the round waits for you.</div>`; },
  });
}

// ============================================================================
// Daily Trial: the calendar is read here and nowhere else
// ============================================================================
// Won, lost and paid by calendar day of this device. A day "won" in the far future comes from a clock that was wrong: it does not block the trials until then (one day ahead is only a journey westwards)
const dayWon = day => { const w = Save.d.rec.dDay || 0; return w === day || w === day + 1; };
const dayNow = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const DAYMODS = [['glass'], ['moon'], ['turbo'], ['dark'], ['glass', 'dark'], ['moon', 'dark'], ['turbo', 'dark'], ['glass', 'moon'], ['glass', 'turbo']];
// the same for everybody: two days out of three a stage (the first of a shuffled list that you have cleared), otherwise, or for a young journey, an endless seed.
// Every stage is proven to be possible unhurt, so one heart and darkness fit anywhere; moonlight and tailwind only where DAILYOK says so (tools/endless.mjs --daily)
// The days of a block of 32 are drawn one after another from its first day on, so that neighbours differ: not the rules of yesterday, not a stage of the last seven days.
const dailyFits = (id, slot) => STAGES[id] && !STAGES[id].boss && (!slot || DAILYOK[id] && DAILYOK[id][slot - 1]);
function dailyPlan(day) {
  const seen = []; let p = null, was = -1;
  for (let d = day - (day % 32 + 32) % 32 - 1; d <= day; d++) {
    const R = runRng(runHash('day' + d)), a = R(); let mi = Math.floor(R() * DAYMODS.length); if (mi === was) mi = (mi + 1 + Math.floor(R() * (DAYMODS.length - 1))) % DAYMODS.length; was = mi;
    const mods = {}; for (const m of DAYMODS[mi]) mods[m] = 1; const slot = mods.moon ? 1 : mods.turbo ? 2 : 0, g = R(); let id = '';
    if (a < .67) { let b = Infinity; for (const q of STAGE_IDS) if ((Save.d.stages[q] || {}).c && dailyFits(q, slot) && !seen.includes(q)) { const h = runHash(d + q); if (h < b) { b = h; id = q; } } }
    seen.push(id); if (seen.length > 7) seen.shift(); p = { day: d, mods, slot, g, id, seed: 'day' + d };
  }
  const rc = Save.d.rec, { mods, slot, g } = p; if (rc.dOn === day) { const old = STAGE_IDS[(rc.dSt || 0) - 1] || ''; if (!old || dailyFits(old, slot)) p.id = old; }      // once begun, today's trial stays what it is, also when more stages are cleared meanwhile
  const id = p.id; p.pin = id ? STAGE_IDS.indexOf(id) + 1 : 0;
  if (id) { const q = (DAILYOK[id] || []).filter(x => x), t = slot ? DAILYOK[id][slot - 1] * 1.9 + 6 : q.length ? Math.min(...q) * 1.9 + 6 : 0; if (g < .4 && !mods.glass) { p.clean = 1; p.text = 'Finish without being hit'; } else { p.time = Math.ceil(Math.max(t, PAR[id][1] * (mods.dark ? 1.15 : 1.05)) / 5) * 5; p.text = `Finish within ${uiSec(p.time)}`; } }
  else { p.goal = (mods.glass ? 220 : 380) + Math.floor(g * 5) * 40; p.text = `Run ${p.goal} m in one life`; } return p;
}
const dailyStreak = day => { const R = Save.d.rec; return dayWon(day) || R.dDay === day - 1 ? R.dStk || 0 : 0; }, dailyPrize = n => 40 + 10 * Math.min(n, 11);
// write down a try (v: metres, or 1 for a stage that was won). The first win of a day pays; returns what it paid and the row of days
function dailyDone(p, ok, v) {
  const R = Save.d.rec, day = p.day; let c = 0; if (R.dTry !== day) { R.dTry = day; R.dBest = 0; } if (v > (R.dBest || 0)) R.dBest = Math.round(v);
  if (ok && !dayWon(day)) { R.dStk = R.dDay === day - 1 ? (R.dStk || 0) + 1 : 1; R.dDay = day; R.dN = (R.dN || 0) + 1; runRec('dTop', R.dStk); c = dailyPrize(R.dStk); Save.d.coins += c; Save.d.earned += c; } Save.write(); return { c, n: R.dStk || 1 };
}
function dailyRows(p, ok, q, r) { if (ok) r.rows.push(q.c ? ['Reward', uiImg('coin') + '+' + q.c, `!${q.n} day${q.n > 1 ? 's' : ''} in a row`] : ['Streak', String(q.n), dayNow() > p.day ? "Today's trial is waiting" : 'Come back tomorrow for the next one']); }
function dailyRun(p) {
  if (!p.id) { const R = endlessRun({ day: p.day, seed: p.seed, mods: p.mods, goal: p.goal }); R.name = 'Daily Trial'; R.day = p.day; R.sub = p.text; R.acts = [['retry', 'replay', 'Start over']]; return R; }
  return Object.assign(Object.create(RUNBASE), {
    kind: 'stage', name: 'Daily Trial', day: p.day, sub: p.text, acts: [['restart', 'flag', 'Checkpoint'], ['retry', 'replay', 'Start over']],
    world() { this.pay = null; this.told = 0; const L = trialLevel(p.id, p.mods), h = runHearts(), W = newWorld(L, { ...h, relics: 7, charms: Game.worn(), mods: p.mods }); W.ents = W.ents.filter(e => e.t !== 'relic' && e.t !== 'letter'); return W; },
    // won and written down at once, also when the page goes away during the celebration
    real: W => !W.out.warp && !W.out.secret, ok(W) { return this.real(W) && (p.clean ? !W.hits && !W.deaths : Math.round(W.time * 1000) <= p.time * 1000); }, keep(W) { if (W.state === 'win' && !this.pay) this.pay = dailyDone(p, this.ok(W), this.ok(W) ? 1 : 0); },
    // the goal is out of reach: say so once, instead of letting somebody run on for nothing
    step(W) { if (!this.told && W.state === 'play' && (p.clean ? W.hits || W.deaths : W.time > p.time)) { this.told = 1; HUD.say(p.clean ? 'Hit! Pause and start over for a new try' : 'Time is up. Pause and start over for a new try', 'flag', 'w', 3); } return 0; },
    won(W) {
      this.keep(W); const real = this.real(W), ms = Math.round(W.time * 1000), ok = this.ok(W), r = { kind: 'stage', run: this, th: landOf(p.id), title: 'Daily Trial', head: ok ? 'Trial passed!' : real ? 'Not yet' : 'That way does not count', happy: ok, rows: [['Stage', uiEsc(STAGES[p.id].name), stageLabel(p.id)], ['Time', uiTime(ms), p.time ? `Goal: ${uiTime(p.time * 1000)}` : ''], ['Hits taken', String(W.hits), p.clean ? 'Goal: none' : ''], ['Falls', String(W.deaths), ''], ['Coins', uiImg('coin') + W.coinsGot, '']], again: 'Try again' };
      dailyRows(p, ok, this.pay, r); this.leave(); UI.go('runend', r);
    },
    info(g, W, x, y) { const t = W.time; if (p.time) { const ok = t <= p.time; hudNum(g, uiTime(t * 1000), x, y + .5, 17, ok ? 'gold' : 'dim', 1); hudNum(g, '/ ' + uiSec(p.time), x, y + 21, 13, 'dim', 1); } else { const n = W.hits + W.deaths; hudText(g, n ? runCnt(n, 'hit') : 'Untouched', x, y, 16, n ? 'pink' : 'gold', 1); } },
    stats() { const W = Game.W; return `<div class="h" style="font-size:1.75em;color:#fff;max-width:11em">${uiEsc(STAGES[p.id].name)}</div><div class="gold">${p.text}</div>${runStat(uiIcon('play'), uiTime(W.time * 1000))}${runStat(uiImg('heart'), `${runCnt(W.hits, 'hit')} · ${runCnt(W.deaths, 'fall')}`)}${modeMods(p.mods)}`; },
  });
}

// ============================================================================
// screens
// ============================================================================
const modeMods = m => `<div class="mods">${Object.keys(m).map(k => `<span class="mod m_${k}" title="${MOD_INFO[k][1]}">${MOD_INFO[k][0]}</span>`).join('')}</div>`;
const modeOpen = { endless: () => clearedN() >= 3, daily: () => clearedN() >= 3, rush: () => bossList().length >= 2 };
uiS.modes = {
  fresh: () => modeOpen.daily() && !dayWon(dayNow()),       // the map marks the button while today's trial is still open
  music: 'map',
  html() {
    const R = Save.d.rec, day = dayNow(), p = this.plan = dailyPlan(day), done = dayWon(day), st = dailyStreak(day), nb = bossList().length, c = clearedN(), rw = nb >= 2 ? rushWaits() : 0;
    const card = (k, ic, t, sub, body, lock) => { const on = modeOpen[k](); return `<div class="panel mode in m-${k}${on ? '' : ' shut'}"><div class="ic1">${ic}</div><div class="h t">${t}</div><div class="sb">${on ? sub : lock}</div><div class="b">${on ? body : ''}</div>${on ? uiBtn('run:' + k, 'play', k === 'daily' && done ? 'Play again' : k === 'rush' && rw ? 'Continue' : 'Start', 'pri' + (k === (this.mine || 'endless') ? ' def' : '')) : uiBtn('back', 'lock', 'Locked', 'ghost')}</div>`; };
    return `<div class="scr modes fadein"><div class="top">${uiBtn('back', 'map', '', 'round ghost', 'aria-label="Map"')}<div class="h h1">Modes</div><div class="sp"></div><div class="pill">${uiImg('coin')}<span>${Save.d.coins}</span></div>${uiBtn('mute', uiOpts().mute ? 'mute' : 'sound', '', 'round ghost', 'aria-label="Mute"')}</div><div class="cards">
      ${card('endless', '<canvas class="mc" data-k="endless"></canvas>', 'Endless Ember', 'One life, new roads every time. Pick a gift at every camp.', R.eDist ? `<div class="kv"><span>Best run</span><b>${runNum(R.eDist)} m</b></div><div class="kv"><span>Best score</span><b>${runNum(R.eScore)}</b></div>` : '<div class="kv"><span>No run yet</span></div>', `Clear ${3 - c} more stage${3 - c === 1 ? '' : 's'} to open this`)}
      ${card('daily', '<canvas class="mc" data-k="daily"></canvas>', 'Daily Trial', `<b>${p.id ? `${stageLabel(p.id)} ${uiEsc(STAGES[p.id].name)}` : 'Endless road of the day'}</b><br>${Object.keys(p.mods).map(k => MOD_INFO[k][1]).join('. ')}.`, `${modeMods(p.mods)}<div class="kv"><span>${p.text}</span>${done ? '<b class="ok">Done</b>' : `<b>${uiImg('coin')}+${dailyPrize(st + 1)}</b>`}</div><div class="kv"><span>${!p.id && !done && R.dTry === day && R.dBest ? `Best today: ${runNum(R.dBest)} m` : 'Streak'}</span><b>${st} day${st === 1 ? '' : 's'}</b></div>`, `Clear ${3 - c} more stage${3 - c === 1 ? '' : 's'} to open this`)}
      ${card('rush', '<canvas class="mc" data-k="rush"></canvas>', 'Boss Rush', rw ? `<b>Your round waits: foe ${rw + 1} of ${R.cN}</b><br>${uiTime(R.cT)}, ${R.cH} hit${R.cH === 1 ? '' : 's'} so far` : `${nb} foes in a row, full hearts each time. A hit adds 5 seconds.`, R.rN ? `<div class="kv"><span>Best round</span><b>${uiTime(R.rT)}</b></div><div class="kv"><span>${R.rN} foes</span><b>${runCnt(R.rH || 0, 'hit')}</b></div>` : '<div class="kv"><span>No round yet</span></div>', `Beat ${2 - nb} more guardian${2 - nb === 1 ? '' : 's'} to open this`)}
    </div></div>`;
  },
  enter(d, root) { this.cv = [...root.querySelectorAll('.mc')]; this.day = this.plan.day; if (!d.again) this.back0 = d.from || ''; this.sec = 0; },
  back() { UI.go(this.back0 && uiS[this.back0] ? this.back0 : 'map'); }, at() { return this.from || [V.cw / 2, V.ch / 2]; },
  act(n, a, el) {
    if (n !== 'run') return; const k = a[0]; if (!modeOpen[k]()) { uiSfx('ui_no'); return 1; } if (el) { const b = el.getBoundingClientRect(); this.from = [b.left + b.width / 2, b.top + b.height / 2]; } uiSfx('ui_start');
    this.mine = k; if (k === 'daily' && dayNow() !== this.day) { UI.redraw(); UI.toast('A new day, a new trial'); return 1; } if (k === 'daily') { const R = Save.d.rec; R.dOn = this.day; R.dSt = this.plan.pin; Save.write(); } Game.run = k === 'endless' ? endlessRun() : k === 'daily' ? dailyRun(this.plan) : rushRun(); UI.play('run'); return 1;
  },
  frame(g, dt, T0) {
    if ((this.sec += dt) > 1) { this.sec = 0; if (dayNow() !== this.day && !UIZ.stack.length && !UIZ.wipe) { UI.redraw(); UI.toast('A new day, a new trial'); } }      // midnight
    const th = this.th || (this.th = landOf(Save.d.last) || 'vale'); try { Sky.menu(g, th, T0, T0 * 30); } catch (e) {} uiCss(g); uiShade(g, .5, 't'); uiHill(g, th, T0 * .5); uiShade(g, .45); uiEmbers(g, T0, 26);
    for (const c of this.cv || []) { const z = Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 2)), h = Math.round(c.clientHeight * Math.min(devicePixelRatio || 1, 2)); if (!z) continue; if (c.width !== z || c.height !== h) { c.width = z; c.height = h; } const q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, z, h); const k = h / 60; q.setTransform(k, 0, 0, k, z / 2, 0); modeArt[c.dataset.k](q, T0); }
  },
};
const modeArt = {
  endless(g, t) { for (let i = 0; i < 4; i++) { const x = 100 - (t * 46 + i * 50) % 200; uiDisc(g, '#1d0a22', x, 57, 17, 5.5); uiDisc(g, '#ffb35c', x, 56, 14.5, 3.6); } for (let i = 0; i < 5; i++) { const x = 100 - (t * 70 + i * 40) % 200; hudIcon(g, 'coin', x, 13 + Math.sin(i * 2) * 5, 11); } uiFox(g, 0, 54, 2.1, t, 'run', 1); },
  daily(g, t) { g.save(); g.translate(0, 31); const a = t * .25; for (let i = 0; i < 12; i++) { const q = i * TAU / 12 + a; g.strokeStyle = i & 1 ? '#ffb13f' : '#ffe58c'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(Math.cos(q) * 19, Math.sin(q) * 19); g.lineTo(Math.cos(q) * (i & 1 ? 24 : 27), Math.sin(q) * (i & 1 ? 24 : 27)); g.stroke(); } uiDisc(g, '#1d0a22', 0, 0, 16.5); uiDisc(g, '#ffcf4a', 0, 0, 14); uiDisc(g, '#ffe98a', -2, -3, 9); g.font = `900 15px ${HUDFONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#7a2c10'; g.fillText(String(new Date().getDate()), 0, 1); g.restore(); },
  rush(g, t) { const L = ['boss1', 'boss2', 'boss3']; void L; for (let i = -1; i < 2; i++) { g.save(); g.translate(i * 30, 31 + Math.sin(t * 2 + i) * 2); const z = .94; g.scale(z, z); g.translate(-16, -16); HUDA.boss(g, ['#7df0ff', '#ff6a72', '#ffd873'][i + 1]); g.restore(); } },
};
uiS.runend = {
  music: r => r.happy ? 'win' : 'map',
  html(r) {
    return `<div class="scr res runend" data-a="skip"><div class="panel in" style="position:relative"><div class="dim h" style="font-size:.95em">${r.title}</div><div class="h" style="font-size:1.75em;color:#fff;margin:.1em 0 .35em">${r.head}</div>${r.rows.map(q => `<div class="rw hid"><span>${q[0]}</span><b class="v">${q[1]}</b><div class="sp"></div>${q[2] ? q[2][0] === '!' ? `<span class="best">${q[2].slice(1)}</span>` : `<span class="hintt">${q[2]}</span>` : ''}</div>`).join('')}<div class="row rw hid" style="border:0;margin-top:.55em;gap:.6em">${uiBtn('again', 'replay', r.again, 'pri big def')}${uiBtn('games', 'flag', 'Games')}${uiBtn('tomap', 'map', 'Map')}</div></div></div>`;
  },
  enter(r, root) { this.r = r; this.t = r.seen ? 9 : 0; r.seen = 1; this.n = 0; this.rows = [...root.querySelectorAll('.rw')]; },
  back() { uiSfx('ui_ok'); UI.go('modes'); }, at() { return [V.cw * .17, V.ch * .7]; },
  act(n) { if (n === 'skip') { this.t = 9; return 1; } if (this.t < .5) return 1; if (n === 'again') { if (this.r.run.day && this.r.run.day !== dayNow()) { uiSfx('ui_ok'); UI.go('modes'); UI.toast('A new day, a new trial'); return 1; } uiSfx('ui_start'); Game.run = this.r.run; UI.play('run'); return 1; } if (n === 'games') { uiSfx('ui_ok'); UI.go('modes'); return 1; } if (n === 'tomap') { uiSfx('ui_ok'); UI.go('map'); return 1; } },
  frame(g, dt, T0) {
    const t = this.t += dt, k = INPV.k, W = V.cw, H = V.ch, th = this.r.th; try { Sky.menu(g, th, T0, T0 * 26); } catch (e) {} uiCss(g); uiShade(g, .35, 't'); uiHill(g, th, 3); uiShade(g, .5); const vis = Math.min(this.rows.length, Math.floor((t - .25) / .16) + 1); while (this.n < vis) { this.rows[this.n].classList.remove('hid'); if (this.n < this.rows.length - 1) uiSfx('tick', { p: this.n / 6 }); if (++this.n === this.rows.length) UI.focus(UI.first(), 1); }
    const fx = W * .165 + V.sa.l * .5, fy = H - 40 * k; glow(g, fx, fy - 56 * k, 190 * k, '#ff9a4a', .7); uiFox(g, fx, fy, Math.min(8 * k, (fx - V.sa.l) / 21), T0, this.r.happy ? 'win' : 'idle'); uiEmbers(g, T0, 30);
  },
};
// called once by main.js when everything is loaded
function modesBoot() {
  Object.defineProperty(STAGES, 'run', { value: { name: 'run' }, writable: true, configurable: true, enumerable: false });
  const P = uiO.pause, html = P.html, act = P.act; P.html = d => Game.run && Game.id === 'run' ? Game.run.pauseHtml() : html.call(P, d);
  P.act = function (n, a, el, ev) { if (n !== 'ask') return act ? act.call(this, n, a, el, ev) : 0; uiSfx('ui_ok'); const go = a[0]; UI.confirm(go === 'quit' ? 'Leave now?' : 'Start again?', Game.run.ask(go), go === 'quit' ? 'Leave' : 'Start again', () => UI.act(go, [], null)); return 1; };
}
