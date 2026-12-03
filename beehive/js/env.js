/* Hive Meadow — sky, light, weather visuals and ambient life (butterflies, fireflies, motes). */
(function () {
  'use strict';
  const BH = window.BH;
  const Env = (BH.Env = {});

  const DAY_TOP = [84, 164, 232], DAY_BOT = [198, 235, 255];
  const NIGHT_TOP = [6, 13, 34], NIGHT_BOT = [26, 48, 90];
  const DUSK_TOP = [96, 84, 170], DUSK_BOT = [255, 168, 118];
  const OVERCAST = [150, 162, 176];

  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rgb = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

  let L = null;
  let stars = [], clouds = [], motes = [], fireflies = [], butterflies = [], drops = [];
  const DROP_COUNT = 240;

  /** Light and sky values derived from the clock; cached per frame in Env.light. */
  Env.light = { night: 1, sunset: 0, sky: null, top: null, bot: null };

  Env.setup = function (layout) {
    L = layout;
    const rng = BH.makeRng(4242);
    stars = Array.from({ length: 140 }, () => ({ fx: rng(), fy: rng() * 0.58, r: 0.4 + rng() * 1.2, tw: rng() * BH.TAU }));
    const cloudSeeds = Array.from({ length: 9 }, () => ({ fx: rng(), fy: 0.06 + rng() * 0.26, s: 0.7 + rng() * 0.8, v: 3 + rng() * 6 }));
    const prev = clouds;
    clouds = cloudSeeds.map((c, i) => {
      const puffs = [];
      const n = 4 + ((rng() * 3) | 0);
      for (let k = 0; k < n; k++) puffs.push({ dx: (k - n / 2) * 0.55 + (rng() - 0.5) * 0.3, dy: (rng() - 0.5) * 0.35 * (k % 2 ? 1 : -1), r: 0.45 + rng() * 0.35 });
      const old = prev[i];
      return { ...c, x: old ? old.x : c.fx * L.w, a: old ? old.a : 0, puffs };
    });
    motes = Array.from({ length: 46 }, () => ({ x: rng() * L.w, y: L.horizon * 0.2 + rng() * (L.h * 0.8), r: 0.7 + rng() * 1.3, ph: rng() * BH.TAU, vy: -2 - rng() * 4 }));
    if (!fireflies.length) fireflies = Array.from({ length: 26 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, ph: rng() * BH.TAU, tx: 0, ty: 0 }));
    fireflies.forEach((f) => {
      if (!f.x) {
        f.x = rng() * L.w; f.y = L.horizon + rng() * (L.h - L.horizon) * 0.8;
        f.tx = f.x; f.ty = f.y;
      }
    });
    if (!butterflies.length) {
      const colors = ['#ff8fb1', '#ffd166', '#8ecbff', '#c59bff'];
      butterflies = colors.map((c, i) => ({ x: L.w * (0.2 + i * 0.2), y: L.h * 0.6, tx: L.w * 0.5, ty: L.h * 0.5, color: c, ph: i * 1.7, t: 0, vis: 1, pause: 0 }));
    }
    if (!drops.length) {
      const r2 = BH.makeRng(99);
      drops = Array.from({ length: DROP_COUNT }, () => ({ x: r2(), y: r2(), sp: 0.8 + r2() * 0.6, len: 8 + r2() * 8 }));
    }
  };

  function pickFlowerTarget() {
    const f = BH.pick(L.flowers);
    return { x: f.x, y: f.y - f.stem * 0.9 };
  }

  Env.update = function (dt, st) {
    const L_ = L;
    // Light values
    const d = st.daylight;
    const night = BH.clamp(1 - d * 1.7, 0, 1);
    const sunset = BH.clamp(Math.exp(-Math.pow(st.hour - 6.8, 2) / 3) + Math.exp(-Math.pow(st.hour - 18.9, 2) / 3), 0, 1);
    const light = Env.light;
    light.night = night;
    light.sunset = sunset;
    // Sky colours: day -> dusk -> night, overcast greys it out in rain.
    let top = mix(NIGHT_TOP, DAY_TOP, d);
    let bot = mix(NIGHT_BOT, DAY_BOT, d);
    top = mix(top, DUSK_TOP, sunset * 0.75);
    bot = mix(bot, DUSK_BOT, sunset * 0.8);
    top = mix(top, OVERCAST, st.cover * 0.55);
    bot = mix(bot, OVERCAST, st.cover * 0.55);
    light.top = top;
    light.bot = bot;

    // Clouds drift; the number visible follows the weather's cover.
    const n = clouds.length;
    clouds.forEach((c, i) => {
      c.x += c.v * dt * L_.s * (1 + st.cover);
      if (c.x > L_.w + 220 * L_.s) c.x = -220 * L_.s;
      const target = i / n < st.cover * 1.25 ? 1 : 0;
      c.a += (target - c.a) * Math.min(1, dt * 0.6);
    });

    for (const m of motes) {
      m.y += m.vy * dt * 0.5;
      m.x += (6 + st.wind * 14) * dt * L_.s;
      if (m.y < L_.horizon * 0.1) m.y = L_.h * 0.9;
      if (m.x > L_.w + 10) m.x = -10;
    }

    // Fireflies wander and only glow at night
    for (const f of fireflies) {
      f.ph += dt * 2.2;
      if (BH.dist(f.x, f.y, f.tx, f.ty) < 12) {
        f.tx = L_.w * (0.02 + Math.random() * 0.96);
        f.ty = L_.horizon + L_.h * (0.05 + Math.random() * 0.5);
      }
      const ang = Math.atan2(f.ty - f.y, f.tx - f.x);
      f.vx += (Math.cos(ang) * 16 - f.vx) * dt * 1.2;
      f.vy += (Math.sin(ang) * 10 - f.vy) * dt * 1.2;
      f.x += f.vx * dt * L_.s;
      f.y += f.vy * dt * L_.s;
    }

    // Butterflies flutter between flowers in daylight, rest out of sight at night
    const dayOK = d > 0.3 && st.rain < 0.2 ? 1 : 0;
    for (const b of butterflies) {
      b.vis += (dayOK - b.vis) * Math.min(1, dt * 1.5);
      b.t += dt;
      if (b.pause > 0) b.pause -= dt;
      else if (BH.dist(b.x, b.y, b.tx, b.ty) < 10) {
        const p = pickFlowerTarget();
        b.tx = p.x + (Math.random() - 0.5) * 18;
        b.ty = p.y + (Math.random() - 0.5) * 10;
        b.pause = 0.8 + Math.random() * 1.6;
      }
      const ang = Math.atan2(b.ty - b.y, b.tx - b.x);
      const sp = b.pause > 0 ? 0 : 42 * L_.s;
      b.x += Math.cos(ang) * sp * dt + Math.sin(b.t * 9) * 6 * dt * L_.s;
      b.y += Math.sin(ang) * sp * dt + Math.cos(b.t * 7) * 4 * dt * L_.s;
    }

    // Rain drops fall while it rains (count eases with intensity)
    for (const dr of drops) {
      dr.y += dr.sp * dt * (1.1 + st.wind * 0.5);
      dr.x += st.wind * dt * 0.03;
      if (dr.y > 1.05) { dr.y = -0.05; dr.x = Math.random(); }
      if (dr.x > 1.02) dr.x = -0.02;
    }
  };

  function drawSky(ctx, st) {
    const { w, h, horizon, s } = L;
    const light = Env.light;
    const g = ctx.createLinearGradient(0, 0, 0, horizon + 40);
    g.addColorStop(0, rgb(light.top));
    g.addColorStop(1, rgb(light.bot));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // stars
    const starAlpha = BH.clamp(light.night * 1.1 - st.cover * 0.8, 0, 1);
    if (starAlpha > 0.01) {
      for (const st2 of stars) {
        const tw = 0.6 + 0.4 * Math.sin(st.time * 2 + st2.tw);
        ctx.fillStyle = `rgba(255,255,240,${(starAlpha * tw).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(st2.fx * w, st2.fy * h, st2.r * s, 0, BH.TAU);
        ctx.fill();
      }
    }

    // sun
    const sunT = (st.hour - 6) / 12;
    if (sunT > -0.04 && sunT < 1.04) {
      const t = BH.clamp(sunT, 0, 1);
      const x = w * (0.06 + 0.88 * t);
      const y = horizon - Math.sin(Math.PI * t) * horizon * 0.78 + 8 * s;
      const vis = BH.clamp(1 - st.cover * 0.85, 0.15, 1) * BH.clamp(sunT * 6, 0, 1) * BH.clamp((1.04 - sunT) * 6, 0, 1);
      const disc = mix([255, 244, 190], [255, 170, 110], light.sunset * 0.8);
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 170 * s);
      glow.addColorStop(0, rgba(disc, 0.55 * vis));
      glow.addColorStop(1, rgba(disc, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(x - 170 * s, y - 170 * s, 340 * s, 340 * s);
      ctx.fillStyle = rgba(disc, 0.95 * vis);
      ctx.beginPath();
      ctx.arc(x, y, 24 * s, 0, BH.TAU);
      ctx.fill();
    }

    // moon
    const moonT = ((st.hour - 19 + 24) % 24) / 12;
    if (moonT <= 1 && light.night > 0.05) {
      const x = w * (0.06 + 0.88 * moonT);
      const y = horizon - Math.sin(Math.PI * moonT) * horizon * 0.7 + 8 * s;
      const a = light.night * BH.clamp(1 - st.cover * 0.9, 0.1, 1);
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 120 * s);
      glow.addColorStop(0, `rgba(210,225,255,${0.3 * a})`);
      glow.addColorStop(1, 'rgba(210,225,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 120 * s, y - 120 * s, 240 * s, 240 * s);
      ctx.fillStyle = `rgba(243,247,255,${a})`;
      ctx.beginPath();
      ctx.arc(x, y, 17 * s, 0, BH.TAU);
      ctx.fill();
      ctx.fillStyle = `rgba(190,200,225,${0.5 * a})`;
      ctx.beginPath(); ctx.arc(x - 5 * s, y - 3 * s, 4 * s, 0, BH.TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 6 * s, y + 5 * s, 3 * s, 0, BH.TAU); ctx.fill();
    }

    // clouds
    for (const c of clouds) {
      if (c.a < 0.02) continue;
      const cy = c.fy * h;
      const sc = c.s * 42 * s;
      const shade = BH.clamp(1 - light.night * 0.55 - st.cover * 0.25, 0.25, 1);
      ctx.fillStyle = `rgba(${255 * shade | 0},${255 * shade | 0},${(250 * shade) | 0},${(0.92 * c.a).toFixed(3)})`;
      ctx.beginPath();
      for (const p of c.puffs) {
        ctx.moveTo(c.x + p.dx * sc + p.r * sc, cy + p.dy * sc);
        ctx.arc(c.x + p.dx * sc, cy + p.dy * sc, p.r * sc, 0, BH.TAU);
      }
      ctx.fill();
    }
  }

  /** Painted before the garden so the sky is behind everything. */
  Env.drawSky = function (ctx, st) {
    drawSky(ctx, st);
  };

  /** Painted over the static garden: night tint, warm light, window glow, rain dimming. */
  Env.drawLighting = function (ctx, st) {
    const { w, h, s } = L;
    const light = Env.light;
    if (light.night > 0.01) {
      ctx.fillStyle = `rgba(8,18,52,${(light.night * 0.42).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (light.sunset > 0.02) {
      ctx.fillStyle = `rgba(255,150,80,${(light.sunset * 0.1).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (st.cover > 0.01) {
      ctx.fillStyle = `rgba(90,100,118,${(st.cover * 0.12).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (st.rain > 0.01) {
      ctx.fillStyle = `rgba(40,60,90,${(st.rain * 0.14).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
    // Windows glow as the night falls
    if (light.night > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const win of L.windows) {
        const flick = 0.9 + 0.1 * Math.sin(st.time * 3 + win.x);
        const a = light.night * flick;
        const cx = win.x + win.w / 2, cy = win.y + win.h / 2;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 26 * s);
        g.addColorStop(0, `rgba(255,205,120,${(0.45 * a).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255,205,120,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - 26 * s, cy - 26 * s, 52 * s, 52 * s);
        ctx.fillStyle = `rgba(255,214,140,${a.toFixed(3)})`;
        ctx.fillRect(win.x, win.y, win.w, win.h);
      }
      ctx.restore();
    }
  };

  /** Drawn after the flowers and before the bees. */
  Env.drawMotes = function (ctx, st) {
    const light = Env.light;
    const a = BH.clamp(st.daylight * 1.2 - st.cover * 0.3, 0, 0.7);
    if (a < 0.01) return;
    ctx.fillStyle = `rgba(255,236,170,${a.toFixed(3)})`;
    for (const m of motes) {
      const tw = 0.5 + 0.5 * Math.sin(st.time * 1.5 + m.ph);
      ctx.globalAlpha = tw;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * L.s, 0, BH.TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  Env.drawButterflies = function (ctx, st) {
    for (const b of butterflies) {
      if (b.vis < 0.03) continue;
      const flap = Math.abs(Math.sin(b.t * 14));
      const sz = 5 * L.s;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.globalAlpha = b.vis * 0.95;
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.ellipse(-sz * 0.7, -sz * 0.2, sz * 0.9 * (0.3 + flap * 0.7), sz * 0.7, -0.4, 0, BH.TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(sz * 0.7, -sz * 0.2, sz * 0.9 * (0.3 + flap * 0.7), sz * 0.7, 0.4, 0, BH.TAU); ctx.fill();
      ctx.fillStyle = 'rgba(60,40,30,0.8)';
      ctx.fillRect(-0.6, -sz * 0.6, 1.2, sz * 1.2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };

  Env.drawFireflies = function (ctx, st) {
    const night = Env.light.night;
    if (night < 0.05) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of fireflies) {
      const glow = (0.5 + 0.5 * Math.sin(f.ph * 1.7)) * night;
      if (glow < 0.05) continue;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 12 * L.s);
      g.addColorStop(0, `rgba(230,255,140,${(0.8 * glow).toFixed(3)})`);
      g.addColorStop(1, 'rgba(230,255,140,0)');
      ctx.fillStyle = g;
      ctx.fillRect(f.x - 12 * L.s, f.y - 12 * L.s, 24 * L.s, 24 * L.s);
    }
    ctx.restore();
  };

  Env.drawRain = function (ctx, st) {
    if (st.rain < 0.02) return;
    const { w, h, s } = L;
    const count = Math.round(DROP_COUNT * st.rain);
    ctx.strokeStyle = 'rgba(190,215,240,0.55)';
    ctx.lineWidth = 1.1 * s;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const d = drops[i];
      const x = d.x * w, y = d.y * h;
      ctx.moveTo(x, y);
      ctx.lineTo(x - d.len * s * 0.25 + st.wind * 2, y + d.len * s);
    }
    ctx.stroke();
  };

  // Keep a reference to the drops so the sim can read their count
  Env.getLayout = () => L;
})();
