import { describe, expect, it } from 'vitest'
import { newGame } from '../engine/game'
import { nextInt } from '../engine/rng'
import { step } from '../engine/step'
import { type Cell, type Dir, type GameState, type Rider } from '../engine/types'
import { botInputs } from './simple'

const FOUR_BOTS = [
  { id: 'a', color: 1, isBot: true },
  { id: 'b', color: 2, isBot: true },
  { id: 'c', color: 3, isBot: true },
  { id: 'd', color: 4, isBot: true },
]

const REVERSE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' }
const LEFT: Record<Dir, Dir> = { up: 'left', left: 'down', down: 'right', right: 'up' }
const RIGHT: Record<Dir, Dir> = { up: 'right', right: 'down', down: 'left', left: 'up' }
const DELTA: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

function bot(id: string, x: number, y: number, dir: Dir): Rider {
  return { id, color: 1, head: { x, y }, dir, alive: true, trail: [{ x, y }], isBot: true }
}

/** A dead rider whose trail is the given cells: a wall for the test. */
function wall(cells: [number, number][]): Rider {
  const trail: Cell[] = cells.map(([x, y]) => ({ x, y }))
  return { id: 'wall', color: 9, head: { x: 0, y: 0 }, dir: 'up', alive: false, trail, isBot: true }
}

function playing(riders: Rider[], rng = 7): GameState {
  return {
    width: 60,
    height: 24,
    tick: 0,
    round: 1,
    riders,
    ghosts: [],
    phase: 'playing',
    intermissionLeft: 0,
    winner: null,
    rng,
  }
}

/** The score of the design, written again here from its text: free cells in a row, at most 8. */
function scoreInTest(state: GameState, rider: Rider, dir: Dir): number {
  const taken = new Set<string>()
  for (const r of state.riders) for (const c of r.trail) taken.add(`${c.x},${c.y}`)
  const [dx, dy] = DELTA[dir]
  let n = 0
  for (let i = 1; i <= 8; i += 1) {
    const x = rider.head.x + dx * i
    const y = rider.head.y + dy * i
    if (x < 0 || x > 59 || y < 0 || y > 23 || taken.has(`${x},${y}`)) break
    n += 1
  }
  return n
}

/** Every playing state that four bots pass through from the given seed, up to `limit` states. */
function driven(seed: number, limit: number): GameState[] {
  const states: GameState[] = []
  let state = newGame(seed, FOUR_BOTS)
  while (state.phase === 'playing' && states.length < limit) {
    states.push(state)
    const b = botInputs(state)
    state = step({ ...state, rng: b.rng }, b.inputs)
  }
  return states
}

const SEEDS = [1, 2, 3, 4, 5]

/** A seed whose first draw of 20 is `want0 ? 0 : not 0`. */
function seedWhereFirstDrawIs(zero: boolean): number {
  for (let seed = 1; seed < 5000; seed += 1) {
    if ((nextInt(seed, 20)[0] === 0) === zero) return seed
  }
  throw new Error('no such seed below 5000')
}

describe('botInputs', () => {
  it('outside phase playing the result is { inputs: {}, rng: state.rng }', () => {
    const state: GameState = { ...newGame(3, FOUR_BOTS), phase: 'intermission', intermissionLeft: 12 }
    expect(botInputs(state)).toEqual({ inputs: {}, rng: state.rng })
  })

  it('the same state gives the same result', () => {
    for (const seed of SEEDS) {
      const state = newGame(seed, FOUR_BOTS)
      expect(botInputs(state)).toEqual(botInputs(state))
    }
    const later = driven(2, 40)[39]
    if (!later) throw new Error('seed 2 ended before 40 states')
    expect(botInputs(later)).toEqual(botInputs(later))
  })

  it("a heading is never the reverse of the rider's dir", () => {
    let checked = 0
    for (const seed of SEEDS) {
      for (const state of driven(seed, 200)) {
        const { inputs } = botInputs(state)
        for (const rider of state.riders) {
          const wanted = inputs[rider.id]
          if (wanted === undefined) continue
          expect(wanted).not.toBe(REVERSE[rider.dir])
          checked += 1
        }
      }
    }
    expect(checked).toBeGreaterThan(200)
  })

  it('only living bots get an entry', () => {
    const human: Rider = { ...bot('human', 10, 10, 'right'), isBot: false }
    const dead: Rider = { ...bot('dead', 20, 5, 'down'), alive: false }
    const { inputs } = botInputs(playing([human, bot('b1', 30, 12, 'up'), dead, bot('b2', 45, 18, 'left')]))
    expect(Object.keys(inputs).sort()).toEqual(['b1', 'b2'])
  })

  it("the chosen heading's score equals the maximum candidate score, unless the 1-in-20 side turn fired", () => {
    let states = 0
    let choices = 0
    let sideTurns = 0
    for (const seed of SEEDS) {
      for (const state of driven(seed, 200)) {
        states += 1
        const { inputs } = botInputs(state)
        for (const rider of state.riders) {
          if (!rider.alive) continue
          const wanted = inputs[rider.id]
          if (wanted === undefined) throw new Error(`no input for living bot ${rider.id}`)
          const candidates: Dir[] = [rider.dir, LEFT[rider.dir], RIGHT[rider.dir]]
          expect(candidates).toContain(wanted)
          const best = Math.max(...candidates.map((d) => scoreInTest(state, rider, d)))
          if (scoreInTest(state, rider, rider.dir) === 8 && wanted !== rider.dir) {
            // The side turn: allowed only into a side that is as clear as straight ahead.
            expect(scoreInTest(state, rider, wanted)).toBe(8)
            sideTurns += 1
          } else {
            expect(scoreInTest(state, rider, wanted)).toBe(best)
          }
          choices += 1
        }
      }
    }
    expect(states).toBeGreaterThanOrEqual(50)
    expect(choices).toBeGreaterThan(200)
    expect(sideTurns).toBeGreaterThan(0)
  })

  it('a bot one cell from a wall turns', () => {
    for (const x of [58, 59]) {
      const { inputs } = botInputs(playing([bot('b', x, 12, 'right')]))
      expect(['up', 'down']).toContain(inputs.b)
    }
    const { inputs } = botInputs(playing([bot('b', 30, 1, 'up')]))
    expect(['left', 'right']).toContain(inputs.b)
  })

  it('in a one-wide corridor it takes the only free heading', () => {
    // Heading right at (10,10): the cell ahead and the cell below are taken, only up is free.
    const state = playing([
      bot('b', 10, 10, 'right'),
      wall([
        [11, 10],
        [10, 11],
      ]),
    ])
    expect(botInputs(state).inputs.b).toBe('up')

    // Heading up at (20,10) with a wall on the left and on the right: straight on.
    const corridor = playing([
      bot('b', 20, 10, 'up'),
      wall([
        [19, 10],
        [21, 10],
        [20, 5],
      ]),
    ])
    expect(botInputs(corridor).inputs.b).toBe('up')
  })

  it('a bot takes the longer of two short runs', () => {
    // Heading right at (10,10): ahead is blocked at once, up has 2 free cells, down has 5.
    const state = playing([
      bot('b', 10, 10, 'right'),
      wall([
        [11, 10],
        [10, 7],
        [10, 16],
      ]),
    ])
    expect(botInputs(state).inputs.b).toBe('down')
  })

  it('the returned rng differs from state.rng whenever a tie or a straight-ahead draw happened', () => {
    // Straight ahead is clear for 8 cells: one draw of 20.
    const open = playing([bot('b', 30, 12, 'right')], seedWhereFirstDrawIs(false))
    const openResult = botInputs(open)
    expect(openResult.rng).not.toBe(open.rng)
    expect(openResult.rng).toBe(nextInt(open.rng, 20)[1])
    expect(openResult.inputs.b).toBe('right')

    // At the right wall, up and down tie at 8: one draw of 2 settles it.
    const tie = playing([bot('b', 59, 12, 'right')], 11)
    const tieResult = botInputs(tie)
    const [pick, after] = nextInt(tie.rng, 2)
    expect(tieResult.rng).toBe(after)
    expect(tieResult.rng).not.toBe(tie.rng)
    expect(tieResult.inputs.b).toBe((['up', 'down'] as const)[pick])
  })

  it('a three-way tie is listed as dir, left, right', () => {
    // Boxed in on all three sides: every score is 0.
    for (const rng of [1, 2, 3, 4, 5, 6]) {
      const state = playing(
        [
          bot('b', 10, 10, 'right'),
          wall([
            [11, 10],
            [10, 9],
            [10, 11],
          ]),
        ],
        rng,
      )
      const [pick, after] = nextInt(rng, 3)
      expect(botInputs(state)).toEqual({ inputs: { b: (['right', 'up', 'down'] as const)[pick] }, rng: after })
    }
  })

  it('the rng is returned as it was when no draw happened', () => {
    const state = playing([
      bot('b', 10, 10, 'right'),
      wall([
        [11, 10],
        [10, 11],
      ]),
    ])
    expect(botInputs(state).rng).toBe(state.rng)
  })

  it('the side turn fires when the draw of 20 is 0, into a side picked by the next draw', () => {
    const seed = seedWhereFirstDrawIs(true)
    const state = playing([bot('b', 30, 12, 'right')], seed)
    const [, afterFirst] = nextInt(seed, 20)
    const [pick, afterSecond] = nextInt(afterFirst, 2)
    expect(botInputs(state)).toEqual({ inputs: { b: (['up', 'down'] as const)[pick] }, rng: afterSecond })
  })

  it('the side turn goes only into a side that is clear for 8 cells', () => {
    const seed = seedWhereFirstDrawIs(true)
    // Heading right along the top row: left of right is up, which is the wall.
    const top = playing([bot('b', 30, 0, 'right')], seed)
    expect(botInputs(top).inputs.b).toBe('down')
    // Up is the wall and down is blocked 3 cells away: no side is clear, so straight on.
    const none = playing([bot('b', 30, 0, 'right'), wall([[30, 3]])], seed)
    expect(botInputs(none)).toEqual({ inputs: { b: 'right' }, rng: nextInt(seed, 20)[1] })
  })

  it('two bots draw one after the other from the same rng', () => {
    // A seed whose first two draws of 20 are both not 0, so neither bot makes a second draw.
    let seed = 1
    while (nextInt(seed, 20)[0] === 0 || nextInt(nextInt(seed, 20)[1], 20)[0] === 0) seed += 1
    const second = nextInt(seed, 20)[1]
    const state = playing([bot('b1', 20, 6, 'right'), bot('b2', 20, 18, 'right')], seed)
    expect(botInputs(state).rng).toBe(nextInt(second, 20)[1])
  })

  it('the input state is not mutated', () => {
    const state = driven(4, 30)[29]
    if (!state) throw new Error('seed 4 ended before 30 states')
    const copy: unknown = JSON.parse(JSON.stringify(state))
    botInputs(state)
    expect(state).toEqual(copy)
  })
})
