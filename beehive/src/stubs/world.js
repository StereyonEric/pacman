/* STUB World — minimal reference implementation of the BH.World contract.
 * Flat colours, no caching. Used by dev.html?stub=world for isolated testing. */
(function () {
  'use strict';
  const BH = window.BH, G = BH.geom, P = BH.palette;
  let L;
  const drawables = [];

  function houseDrawable(h) {
    return {
      kind: 'house', y: h.y, x: h.x, house: h,
      draw(ctx) {
        ctx.fillStyle = h.wall;
        ctx.fillRect(h.x - h.w / 2, h.y - h.h, h.w, h.h);
        ctx.fillStyle = h.roof === 'thatch' ? P.roofThatch : h.roof === 'slate' ? P.roofSlate : P.roofTerracotta;
        ctx.beginPath();
        ctx.moveTo(h.x - h.w / 2 - 8, h.y - h.h);
        ctx.lineTo(h.x, h.y - h.h - h.depth);
        ctx.lineTo(h.x + h.w / 2 + 8, h.y - h.h);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = P.timber; ctx.fillRect(h.x - 8, h.y - 22, 16, 22);
      },
    };
  }
  function treeDrawable(t) {
    return {
      kind: 'tree', y: t.y, x: t.x, tree: t,
      draw(ctx) {
        ctx.fillStyle = P.woodDark; ctx.fillRect(t.x - t.r * 0.1, t.y - t.r * 0.9, t.r * 0.2, t.r * 0.9);
        ctx.fillStyle = t.kind === 'pine' ? '#3d6e45' : t.kind === 'fruit' ? '#79a957' : t.kind === 'bush' ? '#5c8f45' : '#4f8a46';
        ctx.beginPath(); ctx.arc(t.x, t.y - t.r * (t.kind === 'bush' ? 0.6 : 1.2), t.r, 0, BH.TAU); ctx.fill();
        if (t.blossom) { ctx.fillStyle = '#f6d6e4'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(t.x + Math.cos(i * 2.4) * t.r * 0.6, t.y - t.r * 1.2 + Math.sin(i * 2.4) * t.r * 0.6, 4, 0, BH.TAU); ctx.fill(); } }
      },
    };
  }
  function propDrawable(p) {
    return {
      kind: 'prop', y: p.y, x: p.x, prop: p,
      draw(ctx) {
        ctx.fillStyle = p.kind === 'rock' ? P.stoneDark : p.kind === 'lamp' ? '#333' : P.wood;
        if (p.kind === 'lamp') { ctx.fillRect(p.x - 1.5, p.y - 30, 3, 30); ctx.fillStyle = '#ffe9a8'; ctx.fillRect(p.x - 4, p.y - 36, 8, 8); }
        else if (p.kind === 'windmill') { ctx.fillRect(p.x - 25, p.y - 90, 50, 90); }
        else { const r = p.r || 10; ctx.fillRect(p.x - r, p.y - r, r * 2, r); }
      },
    };
  }

  BH.World = {
    stub: true,
    init() {
      L = BH.layout;
      drawables.length = 0;
      for (const h of L.houses) drawables.push(houseDrawable(h));
      for (const t of L.trees) drawables.push(treeDrawable(t));
      for (const p of L.props) drawables.push(propDrawable(p));
    },
    update() {},
    drawGround(ctx) {
      ctx.fillStyle = P.grass; ctx.fillRect(0, 0, L.width, L.height);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const p of L.paths) {
        ctx.strokeStyle = p.kind === 'grass' ? P.grassLight : P.path;
        if (p.disc) { ctx.fillStyle = P.stone; ctx.beginPath(); ctx.arc(p.disc.x, p.disc.y, p.disc.r, 0, BH.TAU); ctx.fill(); continue; }
        ctx.lineWidth = p.width; ctx.beginPath(); ctx.moveTo(p.poly[0][0], p.poly[0][1]);
        for (const q of p.poly) ctx.lineTo(q[0], q[1]);
        ctx.stroke();
      }
      ctx.strokeStyle = P.water;
      for (const s of L.water.streams) { ctx.lineWidth = s.width; ctx.beginPath(); ctx.moveTo(s.poly[0][0], s.poly[0][1]); for (const q of s.poly) ctx.lineTo(q[0], q[1]); ctx.stroke(); }
      const pd = L.water.pond; ctx.fillStyle = P.water; ctx.beginPath(); ctx.ellipse(pd.x, pd.y, pd.rx, pd.ry, 0, 0, BH.TAU); ctx.fill();
      ctx.fillStyle = P.wood; for (const b of L.bridges) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle); ctx.fillRect(-b.length / 2, -b.width / 2, b.length, b.width); ctx.restore(); }
      for (const b of L.beds) if (b.soil) { ctx.fillStyle = P.soil; G.traceShape(ctx, b.shape); ctx.fill(); }
      ctx.fillStyle = P.stone; ctx.beginPath(); ctx.arc(L.hive.x, L.hive.y, L.hive.clearingR, 0, BH.TAU); ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
    },
    drawShadows(ctx) {
      const sun = BH.Env && BH.Env.sun; if (!sun || !sun.shadowAlpha) return;
      ctx.fillStyle = BH.color.rgba('#20341a', 0.25 * sun.shadowAlpha);
      for (const t of L.trees) { const hgt = t.r * 1.6; ctx.beginPath(); ctx.ellipse(t.x + sun.shadowX * hgt, t.y + sun.shadowY * hgt, t.r, t.r * 0.6, 0, 0, BH.TAU); ctx.fill(); }
    },
    collect(out, view) {
      for (const d of drawables) if (view.inView(d.x, d.y, 200)) out.push(d);
      const env = BH.Env;
      if (env && env.darkness > 0.2) {
        for (const p of L.props) if (p.kind === 'lamp') env.addLight(p.x, p.y - 34, 70, P.lampGlow, 0.9);
        for (const h of L.houses) env.addLight(h.x, h.y - 14, 60, P.windowGlow, 0.7);
      }
    },
    canPlant(x, y) {
      if (x < 10 || y < 10 || x > L.width - 10 || y > L.height - 10) return false;
      for (const s of L.keepOut) if (G.shapeContains(s, x, y)) return false;
      for (const p of L.paths) { if (p.disc) { if (Math.hypot(x - p.disc.x, y - p.disc.y) < p.disc.r + 6) return false; } else if (G.distToPolyline(x, y, p.poly) < p.width / 2 + 6) return false; }
      for (const s of L.water.streams) if (G.distToPolyline(x, y, s.poly) < s.width / 2 + 6) return false;
      return true;
    },
    isWater(x, y) {
      const pd = L.water.pond; if (G.shapeContains({ type: 'ellipse', x: pd.x, y: pd.y, rx: pd.rx, ry: pd.ry }, x, y)) return true;
      for (const s of L.water.streams) if (G.distToPolyline(x, y, s.poly) < s.width / 2) return true;
      return false;
    },
  };
})();
