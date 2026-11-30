// One tick of the game (design.md, "Engine", step.ts).
// Built so far (tasks 4.1 to 4.3): turns, the next head, crashes, movement with the trail,
// the tick count, the end of a round and the intermission. Ghosts come with task 5.2.

import { ahead, blockedCells, cellKey, inArena, isReverse } from './cells'
import { newRound } from './game'
import { type Cell, type Dir, type GameState, type Inputs, type Rider } from './types'

/**
 * Advance the game by one tick. Pure: neither `state` nor `inputs` is changed, and no object
 * of `state` that differs in the result is shared with it.
 */
export function step(state: GameState, inputs: Inputs): GameState {
  if (state.phase === 'intermission') {
    return stepIntermission(state)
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

  // Step 8: the tick count, and the end of the round when at most one rider is left (Req 1.6).
  const moved: GameState = { ...state, riders, tick: state.tick + 1 }
  const living = riders.filter((rider) => rider.alive)
  if (living.length > 1) {
    return moved
  }
  return {
    ...moved,
    phase: 'intermission',
    intermissionLeft: INTERMISSION_TICKS,
    winner: living[0]?.id ?? null,
  }
}

/** How many ticks the result of a round stays on screen before the next round starts. */
export const INTERMISSION_TICKS = 30

/**
 * One tick of the pause between rounds (Req 1.7): inputs are not read and riders do not move.
 * When the count reaches 0 the result is the next round.
 */
function stepIntermission(state: GameState): GameState {
  const waited: GameState = {
    ...state,
    tick: state.tick + 1,
    intermissionLeft: state.intermissionLeft - 1,
  }
  return waited.intermissionLeft <= 0 ? newRound(waited) : waited
}
