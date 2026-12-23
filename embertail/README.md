# Embertail

An original 2D action-platformer for landscape mobile Chrome, tuned for the Pixel 8 Pro. You play Cinder, the last living ember, across 8 worlds and 32 stages, with a multi-phase boss at the end of each world.

**Play:** open `embertail.html`. It is one self-contained file: no network, no assets, no install.

## Controls

| | Touch | Keyboard | Gamepad |
|---|---|---|---|
| Move, swim, climb into doors and pipes | D-pad or floating stick | Arrows / WASD | Stick / D-pad |
| Jump, wall-jump, swim stroke (hold = higher) | Jump | Z / Space | A |
| Tap = dash in 8 directions, hold = sprint | Dash | X / Shift | X or RB |
| Use the power you carry | Power | C | Y |
| Ground-pound (in the air), slide (on a slope) | Down | Down | Down |
| Pause | Pause button | Esc | Start |
| Mute | Speaker button | M | |

Button size, opacity, position, Jump and Dash swapped, sprint lock, haptics, picture quality and assist options are in Settings.

## Saving

Progress is written to `localStorage` as you play: at every lantern, relic and finished stage, and with every purchase and setting. Browsers keep a separate save for each place the file is opened from, so use **Settings → Save code** to back up a journey or move it.

A web address is the best place to play from. A page opened straight from the phone's Downloads may be given no storage at all. The game then says so on the title screen, keeps the journey in that tab's address (it survives a reload, not closing the tab) and asks you to copy a save code.

## Working on it

```
node build.mjs                    # src/ → embertail.html
node tools/prove.mjs              # prove every stage and boss on the real physics (about 15 minutes; add ids to narrow it)
node tools/par.mjs --tapes --write  # medal times from the recorded solutions
node tools/e2e.mjs                # replay the solutions through the built game in Chromium
node tools/shot.mjs x.png --stage 3-2 --at 20,60   # screenshot any spot
node tools/map.mjs 3-2 x.png      # a whole stage as one picture
```

`DESIGN.md` holds the full contract: physics numbers, blueprint legend, events, art direction and the campaign plan. The simulation in `src/sim` and `src/levels` never touches the DOM, which is what lets the tools and the game run exactly the same code.
