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
  HIDDEN = 19, PIPE = 20, CRACK = 21, GATE = 22, FAKE = 23;
const F_SOL = 1, F_ONE = 2, F_SLOPE = 4, F_HURT = 8, F_LIQ = 16, F_DYN = 32;
const TF = new Uint8Array(32);
for (const t of [SOLID, BRICK, BOX, USED, HARD, ICE, CONVR, CONVL, PIPE, CRACK]) TF[t] = F_SOL;
TF[ONEWAY] = F_ONE; TF[LEAF] = F_ONE | F_DYN; TF[SLR] = TF[SLL] = F_SLOPE; TF[SPIKE] = TF[SPIKED] = F_HURT;
TF[WATER] = F_LIQ; TF[LAVA] = F_LIQ | F_HURT; TF[PHA] = TF[PHB] = F_DYN; TF[GATE] = F_DYN;

// flow layer: wind / water currents
const FL_UP = 1, FL_RIGHT = 2, FL_LEFT = 3, FL_DOWN = 4;

// Blueprint legend. value: number → tile | ['f',dir] → flow | ['box',item] | ['ent',type,opts] | ['coin',n]
const LEG = {
  '.': AIR, ' ': AIR, '#': SOLID, 'B': BRICK, 'X': HARD, 'I': ICE, '=': ONEWAY, '/': SLR, '\\': SLL,
  '^': SPIKE, 'v': SPIKED, 'w': WATER, 'L': LAVA, '}': CONVR, '{': CONVL, '1': PHA, '2': PHB, 'l': LEAF,
  '%': CRACK, '|': GATE, '&': FAKE, 'p': PIPE,
  'u': ['f', FL_UP], ')': ['f', FL_RIGHT], '(': ['f', FL_LEFT], ',': ['f', FL_DOWN],
  '?': ['box', 'coin'], 'M': ['box', 'auto'], '5': ['box', 'plasma'], '6': ['box', 'frost'], '7': ['box', 'cloak'],
  '8': ['box', 'over'], '9': ['box', 'multi'], 'h': ['hid', 'coin'], 'H': ['hid', 'berry'],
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
};

// ---------------------------------------------------------------- stage registry
const STAGES = {};           // id → blueprint
const STAGE_IDS = [];
for (let w = 1; w <= 8; w++) for (let s = 1; s <= 4; s++) STAGE_IDS.push(w + '-' + s);
function stage(id, def) { def.id = id; def.world = +id[0]; def.num = +id[2]; STAGES[id] = def; }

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
    boxes: {}, ents: [], areas: [], start: null, arena: null, relics: 0,
  };
  let ox = 0, eid = 1; const soak = [];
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
        else add(t, c, r, o ? { ...o } : null);
      }
      if (s.keys.arena) L.arena = { x0: (ox + sx) * T, x1: (ox + sx + s.w) * T, y0: Math.max(top, 0) * T, y1: H * T };
      if (A.stack) sy += s.h; else sx += s.w;
    }
    ox += A.w;
    const gp = gaps[blocks.indexOf(A)]; for (let r = 0; r < H; r++) for (let c = 0; c < gp; c++) L.tiles[r * Wd + ox + c] = SOLID;
    ox += gp; area.r = gp ? (ox - gp / 2) * T : 1e9; area.l = L.areas.length > 1 ? L.areas[L.areas.length - 2].r : -1e9;   // which area owns a column
  }
  if (errs.length) throw new Error(errs.join('\n'));
  // cells holding coins/entities/flow inherit water or lava when surrounded by it
  for (const LQ of [WATER, LAVA]) for (let go = 1; go;) { go = 0; for (const i of soak) if (L.tiles[i] === AIR) { let n = 0; for (const d of [-1, 1, -Wd, Wd]) if (L.tiles[i + d] === LQ) n++; if (n >= 2) { L.tiles[i] = LQ; go = 1; } } }
  // a small pocket whose only openings are false walls becomes part of them, so what it hides stays hidden (FAKE behaves like air)
  const seenP = new Uint8Array(Wd * H), keep = new Set(L.ents.filter(e => ['start', 'pipe', 'door', 'goal'].includes(e.t)).flatMap(e => [Math.floor((e.y + e.h / 2) / T) * Wd + Math.floor((e.x + e.w / 2) / T), (Math.floor(e.y / T) - 1) * Wd + Math.floor((e.x + e.w / 2) / T)]));
  for (let s = 0; s < Wd * H; s++) if (L.tiles[s] === AIR && !seenP[s]) { const q = [s], cells = []; let fk = 0, open = 0; seenP[s] = 1; while (q.length) { const i = q.pop(), c = i % Wd, r = (i / Wd) | 0; cells.push(i); if (keep.has(i) || r === 0 || r === H - 1) open = 1; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const C = c + a, R = r + b; if (C < 0 || R < 0 || C >= Wd || R >= H) { open = 1; continue; } const j = R * Wd + C, t = L.tiles[j]; if (t === FAKE) fk = 1; else if (t === AIR) { if (!seenP[j]) { seenP[j] = 1; q.push(j); } } else if (!(TF[t] & F_SOL)) open = 1; } } if (fk && !open && cells.length <= 60) for (const i of cells) L.tiles[i] = FAKE; }
  const st = L.ents.find(e => e.t === 'start'); if (!st) throw new Error(id + ': no start @');
  L.start = { x: st.x, y: st.y };
  L.ents = L.ents.filter(e => e.t !== 'start');
  L.ents.filter(e => e.t === 'relic').sort((a, b) => a.x - b.x).forEach((e, i) => e.i = i);
  L.relics = L.ents.filter(e => e.t === 'relic').length;
  L.eid = eid;
  return L;
}
