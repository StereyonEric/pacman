# World 6 Depths · Belowstairs — `src/sim/deep6.js`

## Foe `sweeper` (for level authors)
An enchanted broom that still thinks somebody lives here. It leans back (.55 s), sweeps one long stroke (.8 s, ~5 tiles), leans back… **It never hurts. It tidies.** Whatever stands in front of its bristles goes along: Cinder, berries and power items (also placed `+` ones), sparks, a roller resting in its shell. At a ledge or wall it turns and shows the new direction for a full lean first.
Place its char on the ground. `S: ['sweeper', {rg: 6}]`. Body 18×24 (its handle is 1.5 tiles: jump over it easily).

| option | default | |
|---|---|---|
| `sp` | 105 | stroke speed px/s. Cinder runs 124, sprints 180: above 140 nobody walks against it |
| `wait` | .55 | the lean = the tell (min .4) |
| `dur` | .8 | length of the stroke in seconds |
| `rg` | 0 | turns after that many tiles to either side of home; 0 = only at walls and ledges |
| `ph` | 0 | clock offset in s. Brooms share the world clock: the same `wait`+`dur` = they sweep in step like a chorus line |
| `d` | -1 | first direction |

**How it is beaten:** a **stomp** (or pound, roll, overdrive, kicked shell, plasma, volt, tide, echo) breaks it. Frost makes it a 24 px high step. A **dash does not break it**: you shoot through and the broom whirls round and sweeps **after you**, so you can aim it: turn it to bring a berry or a shell to you. It cannot be walked through, it is a soft wall on both sides. It stops for Cinder while she blinks (after a hit, a fall or a door), and it never squeezes her against a wall: it turns. It works on slopes, and on the ceiling of upside-down rooms.
**Good:** (1) narrow ledges over a pit with one broom each: stomp in rhythm or ride its stroke across a gap you could not reach the right moment for. (2) a row of three in step (`ph` 0) in a corridor of crushers or laser doors: they carry you forward faster than you dare to go. **Bad:** a broom that reaches the landing spot of a blind jump, a relic pocket or a door mouth; a one-tile ledge with nothing below but spikes and no room to jump over it.

## Guardian `bossChron2` · "The Chronarch Unwound" (hp 7, 32×15 room, last segment of 6-8: `ARENAS.bossChron2`)
A pedant who has run out of time: he can invent nothing new any more, so he quotes **you**, word for word, and is outraged every time his own quotation hits him. He never touches you, only your own past does.
**How he is beaten:** he dissolves; only an **outline** shows where he will stand next. For 3 s everything you do is written down as a dotted trail. Then he appears in the outline and a shade of you runs the trail again. If your trail goes **through the outline**, the shade runs through him: he tumbles to the floor and kneels ~3 s. Until then keep off your own line. (Bonus trick: jump through him up at the dial just before he shouts "Again!": the shade does that too.) The bar gives up a hair (.05) the moment you cross the outline: that quote will hit. `e.h0` is his true health.

### For the artist: `DRAW.bossChron2` (hitbox 34×48, feet = y+48, `e.dir` ±1)
| st | lasts | what must be read |
|---|---|---|
| 10 | 1.5 s | entrance: standing at the right, his spring visibly run down, gears turning backwards |
| 0 | .52/.44/.36 s | hovers, leafs through his notebook. A ghost: Cinder walks through him, a stomp clanks and bounces off his crown |
| 1 | .35 s | dissolves into falling-up sand |
| 2 | `e.rt` = 3/3/3.7 s | **AWAY**. Draw only his outline at e.x,e.y: thin bright line, *its little clock hands run backwards* and count `e.rt-e.tm`. `e.tg<0` = cold (cyan/white, inviting: run through me); `e.tg>=0` = you crossed it: warm gold, burning edge. Also draw the **trail**, see below |
| 3 | .35 s | the outline fills, arms raised like a conductor. Shades congeal at the ends of the trail |
| 4 | ≤3.4 s | conducts the replay, very pleased. Trail stays visible: it is the danger line |
| 5 | .3-.7 s | struck: x-ray flash, tumbles down through the ledges. Already open |
| 6 | 3.25/3/2.75 s | **OPEN**: kneels on the floor, spring sprung out of his chest, hands limp. Last .5 s he starts to wind |
| 7 | .8 s | hit or time over: hands whirl backwards, he dissolves (.4 s) and re-forms up at his dial (feet at A.y0+96, middle of the room): x,y jump at .4 s |
| 8 | 2.7/3.2/3.6 s | snaps his fingers downwards, 3/4/5 cogs fall UP one after another |
| 9 | 3.4/5 s | (phase 2+) "Again!": points at you with the quill; the last 2.4 s of trail light up. **tell** .85 s |
Dying: sinks to the floor, his hands reach XII from the wrong side, he bows out. Before the fight he waits at the right.
**The trail.** `e.rec` = his notebook, always the last 3.8 s, 30 samples/s: `unwAt(W,e.rec,i)` → `[x,y,flags]` (top-left of Cinder's 10×15 box; i may be fractional; n = rec.length/3; flags 1 faces right, 2 on the ground, 4 dash, 8 pound, 16 running, 32 rising). In st 2 draw the last `e.tm*30` samples as dots behind the player. In st 3-4 and 9 draw it from the shades instead (`shade.rec`).
**`unwface`**: the dial on the back wall, middle of the arena (x (A.x0+A.x1)/2, y A.y0+94, r ~84). It shows the hours he has **left**: hour hand on `Math.ceil(boss.h0)` (7 → 0), minute hand turning backwards, fast in st 2.
Private things: `unwshade` 10×15, **haz**: a shade of Cinder (`e.tm<0` = still congealing, harmless, .7-1.35 s; `e.fl` flags above, `e.dir`, `e.bk` 1 = plays backwards). Cold violet, no ember in the tail, must never be mistaken for the hero · `unwcog` 16×16, **haz**: `e.tm<0` nothing yet; `0…e.warn` (.95-1 s) **tell**: glowing crack in the floor, pebbles rising and a faint column up to the ceiling, 16 px wide; then a cog shooting up (≤330 px/s) · `unwimg` 34×48 (phase 3): the false outline, exactly like his **but its clock hands stand still**; `e.tg>=0` = crossed (gold too). It shatters when the shade runs through it.
**`DRAW.sweeper`** (18×24, `e.dir` = the way it sweeps): st 0 **tell**: leans back against `e.dir`, bristles gather · 1 stroke: bristles pressed forward, dust and speed lines on the `e.dir` side · 2 rests upright, looks the new way. `e.tw>0` (.45 s): whirls round its own axis (dashed through). `e.up` on the ceiling. Friendly colours: no red, no spikes, it is a nuisance, not a danger.
