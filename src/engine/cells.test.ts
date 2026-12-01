import { describe, expect, it } from 'vitest'
import { ahead, blockedCells, cellKey, inArena, isReverse, turnLeft, turnRight } from './cells'
import { type Dir, type GameState, type Rider } from './types'

const DIRS: Dir[] = ['up', 'down', 'left', 'right']

describe('cellKey', () => {
  it('joins x and y with a comma', () => {
    expect(cellKey({ x: 3, y: 17 })).toBe('3,17')
  })
})

describe('ahead', () => {
  it.each([
    ['up', { x: 5, y: 4 }],
    ['down', { x: 5, y: 6 }],
    ['left', { x: 4, y: 5 }],
    ['right', { x: 6, y: 5 }],
  ] as const)('ahead of (5,5) heading %s', (dir, expected) => {
    expect(ahead({ x: 5, y: 5 }, dir)).toEqual(expected)
  })

  it('returns a new cell and leaves the given one as it was', () => {
    const cell = { x: 5, y: 5 }
    const next = ahead(cell, 'up')
    expect(next).not.toBe(cell)
    expect(cell).toEqual({ x: 5, y: 5 })
  })
})

describe('isReverse', () => {
  it.each([
    ['up', 'down'],
    ['down', 'up'],
    ['left', 'right'],
    ['right', 'left'],
  ] as const)('isReverse is true for the opposite pair %s, %s', (a, b) => {
    expect(isReverse(a, b)).toBe(true)
  })

  it('isReverse is false for equal and perpendicular pairs', () => {
    const opposite: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' }
    let checked = 0
    for (const a of DIRS) {
      for (const b of DIRS) {
        if (opposite[a] === b) continue
        expect(isReverse(a, b), `${a}, ${b}`).toBe(false)
        checked += 1
      }
    }
    expect(checked).toBe(12)
  })
})

describe('turnLeft and turnRight', () => {
  it('turnLeft cycles through all four headings: up, left, down, right, up', () => {
    expect(turnLeft('up')).toBe('left')
    expect(turnLeft('left')).toBe('down')
    expect(turnLeft('down')).toBe('right')
    expect(turnLeft('right')).toBe('up')
  })

  it('turnRight cycles through all four headings: up, right, down, left, up', () => {
    expect(turnRight('up')).toBe('right')
    expect(turnRight('right')).toBe('down')
    expect(turnRight('down')).toBe('left')
    expect(turnRight('left')).toBe('up')
  })

  it('turnRight undoes turnLeft for every heading', () => {
    for (const d of DIRS) {
      expect(turnRight(turnLeft(d))).toBe(d)
    }
  })
})

describe('blockedCells', () => {
  function state(riders: Rider[]): GameState {
    return {
      width: 60,
      height: 24,
      tick: 3,
      round: 1,
      riders,
      ghosts: [],
      phase: 'playing',
      intermissionLeft: 0,
      winner: null,
      rng: 1,
    }
  }

  function rider(id: string, alive: boolean, cells: [number, number][]): Rider {
    const trail = cells.map(([x, y]) => ({ x, y }))
    const last = trail[trail.length - 1] ?? { x: 0, y: 0 }
    return { id, color: 1, head: { x: last.x, y: last.y }, dir: 'up', alive, trail, isBot: false }
  }

  it('blockedCells holds every trail cell of every rider and nothing else', () => {
    const blocked = blockedCells(
      state([
        rider('a', true, [
          [1, 1],
          [2, 1],
          [3, 1],
        ]),
        rider('b', true, [[58, 22]]),
        rider('dead', false, [
          [7, 7],
          [7, 8],
        ]),
      ]),
    )
    expect([...blocked].sort()).toEqual(['1,1', '2,1', '3,1', '58,22', '7,7', '7,8'].sort())
  })

  it('blockedCells is empty when no rider has a trail', () => {
    expect(blockedCells(state([rider('a', false, [])])).size).toBe(0)
    expect(blockedCells(state([])).size).toBe(0)
  })
})

describe('inArena', () => {
  it('inArena is true for (0,0) and (59,23)', () => {
    expect(inArena({ x: 0, y: 0 })).toBe(true)
    expect(inArena({ x: 59, y: 23 })).toBe(true)
  })

  it.each([
    [-1, 0],
    [60, 0],
    [0, -1],
    [0, 24],
  ])('inArena is false for (%i,%i)', (x, y) => {
    expect(inArena({ x, y })).toBe(false)
  })
})
