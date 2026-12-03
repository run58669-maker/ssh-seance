# SSH Séance

A resurrection of [SSHTron](https://github.com/zachlatta/sshtron) (2016, Go, MIT, last push 2023-07-17), the multiplayer Tron lightcycle game you play over `ssh`, rewritten from scratch in TypeScript for Kiroween 2026 (category: Resurrection).

**Play it: https://run58669-maker.github.io/ssh-seance/** (a keyboard is needed; nothing to install)

Demo video (95 seconds): https://www.youtube.com/watch?v=h7T8STms7Wk

What is brought back is the idea: a game that lives entirely inside a 28-line terminal frame. Here that frame runs in a browser tab.

## How to play

- One human against three bots on a walled board. The first heading key starts the round.
- Steer with `W` `A` `S` `D`, the arrow keys, or `h` `j` `k` `l`. You cannot reverse into yourself.
- Touch a wall, a trail or a ghost and you are out. The last rider alive wins the round; the next round starts by itself after 3 seconds.
- `r` starts a new round at any time.
- **Ghosts:** crash and you come back as a ghost that replays your last moves, over and over, until the round ends. Ghost cells block the living, so the survivors have to steer around the dead.

## Two doors, one built

- **Web door (the product):** the link above. The engine runs in the page and the ANSI frame is converted to HTML; nothing is drawn on a canvas.
- **SSH door: not built.** It was planned as a local demo on `127.0.0.1:2222` and was the first thing to be cut (tasks 11.1 to 11.3). Its key parser (`src/ssh/keys.ts`) and seating logic (`src/ssh/seat.ts`) are written and tested; there is no server and no `npm start`.

Status (2026-12-03, feature freeze): the browser game is public and playable with ghosts. 13 test files, 247 tests pass. Cut: the SSH door (11.1 to 11.3), the three property-test tasks reserved for Kiro (4.4, 6.1, 8.2) and the Kiro wake kit (1.2). Reasons are in `.kiro/specs/seance/tasks.md`.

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
| Task 1.3 hook `.kiro/hooks/engine-tests.kiro.hook` | Claude, not run in Kiro |
| Task 12.1 this README (how to play, what was cut, "How Kiro was used") | Claude, not run in Kiro |
| Task 12.2 demo video and Devpost entry | Claude, not run in Kiro |

Kiro executed two tasks, 3.1 and 3.2, both on 2026-11-22. No other task was run in Kiro.

## How Kiro was used

**Spec-driven development.** The project started from a Kiro spec in `.kiro/specs/seance/`: requirements in EARS form, a design, and a task list. Spec v1 was reviewed and rewritten as v2 on 2026-11-26 (by Claude) when the scope was cut from a public SSH server to a browser game. Tasks 3.1 (`spawn.ts`) and 3.2 (`newGame`, `newRound`) were started from Kiro's spec view; `tasks.meta.json` holds their execution ids (3fe4e2d3…, b14e4262…). Their output was reviewed against the task's "Done when" paragraph and committed unchanged. Compared with prompting freely, the difference we saw was in review: each task had one paragraph to check the result against, so a change could be accepted or rejected against written criteria. Every other task was written by Claude from the same task list, and the table above says so row by row. Kiro was opened only when the one PC this was built on had enough free memory, which was rare; that is the reason the record is short.

**Steering.** `.kiro/steering/product.md` and `.kiro/steering/tech.md` are always included. They fix the module boundaries (the engine imports nothing outside `src/engine/`), the invariants (pure seeded engine, one renderer for both doors, a frame of exactly 28 lines of 62 cells) and what a Kiro task may run: only `vitest`, `tsc` and `eslint`, no installs, no git, no edits outside the task's files.

**Agent hooks.** `.kiro/hooks/engine-tests.kiro.hook` runs the engine, bots and render tests when a TypeScript file in those folders is saved. It was written by Claude and its command was run by hand (it passes). It was never seen firing inside Kiro, because Kiro was not opened after the hook was added.

**Property-based testing.** The design lists five properties, P1 to P5. The tasks that test them (4.4 for P1, P2 and P5; 6.1 for P3; 8.2 for P4) were reserved for Kiro so that Kiro's record would be real, with the rule that they are cut if Kiro cannot run before 2026-12-03 15:03. Kiro could not run, so all five are cut: Kiro executed none of them and Claude did not write them. `fast-check` is used in one place only, the tests of the seeded generator (`src/engine/rng.test.ts`, task 2.2, written by Claude).

**MCP and Kiro powers:** not used.

This is a clean-room rewrite; no code from the original is used. MIT licensed.
