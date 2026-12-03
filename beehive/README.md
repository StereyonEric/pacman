# Hive Meadow

A standalone, animated 2D beehive ecosystem. Open `index.html` in any modern browser; there is no build step, server or external dependency.

## What happens

- **A living garden.** Six flower species open at dawn and close at dusk, sway in the wind and regrow nectar in daylight. There are trees, hedges, a stone path, a little village with lit windows at night, and a well.
- **A working colony.** Thirty independent worker bees rest inside the hive, pick the flowers worth visiting (nectar, bloom and distance, with a habit of sticking to the species that worked last time), gather nectar, fly home and unload it into the comb.
- **Honey takes time.** Each deposit fills comb cells from the centre outwards. Once every cell is capped, surplus honey goes into jars.
- **Weather and time.** Clear, cloudy and rainy spells change the light, clouds and rain. Bees will not forage in the rain or at night, and the flowers regrow more slowly under cloud.

## Controls

| Action | Control |
| --- | --- |
| Pause / play | Space, or the Pause button |
| Speed | 1, 2, 3 keys, or the 1× 2× 4× buttons |
| Time of day | Time slider |
| Weather | Auto, Clear, Cloudy, Rain |
| Bee names and states | L, or Labels |
| Hide the panels | H, or Hide UI |
| Inspect a bee | Click it |
| New colony | Reset (clears saved honey) |

Honey and totals are saved in the browser's `localStorage` and survive reloads.

## Files

- `index.html`: page structure
- `css/style.css`: interface styling
- `js/util.js`: helpers, seeded RNG, safe storage
- `js/world.js`: garden layout and cached static scenery
- `js/env.js`: sky, sun, moon, stars, clouds, lighting, rain, fireflies, butterflies
- `js/hive.js`: hive body and honeycomb
- `js/flowers.js`: flower rendering
- `js/bees.js`: bee behaviour state machine and sprites
- `js/sim.js`: clock, weather, nectar, honey and event log
- `js/ui.js`: HUD, sparkline, inspector and shortcuts
- `js/main.js`: boot, resize, render order and loop
