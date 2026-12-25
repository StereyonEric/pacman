// ============================================================================
// sim/deep8.js : The Null (the Depth of world 8)
//   glitch      a scrap of the king's memory: blinks round a short fixed pattern of spots and always
//               shows a ghost outline of the next one half a second ahead. With lives it is a staircase.
//   bossKing2   THE HOLLOW COURT: three masks are left of the Hollow King and each thinks HE is the king.
//               One speaks (attacks), the other two listen. They cannot bear being interrupted: lead the
//               speaker's attack into a listening brother and both reel. Nothing else opens them.
//               And while they quarrel, floor and ceiling trade places.
// ============================================================================
// ---------------------------------------------------------------- GLITCH
const NUL_PTS = [[0, 0], [4, 0], [4, -3], [0, -3]], NUL_GHOST = .5;
const nulU = (W, e) => { const n = e.pts.length, a = (foeT(W, e) / e.per + e.ph) % n, b = a < 0 ? a + n : a, k = Math.floor(b); NG.k = k; NG.u = (b - k) * e.per; return NG; }, NG = { k: 0, u: 0 };
const nulNext = (W, e, k) => { const n = e.pts.length; for (let i = 1; i < n; i++) { const q = e.pts[(k + i) % n]; if (freeAt(W, e.bx + q[0] * T, e.by + q[1] * T, e.w, e.h)) return (k + i) % n; } return k; };     // a spot that is walled up is left out
EN.glitch = {
  kind: 'foe', w: 15, h: 15, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 250, dyn: 1,
  make(e) { e.bx = e.x; e.by = e.y; e.pts = e.pts || NUL_PTS; e.per = Math.max(.8, e.per || 1.4); e.ph = e.ph || 0; e.n = e.n || 1; e.n0 = e.n; e.q = 0; },
  upd(W, e, P) {
    const { k, u } = nulU(W, e); if (e.k === undefined) e.k = k; if (e.n < e.n0 && (e.q += DT) > 3) e.n = e.n0;            // left alone for 3 s he pulls himself together: a fallen climber finds the whole staircase again
    if (k !== e.k) { const o = e.st === 3 || e.st === 1 ? e.g : k; e.k = k; e.cur = o === undefined ? k : o; e.sc = 0; const q = e.pts[e.cur]; if (!freeAt(W, e.bx + q[0] * T, e.by + q[1] * T, e.w, e.h)) e.cur = nulNext(W, e, e.cur); if (Math.abs(P.x - e.x) < 18 * T) emit(W, 'orbBack', e.x + 7, e.y + 7, { glitch: 1 }); }
    if (e.cur === undefined) e.cur = k; const q = e.pts[e.cur]; e.x = e.bx + q[0] * T; e.y = e.by + q[1] * T; e.px = e.x; e.py = e.y; e.vx = e.vy = 0; e.dir = faceP(e, P);
    const g = nulNext(W, e, k), s = e.pts[g]; e.g = g; e.gx = e.bx + s[0] * T; e.gy = e.by + s[1] * T; e.u = u;
    e.st = e.sc ? 3 : u < .14 && e.fo0 ? 2 : u > e.per - NUL_GHOST ? 1 : 0; e.fo0 = 1;                                                        // 0 here · 1 here, ghost of the next spot showing · 2 just arrived, still see-through · 3 knocked to pieces, on his way to the ghost
  },
  contact(W, e, how, P) {
    if (e.st === 3 || e.st === 2 && how === 'touch') return 1;
    if (how === 'stomp' && e.n > 1) { e.n--; e.q = 0; bounceOff(W, P, e.y); if (P.grav < 0) P.vy = Math.abs(P.vy); addCombo(W, 'stomp', e.x + 7, e.y, 150, 6); emit(W, 'stomp', e.x + 7, e.y, { n: W.combo }); const { u } = nulU(W, e), w = e.per - NUL_GHOST; if (u < w) e.fo = (e.fo || 0) - (w - u); e.sc = 1; e.st = 3; return 1; }   // lives left: straight on to the next spot, half a second from now
    return 0;
  },
};

// ---------------------------------------------------------------- THE HOLLOW COURT
//  masks: 0 the Crown (pride) · 1 the Maw (hunger) · 2 the Weeper (fear). The mask that takes the last blow of a phase breaks (bit e.b): its husk still hangs in the
//  room and a brother takes over its attack, so in phase 3 one lonely mask does everything. The two listeners (or husks) wait at posts just above the surface you
//  walk on: they never hurt.
//   C dart     hovers off to your side, aims .79/.73/.67 s (line locks .24 s before), swoops through your spot and 34 px on. Phase 2: twice. Phase 3: the room
//              turns over between the two
//   M chomp    lands beside you, gapes .75 s, then snaps after you in 3-4 hops of 64 px: slower than you run
//   W tears    weeps from the opposite side for 3 s, following you: keep walking
//   F flip     the bell tolls 1.15/1.05/.95 s, then floor and ceiling trade places
//   X fangs    the same, but dark fangs wait in two of four fields over there: be under a free field when it tolls (tell 1.6 s)
//   V verdict  (phase 2+) all three line up in the middle of the room (.8 s), then every whole mask in turn flashes .4 s and spits a fan of three orbs at you, twice round.
//              The last mask alone throws two rings of nine instead. Dash pops an orb
//  a dart, a chomp or two tears that meet a listener: CLASH, the speaker drops face up (open 2.7/2.5/2.3 s)
ARENAS.bossKing2 = [`
##############################
##############################
##############################
|............................|
|............................|
|............................|
|............................|
|.....................B......|
|............................|
|............................|
|............................|
|............................|
##############################
##############################
##############################`, { arena: 1, B: ['bossKing2'] }];
const NUL_PAT = ['', 'CMFWCFMWF', 'CXVMFWXCVMF', 'CVXWMXVCWX'], NMX = ['mx0', 'mx1', 'mx2'], NMY = ['my0', 'my1', 'my2'];
const nulF = W => arenaOf(W).y1 - 48, nulK = W => arenaOf(W).y0 + 48;                       // the two surfaces
const nulY = (W, g, h) => g > 0 ? nulF(W) - h : nulK(W) + h;                                 // a point h above the surface gravity g pulls to
function nulGrav(W, g) {                           // turn the arena over (W.flow overrides the level's own flow layer)
  if (g > 0) { W.flow = null; return; } const A = arenaOf(W), f = W.L.flow.slice(); for (let r = A.y0 / T; r < A.y1 / T; r++) for (let c = A.x0 / T; c < A.x1 / T; c++) f[r * W.w + c] = FL_ANTI; W.flow = f;
}
const nulWho = (e, k) => { let i = k === 'C' ? 0 : k === 'M' ? 1 : 2; while (e.b >> i & 1) i = (i + 1) % 3; return i; };             // who speaks: the natural owner of the attack, or the next brother who is still whole
const nulPost = (e, j) => j ? e.m === 2 ? 1 : 2 : e.m === 0 ? 1 : 0;                         // which mask waits at post j
function nulPosts(W, e, P) {                       // one post left, one right, as far from you as they can: you have to go and stand by them
  const A = arenaOf(W), pick = (a, b) => { const l = Math.abs(P.x + 5 - A.x0 - a * T) > Math.abs(P.x + 5 - A.x0 - b * T); return A.x0 + (l === (rnd(W) < .8) ? a : b) * T; }; e.p0 = pick(4.5, 10.5); e.p1 = pick(19.5, 25.5);
}
function nulGlide(e, i, x, y, sp, k = 4) { const a = NMX[i], b = NMY[i], dx = clamp((x - e[a]) * k, -sp, sp), dy = clamp((y - e[b]) * k, -sp, sp); e[a] += dx * DT; e[b] += dy * DT; }
EN.nultear = { kind: 'haz', w: 8, h: 11, m: 1, boss: 1, upd(W, e) { e.tm += DT; if (e.tm < .16) return; e.vy = toward(e.vy, e.g * 250, 520 * DT); e.y += e.vy * DT; const b = bossOf(W); if (e.g > 0 ? e.y + 11 > nulF(W) : e.y < nulK(W)) { e.dead = 1; emit(W, 'puff', e.x + 4, e.y + 5, { spit: 1 }); return; } if (b && b.st === 8) for (let j = 0; j < 2; j++) { const i = nulPost(b, j); if (Math.abs(e.x + 4 - b[NMX[i]]) < 16 && Math.abs(e.y + 5 - b[NMY[i]]) < 18) { e.dead = 1; emit(W, 'splash', e.x + 4, e.y + 5, { v: 60 }); b.q = (b.q || 0) + 1; if (b.q >= 2) nulClash(W, b, j); return; } } }, hit(W, e, P) { if (e.tm > .16 && hurt(W, 'tear', e.x + 4)) e.dead = 1; } };
EN.nulfang = { kind: 'haz', w: 24, h: 24, m: 4, boss: 1, upd(W, e) { const t0 = e.tm; e.tm += DT; if (t0 < e.warn && e.tm >= e.warn && e.snd) emit(W, 'screech', e.x + 12, e.y + 12); if (e.tm > e.warn + .85) e.dead = 1; }, hit(W, e) { if (e.tm > e.warn + .05 && e.tm < e.warn + .75) hurt(W, 'fang', e.x + 12); } };   // g: the surface it grows from (1 floor, -1 ceiling)
function nulClash(W, e, j) {
  if (e.dying || e.st === 9 || e.st === 10) return; const i = nulPost(e, j), x = e[NMX[i]], y = e[NMY[i]]; emit(W, 'crush', x, y); emit(W, 'clank', x, y); emit(W, 'thud', e.x + 17, e.y + 17, { big: 1 }); addCombo(W, 'kick', x, y, 200, 6);
  for (const o of W.ents) if (!o.dead && EN[o.t].boss) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, o.y + o.h / 2, { spit: 1 }); } e.st = 9; e.tm = 0; e.cj = j; e.mid = 0; e.vx = (sgn(e.x + 17 - x) || 1) * 70; e.vy = -e.g * 90; e.q = 0;
}
EN.bossKing2 = {
  kind: 'boss', name: 'The Hollow Court', title: 'Three Faces, No King', w: 34, h: 34, hp: 7,
  make(e) { e.wake = 60 * T; const x = e.x + 17, y = e.y + 17; e.m = 0; e.b = 0; e.g = 1; for (let i = 0; i < 3; i++) { e[NMX[i]] = x + (i - 1) * 54; e[NMY[i]] = y + (i === 1 ? -14 : 0); } e.p0 = x - 200; e.p1 = x + 40; },
  init(W) { nulGrav(W, 1); },
  upd(W, e, P) {
    const A = arenaOf(W), F = nulF(W), K = nulK(W), C = (A.x0 + A.x1) / 2, ph = e.ph || 1, mx = NMX[e.m], my = NMY[e.m], sync = () => { e.x = e[NMX[e.m]] - 17; e.y = e[NMY[e.m]] - 17; };
    if (bossIdle(W, e)) { if (e.dying) { if (W.flow) nulGrav(W, 1); e.g = 1; nulGlide(e, e.m, C, F - 70, 90); sync(); } else { e.px = e.x; e.py = e.y; } return; }
    e.tm += DT; const px = P.x + 5, st = e.st, g = e.g, ht = g > 0 ? F - P.y - 7.5 : P.y + 7.5 - K, next = (s, t) => { e.st = s; e.tm = t || 0; };
    if (!e.in) { e.in = 1; next(20); e.n = 0; nulPosts(W, e, P); emit(W, 'rumble', C, F); return; }
    // the listeners keep to their posts and stay polite
    for (let j = 0; j < 2; j++) { const i = nulPost(e, j); if ((st === 9 || st === 10) && j === e.cj && e.tm < (st === 9 ? 9 : .6)) nulGlide(e, i, e['p' + j], nulY(W, g, 62), 120); else nulGlide(e, i, j ? e.p1 : e.p0, nulY(W, g, 24 + Math.sin(W.t * 2.2 + i * 2) * 2), st === 12 || st === 16 || st === 17 ? 0 : 190); }
    if (st === 16 || st === 17) for (let i = 0; i < 3; i++) nulGlide(e, i, C + (i - 1) * 64, (F + K) / 2 + (i === 1 ? -6 * g : 0), 330, 6);
    if (st === 20) { nulGlide(e, e.m, C, F - 78, 90); if (e.tm > 1 && !e.ro) { e.ro = 1; emit(W, 'roar', C, F - 78); } if (e.tm > 2.1) next(0); }
    else if (st === 21) {                          // a mask breaks: the court falls silent and gravity comes home
      nulGlide(e, e.m, C, F - 84, 150); if (e.tm > .7 && !e.br) { e.br = 1; emit(W, 'shatter', e[mx], e[my], { w: 34, h: 34, stone: 1 }); if (e.g < 0) { e.g = 1; nulGrav(W, 1); } nulPosts(W, e, P); }
      if (e.tm > 1.3 && ph === 3 && P.hp < W.maxHp && !e.gift) { e.gift = 1; spawn(W, 'item', C - 7, F - 14, { k: 'berry', still: 1 }); } if (e.tm > 2) { e.br = 0; emit(W, 'roar', e[mx], e[my]); next(0); }
    } else if (st === 0) {                         // whose turn is it? The next speaker comes forward
      if (!e.k2) { const k = NUL_PAT[ph][e.n++ % NUL_PAT[ph].length]; e.k = k; e.k2 = 1; e.c = 0; e.q = 0; if (k !== 'F' && k !== 'X' && k !== 'V') e.m = nulWho(e, k); nulPosts(W, e, P); e.sd = px < C ? 1 : -1; if (k === 'F' || k === 'X') { e.k2 = 0; return nulToll(W, e, next, k, A); } if (k === 'V') { e.k2 = 0; e.sp = -1; next(16); emit(W, 'snort', C, (F + K) / 2); return; } }
      const k = e.k; nulGlide(e, e.m, clamp(px + e.sd * (k === 'W' ? 40 : k === 'M' ? 112 : 122), A.x0 + 36, A.x1 - 36), nulY(W, g, k === 'C' ? 72 : k === 'M' ? 24 : 122), 230);
      if (e.tm > [0, .75, .6, .5][ph]) { e.k2 = 0; next(k === 'C' ? 1 : k === 'M' ? 5 : 7); emit(W, 'snort', e[mx], e[my]); }
    }
    // --- C: the dart
    else if (st === 1) {
      const tl = e.c ? .6 : .85 - ph * .06; if (e.tm < tl - .24) { e.tx = clamp(px, A.x0 + 34, A.x1 - 34); e.ty = nulY(W, g, clamp(ht, 18, 118)); } if (e.tm > tl) { const dx = e.tx - e[mx], dy = e.ty - e[my], d = Math.hypot(dx, dy) || 1; e.vx = dx / d * 340; e.vy = dy / d * 340; e.du = d / 340; e.dir = sgn(dx) || 1; next(2); emit(W, 'dash', e[mx], e[my], { dx: e.vx / 340, dy: e.vy / 340, air: 1 }); }
    } else if (st === 2) {
      if (e.tm >= e.du) { if (!e.lv) { e.lv = 1; e.vx = e.dir * 340; e.vy = 0; } } e[mx] = clamp(e[mx] + e.vx * DT, A.x0 + 33, A.x1 - 33); e[my] += e.vy * DT; if (nulBump(W, e, 27)) { e.lv = 0; sync(); return; }
      if (e.tm > e.du + .1) { e.lv = 0; e.vx = e.vy = 0; if (++e.c < (ph > 1 ? 2 : 1)) { if (ph === 3) { e.mid = 1; nulToll(W, e, next, 'F', A); } else next(3); } else next(4); }
    } else if (st === 3) { const s = px < C ? 1 : -1; if (e.tm < DT * 1.5) e.sd = Math.abs(px - e[mx]) > 70 ? sgn(e[mx] - px) : s; nulGlide(e, e.m, clamp(px + e.sd * 118, A.x0 + 36, A.x1 - 36), nulY(W, g, 72), 260); if (e.tm > .5) { next(1); emit(W, 'snort', e[mx], e[my]); } }
    else if (st === 4) { nulGlide(e, e.m, e[mx], nulY(W, g, 64), 80); if (e.tm > .5) next(0); }
    // --- M: the chomp
    else if (st === 5) { if (e.tm < .3) e.dir = sgn(px - e[mx]) || 1; nulGlide(e, e.m, e[mx], nulY(W, g, 18), 120); if (e.tm > .75) { next(6); e.hop = 0; } }
    else if (st === 6) {
      const wait = .32 - ph * .02; if (e.hop === 0) { if (e.tm > (e.c ? wait : 0)) { if (e.c++ >= (ph > 1 ? 4 : 3)) { next(4); } else { e.hop = 1; e.tm = 0; e.fx = e[mx]; e.dir = sgn(px - e.fx) || e.dir; e.tx = clamp(e.fx + e.dir * clamp(Math.abs(px - e.fx) + 6, 30, 64), A.x0 + 33, A.x1 - 33); emit(W, 'hop', e.fx, nulY(W, g, 0)); } } }
      else { const u = Math.min(1, e.tm / .34); e[mx] = lerp(e.fx, e.tx, u); e[my] = nulY(W, g, 18 + Math.sin(u * Math.PI) * 30); if (nulBump(W, e, 27)) { sync(); return; } if (u >= 1) { e.hop = 0; e.tm = 0; emit(W, 'bonk', e[mx], nulY(W, g, 0), { hit: 1 }); emit(W, 'thud', e[mx], nulY(W, g, 0)); } }
    }
    // --- W: the tears
    else if (st === 7) { nulGlide(e, e.m, clamp(px + e.sd * 40, A.x0 + 30, A.x1 - 30), nulY(W, g, 122), 60); if (e.tm > .75) { next(8); e.c = 0; e.vx = 0; } }
    else if (st === 8) {
      const v = 80 + ph * 7; e.vx = toward(e.vx, clamp((px - e[mx]) * 4, -v, v), 300 * DT); e[mx] = clamp(e[mx] + e.vx * DT, A.x0 + 30, A.x1 - 30); e[my] = nulY(W, g, 122 + Math.sin(W.t * 6) * 2);
      if (e.tm > e.c * (.36 - ph * .03) && e.tm < 2.7) { const s = e.c++ % 2 ? 1 : -1; spawn(W, 'nultear', e[mx] + s * 8 - 4, e[my] + g * 14 - 5, { g, vy: g * 20, k: e.c }); if (e.c % 2) emit(W, 'spit', e[mx], e[my]); } if (e.tm > 3.4) next(4);
    }
    // --- the clash, and the moment it buys you
    else if (st === 9) { e.vy += g * 620 * DT; e.vx = toward(e.vx, 0, 60 * DT); e[mx] = clamp(e[mx] + e.vx * DT, A.x0 + 33, A.x1 - 33); e[my] += e.vy * DT; const y = nulY(W, g, 17); if (e.vy * g > 0 && (e[my] - y) * g >= 0) { e[my] = y; e.vx = e.vy = 0; next(10); emit(W, 'thud', e[mx], nulY(W, g, 0), { big: 1 }); } }
    else if (st === 10) { if (e.tm > 2.9 - ph * .2) next(15); }
    else if (st === 15) { nulGlide(e, e.m, clamp(e[mx] + (px < e[mx] ? 60 : -60) * (e.tm < .3 ? 1 : 0), A.x0 + 36, A.x1 - 36), nulY(W, g, 80), 200); if (e.tm > .7) next(0); }
    // --- V: the verdict
    else if (st === 16) { if (e.tm > .8) { next(17); e.c = 0; } }
    else if (st === 17) {
      const al = [0, 1, 2].filter(i => !(e.b >> i & 1)), n = al.length > 1 ? al.length * 2 : 2, per = al.length > 1 ? .5 : 1.05, i = al[e.c % al.length]; e.sp = e.c < n && e.tm > e.c * per ? i : -1;       // e.sp: the mask that is about to spit
      if (e.c < n && e.tm > e.c * per + .4) { const x = e[NMX[i]], y = e[NMY[i]], a0 = Math.atan2(P.y + 7 - y, px - x); if (al.length > 1) for (let q = -1; q <= 1; q++) spawn(W, 'kingorb', x - 5, y - 5, { vx: Math.cos(a0 + q * .42) * 122, vy: Math.sin(a0 + q * .42) * 122, k: q + 1 }); else for (let q = 0; q < 9; q++) { const a = a0 + (q + (e.c ? .5 : 0)) / 9 * TAU; spawn(W, 'kingorb', x - 5, y - 5, { vx: Math.cos(a) * 104, vy: Math.sin(a) * 104, k: q }); } emit(W, 'spit', x, y); e.c++; }
      if (e.c >= n && e.tm > n * per + 1.1) { e.sp = -1; next(0); }
    }
    // --- F, X: the bell tolls, the room turns over
    else if (st === 12) {
      const tl = e.k === 'X' ? 1.6 : 1.25 - ph * .1; nulGlide(e, e.m, C, (F + K) / 2, 160); const l = Math.floor((tl - e.tm) / .3); if (l !== e.tk && l >= 0) { e.tk = l; emit(W, 'tick', C, (F + K) / 2); } if (e.tm > tl) { e.g = -g; nulGrav(W, e.g); next(13); emit(W, 'rumble', C, (F + K) / 2); emit(W, 'crush', C, nulY(W, e.g, 0)); }
    } else if (st === 13) { nulGlide(e, e.m, C, (F + K) / 2, 160); if (e.tm > (e.k === 'X' ? 1.05 : .75)) { if (e.mid) { e.mid = 0; next(3); } else next(0); } }
    sync(); if (P.st === 'play') e.dir = st === 2 || st === 6 ? e.dir : px < e[mx] ? -1 : 1;
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const st = e.st, open = st === 10, shot = how === 'shot' || how === 'frost' || how === 'shell', x = P.x + 5; if (st >= 20 || st === 9 || st === 15) return shot ? 0 : 1;
    if (shot) { if (open) nulHurt(W, e, how === 'shell' ? 1 : .5, x, P.y); else emit(W, 'clank', e.x + 17, e.y + 17); return 1; }
    if (how === 'stomp' || how === 'pound' || how === 'over' || how === 'dash' && open) {
      if (open || how === 'over') nulHurt(W, e, 1, x, P.y + 8); else if (e.hitT <= 0) emit(W, 'clank', x, e.y + 17);
      if (how === 'dash') { P.dashT = 0; P.vx = faceP(e, P) * 180; P.vy = -170 * P.grav; P.lock = .15; P.dashN = Math.max(1, P.dashN); } else { bounceOff(W, P, e.y); P.vy = -P.grav * Math.max(300, Math.abs(P.vy)); P.vx = (x < e.x + 17 ? -1 : 1) * 120; P.lock = .12; } return 1;
    }
    if (st !== 2 && st !== 6 && st !== 5 || e.hitT > .3) return 1; if (boxHit(P, e, 6)) hurt(W, 'boss', e.x + 17); return 1;      // only the dart and the jaws hurt
  },
};
function nulBump(W, e, r) { for (let j = 0; j < 2; j++) { const i = nulPost(e, j); if (Math.hypot(e[NMX[e.m]] - e[NMX[i]], e[NMY[e.m]] - e[NMY[i]]) < r) { nulClash(W, e, j); return 1; } } return 0; }
function nulToll(W, e, next, k, A) {
  next(12); e.tk = -1; const g = -e.g; emit(W, 'toll', (A.x0 + A.x1) / 2, nulY(W, g, 0)); if (k !== 'X') return; const Z = [[0, 2], [1, 3], [1, 2], [0, 3]][Math.floor(rnd(W) * 3.99)];
  for (const z of Z) for (let i = 0; i < 4; i++) spawn(W, 'nulfang', A.x0 + 16 + z * 112 + 4 + i * 27, g > 0 ? nulF(W) - 24 : nulK(W), { g, warn: 1.85, k: i, snd: i === 0 ? 1 : 0 });
}
function nulHurt(W, e, n, x, y) {
  const p0 = e.ph; if (!bossDmg(W, e, n, x, y)) return; if (e.dying) { nulGrav(W, 1); return; }
  if (e.ph !== p0) { e.b |= 1 << e.m; e.newPh = 0; e.n = 0; e.st = 21; e.tm = 0; e.br = 0; } else if (n >= 1) { e.st = 15; e.tm = 0; }
}
