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
* `node tools/ui.mjs [saves broken code menus shop nav secrets layout] --html x.html` taps through every menu in Chromium and attacks the save data; `node tools/ui.mjs journey 0 8 --fresh` plays the campaign from title to ending by taps, reopening the browser between calls.
* `node build.mjs /tmp/mine.html` to build elsewhere. **Never write to `embertail.html`** from an agent; write temp files under a private /tmp folder.
The machine has 4 cores shared by several workers: never run more than 2 heavy commands at once; keep commands under a minute.

## Units & simulation
World px; `T=16` per tile; y down; 120 Hz fixed step `DT`. Player hitbox 10×15. Visible area 480×216 world px (30×13.5 tiles) on the phone.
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
