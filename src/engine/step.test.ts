import { describe, expect, it } from 'vitest'
import { step } from './step'
import { type GameState, type Rider } from './types'

function rider(id: string, x: number, y: number, dir: Rider['dir'], alive = true): Rider {
  return { id, color: 1, head: { x, y }, dir, alive, trail: [{ x, y }], isBot: false }
}

/** Two living riders far apart in the middle of the arena, and one dead rider. */
function playing(): GameState {
  return {
    width: 60,
    height: 24,
    tick: 7,
    round: 1,
    riders: [rider('a', 10, 10, 'right'), rider('b', 40, 12, 'up'), rider('dead', 20, 5, 'down', false)],
    ghosts: [],
    phase: 'playing',
    intermissionLeft: 0,
    winner: null,
    rng: 123,
  }
}

function byId(state: GameState, id: string): Rider {
  const found = state.riders.find((r) => r.id === id)
  if (!found) throw new Error(`no rider ${id}`)
  return found
}

describe('step: turns (Req 1.2, 1.3)', () => {
  it('a turn is applied', () => {
    const next = step(playing(), { a: 'up' })
    expect(byId(next, 'a').dir).toBe('up')
    expect(byId(next, 'a').head).toEqual({ x: 10, y: 9 })
  })

  it('a reverse is ignored', () => {
    const next = step(playing(), { a: 'left' })
    expect(byId(next, 'a').dir).toBe('right')
    expect(byId(next, 'a').head).toEqual({ x: 11, y: 10 })
  })

  it('an undefined input keeps the heading', () => {
    const next = step(playing(), { a: undefined })
    expect(byId(next, 'a').dir).toBe('right')
    expect(byId(next, 'b').dir).toBe('up')
  })

  it('an input for a dead or unknown id is ignored', () => {
    const next = step(playing(), { dead: 'left', nobody: 'up' })
    expect(byId(next, 'dead')).toEqual(rider('dead', 20, 5, 'down', false))
    expect(next.riders.map((r) => r.id)).toEqual(['a', 'b', 'dead'])
    expect(byId(next, 'a').head).toEqual({ x: 11, y: 10 })
    expect(byId(next, 'b').head).toEqual({ x: 40, y: 11 })
  })
})

describe('step: movement and trail (Req 1.1)', () => {
  it('the head moves one cell', () => {
    const next = step(playing(), {})
    expect(byId(next, 'a').head).toEqual({ x: 11, y: 10 })
    expect(byId(next, 'b').head).toEqual({ x: 40, y: 11 })
  })

  it('the trail grows by one and its last cell equals the new head', () => {
    const next = step(step(playing(), {}), { a: 'down' })
    const a = byId(next, 'a')
    expect(a.trail).toEqual([
      { x: 10, y: 10 },
      { x: 11, y: 10 },
      { x: 11, y: 11 },
    ])
    expect(a.trail[a.trail.length - 1]).toEqual(a.head)
  })

  it('a dead rider is unchanged', () => {
    const next = step(playing(), {})
    expect(byId(next, 'dead')).toEqual(rider('dead', 20, 5, 'down', false))
  })

  it('tick grows by 1', () => {
    expect(step(playing(), {}).tick).toBe(8)
  })
})

describe('step: purity', () => {
  it('the input state deep-equals a copy taken before the call', () => {
    const state = playing()
    const inputs = { a: 'up', b: 'left' } as const
    const copy: unknown = JSON.parse(JSON.stringify(state))
    step(state, inputs)
    expect(state).toEqual(copy)
    expect(inputs).toEqual({ a: 'up', b: 'left' })
  })

  it('the head object of the input state is not mutated', () => {
    const state = playing()
    const head = byId(state, 'a').head
    const next = step(state, {})
    expect(head).toEqual({ x: 10, y: 10 })
    expect(byId(state, 'a').head).toBe(head)
    expect(byId(next, 'a').head).not.toBe(head)
  })

  it('a head shared with the first trail cell, as spawn makes it, stays as it was', () => {
    const state = playing()
    const a = byId(state, 'a')
    a.trail = [a.head]
    const next = step(state, {})
    expect(a.head).toEqual({ x: 10, y: 10 })
    expect(byId(next, 'a').trail[0]).toEqual({ x: 10, y: 10 })
    expect(byId(next, 'a').head).not.toBe(byId(next, 'a').trail[1])
  })
})
