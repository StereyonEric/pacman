/* STUB Flowers — minimal reference implementation of the BH.Flowers contract.
 * Plants beds by density, regenerates nectar, opens/closes by hour, simple dots. */
(function () {
  'use strict';
  const BH = window.BH, M = BH.math, G = BH.geom;

  const S = (id, name, color, nectarMax, regen, pollenColor, z, openHour = 6, closeHour = 20, sugar = 0.4) =>
    ({ id, name, color, nectarMax, nectarRegen: regen, pollenMax: nectarMax * 0.5, pollenColor, z, openHour, closeHour, sugar });
  const species = {
    lavender: S('lavender', 'Lavender', '#9b7fd1', 10, 2.6, '#e8d9a8', 14),
    sunflower: S('sunflower', 'Sunflower', '#f6c431', 14, 2.2, '#f2b51c', 34),
    poppy: S('poppy', 'Poppy', '#e8453c', 5, 1.4, '#3b2a4a', 12, 5.5, 19),
    daisy: S('daisy', 'Daisy', '#fbfbf3', 6, 1.8, '#f2c230', 9),
    cornflower: S('cornflower', 'Cornflower', '#4f7fd9', 8, 2.0, '#e9e4f2', 12),
    clover: S('clover', 'Clover', '#e6a6c9', 7, 2.4, '#a8763c', 5),
    foxglove: S('foxglove', 'Foxglove', '#c06bc6', 9, 2.0, '#e7d8c2', 26),
    rose: S('rose', 'Rose', '#f07fa6', 4, 1.0, '#f4cf5a', 16),
    tulip: S('tulip', 'Tulip', '#f05a7e', 4, 1.0, '#4b3b2b', 14),
    marigold: S('marigold', 'Marigold', '#f39a2b', 6, 1.6, '#f5a623', 10),
    borage: S('borage', 'Borage', '#5d8de8', 11, 3.2, '#d8d4e8', 15),
    salvia: S('salvia', 'Salvia', '#7a5bc4', 9, 2.4, '#efe3c8', 15),
    primrose: S('primrose', 'Evening primrose', '#f7e463', 8, 2.2, '#f4dc52', 12, 17, 9),
  };

  const list = [], patches = [];
  const hash = new BH.SpatialHash(48);
  let nextId = 1, statsCache = null, statsAt = -1;

  function isOpenHour(sp, h) { return sp.openHour < sp.closeHour ? h >= sp.openHour && h < sp.closeHour : h >= sp.openHour || h < sp.closeHour; }

  function Flower(x, y, sp, patch) {
    this.id = nextId++; this.x = x; this.y = y; this.species = sp; this.patch = patch;
    this.nectarMax = sp.nectarMax * BH.rng.range(0.8, 1.2); this.nectar = this.nectarMax * BH.rng.range(0.5, 1);
    this.pollen = sp.pollenMax; this.open = 1; this.z = sp.z; this.visits = 0; this.lastVisit = -1e9; this.kind = 'flower';
  }
  Flower.prototype.draw = function (ctx) {
    const sp = this.species;
    ctx.strokeStyle = '#4f8a3c'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(this.x, this.y - this.z); ctx.stroke();
    ctx.fillStyle = sp.color;
    ctx.beginPath(); ctx.arc(this.x, this.y - this.z, 2.5 + 2.5 * this.open, 0, BH.TAU); ctx.fill();
  };

  function addFlower(x, y, sp, patch) {
    const f = new Flower(x, y, sp, patch);
    list.push(f); hash.insert(f); if (patch) patch.flowers.push(f);
    return f;
  }

  BH.Flowers = {
    stub: true, species, list, patches,
    init() {
      const rng = BH.rng.fork(11);
      for (const bed of BH.layout.beds) {
        const c = G.shapeCenter(bed.shape);
        const patch = { id: bed.id, x: c.x, y: c.y, r: Math.sqrt(G.shapeArea(bed.shape) / Math.PI), bed, flowers: [], nectar: 0, capacity: 0 };
        patches.push(patch);
        const n = Math.round(G.shapeArea(bed.shape) / 1000 * bed.density);
        for (let i = 0; i < n; i++) {
          const p = G.randomPointInShape(bed.shape, rng);
          addFlower(p.x, p.y, species[rng.weighted(bed.species)] || species.daisy, patch);
        }
      }
    },
    update(dt, sim) {
      const h = sim.hour;
      const sun = BH.Env ? BH.Env.light : 1;
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        const target = isOpenHour(f.species, h) ? 1 : 0;
        f.open = M.approach(f.open, target, 0.8, dt);
        const regen = f.species.nectarRegen / BH.SECONDS_PER_HOUR * (0.5 + 0.5 * sun);
        if (f.nectar < f.nectarMax) f.nectar = Math.min(f.nectarMax, f.nectar + regen * dt);
        if (f.pollen < f.species.pollenMax) f.pollen = Math.min(f.species.pollenMax, f.pollen + regen * 0.5 * dt);
      }
    },
    collect(out, view) { for (let i = 0; i < list.length; i++) { const f = list[i]; if (view.inView(f.x, f.y, 40)) out.push(f); } },
    query(x, y, r, out = []) { return hash.query(x, y, r, out); },
    findNearest(x, y, r, minNectar = 0, exclude = null) {
      const c = hash.query(x, y, r); let best = null, bd = Infinity;
      for (const f of c) {
        if (f.open < 0.5 || f.nectar < minNectar) continue;
        if (exclude && (typeof exclude === 'function' ? exclude(f) : exclude.has(f))) continue;
        const d = M.dist2(x, y, f.x, f.y); if (d < bd) { bd = d; best = f; }
      }
      return best;
    },
    harvest(f, mg) { const t = Math.min(mg, f.nectar); f.nectar -= t; f.visits++; f.lastVisit = BH.sim.time; return t; },
    harvestPollen(f, mg) { const t = Math.min(mg, f.pollen); f.pollen -= t; return t; },
    pick(x, y, r = 10) { let best = null, bd = r * r; for (const f of hash.query(x, y, r + 30)) { const d = M.dist2(x, y, f.x, f.y - f.z); if (d < bd) { bd = d; best = f; } } return best; },
    plant(x, y, speciesId) {
      const sp = species[speciesId]; if (!sp) return 0;
      let n = 0;
      for (let i = 0; i < 7; i++) {
        const px = x + BH.rng.range(-22, 22), py = y + BH.rng.range(-14, 14);
        if (BH.World && BH.World.canPlant && !BH.World.canPlant(px, py)) continue;
        const f = addFlower(px, py, sp, null); f.nectar = f.nectarMax * 0.3; n++;
      }
      if (n) BH.events.emit('planted', { x, y, speciesId, count: n });
      return n;
    },
    stats() {
      if (statsCache && BH.sim.time - statsAt < 0.5) return statsCache;
      let open = 0, nectar = 0, cap = 0; const counts = {};
      for (const f of list) { if (f.open > 0.5) open++; nectar += f.nectar; cap += f.nectarMax; counts[f.species.id] = (counts[f.species.id] || 0) + 1; }
      statsAt = BH.sim.time;
      return (statsCache = { total: list.length, open, nectar, capacity: cap, fraction: cap ? nectar / cap : 0, species: counts });
    },
    drawNectarOverlay(ctx) {
      for (const f of list) { const k = f.nectar / f.nectarMax; ctx.fillStyle = `rgba(255,200,40,${0.15 + 0.5 * k})`; ctx.beginPath(); ctx.arc(f.x, f.y, 3 + 8 * k, 0, BH.TAU); ctx.fill(); }
    },
  };
})();
