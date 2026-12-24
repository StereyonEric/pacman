# The Underroot (theme `root`) — inhabitants. Code: `src/sim/deep1.js`

## `mole` — the peeker (foe, 14×15, 200 pts)
**Verb: peek.** He owns several burrows, always prefers the one *behind your back*, and lobs a clod at you. Look at him from the ground and he ducks. He never looks up: jump and you land on his head.
Cycle: rest under ground 1 s → mound trembles .55 s → pops up .14 → looks around .45 → raises a clod .5 → throws (lands where you stood, .87 s flight) → smug .55 (easy to hit) → ducks → mound wiggles .5.
* Place it one cell above the floor: `m:['mole',{dx:[-4,0,4]}]` (these are the defaults). Burrows look for their own floor (slopes and steps are fine); a burrow in a wall, over a gap, over spikes or water is dropped.
* Options: `dx:[…]` burrows in tiles from his cell (0 must be listed) · `per:1` rest · `ph:0` extra first wait · `look:.45` · `range:9` tiles he throws at · `shy:8` tiles at which your look makes him duck · `pw:270` clod height (200 flat … 330 high) · `sp:130` clod speed limit · `throw:0` never throws · `seq:1` pops up left to right in a fixed rhythm instead of behind you.
* Beaten by: stomp, dash, any power, a shell, a bonked block under him; a **pound on or beside the trembling/ducked mound** gets him too. Standing on a mound blocks it for 1.3 s, then he moves on. `clod` is popped by a dash. While he rises he cannot hurt you; the mound itself never does.
* Good: a stretch with 3 burrows between two coin arcs, so jumping for coins *is* the attack · two moles with `seq:1` and `ph` half a beat apart as a combo drum · one with `dx:[0]` guarding a lever or key: turn your back and he comes out.
* Bad: burrows on narrow ledges over pits (a clod in the back while you line up a jump), or more than 3 throwing moles on one screen. Keep the first one alone on flat ground.
* Know: a kicked shell only gets him while he is up (it rolls over a trembling or ducked mound). If the floor under every burrow is broken away he stays below for good, harmless and out of reach: never make a room depend on beating him over breakable floor.

## `bossBramble2` — Bramblehorn, Rootbound (guardian of 1-8, hp 8, `ARENAS.bossBramble2`, 32×15)
A sulky old boar who only wants his den back, and never watches where he runs while he is watching you. Last segment of 1-8: `ARENAS.bossBramble2`. Needs only run + jump; the stage should have taught root loops (hooks). No pits, no lava: the ripped holes are 2 deep and close by themselves. The arena has its own floor and four `e` hooks: add nothing.
* **Hole**: he rips a 3-tile slab out of the floor and later hops that hole in his charge. Be in the air when he reaches it (jump, or hang from a loop) and he falls in: OPEN. · **Kick**: swing into his face from a loop while his horns are busy: one kick in phase 1, two from phase 2, then OPEN for two hits. That loop springs up out of reach for 10 s. · **Crash**: he swings along the loops himself; run under him where two arcs meet; he crashes at the end: OPEN.

### For the artist: `DRAW.bossBramble2` (hitbox 42×34, `e.dir` way he faces, `e.ph`, `e.mk` = layers left on his root mask 2/1/0, `e.hitT`>0 just hit)
| st | length | must read as |
|---|---|---|
| 0 | ~1 s | stalks, mutters, slow walk. `W.arena===0`: asleep, wrapped in roots |
| 1 | .70 .64 .58 | horns pushed under the floor; the slab at column `e.hc`…+2 (floor line) trembles, cracks, dust |
| 2 · 3 | .45 · .5 | slab held overhead · thrown, follows through |
| 4 | .72 .66 .60 | backs away pawing, steam, eyes locked on you: **charge next** |
| 5 | till wall/hole | gallop (202/226/250 px/s). `!e.gr` = hopping a hole. **His head looks up when Cinder is off the ground**: that is the hint |
| 7 | 2.8 2.6 2.4 | OPEN: stuck in the hole like a cork, legs up, only the top 15 px above the floor |
| 8 | .95 | bumped a wall or took a kick: seeing stars, mask still on (touch harmless, can be kicked) |
| 9 | 3.2 3.0 2.8 | OPEN: mask gone, naked surprised face, sits dizzy; may fly back a little first |
| 10 | .85 | shakes, climbs out if in a hole, roots weave a new mask; harmless |
| 11 | .70 .64 .58 | crouches and looks up; **all loops come down and tremble**: swing next (way = `e.dir`) |
| 12 · 13 | .42 · .92 .86 .80 per arc | leap to the first loop · hangs by his forelegs, `e.an` = rope angle (0 = straight down, + = right), body centre 60 px from the loop `e.hi` |
| 14 · 15 | ~.4 · 1.9 | the root tears, he drops · OPEN: crashed, horns stuck in the floor |
| 16 | 1.3 | new phase: roar at .35 s, holes close, mask grows thicker |
| 17 | 2.5 | drums with the hooves, eyes glow: roots answer |
`e.dying` 2.2 s: the last roots let go of him and he looks relieved.
Overdrive hurts him by half a heart while he is closed. Private things: `rootHole` (deco 48×32, top-left = floor line: `st` 0 open, 1 roots knit it shut .6 s; draw torn edges, dark inside) · `rootSlab` 40×12 (`st` 0 lifted, 1 flying: draw a shadow on the floor at centre `e.tx`) · `rootLash` 14×46 standing on the floor (`tm`<`warn` .8 s: bubbling earth and a red tip; `st` 1 up .42 s hurts; 2 sinks) · `moleclod` 9×9 · shared `rock` 14×14 (`warn`) and `wave` 12×14. Event `bossBare{d}` = mask flies off in direction d.
### `DRAW.mole`: `e.gy` floor line, `e.bs` = [x centre, floor y, …] of **all** burrows (always draw their mounds), x/y = body. st 0 under ground · 1 this mound trembles · 2 rising · 3 looks around, blinks · 4 arm with clod raised · 5 thrown, smug · 6 ducking · 7 mound wiggles. The body must be clipped at the floor line.
