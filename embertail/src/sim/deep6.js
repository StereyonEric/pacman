// ============================================================================
// sim/deep6.js : Belowstairs, the cellars below world 6
//   EN.sweeper     an enchanted broom. Verb: PUSH (never hurts, but it sweeps you, items and shells over the edge)
//   bossChron2     THE CHRONARCH UNWOUND: time runs backwards, and what he throws at you is your own last few seconds
// Cheat sheet for level authors and artists: docs/land_cellar.md
// ============================================================================
// ---------------------------------------------------------------- SWEEPER
// leans back (st 0, wait s) → sweeps one long stroke (st 1, dur s) → leans back … All brooms with the same wait+dur sweep in step (ph shifts one).
// Turns at walls, ledges and rg tiles from home (0 = no limit) and rests for the remainder of that stroke (st 2), so a new direction is always shown for a full lean first.
// sp stroke speed · wait lean seconds (min .4) · dur stroke seconds · rg range in tiles · d first direction · ph seconds
function swpShove(W, e, o, w) {                 // put o flush against the side of the broom it is on; returns 1 when something solid is in the way
  const s = o.x + w / 2 < e.x + e.w / 2 ? -1 : 1, tx = s > 0 ? e.x + e.w : e.x - w, d = tx - o.x; if (d * s <= 0) return 0; moveX(W, o, clamp(d, -4, 4)); return s === e.dir && Math.abs(o.x - tx) > 5 ? 1 : 0;
}
function swpTurn(e) { e.dir *= -1; e.trn = 1; e.st = 2; e.vx = 0; }
EN.sweeper = {
  kind: 'foe', dyn: 1, walker: 1, w: 18, h: 24, m: 0, stomp: 1, dash: 0, fire: 1, frz: 1, pts: 200,
  make(e) { e.sp = e.sp || 105; e.wait = Math.max(.4, e.wait || .55); e.dur = e.dur || .8; e.rg = e.rg || 0; e.dir = e.d || e.dir; e.ph = e.ph || 0; e.hx = e.x; e.trn = 0; },
  upd(W, e, P) {
    const k = (foeT(W, e) + e.ph) % (e.wait + e.dur), go = k >= e.wait ? 1 : 0; if (e.tw > 0) e.tw -= DT;
    if (!go) { e.st = 0; e.trn = 0; } else if (e.st === 0 && !e.trn) { e.st = 1; if (Math.abs(P.x - e.x) < 15 * T) emit(W, 'skid', e.x + 9 - e.dir * 6, e.y + 24); }
    e.vx = 0;
    if (e.st === 1) {
      const f = Math.floor((e.dir > 0 ? e.x + e.w + 1 : e.x - 1) / T), r = Math.floor((e.y + e.h + 2) / T), edge = e.gr && !e.slope && !sol(W, f, r) && !oneway(W, f, r) && !isSlope(tAt(W, f, r)) && !isSlope(tAt(W, f, r - 1));
      if (edge || e.rg && (e.x - e.hx) * e.dir >= e.rg * T) { if (edge && !MIR && P.ground && P.inv <= 0 && P.y + 15 > e.y && P.y < e.y + e.h && (P.x + 5 - e.x - 9) * e.dir > 0 && Math.abs(P.x + 5 - e.x - 9) < 17) { P.vx = e.dir * 165; P.lock = Math.max(P.lock, .1); } swpTurn(e); }        // the last flick of the stroke
      else e.vx = e.dir * e.sp * Math.min(1, (k - e.wait) * 7);
    }
    const bx = e.vx ? moveX(W, e, e.vx * DT) : 0; fallE(W, e, e.vx * DT); if (bx) { swpTurn(e); emit(W, 'thud', e.x + 9 + bx * 9, e.y + 18); }
    if (e.st === 1) for (const o of W.ents) if (o !== e && o.aw && !o.dead && (o.t === 'item' || o.t === 'spark' || o.t === 'roller' && o.st === 1) && boxHit(o, e)) {
      if (o.still) { o.still = 0; o.tm = .3; o.vy = 0; } if (o.t === 'item') o.vx = e.dir * 24; swpShove(W, e, o, o.w);
    }
  },
  contact(W, e, how, P) {
    if (how === 'over' || how === 'stomp' || how === 'pound') return 0;
    if (how === 'dash') { if (!(e.tw > 0)) { e.tw = .45; e.dir = sgn(P.dx) || P.face; e.trn = 0; emit(W, 'skid', e.x + 9, e.y + 24); addCombo(W, 'dash', e.x + 9, e.y + 6, 50, 2); } return 1; }          // you shoot through, it whirls round and sweeps after you
    if (P.inv > 0 || P.hook || P.rail) return 1;                 // it waits politely while you are getting up
    const s = P.x + 5 < e.x + 9 ? -1 : 1; if (swpShove(W, e, P, 10) && e.st === 1) swpTurn(e);                                            // never squeezes anybody against a wall
    if (e.st === 1 && s === e.dir) { if (P.vx * s < e.sp) P.vx = s * e.sp; } else if (P.vx * s < 0) P.vx = 0; return 1;
  },
};

// ============================================================================
// THE CHRONARCH UNWOUND (stage 6-8)
// His clock has run out and now it runs backwards. He can invent nothing new, so he quotes you, word for word. He never touches you (walk right through him, a stomp just bounces off his crown); only your own past does.
//   R rewind    he dissolves, only his OUTLINE shows where he will stand next. For 3 s everything you do is written down (a dotted trail behind you).
//               Then he appears there and plays it back: a shade of you runs your trail again. Keep off your own line …
//               and RUN THROUGH THE OUTLINE while he is away: then the shade runs through HIM. He tumbles down and kneels (st 6): hit him.
//               Phase 2: two shades, one from the start and one from the end of the trail, and debris falls up out of marked spots while you run.
//               Phase 3: two outlines; the true one is the one whose hands move. A trail through both always works.
//   G falls up  the floor cracks where you stand (.95 s), then a cog leaps out of the crack and up into the clock. 3 / 4 / 5 in a row: keep walking
//   A "Again!"  (phase 2+) your last 2.4 s at once, tell .85 s. If you had just stomped on his head, the shade does it again, and that one counts
// e.h0 is his real health (a finished trail through him nibbles .05 off the bar as a promise). The dial shows the hours he has left.
// ============================================================================
ARENAS.bossChron2 = [`
#..............................#
#..............................#
#..............................#
#..............................#
|..............................|
|...............F..............|
|..............................|
|..............................|
|...........========...........|
|...=====..............=====...|
|..............................|
|....................B.........|
################################
################################
################################`, { arena: 1, B: ['bossChron2'], F: ['unwface'] }];
const UNW_ST = [[168, 192], [344, 192], [256, 192], [104, 144], [408, 144], [256, 128]];         // where he can stand: middle x, feet y (relative to the arena)
const UNW_PAT = ['', 'RRG', 'RARG', 'RGRA'], UNW_REC = [0, 3, 3, 3.7], UNW_HZ = 30;               // spells per phase, seconds written down, samples per second
const unwPack = (W, P, A) => String.fromCharCode(clamp(Math.round((P.x - A.x0 + 64) * 8), 0, 65000), clamp(Math.round((P.y - A.y0 + 256) * 8), 0, 65000), (P.face > 0 ? 1 : 0) | (P.ground ? 2 : 0) | (P.dashT > 0 ? 4 : 0) | (P.pound ? 8 : 0) | (Math.abs(P.vx) > 20 ? 16 : 0) | (P.vy < 0 ? 32 : 0));
// sample i (may be fractional) of a trail: [x, y, flags] flags: 1 faces right · 2 on the ground · 4 dash · 8 pound · 16 running · 32 rising
function unwAt(W, rec, i) { const A = arenaOf(W), n = rec.length / 3 - 1, a = clamp(Math.floor(i), 0, n), b = Math.min(a + 1, n), f = clamp(i - a, 0, 1), c = k => rec.charCodeAt(k); return [A.x0 - 64 + lerp(c(a * 3), c(b * 3), f) / 8, A.y0 - 256 + lerp(c(a * 3 + 1), c(b * 3 + 1), f) / 8, c(a * 3 + 2)]; }
EN.unwface = { kind: 'deco' };                     // art only: the dial that runs backwards (reads the boss)
EN.unwcog = {                                      // debris that falls UP: crack in the floor for e.warn seconds, then it leaps to the ceiling
  kind: 'haz', w: 16, h: 16, m: 3, boss: 1,
  upd(W, e) { const t0 = e.tm; e.tm += DT; if (e.tm < 0) return; if (t0 <= 0) emit(W, 'crackle', e.x + 8, e.y + 16); if (e.tm < e.warn) return; if (t0 < e.warn) emit(W, 'cannon', e.x + 8, e.y, { dir: 0 }); e.vy = Math.max(e.vy - 900 * DT, -330); e.y += e.vy * DT; if (e.y < arenaOf(W).y0 - 20) e.dead = 1; },
  hit(W, e) { if (e.tm > e.warn) hurt(W, 'cog', e.x + 8); },
};
EN.unwimg = {                                      // phase 3: the outline that is not him. tg = when you ran through it
  kind: 'haz', w: 34, h: 48, m: 99, boss: 1,
  upd(W, e, P) { const b = bossOf(W); e.tm += DT; if (!b || b.st < 1 || b.st > 4) { e.dead = 1; emit(W, 'puff', e.x + 17, e.y + 24); return; } if (b.st === 2 && e.tg < 0 && b.tm > .15 && P.st === 'play' && boxHit(P, e, 4)) { e.tg = b.tm; emit(W, 'tick', e.x + 17, e.y); } },
};
EN.unwshade = {                                    // you, a few seconds ago. rec trail · bk 1 plays it from the end · tm < 0 = still congealing, harmless
  kind: 'haz', w: 10, h: 15, m: 3, boss: 1,
  upd(W, e, P) {
    const t0 = e.tm, D = (e.rec.length / 3 - 1) / UNW_HZ, b = bossOf(W); e.tm += DT; if (!b) { e.dead = 1; return; } const u = clamp(e.tm * e.sp, 0, D), u0 = clamp(t0 * e.sp, 0, D), a = e.bk ? D - u : u, a0 = e.bk ? D - u0 : u0, q = unwAt(W, e.rec, a * UNW_HZ);
    if (e.tm > 0 && t0 <= 0) emit(W, 'unstone', q[0] + 5, q[1] + 8); e.x = q[0]; e.y = q[1]; e.fl = q[2]; e.dir = (q[2] & 1 ? 1 : -1) * (e.bk ? -1 : 1); if (e.tm < 0) { e.px = e.x; e.py = e.y; return; }
    const by = g => g >= 0 && (a0 - g) * (a - g) <= 0; for (const o of W.ents) if (o.t === 'unwimg' && !o.dead && by(o.tg)) { o.dead = 1; emit(W, 'shatter', o.x + 17, o.y + 24, { w: 30, h: 44, stone: 1 }); }
    if (b.st === 4 && by(b.tg) || b.st === 9 && boxHit(e, b, 1)) { unwStrike(W, b, e); return; }
    if (e.tm * e.sp > D + .15) { e.dead = 1; emit(W, 'puff', e.x + 5, e.y + 8); }
  },
  hit(W, e) { if (e.tm > .05) hurt(W, 'shade', e.x + 5); },
};
function unwSt(e, st, tm) { e.st = st; e.tm = tm || 0; }
const unwAway = (W, t) => { for (const o of W.ents) if (!o.dead && (t ? o.t === t : EN[o.t].boss)) { o.dead = 1; emit(W, 'puff', o.x + o.w / 2, o.y + o.h / 2); } };
function unwStrike(W, e, s) { unwAway(W); emit(W, 'crush', s ? s.x + 5 : e.x + 17, s ? s.y + 8 : e.y + 20); emit(W, 'toll', e.x + 17, e.y + 20); addCombo(W, 'kick', e.x + 17, e.y, 200, 6); e.vy = -120; e.gr = 0; unwSt(e, 5); }
function unwDmg(W, e, n, x, y) { const nib = e.hp !== e.h0; e.hp = e.h0; const d = bossDmg(W, e, n, x, y); e.h0 = e.hp; if (!d && nib) e.hp = e.h0 - .05; return d; }
function unwPlay(W, e, rec, tell, bk, sp) { if (rec.length < 6) return; const q = unwAt(W, rec, bk ? rec.length / 3 - 1 : 0); spawn(W, 'unwshade', q[0], q[1], { rec, bk, sp: sp || 1, tm: -tell, fl: q[2] }); }
function unwPick(W, e, px, no) {                   // the next place to stand: another one, neither beside you nor out of reach
  const A = arenaOf(W), ok = UNW_ST.map((s, i) => i).filter(i => i !== e.sp && i !== no && (e.ph > 1 || i < (e.q > 1 ? 5 : 2))), d = i => Math.abs(UNW_ST[i][0] + A.x0 - px), n = ok.filter(i => d(i) > 66 && d(i) < 215), c = n.length ? n : [ok.sort((a, b) => Math.abs(d(a) - 140) - Math.abs(d(b) - 140))[0]]; return c[Math.floor(rnd(W) * c.length)];
}
function unwCog(W, x, warn, wait) { const A = arenaOf(W); spawn(W, 'unwcog', clamp(x, A.x0 + 26, A.x1 - 26) - 8, A.y1 - 48 - 16, { warn, tm: -(wait || 0) }); }
EN.bossChron2 = {
  kind: 'boss', name: 'The Chronarch Unwound', title: 'Who Has Only the Past Left', w: 34, h: 48, hp: 7,
  make(e) { e.sp = 1; e.rec = ''; e.tg = -1; e.q = 0; },
  upd(W, e, P) {
    const A = arenaOf(W); if (bossIdle(W, e)) { if (e.dying) { e.vy = Math.min((e.vy || 0) + 700 * DT, 260); if (moveY(W, e, e.vy * DT, 1) > 0) e.vy = 0; } return; }
    e.tm += DT; const px = P.x + 5, cx = e.x + 17, cy = e.y + 24, ph = e.ph; 
    if (!e.in) { e.in = 1; e.h0 = e.hp; e.n = 0; e.rk = 0; unwSt(e, 10); emit(W, 'roar', cx, cy); }
    if (P.st === 'play' && ++e.rk % (HZ / UNW_HZ) === 0) e.rec = (e.rec + unwPack(W, P, A)).slice(-(UNW_REC[3] + .1) * UNW_HZ * 3);      // his notebook: always the last few seconds
    if (e.st !== 5 && e.st !== 6) e.dir = faceP(e, P);
    if (e.st === 10) { if (e.tm > 1.5) unwSt(e, 0); }
    else if (e.st === 0) {
      if (e.newPh) { e.newPh = 0; e.n = 0; if (P.hp < W.maxHp && !P.pow) spawn(W, 'item', A.x0 + 249, A.y0 + 106, { k: 'berry', still: 1 }); }
      if (e.tm > .6 - ph * .08) {
        const k = UNW_PAT[ph][e.n++ % UNW_PAT[ph].length]; if (k === 'R') { unwSt(e, 1); e.q++; emit(W, 'unstone', cx, cy); } else if (k === 'G') { unwSt(e, 8); e.k = 0; emit(W, 'snort', cx, e.y); }
        else { unwSt(e, 9); const rec = e.rec.slice(-2.4 * UNW_HZ * 3); unwPlay(W, e, rec, .85, 0, 1); if (ph === 3) unwPlay(W, e, rec, 1.35, 1, 1); emit(W, 'roar', cx, e.y); }
      }
    } else if (e.st === 1) {                       // dissolves
      if (e.tm > .35) {
        let s = unwPick(W, e, px), t = -1; if (ph === 3) { t = unwPick(W, e, A.x0 + UNW_ST[s][0], s); if (rnd(W) < .5) [s, t] = [t, s]; } e.sp = s; e.x = e.px = A.x0 + UNW_ST[s][0] - 17; e.y = e.py = A.y0 + UNW_ST[s][1] - 48; e.tg = -1; e.rt = UNW_REC[ph]; unwSt(e, 2); emit(W, 'tick', e.x + 17, e.y);
        if (t >= 0) spawn(W, 'unwimg', A.x0 + UNW_ST[t][0] - 17, A.y0 + UNW_ST[t][1] - 48, { tg: -1 });
        if (ph > 1) { unwCog(W, e.x + 17, 1, .15); unwCog(W, t >= 0 ? A.x0 + UNW_ST[t][0] : (px + e.x + 17) / 2, 1, .75); }
      }
    } else if (e.st === 2) {                       // away: only an outline, and you are being written down
      if (e.tg < 0 && e.tm > .15 && P.st === 'play' && boxHit(P, e, 4)) { e.tg = e.tm; e.hp = e.h0 - .05; emit(W, 'tick', cx, e.y); addCombo(W, 'echo', cx, cy, 100, 4); }
      const l = e.rt - e.tm; if (l < 1.2 && Math.floor(l / .3) !== e.tk) { e.tk = Math.floor(l / .3); emit(W, 'tick', cx, e.y); }
      if (e.tm > e.rt) { unwSt(e, 3); const rec = e.rec.slice(-Math.round(e.rt * UNW_HZ) * 3); unwPlay(W, e, rec, .7, 0, 1.2); if (ph > 1) unwPlay(W, e, rec, 1.05, 1, 1.1); emit(W, 'screech', cx, cy); }
    } else if (e.st === 3) { if (e.tm > .35) { unwSt(e, 4); e.k = 0; emit(W, 'roar', cx, e.y); } }
    else if (e.st === 4) { if (e.k < ph && e.tm > .15 + e.k * .7 && W.ents.some(o => o.t === 'unwshade' && !o.dead)) { e.k++; unwCog(W, px, .9); }           // no resting in a corner while the past goes by: the floor under you cracks, once per phase
      if (!W.ents.some(o => o.t === 'unwshade' && !o.dead)) { e.hp = e.h0; unwAway(W, 'unwimg'); unwSt(e, 0, -.1); emit(W, 'snort', cx, e.y); } }      // a clean copy: he is pleased with himself
    else if (e.st === 5) { e.vy = Math.min(e.vy + 700 * DT, 300); if (moveY(W, e, e.vy * DT, 1) > 0) { e.vy = 0; if (e.tm > .3) { unwSt(e, 6); emit(W, 'thud', cx, e.y + 48, { big: 1 }); emit(W, 'stone', cx, cy); } } }                        // struck by his own quotation
    else if (e.st === 6) { if (e.tm > 3.5 - ph * .25) { unwSt(e, 7); e.sp = -1; e.hp = e.h0; } }
    else if (e.st === 7) { if (e.tm > .4 && e.sp !== 5) { e.sp = 5; e.x = e.px = A.x0 + 256 - 17; e.y = e.py = A.y0 + 116 - 48; emit(W, 'unstone', e.x + 17, e.y + 24); } if (e.tm > .8) { e.hp = e.h0; unwSt(e, 0); emit(W, 'tick', cx, e.y); } }           // winds himself up again, up at his dial
    else if (e.st === 8) { const n = 2 + ph; if (e.k < n && e.tm > .35 + e.k * .45) { unwCog(W, px, .95); e.k++; } if (e.tm > .35 + n * .45 + 1) unwSt(e, 0, -.2); }
    else if (e.st === 9) { if (!W.ents.some(o => o.t === 'unwshade' && !o.dead)) unwSt(e, 0, -.2); }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const x = P.x + 5, shot = how === 'shot' || how === 'frost' || how === 'shell';
    if (e.st === 1 || e.st === 2) return shot ? 0 : 1;                                             // he is not here
    if (e.st === 5 || e.st === 6) {
      if (shot) { unwDmg(W, e, how === 'shell' ? 1 : .5); if (!e.dying && e.hitT > 1) e.hp = e.h0; return 1; } if (how === 'touch') return 1;
      if (unwDmg(W, e, 1, x, P.y + 8) && !e.dying) { unwSt(e, 7); e.sp = -1; } if (how === 'dash') { P.dashT = 0; P.vx = faceP(e, P) * 170; P.vy = -170; P.lock = .15; P.dashN = 1; } else bounceBoss(W, P, e); return 1;
    }
    if (shot) { emit(W, 'clank', e.x + 17, e.y + 12); return 1; }
    if (how === 'over' && e.st !== 7) { unwStrike(W, e, P); bounceBoss(W, P, e); return 1; }
    if (how === 'stomp' || how === 'pound') { if (e.hitT <= 0) emit(W, 'clank', x, e.y); bounceBoss(W, P, e); return 1; }
    return 1;                                                                                      // he is a ghost: you walk right through him
  },
};
