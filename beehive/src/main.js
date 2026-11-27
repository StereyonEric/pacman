/* Bloomhollow Apiary — main.js
 * ---------------------------------------------------------------------------
 * Orchestration only: canvas & DPR handling, camera, pointer/touch/keyboard
 * camera input, the fixed-step simulation loop, the render pipeline (calling
 * each module's contract functions in order), history sampling and the debug
 * API used by tests. Every module call is guarded so one failing module never
 * takes the whole page down (errors are logged once and collected in
 * BH.debug.errors).
 */
(function () {
  'use strict';
  const BH = window.BH;
  const M = BH.math;
  const sim = BH.sim;
  const WORLD_W = BH.WORLD_W, WORLD_H = BH.WORLD_H;

  /** Module init order (dependencies first). */
  const INIT_ORDER = ['World', 'Env', 'Flowers', 'Hive', 'Bees', 'Life', 'Audio', 'UI'];
  /** Per-step simulation order. */
  const SIM_ORDER = ['Env', 'World', 'Flowers', 'Hive', 'Bees', 'Life'];
  /** Modules that contribute depth-sorted drawables. */
  const COLLECTORS = ['World', 'Flowers', 'Hive', 'Life'];
  /** Modules that may draw ground shadows (before drawables). */
  const SHADOWERS = ['World', 'Flowers', 'Hive', 'Life', 'Bees'];

  // ------------------------------------------------------------ debug & guard
  const timings = Object.create(null);
  const failCounts = Object.create(null);
  const debug = (BH.debug = {
    errors: [],
    timings,
    perf: { fps: 60, frameMs: 0, simMs: 0, renderMs: 0, steps: 0 },
  });

  function report(key, err) {
    const n = (failCounts[key] = (failCounts[key] || 0) + 1);
    if (n <= 3) console.error('[BH] ' + key + ' failed' + (n === 3 ? ' (further errors suppressed)' : ''), err);
    if (debug.errors.length < 200) debug.errors.push({ key, message: String((err && err.message) || err), stack: err && err.stack, t: sim.time });
  }

  /** Call BH[mod][fn](...args) if it exists; time it; never throw. */
  function call(mod, fn, a, b, c, d) {
    const m = BH[mod];
    if (!m) return undefined;
    const f = m[fn];
    if (typeof f !== 'function') return undefined;
    const t0 = performance.now();
    let r;
    try { r = f.call(m, a, b, c, d); } catch (err) { report(mod + '.' + fn, err); }
    const dt = performance.now() - t0;
    const key = mod + '.' + fn;
    const prev = timings[key];
    timings[key] = prev === undefined ? dt : prev * 0.95 + dt * 0.05;
    return r;
  }
  BH.call = call;

  // ------------------------------------------------------------ canvas & view
  const canvas = document.getElementById('world');
  const ctx = canvas.getContext('2d', { alpha: false });
  BH.canvas = canvas;
  BH.ctx = ctx;

  /** The view every draw function receives. Updated each frame. */
  const view = (BH.view = {
    cx: WORLD_W / 2, cy: WORLD_H / 2, // world point at the screen centre
    zoom: 1,                          // screen px per world unit (CSS px)
    w: 1, h: 1,                       // viewport size in CSS px
    dpr: 1,                           // device pixel ratio in use (capped at 2)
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

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    view.w = w; view.h = h; view.dpr = dpr;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    camera.updateLimits();
    BH.events.emit('resize', { w, h, dpr });
  }

  // ------------------------------------------------------------------ camera
  const camera = (BH.camera = {
    x: WORLD_W / 2, y: WORLD_H / 2, zoom: 1,
    tx: WORLD_W / 2, ty: WORLD_H / 2, tz: 1,   // targets (smoothed toward)
    vx: 0, vy: 0,                             // pan inertia, world units / s
    minZoom: 0.4, maxZoom: 5,
    anchor: null,                             // {wx, wy, sx, sy} keeps a world point under the cursor while zooming
    tween: null,                              // {x0,y0,z0,x1,y1,z1,t,dur}
    following: null,                          // object with x, y (and optional z)
    dragging: false,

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
    /** Default framing: whole garden, slightly favouring the hive. */
    reset(instant) {
      const z = this.minZoom * 1.0;
      const hive = BH.layout && BH.layout.hive;
      const c = this.clampCenter(hive ? M.lerp(WORLD_W / 2, hive.x, 0.25) : WORLD_W / 2, hive ? M.lerp(WORLD_H / 2, hive.y, 0.25) : WORLD_H / 2, z);
      this.following = null;
      if (instant) { this.tween = null; this.x = this.tx = c.x; this.y = this.ty = c.y; this.zoom = this.tz = z; }
      else this.focus(c.x, c.y, z, 0.9);
    },
    /** Smoothly fly to (x, y) at zoom z over dur seconds. */
    focus(x, y, z = this.tz, dur = 0.8) {
      z = M.clamp(z, this.minZoom, this.maxZoom);
      const c = this.clampCenter(x, y, z);
      this.anchor = null; this.vx = this.vy = 0;
      this.tween = { x0: this.x, y0: this.y, z0: this.zoom, x1: c.x, y1: c.y, z1: z, t: 0, dur: Math.max(0.01, dur) };
    },
    /** Follow a moving object (bee, villager…). Pass null to stop. */
    follow(obj, zoom) {
      this.following = obj || null;
      this.tween = null; this.anchor = null; this.vx = this.vy = 0;
      if (obj && zoom) this.tz = M.clamp(zoom, this.minZoom, this.maxZoom);
      BH.events.emit('follow', { target: this.following });
    },
    /** Zoom by factor keeping the screen point (sx, sy) fixed. */
    zoomAt(factor, sx = view.w / 2, sy = view.h / 2) {
      const nz = M.clamp(this.tz * factor, this.minZoom, this.maxZoom);
      if (this.following) { this.tz = nz; return; }
      const wp = view.screenToWorld(sx, sy);
      this.tween = null;
      this.anchor = { wx: wp.x, wy: wp.y, sx, sy };
      this.tz = nz;
    },
    panBy(dxWorld, dyWorld) {
      this.tween = null; this.anchor = null;
      if (this.following) this.follow(null);
      this.tx += dxWorld; this.ty += dyWorld;
      this.clampTargets();
    },
    update(dt) {
      if (this.tween) {
        const tw = this.tween;
        tw.t += dt / tw.dur;
        const k = M.easeInOut(M.clamp(tw.t, 0, 1));
        // zoom interpolated geometrically so it feels uniform
        this.zoom = this.tz = tw.z0 * Math.pow(tw.z1 / tw.z0, k);
        this.x = this.tx = M.lerp(tw.x0, tw.x1, k);
        this.y = this.ty = M.lerp(tw.y0, tw.y1, k);
        if (tw.t >= 1) this.tween = null;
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
      }
      const c = this.clampCenter(this.x, this.y, this.zoom);
      this.x = c.x; this.y = c.y;
      view.cx = this.x; view.cy = this.y; view.zoom = this.zoom;
    },
  });

  // ------------------------------------------------------------------- input
  const pointers = new Map();
  let drag = null;   // {sx, sy, cx, cy, moved, t, lastX, lastY, lastT}
  let pinch = null;  // {d0, z0, mx, my}
  let hover = null;  // last hover point (screen)

  function screenPoint(ev) { const r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }

  canvas.addEventListener('pointerdown', (ev) => {
    canvas.setPointerCapture(ev.pointerId);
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
      } else if (drag && drag.moved && performance.now() - drag.lastT > 80) {
        camera.vx = camera.vy = 0; // released after holding still: no fling
      }
      drag = null; camera.dragging = false; canvas.classList.remove('dragging');
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', () => { hover = null; call('UI', 'onWorldHover', NaN, NaN, null, null); });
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
    if (typingInField(ev) || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if (PAN_KEYS[k]) { keysDown.add(k); ev.preventDefault(); return; }
    if (k === '+' || k === '=') { camera.zoomAt(1.25); ev.preventDefault(); }
    else if (k === '-' || k === '_') { camera.zoomAt(0.8); ev.preventDefault(); }
    else if (k === '0' || k === 'Home') { camera.reset(false); ev.preventDefault(); }
  });
  window.addEventListener('keyup', (ev) => { const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key; keysDown.delete(k); });
  window.addEventListener('blur', () => keysDown.clear());

  function keyboardPan(dt) {
    if (!keysDown.size) return;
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
      temperature: env.temperature || 0, light: env.light || 0, forage: env.forage || 0,
    };
    history.samples.push(s);
    if (history.samples.length > history.max) history.samples.shift();
    BH.events.emit('sample', s);
  }

  // ---------------------------------------------------------- sim stepping
  function step(dt) {
    BH.Clock.update(dt);
    for (let i = 0; i < SIM_ORDER.length; i++) call(SIM_ORDER[i], 'update', dt, sim);
    sim.steps++;
    if (sim.time >= history.next) { history.next = sim.time + history.interval; sampleHistory(); }
  }

  /** Advance the simulation by `simSeconds` as fast as possible (no render). */
  function fastForward(simSeconds, stepDt = BH.MAX_STEP) {
    const n = Math.ceil(simSeconds / stepDt);
    const dt = simSeconds / n;
    for (let i = 0; i < n; i++) step(dt);
  }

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
    ctx.fillStyle = '#6c9b4c';
    ctx.fillRect(0, 0, view.w, view.h);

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

  // -------------------------------------------------------------------- loop
  let last = 0;
  let fpsAcc = 0, fpsFrames = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dtReal = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    dtReal = M.clamp(dtReal, 0, 0.1);
    view.dtReal = dtReal;
    view.realTime += dtReal;
    view.frame++;

    const t0 = performance.now();
    let steps = 0;
    if (!sim.paused && sim.speed > 0) {
      const total = dtReal * sim.speed;
      steps = Math.max(1, Math.ceil(total / BH.MAX_STEP - 1e-9));
      const dt = total / steps;
      for (let i = 0; i < steps; i++) step(dt);
      view.dtAnim = dtReal * Math.min(sim.speed, 2);
    } else view.dtAnim = 0;
    view.time += view.dtAnim;
    const t1 = performance.now();

    keyboardPan(dtReal);
    camera.update(dtReal);
    if (hover && !drag) { const w = view.screenToWorld(hover.x, hover.y); call('UI', 'onWorldHover', w.x, w.y, null, hover); }
    call('UI', 'update', dtReal);
    call('Audio', 'update', dtReal, view);
    render();
    const t2 = performance.now();

    const p = debug.perf;
    p.simMs = p.simMs * 0.9 + (t1 - t0) * 0.1;
    p.renderMs = p.renderMs * 0.9 + (t2 - t1) * 0.1;
    p.frameMs = p.frameMs * 0.9 + (t2 - t0) * 0.1;
    p.steps = steps;
    fpsAcc += dtReal; fpsFrames++;
    if (fpsAcc >= 0.5) { p.fps = fpsFrames / fpsAcc; fpsAcc = 0; fpsFrames = 0; }
  }

  // -------------------------------------------------------------- public api
  BH.setSpeed = function (s) { sim.speed = M.clamp(s, 0, 32); if (s > 0) sim.paused = false; BH.events.emit('speed', { speed: sim.speed, paused: sim.paused }); };
  BH.setPaused = function (p) { sim.paused = !!p; BH.events.emit('speed', { speed: sim.speed, paused: sim.paused }); };
  BH.togglePause = function () { BH.setPaused(!sim.paused); };
  BH.fastForward = fastForward;

  Object.assign(debug, {
    setHour(h) { BH.Clock.setHour(h); },
    /** Simulate sim seconds instantly. */
    fastForward,
    /** Simulate until the clock reads hour h (same as letting time pass). */
    advanceToHour(h) { fastForward(BH.Clock.hoursUntil(h) * BH.SECONDS_PER_HOUR); },
    setSpeed: BH.setSpeed,
    pause: () => BH.setPaused(true),
    resume: () => BH.setPaused(false),
    focus: (x, y, z) => { camera.focus(x, y, z, 0.01); camera.update(0.02); },
    focusHive: (z = 2.5) => { const h = BH.layout.hive; camera.focus(h.x, h.y - 20, z, 0.01); camera.update(0.02); },
    stats() {
      return {
        sim: { time: sim.time, day: sim.day, hour: sim.hour, speed: sim.speed, paused: sim.paused },
        hive: call('Hive', 'stats') || null, bees: call('Bees', 'counts') || null, flowers: call('Flowers', 'stats') || null,
        env: BH.Env ? { light: BH.Env.light, weather: BH.Env.weather, temperature: BH.Env.temperature, rain: BH.Env.rain, forage: BH.Env.forage } : null,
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
    resize();
    window.addEventListener('resize', resize);
    BH.Clock.recompute();
    for (const m of INIT_ORDER) call(m, 'init');
    camera.reset(true);
    sampleHistory();
    history.next = sim.time + history.interval;
    BH.ready = true;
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
