/* Hive Meadow — independent worker bees with a small behaviour state machine.
 *
 *   rest    → inside the hive, waiting (not drawn)
 *   out     → flying to a chosen flower
 *   forage  → hovering at the flower, sipping nectar into the honey sac
 *   return  → flying home with a load
 *   deposit → slipping into the hive and unloading nectar as honey
 */
(function () {
  'use strict';
  const BH = window.BH;
  const Bees = (BH.Bees = {});

  const NAMES = [
    'Buzzy', 'Honey', 'Pip', 'Nectar', 'Clover', 'Dot', 'Waffle', 'Sunny', 'Juniper', 'Fern',
    'Hum', 'Velvet', 'Amber', 'Tilly', 'Bramble', 'Quill', 'Mabel', 'Otto', 'Rue', 'Poppy',
    'Basil', 'Kit', 'Lumen', 'Maple', 'Nell', 'Tuck', 'Wren', 'Zephyr', 'Jolly', 'Pollen',
    'Thistle', 'Dewdrop', 'Marigold', 'Sorrel', 'Tansy', 'Yarrow',
  ];
  const DEPOSIT_TIME = 0.7;
  const HONEY_PER_LOAD = 0.1; // ten full loads of nectar make one unit of honey, so the comb fills over days

  let L = null;
  const list = [];
  Bees.list = list;
  Bees.HONEY_PER_LOAD = HONEY_PER_LOAD;

  function makeBee(i) {
    const e = L.hive.entrance;
    return {
      id: i + 1,
      name: NAMES[i % NAMES.length] + (i >= NAMES.length ? ' ' + (Math.floor(i / NAMES.length) + 1) : ''),
      state: 'rest',
      timer: BH.rand(0.5, 8),
      x: e.x, y: e.y, vx: 0, vy: 0, z: 0, zTarget: 40, face: 1,
      target: -1, load: 0, trips: 0, nectar: 0, fav: -1,
      hover: Math.random() * BH.TAU, ph: Math.random() * 10,
      speed: BH.rand(0.85, 1.15), scale: 1, alpha: 1, idle: 0,
    };
  }

  Bees.init = function (layout, count) {
    L = layout;
    list.length = 0;
    for (let i = 0; i < count; i++) list.push(makeBee(i));
  };

  /** Keep bees, but adopt the new layout (called after a resize). */
  Bees.relayout = function (layout) {
    L = layout;
    const e = L.hive.entrance;
    for (const b of list) {
      if (b.state === 'rest' || b.state === 'deposit') {
        b.x = e.x;
        b.y = e.y;
      }
    }
  };

  /** Chooses a flower by nectar, bloom, distance and the bee's own habits. */
  function chooseFlower(b) {
    const s = L.s;
    const flowers = L.flowers;
    let best = -1;
    let bestScore = 0;
    for (let i = 0; i < flowers.length; i++) {
      const f = flowers[i];
      if (f.bloom < 0.4 || f.nectar < 0.15 || (f.claimed || 0) >= 3) continue;
      const hy = f.y - f.stem * 0.85;
      const d = BH.dist(b.x, b.y, f.x, hy);
      let score = (f.nectar * f.bloom * BH.SPECIES[f.sp].nectar) / (d + 140 * s);
      if (f.sp === b.fav) score *= 1.6; // flower constancy: bees like what worked last time
      score *= 0.7 + Math.random() * 0.6;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    return best;
  }

  function steer(b, tx, ty, maxSp, dt, zt) {
    const s = L.s;
    const dx = tx - b.x, dy = ty - b.y;
    const d = Math.hypot(dx, dy) || 0.0001;
    const want = Math.min(maxSp, d * 2.8);
    const wx = (dx / d) * want, wy = (dy / d) * want;
    const k = Math.min(1, dt * 3.2);
    // a little organic wobble so no two bees fly the same line
    b.vx += (wx - b.vx) * k + Math.sin(b.ph * 7.3 + b.id) * 22 * s * dt;
    b.vy += (wy - b.vy) * k + Math.cos(b.ph * 6.1 + b.id * 1.7) * 16 * s * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += (zt - b.z) * Math.min(1, dt * 2);
    if (Math.abs(b.vx) > 4) b.face = b.vx < 0 ? -1 : 1;
    return d;
  }

  function releaseFlower(b) {
    if (b.target >= 0) {
      const f = L.flowers[b.target];
      if (f) f.claimed = Math.max(0, (f.claimed || 0) - 1);
    }
  }

  /**
   * env = { canForage, daylight, dt-independent state }
   * hooks = { onDeposit(load, bee) }
   */
  Bees.update = function (dt, env, hooks) {
    const s = L.s;
    const flowers = L.flowers;
    const e = L.hive.entrance;
    const entryY = e.y - 8 * s;

    for (const b of list) {
      b.ph += dt;
      switch (b.state) {
        case 'rest': {
          b.z = 0;
          b.x = e.x;
          b.y = e.y;
          b.timer -= dt;
          if (b.timer <= 0) {
            if (env.canForage) {
              const t = chooseFlower(b);
              if (t >= 0) {
                b.target = t;
                b.state = 'out';
                b.zTarget = BH.rand(30, 62);
                b.vx = 0; b.vy = -30 * s;
                b.face = Math.random() < 0.5 ? -1 : 1;
              } else {
                b.timer = BH.rand(1.5, 3); // nothing worth visiting yet
              }
            } else {
              b.timer = BH.rand(1.5, 3.5);
            }
          }
          break;
        }

        case 'out': {
          const f = flowers[b.target];
          if (!env.canForage || !f) {
            b.state = 'return';
            break;
          }
          const hy = f.y - f.stem * 0.85;
          steer(b, f.x, hy, 120 * s * b.speed, dt, b.zTarget);
          if (BH.dist(b.x, b.y, f.x, hy) < 16 * s) {
            b.state = 'forage';
            b.timer = BH.rand(2.6, 4.6);
            b.fav = f.sp;
            f.claimed = (f.claimed || 0) + 1;
          }
          break;
        }

        case 'forage': {
          const f = flowers[b.target];
          if (!f) { b.state = 'return'; break; }
          const hy = f.y - f.stem * 0.85;
          b.hover += dt * (2.2 + b.speed);
          const r = 10 * s;
          steer(b, f.x + Math.cos(b.hover) * r, hy + Math.sin(b.hover * 1.3) * r * 0.5, 40 * s, dt, 14 + Math.sin(b.ph * 2) * 4);
          const sp = BH.SPECIES[f.sp];
          const rate = 0.5 * sp.nectar * f.bloom * BH.clamp(env.daylight * 1.4, 0.4, 1);
          const gain = Math.min(rate * dt, f.nectar, 1 - b.load);
          if (gain > 0) {
            b.load += gain;
            f.nectar -= gain * 0.85;
            f.visits += gain * 0.2;
          }
          b.timer -= dt;
          if (b.load >= 0.999 || b.timer <= 0 || !env.canForage || f.bloom < 0.25 || f.nectar < 0.02) {
            releaseFlower(b);
            b.target = -1;
            b.state = 'return';
          }
          break;
        }

        case 'return': {
          steer(b, e.x, entryY, 130 * s * b.speed, dt, 36);
          if (BH.dist(b.x, b.y, e.x, entryY) < 10 * s) {
            releaseFlower(b);
            b.target = -1;
            b.state = 'deposit';
            b.timer = DEPOSIT_TIME;
          }
          break;
        }

        case 'deposit': {
          b.timer -= dt;
          const k = BH.clamp(b.timer / DEPOSIT_TIME, 0, 1);
          b.x += (e.x - b.x) * Math.min(1, dt * 8);
          b.y += (e.y - b.y) * Math.min(1, dt * 8);
          b.z *= Math.max(0, 1 - dt * 6);
          b.scale = 0.25 + 0.75 * k;
          b.alpha = k;
          if (b.timer <= 0) {
            if (b.load > 0 && hooks && hooks.onDeposit) hooks.onDeposit(b.load, b);
            b.trips += 1;
            b.nectar += b.load;
            b.load = 0;
            b.scale = 1;
            b.alpha = 1;
            b.state = 'rest';
            b.timer = BH.rand(3, 8);
          }
          break;
        }
      }
    }

    // Gentle separation between flying bees so they don't stack up on one another
    const flying = list.filter((b) => b.state === 'out' || b.state === 'forage' || b.state === 'return');
    const minD = 11 * s;
    for (let i = 0; i < flying.length; i++) {
      for (let j = i + 1; j < flying.length; j++) {
        const a = flying[i], c = flying[j];
        const dx = a.x - c.x, dy = a.y - c.y;
        const d = Math.hypot(dx, dy);
        if (d > 0 && d < minD) {
          const push = ((minD - d) / d) * 0.5 * Math.min(1, dt * 8);
          a.x += dx * push; a.y += dy * push;
          c.x -= dx * push; c.y -= dy * push;
        }
      }
    }
  };

  /** Draws each flying bee: shadow, wings, striped body, head, and a golden pollen sack when loaded. */
  Bees.draw = function (ctx, labels) {
    const s = L.s;
    for (const b of list) {
      if (b.state === 'rest') continue;
      const z = b.z;
      const bob = Math.sin(b.ph * 16) * 1.1 * s;
      const x = b.x, y = b.y - z + bob;
      if (z > 2) {
        ctx.fillStyle = `rgba(25,45,15,${(0.2 / (1 + z / 45)).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, 7 * s, 2.4 * s, 0, 0, BH.TAU);
        ctx.fill();
      }
      const flap = Math.sin(b.ph * 58);
      const sc = s * b.scale;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(b.face * 1, 1);
      ctx.globalAlpha = b.alpha;

      // wings: two translucent ovals that beat up and down
      ctx.fillStyle = 'rgba(236,250,255,0.82)';
      ctx.strokeStyle = 'rgba(120,165,195,0.7)';
      ctx.lineWidth = 0.8;
      for (const off of [-1.5, 2.5]) {
        ctx.save();
        ctx.translate(off * sc, -4.5 * sc);
        ctx.scale(1, 0.25 + 0.75 * Math.abs(flap));
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.2 * sc, 3.8 * sc, -0.25, 0, BH.TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // pollen sack (behind the body, glows when loaded)
      if (b.load > 0.02) {
        ctx.fillStyle = `rgba(255,170,40,${(0.5 + b.load * 0.5).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(-4.2 * sc, 3.4 * sc, (1.4 + b.load * 2.1) * sc, 0, BH.TAU);
        ctx.fill();
      }

      // stinger
      ctx.fillStyle = '#2b1d10';
      ctx.beginPath();
      ctx.moveTo(-8.4 * sc, 0);
      ctx.lineTo(-11 * sc, -0.8 * sc);
      ctx.lineTo(-11 * sc, 0.8 * sc);
      ctx.fill();

      // striped body
      ctx.fillStyle = '#ffc93c';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.2 * sc, 5.4 * sc, 0, 0, BH.TAU);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#2b1d10';
      ctx.fillRect(-3.6 * sc, -6 * sc, 2.2 * sc, 12 * sc);
      ctx.fillRect(0.6 * sc, -6 * sc, 2.2 * sc, 12 * sc);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-6 * sc, -4 * sc, 14 * sc, 1.6 * sc);
      ctx.restore();

      // head with a tiny eye
      ctx.fillStyle = '#2b1d10';
      ctx.beginPath();
      ctx.arc(7.2 * sc, -0.6 * sc, 3.8 * sc, 0, BH.TAU);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(8.4 * sc, -1.4 * sc, 1.1 * sc, 0, BH.TAU);
      ctx.fill();
      ctx.restore();

      if (labels) {
        const text = `${b.name} · ${stateLabel(b)}`;
        ctx.font = `600 ${Math.round(10 * s)}px system-ui, sans-serif`;
        const tw = ctx.measureText(text).width + 10 * s;
        const th = 15 * s;
        ctx.fillStyle = 'rgba(20,30,20,0.72)';
        ctx.beginPath();
        ctx.roundRect(x - tw / 2, y - 22 * s - th, tw, th, 6 * s);
        ctx.fill();
        ctx.fillStyle = '#fff8e1';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y - 22 * s - th / 2);
      }
    }
    ctx.textAlign = 'start';
    ctx.textBaseline = 'alphabetic';
  };

  function stateLabel(b) {
    switch (b.state) {
      case 'out': return 'flying out';
      case 'forage': return 'gathering';
      case 'return': return 'heading home';
      case 'deposit': return 'unloading';
      default: return 'resting';
    }
  }
  Bees.stateLabel = stateLabel;

  /** Nearest visible bee under a point (screen px), or null. */
  Bees.hit = function (px, py) {
    const s = L.s;
    let best = null;
    let bestD = 18 * s;
    for (const b of list) {
      if (b.state === 'rest') continue;
      const d = BH.dist(px, py, b.x, b.y - b.z);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  };

  Bees.counts = function () {
    let out = 0, inside = 0, loaded = 0;
    for (const b of list) {
      if (b.state === 'rest' || b.state === 'deposit') inside++;
      else out++;
      if (b.load > 0.05) loaded++;
    }
    return { out, inside, loaded, total: list.length };
  };
})();
