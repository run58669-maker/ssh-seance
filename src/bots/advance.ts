// The one function both doors call to advance a game (design.md, "Bots", advance.ts).

import { step } from '../engine/step'
import { type GameState, type Inputs } from '../engine/types'
import { botInputs } from './simple'

/**
 * One tick with the bots steering themselves. `humanInputs` holds the headings the human
 * riders asked for; an entry for a bot's id is replaced by that bot's own choice.
 */
export function advanceWithBots(state: GameState, humanInputs: Inputs): GameState {
  const b = botInputs(state)
  return step({ ...state, rng: b.rng }, { ...humanInputs, ...b.inputs })
}
