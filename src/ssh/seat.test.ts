import { describe, expect, it } from 'vitest'

import { newGame } from '../engine/game'
import { spawnRiders } from '../engine/spawn'
import { type GameState } from '../engine/types'
import { seatRiders, seatSpecs } from './seat'

/** A state in the middle of things, so that kept fields are not defaults. */
function busyState(): GameState {
  const state = newGame(7, seatSpecs([]))
  return {
    ...state,
    round: 3,
    tick: 12,
    phase: 'intermission',
    intermissionLeft: 5,
    winner: 'b2',
    ghosts: [{ riderId: 'b1', color: 51, path: [{ x: 4, y: 4 }, { x: 5, y: 4 }], pos: 1 }],
  }
}

describe('seatSpecs', () => {
  it('seatSpecs([]) is b1 to b4 with colours 51, 196, 220, 201, all bots', () => {
    expect(seatSpecs([])).toEqual([
      { id: 'b1', color: 51, isBot: true },
      { id: 'b2', color: 196, isBot: true },
      { id: 'b3', color: 220, isBot: true },
      { id: 'b4', color: 201, isBot: true },
    ])
  })

  it("seatSpecs(['p2']) is p2 (colour 196, not a bot), then b1 (51), b2 (220), b3 (201)", () => {
    expect(seatSpecs(['p2'])).toEqual([
      { id: 'p2', color: 196, isBot: false },
      { id: 'b1', color: 51, isBot: true },
      { id: 'b2', color: 220, isBot: true },
      { id: 'b3', color: 201, isBot: true },
    ])
  })

  it("seatSpecs(['p1', 'p2', 'p3', 'p4']) has no bots", () => {
    const specs = seatSpecs(['p1', 'p2', 'p3', 'p4'])
    expect(specs.map((spec) => spec.id)).toEqual(['p1', 'p2', 'p3', 'p4'])
    expect(specs.map((spec) => spec.color)).toEqual([51, 196, 220, 201])
    expect(specs.some((spec) => spec.isBot)).toBe(false)
  })

  it('seatSpecs with 5 ids throws RangeError with the message `seatRiders: at most 4 humans, got 5`', () => {
    const call = (): unknown => seatSpecs(['p1', 'p2', 'p3', 'p4', 'p5'])
    expect(call).toThrow(RangeError)
    expect(call).toThrow('seatRiders: at most 4 humans, got 5')
  })
})

describe('seatRiders', () => {
  it('seatRiders(state, ids) keeps round, tick, phase, ghosts and winner of state', () => {
    const state = busyState()
    const seated = seatRiders(state, ['p1', 'p3'])
    expect(seated.round).toBe(3)
    expect(seated.tick).toBe(12)
    expect(seated.phase).toBe('intermission')
    expect(seated.ghosts).toEqual(state.ghosts)
    expect(seated.winner).toBe('b2')
    expect(seated.intermissionLeft).toBe(5)
  })

  it('its riders and rng equal spawnRiders(seatSpecs(ids), state.rng)', () => {
    const state = busyState()
    const ids = ['p1', 'p3']
    const seated = seatRiders(state, ids)
    const expected = spawnRiders(seatSpecs(ids), state.rng)
    expect(seated.riders).toEqual(expected.riders)
    expect(seated.rng).toBe(expected.rng)
    expect(seated.riders.map((rider) => rider.id)).toEqual(['p1', 'p3', 'b1', 'b2'])
  })

  it('the same input gives the same output', () => {
    expect(seatRiders(busyState(), ['p4'])).toEqual(seatRiders(busyState(), ['p4']))
  })

  it('the input state is not mutated', () => {
    const state = busyState()
    const before = structuredClone(state)
    seatRiders(state, ['p2', 'p4'])
    expect(state).toEqual(before)
  })
})
