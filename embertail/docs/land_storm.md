# World 3 Depths · Eye of the Storm — `src/sim/deep3.js`

## Foe `stormkite` (for level authors)
A cloth kite on a string. It sways, flickers (.75 s), drops one lightning bolt straight down its own column, hangs limp, starts again. **Dull = harmless cloth, glowing = lightning.**
Place its char where the kite flies, 3-6 tiles above the ground. `Q: ['stormkite', {ph: 1}]`. Body 16×16, bolt 12 px wide down to the first solid tile (one-way ledges and platforms do not stop it, a solid roof does).

| option | default | |
|---|---|---|
| `per` | 3.2 | seconds per cycle (min 2): dull `per-1.5` → flicker `warn` → bolt .2 → limp .55 |
| `ph` | 0 | clock offset in s. All kites share the world clock, so `ph:0, .4, .8…` makes a rolling row |
| `warn` | .75 | length of the flicker (min .5) |
| `sw` | .6 | sway in tiles while dull (the bolt always falls on the placed column) |
| `lean` | -2 | where the peg stands, tiles beside the kite (negative = left, the side Cinder comes from). The peg finds the ground by itself; with a wall in between it moves under the kite; over a pit the string hangs loose, 3 tiles long |
| `aim` | 0 | 1 = no clock: it only charges when Cinder is within `rng` (4) tiles and below it |
| `up` | 0 | 1 = everything upside down: peg on the ceiling, bolt goes up (for upside-down gravity) |

**How it is beaten:** dash (or roll, overdrive) through the **string** anywhere: best at the peg, outside the bolt's column. A plasma shot or a kicked roller shell through the string works too. The kite itself: dash or pound any time; stomp while dull or limp kills, while glowing it only throws you off unhurt. Frost makes it a step in the air for 7 s. Volt, tide, echo: as any foe. The bolt also **lights braziers** in its column.
**Good:** (1) a row with `ph` 0/.5/1 over a run, pegs on the near side: brave players cut every string at a sprint for a combo, careful ones walk between bolts. (2) kite over a brazier behind bars: wait for the storm to light it. **Bad:** over the only landing spot of a jump you cannot see beforehand, or a peg that stands inside the next kite's column.

## Guardian `bossRoc2` · "Rocstorm, the Eyewall" (hp 8, 32×15 room, last segment of 3-8: `ARENAS.bossRoc2`)
An imperious old queen who never comes down to you: she lets the weather do it, and cannot bear the touch of her own lightning. A 12-tile gap in the middle, three balloons over it, ledges of 10 tiles on both sides (a fall costs a heart).
**How she is beaten:** while she gathers the storm (st 7) the balloons under her soak up her charge. Bounce on a *crackling* balloon while she is right above it: the bolt runs up into her, she tumbles onto the brink of the nearer ledge and hangs there limp ~3 s: two stomps count. Her back is electric at all other times (a stomp bounces, harmless).

Level author: a sign just before the gate helps, e.g. "Nothing can touch her but her own storm." Give the run-up balloons, so bouncing is fresh.

### For the artist: `DRAW.bossRoc2` (hitbox 46×28, `e.dir` ±1 = facing)
| st | lasts | must read as |
|---|---|---|
| 0 | 1.0-.8 s (waits for a running gust before st 4) | gliding in circles overhead (her top ~132 px over the ledge, just under the boss bar), static crackling on her back |
| 1 | ≤2.2 s | folds her wings and slips sideways **into the wall of cloud** (`e.side` 1 right, -1 left) |
| 2 | .96-.85 s | **tell**: only two burning eyes and a swirl in the eyewall at her height (`e.lane` 0 = 30 px, 1 = 84 px above the ledge). Body mostly outside the arena: x = arena edge |
| 3 | ~2 s | rides across from wall to wall, stretched flat, speed lines. Lane 1 sheds `rocDart` feathers |
| 4 | ≤1 s | **tell**: high on the upwind side, wings drawn far back |
| 5 | 2.4 s | beating the gust: big slow wing strokes towards `e.dir` |
| 6 | .8-2.4 s | **tell**: takes station over the gap, 120 px up (top of her box), right above the balloons, wings spread, clouds pull in |
| 7 | ≤8 s | gathering the storm: arched, lightning between wing tips; sways from phase 2 on |
| 8 | ~.7 s | struck: tumbling, x-ray flash, feathers |
| 9 | 3.5-3.1 s | **open**: draped over the brink of the ledge, half on it, half over the gap, wings hanging, dizzy, dull, *no static at all* (hits so far: `e.hn`) |
| 10 | 1.1 s | shakes it off, climbs, static returns |
`e.dying` 2.2 s: stays draped over the brink, the storm unravels from her. Before the fight (`W.arena===0`) she circles at the top.
**Weather fields on the boss** (draw them from `DRAW.bossRoc2`, whole room `W.L.arena`): `e.ws` 0 calm · 1 warning, 1.0 s (streaks start, balloon strings lean) · 2 gust 2.4 s; `e.wd` ±1 direction, `e.wp` 0-1 strength (balloons already drift by it). `e.cl` 0-1: the **eyewall**: opaque-ish rotating cloud from each arena edge inward to `16 + 48*e.cl` px (phase 3 only grows; at 0 a 16 px rim). It never hurts, it shoves: cloudy white-blue, no red, no spikes.
**Private things:** `roc2Static` 26×28 (cage of static round a balloon; st 0 creeping in .5 s, st 1 live: bright cyan, "touch me"; a faint arc from each live one up to her would show the link) · reused with their art: `rocBolt`, `rocGale`, `rocDart` (bossart_a.js), `balloon`. The discharge is the normal `zap` event `{pts:[…], n:1 hit her | 0 missed, boss:1}`; string cut = `puff{rope:1}`.
**`DRAW.stormkite`** (16×16, diamond kite + ribbon tail): st 0 dull cloth, sways · 1 **flicker** (`e.tm/e.warn` 0→1), with a faint column 12 px wide from the kite to `e.ey` at x `e.bx+8` · 2 bolt .2 s in that column · 3 limp, greyed .55 s. String: from (x+8, y+13, or y+3 if `e.up`) to the peg (`e.gx`,`e.gy`); `e.loose` = no peg. The string must be easy to see: it is what the player cuts. `e.gy` is undefined until its first step.
