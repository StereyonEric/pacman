/* Bloomhollow Apiary — main.js
 * ---------------------------------------------------------------------------
 * Orchestration only: canvas & DPR handling, camera (home / overview framing
 * and the opening glide), pointer/touch/keyboard camera input, the simulation
 * loop, the render pipeline (calling each module's contract functions in
 * order), render throttling, the quality governor, history sampling and the
 * debug API used by tests. Every module call is guarded so one failing module
 * never takes the whole page down (errors are logged once and collected in
 * BH.debug.errors).
 *
 * Time stepping: each frame adds min(realDt, 0.25 s) × speed to an
 * accumulator and spends it in equal sub-steps of at most BH.MAX_STEP (so
 * motion stays smooth at any frame rate). If a frame can't afford every step
 * (step cap or ~20 ms budget) the rest is carried to the next frame, up to
 * half a second's worth; beyond that the garden runs slower than chosen and
 * BH.sim.effectiveSpeed (measured over ~1 s) says so. Real-time runs are not
 * bit-reproducible; BH.debug.fastForward always uses fixed MAX_STEP steps.
 *
 * Rendering is skipped when nothing can have changed: paused (or speed 0),
 * camera still, nobody asked for a frame (BH.requestRender()), no resize.
 * While a full-screen modal or veil covers the world (BH.UI.covering) the world
 * is redrawn at ~12 Hz at most. A conservative governor (BH.quality) watches
 * rAF-to-rAF intervals and steps quality down only when the median frame rate
 * stays well below 40 fps; ?quality=high|medium|low pins a level.
 */
(function () {
  'use strict';
  const BH = window.BH;
  const M = BH.math;
  const sim = BH.sim;
  const WORLD_W = BH.WORLD_W, WORLD_H = BH.WORLD_H;

  /** Module init order (dependencies first). tools/build.mjs cross-checks it against dev.html. */
  const INIT_ORDER = ['World', 'Env', 'Flowers', 'Hive', 'Bees', 'Life', 'Audio', 'UI'];
  /** Per-step simulation order. */
  const SIM_ORDER = ['Env', 'World', 'Flowers', 'Hive', 'Bees', 'Life'];
  /** Modules that contribute depth-sorted drawables. */
  const COLLECTORS = ['World', 'Flowers', 'Hive', 'Life'];
  /** Modules that may draw ground shadows (before drawables). */
  const SHADOWERS = ['World', 'Flowers', 'Hive', 'Life', 'Bees'];

  // ---- loop
  const MAX_FRAME_DT = 0.25;      // real seconds one frame may account for (longer gaps are dropped)
  const MAX_STEPS_FRAME = 240;    // sub-steps one frame may run…
  const SIM_BUDGET_MS = 20;       // …or this much JS time, whichever comes first
  const MAX_CARRY_S = 0.5;        // simulation debt carried to later frames (real seconds' worth)
  // ---- render throttling
  const IDLE_HEARTBEAT_S = 1;     // paused and idle: still redraw this often (cheap safety net)
  const COVERED_FRAME_S = 1 / 12; // world redraw interval while a modal / veil covers it
  // ---- camera framing
  const HOME_SPAN_W = 640, HOME_SPAN_H = 520;  // world area the home view tries to show in the free rect
  const HOME_ZOOM = [1.0, 1.3];   // home zoom range (≥ the cover zoom); large screens frame the same apiary
  const HOME_LIFT = 22;           // aim this far above the hive's base: its body sits at the centre
  const INTRO_HOLD_S = 2.0;       // opening: the whole garden while the loader fades…
  const INTRO_HOLD_MAX_S = 3.2;   // …held a little longer while caches for the glide warm up
  const INTRO_GLIDE_S = 3.5;      // …then a slow glide down to the apiary
  const WARM_START_S = 0.3;       // first warm pass once the first frames are out
  const WARM_DONE_MS = 4;         // a warm pass this cheap found nothing left to paint
  const WARM_TRIES = 14;          // passes per keyframe at most
  const STRIP_ZOOM = 1.0;         // Flowers draws plants from per-bed strips below this zoom
  const VIEW_GLIDE_S = 1.2;       // '0' / Home / toolbar toggle between the two framings
  // ---- quality governor
  const QUALITY_DPR = [2, 1.5, 1];            // canvas dpr cap per level
  const GOV_START_S = 8;          // let the opening settle before judging the frame rate
  const GOV_WINDOW_S = 4;         // rendered time per verdict
  const GOV_DOWN_FPS = 36;        // median below this (sustained) → one level down
  const GOV_UP_FPS = 57;          // median at/above this → try one level up (with back-off)
  const GOV_MIN_GAIN = 1.12;      // a step down must buy at least 12 % more fps to be kept
  const GOV_UP_WAIT_S = 20;       // first wait before trying a level up again (×3 after each failure)

  // ------------------------------------------------------------ debug & guard
  const timings = Object.create(null);
  const failCounts = Object.create(null);
  const debug = (BH.debug = {
    errors: [],
    /** EMA ms per call ('Mod.fn'; sim updates per sub-step) and per frame ('sim:Mod.update',
     *  'drawables'). JS time only: canvas raster/compositing happens outside these numbers. */
    timings,
    /** fps = rAF rate; renders = world redraws per second; frameMs/simMs/renderMs = JS ms per frame. */
    perf: { fps: 60, frameMs: 0, simMs: 0, renderMs: 0, steps: 0, renders: 60, effectiveSpeed: 1, quality: 0, frameIntervalMs: 16.7 },
  });

  function report(key, err) {
    const n = (failCounts[key] = (failCounts[key] || 0) + 1);
    if (n <= 3) console.error('[BH] ' + key + ' failed' + (n === 3 ? ' (further errors suppressed)' : ''), err);
    if (debug.errors.length < 200) debug.errors.push({ key, message: String((err && err.message) || err), stack: err && err.stack, t: sim.time });
  }

  /** 'Mod.fn' keys, built once (no string concatenation per call). */
  const keyCache = Object.create(null);
  function keyOf(mod, fn) {
    const km = keyCache[mod] || (keyCache[mod] = Object.create(null));
    return km[fn] || (km[fn] = mod + '.' + fn);
  }

  /** Call BH[mod][fn](...args) if it exists; time it; never throw. */
  function call(mod, fn, a, b, c, d) {
    const m = BH[mod];
    if (!m) return undefined;
    const f = m[fn];
    if (typeof f !== 'function') return undefined;
    const t0 = performance.now();
    let r;
    try { r = f.call(m, a, b, c, d); } catch (err) { report(keyOf(mod, fn), err); }
    const dt = performance.now() - t0;
    const key = keyOf(mod, fn);
    const prev = timings[key];
    timings[key] = prev === undefined ? dt : prev * 0.95 + dt * 0.05;
    return r;
  }
  BH.call = call;

  // ------------------------------------------------------------ canvas & view
  const canvas = document.getElementById('world');
  const mainCtx = canvas.getContext('2d', { alpha: false });
  let ctx = mainCtx;               // the render target (swapped only for the cache-warming pass)
  BH.canvas = canvas;
  BH.ctx = mainCtx;

  /** The view every draw function receives. Updated each frame. */
  const view = (BH.view = {
    cx: WORLD_W / 2, cy: WORLD_H / 2, // world point at the screen centre
    zoom: 1,                          // screen px per world unit (CSS px)
    w: 1, h: 1,                       // viewport size in CSS px
    dpr: 1,                           // device pixel ratio in use (capped at 2, lower when the governor steps down)
    scale: 1,                         // zoom * dpr = device px per world unit
    left: 0, top: 0, right: 0, bottom: 0, // visible world rect
    lod: 1,                           // 0 far (zoom < 0.75), 1 mid, 2 near (zoom >= 2)
    time: 0,                          // animation clock (s): advances with sim, frozen when paused
    realTime: 0,                      // wall clock (s), always advances
    dtReal: 0,                        // real seconds since last frame
    dtAnim: 0,                        // animation seconds since last frame
    frame: 0,
    inView(x, y, margin = 0) {
      return x >= this.left - margin && x <= this.right + margin && y >= this.top - margin && y <= this.bottom + margin;
    },
    worldToScreen(x, y) { return { x: (x - this.cx) * this.zoom + this.w / 2, y: (y - this.cy) * this.zoom + this.h / 2 }; },
    screenToWorld(x, y) { return { x: (x - this.w / 2) / this.zoom + this.cx, y: (y - this.h / 2) / this.zoom + this.cy }; },
  });

  function applyWorldTransform() {
    const s = view.zoom * view.dpr;
    ctx.setTransform(s, 0, 0, s, view.dpr * (view.w / 2 - view.cx * view.zoom), view.dpr * (view.h / 2 - view.cy * view.zoom));
  }
  function applyScreenTransform() { ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); }
  function resetCtxState() {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.filter = 'none';
    ctx.setLineDash([]);
  }
  BH.applyWorldTransform = applyWorldTransform;
  BH.applyScreenTransform = applyScreenTransform;

  let renderDirty = true;          // somebody asked for a frame (or the canvas was cleared)
  /** Ask for a redraw on the next frame (main skips rendering while paused and idle). */
  BH.requestRender = function () { renderDirty = true; };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, QUALITY_DPR[quality.level] || 2);
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    view.w = w; view.h = h; view.dpr = dpr;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    camera.updateLimits();
    BH.events.emit('resize', { w, h, dpr });   // the UI re-lays out first, so its safe rect is current
    if (BH.ready) {
      // Keep the home / whole-garden framing (maximise, restore, rotate). When the UI switches
      // layout (phone ⇄ tablet ⇄ desktop) its cards are still sliding into place, so the free
      // rect read now is transient: hold the camera where it is and let the settle pass glide
      // once, instead of jumping to a wrong frame and then gliding again.
      const mode = uiLayoutMode(), switched = mode !== null && layoutMode !== null && mode !== layoutMode;
      layoutMode = mode;
      if (!switched || camera.tween || !camera.view) camera.retarget(0);
      scheduleSettle();
    }
    renderDirty = true;
    watchDpr();
  }

  // ---- settling after a resize. The UI announces a changed free rect ('safeRect') only when it
  // differs from the last one it sent, so a quick there-and-back resize (wide → narrow → wide)
  // may never announce the settled rect. Check the framing again once the cards have settled.
  const SETTLE_MS = [300, 900];     // after the last resize
  const SETTLE_GLIDE_S = 0.45;      // short glide when the frame did move
  const SETTLE_TRACK_MS = 1000;     // a glide within this long of a resize follows the sliding cards
  let settleTimers = [], lastResizeAt = -1e9, layoutMode = null;
  /** The UI's layout mode ('wide' | 'medium' | 'narrow' — its data-layout attribute), or null. */
  function uiLayoutMode() {
    try { const el = document.querySelector('.bh-ui[data-layout]'); return el ? el.getAttribute('data-layout') : null; } catch (err) { return null; }
  }
  function scheduleSettle() {
    lastResizeAt = performance.now();
    for (const t of settleTimers) clearTimeout(t);
    settleTimers = SETTLE_MS.map((ms) => setTimeout(settleFrame, ms));
  }
  /** Re-frame the current named view if it no longer matches (short glide), or move a running
   *  glide's landing spot. No-op while following or after the viewer moved the camera. */
  function settleFrame() {
    if (!BH.ready || !camera.view || camera.following) return;
    if (camera.tween) { camera.retarget(0); return; }
    const fr = camera.view === 'overview' ? camera.overviewFrame() : camera.homeFrame();
    const off = Math.abs(fr.z - camera.zoom) > fr.z * 0.002 || Math.hypot(fr.x - camera.x, fr.y - camera.y) * fr.z > 1;
    if (off) { camera.retarget(SETTLE_GLIDE_S); renderDirty = true; }
  }
  function recentlyResized() { return performance.now() - lastResizeAt < SETTLE_TRACK_MS; }

  // Moving the window to a screen with another pixel ratio fires no 'resize' in every browser.
  let dprQuery = null, dprWatched = 0;
  function onDprChange() { resize(); }
  function watchDpr() {
    const d = window.devicePixelRatio || 1;
    if (!window.matchMedia || d === dprWatched) return;
    if (dprQuery) { if (dprQuery.removeEventListener) dprQuery.removeEventListener('change', onDprChange); else if (dprQuery.removeListener) dprQuery.removeListener(onDprChange); }
    dprWatched = d;
    dprQuery = window.matchMedia('(resolution: ' + d + 'dppx)');
    if (dprQuery.addEventListener) dprQuery.addEventListener('change', onDprChange);
    else if (dprQuery.addListener) dprQuery.addListener(onDprChange);
  }

  /** The canvas area the UI's docked cards leave free (CSS px); the whole viewport without a UI. */
  function safeArea() {
    const W = view.w, H = view.h;
    const out = { left: 0, top: 0, right: W, bottom: H };
    const U = BH.UI;
    if (!U || typeof U.safeRect !== 'function') return out;
    let r = null;
    try { r = U.safeRect(); } catch (err) { r = null; }
    if (!r || !Number.isFinite(r.left) || !Number.isFinite(r.top) || !Number.isFinite(r.right) || !Number.isFinite(r.bottom)) return out;
    const l = M.clamp(r.left, 0, W), t = M.clamp(r.top, 0, H), rr = M.clamp(r.right, 0, W), b = M.clamp(r.bottom, 0, H);
    if (rr - l < W * 0.25 || b - t < H * 0.2) return out;   // nonsense or a tiny window: use it all
    out.left = l; out.top = t; out.right = rr; out.bottom = b;
    return out;
  }
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function reducedMotion() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function uiCovering() { const U = BH.UI; return !!(U && (U.covering || (typeof U.isModalOpen === 'function' && U.isModalOpen()))); }

  // ------------------------------------------------------------------ camera
  const camera = (BH.camera = {
    x: WORLD_W / 2, y: WORLD_H / 2, zoom: 1,
    tx: WORLD_W / 2, ty: WORLD_H / 2, tz: 1,   // targets (smoothed toward)
    vx: 0, vy: 0,                             // pan inertia, world units / s
    minZoom: 0.4, maxZoom: 5,
    anchor: null,                             // {wx, wy, sx, sy} keeps a world point under the cursor while zooming
    tween: null,                              // see startTween
    following: null,                          // object with x, y (and optional z)
    dragging: false,
    /** 'home' (the apiary), 'overview' (whole garden), or null once the user moves freely. */
    view: null,
    /** Opening shot: {at} = view.realTime when the glide from the whole garden to the apiary starts. */
    intro: null,

    updateLimits() {
      // "cover" fit: the world always fills the viewport — no empty margins.
      this.minZoom = Math.max(view.w / WORLD_W, view.h / WORLD_H);
      this.maxZoom = Math.max(this.minZoom * 2, 5);
      this.tz = M.clamp(this.tz, this.minZoom, this.maxZoom);
      this.zoom = M.clamp(this.zoom, this.minZoom, this.maxZoom);
      this.clampTargets();
    },
    clampCenter(x, y, z) {
      const hw = view.w / (2 * z), hh = view.h / (2 * z);
      return {
        x: hw * 2 >= WORLD_W ? WORLD_W / 2 : M.clamp(x, hw, WORLD_W - hw),
        y: hh * 2 >= WORLD_H ? WORLD_H / 2 : M.clamp(y, hh, WORLD_H - hh),
      };
    },
    clampTargets() { const c = this.clampCenter(this.tx, this.ty, this.tz); this.tx = c.x; this.ty = c.y; },

    /** The world point the framings revolve around: the hive's body. */
    focusPoint() {
      const h = BH.layout && BH.layout.hive;
      return h ? { x: h.x, y: h.y - HOME_LIFT } : { x: WORLD_W / 2, y: WORLD_H / 2 };
    },
    /** Home framing: the apiary, centred in the canvas area the UI cards leave free. */
    homeFrame() {
      const s = safeArea();
      const sw = s.right - s.left, sh = s.bottom - s.top;
      let z = M.clamp(Math.min(sw / HOME_SPAN_W, sh / HOME_SPAN_H), HOME_ZOOM[0], HOME_ZOOM[1]);
      z = M.clamp(z, this.minZoom, this.maxZoom);
      const f = this.focusPoint();
      // put the focus at the free rect's centre (clamping may nudge it near a world edge)
      const c = this.clampCenter(f.x - ((s.left + s.right) / 2 - view.w / 2) / z, f.y - ((s.top + s.bottom) / 2 - view.h / 2) / z, z);
      return { x: c.x, y: c.y, z };
    },
    /** Overview framing: the whole garden (cover fit), leaning a little toward the hive. */
    overviewFrame() {
      const z = this.minZoom, f = this.focusPoint();
      const c = this.clampCenter(M.lerp(WORLD_W / 2, f.x, 0.25), M.lerp(WORLD_H / 2, f.y, 0.25), z);
      return { x: c.x, y: c.y, z };
    },
    /** Glide (or jump, dur 0) to a named framing. Internal: does not stop a follow. */
    setView(name, dur, ease) {
      const fr = name === 'overview' ? this.overviewFrame() : this.homeFrame();
      this.view = name === 'overview' ? 'overview' : 'home';
      this.anchor = null; this.vx = this.vy = 0;
      if (!(dur > 0)) {
        this.tween = null;
        this.x = this.tx = fr.x; this.y = this.ty = fr.y; this.zoom = this.tz = fr.z;
        syncView();
      } else {
        const f = this.focusPoint();
        this.startTween(fr.x, fr.y, fr.z, dur, ease, f.x, f.y);
      }
      BH.events.emit('cameraView', { view: this.view });
      return this.view;
    },
    /** The current framing's spot moved (resize, panels): land a glide toward it on the new
     *  spot without breaking its motion, or re-frame over dur seconds. */
    retarget(dur) {
      const tw = this.tween;
      if (!this.view || this.following) return;
      if (tw) {
        const fr = this.view === 'overview' ? this.overviewFrame() : this.homeFrame();
        tw.x1 = fr.x; tw.y1 = fr.y; tw.z1 = fr.z;
        tw.p1x = (tw.fx - fr.x) * fr.z; tw.p1y = (tw.fy - fr.y) * fr.z;
      } else this.setView(this.view, dur);
    },
    /** Fly to the apiary framing (the default view). */
    home(dur = VIEW_GLIDE_S) { this.cancelIntro(); this.stopFollowing(); return this.setView('home', dur); },
    /** Fly out to the whole garden. */
    overview(dur = VIEW_GLIDE_S) { this.cancelIntro(); this.stopFollowing(); return this.setView('overview', dur); },
    /** Apiary ⇄ whole garden ('0' / Home and the toolbar). → the new view. */
    toggleView(dur = VIEW_GLIDE_S) { return this.view === 'home' ? this.overview(dur) : this.home(dur); },
    /** Default framing (= home). */
    reset(instant) { return this.home(instant ? 0 : VIEW_GLIDE_S); },
    /** Stop the opening glide (any camera input does this). */
    cancelIntro() { this.intro = null; },
    /** Jump straight to where the opening glide would land. */
    skipIntro() { if (this.intro) { this.intro = null; this.setView('home', 0); } },
    stopFollowing() { if (this.following) this.follow(null); },
    /** Catch the camera mid-glide (a press on the world): stay exactly where it is. */
    halt() {
      if (!this.tween) return;
      this.tween = null; this.anchor = null; this.view = null;
      this.tx = this.x; this.ty = this.y; this.tz = this.zoom;
    },

    /** Tween to (x, y, z). With a focus point (fx, fy) the motion is anchored on it: the point
     *  travels in a straight screen line while the zoom changes geometrically (no swing). */
    startTween(x, y, z, dur, ease, fx, fy) { this.tween = this.makeTween(x, y, z, dur, ease, fx, fy); },
    makeTween(x, y, z, dur, ease, fx, fy) {
      const c = this.clampCenter(x, y, z);
      const tw = { x0: this.x, y0: this.y, z0: this.zoom, x1: c.x, y1: c.y, z1: z, t: 0, dur: Math.max(0.01, dur), ease: ease || M.easeInOut, fx, fy, p0x: 0, p0y: 0, p1x: 0, p1y: 0 };
      if (fx === undefined) { tw.fx = c.x; tw.fy = c.y; }
      tw.p0x = (tw.fx - tw.x0) * tw.z0; tw.p0y = (tw.fy - tw.y0) * tw.z0;   // focus offset from the screen centre (px)
      tw.p1x = (tw.fx - tw.x1) * tw.z1; tw.p1y = (tw.fy - tw.y1) * tw.z1;
      return tw;
    },
    /** Smoothly fly to (x, y) at zoom z over dur seconds. */
    focus(x, y, z = this.tz, dur = 0.8) {
      this.cancelIntro();
      z = M.clamp(z, this.minZoom, this.maxZoom);
      this.anchor = null; this.vx = this.vy = 0;
      this.view = null;
      this.startTween(x, y, z, dur, dur > 1.5 ? easeInOutCubic : M.easeInOut);
    },
    /** Follow a moving object (bee, villager…). Pass null to stop. */
    follow(obj, zoom) {
      this.cancelIntro();
      this.following = obj || null;
      this.tween = null; this.anchor = null; this.vx = this.vy = 0;
      this.view = null;
      if (obj && zoom) this.tz = M.clamp(zoom, this.minZoom, this.maxZoom);
      BH.events.emit('follow', { target: this.following });
    },
    /** Zoom by factor keeping the screen point (sx, sy) fixed. */
    zoomAt(factor, sx = view.w / 2, sy = view.h / 2) {
      this.cancelIntro();
      this.view = null;
      const nz = M.clamp(this.tz * factor, this.minZoom, this.maxZoom);
      if (this.following) { this.tz = nz; return; }
      const wp = view.screenToWorld(sx, sy);
      this.tween = null;
      this.anchor = { wx: wp.x, wy: wp.y, sx, sy };
      this.tz = nz;
    },
    panBy(dxWorld, dyWorld) {
      this.cancelIntro();
      this.tween = null; this.anchor = null; this.view = null;
      if (this.following) this.follow(null);
      this.tx += dxWorld; this.ty += dyWorld;
      this.clampTargets();
    },
    update(dt) {
      if (this.intro && view.realTime >= this.intro.at && (warm.done || view.realTime >= INTRO_HOLD_MAX_S) && !this.tween && !this.following) {
        this.intro = null;
        this.setView('home', INTRO_GLIDE_S, easeInOutCubic);
      }
      if (this.tween) {
        const tw = this.tween;
        tw.t += dt / tw.dur;
        const k = tw.ease(M.clamp(tw.t, 0, 1));
        // zoom interpolated geometrically so it feels uniform; the focus point glides in a line
        const z = tw.z0 * Math.pow(tw.z1 / tw.z0, k);
        this.zoom = this.tz = z;
        this.x = this.tx = tw.fx - M.lerp(tw.p0x, tw.p1x, k) / z;
        this.y = this.ty = tw.fy - M.lerp(tw.p0y, tw.p1y, k) / z;
        if (tw.t >= 1) { this.tween = null; this.x = this.tx = tw.x1; this.y = this.ty = tw.y1; this.zoom = this.tz = tw.z1; }
      } else {
        if (this.following) {
          const f = this.following;
          if (f.dead) this.follow(null);
          else { this.tx = f.x; this.ty = f.y - (f.z || 0); }
        } else if (!this.dragging && (this.vx || this.vy)) {
          this.tx += this.vx * dt; this.ty += this.vy * dt;
          const decay = Math.exp(-4.5 * dt);
          this.vx *= decay; this.vy *= decay;
          if (Math.abs(this.vx) + Math.abs(this.vy) < 1) this.vx = this.vy = 0;
        }
        this.tz = M.clamp(this.tz, this.minZoom, this.maxZoom);
        this.zoom = M.approach(this.zoom, this.tz, 14, dt);
        if (Math.abs(this.zoom - this.tz) < 1e-4) this.zoom = this.tz;
        if (this.anchor) {
          // keep the anchored world point under the cursor while zoom settles
          const a = this.anchor;
          this.tx = this.x = a.wx - (a.sx - view.w / 2) / this.zoom;
          this.ty = this.y = a.wy - (a.sy - view.h / 2) / this.zoom;
          if (this.zoom === this.tz) this.anchor = null;
        }
        this.clampTargets();
        const rate = this.following ? 6 : 16;
        this.x = M.approach(this.x, this.tx, rate, dt);
        this.y = M.approach(this.y, this.ty, rate, dt);
        if (Math.abs(this.x - this.tx) < 0.01) this.x = this.tx;   // settle exactly, so a still camera reads as still
        if (Math.abs(this.y - this.ty) < 0.01) this.y = this.ty;
      }
      syncView();
    },
  });
  function syncView() {
    const c = camera.clampCenter(camera.x, camera.y, camera.zoom);
    camera.x = c.x; camera.y = c.y;
    view.cx = camera.x; view.cy = camera.y; view.zoom = camera.zoom;
  }

  // The free area changes when panels collapse or the layout switches: re-centre the apiary.
  // (The whole-garden view ignores the cards, so only the apiary re-frames.)
  BH.events.on('safeRect', () => {
    if (BH.ready && camera.view === 'home') camera.retarget(recentlyResized() ? SETTLE_GLIDE_S : 0.8);
  });

  // ------------------------------------------------------------------- input
  const pointers = new Map();
  let drag = null;   // {sx, sy, cx, cy, moved, t, lastX, lastY, lastT}
  let pinch = null;  // {d0, z0, mx, my}
  let hover = null;  // last hover point (screen)

  function screenPoint(ev) { const r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }

  canvas.addEventListener('pointerdown', (ev) => {
    canvas.setPointerCapture(ev.pointerId);
    camera.cancelIntro(); camera.halt();
    const p = screenPoint(ev);
    pointers.set(ev.pointerId, p);
    if (pointers.size === 1) {
      drag = { sx: p.x, sy: p.y, moved: false, lastX: p.x, lastY: p.y, lastT: performance.now(), button: ev.button };
      camera.vx = camera.vy = 0;
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: camera.tz };
      if (drag) drag.moved = true;
    }
  });
  canvas.addEventListener('pointermove', (ev) => {
    const p = screenPoint(ev);
    hover = p;
    if (!pointers.has(ev.pointerId)) return;
    pointers.set(ev.pointerId, p);
    if (pinch && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const target = M.clamp(pinch.z0 * (d / pinch.d0), camera.minZoom, camera.maxZoom);
      camera.zoomAt(target / camera.tz, mx, my);
      return;
    }
    if (!drag) return;
    const dx = p.x - drag.lastX, dy = p.y - drag.lastY;
    if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > 5) {
      drag.moved = true; camera.dragging = true; canvas.classList.add('dragging');
    }
    if (drag.moved) {
      const now = performance.now();
      const dts = Math.max(1, now - drag.lastT) / 1000;
      camera.panBy(-dx / camera.zoom, -dy / camera.zoom);
      camera.x = camera.tx; camera.y = camera.ty; // direct manipulation: no lag
      camera.vx = M.lerp(camera.vx, -dx / camera.zoom / dts, 0.5);
      camera.vy = M.lerp(camera.vy, -dy / camera.zoom / dts, 0.5);
      drag.lastT = now;
    }
    drag.lastX = p.x; drag.lastY = p.y;
  });
  function endPointer(ev) {
    const p = screenPoint(ev);
    const wasClick = drag && !drag.moved && pointers.size === 1 && ev.type === 'pointerup';
    pointers.delete(ev.pointerId);
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 0) {
      if (wasClick) {
        const w = view.screenToWorld(p.x, p.y);
        call('UI', 'onWorldClick', w.x, w.y, ev, p);
        renderDirty = true;
      } else if (drag && drag.moved && performance.now() - drag.lastT > 80) {
        camera.vx = camera.vy = 0; // released after holding still: no fling
      }
      drag = null; camera.dragging = false; canvas.classList.remove('dragging');
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', () => { hover = null; call('UI', 'onWorldHover', NaN, NaN, null, null); renderDirty = true; });
  canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const p = screenPoint(ev);
    let dy = ev.deltaY;
    if (ev.deltaMode === 1) dy *= 32; else if (ev.deltaMode === 2) dy *= view.h;
    const factor = Math.exp(-M.clamp(dy, -400, 400) * (ev.ctrlKey ? 0.01 : 0.0018));
    camera.zoomAt(factor, p.x, p.y);
  }, { passive: false });
  canvas.addEventListener('dblclick', (ev) => {
    const p = screenPoint(ev);
    camera.zoomAt(ev.shiftKey ? 0.5 : 2, p.x, p.y);
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  const keysDown = new Set();
  function typingInField(ev) {
    const t = ev.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  }
  const PAN_KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
  window.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || typingInField(ev) || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    // a modal (comb view, help) or the skip veil owns the keyboard: leave the hidden world alone
    if (uiCovering()) { keysDown.clear(); return; }
    const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if (PAN_KEYS[k]) { keysDown.add(k); ev.preventDefault(); return; }
    if (k === '+' || k === '=') { camera.zoomAt(1.25); ev.preventDefault(); }
    else if (k === '-' || k === '_') { camera.zoomAt(0.8); ev.preventDefault(); }
    else if (k === '0' || k === 'Home') { if (!ev.repeat) camera.toggleView(); ev.preventDefault(); }
  });
  window.addEventListener('keyup', (ev) => { const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key; keysDown.delete(k); });
  window.addEventListener('blur', () => keysDown.clear());

  function keyboardPan(dt) {
    if (!keysDown.size) return;
    if (uiCovering()) { keysDown.clear(); return; }
    let dx = 0, dy = 0;
    for (const k of keysDown) { const v = PAN_KEYS[k]; if (v) { dx += v[0]; dy += v[1]; } }
    if (dx || dy) camera.panBy((dx * 700 * dt) / camera.zoom, (dy * 700 * dt) / camera.zoom);
  }

  // ---------------------------------------------------------------- history
  /** Time series sampled every `interval` sim seconds for charts. */
  const history = (BH.history = { samples: [], interval: 5, max: 600, next: 0 });
  function sampleHistory() {
    const hs = call('Hive', 'stats') || {};
    const bc = call('Bees', 'counts') || {};
    const fs = call('Flowers', 'stats') || {};
    const env = BH.Env || {};
    const s = {
      t: sim.time, day: sim.day, hour: sim.hour,
      honey: hs.honey || 0, nectar: hs.nectarStored || 0, pollen: hs.pollen || 0,
      population: hs.population || bc.total || 0, brood: hs.brood || 0, cellsBuilt: hs.cellsBuilt || 0,
      out: bc.outside || 0, flowerNectar: fs.fraction || 0,
      nearNectar: Number.isFinite(fs.nearFraction) ? fs.nearFraction : fs.fraction || 0,   // beds within reach of the hive
      temperature: env.temperature || 0, light: env.light || 0, forage: env.forage || 0,
    };
    history.samples.push(s);
    if (history.samples.length > history.max) history.samples.shift();
    BH.events.emit('sample', s);
  }

  // ---------------------------------------------------------- sim stepping
  /** Per-frame sums of each sim module's update time (folded into 'sim:Mod.update' EMAs). */
  const simFrameMs = new Float64Array(SIM_ORDER.length);
  const SIM_KEYS = SIM_ORDER.map((m) => 'sim:' + m + '.update');
  function step(dt) {
    BH.Clock.update(dt);
    for (let i = 0; i < SIM_ORDER.length; i++) {
      const t0 = performance.now();
      call(SIM_ORDER[i], 'update', dt, sim);
      simFrameMs[i] += performance.now() - t0;
    }
    sim.steps++;
    if (sim.time >= history.next) { history.next = sim.time + history.interval; sampleHistory(); }
  }

  /** Advance the simulation by `simSeconds` as fast as possible (no render), in fixed steps. */
  function fastForward(simSeconds, stepDt = BH.MAX_STEP) {
    const n = Math.ceil(simSeconds / stepDt);
    const dt = simSeconds / n;
    for (let i = 0; i < n; i++) step(dt);
  }

  let simAcc = 0;                  // sim seconds owed to the clock
  /** Spend the accumulator: equal sub-steps ≤ MAX_STEP while affordable, carry the rest. → steps run. */
  function runSim(t0) {
    const n = Math.ceil(simAcc / BH.MAX_STEP - 1e-9);
    if (n < 1) return 0;
    const dt = simAcc / n;
    let done = 0;
    while (done < n) {
      step(dt);
      done++;
      if (done >= MAX_STEPS_FRAME || performance.now() - t0 > SIM_BUDGET_MS) break;
    }
    simAcc = done >= n ? 0 : Math.min(simAcc - done * dt, sim.speed * MAX_CARRY_S);
    speedMeter.sim += done * dt;
    return done;
  }

  /** The speed actually achieved over the last ~1 s (BH.sim.effectiveSpeed). */
  const speedMeter = { sim: 0, real: 0 };
  sim.effectiveSpeed = sim.speed;
  function meterSpeed(rawDt, running) {
    if (!running) { speedMeter.sim = speedMeter.real = 0; sim.effectiveSpeed = sim.paused ? 0 : sim.speed; return; }
    speedMeter.real += Math.min(rawDt, 1);
    if (speedMeter.real >= 1) {
      sim.effectiveSpeed = speedMeter.sim / speedMeter.real;
      speedMeter.sim = speedMeter.real = 0;
    }
  }
  BH.events.on('speed', () => { speedMeter.sim = speedMeter.real = 0; simAcc = 0; sim.effectiveSpeed = sim.paused ? 0 : sim.speed; });

  // ------------------------------------------------------------------ render
  const drawList = [];
  const byY = (a, b) => a.y - b.y;

  function updateViewBounds() {
    view.scale = view.zoom * view.dpr;
    const hw = view.w / (2 * view.zoom), hh = view.h / (2 * view.zoom);
    view.left = view.cx - hw; view.right = view.cx + hw;
    view.top = view.cy - hh; view.bottom = view.cy + hh;
    view.lod = view.zoom < 0.75 ? 0 : view.zoom < 2 ? 1 : 2;
  }

  function worldPass(mod, fn) { applyWorldTransform(); call(mod, fn, ctx, view); resetCtxState(); }

  function render() {
    updateViewBounds();
    resetCtxState();
    applyScreenTransform();
    // the cover-fit ground always fills the canvas; paint a backdrop only if it can't
    if (!BH.World || failCounts['World.drawGround']) { ctx.fillStyle = '#6c9b4c'; ctx.fillRect(0, 0, view.w, view.h); }

    worldPass('World', 'drawGround');
    worldPass('Env', 'drawGroundFX');
    for (let i = 0; i < SHADOWERS.length; i++) worldPass(SHADOWERS[i], 'drawShadows');

    drawList.length = 0;
    applyWorldTransform();
    for (let i = 0; i < COLLECTORS.length; i++) call(COLLECTORS[i], 'collect', drawList, view);
    drawList.sort(byY);
    const t0 = performance.now();
    for (let i = 0; i < drawList.length; i++) {
      try { drawList[i].draw(ctx, view); } catch (err) { report('drawable:' + (drawList[i].kind || '?'), err); applyWorldTransform(); }
    }
    timings['drawables'] = (timings['drawables'] || 0) * 0.95 + (performance.now() - t0) * 0.05;
    resetCtxState();

    worldPass('Bees', 'draw');
    worldPass('Life', 'drawAir');
    worldPass('Env', 'drawWorldFX');

    applyScreenTransform();
    call('Env', 'drawLighting', ctx, view);
    resetCtxState();

    worldPass('UI', 'drawWorldOverlay');

    applyScreenTransform();
    call('Env', 'drawScreenFX', ctx, view);
    resetCtxState();
    applyScreenTransform();
    call('UI', 'drawScreenOverlay', ctx, view);
    resetCtxState();
  }

  // ------------------------------------------------- cache warming (opening glide)
  // The glide from the whole garden down to the apiary crosses sprite-resolution buckets,
  // and the first frame at each new bucket repaints ground tiles, buildings and flowers —
  // a visible hitch mid-glide. While the establishing shot holds still (cheap frames), the
  // glide's keyframes are drawn once more into a 1×1 scratch canvas: nothing reaches the
  // screen, but the modules' caches fill. One pass per frame; a keyframe is done when a
  // pass finds nothing left to paint. Below STRIP_ZOOM only World is warmed (Flowers' strip
  // caches would thrash between the two resolutions).
  const warm = { list: [], i: 0, tries: 0, done: true, ctx: null };
  function planWarm(tw) {
    warm.list.length = 0; warm.i = 0; warm.tries = 0;
    if (!tw || !BH.sprites || typeof BH.sprites.bucket !== 'function') { warm.done = true; return; }
    let prevKey = '';
    for (let n = 0; n <= 48; n++) {
      const k = n / 48;
      const z = tw.z0 * Math.pow(tw.z1 / tw.z0, k);
      const key = BH.sprites.bucket(z * view.dpr) + (z >= STRIP_ZOOM ? 's' : 'f');
      if (key === prevKey) continue;
      prevKey = key;
      if (n === 0) continue;                       // the start is on screen already
      // the first frame in a new bucket is the widest one: the rest of the glide is nested in it
      warm.list.push({ x: tw.fx - M.lerp(tw.p0x, tw.p1x, k) / z, y: tw.fy - M.lerp(tw.p0y, tw.p1y, k) / z, z, full: z >= STRIP_ZOOM });
    }
    warm.list.reverse();                           // the slow landing matters most: warm it first
    warm.done = warm.list.length === 0;
  }
  function quiet(mod, fn, a, b) {
    const m = BH[mod];
    if (m && typeof m[fn] === 'function') { try { m[fn](a, b); } catch (err) { report(keyOf(mod, fn), err); } }
  }
  function warmPass() {
    const item = warm.list[warm.i];
    if (!item) { warm.done = true; return; }
    if (!warm.ctx) warm.ctx = BH.makeCanvas(1, 1).getContext('2d');
    const save = { cx: view.cx, cy: view.cy, zoom: view.zoom, dtAnim: view.dtAnim, dtReal: view.dtReal };
    const t0 = performance.now();
    ctx = warm.ctx;
    view.frame++;                                  // a frame of its own: per-frame budgets and caches stay honest
    view.dtAnim = view.dtReal = 0;                 // and nothing animates during it
    const c = camera.clampCenter(item.x, item.y, item.z);
    view.cx = c.x; view.cy = c.y; view.zoom = item.z;
    try {
      updateViewBounds();
      applyWorldTransform(); quiet('World', 'drawGround', ctx, view); resetCtxState();
      drawList.length = 0;
      applyWorldTransform();
      for (let i = 0; i < COLLECTORS.length; i++) if (item.full || COLLECTORS[i] === 'World') quiet(COLLECTORS[i], 'collect', drawList, view);
      drawList.sort(byY);
      for (let i = 0; i < drawList.length; i++) { try { drawList[i].draw(ctx, view); } catch (err) { report('drawable:' + (drawList[i].kind || '?'), err); applyWorldTransform(); } }
      drawList.length = 0;
      resetCtxState();
      if (item.full) { applyWorldTransform(); quiet('Bees', 'draw', ctx, view); resetCtxState(); }
    } finally {
      ctx = mainCtx;
      view.cx = save.cx; view.cy = save.cy; view.zoom = save.zoom; view.dtAnim = save.dtAnim; view.dtReal = save.dtReal;
      updateViewBounds();
    }
    const ms = performance.now() - t0;
    warm.tries++;
    if (ms < WARM_DONE_MS || warm.tries >= WARM_TRIES) { warm.i++; warm.tries = 0; }
    if (warm.i >= warm.list.length) warm.done = true;
  }

  // ------------------------------------------------------------ quality
  /** Quality governor. level 0 = full, 1 = drop expensive full-screen effects (dpr ≤ 1.5),
   *  2 = minimal (dpr 1). Modules may implement setQuality(level). */
  // a null-prototype map, so names like 'constructor' or '__proto__' fall back like any bogus value
  const QUALITY_NAMES = Object.assign(Object.create(null), { high: 0, medium: 1, low: 2, 0: 0, 1: 1, 2: 2 });
  /** Level for a quality name or number string ('high', 'low', '2'…), or undefined. */
  function qualityLevel(name) {
    const k = String(name).toLowerCase();
    return Object.prototype.hasOwnProperty.call(QUALITY_NAMES, k) ? QUALITY_NAMES[k] : undefined;
  }
  const quality = (BH.quality = {
    level: 0,
    auto: true,
    /** set(0|1|2|'high'|'medium'|'low') pins a level; set('auto') hands it back to the governor. */
    set(v) {
      if (v === 'auto') { this.auto = true; gov.reset(); gov.floor = 2; applyQuality(this.level); return this.level; }
      const lv = typeof v === 'number' ? M.clamp(Math.round(v), 0, 2) : qualityLevel(v);
      if (lv === undefined || !Number.isFinite(lv)) return this.level;
      this.auto = false;
      applyQuality(lv);
      return this.level;
    },
  });
  function applyQuality(level) {
    const changed = level !== quality.level;
    quality.level = level;
    debug.perf.quality = level;
    for (const m of INIT_ORDER) call(m, 'setQuality', level);
    // the level's resolution cap applies at once, also during boot (a saved Low or Medium
    // choice the UI restores while it initialises); resize() only re-frames once BH.ready
    const want = Math.min(window.devicePixelRatio || 1, QUALITY_DPR[level]);
    if (Math.abs(want - view.dpr) > 1e-3) resize();
    renderDirty = true;
    if (changed || !BH.ready) BH.events.emit('quality', { level, auto: quality.auto });
  }

  /** Frame-interval governor: steps down only when the median frame rate stays far below
   *  smooth (a machine that holds ≥ 45 fps is never touched). A step that buys less than
   *  GOV_MIN_GAIN is undone and the governor stops lowering quality (the bottleneck is
   *  elsewhere, so the loss would buy nothing). Steps back up after sustained headroom,
   *  waiting longer after every failed attempt. */
  const gov = {
    samples: [], time: 0, lastDownAt: -1e9, lastUpAt: -1e9, upWait: GOV_UP_WAIT_S,
    floor: 2,                      // lowest level the governor may still choose
    probe: null,                   // {from, fps}: the step down being judged
    settle: 0,                     // windows to skip after a canvas resize (every cache rebuilds)
    leftAt: [null, null, null],    // median fps a level ran at when the governor left it
    reset() { this.samples.length = 0; this.time = 0; this.probe = null; this.settle = 0; this.leftAt.fill(null); this.upWait = GOV_UP_WAIT_S; },
    dprChanges(level) { return Math.abs(Math.min(window.devicePixelRatio || 1, QUALITY_DPR[level]) - view.dpr) > 1e-3; },
    add(ms) {
      this.samples.push(ms);
      this.time += ms / 1000;
      if (this.time >= GOV_WINDOW_S) this.judge();
    },
    judge() {
      const s = this.samples.slice().sort((a, b) => a - b);
      this.samples.length = 0; this.time = 0;
      if (s.length < 20) return;
      const med = s[s.length >> 1], p10 = s[Math.floor(s.length * 0.1)], p90 = s[Math.floor(s.length * 0.9)];
      debug.perf.frameIntervalMs = +med.toFixed(1);
      if (!quality.auto) return;
      if (this.settle > 0) { this.settle--; return; }
      const fps = 1000 / med, now = view.realTime;
      const probe = this.probe;
      this.probe = null;
      if (probe && quality.level === probe.from + 1 && fps < probe.fps * GOV_MIN_GAIN) {
        this.floor = probe.from;                 // lower quality didn't help: undo, and stay there
        this.settle = 1;
        applyQuality(probe.from);
        return;
      }
      // a display (or power saver) that caps rAF at 30 Hz gives a steady ~33 ms beat: not slowness
      const capped30 = Math.abs(med - 33.3) < 1.6 && p90 - p10 < 3;
      if (fps < GOV_DOWN_FPS && !capped30 && quality.level < this.floor) {
        // stepping up again failed quickly: wait (much) longer before the next try
        if (now - this.lastUpAt < 30) this.upWait = Math.min(this.upWait * 3, 600);
        this.lastDownAt = now;
        this.leftAt[quality.level] = fps;
        this.probe = { from: quality.level, fps };
        this.settle = this.dprChanges(quality.level + 1) ? 1 : 0;
        applyQuality(quality.level + 1);
      } else if (fps >= GOV_UP_FPS && quality.level > 0) {
        // vsync hides headroom, so going back up is a trial; a level that ran far too slowly
        // is retried much later (each failed trial costs a couple of seconds of stutter)
        const was = this.leftAt[quality.level - 1];
        const wait = was !== null && was < GOV_DOWN_FPS * 0.7 ? this.upWait * 4 : this.upWait;
        if (now - this.lastDownAt < wait || now - this.lastUpAt < wait) return;
        this.lastUpAt = now;
        this.settle = this.dprChanges(quality.level - 1) ? 1 : 0;
        applyQuality(quality.level - 1);
      }
    },
  };

  // -------------------------------------------------------------------- loop
  let last = 0;
  let fpsAcc = 0, fpsFrames = 0, renderCount = 0;
  let renderedPrev = false;
  let pendAnim = 0, pendReal = 0;  // animation / real time since the last drawn frame
  const rendered = { cx: NaN, cy: NaN, zoom: NaN, w: 0, h: 0, dpr: 0, at: -1e9 };
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = last ? Math.max(0, (now - last) / 1000) : 1 / 60;
    last = now;
    const dtReal = Math.min(raw, MAX_FRAME_DT);
    view.dtReal = dtReal;
    view.realTime += dtReal;
    view.frame++;

    // ---- simulation
    const t0 = performance.now();
    let steps = 0;
    simFrameMs.fill(0);
    const running = !sim.paused && sim.speed > 0;
    if (running) {
      simAcc += dtReal * sim.speed;
      steps = runSim(t0);
      view.dtAnim = dtReal * Math.min(sim.speed, 2);
    } else { simAcc = 0; view.dtAnim = 0; }
    view.time += view.dtAnim;
    meterSpeed(raw, running);
    if (steps) for (let i = 0; i < SIM_ORDER.length; i++) { const k = SIM_KEYS[i], p = timings[k]; timings[k] = p === undefined ? simFrameMs[i] : p * 0.95 + simFrameMs[i] * 0.05; }
    const t1 = performance.now();

    // ---- camera, UI, audio
    keyboardPan(dtReal);
    // just after a resize the cards are still sliding: keep a re-framing glide aimed at them
    if (camera.tween && camera.view && !camera.intro && recentlyResized()) camera.retarget(0);
    camera.update(dtReal);
    updateViewBounds();
    if (hover && !drag) { const w = view.screenToWorld(hover.x, hover.y); call('UI', 'onWorldHover', w.x, w.y, null, hover); }
    call('UI', 'update', dtReal);
    call('Audio', 'update', dtReal, view);

    // ---- render only when something can have changed
    const covered = uiCovering();
    const moved = view.cx !== rendered.cx || view.cy !== rendered.cy || view.zoom !== rendered.zoom ||
      view.w !== rendered.w || view.h !== rendered.h || view.dpr !== rendered.dpr;
    const since = view.realTime - rendered.at;
    // a lightning flash runs on real time (and can outlast a pause): keep drawing until it fades
    const flashing = !!(BH.Env && BH.Env.lightning > 0);
    let draw = running || moved || renderDirty || flashing || camera.intro !== null || since >= IDLE_HEARTBEAT_S;
    if (draw && covered && since < COVERED_FRAME_S && !(view.w !== rendered.w || view.h !== rendered.h || view.dpr !== rendered.dpr)) draw = false;
    // frames that were not drawn still pass time: the next drawn frame animates by all of it
    pendAnim += view.dtAnim; pendReal += dtReal;
    if (draw) {
      renderDirty = false;
      view.dtAnim = Math.min(pendAnim, MAX_FRAME_DT); view.dtReal = Math.min(pendReal, MAX_FRAME_DT);
      pendAnim = pendReal = 0;
      render();
      rendered.cx = view.cx; rendered.cy = view.cy; rendered.zoom = view.zoom;
      rendered.w = view.w; rendered.h = view.h; rendered.dpr = view.dpr; rendered.at = view.realTime;
      renderCount++;
    }
    // while the opening shot holds still, fill the caches the glide will need
    if (camera.intro && !warm.done && view.realTime >= WARM_START_S) warmPass();
    const t2 = performance.now();

    // ---- governor: judge real frame pacing (rAF-to-rAF), only across back-to-back full renders
    if (draw && renderedPrev && !covered && raw < 0.5 && view.realTime > GOV_START_S && !document.hidden) gov.add(raw * 1000);
    renderedPrev = draw;

    const p = debug.perf;
    p.simMs = p.simMs * 0.9 + (t1 - t0) * 0.1;
    if (draw) p.renderMs = p.renderMs * 0.9 + (t2 - t1) * 0.1;
    p.frameMs = p.frameMs * 0.9 + (t2 - t0) * 0.1;
    p.steps = steps;
    p.effectiveSpeed = +sim.effectiveSpeed.toFixed(2);
    fpsAcc += dtReal; fpsFrames++;
    if (fpsAcc >= 0.5) { p.fps = fpsFrames / fpsAcc; p.renders = renderCount / fpsAcc; fpsAcc = 0; fpsFrames = 0; renderCount = 0; }
  }

  // -------------------------------------------------------------- public api
  BH.setSpeed = function (s) { sim.speed = M.clamp(s, 0, 32); if (s > 0) sim.paused = false; BH.events.emit('speed', { speed: sim.speed, paused: sim.paused }); };
  BH.setPaused = function (p) { sim.paused = !!p; BH.events.emit('speed', { speed: sim.speed, paused: sim.paused }); };
  BH.togglePause = function () { BH.setPaused(!sim.paused); };
  /** Simulate sim seconds at once (UI's skip-to-morning, tests); the next frame redraws. */
  BH.fastForward = function (simSeconds, stepDt) { fastForward(simSeconds, stepDt); renderDirty = true; };
  BH.events.on('timeJump', () => { renderDirty = true; });

  Object.assign(debug, {
    setHour(h) { BH.Clock.setHour(h); },
    /** Simulate sim seconds instantly. */
    fastForward: BH.fastForward,
    /** Simulate until the clock reads hour h (same as letting time pass). */
    advanceToHour(h) { fastForward(BH.Clock.hoursUntil(h) * BH.SECONDS_PER_HOUR); renderDirty = true; },
    setSpeed: BH.setSpeed,
    pause: () => BH.setPaused(true),
    resume: () => BH.setPaused(false),
    focus: (x, y, z) => { camera.focus(x, y, z, 0.01); camera.update(0.02); },
    focusHive: (z = 2.5) => { const h = BH.layout.hive; camera.focus(h.x, h.y - 20, z, 0.01); camera.update(0.02); },
    stats() {
      return {
        sim: { time: sim.time, day: sim.day, hour: sim.hour, speed: sim.speed, paused: sim.paused, effectiveSpeed: sim.effectiveSpeed },
        hive: call('Hive', 'stats') || null, bees: call('Bees', 'counts') || null, flowers: call('Flowers', 'stats') || null,
        env: BH.Env ? { light: BH.Env.light, weather: BH.Env.weather, temperature: BH.Env.temperature, rain: BH.Env.rain, forage: BH.Env.forage } : null,
        camera: { x: camera.x, y: camera.y, zoom: camera.zoom, view: camera.view, intro: !!camera.intro },
        quality: { level: quality.level, auto: quality.auto, dpr: view.dpr },
        sprites: BH.sprites && BH.sprites.stats ? BH.sprites.stats() : null,
        perf: Object.assign({}, debug.perf), errors: debug.errors.length,
      };
    },
  });

  // -------------------------------------------------------------------- boot
  function boot() {
    try {
      BH.layout = BH.Layout.generate(BH.seed);
    } catch (err) {
      report('Layout.generate', err);
      BH.layout = { width: WORLD_W, height: WORLD_H, hive: { x: 1200, y: 760, entrance: { x: 1200, y: 776, z: 10 } }, houses: [], paths: [], beds: [], trees: [], props: [], fences: [], water: {}, village: {} };
    }
    // ?quality=high|medium|low pins a level; default (or ?quality=auto) lets the governor decide
    const qp = String(BH.params.get('quality') || 'auto').toLowerCase();
    const qlv = qualityLevel(qp);
    if (qlv !== undefined) { quality.auto = false; quality.level = qlv; }
    resize();
    window.addEventListener('resize', resize);
    BH.Clock.recompute();
    for (const m of INIT_ORDER) call(m, 'init');
    applyQuality(quality.level);
    // Opening: the whole garden as an establishing shot while the loader fades, then a slow
    // glide down to the apiary. ?intro=0 (tests) or reduced motion start at the apiary.
    const intro = BH.params.get('intro') !== '0' && !reducedMotion();
    camera.setView(intro ? 'overview' : 'home', 0);
    camera.intro = intro ? { at: INTRO_HOLD_S } : null;
    if (intro) { const h = camera.homeFrame(), f = camera.focusPoint(); planWarm(camera.makeTween(h.x, h.y, h.z, INTRO_GLIDE_S, easeInOutCubic, f.x, f.y)); }
    sampleHistory();
    history.next = sim.time + history.interval;
    BH.ready = true;
    layoutMode = uiLayoutMode();
    BH.events.emit('ready', {});
    requestAnimationFrame((t) => {
      frame(t);
      const loading = document.getElementById('loading');
      if (loading) { loading.classList.add('done'); setTimeout(() => loading.remove(), 900); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
