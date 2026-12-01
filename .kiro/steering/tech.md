---
inclusion: always
---

# Tech rules

- TypeScript, strict mode, Node 22. Vitest and fast-check for tests.
- The web door is bundled by esbuild into one script (`web/app.js`) and runs from static files. There is no xterm.js, no Vite page and no Playwright inside the repository. The browser walk-through script lives outside the repository and borrows another project's Playwright.
- `ssh2` (npm) for the SSH door, installed only in task 11.1 with `--ignore-scripts` (design.md, "SSH door", says why not `--omit=optional`).
- No new dependency is added without a task that says so. The machine has about 0.5 GB of free RAM and 4.8 GB of disk.

## Module boundaries

| Module | May import | Must not import |
|---|---|---|
| `src/engine/` | nothing outside `src/engine/` | `src/render`, `src/ssh`, `src/web`, `src/bots`, any Node or DOM API |
| `src/render/` | `src/engine/` | `src/ssh`, `src/web`, `src/bots`, Node or DOM APIs |
| `src/bots/` | `src/engine/` | `src/render`, `src/ssh`, `src/web`, Node or DOM APIs |
| `src/ssh/` | engine, render, bots, `ssh2`, Node | `src/web` |
| `src/web/` | engine, render, bots | `src/ssh`, Node APIs |

## Invariants

1. The engine is a pure function of (state, inputs for this tick) to next state. No clocks, no `Math.random`: randomness comes from a seeded generator held in the state. The bots follow the same rule: `botInputs(state)` returns its inputs together with the advanced generator state.
2. The same seed and the same input log produce the same game, byte for byte, in Node and in the browser.
3. Both doors render through the same `render/ansi.ts`; neither door draws the arena any other way. The web door only converts that string to HTML.
4. A tick is 100 ms in both doors.
5. Both doors advance a game only through `advanceWithBots(state, humanInputs)`. A door adds randomness only for the first seed.
6. The frame is exactly `ESC[H` plus 28 lines of 62 visible cells joined by `\r\n`, with no trailing newline (design.md, "Render").

## Running a task in Kiro

Touch only the files the task lists. Run only `npx vitest run <the task's test file>`, `npx tsc --noEmit` and `npx eslint <directory>`. Do not install packages, do not use git, and do not rewrite production files to test a test. Do not reword a task line in `tasks.md`: `tasks.meta.json` is keyed by the text of the line.
