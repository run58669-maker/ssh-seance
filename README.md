# SSH Séance

A resurrection of [SSHTron](https://github.com/zachlatta/sshtron) (2016, Go, MIT), the multiplayer Tron lightcycle game you play over `ssh`, rewritten from scratch in TypeScript for Kiroween 2026.

Same engine, two doors:

- **Web door (the product):** play in the browser, one human against three bots, no install (link coming when it is deployed).
- **SSH door (local demo, stretch goal, not built yet):** a local server on `127.0.0.1:2222` for up to four players, who join between rounds. There is no `npm start` yet.

Crash and you come back as a ghost that replays your last seconds. The living have to steer around you.

Status (2026-11-26): scope shrunk to the browser game plus a local SSH demo. Spec v2 is in `.kiro/specs/seance/` with the plan and its two gates: a playable web loop on the evening of 12/2 and a feature freeze on the evening of 12/3; if the first gate is missed, the project stops. The project skeleton, engine types, the seeded generator and spawning are in. The game itself is not playable yet.

## Develop

```
npm install
npm test          # Vitest + fast-check
npm run typecheck
npm run lint      # includes the module-boundary rules from .kiro/steering/tech.md
```

## Who built what

| Part | Written by |
|---|---|
| Steering, requirements, design, tasks (`.kiro/`): v1, and the v2 rewrite of 2026-11-26 | Claude |
| Task 1.1 skeleton (package.json, tsconfig, Vitest, ESLint boundaries) | Claude, not run in Kiro |
| Task 2.1 `src/engine/types.ts` | Claude, not run in Kiro |
| Task 2.2 `src/engine/rng.ts` and its tests | Claude, not run in Kiro |
| Task 3.1 `src/engine/spawn.ts` and its tests | Kiro (spec task, execution 3fe4e2d3…), reviewed by Claude, committed unchanged |
| Task 3.2 `src/engine/game.ts` (`newGame`, `newRound`) and its tests | Kiro (spec task, execution b14e4262…), reviewed by Claude, committed unchanged |
| Task 4.1 `src/engine/cells.ts` (cell and heading helpers) and `src/engine/step.ts` (turns, movement, trail, tick) and their tests | Claude, not run in Kiro: Kiro had the first try until 11/28 08:03 and was not opened in that time |
| Task 4.2 `blockedCells` in `src/engine/cells.ts` and crashes in `src/engine/step.ts` (wall, trail, same cell) and their tests | Claude, not run in Kiro: Kiro had the first try until 11/28 08:03 and was not opened in that time |
| Task 4.3 round end, 30-tick intermission and the automatic new round in `src/engine/step.ts`, and their tests | Claude, not run in Kiro: Kiro had the first try until 11/28 08:03 and was not opened in that time |
| Task 5.1 `src/engine/ghost.ts` (`makeGhost`, `advanceGhost`, `ghostCells`) and its tests | Claude, not run in Kiro: pure helpers the renderer needs, written early so the page can show ghosts |
| Task 7.1 `src/bots/simple.ts` (`botInputs`: look-ahead of 8 cells, seeded tie-break) and its tests | Claude, not run in Kiro: the bots need the exact draw order of the design |
| Task 7.2 `src/bots/advance.ts` (`advanceWithBots`) and its tests | Claude, not run in Kiro: two lines fixed by the design; both doors depend on them |
| Task 8.1 `src/render/ansi.ts` (`render`: the 28-line frame, status line, legend) and its tests | Claude, not run in Kiro: the frame must match the design character for character |
| Task 10.1 `src/web/ansiHtml.ts` (`xterm256`, `ansiToHtml`), `src/web/input.ts` (`keyToCommand`) and their tests | Claude, not run in Kiro: the HTML must match the design character for character |
| Task 10.2 `src/web/main.ts`, `web/index.html`, the `build:web` script, DOM in `tsconfig.json` | Claude, not run in Kiro: the page was checked in headless Chrome from `file://` |
| Task 10.3 browser walk script (kept outside the repository with the operating notes; written, not run yet) | Claude, not run in Kiro |
| Task 10.4 first local walk of the page from `file://` in headless Chrome (6 steps OK, the ghost step skipped until task 5.2) | Claude, not run in Kiro |
| Task 10.5 first deploy: deploy script (kept outside the repository), pull request #1 merged to `main`, `gh-pages` branch pushed, Pages on | Claude, not run in Kiro |
| Task 5.2 ghosts in the game: `blockedCells` in `src/engine/cells.ts` and steps 6 and 7 in `src/engine/step.ts`, and their tests | Claude, not run in Kiro: Kiro had the first try until 12/1 11:03 and was not opened in that time |
| Task 10.6 public URL check and walk (a 404 on the browser's own icon request fixed with an empty icon link in `web/index.html`) | Claude, not run in Kiro |
| Task 10.7 redeploy with ghosts: pull request #2 merged, public `app.js` 15551 bytes, public walk 7 steps OK with no step skipped | Claude, not run in Kiro |
| Task 9.1 SSH key parser `src/ssh/keys.ts` (`parseKeys`: letters, arrow sequences, q and Ctrl+C) and its table test | Claude, not run in Kiro: Kiro had the first try until 12/2 11:03 and was not opened in that time |
| Task 9.2 SSH seats `src/ssh/seat.ts` (`seatSpecs` and `seatRiders`: humans first, bots fill the four slots) and its tests | Claude, not run in Kiro |
| Task 3.3 `spawnRiders` throws RangeError for 0 or more than 4 specs (`src/engine/spawn.ts`) and its tests | Claude, not run in Kiro: Kiro had the first try until 12/2 15:03 and was not opened in that time |
| Hook `.kiro/hooks/engine-tests.kiro.hook` | Claude, not run in Kiro |

Tasks run in Kiro will be added here with their execution ids as they happen.

This is a clean-room rewrite; no code from the original is used. MIT licensed.
