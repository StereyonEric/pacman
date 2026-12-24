# World 4 Depths · Magma Heart — `src/sim/deep4.js`

## Foe `magmite` (for level authors)
A stomping ember with a cap of cold stone. Every stomp leaves a burning footprint (1 s hot, .45 s fading). Its sides burn. **Put it out and it is a stone block you can stand on.**
Place its char on the ground. `Q: ['magmite', {sp: 40}]`. Body 16×15, print 14×5.

| option | default | |
|---|---|---|
| `sp` | 30 | average px/s (it lurches, step by step) |
| `step` | .46 | seconds per stomp = distance between prints |
| `life` | 1.5 | seconds a print stays, the last .45 harmless |
| `cool` | 8 | seconds it stays a block; the last 1.0 s its cracks glow, then it flares up (standing on it: tossed up, unhurt) |
| `edge` | 1 | 1 turns at ledges, 0 walks off |
| `d` | | -1 / 1 first direction |

**How it is beaten:** a **stomp** on the cap, a frost shot, a tide bubble or water puts it out → block (one-way top like a petrified shade: walk through it, land on it). Dash or pound the block: shattered. Pound, roll, volt, echo, overdrive, a kicked shell kill it hot. Plasma does nothing (fire on fire). Running or dashing into its side burns. Its prints die with it, so a stomp never lands you in the fire. It works on slopes and upside down; lava swallows it.
**Good:** (1) as a stepping stone: its block stands safely on a burnt, narrow or conveyor floor under coins, hooks or a high ledge. Never make it the only way: it may be dead, or stomped in the wrong place. (2) two in a corridor walking towards each other: cross while the prints fade, or stomp-stomp for a combo. **Bad:** on a ledge of under 5 tiles that you must land on: the prints fill it.

## Guardian `bossSlag2` · "Slagmaw Unbound" (hp 7, 32×15 room, last segment of 4-8: `ARENAS.bossSlag2`)
A starving newborn of fire that has burst its pot: greedy, panicky whenever the pool leaves him, he bites at everything, iron included. The pool breathes: low tide, normal, from phase 2 also over the ledges.
**How he is beaten:** at low tide he rears up gasping (the gasp pulls you to the brink). Climb into a mortar, wait till it points at his throat, fire yourself in. From phase 2 his bite can be baited: step back towards the wall, his teeth stick in the ledge, stomp his nape. Magma costs a heart but throws you clear.

Level author: a sign just before the gate helps, e.g. "When the tide leaves him he gasps. Somebody should fire something down that throat." Use a barrel or two on the way in.

### For the artist: `DRAW.bossSlag2` (hitbox 60×60, while biting 64×38; `e.dir` ±1 = side he looks at)
| st | lasts | must read as |
|---|---|---|
| 0 | 1.1-.8 s | swims in place: eyes and brow over the magma, soft, dripping |
| 1 | .86-.78 s | **tell**: sinks, the pool swells into a dome |
| 2 | 1.15 / .5 s | belly flop, two `slag2Wave`s start at the brinks |
| 3 | .7 s | **tell**: gulps, cheeks full |
| 4 | 1.7-2.2 s | spits 3-5 `slagBall`s in high arcs at your ledge |
| 5 | ~1 s | **tell**: tide falls, he is stretched taller and taller, frightened |
| 6 | 4.6-3.8 s | **open**: reared up, throat wide and white-hot, sucking air (streaks from `P` side to the mouth) |
| 7 | 1.1 s | hit: chokes, swallows, sinks |
| 8 | .9-.84 s | **tell**: leans over, jaws wide, stares at the spot `e.bx` (= inner end of the ledge bite) |
| 9 | .2 s | lunge |
| 10 | 2.0-1.85 s | **open**: teeth stuck in the iron, nape glowing, struggling (harmless to touch) |
| 11 | .8 s | tears loose, slides back into the pool |
| 12 | ~2.6 s | **tell**: flood coming: bubbles along both ledges, he grins |
| 13 | 2.9-2.5 s | flood: only his crown shows, spits |
`e.dying` 2.2 s: sinks, goes dark, crusts over. Before the fight only a glow in the low pool. Magma height is `W.rise.y` (drawn by the engine as rising magma, right across the ledges' bodies too; `W.rise.x0, x1, gy` = pool edges and ledge line, for a renderer that clips it to the pool below `gy`), `e.my` relative to the ledge line: 30 low · 13 normal · -26 flood; `e.ty` the target. The mortars are ordinary `barrel`s.
**Private things:** `slag2Wave` 24×20: st 0 swelling at the brink .22 s · 1 rolling crest to the wall · 2 sinking away .3 s · reused with their art: `slagBall`, `slagHot` (bossart_a.js).
**`DRAW.magmite`** (16×15): st 0 burning body under a grey stone cap, stomping (`e.q/(e.step||.46)`: foot lifted 0-.55, planted .55-1) · 1 grey block, eyes shut · 2 block with glowing cracks, last 1 s, **tell**. `e.up` = on the ceiling. **`DRAW.magFoot`** (14×5): st 0 hot (red/orange), st 1 fading .45 s, dark and harmless.
