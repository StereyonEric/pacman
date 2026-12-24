# glacier · Glacier's Belly — `src/sim/deep7.js` (Depth of world 7)

## For level authors
Keys: `{ S: ['snowroller', { d: -1 }], B: ['snowball', { r: 12 }], E: ['bossHoar2'] }`

**`snowroller`** 14×14 foe, turns at ledges. He trundles behind a snowball that grows as it rolls (radius 6 → `max`), and shoves it at you when he sees you (stops and digs in .5 s first). The ball bursts on walls and leaves him dizzy; over a ledge it rolls on alone.
Options: `d` first direction (-1) · `sp 44` walking speed · `v 150` speed of a shoved ball · `see 8.5` tiles he looks ahead · `calm 1` never shoves, just pushes · `max 20` biggest radius · `grow .06` px radius per px rolled (6 → 20 takes 15 tiles) · `wait .8` s to pat a new ball together.
**The ball** (`snowball`, box 1.5r wide, 2r high; r 20 = 2.5 tiles tall). Only the side it rolls towards hurts, never its top or back. **Jump on it and hold a direction: it is yours**: it runs with you at 140 px/s (190 with Dash held from before), rolls safely over spikes, bowls over every small foe (`shell` combo), ploughs through bricks and `%` cracks from r 12 up, and grows. When it hits a wall, or when you pound it, it bursts and **throws you up: 3.5 tiles (r 6) … 6.5 tiles (r 20)**, whatever Jump does. Balls of two snowrollers that meet burst.
As an object of its own `['snowball',{r:10,max:20,grow:.06}]` lies there until ridden and comes back 2.5 s after it broke (put it in the air tile on the ground).
Beaten by: stomp or dash from behind or above; dash into the ball bursts it; plasma melts the ball, frost turns it into a still step for 7 s, volt/tide/echo/terra/shells reach him past it. Stomp him and his ball rolls on as yours.
Good: ① a long flat run of small foes with one snowroller at its start: steal the ball, wipe the row, crash into the end wall and be thrown to the high road. ② a spike-floored tunnel with a loose ball in front of it.
Bad: rooms under 12 columns (no space to grow); a ball aimed at the landing of a blind jump; upside-down gravity (he ignores it).
Head room for a rider: 2r + 15 px (r 14: 2.8 tiles, r 20: 3.5), also at the mouth of a tunnel. Solver: a *required* ride is found quickly in a low tunnel (32 tiles of spikes, ball r 14 in front, 2 rows of ceiling: proven); over an open pit the route finder first tries every jump and may time out. Rides are safest as relic routes, high roads and shortcuts.

**`bossHoar2`** arena 33×15 (`main: [..., ARENAS.bossHoar2]`), three swing hooks. Enter on foot from the left. Theme `glacier`; the floor must stay `#`. Good sign before the gate: "She breathes ice. She never learned to walk on it."

## For the artist
`snowroller` `e.st` (`e.tm` = seconds in it): 0 patting a new ball .8 s · 1 pushing (paws on the ball, `e.dir`) · 2 **tell** .5 s: digs in his heels, whole body leans back · 3 shoved, panting .8 s · 4 dizzy, covered in snow 1.1 s (harmless) · 5 hopping mad, you stole it 1 s (harmless). Ball: centre `x+w/2, y+h-r`, `e.r`, spin `e.rot` (radians), `e.own` still pushed, `e.wild` 1 = shoved, dangerous (red-tinged grit in front) / 0 = yours (warm paw prints), `e.ice > 0` frozen hard, `e.st 9` = gone, waiting to come back (draw nothing or a faint ring at `hx,hy`; `e.off` is set).

**Hoarfang the Elder**, mother of the wyrm: a huge, ancient, heavy she-wolf of ice with a white mane. *Proud and slow to anger; far too dignified to look where she puts her paws.* Box 56×38 on the floor (`F = arena.y1-48`), `e.dir` faces, `e.ph` 1-3, hp 7. **Rule the art must teach: snow = matt white, sure-footed; ICE tiles = blue glare, she slips.** `ck` 1 = dazed by her own icicle.
| st | what | seconds | must be read |
|---|---|---|---|
| 20 / 21 | wakes under a drift, roars at .9 / phase change: shakes, howls, snow covers all ice | 2 / 1.8 | cannot be hurt |
| 0 | prowls, keeps 5-8 tiles away | 1.05/.85/.7 | calm |
| 1 → 2 | rears back, snow streams into her jaws → breathes out | .8 → .95 (1.8 with two gusts) | "jump what comes out" |
| 3 → 4 | crouches, haunches wiggle → leaps in an arc 74 px high to `tx` | .7/.65/.6 (.55 the second time) → .62 | aim `tx` locks .14 s before take-off |
| 5 | landed firm on snow | .75 (.4 if `rep`) | not open |
| 6 | landed on ICE: claws scrabble .35 s, then slides to the wall, eyes wide | to the wall | only her front hurts |
| **7** | **dazed, OPEN** against the wall (`ck` icicle on her head) | 2.6/2.4/2.2 = `e.du`, up to 2 s more if you are far away | stars, tongue out |
| 8 → 9 | sits, breathes in → howls, eyes shut; touching her is harmless | .85 → 1.75 (3.25 in phase 3) | "go to her!" |
| 10 → 11 → 12 | digs in → mound of snow (under ice: a shadow) follows at `x+28` → cracks | .55 → 1.2 → .6 | the locked spot |
| 13 | bursts out, up 88 px, and lands | ~.9 | |
| **14** | **head stuck in the ice, OPEN**, y = F-24 | 2.8 | paws flailing below the ice |
| 15 | gets up, shakes off snow (harmless) | .9 | |
Hazards: `glacgust` 30×22 breath: swirls .3 s before her jaws (`e.tm` < .3, harmless), then rolls 149-167 px/s and freezes the floor under it · `glacicl` icicle 12×24 (small) and 22×46 (`big` 1), trembles `warn` s (.9-1.3 small, 1 big) over a mark on the floor, then falls; the big mark should show a cracked crown so players learn to park it on her · `hoarspk` fangs (Hoarfang's own art). She turns floor tiles SOLID ↔ ICE with `setT`.
