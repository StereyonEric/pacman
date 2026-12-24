# World 16 · The First Flame (`sun`): foes, captain, guardian
**The rule of this land:** what burns bright hurts; whatever has just spent its fire is grey, harmless to touch and yours for the taking. All in `src/sim/land16.js`.

## Foes (for level authors): `K:['ashknight',{see:5}]`, defaults in brackets
| type, hitbox | what it does | options | beaten by |
|---|---|---|---|
| `emberling` 10×10, floats | A lost ember. Asleep until you come within `rg` tiles, then it follows you (over your shoulder, through rock, doors, pipes, portals). It leaves you for the first cold brazier within `seek` tiles in plain sight and moves in: **one ember lights one brazier**. Dash or pound *through* it: swells .5 s, then flares for .3 s (radius `fl` px): hurts you if you stayed, kills foes, lights braziers, breaks brick and cracked wall; it sulks 2 s and comes back | `rg`(5) `seek`(4) `fl`(28 px) `sp`(175) `keep:1` = does not move in, lights as many braziers as you like | never needs beating, never hurts by itself. Frozen (frost) it is a stepping stone |
| `sunspore` 14×14, floats | On a clock: seed .8 s (harmless) → calm → swells .9 s → bursts into `n` sparks | `per`(3.2, ≥2.4) `ph`(0 s) `n`(4) `rg`(4 tiles, reach of a spark) `v`(100 px/s) `a`(0°, first spark; 45 = ×) `alt:1` (+ and × in turn) `ax`(0) `ay`(.3) drift in tiles, `sp`(1.1) · `back`(none) = seconds until a popped one grows again | stomp or pound: a **3.5-tile bounce, 6 tiles with Jump held** and a new dash; dash; any power |
| `ashknight` 16×22, walks | Patrols, turns at ledges and walls. Sees you → lifts the sword .6 s (direction locked) → slash .2 s, `rch` px in front of its middle and 34 px high → sword stuck: open for `open` s, harmless | `see`(4.5 tiles) `tell`(.6, ≥.45) `open`(1.3) `rch`(44) `sp`(24) `d`(-1) `post:1` = sentinel, stands still · `wait`(.5) | bait the blow, then stomp or dash. Anytime: pound, dash into its back, any power. Sword up: a stomp only clanks (you bounce off unhurt), a dash from the front is parried |
| `flarebat` 16×12, put it right under a ceiling | Sees you below (`rg` tiles to each side, up to 9 down, clear sight) → draws its whole curve in the air for `tell` s → dives along it, lowest where you were heading, up again on the far side → flutters home burnt out (harmless). A wall in the way: dazed on the floor for `lie` s | `rg`(6.5) `tell`(.65, ≥.45) `dur`(1.05 s of flight, ≥.8) `wait`(.9) `lie`(1.5) | stomp or dash any time, best on its way home; any power, a kicked shell |

* **emberling**: good: a brazier up in a niche nobody can reach, the ember a room earlier, and a way there you must walk with it (it does not block or slow you). Good: one ember beside a cracked wall and a row of grubs: a firework you set off by dashing. Bad: one ember with two braziers in reach of its nose (it takes the first), or an ember *behind* the last checkpoint before its brazier: after a fall it waits at home again. The route finder does not count on embers: keep such braziers optional (relic rooms), or lightable by dash.
* **sunspore**: good: a stair of spores with `ph` .6 s apart, popped upwards in one combo. Good: with `back:3` as stepping stones over a pit (always give `back` over a pit). Bad: two spores closer than 5 tiles with the same `ph`: the rings overlap; or one right above a landing you cannot see.
* **ashknight**: good: on a flat 8-tile stretch with nothing else near: the duel is the fun. Good: `post:1` guarding a door from the side you do not come from (dash it in the back). Bad: on a ledge shorter than 5 tiles, or right behind a jump: you land in the slash.
* **flarebat**: good: over a long flat run: keep running and it dives behind you. Good: beside a wall or pillar, so that it knocks itself out. Bad: over a pit you must jump, or less than 5 tiles above the floor.
All four freeze in mid-air as ice blocks, keep their clock while frozen, sleep off screen, work with fever and combos (`flare` is a combo kind of its own). `sunspore`, `ashknight`, `flarebat`: at most 2 kinds at once on one screen.

## Captain `capRegent` (16-4) and guardian `bossCinderless` (16-8), for the level authors
Last segment of the stage: `ARENAS.capRegent` (30×15), `ARENAS.bossCinderless` (32×15, solid ceiling four rows thick, so that it stays on a phone screen, no ledges, no pits); flat ground at both gates; stage needs `boss:'…'`. Put a checkpoint and a berry a few steps before the gate, and a flat run-in of 6 tiles. Both fights bring everything they need (bowls, hooks, rail, odd gravity), so the stages before them should have taught: dash lights braziers (16-4), hooks, rails, upside-down gravity (16-8). No `phase`, `grav` or `rise` on these stages. The health bar melts by a notch for every light that burns and freezes again when it goes out: that is the progress display.

# For the artist: foes
Everything below comes from `src/sim/land16.js`. `e.tm` = seconds in this state unless noted. Grey and smoking = harmless (all foes after their attack).
| foe | `e.st`: duration → what must be readable |
|---|---|
| emberling | 0 asleep at home, tiny coal, blinks when you come near · 1 following, a merry spark (`e.vx e.vy`, `e.dir`) · 2 startled .5 s: swells white, trembling, **ring at radius `e.fl` shown** · 3 flare .3 s: fire ball of radius `e.fl` · 4 spent 2 s: grey, sulking · 5 darting into a brazier: long happy tail |
| sunspore | 0 calm, ripe, bobbing, says "bounce on me" · 1 swelling .9 s (`e.tm`/.9): grows from 14 to ~22 px, hot, shakes in the last .3 s, `e.n` little beaks point where the sparks will fly: angles `e.a + k/e.n*TAU` · 3 seed .8 s: tiny, harmless · 4 popped (`e.back` s): only a glint. Sparks: `sunspark` 8×8, straight, `e.life` s (also used by the guardian) |
| ashknight | 0 patrol (`e.post` = stands), sword on the shoulder · 1 lift `e.tell` s: sword goes up **over his head**, faint arc shows the reach: from his middle `e.rch` px in `e.dir`, from 12 px above his head to the floor · 2 slash .2 s: the arc filled with bright ash (hurts for .16 s) · 3 sword stuck, slumped, `e.open` s · 4 tugging it out .35 s |
| flarebat | 0 hanging head down, wings folded round a glow · 1 `e.tell` s: the whole curve is drawn in light: `sunCurve(e,u)` for u 0…`e.u1` (`e.u1`<1 = it will hit a wall there: put a small star at the end) · 2 dive, `e.u` = where it is, burning · 3 burnt out, grey, fluttering home · 4 dazed on the floor 1.5 s, stars |

# For the artist: the Ash Regent (30×46, hp 5, `e.ph` 1|2, `e.dir`)
A very old, very tall steward in a cloak of ash, crown a little too large, a **candle snuffer on a long pole**. Never hurried. Cloak hem glows a little more for every burning bowl (`regLit(W)` 0-3). Phase 2: cloak half burnt away, the pole bends.
| st | s | read |
|---|---|---|
| 20 | 2.2 | intro: rises from the throne, bows |
| 0 | .65/.45 | stands, straightens something |
| 8 / 1 | ≤2.4 / ≤3.2 | gliding: 8 to guard a cold bowl, 1 with the pole levelled towards a burning one (`e.b` = id of the bowl) |
| 2 | .85/.7 | **the snuffer hangs over the bowl** at (`b.x+8`, `b.y-20`), circle 13 px round the bowl = danger. A stomp on his crown makes him miss (→ 0) |
| 3 | .5 | snuffer down on (`e.bx`,`e.by`), hurts .15 s, smoke |
| 4 | .8/.7 | pole lifted high to one side |
| 5 | .8/1.7 | struck the floor (phase 2: a second time after .95 s) |
| 6 | 2.4 | one hand raised; after .5 s the cinder marks appear |
| 7 | 2.3 | both arms wide: draws the curtain |
| 10 | 3.6 | **OPEN**: on his knees, warm light on his face, crown slipping |
| 11 | ≤2.4 | struck: blown back to the throne as a swirl of ash, untouchable |
| 23 | 2.2 | `e.dying`: takes the crown off, sits down, falls asleep as warm ash |

Private: `regthrone` deco (empty throne, centre `e.x+8`, floor `e.y+16`) · `regbowl` 16×18: `e.up`<0 a glowing crack in the floor (1.7-2.6 s), 0…1 rises, `st` 0 cold, 1 burning (flame size = `e.tm/e.max`), 2 sinks .5 s · `regash` 16×15 rolling cloud, 125 px/s, `e.dir`; it chokes bowls · `regcinder` 14×14: until `e.tm>e.warn` only a mark on floor and ceiling at `e.x+7`, then falls · `regcurtain` `e.w`(144)×`e.h`: st 0 threads and hem line 1.3 s (`e.tm/e.warn`), 1 ash curtain down .45 s (hurts), 2 settles .4 s

# For the artist: Cinderless (36×26, last act 12×14; hp 7, `e.ph` 1-4, `e.dir`)
Cinder's own shadow: a fox of black fire, edges burning **cold violet-white**, no eyes, only the place where the tail flame should be is empty. In idle it is Cinder's mirror image (same gait, same pose, half a beat late): draw it thin, like smoke, harmless. **Black and blazing only in st 2, 4, 11, 16: that is when it hurts.** `e.up` = 1: it stands on the ceiling (flip it).
| st | s | read |
|---|---|---|
| 40 | 2.6 | rises out of Cinder's shadow, turns its head like you do |
| 0 | .85 / .6 in the second round of an act | mirror image, harmless |
| 1 | .7 (.5 back) | crouch; **line along the floor** from it to the wall in `e.dir` |
| 2 | ≤1.5 | runs, 300 px/s, body 26 px high |
| 3 | .65 | crouch, looks up; its shadow mark on your place (`P.x`) |
| 4 | .8 | leap to `e.tx`; mark stays there; two `cinflame` run out; second round: 5, 3, 4 once more |
| 5 | .5 | lands / skids / breath is out |
| 6 | 1.1 | rears up on its hind legs, breathing in; the floor glimmers (`cintide`) |
| 9 | .85 / .55 | (act II) hovers over a rail end, `e.side` 1 right, -1 left |
| 10 | .8 | rears over the rail end, sinks onto it from .45 s; the rail glows violet in front of it |
| 11 | ~2.5 | rides the rail, burning, drops fall behind it and burn on the floor; second round: 10 again at the other end, then back |
| 13 / 14 | .7 / 1.1 | swells (fan of five towards you) / breathes out; second round: four more sparks into the gaps after .55 s |
| 15 | .7 | (act III) **straight line** from its middle to (`e.tx`,`e.ty`); follows you for .5 s, then fixed |
| 16 | ≤1.2 | leaps along it, 310 px/s |
| 17 | .75 | swells: seven embers up (or down from the ceiling) |
| 18 | .6 | lands |
| 50 | 3.8 | **OPEN**: nailed to the ground by light: grey, transparent, the lamps' rays hold it by the paws |
| 51 | 1 | smoke, slips to its side of the hall (untouchable) |
| 41 | 2.5 | between acts: curls up in mid-air and dreams; the next machine grows at 1.1 s |
| 60 | 2.4 | darkness breaks off it (at 1 s `shatter`, size becomes 12×14) |
| 61 | – | **the last light**: a kit as small as you, sits with its back to you (1.5 s), then watches you; after 4 s it creeps closer. `e.wm` 0…1 = how warm it is: stand within 21 px and Cinder's flame leans over to it, its tail starts to glow |
| 62 | .6 | you dashed or struck: it is frightened, hops away. Nobody is hurt |
| 63 | .9 | its tail **catches fire**: two foxes, two flames |
| 23 | 2.2 | `e.dying`: warm and golden now, touches noses with you, then becomes the light in the hearth. Please no explosion: `EN.bossCinderless.soft` is 1 |

Private: `cinhearth` deco (cold hearth, centre `e.x+8`, floor `e.y+16`; burns from st 63 on) · `cinlamp` 16×16, `e.k` 0 lantern on a hook, 1 lantern on the rail, 2 bowl on the floor, 3 bowl hanging from the ceiling upside down; `e.up`<0 a glint (2.2 s), 0…1 grows; `st` 0 cold (must beg to be lit), 1 burning (`e.tm/e.max`) · hooks and rail are the ordinary `hook` and `rail` (field `cin:1`) · `cinveil` `e.w`×`e.h`: the upside-down half: st 0 announced 1.3 s (`e.tm/e.warn`), 1 active: light streaming **up**, whole area must differ at a glance (the normal gravity art reads `L.flow` and does not know this one) · `cinflame` 13×14, 128 px/s, `e.dir` · `cindrop` 9×11: st 0 hangs and swells .35 s, then falls; st 1 a 16×10 flame on the floor for .55 s · `cintide` whole floor × 8 px: st 0 glimmer 1.1 s (`e.tm/e.warn`), 1 black flames, hurting .28 s, gone after .55 s · `cinember` 9×9: arcs, falls upwards in the upside-down half · `sunspark` 8×8

New events (safe to ignore): `flare{r}` `burst{n}` `slash{d}` `fanfare` (three lights burn, the boss is open) `gravEnd`. Combo kind `flare`.
