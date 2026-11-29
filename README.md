# Gravity Yard — Physics Sandbox

[![Competition](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Tenguu0/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Tenguu0/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

An original 2D physics sandbox game for the [make.fun bounty](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
([leaderboard](https://make.fun/c/best-physics-sandbox-game-20261129-0300)). Vanilla JavaScript + canvas,
zero network, keyboard + mouse. Build with beams, crates, balls, wheels, ropes, springs and anchors —
then test the build until it breaks.

## How to play

Serve `game/` with any static server and open `index.html` in a desktop browser:

```sh
cd game && python3 -m http.server 8080
```

- **Mouse:** click to place the selected part; Grab tool (G) drags parts; right-click deletes.
- **Keys:** `1–7` select a part, `R` rotate, `Space` pause, `C` clear, `V` gravity on/off,
  `W` wind, `X` boom at the cursor, `B` bomb tool, `F` free build, `T` tower challenge,
  `Enter` rolls the test ball in Bridge mode.

## Modes

- **Free Build** — an open yard: build anything, blow it up, build it better.
- **Bridge the Gap** — span the canyon so the test ball rolls to the far cliff. Score 500 on a crossing.
- **Tower Up** — stack parts as high as you can; height is your score, 300px wins.

The HUD shows FPS, part count, score, best height and a live stability meter (100% = calm,
dropping fast when beams strain and snap). A snapped beam costs 25 points in challenge modes.

## How it works (source outline)

| File | One job |
| --- | --- |
| `game/src/physics-engine.js` | Verlet particles, distance constraints, ground collision, explosions |
| `game/src/parts-toolbar.js` | The seven placeable parts, snap-to-joint placement, delete |
| `game/src/collapse-goals.js` | Bridge + Tower challenges, score, win/lose, stability meter |
| `game/src/renderer.js` | Sky, canyon, textured parts, impact bursts, HUD + toolbar |
| `game/src/input-controls.js` | Mouse + keyboard: place, drag, rotate, delete, pause, tools |
| `game/src/sound-effects.js` | WebAudio bleeps for placement, snaps, booms and wins |
| `game/src/game-main.js` | Bootstrap, world layout, demo scenes, game loop |
| `main.ts` | Copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |

## Screenshots

Four real renders of the game's own code, under `screenshots/`:

1. `1-bridge-build.png` — half-built bridge across the gap, toolbar visible, Score 120
2. `2-tower-collapse.png` — the crate tower mid-collapse after a beam snapped
3. `3-vehicle-flight.png` — a wheeled cart mid-flight over the canyon, wind on
4. `4-bridge-complete.png` — bridge holds, test ball across, Score 620, Stability 94%

Reproduce any scene with `?demo=build|collapse|vehicle|result` on the page URL.

## License

MIT — see [LICENSE](LICENSE).
