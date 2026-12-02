"use strict";
(() => {
  // src/engine/types.ts
  var ARENA_WIDTH = 60;
  var ARENA_HEIGHT = 24;

  // src/engine/ghost.ts
  var GHOST_PATH_CELLS = 20;
  var GHOST_VISIBLE_CELLS = 5;
  function makeGhost(r) {
    return {
      riderId: r.id,
      color: r.color,
      path: r.trail.slice(-GHOST_PATH_CELLS).map((c) => ({ x: c.x, y: c.y })),
      pos: 0
    };
  }
  function advanceGhost(g) {
    return { ...g, pos: (g.pos + 1) % g.path.length };
  }
  function ghostCells(g) {
    return g.path.slice(Math.max(0, g.pos - (GHOST_VISIBLE_CELLS - 1)), g.pos + 1);
  }

  // src/engine/cells.ts
  function cellKey(c) {
    return `${c.x},${c.y}`;
  }
  function ahead(c, d) {
    switch (d) {
      case "up":
        return { x: c.x, y: c.y - 1 };
      case "down":
        return { x: c.x, y: c.y + 1 };
      case "left":
        return { x: c.x - 1, y: c.y };
      case "right":
        return { x: c.x + 1, y: c.y };
    }
  }
  var OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };
  var LEFT_OF = { up: "left", left: "down", down: "right", right: "up" };
  var RIGHT_OF = { up: "right", right: "down", down: "left", left: "up" };
  function isReverse(a, b) {
    return OPPOSITE[a] === b;
  }
  function turnLeft(d) {
    return LEFT_OF[d];
  }
  function turnRight(d) {
    return RIGHT_OF[d];
  }
  function inArena(c) {
    return c.x >= 0 && c.x < ARENA_WIDTH && c.y >= 0 && c.y < ARENA_HEIGHT;
  }
  function blockedCells(state2) {
    const blocked = /* @__PURE__ */ new Set();
    for (const rider of state2.riders) {
      for (const cell of rider.trail) {
        blocked.add(cellKey(cell));
      }
    }
    for (const ghost of state2.ghosts) {
      for (const cell of ghostCells(ghost)) {
        blocked.add(cellKey(cell));
      }
    }
    return blocked;
  }

  // src/engine/rng.ts
  function next(state2) {
    const s = state2 + 1831565813 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return [((t ^ t >>> 14) >>> 0) / 4294967296, s];
  }
  function nextInt(state2, n) {
    if (!Number.isInteger(n) || n <= 0) {
      throw new RangeError(`nextInt: n must be a positive integer, got ${n}`);
    }
    const [value, s] = next(state2);
    return [Math.floor(value * n), s];
  }

  // src/engine/spawn.ts
  var X_MIN = 1;
  var X_MAX = ARENA_WIDTH - 2;
  var Y_MIN = 1;
  var Y_MAX = ARENA_HEIGHT - 2;
  var SPAWN_POINTS = [
    { cell: { x: X_MIN, y: Y_MIN }, dir: "right" },
    // top-left  → face right (toward centre)
    { cell: { x: X_MAX, y: Y_MIN }, dir: "left" },
    // top-right → face left
    { cell: { x: X_MIN, y: Y_MAX }, dir: "right" },
    // bot-left  → face right
    { cell: { x: X_MAX, y: Y_MAX }, dir: "left" }
    // bot-right → face left
  ];
  function seededShuffle(arr, rngState) {
    let state2 = rngState;
    for (let i = arr.length - 1; i > 0; i--) {
      const [j, next2] = nextInt(state2, i + 1);
      state2 = next2;
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return state2;
  }
  function spawnRiders(specs, rngState) {
    if (specs.length < 1 || specs.length > SPAWN_POINTS.length) {
      throw new RangeError(`spawnRiders: 1 to 4 riders, got ${specs.length}`);
    }
    const slots = SPAWN_POINTS.map((p) => ({ ...p }));
    const rng = seededShuffle(slots, rngState);
    const riders = specs.map((spec, i) => {
      const { cell, dir } = slots[i];
      const head = { ...cell };
      return {
        id: spec.id,
        color: spec.color,
        isBot: spec.isBot,
        head,
        dir,
        alive: true,
        trail: [head]
      };
    });
    return { riders, rng };
  }

  // src/engine/game.ts
  function newGame(seed, riders) {
    const specs = riders.map(({ id, color, isBot }) => ({ id, color, isBot }));
    const { riders: spawned, rng } = spawnRiders(specs, seed);
    return {
      width: 60,
      height: 24,
      tick: 0,
      round: 1,
      riders: spawned,
      ghosts: [],
      phase: "playing",
      intermissionLeft: 0,
      winner: null,
      rng
    };
  }
  function newRound(state2) {
    const specs = state2.riders.map(({ id, color, isBot }) => ({ id, color, isBot }));
    const { riders: spawned, rng } = spawnRiders(specs, state2.rng);
    return {
      ...state2,
      tick: 0,
      round: state2.round + 1,
      riders: spawned,
      ghosts: [],
      // Req 2.5: clear every ghost on new round
      phase: "playing",
      intermissionLeft: 0,
      winner: null,
      rng
    };
  }

  // src/engine/step.ts
  function step(state2, inputs) {
    if (state2.phase === "intermission") {
      return stepIntermission(state2);
    }
    const moves = /* @__PURE__ */ new Map();
    for (const rider of state2.riders) {
      if (!rider.alive) continue;
      const wanted = inputs[rider.id];
      const dir = wanted !== void 0 && !isReverse(rider.dir, wanted) ? wanted : rider.dir;
      moves.set(rider.id, { dir, next: ahead(rider.head, dir) });
    }
    const blocked = blockedCells(state2);
    const claims = /* @__PURE__ */ new Map();
    for (const { next: next2 } of moves.values()) {
      const key = cellKey(next2);
      claims.set(key, (claims.get(key) ?? 0) + 1);
    }
    const newGhosts = [];
    const riders = state2.riders.map((rider) => {
      const move = moves.get(rider.id);
      if (!rider.alive || move === void 0) {
        return rider;
      }
      const { dir, next: next2 } = move;
      const key = cellKey(next2);
      const crashed = !inArena(next2) || blocked.has(key) || (claims.get(key) ?? 0) > 1;
      if (crashed) {
        newGhosts.push(makeGhost(rider));
        return { ...rider, dir, alive: false, trail: [] };
      }
      return { ...rider, dir, head: next2, trail: [...rider.trail, { x: next2.x, y: next2.y }] };
    });
    const ghosts = [...state2.ghosts.map(advanceGhost), ...newGhosts];
    const moved = { ...state2, riders, ghosts, tick: state2.tick + 1 };
    const living = riders.filter((rider) => rider.alive);
    if (living.length > 1) {
      return moved;
    }
    return {
      ...moved,
      phase: "intermission",
      intermissionLeft: INTERMISSION_TICKS,
      winner: living[0]?.id ?? null
    };
  }
  var INTERMISSION_TICKS = 30;
  function stepIntermission(state2) {
    const waited = {
      ...state2,
      ghosts: state2.ghosts.map(advanceGhost),
      tick: state2.tick + 1,
      intermissionLeft: state2.intermissionLeft - 1
    };
    return waited.intermissionLeft <= 0 ? newRound(waited) : waited;
  }

  // src/bots/simple.ts
  var LOOK_AHEAD = 8;
  var SIDE_TURN_ODDS = 20;
  function score(head, dir, blocked) {
    let cell = head;
    let free = 0;
    while (free < LOOK_AHEAD) {
      cell = ahead(cell, dir);
      if (!inArena(cell) || blocked.has(cellKey(cell))) break;
      free += 1;
    }
    return free;
  }
  function botInputs(state2) {
    const inputs = {};
    let rng = state2.rng;
    if (state2.phase !== "playing") {
      return { inputs, rng };
    }
    const blocked = blockedCells(state2);
    for (const bot of state2.riders) {
      if (!bot.alive || !bot.isBot) continue;
      const sides = [turnLeft(bot.dir), turnRight(bot.dir)];
      const candidates = [bot.dir, ...sides];
      const scores = candidates.map((d) => score(bot.head, d, blocked));
      const straight = scores[0] ?? 0;
      let chosen = bot.dir;
      if (straight === LOOK_AHEAD) {
        let v;
        [v, rng] = nextInt(rng, SIDE_TURN_ODDS);
        const sides8 = sides.filter((_, i) => scores[i + 1] === LOOK_AHEAD);
        if (v === 0 && sides8.length > 0) {
          let pick;
          [pick, rng] = nextInt(rng, sides8.length);
          chosen = sides8[pick] ?? bot.dir;
        }
      } else {
        const best = Math.max(...scores);
        const tied = candidates.filter((_, i) => scores[i] === best);
        if (tied.length === 1) {
          chosen = tied[0] ?? bot.dir;
        } else {
          let pick;
          [pick, rng] = nextInt(rng, tied.length);
          chosen = tied[pick] ?? bot.dir;
        }
      }
      inputs[bot.id] = chosen;
    }
    return { inputs, rng };
  }

  // src/bots/advance.ts
  function advanceWithBots(state2, humanInputs) {
    const b = botInputs(state2);
    return step({ ...state2, rng: b.rng }, { ...humanInputs, ...b.inputs });
  }

  // src/render/ansi.ts
  var ESC = "\x1B";
  var HOME = `${ESC}[H`;
  var RESET = `${ESC}[0m`;
  var FRAME_LINES = ARENA_HEIGHT + 4;
  var FRAME_CELLS = ARENA_WIDTH + 2;
  var WALL_COLOR = 240;
  var LEGEND = "Steer: WASD / arrows / hjkl   You: ";
  function colored(color, text) {
    return `${ESC}[38;5;${color}m${text}${RESET}`;
  }
  function dimmed(color, text) {
    return `${ESC}[2;38;5;${color}m${text}${RESET}`;
  }
  function fit(text) {
    return text.slice(0, FRAME_CELLS).padEnd(FRAME_CELLS);
  }
  function arenaCells(state2) {
    const shown = /* @__PURE__ */ new Map();
    const put = (key, text) => {
      if (!shown.has(key)) shown.set(key, text);
    };
    for (const rider of state2.riders) {
      if (rider.alive) put(cellKey(rider.head), colored(rider.color, "\u2593"));
    }
    for (const rider of state2.riders) {
      for (const cell of rider.trail) put(cellKey(cell), colored(rider.color, "\u2588"));
    }
    for (const ghost of state2.ghosts) {
      for (const cell of ghostCells(ghost)) put(cellKey(cell), dimmed(ghost.color, "\u2591"));
    }
    return shown;
  }
  function statusLine(state2, viewerId) {
    if (state2.phase === "playing") {
      const alive = state2.riders.filter((rider) => rider.alive).length;
      const viewer = state2.riders.find((rider) => rider.id === viewerId);
      const ghost = viewer !== void 0 && !viewer.alive ? "  You are a ghost" : "";
      return fit(`Round ${state2.round}  Alive ${alive}/${state2.riders.length}${ghost}`);
    }
    const winner = state2.winner === null ? "nobody" : state2.winner === viewerId ? "you" : state2.winner;
    const seconds = Math.ceil(state2.intermissionLeft / 10);
    return fit(`Round ${state2.round} over  Winner: ${winner}  Next round in ${seconds}s`);
  }
  function legendLine(state2, viewerId) {
    const viewer = state2.riders.find((rider) => rider.id === viewerId);
    if (viewer === void 0) return fit(LEGEND);
    return LEGEND + colored(viewer.color, "\u2593") + " ".repeat(FRAME_CELLS - LEGEND.length - 1);
  }
  function render(state2, viewerId) {
    const shown = arenaCells(state2);
    const wall = colored(WALL_COLOR, "#");
    const wallLine = colored(WALL_COLOR, "#".repeat(FRAME_CELLS));
    const lines = [wallLine];
    for (let y = 0; y < ARENA_HEIGHT; y += 1) {
      let row = wall;
      for (let x = 0; x < ARENA_WIDTH; x += 1) {
        row += shown.get(cellKey({ x, y })) ?? " ";
      }
      lines.push(row + wall);
    }
    lines.push(wallLine, statusLine(state2, viewerId), legendLine(state2, viewerId));
    return HOME + lines.join("\r\n");
  }

  // src/web/ansiHtml.ts
  var ESC2 = "\x1B";
  var HOME2 = `${ESC2}[H`;
  var DEFAULT_COLOR = "#c0c0c0";
  var SYSTEM = [
    "#000000",
    "#800000",
    "#008000",
    "#808000",
    "#000080",
    "#800080",
    "#008080",
    "#c0c0c0",
    "#808080",
    "#ff0000",
    "#00ff00",
    "#ffff00",
    "#0000ff",
    "#ff00ff",
    "#00ffff",
    "#ffffff"
  ];
  var LEVELS = [0, 95, 135, 175, 215, 255];
  function rgb(r, g, b) {
    return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  }
  function xterm256(n) {
    if (!Number.isInteger(n) || n < 0 || n > 255) return DEFAULT_COLOR;
    if (n < 16) return SYSTEM[n] ?? DEFAULT_COLOR;
    if (n < 232) {
      const c = n - 16;
      return rgb(LEVELS[Math.floor(c / 36)] ?? 0, LEVELS[Math.floor(c / 6) % 6] ?? 0, LEVELS[c % 6] ?? 0);
    }
    const grey = 8 + 10 * (n - 232);
    return rgb(grey, grey, grey);
  }
  function escapeText(ch) {
    if (ch === "&") return "&amp;";
    if (ch === "<") return "&lt;";
    if (ch === ">") return "&gt;";
    return ch;
  }
  var COLOR_PARAMS = /^(2;)?38;5;(\d{1,3})$/;
  function lineToHtml(line) {
    const chars = Array.from(line);
    let color = null;
    let dim = false;
    let html = "";
    let i = 0;
    while (i < chars.length) {
      const ch = chars[i] ?? "";
      if (ch === ESC2) {
        if (chars[i + 1] !== "[") {
          i += 1;
          continue;
        }
        let end = i + 2;
        while (end < chars.length && !/[A-Za-z]/.test(chars[end] ?? "")) end += 1;
        const params = chars.slice(i + 2, end).join("");
        if (chars[end] === "m") {
          const match = COLOR_PARAMS.exec(params);
          if (params === "0") {
            color = null;
            dim = false;
          } else if (match) {
            color = xterm256(Number(match[2]));
            if (match[1] !== void 0) dim = true;
          }
        }
        i = end + 1;
        continue;
      }
      if (ch === "\u2588" || ch === "\u2591" || ch === "\u2593") {
        const cls = ch === "\u2593" ? "b h" : "b";
        const style = `background:${color ?? DEFAULT_COLOR}${dim ? ";opacity:.45" : ""}`;
        html += `<span class="${cls}" style="${style}"> </span>`;
      } else if (color !== null) {
        html += `<span style="color:${color}">${escapeText(ch)}</span>`;
      } else {
        html += escapeText(ch);
      }
      i += 1;
    }
    return html;
  }
  function ansiToHtml(frame) {
    const body = frame.startsWith(HOME2) ? frame.slice(HOME2.length) : frame;
    return body.split("\r\n").map(lineToHtml).join("\n");
  }

  // src/web/input.ts
  function keyToCommand(key) {
    switch (key.toLowerCase()) {
      case "w":
      case "k":
      case "arrowup":
        return { type: "dir", dir: "up" };
      case "a":
      case "h":
      case "arrowleft":
        return { type: "dir", dir: "left" };
      case "s":
      case "j":
      case "arrowdown":
        return { type: "dir", dir: "down" };
      case "d":
      case "l":
      case "arrowright":
        return { type: "dir", dir: "right" };
      case "r":
        return { type: "restart" };
      default:
        return null;
    }
  }

  // src/web/main.ts
  var VIEWER = "you";
  var RIDERS = [
    { id: VIEWER, color: 51, isBot: false },
    { id: "red", color: 196, isBot: true },
    { id: "gold", color: 220, isBot: true },
    { id: "pink", color: 201, isBot: true }
  ];
  var TICK_MS = 100;
  var HINT_BEFORE = "Press W A S D, an arrow key or H J K L to start";
  var HINT_AFTER = "R starts a new round";
  function readSeed() {
    const raw = new URLSearchParams(window.location.search).get("seed");
    if (raw !== null && /^-?\d+$/.test(raw)) {
      const seed = Number(raw);
      if (Number.isSafeInteger(seed)) return seed;
    }
    return Date.now() & 2147483647;
  }
  var state = newGame(readSeed(), RIDERS);
  var started = false;
  var pending;
  var screen = document.getElementById("screen");
  var hint = document.getElementById("hint");
  function draw() {
    if (screen) screen.innerHTML = ansiToHtml(render(state, VIEWER));
  }
  function showHint() {
    if (hint) hint.textContent = started ? HINT_AFTER : HINT_BEFORE;
  }
  window.addEventListener("keydown", (event) => {
    const command = keyToCommand(event.key);
    if (command === null) return;
    event.preventDefault();
    if (command.type === "dir") {
      pending = command.dir;
    } else {
      state = newRound(state);
      pending = void 0;
    }
    started = true;
    showHint();
  });
  setInterval(() => {
    if (!started) return;
    state = advanceWithBots(state, { [VIEWER]: pending });
    pending = void 0;
    draw();
  }, TICK_MS);
  draw();
  showHint();
})();
