/* Hive Meadow — boot, resize, render order and the main loop. */
(function () {
  'use strict';
  const BH = window.BH;
  const { Sim, Env, Hive, Bees, Flowers, UI } = BH;
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');

  const SIM_STEP = 1 / 30; // fixed simulation step keeps motion stable at every speed
  let W = 0, H = 0, dpr = 1;
  let L = null;
  let staticCanvas = null;
  let beesReady = false;
  let last = performance.now();
  let labels = false;

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    const prev = L;
    L = BH.Garden.buildLayout(W, H, prev);
    BH.Garden.setCurrent(L);
    Sim.attach(L);
    Hive.setup(L);
    Env.setup(L);
    if (!beesReady) {
      Bees.init(L, W < 600 ? 18 : 30);
      beesReady = true;
    } else {
      Bees.relayout(L);
    }
    staticCanvas = BH.paintStatic(L, dpr);
    Env.update(0, Sim.state); // make sure light values exist before the first frame
  }

  function render() {
    const S = Sim.state;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Env.drawSky(ctx, S);
    ctx.drawImage(staticCanvas, 0, 0, W, H);
    Env.drawLighting(ctx, S);
    Flowers.draw(ctx, L, S.time, S.daylight);
    Hive.draw(ctx, S.honey, S.honeyFlash, S.time);
    Env.drawMotes(ctx, S);
    Env.drawButterflies(ctx, S);
    Env.drawFireflies(ctx, S);
    Bees.draw(ctx, labels);
    Env.drawRain(ctx, S);
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const S = Sim.state;
    let remaining = S.paused ? 0 : dt * S.speed;
    while (remaining > 1e-6) {
      const h = Math.min(remaining, SIM_STEP);
      Sim.step(h);
      Env.update(h, S);
      remaining -= h;
    }
    render();
    UI.update(dt);
    requestAnimationFrame(frame);
  }

  function boot() {
    Sim.loadSaved();
    layout();
    UI.init({
      onReset: () => {
        Sim.resetColony();
        UI.select(null);
      },
      onLabelsChange: (v) => {
        labels = v;
      },
    });

    canvas.addEventListener('click', (e) => UI.select(Bees.hit(e.clientX, e.clientY)));
    canvas.addEventListener('pointermove', (e) => {
      canvas.style.cursor = Bees.hit(e.clientX, e.clientY) ? 'pointer' : 'default';
    });

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(layout, 120);
    });
    window.addEventListener('pagehide', () => {
      BH.store.set('hive-meadow-v1', {
        honey: Sim.state.honey,
        nectar: Sim.state.nectar,
        deposits: Sim.state.deposits,
      });
    });

    requestAnimationFrame((t) => {
      last = t;
      frame(t);
    });
  }

  boot();
})();
