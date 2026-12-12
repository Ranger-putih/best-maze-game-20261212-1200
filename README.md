# Lentera Bambu — Lantern Maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Ranger-putih/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Ranger-putih/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

An original maze game set in a bamboo garden at night. You carry a paper
lantern through three growing mazes: the map fills in as you explore,
fireflies refill your lantern oil (let it run dry and the dark closes in),
and from the second night a brass key hidden in a dead end opens the red
bamboo gate guarding the glowing EXIT. Every run is timed and every step
is counted, with a star rating at each gate.

## How to play

- **WASD / arrow keys** — walk (hold to keep walking)
- **Click a corridor** — walk there along the open route
- **Enter** — start / next night / play again
- **R** — restart the night, **M** — sound on/off

## What is in the game

- Three seeded bamboo mazes (15×11, 19×13, 23×15) carved by a recursive
  backtracker with braided loops, so wrong turns circle back
- A map that fills in cell by cell as the lantern reveals it, with your
  trail, fireflies, key, gate and the EXIT star
- Lantern oil that drains as the clock runs; catching fireflies in the
  dead ends refills it and widens your pool of light
- A locked red gate on the true route from Night 2, and the brass key
  hidden off-route — the detour is part of the run
- Timed, step-counted runs with a 1–3 star rating and a dawn finish screen
- Synthesised sound (steps, fireflies, key, gate, exit), no audio files

## Run it locally

```sh
node serve.ts
# open http://localhost:8080
```

No external libraries and no network requests — everything is static files
under `game/`, drawn with canvas. `?selftest=1` solves all three nights
through the real rules and reports the result in the page title.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — levels, numbers and colours
- `game/src/maze.js` — maze generation and route-finding
- `game/src/world.js` — the run: oil, key, gate, fireflies, timing, stars
- `game/src/render.js` — the night garden: bamboo walls, lantern light, EXIT gate
- `game/src/hud.js` — the filling map, counters, oil bar and panels
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised sounds
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot and the frame loop
- `main.ts` — the make.fun hand-in program
- `serve.ts` — a tiny local static server
