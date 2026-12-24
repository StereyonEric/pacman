# Geode Heart (theme `geode`) — inhabitants. Code: `src/sim/deep2.js`

## `geodling` — the shy one (foe, 16×15, walker, 250 pts)
**Verb: curl.** Strolls about, soft as a slug. Come nearer than 3.5 tiles (and less than 2.6 tiles above or below) and he creeps into spikes: .42 s, still soft, then a ball that hurts to touch or stomp. Walk away and he uncurls after .6 s.
**Pound the ball** and the spikes fly off: a smooth marble that rolls *the way you were looking* and carries you, over spikes too, bowling small foes over (combo). 7 s, the last 1.2 s cracking; never gives up while it carries you over spikes. Then he sits dizzy for 1.1 s.
* `q:['geodling',{…}]` options: `sp:22` walk · `near:3.5` tiles · `d:-1` start direction · `roll:62` px/s (+20 with you on it) · `life:7` s.
* Beaten by: a jump begun 4+ tiles away or anything from above (he does not notice you in time), a dash within the .42 s, frost, volt, terra, tide, echo, shells. The curled ball shrugs off plasma, and a dash bounces off it unharmed. A dash turns a rolling marble round; a second pound shatters it.
* The marble turns at walls, rolls down slopes, falls off ledges and sinks in lava. Speed 82 with you on it = 5 tiles a second.
* How wide? The solver jumps and dashes over up to 20 open spike tiles without him, so there the marble is the comfortable way, not the only one. From 24 tiles, or 20 under a roof three tiles above the floor, it found no way without him; rides over 36 tiles work. If he is needed, give a second geodling: a lost marble only comes back after you die and restart at the lantern.
* Good: a spike floor with a geodling before it (a flat run-up of 5 tiles, a wall or hook where you get off) · a row of grubs behind him as skittles · on a low ceiling path where you cannot jump over: teach "step back, he opens".
* Bad: as the only way over a deadly pit (he falls in with you), on 2-tile ledges, or two of them so close that one is always curled when you land. If a stage *needs* the marble, let him come back: put a checkpoint or a second geodling nearby and also leave a hard way round.

## `bossGeodon2` — Geodon Prime (guardian of 2-8, hp 8, `ARENAS.bossGeodon2`, 32×15)
The vault's old giant put back together by someone in a hurry: vain about his new cut, always turning his good side to you, and too heavy to turn quickly. Give 2-8 `phase:'seal'`. Needs only run + jump. No pits, no lava. The arena brings its own seals, shelves (`1`) and pillars (`2`): add nothing.
* A seal swaps rose/sun (`W.phase` 0) and blue/moon (1): shelves or floor pillars, and which half of his armour is solid. His solid half always faces you and he whips round at once, unless **both his fists are away or both arms are up for the chord**: then swap a seal and strike the glass side before he has turned (1.76/1.68/1.6 s). A falling fist that lands on a seal swaps it too. · **Raise the pillars in front of the rolling gem**: he crashes and cracks (only at speed: too early and he just tunes them away again). · **Clap** (from phase 2): both halves leave him; the solid one hurts, the glass one passes through you; jump at the bare heart from whatever is solid.

### For the artist: `DRAW.bossGeodon2` (standing 44×46, gem 30×30, cracked 44×34, heart 26×26: use `e.w e.h`; `e.ph`, `e.dir`)
**Armour**: two half shells, rose and blue, left and right of a glowing core. `e.fr` = colour of the half on Cinder's side, the other one is behind. A half is **solid** when its colour is `W.phase`, else clear glass with the core shining through. `e.gd`>0 (states 6 9, may run on into 0 8): the front half (side `e.bs` ±1) is glass, he is turning: progress `e.gd`/`e.tt`; the core on that side must scream "hit me".
| st | length | must read as |
|---|---|---|
| 0 | ~1 s | hovers 5 px over the floor (higher over raised pillars), two loose fists beside him. `W.arena===0`: a sleeping heap of crystals |
| 1 | .75 | strikes a tuning note, rings of rose light: the vault turns rose |
| 2 | .98 .90 .82 (+.5 if the pillars are up: he tunes them away) | folds up (gem from .25 s on), spins on the spot `e.rot` |
| 3 | 2-3 crossings | rolling gem 166/182/198 px/s, `e.rot`, trail |
| 4 | 3.0 2.8 2.6 | OPEN: cracked open against the pillar, halves apart, core bare, stars |
| 5 | .8 | shards fly back into place (also his entrance, 1.5 s); harmless |
| 6 | 3.2 3.0 3.7 | his fists leave him one after the other (`e.n` = how many are away); with both gone he looks helpless and turns slowly |
| 8 · 9 | .55 · 2.75 3.7 4.65 | both arms up, chest hums · the chord rings |
| 10 | .65 | halves shudder and loosen, he rises to the middle |
| 11 | ~2.6 | only the bare heart, 66-92 px above the floor; veiled in shards for .8 s, then OPEN: naked and frightened |
| 21 | 1.3 | new phase, roar at .4 s; a new cut (more facets) |
`e.dying` 2.2 s: he drifts to the middle and settles, both halves at last solid together.
Private things: `gemFist` 26×26 (`st` 0 hangs over you .8 s · 1 locked, shakes .4 s: shadow on what is below · 2 falls, hurts · 3 stuck .5 s · 4 flies home; `e.k` 0/1 left/right) · `gemChord` x,y = left end, 20 px above the floor line, `w` = whole floor; stripes of 48 px, stripe number `floor((x-e.x)/48)&1` = `e.c` (0 rose 1 blue) glow for `e.warn` (.85, 1.8, …), then `st` 1 spikes up .42 s, 2 sinking · `gemHalf` 24×34 (`e.sd` side -1/1, `e.c` colour, `e.sol` 1 = solid and hurts / 0 = glass; `st` 0 flying out .8 s · 1 lines up, hums .55 s · 2 sweeps in) · from Geodon: `geoBit` 8×8. Events: `bossBare{d}`, `phase{boss:1}` when he tunes.
### `DRAW.geodling`: st 0 strolls · 1 spikes creep out · 2 spiky ball · 3 uncurls · 4 polished, wobbles .35 s · 5 smooth rolling marble (`e.tm` > life-1.2: cracks; roll angle from `e.x`/8) · 6 dizzy, spirals. Ball and marble must be impossible to confuse: spikes + warm red tips against a glossy cyan sphere with a flat highlight on top.
