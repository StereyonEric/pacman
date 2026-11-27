/* STUB Hive — minimal reference implementation of the BH.Hive contract.
 * Pools nectar, ripens it into honey, fills a simple comb grid, keeps dances. */
(function () {
  'use strict';
  const BH = window.BH, M = BH.math;
  const COLS = 22, ROWS = 14, CELL_HONEY_MG = 250;
  const cells = [];
  const dances = [];
  let nectarMg = 0, honeyMg = 0, pollenMg = 0, nectarToday = 0, cache = null, cacheAt = -1;

  const Hive = (BH.Hive = {
    stub: true,
    x: 0, y: 0, entrance: { x: 0, y: 0, z: 9 },
    houseBees: 30,
    dances,
    init() {
      const h = BH.layout.hive;
      this.x = h.x; this.y = h.y; this.entrance = Object.assign({}, h.entrance);
      for (let i = 0; i < COLS * ROWS; i++) cells.push({ built: i < COLS * 6, honey: 0, nectar: 0 });
      BH.events.on('newDay', () => { nectarToday = 0; });
    },
    update(dt, sim) {
      // ripen nectar → honey (roughly 40 % of nectar mass becomes honey)
      const ripen = Math.min(nectarMg, nectarMg * 0.02 * dt + 0.5 * dt);
      nectarMg -= ripen; honeyMg += ripen * 0.4;
      // colony eats a little
      honeyMg = Math.max(0, honeyMg - 0.02 * dt * (this.houseBees + (BH.Bees ? BH.Bees.list.length : 0)) / 50);
      // paint the cells from stores
      let honeyLeft = honeyMg, nectarLeft = nectarMg;
      for (const c of cells) {
        if (!c.built) continue;
        c.honey = Math.min(CELL_HONEY_MG, honeyLeft); honeyLeft -= c.honey;
        c.nectar = c.honey < CELL_HONEY_MG ? Math.min(CELL_HONEY_MG - c.honey, nectarLeft) : 0; nectarLeft -= c.nectar;
      }
      // build more comb when nearly full
      const built = cells.filter((c) => c.built);
      const full = built.filter((c) => c.honey + c.nectar >= CELL_HONEY_MG * 0.9).length;
      if (full > built.length * 0.7) { const next = cells.find((c) => !c.built); if (next) { next.built = true; BH.events.emit('cellBuilt', { count: 1 }); } }
      for (let i = dances.length - 1; i >= 0; i--) if (dances[i].until < sim.time) dances.splice(i, 1);
    },
    collect(out, view) {
      if (!view.inView(this.x, this.y, 80)) return;
      const self = this;
      out.push({
        kind: 'hive', y: this.y, draw(ctx) {
          ctx.fillStyle = '#7a5532'; ctx.fillRect(self.x - 26, self.y - 10, 52, 10);
          ctx.fillStyle = '#e9c46a'; ctx.fillRect(self.x - 22, self.y - 58, 44, 48);
          ctx.fillStyle = '#c8553d'; ctx.fillRect(self.x - 26, self.y - 66, 52, 9);
          ctx.fillStyle = '#2b2118'; ctx.fillRect(self.x - 8, self.y - 14, 16, 4);
        },
      });
    },
    hitTest(x, y) { return Math.abs(x - this.x) < 30 && y < this.y + 4 && y > this.y - 70; },
    enter(bee) {},
    deposit(bee, nectar, pollen, pollenColor) {
      nectarMg += nectar; pollenMg += pollen; nectarToday += nectar;
      return { nectar, pollen };
    },
    advertise(bee, info) {
      if (info.quality < 0.35) return 0;
      const dur = 4 + 10 * info.quality;
      dances.push({ x: info.x, y: info.y, quality: info.quality, speciesId: info.speciesId, beeId: bee.id, until: BH.sim.time + dur });
      BH.events.emit('dance', { bee, x: info.x, y: info.y, quality: info.quality });
      return dur;
    },
    recruit(rng = BH.rng) {
      if (!dances.length) return null;
      let total = 0; for (const d of dances) total += d.quality;
      let r = rng() * total;
      for (const d of dances) { r -= d.quality; if (r <= 0) return { x: d.x, y: d.y, quality: d.quality, speciesId: d.speciesId }; }
      return null;
    },
    needs() { return { nectar: 0.7, pollen: 0.3 }; },
    onBeeDied(bee) {},
    stats() {
      if (cache && BH.sim.time - cacheAt < 0.25) return cache;
      const built = cells.filter((c) => c.built);
      const foragers = BH.Bees ? BH.Bees.list.length : 0;
      cacheAt = BH.sim.time;
      return (cache = {
        honey: honeyMg / 1000, nectarStored: nectarMg / 1000, pollen: pollenMg / 1000, wax: built.length * 0.013,
        cellsBuilt: built.length, cellsTotal: cells.length,
        cellsHoney: built.filter((c) => c.honey >= CELL_HONEY_MG).length, cellsCapped: built.filter((c) => c.honey >= CELL_HONEY_MG).length,
        cellsNectar: built.filter((c) => c.nectar > 0).length, cellsPollen: 0, cellsBrood: 0, eggs: 0, larvae: 0, pupae: 0, brood: 0,
        population: this.houseBees + foragers, houseBees: this.houseBees, foragers,
        nectarToday: nectarToday / 1000, honeyToday: 0, queen: { alive: true, laying: false },
        combProgress: built.length / cells.length,
      });
    },
    renderComb(ctx, w, h) {
      ctx.fillStyle = '#5a3d22'; ctx.fillRect(0, 0, w, h);
      const r = Math.min(w / (COLS * 1.75 + 1), h / (ROWS * 1.5 + 1));
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i], col = i % COLS, row = Math.floor(i / COLS);
        const x = r * 1.2 + col * r * 1.73 + (row % 2) * r * 0.87, y = r * 1.2 + row * r * 1.5;
        ctx.fillStyle = !c.built ? '#4a3220' : c.honey >= CELL_HONEY_MG ? '#e0a030' : c.nectar > 0 ? BH.color.mix('#f7e2a1', '#f4a72b', c.nectar / CELL_HONEY_MG) : '#f1d488';
        ctx.beginPath();
        for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; ctx.lineTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95); }
        ctx.closePath(); ctx.fill();
      }
    },
  });
})();
