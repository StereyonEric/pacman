# World 9 · Sunken Sands — foes (src/sim/land09.js)
Keys map: `{s:['scarab',{d:1}], u:['djinn',{d:'U'}]}`. Speeds px/s, distances tiles, times s. Hero runs 124, sprints 180. All die to volt, terra, echo, tide, star, kicked shell; all freeze.
| foe | box | options (default) | beaten by |
|---|---|---|---|
| `scarab` | 16×13 + ball 16×16 in front (leave 2 free cells that way) | `d:1/-1` side it pushes to (-1), `sp`(26), `edge:0` = pushes its ball over ledges (1 = turns), `ball:0` = already lost it, `run`(56) speed without ball | stomp, dash from behind; dash INTO the ball bats it back over the scarab |
| `burrower` | mound 16×6, out 16×16 | `rg`(8) how far it senses, `sp`(84), `tell`(.55), `pw`(270 = leaps 3 tiles), `lie`(1.4) stranded, `wait`(.7) rest, `ph` later start | stomp/dash while out; pound beside the mound; any shot flushes it out |
| `djinn` | lamp 18×12 | `d:1/-1` fixed side, `d:'U'` = column straight up, none = faces you; `per`(3.6), `on`(1.5), `ph`, `rg`(7), `pw`(96) push | stomp the lid, dash |
| `wrapling` | 13×15 | `n`(3) wraps, 0 = endless; `rg`(8), `wait`(1.5), `sp`(22), `v`(165) wrap speed | stomp, dash |

**scarab** pushes. The ball burns from the side (jump over: 1 tile high), bounces you from above, a dash bats it 255 px/s. When the pusher is gone the ball rocks .4 s (harmless), rolls on at 185 (260 downhill), bowls over every foe, smashes brick `B` and cracked wall `%`, bounces off one wall and bursts into 3 coins at the second.
 Good: at the top of a slope with a row of grubs and a `%` wall below. Good: `edge:0` on an upper deck, its ball drops into the lane where you are. Bad: a 2-high corridor you must cross towards it, or a landing you cannot see.
**burrower** hunts. Swims through `#`, slopes and quicksand; stone `X`, brick, ice, ledges and steps stop it: those are safe islands. Never catches a runner, always somebody who waits.
 Good: a sand floor before a timed laser or lift, with one `X` block to wait on. Good: beside a `scarab` ball lane, where standing still was the answer until now. Bad: where the player must stand (doors with a queue, `ride` lifts, right at a checkpoint).
**djinn** blows. Breath .65 s, gust 1.5 s: 96 px/s sideways in the air and on foot (run still wins with 28, sprint with 84). Harmless itself, walk past it. `d:'U'` lifts you about 9 tiles (rg + 2): a lift on a clock. Also blows loose sun-balls, wraps and tide bubbles about.
 Good: across a pit jump, behind you to carry you, then the same against you. Good: `U` lamps in a row, `ph` .0/1.2/2.4, as a staircase of air. Bad: `pw` over 120, or against a jump longer than 5 tiles.
**wrapling** snares. The wrap slows you to 52 (86 in the air) and lowers jumps to 2.7 tiles for 1.5 s; dash, roll, hook and rail tear it. No damage: it makes the *other* foe dangerous. Bare after `n` throws it only runs away.
 Good: behind a burrower's sand or a crusher. Good: up on a ledge, 4-6 tiles off. Bad: across a pit wider than 4 tiles, inside chases (`wall`, `rise`), more than two at once.

# Captain and guardian (for the authors of 9-4 and 9-8)
Arenas come ready: `ARENAS.capKhepra` (30 cols), `ARENAS.bossSekhara` (32 cols), 15 rows, flat ground 11 / 5 tiles at the gates. Put a checkpoint and a power box 10-20 tiles before the gate. Teach first: 9-4 a scarab whose ball you bat back with a dash, and one jump onto something that crosses quicksand; 9-8 quicksand hops, and moving ground you run against (a `plat` over `~`).
**Khepra** (hp 5, 25-65 s): too proud to look down. Crown burning = her head only clanks. Phase 1: the ride along the floor blows it out. Phase 2 (hp 3) and 3 (hp 1): only the spray of the sand pool does, for 1.2 s after it. Land on her then: she falls on her back, disc rolls on alone. Or bat one of her sun-balls back into the disc with a dash (any crown, she lies .9 s longer). She drops an ember on a hero who camps on a ledge.
**Sekhara** (hp 6, 45-95 s): vain, rings her crown before each dive, cannot bear being sat on. Under the arch is safe, on top you ride; only the head and the columns in the pools hurt. .95-1.25 s of riding tires her out (pound on the back = half, on the crown = all, each finished stitch = a third). Then her head lies on the bank: stomp 1, pound 2.

# For the artist
Frozen foes (`e.fz>0`) as everywhere. New events (sound exists, no picture yet): `gust{dir}`, `snare{}`, `puff{wrap:1,torn}`.
| type | st | lasts | must read as |
|---|---|---|---|
| scarab | 0 | – | pushing hard, head down, `e.dir` = way it pushes |
| | 1 | .70 (`e.tm`) | clambering over its ball to the other side, belly shown |
| | 2 | – | ball gone: startled hop until tm .7, then scurrying in a panic |
| duneball 16×16 (draw ~20) | 0 | – | glowing sun-ball that BURNS: small flame spikes at the rim, bright top; rotate by `e.x/8` |
| | 1 | ≤7 | loose. tm<.4 and no `e.hot`: rocking, sparks (about to roll); then rolling fast, flame trail, `e.vx` |
| burrower | 0 | – | sleeping mound 16×6, a breathing hole (`e.gy` = ground line) |
| | 1 | – | mound running, sand spraying behind `e.dir` |
| | 2 | .55 (`e.tell`) | DANGER: mound swells and boils, claw tips show |
| | 3 | ~.77 | leaping out jaws up (`e.vy`), box 16×16 |
| | 4 | 1.4 | on its back, legs kicking: hit me |
| | 5 | .45 | digging in, sinking |
| djinn | 0 | per-on-.65 | lamp asleep, a thread of smoke |
| | 1 | .65 | spirit rises from the spout, cheeks swelling, leaning back; `e.dir`, or up when `e.up` |
| | 2 | `e.on` | blowing: streaks from the lamp, `e.len` px long, 54 high (or 36 wide when up) |
| wrapling | 0 | – | pottering, wrapped up; `e.left` wraps to go: thinner each time |
| | 1 | .55 | twirling the end of its bandage over its head |
| | 2 | .35 | follow-through |
| | 3 | – | bare: looks down at itself (tm<.6), then flees or cowers, blushing |
| dunewrap 12×8 | 0 / 1 | – / 1.5 | flying strip of cloth / wound round the hero (e at P.x-1, P.y+4), loosening with `e.tm` |

# For the artist: captain and guardian
Unknown types are drawn as a purple box, so every type below needs a `DRAW`, also the helpers.
**capKhepra** box 22×22 = the beetle only (draw ~30 high). `khAt(W, e.u)` fills `KH`: disc centre `x y`, standing direction `nx ny` (up on the floor, sideways on walls, down on the ceiling), `pool` 1 while in the sand. Rotate her by `atan2(KH.nx, -KH.ny)`. `e.dir` = way she looks, `e.d` ±1 = way the disc turns, `e.cr` 1 = CROWN BURNING (tall spiky flames, cannot be missed) / 0 = out, smoking, bare head. `e.hitT>0` just hit, `e.dying`.
| st | lasts | must read as |
|---|---|---|
| 0 | 1.05-.85 | posing on the disc, crown burning, chin up (first time 2 s: entrance) |
| 1 | .85 / .8 / .75 | DANGER: disc spins on the spot, sparks fly backwards, she leans the way of `e.d` |
| 2 | 2.4-6.8 | riding: running steps on the disc; crown per `e.cr`; `e.dz>0` = still wet from the pool, dripping sand |
| 3 | .5 | skidding, sparks, she looks back over her shoulder: turns round next |
| 4 | .75, then .85 per ball | drumming on the disc with her forelegs, a ball drops out of it at each beat |
| 5 | `e.lie` 2.4-3.8 | on her back on the floor, legs kicking, crown out: HIT ME; hurry in the last .6 s |
| 6 | .35 + flight | wings out, furious, flies back to the disc, cannot be touched |
`khdisc` 30×30 (circle r 15, `e.rot`): blazing sun-disc, spokes, flame rim; same burning look as the scarab's ball; calmer when `e.st>=5` (alone), and its top edge may be landed on. `khember` 10×12: st 0 `e.tm<e.warn`(.4) hanging drop + mark on the floor at `e.gy`; then falling; st 1 small fire .55 s. Her sun-balls are `duneball` with `e.boss`.
**bossSekhara** box 34×24 follows the head (or the jaws). `sekSeg(W,e,k)` fills `SK` {x,y centre, r radius, v visible}: k 0 = head, 1..`SEK_N`(17) body thinning to the tail; draw from the tail to the head, clip what is below the floor `sekF(W)`. It covers states 2-5, 8-10 (2-5 and 9-10: k ≤ 7 neck). `e.dir` = way the head faces when the neck is up or down; when stitching it looks along `e.d` (use link 1 → link 0 for the angle). `e.tire` 0..1: show it on her crown (jewels go out one by one, she pants).
| st | lasts | must read as |
|---|---|---|
| 0 | 1-.8 | sand ripples run to `e.bx` |
| 1 | .9 / .85 / .8 | DANGER at `e.tx`: sand boils, crown bells; dotted arches from node `e.a` in direction `e.d` over `e.nh` hops: `sekX(W,p)`, `sekF(W)-sekY(p)`, p = e.a+e.d·u, u 0..nh |
| 2 | `e.D`·(nh+1.8) | stitching through the sand; back broad and flat = a road; columns at the pools glow red (hurt). `e.fall>0` (.5 s): worn out, everything sinks |
| 3 / 4 / 5 | .5 / .65 / 1.2-1.8 | neck rises / breathes in, cheeks full, leans back / spits (`e.i` globs so far; `e.i>90` sinks, .45) |
| 6 | .95 | DANGER: pool at `e.bx` whirls, tips of teeth come up |
| 7 | 2.4 | jaws wide open, 34 wide at the floor line; streaks of sand on all floors run to `e.fx` |
| 8 | .6 | golden light and bubbles in the pool `e.bx` |
| 9 | 3.4 / 3.2 / 3 | head flat on the bank, tongue out, crown bare and glowing: HIT ME; last .5 s eyes open |
| 10 | .5 | snatches the head back into the pool |
`e.flow` px/s and `e.fx`: whenever flow > 5 the floor visibly streams towards `e.fx` (phase 3 almost always). `sekback` = helper under the hero's feet: `DRAW.sekback = () => {}`. `sekglob` 12×12: st 0 flying lump + ring on the floor at `e.tx, e.gy` from the first moment; st 1 burst 22×16, .4 s (hurts .2).
Shared new events: `gust snare` (foes), everything else uses existing names (rumble, roar, crackle, tick, splash{sand}, crush, screech, jet, hop).
