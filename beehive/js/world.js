/* Hive Meadow — garden layout (deterministic) and cached static scenery. */
(function () {
  'use strict';
  const BH = window.BH;

  // Flower species. nectar = relative yield, weight = how common it is in the meadow.
  const SPECIES = [
    { id: 'lavender', name: 'Lavender', petal: '#9d7cf0', core: '#6b4bc4', kind: 'spike', h: 1.2, w: 0.75, nectar: 1.0, weight: 3 },
    { id: 'sunflower', name: 'Sunflower', petal: '#ffc73d', core: '#5a3312', kind: 'disc', h: 1.7, w: 1.45, nectar: 1.3, weight: 1 },
    { id: 'daisy', name: 'Daisy', petal: '#fffaf1', core: '#ffc928', kind: 'daisy', h: 0.8, w: 0.9, nectar: 0.8, weight: 3 },
    { id: 'poppy', name: 'Poppy', petal: '#ff5a4a', core: '#2a1b1b', kind: 'cup', h: 0.95, w: 1.0, nectar: 0.7, weight: 2 },
    { id: 'clover', name: 'Clover', petal: '#f7a0cb', core: '#f08ab8', kind: 'ball', h: 0.45, w: 0.85, nectar: 1.1, weight: 3 },
    { id: 'cornflower', name: 'Cornflower', petal: '#4f8ff5', core: '#213f8c', kind: 'daisy', h: 1.0, w: 0.9, nectar: 0.9, weight: 2 },
  ];
  BH.SPECIES = SPECIES;

  function bezier(seg, t) {
    const u = 1 - t;
    const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return {
      x: a * seg.p0.x + b * seg.p1.x + c * seg.p2.x + d * seg.p3.x,
      y: a * seg.p0.y + b * seg.p1.y + c * seg.p2.y + d * seg.p3.y,
    };
  }

  function buildLayout(w, h, previous) {
    const rng = BH.makeRng(20240611);
    const s = BH.clamp(Math.min(w / 1100, h / 680), 0.5, 1.7);
    const horizon = h * 0.47;

    // ----- Beehive (the colony's home) -----
    const hive = { cx: w * 0.64, base: h * 0.85, hw: 74 * s, bh: 104 * s, rh: 44 * s };
    hive.left = hive.cx - hive.hw;
    hive.right = hive.cx + hive.hw;
    hive.top = hive.base - hive.bh - hive.rh;
    hive.entrance = { x: hive.cx, y: hive.base - 16 * s };

    // ----- Village -----
    const wallColors = ['#f2d6ae', '#c8e3cf', '#f5c7bd', '#d5d2f0', '#fbe6a0'];
    const roofColors = ['#b5573f', '#7b4a37', '#8c3b3b', '#4f6d8f', '#9a5a3a'];
    const houses = [];
    const windows = [];
    let hx = w * 0.035;
    for (let i = 0; i < 5 && hx < w * 0.4; i++) {
      const hwid = (50 + rng() * 22) * s;
      const hh = (38 + rng() * 14) * s;
      const base = horizon + h * (0.05 + rng() * 0.07);
      const house = {
        x: hx + hwid / 2, base, w: hwid, h: hh, roofH: hh * 0.62,
        wall: wallColors[i % wallColors.length], roof: roofColors[i % roofColors.length],
        steeple: i === 2, chimney: rng() < 0.6,
      };
      houses.push(house);
      const cols = hwid > 60 * s ? 2 : 1;
      for (let c = 0; c < cols; c++) {
        const wx = hx + (c + 0.5) * (hwid / cols) - 4 * s;
        windows.push({ x: wx, y: base - hh * 0.8, w: 8 * s, h: 9 * s, house: i });
      }
      hx += hwid + (12 + rng() * 16) * s;
    }
    const well = { x: w * 0.3, base: horizon + h * 0.135, s };

    // ----- Paths (cubic beziers) -----
    const vY = horizon + h * 0.15;
    const pathSegs = [
      {
        p0: { x: w * 0.2, y: vY }, p1: { x: w * 0.36, y: h * 0.64 },
        p2: { x: w * 0.4, y: h * 0.9 }, p3: { x: hive.cx - hive.hw * 0.8, y: hive.base + 6 * s },
      },
      {
        p0: { x: w * 0.2, y: vY }, p1: { x: w * 0.1, y: h * 0.7 },
        p2: { x: w * 0.02, y: h * 0.9 }, p3: { x: -20, y: h + 20 },
      },
    ];
    const pathSamples = [];
    for (const seg of pathSegs) for (let i = 0; i <= 40; i++) pathSamples.push(bezier(seg, i / 40));

    const nearPath = (x, y, r) => {
      for (const p of pathSamples) if (BH.dist(x, y, p.x, p.y) < r) return true;
      return false;
    };
    const inHive = (x, y) =>
      x > hive.left - 46 * s && x < hive.right + 46 * s && y > hive.top - 40 * s && y < hive.base + 40 * s;
    const inVillage = (x, y) => x < w * 0.42 && y < horizon + h * 0.2;

    // ----- Flower patches -----
    const flowers = [];
    const totalWeight = SPECIES.reduce((a, sp) => a + sp.weight, 0);
    const pickSpecies = () => {
      let r = rng() * totalWeight;
      for (let i = 0; i < SPECIES.length; i++) {
        r -= SPECIES[i].weight;
        if (r <= 0) return i;
      }
      return 0;
    };
    for (let p = 0; p < 11; p++) {
      const cx = w * (0.03 + rng() * 0.94);
      const cy = horizon + h * (0.1 + rng() * 0.38);
      const patchSpecies = pickSpecies();
      const count = 5 + ((rng() * 5) | 0);
      for (let k = 0; k < count; k++) {
        let x = 0, y = 0, ok = false;
        for (let attempt = 0; attempt < 30 && !ok; attempt++) {
          const ang = rng() * BH.TAU;
          const rad = Math.sqrt(rng()) * 70 * s;
          x = cx + Math.cos(ang) * rad * 1.3;
          y = cy + Math.sin(ang) * rad * 0.55;
          ok = y > horizon + h * 0.09 && y < h - 14 * s && !inHive(x, y) && !nearPath(x, y, 20 * s) && !inVillage(x, y);
        }
        if (!ok) continue;
        // Mostly the patch species, sometimes a neighbour for variety
        const sp = rng() < 0.75 ? patchSpecies : pickSpecies();
        const def = SPECIES[sp];
        flowers.push({
          id: flowers.length, x, y, sp,
          stem: (26 + rng() * 14) * s * def.h,
          size: (5.5 + rng() * 2.5) * s * def.w,
          lean: (rng() - 0.5) * 0.35,
          sway: rng() * BH.TAU,
          petals: 5 + ((rng() * 3) | 0),
          nectar: 0.55 + rng() * 0.45,
          bloom: 1,
          visits: 0,
        });
      }
    }
    flowers.sort((a, b) => a.y - b.y);
    flowers.forEach((f, i) => (f.id = i));
    // Keep nectar/visit history across resizes when the meadow is rebuilt.
    if (previous && previous.flowers) {
      flowers.forEach((f, i) => {
        const old = previous.flowers[i];
        if (old && old.sp === f.sp) {
          f.nectar = old.nectar;
          f.bloom = old.bloom;
          f.visits = old.visits;
        }
      });
    }

    // ----- Trees & bushes -----
    const trees = [];
    for (let i = 0; i < 22; i++) {
      trees.push({
        x: rng() * w * 1.06 - w * 0.03, base: horizon + rng() * h * 0.02 - 2, far: true,
        pine: rng() < 0.55, r: (14 + rng() * 10) * s, hgt: (34 + rng() * 22) * s, tone: rng(),
      });
    }
    const nearTrees = [
      { x: w * 0.955, base: h * 0.7, far: false, pine: false, r: 62 * s, hgt: 118 * s, tone: 0.3 },
      { x: w * 0.79, base: horizon + h * 0.05, far: false, pine: true, r: 30 * s, hgt: 90 * s, tone: 0.7 },
      { x: w * 0.47, base: horizon + h * 0.03, far: false, pine: false, r: 36 * s, hgt: 88 * s, tone: 0.1 },
    ];
    trees.push(...nearTrees);
    trees.sort((a, b) => a.base - b.base);

    const bushes = [];
    for (let i = 0; i < 26; i++) {
      const x = rng() * w;
      const y = horizon + h * (0.02 + rng() * 0.5);
      if (inHive(x, y) || nearPath(x, y, 14 * s)) continue;
      bushes.push({ x, y, r: (12 + rng() * 10) * s, tone: rng() });
    }
    bushes.sort((a, b) => a.y - b.y);

    // Picket fence along the village front
    const fence = { x0: w * 0.02, x1: w * 0.36, y: vY + 18 * s, s };

    return {
      w, h, s, horizon, hive, houses, windows, well, pathSegs, pathSamples, fence,
      trees, bushes, flowers, species: SPECIES,
    };
  }

  // ----- Static scenery, painted once per resize into an offscreen canvas -----

  function paintHills(ctx, L) {
    const { w, h, horizon } = L;
    const ridge = (y0, amp, freq, phase, color) => {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 8; x += 8) {
        const y = y0 - amp * (0.5 + 0.5 * Math.sin(x * freq + phase) * 0.8 + 0.2 * Math.sin(x * freq * 2.7 + phase * 2));
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    ridge(horizon + 6, h * 0.11, 0.0042, 1.2, '#b5dcc0');
    ridge(horizon + 14, h * 0.07, 0.0061, 4.1, '#8fc99b');
  }

  function paintTree(ctx, t, s) {
    const { x, base, r, hgt } = t;
    const trunkW = Math.max(3, r * 0.16);
    ctx.fillStyle = 'rgba(70,45,28,0.9)';
    ctx.fillRect(x - trunkW / 2, base - hgt * 0.32, trunkW, hgt * 0.32);
    if (t.pine) {
      const tiers = 4;
      for (let k = 0; k < tiers; k++) {
        const ty = base - hgt * (0.26 + k * 0.2);
        const tw = r * (1.05 - k * 0.2);
        ctx.beginPath();
        ctx.moveTo(x, ty - hgt * 0.26);
        ctx.lineTo(x + tw, ty + hgt * 0.03);
        ctx.lineTo(x - tw, ty + hgt * 0.03);
        ctx.closePath();
        ctx.fillStyle = k % 2 ? '#2f7150' : '#3a8560';
        ctx.fill();
      }
      return;
    }
    const cy = base - hgt * 0.62;
    const dark = t.tone < 0.5 ? '#2f7a4b' : '#3d8f55';
    const mid = t.tone < 0.5 ? '#44935b' : '#55a866';
    const light = '#7cc27a';
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(x, cy, r, 0, BH.TAU); ctx.fill();
    ctx.fillStyle = mid;
    ctx.beginPath(); ctx.arc(x - r * 0.28, cy - r * 0.15, r * 0.72, 0, BH.TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.35, cy + r * 0.1, r * 0.55, 0, BH.TAU); ctx.fill();
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.arc(x - r * 0.4, cy - r * 0.4, r * 0.32, 0, BH.TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function paintHouse(ctx, hs, wins) {
    const { x, base, w, h, roofH, wall, roof } = hs;
    const left = x - w / 2;
    const top = base - h;
    // walls with a soft shade on the right
    ctx.fillStyle = wall;
    ctx.fillRect(left, top, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    ctx.fillRect(x + w * 0.18, top, w * 0.32, h);
    // roof
    ctx.beginPath();
    ctx.moveTo(left - w * 0.08, top + 1);
    ctx.lineTo(x, top - roofH);
    ctx.lineTo(x + w / 2 + w * 0.08, top + 1);
    ctx.closePath();
    ctx.fillStyle = roof;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(x, top - roofH);
    ctx.lineTo(x + w / 2 + w * 0.08, top + 1);
    ctx.lineTo(x, top + 1);
    ctx.closePath();
    ctx.fill();
    if (hs.steeple) {
      const sw = w * 0.22;
      ctx.fillStyle = wall;
      ctx.fillRect(x - sw / 2, top - roofH - h * 0.5, sw, h * 0.5);
      ctx.fillStyle = roof;
      ctx.beginPath();
      ctx.moveTo(x - sw * 0.7, top - roofH - h * 0.5);
      ctx.lineTo(x, top - roofH - h * 0.95);
      ctx.lineTo(x + sw * 0.7, top - roofH - h * 0.5);
      ctx.closePath();
      ctx.fill();
    }
    if (hs.chimney) {
      ctx.fillStyle = '#7a5a4c';
      ctx.fillRect(x + w * 0.2, top - roofH * 0.9, w * 0.1, roofH * 0.7);
    }
    // door
    ctx.fillStyle = '#6b4330';
    const dw = w * 0.16, dh = h * 0.42;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x - dw / 2, base - dh, dw, dh, [dw / 2, dw / 2, 0, 0]) : ctx.rect(x - dw / 2, base - dh, dw, dh);
    ctx.fill();
    // window frames (the glow is drawn dynamically at night, see env.js)
    for (const win of wins) {
      ctx.fillStyle = '#5b3d2c';
      ctx.fillRect(win.x - 1.5, win.y - 1.5, win.w + 3, win.h + 3);
      ctx.fillStyle = '#e9f4ff';
      ctx.fillRect(win.x, win.y, win.w, win.h);
    }
  }

  function paintWell(ctx, wl) {
    const { x, base, s } = wl;
    ctx.fillStyle = '#8f8a84';
    ctx.beginPath();
    ctx.ellipse(x, base, 18 * s, 7 * s, 0, 0, BH.TAU);
    ctx.fill();
    ctx.fillStyle = '#b9b2aa';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * BH.TAU;
      ctx.fillRect(x + Math.cos(a) * 15 * s - 2.5 * s, base - 14 * s + Math.sin(a) * 4 * s, 5 * s, 12 * s);
    }
    ctx.fillStyle = '#6b4330';
    ctx.fillRect(x - 15 * s, base - 30 * s, 2.5 * s, 22 * s);
    ctx.fillRect(x + 12.5 * s, base - 30 * s, 2.5 * s, 22 * s);
    ctx.beginPath();
    ctx.moveTo(x - 20 * s, base - 28 * s);
    ctx.lineTo(x, base - 42 * s);
    ctx.lineTo(x + 20 * s, base - 28 * s);
    ctx.closePath();
    ctx.fillStyle = '#a4553c';
    ctx.fill();
  }

  function paintFence(ctx, f) {
    const { x0, x1, y, s } = f;
    ctx.fillStyle = '#fffdf6';
    for (let x = x0; x < x1; x += 11 * s) {
      ctx.beginPath();
      ctx.rect(x, y - 16 * s, 5 * s, 16 * s);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y - 16 * s);
      ctx.lineTo(x + 2.5 * s, y - 19 * s);
      ctx.lineTo(x + 5 * s, y - 16 * s);
      ctx.fill();
    }
    ctx.fillStyle = '#f1ead8';
    ctx.fillRect(x0, y - 12 * s, x1 - x0, 3 * s);
    ctx.fillRect(x0, y - 5 * s, x1 - x0, 3 * s);
  }

  function paintPath(ctx, L) {
    const widthOuter = 26 * L.s;
    const drawAll = (width, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const seg of L.pathSegs) {
        ctx.beginPath();
        ctx.moveTo(seg.p0.x, seg.p0.y);
        ctx.bezierCurveTo(seg.p1.x, seg.p1.y, seg.p2.x, seg.p2.y, seg.p3.x, seg.p3.y);
        ctx.stroke();
      }
    };
    drawAll(widthOuter + 4 * L.s, 'rgba(90,120,60,0.35)');
    drawAll(widthOuter, '#e2cfa4');
    drawAll(widthOuter * 0.6, '#efe2c2');
    // stepping stones
    const rng = BH.makeRng(77);
    for (const p of L.pathSamples) {
      for (let k = 0; k < 2; k++) {
        const ox = (rng() - 0.5) * widthOuter * 0.7;
        const oy = (rng() - 0.5) * widthOuter * 0.7;
        ctx.fillStyle = rng() < 0.5 ? 'rgba(160,130,95,0.35)' : 'rgba(255,250,235,0.5)';
        ctx.beginPath();
        ctx.ellipse(p.x + ox, p.y + oy, (2 + rng() * 2.5) * L.s, (1.5 + rng() * 2) * L.s, rng() * 3, 0, BH.TAU);
        ctx.fill();
      }
    }
  }

  function paintGround(ctx, L) {
    const { w, h, horizon, s } = L;
    const g = ctx.createLinearGradient(0, horizon, 0, h);
    g.addColorStop(0, '#b4e08f');
    g.addColorStop(0.5, '#95cc78');
    g.addColorStop(1, '#6eb263');
    ctx.fillStyle = g;
    ctx.fillRect(0, horizon, w, h - horizon);
    // soft light patches
    const rng = BH.makeRng(991);
    for (let i = 0; i < 40; i++) {
      const x = rng() * w, y = horizon + rng() * (h - horizon);
      ctx.fillStyle = 'rgba(255,255,220,0.06)';
      ctx.beginPath();
      ctx.ellipse(x, y, (60 + rng() * 120) * s, (14 + rng() * 26) * s, 0, 0, BH.TAU);
      ctx.fill();
    }
    // grass blades
    ctx.lineWidth = 1.2 * s;
    for (let i = 0; i < 1400; i++) {
      const x = rng() * w;
      const y = horizon + 6 + rng() * (h - horizon);
      const depth = (y - horizon) / (h - horizon);
      ctx.strokeStyle = rng() < 0.5 ? 'rgba(60,120,55,0.35)' : 'rgba(200,240,150,0.35)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + (rng() - 0.5) * 4 * s, y - 3 * s * (0.5 + depth), x + (rng() - 0.5) * 5 * s, y - (4 + rng() * 5) * s * (0.5 + depth));
      ctx.stroke();
    }
  }

  function paintBush(ctx, b) {
    ctx.fillStyle = b.tone < 0.5 ? '#3f8f52' : '#4c9c5c';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(b.x - b.r * 0.9, b.y, b.r * 0.7, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(b.x + b.r * 0.9, b.y, b.r * 0.7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.5, b.r * 0.45, 0, BH.TAU); ctx.fill();
  }

  /** Paint everything that never changes into an offscreen canvas (cheap per-frame blits). */
  BH.paintStatic = function (L, dpr) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(L.w * dpr);
    canvas.height = Math.round(L.h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintHills(ctx, L);
    paintGround(ctx, L);
    for (const t of L.trees) if (t.far) paintTree(ctx, t, L.s);
    L.houses.forEach((hs, i) => paintHouse(ctx, hs, L.windows.filter((win) => win.house === i)));
    paintPath(ctx, L);
    paintWell(ctx, L.well);
    paintFence(ctx, L.fence);
    for (const b of L.bushes) paintBush(ctx, b);
    for (const t of L.trees) if (!t.far) paintTree(ctx, t, L.s);
    return canvas;
  };

  let current = null;
  BH.Garden = {
    buildLayout,
    current: () => current,
    setCurrent: (layout) => {
      current = layout;
    },
  };
})();
