// ============================================================================
// EMBERTAIL — sim/core.js : constants, tiles, math, blueprint compiler
// Everything under src/sim and src/levels is DOM-free and deterministic: the
// browser game and the headless solver run exactly the same code.
// ============================================================================
const T = 16, HZ = 120, DT = 1 / HZ, EPS = 0.01;
const IN = { L: 1, R: 2, U: 4, D: 8, J: 16, A: 32, F: 64 };          // input bits
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sgn = v => v > 0 ? 1 : v < 0 ? -1 : 0;
const toward = (v, t, d) => v < t ? Math.min(v + d, t) : Math.max(v - d, t);
const TAU = Math.PI * 2;

// Tunable movement constants (units: world px, T=16 per tile, seconds)
const PH = {
  run: 124, sprint: 180, acc: 1050, sprAcc: 330, air: 860, skid: 1800, fric: 1350, airFric: 520,
  jump: 324, jumpRun: 26, gUp: 760, gDn: 1130, gCut: 2500, hang: .55, fall: 350,
  coy: .10, buf: .13, corner: 6,
  slide: 60, wallVx: 174, wallVy: 308, wallLock: .14, wallCoy: .10,
  dash: 335, dashT: .15, dashCd: .30,
  pound: 470, poundWind: .11,
  stomp: 262, stompHi: 345,
  spring: 430, springHi: 505,
  swimG: 260, swimFall: 78, swimRun: 98, swimSprint: 138, stroke: 158, strokeCd: .16,
  glide: 46, jet: 318,
};

// ---------------------------------------------------------------- tiles
const AIR = 0, SOLID = 1, BRICK = 2, BOX = 3, USED = 4, HARD = 5, ICE = 6, ONEWAY = 7, SLR = 8, SLL = 9,
  SPIKE = 10, SPIKED = 11, WATER = 12, LAVA = 13, CONVR = 14, CONVL = 15, PHA = 16, PHB = 17, LEAF = 18,
  HIDDEN = 19, PIPE = 20, CRACK = 21, GATE = 22, FAKE = 23, QSAND = 24, LOCK = 25, BARS = 26;
const F_SOL = 1, F_ONE = 2, F_SLOPE = 4, F_HURT = 8, F_LIQ = 16, F_DYN = 32;
const TF = new Uint8Array(32);
for (const t of [SOLID, BRICK, BOX, USED, HARD, ICE, CONVR, CONVL, PIPE, CRACK, LOCK, BARS]) TF[t] = F_SOL;
TF[ONEWAY] = F_ONE; TF[LEAF] = F_ONE | F_DYN; TF[SLR] = TF[SLL] = F_SLOPE; TF[SPIKE] = TF[SPIKED] = F_HURT;
TF[WATER] = TF[QSAND] = F_LIQ; TF[LAVA] = F_LIQ | F_HURT; TF[PHA] = TF[PHB] = F_DYN; TF[GATE] = F_DYN;

// flow layer: wind / water currents, and the two kinds of odd gravity (5 = weak, 6 = upside down)
const FL_UP = 1, FL_RIGHT = 2, FL_LEFT = 3, FL_DOWN = 4, FL_LOW = 5, FL_ANTI = 6;

// Blueprint legend. value: number → tile | ['f',dir] → flow | ['box',item] | ['ent',type,opts] | ['coin',n]
const LEG = {
  '.': AIR, ' ': AIR, '#': SOLID, 'B': BRICK, 'X': HARD, 'I': ICE, '=': ONEWAY, '/': SLR, '\\': SLL,
  '^': SPIKE, 'v': SPIKED, 'w': WATER, 'L': LAVA, '}': CONVR, '{': CONVL, '1': PHA, '2': PHB, 'l': LEAF,
  '%': CRACK, '|': GATE, '&': FAKE, 'p': PIPE, '~': QSAND, 'U': LOCK,
  'u': ['f', FL_UP], ')': ['f', FL_RIGHT], '(': ['f', FL_LEFT], ',': ['f', FL_DOWN], ';': ['f', FL_LOW], ':': ['f', FL_ANTI],
  '?': ['box', 'coin'], 'M': ['box', 'auto'], '5': ['box', 'plasma'], '6': ['box', 'frost'], '7': ['box', 'cloak'],
  '8': ['box', 'over'], '9': ['box', 'multi'], '3': ['box', 'volt'], '4': ['box', 'terra'], '0': ['box', 'tide'], '"': ['box', 'echo'], 'h': ['hid', 'coin'], 'H': ['hid', 'berry'],
  'o': ['coin', 1], '$': ['coin', 2],
  '@': ['ent', 'start'], 'C': ['ent', 'check'], 'G': ['ent', 'goal'], 'S': ['ent', 'goal', { secret: 1 }], '*': ['ent', 'relic'],
  '+': ['ent', 'item', { k: 'berry', still: 1 }], 'T': ['ent', 'lamp'],
  'g': ['ent', 'grub'], 'k': ['ent', 'roller'], 'f': ['ent', 'flit'], 'F': ['ent', 'flit', { ax: 0, ay: 2.5 }],
  's': ['ent', 'burr'], 'j': ['ent', 'hopper'], 'd': ['ent', 'diver'], 'a': ['ent', 'spitter'], 'q': ['ent', 'ram'],
  'z': ['ent', 'shade'], 'x': ['ent', 'fish'], 'J': ['ent', 'jelly'], 'm': ['ent', 'crusher'], 'R': ['ent', 'chain'],
  'W': ['ent', 'gear'], 'N': ['ent', 'saw'], 'V': ['ent', 'pendulum'], 'K': ['ent', 'skipper'], 'A': ['ent', 'cannon'],
  'Z': ['ent', 'laser'], 'i': ['ent', 'icicle'], 'b': ['ent', 'bud'], 'Y': ['ent', 'spring'], 'O': ['ent', 'orb'],
  'Q': ['ent', 'launcher'], '-': ['ent', 'plat', { dx: 5 }], '!': ['ent', 'plat', { dy: -5 }], 'c': ['ent', 'crumble'],
  'P': ['ent', 'pipe'], 'D': ['ent', 'door'],
  'e': ['ent', 'hook'], 'E': ['ent', 'portal'], 'n': ['ent', 'key'], 't': ['ent', 'brazier'], "'": ['ent', 'bars'], 'r': ['ent', 'balloon'], 'y': ['ent', 'barrel'],
  '>': ['ent', 'boost', { d: 1 }], '<': ['ent', 'boost', { d: -1 }], '_': ['ent', 'rail', { k: 0 }], ']': ['ent', 'rail', { k: 1 }], '[': ['ent', 'rail', { k: -1 }],
};

// ---------------------------------------------------------------- stage registry
const STAGES = {};           // id → blueprint
const STAGE_IDS = [];         // the order is part of the save-code format: only ever append
const WORLDS = 16, DEEPW = 8; // worlds 1-8: 4 stages on the surface + 4 in the Depths below (n 5-8, shown as B1-B4) · worlds 9-16: 8 stages
for (let w = 1; w <= DEEPW; w++) for (let s = 1; s <= 4; s++) STAGE_IDS.push(w + '-' + s);
for (let w = 1; w <= DEEPW; w++) for (let s = 5; s <= 8; s++) STAGE_IDS.push(w + '-' + s);
for (let w = DEEPW + 1; w <= WORLDS; w++) for (let s = 1; s <= 8; s++) STAGE_IDS.push(w + '-' + s);
const wOf = id => +String(id).split('-')[0], nOf = id => +String(id).split('-')[1], isDeep = id => wOf(id) <= DEEPW && nOf(id) > 4;
const stageLabel = id => isDeep(id) ? wOf(id) + '-B' + (nOf(id) - 4) : id;
const stagesIn = (w, deep) => STAGE_IDS.filter(id => wOf(id) === w && (deep === undefined || isDeep(id) === !!deep));
// where a cleared stage leads: the first entry is the main road
function nextOf(id) {
  const w = wOf(id), n = nOf(id), o = []; if (w <= DEEPW) { if (n < 4) o.push(w + '-' + (n + 1)); else if (n === 4) { o.push(w + 1 + '-1', w + '-5'); } else if (n < 8) o.push(w + '-' + (n + 1)); }
  else if (n < 8) o.push(w + '-' + (n + 1)); else if (w < WORLDS) o.push(w + 1 + '-1'); return o;
}
function stage(id, def) { def.id = id; def.world = wOf(id); def.num = nOf(id); STAGES[id] = def; }
const LETTERS = {};           // id → five [tile x, tile y]: the E·M·B·E·R letters, laid along the proven route by tools/par.mjs

// Compile a blueprint into {w,h,tiles,coins,flow,boxes,ents(templates),areas,start,...}
function compileStage(id) {
  const D = STAGES[id]; if (!D) throw new Error('no stage ' + id);
  const areasIn = [{ name: 'main', def: D, segs: D.main, stack: D.stack }];
  for (const n in D.rooms || {}) { const r = D.rooms[n]; areasIn.push({ name: n, def: r, segs: r.main, stack: r.stack }); }
  const errs = [], blocks = [];
  for (const A of areasIn) {
    const fill = A.def.fill || '.';
    const segs = A.segs.map((sg, si) => {
      const [txt, keys] = Array.isArray(sg) ? sg : [sg, null];
      const rows = txt.split('\n'); while (rows.length && !rows[0].trim()) rows.shift(); while (rows.length && !rows[rows.length - 1].trim()) rows.pop();
      const w = Math.max(...rows.map(r => r.length));
      rows.forEach((r, i) => {
        if (r.length < w) { if (i >= rows.length - 2) errs.push(`${id}/${A.name} seg ${si} row ${i}: length ${r.length} != ${w}`); rows[i] = r.padEnd(w, '.'); }
      });
      return { rows, w, h: rows.length, keys: keys || {} };
    });
    if (A.stack) {
      A.w = Math.max(...segs.map(s => s.w)); A.h = segs.reduce((a, s) => a + s.h, 0);
      segs.forEach((s, i) => { if (s.w !== A.w) errs.push(`${id}/${A.name} stacked seg ${i}: width ${s.w} != ${A.w}`); });
    } else {
      A.w = segs.reduce((a, s) => a + s.w, 0); A.h = Math.max(A.def.h || 0, ...segs.map(s => s.h));
    }
    A.list = segs; A.fill = fill; blocks.push(A);
  }
  if (errs.length) throw new Error(errs.join('\n'));
  // rooms sit side by side in one grid; the rock between them is wide enough that a narrow room never shows its neighbour
  const H = Math.max(...blocks.map(b => b.h)), side = b => Math.max(2, Math.ceil((36 - b.w) / 2)), gaps = blocks.map((b, i) => i < blocks.length - 1 ? 2 * Math.max(side(b), side(blocks[i + 1])) : 0);
  const Wd = blocks.reduce((a, b, i) => a + b.w + gaps[i], 0);
  const L = {
    id, def: D, w: Wd, h: H, tiles: new Uint8Array(Wd * H), coins: new Uint8Array(Wd * H), flow: new Uint8Array(Wd * H),
    boxes: {}, ents: [], areas: [], start: null, arena: null, relics: 0, br: {}, keys: 0,
  };
  let ox = 0, eid = 1; const soak = [], rails = [];
  const add = (type, c, r, o) => {
    const df = EN[type]; if (!df) throw new Error(`${id}: unknown entity ${type}`);
    const e = { t: type, id: eid++, x: c * T, y: r * T, w: df.w || T, h: df.h || T, vx: 0, vy: 0, dir: -1, st: 0, tm: 0, ...(o || {}) };
    e.x = c * T + T / 2 - e.w / 2; e.y = (r + 1) * T - e.h;
    if (o && o.ox) e.x += o.ox * T; if (o && o.oy) e.y += o.oy * T;
    if (df.make) df.make(e, L, c, r, add); e.px = e.x; e.py = e.y; L.ents.push(e); return e;
  };
  for (const A of blocks) {
    const oy = H - A.h;                                               // areas are bottom aligned
    for (let r = 0; r < oy; r++) for (let c = 0; c < A.w; c++) L.tiles[r * Wd + ox + c] = A.fill === '#' ? SOLID : AIR;
    const area = { name: A.name, x0: ox * T, x1: (ox + A.w) * T, y0: oy * T, y1: H * T, def: A.def }; L.areas.push(area);
    let sx = 0, sy = A.stack ? 0 : null;
    for (const s of A.list) {
      const top = A.stack ? oy + sy : H - s.h;
      if (!A.stack) for (let r = oy; r < top; r++) for (let c = 0; c < s.w; c++) L.tiles[r * Wd + ox + sx + c] = A.fill === '#' ? SOLID : AIR;
      const ents = [];
      for (let r = 0; r < s.h; r++) for (let c = 0; c < s.w; c++) {
        const ch = s.rows[r][c], C = ox + sx + c, R = top + r, i = R * Wd + C;
        let v = s.keys[ch] !== undefined ? s.keys[ch] : LEG[ch];
        if (v === undefined) { errs.push(`${id}/${A.name}: unknown char '${ch}' at seg col ${c} row ${r}`); continue; }
        if (typeof v === 'number') { L.tiles[i] = v; continue; }
        if (!['f', 'box', 'hid', 'coin', 'ent'].includes(v[0])) v = ['ent', v[0], v[1]];
        // inherit surrounding liquid so entities can be placed inside water
        const under = () => soak.push(i);
        if (v[0] === 'f') { L.flow[i] = v[1]; under(); }
        else if (v[0] === 'box') { L.tiles[i] = BOX; L.boxes[i] = v[1]; }
        else if (v[0] === 'hid') { L.tiles[i] = HIDDEN; L.boxes[i] = v[1]; }
        else if (v[0] === 'coin') { L.coins[i] = v[1]; under(); }
        else { under(); ents.push([v[1], C, R, v[2]]); }
      }
      // merge horizontal runs of crumble tiles
      for (let k = 0; k < ents.length; k++) {
        const [t, c, r, o] = ents[k];
        if (t === 'crumble') { let n = 1; while (k + 1 < ents.length && ents[k + 1][0] === 'crumble' && ents[k + 1][2] === r && ents[k + 1][1] === c + n && n < 3) { n++; k++; } add(t, c, r, { n, ...(o || {}) }); }
        else if (t === 'rail') rails.push([c, r, o]);
        else add(t, c, r, o ? { ...o } : null);
      }
      // rail characters join into rails: '_' flat, ']' rising, '[' falling, all drawn along the bottom of their cells
      const RS = rails.splice(0).map(([c, r, o]) => o.pts ? { p: o.pts.map(q => [c + q[0], r + 1 + q[1]]), o } : { p: o.k > 0 ? [[c, r + 1], [c + 1, r]] : o.k < 0 ? [[c, r], [c + 1, r + 1]] : [[c, r + 1], [c + 1, r + 1]], o }).sort((a, b) => a.p[0][0] - b.p[0][0]);
      for (const s of RS) { if (s.used) continue; for (let go = 1; go;) { go = 0; const e = s.p[s.p.length - 1], q = RS.find(z => z !== s && !z.used && z.p[0][0] === e[0] && z.p[0][1] === e[1]); if (q) { q.used = 1; s.p.push(...q.p.slice(1)); go = 1; } } }
      for (const s of RS) if (!s.used) { const p = s.p.filter((q, i, a) => !i || i === a.length - 1 || (q[1] - a[i - 1][1]) * (a[i + 1][0] - q[0]) !== (a[i + 1][1] - q[1]) * (q[0] - a[i - 1][0])), e = add('rail', Math.floor(p[0][0]), Math.floor(p[0][1]), {}); e.pts = p.map(q => [q[0] * T, q[1] * T]); e.x = e.px = p[0][0] * T; e.w = (p[p.length - 1][0] - p[0][0]) * T; const ys = e.pts.map(q => q[1]); e.y = e.py = Math.min(...ys); e.h = Math.max(...ys) - e.y + 2; e.wake = e.w / 2 + 26 * T; }
      if (s.keys.arena) L.arena = { x0: (ox + sx) * T, x1: (ox + sx + s.w) * T, y0: Math.max(top, 0) * T, y1: H * T };
      if (A.stack) sy += s.h; else sx += s.w;
    }
    const gv = A.def.grav || (A.name === 'main' ? D.grav : 0); if (gv) for (let r = 0; r < H; r++) for (let c = 0; c < A.w; c++) { const i = r * Wd + ox + c; if (!L.flow[i]) L.flow[i] = gv === 'anti' ? FL_ANTI : FL_LOW; }   // a whole room of odd gravity
    ox += A.w;
    const gp = gaps[blocks.indexOf(A)]; for (let r = 0; r < H; r++) for (let c = 0; c < gp; c++) L.tiles[r * Wd + ox + c] = SOLID;
    ox += gp; area.r = gp ? (ox - gp / 2) * T : 1e9; area.l = L.areas.length > 1 ? L.areas[L.areas.length - 2].r : -1e9;   // which area owns a column
  }
  if (errs.length) throw new Error(errs.join('\n'));
  // cells holding coins/entities/flow inherit water or lava when surrounded by it
  for (const LQ of [WATER, LAVA, QSAND]) for (let go = 1; go;) { go = 0; for (const i of soak) if (L.tiles[i] === AIR) { let n = 0; for (const d of [-1, 1, -Wd, Wd]) if (L.tiles[i + d] === LQ) n++; if (n >= 2) { L.tiles[i] = LQ; go = 1; } } }
  for (const G of [FL_LOW, FL_ANTI]) for (let go = 1; go;) { go = 0; for (const i of soak) if (!L.flow[i]) { let n = 0; for (const d of [-1, 1, -Wd, Wd]) if (L.flow[i + d] === G) n++; if (n >= 2) { L.flow[i] = G; go = 1; } } }   // …and odd gravity likewise
  { const thin = []; for (let i = Wd; i < Wd * (H - 1); i++) if (!L.flow[i] && ([ONEWAY, LEAF, PHA, PHB, SPIKE, SPIKED, HIDDEN].includes(L.tiles[i]) || isSlope(L.tiles[i]))) thin.push(i); for (const G of [FL_LOW, FL_ANTI]) for (let go = 1; go;) { go = 0; for (const i of thin) if (!L.flow[i]) { let n = 0; for (const d of [-1, 1, -Wd, Wd]) if (L.flow[i + d] === G) n++; if (n >= 2) { L.flow[i] = G; go = 1; } } } }   // thin ledges and slopes in the middle of it, too
  // a small pocket whose only openings are false walls becomes part of them, so what it hides stays hidden (FAKE behaves like air)
  const seenP = new Uint8Array(Wd * H), keep = new Set(L.ents.filter(e => ['start', 'pipe', 'door', 'goal', 'portal'].includes(e.t)).flatMap(e => [Math.floor((e.y + e.h / 2) / T) * Wd + Math.floor((e.x + e.w / 2) / T), (Math.floor(e.y / T) - 1) * Wd + Math.floor((e.x + e.w / 2) / T)]));
  for (let s = 0; s < Wd * H; s++) if (L.tiles[s] === AIR && !seenP[s]) { const q = [s], cells = []; let fk = 0, open = 0; seenP[s] = 1; while (q.length) { const i = q.pop(), c = i % Wd, r = (i / Wd) | 0; cells.push(i); if (keep.has(i) || r === 0 || r === H - 1) open = 1; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const C = c + a, R = r + b; if (C < 0 || R < 0 || C >= Wd || R >= H) { open = 1; continue; } const j = R * Wd + C, t = L.tiles[j]; if (t === FAKE) fk = 1; else if (t === AIR) { if (!seenP[j]) { seenP[j] = 1; q.push(j); } } else if (!(TF[t] & F_SOL)) open = 1; } } if (fk && !open && cells.length <= 60) { for (const i of cells) L.tiles[i] = FAKE; (L.pockets ||= []).push([s % Wd, (s / Wd) | 0, cells.length]); } }
  const st = L.ents.find(e => e.t === 'start'); if (!st) throw new Error(id + ': no start @');
  L.start = { x: st.x, y: st.y };
  L.ents = L.ents.filter(e => e.t !== 'start');
  L.ents.filter(e => e.t === 'relic').sort((a, b) => a.x - b.x).forEach((e, i) => e.i = i);
  L.relics = L.ents.filter(e => e.t === 'relic').length;
  L.ents.filter(e => e.t === 'key').forEach((e, i) => { e.i = i; L.keys++; });
  for (const e of L.ents) if (EN[e.t].walker && e.h > T) { const r = Math.floor((e.y + e.h - 1) / T); if (L.flow[r * Wd + Math.floor((e.x + e.w / 2) / T)] === FL_ANTI) e.y = e.py = r * T; }      // a tall walker in upside-down gravity hangs from the ceiling of its cell, not into it
  for (const e of L.ents) if (e.t === 'brazier') L.br[e.g] = (L.br[e.g] || 0) + 1;
  if (LETTERS[id]) LETTERS[id].forEach((p, i) => { const e = { t: 'letter', id: -1 - i, x: p[0] * T - 6, y: p[1] * T - 6, w: 12, h: 12, vx: 0, vy: 0, dir: 1, st: 0, tm: 0, i }; e.px = e.x; e.py = e.y; L.ents.push(e); });
  L.eid = eid;
  return L;
}
