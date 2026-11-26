# Design: SSH Séance

Spec v2 (2026-11-26). Every rule a task needs is written here as an exact contract, so that neither Kiro nor a short scheduled run has a design decision left to make.

## Overview

```
            +--------------------+
 keys --->  |  door (web | ssh)  |  ---> frame string ---> screen
            +---------+----------+
                      | human inputs per tick     ^
                      v                           |
            +--------------------+      +---------+---------+
            | bots/advance.ts    | ---> |  render/ansi.ts   |
            |  botInputs + step  |      +-------------------+
            +--------------------+
                      |
            +--------------------+
            |  engine: step()    |
            +--------------------+
```

Each door owns a 100 ms timer. On every tick it collects one heading per human (the last key pressed), calls `advanceWithBots(state, humanInputs)`, renders the new state, and shows the frame. The web door is the judged product and is built first; the SSH door reuses the same functions.

## Data model (`src/engine/types.ts`)

```ts
type Dir = 'up' | 'down' | 'left' | 'right';
type Cell = { x: number; y: number };          // 0..59, 0..23

interface Rider {
  id: string; color: number;                   // ANSI 256 color index
  head: Cell; dir: Dir; alive: boolean;
  trail: Cell[];                               // oldest first, includes head
  isBot: boolean;
}

interface Ghost { riderId: string; color: number; path: Cell[]; pos: number }

interface GameState {
  width: 60; height: 24;
  tick: number; round: number;                 // tick counts steps inside the current round
  riders: Rider[]; ghosts: Ghost[];
  phase: 'playing' | 'intermission';
  intermissionLeft: number;                    // ticks until next round
  winner: string | null;
  rng: number;                                 // mulberry32 state
}

type Inputs = Record<string, Dir | undefined>; // riderId -> heading
```

Facts about the existing code that later tasks rely on:

- `spawnRiders` makes `trail[0]` the same object as `head`. `step` never mutates a cell object; it builds new ones.
- `newRound` resets `tick` to 0, so `tick` counts steps within a round.
- A wall cell is any cell with `x < 0`, `x > 59`, `y < 0` or `y > 23`.

## Engine (`src/engine/`)

- `rng.ts`: mulberry32. `next(state) -> [value, newState]`, `nextInt(state, n) -> [value, newState]`. Pure.
- `spawn.ts`: four fixed spawn points (corners, facing inward), order shuffled with the seeded rng at round start. Takes 1 to 4 specs; any other count throws `RangeError('spawnRiders: 1 to 4 riders, got N')` (task 3.3, Req 1.8).
- `cells.ts` (pure helpers, task 4.1 and 4.2):
  - `cellKey(c: Cell): string` returns `` `${c.x},${c.y}` ``.
  - `ahead(c: Cell, d: Dir): Cell` returns a new cell: up is y-1, down is y+1, left is x-1, right is x+1.
  - `isReverse(a: Dir, b: Dir): boolean`: true when b is the opposite of a.
  - `turnLeft(d: Dir): Dir`: up to left, left to down, down to right, right to up. `turnRight(d: Dir): Dir`: up to right, right to down, down to left, left to up.
  - `inArena(c: Cell): boolean`: `0 <= x <= 59 && 0 <= y <= 23`.
  - `blockedCells(state: GameState): Set<string>`: the keys of every rider's trail cells and, once task 5.2 is done, the keys of `ghostCells(g)` for every ghost at its current `pos`. Walls are not in the set; callers test `inArena`.
- `ghost.ts` (pure helpers, task 5.1):
  - `makeGhost(r: Rider): Ghost` returns `{ riderId: r.id, color: r.color, path: r.trail.slice(-20) copied cell by cell, pos: 0 }`.
  - `advanceGhost(g: Ghost): Ghost` returns `{ ...g, pos: (g.pos + 1) % g.path.length }`.
  - `ghostCells(g: Ghost): Cell[]` returns `g.path.slice(Math.max(0, g.pos - 4), g.pos + 1)`: oldest first, the current cell last, 1 to 5 cells, no wrapping (Req 2.3).
- `step.ts`: `step(state, inputs): GameState`, pure, never mutates its arguments.

  In phase `playing`, in this order (task numbers say where each part is built):
  1. Turns. For every living rider: if `inputs[id]` is defined and is not the reverse of `dir`, `dir` becomes it; otherwise `dir` is unchanged. Inputs for dead or unknown ids are ignored. (4.1, Req 1.2, 1.3)
  2. Next head: `ahead(head, dir)` for every living rider. (4.1)
  3. Blocked set: `blockedCells(state)` computed from the state as it was before this tick, so trails include the current heads and ghosts are at their pre-move cells. (4.2, 5.2)
  4. Crashes. A living rider crashes when its next head is not `inArena`, or its key is in the blocked set, or another living rider has the same next head. Two riders that swap cells are both caught by the blocked set, because each head is part of its trail. (4.2, Req 1.4, 1.5)
  5. Survivors move: `head` becomes the next cell (a new object) and the trail gets that cell appended. A crashed rider gets `alive: false`; its `head` is unchanged. Until task 5.2 its trail is also unchanged; tests written before 5.2 must not assert anything about a crashed rider's trail. (4.1, 4.2)
  6. Ghosts. For every rider that crashed this tick, in `riders` order: `makeGhost(rider)` is created and the rider's trail becomes `[]`. (5.2, Req 2.1, 2.4)
  7. Every ghost that existed before this tick advances by `advanceGhost`; then the new ghosts of step 6 are appended with `pos: 0`. (5.2, Req 2.2, 2.6)
  8. `tick` becomes `tick + 1`. If at most one rider is alive: `phase: 'intermission'`, `intermissionLeft: 30`, `winner` is the id of the single living rider or `null`. (4.3, Req 1.6)

  In phase `intermission` (task 4.3, Req 1.7): inputs are ignored, riders do not move, ghosts advance (task 5.2; before it ghosts is always empty), `tick` becomes `tick + 1`, `intermissionLeft` becomes `intermissionLeft - 1`. When `intermissionLeft` reaches 0 the result is `newRound(thatState)`, which removes the ghosts (Req 2.5).

  Bound that tests may rely on: with 2 or more riders, a living rider's trail has `tick + 1` distinct cells, so two riders alive at tick `t` need `2 * (t + 1) <= 1440` cells. Every game with at least 2 riders therefore reaches `intermission` by tick 720, whatever the inputs.

Decision: ghosts block at step 3 using their pre-move cells, so a rider sees on screen exactly what will kill it.

## Bots (`src/bots/`)

`simple.ts`: `botInputs(state: GameState): { inputs: Inputs; rng: number }`.

- If `state.phase !== 'playing'`, return `{ inputs: {}, rng: state.rng }`.
- Otherwise compute `blocked = blockedCells(state)` once. Visit the living riders with `isBot` true in `state.riders` order, threading one `rng` value through every draw, starting from `state.rng`.
- For a bot with heading `dir` and head `h`, the candidates are `[dir, turnLeft(dir), turnRight(dir)]` (never the reverse). `score(d)` is the number of consecutive cells, at most 8, starting at `ahead(h, d)` and moving in direction `d`, that are `inArena` and not in `blocked`. The scan stops at the first cell that is a wall or blocked.
- If `score(dir) === 8`: draw `[v, rng] = nextInt(rng, 20)`. When `v === 0` and at least one of the two side candidates scores 8, draw `nextInt(rng, sides8.length)` and take that side (sides in the order left, right); otherwise keep `dir`.
- Otherwise find the maximum score among the three candidates. If one candidate has it, take it. If several tie, list them in the order `dir`, left, right, draw `nextInt(rng, count)` and take that index.
- `inputs[bot.id]` is the chosen heading. Return `{ inputs, rng }`.

`advance.ts`: `advanceWithBots(state: GameState, humanInputs: Inputs): GameState`.

```ts
const b = botInputs(state);
return step({ ...state, rng: b.rng }, { ...humanInputs, ...b.inputs });
```

Both doors call only this function to advance a game. A bot id never appears in `humanInputs`.

Bots live in `src/bots/` because the boundary rules let them import the engine and nothing else, and both doors may import them.

## Render (`src/render/ansi.ts`)

`render(state, viewerId?): string`. The frame is exactly this string and nothing else:

- `ESC[H` followed by 28 lines joined with `\r\n`, with no trailing newline. A terminal with exactly 28 rows therefore never scrolls. After the 62nd cell of a line the terminal waits to wrap, and the explicit `\r\n` that follows does not add a blank line.
- Line 1 and line 26: 62 `#` in `ESC[38;5;240m ... ESC[0m`.
- Lines 2 to 25: `#`, 60 arena cells, `#`. Row `y` of the arena is line `y + 2`, column `x` is column `x + 2` (1-based).
- Cell, first match wins: the head of a living rider `▓`, then a trail cell `█`, then a ghost cell `░` (for every ghost, the cells of `ghostCells`), then a space. Riders and ghosts use their own colour: `ESC[38;5;{color}m{glyph}ESC[0m`. Ghost cells use `ESC[2;38;5;{color}m{glyph}ESC[0m`. A space has no escape codes.
- Line 27, status, ASCII only:
  - phase `playing`: `Round N  Alive A/T` where A is the number of living riders and T the number of riders; when `viewerId` is given and that rider is not alive, append `  You are a ghost`.
  - phase `intermission`: `Round N over  Winner: W  Next round in Ns` where W is `you` when the winner id equals `viewerId`, the winner id otherwise, or `nobody`, and `s` is `ceil(intermissionLeft / 10)`.
- Line 28, legend: `Steer: WASD / arrows / hjkl   You: ` and, when `viewerId` names a rider, one `▓` in that rider's colour.
- Lines 27 and 28 are padded with spaces or cut to exactly 62 visible cells.
- Only these escape sequences appear: `ESC[H`, `ESC[0m`, `ESC[38;5;Nm`, `ESC[2;38;5;Nm`. Visible cells are what remains after removing `/\x1b\[[0-9;]*[A-Za-z]/g`.
- Pure: no Node or DOM API. Tests build expected frames by joining arrays of lines with `'\r\n'`, never with multi-line template literals (the repository has `core.autocrlf=true`).

## Web door (`src/web/`, `web/index.html`)

No xterm, no framework. The same frame string goes through a small pure converter into a `<pre>`.

- `src/web/ansiHtml.ts`: `xterm256(n: number): string` and `ansiToHtml(frame: string): string`. It removes the leading `ESC[H`, splits on `\r\n`, joins the lines with `\n`, and understands only `ESC[0m`, `ESC[38;5;Nm` and `ESC[2;38;5;Nm`. It keeps one current colour (none at the start of every line and after `ESC[0m`) and one dim flag (set only by `ESC[2;38;5;Nm`). `█` and `░` become `<span class="b" style="background:HEX"> </span>` (when dim, `;opacity:.45` is added inside the style) and `▓` becomes the same with `class="b h"`, so glyph width cannot break the grid; HEX is the current colour, or `#c0c0c0` when there is none. Every other character, with `&`, `<` and `>` escaped: when a colour is current, it goes in its own `<span style="color:HEX">` (one span per character); when no colour is current, it is emitted bare, with no span, and takes the page's default text colour. A plain space with no colour (every empty arena cell, the padding of lines 27 and 28) is therefore a bare space, and the status line and the legend text are bare text. `xterm256`: 0 to 15 the standard table, 16 to 231 the 6x6x6 cube with levels `[0, 95, 135, 175, 215, 255]`, 232 to 255 grey `8 + 10 * (n - 232)`, as `#rrggbb` lower case.
- `src/web/input.ts`: `keyToCommand(key: string): { type: 'dir'; dir: Dir } | { type: 'restart' } | null`. The key is lower-cased first. w, k and arrowup give up; a, h and arrowleft give left; s, j and arrowdown give down; d, l and arrowright give right; r gives restart; anything else gives null.
- `src/web/main.ts`: riders `you` (colour 51, human), `red` (196), `gold` (220), `pink` (201), all but `you` bots. The seed is the `seed` query parameter when it is an integer, else `Date.now() & 0x7fffffff`. State starts as `newGame(seed, RIDERS)`; `started = false`; `pending: Dir | undefined`. A `keydown` listener on `window` runs `keyToCommand`; for a command it calls `preventDefault()`; `dir` sets `pending` (the last key within a tick wins) and `started = true`; `restart` sets `state = newRound(state)`, `pending = undefined`, `started = true`. A `setInterval` of 100 ms, when `started`, runs `state = advanceWithBots(state, { you: pending })` and clears `pending`. After every tick and once on load the page sets `#screen.innerHTML = ansiToHtml(render(state, 'you'))`. While `started` is false, `#hint` reads `Press W A S D, an arrow key or H J K L to start`; afterwards it reads `R starts a new round`.
- `web/index.html`: classic `<script src="app.js" defer>`, a title `SSH Séance`, one `<pre id="screen">`, one `<p id="hint">`, then a fixed `<p id="about">` and a link to the repository. The `#about` text, word for word: `A resurrection of SSHTron (2016), the Tron lightcycle game played over ssh. Steer your cycle and never hit a wall or a trail. Crash and you come back as a ghost that replays your last moves, and the living must dodge it. This game needs a keyboard.` Inside `<body>`, before the script: `<noscript>SSH Séance needs JavaScript and a keyboard.</noscript>`. Black background, `pre { color: #c0c0c0 }` (the default colour for bare text from `ansiToHtml`), `font: 16px/1 ui-monospace, Menlo, Consolas, 'DejaVu Sans Mono', monospace`, `.b { display: inline-block; width: 1ch }`, `.h { box-shadow: inset 0 0 0 2px #fff }`. A judge on a phone sees the frozen first frame, the hint and the `#about` text, which says a keyboard is needed (Req 4.7).
- Build: `esbuild src/web/main.ts --bundle --format=iife --target=es2020 --outfile=web/app.js` as `npm run build:web`. esbuild is already in `node_modules` through vite (version pinned by `package-lock.json`); it is not added to `package.json`, so the lockfile stays as it is. `web/app.js` is gitignored. The page opens from `file://` and needs no server.
- `tsconfig.json` gets `"DOM"` added to `lib` (task 10.2). The ESLint `no-restricted-globals` rule covers `src/engine`, `src/render` and `src/bots` only. `ansiHtml.ts` and `input.ts` are pure by contract and not covered by that rule; their tests run in Vitest's `node` environment (`vitest.config.ts`), where `window` and `document` do not exist, so a DOM call there fails its tests. Task 10.2 also removes the stale `@xterm/xterm` entry from `eslint.config.js`.
- Deployed by a local build: `web/index.html`, `web/app.js` and an empty `.nojekyll` are committed to an orphan `gh-pages` branch and pushed there only. There is no GitHub Actions workflow.
- Same `advanceWithBots` and `render` as the SSH door. No network after load (Req 4.2); the gate walk script records every request and fails on any other origin.

## SSH door (`src/ssh/`) - local demo, built only after the gate

- `keys.ts`, pure: `parseKeys(buf: Uint8Array): Array<Dir | 'quit'>`. w, a, s, d, W, A, S, D and h, j, k, l (also upper case) map to headings as in Req 3.1, 3.2. The three bytes ESC `[` A, B, C, D map to up, down, right, left. q and byte 0x03 map to `'quit'`. An Escape byte that does not start such a sequence is ignored, and so is every other byte. Several keys in one buffer give several entries in order.
- `seat.ts`, pure (task 9.2): `seatSpecs(humanIds: string[]): RiderSpec[]` and `seatRiders(state: GameState, humanIds: string[]): GameState`. `humanIds` are ids `p1` to `p4`, sorted by number. Colours by slot: `COLORS = [51, 196, 220, 201]`; human `pK` gets `COLORS[K-1]` and `isBot: false`. Bots `b1`, `b2`, … follow, with `isBot: true` and the colours not used by a human, in `COLORS` order, until there are 4 specs. More than 4 ids throws `RangeError('seatRiders: at most 4 humans, got N')`. `seatRiders` returns `{ ...state, riders, rng }` where `{ riders, rng } = spawnRiders(seatSpecs(humanIds), state.rng)`; every other field is kept.
- `server.ts`: `ssh2.Server` listening on `127.0.0.1:2222`. The file starts its Node imports from `node:` (`node:crypto`, `node:fs`); `tsconfig.json` `types` is `["node"]` from task 11.1. Host key: RSA 2048, made once with `node:crypto` `generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'pkcs1', format: 'pem' }, privateKeyEncoding: { type: 'pkcs1', format: 'pem' } })` and stored in `.data/host_key` (gitignored). Auth: accept `none` and any password or key (Req 5.1). Local use only; README says so.
- Four slots. A round always has 4 riders: connected humans first, then bots (`seat.ts`). At start the state is `newGame(seed, seatSpecs([]))`, four bots, with `seed = Date.now() & 0x7fffffff` (the door's only randomness). A connecting client gets the lowest free id among `p1` to `p4`; until the next round it waits: its screen shows the current frame, its keys are ignored, and the line `Joining next round` follows the frame. A fifth client gets `Arena full (4 riders).` and is closed (Req 5.6). Waiting clients count toward the four.
- Each tick: `const next = advanceWithBots(state, humanInputs)`. When `next.round !== state.round` (the engine has just run `newRound` at the end of the intermission), the door sets `state = seatRiders(next, <ids of every connected client, sorted>)`, so waiting clients get their riders and disconnected ones are replaced by bots; otherwise `state = next`. Re-spawning at tick 0 of the new round is not visible, because the door renders only after it.
- Disconnect (the socket closes, or the client sends q or Ctrl+C, which close the session, Req 3.4): the client is removed, and its rider, if it is in the current round, gets `isBot: true` in the current state (`{ ...state, riders: state.riders.map(r => r.id === id ? { ...r, isBot: true } : r) }`), so `botInputs` steers it until the round ends; the next `seatRiders` drops it (Req 5.5).
- `seatRiders` after a new round and the `isBot` flip on disconnect are the only changes the door makes to a state outside `advanceWithBots`. Neither advances the game (`tick`, `phase`, trails and ghosts are unchanged), so tech.md invariant 5 holds. The door never calls `step` or `newRound` itself.
- Keys: each client keeps one `pending: Dir | undefined`. Every `data` buffer goes through `parseKeys`; each `Dir` entry overwrites `pending`, so the last heading received within a tick wins (Req 3.5); a `'quit'` entry closes the session as above. On the tick, `humanInputs[id] = pending` for every seated client, then `pending` is cleared.
- On `pty` and `shell`: check `cols >= 62` and `rows >= 28`, else write a resize message and check again on `window-change` (Req 5.4). Hide the cursor with `ESC[?25l`. Each tick every client gets `render(state, thatClientsRiderId)` (a waiting client: `render(state)` and the `Joining next round` line).
- Build and start: `npm run build:ssh` is `esbuild src/ssh/server.ts --bundle --platform=node --format=esm --packages=external --outfile=.data/server.mjs`, and `npm start` is `npm run build:ssh && node .data/server.mjs`. Node cannot run the TypeScript source directly because engine imports have no file extension.
- `ssh2` is installed with `--ignore-scripts` (task 11.1), which skips the native builds of `ssh2` and `cpu-features`; ssh2 then uses its JavaScript crypto. It is not installed with `--omit=optional`, because that would remove the optional Windows binaries of esbuild and rollup that the build and Vitest need.

## Review decisions (v1 to v2)

The first three come from the GPT review of 2026-11-22 and were checked against the files. The rest were found while reading the files for this revision.

1. Frame height. v1 said the frame is 28 lines (design) but checked for 27 terminal rows (design, requirements 5.4). Now 28 everywhere: 62x28, lines joined by `\r\n`, no trailing newline.
2. Fifth rider. `spawn.ts` does `specs.slice(0, 4)`, so a fifth rider vanished without an error. Now the engine throws `RangeError` for 0 or more than 4 specs (Req 1.8, task 3.3), and the SSH door refuses a fifth client (Req 5.6). The code fix is a task; `spawn.ts` is not changed by this spec edit.
3. Bot randomness. `botMove(state, riderId): Dir` could not return the advanced rng. Now `botInputs(state)` returns `{ inputs, rng }`, bots are visited in `riders` order, and `advanceWithBots` puts the rng back into the state before `step`.
4. Intermission was undefined. Now: riders freeze, inputs are ignored, ghosts advance, and `newRound` runs when the 30 ticks are used up (Req 1.7).
5. Ghost start. A new ghost starts at `pos: 0` and first advances on the next tick (Req 2.6). `ghostCells` does not wrap (Req 2.3), because wrapping drew the tail of the path next to the start of it.
6. Old task 7.2 ("a bot alone survives 100 ticks") contradicted Req 1.6: one rider alone ends the round on tick 1. Replaced by the 720-tick bound above, checked with four bots.
7. Quit key. Arrow keys arrive in SSH as `ESC [ A`, so Escape cannot quit. Quit is q or Ctrl+C (Req 3.3, 3.4).
8. Req 5.3 (v1) said bots fill the round only while fewer than 2 humans are connected, which left 2 or 3 humans with a round of 2 or 3 riders and no rule for the order. Now always 4 riders, humans first, bots for the rest.
9. Disconnect used to mean "crash", which needs an engine call that does not exist. Now the rider is handed to a bot until the round ends (Req 5.5).
10. xterm.js and Playwright in the repository are cut. They need installs the machine cannot take (about 0.5 GB of free RAM, 4.8 GB of disk), and a key handler on an xterm terminal usually needs a click first (not tested). The page is a `<pre>` fed by a pure converter, which keeps one renderer for both doors (tech.md, invariant 3).
11. The web door could not typecheck: `tsconfig.json` has no DOM lib. Added in task 10.2.
12. The README said `npm start`, but there was no start script. Added with the SSH door (task 11.2); until then the README says the SSH door is not built.
13. GitHub Actions (old task 1.2) is cut. The tests run locally in every task; Pages is published from a locally built `gh-pages` branch.

Review of spec v2 (2026-11-26), each finding checked against the files:

14. SSH seating. "Join at the next `newRound`" could not be done, because `step` calls `newRound` itself with the same riders. Now the pure `seatRiders` re-seats the riders right after the engine starts a new round; it and the disconnect `isBot` flip are the only door-side changes to a state. Bot ids, colours, the quit key and the last-key rule are fixed (task 9.2, 11.2).
15. `ssh2` install. `--omit=optional` would remove the optional Windows binaries of esbuild and rollup; now `--ignore-scripts`, with a backup of those two folders, and only after gate 13.1.
16. `ansiToHtml` had no rule for text with no colour. Now it is emitted bare and takes the page's default colour.
17. The judged page said nothing about the game or the keyboard. Now it has a fixed `#about` text and a `<noscript>` line (Req 4.7).

## Testing

- Unit tests per engine rule (Req 1, 2) and per helper.
- Property tests (fast-check), Kiro-only tasks, run after the gate:
  - P1: a living rider's trail never contains a duplicate cell.
  - P2: no two living riders share a head cell after any step.
  - P3: determinism, same seed + same input log twice, through `advanceWithBots`, gives equal state sequences (Req 6.2).
  - P4: `render` output is always exactly 28 lines of 62 visible cells, starts with `ESC[H`, in both phases and for a dead viewer (Req 6.3).
  - P5: a reverse input never changes `dir` (Req 1.3).
- `keys.ts` table tests (Req 3).
- Gate walk (outside the repository, written in task 10.3, run in 10.4, 10.6, 10.7 and the gates): a Playwright script that borrows the `node_modules` of the author's other entry (hypercard-reborn), system Chrome, headless. It opens the page, checks 28 lines, presses a key, waits for a crash and a ghost, presses r, and fails on any request outside the page's own origin or any console error.
- SSH: checked by hand once (task 11.3): Windows OpenSSH against the running server, one screenshot. The `ssh2.Client` integration test of v1 is cut.
