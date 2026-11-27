/* STUB Bees — minimal reference implementation of the BH.Bees contract.
 * Simple state machine: rest in hive → fly to a flower → sip → maybe another
 * flower → return → deposit → (dance) → rest. */
(function () {
  'use strict';
  const BH = window.BH, M = BH.math;
  const list = [];
  let nextId = 1, countsCache = null, countsAt = -1;
  const SPEED = 70, CAP = 40;

  function Bee(opts) {
    const e = BH.Hive.entrance;
    this.id = nextId++; this.name = 'Bee #' + this.id;
    this.x = e.x; this.y = e.y; this.z = e.z; this.vx = 0; this.vy = 0; this.heading = -Math.PI / 2;
    this.state = 'inHive'; this.stateTime = BH.rng.range(0, 6); this.inHive = true; this.visible = false;
    this.energy = 1; this.age = opts.age || 0; this.lifespan = BH.Clock.hours(24 * 6);
    this.nectar = 0; this.nectarCap = CAP; this.pollen = 0; this.pollenColor = null;
    this.trips = 0; this.lifetimeNectar = 0; this.flowersVisited = 0; this.target = null; this.memory = null; this.role = 'forager';
    this.dancing = false; this.dead = false; this.tx = 0; this.ty = 0; this.tz = 0;
  }

  function setState(b, s) { b.state = s; b.stateTime = 0; b.inHive = s === 'inHive' || s === 'dancing'; b.visible = !b.inHive; b.dancing = s === 'dancing'; }

  function flyTo(b, x, y, z, dt) {
    const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy);
    const sp = Math.min(SPEED, d / Math.max(dt, 1e-3));
    if (d > 0.01) { b.vx = dx / d * sp; b.vy = dy / d * sp; b.heading = Math.atan2(dy, dx); }
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.z = M.approach(b.z, z, 3, dt);
    return d < 3;
  }

  function update(b, dt, sim) {
    b.stateTime += dt; b.age += dt;
    const env = BH.Env || { forage: 1 };
    const e = BH.Hive.entrance;
    switch (b.state) {
      case 'inHive':
        if (b.stateTime > 5 && env.forage > 0.3 && BH.rng() < 0.4 * dt) {
          const dance = BH.Hive.recruit();
          const f = dance ? BH.Flowers.findNearest(dance.x, dance.y, 80, 2) : BH.Flowers.findNearest(e.x + BH.rng.range(-500, 500), e.y + BH.rng.range(-400, 400), 160, 3);
          if (f) { b.target = f; b.x = e.x; b.y = e.y; b.z = e.z; setState(b, 'outbound'); b.trips++; }
        }
        break;
      case 'outbound':
        if (env.forage < 0.15) { setState(b, 'returning'); break; }
        if (flyTo(b, b.target.x, b.target.y, b.target.z + 2, dt)) setState(b, 'harvesting');
        break;
      case 'harvesting': {
        const got = BH.Flowers.harvest(b.target, 10 * dt);
        b.nectar += got; b.lifetimeNectar += got;
        if (!b.pollen) { b.pollen += BH.Flowers.harvestPollen(b.target, 2); b.pollenColor = b.target.species.pollenColor; }
        if (b.stateTime > 2.5 || got <= 0) {
          b.flowersVisited++;
          b.memory = { x: b.target.x, y: b.target.y, quality: M.clamp(b.target.nectarMax / 12, 0, 1), speciesId: b.target.species.id };
          const next = b.nectar < CAP * 0.8 ? BH.Flowers.findNearest(b.x, b.y, 120, 2, (f) => f === b.target) : null;
          if (next) { b.target = next; setState(b, 'outbound'); } else setState(b, 'returning');
        }
        break;
      }
      case 'returning':
        if (flyTo(b, e.x, e.y, e.z, dt)) {
          BH.Hive.enter(b);
          BH.Hive.deposit(b, b.nectar, b.pollen, b.pollenColor);
          b.nectar = 0; b.pollen = 0;
          const dur = b.memory ? BH.Hive.advertise(b, b.memory) : 0;
          setState(b, dur > 0 ? 'dancing' : 'inHive');
          b.danceUntil = dur;
        }
        break;
      case 'dancing':
        if (b.stateTime > b.danceUntil) setState(b, 'inHive');
        break;
    }
  }

  BH.Bees = {
    stub: true, list,
    init() { for (let i = 0; i < 30; i++) this.spawn({ age: BH.rng.range(0, BH.Clock.hours(48)) }); },
    spawn(opts = {}) { const b = new Bee(opts); list.push(b); BH.events.emit('beeBorn', { bee: b }); return b; },
    update(dt, sim) { for (let i = 0; i < list.length; i++) update(list[i], dt, sim); },
    counts() {
      if (countsCache && countsAt === BH.sim.steps) return countsCache;
      const c = { total: list.length, inHive: 0, outside: 0, scouting: 0, outbound: 0, foraging: 0, returning: 0, dancing: 0, resting: 0 };
      for (const b of list) {
        if (b.inHive) c.inHive++; else c.outside++;
        if (b.state === 'outbound') c.outbound++; else if (b.state === 'harvesting') c.foraging++; else if (b.state === 'returning') c.returning++; else if (b.state === 'dancing') c.dancing++; else if (b.state === 'inHive') c.resting++;
      }
      countsAt = BH.sim.steps;
      return (countsCache = c);
    },
    byId(id) { return list.find((b) => b.id === id) || null; },
    pick(x, y, r = 12) { let best = null, bd = r * r; for (const b of list) { if (!b.visible) continue; const d = M.dist2(x, y, b.x, b.y - b.z); if (d < bd) { bd = d; best = b; } } return best; },
    drawShadows(ctx, view) {
      ctx.fillStyle = 'rgba(30,40,20,0.25)';
      for (const b of list) { if (!b.visible || !view.inView(b.x, b.y, 20)) continue; ctx.beginPath(); ctx.ellipse(b.x, b.y, 3, 1.6, 0, 0, BH.TAU); ctx.fill(); }
    },
    draw(ctx, view) {
      for (const b of list) {
        if (!b.visible || !view.inView(b.x, b.y, 20)) continue;
        ctx.save(); ctx.translate(b.x, b.y - b.z); ctx.rotate(b.heading);
        ctx.fillStyle = 'rgba(230,240,255,0.7)'; ctx.beginPath(); ctx.ellipse(0, -3, 2.5, 3.5, 0, 0, BH.TAU); ctx.ellipse(0, 3, 2.5, 3.5, 0, 0, BH.TAU); ctx.fill();
        ctx.fillStyle = BH.palette.beeYellow; ctx.beginPath(); ctx.ellipse(0, 0, 4, 2.4, 0, 0, BH.TAU); ctx.fill();
        ctx.fillStyle = BH.palette.beeBlack; ctx.fillRect(-1.5, -2.2, 1.2, 4.4);
        ctx.restore();
      }
    },
  };
})();
