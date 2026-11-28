# Bloomhollow Apiary

Bloomhollow Apiary is a living 2D beehive garden that you open in a browser and watch. A colony of honeybees lives in a painted storybook garden. Scouts find flowers and dance to recruit nest-mates. Foragers fly out, sip nectar and gather pollen, then come home and unload. House bees ripen the nectar into honey, draw new comb and raise brood. Days turn into nights and the weather changes. Villagers go about their errands, and the beekeeper comes by to look after the hive.

**To run it, open `index.html` in a browser.** It is one self-contained file: no server, no network access and no dependencies.

## Browser requirements

- A current desktop or mobile browser: Chrome, Edge, Firefox or Safari.
- JavaScript, Canvas 2D and pointer events (mouse, pen or touch).
- Sound is optional. It needs Web Audio and starts only when you press the speaker button.
- Your settings (panels, journal, chart tab, graphics quality) are kept in `localStorage` when the browser allows it. The page works without it.
- A phone works too. At 860 px wide or less the colony panel becomes a bottom sheet and the toolbar moves to the bottom.

## When it opens

The page opens on the whole garden for two or three seconds while the loading screen fades. Then the camera glides down to the apiary, the home view, with the hive in the middle of the space the panels leave free. Clicking, dragging, scrolling or using the camera keys during the glide takes over from it.

Press `0` (or `Home`), or the map button in the toolbar, to switch between the apiary and the whole garden. Add `?intro=0` to the URL to start straight at the apiary. The opening is also skipped when your system asks for reduced motion.

## What you are looking at

- **The garden.** Flower beds round the hive, a lavender field, sunflowers, poppies, a clover lawn, meadows, an orchard in blossom and cottage gardens. There are also woods, a pond with lilies and a jetty, streams with bridges, and a small village with cottages, a bakery, a barn, a windmill and a market square.
- **The hive.** The hero of the garden, ringed by low lavender and catmint with a woven wattle windbreak behind it. The *Inside the hive* panel shows a live frame of comb, cell by cell. Open it full size (click the panel or press `H`) to browse every frame. There you can see eggs, larvae, capped brood, pollen, ripening nectar and capped honey, the queen laying, and foragers waggle-dancing. As the comb fills, the colony gets honey supers on top. You can harvest capped honey from the full-size view.
- **The bees.** Every forager is an individual with her own name, age, energy, crop load, memory and favourite flowers. Click a bee to follow her. A trip goes like this:
  1. She takes off from the landing board.
  2. She flies to a remembered patch, follows a dance, or scouts for something new.
  3. She hovers and sips from flower to flower.
  4. She flies home and lands on the board.
  5. She unloads, and dances if the find was good.
- **The flowers.** Each plant has its own nectar and pollen. Bees drain it and it refills over a few hours. Species open at different hours and run their own bloom cycles (in bud, in bloom, fading, gone to seed, regrowing). Rain closes flowers and dilutes nectar.
- **The world.** The sun crosses the top of the map and casts shadows toward you. Dawn mist, clouds, rain, storms with lightning, fog and rainbows come and go. Lamps and windows light up at dusk, and fireflies come out at night. Sound is procedural and off by default.
- **The village.** Six villagers keep their own routines. One of them, Bram the beekeeper, lives by the apiary shed and visits the hive. There are also a cat, ducks, robins, butterflies and dragonflies. Click a villager or creature to see what they are doing and follow them. Click a house, the shed, the bakery, a tree or another landmark to get a card for that place. House cards list who lives there and what they are doing now, with a *Find* button for each resident.

## Controls

| Action | Mouse / touch | Keyboard |
|---|---|---|
| Pan | drag | arrow keys / WASD |
| Zoom | wheel, pinch, double-click (Shift + double-click zooms out) | `+` / `−` |
| Apiary ⇄ whole garden | map button in the toolbar | `0` / `Home` |
| Pause / play | play button on the clock card | `Space` |
| Speed ½× … 16× | speed buttons | `1`–`6`, `[` `]` slower / faster |
| Skip to morning | sunrise button next to the speeds | |
| Inspect a bee, flower, the hive, a villager, a creature or a place | click / tap it | |
| Follow a random bee, or stop | target button | `F` |
| Look inside the hive (comb view) | expand button or the *Inside the hive* panel | `H` (again to close) |
| Nectar map / bee trails / bed labels | toolbar toggles | `N` / `T` / `L` |
| Plant flowers | seedling button, pick a flower, then click the grass | `P` |
| Weather (auto, or hold one) | weather menu in the toolbar | |
| Sound on / off | speaker button | `M` |
| Show / hide the colony panel | chevron on the panel | `I` |
| Open / close the journal | click the journal line, or its arrow | `J` |
| New garden (asks first) | seed button | |
| Help and graphics quality | `?` button | `?` |
| Close, deselect, stop following | | `Esc` |

`Esc` closes one thing at a time: a menu, then a dialog, then plant mode, then following, then the selection. While a dialog is open, the world ignores the camera keys.

**Skip to morning** fast-forwards behind a short "the night passes…" screen and lands at 06:20, when the first foragers lift off. In the daytime it is labelled *Skip to tomorrow morning*.

## The clock card and the colony panel

The clock card shows the day, the time of day (dawn, morning, midday, afternoon, evening, dusk, night), the clock, the weather and the forecast. When your device cannot keep up with the chosen speed (2× and above), a small *running N×* chip appears next to the clock and shows the speed you are actually getting.

The colony panel shows:

| Stat | What it shows |
|---|---|
| Honey stores | grams of honey, with today's gain or days of food left |
| Population | house bees and foragers |
| Foragers out | how many are outside, and whether they are flying out, scouting, foraging or heading home |
| Status line | what the colony is doing right now |
| Nectar gathered today | what the foragers have sipped today, and how much is still on the way home |
| Cells drawn | comb built so far, with a bar for the brood box and each super |
| Nectar ripening, brood, pollen stored | the hive's internals |
| Nectar near the hive | nectar left in the beds within easy reach, with a tick for the whole garden |
| Trends | charts of honey, bees and flowers over the days |
| Inside the hive | the live comb frame |

## The journal and notices

The *Garden journal* records discoveries, dances, births, weather, the beekeeper's visits and milestones. It starts collapsed to a one-line ticker that shows the newest entry. Click it or press `J` to open the full list, which has *All*, *Stories*, *Colony* and *Weather* filters. Routine colony bookkeeping is folded into one line per three in-game hours.

Short notices appear for a few seconds above the journal, at most two at a time (one on a phone while a card is open). Anything worth keeping is also written to the journal.

## How the colony grows

The garden starts on day 1 at 06:18, at sunrise, with the first foragers already lifting off. The first nectar is home within a few seconds. Roughly what follows, on fair weather:

- **Day 1.** New comb is drawn the same day.
- **Day 2.** The first honey super goes on.
- **Days 5–7.** The second super.
- **Days 10–12.** The third super.
- **From day 6.** The population settles at about 270–320 bees.
- **Around day 20.** Every cell is drawn and the supers are mostly sealed honey (around 33–35 g in the stores). Bram walks over on his own and harvests about 27 g. You can also harvest yourself from the comb view.

Honey milestones arrive about once a day. A trip to a nearby bed and back, including the dance, takes about 20–25 real seconds at 1×. The far beds take about three in-game hours. Foragers remember when their flowers open: on a fair morning they wait in the hive and leave just before. Rain and cold keep them home, and a long wet spell eats into the stores. The colony survives five days of rain and rebuilds afterwards.

If nobody harvests, the hive becomes honey-bound. The status line says *Honey-bound — harvest the supers to make room*, most nectar foragers stay in, and traffic drops. After a harvest they go out again, and the honey milestones read *Honey stores are back up to X g since the harvest* until the stores pass their old peak.

These numbers come from 20-day test runs on several seeds; weather makes every run a little different.

## Simulation notes

- **Time.** At 1×, 10 real seconds are one in-game hour, so a day lasts 4 minutes.
- **Speeds.** Each frame, the simulation owes the time since the last frame (at most 0.25 s) times the speed. It spends that in equal sub-steps of at most `BH.MAX_STEP` (1/30 sim s), within a budget of 240 steps or about 20 ms of work per frame. Up to half a second of backlog carries over to later frames. If the machine still can't keep up, the garden runs slower than chosen and the clock card shows *running N×*. Wing beats, swaying and other motion run at most 2× real time, so 16× stays calm.
- **Repeatable runs.** Real-time play depends on the frame rate, so two runs never match step for step. `BH.debug.fastForward` and `BH.debug.advanceToHour` always use fixed `MAX_STEP` steps, so they are the way to get repeatable tests. Some cosmetic details use `Math.random`, so even those runs can differ slightly.
- **Units.** Bees carry milligrams and the hive stores grams. The colony is small, a few hundred bees, so one bee stays easy to follow. Up to 240 foragers are drawn as individuals; any beyond that are counted but not drawn.
- **Seeds.** The garden and the colony come from a seed. Without one you get the default seed, 20261127, which is the hand-composed garden. Add `?seed=N` to the URL, or press *New garden*, for a genuinely different one. About half of the seeds mirror the whole garden east to west, and every seed except the default also swaps the plantings of the four beds round the hive, the wildflower mixes of the smaller meadows, and the cottages' roofs, walls and timbering.
- **Graphics quality.** By default a governor watches the frame rate. If it stays well below smooth (under about 36 fps) for a few seconds, it steps down one level, and it steps back up when there is headroom again. *Medium* caps the canvas resolution at 1.5× and drops the vignette, the grey-sky colour wash and cloud shadows; trees only sway where it shows. *Low* caps it at 1× and also drops pollen motes, the evening sun glow and half the rain streaks, and draws flowers from cached strips up to a closer zoom. To pick a level yourself, use *Graphics quality* (Auto / High / Medium / Low) in Help; it is remembered. A `?quality=` URL setting wins over the saved choice.

## URL options

| Option | Effect |
|---|---|
| `?seed=N` | garden seed (default 20261127, the hand-composed garden) |
| `?intro=0` | skip the opening shot and start at the apiary |
| `?quality=high\|medium\|low\|auto` | pin the graphics quality, or let the governor choose (`auto`, the default) |
| `?real=a,b` | `dev.html` only: real modules for these, stubs for the rest |
| `?stub=a,b` | `dev.html` only: stubs for these modules |

## Project layout

```
index.html            built, self-contained page (open this)
dev.html              development page that loads src/*.js directly; the single source of the module order
src/core.js           BH namespace: math, RNG, noise, colour, geometry, sprite cache, events, clock
src/layout.js         garden composition (paths, beds, village, water, trees, props) and seed variations
src/world.js          ground tiles, trees, houses, props, fences, cast shadows, lamps and windows
src/environment.js    sun, moon, weather, wind, temperature, colour grading, mist, rain, fireflies
src/flowers.js        plants, nectar and pollen, bloom cycles, nectar map, planting
src/hive.js           hive art, comb cells, colony model (queen, brood, honey, wax, supers), comb view
src/bees.js           forager agents: flight, foraging, memory, dances, sheltering, life cycle
src/life.js           villagers, beekeeper, cat, ducks, robins, butterflies, dragonflies, birds, moths
src/audio.js          procedural WebAudio soundscape
src/ui.js, style.css  clock card, toolbar, colony panel, charts, inspector cards, journal, comb view, help
src/main.js           canvas, camera, input, simulation loop, render pipeline, quality governor, debug API
src/stubs/*.js        minimal reference implementations of the module contracts
docs/ARCHITECTURE.md  module contracts, render pipeline, timing, budgets
docs/ART.md           art direction
tools/build.mjs       inlines everything into index.html
tools/shot.mjs        headless Playwright driver for screenshots, perf and scripted checks
```

## Development

- **Edit and view.** Edit files in `src/` and open `dev.html`. Add `?real=bees` to load only the real bees module with stubs for the rest, or `?stub=life` to stub a single module.
- **Build.** Run `node tools/build.mjs`. It reads the module order from `dev.html`, syntax-checks every script and writes `index.html`. Add `--check` to boot the built page headlessly and fail on any error, and `--out <file>` to write somewhere else.
- **Keep index.html current.** `index.html` is what people open, and it does not update itself. After changing anything in `src/`, run `node tools/build.mjs --check` and commit `index.html` together with the sources.
- **Headless checks.** These need Playwright. Tests start at the apiary (`?intro=0`) and pin quality to high unless you pass `--intro` or `--quality auto`. `--strict` exits with an error on any console, page or module error. For example:
  ```
  node tools/shot.mjs --strict --step advance:10 --step hive:3 --step wait:1500 --step shot:shots/hive.png --step perf:2000
  ```
  Read the header of `tools/shot.mjs` for every option and step.

## Debug API

Everything lives on the global `BH` object, so you can use it from the browser console.

**Time and stats (`BH.debug`)**
- `BH.debug.stats()`: sim, hive, bees, flowers, weather, camera, quality, sprite cache and perf in one object.
- `BH.debug.setHour(h)`: jump the clock forward to hour `h` without simulating the time in between.
- `BH.debug.advanceToHour(h)`: simulate until the clock next reads `h` (calling it again advances a full day).
- `BH.debug.fastForward(simSeconds)`: simulate that many sim seconds at once.
- `BH.debug.setSpeed(s)`, `BH.debug.pause()`, `BH.debug.resume()`.
- `BH.debug.focus(x, y, zoom)`, `BH.debug.focusHive(zoom = 2.5)`: move the camera at once.
- `BH.debug.errors`: module errors caught so far.
- `BH.debug.timings`: average JS milliseconds per call (`'Mod.fn'`; sim updates per sub-step) and per frame (`'sim:Mod.update'`, `'drawables'`).
- `BH.debug.perf`: `fps`, `frameMs`, `simMs`, `renderMs`, `steps`, `renders` (world redraws per second), `effectiveSpeed`, `quality`, `frameIntervalMs`.

**Simulation**
- `BH.sim.time`, `.day`, `.hour`, `.speed`, `.paused`, and `BH.sim.effectiveSpeed` (the speed actually achieved over about the last second).
- `BH.setSpeed(s)`, `BH.setPaused(bool)`, `BH.togglePause()`, `BH.fastForward(simSeconds)`.
- `BH.history.samples`: one sample every 5 sim seconds (the last 600), used by the charts.

**Camera (`BH.camera`)**
- `home(dur)`, `overview(dur)`, `toggleView()`: fly to the apiary, the whole garden, or the other one.
- `view`: `'home'`, `'overview'`, or `null` once you have moved the camera yourself.
- `homeFrame()`, `overviewFrame()`: where those views would put the camera, as `{x, y, z}`.
- `retarget(dur)`: re-frame the current view (a glide already under way just lands on the new spot).
- `halt()`: stop a glide where it is. `skipIntro()`: jump to the end of the opening.
- `focus(x, y, zoom, dur)`, `follow(obj | null, zoom)`, `following`, `zoomAt(factor, sx, sy)`, `panBy(dx, dy)`, `reset(instant)` (the same as home).

**Rendering and quality**
- `BH.requestRender()`: ask for a redraw on the next frame (the world is not redrawn while paused and idle).
- `BH.quality.level` (0 high, 1 medium, 2 low), `BH.quality.auto`, `BH.quality.set(level | 'high' | 'medium' | 'low' | 'auto')`.
- `BH.sprites.stats()`: the sprite cache's size, memory, hits, misses and evictions.

**Modules**
- `BH.Env.setWeather('clear' | 'partly' | 'overcast' | 'rain' | 'storm' | 'fog' | 'auto')`, `BH.Env.triggerLightning(intensity)`.
- `BH.Hive.stats()`, `BH.Hive.status()`, `BH.Hive.addSuper()`, `BH.Hive.harvestReady()`, `BH.Hive.harvest()`.
- `BH.Bees.counts()`, `BH.Bees.info(bee)`, `BH.Bees.health()`, `BH.Bees.colony`.
- `BH.Flowers.stats()`, `BH.World.stats()`.
- `BH.Life.debug.nav = true` draws the villagers' walk graph; `BH.Life.debug.flock()` sends a flock of birds over.
- `BH.UI.skipToMorning()`, `BH.UI.toggleView()`, `BH.UI.openHive()`, `BH.UI.openHelp()`, `BH.UI.setOverlay('nectar' | 'trails' | 'labels', on)`, `BH.UI.followRandomBee()`.
