# Embertail

An original 2D action-platformer for landscape mobile Chrome, tuned for the Pixel 8 Pro and just as happy on a laptop. You play Cinder, the last living ember, a fire-tailed fox who carries one spark through **128 stages in 16 worlds**.

- **Worlds 1 to 8** have four stages above ground and four more in the **Depths** beneath them. **Worlds 9 to 16** have eight stages each.
- Every stage has its own idea, and there are 244 named rooms, caves and side worlds behind doors, pipes and mirrors.
- **32 boss fights**: a guardian for each world, one more in every Depths, and a captain halfway through worlds 9 to 16.
- Lanterns save your place, and nothing can hurt you while you rest in their light.
- 384 Star Relics, 12 secret exits, 5 letters to collect in every stage, medal times and your own ghost to race.
- Eight powers, swing hooks, grind rails, barrels, balloons, mirrors that carry your speed, upside-down and moon gravity, snowballs, rising magma, sun and moon blocks.
- 14 charms to wear, feats to earn, 33 skins and 20 trails.
- Three side modes: **Endless Ember** (how far can you run?), the **Daily Trial** (one stage, one twist, the same for everybody) and **Boss Rush**.

**Play:** open `embertail.html`. It is one self-contained file: no network, no assets, no install.

## Controls

| | Touch | Keyboard | Gamepad |
|---|---|---|---|
| Move, swim, climb into doors and pipes | D-pad or floating stick | Arrows / WASD | Stick / D-pad |
| Jump, wall-jump, swim stroke (hold = higher) | Jump | Space / Z / K | A |
| Tap = dash in 8 directions, hold = sprint, near a hook = swing | Dash | X / J / Shift | X or RB |
| Use the power you carry | Power | C / L / F | Y |
| Ground-pound (in the air), slide (on a slope) | Down | Down | Down |
| Pause | Pause button | Esc / P | Start |
| Back to the last lantern, fullscreen, mute | on screen | hold R, G, M | |

Every key can be moved in **Settings → Controls**. Button size, opacity, position, Jump and Dash swapped, sprint lock, haptics, picture quality and assist options are in Settings too.

## Saving

Progress is written to `localStorage` as you play: at every lantern, relic and finished stage, and with every purchase and setting. A save from the first, 32-stage version opens as it is. Browsers keep a separate save for each place the file is opened from, so use **Settings → Save code** to back up a journey or move it.

A web address is the best place to play from. A page opened straight from the phone's Downloads may be given no storage at all. The game then says so on the title screen, keeps the journey in that tab's address (it survives a reload, not closing the tab) and asks you to copy a save code.

## Working on it

```
node build.mjs                         # src/ → embertail.html
node tools/prove.mjs                   # prove every stage and boss on the real physics (hours for all 128; add ids to narrow it)
node tools/par.mjs --tapes --write     # medal times from the recorded solutions (--letters places the letters)
node tools/endless.mjs                 # prove the pieces of the endless run (--daily: which stage allows which daily twist)
node tools/e2e.mjs --size laptop       # replay the solutions through the built game in Chromium
node tools/ui.mjs                      # menus, layouts and navigation
node tools/migrate.mjs                 # saves of the released version in the new one
node tools/clumsy.mjs 9-1              # how a late, slipping player fares in a stage (tools/human.mjs: in a boss fight)
node tools/perf.mjs start              # start-up time and memory (tools/draw.mjs: what a frame paints)
node tools/song.mjs --check            # the music
node tools/shot.mjs x.png --stage 3-2 --at 20,60   # screenshot any spot
node tools/map.mjs 3-2 x.png           # a whole stage as one picture
```

`DESIGN.md` holds the full contract: physics numbers, blueprint legend, machines, events, art direction and the campaign plan; `docs/` describes each land and the music. The simulation in `src/sim` and `src/levels` never touches the DOM, which is what lets the tools and the game run exactly the same code.
