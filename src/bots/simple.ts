// The bot riders (design.md, "Bots"). Pure: the state is not changed, and every random
// draw goes through the rng value that is returned.

import { ahead, blockedCells, cellKey, inArena, turnLeft, turnRight } from '../engine/cells'
import { nextInt } from '../engine/rng'
import { type Cell, type Dir, type GameState, type Inputs } from '../engine/types'

/** How many cells ahead a bot looks in each heading. */
export const LOOK_AHEAD = 8

/** A bot with a clear run ahead takes a clear side turn once in this many ticks, on average. */
export const SIDE_TURN_ODDS = 20

/**
 * How many cells in a row, at most `LOOK_AHEAD`, are free starting one step from `head`
 * in heading `dir`. The count stops at the first cell that is a wall or blocked.
 */
function score(head: Cell, dir: Dir, blocked: Set<string>): number {
  let cell = head
  let free = 0
  while (free < LOOK_AHEAD) {
    cell = ahead(cell, dir)
    if (!inArena(cell) || blocked.has(cellKey(cell))) break
    free += 1
  }
  return free
}

/**
 * The heading every living bot wants on the next tick, and the rng after the draws.
 * Outside phase `playing` there are no inputs and the rng is returned as it was.
 */
export function botInputs(state: GameState): { inputs: Inputs; rng: number } {
  const inputs: Inputs = {}
  let rng = state.rng
  if (state.phase !== 'playing') {
    return { inputs, rng }
  }

  const blocked = blockedCells(state)
  for (const bot of state.riders) {
    if (!bot.alive || !bot.isBot) continue

    const sides: Dir[] = [turnLeft(bot.dir), turnRight(bot.dir)]
    const candidates: Dir[] = [bot.dir, ...sides]
    const scores = candidates.map((d) => score(bot.head, d, blocked))
    const straight = scores[0] ?? 0
    let chosen: Dir = bot.dir

    if (straight === LOOK_AHEAD) {
      // A clear run ahead: keep going, with a rare turn into a side that is just as clear.
      let v: number
      ;[v, rng] = nextInt(rng, SIDE_TURN_ODDS)
      const sides8 = sides.filter((_, i) => scores[i + 1] === LOOK_AHEAD)
      if (v === 0 && sides8.length > 0) {
        let pick: number
        ;[pick, rng] = nextInt(rng, sides8.length)
        chosen = sides8[pick] ?? bot.dir
      }
    } else {
      // Take the heading with the longest free run; a tie is settled by the rng.
      const best = Math.max(...scores)
      const tied = candidates.filter((_, i) => scores[i] === best)
      if (tied.length === 1) {
        chosen = tied[0] ?? bot.dir
      } else {
        let pick: number
        ;[pick, rng] = nextInt(rng, tied.length)
        chosen = tied[pick] ?? bot.dir
      }
    }

    inputs[bot.id] = chosen
  }

  return { inputs, rng }
}
