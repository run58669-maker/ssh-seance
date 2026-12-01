import { describe, expect, it } from 'vitest'
import { newGame } from '../engine/game'
import { step } from '../engine/step'
import { type GameState, type Rider } from '../engine/types'
import { advanceWithBots } from './advance'
import { botInputs } from './simple'

const ONE_HUMAN = [
  { id: 'you', color: 1, isBot: false },
  { id: 'b1', color: 2, isBot: true },
  { id: 'b2', color: 3, isBot: true },
  { id: 'b3', color: 4, isBot: true },
]

const FOUR_BOTS = [
  { id: 'a', color: 1, isBot: true },
  { id: 'b', color: 2, isBot: true },
  { id: 'c', color: 3, isBot: true },
  { id: 'd', color: 4, isBot: true },
]

function byId(state: GameState, id: string): Rider {
  const found = state.riders.find((r) => r.id === id)
  if (!found) throw new Error(`no rider ${id}`)
  return found
}

/** A game with the human in the middle heading right and one bot heading up, far apart. */
function middle(): GameState {
  const game = newGame(9, ONE_HUMAN)
  return {
    ...game,
    riders: game.riders.map((r) => {
      if (r.id === 'you') return { ...r, head: { x: 30, y: 12 }, dir: 'right', trail: [{ x: 30, y: 12 }] }
      if (r.id === 'b1') return { ...r, head: { x: 10, y: 6 }, dir: 'up', trail: [{ x: 10, y: 6 }] }
      return r
    }),
  }
}

describe('advanceWithBots', () => {
  it('it equals step({ ...state, rng }, { ...humanInputs, ...bot inputs }) for a fixed state', () => {
    const state = middle()
    const humanInputs = { you: 'up' } as const
    const b = botInputs(state)
    expect(Object.keys(b.inputs).sort()).toEqual(['b1', 'b2', 'b3'])
    expect(b.rng).not.toBe(state.rng)
    expect(advanceWithBots(state, humanInputs)).toEqual(
      step({ ...state, rng: b.rng }, { ...humanInputs, ...b.inputs }),
    )
  })

  it('the rng of the result is the rng after the bots drew', () => {
    const state = middle()
    expect(advanceWithBots(state, {}).rng).toBe(botInputs(state).rng)
  })

  it('human inputs for a human rider are applied', () => {
    const next = advanceWithBots(middle(), { you: 'down' })
    expect(byId(next, 'you').dir).toBe('down')
    expect(byId(next, 'you').head).toEqual({ x: 30, y: 13 })
  })

  it('a human rider with no input keeps its heading', () => {
    const next = advanceWithBots(middle(), {})
    expect(byId(next, 'you').dir).toBe('right')
    expect(byId(next, 'you').head).toEqual({ x: 31, y: 12 })
  })

  it('a bot is never steered by humanInputs', () => {
    const state = middle()
    const own = botInputs(state).inputs.b1
    if (own === undefined) throw new Error('b1 has no input')
    // The bot heads up with a clear run; ask for a heading it did not choose.
    const other = own === 'left' ? 'right' : 'left'
    const next = advanceWithBots(state, { b1: other })
    expect(byId(next, 'b1').dir).toBe(own)
    expect(next).toEqual(advanceWithBots(state, {}))
  })

  it('the same inputs twice give equal results', () => {
    const state = middle()
    expect(advanceWithBots(state, { you: 'up' })).toEqual(advanceWithBots(state, { you: 'up' }))
  })

  it('the input state is not mutated', () => {
    const state = middle()
    const copy: unknown = JSON.parse(JSON.stringify(state))
    advanceWithBots(state, { you: 'up' })
    expect(state).toEqual(copy)
  })

  it.each([1, 2, 3, 4, 5])(
    'for seed %i, four bots driven only by advanceWithBots reach phase intermission within 720 steps and reach round 2 within 30 more steps',
    (seed) => {
      let state = newGame(seed, FOUR_BOTS)
      let steps = 0
      while (state.phase === 'playing' && steps < 720) {
        state = advanceWithBots(state, {})
        steps += 1
      }
      expect(state.phase).toBe('intermission')
      expect(state.round).toBe(1)
      // The bots look ahead, so a round lasts longer than a blind run into the first wall.
      expect(steps).toBeGreaterThan(60)

      let more = 0
      while (state.round === 1 && more < 30) {
        state = advanceWithBots(state, {})
        more += 1
      }
      expect(state.round).toBe(2)
      expect(state.phase).toBe('playing')
      expect(more).toBe(30)
    },
  )
})
