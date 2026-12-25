// Every new move and machine in a tiny room of its own: the route finder must get through, and without it must not (where that can be told).
//   node tools/mech.mjs [name…]     exit 1 = something no longer works
import { S, travel, goalCells } from './solve.mjs'; const { T, IN, STAGES } = S, only = process.argv.slice(2); let bad = 0, ran = 0;
const R = (name, txt, keys, o = {}) => { if (only.length && !only.includes(name)) return; ran++; STAGES['99-4'] = { id: '99-4', world: 99, num: 4, name, theme: 'vale', main: [[txt, keys || {}]], ...o }; const W = S.newWorld('99-4'); W.P.inv = 0; if (o.pow) S.givePower(W, o.pow); const t0 = Date.now(), q = travel(W, goalCells(W), w => w.state === 'win', { secs: o.secs || 20 }), want = o.no ? 0 : 1, good = !!q.ok === !!want; if (!good) bad++; console.log(good ? 'ok  ' : 'FAIL', name.padEnd(22), q.ok ? q.time.toFixed(1) + 's' : 'no way ' + JSON.stringify([q.best, q.at]), (q.legs || []).join(' '), `[${Date.now() - t0} ms]`); return q; };
const pit = (w, extra) => '\n' + extra.map(r => r.padEnd(w, '.')).join('\n');
R('gap without hook', `
......................................
......................................
......................................
......................................
......................................
.@..................................G.
#######.......................########
#######.......................########`, {}, { no: 1, secs: 6 });
R('swing hooks', `
......................................
..........e......e......e.............
......................................
......................................
......................................
.@..................................G.
#######.......................########
#######.......................########`);
R('grind rail', `
..............................................
..............................................
.............................._______.........
......[......................]................
.......[....................].................
.@......[__________________]................G.
#####.................................########
#####.................................########`);
R('portals', `
##############################
#.............#..............#
#.............#..............#
#.............#..............#
#.@.....E.....#F..........G..#
##############################
##############################`, { E: ['portal', { name: 'a', to: 'b' }], F: ['portal', { name: 'b', to: 'a', d: 'R' }] });
R('portal fling', `
#####......................
#####......................
#...#......................
#...#....................G.
#.@.#..................####
#...#..................####
#...#...............#######
#...#...............#######
#...#...............#######
#...#F..............#######
#...########.......########
#...########.......########
##E#########.......########
############.......########`, { E: ['portal', { name: 'a', to: 'b', d: 'U' }], F: ['portal', { name: 'b', to: 'a', d: 'U' }] });
R('upside-down gravity', `
################################
#........::::::::::::::........#
#........::::::::::::::........#
#........::::::::::::::........#
#........::::::::::::::........#
#.@......::::::::::::::.......G#
########################^^^#####
########..............##########`.replace('########..............', '#########^^^^^^^^^^^^^').replace('########################^^^#####', '#########............###########').replace('#########^^^^^^^^^^^^^##########', '################################'));
R('ceiling walk over lava', `
################################
#........::::::::::::::........#
#........::::::::::::::........#
#........::::::::::::::........#
#........::::::::::::::........#
#.@......::::::::::::::.......G#
#########LLLLLLLLLLLLLL#########
################################`);
R('moon jump', `
......................
......................
......................
..............G.......
.............#####....
.............#####....
.............#####....
.............#####....
.............#####....
.............#####....
.@...........#####....
######################`, {}, { grav: 'low' });
R('quicksand', `
................................
................................
................................
.@............................G.
#####~~~~~~~~~~~~~~~~~~~~~######
#####~~~~~~~~~~~~~~~~~~~~~######
#####~~~~~~~~~~~~~~~~~~~~~######
################################`);
R('balloons', `
......................................
......................................
......................................
.............r.....r.....r............
......................................
.@..................................G.
########......................########
########......................########`);
R('sweeping barrel', `
......................................
......................................
......................................
.............................G........
.........................#######......
......................................
.@.......y............................
########..............................
########..............................
########..............................`, { y: ['barrel', { a: 40, sw: 40, v: 430 }] });
R('barrel relay', `
...............................................
...................z...........................
...............................................
...............................................
.............................................G.
.@.......y................................#####
########.......................................
########.......................................`, { y: ['barrel', { a: 60, v: 430 }], z: ['barrel', { a: 75, v: 450, ft: .3 }] });
R('booster', `
.................................
.................................
.@.....>......................G..
###########...........###########
###########...........###########`);
R('key and lock', `
############################
#.........#........#.......#
#.........#........#.......#
#..n......U........U.......#
#.........U........U.......#
#......@..U....n...U.....G.#
############################`);
R('key behind braziers', `
##############################
#.......'....#.......#.......#
#.......'....#.......#.......#
#.......'....#.......U.......#
#.......'............U.......#
#.t..@t.'..n.........U.....G.#
##############################`);
R('timed braziers', `
################################
#.....................'........#
#.....................'........#
#.....................'........#
#.@....t.....t....t...'......G.#
################################`, { t: ['brazier', { dur: 5 }] });
R('seals', `
################################
#..........1......2............#
#..........1......2............#
#..........1......2............#
#.@...z....1...z..2..........G.#
################################`, { z: ['seal'] }, { phase: 'seal' });
R('volt opens bars', `
################################
#.....................'........#
#.....................'........#
#...t.................'........#
#.....................'........#
#.@...................'......G.#
################################`, {}, { pow: 'volt' });
// powers and rules that are easier to check by hand
const room = (txt, keys, o) => { STAGES['99-5'] = { id: '99-5', world: 99, num: 5, name: 'x', theme: 'vale', main: [[txt, keys || {}]], ...o }; const W = S.newWorld('99-5', o); W.P.inv = 0; return W; };
const run = (W, n, f, cb) => { for (let i = 0; i < n && W.state === 'play'; i++) { W.ev = []; S.stepWorld(W, typeof f === 'function' ? f(i) : f); if (cb && cb(W, i)) return i; } return n; }, ok = (n, g, i = '') => { if (only.length) return; if (!g) bad++; console.log(g ? 'ok  ' : 'FAIL', n, i); };
{ const W = room('\n....................\n....................\n.@....g..d..f.......\n####################\n####################'); S.givePower(W, 'volt'); run(W, 20, 0); run(W, 3, IN.F); ok('volt chains through three foes', W.kills === 3, W.kills); }
{ const W = room('\n....................\n....................\n.@....g.^.^.........\n####################\n####################'); S.givePower(W, 'terra'); run(W, 20, 0); run(W, 85, i => i < 3 ? IN.F : 0); ok('terra rolls over a foe and spikes', W.kills === 1 && !W.hits && W.P.x > 11 * T, `${W.kills} ${W.hits} ${(W.P.x / T).toFixed(1)}`); }
{ const W = room('\n....................\n....................\n....................\n....................\n....................\n....................\n.@..................\n####################\n####################'); S.givePower(W, 'tide'); run(W, 20, 0); let top = 99; run(W, 200, i => (i < 40 ? IN.J : 0) | (i === 45 ? IN.F : 0) | (i > 46 ? IN.J : 0), W => { top = Math.min(top, W.P.y); }); ok('tide bubble gives a second hop', top < 2.2 * T, (top / T).toFixed(2)); }
{ const W = room('\n....................\n....................\n.@..................\n####################\n####################'); S.givePower(W, 'echo'); run(W, 20, 0); const x = W.P.x; run(W, 2, IN.F); run(W, 100, IN.R); const far = W.P.x; run(W, 2, IN.F); ok('echo snaps back', far > x + 60 && Math.abs(W.P.x - x) < 3); }
{ const W = room('\n################\n#::::::::::::::#\n#::::::::::::::#\n#::::::::::::::#\n#::::::::::::::#\n#:@::::::g:::::#\n################'); run(W, 200, 0); ok('foes and hero stand on the ceiling', W.P.y < 2 * T && W.P.ground && W.ents.find(e => e.t === 'grub').y < 2 * T); const y0 = W.P.y; let m = 0; run(W, 80, i => i < 30 ? IN.J : 0, W => { m = Math.max(m, W.P.y); }); ok('jumping off the ceiling goes down', m > y0 + 2 * T, ((m - y0) / T).toFixed(1)); }
{ const W = room('\n....................\n....................\n.@..................\n####################\n####################', {}, { charms: { fur: 1, tail: 1 } }); let d = 0; run(W, 20, 0); run(W, 90, i => i < 10 ? IN.J : i === 20 || i === 60 ? IN.A | IN.U : 0, W => { for (const e of W.ev) if (e.t === 'dash') d++; }); ok('charms: extra heart and second air dash', W.maxHp === 4 && d === 2, `${W.maxHp} ${d}`); }
{ const W = room('\n..........\n..........\n..........\n.@........\n###~~~####\n###~~~####\n###~~~####\n##########'); W.P.x = 4 * T; let s = 0; run(W, 600, 0, W => { for (const e of W.ev) if (e.t === 'bubble' && e.src === 'sand') s++; return s; }); ok('quicksand swallows you if you do nothing', s === 1); }
// regressions found by the builders of the second campaign
{ const L = 100, W = room('\n' + '.'.repeat(L) + '\n' + '.'.repeat(L) + '\n.@' + '.'.repeat(L - 2) + '\n.......' + '_'.repeat(90) + '...\n' + '.'.repeat(L) + '\n' + '.'.repeat(L) + '\n######' + '.'.repeat(L - 6) + '\n######' + '.'.repeat(L - 6)); W.P.x = 7.6 * T; W.P.y = 2 * T; const n = run(W, 90, 0, W => W.P.rail); ok('a 90-tile rail holds at its very end', n < 90, n); let left = 0; run(W, 9000, 0, W => { if (!W.P.rail && W.P.x < 95 * T) left = 1; return !W.P.rail; }); ok('…and all the way along', !left && W.P.x > 95 * T, (W.P.x / T).toFixed(1)); }
{ const W = room('\n....................\n....................\n.@...E.......F......\n####################\n####################', { E: ['portal', { name: 'a', to: 'b' }], F: ['portal', { name: 'b', to: 'a' }] }); let k = 0; run(W, 1200, i => W.P.x < 5 * T && !k ? IN.R : 0, W => { for (const e of W.ev) if (e.t === 'portal') k++; }); ok('standing in a free portal: one trip', k === 1 && W.P.x > 11 * T, k); let j = 0; run(W, 60, IN.R); run(W, 200, IN.L, W => { for (const e of W.ev) if (e.t === 'portal') j++; return j; }); ok('…stepping out and back in works again', j === 1, j); }
{ const up = '\n################\n#::::::::::::..#\n#::::::::::::..#\n#::::::::::::..#\n#::::::::::::..#\n#:@::::::::::..#\n################'; const W = room(up); S.givePower(W, 'echo'); run(W, 200, 0); const x = W.P.x, y = W.P.y; run(W, 2, IN.F); run(W, 70, IN.R); const far = W.P.x; run(W, 2, IN.F); run(W, 40, 0); ok('echo set on the ceiling brings you back there', far > x + 40 && Math.abs(W.P.x - x) < 8 && Math.abs(W.P.y - y) < 8, [x, far, W.P.x, y, W.P.y].map(v => v.toFixed(0)).join()); S.givePower(W, 'volt'); W.P.inv = 9; const e = S.spawn(W, 'grub', W.P.x + 50, W.P.y, {}); let z = null; run(W, 40, 0); e.x = W.P.x + 50; run(W, 12, i => i < 3 ? IN.F : 0, W => { for (const v of W.ev) if (v.t === 'zap') z = v; }); ok('volt aims right on the ceiling', z && z.n === 1 && e.dead, z && z.pts); }
{ const W = room('\n................\n................\n.@....g.........\n#####~~~~~######\n#####~~~~~######\n#####~~~~~######\n################'); run(W, 600, 0); ok('walkers sink into quicksand', !W.ents.some(e => e.t === 'grub')); }
{ const W = room('\n................\n.@..............\n################'); W.flow = W.L.flow.slice(); S.respawn(W); ok('a new try starts with the level\'s own gravity', !W.flow); }
{ const L = 90, sky = ('.'.repeat(L) + '\n').repeat(3), W = room('\n' + sky + '.@' + '.'.repeat(38) + 'A' + '.'.repeat(L - 41) + '\n' + ('#'.repeat(L) + '\n').repeat(2).trim(), { A: ['door', { name: 'm1', to: 'r1' }] }, { wall: { from: 0, to: 80, speed: 84, trigger: 20, kind: 'void' }, rooms: { side: { main: [['\n############\n#..........#\n#..........#\n#..B.......#\n############\n############', { B: ['door', { name: 'r1', to: 'm1' }] }]] } } });
  run(W, 900, i => W.P.x < 40 * T ? IN.R : IN.U, W => W.P.st === 'pipe'); const on = W.wall.on; run(W, 500, 0); const inside = W.P.x > W.L.areas[0].r, froze = !W.wall.on; run(W, 20, IN.U); run(W, 200, 0); const back = W.P.x - W.wall.x; run(W, 60, IN.R); ok('a chasing wall waits while you are in a side room', on && inside && froze && W.P.x < W.L.areas[0].r && back > 14 * T && W.wall.on && !W.hits && W.state === 'play', `${on} ${inside} ${froze} ${(back / T).toFixed(1)}`); }
{ const W = room('\n' + ('.'.repeat(30) + '\n').repeat(8) + '.@' + '.'.repeat(28) + '\n' + '#'.repeat(30), {}, { rise: { from: 10, to: 1, speed: 60, trigger: 99, vert: 1 }, rooms: { side: { main: [['\n############\n#..........#\n#..........#\n############']] } } }); W.P.x = W.L.areas[1].x0 + 4 * T; W.P.y = W.P.sy = (W.h - 1) * T - 15; W.P.sx = W.P.x; W.rise.on = 1; W.rise.y = 2 * T; run(W, 300, 0); const dry = !W.hits; W.P.x = 5 * T; run(W, 5, 0); ok('rising magma stays in its own room', dry && W.hits === 1, `${dry} ${W.hits}`); }
{ const W = room('\n........\n..h.....\n........\n........\n..@.....\n########'); let hit = 0; run(W, 80, i => i < 40 ? IN.J : 0, W => { for (const e of W.ev) if (e.t === 'box') hit = 1; }); ok('a hidden box opens from below', hit && W.tiles.includes(S.HIDDEN) === false); const V = room('\n........\n..@.....\n........\n..h.....\n........\n########'); run(V, 120, 0); ok('…and lets you fall through from above', V.P.ground && V.tiles.includes(S.HIDDEN)); }
{ const W = room('\n............\n............\n.@..........\n####~~~~####\n####~~~~####\n############'); let s = 0; W.P.x = 5.4 * T; run(W, 1400, 0, W => { for (const e of W.ev) if (e.t === 'bubble') s++; }); ok('quicksand sets you down beside the pit, not in it', s === 1, s); }
{ const row = '.'.repeat(30) + '\n', W = room('\n' + row.repeat(5) + '.@' + '.'.repeat(28) + '\n###' + '.'.repeat(24) + '###\n' + ('###' + 'w'.repeat(24) + '###\n').repeat(5) + '#'.repeat(30)); const h = S.spawn(W, 'hook', 15 * T, 5 * T - 6, { r: 80 }); let n = 0, on = 0; Object.assign(W.P, { x: 15 * T + 1, y: 7 * T, ground: 0, hook: h.id, hx: h.x + 6, hy: h.y + 6, hl: 40, inv: 9 }); run(W, 600, i => IN.D | (i % 120 < 60 ? IN.R : IN.L), W => { on += W.P.hook ? 1 : 0; for (const e of W.ev) if (e.t === 'splash') n++; }); ok('a swing that dips into water splashes once per dip', on > 500 && n > 0 && n < 30, `${n} splashes, ${on} steps on the rope`); }
{ const W = room('\n' + ('.'.repeat(30) + '\n').repeat(12) + '.@' + '.'.repeat(28) + '\n' + '#'.repeat(30)); Object.assign(W.P, { x: 200, y: 120, ground: 0, fly: .5, lock: .5, vx: 200, vy: 0 }); W.calm = 0; S.spawn(W, 'burr', 201, 121, {}); run(W, 2, 0); ok('a hit ends the straight flight out of a barrel', W.hits === 1 && !W.P.fly, `hits ${W.hits}, flight left ${W.P.fly.toFixed(2)} s`); }
{ const W = room('\n' + ('.'.repeat(90) + '\n').repeat(4) + '.@' + '.'.repeat(76) + 'G' + '.'.repeat(11) + '\n' + '#'.repeat(90)); let n = 0, was = -1; for (const d of [50, 56, 61, 40]) { const g = W.L.ents.find(e => e.t === 'goal'); W.P.x = W.P.sx = g.x - d * T; W.P.ground = 1; run(W, 40, 0, W => { const e = W.ents.find(e => e.t === 'goal'); if (e.aw !== was) { n++; was = e.aw; } }); } ok('what wakes from afar does not nod off and wake again every step', n <= 4, n + ' changes in 160 steps'); }
for (const [k, fl] of [['quicksand', '~'], ['lava', 'L'], ['an open pit', '.']]) { const W = room('\n' + ('.'.repeat(30) + '\n').repeat(6) + '.@' + '.'.repeat(28) + '\n' + ('#####' + fl.repeat(20) + '#####\n').repeat(4).trim()); Object.assign(W.P, { x: 15 * T, y: 3 * T, ground: 0, vy: 200 }); W.state = 'win'; W.P.st = 'win'; W.P.sT = 0; W.out = { clear: 1, h: 1 }; let lo = 0, still = 0, y0 = 0; for (let i = 0; i < 480; i++) { S.stepWorld(W, 0); lo = Math.max(lo, W.P.y); if (i > 400 && W.P.y === y0 && W.P.ground) still++; y0 = W.P.y; } ok('a winner over ' + k + ' celebrates on top', still > 70 && W.P.y + 15 < W.h * T && ![S.QSAND, S.LAVA].includes(S.tAt(W, 15, Math.floor((W.P.y + 4) / T))), `rests at row ${((W.P.y + 15) / T).toFixed(1)} of ${W.h}, deepest ${((lo + 15) / T).toFixed(1)}`); }
if (!ran) { console.log('no mechanic called', only.join(' ')); process.exit(1); } console.log(bad ? bad + ' FAILED' : only.length ? 'these work' : 'every mechanic works'); process.exit(bad ? 1 : 0);
