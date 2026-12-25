// ============================================================================
// ui/x_feats.js : feats. Game.event hands every simulation event to Feats.event
// (one table look-up), Game.finish asks Feats.finish what the run was worth.
// Won feats live in Save.d.feats, running counts in Save.d.rec under f_… keys.
//   UI.go('feats') · featNew() = how many were won since the list was last read
// ============================================================================
Object.assign(UII, {
  ft_cup: ['M7 4.6h10v5a5 5 0 0 1-10 0z', 'M7 6.4H4.2c0 3 1 4.6 3.2 5', 'M17 6.4h2.8c0 3-1 4.6-3.2 5', 'M12 14.6v3.4', 'M8.4 19.8h7.2'], ft_paw: ['!M12 11.8c3 0 5.4 2.4 5 5-.3 2-2.4 2.2-5 1.6-2.6.6-4.7.4-5-1.6-.4-2.6 2-5 5-5z', 'M4.8 10.8v.7', 'M9.3 6.4v.8', 'M14.7 6.4v.8', 'M19.2 10.8v.7'],
  ft_hook: ['M12 3.2v5.6', 'M12 8.8c5 .2 6.6 3.6 5.4 6.8-1.2 3-5.2 4.2-8 2.6-2.4-1.4-2.6-4-1.6-5.4'], ft_rail: ['M3 16.6c6 0 7-8 18-8.6', 'M6.6 16.4v4', 'M12 12.6v7.8', 'M17.6 9.2v11.2'], ft_port: ['M12 3.4c4 0 6 4.2 6 8.6s-2 8.6-6 8.6-6-4.2-6-8.6 2-8.6 6-8.6z', 'M12 8.4c1.6 0 2.2 1.8 2.2 3.6s-.6 3.6-2.2 3.6'],
  ft_ball: ['!M12 3.4c3.4 0 5.6 2.6 5.6 6 0 3.6-3 6.6-5.6 6.6s-5.6-3-5.6-6.6c0-3.4 2.2-6 5.6-6z', 'M12 16.4c0 2-1.8 2.2-.8 4.4'], ft_barrel: ['M6.4 5h11.2c1.8 4.6 1.8 9.4 0 14H6.4c-1.8-4.6-1.8-9.4 0-14z', 'M5.2 9.4h13.6', 'M5.2 14.6h13.6'], ft_wall: ['M4 3.6v16.8', 'M20 3.6v16.8', 'M8 19l8-5-8-5 6-5'], ft_spring: ['M6.4 20.2h11.2L6.4 16l11.2-4L6.4 8l11.2-4'], ft_zoom: ['M4.6 6l6 6-6 6', 'M12.6 6l6 6-6 6'],
  ft_wave: ['M3 9.4c3-3.4 6 3.4 9 0s6 3.4 9 0', 'M3 15.4c3-3.4 6 3.4 9 0s6 3.4 9 0'], ft_flip: ['M7 19.4V5.6', 'M3.6 8.8 7 5.2l3.4 3.6', 'M17 4.6v13.8', 'M13.6 15.2 17 18.8l3.4-3.6'], ft_sand: ['M6 3.8h12', 'M6 20.2h12', 'M7.4 4c0 6 9.2 7 9.2 16', 'M16.6 4c0 6-9.2 7-9.2 16'], ft_echo: ['!M12 9.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z', 'M6.6 6.2a8 8 0 0 0 0 11.6', 'M17.4 6.2a8 8 0 0 1 0 11.6'],
  ft_shell: ['M3.8 16a8.2 8.2 0 0 1 16.4 0z', 'M12 8v8', 'M7.8 10.4 9.4 16', 'M16.2 10.4 14.6 16'], ft_quake: ['M12 3.4v7.4', 'M8.4 7.6l3.6 3.6 3.6-3.6', 'M3 17.4l3.8-2.2 2.6 3.6L12 15.4l2.6 3.4 2.6-3.6 3.8 2.2'], ft_bolt: ['!M13.6 3 5.8 13.4h5L9.8 21l8-11h-5z'], ft_bub: ['M10.4 7.4a6 6 0 1 0 0 12 6 6 0 0 0 0-12z', 'M18.4 3.8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', 'M7.6 12c.5-1 1.4-1.6 2.6-1.6'],
  ft_ghost: ['M6 20.2V11a6 6 0 0 1 12 0v9.2l-3-2.2-3 2.2-3-2.2z', 'M10 11.2v.1', 'M14 11.2v.1'], ft_whisk: ['!M12 14.2l-2-2.4h4z', 'M3.4 9.4 7.6 11', 'M3.4 15.4l4.2-1.4', 'M20.6 9.4 16.4 11', 'M20.6 15.4 16.4 14'], ft_row: ['M3.8 17.4l5.4-5.6 4 3.2 6.8-8', 'M15 6.6h5.2v5'], ft_door: ['M6 20.4V10a6 6 0 0 1 12 0v10.4z', 'M14.4 14.4v.1'], ft_brick: ['M4 5.8h16v12.4H4z', 'M4 12h16', 'M12 6v6', 'M8.4 12v6', 'M15.8 12v6'], ft_stair: ['M3.8 5.4h4.6v4.4H13v4.4h4.6v4.4h3'],
});
const FTC = { road: ['Journey', 'map'], fight: ['Fights', 'ft_paw'], move: ['Moves', 'ft_hook'], hunt: ['Finds', 'eye'], heart: ['Heart', 'heart'] };
const FTCOL = { fight: ['#ff9a6a', '#d02a4a'], move: ['#7deaff', '#2a6ae0'], hunt: ['#ffe07a', '#e0801a'], heart: ['#ffa8d8', '#c03a9a'] };
const ftCl = id => (Save.d.stages[id] || {}).c ? 1 : 0, ftSum = (L, f) => { let n = 0; for (const q of L) n += f(q); return n; };
const ftRec = k => Save.d.rec['f_' + k] || 0;
const FTS = { S: [], D: [], W: [] }; for (let w = 1; w <= WORLDS; w++) { FTS.S[w] = stagesIn(w, false); FTS.D[w] = stagesIn(w, true); FTS.W[w] = stagesIn(w); }
const ftBoss = (id, or) => { const D = STAGES[id], e = D && D.boss && EN[D.boss]; return e && e.name || or; };
const ftGold = () => ftSum(STAGE_IDS, id => Save.medal(id) === 3 ? 1 : 0);
const ftWords = () => STAGE_IDS.filter(id => LETTERS[id]);                                            // stages that hold the five letters
const ftSecret = () => STAGE_IDS.filter(id => STAGES[id] && STAGES[id].secretTo);
const ftBits = m => { let n = 0; for (; m > 0; m = Math.floor(m / 2)) n += m % 2; return n; };
// id · cat · name · text · ic icon (t:letter, i:picture) · n goal · c coins · v progress now (a number, or [number, goal]) · k = counted in rec.f_k
const FEATS = [];
{
  const a = (cat, id, name, text, ic, c, n, v) => FEATS.push({ id, cat, name, text, ic, c, n, k: typeof v === 'string' ? v : '', v: typeof v === 'string' ? () => ftRec(v) : v || (() => Save.d.feats[id] ? 1 : 0) });
  const road = (id, name, w, th, ic, c, L, text, n = L.length) => { a('road', id, name, text, ic, c, n, () => ftSum(L, ftCl)); FEATS[FEATS.length - 1].th = th; FEATS[FEATS.length - 1].at = L[0].replace(/^(9|1\d)-4$/, '$1-1'); };
  const B1 = [0, 'Bramblehorn', 'Geodon', 'the Stormroc', 'Slagmaw', 'Lady Lumen', 'the Chronarch', 'Hoarfang', 'the Hollow King'], B2 = [0, 'Bramblehorn, Rootbound', 'Geodon Prime', 'Rocstorm, the Eyewall', 'Slagmaw Unbound', "Lady Lumen's Shadow", 'The Chronarch Unwound', 'Hoarfang the Elder', 'The Hollow Court'];
  const N1 = [0, 'Highland Fox', 'All Ears', 'Kite Tail', 'Fireproof', 'Lantern Bearer', 'Out of Time', 'Cold Paws, Warm Heart', 'An Empty Throne'], N2 = [0, 'Down to the Roots', 'Heart of Stone', 'Calm Inside', 'Deeper Red', 'Where Light Ends', 'Good Help', 'Under the Ice', 'Something from Nothing'];
  const B3 = ['Khepra, the Sunroller', 'Old Gulp', 'Warden Ohm', 'Pip & Pop', 'The Redactor', 'Syzygy', 'The Reflection', 'The Ash Regent'], B4 = ['Sekhara, the Dune Wyrm', 'Mother Mire', 'O.R.A.C.L.E.', 'Maestro Mirth', 'The Unwritten', 'Umbra, the Eclipse', 'Queen Vitrea', 'Cinderless, the Fire That Forgot'];
  const N3 = ['Sunstopper', 'Gulped Right Back', 'Off Duty', 'Double Act', 'Uncensored', 'Out of Line', 'Better Half', 'Ashes to Ashes'], N4 = ['Wyrm Rider', 'No More Mire', 'Did Not See That Coming', 'The Last Laugh', 'The End, Rewritten', 'Ring of Light', "Seven Years' Luck", 'The Fire Remembers'];
  for (let w = 1; w <= DEEPW; w++) {
    road('land' + w, N1[w], w, WORLD_THEME[w], 't:' + w, 50, FTS.S[w], () => `${WORLD_NAMES[w]}: clear all four stages and beat ${ftBoss(w + '-4', B1[w]).replace(/^The /, 'the ')}`);
    road('deep' + w, N2[w], w, DEEP_THEME[w], 'd:' + w, 75, FTS.D[w], () => `${DEEP_NAMES[w]}: clear all four floors and beat ${ftBoss(w + '-8', B2[w]).replace(/^The /, 'the ')}`);
  }
  for (let w = DEEPW + 1; w <= WORLDS; w++) { const i = w - DEEPW - 1; road('cap' + w, N3[i], w, WORLD_THEME[w], 'i:boss', 50, [w + '-4'], () => `${WORLD_NAMES[w]}: beat ${ftBoss(w + '-4', B3[i]).replace(/^The /, 'the ')}`); road('land' + w, N4[i], w, WORLD_THEME[w], 't:' + w, w === WORLDS ? 300 : 100, FTS.W[w], () => `${WORLD_NAMES[w]}: clear all eight stages and beat ${ftBoss(w + '-8', B4[i]).replace(/^The /, 'the ')}`); }

  a('fight', 'combo10', 'Kindling', 'Reach a combo of 10', 't:10', 25, 10, () => Math.max(Save.d.stats.combo || 0, Save.d.feats.combo10 ? 10 : 0));
  a('fight', 'combo25', 'Wildfire', 'Reach a combo of 25', 't:25', 100, 25, () => Math.max(Save.d.stats.combo || 0, Save.d.feats.combo25 ? 25 : 0));
  a('fight', 'fever10', 'Blazing', 'Catch Fever 10 times', 'i:flame', 25, 10, () => Save.d.stats.fever);
  a('fight', 'fever100', 'Never Cold Again', 'Catch Fever 100 times', 'i:flame', 100, 100, () => Save.d.stats.fever);
  a('fight', 'fever3', 'Three Alarm Fire', 'Catch Fever three times in one run of a stage', 'i:flame', 50, 3, 'fv3');
  a('fight', 'kill100', 'Bonk', 'Knock out 100 foes', 'ft_paw', 25, 100, () => Save.d.stats.kills);
  a('fight', 'kill1000', 'Local Legend', 'Knock out 1000 foes', 'ft_paw', 100, 1000, () => Save.d.stats.kills);
  a('fight', 'dash5', 'Too Fast to Stomp', 'Clear a stage with five or more knockouts, every one with a dash', 'dash', 75, 1);
  a('fight', 'shell10', 'Skittles', 'Knock out 10 foes with kicked shells', 'ft_shell', 50, 10, 'shell');
  a('fight', 'ice10', 'Cold Shoulder', 'Shatter 10 frozen foes', 'frost', 50, 10, 'ice');
  a('fight', 'quake15', 'Aftershock', 'Knock out 15 foes with the shock of a ground pound', 'ft_quake', 50, 15, 'quake');
  a('fight', 'zap25', 'Good Conductor', 'Strike 25 targets with the Volt power', 'ft_bolt', 50, 25, 'zap');
  a('fight', 'bub10', 'Soap Opera', 'Swallow 10 foes in Tide bubbles', 'ft_bub', 50, 10, 'bub');
  a('fight', 'nohit1', 'Not a Whisker Singed', 'Beat a captain or guardian without being hit', 'i:boss', 75, 1, () => Math.min(1, ftBits(ftRec('nohit'))) || (Save.d.feats.nohit1 ? 1 : 0));
  a('fight', 'nohit8', 'Untouchable', 'Beat eight different captains or guardians without being hit', 'i:boss', 200, 8, () => ftBits(ftRec('nohit')));

  a('move', 'swing50', 'Treetop Habits', 'Swing from 50 hooks', 'ft_hook', 50, 50, 'swing');
  a('move', 'grind1000', 'Sparks Fly', 'Grind 1000 metres of rail', 'ft_rail', 75, 1000, 'grind');
  a('move', 'portal25', 'Not All There', 'Step through 25 portals', 'ft_port', 50, 25, 'portal');
  a('move', 'pop50', 'Party Popper', 'Pop 50 balloons', 'ft_ball', 50, 50, 'pop');
  a('move', 'barrel25', 'Fox, Aimed', 'Get shot out of a barrel 25 times', 'ft_barrel', 50, 25, 'barrel');
  a('move', 'wall200', 'From Side to Side', 'Kick off 200 walls', 'ft_wall', 50, 200, 'wall');
  a('move', 'spring50', 'Boing', 'Bounce off 50 springs', 'ft_spring', 25, 50, 'spring');
  a('move', 'boost25', 'Zoomies', 'Run over 25 booster pads', 'ft_zoom', 25, 25, 'boost');
  a('move', 'swim300', 'Fox Paddle', 'Swim 300 strokes', 'ft_wave', 25, 300, 'swim');
  a('move', 'flip20', 'Down Is a Suggestion', 'Fall up to the ceiling 20 times', 'ft_flip', 50, 20, 'flip');
  a('move', 'sand20', 'Sand in the Fur', 'Leap out of quicksand 20 times', 'ft_sand', 25, 20, 'sand');
  a('move', 'echo10', 'Been There', 'Snap back to your echo 10 times', 'ft_echo', 50, 10, 'echo');
  a('move', 'embers8', 'Every Kind of Ember', 'Carry each of the eight powers once', 'i:over', 75, 8, () => ftBits(ftRec('pow')));

  a('hunt', 'relic12', "A Dozen Stars", 'Find 12 Star Relics', 'i:relic', 25, 12, () => Save.relicCount());
  a('hunt', 'relic96', 'Quarter of the Sky', 'Find 96 Star Relics', 'i:relic', 100, 96, () => Save.relicCount());
  a('hunt', 'relic200', 'More Than Half', 'Find 200 Star Relics', 'i:relic', 150, 200, () => Save.relicCount());
  a('hunt', 'relicall', 'The Sky Is Whole', 'Find every Star Relic there is', 'i:relic', 500, 384, () => [Save.relicCount(), STAGE_IDS.length * 3]);
  a('hunt', 'sweep1', 'Swept Clean', 'Find every relic of one world, its Depths included', 'i:relic1', 75, 24, () => { let b = 0; for (let w = 1; w <= WORLDS; w++) b = Math.max(b, Save.relicCount(w)); return b; });
  a('hunt', 'word1', 'Spelled Out', 'Collect E, M, B, E and R in one run of a stage', 't:E', 25, 1, () => Math.min(1, ftSum(STAGE_IDS, id => (Save.d.stages[id] || {}).g ? 1 : 0)));
  a('hunt', 'words1', 'Well Read', 'Collect all the letters in every stage of one world', 't:M', 100, 8, () => { let b = [0, 8]; for (let w = 1; w <= WORLDS; w++) { const L = FTS.W[w].filter(id => LETTERS[id]), n = ftSum(L, id => (Save.d.stages[id] || {}).g ? 1 : 0); if (L.length && n / L.length > b[0] / b[1]) b = [n, L.length]; } return b; });
  a('hunt', 'wordsall', 'The Whole Alphabet of Fire', 'Collect all the letters of every stage', 't:R', 300, 128, () => { const L = ftWords(); return [ftSum(L, id => (Save.d.stages[id] || {}).g ? 1 : 0), L.length || 128]; });
  a('hunt', 'gold10', 'Gold Dust', 'Win 10 gold medals', 'i:medal3', 50, 10, ftGold);
  a('hunt', 'gold50', 'Gold Rush', 'Win 50 gold medals', 'i:medal3', 150, 50, ftGold);
  a('hunt', 'goldall', 'The Golden Fox', 'Win a gold medal in every stage', 'i:medal3', 500, 128, () => [ftGold(), STAGE_IDS.length]);
  a('hunt', 'coin1000', 'Pocket Jingle', 'Earn 1000 coins in all', 'i:coin', 25, 1000, () => Save.d.earned);
  a('hunt', 'coin10000', 'Heavy Pockets', 'Earn 10000 coins in all', 'i:coin', 100, 10000, () => Save.d.earned);
  a('hunt', 'exit1', 'The Other Way Out', 'Leave a stage by its secret exit', 'ft_door', 25, 1, () => Math.min(1, ftSum(ftSecret(), id => Save.d.secrets[id] ? 1 : 0)));
  a('hunt', 'exitall', 'No Door Untried', 'Find every secret exit', 'ft_door', 150, 12, () => { const L = ftSecret(); return [ftSum(L, id => Save.d.secrets[id] ? 1 : 0), L.length || 12]; });
  a('hunt', 'fake20', 'Walls Are a Rumour', 'Slip through 20 false walls', 'ft_brick', 50, 20, 'fake');
  a('hunt', 'room50', 'What Is Down Here?', 'Go through 50 pipes and doors', 'ft_stair', 25, 50, 'room');
  a('hunt', 'coat5', 'Dressing Up', 'Own five outfits', 'shop', 25, 5, () => Save.d.skins.length);
  a('hunt', 'coatall', 'Walk-in Wardrobe', 'Own every outfit and every trail', 'shop', 300, 27, () => [ftSum(SKINS, q => Save.d.skins.includes(q.id) ? 1 : 0) + ftSum(TRAILS, q => Save.d.trails.includes(q.id) ? 1 : 0), SKINS.length + TRAILS.length]);
  a('hunt', 'charm1', 'Lucky Charm', 'Wear a charm on your collar', 'chm_bead', 25, 1, () => Math.min(1, Save.d.worn.length) || (Save.d.feats.charm1 ? 1 : 0));
  a('hunt', 'charmall', 'The Whole String', 'Own every charm', 'chm_bead', 200, 14, () => [ftSum(CHARMS, q => Save.d.charms.includes(q.id) ? 1 : 0), CHARMS.length]);

  a('heart', 'peace', 'Live and Let Live', 'Clear a stage and leave every foe standing', 'heart', 50, 1);
  a('heart', 'unseen', 'Just Passing Through', 'Clear a stage with eight or more foes and never touch one, not even with fire', 'ft_ghost', 100, 1);
  a('heart', 'clean', 'Clean Sweep', 'All three relics in one run, without a scratch', 'i:relic', 75, 1);
  a('heart', 'whisker', 'By a Whisker', 'Clear a stage on your very last heart', 'ft_whisk', 25, 1);
  a('heart', 'row10', 'Sure-Footed', 'Clear 10 stages in a row without losing all your hearts', 'ft_row', 75, 10, 'row');
  a('heart', 'ghost10', 'Faster Than Yesterday', 'Beat your own best time 10 times', 'dash', 75, 10, 'ghost');
  a('heart', 'top10', 'Flying Finish', 'Leap into 10 goal beacons, high up near the top', 'flag', 50, 10, 'top');
  a('heart', 'again50', 'Up Again', 'Get back on your feet 50 times', 'replay', 50, 50, () => Save.d.stats.deaths);
  a('heart', 'hours2', 'Long-Distance Runner', 'Spend two hours on the run', 'clock', 75, 120, () => Math.floor(Save.d.stats.time / 60));
}
const FTI = {}; for (const f of FEATS) FTI[f.id] = f;
const ftP = f => { const q = f.v(), [v, n] = Array.isArray(q) ? q : [q, f.n]; return [Math.min(Math.max(0, Math.floor(v || 0)), n), n]; };
const ftText = f => typeof f.text !== 'function' ? f.text : Save.d.unlocked[f.at] || Save.d.feats[f.id] ? f.text() : 'Somewhere you have not been yet';      // lands ahead keep their secrets
const featNew = () => { let n = 0; for (const id of FT.fresh) if (Save.d.feats[id]) n++; return n; };

// ---------------------------------------------------------------- keeping count
const FT = { W: null, h0: 0, dk: 0, touch: 0, gx: null, run: [], next: {}, fresh: new Set(), q: [], on: 0, el: null };
function ftWin(L) {                                // L = ids just earned: remember, pay, tell (another tab may know more: look first)
  if (!L.length) return L; Save.sync(); L = L.filter(id => FTI[id] && !Save.d.feats[id]); if (!L.length) return L; let c = 0; for (const id of L) { Save.d.feats[id] = 1; c += FTI[id].c; FT.run.push(id); FT.fresh.add(id); } Save.d.coins += c; Save.d.earned += c; Save.write(); ftSay(L, c); return L;
}
const ftTry = (...L) => ftWin(L.filter(id => { if (Save.d.feats[id]) return 0; const [v, n] = ftP(FTI[id]); return v >= n; }));
function ftAdd(k, n = 1) { const R = Save.d.rec, r = 'f_' + k, v = R[r] = (R[r] || 0) + n; if (v >= (FT.next[k] || 0)) { const L = FEATS.filter(f => f.k === k && !Save.d.feats[f.id]); ftTry(...L.map(f => f.id)); FT.next[k] = Math.min(1e15, ...L.map(f => f.n).filter(q => q > v)); } }
const ftRail = x => { if (FT.gx !== null) { const d = Math.round(Math.abs(x - FT.gx) / T); FT.gx = null; if (d > 0) ftAdd('grind', d); } };
const ftTouch = () => { FT.touch = 1; }, FTPOW = ['plasma', 'frost', 'cloak', 'over', 'volt', 'terra', 'tide', 'echo'], FTKILL = { shell: 'shell', shatter: 'ice', quake: 'quake', bubble: 'bub' };
// (bosses borrow some of the hero's events: those carry boss, wind or spore and do not count)
const FTE = {
  hook(e) { if (!e.boss) ftAdd('swing'); }, portal(e) { if (FT.gx !== null) ftRail(e.fx); ftAdd('portal'); }, pop(e) { if (!e.b && !e.spore) ftAdd('pop'); }, wallJump(e) { if (!e.wind) ftAdd('wall'); }, spring(e) { if (!e.boss) ftAdd('spring'); }, boost() { ftAdd('boost'); }, echo() { ftAdd('echo'); }, secret() { ftAdd('fake'); }, warped() { FT.gx = null; ftAdd('room'); },
  launch(e) { FT.gx = null; if (e.barrel) ftAdd('barrel'); }, stroke(e) { if (!e.sand) ftAdd('swim'); }, grav(e) { if (e.g < 0) ftAdd('flip'); }, zap(e, W) { if (e.n && !e.boss && W.P.pow === 'volt' && Math.abs(e.x - W.P.x - 5) < 14) ftAdd('zap', e.n); },
  grind(e) { ftRail(e.x); FT.gx = e.x; }, grindOff(e) { ftRail(e.x); }, land(e) { if (FT.gx !== null) ftRail(e.x); }, hurt(e) { FT.touch = 1; ftRail(e.x); }, bubble(e) { ftRail(e.x); }, die() { FT.gx = null; }, respawn() { FT.gx = null; },
  jump(e) { if (e.rail) ftRail(e.x); else if (e.sand) ftAdd('sand'); },
  kill(e) { FT.touch = 1; if (e.how === 'dash') FT.dk++; const k = FTKILL[e.how]; if (k) ftAdd(k); }, stomp: ftTouch, kick: ftTouch, clank: ftTouch, freeze(e) { if (!e.floe) FT.touch = 1; },
  power(e) { const i = FTPOW.indexOf(e.k); if (i < 0) return; const R = Save.d.rec, m = R.f_pow || 0, b = 2 ** i; if (!(Math.floor(m / b) % 2)) { R.f_pow = m + b; ftTry('embers8'); } },
  combo(e) { if (e.n === 10 && !Save.d.feats.combo10) ftWin(['combo10']); else if (e.n === 25 && !Save.d.feats.combo25) ftWin(['combo25']); }, fever(e) { if (e.on) ftTry('fever10', 'fever100'); },
  relic(e) { if (!e.again) ftTry('relic12', 'relic96', 'relic200', 'relicall', 'sweep1'); }, letter(e) { if (e.all) ftTry('word1', 'words1', 'wordsall'); },
  goal(e, W) { if (e.h >= .8 && W.arena !== 2) ftAdd('top'); },
  bossStart(e, W) { FT.h0 = W.hits; },
  bossDying(e, W) { if (W.hits !== FT.h0) return; const D = W.L.def, w = wOf(D.id), n = nOf(D.id), R = Save.d.rec, b = w >= 1 && w <= WORLDS && (n === 4 || n === 8) ? 2 ** ((w - 1) * 2 + (n === 8 ? 1 : 0)) : 0, m = R.f_nohit || 0; if (b && !(Math.floor(m / b) % 2)) R.f_nohit = m + b; ftWin(['nohit1']); ftTry('nohit8'); },
};
const ftRun = W => { FT.W = W; FT.h0 = FT.dk = FT.touch = 0; FT.gx = null; FT.run = []; FT.next = {}; };
const Feats = {
  event(e, W) { const h = FTE[e.t]; if (h) try { if (FT.W !== W) ftRun(W); h(e, W); } catch (x) {} },
  // everything that can be read off the save: a journey from before there were feats is paid for in full
  check() { try { return ftTry(...FEATS.map(f => f.id)); } catch (x) { return []; } },
  finish(r, W) {
    try {
      if (FT.W !== W) ftRun(W); const D = W.L.def, R = Save.d.rec, one = [], foes = D.boss ? 0 : ftSum(W.L.ents, e => EN[e.t].kind === 'foe' ? 1 : 0); FT.W = null;
      if (!D.boss) { if (foes >= 3 && !W.kills) one.push('peace'); if (foes >= 8 && !FT.touch) one.push('unseen'); if (W.kills >= 5 && FT.dk === W.kills) one.push('dash5'); }
      if (W.relics === 7 && !W.hits && !W.deaths) one.push('clean'); if (W.P.hp === 1 && W.maxHp > 1) one.push('whisker'); R.f_row = W.deaths ? Save.d.feats.row10 ? R.f_row || 0 : 0 : (R.f_row || 0) + 1; R.f_fv3 = Math.max(R.f_fv3 || 0, Math.min(3, r.fever || 0)); if (r.timed && r.best && r.old && r.old.t) R.f_ghost = (R.f_ghost || 0) + 1;
      const L = FEATS.filter(f => !Save.d.feats[f.id] && (one.includes(f.id) || ftP(f)[0] >= ftP(f)[1])).map(f => f.id); if (L.length) ftWin(L); else Save.write(); return FT.run.slice();
    } catch (x) { return []; }
  },
};

// ---------------------------------------------------------------- the little card under the hearts
const ftMed = (f, on) => { const [a, b] = f.th ? [mix(THEMES[f.th].acc, '#ffffff', .15), mix(THEMES[f.th].mid, THEMES[f.th].acc, .3)] : FTCOL[f.cat], [k, x] = f.ic.includes(':') ? f.ic.split(':') : ['', f.ic]; return `<span class="ftm ${on ? 'on' : ''} ${k === 'd' ? 'dp' : ''}" style="--a:${a};--b:${b}">${k === 'i' ? uiImg(x) : k ? `<b>${x}</b>${k === 'd' ? uiIcon('down') : ''}` : uiIcon(x)}</span>`; };
function ftSay(L, c) { if (L.length > 2) FT.q.push([FTI[L[0]], `${L.length} feats at once`, c]); else for (const id of L) FT.q.push([FTI[id], FTI[id].name, FTI[id].c]); if (!FT.on) ftShow(); }
function ftShow() {
  if (UIZ.base === 'feats') FT.q.length = 0;      // the list itself shows what is new
  const m = FT.q.shift(); if (!m) { FT.on = 0; return; } FT.on = 1; let e = FT.el; if (!e) { e = FT.el = document.createElement('div'); e.id = 'ftt'; e.setAttribute('role', 'status'); document.body.appendChild(e); }
  e.innerHTML = `${ftMed(m[0], 1)}<div><span>Feat</span><b>${uiEsc(m[1])}</b></div><i>${uiImg('coin')}+${m[2]}</i>`; e.classList.toggle('low', UIZ.base === 'charms' && Game.mode !== 'play'); e.classList.toggle('bar', UIZ.base === 'modes' && Game.mode !== 'play'); void e.offsetWidth; e.classList.add('on'); uiSfx('feat'); setTimeout(() => { e.classList.remove('on'); setTimeout(ftShow, 320); }, FT.q.length ? 2200 : 3200);
}

// ---------------------------------------------------------------- the list
uiS.feats = {
  music: 'map', tab: 'road',
  html() {
    const won = FEATS.filter(f => Save.d.feats[f.id]).length; return `<div class="scr fts"><div class="top">${uiBtn('back', 'back', '', 'round ghost', 'aria-label="Back"')}<div class="h h1">Feats</div><div class="seg">${Object.keys(FTC).map(k => { const L = FEATS.filter(f => f.cat === k); return `<button class="f ${k === this.tab ? 'on def' : ''}" data-tab="${k}" data-a="ftab:${k}">${FTC[k][0]}<small>${L.filter(f => Save.d.feats[f.id]).length}/${L.length}</small></button>`; }).join('')}</div><div class="sp"></div><span class="pill">${uiIcon('ft_cup')}<span>${won}/${FEATS.length}</span></span></div><div class="ftl scroll" id="ftL"></div></div>`;
  },
  enter(d, root) {
    if (!d.again) { this.from = d.from || ''; if (FT.el) FT.el.classList.remove('on'); Feats.check(); const n = [...FT.fresh].filter(id => Save.d.feats[id]); this.news = new Set(n); FT.fresh.clear(); if (n.length && !n.some(id => FTI[id].cat === this.tab)) this.tab = FTI[n[n.length - 1]].cat; UIZ.scr.innerHTML = this.html(); }
    this.fill(); const e = document.querySelector('.ft .best'); if (e && !d.again) e.closest('.ft').scrollIntoView({ block: 'center' });
  },
  back() { const m = typeof uiM !== 'undefined' && uiM.fox && STAGE_IDS[uiM.sel]; if (this.from && uiS[this.from]) UI.go(this.from); else UI.go(uiFresh() ? 'title' : 'map', m ? { to: m } : {}); },
  fill() {
    const e = document.getElementById('ftL'); if (!e) return; for (const b of document.querySelectorAll('.fts [data-tab]')) b.classList.toggle('on', b.dataset.tab === this.tab);
    e.innerHTML = FEATS.filter(f => f.cat === this.tab).map(f => { const on = Save.d.feats[f.id], [v, n] = ftP(f), t = `${uiEsc(ftText(f))}`; return `<div class="ft f ${on ? 'won' : ''}" tabindex="-1" aria-label="${uiEsc(f.name)}. ${t}. ${on ? 'Done' : v + ' of ' + n}">${ftMed(f, on)}<div class="tx"><b class="h">${uiEsc(f.name)}</b>${this.news && this.news.has(f.id) ? '<span class="best">New</span>' : ''}<span class="d">${t}</span>${!on && n > 1 ? `<div class="pb"><i style="width:${(v / n * 100).toFixed(1)}%"></i></div>` : ''}</div><div class="rt">${on ? uiIcon('check') : n > 1 ? `<b>${v}/${n}</b>` : ''}<span>${uiImg('coin')}${f.c}</span></div></div>`; }).join(''); e.scrollTop = 0;
  },
  act(n, a) { if (n === 'ftab') { this.tab = a[0]; uiSfx('tab', { n: Object.keys(FTC).indexOf(a[0]) }); this.fill(); } },
  frame(g, dt, T) { const th = landOf(Save.d.last || '1-1') || 'vale'; try { Sky.menu(g, th, T, T * 20); } catch (e) {} uiCss(g); uiShade(g, .5, 't'); g.globalAlpha = .5; g.fillStyle = '#12061f'; g.fillRect(0, 0, V.cw, V.ch); g.globalAlpha = 1; uiEmbers(g, T, 22); },
};
