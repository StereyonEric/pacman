/* Bloomhollow Apiary — life.js
 * ---------------------------------------------------------------------------
 * BH.Life — the small lives that make the garden feel inhabited, without
 * stealing focus from the bees.
 *
 *   villagers    Six storybook villagers, each with a home, a personality and a
 *                daily routine. They step out of their doors after dawn, walk
 *                the paths (A* over a walk graph built from layout.paths, meshes
 *                over the market square and the hive clearing, and short
 *                "spurs" to off-path spots), run errands — the well, the honey
 *                stall, a bench, a cottage garden, the washing line, the
 *                windmill, the jetty — stop to chat, admire the flowers, open
 *                umbrellas or hurry home in the rain, and go indoors at dusk.
 *   beekeeper    Bram lives by the apiary shed and visits the hive once or twice
 *                a day: walks there, stands beside it and puffs his smoker (a
 *                check-up that could not reach the hive by 18:00 waits for the
 *                next day).
 *   the cat      Marmalade naps in favourite village spots by day and prowls at
 *                night with glinting eyes.
 *   robins       hop, peck and look about on the lawns; flit off from walkers.
 *   ducks        a drake, a hen and her ducklings paddle the pond with V-wakes,
 *                dabble, drift over to anyone on the jetty and sleep at night.
 *   butterflies  erratic flight between open flowers; alight with slowly
 *                opening wings; hide at night and in the rain.
 *   dragonflies  dart and hover over the pond on warm afternoons.
 *   birds        an occasional flock passing high overhead, shadows far below.
 *   moths        circle the lit lamps at night.
 *
 * Time bases: villagers and the cat live by the in-game clock (sim time) so
 * their routines fit the day at any speed. Purely ambient motion (ducks,
 * butterflies, dragonflies, birds, moths, smoke, gestures) runs on animation
 * time (sim time with the speed capped at 2×), so it stays calm even at 16×.
 *
 * Drawing: everything is small vector art drawn per frame (crisp at every
 * zoom, a few dozen fills per creature), with detail trimmed at view.lod 0.
 * Ground creatures are depth-sorted drawables; flyers, smoke and speech
 * bubbles are drawn in drawAir; shadows, duck wakes and water rings in
 * drawShadows. All pools are allocated once.
 *
 * Additions beyond the contract are listed above the export at the end.
 */
(function () {
  'use strict';
  const BH = window.BH;
  const M = BH.math, G = BH.geom, TAU = BH.TAU, PI = Math.PI;
  const clamp = M.clamp, lerp = M.lerp, smooth = M.smoothstep;
  const sim = BH.sim;
  const HOUR = BH.SECONDS_PER_HOUR;
  const WORLD_W = BH.WORLD_W, WORLD_H = BH.WORLD_H;

  // =====================================================================
  // Tuning
  // =====================================================================
  // ---- time
  const ANIM_SPEED_CAP = 2;        // ambient creatures move at most 2× real time

  // ---- walk graph
  const NODE_SPACING = 12;         // world units between graph nodes along a path
  const JOIN_R = 14;               // nodes of different paths this close are linked (crossings)
  const JOIN_END_R = 34;           // a path's end reaches further (tracks that stop short of a road)
  const MESH_SPACING = 21;         // walkable mesh over the market square and the hive clearing
  const SPUR_REACH = 150;          // max distance from an off-path spot to the graph
  const SPUR_COST = 1.5;           // cross-grass legs cost more, so routes keep to the paths
  const GRASS_PATH_COST = 1.06;    // mown grass walks are fine, dirt roads are preferred
  const LANE_K = 0.2, LANE_MAX = 4.5; // keep-right offset: fraction of path width, capped
  const ARRIVE_R = 2.4;            // a waypoint counts as reached within this distance
  const MAX_ROUTE = 1200;          // longest route (in nodes) a walker can hold
  const EDGE_MARGIN = 14;          // nobody walks off the edge of the map
  const SAMPLE_STEP = 3;           // obstacle sampling step along a spur segment

  // ---- villagers
  const STRIDE = 8.6;              // world units per step for a reference adult (a brisk storybook stride)
  const MAX_CADENCE = 3.6;         // steps per animation second: legs never blur at high speed
  const HURRY_K = 1.7;             // running home out of the rain
  const UMBRELLA_K = 1.2;          // a brisk walk under an umbrella
  const RAIN_UMBRELLA = 0.1;       // umbrellas open above this much rain
  const RAIN_HEAVY = 0.42;         // villagers without rain gear go indoors above this…
  const RAIN_CLEAR = 0.16;         // …and only come out again once it drops below this
  const STORM_INDOORS = 0.5;       // nobody stays out in a storm this strong
  const CHAT_DIST = 20;            // walking villagers this close may stop for a chat
  const CHAT_IDLE_DIST = 42;       // villagers idling this close chat where they are
  const CHAT_P = 0.6;              // chance that a meeting turns into a chat
  const CHAT_COOLDOWN_H = 1.4;     // in-game hours before the same villager chats again
  const CHAT_RETRY_H = 0.35;       // after a meeting that did not become a chat
  const DOOR_FADE = 0.6;           // sim s to step through a door
  const SIT_TIME = 0.55;           // sim s to sit down or get up
  const ERRAND_FALLOFF = 520;      // an errand's appeal decays with walking distance (e-folding, units)
  const DETOUR = 1.3;              // paths are about this much longer than the crow flies
  const SEAT_HIP = 5.8;            // bench seat height above a sitter's drawing anchor (world units)

  // ---- ambient creatures
  const BUTTERFLY_COUNT = 10;
  const DRAGONFLY_COUNT = 3;
  const ROBIN_COUNT = 2;
  const MOTHS_PER_LAMP = 3;
  const HARVEST_HOURS = [8, 17.5]; // the beekeeper harvests a honey-bound hive in these hours
  const VISIT_LATEST = 18;         // a planned check-up must reach the hive by then (else it waits for tomorrow)
  const HARVEST_WORK_H = 0.35;     // in-game hours of smoking and lifting before the honey comes off
  const FLOCK_GAP_H = [1.3, 3.6];  // in-game hours between passing flocks
  const FLOCK_ALT = [170, 235];    // flock altitude (world units)
  const FLOCK_SIZE = 1.15;         // birds this high are a little nearer the eye: drawn a touch larger
  const FLOCK_INK = '#4e5260';     // soft slate: high birds sit in the haze, never the darkest thing on screen
  const FLOCK_ALPHA = 0.55;
  const PARTICLE_MAX = 110;        // smoker puffs + watering-can drops
  const RING_MAX = 56;             // water rings (ducks, bobber, dabbling)

  // =====================================================================
  // Shared helpers
  // =====================================================================
  const ENV_FALLBACK = {
    light: 1, darkness: 0, rain: 0, storm: 0, fog: 0, cloud: 0, temperature: 18, isNight: false,
    wind: { x: 4, y: 1, strength: 0.2, gust: 0 }, sun: { shadowX: 0.35, shadowY: 0.45, shadowAlpha: 0.8 },
  };
  function env() { return BH.Env || ENV_FALLBACK; }
  /** Animation seconds for a simulation step: speed capped so ambient motion stays calm. */
  function animDt(dt) { const s = sim.speed > 0 ? sim.speed : 1; return (dt * Math.min(s, ANIM_SPEED_CAP)) / s; }
  let rng = BH.makeRng(1);         // replaced by a private fork of BH.rng in init()
  const rnd = Math.random;         // purely cosmetic jitter
  const rrange = (a, b) => a + (b - a) * rnd();
  const DOWN = 0, UP = 1, LEFT = 2, RIGHT = 3;

  /** Path helpers that start a fresh sub-path (no stray connecting lines between shapes). */
  function circ(ctx, x, y, r) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
  function ell(ctx, x, y, rx, ry, rot) {
    rot = rot || 0;
    ctx.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
    ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  }
  function stroke(ctx, x0, y0, x1, y1) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); }

  let L = null;                    // BH.layout
  let pond = null, jetty = null, boat = null;

  // =====================================================================
  // Obstacles (used while building the walk graph and placing robins)
  // =====================================================================
  /** Footprint radius per prop kind (world units) for walking around it. */
  const OBSTACLE_R = {
    well: 24, windmill: 42, stall: 27, cart: 26, bench: 15, barrel: 7, crates: 10, lamp: 4, signpost: 4,
    birdbath: 8, hay: 12, trough: 15, woodpile: 17, wheelbarrow: 11, stump: 8, log: 15, skeps: 16, scarecrow: 6,
  };
  const OB_MAX_R = 44;
  const MODE_FULL = 0, MODE_JOIN = 1;
  const obst = { hash: null, rects: [], beds: [], fences: [], streams: [] };
  const obQ = [];

  function buildObstacles() {
    obst.hash = new BH.SpatialHash(64);
    obst.rects.length = 0; obst.beds.length = 0; obst.fences.length = 0; obst.streams.length = 0;
    for (const p of L.props || []) {
      if (p.kind === 'shed') {
        const w = p.w || 72, d = p.depth || 50;
        obst.rects.push({ x0: p.x - w / 2 - 3, x1: p.x + w / 2 + 3, y0: p.y - d - 3, y1: p.y + 3, ref: p });
        continue;
      }
      const r = p.kind === 'rock' ? (p.r || 8) + 2 : OBSTACLE_R[p.kind];
      if (r > 0) obst.hash.insert({ x: p.x, y: p.y, r, ref: p });
    }
    for (const t of L.trees || []) obst.hash.insert({ x: t.x, y: t.y, r: t.kind === 'bush' ? t.r * 0.62 : Math.max(7, t.r * 0.26), ref: t });
    if (L.hive) obst.hash.insert({ x: L.hive.x, y: L.hive.y - 8, r: 32, ref: L.hive });
    for (const h of L.houses || []) obst.rects.push({ x0: h.x - h.w / 2 - 3, x1: h.x + h.w / 2 + 3, y0: h.y - h.depth - 3, y1: h.y + 1.5, ref: h });
    for (const b of L.beds || []) obst.beds.push({ shape: b.shape, b: G.shapeBounds(b.shape) });
    for (const f of L.fences || []) obst.fences.push(f);
    // fences World adds beyond the layout (the wattle windbreak behind the hive)
    let extra = null;
    try { extra = BH.World && BH.World.extraFences; } catch (err) { extra = null; }
    if (Array.isArray(extra)) for (const f of extra) if (f && Array.isArray(f.pts) && f.pts.length > 1) obst.fences.push(f);
    const water = L.water || {};
    for (const s of water.streams || []) obst.streams.push({ poly: s.poly, hw: s.width / 2 + 3, b: G.polyBounds(s.poly) });
  }

  function inPondAt(x, y, pad) {
    if (!pond) return false;
    if (BH.Layout && BH.Layout.inPond && pond.wobble) return BH.Layout.inPond(pond, x, y, pad);
    const dx = (x - pond.x) / (pond.rx + pad), dy = (y - pond.y) / (pond.ry + pad);
    return dx * dx + dy * dy <= 1;
  }
  function inWater(x, y, pad) {
    if (inPondAt(x, y, pad)) return true;
    for (let i = 0; i < obst.streams.length; i++) {
      const s = obst.streams[i], b = s.b, r = s.hw + pad;
      if (x < b.x - r || x > b.x + b.w + r || y < b.y - r || y > b.y + b.h + r) continue;
      if (G.distToPolyline(x, y, s.poly) < r) return true;
    }
    return false;
  }
  function inBed(x, y) {
    for (let i = 0; i < obst.beds.length; i++) {
      const o = obst.beds[i], b = o.b;
      if (x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) continue;
      if (G.shapeContains(o.shape, x, y)) return true;
    }
    return false;
  }
  function inHouse(x, y, ignore) {
    for (let i = 0; i < obst.rects.length; i++) {
      const r = obst.rects[i];
      if (r.ref !== ignore && x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) return true;
    }
    return false;
  }
  /** Is the ground at (x, y) off-limits for walking? */
  function blockedAt(x, y, ignore, overWater, mode) {
    if (x < EDGE_MARGIN || y < EDGE_MARGIN || x > WORLD_W - EDGE_MARGIN || y > WORLD_H - EDGE_MARGIN) return true;
    if (inHouse(x, y, ignore)) return true;
    if (mode === MODE_JOIN) return false;
    obQ.length = 0;
    obst.hash.query(x, y, OB_MAX_R, obQ);
    for (let i = 0; i < obQ.length; i++) {
      const o = obQ[i];
      if (o.ref !== ignore && (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < o.r * o.r) return true;
    }
    if (!overWater && inWater(x, y, 3)) return true;
    return inBed(x, y);
  }
  function segCross(ax, ay, bx, by, cx, cy, dx, dy) {
    const r1 = bx - ax, r2 = by - ay, s1 = dx - cx, s2 = dy - cy;
    const den = r1 * s2 - r2 * s1;
    if (Math.abs(den) < 1e-9) return -1;
    const t = ((cx - ax) * s2 - (cy - ay) * s1) / den, u = ((cx - ax) * r2 - (cy - ay) * r1) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
  }
  function crossesFence(ax, ay, bx, by) {
    for (const f of obst.fences) {
      for (let i = 1; i < f.pts.length; i++) {
        const t = segCross(ax, ay, bx, by, f.pts[i - 1][0], f.pts[i - 1][1], f.pts[i][0], f.pts[i][1]);
        if (t < 0) continue;
        const x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
        let gate = false;
        for (const g of f.gates || []) if (Math.hypot(g.x - x, g.y - y) < (g.w || 26) / 2) gate = true;
        if (!gate) return true;
      }
    }
    return false;
  }
  /** Can a walker go straight from a to b? */
  function segmentClear(ax, ay, bx, by, ignore, overWater, mode) {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / SAMPLE_STEP));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      if (blockedAt(ax + (bx - ax) * t, ay + (by - ay) * t, ignore, overWater, mode)) return false;
    }
    return !crossesFence(ax, ay, bx, by);
  }

  // =====================================================================
  // Walk graph: nodes along every path, meshes over open hubs, spurs to spots
  // =====================================================================
  const GROUP_SPUR = -1;
  const nav = {
    n: 0, x: null, y: null, lane: null, group: null, comp: null,
    adj0: null, adj: null, cost: null,
    hash: null,                       // spatial hash of {i, x, y} for main-component path/mesh nodes
    buildHash: null,                  // all path/mesh nodes, only while building
    g: null, prev: null, seen: null, done: null, heapN: null, heapF: null, heapSize: 0, search: 0,
    meshGroups: null,                 // group ids that are open meshes (square, clearing)
    squareGroup: -2, clearingGroup: -2,
  };

  function buildNav() {
    const nodes = [];
    const node = (x, y, lane, group) => { const n = { i: nodes.length, x, y, lane, group, comp: -1, nb: [] }; nodes.push(n); return n; };
    const link = (a, b, k) => {
      if (a === b) return;
      for (let i = 0; i < a.nb.length; i++) if (a.nb[i].n === b) return;
      const c = Math.hypot(a.x - b.x, a.y - b.y) * k;
      a.nb.push({ n: b, c }); b.nb.push({ n: a, c });
    };
    const onMap = (x, y) => x > EDGE_MARGIN && y > EDGE_MARGIN && x < WORLD_W - EDGE_MARGIN && y < WORLD_H - EDGE_MARGIN;
    const ends = new Set();
    nav.meshGroups = new Set();
    let gid = 0;

    // 1. paths → chains of nodes (clipped at the map edge)
    for (const p of L.paths || []) {
      if (p.disc) {
        const g = gid++;
        nav.meshGroups.add(g);
        if (L.village && L.village.square && Math.hypot(p.disc.x - L.village.square.x, p.disc.y - L.village.square.y) < 5) nav.squareGroup = g;
        addMesh(p.disc.x, p.disc.y, p.disc.r - 8, g);
        continue;
      }
      if (!p.poly || p.poly.length < 2) continue;
      const g = gid++;
      const pts = G.resample(p.poly, NODE_SPACING);
      if (p.closed && pts.length > 2) {
        const a = pts[0], b = pts[pts.length - 1];
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1) pts.pop();
      }
      const lane = Math.min(LANE_MAX, (p.width || 10) * LANE_K);
      const k = p.kind === 'grass' ? GRASS_PATH_COST : 1;
      const run = [];
      let allOn = true;
      for (const q of pts) {
        if (!onMap(q[0], q[1])) {
          allOn = false;
          if (run.length) { ends.add(run[0]); ends.add(run[run.length - 1]); run.length = 0; }
          continue;
        }
        const n = node(q[0], q[1], lane, g);
        if (run.length) link(run[run.length - 1], n, k);
        run.push(n);
      }
      if (run.length) {
        if (p.closed && allOn && run.length > 2) link(run[run.length - 1], run[0], k);
        else { ends.add(run[0]); ends.add(run[run.length - 1]); }
      }
    }
    // 2. the hive clearing is an open lawn the four roads end at
    if (L.hive) {
      const g = gid++;
      nav.meshGroups.add(g); nav.clearingGroup = g;
      addMesh(L.hive.x, L.hive.y, (L.hive.clearingR || 120) - 4, g);
    }

    function addMesh(cx, cy, r, g) {
      const mesh = [];
      const n0 = Math.ceil(r / MESH_SPACING) + 1;
      for (let j = -n0; j <= n0; j++) {
        for (let i = -n0; i <= n0; i++) {
          const x = cx + (i + (j & 1) * 0.5) * MESH_SPACING, y = cy + j * MESH_SPACING * 0.87;
          if (Math.hypot(x - cx, y - cy) > r || blockedAt(x, y, null, false, MODE_FULL)) continue;
          mesh.push(node(x, y, 0, g));
        }
      }
      const lim = MESH_SPACING * 1.3;
      for (let a = 0; a < mesh.length; a++) {
        for (let b = a + 1; b < mesh.length; b++) {
          const A = mesh[a], B = mesh[b];
          if (Math.abs(A.x - B.x) > lim || Math.abs(A.y - B.y) > lim || Math.hypot(A.x - B.x, A.y - B.y) > lim) continue;
          if (segmentClear(A.x, A.y, B.x, B.y, null, false, MODE_FULL)) link(A, B, 1);
        }
      }
    }

    // 3. junctions: link each node to the nearest node of every other group close by
    const hash = new BH.SpatialHash(32);
    for (const n of nodes) hash.insert(n);
    const q = [];
    const best = new Map();
    for (const a of nodes) {
      const r = ends.has(a) ? JOIN_END_R : JOIN_R;
      q.length = 0; hash.query(a.x, a.y, r, q);
      best.clear();
      for (const b of q) {
        if (b.group === a.group) continue;
        const d = Math.hypot(a.x - b.x, a.y - b.y), cur = best.get(b.group);
        if (!cur || d < cur.d) best.set(b.group, { n: b, d });
      }
      for (const e of best.values()) {
        const meshy = nav.meshGroups.has(e.n.group) || nav.meshGroups.has(a.group);
        if (segmentClear(a.x, a.y, e.n.x, e.n.y, null, true, meshy ? MODE_FULL : MODE_JOIN)) link(a, e.n, 1);
      }
    }

    // 4. keep the biggest connected component (stray fragments are never routed to)
    let mainComp = -1, mainSize = 0, comp = 0;
    const stack = [];
    for (const s of nodes) {
      if (s.comp >= 0) continue;
      let size = 0;
      s.comp = comp; stack.push(s);
      while (stack.length) {
        const u = stack.pop(); size++;
        for (const e of u.nb) if (e.n.comp < 0) { e.n.comp = comp; stack.push(e.n); }
      }
      if (size > mainSize) { mainSize = size; mainComp = comp; }
      comp++;
    }

    // 5. spots off the graph (doors, benches, the jetty…) hang off it on short spurs
    const attachQ = [];
    function attach(x, y, o) {
      o = o || {};
      const chain = [[x, y]];
      if (o.via) for (const p of o.via) chain.push(p);
      for (let k = 0; k + 1 < chain.length; k++) {
        if (!segmentClear(chain[k][0], chain[k][1], chain[k + 1][0], chain[k + 1][1], k === 0 ? o.ignore : null, !!o.water, MODE_FULL)) return null;
      }
      const end = chain[chain.length - 1];
      const lastIgnore = chain.length === 1 ? o.ignore : null;
      let target = null;
      if (o.anchor) {
        if (segmentClear(end[0], end[1], o.anchor.x, o.anchor.y, lastIgnore, false, MODE_FULL)) target = o.anchor;
      } else {
        attachQ.length = 0; hash.query(end[0], end[1], SPUR_REACH, attachQ);
        attachQ.sort((a, b) => Math.hypot(a.x - end[0], a.y - end[1]) - Math.hypot(b.x - end[0], b.y - end[1]));
        for (const c of attachQ) {
          if (c.comp !== mainComp) continue;
          if (o.front && (c.x - x) * o.front[0] + (c.y - y) * o.front[1] <= 0) continue;
          if (segmentClear(end[0], end[1], c.x, c.y, lastIgnore, false, MODE_FULL)) { target = c; break; }
        }
      }
      if (!target) return null;
      let prevNode = target;
      for (let k = chain.length - 1; k >= 0; k--) {
        const n = node(chain[k][0], chain[k][1], 0, GROUP_SPUR);
        n.comp = mainComp;
        link(prevNode, n, SPUR_COST);
        if (k === 0) n.spurNext = prevNode;   // the next node out along the spur (other spots may anchor to it)
        prevNode = n;
      }
      return prevNode;
    }

    nav.buildHash = hash;
    buildPois(attach, nodes, mainComp, hash);
    nav.buildHash = null;

    // 6. compile to typed arrays (CSR adjacency) for fast A*
    const n = nodes.length;
    let edges = 0;
    for (const u of nodes) edges += u.nb.length;
    nav.n = n;
    nav.x = new Float32Array(n); nav.y = new Float32Array(n); nav.lane = new Float32Array(n);
    nav.group = new Int16Array(n); nav.comp = new Uint8Array(n);
    nav.adj0 = new Int32Array(n + 1); nav.adj = new Int32Array(edges); nav.cost = new Float32Array(edges);
    let k = 0;
    for (const u of nodes) {
      nav.x[u.i] = u.x; nav.y[u.i] = u.y; nav.lane[u.i] = u.lane; nav.group[u.i] = u.group;
      nav.comp[u.i] = u.comp === mainComp ? 1 : 0;
      nav.adj0[u.i] = k;
      for (const e of u.nb) { nav.adj[k] = e.n.i; nav.cost[k] = e.c; k++; }
    }
    nav.adj0[n] = k;
    nav.g = new Float32Array(n); nav.prev = new Int32Array(n);
    nav.seen = new Int32Array(n); nav.done = new Int32Array(n);
    nav.heapN = new Int32Array(edges + 16); nav.heapF = new Float32Array(edges + 16);
    nav.hash = new BH.SpatialHash(48);
    for (const u of nodes) if (u.group !== GROUP_SPUR && u.comp === mainComp) nav.hash.insert({ i: u.i, x: u.x, y: u.y, group: u.group });
  }

  function heapPush(node, f) {
    const hn = nav.heapN, hf = nav.heapF;
    let i = nav.heapSize++;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (hf[p] <= f) break;
      hn[i] = hn[p]; hf[i] = hf[p]; i = p;
    }
    hn[i] = node; hf[i] = f;
  }
  function heapPop() {
    const hn = nav.heapN, hf = nav.heapF;
    const top = hn[0];
    const n = --nav.heapSize;
    if (n > 0) {
      const ln = hn[n], lf = hf[n];
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && hf[c + 1] < hf[c]) c++;
        if (hf[c] >= lf) break;
        hn[i] = hn[c]; hf[i] = hf[c]; i = c;
      }
      hn[i] = ln; hf[i] = lf;
    }
    return top;
  }
  /** A* from node to node; writes the node indices into `out`, returns the count (0 = unreachable). */
  function findRoute(from, to, out) {
    if (from < 0 || to < 0 || !nav.n) return 0;
    if (from === to) { out[0] = from; return 1; }
    const stamp = ++nav.search;
    const x = nav.x, y = nav.y, g = nav.g, prev = nav.prev, seen = nav.seen, done = nav.done;
    const adj0 = nav.adj0, adj = nav.adj, cost = nav.cost;
    const tx = x[to], ty = y[to];
    nav.heapSize = 0;
    seen[from] = stamp; g[from] = 0; prev[from] = -1;
    heapPush(from, Math.hypot(x[from] - tx, y[from] - ty));
    while (nav.heapSize > 0) {
      const u = heapPop();
      if (done[u] === stamp) continue;
      done[u] = stamp;
      if (u === to) break;
      const gu = g[u];
      for (let k = adj0[u]; k < adj0[u + 1]; k++) {
        const w = adj[k];
        if (done[w] === stamp) continue;
        const gw = gu + cost[k];
        if (seen[w] !== stamp || gw < g[w]) {
          seen[w] = stamp; g[w] = gw; prev[w] = u;
          heapPush(w, gw + Math.hypot(x[w] - tx, y[w] - ty));
        }
      }
    }
    if (done[to] !== stamp) return 0;
    let len = 0;
    for (let u = to; u !== -1; u = prev[u]) len++;
    if (len > out.length) return 0;
    let i = len;
    for (let u = to; u !== -1; u = prev[u]) out[--i] = u;
    return len;
  }
  const nearQ = [];
  /** Nearest routable path/mesh node to (x, y) within r (optionally of one group), or -1. */
  function nearestNode(x, y, r, group) {
    if (!nav.hash) return -1;
    nearQ.length = 0; nav.hash.query(x, y, r, nearQ);
    let best = -1, bd = Infinity;
    for (let i = 0; i < nearQ.length; i++) {
      const o = nearQ[i];
      if (group !== undefined && o.group !== group) continue;
      const d = (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y);
      if (d < bd) { bd = d; best = o.i; }
    }
    return best;
  }

  // =====================================================================
  // Points of interest: where villagers (and the cat) go and what they do there
  // =====================================================================
  const pois = [];
  const poiByKind = Object.create(null);
  const homes = Object.create(null);   // home id → door poi
  const catSpots = [];

  function addPoi(kind, spotNode, o) {
    if (!spotNode) return null;
    const p = Object.assign({ kind, node: -1, x: spotNode.x, y: spotNode.y, face: DOWN, label: '', busy: null, seat: null, nodeRef: spotNode }, o);
    pois.push(p);
    (poiByKind[kind] || (poiByKind[kind] = [])).push(p);
    return p;
  }
  function propsOf(kind) { return (L.props || []).filter((p) => p.kind === kind); }
  function benchLabel(b) {
    const sq = L.village && L.village.square;
    if (sq && Math.hypot(b.x - sq.x, b.y - sq.y) < sq.r + 30) return 'a bench on the market square';
    if (L.hive && Math.hypot(b.x - L.hive.x, b.y - L.hive.y) < 220) return 'the bench by the hive';
    if (pond && Math.hypot(b.x - pond.x, b.y - pond.y) < pond.rx + 160) return 'the bench by the pond';
    return 'a bench by the path';
  }

  function buildPois(attach, nodes, mainComp, hash) {
    // doors (every cottage, the bakery; the beekeeper's shed has a dog-leg spur around its corner)
    for (const h of L.houses || []) {
      const d = h.door || { x: h.x, y: h.y };
      const p = addPoi('door', attach(d.x, h.y + 4, { front: [0, 1] }), { face: UP, label: 'home', house: h });
      if (p) homes[h.id] = p;
    }
    // Mirrored gardens (layout.mirrored) swap east and west: side-specific offsets below follow
    // the geometry (which side the skeps or the bakery are on) and fall back to this sign.
    const MX = L.mirrored ? -1 : 1;
    const shed = propsOf('shed')[0];
    if (shed) {
      const w = shed.w || 72, dep = shed.depth || 50;
      const skeps = propsOf('skeps').sort((a, b) => Math.hypot(a.x - shed.x, a.y - shed.y) - Math.hypot(b.x - shed.x, b.y - shed.y))[0];
      // the dog-leg runs round the corner away from the skeps (west of the shed in the default garden)
      const away = skeps ? (skeps.x >= shed.x ? -1 : 1) : -MX;
      const dogLeg = (sd) => [[shed.x, shed.y + 18], [shed.x + sd * (w / 2 + 12), shed.y + 16], [shed.x + sd * (w / 2 + 16), shed.y - dep - 6]];
      const door = attach(shed.x, shed.y + 5, { via: dogLeg(away), ignore: shed }) || attach(shed.x, shed.y + 5, { via: dogLeg(-away), ignore: shed }) ||
        attach(shed.x, shed.y + 5, { front: [0, 1], ignore: shed });
      const p = addPoi('door', door, { face: UP, label: 'the apiary shed', house: shed });
      if (p) homes.shed = p;
      // the old skeps beside the shed: Bram's workbench, on the shed side of them
      for (const k of propsOf('skeps')) {
        const sd = k.x >= shed.x ? -1 : 1;
        const anchor = door && door.spurNext && door.spurNext.group === GROUP_SPUR ? door.spurNext : null;
        const spot = attach(k.x + sd * 26, k.y + 5, anchor ? { anchor } : {}) || (anchor ? attach(k.x + sd * 26, k.y + 5, {}) : null);
        addPoi('shedwork', spot, { face: sd < 0 ? RIGHT : LEFT, label: 'the old skeps' });
      }
    }
    // the well: one villager on each side, working the crank
    for (const w of propsOf('well')) {
      addPoi('well', attach(w.x - 28, w.y + 3, {}), { face: RIGHT, label: 'the well' });
      addPoi('well', attach(w.x + 28, w.y + 3, {}), { face: LEFT, label: 'the well' });
    }
    // the honey stall: customers in front, the baker behind the counter
    for (const s of propsOf('stall')) {
      addPoi('stall', attach(s.x - 8, s.y + 12, { ignore: s, front: [0, 1] }), { face: UP, label: 'the honey stall' });
      addPoi('stall', attach(s.x + 11, s.y + 13, { ignore: s, front: [0, 1] }), { face: UP, label: 'the honey stall' });
      // the baker slips behind the counter from the bakery's side (east in the default garden)
      const bk = (L.houses || []).find((q) => q.kind === 'bakery');
      const sd = bk && Math.abs(bk.x - s.x) > 1 ? Math.sign(bk.x - s.x) : MX;
      addPoi('vendor', attach(s.x + 3 * sd, s.y - 7, { ignore: s, via: [[s.x + 34 * sd, s.y - 7]] }) || attach(s.x + 3 * sd, s.y - 7, { ignore: s, via: [[s.x - 34 * sd, s.y - 7]] }),
        { face: DOWN, label: 'the honey stall' });
    }
    // benches: two seats each, approached from the front (or round the end if the path is behind)
    for (const b of propsOf('bench')) {
      for (const off of [-6.5, 6.5]) {
        const end = off < 0 ? -22 : 22;
        const spot = attach(b.x + off, b.y + 8, { ignore: b, front: [0, 1] }) ||
          attach(b.x + off, b.y + 8, { ignore: b, via: [[b.x + end, b.y + 8], [b.x + end, b.y - 8]] });
        addPoi('bench', spot, {
          face: DOWN, label: benchLabel(b), seat: { x: b.x + off, y: b.y + 0.6, z: 2.4 }, prop: b,
        });
      }
    }
    for (const p of propsOf('washline')) {
      const mx = (p.x + (p.x2 !== undefined ? p.x2 : p.x)) / 2, my = (p.y + (p.y2 !== undefined ? p.y2 : p.y)) / 2;
      addPoi('laundry', attach(mx, my + 10, {}), { face: UP, label: 'the washing line' });
    }
    for (const p of propsOf('windmill')) addPoi('mill', attach(p.x + 4, p.y + 15, { ignore: p, front: [0, 1] }), { face: UP, label: 'the windmill' });
    // the jetty: a spur that runs out over the water
    if (jetty) {
      const via = [[jetty.x0, jetty.y0 + 14], [jetty.x0, jetty.y0 - 6]];
      addPoi('fish', attach(jetty.x0 - 3, jetty.y1 - 3, { via, water: true }), { face: DOWN, label: 'the jetty', seat: { x: jetty.x0 - 3, y: jetty.y1 - 1, z: 0 }, fishing: true });
      addPoi('pondview', attach(jetty.x0 + 4, jetty.y1 - 10, { via, water: true }), { face: DOWN, label: 'the jetty', jetty: true });
    }
    // the beekeeper's places beside the hive (flanks, clear of the entrance)
    if (L.hive) {
      const hv = L.hive;
      addPoi('hive', attach(hv.x + 42, hv.y + 6, {}), { face: LEFT, label: 'the hive' });
      addPoi('hive', attach(hv.x - 42, hv.y + 6, {}), { face: RIGHT, label: 'the hive' });
    }
    // cottage gardens: kneel at the lane end of each border bed
    for (const b of L.beds || []) {
      if (!b.house || !b.shape || b.shape.type !== 'rect') continue;
      const h = (L.houses || []).find((q) => q.id === b.house);
      if (!h) continue;
      const s = b.shape, left = s.x + s.w / 2 < h.x;
      const sx = left ? s.x + s.w + 5 : s.x - 5, sy = s.y + s.h * 0.5;
      addPoi('garden', attach(sx, sy, {}), { face: left ? LEFT : RIGHT, label: 'the cottage garden', house: h.id });
    }
    // mesh spots: standing about / playing on the square; pond-side views
    const sq = L.village && L.village.square;
    const meshSpots = nodes.filter((n) => n.group === nav.squareGroup && n.comp === mainComp);
    rng.shuffle(meshSpots);
    let taken = 0;
    for (const n of meshSpots) {
      if (taken >= 8) break;
      const well = propsOf('well')[0];
      if (well && Math.hypot(n.x - well.x, n.y - well.y) < 34) continue;
      if (pois.some((p) => (p.kind === 'square') && Math.hypot(p.x - n.x, p.y - n.y) < 24)) continue;
      addPoi('square', n, { face: DOWN, label: 'the market square', meshNode: true });
      addPoi('play', n, { face: DOWN, label: 'the market square', meshNode: true });
      taken++;
    }
    const loop = (L.paths || []).find((p) => p.closed);
    if (loop && pond) {
      let lastA = -10;
      for (const n of nodes) {
        if (n.comp !== mainComp || n.group < 0) continue;
        if (G.distToPolyline(n.x, n.y, loop.poly) > 2) continue;
        const a = Math.atan2(n.y - pond.y, n.x - pond.x);
        if (Math.abs(M.wrapAngle(a - lastA)) < 1.1) continue;
        lastA = a;
        const dx = pond.x - n.x, dy = pond.y - n.y;
        addPoi('pondview', n, { face: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? RIGHT : LEFT) : (dy > 0 ? DOWN : UP), label: 'the pond walk', meshNode: true });
      }
    }
    // flower-side spots along the paths, and a viewing spot at the edge of each bigger bed
    buildAdmireSpots(nodes, mainComp);
    buildBedViews(attach);
    // the cat's favourite napping places
    buildCatSpots(attach, sq);
    for (const p of pois) p.node = p.nodeRef.i;
  }

  const flowerQ = [];
  function buildAdmireSpots(nodes, mainComp) {
    const F = BH.Flowers;
    if (!F || !F.query) return;
    const spots = [];
    for (const n of nodes) {
      if (n.comp !== mainComp || n.group < 0 || n.i % 2) continue;
      flowerQ.length = 0; F.query(n.x, n.y, 34, flowerQ);
      if (flowerQ.length < 3) continue;
      if (spots.some((s) => Math.hypot(s.x - n.x, s.y - n.y) < 70)) continue;
      let cx = 0, cy = 0, near = null, nd = Infinity;
      for (const f of flowerQ) {
        cx += f.x; cy += f.y;
        const d = Math.hypot(f.x - n.x, f.y - n.y);
        if (d < nd) { nd = d; near = f; }
      }
      cx /= flowerQ.length; cy /= flowerQ.length;
      const dx = cx - n.x, dy = cy - n.y;
      const bed = near && near.patch && near.patch.bed;
      const label = bed && bed.name ? 'the ' + bed.name.toLowerCase() : near && near.species ? 'the ' + near.species.name.toLowerCase() : 'the flowers';
      spots.push(n);
      addPoi('admire', n, { face: Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx > 0 ? RIGHT : LEFT) : (dy > 0 ? DOWN : UP), label, look: { x: cx, y: cy }, meshNode: true });
    }
  }

  /** A spot just outside a bed, on the side nearest the paths, facing into the flowers. */
  function buildBedViews(attach) {
    const q = [];
    for (const b of L.beds || []) {
      if (b.house || !b.shape) continue;
      const c = G.shapeCenter(b.shape);
      if (G.shapeArea(b.shape) < 9000) continue;
      // march out from the centre in 24 directions to find the rim; keep the rim point nearest the graph
      let best = null, bd = Infinity;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU, ca = Math.cos(a), sa = Math.sin(a);
        let d = 0;
        while (d < 600 && G.shapeContains(b.shape, c.x + ca * d, c.y + sa * d)) d += 4;
        const x = c.x + ca * (d + 9), y = c.y + sa * (d + 9);
        q.length = 0; nav.buildHash.query(x, y, SPUR_REACH, q);
        for (const n of q) { const dd = Math.hypot(n.x - x, n.y - y); if (dd < bd) { bd = dd; best = [x, y]; } }
      }
      if (!best || pois.some((p) => p.kind === 'admire' && Math.hypot(p.x - best[0], p.y - best[1]) < 80)) continue;
      const spot = attach(best[0], best[1], {});
      if (!spot) continue;
      const dx = c.x - best[0], dy = c.y - best[1];
      addPoi('admire', spot, { face: Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx > 0 ? RIGHT : LEFT) : (dy > 0 ? DOWN : UP), label: 'the ' + (b.name || 'flowers').toLowerCase(), look: { x: c.x, y: c.y } });
    }
  }

  function buildCatSpots(attach, sq) {
    const bakery = (L.houses || []).find((h) => h.kind === 'bakery') || (L.houses || [])[0];
    const MX = L.mirrored ? -1 : 1;   // mirrored gardens: the doorstep spots swap sides with the houses
    const add = (spot, o) => { const p = addPoi('catnap', spot, o); if (p) catSpots.push(p); };
    if (bakery) {
      const d = bakery.door || bakery;
      add(attach(d.x - 21 * MX, bakery.y + 7, { front: [0, 1] }), { label: 'the bakery doorstep', sheltered: true });
      const barrel = propsOf('barrel').sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0];
      if (barrel && Math.hypot(barrel.x - d.x, barrel.y - d.y) < 160) add(attach(barrel.x - 10 * MX, barrel.y + 8, {}), { label: 'the barrels' });
    }
    const well = propsOf('well')[0];
    if (well) add(attach(well.x + 2, well.y + 14, { ignore: well, front: [0, 1] }), { label: 'the rim of the well', seat: { x: well.x + 2, y: well.y + 6.5, z: 16.4 } });
    if (sq) {
      const bench = propsOf('bench').filter((b) => Math.hypot(b.x - sq.x, b.y - sq.y) < sq.r + 40)[0];
      if (bench) add(attach(bench.x + 7, bench.y + 8, { ignore: bench, front: [0, 1] }), { label: 'the bench', seat: { x: bench.x + 7, y: bench.y + 0.7, z: 6.8 } });
      add(attach(sq.x + 36 * MX, sq.y + 30, {}), { label: 'the warm cobbles' });
    }
    const rosa = (L.houses || []).find((h) => h.id === 'h1');
    if (rosa) add(attach((rosa.door || rosa).x + 10 * MX, rosa.y + 4, { front: [0, 1] }), { label: 'a cottage doorstep', sheltered: true });
  }

  // =====================================================================
  // Walkers: route following shared by villagers and the cat
  // =====================================================================
  const tgt = { x: 0, y: 0 };
  /** Where to aim for at route index k: the node, nudged to the walker's side of the path. */
  function waypoint(w, k) {
    const n = w.route[k];
    let x = nav.x[n], y = nav.y[n];
    const lane = nav.lane[n];
    if (lane > 0 && w.rl > 1) {
      const a = w.route[k > 0 ? k - 1 : k], b = w.route[k < w.rl - 1 ? k + 1 : k];
      const dx = nav.x[b] - nav.x[a], dy = nav.y[b] - nav.y[a], d = Math.hypot(dx, dy) || 1;
      // keep right (y points south, so the right-hand normal of (dx, dy) is (-dy, dx))
      x += (-dy / d) * lane * w.laneSide; y += (dx / d) * lane * w.laneSide;
    }
    tgt.x = x; tgt.y = y;
    return tgt;
  }
  function routeTo(w, goal) {
    const start = w.node >= 0 ? w.node : nearestNode(w.x, w.y, 200);
    const n = findRoute(start, goal, w.route);
    if (!n) return false;
    w.rl = n; w.ri = 0;
    // skip a first waypoint that lies behind us
    if (n > 1) {
      const ax = nav.x[w.route[0]], ay = nav.y[w.route[0]], bx = nav.x[w.route[1]], by = nav.y[w.route[1]];
      if ((ax - w.x) * (bx - ax) + (ay - w.y) * (by - ay) < 0 && Math.hypot(ax - w.x, ay - w.y) < NODE_SPACING * 1.5) w.ri = 1;
    }
    return true;
  }
  /** Advance along the route by speed·dt; returns the distance moved. */
  function moveAlong(w, dt, speed) {
    let budget = speed * dt, moved = 0;
    while (budget > 1e-6 && w.ri < w.rl) {
      const p = waypoint(w, w.ri);
      const dx = p.x - w.x, dy = p.y - w.y, d = Math.hypot(dx, dy);
      const last = w.ri === w.rl - 1;
      if (d <= (last ? 0.05 : ARRIVE_R)) { w.node = w.route[w.ri]; w.ri++; continue; }
      const step = Math.min(budget, d);
      w.x += (dx / d) * step; w.y += (dy / d) * step;
      w.dx = dx / d; w.dy = dy / d;
      budget -= step; moved += step;
    }
    return moved;
  }
  /** Facing from the smoothed heading, with hysteresis so it never flickers on zig-zags. */
  function updateFacing(w, dt) {
    const k = 1 - Math.exp(-9 * dt);
    w.hx += (w.dx - w.hx) * k; w.hy += (w.dy - w.hy) * k;
    const ax = Math.abs(w.hx), ay = Math.abs(w.hy);
    const side = w.facing === LEFT || w.facing === RIGHT;
    if (side ? ay > ax * 1.35 : ax > ay * 1.35) w.facing = ax > ay ? (w.hx > 0 ? RIGHT : LEFT) : (w.hy > 0 ? DOWN : UP);
    else if (side && ax > ay) w.facing = w.hx > 0 ? RIGHT : LEFT;
    else if (!side && ay >= ax) w.facing = w.hy > 0 ? DOWN : UP;
  }
  function faceToward(w, x, y) {
    const dx = x - w.x, dy = y - w.y;
    w.facing = Math.abs(dx) > Math.abs(dy) * 0.9 ? (dx > 0 ? RIGHT : LEFT) : (dy > 0 ? DOWN : UP);
  }
  function placeAtNode(w, n) {
    w.node = n; w.x = nav.x[n]; w.y = nav.y[n]; w.rl = 0; w.ri = 0;
  }

  // =====================================================================
  // Villagers
  // =====================================================================
  // ---- poses (what the body is doing at an errand)
  const P_WALK = 0, P_STAND = 1, P_SIT = 2, P_KNEEL = 3, P_CRANK = 4, P_REACH = 5, P_FISH = 6,
    P_SMOKE = 7, P_SHOP = 8, P_VENDOR = 9, P_PLAY = 10, P_TINKER = 11, P_LOOK = 12;
  // ---- states
  const V_INSIDE = 0, V_EXIT = 1, V_WALK = 2, V_ACT = 3, V_CHAT = 4, V_ENTER = 5;

  /** Errand kinds: pose, duration (hours), allowed hours, whether it suits rain, the activity text. */
  const ERRANDS = {
    vendor: { pose: P_VENDOR, dur: [1.2, 2.6], hours: [[7, 16.5]], rain: true, text: 'Selling honey loaves at the stall' },
    stall: { pose: P_SHOP, dur: [0.2, 0.45], hours: [[7.5, 18]], rain: true, text: 'Buying a jar of honey at the stall' },
    well: { pose: P_CRANK, dur: [0.15, 0.35], hours: [[6, 19.5]], rain: true, text: 'Drawing water at the well' },
    square: { pose: P_STAND, dur: [0.2, 0.6], hours: [[6.5, 20.5]], rain: true, text: 'Enjoying the bustle of the square' },
    play: { pose: P_PLAY, dur: [0.4, 0.9], hours: [[8, 19]], rain: true, text: 'Playing hopscotch on the square' },
    bench: { pose: P_SIT, dur: [0.5, 1.4], hours: [[8, 20]], rain: false, text: 'Resting on {label}' },
    admire: { pose: P_LOOK, dur: [0.2, 0.5], hours: [[7, 20]], rain: false, text: 'Admiring {label}' },
    garden: { pose: P_KNEEL, dur: [0.5, 1.1], hours: [[6.5, 11], [16, 19.6]], rain: false, text: 'Watering the cottage garden' },
    laundry: { pose: P_REACH, dur: [0.4, 0.8], hours: [[8, 14]], rain: false, text: 'Hanging out the washing' },
    mill: { pose: P_STAND, dur: [0.3, 0.6], hours: [[8, 17]], rain: true, text: 'Buying flour at the windmill' },
    fish: { pose: P_FISH, dur: [1.4, 2.6], hours: [[7, 16.5]], rain: false, falloff: 3000, text: 'Fishing off the jetty' },
    pondview: { pose: P_LOOK, dur: [0.3, 0.7], hours: [[9, 19]], rain: false, falloff: 1400, text: 'Watching the ducks from {label}' },
    hive: { pose: P_SMOKE, dur: [0.8, 1.2], hours: [[8, 18]], rain: false, text: 'Calming the bees with his smoker' },
    shedwork: { pose: P_TINKER, dur: [0.6, 1.4], hours: [[7, 19]], rain: false, text: 'Mending the old straw skeps' },
  };

  /** The villagers. Colours follow docs/ART.md; `likes` weights the errands each one enjoys. */
  const VILLAGER_DEFS = [
    {
      id: 'maggie', name: 'Maggie Crumb', title: 'the baker', home: 'bakery', speed: 26, height: 17.2, build: 1.22,
      skin: '#f1c9a1', hair: '#8a5a36', hairStyle: 'bun', hat: 'scarf', hatColor: '#e7b84a',
      top: '#c8553d', dress: '#c8553d', legs: '#efe4d2', shoes: '#5a3a26', apron: '#fbf5e6',
      umbrella: '#d65f4a', wake: 6.0, bed: 19.8, lunch: 12.4,
      likes: { vendor: 6, well: 2, square: 2, bench: 1.2, admire: 1, garden: 1.2 },
      blurb: 'Bakes the honey loaves everyone queues for and keeps the honey stall on the square.',
    },
    {
      id: 'rosa', name: 'Rosa Bramble', title: 'the gardener', home: 'h1', speed: 28, height: 17.6, build: 1,
      skin: '#e6b48a', hair: '#3b2a1e', hairStyle: 'long', hat: 'straw', hatColor: '#ead08a', hatBand: '#d4607a',
      top: '#f3ead6', bib: '#6f9a47', legs: '#6f9a47', shoes: '#5a3a26', tool: 'can',
      umbrella: '#6f9a47', wake: 6.4, bed: 20.2, lunch: 12.8,
      likes: { garden: 5, admire: 4, well: 1.5, stall: 0.8, bench: 1, square: 0.8 },
      blurb: 'Tends every cottage garden in Bloomhollow and swears the bees know her by name.',
    },
    {
      id: 'hazel', name: 'Hazel Thorne', title: 'the weaver', home: 'h4', speed: 29, height: 17.8, build: 0.95,
      skin: '#f3d2b0', hair: '#a4532e', hairStyle: 'long', hat: null,
      top: '#9b7fd1', dress: '#9b7fd1', legs: '#4a3a46', shoes: '#4a3426', basket: true,
      umbrella: '#4f7fd9', wake: 7.0, bed: 19.9, lunch: 12.2,
      likes: { laundry: 3, stall: 3, well: 2, square: 2, mill: 1.5, admire: 2, bench: 1 },
      blurb: 'Weaves lavender-dyed wool at Bramble House, and never misses market day.',
    },
    {
      id: 'pip', name: 'Pip Thorne', title: 'Hazel’s little boy', home: 'h4', child: true, speed: 36, height: 12.4, build: 1,
      skin: '#f6d6b6', hair: '#e2c06a', hairStyle: 'short', hat: 'cap', hatColor: '#d24a3a',
      top: '#4f7fd9', legs: '#f6d6b6', shorts: '#7a5434', shoes: '#6b4430', raincoat: '#f2c94c',
      umbrella: null, wake: 7.6, bed: 19.4, lunch: 12.0,
      likes: { play: 4, square: 1.5, admire: 2, well: 1, pondview: 1.5, bench: 0.4 },
      blurb: 'Six and three-quarters. Counts the bees every morning and loses count every morning.',
    },
    {
      id: 'finch', name: 'Old Mr. Finch', title: 'a retired sailor', home: 'h6', speed: 25, height: 16.8, build: 1.05,
      skin: '#eebd96', hair: '#e4e0d8', hairStyle: 'short', hat: 'flatcap', hatColor: '#7d6f5e', beard: '#eeeae2',
      top: '#8a5a3a', legs: '#4a4f5e', shoes: '#3a2a20', stick: true,
      umbrella: '#3d4150', wake: 7.3, bed: 20.4, lunch: 12.6,
      likes: { fish: 6, bench: 3, square: 1.5, admire: 1.5, pondview: 1, stall: 0.8 },
      blurb: 'Sailed the seven seas and now fishes the one small pond. Has never caught anything.',
    },
    {
      id: 'bram', name: 'Bram Honeywell', title: 'the beekeeper', home: 'shed', beekeeper: true, speed: 28, height: 17.9, build: 1.08,
      skin: '#d9a57e', hair: '#5a3a26', hairStyle: 'short', hat: 'veil', hatColor: '#efe9d4',
      top: '#f4f1e6', legs: '#efece0', shoes: '#4a3a2c', gloves: '#e0c07a', smoker: true,
      umbrella: null, wake: 6.8, bed: 20.0, lunch: 12.5,
      likes: { shedwork: 3, bench: 1.5, admire: 3 },
      blurb: 'Keeps the Bloomhollow colony. Talks to the bees every morning, as is proper.',
    },
  ];

  // ---- figure geometry (reference units: an adult is 18 tall, feet at 0)
  const F_KNEE = -3.3, F_HIP = -6.5, F_WAIST = -8.3, F_SHOULDER = -12.4, F_NECK = -13.0;
  const F_LEG_X = 1.05, F_LEG_W = 1.6, F_SHIN = 3.3, F_THIGH = 2.5;   // thigh = its foreshortened length when seated
  const shade = BH.color.shade, rgba = BH.color.rgba;

  function Villager(def) {
    this.def = def;
    this.kind = def.beekeeper ? 'beekeeper' : 'villager';
    this.name = def.name; this.first = def.name.split(' ')[0] === 'Old' ? 'Mr. Finch' : def.name.split(' ')[0];
    this.description = def.blurb;
    this.activity = 'At home';
    this.x = 0; this.y = 0; this.z = 0;
    this.h = def.height; this.scale = def.height / 18;
    this.headR = def.child ? 3.35 : 2.8;
    this.headC = F_NECK - this.headR + 0.35;
    this.sw = 2.65 * def.build; this.hw = 2.25 * def.build;
    this.facing = DOWN; this.dx = 0; this.dy = 1; this.hx = 0; this.hy = 1;
    this.phase = 0; this.walkAmt = 0; this.t = rnd() * 10; this.breath = 0;
    this.state = V_INSIDE; this.stateTime = 0; this.alpha = 0;
    this.route = new Int32Array(MAX_ROUTE); this.rl = 0; this.ri = 0; this.node = -1;
    this.laneSide = 1;
    this.poi = null; this.errand = null; this.pose = P_STAND; this.actUntil = 0; this.leaving = false;
    this.goingHome = false; this.lunchStay = 0; this.hurry = false; this.rainHold = false; this.exitAt = 0;
    this.sitK = 0; this.seatHip = F_HIP; this.leaveBy = 24;
    this.chatWith = null; this.chatUntil = 0; this.chatNext = 0; this.talkSwap = 0;
    this.bubble = 0; this.bubbleT = 0; this.bubbleNext = rrange(2, 6);
    this.umbrella = 0; this.rainGear = !!(def.umbrella || def.raincoat);
    this.planDay = -1; this.wakeToday = def.wake; this.bedToday = def.bed; this.lunchAt = def.lunch; this.lunchDone = false;
    this.visits = []; this.visitIdx = 0; this.puffT = 1; this.puffK = 0; this.pourT = 0;
    this.harvesting = false; this.harvestAt = 0; this.harvestDay = -1;   // the beekeeper's honey harvest
    this.lookT = rrange(2, 5); this.baseFacing = DOWN;
    this.bite = 0; this.biteT = rrange(4, 12); this.hop = 0;
    this.home = null;                 // the door poi of home (its .house is the house / shed object)
    this.homeId = def.home;           // the house id ('h1', 'bakery', 'shed', …) for place cards
    this.col = makeColours(def);
    this.grads = null;
    this.visible = false;
  }
  Villager.prototype.draw = function (ctx, view) { drawVillager(ctx, this, view); };

  function makeColours(d) {
    const c = {
      skin: d.skin, skinDark: shade(d.skin, -0.16), hair: d.hair, hairDark: shade(d.hair, -0.25),
      top: d.top, topDark: shade(d.top, -0.22), topLight: shade(d.top, 0.16), sleeve: shade(d.top, -0.06),
      dress: d.dress || null, legs: d.legs, legsDark: shade(d.legs, -0.25), shoes: d.shoes,
      hat: d.hatColor || '#888', hatDark: shade(d.hatColor || '#888888', -0.22), hatBand: d.hatBand || shade(d.hatColor || '#888888', -0.35),
      edge: rgba(shade(d.top, -0.5), 0.35), apron: d.apron || null, bib: d.bib || null, shorts: d.shorts || null,
      umbrella: d.umbrella || '#4f7fd9', umbrellaDark: shade(d.umbrella || '#4f7fd9', -0.28),
      raincoat: d.raincoat || null, raincoatDark: d.raincoat ? shade(d.raincoat, -0.2) : null,
      gloves: d.gloves || d.skin, beard: d.beard || null,
    };
    return c;
  }

  const villagers = [];

  /** Per-day routine: wake / bed / lunch times jitter a little, the beekeeper plans his hive visits. */
  function planDay(v) {
    if (v.planDay === sim.day) return;
    v.planDay = sim.day;
    const d = v.def;
    v.wakeToday = d.wake + rng.range(-0.25, 0.45);
    v.bedToday = d.bed + rng.range(-0.3, 0.25);
    v.lunchAt = d.lunch + rng.range(-0.3, 0.3);
    v.lunchDone = false;
    if (d.beekeeper) {
      v.visits.length = 0;
      v.visits.push(rng.range(9.1, 10.3));
      if (rng() < 0.75) v.visits.push(rng.range(14.4, 16));
      v.visitIdx = 0;
    }
  }

  function stormy() { const e = env(); return (e.storm || 0) > STORM_INDOORS || (e.weather === 'storm' && (e.rain || 0) > 0.3); }
  /** Must this villager stay indoors right now? (bedtime, lunch, rain without gear, storms) */
  function mustStayIn(v, hour) {
    const e = env();
    if (hour < v.wakeToday || hour >= v.bedToday - 0.1) return true;
    if (sim.time < v.lunchStay) return true;
    if (stormy()) return true;
    const rain = e.rain || 0;
    if (!v.rainGear) {
      if (rain > RAIN_HEAVY) v.rainHold = true;
      else if (rain < RAIN_CLEAR) v.rainHold = false;
      if (v.rainHold) return true;
    }
    return false;
  }
  function etaHours(v, x0, y0, x1, y1) { return (Math.hypot(x1 - x0, y1 - y0) * DETOUR) / v.def.speed / HOUR; }
  /** In-game hours to walk the rest of the walker's current route. */
  function routeHours(v) {
    let len = 0, x = v.x, y = v.y;
    for (let k = v.ri; k < v.rl; k++) { const p = waypoint(v, k); len += Math.hypot(p.x - x, p.y - y); x = p.x; y = p.y; }
    return len / v.def.speed / HOUR;
  }
  /** Is the hive honey-bound (supers full and sealed)? Then the beekeeper comes to harvest. */
  function hiveReady() {
    const H = BH.Hive;
    if (!H || typeof H.harvestReady !== 'function') return false;
    try { return !!H.harvestReady(); } catch (err) { return false; }
  }
  /** The beekeeper should go and take the honey off now (once a day, in working hours, dry). */
  function harvestDue(v, hour) {
    if (!v.def.beekeeper || v.harvestDay === sim.day || hour < HARVEST_HOURS[0] || hour > HARVEST_HOURS[1]) return false;
    const e = env();
    if ((e.rain || 0) > 0.12 || (e.storm || 0) > 0.2 || e.isNight) return false;
    return hiveReady();
  }

  function setState(v, s) { v.state = s; v.stateTime = 0; if (s !== V_ACT) v.pose = P_WALK; }

  function goInside(v, instant) {
    setState(v, V_INSIDE);
    v.alpha = 0; v.visible = false; v.goingHome = false; v.hurry = false;
    v.activity = 'At home';
    if (v.home) placeAtNode(v, v.home.node);
    v.exitAt = sim.time + (instant ? 0 : rng.range(0.1, 0.6) * HOUR);
    releasePoi(v);
  }
  function beginExit(v) {
    if (!v.home) return;
    placeAtNode(v, v.home.node);
    v.y -= 2;
    setState(v, V_EXIT);
    v.visible = true; v.alpha = 0; v.facing = DOWN; v.dx = 0; v.dy = 1; v.hx = 0; v.hy = 1;
    v.activity = 'Stepping out of the door';
  }
  function releasePoi(v) {
    if (v.poi && v.poi.busy === v) v.poi.busy = null;
    if (v.errand === 'hive') v.harvesting = false;
    v.poi = null; v.errand = null;
    v.z = 0; v.sitK = 0; v.leaving = false;
  }

  function goHome(v, hurry, lunch) {
    releasePoi(v);
    if (!v.home) return;
    if (!routeTo(v, v.home.node)) { goInside(v, false); return; }
    v.goingHome = true; v.hurry = !!hurry;
    v.lunchTrip = !!lunch;          // the lunch break starts once indoors
    setState(v, V_WALK);
    v.activity = hurry ? 'Hurrying home out of the rain' : lunch ? 'Heading home for lunch' : 'Heading home for the evening';
  }

  function errandAllowed(v, kind, hour, raining) {
    const E = ERRANDS[kind];
    if (!E) return false;
    if (raining && !E.rain && !(kind === 'play' && v.def.raincoat)) return false;
    for (const r of E.hours) if (hour >= r[0] && hour < r[1]) return true;
    return false;
  }

  /** Choose and start the next errand (or head home). Called whenever a villager is free. */
  function nextErrand(v, hour) {
    releasePoi(v);
    const e = env();
    const raining = (e.rain || 0) > RAIN_UMBRELLA;
    if (mustStayIn(v, hour)) { goHome(v, raining && !v.rainGear); return; }
    const homeEta = v.home ? etaHours(v, v.x, v.y, v.home.x, v.home.y) : 0;
    if (hour + homeEta + 0.15 >= v.bedToday) { goHome(v, false); return; }
    if (!v.lunchDone && hour >= v.lunchAt && hour < v.lunchAt + 1.6) { v.lunchDone = true; goHome(v, false, true); return; }
    // a honey-bound hive: the beekeeper goes to take the full supers off
    if (harvestDue(v, hour) && startErrand(v, 'hive', pickPoi(v, 'hive', hour))) {
      v.harvesting = true;
      v.activity = 'Walking to the hive to take the honey off';
      // the harvest is also his look at the hive: drop any check-up planned for the next few hours
      while (v.visitIdx < v.visits.length && v.visits[v.visitIdx] < hour + 3) v.visitIdx++;
      return;
    }
    // the beekeeper's hive visits come first
    if (v.def.beekeeper && v.visitIdx < v.visits.length && hour >= v.visits[v.visitIdx]) {
      if ((e.rain || 0) < 0.12 && (e.storm || 0) < 0.2 && !e.isNight) {
        v.visitIdx++;
        // a check-up must reach the hive within his working hours (no smoking the bees at dusk):
        // a visit held up by lunch or a far errand is skipped once he could not arrive in time
        const p = pickPoi(v, 'hive', hour);
        if (p && hour + etaHours(v, v.x, v.y, p.x, p.y) <= VISIT_LATEST && startErrand(v, 'hive', p)) {
          if (hour + routeHours(v) <= VISIT_LATEST) return;
          releasePoi(v);                                     // the paths wind further than it looks
        }
      } else if (hour < 17.5) v.visits[v.visitIdx] += 0.5;   // wait for the shower to pass
      else v.visitIdx++;
    }
    // weighted choice among the errands this villager likes
    let total = 0;
    const cands = v.cands;
    cands.length = 0;
    for (const kind in v.def.likes) {
      const like = v.def.likes[kind];
      if (!(like > 0) || !errandAllowed(v, kind, hour, raining)) continue;
      const list = poiByKind[kind];
      if (!list) continue;
      const E = ERRANDS[kind];
      const falloff = E.falloff || ERRAND_FALLOFF;
      for (const p of list) {
        if (p.busy && p.busy !== v) continue;
        if (kind === 'garden' && v.def.id !== 'rosa' && p.house !== v.def.home) continue;
        const eta = etaHours(v, v.x, v.y, p.x, p.y);
        const back = v.home ? etaHours(v, p.x, p.y, v.home.x, v.home.y) : 0;
        if (hour + eta + E.dur[0] + back > v.bedToday) continue;
        const d = Math.hypot(p.x - v.x, p.y - v.y);
        let w = like * Math.exp(-d / falloff) / Math.sqrt(list.length);
        if (p === v.lastPoi) w *= 0.08;
        if (w <= 0) continue;
        cands.push(p, w);
        total += w;
      }
    }
    for (let tries = 0; tries < 4 && total > 0; tries++) {
      let r = rng() * total, pick = null, pw = 0;
      for (let i = 0; i < cands.length; i += 2) { r -= cands[i + 1]; if (r <= 0) { pick = cands[i]; pw = cands[i + 1]; break; } }
      if (!pick) { pick = cands[cands.length - 2]; pw = cands[cands.length - 1]; }
      if (startErrand(v, pick.kind, pick)) return;
      const idx = cands.indexOf(pick);
      cands[idx + 1] = 0; total -= pw;
    }
    // nothing suits a drizzle: shelter indoors until it clears (rainHold keeps them in)
    if (total <= 0 && raining && !v.rainGear) { v.rainHold = true; goHome(v, false); v.activity = 'Heading in out of the drizzle'; return; }
    // nothing appeals: dawdle where we are for a little while
    startIdle(v, rng.range(0.12, 0.3));
  }
  function pickPoi(v, kind, hour) {
    const list = poiByKind[kind];
    if (!list) return null;
    let best = null, bd = Infinity;
    for (const p of list) {
      if (p.busy && p.busy !== v) continue;
      const d = Math.hypot(p.x - v.x, p.y - v.y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  function startErrand(v, kind, p) {
    if (!p) return false;
    if (!routeTo(v, p.node)) return false;
    v.poi = p; v.errand = kind; p.busy = v; v.lastPoi = p;
    v.goingHome = false; v.hurry = false;
    setState(v, V_WALK);
    const raining = (env().rain || 0) > RAIN_UMBRELLA;
    v.activity = (raining && v.def.umbrella ? 'Walking under an umbrella to ' : 'Walking to ') + p.label;
    return true;
  }
  function startIdle(v, hours) {
    setState(v, V_ACT);
    v.leaveBy = v.bedToday;
    v.errand = 'idle'; v.pose = P_STAND; v.baseFacing = v.facing;
    v.actUntil = sim.time + hours * HOUR;
    v.activity = 'Taking a breather';
  }
  /** Arrived at an errand: settle into its pose. */
  function arrive(v) {
    const p = v.poi, E = ERRANDS[v.errand];
    setState(v, V_ACT);
    v.pose = E ? E.pose : P_STAND;
    v.facing = p.face; v.baseFacing = p.face;
    v.actUntil = sim.time + rng.range(E.dur[0], E.dur[1]) * HOUR;
    v.leaving = false; v.sitK = 0;
    // leave in time to be home by bedtime
    v.leaveBy = v.bedToday - (v.home ? etaHours(v, v.x, v.y, v.home.x, v.home.y) : 0) - 0.1;
    if (p.seat) { v.seatX0 = v.x; v.seatY0 = v.y; }
    v.activity = E.text.replace('{label}', p.label);
    if (v.errand === 'hive') {
      v.puffT = 0.4;
      if (v.harvesting && !hiveReady()) v.harvesting = false;          // someone beat him to it
      if (v.harvesting) {
        v.harvestAt = sim.time + HARVEST_WORK_H * HOUR;               // smoke the bees calm, then lift the frames
        v.actUntil = Math.max(v.actUntil, v.harvestAt + 0.25 * HOUR);
        v.activity = 'Smoking the bees calm before taking the honey off';
        BH.events.emit('lifeEvent', { kind: 'harvest', text: v.name + ' has come to take the full honey supers off', ref: v });
      } else BH.events.emit('lifeEvent', { kind: 'beekeeper', text: v.name + ' is checking on the hive', ref: v });
    }
    if (v.errand === 'admire' || v.errand === 'pondview') v.bubbleNext = rrange(0.6, 2.5);
  }

  /** Per-step update of one villager (sim time for the routine, animation time for gestures). */
  function updateVillager(v, dt, dtA, hour) {
    planDay(v);
    v.stateTime += dt;
    v.t += dtA;
    const e = env();
    const rain = e.rain || 0;
    const wantUmbrella = !!v.def.umbrella && rain > RAIN_UMBRELLA && v.state !== V_INSIDE;
    v.umbrella = M.approach(v.umbrella, wantUmbrella ? 1 : 0, 5, dtA);
    let moving = false;
    switch (v.state) {
      case V_INSIDE:
        if (sim.time >= v.exitAt && !mustStayIn(v, hour)) beginExit(v);
        break;
      case V_EXIT:
        v.alpha = Math.min(1, v.stateTime / DOOR_FADE);
        v.y += 3 * dt / DOOR_FADE;
        if (v.stateTime >= DOOR_FADE) { v.alpha = 1; nextErrand(v, hour); }
        break;
      case V_WALK: {
        // weather and bedtime can cut an errand short
        const drenched = (!v.rainGear && rain > RAIN_HEAVY) || stormy();
        if (drenched && !v.goingHome) { goHome(v, true); break; }
        if (drenched && !v.hurry) { v.hurry = true; v.activity = 'Hurrying home out of the rain'; }
        if (!v.goingHome && hour >= v.bedToday + 0.3) { goHome(v, false); break; }
        let speed = v.def.speed;
        if (v.hurry) speed *= HURRY_K; else if (v.umbrella > 0.5) speed *= UMBRELLA_K;
        const moved = moveAlong(v, dt, speed);
        if (moved > 0) {
          moving = true;
          updateFacing(v, dt);
          const stride = STRIDE * v.scale * (v.def.child ? 0.8 : 1);
          v.phase += Math.min((moved / stride) * PI, MAX_CADENCE * PI * dtA);
        }
        if (v.ri >= v.rl) {
          if (v.goingHome) { setState(v, V_ENTER); v.activity = 'Going inside'; }
          else if (v.poi) arrive(v);
          else nextErrand(v, hour);
        }
        break;
      }
      case V_ACT:
        updateAct(v, dt, dtA, hour);
        break;
      case V_CHAT:
        updateTalk(v, dtA);
        if (sim.time >= v.chatUntil || (!v.rainGear && rain > RAIN_HEAVY)) endChat(v);
        break;
      case V_ENTER:
        v.alpha = 1 - Math.min(1, v.stateTime / DOOR_FADE);
        v.facing = UP;
        v.y -= 3 * dt / DOOR_FADE;
        if (v.stateTime >= DOOR_FADE) {
          const lunch = v.lunchTrip;
          goInside(v, false);
          if (lunch) { v.lunchStay = sim.time + rng.range(0.6, 1.1) * HOUR; v.lunchTrip = false; }
          if (v.rainHold) v.exitAt = sim.time + rng.range(0.2, 0.8) * HOUR;
        }
        break;
    }
    v.walkAmt = M.approach(v.walkAmt, moving ? 1 : 0, 10, dtA);
    v.breath = Math.sin(v.t * 1.9) * 0.1;
    if (v.bubbleT > 0) { v.bubbleT -= dtA; if (v.bubbleT <= 0) v.bubble = 0; }
  }

  // ---- what happens while a villager is at an errand
  const B_DOTS = 1, B_HEART = 2, B_FLOWER = 3, B_NOTE = 4, B_BANG = 5;
  function say(v, glyph, secs) { v.bubble = glyph; v.bubbleT = secs; }

  function updateAct(v, dt, dtA, hour) {
    const e = env();
    const p = v.poi;
    const rainy = (e.rain || 0) > RAIN_UMBRELLA;
    // leave early for bedtime, the weather or (for outdoor-only errands) the first drops of rain
    const E = ERRANDS[v.errand];
    const visitDue = v.def.beekeeper && v.errand !== 'hive' && ((v.visitIdx < v.visits.length && hour >= v.visits[v.visitIdx]) || harvestDue(v, hour));
    const mustGo = hour >= v.leaveBy || visitDue || stormy() || (!v.rainGear && (e.rain || 0) > RAIN_HEAVY) || (E && !E.rain && rainy && v.errand !== 'play');
    if (!v.leaving && (sim.time >= v.actUntil || mustGo)) v.leaving = true;
    // sitting down / getting up
    if (p && p.seat) {
      v.sitK = M.clamp(v.sitK + (v.leaving ? -dt : dt) / SIT_TIME, 0, 1);
      const k = M.easeInOut(v.sitK);
      v.x = lerp(v.seatX0, p.seat.x, k); v.y = lerp(v.seatY0, p.seat.y, k); v.z = p.seat.z * k;
      v.seatHip = -(p.fishing ? 0.9 : SEAT_HIP) / v.scale;
      v.pose = v.sitK > 0.45 ? (p.fishing ? P_FISH : P_SIT) : P_STAND;
      if (v.leaving && v.sitK <= 0) { v.x = v.seatX0; v.y = v.seatY0; v.z = 0; nextErrand(v, hour); return; }
    } else if (v.leaving) { nextErrand(v, hour); return; }

    switch (v.errand) {
      case 'hive': updateSmoker(v, dtA); break;
      case 'garden': updateWatering(v, dtA); break;
      case 'fish': if (v.sitK >= 1) updateFishing(v, dtA); break;
      case 'play':
        v.hop = Math.abs(Math.sin(v.t * 5.2));
        v.z = v.hop * 2.2;
        v.lookT -= dtA;
        if (v.lookT <= 0) { v.lookT = rrange(0.8, 1.8); v.facing = (v.facing + 1 + (rnd() * 3 | 0)) % 4; }
        if (v.bubbleT <= 0 && rnd() < dtA * 0.12) say(v, B_NOTE, 1.6);
        break;
      case 'idle': case 'square': case 'mill': case 'stall':
        v.lookT -= dtA;
        if (v.lookT <= 0 && !v.chatWith) {
          v.lookT = rrange(2.5, 6);
          v.facing = rnd() < 0.55 ? v.baseFacing : [DOWN, LEFT, RIGHT][(rnd() * 3) | 0];
        }
        break;
      case 'admire': case 'pondview':
        v.bubbleNext -= dtA;
        if (v.bubbleNext <= 0) { v.bubbleNext = rrange(4, 9); say(v, v.errand === 'pondview' ? B_HEART : (rnd() < 0.6 ? B_FLOWER : B_HEART), 1.8); }
        break;
      case 'vendor':
        v.bubbleNext -= dtA;
        if (v.bubbleNext <= 0) { v.bubbleNext = rrange(5, 11); say(v, B_DOTS, 2.2); }
        break;
    }
    if (v.chatWith) updateTalk(v, dtA);
  }

  function updateSmoker(v, dtA) {
    if (v.harvesting && sim.time >= v.harvestAt) {
      v.harvesting = false;
      v.harvestDay = sim.day;
      let g = 0;
      const H = BH.Hive;
      if (H && typeof H.harvest === 'function') { try { g = +H.harvest() || 0; } catch (err) { g = 0; } }   // Hive announces the result
      v.activity = g > 0 ? 'Packing ' + BH.fmt.grams(g) + ' of fresh honey into jars' : 'Checking the sealed frames';
    }
    v.puffK = Math.max(0, v.puffK - dtA * 2.5);
    v.puffT -= dtA;
    if (v.puffT > 0) return;
    // a flurry of puffs on arrival, then the odd puff while he looks the hive over
    const early = v.stateTime < 0.3 * HOUR;
    v.puffT = early ? rrange(0.5, 1.1) : rrange(2.2, 4.5);
    v.puffK = 1;
    const sgn = v.facing === LEFT ? -1 : 1, s = v.scale;
    const x = v.x + sgn * 4.6 * s, z = 11.4 * s;
    for (let i = 0; i < 5; i++) emitParticle(PK_SMOKE, x, v.y + rrange(-0.6, 0.6), z, sgn * rrange(5, 10), rrange(-1, 1), rrange(2, 4), rrange(1.8, 2.8), rrange(1.5, 2.3));
  }
  function updateWatering(v, dtA) {
    v.pourT -= dtA;
    if (v.pourT < -1.6) v.pourT = rrange(1.8, 3.2);      // pour for a while, pause, pour again
    if (v.pourT > 0 && rnd() < dtA * 26) {
      const sgn = v.facing === LEFT ? -1 : 1, s = v.scale;
      emitParticle(PK_DROP, v.x + sgn * 6.3 * s, v.y + rrange(-0.8, 0.8), 3.4 * s, sgn * rrange(5, 11), rrange(-1.5, 1.5), rrange(-2, 3), 1.2, 0.5);
    }
  }
  function updateFishing(v, dtA) {
    v.biteT -= dtA;
    v.bite = Math.max(0, v.bite - dtA * 1.4);
    if (v.biteT <= 0) {
      v.biteT = rrange(7, 18);
      v.bite = 1;
      say(v, B_BANG, 1.2);
      const bx = bobberX(v), by = bobberY(v);
      addRing(bx, by, 0.6, 7, 1.6, 0.55);
    } else if (rnd() < dtA * 0.35) addRing(bobberX(v), bobberY(v), 0.4, 4, 1.4, 0.3);
  }
  function bobberX(v) { return v.x + 10.5 * v.scale; }
  function bobberY(v) { return v.y + (v.seatHip + 9) * v.scale; }

  // ---- chats
  function startChat(a, b) {
    const dur = rng.range(0.25, 0.45) * HOUR;
    for (const [v, o] of [[a, b], [b, a]]) {
      v.chatWith = o; v.chatUntil = sim.time + dur;
      v.chatNext = sim.time + CHAT_COOLDOWN_H * HOUR;
      if (v.state === V_WALK) { v.chatResume = true; setState(v, V_CHAT); v.walkAmt = Math.min(v.walkAmt, 1); }
      else v.chatResume = false;
      if (v.pose !== P_SIT && v.pose !== P_FISH && v.pose !== P_KNEEL && v.pose !== P_VENDOR) faceToward(v, o.x, o.y);
      v.chatActivity = v.activity;
      v.activity = 'Chatting with ' + o.first;
    }
    a.talkSwap = 0; b.talkSwap = 0.9 + rnd();
    say(a, B_DOTS, 1.2);
  }
  /** Take turns talking: one speech bubble at a time, swapping every second or so. */
  function updateTalk(v, dtA) {
    const o = v.chatWith;
    if (!o) return;
    if (sim.time >= v.chatUntil || o.chatWith !== v) { endChat(v); return; }
    v.talkSwap -= dtA;
    if (v.talkSwap <= 0) {
      v.talkSwap = rrange(1.8, 3.2);
      if (o.bubbleT <= 0.2) say(v, rnd() < 0.18 ? B_HEART : rnd() < 0.15 ? B_NOTE : B_DOTS, rrange(0.9, 1.5));
    }
  }
  function endChat(v) {
    const o = v.chatWith;
    v.chatWith = null;
    if (v.chatActivity) v.activity = v.chatActivity;
    if (v.state === V_CHAT) setState(v, V_WALK);
    if (o && o.chatWith === v) endChat(o);
  }
  function canChat(v) {
    if (v.chatWith || sim.time < v.chatNext || v.alpha < 1) return false;
    if (v.state === V_WALK) return !v.hurry && !(v.goingHome && !v.lunchTrip);
    if (v.state === V_ACT) return !v.leaving && (v.pose === P_STAND || v.pose === P_SIT || v.pose === P_SHOP || v.pose === P_CRANK || v.pose === P_VENDOR || v.pose === P_LOOK);
    return false;
  }
  function updateMeetings() {
    for (let i = 0; i < villagers.length; i++) {
      const a = villagers[i];
      if (!canChat(a)) continue;
      for (let j = i + 1; j < villagers.length; j++) {
        const b = villagers[j];
        if (!canChat(b)) continue;
        const walking = a.state === V_WALK || b.state === V_WALK;
        const lim = walking ? CHAT_DIST : CHAT_IDLE_DIST;
        if (Math.abs(a.x - b.x) > lim || Math.abs(a.y - b.y) > lim || Math.hypot(a.x - b.x, a.y - b.y) > lim) continue;
        if (rng() < CHAT_P) { startChat(a, b); break; }
        a.chatNext = b.chatNext = sim.time + CHAT_RETRY_H * HOUR;
      }
    }
  }

  /** Put a villager somewhere plausible for the current time (start-up, clock jumps). */
  function settleVillager(v, hour) {
    endChat(v);
    planDay(v);
    if (mustStayIn(v, hour) || !v.home) { goInside(v, true); v.exitAt = sim.time + rng.range(0, 0.5) * HOUR; return; }
    placeAtNode(v, v.home.node);
    v.visible = true; v.alpha = 1;
    nextErrand(v, hour);
    if (v.state === V_WALK && v.poi) teleportToErrand(v, v.poi, rng.range(0.2, 0.9));   // already there, part-way through
    else if (v.state === V_WALK && v.goingHome) goInside(v, true);
  }
  /** Jump straight into an errand at `p`, with `left` of its duration still to go. */
  function teleportToErrand(v, p, left) {
    endChat(v);
    const kind = p.kind;
    if (v.poi && v.poi !== p) releasePoi(v);
    v.poi = p; v.errand = kind; p.busy = v; v.lastPoi = p;
    v.visible = true; v.alpha = 1; v.goingHome = false; v.hurry = false;
    placeAtNode(v, p.node);
    arrive(v);
    v.actUntil = sim.time + (v.actUntil - sim.time) * left;
    if (p.seat) { v.sitK = 1; v.x = p.seat.x; v.y = p.seat.y; v.z = p.seat.z; v.seatHip = -(p.fishing ? 0.9 : SEAT_HIP) / v.scale; v.pose = p.fishing ? P_FISH : P_SIT; }
  }

  // =====================================================================
  // Villager drawing
  // =====================================================================
  function ensureGradients(ctx, v) {
    if (v.grads) return;
    const c = v.col, sw = v.sw;
    const fb = (base) => {
      const g = ctx.createLinearGradient(-sw, 0, sw, 0);
      g.addColorStop(0, shade(base, 0.14)); g.addColorStop(0.45, base); g.addColorStop(1, shade(base, -0.2));
      return g;
    };
    const sd = (base) => {
      const g = ctx.createLinearGradient(0, F_SHOULDER, 0, F_KNEE);
      g.addColorStop(0, shade(base, 0.1)); g.addColorStop(1, shade(base, -0.18));
      return g;
    };
    v.grads = {
      topFB: fb(c.top), topSide: sd(c.top),
      dressFB: c.dress ? fb(c.dress) : null, dressSide: c.dress ? sd(c.dress) : null,
      coatFB: c.raincoat ? fb(c.raincoat) : null, coatSide: c.raincoat ? sd(c.raincoat) : null,
    };
  }
  function inRaincoat(v) { return !!(v.def.raincoat && env().rain > RAIN_UMBRELLA); }

  function drawVillager(ctx, v, view) {
    if (v.alpha <= 0.01) return;
    ensureGradients(ctx, v);
    const s = v.scale;
    ctx.save();
    ctx.translate(v.x, v.y - v.z);
    if (v.alpha < 1) ctx.globalAlpha *= v.alpha;
    const side = v.facing === LEFT || v.facing === RIGHT;
    ctx.scale(v.facing === LEFT ? -s : s, s);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (side) drawSide(ctx, v, view.lod); else drawFrontBack(ctx, v, view.lod, v.facing === UP);
    ctx.restore();
  }

  // hand targets (reference units, standing frame) written here by armPose*
  const hand = { lx: 0, ly: 0, rx: 0, ry: 0 };
  function armPoseFB(v, back, walk, ph) {
    const sw = v.sw, t = v.t;
    const swing = walk * Math.sin(ph) * 0.8;
    hand.lx = -(sw + 0.3); hand.ly = F_HIP + 1.6 + swing;
    hand.rx = sw + 0.3; hand.ry = F_HIP + 1.6 - swing;
    switch (v.pose) {
      case P_SIT: hand.lx = -1.6; hand.ly = F_HIP + F_THIGH - 0.4; hand.rx = 1.6; hand.ry = F_HIP + F_THIGH - 0.4; break;
      case P_FISH: hand.lx = -0.5; hand.ly = F_HIP - 1.3; hand.rx = 1.2; hand.ry = F_HIP - 1.9 - v.bite * 1.2; break;
      case P_REACH: {
        const k = Math.sin(t * 2.6);
        hand.lx = -3.5; hand.ly = F_SHOULDER - 4.2 + k * 1.1; hand.rx = 3.5; hand.ry = F_SHOULDER - 4.2 - k * 1.1; break;   // pegging out, clear of the hair
      }
      case P_VENDOR: hand.rx = sw + 1.3; hand.ry = F_SHOULDER + 2.6 + Math.sin(t * 3.1) * 0.9; hand.lx = -(sw - 0.2); hand.ly = F_WAIST + 0.6; break;
      case P_PLAY: hand.lx = -(sw + 1.7); hand.ly = F_SHOULDER - 1.2 + Math.sin(t * 9) * 0.9; hand.rx = sw + 1.7; hand.ry = F_SHOULDER - 1.2 + Math.sin(t * 9 + 2) * 0.9; break;
      case P_SHOP: hand.rx = sw + 0.6; hand.ry = F_SHOULDER + 1.8 + Math.sin(t * 2) * 0.5; break;
      case P_LOOK: hand.lx = -0.6; hand.ly = F_HIP + 1.0; hand.rx = 0.6; hand.ry = F_HIP + 1.0; break;
      case P_CRANK: hand.lx = -1.2 + Math.cos(t * 4) * 0.6; hand.ly = F_SHOULDER + 3.2 + Math.sin(t * 4) * 0.8; hand.rx = 1.2 + Math.cos(t * 4) * 0.6; hand.ry = hand.ly; break;
    }
    if (holdsUmbrella(v)) { hand.rx = v.sw - 0.1; hand.ry = F_SHOULDER + 1.8; }
  }
  /** Umbrella up and the hands free to hold it. */
  function holdsUmbrella(v) {
    return v.umbrella > 0.3 && (v.state === V_WALK || v.state === V_CHAT || v.state === V_EXIT || v.state === V_ENTER ||
      v.pose === P_STAND || v.pose === P_SHOP || v.pose === P_LOOK);
  }
  function armPoseSide(v, walk, ph) {
    const t = v.t;
    const sw = walk * Math.sin(ph);
    // near arm swings against the near leg; the far arm mirrors it
    hand.rx = 0.3 - sw * 2.3; hand.ry = F_HIP + 1.7 - Math.abs(sw) * 0.3;
    hand.lx = 0.3 + sw * 2.3; hand.ly = hand.ry;
    switch (v.pose) {
      case P_CRANK: hand.rx = 3.0 + Math.cos(t * 4) * 0.9; hand.ry = F_SHOULDER + 3.4 + Math.sin(t * 4) * 0.9; hand.lx = hand.rx - 0.5; hand.ly = hand.ry + 0.2; break;
      case P_SMOKE: hand.rx = 3.5; hand.ry = F_SHOULDER + 3.9; hand.lx = 2.6; hand.ly = F_SHOULDER + 3.1 + v.puffK * 0.9; break;
      case P_KNEEL: hand.rx = 3.7; hand.ry = F_SHOULDER + 5.0; hand.lx = 2.2; hand.ly = F_SHOULDER + 5.8; break;
      case P_TINKER: hand.rx = 3.4 + Math.sin(t * 3) * 0.6; hand.ry = F_SHOULDER + 5.3; hand.lx = 2.8; hand.ly = F_SHOULDER + 5.8 + Math.cos(t * 3) * 0.5; break;
      case P_LOOK: hand.rx = -1.3; hand.ry = F_HIP + 1.0; hand.lx = -1.1; hand.ly = F_HIP + 1.1; break;
      case P_STAND: case P_SHOP: hand.rx = 0.5; hand.ry = F_HIP + 1.7; hand.lx = 0.2; hand.ly = F_HIP + 1.7; break;
      case P_PLAY: hand.rx = 2.2; hand.ry = F_SHOULDER - 1.5 + Math.sin(t * 9) * 0.8; hand.lx = -1.6; hand.ly = F_SHOULDER - 1.2; break;
    }
    if (holdsUmbrella(v)) { hand.rx = 1.3; hand.ry = F_SHOULDER + 1.6; }
    else if (v.def.stick && v.pose === P_WALK) { hand.rx = 1.7 - sw * 0.7; hand.ry = F_HIP + 1.2; }
  }

  function limb(ctx, x0, y0, x1, y1, w, col) {
    ctx.lineWidth = w; ctx.strokeStyle = col;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }

  // ---------------------------------------------------------------- front / back
  function drawFrontBack(ctx, v, lod, back) {
    const c = v.col, walk = v.walkAmt, ph = v.phase;
    const seated = v.pose === P_SIT || v.pose === P_FISH;
    const bob = seated ? 0 : -Math.abs(Math.sin(ph)) * 0.5 * walk + v.breath;
    const coat = inRaincoat(v);
    if (seated) legsSeatedFront(ctx, v, lod);
    else legsFront(ctx, v, walk, ph);
    if (v.def.stick && !seated && !back) {          // walking stick beside the right foot
      const hx = v.sw + 0.55;
      limb(ctx, hx, F_HIP + 1.2 + bob, hx + 0.9, -0.2, 0.55, '#6e4527');
    }
    ctx.save();
    ctx.translate(0, (seated ? v.seatHip - F_HIP : 0) + bob);
    armPoseFB(v, back, walk, ph);
    drawDressFB(ctx, v, seated, coat);
    drawTorsoFB(ctx, v, back, lod, coat);
    // arms
    const sleeve = coat ? c.raincoatDark : c.sleeve, aw = 1.35;
    const shY = F_SHOULDER + 1.05, shX = v.sw - 0.55;
    limb(ctx, -shX, shY, hand.lx, hand.ly, aw, sleeve);
    limb(ctx, shX, shY, hand.rx, hand.ry, aw, sleeve);
    if (lod > 0) {
      ctx.fillStyle = v.def.gloves ? c.gloves : c.skin;
      ctx.beginPath(); circ(ctx, hand.lx, hand.ly + 0.2, 0.62); circ(ctx, hand.rx, hand.ry + 0.2, 0.62); ctx.fill();
    }
    drawHeadFB(ctx, v, back, lod, coat);
    handProps(ctx, v, lod, false);
    if (v.umbrella > 0.02) { umbrellaStick(ctx, v, false); drawUmbrella(ctx, v, false, lod); }
    ctx.restore();
  }

  function legsFront(ctx, v, walk, ph) {
    const c = v.col;
    const liftL = walk * Math.max(0, Math.sin(ph)) * 1.2, liftR = walk * Math.max(0, -Math.sin(ph)) * 1.2;
    const top = F_HIP + 0.4;
    ctx.fillStyle = c.legs;
    ctx.fillRect(-F_LEG_X - F_LEG_W / 2, top, F_LEG_W, -top - liftL - 0.4);
    ctx.fillRect(F_LEG_X - F_LEG_W / 2, top, F_LEG_W, -top - liftR - 0.4);
    if (c.shorts) {
      ctx.fillStyle = c.shorts;
      ctx.fillRect(-F_LEG_X - F_LEG_W / 2 - 0.15, F_HIP - 0.2, F_LEG_X * 2 + F_LEG_W + 0.3, 2.6);
    }
    ctx.fillStyle = c.shoes;
    ctx.beginPath(); ell(ctx, -F_LEG_X, -liftL - 0.45, 1.05, 0.62); ell(ctx, F_LEG_X, -liftR - 0.45, 1.05, 0.62); ctx.fill();
  }
  /** Seated, seen from the front and a little above: the thighs come toward us (tops lit),
   *  the shins hang from the knees in their shadow. Children's feet swing. */
  function legsSeatedFront(ctx, v, lod) {
    const c = v.col, hip = v.seatHip, knee = hip + F_THIGH;
    const swing = v.def.child ? Math.sin(v.t * 3.2) * 0.7 : 0;
    const tw = F_LEG_W + 0.5;
    limb(ctx, -F_LEG_X, knee, -F_LEG_X + swing, knee + F_SHIN, F_LEG_W, c.legsDark);
    limb(ctx, F_LEG_X, knee, F_LEG_X - swing, knee + F_SHIN, F_LEG_W, c.legsDark);
    ctx.fillStyle = c.shoes;
    ctx.beginPath(); ell(ctx, -F_LEG_X + swing, knee + F_SHIN + 0.3, 1.0, 0.65); ell(ctx, F_LEG_X - swing, knee + F_SHIN + 0.3, 1.0, 0.65); ctx.fill();
    ctx.fillStyle = c.shorts || c.legs;
    ctx.fillRect(-F_LEG_X - tw / 2, hip - 0.3, tw, knee - hip + 0.3);
    ctx.fillRect(F_LEG_X - tw / 2, hip - 0.3, tw, knee - hip + 0.3);
    ctx.beginPath(); ell(ctx, -F_LEG_X, knee, tw / 2, 0.8); ell(ctx, F_LEG_X, knee, tw / 2, 0.8); ctx.fill();
    if (lod > 0) {
      ctx.fillStyle = 'rgba(255,250,235,0.16)';
      ctx.fillRect(-F_LEG_X - tw / 2, hip - 0.3, tw * 0.55, knee - hip); ctx.fillRect(F_LEG_X - tw / 2, hip - 0.3, tw * 0.55, knee - hip);
    }
  }

  function drawDressFB(ctx, v, seated, coat) {
    const g = v.grads;
    const fill = coat ? g.coatFB : g.dressFB;
    if (!fill) return;
    const hw = v.hw;
    const hem = seated ? F_HIP + F_THIGH + 0.5 : F_KNEE + 0.5;   // seated: the skirt drapes over the lap
    const flare = v.walkAmt * Math.sin(v.phase) * 0.35;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-hw + 0.3, F_WAIST);
    ctx.lineTo(-hw - (seated ? 1.6 : 1.3) + flare, hem);
    ctx.quadraticCurveTo(0, hem + 0.9, hw + (seated ? 1.6 : 1.3) + flare, hem);
    ctx.lineTo(hw - 0.3, F_WAIST);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = v.col.edge; ctx.lineWidth = 0.4; ctx.stroke();
  }

  function torsoPathFB(ctx, sw, hw, bottom) {
    const S = F_SHOULDER;
    ctx.beginPath();
    ctx.moveTo(-sw + 0.9, S);
    ctx.quadraticCurveTo(-sw, S, -sw, S + 1.2);
    ctx.lineTo(-hw, bottom);
    ctx.lineTo(hw, bottom);
    ctx.lineTo(sw, S + 1.2);
    ctx.quadraticCurveTo(sw, S, sw - 0.9, S);
    ctx.closePath();
  }
  function drawTorsoFB(ctx, v, back, lod, coat) {
    const c = v.col, sw = v.sw, hw = v.hw;
    const bottom = coat ? F_WAIST + 0.6 : v.col.dress ? F_WAIST + 0.5 : F_HIP + 0.7;
    torsoPathFB(ctx, sw, hw, bottom);
    ctx.fillStyle = coat ? v.grads.coatFB : v.grads.topFB; ctx.fill();
    ctx.strokeStyle = c.edge; ctx.lineWidth = 0.4; ctx.stroke();
    if (coat) {
      if (!back && lod > 0) { ctx.fillStyle = c.raincoatDark; ctx.beginPath(); circ(ctx, 0, F_SHOULDER + 2.4, 0.3); circ(ctx, 0, F_SHOULDER + 4.2, 0.3); ctx.fill(); }
      return;
    }
    if (c.bib && !back) {                      // dungarees: bib and straps
      ctx.fillStyle = c.bib;
      ctx.fillRect(-1.5, F_SHOULDER + 2.2, 3, F_HIP + 0.8 - F_SHOULDER - 2.2);
      ctx.fillRect(-hw, F_WAIST, hw * 2, F_HIP + 0.8 - F_WAIST);
      if (lod > 0) {
        limb(ctx, -1.3, F_SHOULDER + 2.4, -sw + 0.9, F_SHOULDER + 0.2, 0.55, c.bib);
        limb(ctx, 1.3, F_SHOULDER + 2.4, sw - 0.9, F_SHOULDER + 0.2, 0.55, c.bib);
        ctx.fillStyle = '#e8d27a'; ctx.beginPath(); circ(ctx, -1.1, F_SHOULDER + 2.6, 0.28); circ(ctx, 1.1, F_SHOULDER + 2.6, 0.28); ctx.fill();
      }
    } else if (c.bib && back) {
      ctx.fillStyle = c.bib; ctx.fillRect(-hw, F_WAIST, hw * 2, F_HIP + 0.8 - F_WAIST);
      limb(ctx, -1.2, F_WAIST, sw - 0.9, F_SHOULDER + 0.2, 0.55, c.bib);
      limb(ctx, 1.2, F_WAIST, -sw + 0.9, F_SHOULDER + 0.2, 0.55, c.bib);
    }
    if (c.apron && !back) {                    // the baker's apron
      ctx.fillStyle = c.apron;
      ctx.beginPath();
      ctx.moveTo(-1.6, F_SHOULDER + 1.6); ctx.lineTo(1.6, F_SHOULDER + 1.6);
      ctx.lineTo(hw + 0.5, F_KNEE + 0.9); ctx.quadraticCurveTo(0, F_KNEE + 1.5, -hw - 0.5, F_KNEE + 0.9);
      ctx.closePath(); ctx.fill();
      if (lod > 1) { ctx.fillStyle = 'rgba(200,150,90,0.35)'; ctx.fillRect(-1.1, F_HIP - 0.4, 2.2, 1.4); }
    } else if (c.apron && back) {
      limb(ctx, -hw, F_WAIST + 0.2, hw, F_WAIST + 0.2, 0.5, c.apron);
      if (lod > 0) { ctx.fillStyle = c.apron; ctx.beginPath(); ell(ctx, -0.6, F_WAIST + 0.3, 0.7, 0.45); ell(ctx, 0.6, F_WAIST + 0.3, 0.7, 0.45); ctx.fill(); }
    }
    if (v.def.beekeeper && !back && lod > 0) {  // the suit's zip and a pocket
      limb(ctx, 0, F_SHOULDER + 1.0, 0, F_HIP + 0.6, 0.25, 'rgba(120,115,100,0.55)');
      ctx.fillStyle = 'rgba(200,195,180,0.6)'; ctx.fillRect(0.6, F_SHOULDER + 2.0, 1.4, 1.2);
    }
    if (v.def.stick && !back && lod > 0) {     // Mr. Finch's waistcoat over a cream shirt
      ctx.fillStyle = '#efe6d0';
      ctx.beginPath(); ctx.moveTo(-0.9, F_SHOULDER + 0.1); ctx.lineTo(0.9, F_SHOULDER + 0.1); ctx.lineTo(0, F_SHOULDER + 3.0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8c15a'; ctx.beginPath(); circ(ctx, 0, F_SHOULDER + 3.6, 0.25); circ(ctx, 0, F_SHOULDER + 4.9, 0.25); ctx.fill();
    }
  }

  function longHairBack(ctx, v, back) {
    const r = v.headR, hc = v.headC;
    ctx.fillStyle = v.col.hair;
    ctx.beginPath();
    ctx.moveTo(-r - 0.3, hc);
    ctx.lineTo(-r - 0.1, hc + r + (back ? 3.4 : 2.6));
    ctx.quadraticCurveTo(0, hc + r + (back ? 4.2 : 3.2), r + 0.1, hc + r + (back ? 3.4 : 2.6));
    ctx.lineTo(r + 0.3, hc);
    ctx.closePath(); ctx.fill();
  }

  function drawHeadFB(ctx, v, back, lod, coat) {
    const c = v.col, r = v.headR, hc = v.headC, d = v.def;
    if (!back && d.hairStyle === 'long' && !coat) longHairBack(ctx, v, false);   // hangs behind the head
    ctx.fillStyle = c.skinDark;
    ctx.fillRect(-0.6, F_NECK - 0.5, 1.2, 1.6);
    ctx.fillStyle = c.skin;
    ctx.beginPath(); circ(ctx, 0, hc, r); ctx.fill();
    if (back) {
      ctx.fillStyle = c.hair;
      ctx.beginPath(); ctx.arc(0, hc - 0.1, r + 0.15, PI * 0.92, PI * 2.08); ctx.quadraticCurveTo(0, hc + r * 1.15, -(r + 0.1), hc + r * 0.25); ctx.fill();
      if (d.hairStyle === 'bun' && !d.hat) { ctx.beginPath(); circ(ctx, 0, hc - r * 0.2, r * 0.45); ctx.fillStyle = c.hairDark; ctx.fill(); }
      if (d.hairStyle === 'long' && !coat) longHairBack(ctx, v, true);
    } else {
      // face first, so hair, hats and the bee veil sit over it
      if (lod > 0) {
        ctx.fillStyle = '#2b2118';
        ctx.beginPath(); circ(ctx, -r * 0.34, hc + 0.35, 0.33); circ(ctx, r * 0.34, hc + 0.35, 0.33); ctx.fill();
        if (lod > 1) {
          ctx.fillStyle = 'rgba(236,120,104,0.35)';
          ctx.beginPath(); circ(ctx, -r * 0.56, hc + 1.15, 0.55); circ(ctx, r * 0.56, hc + 1.15, 0.55); ctx.fill();
          ctx.strokeStyle = 'rgba(90,50,40,0.55)'; ctx.lineWidth = 0.28;
          ctx.beginPath(); ctx.arc(0, hc + 1.0, 0.6, 0.25 * PI, 0.75 * PI); ctx.stroke();
        }
      }
      if (c.beard) {
        ctx.fillStyle = c.beard;
        ctx.beginPath();
        ctx.moveTo(-r * 0.92, hc + 0.2);
        ctx.quadraticCurveTo(-r * 0.7, hc + r + 1.6, 0, hc + r + 1.5);
        ctx.quadraticCurveTo(r * 0.7, hc + r + 1.6, r * 0.92, hc + 0.2);
        ctx.quadraticCurveTo(r * 0.5, hc + 1.4, 0, hc + 1.2);
        ctx.quadraticCurveTo(-r * 0.5, hc + 1.4, -r * 0.92, hc + 0.2);
        ctx.fill();
      }
      // hair cap with a soft parting
      ctx.fillStyle = c.hair;
      ctx.beginPath();
      ctx.arc(0, hc, r + 0.16, PI, TAU);
      ctx.quadraticCurveTo(r * 0.55, hc - r * 0.15, 0.15, hc - r * 0.5);
      ctx.quadraticCurveTo(-r * 0.45, hc - r * 0.05, -(r + 0.16), hc);
      ctx.fill();
      if (d.hairStyle !== 'bun') { ctx.fillRect(-r - 0.16, hc - 0.2, 0.8, r * 0.55); ctx.fillRect(r - 0.64, hc - 0.2, 0.8, r * 0.55); }
      if (d.hairStyle === 'bun' && !d.hat) { ctx.fillStyle = c.hairDark; ctx.beginPath(); circ(ctx, 0, hc - r - 0.4, r * 0.42); ctx.fill(); }
    }
    if (coat) hoodFB(ctx, v, back);
    else drawHatFB(ctx, v, back, lod);
  }
  function hoodFB(ctx, v, back) {
    const r = v.headR, hc = v.headC;
    ctx.fillStyle = v.col.raincoat;
    ctx.beginPath();
    if (back) { circ(ctx, 0, hc - 0.1, r + 0.55); }
    else {
      ctx.arc(0, hc, r + 0.6, PI * 0.82, PI * 2.18);
      ctx.lineTo(r * 0.75, hc + 0.2);
      ctx.arc(0, hc + 0.3, r * 0.78, -0.05, PI + 0.05, true);
      ctx.closePath();
    }
    ctx.fill();
    if (!back) {   // the hood's rim framing the face
      ctx.strokeStyle = v.col.raincoatDark; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.arc(0, hc + 0.3, r * 0.82, PI + 0.1, TAU - 0.1); ctx.stroke();
    }
  }
  function drawHatFB(ctx, v, back, lod) {
    const c = v.col, r = v.headR, hc = v.headC;
    switch (v.def.hat) {
      case 'scarf':
        ctx.fillStyle = c.hat;
        ctx.beginPath(); ctx.arc(0, hc - 0.05, r + 0.38, PI * 0.96, PI * 2.04); ctx.quadraticCurveTo(0, hc - r * 0.18, -(r + 0.36), hc + 0.25); ctx.fill();
        if (back) { ctx.beginPath(); ctx.moveTo(-1.0, hc + 0.6); ctx.lineTo(0, hc + r * 0.75); ctx.lineTo(1.0, hc + 0.6); ctx.fill(); }   // the knot's tails
        if (lod > 1) { ctx.fillStyle = 'rgba(255,248,226,0.85)'; ctx.beginPath(); circ(ctx, -1.2, hc - 1.5, 0.32); circ(ctx, 0.6, hc - 2.2, 0.32); circ(ctx, 1.7, hc - 1.0, 0.32); circ(ctx, -0.3, hc - 0.8, 0.28); ctx.fill(); }
        break;
      case 'straw':
        ctx.fillStyle = c.hatDark; ctx.beginPath(); ell(ctx, 0, hc - r * 0.6, r + 2.7, 1.15); ctx.fill();
        ctx.fillStyle = c.hat; ctx.beginPath(); ell(ctx, 0, hc - r * 0.66, r + 2.4, 0.9); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-r * 0.78, hc - r * 0.62); ctx.quadraticCurveTo(-r * 0.75, hc - r - 1.6, 0, hc - r - 1.6); ctx.quadraticCurveTo(r * 0.75, hc - r - 1.6, r * 0.78, hc - r * 0.62); ctx.fill();
        ctx.fillStyle = c.hatBand; ctx.fillRect(-r * 0.78, hc - r * 0.62 - 1.0, r * 1.56, 0.75);
        if (lod > 1) { ctx.fillStyle = '#f4a72b'; ctx.beginPath(); circ(ctx, r * 0.5, hc - r * 0.62 - 0.7, 0.55); ctx.fill(); }
        break;
      case 'cap':
        ctx.fillStyle = c.hat; ctx.beginPath(); ctx.arc(0, hc - 0.25, r + 0.28, PI, TAU); ctx.closePath(); ctx.fill();
        if (!back) { ctx.fillStyle = c.hatDark; ctx.beginPath(); ell(ctx, 0, hc - 0.2, r * 0.95, 0.7); ctx.fill(); }
        ctx.fillStyle = c.hatDark; ctx.beginPath(); circ(ctx, 0, hc - r - 0.1, 0.4); ctx.fill();
        break;
      case 'flatcap':
        ctx.fillStyle = c.hat; ctx.beginPath(); ell(ctx, 0, hc - r * 0.5, r + 0.5, r * 0.6); ctx.fill();
        if (!back) { ctx.fillStyle = c.hatDark; ctx.beginPath(); ell(ctx, 0, hc - r * 0.2, r * 0.82, 0.55); ctx.fill(); }
        break;
      case 'veil': {
        // wide brim, a crown, and the mesh veil hanging to the shoulders
        ctx.fillStyle = c.hatDark; ctx.beginPath(); ell(ctx, 0, hc - r * 0.5, r + 3.3, 1.45); ctx.fill();
        ctx.fillStyle = c.hat; ctx.beginPath(); ell(ctx, 0, hc - r * 0.56, r + 3.0, 1.15); ctx.fill();
        ctx.beginPath(); ctx.arc(0, hc - r * 0.56, r * 0.86, PI, TAU); ctx.closePath(); ctx.fill();
        veilMesh(ctx, -(r + 2.7), r + 2.7, hc - r * 0.4, -(v.sw + 0.5), v.sw + 0.5, F_SHOULDER + 1.6, lod);
        break;
      }
    }
  }

  /** The beekeeper's veil: fine dark mesh from the brim, gathered by a pale band at the shoulders. */
  function veilMesh(ctx, x0, x1, top, b0, b1, bottom, lod) {
    ctx.fillStyle = 'rgba(40,46,40,0.22)';
    ctx.beginPath();
    ctx.moveTo(x0, top);
    ctx.quadraticCurveTo(x0 + 0.4, (top + bottom) * 0.5, b0, bottom);
    ctx.quadraticCurveTo((b0 + b1) * 0.5, bottom + 0.8, b1, bottom);
    ctx.quadraticCurveTo(x1 - 0.4, (top + bottom) * 0.5, x1, top);
    ctx.closePath(); ctx.fill();
    if (lod > 0) {
      ctx.strokeStyle = 'rgba(30,34,30,0.22)'; ctx.lineWidth = 0.16; ctx.beginPath();
      for (let k = 1; k < 8; k++) { const u = k / 8; stroke(ctx, lerp(x0, x1, u), top + 0.3, lerp(b0, b1, u), bottom); }
      ctx.stroke();
    }
    ctx.strokeStyle = '#efe9d4'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(b0, bottom); ctx.quadraticCurveTo((b0 + b1) * 0.5, bottom + 0.8, b1, bottom); ctx.stroke();
  }

  // ---------------------------------------------------------------- side view (facing right)
  function drawSide(ctx, v, lod) {
    const c = v.col, walk = v.walkAmt, ph = v.phase;
    const kneel = v.pose === P_KNEEL || v.pose === P_TINKER;
    const bob = kneel ? 0 : -Math.abs(Math.sin(ph)) * 0.5 * walk + v.breath;
    const coat = inRaincoat(v);
    armPoseSide(v, walk, ph);
    if (kneel) legsKneel(ctx, v);
    else legsSide(ctx, v, walk, ph);
    if (v.def.stick && !kneel && v.state !== V_ACT) {
      const sw = walk * Math.sin(ph);
      limb(ctx, hand.rx, hand.ry + bob, 2.6 - sw * 1.4, -0.2, 0.55, '#6e4527');
    }
    ctx.save();
    if (kneel) { ctx.translate(0, -3.5); ctx.rotate(0.32); ctx.translate(0, -F_HIP); }
    else ctx.translate(0, bob);
    if (v.pose === P_LOOK) { ctx.translate(0, F_HIP); ctx.rotate(0.1); ctx.translate(0, -F_HIP); }   // lean in to look
    const sleeve = coat ? c.raincoatDark : c.sleeve;
    // far arm (behind the body), darker
    limb(ctx, 0.1, F_SHOULDER + 1.0, hand.lx, hand.ly, 1.3, shade(coat ? c.raincoat : c.top, -0.3));
    if (lod > 0) { ctx.fillStyle = v.def.gloves ? shade(c.gloves, -0.2) : c.skinDark; ctx.beginPath(); circ(ctx, hand.lx, hand.ly + 0.2, 0.58); ctx.fill(); }
    if (v.def.hairStyle === 'long' && !coat) {
      ctx.fillStyle = c.hair;
      ctx.beginPath(); ctx.moveTo(-v.headR + 0.2, v.headC - 0.4); ctx.lineTo(-v.headR - 0.2, F_SHOULDER + 2.6); ctx.quadraticCurveTo(-0.6, F_SHOULDER + 3.2, 0.4, v.headC + 1.5); ctx.closePath(); ctx.fill();
    }
    drawDressSide(ctx, v, coat);
    drawTorsoSide(ctx, v, lod, coat);
    if (v.umbrella > 0.02) umbrellaStick(ctx, v, true);   // the shaft passes behind the head
    drawHeadSide(ctx, v, lod, coat);
    handProps(ctx, v, lod, true);
    limb(ctx, 0.2, F_SHOULDER + 1.0, hand.rx, hand.ry, 1.35, sleeve);
    if (lod > 0) { ctx.fillStyle = v.def.gloves ? c.gloves : c.skin; ctx.beginPath(); circ(ctx, hand.rx, hand.ry + 0.2, 0.62); ctx.fill(); }
    if (v.basketOn) drawBasket(ctx, hand.rx, hand.ry + 0.4, lod);
    if (v.umbrella > 0.02) drawUmbrella(ctx, v, true, lod);
    ctx.restore();
  }

  function legsSide(ctx, v, walk, ph) {
    const c = v.col, L0 = -F_HIP - 0.1;
    const a = walk * Math.sin(ph) * 0.5, stance = 0.6 * (1 - walk);   // feet a little apart when standing
    const nearX = 0.15 + Math.sin(a) * L0 + stance, farX = 0.15 - Math.sin(a) * L0 - stance;
    const nearLift = walk * Math.max(0, -Math.cos(ph)) * 0.9, farLift = walk * Math.max(0, Math.cos(ph)) * 0.9;
    const top = F_HIP + 0.6;
    limb(ctx, 0.15, top, farX, -farLift - 0.6, F_LEG_W, c.legsDark);
    ctx.fillStyle = shade(c.shoes, -0.2); ctx.beginPath(); ell(ctx, farX + 0.5, -farLift - 0.45, 1.25, 0.6); ctx.fill();
    limb(ctx, 0.15, top, nearX, -nearLift - 0.6, F_LEG_W, c.legs);
    if (c.shorts) { ctx.fillStyle = c.shorts; ctx.fillRect(-1.3, F_HIP - 0.2, 2.9, 2.6); }
    ctx.fillStyle = c.shoes; ctx.beginPath(); ell(ctx, nearX + 0.5, -nearLift - 0.45, 1.25, 0.6); ctx.fill();
  }
  function legsKneel(ctx, v) {
    const c = v.col, hipY = -3.5;
    // far leg: knee down on the ground, shin trailing back
    limb(ctx, 0, hipY, 0.9, -0.6, F_LEG_W, c.legsDark);
    limb(ctx, 0.9, -0.6, -2.3, -0.5, F_LEG_W * 0.95, c.legsDark);
    ctx.fillStyle = shade(c.shoes, -0.2); ctx.beginPath(); ell(ctx, -2.7, -0.55, 0.9, 0.55); ctx.fill();
    // near leg: knee up, foot flat in front
    limb(ctx, 0, hipY, 2.7, -3.0, F_LEG_W, c.legs);
    limb(ctx, 2.7, -3.0, 2.8, -0.5, F_LEG_W, c.legs);
    if (c.shorts) { ctx.fillStyle = c.shorts; ctx.beginPath(); ell(ctx, 0.9, hipY + 0.1, 1.9, 1.2); ctx.fill(); }
    ctx.fillStyle = c.shoes; ctx.beginPath(); ell(ctx, 3.3, -0.45, 1.25, 0.6); ctx.fill();
  }

  function drawDressSide(ctx, v, coat) {
    const fill = coat ? v.grads.coatSide : v.grads.dressSide;
    if (!fill) return;
    const sw = v.walkAmt * Math.sin(v.phase) * 0.5;
    const hem = F_KNEE + 0.5, b = v.def.build;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-1.5 * b, F_WAIST);
    ctx.lineTo(-2.2 * b + sw, hem);
    ctx.quadraticCurveTo(0.3, hem + 0.8, 2.6 * b + sw, hem);
    ctx.lineTo(1.8 * b, F_WAIST);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = v.col.edge; ctx.lineWidth = 0.4; ctx.stroke();
    if (v.col.apron && !coat) {
      ctx.fillStyle = v.col.apron;
      ctx.beginPath(); ctx.moveTo(1.4 * b, F_WAIST); ctx.lineTo(2.55 * b + sw, hem); ctx.lineTo(1.6 * b + sw, hem + 0.2); ctx.lineTo(0.9 * b, F_WAIST); ctx.closePath(); ctx.fill();
    }
  }
  function drawTorsoSide(ctx, v, lod, coat) {
    const c = v.col, b = v.def.build;
    const bottom = coat ? F_WAIST + 0.6 : c.dress ? F_WAIST + 0.5 : F_HIP + 0.7;
    ctx.beginPath();
    ctx.moveTo(-1.6 * b, bottom);
    ctx.lineTo(-1.7 * b, F_SHOULDER + 1.0);
    ctx.quadraticCurveTo(-1.6 * b, F_SHOULDER - 0.15, -0.5, F_SHOULDER - 0.15);
    ctx.lineTo(0.9, F_SHOULDER - 0.15);
    ctx.quadraticCurveTo(2.0 * b, F_SHOULDER, 2.0 * b, F_SHOULDER + 1.6);
    ctx.quadraticCurveTo(2.1 * b, F_WAIST, 1.75 * b, bottom);
    ctx.closePath();
    ctx.fillStyle = coat ? v.grads.coatSide : v.grads.topSide; ctx.fill();
    ctx.strokeStyle = c.edge; ctx.lineWidth = 0.4; ctx.stroke();
    if (coat) return;
    if (c.bib) {
      ctx.fillStyle = c.bib;
      ctx.fillRect(-1.6 * b, F_WAIST, 3.35 * b, F_HIP + 0.8 - F_WAIST);
      ctx.fillRect(0.6, F_SHOULDER + 2.2, 1.35 * b, F_WAIST - F_SHOULDER - 2.2);
      limb(ctx, 0.9, F_SHOULDER + 2.4, -0.6, F_SHOULDER + 0.1, 0.5, c.bib);
    }
    if (c.apron) { ctx.fillStyle = c.apron; ctx.fillRect(1.2 * b, F_SHOULDER + 1.8, 0.8 * b, F_WAIST - F_SHOULDER - 1.3); }
  }

  function drawHeadSide(ctx, v, lod, coat) {
    const c = v.col, r = v.headR, hc = v.headC, d = v.def, hx = 0.35;
    ctx.fillStyle = c.skinDark; ctx.fillRect(-0.4, F_NECK - 0.5, 1.2, 1.6);
    ctx.fillStyle = c.skin;
    ctx.beginPath(); circ(ctx, hx, hc, r); circ(ctx, hx + r - 0.05, hc + 0.55, 0.6); ctx.fill();
    if (lod > 0) {
      ctx.fillStyle = '#2b2118'; ctx.beginPath(); circ(ctx, hx + r * 0.5, hc + 0.25, 0.33); ctx.fill();
      if (lod > 1) { ctx.fillStyle = 'rgba(236,120,104,0.35)'; ctx.beginPath(); circ(ctx, hx + r * 0.3, hc + 1.2, 0.6); ctx.fill(); }
    }
    if (c.beard) {
      ctx.fillStyle = c.beard;
      ctx.beginPath(); ctx.moveTo(hx - r * 0.3, hc + 0.4); ctx.quadraticCurveTo(hx - r * 0.1, hc + r + 1.4, hx + r * 0.75, hc + r + 0.8); ctx.quadraticCurveTo(hx + r + 0.4, hc + 1.4, hx + r * 0.6, hc + 1.1); ctx.closePath(); ctx.fill();
    }
    // hair: cap over the top and the back of the head
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.arc(hx, hc, r + 0.16, PI * 0.78, PI * 1.92);
    ctx.quadraticCurveTo(hx + r * 0.2, hc - r * 0.35, hx - r * 0.15, hc + 0.2);
    ctx.quadraticCurveTo(hx - r * 0.45, hc + r * 0.6, hx - r * 0.75, hc + r * 0.7);
    ctx.closePath(); ctx.fill();
    if (lod > 0) { ctx.fillStyle = c.skinDark; ctx.beginPath(); circ(ctx, hx - r * 0.15, hc + 0.45, 0.55); ctx.fill(); }
    if (d.hairStyle === 'bun' && !d.hat) { ctx.fillStyle = c.hairDark; ctx.beginPath(); circ(ctx, hx - r * 0.8, hc - r * 0.55, r * 0.42); ctx.fill(); }
    if (coat) {
      ctx.fillStyle = c.raincoat;
      ctx.beginPath(); ctx.arc(hx - 0.2, hc - 0.1, r + 0.6, PI * 0.55, PI * 1.85); ctx.quadraticCurveTo(hx + r * 0.3, hc, hx - 0.3, hc + r + 0.3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = c.raincoatDark; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(hx + r * 0.62, hc - r * 0.85); ctx.quadraticCurveTo(hx + r * 0.15, hc + 0.2, hx - 0.2, hc + r + 0.2); ctx.stroke();
      return;
    }
    switch (d.hat) {
      case 'scarf':
        ctx.fillStyle = c.hat;
        ctx.beginPath(); ctx.arc(hx - 0.1, hc - 0.05, r + 0.38, PI * 0.8, PI * 1.95); ctx.quadraticCurveTo(hx, hc - 0.3, hx - r * 0.6, hc + r * 0.5); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(hx - r * 0.7, hc + 0.2); ctx.lineTo(hx - r - 1.4, hc + 1.6); ctx.lineTo(hx - r * 0.9, hc + 1.4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c.hatDark; ctx.beginPath(); circ(ctx, hx - r * 0.78, hc + 0.35, 0.55); ctx.fill();   // the knot
        if (lod > 1) { ctx.fillStyle = 'rgba(255,248,226,0.85)'; ctx.beginPath(); circ(ctx, hx - 0.6, hc - 1.7, 0.32); circ(ctx, hx + 1.0, hc - 1.9, 0.3); circ(ctx, hx - 1.8, hc - 0.4, 0.3); ctx.fill(); }
        break;
      case 'straw':
        ctx.fillStyle = c.hatDark; ctx.beginPath(); ell(ctx, hx, hc - r * 0.6, r + 2.7, 0.95); ctx.fill();
        ctx.fillStyle = c.hat; ctx.beginPath(); ell(ctx, hx, hc - r * 0.66, r + 2.4, 0.72); ctx.fill();
        ctx.beginPath(); ctx.moveTo(hx - r * 0.78, hc - r * 0.62); ctx.quadraticCurveTo(hx - r * 0.75, hc - r - 1.6, hx, hc - r - 1.6); ctx.quadraticCurveTo(hx + r * 0.75, hc - r - 1.6, hx + r * 0.78, hc - r * 0.62); ctx.fill();
        ctx.fillStyle = c.hatBand; ctx.fillRect(hx - r * 0.78, hc - r * 0.62 - 1.0, r * 1.56, 0.75);
        break;
      case 'cap':
        ctx.fillStyle = c.hat; ctx.beginPath(); ctx.arc(hx, hc - 0.25, r + 0.28, PI, TAU); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c.hatDark; ctx.beginPath(); ell(ctx, hx + r + 0.6, hc - 0.35, 1.6, 0.5); ctx.fill();
        break;
      case 'flatcap':
        ctx.fillStyle = c.hat; ctx.beginPath(); ell(ctx, hx - 0.2, hc - r * 0.5, r + 0.5, r * 0.55); ctx.fill();
        ctx.fillStyle = c.hatDark; ctx.beginPath(); ell(ctx, hx + r + 0.1, hc - r * 0.3, 1.3, 0.45); ctx.fill();
        break;
      case 'veil':
        ctx.fillStyle = c.hatDark; ctx.beginPath(); ell(ctx, hx, hc - r * 0.5, r + 3.3, 1.2); ctx.fill();
        ctx.fillStyle = c.hat; ctx.beginPath(); ell(ctx, hx, hc - r * 0.56, r + 3.0, 0.95); ctx.fill();
        ctx.beginPath(); ctx.arc(hx, hc - r * 0.56, r * 0.86, PI, TAU); ctx.closePath(); ctx.fill();
        veilMesh(ctx, hx - r - 2.6, hx + r + 2.6, hc - r * 0.4, -2.3, 2.7, F_SHOULDER + 1.6, lod);
        break;
    }
  }

  // ---------------------------------------------------------------- props held in the hands
  function handProps(ctx, v, lod, side) {
    const d = v.def;
    if (d.smoker && (lod > 0 || v.errand === 'hive')) drawSmoker(ctx, hand.rx, hand.ry + 0.3, v.puffK);
    if (d.tool === 'can' && v.pose === P_KNEEL) drawCan(ctx, hand.rx, hand.ry, v.pourT > 0);
    if (v.pose === P_FISH && !side) drawRod(ctx, v, lod);
    v.basketOn = d.basket && v.umbrella < 0.3 && lod > 0 && v.pose !== P_REACH;
    if (v.basketOn && !side) drawBasket(ctx, hand.lx, hand.ly + 0.4, lod);
  }
  function drawSmoker(ctx, x, y, puff) {
    ctx.fillStyle = '#8a5a36'; ctx.fillRect(x - 2.1, y - 2.2, 1.1, 2.4);               // bellows
    ctx.fillStyle = '#a9b0b4'; ctx.fillRect(x - 0.9, y - 2.8, 1.8, 3.0);               // tin body
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x + 0.3, y - 2.8, 0.6, 3.0);
    ctx.fillStyle = '#8d9498';
    ctx.beginPath(); ctx.moveTo(x - 1.0, y - 2.8); ctx.lineTo(x + 0.2, y - 4.1 - puff * 0.2); ctx.lineTo(x + 1.0, y - 2.8); ctx.closePath(); ctx.fill();
  }
  function drawCan(ctx, x, y, pouring) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(pouring ? 0.45 : 0.15);
    ctx.fillStyle = '#7f9a8a'; ctx.fillRect(-1.5, -0.8, 3, 2.4);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-1.5, -0.8, 0.7, 2.4);
    ctx.strokeStyle = '#6a8576'; ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.moveTo(1.4, 0.9); ctx.lineTo(3.8, -0.7); ctx.stroke();
    ctx.lineWidth = 0.4; ctx.beginPath(); ctx.arc(-0.2, -0.8, 1.1, PI, TAU); ctx.stroke();
    ctx.fillStyle = '#6a8576'; ctx.beginPath(); ell(ctx, 3.9, -0.8, 0.45, 0.65, 0.6); ctx.fill();
    ctx.restore();
  }
  function drawBasket(ctx, x, y, lod) {
    ctx.fillStyle = '#b07d4a';
    ctx.beginPath(); ctx.moveTo(x - 1.9, y); ctx.lineTo(x + 1.9, y); ctx.lineTo(x + 1.4, y + 2.3); ctx.lineTo(x - 1.4, y + 2.3); ctx.closePath(); ctx.fill();
    if (lod > 1) { ctx.strokeStyle = 'rgba(110,70,35,0.6)'; ctx.lineWidth = 0.22; ctx.beginPath(); stroke(ctx, x - 1.7, y + 0.8, x + 1.7, y + 0.8); stroke(ctx, x - 1.5, y + 1.6, x + 1.5, y + 1.6); ctx.stroke(); }
    ctx.fillStyle = '#d8402f'; ctx.beginPath(); circ(ctx, x - 0.7, y - 0.2, 0.6); ctx.fill();
    ctx.fillStyle = '#7fae55'; ctx.beginPath(); circ(ctx, x + 0.6, y - 0.15, 0.55); ctx.fill();
    ctx.strokeStyle = '#8a5d36'; ctx.lineWidth = 0.35; ctx.beginPath(); ctx.arc(x, y, 1.7, PI, TAU); ctx.stroke();
  }
  function drawRod(ctx, v, lod) {
    const hx = hand.rx, hy = hand.ry;
    const tipX = 8.8, tipY = F_HIP - 9.4 + v.bite * 1.6;
    // the frame is shifted so the hip sits on the deck: the bobber is 9 units below the hip
    const bx = 10.5, by = F_HIP + 9 + Math.sin(v.t * 2.2) * 0.25 + v.bite * 0.9;
    limb(ctx, hx - 0.6, hy + 1.2, tipX, tipY, 0.5, '#7a5434');
    ctx.strokeStyle = 'rgba(240,240,230,0.7)'; ctx.lineWidth = 0.16;
    ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.quadraticCurveTo(tipX + 1.6, (tipY + by) * 0.5, bx, by); ctx.stroke();
    ctx.fillStyle = '#e04a36'; ctx.beginPath(); ctx.arc(bx, by, 0.65, PI, TAU); ctx.fill();
    ctx.fillStyle = '#f6f1e6'; ctx.beginPath(); ctx.arc(bx, by, 0.65, 0, PI); ctx.fill();
  }
  /** Where the canopy sits: beside the head in front view (the shaft must not cross the face). */
  function umbrellaX(v, side) { return side ? 1.1 : v.sw - 0.1; }
  function umbrellaStick(ctx, v, side) {
    const ux = umbrellaX(v, side), uy = v.headC - v.headR - 4.0;
    const hx = holdsUmbrella(v) ? hand.rx : ux, hy = holdsUmbrella(v) ? hand.ry : F_SHOULDER + 1.6;
    limb(ctx, hx, hy, ux, uy - 0.5, 0.42, '#3a2c22');
  }
  function drawUmbrella(ctx, v, side, lod) {
    const c = v.col, k = v.umbrella;
    const ux = umbrellaX(v, side), uy = v.headC - v.headR - 4.0;
    const rx = 7.2 * k, h = 3.8 * (0.4 + 0.6 * k);
    ctx.save();
    ctx.translate(ux, uy);
    if (side) ctx.rotate(0.12);
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.bezierCurveTo(-rx * 0.95, -h * 1.2, rx * 0.95, -h * 1.2, rx, 0);
    for (let i = 3; i >= 0; i--) { const x0 = -rx + (i * rx) / 2; ctx.quadraticCurveTo(x0 + rx / 4, 1.0 * k, x0, 0); }
    ctx.closePath();
    ctx.fillStyle = c.umbrella; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.moveTo(-rx * 0.92, -0.2); ctx.bezierCurveTo(-rx * 0.85, -h * 0.95, -rx * 0.2, -h * 1.0, -rx * 0.05, -h * 0.9); ctx.lineTo(-rx * 0.4, -0.1); ctx.closePath(); ctx.fill();
    if (lod > 0) {
      ctx.strokeStyle = c.umbrellaDark; ctx.lineWidth = 0.3; ctx.beginPath();
      for (let i = 1; i < 4; i++) { const x0 = -rx + (i * rx) / 2; ctx.moveTo(0, -h * 0.88); ctx.quadraticCurveTo(x0 * 0.7, -h * 0.5, x0, 0); }
      ctx.stroke();
    }
    ctx.fillStyle = '#3a2c22'; ctx.beginPath(); circ(ctx, 0, -h * 0.92, 0.45); ctx.fill();
    ctx.restore();
  }

  // =====================================================================
  // Marmalade the cat
  // =====================================================================
  const C_SLEEP = 0, C_SIT = 1, C_WALK = 2;
  const cat = {
    kind: 'cat', name: 'Marmalade', description: 'The bakery cat. Sleeps wherever the sun is warmest; patrols the village by night.',
    activity: 'Napping', x: 0, y: 0, z: 0, facing: RIGHT, dx: 1, dy: 0, hx: 1, hy: 0,
    route: new Int32Array(MAX_ROUTE), rl: 0, ri: 0, node: -1, laneSide: -1,
    state: 'nap', pose: C_SLEEP, until: 0, spot: null, phase: 0, t: 0, hopK: 0, hopFromY: 0, visible: false,
    eyes: 0, groom: 0,
    draw(ctx, view) { drawCat(ctx, this, view); },
  };
  const CAT_SPEED = 13;

  function catNapSpot(sheltered) {
    const list = catSpots.filter((p) => (!sheltered || p.sheltered) && (!p.busy || p.busy === cat) && p !== cat.spot);
    return list.length ? list[(rng() * list.length) | 0] : catSpots[0] || null;
  }
  function catGoTo(nodeIdx, spot, state, activity) {
    if (cat.spot && cat.spot.busy === cat) cat.spot.busy = null;
    if (!routeTo(cat, nodeIdx)) return false;
    cat.spot = spot; if (spot) spot.busy = cat;
    cat.state = state; cat.pose = C_WALK; cat.activity = activity;
    return true;
  }
  function catDecide(hour) {
    const e = env();
    const night = e.isNight || hour < 6 || hour > 21;
    const wet = (e.rain || 0) > 0.2;
    if (night && !wet) {
      // prowl to a random spot within the village
      const sq = L.village && L.village.square;
      for (let i = 0; i < 6; i++) {
        const n = nearestNode((sq ? sq.x : cat.x) + rng.range(-220, 220), (sq ? sq.y : cat.y) + rng.range(-160, 200), 40);
        if (n >= 0 && catGoTo(n, null, 'prowl', 'On her night patrol')) return;
      }
    }
    const spot = catNapSpot(wet);
    if (spot && catGoTo(spot.node, spot, 'tonap', 'Padding off to ' + spot.label)) return;
    cat.state = 'sit'; cat.pose = C_SIT; cat.until = sim.time + 0.5 * HOUR;
  }
  function updateCat(dt, dtA, hour) {
    if (!cat.visible) return;
    cat.t += dtA;
    cat.groom = Math.max(0, cat.groom - dtA);
    const e = env();
    switch (cat.state) {
      case 'tonap': case 'prowl': {
        const moved = moveAlong(cat, dt, CAT_SPEED * (cat.state === 'prowl' ? 0.8 : 1));
        if (moved > 0) { updateFacing(cat, dt); if (cat.facing === UP || cat.facing === DOWN) cat.facing = cat.hx >= 0 ? RIGHT : LEFT; cat.phase += Math.min(moved / 3.2 * PI, 4 * PI * dtA); }
        if (cat.ri >= cat.rl) {
          if (cat.state === 'prowl') { cat.state = 'sit'; cat.pose = C_SIT; cat.until = sim.time + rng.range(0.3, 0.9) * HOUR; cat.activity = 'Watching the night'; }
          else {
            cat.state = cat.spot && cat.spot.seat ? 'hop' : 'nap';
            cat.hopK = 0; cat.hopFromY = cat.y;
            if (cat.state === 'nap') startNap();
          }
        }
        break;
      }
      case 'hop': {
        // a little spring up onto the bench or the well rim
        const s = cat.spot.seat;
        cat.hopK = Math.min(1, cat.hopK + dtA / 0.45);
        const k = cat.hopK;
        cat.x = lerp(nav.x[cat.spot.node], s.x, k); cat.y = lerp(cat.hopFromY, s.y, k);
        cat.z = s.z * k + Math.sin(k * PI) * 6;
        cat.pose = C_WALK;
        if (k >= 1) { cat.z = s.z; startNap(); }
        break;
      }
      case 'nap': case 'sit': {
        if (cat.state === 'sit' && rnd() < dtA * 0.15) cat.groom = 1.6;
        const wet = (e.rain || 0) > 0.2;
        const leave = sim.time >= cat.until || (wet && cat.spot && !cat.spot.sheltered);
        if (leave) {
          if (cat.z > 0 && cat.spot) { cat.x = nav.x[cat.spot.node]; cat.y = nav.y[cat.spot.node]; cat.z = 0; }
          cat.node = cat.spot ? cat.spot.node : nearestNode(cat.x, cat.y, 120);
          catDecide(hour);
        }
        break;
      }
    }
    cat.eyes = M.approach(cat.eyes, cat.pose === C_SIT && (e.darkness || 0) > 0.35 ? 1 : 0, 3, dtA);
  }
  function startNap() {
    const e = env();
    const night = e.isNight;
    cat.state = night ? 'sit' : 'nap';
    cat.pose = night ? C_SIT : C_SLEEP;
    cat.until = sim.time + (night ? rng.range(0.4, 1.2) : rng.range(1.2, 3.5)) * HOUR;
    cat.activity = night ? 'Keeping watch from ' + (cat.spot ? cat.spot.label : 'the shadows') : 'Napping on ' + (cat.spot ? cat.spot.label : 'the cobbles');
    cat.facing = rnd() < 0.5 ? LEFT : RIGHT;
  }
  function settleCat() {
    if (!catSpots.length || !nav.n) { cat.visible = false; return; }
    cat.visible = true;
    const spot = catNapSpot(false);
    placeAtNode(cat, spot.node);
    if (cat.spot && cat.spot.busy === cat) cat.spot.busy = null;
    cat.spot = spot; spot.busy = cat;
    if (spot.seat) { cat.x = spot.seat.x; cat.y = spot.seat.y; cat.z = spot.seat.z; } else cat.z = 0;
    startNap();
  }

  const CAT_FUR = '#e39a4c', CAT_STRIPE = '#b8692c', CAT_WHITE = '#f6efe2', CAT_DARK = '#a65a24';
  function drawCat(ctx, c, view) {
    const lod = view.lod;
    ctx.save();
    ctx.translate(c.x, c.y - c.z);
    if (c.facing === LEFT) ctx.scale(-1, 1);
    ctx.lineCap = 'round';
    if (c.pose === C_SLEEP) {
      const br = 1 + Math.sin(c.t * 1.7) * 0.04;
      ctx.fillStyle = 'rgba(40,30,20,0.18)'; ctx.beginPath(); ell(ctx, 0.3, -0.2, 4.8, 1.2); ctx.fill();
      // tail wraps round the front
      ctx.strokeStyle = CAT_FUR; ctx.lineWidth = 1.35;
      ctx.beginPath(); ctx.arc(0.2, -1.9, 4.0, 0.15 * PI, 0.9 * PI); ctx.stroke();
      ctx.save(); ctx.translate(0, -2.1); ctx.scale(1, br);
      ctx.fillStyle = CAT_FUR; ctx.beginPath(); ell(ctx, 0, 0, 4.4, 2.6); ctx.fill();
      ctx.fillStyle = 'rgba(150,80,30,0.25)'; ctx.beginPath(); ell(ctx, 0.8, 0.8, 3.4, 1.6); ctx.fill();
      if (lod > 1) {
        ctx.strokeStyle = CAT_STRIPE; ctx.lineWidth = 0.45; ctx.beginPath();
        for (let i = -1; i <= 2; i++) { ctx.moveTo(i * 1.3 - 0.6, -2.3); ctx.quadraticCurveTo(i * 1.3 + 0.2, -1.2, i * 1.3 - 0.2, -0.2); }
        ctx.stroke();
      }
      ctx.restore();
      // head tucked in at the front
      ctx.fillStyle = CAT_FUR; ctx.beginPath(); circ(ctx, -3.1, -2.6, 1.75); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4.4, -3.4); ctx.lineTo(-4.3, -5.0); ctx.lineTo(-3.4, -4.0); ctx.closePath();
      ctx.moveTo(-2.9, -4.1); ctx.lineTo(-2.2, -5.4); ctx.lineTo(-1.8, -3.9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = CAT_WHITE; ctx.beginPath(); ell(ctx, -3.5, -1.9, 1.0, 0.65); ctx.fill();
      if (lod > 0) { ctx.strokeStyle = '#5a3418'; ctx.lineWidth = 0.25; ctx.beginPath(); ctx.arc(-3.6, -2.8, 0.45, 0.1, PI - 0.1); ctx.moveTo(-2.1, -2.8); ctx.arc(-2.5, -2.8, 0.45, 0.1, PI - 0.1); ctx.stroke(); }
    } else if (c.pose === C_SIT) {
      const groom = c.groom > 0 ? Math.sin(c.t * 9) * 0.5 : 0;
      ctx.fillStyle = 'rgba(40,30,20,0.18)'; ctx.beginPath(); ell(ctx, 0, -0.2, 3.2, 1.0); ctx.fill();
      ctx.strokeStyle = CAT_FUR; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(1.8, -0.7); ctx.quadraticCurveTo(4.6, -0.4, 4.4, -2.4 + Math.sin(c.t * 1.3) * 0.5); ctx.stroke();
      ctx.fillStyle = CAT_FUR;
      ctx.beginPath(); ctx.moveTo(-2.6, -0.3); ctx.quadraticCurveTo(-2.9, -4.6, -1.0, -6.0); ctx.lineTo(1.0, -6.0); ctx.quadraticCurveTo(2.9, -4.6, 2.6, -0.3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(150,80,30,0.25)'; ctx.beginPath(); ctx.moveTo(1.0, -5.6); ctx.quadraticCurveTo(2.9, -4.6, 2.6, -0.3); ctx.lineTo(1.4, -0.3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = CAT_WHITE; ctx.beginPath(); ell(ctx, 0, -3.6, 1.0, 1.9); ell(ctx, -0.9, -0.4, 0.75, 0.5); ell(ctx, 0.9, -0.4, 0.75, 0.5); ctx.fill();
      const hy = -7.4 + groom * 0.4;
      ctx.fillStyle = CAT_FUR; ctx.beginPath(); circ(ctx, 0, hy, 2.0);
      ctx.moveTo(-1.9, hy - 0.6); ctx.lineTo(-1.6, hy - 2.9); ctx.lineTo(-0.5, hy - 1.7); ctx.closePath();
      ctx.moveTo(1.9, hy - 0.6); ctx.lineTo(1.6, hy - 2.9); ctx.lineTo(0.5, hy - 1.7); ctx.closePath(); ctx.fill();
      if (lod > 0) {
        ctx.fillStyle = '#f0a0a0'; ctx.beginPath(); ctx.moveTo(-1.5, hy - 1.0); ctx.lineTo(-1.35, hy - 2.3); ctx.lineTo(-0.8, hy - 1.5); ctx.closePath(); ctx.moveTo(1.5, hy - 1.0); ctx.lineTo(1.35, hy - 2.3); ctx.lineTo(0.8, hy - 1.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = CAT_WHITE; ctx.beginPath(); ell(ctx, 0, hy + 0.9, 1.1, 0.75); ctx.fill();
        if (c.eyes > 0.05) {
          ctx.fillStyle = 'rgba(226,246,140,' + (0.4 + 0.6 * c.eyes).toFixed(2) + ')';
          ctx.beginPath(); ell(ctx, -0.75, hy - 0.2, 0.5, 0.42); ell(ctx, 0.75, hy - 0.2, 0.5, 0.42); ctx.fill();
          ctx.fillStyle = '#1a1410'; ctx.fillRect(-0.85, hy - 0.55, 0.2, 0.7); ctx.fillRect(0.65, hy - 0.55, 0.2, 0.7);
        } else {
          ctx.fillStyle = '#3a5a2a'; ctx.beginPath(); circ(ctx, -0.75, hy - 0.2, 0.32); circ(ctx, 0.75, hy - 0.2, 0.32); ctx.fill();
        }
        ctx.fillStyle = '#d07a7a'; ctx.beginPath(); circ(ctx, 0, hy + 0.55, 0.25); ctx.fill();
      }
    } else {
      // walking, side view facing right
      const ph = c.phase, a = Math.sin(ph) * 0.45;
      ctx.fillStyle = 'rgba(40,30,20,0.16)'; ctx.beginPath(); ell(ctx, 0, -0.1, 3.8, 0.9); ctx.fill();
      ctx.strokeStyle = CAT_DARK; ctx.lineWidth = 0.75;
      ctx.beginPath();
      stroke(ctx, 2.0, -3.4, 2.0 - Math.sin(a) * 2.6, -0.2); stroke(ctx, -2.1, -3.4, -2.1 + Math.sin(a) * 2.6, -0.2);
      ctx.stroke();
      ctx.strokeStyle = CAT_FUR; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-3.3, -4.4); ctx.quadraticCurveTo(-5.6, -5.0, -5.2, -8.4 + Math.sin(c.t * 2.2) * 0.6); ctx.stroke();
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      stroke(ctx, 2.0, -3.4, 2.0 + Math.sin(a) * 2.6, -0.2); stroke(ctx, -2.1, -3.4, -2.1 - Math.sin(a) * 2.6, -0.2);
      ctx.stroke();
      ctx.fillStyle = CAT_FUR; ctx.beginPath(); ell(ctx, 0, -4.1, 3.7, 1.75); ctx.fill();
      ctx.fillStyle = 'rgba(150,80,30,0.25)'; ctx.beginPath(); ell(ctx, 0, -3.3, 3.2, 0.8); ctx.fill();
      if (lod > 1) { ctx.strokeStyle = CAT_STRIPE; ctx.lineWidth = 0.4; ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(i * 1.4, -5.8); ctx.lineTo(i * 1.4 + 0.4, -4.2); } ctx.stroke(); }
      ctx.fillStyle = CAT_FUR; ctx.beginPath(); circ(ctx, 3.8, -5.6, 1.65);
      ctx.moveTo(3.0, -6.8); ctx.lineTo(3.1, -8.3); ctx.lineTo(4.0, -7.1); ctx.closePath();
      ctx.moveTo(4.2, -7.0); ctx.lineTo(4.9, -8.2); ctx.lineTo(5.1, -6.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = CAT_WHITE; ctx.beginPath(); ell(ctx, 4.9, -5.1, 0.8, 0.6); ctx.fill();
      if (lod > 0) { ctx.fillStyle = '#3a5a2a'; ctx.beginPath(); circ(ctx, 4.5, -5.9, 0.3); ctx.fill(); }
    }
    ctx.restore();
  }

  // =====================================================================
  // Particles (smoker puffs, watering-can drops) and water rings
  // =====================================================================
  const PK_SMOKE = 1, PK_DROP = 2;
  const part = {
    kind: new Uint8Array(PARTICLE_MAX), x: new Float32Array(PARTICLE_MAX), y: new Float32Array(PARTICLE_MAX), z: new Float32Array(PARTICLE_MAX),
    vx: new Float32Array(PARTICLE_MAX), vy: new Float32Array(PARTICLE_MAX), vz: new Float32Array(PARTICLE_MAX),
    age: new Float32Array(PARTICLE_MAX), life: new Float32Array(PARTICLE_MAX), size: new Float32Array(PARTICLE_MAX), live: 0,
  };
  function emitParticle(kind, x, y, z, vx, vy, vz, life, size) {
    let i = 0;
    while (i < PARTICLE_MAX && part.kind[i]) i++;
    if (i === PARTICLE_MAX) return;
    part.kind[i] = kind; part.x[i] = x; part.y[i] = y; part.z[i] = z; part.vx[i] = vx; part.vy[i] = vy; part.vz[i] = vz;
    part.age[i] = 0; part.life[i] = life; part.size[i] = size;
    if (i >= part.live) part.live = i + 1;
  }
  function updateParticles(dtA) {
    const w = env().wind || ENV_FALLBACK.wind;
    let live = 0;
    for (let i = 0; i < part.live; i++) {
      const k = part.kind[i];
      if (!k) continue;
      part.age[i] += dtA;
      if (part.age[i] >= part.life[i]) { part.kind[i] = 0; continue; }
      if (k === PK_SMOKE) {
        const drag = Math.exp(-1.8 * dtA);
        part.vx[i] = part.vx[i] * drag + w.x * 0.35 * dtA * 4;
        part.vy[i] = part.vy[i] * drag + w.y * 0.2 * dtA * 4;
        part.vz[i] += (3.5 - part.vz[i]) * (1 - drag);
      } else {
        part.vz[i] -= 55 * dtA;
        if (part.z[i] <= 0) { part.kind[i] = 0; continue; }
      }
      part.x[i] += part.vx[i] * dtA; part.y[i] += part.vy[i] * dtA; part.z[i] += part.vz[i] * dtA;
      live = i + 1;
    }
    part.live = live;
  }
  let puffSprite = null;
  function makePuff() {
    const c = BH.makeCanvas(48, 48), g = c.getContext('2d');
    const gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, 'rgba(240,238,232,0.95)'); gr.addColorStop(0.5, 'rgba(232,230,224,0.55)'); gr.addColorStop(1, 'rgba(232,230,224,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
    return c;
  }
  function drawParticles(ctx, view) {
    if (!part.live) return;
    const a0 = ctx.globalAlpha;
    ctx.fillStyle = '#cfeaf2';
    for (let i = 0; i < part.live; i++) {
      const k = part.kind[i];
      if (!k || !view.inView(part.x[i], part.y[i] - part.z[i], 20)) continue;
      const u = part.age[i] / part.life[i];
      if (k === PK_SMOKE) {
        const r = part.size[i] * (1 + u * 2.6);
        ctx.globalAlpha = a0 * 0.72 * Math.pow(1 - u, 1.4) * Math.min(1, u * 8);
        ctx.drawImage(puffSprite, part.x[i] - r, part.y[i] - part.z[i] - r, r * 2, r * 2);
      } else {
        ctx.globalAlpha = a0 * 0.85;
        ctx.beginPath(); ell(ctx, part.x[i], part.y[i] - part.z[i], 0.32, 0.5); ctx.fill();
      }
    }
    ctx.globalAlpha = a0;
  }

  const ring = { x: new Float32Array(RING_MAX), y: new Float32Array(RING_MAX), age: new Float32Array(RING_MAX), life: new Float32Array(RING_MAX),
    r0: new Float32Array(RING_MAX), r1: new Float32Array(RING_MAX), a: new Float32Array(RING_MAX), next: 0 };
  function addRing(x, y, r0, r1, life, a) {
    const i = ring.next; ring.next = (i + 1) % RING_MAX;
    ring.x[i] = x; ring.y[i] = y; ring.age[i] = 0; ring.life[i] = life; ring.r0[i] = r0; ring.r1[i] = r1; ring.a[i] = a;
  }
  function updateRings(dtA) { for (let i = 0; i < RING_MAX; i++) if (ring.life[i] > 0) { ring.age[i] += dtA; if (ring.age[i] >= ring.life[i]) ring.life[i] = 0; } }
  function drawRings(ctx, view) {
    ctx.strokeStyle = '#eefafc'; ctx.lineWidth = 0.5;
    const a0 = ctx.globalAlpha;
    for (let i = 0; i < RING_MAX; i++) {
      if (!(ring.life[i] > 0) || !view.inView(ring.x[i], ring.y[i], 20)) continue;
      const u = ring.age[i] / ring.life[i], r = lerp(ring.r0[i], ring.r1[i], M.easeOut(u));
      ctx.globalAlpha = a0 * ring.a[i] * (1 - u);
      ctx.beginPath(); ell(ctx, ring.x[i], ring.y[i], r, r * 0.55); ctx.stroke();
    }
    ctx.globalAlpha = a0;
  }

  // =====================================================================
  // Ducks on the pond
  // =====================================================================
  const D_SWIM = 0, D_DABBLE = 1, D_PREEN = 2, D_SLEEP = 3;
  const DUCK_SQUASH = 0.72;            // ¾ view: the pond plane is foreshortened north–south
  const ducks = [];
  function Duck(type, leader, rank) {
    this.kind = 'duck'; this.type = type;
    this.name = type === 'drake' ? 'Mallard drake' : type === 'hen' ? 'Mallard hen' : 'Duckling';
    this.description = type === 'duckling' ? 'Follows its mother everywhere, in a very straight line.' : type === 'hen' ? 'Leads her ducklings round the pond in a neat little line.' : 'Fond of the jetty, where bread sometimes falls.';
    this.activity = 'Paddling about the pond';
    this.leader = leader; this.rank = rank;
    this.len = type === 'duckling' ? 5.6 : 11.6; this.wid = type === 'duckling' ? 3.8 : 6.6;
    this.maxSpeed = type === 'duckling' ? 11 : 7;
    this.x = 0; this.y = 0; this.z = 0; this.heading = rnd() * TAU; this.speed = 0;
    this.tx = 0; this.ty = 0; this.state = D_SWIM; this.timer = 0; this.ringT = rnd(); this.bob = rnd() * TAU; this.look = 0;
  }
  Duck.prototype.draw = function (ctx, view) { drawDuck(ctx, this, view); };

  function pondInterior(x, y, margin) {
    if (!pond) return false;
    const dx = (x - pond.x) / (pond.rx - margin), dy = (y - pond.y) / (pond.ry - margin * 0.7);
    if (dx * dx + dy * dy > 1) return false;
    if (jetty && Math.abs(x - jetty.x0) < jetty.w / 2 + 6 && y < jetty.y1 + 7) return false;
    if (boat && Math.hypot(x - boat.x, (y - boat.y) * 1.4) < 24) return false;
    return true;
  }
  const pt = { x: 0, y: 0 };
  function randomPondPoint(margin) {
    for (let i = 0; i < 40; i++) {
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.9;
      const x = pond.x + Math.cos(a) * pond.rx * r, y = pond.y + Math.sin(a) * pond.ry * r;
      if (pondInterior(x, y, margin)) { pt.x = x; pt.y = y; return pt; }
    }
    pt.x = pond.x; pt.y = pond.y + pond.ry * 0.3;
    return pt;
  }
  function initDucks() {
    ducks.length = 0;
    if (!pond) return;
    const drake = new Duck('drake', null, 0), hen = new Duck('hen', null, 0);
    ducks.push(drake, hen);
    let prev = hen;
    for (let i = 0; i < 3; i++) { const d = new Duck('duckling', prev, i + 1); ducks.push(d); prev = d; }
    for (const d of ducks) {
      const p = randomPondPoint(20);
      d.x = p.x; d.y = p.y; d.tx = p.x; d.ty = p.y;
      if (d.leader) { d.x = d.leader.x - 6; d.y = d.leader.y; }
    }
    ducks[0].x = ducks[1].x + 14;
  }
  /** Someone sitting or standing at the end of the jetty draws the ducks (bread!). */
  function jettyVisitor() {
    for (const v of villagers) if (v.state === V_ACT && v.poi && (v.poi.fishing || v.poi.jetty)) return v;
    return null;
  }
  function updateDucks(dtA) {
    if (!ducks.length) return;
    const e = env();
    const night = e.isNight || (e.darkness || 0) > 0.65;
    const visitor = jettyVisitor();
    for (const d of ducks) {
      d.bob += dtA * 1.6;
      d.timer -= dtA;
      let targetSpeed = 0;
      if (night) {
        if (d.state !== D_SLEEP) { d.state = D_SLEEP; d.activity = 'Asleep with its head tucked under a wing'; d.tx = pond.x - pond.rx * 0.5 + (d.rank - 1) * 5 + (d.type === 'drake' ? 10 : 0); d.ty = pond.y + pond.ry * 0.3 + (d.rank % 2) * 4; }
        const dist = Math.hypot(d.tx - d.x, d.ty - d.y);
        targetSpeed = dist > 4 ? 3 : 0;
      } else if (d.leader) {
        // ducklings keep a neat line behind mum
        const L0 = d.leader;
        d.tx = L0.x - Math.cos(L0.heading) * (L0.len * 0.5 + d.len * 0.7 + 1.2);
        d.ty = L0.y - Math.sin(L0.heading) * (L0.len * 0.5 + d.len * 0.7 + 1.2) * DUCK_SQUASH;
        const dist = Math.hypot(d.tx - d.x, d.ty - d.y);
        targetSpeed = Math.min(d.maxSpeed, dist * 1.6);
        d.state = D_SWIM;
        d.activity = 'Following mum round the pond';
      } else {
        if (d.state === D_SLEEP) { d.state = D_SWIM; d.timer = 0; }
        if (d.state === D_SWIM) {
          targetSpeed = d.maxSpeed * (visitor ? 0.8 : 0.6);
          const dist = Math.hypot(d.tx - d.x, d.ty - d.y);
          if (dist < 5 || d.timer <= 0) {
            const r = rnd();
            if (visitor && rnd() < 0.7) {
              d.tx = jetty.x0 + rrange(-22, 22); d.ty = jetty.y1 + rrange(10, 26);
              if (!pondInterior(d.tx, d.ty, 8)) { const p = randomPondPoint(18); d.tx = p.x; d.ty = p.y; }
              d.activity = 'Paddling over to the jetty, hoping for bread';
              d.timer = rrange(6, 12);
            } else if (r < 0.2) { d.state = D_DABBLE; d.timer = rrange(1.6, 3.2); d.activity = 'Dabbling for pondweed'; addRing(d.x, d.y, 1, 8, 1.8, 0.6); }
            else if (r < 0.36) { d.state = D_PREEN; d.timer = rrange(2, 4.5); d.activity = 'Preening'; }
            else { const p = randomPondPoint(18); d.tx = p.x; d.ty = p.y; d.timer = rrange(8, 16); d.activity = 'Paddling about the pond'; }
          }
        } else if (d.timer <= 0) { d.state = D_SWIM; d.timer = 0.01; d.tx = d.x; d.ty = d.y; }
        if (d.state === D_DABBLE && rnd() < dtA * 1.2) addRing(d.x + rrange(-2, 2), d.y + rrange(-1, 1), 0.5, 5, 1.2, 0.45);
      }
      // steer
      const dx = d.tx - d.x, dy = (d.ty - d.y) / DUCK_SQUASH;
      if (Math.hypot(dx, dy) > 1.5 && targetSpeed > 0) {
        const want = Math.atan2(dy, dx);
        const turn = M.wrapAngle(want - d.heading);
        d.heading += clamp(turn, -2.0 * dtA, 2.0 * dtA);
      }
      d.speed = M.approach(d.speed, targetSpeed, 1.6, dtA);
      const nx = d.x + Math.cos(d.heading) * d.speed * dtA, ny = d.y + Math.sin(d.heading) * d.speed * dtA * DUCK_SQUASH;
      if (pondInterior(nx, ny, d.leader ? 6 : 10)) { d.x = nx; d.y = ny; }
      else { d.speed *= 0.5; const p = randomPondPoint(20); if (!d.leader) { d.tx = p.x; d.ty = p.y; } d.heading += 0.6 * Math.sign(M.wrapAngle(Math.atan2(pond.y - d.y, pond.x - d.x) - d.heading) || 1) * dtA * 4; }
      if (d.state === D_PREEN) d.look = Math.sin(d.bob * 2.2) * 0.9;
      // a wavelet ring now and then while moving
      d.ringT -= dtA * (0.3 + d.speed * 0.12);
      if (d.ringT <= 0 && d.speed > 1) { d.ringT = 1; addRing(d.x - Math.cos(d.heading) * d.len * 0.45, d.y - Math.sin(d.heading) * d.len * 0.45 * DUCK_SQUASH, 1.5, 6 + d.len * 0.4, 2.2, 0.35); }
    }
  }
  const DUCK_COL = {
    drake: { body: '#c9c3b5', back: '#8f8a80', breast: '#7a4630', head: '#2f6b45', headHi: '#4a9a62', bill: '#e8c440', tail: '#2b2a28' },
    hen: { body: '#9a7a54', back: '#6f5638', breast: '#8a6a48', head: '#7a5c3c', headHi: '#9a7a54', bill: '#d98a3a', tail: '#5a4430' },
    duckling: { body: '#e8c65a', back: '#8a6a3a', breast: '#efd47a', head: '#ecc95c', headHi: '#f6dc80', bill: '#5a4a3a', tail: '#b89a44' },
  };
  function drawDuck(ctx, d, view) {
    const c = DUCK_COL[d.type], lod = view.lod;
    const ch = Math.cos(d.heading), sh = Math.sin(d.heading);
    const bob = Math.sin(d.bob) * 0.25;
    const L0 = d.len, W0 = d.wid;
    ctx.save();
    ctx.translate(d.x, d.y + bob);
    // body in the foreshortened pond plane
    ctx.save();
    ctx.scale(1, DUCK_SQUASH);
    ctx.rotate(d.heading);
    ctx.fillStyle = 'rgba(24,64,80,0.22)'; ctx.beginPath(); ell(ctx, -0.4, 0.4, L0 * 0.62, W0 * 0.66); ctx.fill();
    if (d.state === D_DABBLE) {
      ctx.fillStyle = c.body; ctx.beginPath(); ell(ctx, -L0 * 0.12, 0, L0 * 0.32, W0 * 0.42); ctx.fill();
    } else {
      ctx.fillStyle = c.body; ctx.beginPath(); ell(ctx, 0, 0, L0 * 0.5, W0 * 0.5); ctx.fill();
      ctx.fillStyle = c.back; ctx.beginPath(); ell(ctx, -L0 * 0.08, -W0 * 0.04, L0 * 0.34, W0 * 0.3); ctx.fill();
      ctx.fillStyle = c.breast; ctx.beginPath(); ell(ctx, L0 * 0.28, 0, L0 * 0.2, W0 * 0.38); ctx.fill();
      ctx.fillStyle = c.tail; ctx.beginPath(); ctx.moveTo(-L0 * 0.42, -W0 * 0.2); ctx.lineTo(-L0 * 0.62, 0); ctx.lineTo(-L0 * 0.42, W0 * 0.2); ctx.closePath(); ctx.fill();
      if (lod > 1 && d.type !== 'duckling') { ctx.fillStyle = '#3d5fb5'; ctx.fillRect(-L0 * 0.25, W0 * 0.2, L0 * 0.16, W0 * 0.1); ctx.fillRect(-L0 * 0.25, -W0 * 0.3, L0 * 0.16, W0 * 0.1); }
      ctx.strokeStyle = 'rgba(235,250,252,0.35)'; ctx.lineWidth = 0.4;
      ctx.beginPath(); ctx.ellipse(0, 0, L0 * 0.54, W0 * 0.56, 0, -PI * 0.35, PI * 0.35); ctx.stroke();
    }
    ctx.restore();
    if (d.state === D_DABBLE) {
      // bottoms up: only the tail sticks out of the water
      const tx = -ch * L0 * 0.25, ty = -sh * L0 * 0.25 * DUCK_SQUASH;
      ctx.fillStyle = c.tail;
      ctx.beginPath(); ctx.moveTo(tx - 1.2, ty); ctx.lineTo(tx, ty - L0 * 0.35); ctx.lineTo(tx + 1.2, ty); ctx.closePath(); ctx.fill();
      ctx.restore();
      return;
    }
    const neck = d.type === 'duckling' ? 1.6 : 2.9;
    if (d.state === D_SLEEP) {
      const hx = -ch * L0 * 0.08, hy = -sh * L0 * 0.08 * DUCK_SQUASH - neck * 0.5;
      ctx.fillStyle = c.head; ctx.beginPath(); circ(ctx, hx, hy, W0 * 0.24); ctx.fill();
      ctx.restore();
      return;
    }
    const hx = ch * L0 * 0.42, hy = sh * L0 * 0.42 * DUCK_SQUASH - neck;
    const hr = d.type === 'duckling' ? 1.5 : 2.1;
    if (d.type === 'drake') { ctx.fillStyle = '#f4f0e6'; ctx.beginPath(); ell(ctx, hx - ch * 0.4, hy + 1.3, hr * 0.85, 0.5); ctx.fill(); }
    ctx.fillStyle = c.head; ctx.beginPath(); circ(ctx, hx, hy, hr); ctx.fill();
    if (lod > 0) { ctx.fillStyle = c.headHi; ctx.beginPath(); circ(ctx, hx - hr * 0.3, hy - hr * 0.35, hr * 0.45); ctx.fill(); }
    const look = d.heading + d.look;
    const bx = hx + Math.cos(look) * hr * 1.15, by = hy + Math.sin(look) * hr * 0.75 * DUCK_SQUASH + 0.3;
    ctx.fillStyle = c.bill; ctx.beginPath(); ell(ctx, bx, by, hr * 0.62, hr * 0.32, Math.atan2(Math.sin(look) * DUCK_SQUASH, Math.cos(look))); ctx.fill();
    if (lod > 0) { ctx.fillStyle = '#1a1410'; ctx.beginPath(); circ(ctx, hx + Math.cos(look) * hr * 0.35, hy - hr * 0.2, 0.3); ctx.fill(); }
    ctx.restore();
  }
  function drawWakes(ctx, view) {
    ctx.strokeStyle = '#eaf8fa'; ctx.lineCap = 'round';
    const a0 = ctx.globalAlpha;
    for (const d of ducks) {
      if (d.speed < 0.8 || d.state === D_DABBLE || !view.inView(d.x, d.y, 30)) continue;
      const len = 4 + d.speed * 2.2, tx = d.x - Math.cos(d.heading) * d.len * 0.45, ty = d.y - Math.sin(d.heading) * d.len * 0.45 * DUCK_SQUASH;
      ctx.globalAlpha = a0 * Math.min(0.55, d.speed / d.maxSpeed * 0.6);
      ctx.lineWidth = d.type === 'duckling' ? 0.4 : 0.6;
      ctx.beginPath();
      for (const s of [-1, 1]) {
        const a = d.heading + PI + s * 0.36;
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + Math.cos(a) * len, ty + Math.sin(a) * len * DUCK_SQUASH);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = a0;
  }

  // =====================================================================
  // Butterflies
  // =====================================================================
  const BF_SPECIES = [
    { name: 'Cabbage white', fore: '#f7f4ea', hind: '#efeadb', tip: '#4a4a48', spot: '#3a3a38', body: '#3d3a36', size: 0.95 },
    { name: 'Brimstone', fore: '#f2df74', hind: '#eed466', tip: null, spot: '#e08a2a', body: '#6b5a2a', size: 1.05 },
    { name: 'Peacock butterfly', fore: '#b5392d', hind: '#9e3228', tip: '#5a2420', spot: null, eye: true, body: '#2a2220', size: 1.1 },
    { name: 'Small tortoiseshell', fore: '#e2772e', hind: '#d2652a', tip: '#2a2220', spot: '#2a2220', edge: '#4f7fd9', body: '#2a2220', size: 0.95 },
    { name: 'Common blue', fore: '#7f9ee8', hind: '#7591e0', tip: null, spot: null, fringe: '#f4f6fb', body: '#3a3d55', size: 0.8 },
    { name: 'Red admiral', fore: '#2b2522', hind: '#2b2522', tip: null, band: '#d94a2c', spot: '#f6f2ea', body: '#221c1a', size: 1.05 },
  ];
  const BF_SCALE = 1.3;               // showy, but still second fiddle to the bees
  const BF_HIDDEN = 0, BF_FLY = 1, BF_ALIGHT = 2, BF_LEAVE = 3;
  const butterflies = [];
  function Butterfly(i) {
    this.kind = 'butterfly';
    this.sp = BF_SPECIES[i % BF_SPECIES.length];
    this.name = this.sp.name; this.description = 'Flits from flower to flower, never in a straight line.';
    this.activity = 'Fluttering over the garden';
    this.x = 0; this.y = 0; this.z = 0; this.heading = rnd() * TAU; this.speed = 0;
    this.state = BF_HIDDEN; this.flower = null; this.tx = 0; this.ty = 0; this.tz = 12;
    this.timer = 0; this.turnT = 0; this.jitter = 0; this.flap = rnd() * TAU; this.open = 1; this.alpha = 0;
    this.wake = rrange(0.35, 0.6); this.seed = rnd() * 100;
  }
  function butterflyWeather() {
    const e = env();
    return !e.isNight && (e.light || 0) > 0.38 && (e.rain || 0) < 0.12 && (e.temperature === undefined || e.temperature > 11) && (e.storm || 0) < 0.2 && (e.wind ? e.wind.strength < 0.75 : true);
  }
  function pickFlower(x, y, r, exclude) {
    const F = BH.Flowers;
    if (!F || !F.query) return null;
    flowerQ.length = 0; F.query(x, y, r, flowerQ);
    let pick = null, n = 0;
    for (let i = 0; i < flowerQ.length; i++) {
      const f = flowerQ[i];
      if (f === exclude || !(f.open > 0.5)) continue;
      if (++n * rnd() < 1) pick = f;      // reservoir sampling: uniform among the open ones
    }
    flowerQ.length = 0;
    return pick;
  }
  function randomOpenFlower() {
    const F = BH.Flowers, list = F && F.list;
    if (!list || !list.length) return null;
    for (let i = 0; i < 12; i++) { const f = list[(rnd() * list.length) | 0]; if (f.open > 0.5 && f.x > 60 && f.x < WORLD_W - 60 && f.y > 120 && f.y < WORLD_H - 100) return f; }
    return null;
  }
  function bfTarget(b, f) {
    b.flower = f;
    if (f) { b.tx = f.x + (f.swayX || 0); b.ty = f.y; b.tz = (f.z || 8) + 0.8; }
    else { b.tx = clamp(b.x + rrange(-160, 160), 80, WORLD_W - 80); b.ty = clamp(b.y + rrange(-120, 120), 140, WORLD_H - 120); b.tz = rrange(10, 22); }
    b.timer = rrange(7, 14);
  }
  function updateButterflies(dtA) {
    const ok = butterflyWeather();
    for (const b of butterflies) {
      b.flap += dtA * (b.state === BF_FLY || b.state === BF_LEAVE ? 38 : 0);
      switch (b.state) {
        case BF_HIDDEN:
          if (ok && env().light > b.wake && rnd() < dtA * 0.15) {
            const f = randomOpenFlower();
            if (!f) break;
            b.x = f.x + rrange(-60, 60); b.y = f.y + rrange(-40, 40); b.z = rrange(18, 30);
            b.state = BF_FLY; b.alpha = 0; bfTarget(b, f);
          }
          break;
        case BF_FLY: {
          if (!ok) { leaveButterfly(b); break; }
          b.alpha = Math.min(1, b.alpha + dtA * 0.8);
          b.timer -= dtA;
          if (b.flower) { b.tx = b.flower.x + (b.flower.swayX || 0); b.ty = b.flower.y; b.tz = (b.flower.z || 8) + 0.8; if (!(b.flower.open > 0.5)) bfTarget(b, pickFlower(b.x, b.y, 150, b.flower)); }
          if (b.timer <= 0) bfTarget(b, pickFlower(b.x, b.y, 170, b.flower));
          flyErratic(b, dtA);
          if (b.flower && Math.hypot(b.tx - b.x, b.ty - b.y) < 2.2 && Math.abs(b.tz - b.z) < 3) {
            b.state = BF_ALIGHT; b.timer = rrange(3, 9); b.activity = 'Sipping nectar from a ' + (b.flower.species ? b.flower.species.name.toLowerCase() : 'flower');
          } else if (!b.flower && Math.hypot(b.tx - b.x, b.ty - b.y) < 6) bfTarget(b, pickFlower(b.x, b.y, 200, null));
          break;
        }
        case BF_ALIGHT: {
          const f = b.flower;
          b.timer -= dtA;
          b.x = f.x + (f.swayX || 0); b.y = f.y; b.z = (f.z || 8) + 0.8;
          // wings open and close slowly while it feeds, with the occasional flick
          b.open = 0.22 + 0.78 * (0.5 + 0.5 * Math.sin(b.seed + b.timer * 1.3));
          if (b.timer <= 0 || !(f.open > 0.5) || !ok) {
            b.state = BF_FLY; b.activity = 'Fluttering over the garden'; b.z += 2;
            if (!ok) leaveButterfly(b); else bfTarget(b, pickFlower(b.x, b.y, 140, f));
          }
          break;
        }
        case BF_LEAVE:
          b.timer -= dtA;
          b.alpha = Math.max(0, b.alpha - dtA * 0.45);
          b.tz = 40;
          flyErratic(b, dtA);
          if (b.alpha <= 0) { b.state = BF_HIDDEN; b.flower = null; }
          break;
      }
    }
  }
  function leaveButterfly(b) {
    b.state = BF_LEAVE; b.flower = null; b.activity = 'Looking for shelter';
    // head for the nearest tree to hide in its leaves
    let best = null, bd = Infinity;
    for (const t of L.trees || []) { const d = Math.hypot(t.x - b.x, t.y - b.y); if (d < bd) { bd = d; best = t; } }
    if (best) { b.tx = best.x; b.ty = best.y - best.r; } else { b.tx = b.x; b.ty = b.y - 100; }
  }
  function flyErratic(b, dtA) {
    b.turnT -= dtA;
    if (b.turnT <= 0) { b.turnT = rrange(0.12, 0.45); b.jitter = rrange(-1.3, 1.3); }
    const dx = b.tx - b.x, dy = b.ty - b.y, dist = Math.hypot(dx, dy);
    const want = Math.atan2(dy, dx) + b.jitter * (dist > 24 ? 0.7 : 0.25);
    b.heading += M.wrapAngle(want - b.heading) * (1 - Math.exp(-6 * dtA));
    const speed = lerp(7, 20, smooth(0, 70, dist));
    b.x += Math.cos(b.heading) * speed * dtA; b.y += Math.sin(b.heading) * speed * dtA;
    // altitude: drift toward the target height, with a hop on every wingbeat
    const zt = dist > 30 ? Math.max(b.tz, 14) : b.tz;
    b.z += (zt - b.z) * (1 - Math.exp(-2.5 * dtA)) + Math.sin(b.flap) * 4 * dtA;
    b.z = Math.max(1, b.z);
    b.open = 0.18 + 0.82 * Math.abs(Math.cos(b.flap * 0.5));
  }
  function drawButterfly(ctx, b, lod) {
    const sp = b.sp, s = sp.size * BF_SCALE, k = b.open;
    ctx.save();
    ctx.translate(b.x, b.y - b.z);
    ctx.rotate(b.state === BF_ALIGHT ? -0.4 + Math.sin(b.seed) * 0.6 : b.heading + PI / 2);
    ctx.scale(s, s);
    if (b.alpha < 1) ctx.globalAlpha *= b.alpha;
    for (let side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.scale(side * k, 1);
      // hindwing then forewing (right-hand wings; mirrored for the left)
      ctx.fillStyle = sp.hind;
      ctx.beginPath(); ctx.moveTo(0.3, 0.2); ctx.bezierCurveTo(2.8, -0.2, 4.0, 1.8, 3.2, 3.3); ctx.bezierCurveTo(2.3, 4.3, 0.8, 3.0, 0.2, 1.0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = sp.fore;
      ctx.beginPath(); ctx.moveTo(0.2, -0.7); ctx.bezierCurveTo(1.4, -3.6, 4.6, -4.3, 4.9, -2.4); ctx.bezierCurveTo(5.0, -1.0, 2.4, -0.1, 0.3, 0.3); ctx.closePath(); ctx.fill();
      if (lod > 0) {
        if (sp.tip) { ctx.fillStyle = sp.tip; ctx.beginPath(); ctx.moveTo(3.4, -3.7); ctx.bezierCurveTo(4.4, -3.9, 5.0, -3.2, 4.9, -2.4); ctx.quadraticCurveTo(4.0, -2.6, 3.4, -3.7); ctx.fill(); }
        if (sp.spot) { ctx.fillStyle = sp.spot; ctx.beginPath(); circ(ctx, 2.6, -1.9, 0.42); if (sp.name !== 'Brimstone') circ(ctx, 2.0, 1.4, 0.3); ctx.fill(); }
        if (sp.band) { ctx.strokeStyle = sp.band; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(1.6, -2.6); ctx.quadraticCurveTo(3.0, -2.0, 3.6, -0.9); ctx.moveTo(1.2, 2.4); ctx.quadraticCurveTo(2.2, 3.4, 3.0, 3.1); ctx.stroke(); }
        if (sp.eye && lod > 0) {
          ctx.fillStyle = '#2b2a3a'; ctx.beginPath(); circ(ctx, 3.4, -2.6, 0.95); circ(ctx, 2.6, 2.3, 0.7); ctx.fill();
          ctx.fillStyle = '#6f8fe0'; ctx.beginPath(); circ(ctx, 3.4, -2.6, 0.55); ctx.fill();
          ctx.fillStyle = '#f3e2a0'; ctx.beginPath(); circ(ctx, 3.25, -2.8, 0.22); ctx.fill();
        }
        if (sp.edge) { ctx.fillStyle = sp.edge; ctx.beginPath(); circ(ctx, 2.6, 3.4, 0.26); circ(ctx, 3.3, 2.5, 0.26); ctx.fill(); }
        if (sp.fringe && lod > 1) { ctx.strokeStyle = sp.fringe; ctx.lineWidth = 0.25; ctx.beginPath(); ctx.moveTo(4.9, -2.4); ctx.bezierCurveTo(5.0, -1.0, 2.4, -0.1, 0.3, 0.3); ctx.stroke(); }
      }
      ctx.restore();
    }
    ctx.fillStyle = sp.body;
    ctx.beginPath(); ell(ctx, 0, 0.4, 0.42, 2.0); circ(ctx, 0, -1.8, 0.48); ctx.fill();
    if (lod > 1) {
      ctx.strokeStyle = sp.body; ctx.lineWidth = 0.16;
      ctx.beginPath(); ctx.moveTo(-0.2, -2.1); ctx.quadraticCurveTo(-0.8, -3.2, -1.2, -3.6); ctx.moveTo(0.2, -2.1); ctx.quadraticCurveTo(0.8, -3.2, 1.2, -3.6); ctx.stroke();
    }
    ctx.restore();
  }

  // =====================================================================
  // Dragonflies over the pond on warm afternoons
  // =====================================================================
  const DF_KINDS = [
    { name: 'Emperor dragonfly', body: '#3f9fd6', tip: '#2a6a9a', thorax: '#6aa84f', eye: '#3a7ab0' },
    { name: 'Common darter', body: '#d6453c', tip: '#9a2e28', thorax: '#a8552e', eye: '#7a3a2a' },
    { name: 'Emerald damselfly', body: '#3cbf8a', tip: '#24805a', thorax: '#2f9a6a', eye: '#2a6a4a' },
  ];
  const DF_HIDDEN = 0, DF_HOVER = 1, DF_DART = 2, DF_LEAVE = 3;
  const dragonflies = [];
  function Dragonfly(i) {
    this.kind = 'dragonfly'; this.k = DF_KINDS[i % DF_KINDS.length];
    this.name = this.k.name; this.description = 'Patrols the pond in sudden darts, then hangs perfectly still in the air.';
    this.activity = 'Hunting midges over the pond';
    this.x = 0; this.y = 0; this.z = 0; this.heading = 0; this.state = DF_HIDDEN; this.timer = 0;
    this.x0 = 0; this.y0 = 0; this.z0 = 0; this.x1 = 0; this.y1 = 0; this.z1 = 0; this.dur = 1; this.u = 0;
    this.alpha = 0; this.t = rnd() * 10;
  }
  function dragonflyWeather() {
    const e = env(), h = sim.hour;
    return h >= 11.5 && h < 19.5 && (e.temperature === undefined || e.temperature > 15) && (e.rain || 0) < 0.06 && (e.light || 0) > 0.45 && (e.storm || 0) < 0.1;
  }
  function dfPoint(d) {
    const a = rnd() * TAU, r = Math.sqrt(rnd());
    d.x1 = pond.x + Math.cos(a) * (pond.rx + 30) * r; d.y1 = pond.y + Math.sin(a) * (pond.ry + 20) * r; d.z1 = rrange(8, 24);
  }
  function updateDragonflies(dtA) {
    if (!pond) return;
    const ok = dragonflyWeather();
    for (const d of dragonflies) {
      d.t += dtA;
      switch (d.state) {
        case DF_HIDDEN:
          if (ok && rnd() < dtA * 0.08) {
            dfPoint(d); d.x = d.x1; d.y = d.y1 + 40; d.z = 4; d.alpha = 0; d.state = DF_HOVER; d.timer = 0;
          }
          break;
        case DF_HOVER:
          d.alpha = Math.min(1, d.alpha + dtA);
          d.timer -= dtA;
          d.x += Math.sin(d.t * 7.1) * 0.12; d.z += Math.sin(d.t * 5.3) * 0.06;
          if (!ok) { d.state = DF_LEAVE; d.x1 = d.x + rrange(-200, 200); d.y1 = d.y - 160; d.z1 = 40; d.x0 = d.x; d.y0 = d.y; d.z0 = d.z; d.u = 0; d.dur = 3; break; }
          if (d.timer <= 0) {
            d.x0 = d.x; d.y0 = d.y; d.z0 = d.z;
            dfPoint(d);
            const dist = Math.hypot(d.x1 - d.x0, d.y1 - d.y0);
            if (dist > 130) { d.x1 = d.x0 + (d.x1 - d.x0) * 130 / dist; d.y1 = d.y0 + (d.y1 - d.y0) * 130 / dist; }
            d.heading = Math.atan2(d.y1 - d.y0, d.x1 - d.x0);
            d.dur = 0.25 + Math.hypot(d.x1 - d.x0, d.y1 - d.y0) / 220; d.u = 0; d.state = DF_DART;
          }
          break;
        case DF_DART: case DF_LEAVE: {
          d.u = Math.min(1, d.u + dtA / d.dur);
          const k = M.easeInOut(d.u);
          d.x = lerp(d.x0, d.x1, k); d.y = lerp(d.y0, d.y1, k); d.z = lerp(d.z0, d.z1, k);
          if (d.state === DF_LEAVE) { d.alpha = Math.max(0, 1 - d.u); if (d.u >= 1) d.state = DF_HIDDEN; }
          else if (d.u >= 1) { d.state = DF_HOVER; d.timer = rrange(0.5, 2.6); d.heading += rrange(-0.6, 0.6); }
          break;
        }
      }
    }
  }
  function drawDragonfly(ctx, d, lod) {
    const k = d.k;
    ctx.save();
    ctx.translate(d.x, d.y - d.z);
    ctx.rotate(d.heading);
    if (d.alpha < 1) ctx.globalAlpha *= d.alpha;
    const shimmer = 0.24 + 0.12 * Math.sin(d.t * 40);
    ctx.fillStyle = 'rgba(226,240,255,' + (d.state === DF_DART ? 0.2 : shimmer).toFixed(2) + ')';
    ctx.beginPath();
    for (const wx of [0.5, -0.7]) for (const sd of [-1, 1]) ell(ctx, wx - 0.3, sd * 2.9, 1.0, 2.8, sd * (wx > 0 ? -0.2 : 0.18));
    ctx.fill();
    if (lod > 1) { ctx.strokeStyle = 'rgba(80,90,110,0.25)'; ctx.lineWidth = 0.12; ctx.stroke(); }
    ctx.strokeStyle = k.body; ctx.lineWidth = 0.85; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-0.8, 0); ctx.lineTo(-6.6, 0); ctx.stroke();
    ctx.strokeStyle = k.tip; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(-6.6, 0); ctx.lineTo(-8.6, 0); ctx.stroke();
    if (lod > 1) { ctx.fillStyle = 'rgba(20,30,40,0.5)'; for (let i = 1; i < 6; i++) ctx.fillRect(-0.8 - i * 1.25, -0.42, 0.25, 0.84); }
    ctx.fillStyle = k.thorax; ctx.beginPath(); ell(ctx, 0, 0, 1.5, 0.95); ctx.fill();
    ctx.fillStyle = k.eye; ctx.beginPath(); circ(ctx, 1.6, -0.5, 0.72); circ(ctx, 1.6, 0.5, 0.72); ctx.fill();
    ctx.restore();
  }

  // =====================================================================
  // Robins on the lawns
  // =====================================================================
  const R_ROOST = 0, R_GROUND = 1, R_FLY = 2;
  const robins = [];
  function Robin(cx, cy) {
    this.kind = 'robin'; this.name = 'Robin'; this.description = 'Bold, round and red-breasted; first to sing at dawn and last at dusk.';
    this.activity = 'Roosting in a hedge';
    this.home = { x: cx, y: cy };
    this.x = cx; this.y = cy; this.z = 0; this.dir = 1; this.state = R_ROOST; this.timer = 0; this.stay = 0;
    this.hopT = 1; this.hx0 = 0; this.hy0 = 0; this.hx1 = 0; this.hy1 = 0;
    this.peck = 0; this.peckT = 0; this.tilt = 0;
    this.fx0 = 0; this.fy0 = 0; this.fx1 = 0; this.fy1 = 0; this.fu = 1; this.fdur = 1; this.fz0 = 0; this.fz1 = 0; this.flap = 0; this.alpha = 0;
    this.roosting = false;
  }
  Robin.prototype.draw = function (ctx, view) { drawRobin(ctx, this, view.lod); };
  function isLawn(x, y) {
    if (x < 90 || x > WORLD_W - 90 || y < 150 || y > WORLD_H - 110) return false;
    if (L.hive && Math.hypot(x - L.hive.x, y - L.hive.y) < (L.hive.clearingR || 120) + 20) return false;
    if (BH.World && BH.World.canPlant && !BH.World.canPlant(x, y)) return false;
    if (inBed(x, y) || inWater(x, y, 4)) return false;
    return !inHouse(x, y, null) && !hiddenFromView(x, y);
  }
  /** Ground a viewer cannot see: behind a cottage roof or under a tree crown (¾ view hides what is north of them). */
  function hiddenFromView(x, y) {
    for (const h of L.houses || []) if (Math.abs(x - h.x) < h.w / 2 + 8 && y < h.y + 4 && y > h.y - h.depth - h.h - 40) return true;
    for (const t of L.trees || []) if (Math.abs(x - t.x) < t.r * 0.95 && y < t.y + 4 && y > t.y - t.r * 2.4) return true;
    return false;
  }
  function lawnNear(cx, cy, r, out) {
    for (let i = 0; i < 30; i++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * r;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8;
      if (isLawn(x, y)) { out.x = x; out.y = y; return true; }
    }
    return false;
  }
  function robinFlyTo(r, x, y, z1) {
    r.state = R_FLY; r.fx0 = r.x; r.fy0 = r.y; r.fz0 = r.z; r.fx1 = x; r.fy1 = y; r.fz1 = z1; r.fu = 0;
    r.fdur = 0.5 + Math.hypot(x - r.x, y - r.y) / 70;
    r.dir = x >= r.x ? 1 : -1;
    r.activity = 'Flitting across the garden';
  }
  function nearestTree(x, y) {
    let best = null, bd = Infinity;
    for (const t of L.trees || []) { if (t.forest) continue; const d = Math.hypot(t.x - x, t.y - y); if (d < bd) { bd = d; best = t; } }
    return best;
  }
  function updateRobins(dtA) {
    const e = env();
    const awake = !e.isNight && (e.light || 0) > 0.22 && (e.rain || 0) < 0.6 && (e.storm || 0) < 0.3;
    for (const r of robins) {
      r.timer -= dtA;
      switch (r.state) {
        case R_ROOST:
          if (awake && rnd() < dtA * 0.1) {
            const t = nearestTree(r.home.x, r.home.y);
            r.x = t ? t.x : r.home.x; r.y = t ? t.y : r.home.y - 40; r.z = t ? t.r * 1.3 : 30;
            r.alpha = 1;
            if (lawnNear(r.home.x, r.home.y, 120, pt)) robinFlyTo(r, pt.x, pt.y, 0);
          }
          break;
        case R_GROUND: {
          if (!awake) { const t = nearestTree(r.x, r.y); if (t) { robinFlyTo(r, t.x, t.y - 2, t.r * 1.3); r.roosting = true; } else r.state = R_ROOST; break; }
          // hop arcs
          if (r.hopT < 1) {
            r.hopT = Math.min(1, r.hopT + dtA / 0.17);
            r.x = lerp(r.hx0, r.hx1, r.hopT); r.y = lerp(r.hy0, r.hy1, r.hopT); r.z = Math.sin(r.hopT * PI) * 2.2;
          } else if (r.peckT > 0) {
            r.peckT -= dtA; r.peck = Math.max(0, Math.sin(r.peckT * 14));
          } else if (r.timer <= 0) {
            r.peck = 0;
            const u = rnd();
            if (u < 0.55) {
              const a = (r.dir > 0 ? 0 : PI) + rrange(-1.0, 1.0), d = rrange(3, 6.5);
              const x = r.x + Math.cos(a) * d, y = r.y + Math.sin(a) * d * 0.7;
              if (isLawn(x, y)) { r.hx0 = r.x; r.hy0 = r.y; r.hx1 = x; r.hy1 = y; r.hopT = 0; r.dir = x >= r.x ? 1 : -1; }
              else r.dir = -r.dir;
              r.timer = rrange(0.2, 0.7);
              r.activity = 'Hopping about the lawn';
            } else if (u < 0.8) { r.peckT = rrange(0.4, 0.9); r.timer = rrange(0.3, 0.8); r.activity = 'Pecking for worms'; }
            else { r.tilt = rrange(-0.25, 0.25); r.timer = rrange(0.8, 2.2); r.dir = rnd() < 0.5 ? 1 : -1; r.activity = 'Cocking its head, listening'; }
          }
          r.stay -= dtA;
          if (r.stay <= 0 || scared(r)) {
            if (lawnNear(r.home.x, r.home.y, 200, pt)) robinFlyTo(r, pt.x, pt.y, 0);
            else r.stay = 3;
          }
          break;
        }
        case R_FLY: {
          r.fu = Math.min(1, r.fu + dtA / r.fdur);
          const k = M.easeInOut(r.fu);
          r.x = lerp(r.fx0, r.fx1, k); r.y = lerp(r.fy0, r.fy1, k);
          r.z = lerp(r.fz0, r.fz1, k) + Math.sin(r.fu * PI) * (12 + r.fdur * 6);
          r.flap += dtA * 30;
          if (r.fu >= 1) {
            if (r.roosting) { r.roosting = false; r.state = R_ROOST; r.alpha = 0; r.activity = 'Roosting in a hedge'; }
            else { r.state = R_GROUND; r.z = 0; r.stay = rrange(8, 22); r.timer = rrange(0.3, 1); r.hopT = 1; r.activity = 'Hopping about the lawn'; }
          }
          break;
        }
      }
    }
  }
  function scared(r) {
    for (const v of villagers) if (v.visible && Math.abs(v.x - r.x) < 30 && Math.abs(v.y - r.y) < 22) return true;
    return cat.visible && cat.z === 0 && Math.abs(cat.x - r.x) < 36 && Math.abs(cat.y - r.y) < 26;
  }
  function drawRobin(ctx, r, lod) {
    ctx.save();
    ctx.translate(r.x, r.y - r.z);
    if (r.dir < 0) ctx.scale(-1, 1);
    if (r.state === R_FLY) {
      const f = Math.sin(r.flap);
      ctx.fillStyle = '#7a6448';
      ctx.beginPath(); ctx.moveTo(-0.4, -2.6); ctx.quadraticCurveTo(-1.6, -5.4 - f * 2.6, -3.4, -5.0 - f * 3.2); ctx.quadraticCurveTo(-1.8, -3.4, -0.4, -2.2); ctx.fill();
    } else {
      ctx.rotate(r.peck * 0.55 + r.tilt * 0.3);
      if (lod > 0) { ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 0.32; ctx.beginPath(); stroke(ctx, 0.2, -1.2, -0.1, 0); stroke(ctx, 0.9, -1.2, 1.0, 0); ctx.stroke(); }
    }
    ctx.fillStyle = '#5c4a36'; ctx.beginPath(); ctx.moveTo(-2.0, -2.9); ctx.lineTo(-4.6, -4.0); ctx.lineTo(-4.4, -2.8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a7050'; ctx.beginPath(); ell(ctx, 0, -2.7, 2.7, 1.95); ctx.fill();
    ctx.fillStyle = '#efe5d2'; ctx.beginPath(); ell(ctx, 0.5, -1.9, 1.8, 1.15); ctx.fill();
    ctx.fillStyle = '#e2652a'; ctx.beginPath(); ell(ctx, 1.4, -2.9, 1.45, 1.4); ctx.fill();
    ctx.fillStyle = '#8a7050'; ctx.beginPath(); circ(ctx, 2.2, -4.3, 1.3); ctx.fill();
    ctx.fillStyle = '#e2652a'; ctx.beginPath(); circ(ctx, 2.75, -4.05, 0.85); ctx.fill();
    ctx.fillStyle = '#3a2a20'; ctx.beginPath(); ctx.moveTo(3.35, -4.45); ctx.lineTo(4.25, -4.15); ctx.lineTo(3.35, -3.85); ctx.closePath(); ctx.fill();
    if (lod > 0) { ctx.fillStyle = '#1a1410'; ctx.beginPath(); circ(ctx, 2.75, -4.6, 0.3); ctx.fill(); }
    if (r.state === R_FLY) {
      const f = Math.sin(r.flap);
      ctx.fillStyle = '#6a5438';
      ctx.beginPath(); ctx.moveTo(0.6, -3.0); ctx.quadraticCurveTo(-0.6, -6.0 - f * 2.8, -2.6, -5.6 - f * 3.4); ctx.quadraticCurveTo(-1.0, -3.8, 0.6, -2.4); ctx.fill();
    }
    ctx.restore();
  }

  // =====================================================================
  // A flock of birds passing high overhead
  // =====================================================================
  const flock = { on: false, x: 0, y: 0, z: 0, heading: 0, speed: 0, travelled: 0, total: 0, next: 0, n: 0, t: 0, birds: [] };
  for (let i = 0; i < 9; i++) flock.birds.push({ ox: 0, oy: 0, ph: rnd() * TAU, rate: rrange(8, 10), glide: 0, gt: rrange(0.5, 2) });
  function scheduleFlock() { flock.next = BH.Clock.totalHours() + rng.range(FLOCK_GAP_H[0], FLOCK_GAP_H[1]); }
  function launchFlock() {
    const v = BH.view, e = env();
    const w = e.wind || ENV_FALLBACK.wind;
    const head = rnd() < 0.6 ? Math.atan2(w.y || 0.01, w.x || 0.01) + rrange(-0.7, 0.7) : rnd() * TAU;
    // start just beyond the view's edge along the flight line, so the flock sweeps in at once
    const hw = (v.right - v.left) / 2, hh = (v.bottom - v.top) / 2;
    const half = Math.min(hw / Math.max(1e-3, Math.abs(Math.cos(head))), hh / Math.max(1e-3, Math.abs(Math.sin(head)))) + 60;
    flock.heading = head;
    flock.z = rrange(FLOCK_ALT[0], FLOCK_ALT[1]);
    const lat = rrange(-0.4, 0.4) * Math.min(hw, hh);
    const cx = (v.left + v.right) / 2, cy = (v.top + v.bottom) / 2 + flock.z;   // the ground point under the screen centre
    flock.x = cx - Math.cos(head) * half - Math.sin(head) * lat;
    flock.y = cy - Math.sin(head) * half + Math.cos(head) * lat;
    flock.speed = rrange(42, 58);
    flock.total = half * 2 + 120; flock.travelled = 0;
    flock.n = 5 + ((rnd() * 5) | 0);
    for (let i = 0; i < flock.n; i++) {
      const b = flock.birds[i], row = (i + 1) >> 1, side = i % 2 ? 1 : -1;
      b.ox = (-row * 10 + rrange(-1.5, 1.5)) * FLOCK_SIZE; b.oy = (i === 0 ? 0 : side * row * 9.5 + rrange(-1.5, 1.5)) * FLOCK_SIZE;
    }
    flock.on = true;
  }
  function updateFlock(dtA) {
    const e = env();
    if (!flock.on) {
      const h = sim.hour;
      if (BH.Clock.totalHours() >= flock.next) {
        scheduleFlock();
        if (h > 6.2 && h < 20.6 && (e.rain || 0) < 0.35 && (e.storm || 0) < 0.3 && (e.fog || 0) < 0.6 && BH.view && BH.view.w > 1) launchFlock();
      }
      return;
    }
    flock.t += dtA;
    flock.heading += Math.sin(flock.t * 0.35) * 0.05 * dtA;
    const step = flock.speed * dtA;
    flock.x += Math.cos(flock.heading) * step; flock.y += Math.sin(flock.heading) * step;
    flock.travelled += step;
    for (let i = 0; i < flock.n; i++) {
      const b = flock.birds[i];
      b.gt -= dtA;
      if (b.gt <= 0) { b.glide = b.glide ? 0 : 1; b.gt = b.glide ? rrange(0.6, 1.4) : rrange(1.0, 2.4); }
      if (!b.glide) b.ph += dtA * b.rate;
    }
    if (flock.travelled > flock.total) flock.on = false;
  }
  function flockBird(i, out) {
    const b = flock.birds[i], c = Math.cos(flock.heading), s = Math.sin(flock.heading);
    out.x = flock.x + c * b.ox - s * b.oy; out.y = flock.y + s * b.ox + c * b.oy;
    return out;
  }
  const birdPt = { x: 0, y: 0 };
  /** One bird seen from above, nose toward -y: slim body, head, a little fan tail and two
   *  wings with a wrist bend. Flapping is shown the way it reads from above: the wings
   *  foreshorten at the top and bottom of the stroke and the tips swing forward and back. */
  function traceBird(ctx, ph, glide) {
    const f = glide ? 0 : Math.sin(ph);
    const span = 5.6 * (glide ? 1 : 0.78 + 0.22 * Math.cos(ph * 2));
    const fwd = -0.9 * f;
    ctx.moveTo(0.85, 0.3);
    ctx.ellipse(0, 0.3, 0.85, 2.3, 0, 0, TAU);
    ctx.moveTo(0.72, -2.05);
    ctx.arc(0, -2.05, 0.72, 0, TAU);
    ctx.moveTo(-0.55, 2.1); ctx.lineTo(-1.05, 3.7); ctx.lineTo(0, 3.25); ctx.lineTo(1.05, 3.7); ctx.lineTo(0.55, 2.1); ctx.closePath();
    for (let sg = -1; sg <= 1; sg += 2) {
      ctx.moveTo(sg * 0.6, -0.6);
      ctx.quadraticCurveTo(sg * span * 0.22, -1.45 + fwd * 0.3, sg * span * 0.46, -1.15 + fwd * 0.6);   // leading edge to the wrist
      ctx.quadraticCurveTo(sg * span * 0.8, -0.95 + fwd, sg * span, 0.45 + fwd);                         // swept-back hand to the tip
      ctx.quadraticCurveTo(sg * span * 0.55, 0.15 + fwd * 0.6, sg * 0.6, 0.95);                           // trailing edge home
      ctx.closePath();
    }
  }
  function drawFlock(ctx, view) {
    if (!flock.on) return;
    // lightened toward the sun's colour, more so low in the sky (golden hour haze)
    const e = env(), sun = e.sun || {};
    const low = 1 - smooth(0.06, 0.45, Number.isFinite(sun.altitude) ? sun.altitude : 0.5);
    ctx.fillStyle = BH.color.mix(FLOCK_INK, sun.color || '#fff6e0', 0.1 + 0.3 * low);
    const a0 = ctx.globalAlpha;
    ctx.globalAlpha = a0 * FLOCK_ALPHA;
    for (let i = 0; i < flock.n; i++) {
      flockBird(i, birdPt);
      const sx = birdPt.x, sy = birdPt.y - flock.z;
      if (!view.inView(sx, sy, 20)) continue;
      const b = flock.birds[i];
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(flock.heading + PI / 2);
      ctx.scale(FLOCK_SIZE, FLOCK_SIZE);
      ctx.beginPath();
      traceBird(ctx, b.ph, b.glide);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = a0;
  }

  // =====================================================================
  // Moths around the lamps at night
  // =====================================================================
  const lamps = [];
  function initLamps() {
    lamps.length = 0;
    for (const p of L.props || []) {
      if (p.kind !== 'lamp') continue;
      const h = M.hash2(Math.round(p.x), Math.round(p.y));
      const m = { x: p.x, y: p.y, n: Math.min(MOTHS_PER_LAMP, 2 + Math.floor(h * 2)), on: 0, thresh: 0.38 + h * 0.15, moths: [] };
      for (let i = 0; i < MOTHS_PER_LAMP; i++) m.moths.push({ a: rnd() * TAU, s: rrange(1.6, 3.2) * (rnd() < 0.5 ? -1 : 1), r: rrange(4, 9), h: rrange(-3, 3), ph: rnd() * TAU, w: rnd() * TAU });
      lamps.push(m);
    }
  }
  function updateMoths(dtA) {
    const v = BH.view, dark = env().darkness || 0;
    if (!v) return;
    for (const m of lamps) {
      m.on = M.approach(m.on, dark > m.thresh ? 1 : 0, 0.8, dtA);
      if (m.on < 0.01 || !v.inView(m.x, m.y - 30, 60)) continue;
      for (let i = 0; i < m.n; i++) {
        const o = m.moths[i];
        o.ph += dtA;
        o.a += o.s * dtA * (1 + 0.7 * Math.sin(o.ph * 1.9));
        o.w += dtA * 46;
        // every so often a moth bumps the glass, then loops back out
        o.r = 6.5 + 3.5 * Math.sin(o.ph * 0.9 + i) + 1.5 * Math.sin(o.ph * 3.7);
      }
    }
  }
  /** Moths in three batched layers per lamp: dusky wings, pale wing centres, bodies. */
  function mothPos(m, o) {
    mothXY.x = m.x + Math.cos(o.a) * o.r;
    mothXY.y = m.y - 31 + Math.sin(o.a) * o.r * 0.5 + o.h + Math.sin(o.ph * 3.1) * 1.6;
    return 0.3 + 0.7 * Math.abs(Math.sin(o.w));
  }
  const mothXY = { x: 0, y: 0 };
  function drawMoths(ctx, view, lod) {
    const a0 = ctx.globalAlpha;
    for (const m of lamps) {
      if (m.on < 0.02 || !view.inView(m.x, m.y - 30, 30)) continue;
      ctx.globalAlpha = a0 * m.on;
      // dusky wings with pale centres: they read as fluttering silhouettes against the lamp glow
      ctx.fillStyle = '#7a6648'; ctx.beginPath();
      for (let i = 0; i < m.n; i++) { const k = mothPos(m, m.moths[i]); ell(ctx, mothXY.x - 1.15 * k, mothXY.y, 1.3 * k, 0.95); ell(ctx, mothXY.x + 1.15 * k, mothXY.y, 1.3 * k, 0.95); }
      ctx.fill();
      if (lod === 0) continue;
      ctx.fillStyle = '#e6d6b0'; ctx.beginPath();
      for (let i = 0; i < m.n; i++) { const k = mothPos(m, m.moths[i]); ell(ctx, mothXY.x - k, mothXY.y - 0.1, 0.8 * k, 0.55); ell(ctx, mothXY.x + k, mothXY.y - 0.1, 0.8 * k, 0.55); }
      ctx.fill();
      ctx.fillStyle = '#4a3c2a'; ctx.beginPath();
      for (let i = 0; i < m.n; i++) { mothPos(m, m.moths[i]); ell(ctx, mothXY.x, mothXY.y + 0.1, 0.28, 0.8); }
      ctx.fill();
    }
    ctx.globalAlpha = a0;
  }

  // =====================================================================
  // Shadows, speech bubbles and the debug overlay
  // =====================================================================
  const SHADOW_COL = '#203418';
  function drawAllShadows(ctx, view) {
    const e = env(), sun = e.sun || ENV_FALLBACK.sun;
    const sa = clamp(sun.shadowAlpha || 0, 0, 1);
    let sx = sun.shadowX || 0, sy = sun.shadowY || 0;
    const len = Math.hypot(sx, sy);
    if (len > 1.8) { sx *= 1.8 / len; sy *= 1.8 / len; }
    const ang = Math.atan2(sy, sx), slen = Math.min(len, 1.8);
    const a0 = ctx.globalAlpha;
    ctx.fillStyle = SHADOW_COL;
    // contact shadows: always present, soft under the feet
    ctx.globalAlpha = a0 * 0.2;
    ctx.beginPath();
    for (const v of villagers) if (v.visible && v.alpha > 0.3 && view.inView(v.x, v.y, 30)) ell(ctx, v.x, v.y - (v.sitK > 0 ? 1 : 0), 3.0 * v.scale * v.def.build, 1.25 * v.scale);
    for (const r of robins) if (r.state === R_GROUND && view.inView(r.x, r.y, 20)) ell(ctx, r.x, r.y, 2.0, 0.6);
    ctx.fill();
    // cast shadows follow the sun
    if (sa > 0.02) {
      ctx.globalAlpha = a0 * 0.24 * sa;
      ctx.beginPath();
      for (const v of villagers) {
        if (!v.visible || v.alpha < 0.3 || !view.inView(v.x, v.y, 60)) continue;
        const h = v.h * (v.sitK > 0.5 ? 0.75 : 1) * slen;
        ell(ctx, v.x + Math.cos(ang) * h * 0.5, v.y + Math.sin(ang) * h * 0.5, h * 0.5 + 1.5, 1.7 * v.scale * v.def.build, ang);
      }
      if (cat.visible && cat.z < 1 && view.inView(cat.x, cat.y, 40)) { const h = (cat.pose === C_SIT ? 7 : 4) * slen; ell(ctx, cat.x + Math.cos(ang) * h * 0.5, cat.y + Math.sin(ang) * h * 0.5, h * 0.5 + 2.5, 1.6, ang); }
      ctx.fill();
      // flyers: small soft spots on the ground below them
      ctx.globalAlpha = a0 * 0.16 * sa;
      ctx.beginPath();
      for (const b of butterflies) if (b.state !== BF_HIDDEN && b.alpha > 0.2 && view.inView(b.x, b.y, 40)) ell(ctx, b.x + sx * b.z, b.y + sy * b.z, 2.4 * b.sp.size, 1.1);
      for (const d of dragonflies) if (d.state !== DF_HIDDEN && view.inView(d.x, d.y, 40)) ell(ctx, d.x + sx * d.z, d.y + sy * d.z, 2.6, 0.9);
      for (const r of robins) if (r.state === R_FLY && view.inView(r.x, r.y, 40)) ell(ctx, r.x + sx * r.z, r.y + sy * r.z, 2.4, 1.0);
      ctx.fill();
      if (flock.on) {
        ctx.globalAlpha = a0 * 0.08 * sa;
        ctx.beginPath();
        const off = Math.min(flock.z * slen, 260);
        for (let i = 0; i < flock.n; i++) {
          flockBird(i, birdPt);
          const gx = birdPt.x + Math.cos(ang) * off, gy = birdPt.y + Math.sin(ang) * off;
          if (view.inView(gx, gy, 20)) ell(ctx, gx, gy, 5 * FLOCK_SIZE, 1.5 * FLOCK_SIZE, flock.heading + PI / 2);
        }
        ctx.fill();
      }
    }
    ctx.globalAlpha = a0;
  }

  function drawBubble(ctx, x, y, glyph, view, t) {
    const k = clamp(1.25 / view.zoom, 0.55, 1.5);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.fillStyle = 'rgba(255,252,242,0.95)';
    ctx.strokeStyle = 'rgba(120,90,40,0.3)'; ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(-4.2, -6.8); ctx.lineTo(4.2, -6.8); ctx.quadraticCurveTo(5.6, -6.8, 5.6, -5.4); ctx.lineTo(5.6, -2.6); ctx.quadraticCurveTo(5.6, -1.2, 4.2, -1.2);
    ctx.lineTo(-0.6, -1.2); ctx.lineTo(-2.2, 0.6); ctx.lineTo(-2.0, -1.2); ctx.lineTo(-4.2, -1.2);
    ctx.quadraticCurveTo(-5.6, -1.2, -5.6, -2.6); ctx.lineTo(-5.6, -5.4); ctx.quadraticCurveTo(-5.6, -6.8, -4.2, -6.8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    const cy = -4.0;
    switch (glyph) {
      case B_DOTS:
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = 'rgba(80,60,40,' + (0.35 + 0.55 * Math.max(0, Math.sin(t * 5 - i * 0.9))).toFixed(2) + ')';
          ctx.beginPath(); circ(ctx, -2 + i * 2, cy, 0.62); ctx.fill();
        }
        break;
      case B_HEART:
        ctx.fillStyle = '#e8607a';
        ctx.beginPath(); ctx.moveTo(0, cy + 1.7); ctx.bezierCurveTo(-3.4, cy - 0.6, -1.4, cy - 2.9, 0, cy - 1.0); ctx.bezierCurveTo(1.4, cy - 2.9, 3.4, cy - 0.6, 0, cy + 1.7); ctx.fill();
        break;
      case B_FLOWER:
        ctx.fillStyle = '#f07fa6'; ctx.beginPath();
        for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - PI / 2; circ(ctx, Math.cos(a) * 1.2, cy + Math.sin(a) * 1.2, 0.85); }
        ctx.fill();
        ctx.fillStyle = '#f4a72b'; ctx.beginPath(); circ(ctx, 0, cy, 0.7); ctx.fill();
        break;
      case B_NOTE:
        ctx.fillStyle = '#5a4a8a'; ctx.strokeStyle = '#5a4a8a'; ctx.lineWidth = 0.4;
        ctx.beginPath(); ell(ctx, -0.6, cy + 1.2, 0.9, 0.65, -0.4); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0.2, cy + 1.0); ctx.lineTo(0.2, cy - 2.2); ctx.quadraticCurveTo(1.6, cy - 1.6, 1.6, cy - 0.4); ctx.stroke();
        break;
      case B_BANG:
        ctx.fillStyle = '#d9861c';
        ctx.beginPath(); ctx.moveTo(-0.55, cy - 2.2); ctx.lineTo(0.55, cy - 2.2); ctx.lineTo(0.3, cy + 0.6); ctx.lineTo(-0.3, cy + 0.6); ctx.closePath(); circ(ctx, 0, cy + 1.6, 0.5); ctx.fill();
        break;
    }
    ctx.restore();
  }
  function drawBubbles(ctx, view) {
    if (view.lod === 0) return;
    for (const v of villagers) {
      if (!v.bubble || !v.visible || v.alpha < 0.5 || !view.inView(v.x, v.y, 40)) continue;
      const side = v.facing === RIGHT ? 1 : v.facing === LEFT ? -1 : 0.5;
      const top = v.y - v.z - (v.h + (v.def.hat === 'veil' || v.def.hat === 'straw' ? 2.2 : 1) + (v.umbrella > 0.3 ? 4 : 0)) - (v.pose === P_SIT || v.pose === P_FISH ? -2 : 0);
      drawBubble(ctx, v.x + side * 3.5 * v.scale, top, v.bubble, view, v.t);
    }
    // the cat's snores
    if (cat.visible && cat.pose === C_SLEEP && view.lod > 1 && view.inView(cat.x, cat.y, 30)) {
      ctx.strokeStyle = 'rgba(90,80,120,0.7)'; ctx.lineWidth = 0.35; ctx.lineJoin = 'round';
      const a0 = ctx.globalAlpha;
      for (let i = 0; i < 3; i++) {
        const u = (cat.t * 0.35 + i / 3) % 1, s = 0.6 + u * 0.8;
        const x = cat.x - 2 + u * 5 * (cat.facing === LEFT ? -1 : 1), y = cat.y - cat.z - 6 - u * 9;
        ctx.globalAlpha = a0 * Math.sin(u * PI);
        ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y - s); ctx.lineTo(x - s, y + s); ctx.lineTo(x + s, y + s); ctx.stroke();
      }
      ctx.globalAlpha = a0;
    }
  }

  function drawNavDebug(ctx, view) {
    if (!nav.n) return;
    ctx.lineWidth = 1 / view.zoom;
    ctx.strokeStyle = 'rgba(40,60,200,0.55)';
    ctx.beginPath();
    for (let u = 0; u < nav.n; u++) {
      if (!view.inView(nav.x[u], nav.y[u], 40)) continue;
      for (let k = nav.adj0[u]; k < nav.adj0[u + 1]; k++) { const w = nav.adj[k]; if (w > u) stroke(ctx, nav.x[u], nav.y[u], nav.x[w], nav.y[w]); }
    }
    ctx.stroke();
    for (const p of pois) {
      if (!view.inView(p.x, p.y, 20)) continue;
      ctx.fillStyle = p.kind === 'door' ? '#e04a36' : p.kind === 'admire' ? '#e8607a' : p.kind === 'catnap' ? '#e39a4c' : '#2a9a5a';
      ctx.beginPath(); circ(ctx, p.x, p.y, 2.5 / Math.max(0.5, view.zoom) + 1); ctx.fill();
    }
  }

  // =====================================================================
  // Lifecycle
  // =====================================================================
  let ready = false, listening = false;
  let resettle = false;            // a clock jump happened: re-place everyone on the next step (after Env has caught up)
  function settleAll() {
    const hour = sim.hour;
    for (const p of pois) if (p.busy) p.busy = null;
    for (const v of villagers) settleVillager(v, hour);
    settleCat();
    const day = butterflyWeather();
    for (const b of butterflies) {
      b.state = BF_HIDDEN; b.flower = null; b.alpha = 0;
      if (day) {
        const f = randomOpenFlower();
        if (f) { bfTarget(b, f); b.x = f.x + (f.swayX || 0); b.y = f.y; b.z = (f.z || 8) + 0.8; b.state = BF_ALIGHT; b.timer = rrange(0.5, 8); b.alpha = 1; b.activity = 'Sipping nectar from a ' + (f.species ? f.species.name.toLowerCase() : 'flower'); }
      }
    }
    for (const d of dragonflies) { d.state = DF_HIDDEN; d.alpha = 0; }
    const e = env();
    for (const r of robins) {
      if (!e.isNight && (e.light || 0) > 0.25 && lawnNear(r.home.x, r.home.y, 140, pt)) { r.x = pt.x; r.y = pt.y; r.z = 0; r.state = R_GROUND; r.stay = rrange(4, 16); r.alpha = 1; r.activity = 'Hopping about the lawn'; }
      else { r.state = R_ROOST; r.alpha = 0; }
    }
    for (const d of ducks) { d.state = D_SWIM; d.timer = 0; d.speed = 0; }
    flock.on = false; scheduleFlock();
    for (let i = 0; i < PARTICLE_MAX; i++) part.kind[i] = 0;
    part.live = 0;
    for (let i = 0; i < RING_MAX; i++) ring.life[i] = 0;
  }

  function init() {
    L = BH.layout || {};
    const water = L.water || {};
    pond = water.pond || null; jetty = water.jetty || null;
    boat = (L.props || []).find((p) => p.kind === 'boat') || null;
    rng = BH.rng.fork(0x11fe);
    puffSprite = makePuff();
    pois.length = 0; catSpots.length = 0;
    for (const k in poiByKind) delete poiByKind[k];
    for (const k in homes) delete homes[k];
    villagers.length = 0; butterflies.length = 0; dragonflies.length = 0; robins.length = 0;
    buildObstacles();
    buildNav();
    for (const def of VILLAGER_DEFS) {
      const v = new Villager(def);
      v.home = homes[def.home] || null;
      if (!v.home) continue;
      v.cands = [];
      v.laneSide = villagers.length % 3 === 2 ? -1 : 1;
      villagers.push(v);
    }
    for (let i = 0; i < BUTTERFLY_COUNT; i++) butterflies.push(new Butterfly(i));
    for (let i = 0; i < DRAGONFLY_COUNT; i++) dragonflies.push(new Dragonfly(i));
    const sq = L.village && L.village.square, hv = L.hive;
    const MX = L.mirrored ? -1 : 1;   // the robins' lawns swap sides in mirrored gardens
    const homesR = [sq ? [sq.x - 40 * MX, sq.y + 210] : [WORLD_W / 2 - 800 * MX, 600], hv ? [hv.x + 330 * MX, hv.y + 270] : [WORLD_W / 2 + 400 * MX, 1050]];
    for (let i = 0; i < ROBIN_COUNT; i++) {
      const h = homesR[i % homesR.length];
      const c = lawnNear(h[0], h[1], 120, pt) ? { x: pt.x, y: pt.y } : { x: h[0], y: h[1] };
      robins.push(new Robin(c.x, c.y));
    }
    initDucks();
    initLamps();
    settleAll();
    if (!listening) { listening = true; BH.events.on('timeJump', () => { resettle = true; }); }
    ready = true;
  }

  function update(dt, s) {
    if (!ready || !(dt > 0)) return;
    if (resettle) { resettle = false; settleAll(); }
    const dtA = animDt(dt), hour = (s || sim).hour;
    for (let i = 0; i < villagers.length; i++) updateVillager(villagers[i], dt, dtA, hour);
    updateMeetings();
    updateCat(dt, dtA, hour);
    updateDucks(dtA);
    updateButterflies(dtA);
    updateDragonflies(dtA);
    updateRobins(dtA);
    updateFlock(dtA);
    updateMoths(dtA);
    updateParticles(dtA);
    updateRings(dtA);
  }

  function collect(out, view) {
    if (!ready) return;
    for (let i = 0; i < villagers.length; i++) {
      const v = villagers[i];
      if (v.visible && v.alpha > 0.01 && view.inView(v.x, v.y - 10, 30)) out.push(v);
    }
    if (cat.visible && view.inView(cat.x, cat.y - cat.z, 20)) out.push(cat);
    for (let i = 0; i < robins.length; i++) { const r = robins[i]; if (r.state === R_GROUND && view.inView(r.x, r.y, 10)) out.push(r); }
    for (let i = 0; i < ducks.length; i++) { const d = ducks[i]; if (view.inView(d.x, d.y, 16)) out.push(d); }
    // the cat's eyes catch the lamplight at night
    const e = BH.Env;
    if (e && e.addLight && cat.visible && cat.eyes > 0.1 && e.darkness > 0.05 && view.inView(cat.x, cat.y, 20)) e.addLight(cat.x, cat.y - cat.z - 7.4, 7, '#e6f59a', 0.5 * cat.eyes);
  }

  function drawShadows(ctx, view) {
    if (!ready) return;
    drawRings(ctx, view);
    drawWakes(ctx, view);
    drawAllShadows(ctx, view);
  }

  function drawAir(ctx, view) {
    if (!ready) return;
    const lod = view.lod;
    drawParticles(ctx, view);
    drawMoths(ctx, view, lod);
    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      if (b.state !== BF_HIDDEN && b.alpha > 0.01 && view.inView(b.x, b.y - b.z, 12)) drawButterfly(ctx, b, lod);
    }
    for (let i = 0; i < dragonflies.length; i++) {
      const d = dragonflies[i];
      if (d.state !== DF_HIDDEN && d.alpha > 0.01 && view.inView(d.x, d.y - d.z, 14)) drawDragonfly(ctx, d, lod);
    }
    for (let i = 0; i < robins.length; i++) { const r = robins[i]; if (r.state === R_FLY && view.inView(r.x, r.y - r.z, 12)) drawRobin(ctx, r, lod); }
    drawBubbles(ctx, view);
    drawFlock(ctx, view);
    if (Life.debug.nav) drawNavDebug(ctx, view);
  }

  /** Nearest visible creature to (x, y) within r (UI hover / click). */
  const pk = { x: 0, y: 0, r: 0, best: null, d: Infinity };
  function consider(o, cx, cy, rad) {
    const d = Math.hypot(cx - pk.x, cy - pk.y) - rad;
    if (d <= pk.r && d < pk.d) { pk.d = d; pk.best = o; }
  }
  function pick(x, y, r = 10) {
    if (!ready) return null;
    pk.x = x; pk.y = y; pk.r = r; pk.best = null; pk.d = Infinity;
    for (const v of villagers) if (v.visible && v.alpha > 0.5) consider(v, v.x, v.y - v.z - v.h * 0.5, v.h * 0.42);
    if (cat.visible) consider(cat, cat.x, cat.y - cat.z - 3, 3.5);
    for (const rb of robins) if (rb.state !== R_ROOST) consider(rb, rb.x, rb.y - rb.z - 2.5, 2.5);
    for (const d of ducks) consider(d, d.x, d.y - 1.5, d.len * 0.45);
    for (const b of butterflies) if (b.state !== BF_HIDDEN && b.alpha > 0.4) consider(b, b.x, b.y - b.z, 3);
    for (const d of dragonflies) if (d.state !== DF_HIDDEN && d.alpha > 0.4) consider(d, d.x, d.y - d.z, 4);
    const best = pk.best;
    pk.best = null;
    return best;
  }

  /** Cheap head-count of what is out and about (UI / debug). */
  const censusOut = { villagersOut: 0, villagers: 0, butterflies: 0, dragonflies: 0, ducks: 0, robins: 0, birds: 0, moths: 0 };
  function census() {
    let vo = 0, bf = 0, df = 0, rb = 0, mo = 0;
    for (const v of villagers) if (v.visible) vo++;
    for (const b of butterflies) if (b.state !== BF_HIDDEN) bf++;
    for (const d of dragonflies) if (d.state !== DF_HIDDEN) df++;
    for (const r of robins) if (r.state !== R_ROOST) rb++;
    for (const m of lamps) if (m.on > 0.5) mo += m.n;
    censusOut.villagersOut = vo; censusOut.villagers = villagers.length; censusOut.butterflies = bf; censusOut.dragonflies = df;
    censusOut.ducks = ducks.length; censusOut.robins = rb; censusOut.birds = flock.on ? flock.n : 0; censusOut.moths = mo;
    return censusOut;
  }

  // =====================================================================
  // Public API
  // Contract: init, update, collect, drawShadows, drawAir, pick.
  // Additions:
  //   villagers, butterflies, ducks, robins, dragonflies, cat — the creature
  //     objects (read-only; each has x, y, z, name, kind, activity, description)
  //   pois — the places villagers visit ({kind, x, y, label, …}; read-only)
  //   census() → {villagersOut, villagers, butterflies, dragonflies, ducks, robins, birds, moths}
  //   debug.nav (bool) — draw the walk graph and points of interest in drawAir
  //   navStats() → {nodes, edges, pois: {kind: count}}
  //   event 'lifeEvent' {kind, text, ref} when Bram reaches the hive: kind 'beekeeper' for a
  //     check-up ('… is checking on the hive'), 'harvest' when he comes to take the full supers off
  // =====================================================================
  const Life = (BH.Life = {
    init, update, collect, drawShadows, drawAir, pick,
    villagers, butterflies, ducks, robins, dragonflies, cat, pois,
    census,
    debug: {
      nav: false,
      /** Send villager `i` straight to the nearest free errand of `kind` (testing / demos). */
      send(i, kind) {
        const v = villagers[i], p = v && pickPoi(v, kind);
        if (!p || !ERRANDS[kind]) return false;
        teleportToErrand(v, p, 1);
        return v.activity;
      },
      /** Send a flock over the current view now. */
      flock() { launchFlock(); return flock.n; },
    },
    navStats() {
      const counts = {};
      for (const k in poiByKind) counts[k] = poiByKind[k].length;
      return { nodes: nav.n, edges: nav.adj ? nav.adj.length / 2 : 0, pois: counts };
    },
  });
})();
