# Prism Palace (theme `mirror`, world 15): creatures, captain, guardian  ·  code: `src/sim/land15.js`
Give them a letter in the segment keys, e.g. `{g:['shardling'], m:['mimic',{edge:1}], p:['prism',{per:2,ph:1.2}], n:['knightlet',{d:-1}]}`. All of them obey frost, fire, volt, terra, tide, echo, kicked shells and slopes; shardling, mimic and knightlet also walk on upside-down ceilings.
## For level authors
| type | hitbox | options (default) | what it does · how it is beaten |
|---|---|---|---|
| `shardling` | 14×14 walker | `sp` 32 · `d` ±1 start direction · `edge` 1 turns at ledges (0 walks off) · `hot` 1 s the splinters stay sharp · `v` 150 their speed (+100 when dashed) | **Bursts.** Stomp: one splinter hops out to each side (harmless for .42 s in the air), then skates ~7 tiles along the ground and cuts. Dash: both fly on **ahead of you**, faster than you run. Pound, plasma and the other powers: no splinters. Splinters cut every small foe and set off other shardlings, so a row of them is a chain for the combo. Hop or dash through a splinter |
| `mimic` | 14×16 | `rng` 11 tiles until it wakes (stays awake to `rng`+12) · `edge` 0 (1 = never steps off a ledge) · `jump` 0 (1 = also hops when you jump) · `k` 1 how far it steps per step of yours · `max` 200 px/s · `tell` .5 s | **Walks your steps the other way round**, stands when you stand. Two blows (stomp, dash, plasma) shatter it; one trap does: spikes, lava, pits, lasers, saws, pendulums, crushers, a prism's beam, a splinter counts as a blow. Luring it pays 300 and two coins. The first dash bounces you both apart |
| `prism` | 16×22, stands on its cell | `per` 2.4 s rest · `tell` .85 (≥.6) · `dur` 1.5 s beam · `ph` seconds · `d` ±1 fixed side (else it picks your side when it starts to charge) · `len` 6 tiles · `a` 0 first angle in degrees above the floor · `sw` 75 how far it turns (+ up, − down) · `up:1` hangs from the ceiling (cell right under it; angles mirrored) · `mute:1` no beam of its own · `fan` 35 angle of the two side rays of a split laser | **Splits light.** Its own beam starts flat along the floor and lifts: wait outside 6 tiles or behind it, run under when it is up. A `laser` whose line meets it leaves as three (straight on, and ±`fan`; 90 = sideways). Plasma leaves as three shots. Stomp, dash, pound, shells and powers beat it, plasma does not. Runs on the world clock like a laser |
| `knightlet` | 14×16 walker, never leaves its ledge | `sp` 24 · `rng` 8 tiles sight · `d` ±1 · `tell` .5 (≥.4) · `turn` .65 s to turn round · `rest` .9 s winded after a thrust | **Guards.** The shield side shoves you back without hurting and stops shots and splinters. Within 3.7 tiles: lance back, then a thrust of 4.4 tiles, then winded. Stomp or pound; run into its **back** (hop over it, it turns slowly); dash into the shield shatters it and stuns the knight, which then runs from you and falls over at a touch |
Good uses — shardling: ① a row of 4-6 under a coin line, one stomp clears the hall; ② one on each side of a low door, dash to send the glass ahead. mimic: ① spikes or a pit on *its* side and a clear runway on yours, 4-8 tiles between you when it wakes; ② in twin halls on the ceiling above you, walking into a ceiling trap while you walk safely. prism: ① two with `ph` half a cycle apart, a rhythm of "run under, stop, run under"; ② `mute:1` with a timed laser, `fan:90`, plasma for a row of braziers or seals. knightlet: ① on a bridge with room to hop over; ② behind it a wall, so the thrust is the opening.
Bad uses — shardlings on a ledge less than 3 tiles wide (nowhere to go after the stomp); a mimic with a pit behind *you*, or with no trap in reach and `rng` larger than the screen; a prism whose 6 tiles cover the only landing spot; a knightlet in a corridor 1-2 tiles high (you cannot get over it).
Solver notes: only the prism counts as a moving thing (time matters). A mimic answers every step you take, so keep relic side trips away from it.
Arenas: `ARENAS.capReflect` 30×15, `ARENAS.bossVitrea` 32×15 with a stone vault 8 tiles above the floor (needed in phase 3): put them last, `boss:'capReflect'`, floor flush with the segment before. They bring their own mirrors.
Teach before 15-8: a room where a portal is the only way to a knightlet's back.

## For the artist: numbers to read (all entities: `e.dir` ±1 facing, `e.fz>0` frozen in ice: then draw no beam, no tell; `e.up` 1 = hangs head down)
| type | states and fields |
|---|---|
| `shardling` | always walking. Needs a clear "I am brittle": cracks, light inside |
| `splinter` 10×7 | `st` 0 tumbling glitter, harmless, ≥.4 s · 1 upright skating blade with sparks, HURTS, `hot` s · 2 dull, sinks away .3 s · `k` 0/1 which half |
| `mimic` | `st` 0 asleep: a blank standing mirror · 1 waking .5 s: Cinder's outline lights up in it · 2 mirroring, `e.vx` for the legs · 3 dazed .7 s, harmless · `cr` 1 = cracked: next blow breaks it |
| `prism` | light source at `(e.x+8, mirsPy(e))`. `st` 0 rest · 1 charging .85 s: thin line from the source at angle `ang` (radians, 0 right, clockwise), length `bl` · 2 beam on 1.5 s, same fields, about 4 px thick, HURTS · `lit` 1 a laser is about to pass, 2 passes: two extra rays at angles `la`∓`fan`° with lengths `l1`,`l2`, the laser itself goes on · `fl`>0 flash while it splits plasma · `up` hangs · `mute` never charges |
| `knightlet` | `st` 0 on guard, shield towards `dir` · 1 lance drawn back .5 s, visor flashes · 2 thrust .3 s, HURTS · 3 winded .9 s, shield on the ground, open · 4 shield just shattered, stunned .9 s · 5 runs away without it · `sh` 1/0 has a shield · `tn` 0→.65 how far it has turned round (nice to show) |

**The Reflection** (`capReflect` 14×15, 5 hp, 2+3; a vain copycat that cannot bear to be led). A glass Cinder in cold colours, same poses as the hero: `vx vy gr dir`, `da` dashing, `pd` pounding, `cw` crouching.
| st | lasts | must be readable |
|---|---|---|
| 7 | from the gate until 2 s after it closes | walks in from the far side in step with you; smug, harmless (see-through) |
| 0 | about 6.5 s | solid glass, HURTS on touch, mirrors you half a second late |
| 1 | .75 / .7 / .55 s | has stepped out of the mirror: tail flares, crouches towards `dir` (final for the last .3 s) |
| 2 | ~1.4 s | its dash along the floor, HURTS. In phase 2 it comes back (st 1 again, `rep` 2) |
| 8, 9 | ~.7 s, .55 s | pounce at Cinder on a ledge (HURTS); catches its breath |
| 3, 4 | .4 s, .55 s | melts into glitter; forms again opposite you, transparent, harmless until st 0 |
| 5 | 2.8 s | CRACKED: cracks glow, dizzy, OPEN |
| 6 | 1.7 s | phase change: hangs in the middle, shards circling |
`refshaft` (`w` 36, full height): `tm`<`warn` = pale marked column (1.5 s; 1.2 s when `own` 0), then `dur` .8 s of burning light, HURTS both of you. `own` 1 = on its half: gold, "lead it here"; `gx` = the same place on your half (paint a faint paw print there); `own` 0 = on your half: red-white danger. `refbolt` 9×7: glass copy of the shot you fired.

**Queen Vitrea** (`bossVitrea` 26×40, on her knees 26×28, sweeping 26×32; 9 hp, 3 a phase; performs for her own reflection and is outraged when somebody else uses her private doors). `m` 0-2 her mirror, `up` 1 = on the ceiling, `dir`, `ph`, `shut` 1 = doors shut, `k` what she casts.
| st | lasts | must be readable |
|---|---|---|
| 30 | 2.2 s | admires herself in the middle mirror, her back to you; turns round at 1.1 s |
| 0 | .5 s | not in the room: draw nothing but a shimmer in the glass |
| 1 | .95 / .8 / .85 s | HER FACE FILLS MIRROR `m` (phase 3: floor and ceiling one). `dir` = the side she will burst out of, final for the last .35 s. `fe` 1 = phase 2 feint, .5 s, then the face jumps to another mirror |
| 2 | ~.7 s | sweeps bowed over the floor, train flying, HURTS; phase 3 has `vittwin` (same box, `up`, `dir`, `st`) doing it on the other side |
| 3 | .55 s | curtsey at the wall, then back; still HURTS |
| 4 | .45 s | steps out in front of mirror `m`, harmless |
| 5 | F .7 s (×2 from phase 2) · L 3 s · D 2.7 s | casts; her fan stops everything from the front. F: fan raised, then three `vitshard` 9×9 at you. L: sceptre lights the floor. D: arms wide, the other half of the hall reddens |
| 6 | 1 / .8 / .6 s | waits for applause, nose in the air |
| 7 | .35 s | steps back into the glass, harmless |
| 9, 10 | .45 s, 2.4 s | shoved out on her nose, then on her knees, crown askew: OPEN |
| 12 | .5 s | hit: bursts into glitter |
| 31 | 2 s | phase change, high in the middle. Phase 3: at 1 s the upper half turns over (`W.flow` set, else null): draw a looking-glass line across the hall 4 rows above the floor (`A.y1-7*T`) and the upper half as its reflection |
| 13 | 2.2 s | beaten; the hall is upright again |
`vitglass` 16×34 standing mirror (`k` 0-2, `up`): `sh` 1 = shut: frosted, you can walk past it · 0 = open: deep and moving, show where it leads: `to` = number of that mirror (phase 1-2 the next to the right, last → first; phase 3 its own reflection, `up` the other way) · `gl` 1 = going in NOW throws her out: this must shout (gold rim, her colours in the glass) · `tm`>0 just used. `vitray` (`w`×14, floor field between two mirrors): thin line for `warn` 1.05 s, burns .32 s. `vitflood` (`w`×58, `up`): the whole half glows up for 1.6 s, burns .9 s.
