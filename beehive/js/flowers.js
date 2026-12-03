/* Hive Meadow — swaying flowers that open at dawn, close at dusk and carry visible nectar. */
(function () {
  'use strict';
  const BH = window.BH;
  const Flowers = (BH.Flowers = {});

  function petalRing(ctx, cx, cy, count, len, wid, angleOffset, color) {
    ctx.fillStyle = color;
    for (let k = 0; k < count; k++) {
      const a = angleOffset + (k / count) * BH.TAU;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * len, cy + Math.sin(a) * len, len, wid, a, 0, BH.TAU);
      ctx.fill();
    }
  }

  function drawHead(ctx, f, sp, r, bloom, s) {
    const p = sp.petal;
    if (bloom < 0.15) {
      // closed bud
      ctx.fillStyle = '#6fae62';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.45, r * 0.7, 0, 0, BH.TAU);
      ctx.fill();
      ctx.fillStyle = p;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.1, r * 0.3, r * 0.45, 0, 0, BH.TAU);
      ctx.fill();
      return;
    }
    const open = BH.clamp(bloom, 0, 1);
    ctx.save();
    ctx.scale(open, open);
    switch (sp.kind) {
      case 'spike': {
        // a column of tiny florets
        for (let i = 0; i < 7; i++) {
          const t = i / 6;
          ctx.fillStyle = i % 2 ? p : sp.core;
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.15 - t * r * 1.5, r * (0.5 - t * 0.18), r * 0.33, 0, 0, BH.TAU);
          ctx.fill();
        }
        break;
      }
      case 'disc': {
        petalRing(ctx, 0, 0, 14, r * 0.62, r * 0.26, 0, p);
        ctx.fillStyle = sp.core;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.52, 0, BH.TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,220,120,0.35)';
        for (let i = 0; i < 16; i++) {
          const a = i * 2.4, rr = r * (0.1 + 0.36 * ((i * 37) % 10) / 10);
          ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, r * 0.05, 0, BH.TAU); ctx.fill();
        }
        break;
      }
      case 'daisy': {
        petalRing(ctx, 0, 0, 9, r * 0.62, r * 0.24, 0.2, p);
        ctx.fillStyle = sp.core;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.33, 0, BH.TAU); ctx.fill();
        break;
      }
      case 'cup': {
        petalRing(ctx, 0, 0, 4, r * 0.5, r * 0.5, 0.78, p);
        ctx.fillStyle = sp.core;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, BH.TAU); ctx.fill();
        ctx.fillStyle = '#ffe9a8';
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785;
          ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32, r * 0.07, 0, BH.TAU); ctx.fill();
        }
        break;
      }
      case 'ball': {
        for (let i = 0; i < 12; i++) {
          const a = i * 0.9, rr = r * (0.18 + 0.18 * ((i * 7) % 3));
          ctx.fillStyle = i % 3 === 0 ? sp.core : p;
          ctx.beginPath(); ctx.arc(Math.cos(a) * rr * 1.2, Math.sin(a) * rr * 1.2, r * 0.3, 0, BH.TAU); ctx.fill();
        }
        break;
      }
    }
    ctx.restore();
  }

  Flowers.draw = function (ctx, L, t, daylight) {
    const s = L.s;
    for (const f of L.flowers) {
      const sp = L.species[f.sp];
      const sway = Math.sin(t * 1.4 + f.sway) * 0.05 + Math.sin(t * 0.6 + f.sway * 2) * 0.03;
      const hx = f.x + f.lean * f.stem + Math.sin(t * 1.4 + f.sway) * 2.2 * s + sway * f.stem;
      const hy = f.y - f.stem;
      const midX = f.x + (hx - f.x) * 0.4;
      const midY = f.y - f.stem * 0.5;

      // stem
      ctx.strokeStyle = '#4f8f3e';
      ctx.lineWidth = Math.max(1, 1.6 * s);
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.quadraticCurveTo(midX, midY, hx, hy);
      ctx.stroke();

      // leaves
      ctx.fillStyle = '#5fa54c';
      ctx.beginPath();
      ctx.ellipse(midX - 4 * s, midY + f.stem * 0.2, 4.6 * s, 2 * s, -0.5, 0, BH.TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(midX + 4 * s, midY + f.stem * 0.1, 4 * s, 1.8 * s, 0.55, 0, BH.TAU);
      ctx.fill();

      // head
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(Math.sin(t * 0.9 + f.sway) * 0.08);
      const headR = f.size * (0.9 + 0.1 * f.bloom);
      drawHead(ctx, f, sp, headR, f.bloom, s);
      ctx.restore();

      // nectar sheen: little amber drop for rich flowers in daylight
      if (f.bloom > 0.7 && f.nectar > 0.55 && daylight > 0.3) {
        ctx.fillStyle = `rgba(255,190,60,${(0.55 * f.nectar * daylight).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(hx, hy - f.size * 1.6, 1.6 * s, 0, BH.TAU);
        ctx.fill();
      }
    }
  };
})();
