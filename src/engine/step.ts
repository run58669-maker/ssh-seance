// One tick of the game (design.md, "Engine", step.ts).
// Built so far (tasks 4.1 and 4.2): turns, the next head, crashes, movement with the trail,
// and the tick count, in phase `playing`. The end of a round, intermission and ghosts come
// with later tasks.

import { ahead, blockedCells, cellKey, inArena, isReverse } from './cells'
import { type Cell, type Dir, type GameState, type Inputs, type Rider } from './types'

/**
 * Advance the game by one tick. Pure: neither `state` nor `inputs` is changed, and no object
 * of `state` that differs in the result is shared with it.
 */
export function step(state: GameState, inputs: Inputs): GameState {
  if (state.phase !== 'playing') {
    return state
  }

  // Steps 1 and 2: the heading and the next head of every living rider.
  const moves = new Map<string, { dir: Dir; next: Cell }>()
  for (const rider of state.riders) {
    if (!rider.alive) continue
    // A turn is applied unless it is missing or reverses the heading (Req 1.2, 1.3).
    const wanted = inputs[rider.id]
    const dir = wanted !== undefined && !isReverse(rider.dir, wanted) ? wanted : rider.dir
    moves.set(rider.id, { dir, next: ahead(rider.head, dir) })
  }

  // Step 3: what is blocked, from the state as it was before this tick.
  const blocked = blockedCells(state)
  const claims = new Map<string, number>()
  for (const { next } of moves.values()) {
    const key = cellKey(next)
    claims.set(key, (claims.get(key) ?? 0) + 1)
  }

  const riders = state.riders.map((rider): Rider => {
    const move = moves.get(rider.id)
    if (!rider.alive || move === undefined) {
      return rider
    }
    const { dir, next } = move
    const key = cellKey(next)
    // Step 4: a wall, a trail, or the same next head as another rider (Req 1.4, 1.5).
    const crashed = !inArena(next) || blocked.has(key) || (claims.get(key) ?? 0) > 1
    if (crashed) {
      // Step 5, crash half: the head stays where it is.
      return { ...rider, dir, alive: false }
    }
    // Step 5, survivors: the head moves one cell and the trail gets that cell (Req 1.1).
    return { ...rider, dir, head: next, trail: [...rider.trail, { x: next.x, y: next.y }] }
  })

  return { ...state, riders, tick: state.tick + 1 }
}
