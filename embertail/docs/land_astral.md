# 14 · ASTRAL SEA (`astral`) — what lives here (`src/sim/land14.js`)
Boxes are w×h px; the cell in the blueprint is the bottom-centre of the box unless noted. `ph` on moonjelly and voidling, `per` everywhere: seconds, except moonjelly's `ph` (0-1 of a stroke) and orbiter's `ph` (radians).

## Foes, for level authors
| type | options (default) | box | rules |
|---|---|---|---|
| `moonjelly` | `ay:1.5` tiles it rises above its cell · `ax:0` sideways drift · `per:4` s per stroke · `ph` 0-1 · `pw:1` bounce strength | 20×24: bell 12, strings 12 | Land on the bell: soft bounce, 3.6 tiles, 6 with Jump held (×2.4 in weak gravity), dash refilled, it dips and pulls its strings in for .9 s. Strings from below = a heart. The side of the bell only nudges. Dies by dash (from anywhere), pound, all powers, a shell; frozen it is a 20 px step. In `:` it hangs the other way round, bell towards your feet |
| `orbiter` | `r:2` tiles · `sp:2.3` rad/s (minus = anticlockwise) · `n:1` moons, max 3 · `ph` · `ax ay per:5` the core drifts · `v:270` speed of a freed moon | core 14×14, moon ⌀12 | Drop inside the circle when the moon is not above you and stomp the core (or dash, pound, any power): its moons fly off along the tangent (bent ≤24° onto a foe nearly in line), kill every foe they meet, break bricks and `%` walls, light braziers, flip seals, pop balloons. A freed moon never hurts you |
| `cometpup` | `dx:6 dy:0` tiles of its run · `wait:1.2` nap · `tell:.5` wag (≥.4) · `sp:190` · `hot:.9` s the tail burns · `ph` s | 18×14 | Shuttles between two ends. Its head is always a one-way step: ride it through the whole run, or jump off in full flight to keep half its speed. While it naps or wags touching it is harmless; in flight its front hurts, and the embers behind it hurt for `hot` s. Dies by dash, pound, any power. All pups share one clock: use `ph` to chain them. Leave 2 free tiles above the run; a wall shortens it |
| `voidling` | `up:0` 1 = starts on the ceiling (put it in the cell touching the ceiling) · `sp:34` (0 = stands) · `edge:1` turns at ledges · `rg:14` tiles it can cross · `cool:.7` · `per:0` also swaps every per s · `d:±1` | 14×13 | Pass under or over it: .45 s of letting go, then it falls to the other side (down through 6 tiles = 1 s after you crossed). Needs a floor/ceiling opposite, otherwise it just walks. Stomp it on the side you stand on; dash, all powers. Ignores gravity zones |

**Good uses.** moonjelly: stairs of bells over a drop, each rising in a new phase; a high relic for whoever holds Jump. orbiter: a row of grubs along its tangent = one stomp, long combo; its moon as the key to a `%` wall. cometpup: the ferry over a pit (`dx:9`); two pups head to tail with `ph` half a cycle apart. voidling: a corridor of three on the ceiling, they rain down *behind* a runner; a loop you walk twice, the second time on the floor they fell to.
**Bad uses.** moonjelly low above a floor you must walk (you only meet the strings). orbiter in a corridor under 5 tiles high (the moon fills it). cometpup across the landing spot of a jump you cannot see. voidling with a ceiling under 4 tiles, or right after a drop.
**Solver.** Pup ferries cost the solver a long search: over a 26-column pit with the full move set, 18 and 30 CPU seconds were too few, 45 and 100 were enough (routes of 3-4 s); `walk` finds them at once. Use `--secs 60` or more before you call such a room unsolvable.

**Boss stages 14-4 and 14-8:** both captains of gravity rewrite the arena's flow themselves (`W.flow`), so do not set `grav` on the main area of those two stages; `;` and `:` zones before the gate are fine. End the run-up with ≥ 8 flat columns.

## For the artist: foes (`e.st`, seconds in it are `e.tm` unless noted)
| foe | states | must be readable |
|---|---|---|
| `moonjelly` | 0 drifting (rises for 40 % of `e.per`, sinks for 60 %; `e.vy` tells which) · 1 squashed .9 s after a bounce, strings curled up | `e.up` 1 = upside down: bell at the BOTTOM of the box, strings up. Bell = upper 12 px, cyan and bouncy; strings = lower 12 px, inner 14 px wide, red/orange tips |
| `orbiter` | no states. Core at the box centre, draw the orbit ring of radius `e.r` (px) | the core must look like a cushion you may land on |
| `orbmoon` | 0 on its orbit (hurts, `e.a` angle, `e.sg` ±1 direction, `e.fr` 1 = iced with its core: harmless) · 1 set free (`e.vx e.vy`, max 2.2 s): friendly look, long tail | st 0: a short dotted line ahead along the tangent (−sin a, cos a)·sg shows where it would fly |
| `cometpup` | 0 napping `e.wait` · 1 wagging `e.tell` (.5), nose towards `e.dir` · 2 in flight `e.fly` s, `e.vx e.vy`. `e.rid` 1 = someone rides | flat cool top (you stand on y = `e.y`); front flares only in st 2 |
| `puptail` | an ember 10×10: hot while `e.tm < e.hot`, then .3 s of grey fading | the change from hot to harmless |
| `voidling` | 0 walking · 1 letting go .45 s (shiver, eyes to the other side, a thin thread to where it will land) · 2 falling · 3 landed .25 s squash. `e.up` 1 = feet on the ceiling | which side it is about to go to |

## Captain `capSyzygy` · **Syzygy**, *Three Sisters in a Row* · hp 5 · 28×15 · bot: 34-35 s, 0 hits
*Three quarrelling sisters who agree on one thing only: getting into line with you in it.* The one entity draws all three: centres `e.s0x e.s0y` Ila the sun (conducts), `e.s1x e.s1y` Oona the moon (dozes), `e.s2x e.s2y` Nim the star (wants to leave); body ⌀20 each. `e.wk` 0-2 = the weak link; the hitbox `e.x e.y` is always hers. Alone they are harmless cushions.
| st | s | what · what the player must read |
|---|---|---|
| 30 | 1.5 | gates shut, they tumble in quarrelling. Nothing can hurt |
| 0 | 1.5 / 1.1 | waltz in a ring. Harmless |
| 1 | .7 | they fly to their places. The line is already fixed: point `e.lx,e.ly`, angle `e.la` (rad, y down). Hint of the line very faint |
| 2 | `e.warn` 1.4-1.85 | holding hands: a thin thread across the WHOLE room, brightening. `e.op` 1 (last .85 s) = taut, the weak link tugs and glows white: **hit her now**. `e.firm` 1 = all three hold tight, no weak one: only dodge. `e.k` T: also show the wedge it will sweep, from `e.a0` to `e.a1` |
| 3 | .45, T 1.3 | light: an endless beam through the three, 10 px wide, hurts. T turns `e.la` from a0 to a1 |
| 4 | 1.5 | the line snapped: they tumble on the floor around `e.tx`, dizzy, harmless |
| 5 | 2.0 | phase 2 begins: huddled at the top, humming; at .9 s the whole room turns weightless (`W.flow` replaces `W.L.flow`: the tile art only knows the level's own zones, so paint the pale blue veil over the whole arena while `W.flow` is set) |
| dying | 2.2 | they settle on the floor side by side, holding hands |
Lines `e.k`: V upright at your place · L along the floor (10 px up) · H at 44 px (stay down) · D rising from your feet · T turning. Phase 1 VLHD one at a time, Nim is always weak; phase 2 (hp ≤ 3) in pairs, firm one first. No private entities.

## Guardian `bossUmbra` · **Umbra**, *The Shy Eclipse* · hp 6 · 34×15 · bot: 59-71 s, 0 hits (k 10: 75-100 s)
*Enormous, and so shy that she only dares to come near when you look the other way.* `e.l0…e.l1` = the lit stretch of the room in world px, floor to ceiling: draw it as light falling in, everything else as dark with violet streams going UP (there you walk on the ceiling). In the dark she is smoke; only a pounce that ends in the light makes her solid.
| st | s | what · what the player must read |
|---|---|---|
| 30 | 2.4 | the room is all light; from .7 s the dark slides in from the right with her inside |
| 0 | 1.5 / 1.2 / 1.0 | lurking 42 px behind the edge of the light. `e.shy` 0-1: 1 = you look at her, hands over her eye; 0 = peeping through her fingers |
| 7 | ≤1.4 | you walked into her dark: she runs off to the other side and the light slides over you |
| 1 | .9 | **about to pounce**: eye wide, arms out. `e.tx,e.ty` = where she will land, follows you for .58 s, then locked for the last .32 s: mark that spot |
| 2 | .38-.7 (`e.du`) | the pounce (hurts, 26×26 px core of her 44×44 box) |
| 3 | 2.5 / 2.3 / 2.1 | caught in the light: solid, dazzled, squinting: **hit her** (stomp, pound, dash; shots ½) |
| 4 | .8 | slips back into the dark (after a pounce that ended in the dark: giggles) |
| 5 | 1.7 | hit: she flees to the other side, the light slides across (`e.sd` 1 = dark on the right) |
| 6 | 1.4 | new phase (phase 2 goes straight on to 12) |
| 10 → 13 | .75 tell, .8 apart, then 1.1 | blades (`umbcres`): she lifts them over her head, 1 / 2 / 3 of them |
| 11 | .5 tell, 2.2 | shards (`umbstar`) |
| 12 | 5.6 | the eclipse (phase 2): 0-.9 she climbs before the sun, bell · .9-2 the light closes to nothing · 2.1 and 3.1 shards rain UP · 4.6 ring of light, the room comes back |
| dying | 2.2 | light everywhere; behind her hands she is quite small |
Phase 3: only a ray of light 124 px wide (centre `e.bx`), wandering. Private hazards: `umbcres` 16×22, runs along the floor in the light and along the ceiling in the dark (`e.g` 1|−1), 148-164 px/s. `umbstar` 12×18: waits `e.warn` 1-1.24 s with a mark at `e.x+6, e.my`, then falls towards the mark (`e.g` 1 down, −1 up).
