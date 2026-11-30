import { describe, expect, it } from 'vitest'
import { advanceGhost, ghostCells, makeGhost } from './ghost'
import { type Cell, type Ghost, type Rider } from './types'

/** `n` cells in a row: (0,7), (1,7), ... */
function row(n: number): Cell[] {
  return Array.from({ length: n }, (_, i) => ({ x: i, y: 7 }))
}

function crashed(trail: Cell[]): Rider {
  const last = trail[trail.length - 1] ?? { x: 0, y: 0 }
  return { id: 'a', color: 3, head: { x: last.x, y: last.y }, dir: 'right', alive: false, trail, isBot: true }
}

function ghost(length: number, pos: number): Ghost {
  return { riderId: 'a', color: 3, path: row(length), pos }
}

describe('makeGhost', () => {
  it('a 25-cell trail gives a path of the last 20 cells, oldest first', () => {
    const g = makeGhost(crashed(row(25)))
    expect(g.path).toEqual(row(25).slice(5))
    expect(g.path[0]).toEqual({ x: 5, y: 7 })
    expect(g.path[19]).toEqual({ x: 24, y: 7 })
  })

  it('a 3-cell trail gives all 3', () => {
    expect(makeGhost(crashed(row(3))).path).toEqual(row(3))
  })

  it('pos starts at 0', () => {
    expect(makeGhost(crashed(row(25))).pos).toBe(0)
  })

  it('the ghost has the id and the color of its rider', () => {
    const g = makeGhost(crashed(row(3)))
    expect(g.riderId).toBe('a')
    expect(g.color).toBe(3)
  })

  it('the path cells are copies, not the cells of the trail', () => {
    const rider = crashed(row(3))
    const g = makeGhost(rider)
    expect(g.path[0]).not.toBe(rider.trail[0])
    expect(g.path[2]).not.toBe(rider.trail[2])
  })
})

describe('advanceGhost', () => {
  it('advance moves pos by 1', () => {
    expect(advanceGhost(ghost(20, 0)).pos).toBe(1)
    expect(advanceGhost(ghost(20, 7)).pos).toBe(8)
  })

  it('advance wraps from the last index to 0', () => {
    expect(advanceGhost(ghost(20, 19)).pos).toBe(0)
    expect(advanceGhost(ghost(3, 2)).pos).toBe(0)
    expect(advanceGhost(ghost(1, 0)).pos).toBe(0)
  })

  it('advance keeps the id, the color and the path', () => {
    const g = ghost(5, 1)
    const next = advanceGhost(g)
    expect(next.riderId).toBe('a')
    expect(next.color).toBe(3)
    expect(next.path).toEqual(row(5))
  })
})

describe('ghostCells', () => {
  it('ghostCells at pos 0 is only the first cell', () => {
    expect(ghostCells(ghost(20, 0))).toEqual([{ x: 0, y: 7 }])
  })

  it('ghostCells at pos 2 is cells 0 to 2', () => {
    expect(ghostCells(ghost(20, 2))).toEqual(row(20).slice(0, 3))
  })

  it('ghostCells at pos 4 is cells 0 to 4', () => {
    expect(ghostCells(ghost(20, 4))).toEqual(row(20).slice(0, 5))
  })

  it('ghostCells at pos 6 is cells 2 to 6', () => {
    expect(ghostCells(ghost(20, 6))).toEqual(row(20).slice(2, 7))
  })

  it('ghostCells at pos 19 on a 20-cell path is cells 15 to 19', () => {
    expect(ghostCells(ghost(20, 19))).toEqual(row(20).slice(15, 20))
  })

  it('ghostCells of a 1-cell path gives that one cell', () => {
    expect(ghostCells(ghost(1, 0))).toEqual([{ x: 0, y: 7 }])
  })
})

describe('ghost helpers: purity', () => {
  it('the inputs are not mutated', () => {
    const rider = crashed(row(25))
    const riderCopy: unknown = JSON.parse(JSON.stringify(rider))
    const g = makeGhost(rider)
    expect(rider).toEqual(riderCopy)

    const ghostCopy: unknown = JSON.parse(JSON.stringify(g))
    const next = advanceGhost(g)
    ghostCells(g)
    expect(g).toEqual(ghostCopy)
    expect(next).not.toBe(g)
  })
})
