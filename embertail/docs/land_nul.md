# nul · The Null — `src/sim/deep8.js` (Depth of world 8)

## For level authors
**`glitch`** 15×15 foe, floats, no gravity. Blinks round a fixed list of spots and always shows the ghost outline of the next one .5 s ahead. Harmless for .14 s after each blink. Runs on world time, so equal options = in step.
Options: `pts [[0,0],[4,0],[4,-3],[0,-3]]` spots in tiles from its cell (y up is negative; 2-8 spots, all in free air; a walled-up spot is skipped) · `per 1.4` s at each spot (min .8) · `ph 0` phase in *spots* (0-pts.length, fractions fine) · `n 1` lives: with more than one, each stomp knocks him to his next spot, where he is solid again half a second later; 3 s without a stomp and his lives are full again.
Beaten by: stomp, dash, pound, every power (frost: he stops there as an ice block and keeps his beat), a rolling shell. With `n` > 1 dash, pound and powers finish him at once; only stomps spend lives.
Good: ① **a staircase that is one foe**: `['glitch',{n:9,per:1.3,pts:[[2,0],[6,-1],[10,-2],…]}]`: stomp, follow the ghost, stomp again; spots 3 tiles apart and level without Jump (.62 s a hop, 8 hops played by script to the far side), or 4 apart and 1 higher with Jump held (.86 s, 6 hops). Make `n` larger than the number of hops. A dash or a power kills him for good and a fall into the pit does not bring him back (only a lost life does), so always give a slower way round. The solver finds such stairs (28-wide pit, 6 hops: proven), but slowly: give it `secs` 40+. ② guarding a corridor in pairs with `ph` half a round apart: walk when the ghost shows elsewhere.
Bad: a spot on or right beside a landing you cannot see; `per` under 1 with more than 4 spots (nobody can learn it); two glitches sharing a spot.
In upside-down gravity he works as anywhere else; stomps from below count there.

**`bossKing2`** arena 30×15, flat floor AND flat ceiling (rows 0-2 and 12-14 solid), gates 9 tiles tall. Enter on foot from the left. Theme `nul`. Do not add flow or liquid to that segment. Good sign before the gate: "None of them can bear to be interrupted."

## For the artist
`glitch` `e.st`: 0 here, solid · 1 still here, ghost outline of the next spot at `gx,gy` (.5 s: outline fills up) · 2 just arrived, see-through .14 s, harmless · 3 knocked to pieces: only sparks where he was, the ghost at `gx,gy` · frozen: no ghost. `e.n` lives left (cracks or dots).

**The Hollow Court**: what is left of the Hollow King. *Three faces who each think he is the king and cannot bear to be interrupted.* `e.m` = the mask that speaks (box 34×34 = the boss's own `x,y`), centres of all three in `mx0,my0 · mx1,my1 · mx2,my2`: **0 the Crown** (pride) · **1 the Maw** (hunger) · **2 the Weeper** (fear). `e.b` bit i = mask i is broken: draw its husk (it still hangs in the room, listens and can be hit by a brother). The mask that takes the last blow of a phase breaks, so any of the three may be the last. The two that do not speak are **harmless**: small, dim, politely turned away. `e.g` 1 = floor pulls, -1 = ceiling pulls (`W.flow` holds the turned gravity; `W.L.flow` does not know!): draw dust and streamers falling that way. Heights below are from the surface that pulls: F = arena.y1-48, ceiling K = arena.y0+48.
Attack `e.k`: C dart (blade/crown light on the speaker) · M chomp (jaws) · W tears · V verdict · F flip · X flip with fangs. Whoever speaks takes the attack over from a broken owner, so draw attacks as props on any face.
| st | what | seconds | must be read |
|---|---|---|---|
| 20 / 21 | gather and roar / struck mask `e.m` glides to the middle and shatters at .7, gravity comes home | 2.1 / 2 | cannot be hurt |
| 0 | next speaker comes forward, listeners drift to posts `p0,p1` (24 px above the surface) | .75/.6/.5 | who speaks |
| 1 | aims at `tx,ty` (line locks .24 s before) | .79/.73/.67, again .6 | thin line, thickens when locked |
| 2 | dart 340 px/s to `tx,ty`, then 34 px on along the surface | ~.5 | hurts |
| 3 / 4 / 15 | takes position again / missed, sulks / floats up after a blow | .5 / .5 / .7 | harmless |
| 5 → 6 | gapes at height 18 → 3-4 hops of up to 64 px, .34 s each, .3 s apart (`hop` 1 = in the air) | .75 → ~2.3 | hurts |
| 7 → 8 | takes the far side, eyes swell → weeps, following you | .75 → 3.4 | tears |
| 16 → 17 | all three line up in the middle → `e.sp` = mask that flashes .4 s and then spits orbs | .8 → 3.1 (last mask 3.2) | who spits |
| **9 → 10** | **CLASH** with the brother at post `cj` → speaker drops face up, **OPEN** | ~.4 → 2.7/2.5/2.3 | cracks glowing gold |
| 12 → 13 | bell tolls (tick each .3 s), masks tilt → room has turned over, you fall | 1.15/1.05/.95, X 1.6 → .75, X 1.05 | which way is down next |
Hazards: `nultear` 8×11, hangs .16 s, falls towards `e.g` at up to 250 px/s; two on a listener anger him (`e.q`) · `nulfang` 24×24 on the surface `e.g` (1 floor, -1 ceiling): only an outline for `warn` 1.85 s, out for .7 s, then gone; always whole fields of four · `kingorb` 10×10 (the king's own art), 104-122 px/s, dash pops it.
