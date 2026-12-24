# World 5 Depths · Midnight Trench — `src/sim/deep5.js`

## Foe `angler` (for level authors)
A light that sways… and bites. In the dark you see only its lure. It hangs still, the lure swaying; when Cinder comes near, the lure **stops dead and flares** (.7 s), then the jaws shoot out in one straight line. **A light that stands still is a pod or a lamp, a light that sways is a mouth.**
Place its char in open water, 1 free tile around it. `A: ['angler', {rg: 6}]`. Body 20×15.

| option | default | |
|---|---|---|
| `rg` | 7 | how far it sees, in tiles, only along a clear line (rock hides you) |
| `len` | 6.5 | length of the lunge in tiles |
| `sp` | 245 | lunge speed px/s |
| `warn` | .7 | tell in seconds (min .45). The aim follows you until .3 s before the end, then it is fixed |
| `rest` | 1.3 | seconds at home before it may lunge again |
| `ax` | | `'x'` or `'y'`: sees and lunges only along that axis. Use it in corridors, it is easy to learn |
| `d` `ph` | -1, by id | first facing ±1 · phase of the sway |

It then glides home (48 px/s). One that starts in water never leaves the water and only cares about swimmers; one that starts in air floats and hunts on land just the same. If the lunge ends in rock it is **stunned 1.1 s** and harmless.
**How it is beaten:** stomp from above, dash from any side **except into the open jaws** (then both bounce off, nobody is hurt); stunned: anything. Plasma, volt, tide, echo, a kicked shell, overdrive kill it. Frost makes it an ice step for 7 s; it thaws without a sudden bite. It never lunges while Cinder blinks after a hit.
**Good:** (1) one in a side niche of a shaft with `ax:'x'`: the lure lights the niche, you wait, bait the lunge, pass. (2) a row of pods to wake with one swaying light among them. Put rock behind the hero's side of the lunge: baiting it into the wall is a trick players love. **Bad:** two whose lines cross on one spot, or one within 5 tiles of a pipe mouth, a checkpoint or a landing out of a current you cannot steer in.

**Under water never use `=` tiles as perches:** a one-way tile replaces the water of its cell, so it becomes a pocket of air (Cinder falls and jumps in it as on land, and a water surface is drawn below it). Use the standing platform instead: `P: ['plat', {n: 2, dx: 0, dy: 0}]`.

## Guardian `bossLumen2` · "Lady Lumen's Shadow" (hp 7, 30×15 room, last segment of 5-8: `ARENAS.bossLumen2`)
The jealous dark twin of the lantern lady: she cannot bear a burning lamp, and will always turn away from you to put one out first. The room is dry and empty until the gates fall, then the sea pours in and lumen pods open out of the bed, one after another. Do not put braziers of group `'lsh'` in the stage; any other group is fine.
**How she is beaten:** she is a shadow, nothing hits her. The pods are ordinary `brazier`s (dash through them): 3 in phase 1, then 4, then 5. They open one by one (every 1.5/1.2/1 s), so there is always time for one of her moves. When **all burn at once** she has nowhere left to hide and turns **solid** for ~3 s: any stomp, dash or shot counts. After a hit one lamp stays lit, the rest close and open again. She charges **at your height** and blows out every pod on that line: light the low ones, then swim up and let her charge there. When she drinks a flame, dash into her: she chokes and the light lights another pod. The life bar shrinks a hair (.05) for every burning pod, `e.h0` is her true health.

### For the artist: `DRAW.bossLumen2` (hitbox 54×40, `e.dir` ±1 facing, mouth at x+27+22·dir, y+26)
Three looks carry the whole fight. **FAINT** = thin, see-through, cool: harmless and untouchable. **BLACK** = dense, hard-edged, burning eyes: hurts. **LIT** = solid, pale, dazzled: hit me.
| st | lasts | look and what must be read |
|---|---|---|
| 14 | 2.1 s | entrance, the water rises. FAINT |
| 0 | .8-1 s (2 s after false lights) | drifts beside a dark pod, guarding it. FAINT |
| 1 | .85/.76/.68 s | **tell**: coils, draws back, thickens to BLACK, eyes catch fire. Follows your height; the last .3 s it is fixed (snap: still) |
| 2 | ≤1.8 s | black swim, through stones and walls. BLACK, hurts. Direction `e.rx`,`e.ry` (ry -1 = straight up out of the floor) |
| 3 | .45 s | inside the wall: draw nothing but a few bubbles. Also when she is too close to you for a run-up: she slips away and comes as a stain instead of st 1 |
| 4 | .82 s | **tell**: draw a spreading ink stain, not her. `e.fl` 0: on the wall (left if e.x is left of the middle) at height y+20, 40 px tall · `e.fl` 1: on the floor (`A.y1-48`) around x+27, 54 px wide. Moves for .5 s, then stands still |
| 5 | ≤3.5 s | glides to the pod `e.pd` (entity id), eyes only for it. FAINT |
| 6 | 1.4/1.3/1.2 s | drinks the flame: a ribbon of light pod → mouth, **throat glows from inside** (= dash me) |
| 7 | 1.7 s | choked: coughs sparks, throat flickers. FAINT, harmless |
| 8 | .55 s, then 2-3 puffs | **tell**: cheeks swell, then she breathes out `lshlure`s |
| 9 | .95 s | **tell**: gills flare wide, moves to mid-room |
| 10 | 2.4 s | the great breath: streaks of current from everywhere into the jaws, burning pods' flames lean to her. Only the mouth hurts (15 px). Mouth full of light = dash me |
| 11 | .3 s | every lamp burns: white flash, her outline fills |
| 12 | 3.35/3.1/2.85 s | **SOLID**, LIT, sinks slowly, blinded, sleeves before her face. Last .5 s: edges start to fray |
| 13 | .85 s | hit or time over: scream, darkness rolls out in a ring, pods go out and close one by one |
Dying (2.2 s): st 12, sinks, all pods burn; she becomes light herself. Before the fight (`W.arena===0`) FAINT, waiting.
Private things: `lshlure` 14×14, **haz**: false light. st 0 floats out (.8 s), then sways ±7 px · st 1 **stands still and flares** .55 s · st 2 bites along `e.lx,e.ly` .75 s. Same art idea as the angler's lure, tiny jaws in st 1-2; a dash pops it (`pop{b:1}`). `lshember` 8×8 harmless spark flying to a pod. Pods are normal `brazier`s with `e.g==='lsh'` (event `light{n,all:99}`: do not show n/all). They open with a `regrow` event and close with `puff`; ph 1: two on the bed and one on the stone in the middle, ph 2: bed and perches, ph 3: all five. The two perches are standing `plat`s (`n:2`, no travel), 2 tiles wide, top at A.y0+112: draw them as coral shelves.
**`DRAW.angler`** (20×15, `e.dir`): the lure hangs at `anglerLure(W,e)` → [x,y] and is the only bright thing. st 0 sway, body almost black with a faint rim and closed eyes · 1 **tell** (`e.tm/e.warn`): lure still and flaring, jaws open along `e.lx,e.ly`, body leans back · 2 lunge, stretched along `e.lx,e.ly`, teeth lit · 3 stunned 1.1 s, stars, lure dim · 4 glides home, lure dim. The eyes must stay visible in 2-4: it still hurts to touch (except 3).
