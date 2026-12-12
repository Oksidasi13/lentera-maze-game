# LENTERA — The Lantern Maze

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Oksidasi13/lentera-maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Oksidasi13/lentera-maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

An entry for [Make the best maze game](https://make.fun/c/best-maze-game-20261212-1200) — a $100 make.fun bounty, 50 paid places, free to enter, closing 13 Dec 2026 19:00 WIB.

You carry a lantern through five dark stone mazes. Your light reveals the
corridors near you; where you have walked stays dimly remembered, and the
minimap fills in as you explore. A glowing gate waits at the far end of the
longest honest walk — the compass needle always points its way, but the
route is yours to find. Gems hide in dead ends and feed your lantern oil:
dawdle or blunder down wrong turns and the light shrinks to an ember glow.
Every run is timed and counted, and each gate grades you against par.

## Play

Open `game/index.html` in a desktop browser. No build step, no network,
no assets — every stone, sound, and spark is drawn or synthesized in code.

- **WASD / arrow keys** — walk
- **Click a corridor** — pathfind there
- **R** — restart the level
- **M** — mute
- **Enter** — next depth after reaching the gate

## Layout

- `game/index.html` — the page and stage
- `game/src/maze.js` — seeded maze carving, distance fields, route-finding
- `game/src/levels.js` — the five depths and their palettes
- `game/src/render.js` — lantern-lit stone, minimap, HUD, win screen
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized footsteps, chimes, and the gate bell
- `game/src/main.js` — game state, walking, oil, and the frame loop
- `main.ts` — copies `game/` and `screenshots/` to the output and writes the dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four real renders of the game

## License

MIT — see `LICENSE`.
