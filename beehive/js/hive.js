/* Hive Meadow — the wooden hive and its honeycomb window. */
(function () {
  'use strict';
  const BH = window.BH;
  const Hive = (BH.Hive = {});

  const ROWS = 6;
  const COLS = 9;
  const SQ3 = Math.sqrt(3);

  let L = null;
  let geo = null;

  /** Honeycomb geometry for the current layout (pointy-top hex cells). */
  Hive.setup = function (layout) {
    L = layout;
    const { cx, base, hw, bh, rh, } = L.hive;
    const s = L.s;
    const bodyTop = base - bh;
    const winW = hw * 1.5;
    const winLeft = cx - winW / 2;
    const winTop = bodyTop + 16 * s;
    const winBottom = base - 30 * s;
    const winH = winBottom - winTop;
    // Radius fits the window both ways
    const r = Math.min(winW / (COLS * SQ3 + SQ3 / 2), winH / (ROWS * 1.5 + 0.5));
    const cells = [];
    const gridW = COLS * SQ3 * r + (SQ3 * r) / 2;
    const gridH = ROWS * 1.5 * r + r / 2;
    const ox = winLeft + (winW - gridW) / 2 + (SQ3 * r) / 2;
    const oy = winTop + (winH - gridH) / 2 + r;
    // Fill order: spiral outwards from the centre so the comb grows like a real hive.
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const x = ox + col * SQ3 * r + (row % 2 ? (SQ3 * r) / 2 : 0);
        const y = oy + row * 1.5 * r;
        const dx = x - (winLeft + winW / 2), dy = y - (winTop + winH / 2);
        cells.push({ x, y, r, d: Math.hypot(dx / winW, dy / winH) });
      }
    }
    cells.sort((a, b) => a.d - b.d);
    geo = { winLeft, winTop, winW, winH, r, cells, bodyTop, bodyLeft: cx - hw, bodyRight: cx + hw, rh };
  };

  Hive.capacity = () => geo.cells.length;

  function hexPath(ctx, x, y, r) {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + k * (Math.PI / 3);
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function paintBody(ctx, st) {
    const { cx, base, hw, bh, rh } = L.hive;
    const s = L.s;
    const bodyTop = base - bh;
    // Stand and shadow
    ctx.fillStyle = 'rgba(30,50,20,0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, base + 6 * s, hw * 1.35, 12 * s, 0, 0, BH.TAU);
    ctx.fill();
    ctx.fillStyle = '#7a5234';
    ctx.fillRect(cx - hw - 12 * s, base - 4 * s, hw * 2 + 24 * s, 12 * s);
    ctx.fillStyle = '#5c3b24';
    ctx.fillRect(cx - hw - 12 * s, base + 4 * s, hw * 2 + 24 * s, 4 * s);

    // Body: wooden boards with light from the left
    const bodyGrad = ctx.createLinearGradient(cx - hw, 0, cx + hw, 0);
    bodyGrad.addColorStop(0, '#e6b777');
    bodyGrad.addColorStop(0.55, '#d79f5d');
    bodyGrad.addColorStop(1, '#b57b43');
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(cx - hw, bodyTop, hw * 2, bh);
    ctx.strokeStyle = 'rgba(90,50,20,0.25)';
    ctx.lineWidth = 1;
    for (let y = bodyTop + 14 * s; y < base; y += 14 * s) {
      ctx.beginPath();
      ctx.moveTo(cx - hw, y);
      ctx.lineTo(cx + hw, y);
      ctx.stroke();
    }
    // Inner frame around the comb window
    const { winLeft, winTop, winW, winH } = geo;
    ctx.fillStyle = '#6b4226';
    ctx.beginPath();
    ctx.roundRect(winLeft - 5 * s, winTop - 5 * s, winW + 10 * s, winH + 10 * s, 10 * s);
    ctx.fill();
    // Warm light glowing through the glass
    const glass = ctx.createLinearGradient(0, winTop, 0, winTop + winH);
    glass.addColorStop(0, '#fff4cf');
    glass.addColorStop(1, '#f0cf8a');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.roundRect(winLeft, winTop, winW, winH, 7 * s);
    ctx.fill();

    // Roof: gabled, shingled
    const roofL = cx - hw - 10 * s, roofR = cx + hw + 10 * s;
    const roofTop = bodyTop - rh;
    const roofGrad = ctx.createLinearGradient(0, roofTop, 0, bodyTop);
    roofGrad.addColorStop(0, '#a4623c');
    roofGrad.addColorStop(1, '#7a4329');
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.moveTo(roofL, bodyTop + 4 * s);
    ctx.lineTo(cx, roofTop);
    ctx.lineTo(roofR, bodyTop + 4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,180,0.25)';
    ctx.beginPath();
    ctx.moveTo(roofL, bodyTop + 4 * s);
    ctx.lineTo(cx, roofTop);
    ctx.stroke();
    // shingle rows
    ctx.strokeStyle = 'rgba(60,25,10,0.25)';
    for (let i = 1; i < 4; i++) {
      const y = roofTop + (rh * i) / 4 + 2 * s;
      const half = ((roofR - roofL) / 2) * (1 - (y - roofTop) / rh) * 0.98;
      ctx.beginPath();
      ctx.moveTo(cx - half, y);
      ctx.lineTo(cx + half, y);
      ctx.stroke();
    }
    // Eave shadow
    ctx.fillStyle = 'rgba(40,20,10,0.25)';
    ctx.fillRect(cx - hw - 2 * s, bodyTop, hw * 2 + 4 * s, 4 * s);

    // Entrance: dark slot, landing board, little wooden lintel
    const ex = L.hive.entrance.x, ey = L.hive.entrance.y;
    ctx.fillStyle = '#2b1a0e';
    ctx.beginPath();
    ctx.roundRect(ex - 16 * s, ey - 6 * s, 32 * s, 12 * s, 4 * s);
    ctx.fill();
    ctx.fillStyle = '#8b5a34';
    ctx.fillRect(ex - 22 * s, ey + 6 * s, 44 * s, 5 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(ex - 22 * s, ey + 6 * s, 44 * s, 1.5 * s);
  }

  function paintCells(ctx, honey, flash, time) {
    const cap = geo.cells.length;
    const per = honey;
    // Comb backdrop (wax)
    for (let i = 0; i < cap; i++) {
      const c = geo.cells[i];
      const fill = BH.clamp(per - i, 0, 1);
      hexPath(ctx, c.x, c.y, c.r * 0.94);
      ctx.fillStyle = '#f7dd8f';
      ctx.fill();
      if (fill > 0.001) {
        ctx.save();
        hexPath(ctx, c.x, c.y, c.r * 0.84);
        ctx.clip();
        const top = c.y + c.r - fill * 2 * c.r;
        const g = ctx.createLinearGradient(0, top, 0, c.y + c.r);
        g.addColorStop(0, '#ffe49a');
        g.addColorStop(0.5, '#f7b733');
        g.addColorStop(1, '#d9800f');
        ctx.fillStyle = g;
        ctx.fillRect(c.x - c.r, top, c.r * 2, fill * 2 * c.r + 1);
        // surface shimmer on partially filled cells
        if (fill < 0.999) {
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.fillRect(c.x - c.r, top, c.r * 2, 1.2);
        } else {
          // capped cell: a pale wax lid with a tiny highlight
          ctx.fillStyle = 'rgba(255,250,225,0.45)';
          hexPath(ctx, c.x - c.r * 0.12, c.y - c.r * 0.12, c.r * 0.5);
          ctx.fill();
        }
        ctx.restore();
      }
      // cell wall
      hexPath(ctx, c.x, c.y, c.r * 0.94);
      ctx.strokeStyle = 'rgba(160,100,30,0.55)';
      ctx.lineWidth = Math.max(0.8, c.r * 0.12);
      ctx.stroke();
    }
    // A warm pulse when new honey lands
    if (flash > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255,200,90,${(flash * 0.22).toFixed(3)})`;
      ctx.fillRect(geo.winLeft, geo.winTop, geo.winW, geo.winH);
      ctx.restore();
    }
    // Sheen across the glass
    ctx.save();
    ctx.globalAlpha = 0.12 + 0.03 * Math.sin(time * 0.8);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(geo.winLeft + geo.winW * 0.1, geo.winTop + geo.winH);
    ctx.lineTo(geo.winLeft + geo.winW * 0.4, geo.winTop);
    ctx.lineTo(geo.winLeft + geo.winW * 0.5, geo.winTop);
    ctx.lineTo(geo.winLeft + geo.winW * 0.2, geo.winTop + geo.winH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /**
   * Draw the hive. honey = units of honey stored (1 unit fills 1 cell); flash = 0..1 glow after a deposit.
   */
  Hive.draw = function (ctx, honey, flash, time) {
    paintBody(ctx, honey);
    paintCells(ctx, honey, flash, time);
  };

  /** Where the colony's bees land and take off, in screen pixels. */
  Hive.entrance = () => L.hive.entrance;
  Hive.geometry = () => geo;
})();
