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

Button size, opacity, position, swapped sides, sprint lock, haptics, picture quality and assist options are in Settings.

## Saving

Progress is written to `localStorage` the moment it changes. Browsers keep a separate save for each place the file is opened from, so use **Settings → Save code** to back up a journey or move it.

## Working on it

```
node build.mjs                    # src/ → embertail.html
node tools/solve.mjs 3-2 --relics # prove a stage: finish, relics, secret exit (real physics, no damage)
node tools/bossbot.mjs bossRoc    # prove a boss can be beaten
node tools/softlock.mjs 3-2       # look for places you could get stuck
node tools/fuzz.mjs               # random input against the collision code
node tools/lint.mjs               # blueprint mistakes
node tools/par.mjs --write        # solve everything, write tapes and medal times
node tools/e2e.mjs                # replay those tapes through the built game in Chromium
```

`DESIGN.md` holds the full contract: physics numbers, blueprint legend, events, art direction and the campaign plan. The simulation in `src/sim` and `src/levels` never touches the DOM, which is what lets the tools and the game run exactly the same code.
