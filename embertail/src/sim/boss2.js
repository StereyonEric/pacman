// ============================================================================
// sim/boss2.js : GEODON (world 2) — a crystal-shelled giant that curls into a rolling geode
// Mechanic: bounce crystals. Rolling in from a wall, the geode is flung high over the middle by the first crystal
// it meets: run underneath, or wait on a ledge (always clear of the roll; rain and phase 3 shards still reach it).
// Crystals also bounce Cinder onto the core. Shell = stomp-proof (clank, no harm) until it cracks.
// States  0 lumber · 1 curl tell .80/.72/.64s · 2 rolling · 3 dizzy & cracked OPEN 3.0/2.8/2.6s
//         4 rear-up tell .70s · 5 slam, fists stuck, shell popped OPEN 1.5s (crystal rain: each .85s+ warning)
//         6 fist tell .60s · 7 spike line (each column glows ≥.55s before it erupts) · 8 clamps shut after a hit
// hp 6 → phases: 1 = roll+rain · 2 = + spike lines · 3 = lights out, double rolls, shard volleys
// ============================================================================
ARENAS.bossGeodon = [`
##############################
##############################
##############################
####..#..............#....####
|............................|
|............................|
|............................|
|............................|
|............................|
|.====..................====.|
|............................|
|............................|
|.......Y............G.Y.....|
##############################
##############################
##############################`, { arena: 1, G: ['bossGeodon'] }];
// nobody leaves over the top of a shut gate (gates only fill the doorway; a stage may be taller than the arena)
const bossPen = (W, P) => { const A = arenaOf(W); if (W.arena === 1 && P.st === 'play') { const l = A.x0 + T, r = A.x1 - T - 10; if (P.x < l || P.x > r) { P.x = clamp(P.x, l, r); P.vx = 0; if (P.y < A.y0 - 64) P.vy = Math.max(P.vy, 0); } } };
// entering phase 3 hurt? a berry appears on the nearer ledge (dx from the walls, h above the floor)
const bossMercy = (W, e, P, dx, h) => { if ((e.ph || 1) < 3 || e.mer) return; e.mer = 1; if (P.hp >= W.maxHp) return; const A = arenaOf(W); spawn(W, 'item', (P.x < (A.x0 + A.x1) / 2 ? A.x0 + dx : A.x1 - dx) - 7, A.y1 - 3 * T - h - 16, { k: 'berry', still: 1 }); };
const GEO_R = 23, GEO_SEQ = ['', 'RSRS', 'KRSR', 'RKSR'];         // attack loops: Roll, Slam, spiKes
const geoTell = ph => .88 - ph * .08, geoOpenT = ph => 3.2 - ph * .2;
const geoOpen = e => e.st === 3 && e.tm > .3 || e.st === 5 && e.tm > .15;
EN.bossGeodon = {
  kind: 'boss', name: 'Geodon', title: 'Warden of the Vault', w: 48, h: 44, hp: 6,
  upd(W, e, P) {
    const A = arenaOf(W), gy = A.y1 - 3 * T, ph = e.ph || 1;
    const fall = () => { e.vy = Math.min(e.vy + 700 * DT, 340); e.y += e.vy * DT; if (e.y >= gy - e.h) { e.gr = e.vy > 60 ? 2 : 1; e.y = gy - e.h; e.vy = 0; } else e.gr = 0; };
    bossPen(W, P); if (e.rot === undefined) { e.rot = 0; e.k = 0; e.dk = 0; e.dir = -1; e.sc = 0; }
    if (bossIdle(W, e)) { e.dk = toward(e.dk, 0, DT); if (e.y < gy - e.h) fall(); return; }
    bossMercy(W, e, P, 64, 64); if (!e.go) { e.go = 1; e.tm = -.7; emit(W, 'roar', e.x + 24, e.y + 8); }
    e.dk = toward(e.dk, ph === 3 ? 1 : 0, DT * .8); e.tm += DT; if (e.sc > 0) e.sc -= DT;
    const cx = e.x + e.w / 2;
    if (e.st === 0) {                                // lumber towards Cinder
      e.dir = faceP(e, P); e.x = clamp(e.x + e.dir * 24 * DT, A.x0 + 20, A.x1 - 68); fall();
      if (e.tm > 1.15 - ph * .15) { const q = GEO_SEQ[ph], c = q[e.k++ % q.length]; e.tm = 0; e.st = c === 'R' ? 1 : c === 'S' ? 4 : 6; emit(W, c === 'R' ? 'rumble' : 'snort', cx, e.y); }
    } else if (e.st === 1) {                          // curl up, shiver, spin on the spot
      fall(); e.rot += e.dir * e.tm * 14 * DT; if (e.tm > geoTell(ph)) { e.st = 2; e.tm = 0; e.n = ph === 3 ? 3 : 2; e.vx = e.dir * (138 + ph * 14); emit(W, 'roar', cx, e.y + 20); }
    } else if (e.st === 2) {                          // rolling geode: crystals fling it, walls ricochet it
      e.x += e.vx * DT; fall(); e.rot += e.vx * DT / GEO_R;
      if (e.gr === 2) emit(W, 'thud', cx, gy, { big: 1 });
      if (e.gr && e.sc <= 0) for (const s of W.ents) if (s.t === 'spring' && s.aw && Math.abs(s.x + 8 - cx) < 12 && sgn(e.vx) === sgn((A.x0 + A.x1) / 2 - s.x)) { e.vy = -325; e.gr = 0; e.sc = .5; s.tm = .35; emit(W, 'spring', s.x + 8, s.y, { boss: 1 }); }
      const l = A.x0 + 17, r = A.x1 - 17 - e.w;
      if (e.x < l && e.vx < 0 || e.x > r && e.vx > 0) {
        const d = sgn(e.vx); e.x = clamp(e.x, l, r); e.vx = -e.vx; e.dir = -d; e.vy = -150; e.n--; emit(W, 'crush', d > 0 ? e.x + e.w : e.x, e.y + 22);
        if (ph === 3) for (let i = 0; i < 3; i++) spawn(W, 'geoBit', cx + d * 14 - 4, e.y + 8, { boss: 1, vx: -d * (56 + i * 62), vy: -250 - i * 26 });   // shard volley
      }
      if (e.n <= 0 && e.gr && Math.abs(cx - (A.x0 + A.x1) / 2) < 72) { e.st = 3; e.tm = 0; e.vy = -130; e.dir = faceP(e, P); e.rot = 0; emit(W, 'crackle', cx, e.y); emit(W, 'shatter', cx, e.y + 6, { w: 30, h: 12 }); }
      if (e.tm > 14) { e.n = 0; }
    } else if (e.st === 3) { fall(); if (e.tm > geoOpenT(ph)) { e.st = 8; e.tm = 0; emit(W, 'clank', cx, e.y); } }
    else if (e.st === 4) {                            // rears up on its hind legs …
      fall(); if (e.tm > .7) { e.st = 5; e.tm = 0; emit(W, 'crush', cx, gy); emit(W, 'crackle', cx, e.y);
        const n = 3 + ph; for (let i = 0; i < n; i++) { const o = (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 50; const x = P.x + 5 + o + (rnd(W) - .5) * 12; if (x > A.x0 + 22 && x < A.x1 - 22) spawn(W, 'geoDrop', x - 6, A.y0 + 4 * T - 4, { boss: 1, warn: .85 + i * .17, gy }); } }
    } else if (e.st === 5) { fall(); if (e.tm > 1.65) { e.st = 8; e.tm = .2; emit(W, 'clank', cx, e.y); } }
    else if (e.st === 6) {                            // one glowing fist raised …
      e.dir = faceP(e, P); fall(); if (e.tm > .6) { e.st = 7; e.tm = 0; emit(W, 'crush', cx + e.dir * 22, gy);
        for (const d of ph === 3 ? [e.dir, -e.dir] : [e.dir]) for (let i = 0; i < 26; i++) { const x = cx + d * (38 + i * 15); if (x < A.x0 + 20 || x > A.x1 - 20) break; let ok = 1; for (const s of W.ents) if (s.t === 'spring' && Math.abs(s.x + 8 - x) < 15) ok = 0; if (ok) spawn(W, 'geoSpike', x - 6, gy - 22, { boss: 1, warn: .55 + i * .085, sz: .8 + rnd(W) * .4, i }); } }
    } else if (e.st === 7) { fall(); if (e.tm > 1.5) { e.st = 0; e.tm = .2; } }
    else { fall(); if (e.tm > .75) { e.st = 0; e.tm = 0; } }
  },
  contact(W, e, how, P) {
    if (e.dying) return 1; const open = geoOpen(e), hit = n => { const d = bossDmg(W, e, n, P.x + 5, e.y); if (d) { e.st = 8; e.tm = -.35; e.vy = -90; } return d; };
    if (how === 'shot' || how === 'frost' || how === 'shell') { if (open) { if (bossDmg(W, e, how === 'shell' ? 1 : .5) && e.ph !== 0 && how === 'shell') e.st = 8; } else emit(W, 'clank', P.x < e.x ? e.x : e.x + e.w, e.y + 10); return 1; }
    if (how === 'stomp' || how === 'pound') { if (open) hit(1); else emit(W, 'clank', P.x + 5, e.y); bounceBoss(W, P, e, open ? 300 : 250); return 1; }
    if (how === 'over' || how === 'dash' && open) { hit(1); P.dashT = 0; P.vx = -faceP(e, P) * -180; P.vy = -160; P.lock = .15; return 1; }
    if (open || e.hitT > .5 || e.st === 8 || e.st === 3) return 1;
    if (boxHit(P, e, e.st === 2 ? 7 : 6)) hurt(W, 'boss', e.x + 24); return 1;
  },
};
// crystal rain: sparkles on the ceiling + marker on the floor, then drops through ledges
EN.geoDrop = { kind: 'haz', w: 12, h: 18, m: 2, boss: 1,
  upd(W, e) { e.tm += DT; if (e.tm < e.warn) return; if (!e.st) { e.st = 1; emit(W, 'crackle', e.x + 6, e.y); } e.vy = Math.min(e.vy + 640 * DT, 290); e.y += e.vy * DT; if (e.y > e.gy - 17) { e.dead = 1; emit(W, 'shatter', e.x + 6, e.gy - 6, { w: 12, h: 14 }); } },
  hit(W, e) { if (e.st) hurt(W, 'crystal', e.x + 6); } };
// floor spike: st 0 glowing crack · 1 erupted (.42s) · 2 retracting
EN.geoSpike = { kind: 'haz', w: 12, h: 22, m: 2, boss: 1,
  upd(W, e) { e.tm += DT; const k = e.tm - e.warn; if (!e.st && k > 0) { e.st = 1; if (e.i % 3 === 0) emit(W, 'crackle', e.x + 6, e.y + 20); } if (e.st === 1 && k > .42) e.st = 2; if (k > .62) e.dead = 1; },
  hit(W, e) { if (e.st === 1) hurt(W, 'crystal', e.x + 6); } };
EN.geoBit = { kind: 'haz', w: 8, h: 8, m: 1, boss: 1,
  upd(W, e) { const A = arenaOf(W); e.tm += DT; e.vy += 470 * DT; e.x += e.vx * DT; e.y += e.vy * DT; if (e.y > A.y1 - 3 * T - 8 || e.x < A.x0 + 16 || e.x > A.x1 - 24) { e.dead = 1; emit(W, 'shatter', e.x + 4, e.y + 4, { w: 6, h: 6 }); } },
  hit(W, e) { hurt(W, 'crystal', e.x + 4); } };
