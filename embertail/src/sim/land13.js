// ============================================================================
// sim/land13.js : INKWELL LIBRARY (world 13, theme ink) — things that were written and got out
//   blot      an ink drop. Stomp it and it splits; the halves are dazed, then run back together
//   quill     writes a dotted line, then flies along it and sticks: a plank in a wall, a peg in the floor
//   bookworm  weaves in and out of a shelf along a fixed wave: the head bites, the paper body only bounces you
//   paperbat  folded flat on a wall; unfolds, glides a slow swoop, carries you for a moment, then crumples
//   capRedact The Redactor (captain) · bossUnwritten The Unwritten (guardian) and their arenas
// ============================================================================
const inkFar = (e, P, r) => Math.abs(P.x + 5 - e.x - e.w / 2) > r * T;
const inkPt = (W, x, y, s = 4) => freeAt(W, x - s / 2, y - s / 2, s, s);
// ---------------------------------------------------------------- BLOT
// st 0 whole, oozing · 1 half, flung · 2 half, dazed · 3 half, running to its twin · 4 half, alone for good · 5 flowing together (harmless, one stomp counts twice)
const inkHalf = (W, e, P, d, tw) => spawn(W, 'blot', e.x + e.w / 2 - 5 + d * 5, e.y + e.h - 10, { w: 10, h: 9, sm: 1, st: 1, dir: d, vx: d * 60, vy: P.grav < 0 ? 165 : -165, re: e.re, sp: e.sp, edge: e.edge, tw });
EN.blot = {
  kind: 'foe', walker: 1, w: 16, h: 14, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 100,
  make(e) { if (e.re === undefined) e.re = 1; if (e.edge === undefined) e.edge = 1; if (e.d) e.dir = e.d; if (e.sm) { e.x += 3; e.y += 5; e.w = 10; e.h = 9; e.st = 4; } },
  upd(W, e, P) {
    e.tm += DT;
    if (e.st === 0) return walk(W, e, e.sp || 30, e.edge);
    if (e.st === 1) { if (moveX(W, e, e.vx * DT)) e.vx *= -.4; fallE(W, e, e.vx * DT); if (e.gr && e.tm > .12) { e.st = 2; e.tm = 0; e.vx = 0; } return; }
    if (e.st === 2) { e.vx = 0; fallE(W, e); if (e.tm > .5) { e.st = e.re > 0 ? 3 : 4; e.tm = 0; if (e.re > 0) e.dir *= -1; } return; }
    if (e.st === 4) return walk(W, e, (e.sp || 30) + 14, e.edge);
    if (e.st === 5) { e.vx = 0; fallE(W, e); if (e.tm > .45) { e.st = 0; e.tm = 0; e.dir = faceP(e, P); } return; }
    const o = W.ents.find(q => q.id === e.tw && !q.dead); if (!o || e.tm > 5) { e.st = 4; e.tm = 0; return; }
    const dx = o.x - e.x, oy = MIR ? W.h * T - o.y - o.h : o.y; if (Math.abs(dx) > 3) e.dir = sgn(dx);
    if (Math.abs(dx) > 8) { e.vx = e.dir * 58; moveX(W, e, e.vx * DT); } fallE(W, e, e.vx * DT);
    if (Math.abs(dx) <= 12 && Math.abs(oy - e.y) < 8 && e.gr && o.fz <= 0 && o.st === 3 && e.id < o.id) {
      const x = (e.x + o.x) / 2 - 3; if (!freeAt(W, x, e.y - 5, 16, 14)) return;
      o.dead = 1; e.x = x; e.y -= 5; e.w = 16; e.h = 14; e.sm = 0; e.tw = 0; e.re--; e.st = 5; e.tm = 0; e.vx = 0; emit(W, 'hop', e.x + 8, e.y + 13);
    }
  },
  contact(W, e, how, P) {
    if (how === 'stomp' && !e.sm) {
      if (e.st === 5) { addCombo(W, 'stomp', e.x + 8, e.y, 100, 5); stompFoe(W, e, P); return 1; }
      stompFoe(W, e, P); const a = inkHalf(W, e, P, -1), b = inkHalf(W, e, P, 1, a.id); a.tw = b.id; return 1;
    }
    return how === 'touch' && (e.st === 1 || e.st === 2 || e.st === 5) ? 1 : 0;
  },
};
// ---------------------------------------------------------------- QUILL
// st 0 hovers · 1 writes its line (locked: e.tx,e.ty) · 2 flies · 3 stuck (flat=1 plank in a wall, flat=0 upright) · 4 wriggles · 5 drifts home
const inkQC = (e, x, y) => { e.x = x - e.w / 2; e.y = y - e.h / 2; };
function inkAim(W, e, ux, uy) {                    // where a line from the nib ends: e.tx,e.ty, e.wl = 1 when it ends in something solid
  const x = e.x + e.w / 2, y = e.y + e.h / 2, m = (e.len || 17) * T; let d = 0; e.wl = 0;
  while (d < m) { if (!inkPt(W, x + ux * (d + 4), y + uy * (d + 4))) { e.wl = 1; break; } d += 4; }
  e.ux = ux; e.uy = uy; e.ln = d; e.tx = x + ux * d; e.ty = y + uy * d; return d;
}
EN.quill = {
  kind: 'foe', w: 14, h: 12, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200, dyn: 1,
  make(e) { e.y -= 2; e.bx = e.x + 7; e.by = e.y + 6; e.fl = 0; e.ux = e.d || -1; e.uy = 0; e.tm = -(e.ph || 0); },
  top: e => (e.st === 3 || e.st === 4) && e.fl,
  upd(W, e, P) {
    e.tm += DT;
    if (e.st === 0) {
      inkQC(e, e.bx, e.by + Math.sin(foeT(W, e) * 2.4 + e.id) * 3); const fix = e.dx || e.dy, dx = fix ? (e.dx || 0) * T : P.x + 5 - e.bx, dy = fix ? (e.dy || 0) * T : P.y + 7 - e.by, l = Math.hypot(dx, dy) || 1;
      if (!fix) e.dir = sgn(dx) || 1; if (e.tm < (fix ? e.per || 1.6 : e.wait || 1) || !fix && (l > (e.r || 11) * T || P.st !== 'play')) return;
      const y = e.y; inkQC(e, e.bx, e.by); const n = inkAim(W, e, dx / l, dy / l); if (n < 40 || !fix && n < l - 10) { e.y = y; e.tm -= .25; return; }
      e.dir = sgn(e.ux) || e.dir; e.st = 1; e.tm = 0; e.y = y; emit(W, 'scribble', e.bx, e.by, { tx: e.tx, ty: e.ty });
    } else if (e.st === 1) { inkQC(e, e.bx - e.ux * 5 * Math.min(1, e.tm * 2), e.by - e.uy * 5 * Math.min(1, e.tm * 2)); if (e.tm > (e.tell || .8)) { e.st = 2; e.tm = 0; e.vx = e.ux * (e.sp || 320); e.vy = e.uy * (e.sp || 320); emit(W, 'slash', e.bx, e.by); } }
    else if (e.st === 2) {
      const x = e.x + 7 + e.vx * DT, y = e.y + 6 + e.vy * DT, left = (e.tx - x) * e.ux + (e.ty - y) * e.uy; inkQC(e, x, y); if (left > 0) return;
      e.vx = e.vy = 0; e.tm = 0; inkQC(e, e.tx, e.ty); if (!e.wl) { e.st = 5; return; }
      e.st = 3; e.fl = Math.abs(e.ux) > .8 && !inkPt(W, e.tx + e.dir * 9, e.ty, 2) ? 1 : 0; emit(W, 'thud', e.tx + e.ux * 5, e.ty + e.uy * 5);
      if (e.fl) { e.w = 24; e.h = 7; e.x = e.ux > 0 ? e.tx - 17 : e.tx - 7; e.y = e.ty - 3; } else { e.w = 10; e.h = 18; e.x = e.tx - 5; e.y = e.uy > 0 ? e.ty - 13 : e.ty - 5; }
    } else if (e.st === 3) { if (e.tm > (e.stay || 1.8)) { e.st = 4; e.tm = 0; emit(W, 'tick', e.tx, e.ty); } }
    else if (e.st === 4) { if (e.tm > .5) { e.st = 5; e.tm = 0; e.w = 14; e.h = 12; e.fl = 0; inkQC(e, e.tx, e.ty); } }
    else {
      const dx = e.bx - e.x - 7, dy = e.by - e.y - 6, l = Math.hypot(dx, dy), v = 84 * DT; if (l <= v) { inkQC(e, e.bx, e.by); e.vx = e.vy = 0; e.st = 0; e.tm = 0; } else { e.vx = dx / l * 84; e.vy = dy / l * 84; e.x += e.vx * DT; e.y += e.vy * DT; }
    }
  },
  contact(W, e, how, P) {
    if (e.st === 5 && e.tm < .45 && how === 'touch') return 1; if (e.st !== 3 && e.st !== 4) return 0;
    return how === 'touch' || how === 'stomp' && e.fl ? 1 : 0;                    // a stuck quill hurts nobody: stand on the plank, or snap it
  },
};
// ---------------------------------------------------------------- BOOKWORM
// The path is a fixed wave around the surface it was placed on. e.s = pixels travelled along it. st 0 inside · 1 about to surface (crumbs at e.ox,e.oy) · 2 out
// v:1 = the wave runs up a wall instead of along a floor
const inkWave = (e, s) => { const k = clamp(s, 0, e.len), a = Math.cos(k / e.wl * TAU) * e.am; return e.v ? [e.bx + a * e.side, e.by + k * e.d] : [e.bx + k * e.d, e.by + a]; };   // centre of a body ring
EN.bookworm = {
  kind: 'foe', w: 15, h: 14, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 250, dyn: 1,
  make(e, L, c, r) {
    const free = q => q < 0 || q >= L.w || !(TF[L.tiles[r * L.w + q]] & F_SOL); e.wl = (e.wl || 6) * T; e.am = (e.amp || 1.6) * T; e.len = Math.max(1, Math.round((e.n || 12) * T / e.wl)) * e.wl; e.sp = e.sp || 58; e.go = 1; e.s = (e.ph || 0) * e.len; e.wake = 34 * T;
    if (e.v) { e.side = free(c - 1) ? 1 : -1; e.bx = (e.side < 0 ? c : c + 1) * T; e.by = (r + 1) * T - 8; e.d = e.d || -1; } else { e.d = e.d || 1; e.bx = c * T + 8; e.by = (r + 1) * T; }
    const [x, y] = inkWave(e, e.s); inkQC(e, x, y); e.dir = e.d; e.ox = e.oy = 0;
  },
  upd(W, e, P) {
    const was = e.st, s0 = e.s; e.s += e.go * e.sp * DT; if (e.s >= e.len || e.s <= 0) { e.s = clamp(e.s, 0, e.len); e.go *= -1; }
    const x0 = e.x, y0 = e.y, [x, y] = inkWave(e, e.s); inkQC(e, x, y); e.vx = (e.x - x0) / DT; e.vy = (e.y - y0) / DT; if (e.v) e.dir = -e.side; else e.dir = e.go * e.d;
    if (inkPt(W, x, y)) { e.st = 2; if (was !== 2) emit(W, 'crumble', x, y); } else {
      if (was === 2) emit(W, 'crumble', x, y); e.st = 0; const n = e.sp * .6; for (let k = 6; k <= n; k += 6) { const [a, b] = inkWave(e, e.s + e.go * k); if (inkPt(W, a, b)) { e.st = 1; e.ox = a; e.oy = b; break; } } if (e.st === 1 && was === 0) emit(W, 'crackle', e.ox, e.oy);
    }
    if (P.st !== 'play' || P.grav < 0 || P.vy < 20 || P.ground || P.pound === 2 || W.state !== 'play' || boxHit(P, e, 1)) return;      // the body: soft paper rings that bounce you
    for (let k = 1; k <= 5; k++) { const [a, b] = inkWave(e, e.s - e.go * k * 10); if (inkPt(W, a, b) && P.x + 10 > a - 6 && P.x < a + 6 && P.y + 15 > b - 6 && P.py + 15 <= b + 1) { bounceOff(W, P, b - 6); e.bn = W.t; W.comboT = Math.max(W.comboT, .6); emit(W, 'spring', a, b - 6, { n: W.combo }); return; } }
  },
  contact: (W, e, how) => e.st !== 2 && how !== 'pound' && how !== 'over' ? 1 : 0,
  shot: (W, e) => 0,
};
// ---------------------------------------------------------------- PAPER BAT
// st 0 folded flat on its wall · 1 crinkles · 2 glides · 3 folds up at the other end (then 0). e.u 0..1 along the swoop, e.ld seconds of your weight
const inkGlide = (e, u) => [e.bx + e.dx * T * u, e.by + (e.dy || 0) * T * u + Math.sin(u * Math.PI) * (e.dip === undefined ? 3 : e.dip) * T];
EN.paperbat = {
  kind: 'foe', w: 24, h: 10, stomp: 0, dash: 1, fire: 1, frz: 1, pts: 200, dyn: 1,
  make(e, L, c, r) { const s = q => q >= 0 && q < L.w && TF[L.tiles[r * L.w + q]] & F_SOL, side = s(c - 1) ? 1 : s(c + 1) ? -1 : e.dx < 0 ? -1 : 1; if (!e.dx) e.dx = side * 9; e.x = side > 0 ? c * T : (c + 1) * T - 24; e.y = r * T + 3; e.bx = e.x; e.by = e.y; e.u = 0; e.ue = 1; e.go = 1; e.dir = sgn(e.dx); e.ld = 0; e.tm = -(e.ph || 0); e.wake = 32 * T; },
  top: e => e.st === 2 || e.st === 1 && e.tm > .3,
  upd(W, e, P) {
    e.tm += DT; const on = P.ride === e.id && P.st === 'play';
    if (e.st === 0) {
      e.vx = e.vy = 0; const dy = P.y - e.y; if (e.per ? e.tm < e.per : e.tm < .7 || inkFar(e, P, e.r || 8) || dy < -5 * T || dy > 8 * T || P.st !== 'play') return;
      e.dir = sgn(e.dx) * e.go; e.st = 1; e.tm = 0; emit(W, 'flutter', e.x + 12, e.y);
    } else if (e.st === 1) { if (e.tm > .55) { e.st = 2; e.tm = 0; emit(W, 'flutter', e.x + 12, e.y); } }
    else if (e.st === 2) {
      const L = Math.hypot(e.dx, e.dy || 0) * T, sp = (e.sp || 82) * Math.min(1, .35 + e.tm * 1.6), u = clamp(e.u + e.go * sp / L * DT, 0, 1), x0 = e.x, y0 = e.y, [x, y] = inkGlide(e, u);
      if (!freeAt(W, x + 1, y + 1, 22, 8)) { if (e.go > 0) e.ue = Math.max(e.u, .05); e.st = 3; e.tm = 0; } else {
        e.u = u; e.x = x; e.y = y; e.vx = (x - x0) / DT; e.vy = (y - y0) / DT;
        if (on) { moveX(W, P, x - x0); const py = e.y - 15; if (freeAt(W, P.x, py, 10, 14.9)) P.y = py; else P.ride = 0; }
        if (e.go > 0 ? u >= e.ue : u <= 0) { e.st = 3; e.tm = 0; emit(W, 'pageflip', x + 12, y); }
      }
    } else { e.vx = e.vy = 0; if (e.tm > .4) { e.st = 0; e.tm = 0; e.go *= -1; } }
    e.ld = on ? e.ld + DT : Math.max(0, e.ld - DT * .5); if (e.ld > (e.hold || 1.6)) { P.ride = 0; emit(W, 'shatter', e.x + 12, e.y + 5, { w: 24, h: 8, paper: 1 }); killFoe(W, e, 'crumple'); }
  },
  contact(W, e, how, P) {
    if (e.st === 0 || e.st === 3) return how === 'dash' || how === 'pound' || how === 'over' ? 0 : 1; if (how === 'dash' || how === 'over' || how === 'pound') return 0;
    return how === 'stomp' || P.ride === e.id || e.st === 1 || P.vy >= 0 && P.py + 15 <= e.py + 5 ? 1 : 0;
  },
};
// ============================================================================
// CAPTAIN · THE REDACTOR — a pompous black censor bar who cannot leave a line alone, his own least of all.
// He slides along the page reading you. His red pencil hangs an X on you, locks, and strikes .8 s later: be somewhere else, and let HIM be there.
//   st 0 reads (slides towards you) · 1 pencil up: X running (still sliding) · 2 deletes the line you use (word ledge marked .95 s, then a bar slams it)
//      8 dying · 3 columns: three marked 1.05 s, then they drop · 4 CROSSED OUT = open 2.9/2.7/2.5 s · 5 flattens to a line .4 s · 6 the line slides to the far margin (harmless) · 7 turns at a margin .35 s
// hp 4 → phase 1: single X, line · 2 (hp 2): double X, columns, faster · 3 (hp 1): faster still
// ============================================================================
ARENAS.capRedact = [`
#............................#
#............................#
#............................#
#............................#
|............................|
|............................|
|..........H.................|
|............................|
|............................|
|..W.................W.......|
|............................|
|...................R........|
##############################
##############################
##############################`, { arena: 1, R: ['capRedact'], W: ['redword', { n: 6 }], H: ['redword', { n: 8 }] }];
const INK_RED = ['', 'XXL', 'DLDC', 'DCDL'], INK_REDV = [0, 54, 66, 76];
// what the word ledges say (art): row by ledge width (6 or 8 tiles), a new wording each time it is typed anew (e.ver)
const INK_WORDS = { 6: ['the fox was brave', 'the fox was late', 'the fox was here', 'the fox was not'], 8: ['A TRUE AND FAIR ACCOUNT', 'A FAIR ACCOUNT', 'AN ACCOUNT', 'NO COMMENT'] };
// a line of print you can stand on. st 0 printed · 1 marked · 2 the bar slams · 3 gone 4.5 s · 4 typed anew .5 s
EN.redword = {
  kind: 'plat', h: 8, make(e, L, c, r) { e.n = e.n || 5; e.w = e.n * T; e.x = c * T; e.y = r * T; e.off = 0; },
  upd(W, e, P) {
    if (!e.st) return; e.tm += DT;
    if (e.st === 1) { if (e.tm > (e.warn || .95)) { e.st = 2; e.tm = 0; emit(W, 'crush', e.x + e.w / 2, e.y); } }
    else if (e.st === 2) { if (e.tm < .18 && boxHit(P, { x: e.x + 2, y: e.y - 11, w: e.w - 4, h: 18 }, 0)) hurt(W, 'bar', P.x + 5 - P.face); if (e.tm > .3) { e.st = 3; e.tm = 0; e.off = 1; if (P.ride === e.id) P.ride = 0; } }
    else if (e.st === 3) { if (e.tm > 4.5) { e.st = 4; e.tm = 0; emit(W, 'scribble', e.x + e.w / 2, e.y); } }
    else if (e.tm > .5) { e.st = 0; e.tm = 0; e.off = 0; e.ver = (e.ver || 0) + 1; emit(W, 'regrow', e.x + e.w / 2, e.y); }
  },
};
// the red X: follows you until e.lk, hangs still until e.sl, strikes for .16 s. Two strokes of 30 px to each side
EN.redx = {
  kind: 'haz', w: 16, h: 16, m: 99, boss: 1, upd(W, e, P) {
    const t0 = e.tm; e.tm += DT; if (e.tm < 0) return; const gy = arenaOf(W).y1 - 3 * T;
    if (e.tm < e.lk) { const k = Math.min(1, 16 * DT); e.x += (P.x - 3 - e.x) * k; e.y += (Math.min(P.y - 1, gy - 24) - e.y) * k; return; }
    if (!e.st) { e.st = 1; emit(W, 'tick', e.x + 8, e.y + 8); }
    if (t0 < e.sl && e.tm >= e.sl) { e.st = 2; emit(W, 'thud', e.x + 8, e.y + 8, { big: 1 }); emit(W, 'stamp', e.x + 8, e.y + 8); const b = bossOf(W); if (b && b.t === 'capRedact') inkCross(W, b, e.x + 8, e.y + 8); }
    if (e.tm > e.sl + .45) { e.dead = 1; return; } if (e.st < 2 || e.tm > e.sl + .16) return;
    const dx = P.x + 5 - e.x - 8, dy = P.y + 8 - e.y - 8; if (Math.abs(dx) < 33 && Math.abs(dy) < 35 && (Math.abs(dx - dy) < 14 || Math.abs(dx + dy) < 14)) hurt(W, 'strike', e.x + 8);
  },
};
// a black column: outline 1.05 s, drops, stands .5 s, rolls up again
EN.redcol = { kind: 'haz', w: 22, h: 16, m: 3, boss: 1, upd(W, e) { const t0 = e.tm; e.tm += DT; const k = e.tm - e.warn; if (t0 < e.warn && k >= 0) { e.st = 1; if (e.snd) emit(W, 'crush', e.x + 11, e.gy); } if (k > .85) e.dead = 1; else if (k > .55) e.st = 2; e.dn = k < 0 ? 0 : k < .1 ? k * 10 : k < .55 ? 1 : 1 - (k - .55) / .3; }, hit(W, e) { if (e.st === 1) hurt(W, 'bar', e.x + 11); } };
// does the X at x,y run through him? What you see is what counts: either stroke, end to end
const inkOnHim = (b, x, y) => { for (let k = -30; k <= 30; k += 4) for (const q of [-k, k]) if (x + k > b.x - 3 && x + k < b.x + b.w + 3 && y + q > b.y - 2) return 1; return 0; };
function inkCross(W, b, x, y) {
  if (b.st > 1 && b.st !== 7 || b.hitT > 0 || b.dying || !inkOnHim(b, x, y)) return;
  b.st = 4; b.tm = 0; b.cx = x; emit(W, 'stone', b.x + 22, b.y + 13); emit(W, 'crush', b.x + 22, b.y + 20); for (const o of W.ents) if (o.t === 'redx' && o.st < 2) o.dead = 1;
}
EN.capRedact = {
  kind: 'boss', name: 'The Redactor', title: 'Censor of the Stacks', w: 44, h: 26, hp: 4,
  upd(W, e, P) {
    const A = arenaOf(W), gy = A.y1 - 3 * T, ph = e.ph || 1; bossPen(W, P); if (bossIdle(W, e)) { e.y = gy - e.h; if (e.dying) e.st = 8; return; }
    if (!e.in) { e.in = 1; e.dir = -1; e.st = 0; e.tm = -1.3; e.k = 0; e.away = 0; emit(W, 'roar', e.x + 22, e.y); }
    bossMercy(W, e, P, 88, 48); e.tm += DT; const cx = e.x + 22, px = P.x + 5, go = (s, t) => { e.st = s; e.tm = t || 0; }, l = A.x0 + 18, r = A.x1 - 18 - e.w;
    if (e.st < 2) {                                // reading: one steady direction, a turn costs him time
      e.vx = toward(e.vx, e.tm < -.5 ? 0 : e.dir * INK_REDV[ph], 260 * DT); e.x = clamp(e.x + e.vx * DT, l, r); e.away = faceP(e, P) === e.dir ? 0 : e.away + DT;
      if (e.dir < 0 ? e.x <= l : e.x >= r) { e.tw = e.st; e.tr = e.tm; go(7); emit(W, 'typing', e.dir < 0 ? e.x : e.x + 44, e.y + 8, { bell: 1 }); return; }
      if (e.away > .8 && (e.st === 0 || e.away > 1.4)) { e.tw = e.st; e.tr = e.tm; go(7); return; }
    }
    if (e.st === 0) {
      if (e.tm < [0, .8, .6, .45][ph] || P.st !== 'play') return; const c = INK_RED[ph][e.k++ % INK_RED[ph].length];
      if (c === 'X' || c === 'D') { go(1); const sl = 1.45 - ph * .07; for (let i = 0; i < (c === 'D' ? 2 : 1); i++) spawn(W, 'redx', px - 8 + (i ? 30 : -30), P.y - 40, { tm: -i * .62, lk: .5, sl, i }); e.du = sl + .3 + (c === 'D' ? .62 : 0); emit(W, 'scribble', cx, e.y); }
      else if (c === 'L') { let b = null, bd = 1e9; for (const o of W.ents) if (o.t === 'redword' && !o.st) { const d = P.ride === o.id ? -1 : Math.abs(o.x + o.w / 2 - px) + Math.abs(o.y - P.y) * .5; if (d < bd) { bd = d; b = o; } } if (b) { b.st = 1; b.tm = 0; b.warn = 1.15; go(2); emit(W, 'scribble', b.x + b.w / 2, b.y); } }
      else { go(3); emit(W, 'rumble', cx, e.y); for (let i = -1; i < 2; i++) { const x = px + i * 82; if (x > A.x0 + 27 && x < A.x1 - 27) spawn(W, 'redcol', x - 11, A.y0, { h: gy - A.y0, gy, warn: 1.2, snd: i ? 0 : 1 }); } }
    } else if (e.st === 1) { if (e.tm > e.du) go(0); }
    else if (e.st === 2) { if (e.tm > 1.55) go(0); }
    else if (e.st === 3) { if (e.tm > 1.85) go(0); }
    else if (e.st === 4) { e.vx = 0; if (e.tm > 3.1 - ph * .2) go(5); }
    else if (e.st === 5) { if (e.tm > .4) { go(6); e.dir = px < (A.x0 + A.x1) / 2 ? 1 : -1; emit(W, 'slash', cx, e.y + 20); } }
    else if (e.st === 6) { e.x = clamp(e.x + e.dir * 300 * DT, l, r); if (e.x <= l || e.x >= r) { e.dir = faceP(e, P); e.vx = 0; e.away = 0; go(0, -.55); emit(W, 'unstone', e.x + 22, e.y + 10); } }
    else if (e.st === 7) { e.vx = 0; if (e.tm > .35) { e.dir *= -1; if (e.dir !== faceP(e, P)) e.dir = faceP(e, P); e.away = 0; go(e.tw, e.tr + .35); } }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const open = e.st === 4, thin = e.st === 5 || e.st === 6, shot = how === 'shot' || how === 'frost' || how === 'shell';
    if (thin) return shot ? 0 : 1; if (shot) { if (open) bossDmg(W, e, how === 'shell' ? 1 : .5); else emit(W, 'clank', e.x + 22, e.y + 10); return 1; }
    if (how === 'stomp' || how === 'pound' || how === 'over' || how === 'dash' && open) {
      if (open || how === 'over') { if (bossDmg(W, e, 1, P.x + 5, e.y)) { e.st = 5; e.tm = -.35; for (const o of W.ents) if (o.t === 'redx' || o.t === 'redcol') o.dead = 1; } } else if (e.hitT <= 0) emit(W, 'clank', P.x + 5, e.y);
      if (how === 'dash') { P.dashT = 0; P.vx = faceP(e, P) * -170; P.vy = -170; P.lock = .15; P.dashN = dashMax(W); } else bounceBoss(W, P, e, open ? 300 : 260); return 1;
    }
    if (open || e.hitT > .3) return 1; if (boxHit(P, e, 6)) hurt(W, 'boss', e.x + 22); return 1;
  },
};
// ============================================================================
// GUARDIAN · THE UNWRITTEN — a story that was never finished: vain about its prose, desperate for an ending, terrified of the eraser.
// It is only a sketch itself: nothing touches it and it touches nobody. Its punctuation does the fighting, and every sign is DRAWN first (outline,
// harmless) and INKED later. It hangs over one of the two seals and dips its pen there. Each LINE has an opening sign (permanent ink: dodge it) and a
// closing sign; while the closing sign is still a sketch the seal below is wet: stamp it and the line is struck out (½ damage). Two struck lines and
// the plot collapses: it lies on the floor in loose pages, solid at last (stomp = 1).
//   signs   - em dash, a spear along the floor or at your height · . three full stops from above · _ a scribble of thorns under your feet · [ brackets that clap shut · " YOU, written down: a double that repeats your last 1.15 s
//   st 0 awakes 1.6 s · 1 drifts over the live seal · 2 opening sign · 3 closing sign sketched = SEAL IS WET · 4 closing sign inked 1.35 s · 5 flinch .85 s · 6 comes apart, falls .7 s
//      7 loose pages = OPEN 3.1/2.9/2.6 s · 8 gathers itself .8 s · 9 turns the page between phases 1.7 s · 10 dying: The End
// hp 9 → phase 1: one closing sign · 2: two closing signs · 3: it writes about you
// ============================================================================
ARENAS.bossUnwritten = [`
#..............................#
#..............................#
#..............................#
#..............................#
|..............................|
|..............................|
|..............................|
|.............2222.............|
|..............................|
|.111...s..11......11..s...111.|
|..............U...............|
|..............................|
################################
################################
################################`, { arena: 1, U: ['bossUnwritten'], s: ['seal'] }];
const INK_PAT = ['', ['.-', '-_', '_.', '--'], ['[-_', '-.', '_[.', '.-_', '-[_'], ['"-_', '".-_', '"_.-', '"[-.']];   // [a leading " = the double] opening, then closing sign(s)
const INK_SAY = ['', ['Rain. Full stops. Then \u2014 a dash!', 'A dash \u2014 and thorns underlined it.', 'The ground grew teeth. It rained dots\u2026', 'One dash \u2014 no, two! \u2014 came for the fox.'],
  ['(The walls closed in) \u2014 on a bed of thorns.', 'A dash \u2014 and, from above, an ellipsis\u2026', 'Thorns. (Brackets.) And a hard full stop.', 'Dots\u2026 a dash \u2014 and every word had thorns.', 'Quick \u2014 (said the brackets) \u2014 mind the thorns.'],
  ['\u201cI am Cinder,\u201d it wrote, \u201cand I stumble.\u201d', '\u201cI run in circles,\u201d wrote Cinder.', '\u201cI looked up too late,\u201d wrote Cinder.', '\u201cI never saw the ending,\u201d wrote Cinder.']];   // the line being written (e.say): same order as INK_PAT, for the art to letter and strike through
const INK_SK = [0, 1.05, .95, .85], INK_WET = [0, 1.6, 1.45, 1.35];       // seconds: opening sketch, closing sketch
const inkSeals = (W, e) => { const A = arenaOf(W), o = []; for (const s of W.ents) if (s.t === 'seal' && s.x > A.x0 && s.x < A.x1) o.push(s); return o.sort((a, b) => a.x - b.x); };
const inkWipe = (W, all) => { for (const o of W.ents) if (!o.dead && o.ink && (all || o.st === 0 || o.t === 'inkyou')) { o.st = 9; o.tm = 0; } };   // struck out: a red line through it, .45 s, harmless
const inkOld = (W, e) => { if (e.st !== 9) return 0; e.tm += DT; if (e.tm > .45) e.dead = 1; return 1; };
function inkSign(W, e, P, c, sk, k) {
  const A = arenaOf(W), gy = A.y1 - 3 * T, px = P.x + 5, far = px < (A.x0 + A.x1) / 2 ? 1 : -1, put = (t, x, y, o) => spawn(W, t, x, y, { ink: 1, boss: 1, sk, ...o }), fin = e.st === 3 ? 1 : 0;
  if (c === '-') { const hi = P.y + 15 < gy - 24 ? 1 : 0, d = -far; put('inkdash', d > 0 ? A.x0 + 18 : A.x1 - 18 - 84, hi ? clamp(P.y + 3, A.y0 + 60, gy - 30) : gy - 14, { dir: d, fin }); if (k && e.ph > 2) put('inkdash', d < 0 ? A.x0 + 18 : A.x1 - 18 - 84, gy - 48, { dir: -d, fin, sk: sk + .5 }); }
  else if (c === '.') for (let i = -1; i < 2; i++) { const x = px + i * 48; if (x > A.x0 + 25 && x < A.x1 - 25) put('inkdot', x - 9, A.y0 + 50, { sk: sk + (i + 1) * .13, gy, fin }); }
  else if (c === '_') { const w = 144, x = clamp(px - w / 2, A.x0 + 16, A.x1 - 16 - w); put('inkline', x, gy - 13, { w, fin }); }
  else if (c === '[') { const cx = clamp(px, A.x0 + 86, A.x1 - 86); for (const d of [-1, 1]) put('inkbrk', cx + d * 64 - 6, gy - 46, { dir: -d, cx, fin }); }
  else { const q = []; for (let i = 0; i < 24; i++) q.push(P.x, P.y); put('inkyou', P.x, P.y, { q, qt: 0, sk: 1.5 }); }
}
EN.inkdash = { kind: 'haz', w: 84, h: 9, m: 2, boss: 1, upd(W, e) { if (inkOld(W, e)) return; e.tm += DT; if (!e.st) { if (e.tm < e.sk) return; e.st = 1; emit(W, 'cannon', e.dir > 0 ? e.x + 84 : e.x, e.y + 4, { dir: e.dir }); } const A = arenaOf(W); e.vx = toward(e.vx, e.dir * 330, 1500 * DT); e.x += e.vx * DT; if (e.dir > 0 ? e.x > A.x1 : e.x + 84 < A.x0) e.dead = 1; }, hit(W, e, P) { if (e.st === 1) hurt(W, 'dash', e.x + 42 - e.dir * 60); } };
EN.inkdot = { kind: 'haz', w: 18, h: 18, m: 3, boss: 1, upd(W, e) { if (inkOld(W, e)) return; e.tm += DT; if (!e.st) { if (e.tm < e.sk) return; e.st = 1; emit(W, 'spit', e.x + 9, e.y + 9); } e.vy = Math.min(e.vy + 900 * DT, 330); e.y += e.vy * DT; if (e.y > e.gy - 17) { e.dead = 1; emit(W, 'thud', e.x + 9, e.gy, {}); emit(W, 'shatter', e.x + 9, e.gy - 6, { w: 16, h: 12, rock: 1 }); } }, hit(W, e) { if (e.st === 1) hurt(W, 'dot', e.x + 9); } };
EN.inkline = { kind: 'haz', w: 144, h: 13, m: 3, boss: 1, upd(W, e) { if (inkOld(W, e)) return; e.tm += DT; if (!e.st && e.tm >= e.sk) { e.st = 1; emit(W, 'crackle', e.x + 72, e.y); emit(W, 'crush', e.x + 72, e.y + 13); } if (e.tm > e.sk + .7) e.st = 2; if (e.tm > e.sk + .95) e.dead = 1; }, hit(W, e, P) { if (e.st === 1) hurt(W, 'thorn', P.x + 5 - P.face); } };
EN.inkbrk = { kind: 'haz', w: 12, h: 46, m: 3, boss: 1, upd(W, e) { if (inkOld(W, e)) return; e.tm += DT; if (!e.st) { if (e.tm < e.sk) return; e.st = 1; } const u = clamp((e.tm - e.sk) / .4, 0, 1), k = u * u; if (e.st === 1) { e.x = e.cx - e.dir * lerp(64, 6, k) - 6; if (u >= 1) { e.st = 2; if (e.dir > 0) emit(W, 'crush', e.cx, e.y + 30); } } if (e.tm > e.sk + .75) e.dead = 1; }, hit(W, e, P) { if (e.st === 1 || e.st === 2 && e.tm < e.sk + .5) hurt(W, 'bracket', e.cx); } };
// the double: q = your last 24 positions, one every .05 s (the array is replaced, never changed, so snapshots may share it)
EN.inkyou = { kind: 'haz', w: 10, h: 15, m: 3, boss: 1, upd(W, e, P) { if (inkOld(W, e)) return; e.tm += DT; if (P.st === 'play' && ++e.qt >= 6) { e.qt = 0; e.q = [...e.q.slice(2), P.x, P.y]; } const u = Math.min(1, e.qt / 6), x = lerp(e.q[0], e.q[2], u), y = lerp(e.q[1], e.q[3], u); if (Math.abs(x - e.x) > .2) e.dir = sgn(x - e.x); e.vx = (x - e.x) / DT; e.vy = (y - e.y) / DT; e.x = x; e.y = y; if (!e.st && e.tm > e.sk) { e.st = 1; emit(W, 'unstone', x + 5, y + 8); } }, hit(W, e) { if (e.st === 1) hurt(W, 'double', e.x + 5 - e.dir * 4); } };
EN.bossUnwritten = {
  kind: 'boss', name: 'The Unwritten', title: 'A Story in Want of an Ending', w: 36, h: 40, hp: 9,
  upd(W, e, P) {
    const A = arenaOf(W), gy = A.y1 - 3 * T, ph = e.ph || 1, C = (A.x0 + A.x1) / 2, S = inkSeals(W, e), dry = i => { if (S[i]) S[i].tm = Math.max(S[i].tm, .02); };
    bossPen(W, P); if (bossIdle(W, e)) { for (const i in S) dry(i); if (e.dying) { if (e.st !== 10) { e.st = 10; e.say = '\u2026and that was, at last, The End.'; inkWipe(W, 1); } e.y = toward(e.y, gy - 96, 60 * DT); } return; }
    e.tm += DT; const go = (s, t) => { e.st = s; e.tm = t || 0; }, cx = e.x + 18, px = P.x + 5;
    if (!e.in) { e.in = 1; e.li = 1; e.n = 0; e.k = 0; go(0); emit(W, 'roar', cx, e.y); }
    for (const i in S) if (e.st !== 3 || +i !== e.li) dry(i);
    if (e.st < 6 || e.st > 7) {                    // floats: over the live seal while it writes, high in the middle otherwise
      const s = S[e.li], hx = e.st === 9 || e.st === 0 || !s ? C : s.x + 8 + (s.x < C ? 60 : -60), hy = gy - 104 + Math.sin(W.t * 2.1) * 4; e.vx = toward(e.vx, clamp((hx - cx) * 3.2, -300, 300), 900 * DT); e.vy = toward(e.vy, clamp((hy - e.y) * 3, -150, 150), 600 * DT); e.x += e.vx * DT; e.y += e.vy * DT; e.dir = faceP(e, P);
    }
    if (e.st === 2 && Math.floor(e.tm * 9) !== Math.floor((e.tm - DT) * 9)) emit(W, 'typing', cx, e.y + 20);
    if (e.st === 0) { if (e.tm > 1.6) go(1); }
    else if (e.st === 1) { if (e.tm > .85 - ph * .08 && P.st === 'play') { const j = e.k++ % INK_PAT[ph].length; let l = INK_PAT[ph][j]; e.say = INK_SAY[ph][j]; go(2); if (l[0] === '"') { l = l.slice(1); let y = 0; for (const o of W.ents) if (o.t === 'inkyou' && o.st < 2 && !o.dead) y = 1; if (!y) inkSign(W, e, P, '"', 1.5); } e.l = l; inkSign(W, e, P, l[0], INK_SK[ph]); emit(W, 'scribble', cx, e.y + 20); } }
    else if (e.st === 2) { if (e.tm > INK_SK[ph] + .55 - ph * .1) { go(3); const s = S[e.li]; if (s) s.tm = 0; for (let i = 1; i < e.l.length; i++) inkSign(W, e, P, e.l[i], INK_WET[ph], i > 1 ? 1 : 0); emit(W, 'scribble', cx, e.y + 20, { wet: 1 }); emit(W, 'orbBack', s ? s.x + 8 : cx, s ? s.y + 8 : e.y); } }
    else if (e.st === 3) {
      const s = S[e.li]; if (s && s.tm > .3) {     // stamped: the line is struck out
        inkWipe(W, 0); e.n++; e.li ^= 1; emit(W, 'slash', cx, e.y + 20); emit(W, 'pageflip', cx, e.y); if (!bossDmg(W, e, .5, cx, e.y + 10) || !e.dying) { if (e.n >= 2) { e.n = 0; inkWipe(W, 1); go(6); e.vx = e.vy = 0; } else go(5); }
      } else if (e.tm > INK_WET[ph]) go(4);
    } else if (e.st === 4) { if (e.tm > 1.35) go(1); }
    else if (e.st === 5) { if (e.tm > .85) go(e.newPh ? 9 : 1); }
    else if (e.st === 6) { if (e.tm > .2) { e.vy = Math.min(e.vy + 700 * DT, 300); e.y = Math.min(e.y + e.vy * DT, gy - e.h); } if (e.tm > .7) { e.y = gy - e.h; e.vy = 0; go(7); emit(W, 'crush', cx, gy); emit(W, 'stone', cx, gy - 20); } }
    else if (e.st === 7) { if (e.tm > 3.3 - ph * .22) { go(8); emit(W, 'unstone', cx, gy - 20); } }
    else if (e.st === 8) { if (e.tm > .8) go(e.newPh ? 9 : 1); }
    else if (e.st === 9) {
      if (e.newPh) { e.newPh = 0; e.k = 0; emit(W, 'roar', cx, e.y); }
      if (e.tm > .8 && e.pg !== ph) { e.pg = ph; W.phase ^= 1; emit(W, 'phase', C, gy - 60, { p: W.phase, seal: 1 }); if (P.hp < W.maxHp) spawn(W, 'item', C - 7, gy - 14, { k: 'berry', still: 1 }); }
      if (e.tm > 1.7) go(1);
    }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const shot = how === 'shot' || how === 'frost' || how === 'shell'; if (e.st !== 7) return shot ? 0 : 1;
    if (shot) { if (bossDmg(W, e, how === 'shell' ? 1 : .5) && how === 'shell' && !e.dying) { e.st = 8; e.tm = -.2; } return 1; }
    if (how === 'touch') return 1; if (bossDmg(W, e, 1, P.x + 5, e.y) && !e.dying) { e.st = 8; e.tm = -.2; }
    if (how === 'dash') { P.dashT = 0; P.vx = faceP(e, P) * -170; P.vy = -170; P.lock = .15; P.dashN = dashMax(W); } else bounceBoss(W, P, e); return 1;
  },
};
