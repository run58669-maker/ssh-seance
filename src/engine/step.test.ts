import { describe, expect, it } from 'vitest'
import { newGame } from './game'
import { step } from './step'
import { type GameState, type Ghost, type Rider } from './types'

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

describe('step: round end and intermission (Req 1.6, 1.7)', () => {
  const THREE = [
    { id: 'a', color: 1, isBot: false },
    { id: 'b', color: 2, isBot: true },
    { id: 'c', color: 3, isBot: true },
  ]

  /** A game from newGame(1, ...) with its riders put on the given cells and headings. */
  function placed(places: Record<string, [number, number, Rider['dir']]>): GameState {
    const game = newGame(1, THREE)
    return {
      ...game,
      riders: game.riders.map((r) => {
        const place = places[r.id]
        if (!place) return { ...r, alive: false, trail: [] }
        const [x, y, dir] = place
        return { ...r, head: { x, y }, dir, trail: [{ x, y }] }
      }),
    }
  }

  /** `a` hits the right wall on the next tick and `b` is left alone. */
  function aboutToEnd(): GameState {
    return placed({ a: [59, 10, 'right'], b: [30, 12, 'up'] })
  }

  it('when one rider is left alive after a tick, phase is intermission, winner is that rider and intermissionLeft is 30', () => {
    const next = step(aboutToEnd(), {})
    expect(next.phase).toBe('intermission')
    expect(next.winner).toBe('b')
    expect(next.intermissionLeft).toBe(30)
    expect(next.tick).toBe(1)
    expect(byId(next, 'b').head).toEqual({ x: 30, y: 11 })
  })

  it('while two riders are alive the phase stays playing and there is no winner', () => {
    const next = step(placed({ a: [10, 10, 'right'], b: [30, 12, 'up'], c: [59, 5, 'right'] }), {})
    expect(byId(next, 'c').alive).toBe(false)
    expect(next.phase).toBe('playing')
    expect(next.winner).toBeNull()
    expect(next.intermissionLeft).toBe(0)
  })

  it('when the last two riders crash together, winner is null', () => {
    const next = step(placed({ a: [10, 10, 'right'], b: [12, 10, 'left'] }), {})
    expect(next.riders.filter((r) => r.alive)).toEqual([])
    expect(next.phase).toBe('intermission')
    expect(next.winner).toBeNull()
    expect(next.intermissionLeft).toBe(30)
  })

  it('during intermission heads and trails do not change and inputs are ignored', () => {
    const ended = step(aboutToEnd(), {})
    const one = step(ended, { b: 'left', a: 'up' })
    expect(one.riders).toEqual(ended.riders)
    const two = step(one, {})
    expect(two.riders).toEqual(ended.riders)
    const three = step(two, { b: 'up' })
    expect(three.phase).toBe('intermission')
    expect(three.riders).toEqual(ended.riders)
    expect(three.winner).toBe('b')
  })

  it('each intermission step lowers intermissionLeft by 1 and adds 1 to tick', () => {
    const ended = step(aboutToEnd(), {})
    const one = step(ended, {})
    const two = step(one, {})
    expect([one.intermissionLeft, two.intermissionLeft]).toEqual([29, 28])
    expect([one.tick, two.tick]).toEqual([ended.tick + 1, ended.tick + 2])
  })

  it('after 29 intermission steps the round has not changed', () => {
    let state = step(aboutToEnd(), {})
    for (let i = 0; i < 29; i += 1) state = step(state, {})
    expect(state.phase).toBe('intermission')
    expect(state.intermissionLeft).toBe(1)
    expect(state.round).toBe(1)
  })

  it('after exactly 30 intermission steps round is 1 higher, phase is playing, every rider is alive and ghosts is empty', () => {
    let state = step(aboutToEnd(), {})
    for (let i = 0; i < 30; i += 1) state = step(state, {})
    expect(state.round).toBe(2)
    expect(state.phase).toBe('playing')
    expect(state.riders.map((r) => r.id).sort()).toEqual(['a', 'b', 'c'])
    expect(state.riders.every((r) => r.alive)).toBe(true)
    expect(state.ghosts).toEqual([])
    expect(state.winner).toBeNull()
    expect(state.intermissionLeft).toBe(0)
  })

  it('an intermission step leaves the input state as it was', () => {
    const ended = step(aboutToEnd(), {})
    const copy: unknown = JSON.parse(JSON.stringify(ended))
    step(ended, { b: 'left' })
    expect(ended).toEqual(copy)
  })
})

/** A ghost whose path is the given cells, oldest first, at the given index. */
function ghostAt(cells: [number, number][], pos: number): Ghost {
  return { riderId: 'gone', color: 2, path: cells.map(([x, y]) => ({ x, y })), pos }
}

/** Rider a one cell left of (11,10) and heading into it; b and c far away, so the round goes on. */
function nearGhost(ghost: Ghost): GameState {
  return {
    ...withRiders([rider('a', 10, 10, 'right'), rider('b', 40, 12, 'up'), rider('c', 30, 20, 'left')]),
    ghosts: [ghost],
  }
}

describe('step: ghosts (Req 1.4, 2.1, 2.2, 2.3, 2.5, 2.6)', () => {
  it('a crash adds one ghost and empties that rider\'s trail', () => {
    const state = withRiders([rider('a', 59, 10, 'right'), rider('b', 40, 12, 'up'), rider('c', 30, 20, 'left')])
    const next = step(state, {})
    expect(byId(next, 'a').alive).toBe(false)
    expect(byId(next, 'a').trail).toEqual([])
    expect(next.ghosts).toHaveLength(1)
    expect(next.ghosts[0]?.riderId).toBe('a')
    expect(next.ghosts[0]?.color).toBe(1)
  })

  it('the new ghost has `pos` 0 and its path is the last 20 head cells (or all, when fewer)', () => {
    const long: [number, number][] = []
    for (let x = 35; x <= 59; x += 1) long.push([x, 10])
    const far = [rider('b', 40, 12, 'up'), rider('c', 30, 20, 'left')]
    const afterLong = step(withRiders([trailed('a', long, 'right'), ...far]), {})
    expect(afterLong.ghosts[0]?.pos).toBe(0)
    expect(afterLong.ghosts[0]?.path).toEqual(long.slice(-20).map(([x, y]) => ({ x, y })))

    const short: [number, number][] = [[57, 10], [58, 10], [59, 10]]
    const afterShort = step(withRiders([trailed('a', short, 'right'), ...far]), {})
    expect(afterShort.ghosts[0]?.pos).toBe(0)
    expect(afterShort.ghosts[0]?.path).toEqual(short.map(([x, y]) => ({ x, y })))
  })

  it('a rider moving into a ghost\'s current cell crashes', () => {
    const next = step(nearGhost(ghostAt([[11, 8], [11, 9], [11, 10]], 2)), {})
    expect(byId(next, 'a').alive).toBe(false)
    expect(byId(next, 'a').head).toEqual({ x: 10, y: 10 })
  })

  it('a rider moving into a cell 3 behind a ghost\'s current cell on its path crashes', () => {
    const path: [number, number][] = [[11, 10], [11, 11], [11, 12], [11, 13], [11, 14], [11, 15]]
    const next = step(nearGhost(ghostAt(path, 3)), {})
    expect(byId(next, 'a').alive).toBe(false)
  })

  it('a rider moving into the cell the ghost is about to enter (not yet a ghost cell) survives', () => {
    const next = step(nearGhost(ghostAt([[11, 13], [11, 12], [11, 11], [11, 10]], 2)), {})
    expect(byId(next, 'a').alive).toBe(true)
    expect(byId(next, 'a').head).toEqual({ x: 11, y: 10 })
  })

  it('existing ghosts advance by 1 each tick and a ghost created this tick does not', () => {
    const old = ghostAt([[5, 20], [6, 20], [7, 20], [8, 20]], 1)
    const state: GameState = {
      ...withRiders([
        trailed('a', [[57, 10], [58, 10], [59, 10]], 'right'),
        rider('b', 40, 12, 'up'),
        rider('c', 30, 20, 'right'),
      ]),
      ghosts: [old],
    }
    const one = step(state, {})
    expect(one.ghosts.map((g) => [g.riderId, g.pos])).toEqual([['gone', 2], ['a', 0]])
    const two = step(one, {})
    expect(two.ghosts.map((g) => [g.riderId, g.pos])).toEqual([['gone', 3], ['a', 1]])
  })

  it('ghosts advance during intermission', () => {
    const state: GameState = {
      ...playing(),
      phase: 'intermission',
      intermissionLeft: 10,
      ghosts: [ghostAt([[5, 20], [6, 20], [7, 20], [8, 20]], 1)],
    }
    const next = step(state, { a: 'up' })
    expect(next.ghosts[0]?.pos).toBe(2)
    expect(next.intermissionLeft).toBe(9)
  })

  it('after the 30-tick intermission `ghosts` is empty', () => {
    let state = step(withRiders([rider('a', 59, 10, 'right'), rider('b', 40, 12, 'up')]), {})
    expect(state.phase).toBe('intermission')
    expect(state.ghosts).toHaveLength(1)
    for (let i = 0; i < 29; i += 1) state = step(state, {})
    expect(state.ghosts).toHaveLength(1)
    state = step(state, {})
    expect(state.round).toBe(2)
    expect(state.ghosts).toEqual([])
  })

  it('a ghost made from a 1-cell trail is valid', () => {
    const state = withRiders([rider('a', 59, 10, 'right'), rider('b', 40, 12, 'up'), rider('c', 30, 20, 'left')])
    const one = step(state, {})
    expect(one.ghosts[0]).toEqual({ riderId: 'a', color: 1, path: [{ x: 59, y: 10 }], pos: 0 })
    const two = step(one, {})
    expect(two.ghosts[0]?.pos).toBe(0)
  })

  it('a crash into a ghost leaves the input state as it was', () => {
    const state = nearGhost(ghostAt([[11, 8], [11, 9], [11, 10]], 2))
    const copy: unknown = JSON.parse(JSON.stringify(state))
    step(state, {})
    expect(state).toEqual(copy)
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
