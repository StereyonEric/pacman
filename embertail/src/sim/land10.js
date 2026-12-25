// ============================================================================
// sim/land10.js : GLOAMCAP MARSH (world 10, theme bog)
//   foes      gulper (tongue lash; its back is a trampoline) · sporecap (leaves a one-time spore cloud) ·
//             dragonfly (a living ferry with a lance for a nose) · leecher (clings and slows until you dash)
//   captain   capGulp  OLD GULP · guardian  bossMire  MOTHER MIRE
// Options, sizes and every state number are listed in docs/land_bog.md
// ============================================================================
const bogPy = (W, P) => MIR ? W.h * T - P.y - 15 : P.y;       // the hero's height as a walker on an upside-down ceiling sees it
const bogFree = (W, x, y0, y1) => { for (let y = y0; y < y1; y += 12) if (!freeAt(W, x - 2, y, 4, 4)) return 0; return 1; };
const bogWet = t => t === WATER || t === QSAND;
// gravity, or floating half out of water and mud
function bogSit(W, e) {
  const cx = e.x + e.w / 2, b = e.y + e.h - 2; if (!bogWet(liqAt(W, cx, b))) { e.fl = 0; fallE(W, e); return; }
  let r = Math.floor(b / T), n = 0; while (n++ < 8 && bogWet(liqAt(W, cx, r * T - 8))) r--;
  const ty = r * T + 3 - e.h * .55 + (e.sq > 0 ? 6 : 0) + Math.sin(foeT(W, e) * 2 + e.id) * 1.2; e.fl = 1; e.gr = 0; e.vy = clamp((ty - e.y) * 7, -70, 90); if (moveY(W, e, e.vy * DT)) e.vy = 0;
}
// ---------------------------------------------------------------- GULPER  0 watching · 1 eyes bulge (tell) · 2 tongue out · 3 tongue back · 4 dazed (its tongue was dashed)
// the lash runs on e.lt: tell → out → held .08 s → limp and harmless on the way back. per = lash on a clock (with ph) instead of when Cinder is in front
EN.gulper = {
  kind: 'foe', walker: 1, dyn: 1, w: 22, h: 16, m: 3, stomp: 0, dash: 1, fire: 1, frz: 1, pts: 200,
  make(e) { e.rng = e.rng || 6; e.tell = Math.max(.4, e.tell || .55); e.wait = e.wait || 1.1; e.sp = e.sp || 420; e.pw = e.pw || 1; e.lt = -1; e.len = 0; if (e.d) e.dir = e.d; e.ph = e.ph || 0; },
  upd(W, e, P) {
    bogSit(W, e); if (e.sq > 0) e.sq -= DT; if (P.ground) e.cl = 0; e.tm += DT;
    if (e.bt > 0) { e.bt -= DT; if (P.st === 'play' && !e.bh && P.pin & IN.J && P.vy * P.grav < 0) { e.bh = 1; e.bt = 0; P.vy = -430 * e.pw * P.grav; P.buf = 0; } }      // a late press still gets the high bounce
    if ((e.fo || 0) !== (e.f0 || 0)) { e.f0 = e.fo; e.lt = -1; e.tm = 0; e.len = 0; e.st = 0; e.mute = 1; e.mk = 0; }                                               // thawed: never resumes in the middle of a lash
    if (e.st === 4) { e.len = 0; if (e.tm > 1.5) { e.st = 0; e.tm = 0; } return; }
    const py = bogPy(W, P), cx = e.x + 11, dx = P.x + 5 - cx, full = e.rng * T, near = Math.abs(dx) < full + 8 && py + 15 > e.y - 20 && py < e.y + 16;
    if (e.per) { const k = (foeT(W, e) + e.ph) % e.per; if (e.mute && k >= e.mk) { e.mk = k; e.st = 0; e.len = 0; return; } e.mute = 0; e.lt = k; if (!e.st && !e.d) bogTurn(e, dx); }
    else if (e.lt >= 0) e.lt += DT;
    else { if (!e.d) bogTurn(e, dx); if (e.tm > e.wait && !(e.sq > 0) && near && dx * e.dir > 0 && P.st === 'play') { e.lt = 0; } }
    if (e.lt < 0) { e.st = 0; e.len = 0; return; }
    if (e.lt < e.tell) { if (e.st !== 1) { e.st = 1; e.len = 0; if (Math.abs(dx) < 16 * T) emit(W, 'snort', cx, e.y); } return; }
    const t = e.lt - e.tell, my = e.y + 9; if (e.st === 1 || e.L === undefined) { let L = 0; while (L < full && freeAt(W, cx + e.dir * (11 + L + 2) - 2, my, 4, 5) && !isSlope(tAt(W, Math.floor((cx + e.dir * (13 + L)) / T), Math.floor((my + 4) / T)))) L += 4; e.L = L; if (Math.abs(dx) < 16 * T) emit(W, 'spit', cx + e.dir * 11, my); }
    const out = Math.max(.05, e.L / e.sp), back = out * 1.3 + .05;
    if (t < out + .08) {
      e.st = 2; e.len = e.L * Math.min(1, t / out); const x0 = e.dir > 0 ? cx + 9 : cx - 9 - e.len;
      if (P.st === 'play' && P.x + 9 > x0 && P.x + 1 < x0 + e.len && py + 14 > my && py + 2 < my + 6) { if (P.dashT > 0) { e.st = 4; e.tm = 0; e.lt = -1; e.len = 0; emit(W, 'thud', P.x + 5, P.y + 8); W.comboT = Math.max(W.comboT, .6); e.mute = 1; e.mk = 0; } else hurt(W, 'tongue', cx); }
    } else if (t < out + .08 + back) { e.st = 3; e.len = e.L * (1 - (t - out - .08) / back); }
    else { e.st = 0; e.len = 0; e.tm = 0; if (!e.per) e.lt = -1; }
  },
  contact(W, e, how, P) {
    if (how === 'touch' && (e.sq > 0 || e.st === 4)) return 1; if (how !== 'stomp' && how !== 'pound') return 0;
    const hi = P.pin & IN.J, v = (how === 'pound' ? 505 : hi ? 430 : 330) * e.pw; bounceOff(W, P, e.y); P.vy = -v * P.grav; P.jumping = 0; P.sb = 0; e.sq = .35; e.bt = .12; e.bh = hi || how === 'pound' ? 1 : 0; if (!e.per && e.lt < e.tell) { e.lt = -1; e.st = 0; e.tm = Math.min(e.tm, e.wait - .6); }
    if (!e.cl) { e.cl = 1; addCombo(W, 'stomp', e.x + 11, e.y, 100, 5); } W.comboT = Math.max(W.comboT, .9); emit(W, 'spring', e.x + 11, e.y, { hi: e.bh, n: W.combo }); return 1;
  },
};
const bogTurn = (e, dx) => { if (dx * e.dir < -4) { e.tn = (e.tn || 0) + DT; if (e.tn > .35) { e.dir *= -1; e.tn = 0; } } else e.tn = 0; };
// ---------------------------------------------------------------- SPORECAP  strolls, stops to sniff, turns at ledges. Popping it with your body leaves a cloud: one bounce, then gone
EN.sporecap = {
  kind: 'foe', walker: 1, dyn: 1, w: 16, h: 15, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 150,
  make(e) { e.sp = e.sp || 26; }, init(W, e) { if (e.d) e.dir = e.d; bogNest(W, e); },
  upd(W, e) { if (e.bn > 0) { e.bn -= DT; fallE(W, e); return; } e.tm += DT; const k = (e.tm + e.id * .37) % 2.6; e.st = k > 2 ? 1 : 0; if (e.st) { e.vx = 0; fallE(W, e); } else walk(W, e, e.sp, 1); },
  contact(W, e, how, P) { if (e.bn > 0 && how !== 'over') return 1; if (how !== 'touch') spawn(W, 'bogcloud', e.x + e.w / 2 - 14, e.y - 2, { by: e.y - 2, g: e.up ? 1 : -1, rs: (e.rise === undefined ? 2 : e.rise) * T, life: e.life || 6 }); return 0; },
};
EN.bogcloud = {
  kind: 'trig', w: 28, h: 16, m: 0,
  upd(W, e) { e.tm += DT; const y = e.by + e.g * e.rs * (1 - Math.exp(-e.tm * 3)) + Math.sin(e.tm * 2.2) * 1.5; if (freeAt(W, e.x + 6, y, 16, 14)) e.y = y; if (e.tm > e.life) { e.dead = 1; emit(W, 'puff', e.x + 14, e.y + 8); } },
  hit(W, e, P) { const v = P.vy * P.grav; if (e.tm < .12 || P.ground || v < -60 && P.dashT <= 0) return; e.dead = 1; const hi = P.pin & IN.J || P.pound === 2; P.vy = -(hi ? 385 : 300) * P.grav; P.dashT = 0; P.pound = 0; P.dashN = dashMax(W); P.jets = 1; P.jumping = 0; P.cut = 0; P.lastWall = 0; P.wk = 0; P.fly = 0; addCombo(W, 'pop', e.x + 14, e.y + 8, 50, 3); emit(W, 'pop', e.x + 14, e.y + 8, { hi, c: 1, spore: 1 }); },
};
// keeps an eye on a creature the road needs: `back` seconds after it is gone a new one fades in where it belongs (harmless while e.bn > 0)
EN.bognest = {
  kind: 'deco', upd(W, e) { for (const o of W.ents) if (o.id === e.fid && !o.dead) { e.tm = 0; return; } e.tm += DT; if (e.tm < e.back) return; e.tm = 0; const n = { fz: 0, ...e.tpl, aw: 1, nst: 1, bn: .6 }; if (EN[n.t].init) EN[n.t].init(W, n, W.P); W.ents.push(n); emit(W, 'orbBack', n.x + n.w / 2, n.y + n.h / 2); },
};
function bogNest(W, e) { if (!e.back || e.nst) return; e.nst = 1; const tpl = W.L.ents.find(o => o.id === e.id); if (tpl) spawn(W, 'bognest', tpl.x, tpl.y, { w: 4, h: 4, fid: e.id, back: e.back, tpl }); }
// ---------------------------------------------------------------- DRAGONFLY  0 hovering · 1 about to dart (.45 s, points at the next spot) · 2 darting
// its back always carries you; only its front, and only while darting, hurts. Leap off in mid-dart and you keep its speed
// pts [[0,0],[6,-2],…] tiles from its cell (or dx,dy for one hop) · wait · sp px/s · ph s · loop:1 round trip · ride:1 waits for a rider · back s until it returns after being beaten
const BOGFLY = .45;
function bogFlyAt(e, t) {                          // closed form, so that several of them stay in step for ever
  const n = e.pts.length, legs = e.loop ? n : 2 * n - 2; let sum = 0; for (let i = 0; i < legs; i++) sum += e.wait + bogFlyD(e, i, legs); t = ((t % sum) + sum) % sum;
  for (let i = 0; i < legs; i++) { const d = bogFlyD(e, i, legs); if (t < e.wait) { bogF.i = i; bogF.st = t > e.wait - BOGFLY ? 1 : 0; bogF.k = 0; break; } t -= e.wait; if (t < d) { bogF.i = i; bogF.st = 2; bogF.k = t / d; break; } t -= d; }
  const a = e.pts[bogFlyN(e, bogF.i, n)], b = e.pts[bogFlyN(e, (bogF.i + 1) % legs, n)], s = bogF.k * bogF.k * (3 - 2 * bogF.k); bogF.x = (a[0] + (b[0] - a[0]) * s) * T; bogF.y = (a[1] + (b[1] - a[1]) * s) * T; bogF.d = b[0] - a[0]; bogF.e = b[1] - a[1]; return bogF;
}
const bogF = { i: 0, st: 0, k: 0, x: 0, y: 0, d: 0, e: 0 }, bogFlyN = (e, i, n) => e.loop ? i % n : i < n ? i : 2 * n - 2 - i;
const bogFlyD = (e, i, legs) => { const n = e.pts.length, a = e.pts[bogFlyN(e, i, n)], b = e.pts[bogFlyN(e, (i + 1) % legs, n)]; return Math.max(.3, Math.hypot(b[0] - a[0], b[1] - a[1]) * T / e.sp); };
EN.dragonfly = {
  kind: 'foe', dyn: 1, w: 30, h: 10, m: 3, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200, top: e => !(e.bn > 0),
  make(e) { e.pts = e.pts || [[0, 0], [e.dx === undefined && !e.dy ? 6 : e.dx || 0, e.dy || 0]]; e.wait = Math.max(BOGFLY + .1, e.wait || 1); e.sp = e.sp || 190; e.ph = e.ph || 0; if (e.back === undefined) e.back = 4; e.y -= 3; e.bx = e.x; e.by = e.y; e.i = 0; e.wake = 34 * T; },
  init(W, e) { bogNest(W, e); },
  upd(W, e, P) {
    const ox = e.x, oy = e.y, on = P.ride === e.id && P.st === 'play'; if (e.bn > 0) e.bn -= DT; if (e.sf > 0) e.sf -= DT; if (e.rg > 0) e.rg -= DT; if ((e.fo || 0) !== (e.f0 || 0)) { e.f0 = e.fo; e.sf = .4; }
    if (!e.ride) { const f = bogFlyAt(e, foeT(W, e) + e.ph); if (f.st === 1 && e.st !== 1 && Math.abs(P.x - e.x) < 14 * T) emit(W, 'tick', e.x + 15, e.y); e.st = f.st; e.x = e.bx + f.x; e.y = e.by + f.y; if (f.d) e.dir = sgn(f.d); e.nx = f.d; e.ny = f.e; }
    else {                                         // the patient ferry: hop by hop with you aboard, home again when left alone
      e.tm += DT; const n = e.pts.length, go = e.st === 0 ? on ? e.i < n - 1 ? 1 : 0 : e.i > 0 && e.tm > (e.home || 2.5) ? -1 : 0 : 0; if (on && e.st === 0 && e.i === n - 1) e.tm = 0;
      if (e.st === 0) { if (go > 0 && e.tm > Math.min(.15, e.wait) || go < 0) { e.st = 1; e.j = e.i + go; e.tm = 0; const a = e.pts[e.i], b = e.pts[e.j]; e.nx = b[0] - a[0]; e.ny = b[1] - a[1]; if (e.nx) e.dir = sgn(e.nx); emit(W, 'tick', e.x + 15, e.y); } }
      else if (e.st === 1) { if (e.tm > BOGFLY) { e.st = 2; e.tm = 0; } }
      else { const a = e.pts[e.i], b = e.pts[e.j], k = Math.min(1, e.tm / Math.max(.3, Math.hypot(e.nx, e.ny) * T / e.sp)), s = k * k * (3 - 2 * k); e.x = e.bx + lerp(a[0], b[0], s) * T; e.y = e.by + lerp(a[1], b[1], s) * T; if (k >= 1) { e.st = 0; e.i = e.j; e.tm = 0; } }
    }
    const dx = e.x - ox, dy = e.y - oy; e.vx = dx / DT; e.vy = dy / DT; if (Math.abs(e.vx) > 900 || Math.abs(e.vy) > 900) { e.vx = e.vy = 0; e.rd = 0; if (on) P.ride = 0; return; }   // back from sleep somewhere else on its round
    if (on) { e.rd = 1; if (dx) moveX(W, P, dx); if (!freeAt(W, P.x, e.y - 15, 10, 15)) P.ride = 0; else P.y = e.y - 15; }
    else if (e.rd) { e.rd = 0; e.rg = .2; if (P.st === 'play' && P.vy * P.grav < -100 && P.dashT <= 0) { P.vx = clamp(P.vx + e.vx * .75, -330, 330); if (e.vy < 0) P.vy += e.vy * .4; W.comboT = Math.max(W.comboT, .5); } }
  },
  contact(W, e, how, P) {
    if (how === 'over' || how === 'dash') return P.ride === e.id || e.rg > 0 ? 1 : 0; if (P.ride === e.id || e.bn > 0 || e.rg > 0) return 1;
    if (P.grav > 0 && !P.ground && P.vy > -40 && P.py + 15 <= e.py + 7 && freeAt(W, P.x, e.y - 15, 10, 15)) { P.y = e.y - 15; P.vy = 0; P.ride = e.id; P.ground = 1; P.pound = 0; P.dashN = dashMax(W); P.jets = 1; P.jumping = P.cut = 0; P.lastWall = 0; P.wk = 0; return 1; }   // it scoops up whoever it catches from below
    if (e.st !== 2 || e.sf > 0 || !boxHit(P, e, 3)) return 1; const ax = P.x + 5 - e.x - 15, ay = P.y + 8 - e.y - 5; return ax * e.vx + ay * e.vy > 0 ? 0 : 1;
  },
};
// ---------------------------------------------------------------- LEECHER  0 hanging · 1 stretching (tell) · 2 dropping · 3 crawling · 4 clinging: slow and heavy until you dash · 5 full, harmless
EN.leecher = {
  kind: 'foe', w: 12, h: 14, m: 1, stomp: 1, dash: 1, fire: 1, frz: 1, pts: 200,
  make(e, L, c, r) { e.y = r * T; e.tell = Math.max(.4, e.tell || .45); e.rng = (e.rng === undefined ? 1.8 : e.rng) * T; e.slow = e.slow || .52; e.bite = Math.max(1.6, e.bite || 3); e.sp = e.sp || 24; },
  upd(W, e, P) {
    e.tm += DT; if (e.gc > 0) e.gc -= DT; const cx = e.x + 6, dx = P.x + 5 - cx;
    if (e.st === 0) { if (e.tm > .3 && P.st === 'play' && Math.abs(dx) < e.rng && P.y > e.y + 6 && P.y < e.y + 12 * T && bogFree(W, cx, e.y + 16, P.y)) { e.st = 1; e.tm = 0; emit(W, 'crackle', cx, e.y + 12); } }
    else if (e.st === 1) { if (e.tm > e.tell) { e.st = 2; e.tm = 0; e.vy = 30; } }
    else if (e.st === 2) { fallE(W, e); if (e.gr || e.tm > 3) { e.st = 3; e.tm = 0; e.gc = Math.max(e.gc || 0, .25); emit(W, 'thud', cx, e.y + 14); } }
    else if (e.st === 3) { if (e.gr && e.tm > .4) { if (Math.abs(dx) > 5) e.dir = sgn(dx); if (bogEdge(W, e)) { e.vx = 0; fallE(W, e); } else walk(W, e, e.sp, 0); } else fallE(W, e); }
    else if (e.st === 4) {
      if (P.st !== 'play' || Math.abs(P.x - 1 - e.x) > 26 || Math.abs(P.y - 6 - e.y) > 26) { bogOff(e, 3); return; }
      e.x = P.x - 1 - P.face * 3; e.y = P.y - 6; e.dir = P.face; e.vx = e.vy = 0;
      if (P.dashT > 0 || P.pound === 2 || P.over > 0 || P.roll > 0) { killFoe(W, e, 'dash'); P.dashN = Math.max(P.dashN, 1); return; }
      const lim = (P.swim ? PH.swimRun : PH.run) * e.slow; if (P.ground || !P.lock) { if (Math.abs(P.vx) > lim) P.vx = toward(P.vx, sgn(P.vx) * lim, 2600 * DT); } if (P.jumping && P.vy < -262) P.vy = -262;
      const l = e.bite - e.tm; if (l < 1.05 && Math.floor(l / .35) !== e.tk) { e.tk = Math.floor(l / .35); emit(W, 'tick', cx, e.y); } if (l <= 0) { if (hurt(W, 'leech', cx)) bogOff(e, 5); else e.tm = e.bite; }
    } else { fallE(W, e); if (e.gr) { e.dir = -faceP(e, P); if (!bogEdge(W, e)) walk(W, e, 13, 0); } }
  },
  contact(W, e, how, P) {
    if (how === 'over') return 0; if (e.st === 4) return 1; if (how === 'dash' || how === 'pound') return 0; if (how === 'stomp' && e.st >= 3) return 0; if (e.st === 5) return 1;
    if (e.gc > 0 || P.inv > 0 || !boxHit(P, e, 1)) return 1; for (const o of W.ents) if (o.t === 'leecher' && o !== e && o.st === 4 && !(o.fz > 0) && !o.dead) return 1;
    e.st = 4; e.tm = 0; e.tk = -1; e.gr = 0; emit(W, 'spit', P.x + 5, P.y); return 1;
  },
};
const bogEdge = (W, e) => { const c = Math.floor((e.dir > 0 ? e.x + e.w + 1 : e.x - 1) / T), r = Math.floor((e.y + e.h + 2) / T); return !e.slope && !sol(W, c, r) && !oneway(W, c, r) && !isSlope(tAt(W, c, r)) && !isSlope(tAt(W, c, r - 1)); };
function bogOff(e, st) { e.st = st; e.tm = 0; e.gr = 0; e.vx = 0; e.vy = -80; e.gc = .8; }
// ============================================================================
// CAPTAIN · OLD GULP  a sleepy old bullfrog who only wants his snacks and his nap, and blames you for the bellyache.
// He is far too soft to hurt (his back is a trampoline, his flanks just shove). What he breathes in, he swallows, so let it be a fizzcap:
// knock one off its stalk (run into it, stomp or dash) while he inhales, it flies down his throat, disagrees with him, and he rolls over, belly up: OPEN.
// States  0 blinking · 1 tongue tell .70/.62 s (e.th: 0 low along the floor, 48 at the ledge) · 2 tongue out · 3 tongue back
//         4 hiccup tell .6 s · 5 hiccups up what he ate: three globs · 6 leans back, jaws open .85 s · 7 inhaling 3.4 s · 8 swallowed a fizzcap .9 s
//         9 belly up, OPEN 3.0/2.7/2.4 s · 10 waking up, yawning 1.3 s · 11 crouch before the hop .75 s (e.tx: where he lands) · 12 in the air 1.0 s · 13 landed .4 s
//         14 hit, ow .4 s · 15 burp (after a breath, or after you) .6 s · 16 fast asleep before the fight
// ============================================================================
ARENAS.capGulp = [`
#............................#
#............................#
#............................#
#............................#
|............................|
|............................|
|............................|
|............................|
|............................|
|...........======...........|
|............................|
|.......................B....|
##############################
##############################
##############################`, { arena: 1, B: ['capGulp'] }];
const GULP_PAT = ['', 'IBIT', 'TIBI', 'ITBI'], gulpF = W => arenaOf(W).y1 - 48, gulpSpots = [96, 154, 218, 290];          // fizzcaps grow this far in front of his mouth; the second one on the ledge
const gulpMouth = e => e.x + 32 + e.dir * 27, gulpGo = (e, st) => { e.st = st; e.tm = 0; };
function gulpPod(W, e, k) {                         // a free spot for the next fizzcap: [x, y]
  const A = arenaOf(W), F = gulpF(W); for (let i = 0; i < 4; i++) { const q = (k + i) % 4, x = clamp(gulpMouth(e) + e.dir * gulpSpots[q], A.x0 + 40, A.x1 - 40), y = Math.abs(x - (A.x0 + A.x1) / 2) < 46 ? F - 48 : F; let used = 0; for (const o of W.ents) if ((o.t === 'gulppod' && o.st < 2 || o.t === 'gulpglob' && o.pod) && !o.dead && Math.abs((o.tx === undefined ? o.x + 8 : o.tx) - x) < 30) used = 1; if (!used) return [x, y]; } return null;
}
const gulpPods = W => { let n = 0; for (const o of W.ents) if (!o.dead && (o.t === 'gulppod' || o.t === 'gulpglob' && o.pod)) n++; return n; };
function gulpFeed(W, e, x, y) { if (e.st !== 7) return 0; gulpGo(e, 8); e.wind = 0; emit(W, 'thud', x, y, { big: 1 }); emit(W, 'gulp', x, y); addCombo(W, 'kick', x, y - 8, 100, 4); for (const o of W.ents) if (o.t === 'gulpburr' && !o.dead) { o.dead = 1; emit(W, 'puff', o.x + 6, o.y + 6); } return 1; }
EN.capGulp = {
  kind: 'boss', name: 'Old Gulp', title: 'Who Ate the Pond', w: 64, h: 46, hp: 5, m: 2,
  upd(W, e, P) {
    const A = arenaOf(W), F = gulpF(W), ph = e.ph || 1, mid = (A.x0 + A.x1) / 2, l = A.x0 + 20, r = A.x1 - 20 - 64; bossPen(W, P);
    if (e.k === undefined) { e.k = 0; e.n = 0; e.dir = -1; e.x = e.px = r; e.y = e.py = F - 46; e.st = 16; e.th = 0; e.len = 0; for (const q of [0, 1, 2]) { const p = gulpPod(W, e, q); if (p) spawn(W, 'gulppod', p[0] - 8, p[1] - 18, { st: 1 }); } }
    if (e.sq > 0) e.sq -= DT; if (P.ground) e.cl = 0;
    if (bossIdle(W, e)) { e.len = 0; e.wind = 0; if (e.dying && e.y < F - 46) e.y = Math.min(F - 46, e.y + 260 * DT); return; }
    bossMercy(W, e, P, 216, 52); if (!e.go) { e.go = 1; gulpGo(e, 10); emit(W, 'snort', e.x + 32, e.y); }
    e.tm += DT; const mx = gulpMouth(e), my = F - 22, px = P.x + 5, py = P.y + 8, next = () => { const q = GULP_PAT[ph], c = q[e.k++ % q.length]; gulpGo(e, c === 'T' ? 1 : c === 'B' ? 4 : 6); e.n = 0; e.hop = 0; e.rep = c === 'T' && ph > 1 ? 1 : 0; if (c === 'I') { emit(W, 'jet', mx, my); for (let i = gulpPods(W); i < 3; i++) { const p = gulpPod(W, e, 0); if (p) spawn(W, 'gulppod', p[0] - 8, p[1] - 18); } } else emit(W, 'snort', e.x + 32, e.y); };
    if (e.st === 0) { if (e.tm > (e.hop ? .4 : .9 - ph * .1)) { if ((px - e.x - 32) * e.dir < -14 && !e.hop) { e.hop = 1; const q = GULP_PAT[ph]; while (q[e.k % q.length] !== 'I') e.k++; gulpGo(e, 11); e.tx = e.dir < 0 ? l : r; emit(W, 'snort', e.x + 32, e.y); } else next(); } }      // somebody behind him: he hops away from the draught, and breathes in as soon as he has landed
    else if (e.st === 1) { if (e.tm < .3) e.th = P.y + 15 < F - 40 ? 48 : 0; if (e.tm > (e.rb ? .5 : .78 - ph * .08)) { gulpGo(e, 2); emit(W, 'spit', mx, my); } }
    else if (e.st === 2) {
      const L = ph > 1 ? 330 : 270, t = L / 460; e.len = L * Math.min(1, e.tm / t); const y0 = F - 14 - e.th, x0 = e.dir > 0 ? mx - 6 : mx + 6 - e.len;
      if (P.st === 'play' && P.x + 8 > x0 && P.x + 2 < x0 + e.len && P.y + 14 > y0 && P.y + 2 < y0 + 8) { if (P.dashT > 0) { gulpGo(e, 15); e.len = 0; emit(W, 'thud', px, py); } else hurt(W, 'tongue', mx); }
      if (e.st === 2 && e.tm > t + .08) gulpGo(e, 3);
    } else if (e.st === 3) { e.len = Math.max(0, e.len - 640 * DT); if (e.len <= 0) { if (e.rep) { e.rep = 0; e.rb = 1; gulpGo(e, 1); emit(W, 'snort', e.x + 32, e.y); } else { e.rb = 0; gulpGo(e, 0); } } }
    else if (e.st === 4) { if (e.tm > .6) { gulpGo(e, 5); e.n = 0; } }
    else if (e.st === 5) {                         // one for you, two that grow
      if (e.n < 3 && e.tm > e.n * .34) {
        const p = e.n && gulpPods(W) < 3 ? gulpPod(W, e, e.k + e.n) : null, tx = p ? p[0] : clamp(px + (e.n ? (e.n === 1 ? -1 : 1) * 62 : 0), A.x0 + 26, A.x1 - 26), ty = p ? p[1] : F, vy = -300 - e.n * 14, g = 430, sx = mx - e.dir * 8, sy = F - 38, tt = (-vy + Math.sqrt(vy * vy + 2 * g * (ty - 8 - sy))) / g; spawn(W, 'gulpglob', sx - 6, sy - 6, { vx: (tx - sx) / tt, vy, tx, ty, pod: p ? 1 : 0 }); emit(W, 'spit', sx, sy); e.sq = .2; e.n++;
      }
      if (e.tm > 1.55) gulpGo(e, 0);
    } else if (e.st === 6) { if (e.tm > .85) { gulpGo(e, 7); e.n = 0; emit(W, 'roar', mx, my); } }
    else if (e.st === 7) {                         // the great breath: you, burrs and loose fizzcaps all go his way
      const d = Math.hypot(mx - px, my - py), f = Math.min(1, e.tm / .5) * (50 + 40 * clamp(1 - d / 330, 0, 1) + (ph > 1 ? 8 : 0)); e.wind = 1; if (P.st === 'play' && P.dashT <= 0 && (px - mx) * e.dir > -6) P.wx = -e.dir * f * (W.ch.anchor ? .45 : 1);
      const lanes = ['00', '010', '100'][ph - 1]; if (e.n < lanes.length && e.tm > .35 + e.n * .95) { const hi = lanes[e.n] === '1'; spawn(W, 'gulpburr', e.dir > 0 ? A.x1 - 30 : A.x0 + 18, F - (hi ? 65 : 13), { d: -e.dir }); e.n++; }
      if (e.tm > 3.4) { gulpGo(e, 15); e.wind = 0; }
    } else if (e.st === 8) { if (e.tm > .25 && e.tm - DT <= .25 || e.tm > .6 && e.tm - DT <= .6) { e.sq = .2; emit(W, 'snort', e.x + 32, e.y); } if (e.tm > .9) { gulpGo(e, 9); emit(W, 'crush', e.x + 32, F); emit(W, 'stone', e.x + 32, e.y); } }
    else if (e.st === 9) { if (e.tm > 3.3 - ph * .3) { gulpGo(e, 11); e.tx = e.dir < 0 ? l : r; emit(W, 'snort', e.x + 32, e.y); } }
    else if (e.st === 10) { if (e.tm > .5 && e.tm - DT <= .5) emit(W, 'roar', mx, my); if (e.tm > 1.3) { gulpGo(e, 0); e.tm = .4; } }
    else if (e.st === 11) { if (e.tm > .75) { gulpGo(e, 12); e.sx0 = e.x; emit(W, 'hop', e.x + 32, F); } }
    else if (e.st === 12) { const k = Math.min(1, e.tm), y = e.y; e.x = lerp(e.sx0, e.tx, k); e.y = F - 46 - Math.sin(k * Math.PI) * 112; e.vy = (e.y - y) / DT; if (k >= 1) { e.vy = 0; e.y = F - 46; e.dir = e.x < mid ? 1 : -1; gulpGo(e, 13); e.sq = .3; emit(W, 'crush', e.x + 32, F); if (ph > 1) spawn(W, 'wave', e.dir > 0 ? e.x + 66 : e.x - 14, F - 15, { vx: e.dir * 135, dir: e.dir }); } }
    else if (e.st === 13) { if (e.tm > .4) gulpGo(e, 0); }
    else if (e.st === 14) { if (e.tm > .4) { gulpGo(e, 11); e.tx = e.dir < 0 ? l : r; emit(W, 'snort', e.x + 32, e.y); } }
    else if (e.st === 15) { if (e.tm > .6) gulpGo(e, 0); }
  },
  contact(W, e, how, P) {
    const open = e.st === 9, px = P.x + 5, cx = e.x + 32; if (e.dying) return 1;
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) bossDmg(W, e, .5); else if (!gulpFeed(W, e, gulpMouth(e), e.y + 24)) emit(W, 'clank', cx, e.y + 10); return 1; }      // anything shot down his throat disagrees with him, too
    const hurtHim = () => { if (bossDmg(W, e, 1, px, e.y) && !e.dying) gulpGo(e, 14); };
    if (how === 'stomp' || how === 'pound') { if (open) hurtHim(); else { emit(W, 'spring', px, e.y, { n: W.combo }); e.sq = .3; } bounceOff(W, P, e.y); P.vy = -(how === 'pound' ? 430 : P.pin & IN.J ? 390 : 310); P.jumping = 0; P.sb = 0; P.vx = open ? (px < cx ? -1 : 1) * 110 : P.vx; if (open) P.lock = .12; return 1; }
    if (how === 'over' || how === 'dash' && open) { hurtHim(); P.dashT = 0; P.vx = (px < cx ? -1 : 1) * 190; P.vy = -190; P.lock = .16; return 1; }
    if (open || e.hitT > .5) { if (boxHit(P, e, 6)) { P.vx = (px < cx ? -1 : 1) * 90; } return 1; }
    if (e.st === 12) { if (boxHit(P, e, 12)) hurt(W, 'boss', cx); return 1; }
    const front = (px - cx) * e.dir > 6;
    if (e.st === 7 && front && P.st === 'play') {   // down the hatch, and straight out again
      if (P.roll > 0) { gulpFeed(W, e, px, P.y + 8); P.roll = 0; } else { hurt(W, 'gulp', cx); gulpGo(e, 15); e.wind = 0; emit(W, 'gulp', px, P.y + 8); }
      if (P.st === 'play') { P.vx = e.dir * 270; P.vy = -250; P.lock = .3; P.dashT = 0; P.ground = 0; P.wx = 0; P.dashN = 1; } return 1;
    }
    if (boxHit(P, e, 4)) { P.vx = (px < cx ? -1 : 1) * 150; P.vy = Math.min(P.vy, -90); P.lock = .12; P.dashT = 0; P.ground = 0; } return 1;
  },
};
// what he ate, on its way back: hurts in the air, a purple one (pod) takes root where it lands. tx,ty = the marked spot
EN.gulpglob = { kind: 'haz', w: 12, h: 12, m: 1, boss: 1, upd(W, e) { e.tm += DT; e.vy += 430 * DT; e.x += e.vx * DT; e.y += e.vy * DT; if (e.vy > 0 && e.y + 8 > e.ty) { e.dead = 1; emit(W, 'puff', e.x + 6, e.y + 8, { spit: 1 }); if (e.pod) spawn(W, 'gulppod', e.tx - 8, e.ty - 18); } }, hit(W, e, P) { if (P.dashT > 0 || P.over > 0) return; hurt(W, 'glob', e.x + 6 - sgn(e.vx) * 4); } };
// thistle burr sucked in from the far wall: rattles there .55 s, then comes. d = direction
EN.gulpburr = { kind: 'haz', w: 12, h: 12, m: 1, boss: 1, upd(W, e) { e.tm += DT; const b = bossOf(W); if (e.tm < .55) return; if (e.st === 0) { e.st = 1; emit(W, 'crackle', e.x + 6, e.y + 6); } e.vx = toward(e.vx, e.d * 175, 420 * DT); e.x += e.vx * DT; if (!b || (e.x + 6 - gulpMouth(b)) * -e.d < 4 || e.tm > 6) { e.dead = 1; emit(W, 'puff', e.x + 6, e.y + 6); } }, hit(W, e, P) { if (e.st === 0) return; if (P.dashT > 0 || P.over > 0) { e.dead = 1; emit(W, 'puff', e.x + 6, e.y + 6); return; } hurt(W, 'burr', e.x + 6); } };
// fizzcap: 0 growing .5 s · 1 on its stalk (harmless; stomp or dash knocks it off, in his wind a nudge does) · 2 loose: rolls, or flies into his mouth when he inhales. After 4 s loose it bursts into a spore cloud
EN.gulppod = {
  kind: 'trig', w: 16, h: 18, m: -1, boss: 1,
  upd(W, e) {
    e.tm += DT; if (e.gc > 0) e.gc -= DT; if (e.st === 0) { if (e.tm > .5) { e.st = 1; e.tm = 0; } return; } if (e.st === 1) return;
    const b = bossOf(W), suck = b && b.st === 7; if (suck) { const dx = gulpMouth(b) - e.x - 8, dy = gulpF(W) - 26 - e.y - 9, d = Math.hypot(dx, dy) || 1; e.vx = toward(e.vx, dx / d * 230, 560 * DT); if (e.tm > .22) e.vy = toward(e.vy, dy / d * 200, 900 * DT); else e.vy += 500 * DT; if (d < 22) { gulpFeed(W, b, e.x + 8, e.y + 9); e.dead = 1; return; } }
    else { e.vy = Math.min(e.vy + 620 * DT, 300); if (b && b.st !== 7 && b.st !== 12 && boxHit(e, b, 4)) e.vx = (e.x + 8 < b.x + 32 ? -1 : 1) * 120; }
    if (moveX(W, e, e.vx * DT)) e.vx *= -.6; const m = moveY(W, e, e.vy * DT, suck); if (m > 0) { e.vy = e.vy > 60 ? e.vy * -.5 : 0; e.vx *= suck ? 1 : .985; } else if (m < 0) e.vy = 30;
    if (e.tm > 4 && !suck) { e.dead = 1; emit(W, 'pop', e.x + 8, e.y + 9, { c: 1, spore: 1 }); spawn(W, 'bogcloud', e.x - 6, e.y, { by: e.y, g: -1, rs: 20, life: 4 }); }
  },
  hit(W, e, P) {
    if (e.st === 0 || e.gc > 0) return; const b = bossOf(W), wind = b && b.st === 7, top = P.vy > 0 && !P.ground && P.py + 15 <= e.y + 9; if (!top && !(P.dashT > 0 || P.roll > 0 || P.over > 0 || wind && e.st === 1)) return;      // while he inhales, a nudge is enough
    const v = P.dashT > 0 || P.roll > 0 ? sgn(P.vx) || P.face : 0;
    if (top && P.dashT <= 0) { bounceOff(W, P, e.y); e.vx = 0; e.vy = -70; } else { e.vx = v * 210; e.vy = -120; } if (e.st === 1) { addCombo(W, 'pop', e.x + 8, e.y, 50, 3); e.tm = 0; } e.st = 2; e.gc = .25; emit(W, 'kick', e.x + 8, e.y + 9);
  },
  shot(W, o, e) { if (o.st !== 1) return 0; o.st = 2; o.tm = 0; o.vx = sgn(e.vx) * 170; o.vy = -110; o.gc = .1; emit(W, 'kick', o.x + 8, o.y + 9); return 1; },
};
// ============================================================================
// GUARDIAN · MOTHER MIRE  the marsh itself: a gracious hostess who curtsies before every cruelty and will not hear of anybody leaving.
// She stands up to her waist in one of three pools; sinks, bubbles on to another pool, rises, is cruel once, and then she sings.
// Her singing raises two vines beside her and turns the ground to thorns. While she sings her hood is open: come down on the crown
// from a vine, swing right into it, or reach it with a leap and an upward dash. Any other time the hood is thorny bark: it only throws you off.
// Attacks G globs (tell .65 s) · R roots burst out of the ground you stand on, 2-3 times (each marked .95 s) · S a mud wave runs out to both sides (tell .75 s)
// States  10 intro · 0 up, watching · 1 sinking .45 s · 2 under the mud .8 s (bubbles run to e.tx) · 3 rising .55 s · 7 attack tell (e.k) · 9 attack
//         4 lifts her arms, vines grow, thorns peep out 1.6 s · 5 singing, hood OPEN 3.4/3.2/3.0 s · 6 hood shuts .5 s · 8 hit, reels .9 s
//         11 phase 3: the marsh rises over the ground (3.4 s): lily pads float up with it, the vines stay
// hp 6 → phases: 1 = G R, the ground on your side of her stays clear · 2 = + S, both sides of her are thorns, four vines · 3 = the flood
// ============================================================================
ARENAS.bossMire = [`
##################################
##################################
#................E...............#
#................................#
|................................|
|................................|
|................................|
|................................|
|................................|
|................................|
|................................|
|................B...............|
######~~~~~####~~~~####~~~~~######
######~~~~~####~~~~####~~~~~######
##################################`, { arena: 1, B: ['bossMire'], E: ['miretide'] }];
const MIRE_PAT = ['', 'GR', 'RSG', 'SGR'], MIRE_PX = [136, 272, 408], MIRE_SX = [[18, 78], [178, 60], [306, 60], [448, 78]], MIRE_VX = [64, 208, 336, 480], MIRE_H = 88;     // pools, strips of ground [x,w] and vines, from the arena's left edge
const mireF = W => arenaOf(W).y1 - 48, mireTide = W => { for (const e of W.ents) if (e.t === 'miretide') return e; return null; };
const mireS = W => { const m = mireTide(W); return mireF(W) - (m ? m.lv * T : 0); };                     // where the mud's surface (or the ground) is now
function mireFill(W, lv) { const A = arenaOf(W), c0 = A.x0 / T + 1, c1 = A.x1 / T - 2, r = mireF(W) / T; for (let k = 1; k <= 3; k++) for (let c = c0; c <= c1; c++) { const i = (r - k) * W.w + c, v = k <= lv ? QSAND : AIR; if (W.L.tiles[i] === AIR && W.tiles[i] !== v) setT(W, i, v); } }
// keeps the level of the marsh. lv = rows of mud over the ground now, lf the same smoothed for the eye. Drains when the fight is over or starts again
EN.miretide = {
  kind: 'deco', make(e) { e.wake = 60 * T; e.lv = 0; e.lf = 0; }, init(W, e) { e.lv = 0; e.lf = 0; e.tm = 0; mireFill(W, 0); },
  upd(W, e) { const b = bossOf(W), want = b && W.arena === 1 && !b.dying ? b.mud || 0 : 0; e.tm += DT; if (W.arena === 0) { if (e.lv) { e.lv = 0; mireFill(W, 0); } e.lf = 0; return; } e.lf = toward(e.lf, want, DT * 2); if (e.lv !== want && e.tm > .5) { e.tm = 0; e.lv += sgn(want - e.lv); mireFill(W, e.lv); emit(W, 'splash', arenaOf(W).x0 + 100 + e.lv * 110, mireS(W), { sand: 1, v: 160 }); } },
};
const mireNear = (W, P) => { const x = P.x + 5 - arenaOf(W).x0; let b = 0, bd = 1e9; MIRE_SX.forEach((s, i) => { const d = Math.abs(x - s[0] - s[1] / 2); if (d < bd) { bd = d; b = i; } }); return b; };
function mireThorns(W, i, warn, life) { const A = arenaOf(W), s = MIRE_SX[i], fl = mireS(W) < mireF(W); for (const o of W.ents) if (o.t === 'mirethorn' && o.i === i && !o.dead && o.tm < o.warn + o.life) return 0; const w = fl ? 60 : s[1]; spawn(W, 'mirethorn', A.x0 + s[0] + (s[1] - w) / 2 + (fl ? MIRE_VX[i] - s[0] - s[1] / 2 : 0), mireS(W) - 30, { w, i, warn, life }); return 1; }
const mireWipe = (W, all) => { for (const o of W.ents) if (!o.dead && (o.t === 'mirethorn' && (all || o.tm < o.warn + o.life) || all && (o.t === 'mireglob' || o.t === 'mirewave'))) { if (o.t === 'mirethorn') { o.life = 0; o.warn = Math.min(o.warn, o.tm); } else { o.dead = 1; emit(W, 'puff', o.x + 6, o.y + 6); } } };
function mireVines(W, list, y, stay) { const A = arenaOf(W); for (const i of list) { let has = 0; for (const o of W.ents) if (o.t === 'mirevine' && o.i === i && !o.dead) has = 1; if (!has) spawn(W, 'mirevine', A.x0 + MIRE_VX[i] - 6, y - 6, { i, stay: stay ? 1 : 0, hold: 3.6, life: stay ? 1e9 : 5.6 }); } }
EN.bossMire = {
  kind: 'boss', name: 'Mother Mire', title: 'Who Keeps Her Guests', w: 38, h: 20, hp: 6, m: 1,
  make(e) { e.wake = 60 * T; },
  upd(W, e, P) {
    const A = arenaOf(W), S = mireS(W), ph = e.ph || 1; bossPen(W, P);
    if (e.u === undefined) { e.u = 0; e.pl = 1; e.n = 0; e.mud = 0; e.tx = A.x0 + MIRE_PX[1]; e.x = e.tx - 19; }
    const stand = () => { e.h = Math.max(6, MIRE_H * e.u); e.y = S - MIRE_H * e.u; }, up = e.mud ? .7 : 1;      // in the flood she stands waist deep: her crown stays below the health bar
    if (P.st === 'bubble' && e.mud) { let b = null, bd = 1e9; for (const o of W.ents) if (o.t === 'mirepad' && !o.dead && Math.abs(o.x + 28 - P.fx) < bd) { bd = Math.abs(o.x + 28 - P.fx); b = o; } if (b) { P.sx = b.x + 23; P.sy = b.y - 15; } }      // the rescue bubble sets you down on the nearest pad
    if (bossIdle(W, e)) { if (e.dying) { mireWipe(W, 1); e.u = Math.max(0, e.u - DT * .42); } else { e.u = 0; e.st = 10; e.tm = 0; } stand(); return; }
    e.tm += DT; const px = P.x + 5, cx = e.x + 19, go = st => { e.st = st; e.tm = 0; };
    if (e.mud && e.st !== 11) bossMercy(W, e, P, 64, 76);
    if (e.st !== 2 && e.tm < .05 || e.st === 0 || e.st === 7) e.dir = faceP(e, P);
    if (e.st === 10) { if (e.tm > .9) { if (e.u === 0) emit(W, 'rumble', cx, S); e.u = Math.min(1, e.u + DT / .8); } if (e.tm > 2.3) { go(0); emit(W, 'roar', cx, e.y); } }
    else if (e.st === 0) { if (e.tm > .45) { const q = MIRE_PAT[ph]; e.k = q[e.n++ % q.length]; go(7); emit(W, e.k === 'R' ? 'rumble' : 'snort', cx, e.y); } }
    else if (e.st === 7) { if (e.tm > (e.k === 'S' ? .9 : .75)) { go(9); e.i = 0; } }
    else if (e.st === 9) {
      if (e.k === 'G') { const n = Math.min(2 + ph, 4); if (e.i < n && e.tm > e.i * .28) { const o = [0, 58, -58, 100][e.i] * (P.vx < 0 ? -1 : 1), tx = clamp(px + o, A.x0 + 24, A.x1 - 24), vy = -210 - e.i * 16, g = 430, sx = cx + e.dir * 22, sy = e.y + 26, tt = (-vy + Math.sqrt(vy * vy + 2 * g * Math.max(8, S - 8 - sy))) / g; spawn(W, 'mireglob', sx - 6, sy - 6, { vx: (tx - sx) / tt, vy, tx, ty: S }); emit(W, 'spit', sx, sy); e.i++; } if (e.tm > n * .28 + .9) go(4); }
      else if (e.k === 'R') { const n = ph === 2 ? 3 : 2; if (e.i < n && e.tm > e.i * .8) { let i = mireNear(W, P); if (!mireThorns(W, i, 1.15, .6)) { i = clamp(i + (px > A.x0 + MIRE_SX[i][0] + MIRE_SX[i][1] / 2 ? 1 : -1), 0, 3); mireThorns(W, i, 1.15, .6); } emit(W, 'crackle', A.x0 + MIRE_VX[i], S); e.i++; } if (e.tm > n * .8 + .75) go(4); }
      else { const n = ph === 3 ? 2 : 1; if (e.i < n && e.tm > e.i * 1.05) { e.i++; emit(W, 'crush', cx, S); for (const d of [-1, 1]) spawn(W, 'mirewave', cx - 9 + d * 26, S - 20, { d }); } if (e.tm > n * 1.05 + .55) go(4); }
      if (e.st === 4) { emit(W, 'mireSing', cx, e.y); if (!e.mud) mireVines(W, ph === 1 ? [e.pl, e.pl + 1] : [0, 1, 2, 3], S - 128); }
    } else if (e.st === 4) {
      if (e.tm > .35 && e.tm - DT <= .35) { const open = 3.6 - ph * .2, r = px > cx; for (let k = 0; k < 4; k++) if (ph === 1 ? r === k <= e.pl : k === e.pl || k === e.pl + 1) mireThorns(W, k, 1.25, open - .4); emit(W, 'crackle', cx, S); }
      if (e.tm > 1.6) { go(5); emit(W, 'mireOpen', cx, e.y); emit(W, 'orb', cx, e.y); }
    } else if (e.st === 5) { if (e.tm > 3.6 - ph * .2) { go(6); emit(W, 'clank', cx, e.y); } }
    else if (e.st === 6) { if (e.tm > .5) go(1); }
    else if (e.st === 8) { if (e.tm > .9) { if (ph === 3 && !e.mud) { go(11); emit(W, 'roar', cx, e.y); emit(W, 'rumble', cx, S); for (const i of [0, 1, 2, 3]) spawn(W, 'mirepad', A.x0 + MIRE_VX[i] - 28, S, { i }); } else go(1); } }
    else if (e.st === 1) {
      e.u = up * Math.max(0, 1 - e.tm / .45); if (e.tm > .45) {
        go(2); e.sx = e.x; const near = [0, 1, 2].sort((a, b) => Math.abs(A.x0 + MIRE_PX[a] - px) - Math.abs(A.x0 + MIRE_PX[b] - px)); let to = near[0]; if (to === e.pl || Math.abs(A.x0 + MIRE_PX[to] - px) < 40) to = near[1]; if (to === e.pl) to = near[2]; e.pl = to; e.tx = A.x0 + MIRE_PX[to]; emit(W, 'splash', cx, S, { sand: 1, v: 120 }); }
    } else if (e.st === 2) { const k = clamp(e.tm / .55, 0, 1); e.x = lerp(e.sx, e.tx - 19, k * k * (3 - 2 * k)); e.u = 0; if (e.tm % .2 < DT) emit(W, 'rumble', e.x + 19, S); if (e.tm > .8) { go(3); emit(W, 'splash', e.tx, S, { sand: 1, v: 200 }); } }
    else if (e.st === 3) { e.u = up * Math.min(1, e.tm / .55); if (e.tm > .55) go(0); }
    else if (e.st === 11) { if (e.tm > .9) { e.mud = 3; e.u = toward(e.u, .7, DT * .3); } if (e.tm > .5 && e.tm - DT <= .5) mireVines(W, [0, 1, 2, 3], mireF(W) - 150, 1); if (e.tm > 3.4) go(1); }
    stand();
  },
  shot(W, e, s) { if (e.u < .5) return 0; if (e.st === 5 && s.y < e.y + 36) bossDmg(W, e, .5, s.x, s.y); else emit(W, 'clank', s.x + 4, s.y + 4); return 1; },
  contact(W, e, how, P) {
    if (e.dying) return 1; const open = e.st === 5, x = P.x + 5, cx = e.x + 19, s = x < cx ? -1 : 1; if (e.u < .5) return how === 'shot' || how === 'frost' || how === 'shell' ? 0 : 1;
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) bossDmg(W, e, .5); else emit(W, 'clank', cx, e.y + 10); return 1; }
    const top = (how === 'stomp' || how === 'pound') && P.py + 15 <= e.py + 16, ouch = () => { if (bossDmg(W, e, 1, x, e.y + 4) && !e.dying) { e.st = 8; e.tm = 0; mireWipe(W, 1); for (const o of W.ents) if (o.t === 'mirevine' && o.life < 1e8) o.life = Math.min(o.life, o.tm + .8); } };
    if (top || how === 'over' || open && P.y + 8 < e.y + 26 && (how === 'dash' || P.hook)) {      // from above, by a dash into the open hood, or swinging right into it
      if (open || how === 'over') ouch(); else if (e.hitT <= 0) emit(W, 'clank', x, e.y); P.hook = 0; if (top) bounceBoss(W, P, e, open ? 320 : 300); else { P.dashT = 0; P.vx = s * 150; P.vy = -230; P.lock = .15; P.dashN = 1; } P.ground = 0; return 1;
    }
    if (open || e.hitT > .3 || e.st === 8 || e.st === 6 || e.st >= 10 || e.st === 4 && e.tm > .9) return 1;      // while she rises for the first time, calls the flood or is about to open she does not bite
    if (boxHit(P, e, 9)) hurt(W, 'boss', cx); return 1;
  },
};
// thorns over a whole strip of ground (or a pad): shoots peep out for e.warn seconds, stand for e.life, then wither .25 s
EN.mirethorn = { kind: 'haz', w: 64, h: 30, m: 3, boss: 1, upd(W, e) { const t0 = e.tm; e.tm += DT; if (t0 < e.warn && e.tm >= e.warn && e.life > 0) emit(W, 'crackle', e.x + e.w / 2, e.y + 20); if (e.tm > e.warn + e.life + .25) e.dead = 1; }, hit(W, e, P) { if (e.tm > e.warn + .05 && e.tm < e.warn + e.life) hurt(W, 'thorn', e.x + e.w / 2); } };
EN.mireglob = { kind: 'haz', w: 12, h: 12, m: 1, boss: 1, upd(W, e) { e.tm += DT; e.vy += 430 * DT; e.x += e.vx * DT; e.y += e.vy * DT; if (e.y + 8 > e.ty) { e.dead = 1; emit(W, 'splash', e.x + 6, e.ty, { sand: 1, v: 90 }); } }, hit(W, e, P) { if (P.dashT > 0 || P.over > 0) { e.dead = 1; emit(W, 'puff', e.x + 6, e.y + 6, { spit: 1 }); return; } hurt(W, 'glob', e.x + 6 - sgn(e.vx) * 4); } };
EN.mirewave = { kind: 'haz', w: 18, h: 20, m: 4, boss: 1, upd(W, e) { e.tm += DT; const A = arenaOf(W); e.vx = toward(e.vx, e.d * 128, 500 * DT); e.x += e.vx * DT; if (e.x < A.x0 + 14 || e.x + e.w > A.x1 - 14) { e.dead = 1; emit(W, 'splash', e.x + 9, e.y + 18, { sand: 1, v: 120 }); } }, hit(W, e, P) { hurt(W, 'wave', e.x + 9); } };
// a vine she raises: 0 grows .7 s · 1 carries a real swing hook until e.life · 2 withers .4 s. It will not hold a guest for ever: after e.hold s of hanging on it
// it lets go (e.sh = 1 for the last .9 s: shakes and yellows); those of the flood (e.stay) grow back: 3 = gone 1.2 s
EN.mirevine = {
  kind: 'deco', w: 12, h: 12, boss: 1,
  upd(W, e, P) {
    e.tm += DT; const b = bossOf(W), end = !b || b.dying, cut = () => { e.st = 2; e.tm = 0; e.sh = 0; e.hg = 0; for (const o of W.ents) if (o.id === e.hid) o.dead = 1; };
    if (e.st === 0) { if (end) e.dead = 1; else if (e.tm > .7) { e.st = 1; e.hg = 0; e.hid = spawn(W, 'hook', e.x, e.y, { r: 80, vine: 1, boss: 1 }).id; emit(W, 'orbBack', e.x + 6, e.y + 6); } }
    else if (e.st === 1) { e.hg = P.hook === e.hid ? e.hg + DT : Math.max(0, e.hg - DT * 2); const sh = e.hg > e.hold - .9 ? 1 : 0; if (sh && !e.sh) emit(W, 'crackle', e.x + 6, e.y); e.sh = sh; if (e.tm > e.life || end) { cut(); e.stay = 0; } else if (e.hg > e.hold) cut(); }
    else if (e.st === 2) { if (e.tm > .4) { if (e.stay && !end) { e.st = 3; e.tm = 0; } else e.dead = 1; } }
    else if (end) e.dead = 1; else if (e.tm > 1.2) { e.st = 0; e.tm = 0; }
  },
};
// lily pad of the flood: floats on the mud, sinks slowly under your weight (14 px: wet to the chest, never over the head, so a pad never drowns you), comes up again
EN.mirepad = {
  kind: 'plat', w: 56, h: 8,
  upd(W, e, P) { e.tm += DT; const F = mireF(W), m = mireTide(W), up = m && m.lv > 0; if (P.ride === e.id) e.sink = Math.min((e.sink || 0) + 9 * DT, 14); else e.sink = Math.max(0, (e.sink || 0) - 22 * DT); const ty = up ? mireS(W) - 3 + e.sink : F - 1; e.y = toward(e.y, ty, (e.y > ty ? 60 : 90) * DT); if (W.arena === 2 && !up && e.tm > 1) { e.off = 1; e.dead = 1; emit(W, 'puff', e.x + 28, e.y); } },
};
