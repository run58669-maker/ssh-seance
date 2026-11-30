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

function withRiders(riders: Rider[]): GameState {
  return { ...playing(), riders }
}

/** A rider whose trail is the given cells, oldest first; its head is the last one. */
function trailed(id: string, cells: [number, number][], dir: Rider['dir']): Rider {
  const trail = cells.map(([x, y]) => ({ x, y }))
  const last = trail[trail.length - 1]
  if (!last) throw new Error('trailed: at least one cell')
  return { id, color: 1, head: { x: last.x, y: last.y }, dir, alive: true, trail, isBot: false }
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

describe('step: crashes (Req 1.4, 1.5)', () => {
  it('a rider moving right at x=59 crashes', () => {
    const next = step(withRiders([rider('a', 59, 10, 'right'), rider('b', 40, 12, 'up')]), {})
    expect(byId(next, 'a').alive).toBe(false)
    expect(byId(next, 'a').head).toEqual({ x: 59, y: 10 })
  })

  it.each([
    ['up at y=0', 30, 0, 'up'],
    ['down at y=23', 30, 23, 'down'],
    ['left at x=0', 0, 10, 'left'],
  ] as const)('a rider moving %s crashes', (_name, x, y, dir) => {
    const next = step(withRiders([rider('a', x, y, dir), rider('b', 40, 12, 'up')]), {})
    expect(byId(next, 'a').alive).toBe(false)
    expect(byId(next, 'a').head).toEqual({ x, y })
  })

  it('a rider that moves onto the last cell before each wall does not crash', () => {
    const next = step(
      withRiders([
        rider('a', 58, 5, 'right'),
        rider('b', 20, 22, 'down'),
        rider('c', 1, 15, 'left'),
        rider('d', 40, 1, 'up'),
      ]),
      {},
    )
    expect(next.riders.map((r) => r.alive)).toEqual([true, true, true, true])
    expect(byId(next, 'a').head).toEqual({ x: 59, y: 5 })
    expect(byId(next, 'b').head).toEqual({ x: 20, y: 23 })
    expect(byId(next, 'c').head).toEqual({ x: 0, y: 15 })
    expect(byId(next, 'd').head).toEqual({ x: 40, y: 0 })
  })

  it('a rider moving into its own trail crashes', () => {
    const a = trailed(
      'a',
      [
        [10, 10],
        [11, 10],
        [11, 11],
        [10, 11],
      ],
      'left',
    )
    const next = step(withRiders([a, rider('b', 40, 12, 'up')]), { a: 'up' })
    expect(byId(next, 'a').alive).toBe(false)
    expect(byId(next, 'a').head).toEqual({ x: 10, y: 11 })
  })

  it("a rider moving into another rider's trail crashes", () => {
    const b = trailed(
      'b',
      [
        [12, 8],
        [12, 9],
        [12, 10],
        [12, 11],
        [12, 12],
      ],
      'down',
    )
    const next = step(withRiders([rider('a', 11, 10, 'right'), b]), {})
    expect(byId(next, 'a').alive).toBe(false)
    expect(byId(next, 'a').head).toEqual({ x: 11, y: 10 })
    expect(byId(next, 'b').alive).toBe(true)
    expect(byId(next, 'b').head).toEqual({ x: 12, y: 13 })
  })

  it("a rider moving into a dead rider's trail crashes", () => {
    const wreck = { ...trailed('w', [[12, 10]], 'up'), alive: false }
    const next = step(withRiders([rider('a', 11, 10, 'right'), wreck, rider('b', 40, 12, 'up')]), {})
    expect(byId(next, 'a').alive).toBe(false)
  })

  it('two riders whose next heads are the same cell both crash', () => {
    const next = step(
      withRiders([rider('a', 10, 10, 'right'), rider('b', 12, 10, 'left'), rider('c', 40, 12, 'up')]),
      {},
    )
    expect(byId(next, 'a').alive).toBe(false)
    expect(byId(next, 'b').alive).toBe(false)
    expect(byId(next, 'a').head).toEqual({ x: 10, y: 10 })
    expect(byId(next, 'b').head).toEqual({ x: 12, y: 10 })
  })

  it('two riders that meet at a corner cell both crash', () => {
    const next = step(withRiders([rider('a', 10, 10, 'right'), rider('b', 11, 11, 'up')]), {})
    expect(byId(next, 'a').alive).toBe(false)
    expect(byId(next, 'b').alive).toBe(false)
  })

  it('two adjacent riders facing each other (they would swap cells) both crash', () => {
    const next = step(
      withRiders([rider('a', 10, 10, 'right'), rider('b', 11, 10, 'left'), rider('c', 40, 12, 'up')]),
      {},
    )
    expect(byId(next, 'a').alive).toBe(false)
    expect(byId(next, 'b').alive).toBe(false)
    expect(byId(next, 'a').head).toEqual({ x: 10, y: 10 })
    expect(byId(next, 'b').head).toEqual({ x: 11, y: 10 })
  })

  it('a rider not involved still moves', () => {
    const next = step(
      withRiders([rider('a', 10, 10, 'right'), rider('b', 12, 10, 'left'), rider('c', 40, 12, 'up')]),
      {},
    )
    const c = byId(next, 'c')
    expect(c.alive).toBe(true)
    expect(c.head).toEqual({ x: 40, y: 11 })
    expect(c.trail).toEqual([
      { x: 40, y: 12 },
      { x: 40, y: 11 },
    ])
    expect(next.tick).toBe(8)
  })

  it('a crashed rider has alive false and an unchanged head', () => {
    const state = withRiders([rider('a', 59, 10, 'up'), rider('b', 40, 12, 'up')])
    const next = step(state, { a: 'right' })
    const a = byId(next, 'a')
    expect(a.alive).toBe(false)
    expect(a.head).toEqual({ x: 59, y: 10 })
    expect(a.id).toBe('a')
    expect(a.color).toBe(1)
  })

  it('a rider that crashed is not moved by the following tick', () => {
    const once = step(withRiders([rider('a', 59, 10, 'right'), rider('b', 40, 12, 'up')]), {})
    const twice = step(once, { a: 'up' })
    expect(byId(twice, 'a').alive).toBe(false)
    expect(byId(twice, 'a').head).toEqual({ x: 59, y: 10 })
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

  it('a crash leaves the input state as it was', () => {
    const state = withRiders([rider('a', 59, 10, 'right'), rider('b', 40, 12, 'up')])
    const copy: unknown = JSON.parse(JSON.stringify(state))
    step(state, {})
    expect(state).toEqual(copy)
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
