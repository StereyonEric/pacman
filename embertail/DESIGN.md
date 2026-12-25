# EMBERTAIL — design & engineering contract

An original 2D action-platformer that ships as ONE self-contained HTML file (`embertail.html`), tuned for landscape
Chrome on a Pixel 8 Pro (997×448 CSS px, DPR 3, 120 Hz OLED, two thumbs). No external assets, no libraries, no network.

**Fiction.** When the sky's Great Ember shattered, its *Star Relics* fell across eight lands and the Hollow King began
swallowing every light that was left. **Cinder**, a small fox kit whose tail burns with the last living ember, runs after
them. Everything Cinder touches wakes up a little: lanterns catch, flowers open, music gains a layer.
Tone: warm, wondrous, mischievous. Original characters only — nothing that resembles another company's characters,
names, sounds, melodies or iconography (no plumbers, turtles, mushrooms-with-faces, question-mark blocks, flagpoles).

## Repo layout & ownership
`build.mjs` concatenates everything in ONE shared function scope → **all top-level names are shared**; prefix private
helpers with your module (`skyFoo`, `foeBar`, `auNote`…). A duplicate `const` breaks the build. `'use strict'`. Never write `</script`.
Only edit files you own. If a shared file has a bug or lacks a hook, say so in your final report (or work around it).

| file | what |
|---|---|
| `src/sim/core.js` | constants, tile ids, blueprint legend `LEG`, `compileStage` |
| `src/sim/world.js` | world state, collision, player controller, combo/fever, `stepWorld` |
| `src/sim/entities.js` | `EN[type]` definitions for every enemy/platform/hazard/trigger |
| `src/sim/bosses.js`, `src/sim/boss2.js…boss8.js` | boss framework + bosses, `ARENAS[type]` rooms |
| `src/levels/w1.js…w8.js` | the 32 stage blueprints |
| `src/gfx/themes.js` | palettes `THEMES[key]`, colour helpers `mix rgba hash2` |
| `src/gfx/view.js` | canvas, camera, `spr()` cache, `glow()`, `light()`, `shake()`, `hitstop()`, frame composition |
| `src/gfx/sky.js` | parallax backgrounds + weather/ambience per theme |
| `src/gfx/tiles.js` | terrain autotiling, decor, dynamic tiles, liquids |
| `src/gfx/objects.js` | platforms, triggers, items, goal, player shots |
| `src/gfx/foes.js` | enemies + hazards |
| `src/gfx/bossart_a.js / _b.js` | art for bosses 1-4 / 5-8 and their private hazards |
| `src/gfx/hero.js` | Cinder, skins, trails, ghost |
| `src/gfx/fx.js` | particles, combo text, event→shake/hit-stop/flash |
| `src/audio/audio.js` | Web Audio synth: music + sfx |
| `src/ui/{input,hud,screens}.js, style.css` | controls, HUD, all menus |
| `src/save.js`, `src/main.js` | persistence, game state machine, loop |

## Tools (all headless; each run < 1 min; use them constantly)
* `node tools/shot.mjs /tmp/x.png --stage 1-1 --keys "R:1,R+J:.4" --t .5` real game screenshot in emulated phone. Also
  `--at x,y` (tiles), `--pow plasma|frost|cloak|over`, `--fever`, `--god`, `--sink` (stage containing EVERY tile & entity),
  `--arena bossBramble --theme vale`, `--eval "js"` (globals at `EMBER`, internals at `EMBER._`), `--seq 4,.1`, `--dpr 3`. It prints page errors. LOOK at the PNG with the Read tool.
* `node tools/map.mjs 1-1 /tmp/m.png` entire stage in strips with column rulers.
* `node tools/solve.mjs 1-1 [--walk] [--relics]` A* over the real physics: proves completable, reports where it got stuck.
* `node tools/bossbot.mjs bossX --k 26` Monte-Carlo bot that must beat a boss. `node tools/fuzz.mjs sink|1-1` random-input torture test.
* `node tools/lint.mjs 1-1` blueprint mistakes (floating objects, bad pipe names, relic count). `node tools/softlock.mjs 1-1` wanders off the proven route and checks every spot can get back.
* `node tools/prove.mjs 1-1 [--only solve,jump,slow,fuzz,softlock,boss] [--jobs 1] [--secs 60]` the whole proof for a stage: finish without damage, 3 relics there and back, secret exit, 6% weaker jump, inputs that change only every 150 ms, random-input torture, softlock hunt, boss fight. Writes tapes to `test/tapes`. Re-run after ANY change to a stage, `src/sim` or a boss.
* `node tools/par.mjs --tapes --write` medal times from those tapes. `node tools/e2e.mjs 1-1 --html x.html` replays a tape through the real built game in Chromium, boss included.
* `node tools/ui.mjs [saves broken storage code menus shop nav map mapdesk oldsave secrets layout reach back twice charms rotate] --html x.html` taps through every menu in Chromium and attacks the save data; `node tools/ui.mjs journey 0 8 --fresh` plays the campaign from title to ending by taps, reopening the browser between calls.
* `node build.mjs /tmp/mine.html` to build elsewhere. **Never write to `embertail.html`** from an agent; write temp files under a private /tmp folder.
The machine has 4 cores shared by several workers: never run more than 2 heavy commands at once; keep commands under a minute.

## Units & simulation
World px; `T=16` per tile; y down; 120 Hz fixed step `DT`. Player hitbox 10×15. Visible area 480×216 world px (30×13.5 tiles) on the phone, 432×237 on a 16:10 laptop.
Jump: 4.2 tiles high standing, 5 sprinting; distance 6.8 tiles running, 10.2 sprinting; +3-4 with an air dash; up-dash reaches 8 tiles.
Sim code never touches DOM, `Math.random` or `Date`; use `rnd(W)`. Entities are FLAT objects (numbers/strings), because they are shallow-cloned.

World `W`: `t` (s), `time` (speedrun clock), `P` player, `ents[]`, `tiles[]`, `coins[]`, `L` (compiled level; `L.def` blueprint, `L.arena`), `combo`, `heat` 0-100
(fever meter), `fever` (s left, max 8-9), `phase` 0|1, `bloomT`, `rise` {on,y,kind}, `wall` {on,x}, `arena` 0 waiting|1 fighting|2 won, `relics` bitmask, `coinsGot`, `score`, `state` play|win.
Player `P`: `x y w h px py vx vy face ground slope wall(-1|0|1) slideT dashT dx dy pound(0|1 windup|2 falling) landT crouch swim glide hp pow(null|plasma|frost|cloak)
over(s) inv(s) st(play|dead|bubble|pipe|launch|win) sT(s in state) dashN jets ride skid`.
Entity: `t id x y w h px py vx vy dir st tm fz(frozen secs) dead aw`. Kinds: foe, plat, haz, trig, relic, item, shot, boss, deco.

### Events (`W.ev` → `FX.event(e,W)`, `Hero.event`, `HUD.event`, `AU.event`, `Input.haptic`) — fields `t,x,y` + extras
jump{hi} land{v,pound} skid wallJump{d} dash{dx,dy,air} pound poundLand{through} thud{big} bonk{hit} stroke splash{v,lava} jet glide- launch{vx,vy} load
coin{n,s:streak} box{i,item,dn} brick{how,crack} combo{n,m,kind,pts} comboEnd{n,coins} fever{on} stomp{n} kill{e,how,dir,w,h,fz} kick clank shatter{w,h,stone,rock} freeze thaw
hurt{hp|lost,src} die{src} bubble respawn power{k} powerEnd shoot{k,d} puff{k,spit} spring{hi,n} orb orbBack bloom{d} bloomEnd phase{p} tick crumble regrow
check relic{i,again} goal{h,secret} pipe{door} warped warp hop screech spit snort stone unstone rumble crush cannon{dir} laser{st} laserOff crackle
riseStart wallStart bossStart bossHit{hp} bossPhase{ph} bossDying bossDead roar

## Presentation API
All gfx draw into `g` with the transform already in world units unless noted; `V` holds the view (`V.x V.y` camera, `V.vw/V.zoom` visible width, `V.s` device px per unit, `V.t` clock,
`V.fx` 2 full |1 reduced, `V.sa` safe-area css px, `V.touch`).
* `spr(key,w,h,fn,res=1)` → cached device-resolution sprite; `put/putC(g,S,x,y,sx,sy)`. Cache anything drawn repeatedly. `glow(g,x,y,r,col,a)` additive glow; `light(x,y,r,col,a)` registers a light (darkness hole + bloom).
* `DRAW[type]=(g,e,W,x,y,t)=>{}`: x,y interpolated top-left of the hitbox. Frozen foes (`e.fz>0`) must read as encased in ice (see foes.js `foeIce`). Art may exceed the hitbox by a few px.
* `Sky.back(g,W,th,dt)` resets transform itself and paints the full screen in device px (parallax from `V.x,V.y`); `Sky.front` weather/motes/vignette; `Sky.menu(g,themeKey,t,scrollX)` for menus; `Sky.clear()` when scale changes.
* `Tiles.chunk(g,W,c0,r0,n,a,b,c,d)` paints an n×n tile block (optionally only tiles a..c, b..d) in world units; `Tiles.dynamic` animated tiles+coins; `Tiles.front` liquids, fake walls, rising magma, void wall.
* `Hero.draw(g,W,x,y,dt)`, `Hero.portrait(g,skinId,x,y,scale,t,pose)` (feet at x,y), `Hero.ghost(g,x,y)`, `Hero.event`, `Hero.reset`; `SKINS`/`TRAILS`.
* `FX.event/update(dt,W)/draw(g,layer 0 behind hero|1 front|2 above lights: text)/reset()`.
* `AU.init() resume() suspend() setMute(b) setVol(m,s) music(id) mood({fever,combo,under,paused,low,over}) sfx(name,o) event(e,W)`; music ids: title map vale cave sky forge reef clock frost void boss final win none, and boss1…boss7 (arrangements of `boss`, one per guardian; world 4 plays `boss` itself).
* `Input.init() poll() take() clear() show(bool) layout() haptic(e)`; `HUD.draw(g,W,dt) event reset`; `UI.init() go(screen,data) frame(g,dt) pause(bool) results(r) toast(msg)`.

### Performance budget (this is what makes or breaks the feel)
120 fps at ~2990×1344 device px. Main-thread frame ≤ 4 ms on desktop-class CPU for everything. So: no `shadowBlur`, no `filter`, no per-frame gradients over big areas,
no `getImageData`, no per-frame allocations in hot loops, no full-screen `lighter` fills beyond one. Pre-render to sprites/strips; ≤ 6 full-width parallax layers, each trimmed to its opaque band, far ones at half resolution.
Path-drawn (uncached) shapes are fine for ~15 on-screen characters × ~20 paths.

## Art direction
OLED-first: saturated light on deep dark; chunky rounded silhouettes readable at 5 mm tall; dark outline (theme `edge`, ~1.1 px) on gameplay objects, none on backgrounds; backgrounds lower-contrast and hazier than the play layer.
Gameplay colour code everywhere: **gold = collect, red/orange with spikes = hurts, cyan = bouncy/mobile-tech, white sparkle = secret.** Hazards must never be mistaken for scenery.
Every object breathes: idle bob, blink, squash, sway. Warm rim light from the hero's tail.

## Level authoring
A stage: `stage('1-1',{name,theme,h?,power,dark?,phase?,rise?,wall?,secretTo?,boss?,main:[seg,…],rooms:{id:{main:[seg…],theme?,dark?,fill?}},stack?})`.
`seg` = ASCII string (or `[string,{keys}]`), rows bottom-aligned & concatenated left→right (`stack:true` → segments stacked top→bottom, equal widths, for vertical stages).
Rows above a short segment are filled with `fill` ('.' or '#'). The two bottom rows must be full width; other rows are padded with air.
Keys override/define characters per segment: `{A:['plat',{dx:6,per:4}], P:['pipe',{to:'b1',name:'p1'}], B:['bossBramble'], arena:1}`.
In JS template literals a backslash slope is written `\\`.

Terrain: `#` ground `X` hard block `I` slick ice `=` one-way ledge `/` `\` 45° slopes `B` brick (break: head, pound, dash) `%` cracked wall (dash/pound/shell/plasma only) `&` fake wall (looks solid, walk through: secrets)
`^` floor spikes `v` ceiling spikes `w` water `L` lava `}` `{` conveyors `1` `2` phase blocks (alternate by `phase:{period:2}` or `phase:'jump'` → flips on every jump) `l` leaf ledge (exists only while Bloom is active) `|` boss gate `.` air
Boxes: `?` coin `M` berry-or-stage-power `5` plasma `6` frost `7` cloak `8` overdrive `9` 8-coin `h`/`H` hidden box (coin/berry) · `o` coin `$` big coin(10) `+` berry
Flow (wind/current): `u` up `,` down `)` right `(` left
Actors: `g` grub(walker) `k` roller(shell you can kick) `f` flit(flies sideways) `F` flit(up/down) `s` burr(spiky) `j` hopper `d` diver(ceiling) `a` spitter `q` ram(charger) `z` shade(petrifies when faced → platform) `x` fish `J` jelly `m` crusher(2×2, put it touching the ceiling) `K` skipper(leaps from lava)
Hazards: `R` rotating ember chain `N` saw{dx,dy,per} `V` pendulum{len} `A` cannon `Z` laser{d:'D|U|L|R',per,on,ph} `i` icicle
Platforms: `-` plat →5 tiles `!` plat ↑5 tiles, or `['plat',{n:3,dx,dy,per,ph,mode:'sin|ride|drop|loop'}]` `c` crumble (runs merge) `W` gear{r,n,sp,pw}
Helpers: `Y` spring{pw,vx0} `O` dash orb `Q` launcher{vx0,vy0,lk} `b` bud (stomp → Bloom) `T` lamp `C` checkpoint `P` pipe(2 wide; mark its LEFT column; body auto-extends down) `D` door(press up) `@` start `G` goal beacon `S` secret goal `*` Star Relic (exactly 3 per stage)
`['sign',{s:'text'}]` tutorial hint shown when near.
Rising hazard: `rise:{from:row,to:row,speed:px/s,trigger:col}` (+`vert:1` → trigger is a row, for climbs). Chasing wall: `wall:{from:col,to:col,speed,trigger:col}`.
Pipes/doors: `{to:'name'}` goes to the pipe/door with `name`. `{warp:'3-1'}` leaves the stage and unlocks it.

`fill:'#'` on a stage/room makes everything above a short segment solid (caves). `h:18` sets the minimum height. `bloom:8` = Bloom seconds. `wall.kind` 'void'|'avalanche', `rise.kind` 'magma'|'water'|'void'.

### The campaign
1 vale *Sunlit Highlands* (bloom buds, slopes, first steps) — 1-1 First Light · 1-2 Under the Hill (cave, warp room) · 1-3 Budburst Canopy · 1-4 Bramblehorn's Thicket ★bossBramble
2 cave *Glimmer Hollows* (bounce crystals in the dark) — 2-1 Crystal Chimes · 2-2 The Deep Refrain (descent) · 2-3 Echo Shafts (climb; secret→4-1) · 2-4 Geodon's Vault ★bossGeodon
3 sky *Windward Isles* (wind, updrafts, glide cloak) — 3-1 Kite Weather · 3-2 Thermals (vertical) · 3-3 The Long Gust (secret→5-1) · 3-4 Stormroost ★bossRoc
4 forge *Cindermaw Foundry* (rising magma, conveyors, crushers) — 4-1 Slag Works · 4-2 Meltdown (magma climb; secret→6-1) · 4-3 The Press Line · 4-4 Slagmaw's Crucible ★bossSlag
5 reef *Drowned Lanterns* (swimming, currents) — 5-1 Lantern Shallows · 5-2 The Undertow · 5-3 Sunken Bells (secret→7-1) · 5-4 Lady Lumen's Trench ★bossLumen
6 clock *The Haunted Hours* (gears, pendulums, tick-tock blocks, shades) — 6-1 Midnight Shift · 6-2 The Great Train (gear climb) · 6-3 Thirteen O'Clock (secret→8-1) · 6-4 The Chronarch's Face ★bossChron
7 frost *Shiverpeak* (ice, sledding, icicles) — 7-1 Black Ice · 7-2 Avalanche Run (chase) · 7-3 The Frozen Choir · 7-4 Hoarfang's Den ★bossHoar
8 void *The Obsidian Throne* (jump-swap blocks, lasers, the devouring dark) — 8-1 Shifting Stones · 8-2 The Devouring Dark (chase) · 8-3 Crown of Cinders (gauntlet) · 8-4 The Hollow King ★bossKing

# THE SECOND CAMPAIGN — 128 stages, 16 worlds, the Depths

**Ids.** `w-n`. Worlds 1-8: n 1-4 on the surface, n 5-8 are **the Depths** (basement floors, shown to players as `3-B1`…`3-B4` via `stageLabel(id)`). Worlds 9-16: n 1-8;
x-4 is a **captain** (short boss, 2-3 phases, hp 3-5), x-8 the **guardian** (full boss, hp 6-9). `STAGE_IDS` order is part of the save format: append only.
Roads (`nextOf(id)`): n-4 opens (n+1)-1 *and* n-5; 8-4 opens 9-1; 9-8 opens 10-1 … Helpers: `wOf nOf isDeep stagesIn landOf(id)→theme key WORLD_NAMES DEEP_NAMES`.

## One land, its own files (agents never touch each other's files)
| file | what |
|---|---|
| `src/sim/land09.js … land16.js` | that world's new foes `EN.x`, its captain and guardian, their `ARENAS` |
| `src/sim/deep1.js … deep8.js` | one new foe + the *awakened* guardian of each Depth |
| `src/gfx/land_<theme>.js` | palette tweaks `Object.assign(THEMES.x,{…})`, `SKYD.x SKYF.x SKYN.x SKYV.x`, `Tiles.kit.ST.x`, `Tiles.kit.INDOOR.x`, decor art in `Tiles.kit.A` |
| `src/gfx/foes_<theme>.js`, `src/gfx/boss_<theme>.js` | `DRAW[type]` for that land's foes / captain + guardian |
| `src/gfx/mechart.js` | art of hooks, rails, portals, balloons, barrels, boosters, keys, locks, braziers, bars, seals, letters, quicksand, odd gravity |
| `src/audio/songs_<name>.js` | `AUD.<id> = {…}` songs |
| `src/ui/x_<name>.js` | new screens |
| `src/levels/w01d.js …` (Depths), `w09a.js` (stages 1-4), `w09b.js` (stages 5-8) | blueprints |
| `docs/land_<key>.md` | ≤ 40-line cheat sheet of that land's foes for the level authors (options, size, how it is beaten, how it is best used) |
Files load in the order: sim core/world/entities/mech/bosses, other sim files A→Z, levels A→Z, save, themes, view, sky, tiles, objects, foes, bossart, hero, fx, then every `gfx/{land_,mechart,foes_,boss_}*.js` A→Z, audio, `audio/songs_*`, input, hud, screens, `ui/x_*`, main.
Everything is one scope: prefix every private top-level name with your theme key (`duneFoo`). Themes have `base`: a land without its own art borrows the base theme's.

## New moves & machines (`src/sim/mech.js`; each has a tiny proven room in `node tools/mech.mjs`)
| char | entity | rules |
|---|---|---|
| `e` | `hook{r:80}` | **swing hook.** In the air within 80 px (5 tiles) and below it: press Dash to latch. Left/Right pump, Up/Down shorten/lengthen, Jump lets go with a boost (about 9-10 tiles of travel, or straight to the next hook), Dash lets go and dashes. Put hooks 4-6 tiles above the ground line, 7-9 tiles apart |
| `_` `]` `[` | `rail` | **grind rail**, drawn along the bottom of the cells: `_` flat, `]` rising one tile per column, `[` falling. Neighbouring pieces join. Fall onto it to grind at 205 px/s (faster downhill, slower while holding back), Jump leaps, Dash boosts to 335 and kills, Down drops through. Also `['rail',{pts:[[0,0],[6,-3],…]}]` free polyline in tiles from the cell's bottom-left, x strictly increasing. Body needs 1 free tile above it |
| `E` | `portal{name,to,d}` | pairs. `d` = the way it faces: `R L` (stands on the wall behind it, 14×28), `U D` (lies in floor/ceiling, 28×14), or none (free-standing, you fly on as you came). Speed is kept and turned to the exit's direction (at least 330 out of a `U`) |
| `;` `:` | flow | **weak gravity** (jump 10 tiles high, float) · **upside-down gravity** (you, grubs, burrs and hoppers walk on the ceiling; controls stay as seen on screen). Whole room: `grav:'low'` or `'anti'` on the stage or room. Make zone borders vertical: full columns from floor to ceiling |
| `~` | quicksand | you sink slowly; every Jump press is a hop of ~1.5 tiles, from the surface a full jump; fully under for 1.3 s = a heart |
| `r` | `balloon{dx,per,back:3}` | pops under you: bounce (300, or 385 with Jump held = 4 tiles), refreshes the dash, comes back after 3 s |
| `y` | `barrel{a,sw,sp,v:400,ft:.16,auto,dx,dy,per}` | climb in, Jump/Dash fires. `a` degrees clockwise from straight up, `sw` sweeps ± that much, `ft` seconds of straight flight. Fires itself after 2.8 s |
| `>` `<` | `boost{v:315}` | booster pad on the floor (its cell is the air tile above the ground) |
| `n` `U` | `key`, lock tile | any key opens any connected group of `U` tiles by touch; both stay done after a fall |
| `t` `'` | `brazier{g:0,dur}`, `bars{g:0}` | light every brazier of group g (dash through, pound, plasma, volt, terra) and its bars sink for good. `dur` = burns out again after that many seconds unless all are lit |
| keys only | `seal` | stage `phase:'seal'`: dash/stomp/pound/shoot a seal to swap phase blocks `1`/`2` |
| `3` `4` `0` `"` | boxes | the new powers **volt** (chain lightning to 3 targets, also lights braziers/seals), **terra** (boulder roll .85 s: kills, breaks bricks, rolls over spikes), **tide** (bubble: swallows a foe, or a stepping bounce under your feet, one per flight), **echo** (leave an afterimage, press again within 5 s to snap back). Stage `power:` accepts them too, and so does a relic's `gate:'volt'` |
Rooms are the **sublevels**: `rooms:{b1:{name:'The Larder',theme?,dark?,grav?,fill?,stack?,h?,main:[…]}}`; the name is shown on entry. Rooms can lead to deeper rooms. `theme` may be any theme key.
`rise.kind` also `'sand'`. Letters E·M·B·E·R are placed automatically along the proven route: do not place them.
`tools/solve.mjs` plans keys, locks, braziers and bars by itself, knows portals, hooks, rails, barrels and gravity.

New player fields: `grav (1|-1) low sand hook hx hy hl ha hw rail rv roll fly et ex ey` · state `st:'barrel'` · world: `keys kg br brn glyphs ch(charms) mods`. Walkers on a ceiling have `e.up=1`.
New events: `grav{g} hook grind{d} grindOff portal{fx,fy,far} pop{c,hi,b:bubble} boost{d} key{n} unlock{cells} light{n,all} snuff barsOpen{cells} letter{i,all} zap{pts:[x,y,…],n} roll{d} echoSet echo{fx,fy} wind2`,
`phase{seal:1}`, `splash{sand:1}`, `dash{rail:1}`, `jump{swing|rail|sand}`, `load/launch{barrel:1}`, `shoot{k:'tide'}`, combo kinds `swing grind barrel pop key unlock light letter zap bubble echo over`.

**Foes with their own files.** Follow `entities.js`: flat objects, `kind:'foe'`, flags `stomp dash fire frz pts big walker`, `contact(W,e,how,P)` with how ∈ touch stomp pound dash over. Use `foeT(W,e)` for clocks so frozen foes stay put.
Set `dyn:1` when the foe moves on a clock (tells the solver that time matters). A foe must be readable half a second before it hurts, beatable or avoidable with plain run+jump, and different in *kind* from every existing one. Optional `shot(W,e,shot,P)`→1 swallows a shot.
**Bosses**: see `bosses.js` header; every hit must be earned by reading a tell, no attack may be undodgeable, `node tools/bossbot.mjs <type> --theme x --k 26` must win in 25-110 s with ≤ 2 hits for at least 3 of 4 seeds.

## What makes a good stage here (level authors)
* **One idea per stage** (listed below), taught safely → varied → combined → twisted at the end. If the idea could be cut without anyone noticing, the stage is wrong.
* Main path 130-260 columns (or a 90-150 row stack), expert time 22-60 s, plus **at least two sublevels** that matter: each 25-90 columns, its own name and look or rule, at least one of them ON the main road (enter by pipe/door/portal, come out further on). A few stages go two levels deep.
* 3 relics: one a careful player finds, one that needs skill, one that needs curiosity. A real secret in every stage (fake wall, hidden boxes, high road).
* Checkpoint every 60-90 columns and before anything nasty. No blind jumps: whatever you must land on is visible (30×13 tiles, hero at 45% of the width) before you leave the ground. No enemy within 6 tiles of a landing you cannot see.
* Coins draw the line to follow. Rows of foes set up combos. Fun first: speed, flow and little surprises rather than precision spikes. Difficulty rises slowly over worlds 9-16; the Depths are a notch harder than their surface world, never cruel.
* Margins: every required jump works with 6% less jump and with inputs changed only every 150 ms (`prove.mjs --only solve,jump,slow`).
* Use the land's new foes, but also old friends; at least 4 kinds of foe per stage.

## Campaign list
### The Depths
1 root *The Underroot* — 1-5 Rootfall (first swing hooks over the dark; Worm Gallery, Dew Cistern) · 1-6 The Larder Below (light braziers to open the badgers' stores; Seed Vault, Honey Cellar; secret→3-5) · 1-7 Taproot Climb (stacked climb around one giant root: hooks, crumble, updraft; Hollow Knot, Sap Works) · 1-8 ★bossBramble2 *Bramblehorn, Rootbound*
2 geode *Geode Heart* — 2-5 Amethyst Throat (first keys and locks; Shard Closet, Facet Hall) · 2-6 Resonance (seals flip the crystal bridges, `phase:'seal'`; Tuning Room, Overtone Well) · 2-7 The Hollow Star (weak gravity in the geode's core; Star Chamber, Splinter Orbit) · 2-8 ★bossGeodon2 *Geodon Prime*
3 storm *Eye of the Storm* — 3-5 Under the Thunderhead (balloons between gusts; Rain Barrel, Static Loft) · 3-6 Lightning Rods (rails strung between timed lasers; Capacitor, Whistling Shaft; secret→5-5) · 3-7 The Still Point (gravity turns over inside the eye; Upturned Garden, Weathervane) · 3-8 ★bossRoc2 *Rocstorm, the Eyewall*
4 magma *Magma Heart* — 4-5 Mortar Row (aimed mortars over lava; Powder Room, Shell Store) · 4-6 The Slag Railway (ore-cart rails; Switchyard, Tally House) · 4-7 Core Breach (magma climb with barrels and crumbling ledges; Vent Seven, Heat Exchanger) · 4-8 ★bossSlag2 *Slagmaw Unbound*
5 trench *Midnight Trench* — 5-5 The Drop-Off (stacked dive through crossing currents; Whale Fall, Bubble Garden) · 5-6 Angler's Dark (swim in the dark, wake lumen pods = braziers; Lure Hall, Glass Squid Grotto; secret→7-5) · 5-7 The Drowned Locks (keys behind one-way currents; Lockmaster's Cabin, Sluice) · 5-8 ★bossLumen2 *Lady Lumen's Shadow*
6 cellar *Belowstairs* — 6-5 The Servants' Stair (a house of doors that lead where they should not; Pantry, Linen Loft, Coal Hole) · 6-6 Boiler Midnight (steam updrafts on a clock between crushers; Boiler Heart, Pipe Organ) · 6-7 The Wine-Dark Vault (shades as stepping stones, keys in the dark; Cask Row, Confessional) · 6-8 ★bossChron2 *The Chronarch Unwound*
7 glacier *Glacier's Belly* — 7-5 Meltwater Run (ice slides and frozen rails at speed; Drip Hall, Sledge Shed) · 7-6 The Blue Cathedral (hooks under falling icicles; Choir Loft, Crypt of Light) · 7-7 Crevasse (stacked descent, one wall at a time; Echo Shelf, Mammoth's Rest) · 7-8 ★bossHoar2 *Hoarfang the Elder*
8 nul *The Null* — 8-5 Static (upside-down gravity meets jump-swap blocks; Dead Channel, White Noise) · 8-6 The Fold (free-standing and wall portals, space that does not add up; Inside Out, Nowhere) · 8-7 Event Horizon (the devouring dark chases you through flipping gravity; Last Light, Tidal Room) · 8-8 ★bossKing2 *The Hollow Court*
### Worlds 9-16
9 dune *Sunken Sands* — 9-1 Mirage Road (quicksand pools and boosters; Dry Well, Merchant's Cellar) · 9-2 The Buried City (pound your way down through streets; Bath House, Observatory, Lost Archive) · 9-3 Hourglass Halls (rooms that fill with sand, `rise.kind:'sand'`; Upper Bulb, Lower Bulb) · 9-4 ★capKhepra *Khepra, the Sunroller* · 9-5 Caravan in the Air (hooks under flying carpets; Rug Loft, Djinn's Bottle; secret→11-1) · 9-6 Tomb of Four Flames (hub with four trials, a brazier at the end of each; four wings) · 9-7 Sandstorm (run before the storm wall; Lee Shelter, Oasis) · 9-8 ★bossSekhara *Sekhara, the Dune Wyrm*
10 bog *Gloamcap Marsh* — 10-1 Lily Steps (sinking pads, bouncing caps; Tadpole Nursery, Reed House) · 10-2 Vineway (long swings from vine to vine; Heron's Nest, Rope Walk) · 10-3 Spore Loft (stacked climb on spore balloons and breaths of air; Gill Gallery, Dust Room) · 10-4 ★capGulp *Old Gulp* · 10-5 The Bog Below (mud, water and air in layers; Sunken Chapel, Eel Kitchen) · 10-6 Firefly Census (dark wood, wake the lantern stumps in order; Moth Attic, Glowworm Deep) · 10-7 Thornmaze (keys in a living hedge; Gardener's Shed, Rose Trap) · 10-8 ★bossMire *Mother Mire*
11 volt *Neon Arcology* — 11-1 Rooftop Express (grind rails over the city; Vent Shaft, Penthouse) · 11-2 Dynamo Block (timed dynamos = braziers with `dur`; Coil Room, Substation) · 11-3 The Freight Line (boosters, conveyors, drones; Sorting Hall, Cold Storage) · 11-4 ★capOhm *Warden Ohm* · 11-5 Maglev (one enormous rail ride with choices; Control Car, Depot) · 11-6 Server Stack (stacked climb between scanning lasers; Cooling Loop, Root Access; secret→13-1) · 11-7 Blackout (lights out: volt power shows the way; Emergency Bunker, Fuse Box) · 11-8 ★bossOracle *O.R.A.C.L.E.*
12 fair *Midnight Carnival* — 12-1 Balloon Parade (pop your way across the crowd; Ticket Booth, Float Workshop) · 12-2 Cannonball Alley (barrels that sweep, move and relay; Powder Keg, Trick Shot) · 12-3 The Ferris Climb (wheels within wheels; Gondola Nine, Engine House) · 12-4 ★capPip *Pip & Pop* · 12-5 House of Doors (funhouse of doors, wrong turns are fun; Hall of Tiny, Hall of Tilt, Backstage) · 12-6 The Coaster (rail roller coaster with drops; Loading Bay, Tunnel of Dark) · 12-7 Strongman's Stair (springs, pounds and falling weights; High Striker, Dumbbell Den) · 12-8 ★bossMirth *Maestro Mirth*
13 ink *Inkwell Library* — 13-1 First Edition (seals as stamps swap the sentences you stand on; Card Catalogue, Bindery) · 13-2 The Stacks (stacked climb on sliding shelves; Reading Nook, Dumbwaiter) · 13-3 Footnotes (a short text with six doors to tiny footnote rooms, three of them needed) · 13-4 ★capRedact *The Redactor* · 13-5 Invisible Ink (hidden boxes, fake walls and coin hints; Margin, Lemon Room; secret→15-1) · 13-6 Page Turner (jump-swap pages with rhythm; Chapter Two, Appendix) · 13-7 The Restricted Section (keys, shades and silence in the dark; Chained Books, Censor's Office) · 13-8 ★bossUnwritten *The Unwritten*
14 astral *Astral Sea* — 14-1 Moonfall Steps (weak gravity, giant leaps; Crater Cabin, Dust Sea) · 14-2 Upside Downs (floor and ceiling trade places; Attic of Gravity, Antipode) · 14-3 Comet Rail (rails between moons in weak gravity; Tail Dust, Perihelion) · 14-4 ★capSyzygy *Syzygy* · 14-5 The Orrery (ride circling planets, change gravity on the way; Mercury Room, Clockwork Sun) · 14-6 Zero Hour (weak gravity and ticking phase blocks; Airlock, Station Garden) · 14-7 The Long Fall (stacked descent where down keeps changing; Ledge of Stars, Quiet Room) · 14-8 ★bossUmbra *Umbra, the Eclipse*
15 mirror *Prism Palace* — 15-1 Through the Glass (first palace portals; Looking Room, Silver Cellar) · 15-2 Twin Halls (every hall has its upside-down twin; Hall Above, Hall Below) · 15-3 Momentum (fall in, fly out: portal flings; Drop Tower, Slingshot) · 15-4 ★capReflect *The Reflection* · 15-5 Kaleidoscope (lasers and seals; Red Facet, Blue Facet) · 15-6 Nine Mirrors (hub of nine glasses, keys and a way through; at least four rooms) · 15-7 Shatterpoint (the palace breaks behind you: crumble run, chase; Vanity, Splinter Way) · 15-8 ★bossVitrea *Queen Vitrea*
16 sun *The First Flame* — 16-1 Ember Road (hooks into rails into barrels; Cinder's Hearth, Ash Garden) · 16-2 The Kiln (rising fire, mortars and crushers; Flue, Glaze Room) · 16-3 Solar Wind (gusts, balloons and weak gravity; Sunspot, Chromosphere) · 16-4 ★capRegent *The Ash Regent* · 16-5 Corona (rails that cross from floor to ceiling; Upper Arc, Lower Arc) · 16-6 Every Lantern (four rooms from four old worlds, a brazier in each) · 16-7 The Last Mile (everything, at a run; two short breathers as rooms) · 16-8 ★bossCinderless *Cinderless, the Fire That Forgot*
