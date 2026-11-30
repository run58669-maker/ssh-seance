// Ghost helpers (design.md, "Engine", ghost.ts). Pure: nothing given is changed.

import { type Cell, type Ghost, type Rider } from './types'

/** How many of a crashed rider's last trail cells its ghost replays (Req 2.1). */
export const GHOST_PATH_CELLS = 20

/** How many cells of its path a ghost covers at once: the current cell and up to 4 behind it (Req 2.3). */
export const GHOST_VISIBLE_CELLS = 5

/** The ghost of a crashed rider: its last 20 trail cells, oldest first, starting at the first one (Req 2.1, 2.6). */
export function makeGhost(r: Rider): Ghost {
  return {
    riderId: r.id,
    color: r.color,
    path: r.trail.slice(-GHOST_PATH_CELLS).map((c) => ({ x: c.x, y: c.y })),
    pos: 0,
  }
}

/** The ghost one tick later: one cell further along its path, back to the start after the last cell (Req 2.2). */
export function advanceGhost(g: Ghost): Ghost {
  return { ...g, pos: (g.pos + 1) % g.path.length }
}

/** The cells a ghost covers now: oldest first, the current cell last, 1 to 5 cells, no wrapping (Req 2.3). */
export function ghostCells(g: Ghost): Cell[] {
  return g.path.slice(Math.max(0, g.pos - (GHOST_VISIBLE_CELLS - 1)), g.pos + 1)
}
