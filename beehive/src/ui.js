/* STUB UI — minimal reference implementation of the BH.UI contract.
 * A tiny readout, speed buttons, click-to-follow a bee, Space to pause. */
(function () {
  'use strict';
  const BH = window.BH;
  let el, last = 0, selected = null;

  BH.UI = {
    stub: true,
    overlays: { nectar: false, trails: false, labels: false },
    selected: null,
    init() {
      const style = document.createElement('style');
      style.textContent = '#stub-hud{position:fixed;left:12px;top:12px;font:13px/1.4 system-ui,sans-serif;background:rgba(255,250,238,.88);color:#3b2f22;padding:8px 12px;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.15);z-index:5;white-space:pre}#stub-hud button{font:inherit;margin:4px 2px 0 0}';
      document.head.appendChild(style);
      el = document.createElement('div'); el.id = 'stub-hud';
      document.getElementById('ui').appendChild(el);
      const pre = document.createElement('div'); el.appendChild(pre); this._pre = pre;
      const bar = document.createElement('div'); el.appendChild(bar);
      for (const s of [0, 1, 4, 16]) {
        const b = document.createElement('button'); b.textContent = s ? s + 'x' : 'Pause';
        b.onclick = () => (s ? BH.setSpeed(s) : BH.togglePause()); bar.appendChild(b);
      }
      const n = document.createElement('button'); n.textContent = 'Nectar map';
      n.onclick = () => { this.overlays.nectar = !this.overlays.nectar; }; bar.appendChild(n);
      window.addEventListener('keydown', (ev) => { if (ev.code === 'Space') { BH.togglePause(); ev.preventDefault(); } });
    },
    update(dtReal) {
      last += dtReal; if (last < 0.25) return; last = 0;
      const h = BH.Hive && BH.Hive.stats ? BH.Hive.stats() : {};
      const b = BH.Bees && BH.Bees.counts ? BH.Bees.counts() : {};
      const e = BH.Env || {};
      this._pre.textContent = `Day ${BH.sim.day}  ${BH.Clock.format()}  ${BH.sim.paused ? 'PAUSED' : BH.sim.speed + 'x'}\n` +
        `${e.describe ? e.describe() : ''}\nHoney ${BH.fmt.grams(h.honey || 0)}  nectar ${BH.fmt.grams(h.nectarStored || 0)}\n` +
        `Bees ${b.total || 0} (${b.outside || 0} out)  fps ${Math.round(BH.debug.perf.fps)}` +
        (selected ? `\nFollowing ${selected.name}: ${selected.state}` : '');
    },
    onWorldClick(x, y) {
      const bee = BH.Bees && BH.Bees.pick(x, y, 14 / BH.view.zoom + 4);
      if (bee) { selected = bee; BH.camera.follow(bee, 3); return; }
      selected = null; BH.camera.follow(null);
    },
    onWorldHover() {},
    drawWorldOverlay(ctx, view) {
      if (this.overlays.nectar && BH.Flowers && BH.Flowers.drawNectarOverlay) BH.Flowers.drawNectarOverlay(ctx, view);
      if (selected && selected.visible) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5 / view.zoom; ctx.beginPath(); ctx.arc(selected.x, selected.y - selected.z, 10, 0, BH.TAU); ctx.stroke(); }
    },
    drawScreenOverlay() {},
    toast(msg) { console.log('[toast]', msg); },
  };
})();
