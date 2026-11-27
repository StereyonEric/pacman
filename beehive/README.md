# Bloomhollow Apiary

Bloomhollow Apiary is a living 2D beehive garden that you open in a browser and watch. A colony of honeybees lives in a painted storybook garden. Scouts find flowers and dance to recruit nest-mates. Foragers fly out, sip nectar and gather pollen, then come home and unload. House bees ripen the nectar into honey, draw new comb and raise brood. Days turn into nights and the weather changes. Villagers go about their errands, and the beekeeper comes by to check on the hive.

**To run it, open `index.html` in a modern browser** (Chrome, Edge, Firefox or Safari). It is one self-contained file with no network access, no server and no dependencies.

## What you are looking at

- **The garden.** Flower beds around the hive, a lavender field, sunflowers, poppies, a clover lawn, meadows, an orchard in blossom and cottage gardens. There are also woods, a pond with lilies and a jetty, streams with bridges, and a small village with cottages, a bakery, a barn, a windmill and a market square.
- **The hive.** The hero of the garden. Its windowed side panel shows honeycomb. The *Inside the hive* panel shows a live frame of comb, cell by cell. Open it full-size (the expand button or `H`) to browse every frame. There you can see eggs, larvae, capped brood, pollen, ripening nectar and capped honey, the queen laying, and foragers waggle-dancing. When the brood box fills up, the colony gets honey supers.
- **The bees.** Every bee is an individual agent with her own age, energy, crop load, memory and favourite flowers. Click a bee to follow her. A trip typically goes like this:
  1. She takes off from the landing board.
  2. She flies to a remembered patch or scouts for a new one.
  3. She hovers and sips from flower to flower.
  4. She flies home and lands on the board.
  5. She unloads, and dances if the find was good.
- **The flowers.** Each plant has its own nectar and pollen that bees drain and that refill over time. Species open at different hours and run their own bloom cycles (bud, bloom, fade, seed, regrow). Rain closes flowers and dilutes nectar.
- **The world.** The sun and moon move across the sky and cast shadows. Dawn mist, clouds, rain, storms with lightning, fog and rainbows come and go. Lamps and windows light up at dusk, and fireflies come out at night. Villagers, the beekeeper, a cat, ducks, robins, butterflies and dragonflies go about their day. Sound is optional, procedural and off by default.

## Controls

| Action | Mouse / touch | Keyboard |
|---|---|---|
| Pan | drag | arrow keys / WASD |
| Zoom | wheel, pinch, double-click | `+` / `−` |
| Reset view | | `0` / `Home` |
| Pause / resume | ⏯ button | `Space` |
| Speed ½× … 16× | speed buttons | `1`–`6`, `[` `]` |
| Skip to dawn | sunrise button | |
| Inspect a bee, flower, hive, villager or house | click it | |
| Follow a random bee | target button | `F` |
| Open the hive (comb view) | expand button on *Inside the hive* | `H` |
| Nectar map / bee trails / labels | toolbar toggles | `N` / `T` / `L` |
| Plant flowers | seedling button, then click the grass | `P` |
| Weather (auto or forced) | weather menu in the toolbar | |
| Sound on/off | speaker button | `M` |
| Show/hide statistics / journal | panel buttons | `I` / `J` |
| Help | `?` button | `?` |
| Close / deselect / stop following | | `Esc` |

The clock card shows the day, the time, the weather and the forecast. *The colony* panel shows the stats below.

| Stat | What it shows |
|---|---|
| Honey stores | grams, and days of food left |
| Population | house bees and foragers |
| Foragers out | how many foragers are outside |
| Colony status | what the colony is doing right now |
| Hive internals | nectar ripening, pollen, comb built, capped cells, brood and today's nectar |
| Garden nectar | nectar left across all flowers |
| Trends | charts of honey, bees and flowers over the days |

The *Garden journal* records discoveries, dances, births, weather and milestones.

## Simulation notes

- **Time.** 10 real seconds equal one in-game hour at 1×, so a day lasts 4 minutes. Higher speeds are simulated exactly with fixed sub-steps; animation stays calm.
- **Units.** Bees carry milligrams. The hive stores grams. The colony is small, a few hundred bees, so one bee stays easy to follow.
- **Seeding.** The garden is generated deterministically from a seed. Add `?seed=123` to the URL for a different garden.

## Project layout

```
index.html            built, self-contained page (open this)
dev.html              development page that loads src/*.js directly
src/core.js           BH namespace: math, RNG, noise, colour, geometry, sprite cache, events, clock
src/layout.js         procedural garden composition (paths, beds, village, water, trees, props)
src/world.js          ground tiles, trees, houses, props, cast shadows, lamps and windows
src/environment.js    sun, moon, weather, wind, lighting, mist, rain, fireflies
src/flowers.js        plants, nectar and pollen, bloom cycles, nectar map, planting
src/hive.js           hive art, comb cells, colony model (queen, brood, honey, wax), comb view
src/bees.js           bee agents: flight, foraging, memory, dances, sheltering, life cycle
src/life.js           villagers, beekeeper, cat, ducks, birds, butterflies, dragonflies
src/audio.js          procedural WebAudio soundscape
src/ui.js, style.css  HUD, colony panel, charts, inspector, journal, comb view, help
src/main.js           loop, fixed-step simulation, camera, input, history, debug API
src/stubs/*.js        minimal reference implementations of every module contract
docs/ARCHITECTURE.md  module contracts, render pipeline, performance budgets
docs/ART.md           art direction
tools/build.mjs       inlines everything into index.html (node tools/build.mjs)
tools/shot.mjs        headless Playwright driver for screenshots, perf and scripted checks
```

## Development

- **Edit and view.** Edit files in `src/` and open `dev.html`. Add `?real=bees` to load only the real bees module, with stubs for the rest, or `?stub=life` to stub a single module.
- **Build.** Run `node tools/build.mjs`, which syntax-checks every script and writes `index.html`.
- **Headless checks.** These need Playwright. For example:
  ```
  node tools/shot.mjs --page index.html --step advance:10 --step hive:3 --step wait:1500 --step shot:shots/hive.png --step perf:2000
  ```
- **Debug API.** Use these in the browser console:
  - `BH.debug.stats()`
  - `BH.debug.setHour(h)`
  - `BH.debug.advanceToHour(h)`
  - `BH.debug.fastForward(simSeconds)`
  - `BH.debug.focusHive(zoom)`
  - `BH.debug.errors`
  - `BH.debug.timings` (per-module time in milliseconds)
  - `BH.Env.setWeather('storm' | 'rain' | 'clear' | … | 'auto')`
