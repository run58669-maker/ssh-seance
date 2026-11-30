// One tick of the game (design.md, "Engine", step.ts).
// Built so far (task 4.1): turns, the next head, movement with the trail, and the tick count,
// in phase `playing`. Crashes, the end of a round, intermission and ghosts come with later tasks.

import { ahead, isReverse } from './cells'
import { type GameState, type Inputs, type Rider } from './types'

/**
 * Advance the game by one tick. Pure: neither `state` nor `inputs` is changed, and no object
 * of `state` that differs in the result is shared with it.
 */
export function step(state: GameState, inputs: Inputs): GameState {
  if (state.phase !== 'playing') {
    return state
  }

  const riders = state.riders.map((rider): Rider => {
    if (!rider.alive) {
      return rider
    }
    // Step 1: a turn is applied unless it is missing or reverses the heading (Req 1.2, 1.3).
    const wanted = inputs[rider.id]
    const dir = wanted !== undefined && !isReverse(rider.dir, wanted) ? wanted : rider.dir
    // Steps 2 and 5: the head moves one cell and the trail gets that cell (Req 1.1).
    const head = ahead(rider.head, dir)
    return { ...rider, dir, head, trail: [...rider.trail, { x: head.x, y: head.y }] }
  })

  return { ...state, riders, tick: state.tick + 1 }
}
