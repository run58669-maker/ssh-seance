// Pure cell and heading helpers (design.md, "Engine", cells.ts).

import { ghostCells } from './ghost'
import { ARENA_HEIGHT, ARENA_WIDTH, type Cell, type Dir, type GameState } from './types'

/** The key of a cell in a set or a map: "x,y". */
export function cellKey(c: Cell): string {
  return `${c.x},${c.y}`
}

/** The cell one step from `c` in heading `d`, as a new object. It may be outside the arena. */
export function ahead(c: Cell, d: Dir): Cell {
  switch (d) {
    case 'up':
      return { x: c.x, y: c.y - 1 }
    case 'down':
      return { x: c.x, y: c.y + 1 }
    case 'left':
      return { x: c.x - 1, y: c.y }
    case 'right':
      return { x: c.x + 1, y: c.y }
  }
}

const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' }
const LEFT_OF: Record<Dir, Dir> = { up: 'left', left: 'down', down: 'right', right: 'up' }
const RIGHT_OF: Record<Dir, Dir> = { up: 'right', right: 'down', down: 'left', left: 'up' }

/** True when `b` is the opposite heading of `a`. */
export function isReverse(a: Dir, b: Dir): boolean {
  return OPPOSITE[a] === b
}

export function turnLeft(d: Dir): Dir {
  return LEFT_OF[d]
}

export function turnRight(d: Dir): Dir {
  return RIGHT_OF[d]
}

/** True when `c` is inside the arena: x in 0..59 and y in 0..23. */
export function inArena(c: Cell): boolean {
  return c.x >= 0 && c.x < ARENA_WIDTH && c.y >= 0 && c.y < ARENA_HEIGHT
}

/**
 * The keys of the cells a rider cannot enter: every trail cell of every rider and the cells
 * every ghost covers at its current `pos` (Req 1.4, 2.3).
 * Walls are not in the set; callers test `inArena`.
 */
export function blockedCells(state: GameState): Set<string> {
  const blocked = new Set<string>()
  for (const rider of state.riders) {
    for (const cell of rider.trail) {
      blocked.add(cellKey(cell))
    }
  }
  for (const ghost of state.ghosts) {
    for (const cell of ghostCells(ghost)) {
      blocked.add(cellKey(cell))
    }
  }
  return blocked
}
