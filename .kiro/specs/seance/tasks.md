# Tasks: SSH Séance

Spec v2 (2026-11-26), written by Claude. The contract for every task (names, signatures, rules, text of the status lines) is in design.md; a task line only says where to put it. Task lines that Kiro has already run (3.1, 3.2 and the group line 3) keep exactly the text v1 gave them, because `tasks.meta.json` is keyed by the text of the line; group 3 is unticked only because 3.3 was added under it. Never reword a task line after Kiro has run it. Owner notes, files and checks go in the indented lines under it.

Deadline: 2026-12-05 07:00 JST, no extension. Gates: **12/2 evening** a playable browser loop on the public URL, **12/3 evening** feature freeze. If the 12/2 gate is missed, the project stops (task 13.1).

## Owners

- **Kiro**: only Kiro runs it. Claude never writes it. If Kiro cannot run, the task is cut (it exists to leave an honest Kiro record).
- **Kiro, else Claude**: Kiro has the first try until a stated time. From that time a wake writes it as Claude and marks it `written by Claude, not run in Kiro: <reason>` in tasks.md and the README table.
- **Claude**: written by Claude, marked the same way.

## Checks C (every code task includes them)

Run one command at a time (about 0.5 GB of RAM is free). Never run `npm install` except in task 11.1.

1. `npx tsc --noEmit` exits 0.
2. `npx eslint <the directories the task touched>` exits 0.
3. `npx vitest run <the task's test files>` passes.
4. `git status --short` lists only the task's files, plus `tasks.md`, `README.md` and, for a Kiro run, `tasks.meta.json`. Anything else is restored with `git restore` and named in the commit message.
5. The task is ticked here, with an owner note under it. README "Who built what" has a row for it: `Kiro (execution <first 8 characters of executionId from tasks.meta.json>)` or `Claude, not run in Kiro: <reason>`.
6. Committed on branch `b/play` (made in task 1.2) with a subject `Task X.Y: <what> (Kiro)` or `(Claude)`. Not pushed.

## Running a task in Kiro

Touch only the files the task lists. Run only `npx vitest run <the task's test file>`, `npx tsc --noEmit` and `npx eslint <dir>`. Do not install packages, do not use git, do not rewrite production files to test a test. The reviewer (Claude) reads the diff, runs checks C, and commits Kiro's files unchanged.

## Wakes and the main session

Two kinds of Claude session work on this list. A **wake** is a short scheduled session (10 to 15 minutes, a mid-tier model) that does one task and decides nothing. The **main session** is the long interactive one. It may take any ready task, and only it does the gates (group 13) and the submission text.

Kiro is opened only when a check on the PC allows it: enough free memory, nobody using the machine, credits left. That check, the order in which wakes take tasks, the deploy script, the browser walk script and the run log are operating notes for one machine and are kept outside the repository. In the task lines below, `<ops>` is that directory, "the run log" is the log file in it, and `<A>` is a checkout of the author's other entry, hypercard-reborn, whose Playwright the walk script borrows.

Manual walk: when headless Chrome cannot start (free RAM under 600 MB, or the browser fails to launch twice), the main session walks the same steps in Chrome by hand on the same URL, saves one screenshot per step to `<ops>/shots_seance/` and writes the same `OK`/`FAIL`/`SKIP` lines into the run log. That counts as the walk in 10.4, 10.6, 10.7, 13.1 and 13.2. A wake does not do a manual walk; it logs the failure and stops.

## Tasks

- [ ] 1. Project skeleton
  - [x] 1.1 package.json, tsconfig (strict), Vitest, fast-check, ESLint with the module-boundary rules from tech.md _(written by Claude, not run in Kiro)_
  - [ ] 1.2 Wake kit: Kiro gate script and Kiro driver scripts, outside the repo; branch `b/play`; first RAM reading and Kiro try
    - **cut 2026-12-03**: not built.
    - Files: `<ops>/kiro_tools/gate.ps1`, `kwait.py`, `kallow.py`, `kctl.py`, `RUN.md`. In the repository: the branch `b/play` and the commit of spec v2.
    - Owner: Claude (main session), on 11/26 night, before the 11/27 08:03 wake. If the scripts are not ready, wakes treat the Kiro gate as NO. If `b/play` does not exist, every wake stops before it starts a task.
    - Steps on the main session, in this order: (a) on `spec/shrink`, `git add .kiro README.md` and commit as `Spec v2: shrink to the web door (Claude)`, then `git switch -c b/play spec/shrink`; (b) write the scripts below; (c) run `gate.ps1` and write its line into the run log; if `FREE_MB` is under 2048, close only processes this session started itself, as the operating notes allow, then run `gate.ps1` again and write that line too; (d) if the gate says GO, open Kiro, write the credit balance shown in the status bar into the run log, and run task 3.3 in Kiro as in the operating notes; (e) tick 1.2 and commit on `b/play` as `Task 1.2: wake kit (Claude)`.
    - Done when: `powershell -NoProfile -File gate.ps1` prints exactly one line `FREE_MB=<n> IDLE_S=<n> FG=<window title> VERDICT=GO|NO`, with GO only when FREE_MB >= 2048 and IDLE_S >= 300 and the foreground window is not a game or video player. `python -m py_compile kwait.py kallow.py kctl.py` exits 0. The scripts find the Kiro window by its title and take the task id as an argument (no fixed window handle). `kallow.py` allows only `vitest run`, `tsc --noEmit` and `eslint` commands and denies everything else, including any write command. `RUN.md` lists the steps of "Running a task in Kiro" and of the operating notes in order. In the repository: `git rev-parse --verify b/play` exits 0, `git branch --show-current` prints `b/play`, and `git status --short` prints nothing. The run log has at least one `FREE_MB=` line dated 11/26.
  - [x] 1.3 Kiro agent hook: engine, bots and render tests on save
    - Written by Claude 12/2, not run in Kiro. Done before 1.2: the hook file uses nothing from the wake kit. Whether it fires inside Kiro is not known; the run log gets a line only when a Kiro run shows it.
    - Files: `.kiro/hooks/engine-tests.kiro.hook`.
    - Owner: Claude (main session, 11/26 night, after 1.2). Needs: 1.2.
    - Done when: the file has the shape of `<A>/.kiro/hooks/pre-commit-tests.kiro.hook`: `"enabled": true`, `"name": "Engine tests on save"`, `"version": "1"`, a one-sentence `description`, `"when": { "type": "fileEdited", "patterns": ["src/engine/**/*.ts", "src/bots/**/*.ts", "src/render/**/*.ts"] }`, `"then": { "type": "runCommand", "command": "npx vitest run src/engine src/bots src/render" }` (a command, not `askAgent`, so the hook spends no credits). `node -e "JSON.parse(require('fs').readFileSync('.kiro/hooks/engine-tests.kiro.hook','utf8'))"` exits 0. README "Who built what" has the row `Hook .kiro/hooks/engine-tests.kiro.hook | Claude, not run in Kiro`; whether it fired inside Kiro is written into the run log only when a Kiro run shows it. `git status --short` lists only the hook, `tasks.md` and `README.md`. Committed on `b/play` as `Task 1.3: Kiro test hook (Claude)`.
- [x] 2. Engine types and rng
  - [x] 2.1 `types.ts` as in design _(written by Claude, not run in Kiro)_
  - [x] 2.2 `rng.ts` mulberry32, pure; unit test fixed sequence _Requirements: 6.1_ _(written by Claude, not run in Kiro)_
- [x] 3. Spawning and rounds
  - [x] 3.1 `spawn.ts` four corners, seeded shuffle _Requirements: 6.1_
    - Kiro, execution 3fe4e2d3 (`tasks.meta.json`), reviewed by Claude, committed unchanged.
  - [x] 3.2 `newGame(seed, riders)` and `newRound(state)` _Requirements: 1.6, 2.5_
    - Kiro, execution b14e4262 (`tasks.meta.json`), reviewed by Claude, committed unchanged.
  - [x] 3.3 `spawnRiders` throws RangeError for 0 or more than 4 specs _Requirements: 1.8_
    - Written by Claude, not run in Kiro: Kiro had the first try until 12/2 15:03 and was not opened in that time.
    - Files: `src/engine/spawn.ts`, `src/engine/spawn.test.ts`, `src/engine/game.test.ts`.
    - Owner: Kiro, else Claude from 12/2 15:03. Needs: nothing.
    - Done when: `grep -n "slice(0, 4)" src/engine/spawn.ts` prints nothing. The doc comment above `spawnRiders` no longer says excess specs are ignored. `npx vitest run src/engine/spawn.test.ts src/engine/game.test.ts` passes with new tests: `spawnRiders` with 5 specs throws RangeError, with 0 specs throws RangeError (message `spawnRiders: 1 to 4 riders, got N`), with 4 and with 2 specs behaves as before; `newGame(1, <5 riders>)` throws RangeError; `newRound` of a state with 5 riders throws RangeError. Checks C.
- [ ] 4. Step
  - [x] 4.1 `cells.ts` helpers, `step.ts` turns, reversal rule, movement and trail _Requirements: 1.1, 1.2, 1.3_
    - Written by Claude, not run in Kiro: Kiro had the first try until 11/28 08:03 and was not opened in that time.
    - Files: `src/engine/cells.ts`, `src/engine/cells.test.ts`, `src/engine/step.ts`, `src/engine/step.test.ts`.
    - Owner: Kiro, else Claude from 11/28 08:03. Needs: nothing.
    - Scope: `cellKey`, `ahead`, `isReverse`, `turnLeft`, `turnRight`, `inArena` as in design; `step` steps 1, 2, the movement half of 5, and the tick increment of 8, in phase `playing` only. No crash logic and no round end yet.
    - Done when: `npx vitest run src/engine/cells.test.ts src/engine/step.test.ts` passes with tests named: ahead for each of the 4 headings; isReverse true for the 4 opposite pairs and false for equal and perpendicular pairs; turnLeft and turnRight each cycle through all four headings; inArena true for (0,0) and (59,23), false for (-1,0), (60,0), (0,-1), (0,24); a turn is applied; a reverse is ignored; an undefined input keeps the heading; an input for a dead or unknown id is ignored; the head moves one cell; the trail grows by one and its last cell equals the new head; a dead rider is unchanged; tick grows by 1; the input state deep-equals a copy `JSON.parse(JSON.stringify(state))` taken before the call (not `structuredClone`, which `tsconfig.json` does not type without the DOM lib); the head object of the input state is not mutated. Checks C.
  - [x] 4.2 `blockedCells` and collisions: wall, trail, head-on _Requirements: 1.4, 1.5_
    - Written by Claude, not run in Kiro: Kiro had the first try until 11/28 08:03 and was not opened in that time.
    - Files: `src/engine/cells.ts`, `src/engine/cells.test.ts`, `src/engine/step.ts`, `src/engine/step.test.ts`.
    - Owner: Kiro, else Claude from 11/28 08:03. Needs: 4.1.
    - Scope: `blockedCells(state)` with rider trails only (ghosts are added in 5.2); `step` steps 3 and 4 and the crash half of 5. Tests do not assert anything about a crashed rider's trail.
    - Done when: `npx vitest run src/engine/cells.test.ts src/engine/step.test.ts` passes with new tests named: blockedCells holds every trail cell of every rider and nothing else; a rider moving right at x=59 crashes; moving up at y=0, down at y=23 and left at x=0 crash; moving into its own trail crashes; moving into another rider's trail crashes; two riders whose next heads are the same cell both crash; two adjacent riders facing each other (they would swap cells) both crash; a rider not involved still moves; a crashed rider has `alive` false and an unchanged head. All tests from 4.1 still pass. Checks C.
  - [x] 4.3 round end, 30-tick intermission, automatic new round _Requirements: 1.6, 1.7_
    - Written by Claude, not run in Kiro: Kiro had the first try until 11/28 08:03 and was not opened in that time.
    - Files: `src/engine/step.ts`, `src/engine/step.test.ts`.
    - Owner: Kiro, else Claude from 11/28 08:03. Needs: 4.2.
    - Scope: `step` step 8 (phase, `intermissionLeft`, `winner`) and the `intermission` phase, ending in `newRound`. Tests build states by hand from `newGame(1, <riders>)`.
    - Done when: `npx vitest run src/engine` passes with new tests named: when one rider is left alive after a tick, phase is `intermission`, `winner` is that rider's id and `intermissionLeft` is 30; when the last two riders crash together, `winner` is null; during intermission heads and trails do not change and inputs are ignored; each intermission step lowers `intermissionLeft` by 1 and adds 1 to `tick`; after exactly 30 intermission steps `round` is 1 higher, phase is `playing`, every rider is alive and `ghosts` is empty. Checks C.
  - [ ] 4.4 property tests P1, P2, P5
    - **cut 2026-12-03**: Kiro did not run before 12/3 15:03 (on 12/3 free memory on the PC was 510 to 1033 MB at each check; the Kiro gate needs 2048 MB). Not written by Claude, by the owner rule above.
    - Files: `src/engine/step.property.test.ts`.
    - Owner: Kiro only (cut if Kiro cannot run before 12/3 15:03). Needs: 4.2 (P1, P2 and P5 hold from 4.2 on; 4.3 and 5.2 only add crashes and rounds).
    - Done when: `npx vitest run src/engine/step.property.test.ts` passes. With fast-check over arbitrary seeds and input logs of 50 to 300 ticks for 4 riders (numRuns 100): P1 a living rider's trail never has a duplicate cell; P2 no two living riders share a head cell after any step; P5 a reverse input never changes `dir`. Only that file is added; anything Kiro changes under `src/` outside it is restored with `git restore`. `tasks.meta.json` has a new `executionHistory` key for this line. Checks C.
- [ ] 5. Ghosts
  - [x] 5.1 `ghost.ts`: `makeGhost`, `advanceGhost`, `ghostCells` _Requirements: 2.1, 2.2, 2.3, 2.4, 2.6_
    - Written by Claude, not run in Kiro: the task is Claude's (see Owner below).
    - Files: `src/engine/ghost.ts`, `src/engine/ghost.test.ts`.
    - Owner: Claude (pure helpers the renderer needs; written early so the page can show ghosts). Needs: nothing.
    - Done when: `npx vitest run src/engine/ghost.test.ts` passes with tests named: a 25-cell trail gives a path of the last 20 cells, oldest first; a 3-cell trail gives all 3; `pos` starts at 0; advance wraps from the last index to 0; `ghostCells` at pos 0 is only the first cell; at pos 2 it is cells 0 to 2; at pos 6 it is cells 2 to 6; at pos 19 on a 20-cell path it is cells 15 to 19; a 1-cell path gives that one cell; the inputs are not mutated. Checks C.
  - [x] 5.2 crash becomes ghost; ghosts block riders; ghosts advance; cleared on new round _Requirements: 1.4, 2.1, 2.2, 2.3, 2.5, 2.6_
    - Written by Claude, not run in Kiro: the task is Claude's (see Owner below).
    - Files: `src/engine/cells.ts`, `src/engine/step.ts`, `src/engine/step.test.ts`.
    - Owner: Kiro, else Claude from 12/1 11:03. Needs: 4.3, 5.1.
    - Scope: `blockedCells` also holds `ghostCells` of every ghost at its current `pos`; `step` steps 6 and 7, and ghosts advance in the intermission phase.
    - Done when: `npx vitest run src/engine` passes with new tests named: a crash adds one ghost and empties that rider's trail; the new ghost has `pos` 0 and its path is the last 20 head cells (or all, when fewer); a rider moving into a ghost's current cell crashes; a rider moving into a cell 3 behind a ghost's current cell on its path crashes; a rider moving into the cell the ghost is about to enter (not yet a ghost cell) survives; existing ghosts advance by 1 each tick and a ghost created this tick does not; ghosts advance during intermission; after the 30-tick intermission `ghosts` is empty; a ghost made from a 1-cell trail is valid. All earlier tests still pass. Checks C. Then `npm run build:web` exits 0 if task 10.2 is ticked.
- [ ] 6. Determinism
  - [ ] 6.1 replay test P3 _Requirements: 6.2_
    - **cut 2026-12-03**: Kiro did not run before 12/3 15:03 (on 12/3 free memory on the PC was 510 to 1033 MB at each check; the Kiro gate needs 2048 MB). Not written by Claude, by the owner rule above.
    - Files: `src/bots/replay.property.test.ts`.
    - Owner: Kiro only (cut if Kiro cannot run before 12/3 15:03). Needs: 5.2, 7.2.
    - Done when: `npx vitest run src/bots/replay.property.test.ts` passes. For arbitrary seeds and human input logs, two runs of `advanceWithBots` from `newGame(seed, <4 riders, one human>)` give equal state sequences (`toEqual` after every step, 100 to 400 steps). Only that file is added. New `tasks.meta.json` key. Checks C.
- [ ] 7. Bots
  - [x] 7.1 `botInputs(state)` look-ahead with seeded tie-break _Requirements: 6.1_
    - Written by Claude, not run in Kiro: the task is Claude's (see Owner below).
    - Files: `src/bots/simple.ts`, `src/bots/simple.test.ts`.
    - Owner: Claude. Needs: 4.2.
    - Done when: `npx vitest run src/bots/simple.test.ts` passes with tests named: outside phase `playing` the result is `{ inputs: {}, rng: state.rng }`; the same state gives the same result; a heading is never the reverse of the rider's `dir`; only living bots get an entry; the chosen heading's score equals the maximum candidate score, unless the 1-in-20 side turn fired (checked over at least 50 states reached by driving 4 bots from seeds 1 to 5 with `step`, recomputing scores in the test); a bot one cell from a wall turns; in a one-wide corridor it takes the only free heading; the returned rng differs from `state.rng` whenever a tie or a straight-ahead draw happened; the input state is not mutated. Checks C.
  - [x] 7.2 `advanceWithBots(state, humanInputs)`, replaces v1's impossible "alone survives 100 ticks" _Requirements: 1.6, 6.1, 6.2_
    - Written by Claude, not run in Kiro: the task is Claude's (see Owner below).
    - Files: `src/bots/advance.ts`, `src/bots/advance.test.ts`.
    - Owner: Claude. Needs: 4.3, 7.1.
    - Done when: `npx vitest run src/bots/advance.test.ts` passes with tests named: it equals `step({ ...state, rng }, { ...humanInputs, ...bot inputs })` for a fixed state; human inputs for a human rider are applied; a bot is never steered by `humanInputs`; the same inputs twice give equal results; for seeds 1 to 5, four bots driven only by `advanceWithBots` reach phase `intermission` within 720 steps and reach round 2 within 30 more steps. Checks C.
- [ ] 8. Render
  - [x] 8.1 `render/ansi.ts` frame, status line, legend _Requirements: 4.3, 4.4, 6.3_
    - Written by Claude, not run in Kiro: the task is Claude's (see Owner below).
    - Files: `src/render/ansi.ts`, `src/render/ansi.test.ts`.
    - Owner: Claude (needs the exact frame of design.md; Kiro takes the property test 8.2). Needs: 5.1.
    - Done when: `npx vitest run src/render/ansi.test.ts` passes with tests named: the frame starts with `ESC[H`; it has 28 lines split on `\r\n` and no trailing `\r\n`; each line has 62 visible cells after removing `/\x1b\[[0-9;]*[A-Za-z]/g`; line 1 and line 26 are 62 `#`; for `newGame(1, <4 riders>)` each head is on line `y + 2` at column `x + 2`; a trail cell is `█`; a hand-made ghost shows 5 `░` cells with `ESC[2;38;5;`; precedence head, trail, ghost; the status line for `playing` is `Round 1  Alive 4/4`; for a dead viewer it ends with `You are a ghost`; for `intermission` it contains `Winner: you`, `Winner: red` or `Winner: nobody` as appropriate and `Next round in 3s` at `intermissionLeft` 30; the legend starts with `Steer: WASD / arrows / hjkl   You: `; every escape sequence matches `/\x1b\[(H|0m|(2;)?38;5;\d{1,3}m)/`; the same input gives the same output. Checks C.
  - [ ] 8.2 property test P4: every frame is 28 lines of 62 visible cells _Requirements: 6.3_
    - **cut 2026-12-03**: Kiro did not run before 12/3 15:03 (on 12/3 free memory on the PC was 510 to 1033 MB at each check; the Kiro gate needs 2048 MB). Not written by Claude, by the owner rule above.
    - Files: `src/render/ansi.property.test.ts`.
    - Owner: Kiro only (cut if Kiro cannot run before 12/3 15:03). Needs: 8.1, 5.2.
    - Done when: `npx vitest run src/render` passes. For states reached from arbitrary seeds and input logs through `step`, in both phases and with a dead viewer and with no viewer: 28 lines, each 62 visible cells, starting with `ESC[H`. Only that file is added. New `tasks.meta.json` key. Checks C.
- [ ] 9. Keys and seats (SSH door, pure)
  - [x] 9.1 `ssh/keys.ts` wasd, hjkl, arrows, q and Ctrl+C; several keys give several entries _Requirements: 3.1, 3.2, 3.3, 3.4_
    - Written by Claude, not run in Kiro: Kiro had the first try until 12/2 11:03 and was not opened in that time.
    - Files: `src/ssh/keys.ts`, `src/ssh/keys.test.ts`.
    - Owner: Kiro, else Claude from 12/2 11:03. Needs: nothing. Cut with the rest of the SSH door if 11.2 is not ticked after the 12/3 11:03 wake.
    - Done when: `npx vitest run src/ssh/keys.test.ts` passes with a table test: w, a, s, d and W, A, S, D; h, j, k, l and H, J, K, L; the bytes `1b 5b 41`, `42`, `43`, `44` give up, down, right, left; `q` and `03` give `'quit'`; a lone `1b` gives `[]`; `1b` followed by `x` gives `[]`; `dw` gives right then up; unknown bytes give `[]`; the module imports nothing from Node. Checks C.
  - [x] 9.2 `ssh/seat.ts` `seatSpecs` and `seatRiders`: humans first, bots fill the four slots _Requirements: 5.3, 5.5_
    - Written by Claude, not run in Kiro: the task is Claude's (see Owner below).
    - Files: `src/ssh/seat.ts`, `src/ssh/seat.test.ts`.
    - Owner: Claude. Needs: nothing. Cut with the rest of the SSH door.
    - Done when: `npx vitest run src/ssh/seat.test.ts` passes with tests named: `seatSpecs([])` is `b1` to `b4` with colours 51, 196, 220, 201, all bots; `seatSpecs(['p2'])` is `p2` (colour 196, not a bot), then `b1` (51), `b2` (220), `b3` (201); `seatSpecs(['p1', 'p2', 'p3', 'p4'])` has no bots; `seatSpecs` with 5 ids throws RangeError with the message `seatRiders: at most 4 humans, got 5`; `seatRiders(state, ids)` keeps `round`, `tick`, `phase`, `ghosts` and `winner` of `state`; its riders and rng equal `spawnRiders(seatSpecs(ids), state.rng)`; the same input gives the same output; the input state is not mutated; `grep -n "node:" src/ssh/seat.ts` prints nothing. Checks C.
- [ ] 10. Web door
  - [x] 10.1 `web/ansiHtml.ts` and `web/input.ts`, pure _Requirements: 3.1, 3.2, 3.3, 3.6, 6.3_
    - Written by Claude, not run in Kiro: the task is Claude's (see Owner below).
    - Files: `src/web/ansiHtml.ts`, `src/web/ansiHtml.test.ts`, `src/web/input.ts`, `src/web/input.test.ts`.
    - Owner: Claude. Needs: nothing (the tests use hand-written frame strings; the test against `render` is in 10.2).
    - Done when: `npx vitest run src/web` passes with tests named: `xterm256(196)` is `#ff0000`, `xterm256(51)` is `#00ffff`, `xterm256(240)` is `#585858`, `xterm256(16)` is `#000000`, `xterm256(231)` is `#ffffff`; `ESC[H` is removed; `ab` with no escapes becomes `ab`; `\x1b[38;5;196mX\x1b[0m` becomes `<span style="color:#ff0000">X</span>`; `\x1b[38;5;240m##\x1b[0m` becomes two spans, one per character; `█` in colour 51 becomes `<span class="b" style="background:#00ffff"> </span>`; a dim `░` has `opacity:.45`; `▓` has class `b h`; `<`, `>` and `&` are escaped, with and without an active colour; `\r\n` becomes `\n`; `keyToCommand` covers w, a, s, d, h, j, k, l, the four arrows (as `ArrowUp` and so on), upper-case letters, r, and returns null for other keys. Checks C. `tsconfig.json` is not changed here.
  - [x] 10.2 web door page: `main.ts`, `web/index.html`, `build:web`, tsconfig DOM _Requirements: 3.5, 3.6, 4.1, 4.2, 4.4, 4.5, 4.6, 4.7_
    - Written by Claude, not run in Kiro: the task is Claude's (see Owner below).
    - Files: `src/web/main.ts`, `src/web/ansiHtml.test.ts`, `web/index.html`, `package.json`, `tsconfig.json`, `eslint.config.js`, `.gitignore`.
    - Owner: Claude. Needs: 7.2, 8.1, 10.1.
    - Done when: `npm run build:web` exits 0 and `wc -c web/app.js` prints a size between 5000 and 200000. `.gitignore` lists `web/app.js`, and `git status --short` does not show it. `grep -n "fetch\|XMLHttpRequest\|WebSocket" src/web/*.ts` prints nothing. `package.json` devDependencies and `package-lock.json` are unchanged (`git diff --stat package-lock.json` prints nothing). `tsconfig.json` has `"DOM"` in `lib` and no other change. `grep -n "xterm" eslint.config.js` prints nothing (the `@xterm/xterm` entry and the word in the comment table are removed; nothing else in that file changes). `src/web/ansiHtml.test.ts` has one new test: `ansiToHtml(render(newGame(1, <4 riders>), 'you'))` has 28 `\n`-separated lines. `web/index.html` has the `#about` text and the `<noscript>` line of design.md word for word (`grep -c "needs a keyboard" web/index.html` prints at least 1). `main.ts` follows design.md "Web door": riders, seed rule, keys on `window` with `preventDefault`, 100 ms loop that runs only after the first key, `r` restart, `#screen` and `#hint` texts. Checks C. On the first playable run the page opens from `file://web/index.html` and shows 28 lines.
  - [x] 10.3 gate walk script, written (outside the repo) _Requirements: 4.1, 4.2, 4.5, 4.6, 4.7, 3.6_
    - Written by Claude, not run in Kiro: the task is Claude's (see Owner below).
    - Files: `<ops>/seance_walk.cjs`.
    - Owner: Claude. Needs: 10.2.
    - Done when: the script follows the structure of `judge_walk_20261126.cjs`: it loads `@playwright/test` by absolute path from `<A>/node_modules`, launches headless with `channel: 'chrome'`, takes the page URL from the first argument (`-` or no argument means the `file://` URL of `web/index.html`) and the screenshot directory from the second, records every request and every console error. It prints one `OK`, `FAIL` or `SKIP` line for each step: open (`#screen` has 28 lines, `#hint` contains `Press`, `#about` contains `keyboard`); press `d`, and the frame text changes within 500 ms; with no more keys, within 40 s the status line matches `/ghost|over/`; at least one span in `#screen` has `opacity` in its style (a ghost; before task 5.2 is ticked this step prints `SKIP`); press `r`, and the status line contains `Round 2`; the only requests are the page and `app.js` (and nothing from another origin); zero console errors. It saves at least 5 screenshots. `node --check seance_walk.cjs` exits 0. The script is not run in this task.
  - [x] 10.4 first local walk
    - Written by Claude, not run in Kiro: the task is Claude's (see Owner below).
    - Files: `<ops>/shots_seance/`.
    - Owner: Claude. Needs: 10.3. If free RAM is under 600 MB the wake logs it and the next wake retries; after two such logs the main session does a manual walk (see "Manual walk" above).
    - Done when: `npm run build:web` exits 0, then `node seance_walk.cjs - <shots dir>` prints all `OK` (or `SKIP` for the ghost step before 5.2), the printed lines go into the run log, and the shots directory has at least 5 new screenshots.
  - [x] 10.5 first deploy: deploy script, merge to main, `gh-pages` branch, Pages on
    - Written by Claude, not run in Kiro: the task is Claude's (see Owner below).
    - Files: `<ops>/seance_deploy.sh`. No repo files; the `gh-pages` branch gets `index.html`, `app.js` and an empty `.nojekyll`.
    - Owner: Claude. Needs: 10.4.
    - Done when: `gh auth status` shows the account that owns `run58669-maker/ssh-seance`, else stop. `seance_deploy.sh` (Git Bash, `set -e`, run from the repository) does in order: `npm run build:web`; `git push -u origin b/play`; `git fetch origin main`; when `git log --oneline origin/main..b/play` prints anything, `gh pr create --base main --head b/play --title "SSH Séance: web door" --body "<output of git log --format='- %s' origin/main..b/play>"` and `gh pr merge --merge`, then `git fetch origin main`; it empties `.data/gh-pages` (gitignored), copies `web/index.html` and `web/app.js` into it, creates `.nojekyll`, runs `git init -b gh-pages` there, commits `Publish <git rev-parse --short origin/main>`, and pushes with `git push -f https://github.com/run58669-maker/ssh-seance.git gh-pages` (force only on `gh-pages`); it never checks out or commits on a local `main`. `bash seance_deploy.sh` exits 0. Once: `gh api -X POST repos/run58669-maker/ssh-seance/pages -f "source[branch]=gh-pages" -f "source[path]=/"` (a 409 means Pages is already on). `gh api repos/run58669-maker/ssh-seance/pages --jq .source.branch` prints `gh-pages`. The public URL is not checked here (the first Pages build takes minutes); that is 10.6.
  - [x] 10.6 public URL check and walk
    - Files: `<ops>/shots_seance/`.
    - Owner: Claude. Needs: 10.5.
    - Done when: polling every 30 s for at most 8 minutes, `curl -s -o /dev/null -w "%{http_code}" https://run58669-maker.github.io/ssh-seance/` prints 200 and `curl -s https://run58669-maker.github.io/ssh-seance/app.js | wc -c` equals `wc -c < web/app.js`. If that does not happen within 8 minutes, the wake logs the last code and byte count and the next wake repeats this task. Then `node seance_walk.cjs https://run58669-maker.github.io/ssh-seance/ <shots dir>` prints no `FAIL` (the ghost step may print `SKIP` before 5.2).
  - [x] 10.7 redeploy with ghosts and walk again
    - Files: no repo files (`gh-pages` branch only, and a PR if `b/play` has new commits).
    - Owner: Claude. Needs: 5.2, 10.6.
    - Done when: `bash seance_deploy.sh` exits 0; the poll of 10.6 shows that the byte count of the public `app.js` equals `wc -c < web/app.js`; `node seance_walk.cjs https://run58669-maker.github.io/ssh-seance/ <shots dir>` prints all `OK` with no `SKIP`, including the ghost step. Write down the byte count of `web/app.js` in the run log (11.1 checks against it).
- [ ] 11. SSH door (local demo; built only after gate 13.1 passed; the first thing cut)
  - [ ] 11.1 install `ssh2` without running install scripts
    - **cut 2026-12-03**: the SSH door is the first thing cut; feature freeze on 12/3 evening came first.
    - Files: `package.json`, `package-lock.json`, `tsconfig.json`.
    - Owner: Claude (the main session, on the evening of 12/2 right after 13.1; else the next wake). Needs: 13.1. Free RAM at least 600 MB first, else retry at the next wake.
    - Done when: before installing, `mkdir -p .data/nm_backup && cp -r node_modules/@esbuild node_modules/@rollup .data/nm_backup/`. `npm install --save-exact --ignore-scripts ssh2` and `npm install -D --save-exact --ignore-scripts @types/ssh2 @types/node@22` exit 0. (`--ignore-scripts` skips the optional native builds of `ssh2` and `cpu-features`; ssh2 then uses its JavaScript crypto. `--omit=optional` is not used: it would take the optional Windows binaries of esbuild and rollup off the disk. This replaces the `--omit=optional` wording in tech.md.) `ls node_modules/@esbuild/win32-x64 node_modules/@rollup/rollup-win32-x64-msvc` succeeds; `node -e "require('ssh2'); console.log('ok')"` prints `ok`; `tsconfig.json` `types` becomes `["node"]` (the only change to it), so that `src/ssh/server.ts` can import `node:crypto`; `npx tsc --noEmit` exits 0; `npm run build:web` exits 0 and `wc -c < web/app.js` equals the count written down in 10.7; `git diff --stat` lists only `package.json`, `package-lock.json` and `tsconfig.json`; `npx vitest run src/engine` still passes. On any npm error or a missing binary: `git restore package.json package-lock.json tsconfig.json`, copy the two folders back from `.data/nm_backup/` into `node_modules/`, check that `npm run build:web` exits 0, log it in the run log, and cut tasks 9.1, 9.2, 11.2 and 11.3.
  - [ ] 11.2 `ssh/server.ts` local server: host key, size check, shared game, 4 slots, join at next round, full arena, disconnect to bot, quit key, last key wins _Requirements: 3.4, 3.5, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_
    - **cut 2026-12-03**: the SSH door is the first thing cut; feature freeze on 12/3 evening came first.
    - Files: `src/ssh/server.ts`, `package.json`.
    - Owner: Kiro, else Claude from 12/3 08:03. Needs: 9.1, 9.2, 11.1. If not ticked after the 12/3 11:03 wake the SSH door is cut and the README says `SSH door not built`.
    - Done when: `package.json` scripts have `build:ssh` and `start` exactly as in design.md "SSH door". `npm run build:ssh` exits 0 and `.data/server.mjs` exists. `grep -n "0.0.0.0" src/ssh/server.ts` prints nothing and `grep -n "127.0.0.1" src/ssh/server.ts` prints a line. The text `Arena full (4 riders).` and the text `Joining next round` appear in the file. `grep -n "seatRiders\|advanceWithBots" src/ssh/server.ts` prints both names, and `grep -n "newRound\|step(" src/ssh/server.ts` prints nothing (the door changes a state only as design.md "SSH door" allows). Checks C. The run itself is checked in 11.3.
  - [ ] 11.3 SSH demo evidence: run the server, connect with Windows OpenSSH, one screenshot
    - **cut 2026-12-03**: the SSH door is the first thing cut; feature freeze on 12/3 evening came first.
    - Files: `<ops>/shots_seance/ssh_demo.png`.
    - Owner: Claude. Needs: 11.2.
    - Done when: `npm start` runs in the background and its PID is noted; `ssh -tt -p 2222 -o StrictHostKeyChecking=no -o UserKnownHostsFile=NUL localhost` in a window of at least 62 columns by 28 rows shows the arena with a `Round` status line; a screenshot is saved; five clients started 0.5 s apart give four arenas and one `Arena full (4 riders).`; the server is then stopped by that PID and `netstat -ano | grep 2222` prints nothing.
- [ ] 12. Submission
  - [x] 12.1 README: what was resurrected, how to play both doors, which tasks Kiro ran, how Kiro was used
    - _(written by Claude, not run in Kiro, 2026-12-03)_
    - Files: `README.md`.
    - Owner: Claude (main session, on the evening of 12/3 after the 15:03 wake, so no Kiro try comes after it; before 13.2). Needs: 13.1.
    - Done when: the README states what was resurrected (SSHTron, 2016, Go, MIT, last push 2023-07-17), the public URL, the keys, that a keyboard is needed, that `r` restarts, how ghosts work, how to run the SSH door locally or `SSH door not built`, and that the SSH door is a local demo. It has an English section `## How Kiro was used` with one short paragraph each, every claim backed by `tasks.meta.json` or a file in `.kiro/`: spec-driven development (spec v1, the v2 rewrite after review, tasks run from the spec view, compared with vibe coding); steering (`product.md` and `tech.md`, always included, and what they kept Kiro from doing); agent hooks (`engine-tests.kiro.hook`, and whether it was seen firing, from the run log); property-based testing (P1 to P5: which ones Kiro executed, by execution id, and which were cut); MCP and Kiro powers: `not used`. `grep -c "^## How Kiro was used" README.md` prints 1. For every `[x]` task id in this file, the id appears in the README table: `grep -o "\[x\] [0-9]*\.[0-9]*" .kiro/specs/seance/tasks.md` and each id is found with `grep -c`. For every key in `tasks.meta.json` the first 8 characters of its `executionId` appear in the README. No sentence claims that Kiro did something `tasks.meta.json` does not show. The spec v2 rewrite is credited to Claude.
  - [x] 12.2 demo video under 3 minutes, Devpost text (save, do not submit)
    - **Done 2026-12-03, with two changes from the text below.** (1) The video was assembled with ffmpeg from recorded frames and title cards, not with `seance_rec.cjs` and `seance_build.py`; it is 95 s and is at https://www.youtube.com/watch?v=h7T8STms7Wk. (2) The author answered on 12/3 17:48 JST to finish everything in one go, so Claude uploaded the video and submitted the Devpost entry (https://devpost.com/software/ssh-seance) instead of leaving a draft. The gallery screenshots are crops of `shots_seance/` images.
    - Files: `<ops>/submission/seance_devpost.md`, `<ops>/submission/seance_demo.mp4`, `<ops>/submission/seance_rec.cjs`, `<ops>/submission/seance_build.py`.
    - Owner: Claude (main session, 12/3 evening and 12/4). Needs: 13.2.
    - Done when: the video is made the way hypercard-reborn's `demo_v2.mp4` was (`rec.cjs` records, `build.py` assembles; the copies adapted for this page are `seance_rec.cjs` and `seance_build.py`); it shows the public URL (opened with `?seed=<fixed number>` so it repeats), a crash, the ghost, `r`, and the Kiro spec view; `ffprobe` shows under 180 s. The Devpost draft for this project has the category (Resurrection), the URL, the repository, `keyboard required`, at least one screenshot from `shots_seance/`, and the README section `How Kiro was used`. Uploading the video needs the author's approval, which the main session asks for in 13.1; until then it stays pending with a note in the run log. Claude saves the Devpost entry as a draft and does not submit it; the author submits, before 12/5 07:00 JST.
- [ ] 13. Gates (main session)
  - [x] 13.1 Gate 1, 12/2 evening: playable browser loop on the public URL
    - _(passed 2026-12-02: walk 7 steps OK on the public URL, 3 rounds played with screenshots; rules sentences quoted; Claude, main session)_
    - Files: `README.md`, `<ops>/board.json`, `<ops>/RULES_CHECK_20261106.md`.
    - Owner: Claude (main session). Needs: 10.7, or 5.2 missing and the page still deployed (then the gate fails, see below).
    - Done when: `node seance_walk.cjs https://run58669-maker.github.io/ssh-seance/ <shots dir>` prints all `OK` with no `SKIP` (or a manual walk); the main session plays 3 rounds in Chrome on that URL and saves screenshots to `shots_seance/`; `board.json` is updated and `python <ops>/render.py` is run. The same evening: the rules sentences on more than one submission per entrant and the category names are quoted into `RULES_CHECK_20261106.md` from the live rules page (a fetch on 11/26 was refused with 403, so they are not yet confirmed); the main session asks the author for approval to upload the video (12.2), so the answer has two days. If any walk step is `FAIL` and cannot be fixed the same evening, or the page is not public, **the project stops**: `board.json` status and the README status line say `Stopped 12/2: gate missed`, and no later wake works on it.
  - [x] 13.2 Gate 2, 12/3 evening: feature freeze
    - _(passed 2026-12-03: no feature commit after 15:03; open tasks marked cut; tsc, eslint and vitest (13 files, 247 tests) exit 0; main equals b/play in code; public app.js is 15690 bytes, same SHA-1 as a fresh build; walk 7 steps OK; Claude, main session)_
    - Files: `README.md`, `.kiro/specs/seance/tasks.md`, `<ops>/board.json`.
    - Owner: Claude (main session). Needs: 13.1, 12.1.
    - Done when: after 12/3 15:03 there are no more feature commits; tasks still open are marked `cut` in this file with the reason; `npx vitest run`, `npx tsc --noEmit` and `npx eslint src` each exit 0 one after another; `main` holds the final code (PR merged) and the public `app.js` byte count equals a fresh `npm run build:web`; the walk from 13.1 is repeated and prints all `OK`; the README is checked as in 12.1. After this only 12.2 (video and Devpost text) remains.
