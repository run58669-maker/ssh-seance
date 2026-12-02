// Seats for a round of the SSH door (design.md, "SSH door"). Pure: no Node API.
// A round always has 4 riders: connected humans first, then bots.

import { spawnRiders, type RiderSpec } from '../engine/spawn'
import { type GameState } from '../engine/types'

/** ANSI 256 colours by slot: `p1` to `p4` own them in this order. */
const COLORS: readonly number[] = [51, 196, 220, 201]

/**
 * The four rider specs of a round.
 * `humanIds` are ids `p1` to `p4`, sorted by number. Human `pK` gets
 * `COLORS[K-1]`. Bots `b1`, `b2`, … follow with the colours no human uses,
 * in `COLORS` order, until there are 4 specs.
 */
export function seatSpecs(humanIds: string[]): RiderSpec[] {
  if (humanIds.length > COLORS.length) {
    throw new RangeError(`seatRiders: at most 4 humans, got ${humanIds.length}`)
  }
  const specs: RiderSpec[] = humanIds.map((id) => ({
    id,
    color: COLORS[Number(id.slice(1)) - 1] as number,
    isBot: false,
  }))
  const used = new Set(specs.map((spec) => spec.color))
  let bot = 1
  for (const color of COLORS) {
    if (used.has(color)) continue
    specs.push({ id: `b${bot}`, color, isBot: true })
    bot += 1
  }
  return specs
}

/**
 * `state` with its riders replaced by the seats for `humanIds`, spawned with
 * `state.rng`. Every other field is kept. Called right after the engine has
 * started a new round; the input state is not changed.
 */
export function seatRiders(state: GameState, humanIds: string[]): GameState {
  const { riders, rng } = spawnRiders(seatSpecs(humanIds), state.rng)
  return { ...state, riders, rng }
}
