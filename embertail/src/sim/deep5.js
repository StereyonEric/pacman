// ============================================================================
// sim/deep5.js : the Midnight Trench below world 5
//   EN.angler      a light that sways … and bites. Verb: LUNGE
//   bossLumen2     LADY LUMEN'S SHADOW: she cannot bear a lit lamp, you need every lamp lit
// Cheat sheet for level authors and artists: docs/land_trench.md
// ============================================================================
// ---------------------------------------------------------------- ANGLER
// lurk (lure sways) → coil (lure stands still and flares, aim locks .3 s before the end) → lunge in a dead straight line → stunned if it hit rock → glide home
// rg sight in tiles · len lunge in tiles · sp px/s · warn tell in seconds · rest seconds between two lunges · ax 'x'|'y' lunges along one axis only · d first facing · ph sway phase
const angClear = (W, x0, y0, x1, y1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 7)); for (let k = 1; k < n; k++) if (!freeAt(W, x0 + (x1 - x0) * k / n - 1, y0 + (y1 - y0) * k / n - 1, 2, 2)) return 0; return 1; };
const angWet = (W, e, x, y) => !e.wet || liqAt(W, x + e.w / 2, y + 3) === WATER;       // one that was born in water never leaves it
const anglerLure = (W, e) => { const a = foeT(W, e) * 2.5 + (e.ph || 0), s = e.st === 0 ? Math.sin(a) : 0; return [e.x + e.w / 2 + e.dir * (14 + (e.st === 2 ? -5 : 0)) + s * 6, e.y - 7 + Math.abs(s) * 2.5]; };   // where its light hangs
EN.angler = {
  kind: 'foe', dyn: 1, w: 20, h: 15, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 250,
  make(e, L, c, r) { e.rg = e.rg || 7; e.len = e.len || 6.5; e.sp = e.sp || 245; e.warn = Math.max(.45, e.warn || .7); e.rest = e.rest === undefined ? 1.3 : e.rest; e.dir = e.d || e.dir; e.ph = e.ph === undefined ? e.id * .9 % 6 : e.ph; e.bx = e.x; e.by = e.y; e.lx = e.dir; e.ly = 0; e.tm = 9; e.wet = -1; },
  init(W, e) { if (e.wet < 0) e.wet = liqAt(W, e.x + 10, e.y + 8) === WATER ? 1 : 0; if (e.st === 1 || e.st === 2) { e.st = 4; e.tm = 0; } },
  upd(W, e, P) {
    if ((e.fo || 0) !== (e.f0 || 0)) { e.f0 = e.fo; if (e.st === 1 || e.st === 2) { e.st = 4; e.tm = 0; } }      // thawed: no bite out of the ice without a new tell
    e.tm += DT; const cx = e.x + 10, cy = e.y + 7.5, dx = P.x + 5 - cx, dy = P.y + 7.5 - cy, d = Math.hypot(dx, dy) || 1;
    if (e.st === 0) {
      const y = e.by + Math.sin(foeT(W, e) * 1.7 + e.ph) * 2.5; e.vy = (y - e.y) / DT; e.vx = 0; e.y = y; if (d < e.rg * T * 1.4) e.dir = dx < 0 ? -1 : 1;
      if (e.tm > e.rest && d < e.rg * T && P.st === 'play' && !(P.inv > 0) && (!e.wet || P.swim) && (e.ax === 'x' ? Math.abs(dy) < 13 : e.ax === 'y' ? Math.abs(dx) < 13 : 1) && angClear(W, cx, cy, P.x + 5, P.y + 7.5)) { e.st = 1; e.tm = 0; e.vy = 0; emit(W, 'screech', cx, cy); }
    } else if (e.st === 1) {
      if (e.tm < e.warn - .3) { e.lx = e.ax === 'y' ? 0 : e.ax === 'x' ? sgn(dx) || 1 : dx / d; e.ly = e.ax === 'x' ? 0 : e.ax === 'y' ? sgn(dy) || 1 : dy / d; if (Math.abs(e.lx) > .2) e.dir = sgn(e.lx); }
      const bx = -e.lx * 16 * DT, by = -e.ly * 16 * DT; if (freeAt(W, e.x + bx, e.y + by, 20, 15) && angWet(W, e, e.x + bx, e.y + by)) { e.x += bx; e.y += by; }
      if (e.tm > e.warn) { e.st = 2; e.tm = 0; e.go = 0; emit(W, 'spit', cx, cy); }
    } else if (e.st === 2) {
      const v = Math.min(e.sp, 90 + e.tm * 1500); e.vx = e.lx * v; e.vy = e.ly * v; e.go += v * DT; const ny = e.y + e.vy * DT;
      if (!angWet(W, e, e.x + e.vx * DT, ny)) { e.st = 4; e.tm = 0; }                                         // jaws snap at the surface
      else if (moveX(W, e, e.vx * DT) || e.vy && moveY(W, e, e.vy * DT, 1)) { e.st = 3; e.tm = 0; emit(W, 'thud', cx + e.lx * 10, cy + e.ly * 8); }
      else if (e.go > e.len * T) { e.st = 4; e.tm = 0; }
      if (e.st !== 2) e.vx = e.vy = 0;
    } else if (e.st === 3) { if (e.tm > 1.1) { e.st = 4; e.tm = 0; } }
    else {
      const hx = e.bx - e.x, hy = e.by - e.y, h = Math.hypot(hx, hy); if (h < 2 || e.tm > 7) { e.st = 0; e.tm = 0; e.vx = e.vy = 0; if (h >= 2) { e.bx = e.x; e.by = e.y; } return; }   // no way back: this is home now
      const v = Math.min(48, e.tm * 60); e.vx = hx / h * v; e.vy = hy / h * v; moveX(W, e, e.vx * DT); moveY(W, e, e.vy * DT, 1); if (Math.abs(hx) > 4) e.dir = sgn(hx);
    }
  },
  contact(W, e, how, P) {
    if (how === 'over') return 0; const dx = P.x + 5 - e.x - 10, dy = P.y + 7.5 - e.y - 7.5, jaws = (e.st === 1 || e.st === 2) && dx * e.lx + dy * e.ly > .6 * Math.hypot(dx, dy);
    if (jaws && how === 'dash') { P.dashT = 0; P.vx = (sgn(dx) || -P.face) * 175; P.vy = -70; P.lock = .15; emit(W, 'clank', e.x + 10 + e.lx * 9, e.y + 7); if (e.st === 2) { e.st = 4; e.tm = 0; e.vx = e.vy = 0; } return 1; }   // teeth against a dash: both bounce off
    if (jaws && e.st === 2 && how !== 'touch') { hurt(W, 'angler', e.x + 10); return 1; }                          // feet first into open jaws is no stomp
    return e.st === 3 && how === 'touch' ? 1 : 0;
  },
};

// ============================================================================
// LADY LUMEN'S SHADOW (stage 5-8)
// She is nothing but shadow: you cannot hit her, and she cannot hold a lit lamp in the room. Lumen pods = braziers (dash through them).
// ALL pods burning at once = she has nowhere to hide and turns SOLID (st 12): hit her. Three looks tell everything:
//   FAINT (drifts, harmless, untouchable) · BLACK with burning eyes (charges, hurts) · LIT (solid, open)
//   B black swim    coils .85/.76/.68 s (height locks .3 s before), swims through walls and stones right across the room and blows out every pod ON THAT LINE:
//                   she charges at YOUR height, so choose the height. Phase 2 she comes back out of the wall (stain .8 s), phase 3 up out of the floor
//   S sip           glides to a burning pod and drinks it for 1.3 s. Dash into her meanwhile and she chokes: the pod stays lit and the light she coughs up lights another one
//   L false lights  (phase 2+) two or three swaying lights that behave like anglers: sway, stand still .55 s, bite. A dash pops them
//   G great breath  (phase 3) gills .9 s, then 2.4 s of current towards her jaws, burning pods go out one by one. Swim against it … or dash down her throat: everything comes back
// A pod nibbles .05 off her life bar while it burns, so the bar shows how close you are. e.h0 is her real health.
// ============================================================================
// the two perches are standing `plat`s, not `=`: a ledge TILE under water would be a pocket of air
ARENAS.bossLumen2 = [`
#............................#
#............................#
#............................#
#............................#
|............................|
|............................|
|...................B........|
|....P.................P.....|
|............................|
|.............XX.............|
|.............XX.............|
|.............XX.............|
##############################
##############################
##############################`, { arena: 1, B: ['bossLumen2'], P: ['plat', { n: 2, dx: 0, dy: 0 }] }];
const LSH_G = 'lsh', LSH_POD = [[7.5, 11], [21.5, 11], [14.5, 8], [5.5, 6], [23.5, 6]], LSH_SET = ['', [0, 1, 2], [1, 2, 3], [0, 2, 4]], LSH_TELL = [0, .85, .76, .68], LSH_PAT = ['', 'BBS', 'LSBBS', 'GBSLB'], LSH_GAP = [0, 1.5, 1.2, 1], LSH_NIB = .05, LSH_TIRE = 14;        // seconds after which a round has worn her out: no more drinking, and her wake no longer puts a flame out
const lshPods = W => W.ents.filter(o => o.t === 'brazier' && o.g === LSH_G && !o.dead);
const lshMouth = e => [e.x + 27 + e.dir * 22, e.y + 26];
function lshOut(W, o) { if (!o.st) return; o.st = 0; W.brn = { ...W.brn, [LSH_G]: Math.max(0, (W.brn && W.brn[LSH_G] || 0) - 1) }; emit(W, 'snuff', o.x + 8, o.y + 4); }
function lshShut(W, keep) { for (const o of lshPods(W)) if (o.id !== keep) { lshOut(W, o); o.dead = 1; emit(W, 'puff', o.x + 8, o.y + 9); } }
function lshBloom(W, e, pods) {                    // the pods open one after another, so there is always time for one of her moves
  e.ot += DT; if (e.ot < e.nx) return; const M = LSH_SET[e.ph].filter(i => !pods.some(o => o.i === i)); if (!M.length) return; const i = M[e.q++ % M.length], [c, r] = LSH_POD[i], A = arenaOf(W); e.nx = e.ot + LSH_GAP[e.ph];
  spawn(W, 'brazier', A.x0 + c * T, A.y0 + (r + 1) * T - 18, { g: LSH_G, i }); emit(W, 'regrow', A.x0 + c * T + 8, A.y0 + (r + 1) * T);
}
function lshDark(pods, px, py) { let g = null, bd = 1e9; for (const o of pods) if (!o.st) { const d = Math.abs(o.x + 8 - px) + Math.abs(o.y - py) * .5; if (d < bd) { bd = d; g = o; } } return g; }
function lshGo(W, e, cx, cy, sp, ac) { const A = arenaOf(W); e.vx = toward(e.vx, clamp((cx - e.x - 27) * 2.6, -sp, sp), ac * DT); e.vy = toward(e.vy, clamp((cy - e.y - 20) * 2.6, -sp, sp), ac * DT); e.x = clamp(e.x + e.vx * DT, A.x0 + 18, A.x1 - 18 - e.w); e.y = clamp(e.y + e.vy * DT, A.y0 + 30, A.y1 - 50 - e.h); }
function lshSt(e, st, tm) { e.st = st; e.tm = tm || 0; }
function lshDmg(W, e, n, x, y) { e.hp = e.h0; const d = bossDmg(W, e, n, x, y); e.h0 = e.hp; return d; }
function lshCough(W, e, n) {                       // the swallowed light leaps back into dark pods
  const [mx, my] = lshMouth(e), D = lshPods(W).filter(o => !o.st).sort((a, b) => Math.hypot(a.x - mx, a.y - my) - Math.hypot(b.x - mx, b.y - my)); for (let k = 0; k < n && k < D.length; k++) spawn(W, 'lshember', mx - 4, my - 4, { to: D[k].id, sx: mx - 4, sy: my - 4, tm: -k * .12 });
}
function lshChoke(W, e, P) {
  if (e.st !== 6 && e.st !== 10) return 0; const n = e.st === 10 ? 1 + (e.ate || 0) : 1; emit(W, 'crush', e.x + 27, e.y + 20); addCombo(W, 'kick', e.x + 27, e.y, 200, 6); lshCough(W, e, n); e.ate = 0; e.vx = (P.x + 5 < e.x + 27 ? 1 : -1) * 90; e.vy = -20; lshSt(e, 7); return 1;
}
EN.lshember = { kind: 'deco', w: 8, h: 8, upd(W, e) { e.tm += DT; const o = W.ents.find(q => q.id === e.to); if (!o) { e.dead = 1; return; } const k = clamp(e.tm / .55, 0, 1); e.x = lerp(e.sx, o.x + 4, k); e.y = lerp(e.sy, o.y + 2, k) - Math.sin(k * Math.PI) * 26; if (k >= 1) { e.dead = 1; lightUp(W, o); } } };
EN.lshlure = {                                     // a false light: floats to its place, sways, stands still, bites. st 0 float+sway · 1 flare · 2 bite
  kind: 'haz', w: 14, h: 14, m: 2, boss: 1,
  upd(W, e, P) {
    e.tm += DT; const cx = e.x + 7, cy = e.y + 7;
    if (e.st === 0) { const k = Math.min(1, e.tm / .8), s = k * k * (3 - 2 * k); e.x = lerp(e.sx, e.tx, s) + Math.sin(e.tm * 3.4 + e.k) * 7 * k; e.y = lerp(e.sy, e.ty, s); if (e.tm > e.wait) { e.st = 1; e.tm = 0; emit(W, 'screech', cx, cy); } }
    else if (e.st === 1) { if (e.tm < .22) { const dx = P.x + 5 - cx, dy = P.y + 8 - cy, d = Math.hypot(dx, dy) || 1; e.lx = dx / d; e.ly = dy / d; } if (e.tm > .55) { e.st = 2; e.tm = 0; } }
    else { e.x += e.lx * 225 * DT; e.y += e.ly * 225 * DT; if (e.tm > .75 || !freeAt(W, e.x + 4, e.y + 4, 6, 6)) { e.dead = 1; emit(W, 'puff', cx, cy); } }
  },
  hit(W, e, P) { if (e.st === 0 && e.tm < .8) return; if (P.dashT > 0 || P.over > 0) { e.dead = 1; emit(W, 'pop', e.x + 7, e.y + 7, { b: 1 }); return; } if (hurt(W, 'lure', e.x + 7)) e.dead = 1; },
  shot(W, e) { e.dead = 1; emit(W, 'pop', e.x + 7, e.y + 7, { b: 1 }); return 1; },
};
EN.bossLumen2 = {
  kind: 'boss', name: "Lady Lumen's Shadow", title: 'She Who Cannot Bear a Light', w: 54, h: 40, hp: 6,
  make(e, L) { e.wake = 60 * T; L.br[LSH_G] = 99; },        // (99: the group never counts as finished, so lamps can go out again)
  init(W) { lumFill(W, 0, 0); },
  upd(W, e, P) {
    const A = arenaOf(W);
    if (bossIdle(W, e)) { if (e.dying) { lshSt(e, 12, e.tm); e.y = Math.min(e.y + 12 * DT, A.y1 - 50 - e.h); for (const o of lshPods(W)) lightUp(W, o); } return; }
    e.tm += DT; const px = P.x + 5, py = P.y + 8, cx = e.x + 27, cy = e.y + 20, mid = (A.x0 + A.x1) / 2, ph = e.ph, F = A.y1 - 48;
    if (!e.in) { e.in = 1; e.h0 = e.hp; lshSt(e, 14); e.n = e.q = 0; e.ot = 0; e.nx = 9; emit(W, 'rumble', cx, F); }
    if (e.newPh) { e.newPh = 0; e.n = 0; if (P.hp < W.maxHp && !P.pow) spawn(W, 'item', mid - 7, A.y0 + 4 * T, { k: 'berry', still: 1 }); }
    const pods = lshPods(W), lit = pods.filter(o => o.st); if (e.st < 11) e.hp = e.h0 - lit.length * LSH_NIB;
    if (e.st < 11) lshBloom(W, e, pods);
    if (e.st < 11 && lit.length === LSH_SET[ph].length) {                                                                 // no shadow left to be: she turns solid
      lshSt(e, 11); e.vx = e.vy = 0; e.x = clamp(e.x, A.x0 + 20, A.x1 - 20 - e.w); e.y = clamp(e.y, A.y0 + 40, F - 6 - e.h); for (const o of W.ents) if (o.t === 'lshlure') { o.dead = 1; emit(W, 'puff', o.x + 7, o.y + 7); } emit(W, 'stone', e.x + 27, e.y + 20); emit(W, 'screech', e.x + 27, e.y); return;
    }
    if (e.st === 14) {                             // the sea comes back
      const r = LUM_BOT - Math.floor(e.tm / .13); if (r >= LUM_TOP && r !== e.row) { e.row = r; lumFill(W, 1, r); if (r % 3 === 0) emit(W, 'splash', mid + (r % 2 ? 90 : -90), (A.y0 / T + r) * T, { v: 160 }); }
      e.dir = faceP(e, P); lshGo(W, e, A.x1 - 110, A.y0 + 96, 60, 80); if (e.tm > 2.1) { lshSt(e, 0); e.nx = e.ot + .1; }
    } else if (e.st === 0) {                       // drifts, always near a dark pod she would like to keep dark
      e.dir = faceP(e, P); const g = lshDark(pods, px, py);
      lshGo(W, e, g ? g.x + 8 + (g.x + 8 < mid ? 58 : -58) : mid, (g ? g.y - 12 : cy) + Math.sin(W.t * 2) * 7, 100 + ph * 10, 260);
      if (e.tm > 1.15 - ph * .12) {
        let k = LSH_PAT[ph][e.n++ % LSH_PAT[ph].length]; if (k === 'S' && (!lit.length || e.ot > LSH_TIRE)) k = LSH_PAT[ph][e.n++ % LSH_PAT[ph].length]; if ((k === 'S' || k === 'G') && (!lit.length || e.ot > LSH_TIRE)) k = 'B'; e.vx = e.vy = 0;
        if (k === 'S') { let b = lit[0], q = 1e9; for (const o of lit) { const d = Math.hypot(o.x + 8 - cx, o.y - cy); if (d < q) { q = d; b = o; } } e.pd = b.id; lshSt(e, 5); emit(W, 'snort', cx, cy); }
        else if (k === 'L') { lshSt(e, 8); e.k = 0; emit(W, 'snort', cx, cy); } else if (k === 'G') { lshSt(e, 9); emit(W, 'rumble', cx, cy); } else if (Math.abs(cx - px) < 84) { lshSt(e, 3); e.rep = 1; e.x = px < mid ? A.x1 - 90 : A.x0 + 36; emit(W, 'puff', cx, cy); } else { lshSt(e, 1); e.rep = ph > 1 ? 1 : 0; emit(W, 'unstone', cx, cy); }          // too close to you for a run-up: she slips into the wall first
      }
    } else if (e.st === 1) {                       // coils: black, eyes burning
      if (e.tm < .1) e.dir = faceP(e, P); if (e.tm < LSH_TELL[ph] - .3) e.y = toward(e.y, py - 20, 150 * DT); e.x = clamp(e.x - e.dir * (Math.abs(cx - px) < 90 ? 95 : 22) * DT, A.x0 + 18, A.x1 - 18 - e.w); if (e.tm > LSH_TELL[ph]) { lshSt(e, 2); e.rx = e.dir; e.ry = 0; e.vx = e.vy = 0; emit(W, 'roar', cx, cy); }
    } else if (e.st === 2) {                       // black swim: through everything, and every flame on her way dies
      const v = Math.min(258 + ph * 12, 60 + e.tm * 1500); e.vx = e.rx * v; e.vy = e.ry * v; e.x += e.vx * DT; e.y += e.vy * DT; if (e.ot < LSH_TIRE) for (const o of lit) if (boxHit(e, o, 5)) lshOut(W, o);
      if (e.rx > 0 && e.x > A.x1 - 8 || e.rx < 0 && e.x + e.w < A.x0 + 8 || e.ry < 0 && e.y + e.h < A.y0 + 20) { lshSt(e, 3); e.vx = e.vy = 0; }
    } else if (e.st === 3) {                       // inside the wall
      if (e.tm > .45) { if (e.rep) { e.rep = 0; e.fl = ph === 3 ? 1 : 0; lshSt(e, 4); emit(W, 'crackle', e.fl ? px : cx, e.fl ? F : py); } else { const g = lshDark(pods, px, py); e.x = g ? g.x + 8 + (g.x + 8 < mid ? 58 : -58) - 27 : mid - 27; e.y = clamp(g ? g.y - 32 : e.y, A.y0 + 40, F - 6 - e.h); e.px = e.x; e.py = e.y; emit(W, 'unstone', e.x + 27, e.y + 20); lshSt(e, 0, -.5); } }   // …and seeps out again beside the dark lamp nearest to you
    } else if (e.st === 4) {                       // a stain spreads where she will come out: on the wall at your height, or on the floor below you
      if (e.fl) { if (e.tm < .5) e.x = clamp(toward(e.tm < .05 ? px - 27 : e.x, px - 27, 170 * DT), A.x0 + 16, A.x1 - 16 - e.w); e.y = F + 4; } else { if (e.tm < .5) e.y = toward(e.tm < .05 ? py - 20 : e.y, py - 20, 170 * DT); e.x = cx < mid ? A.x0 - 46 : A.x1 - 8; }
      if (e.tm > .82) { e.dir = e.fl ? faceP(e, P) : cx < mid ? 1 : -1; e.rx = e.fl ? 0 : e.dir; e.ry = e.fl ? -1 : 0; lshSt(e, 2); emit(W, 'roar', cx, cy); }
    } else if (e.st === 5) {                       // glides to a flame
      const o = lit.find(q => q.id === e.pd); if (!o) { lshSt(e, 0, .4); return; } const s = o.x + 8 < mid ? 1 : -1; lshGo(W, e, o.x + 8 + s * 34, o.y - 8, 105 + ph * 14, 420); e.dir = -s;
      if (Math.abs(cx - o.x - 8 - s * 34) < 7 && Math.abs(cy - o.y + 8) < 7 || e.tm > 3.5) { lshSt(e, 6); e.vx = e.vy = 0; emit(W, 'snort', cx, cy); }
    } else if (e.st === 6) {                       // and drinks it
      const o = lit.find(q => q.id === e.pd); if (!o) { lshSt(e, 0, .4); return; } if (e.tm > 1.5 - ph * .1) { lshOut(W, o); lshSt(e, 0, .1); }
    } else if (e.st === 7) { e.vx = toward(e.vx, 0, 80 * DT); e.x = clamp(e.x + e.vx * DT, A.x0 + 18, A.x1 - 18 - e.w); if (e.tm > 1.7) lshSt(e, 0); }        // coughing
    else if (e.st === 8) {                         // breathes out false lights
      const n = ph === 3 ? 3 : 2, [mx, my] = lshMouth(e); if (e.tm > .55 + e.k * .16 && e.k < n) {
        const a = (e.k + .5) / n * Math.PI + Math.PI, s = 92 + e.k * 8; let tx = clamp(px + Math.cos(a) * s, A.x0 + 26, A.x1 - 40), ty = clamp(py + Math.sin(a) * 62, A.y0 + 44, F - 30); if (Math.hypot(tx - px, ty - py) < 58) tx += tx < mid ? 70 : -70;
        spawn(W, 'lshlure', mx - 7, my - 7, { sx: mx - 7, sy: my - 7, tx: tx - 7, ty: ty - 7, wait: 1.5 + e.k * .6, k: e.k }); emit(W, 'spit', mx, my); e.k++;
      } if (e.tm > .55 + n * .16 + .3) lshSt(e, 0, -.4 - n * .6);
    } else if (e.st === 9) {                       // gills flare, she takes the middle of the room
      e.dir = faceP(e, P); lshGo(W, e, px < mid ? mid + 90 : mid - 90, A.y0 + 100, 130, 500); if (e.tm > .95) { lshSt(e, 10); e.ate = 0; e.vx = e.vy = 0; emit(W, 'roar', cx, cy); }
    } else if (e.st === 10) {                      // the great breath
      const [mx, my] = lshMouth(e), dx = mx - px, dy = my - py, d = Math.hypot(dx, dy) || 1, f = Math.min(1, e.tm / .5) * (42 + 42 * clamp(1 - d / 300, 0, 1)); if (Math.abs(dx) > 24) e.dir = faceP(e, P);
      if (P.st === 'play' && P.dashT <= 0) { const q = W.ch.anchor ? .45 : 1; P.wx = dx / d * f * q; if (!P.ground) P.vy += dy / d * 170 * q * DT; }
      if (e.tm > 1.05 * ((e.ate || 0) + 1) && lit.length) { let b = lit[0]; for (const o of lit) if (Math.hypot(o.x - cx, o.y - cy) < Math.hypot(b.x - cx, b.y - cy)) b = o; lshOut(W, b); e.ate = (e.ate || 0) + 1; }
      if (e.tm > 2.4) lshSt(e, 0, -.2);
    } else if (e.st === 11) { if (e.tm > .3) lshSt(e, 12); }
    else if (e.st === 12) {                        // SOLID
      e.y = toward(e.y, F - 14 - e.h, 26 * DT); if (e.tm > 4 - ph * .2) { lshSt(e, 13); e.pd = 0; emit(W, 'roar', cx, cy); }
    } else if (e.st === 13) {                      // all the dark comes back in one breath. After a hit she misses one: the lamp farthest from you burns on (e.pd)
      for (const o of lit) if (o.id !== e.pd && e.tm > .25 + o.i * .09) lshOut(W, o); if (e.tm > .85) { lshShut(W, e.pd); e.ot = 0; e.nx = .25; lshSt(e, 0, -.45); }
    }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const open = e.st === 12 || e.st === 11, x = P.x + 5, y = P.y + 8;
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) { lshDmg(W, e, how === 'shell' ? 1 : .5); return 1; } return lshChoke(W, e, P); }      // shots fly through a shadow
    if (open) {
      if (how === 'touch') return 1; if (lshDmg(W, e, 1, x, y)) { if (!e.dying) { lshSt(e, 13); let q = -1; for (const o of lshPods(W)) if (LSH_SET[e.ph].includes(o.i)) { const d = Math.abs(o.x + 8 - x) + (o.i === 2 ? 0 : 20); if (d > q) { q = d; e.pd = o.id; } } emit(W, 'screech', e.x + 27, e.y); } } P.vx = (x < e.x + 27 ? -1 : 1) * 135; P.vy = -150; P.lock = .14; P.dashT = 0; P.pound = 0; P.dashN = 1; P.ground = 0; return 1;
    }
    if ((how === 'dash' || how === 'over') && lshChoke(W, e, P)) return 1;
    if (e.st === 10 && e.tm > .3) { const [mx, my] = lshMouth(e); if (Math.hypot(mx - x, my - y) < 15) hurt(W, 'boss', e.x + 27); }
    else if (e.st === 2 && boxHit(P, e, 6)) hurt(W, 'boss', e.x + 27 - e.rx * 20); return 1;
  },
};
