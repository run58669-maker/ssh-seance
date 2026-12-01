import { describe, expect, it } from 'vitest'
import { newGame } from '../engine/game'
import { step } from '../engine/step'
import { type Cell, type Dir, type GameState, type Ghost, type Rider } from '../engine/types'
import { render } from './ansi'

const ESC = '\u001b'
const R = `${ESC}[0m`
const WALL = `${ESC}[38;5;240m#${R}`
const WALL_LINE = `${ESC}[38;5;240m${'#'.repeat(62)}${R}`
const EMPTY_ROW = WALL + ' '.repeat(60) + WALL
const LEGEND = 'Steer: WASD / arrows / hjkl   You: '

const FOUR = [
  { id: 'red', color: 196, isBot: false },
  { id: 'cyan', color: 51, isBot: true },
  { id: 'gold', color: 220, isBot: true },
  { id: 'pink', color: 201, isBot: true },
]

const ANY_ESCAPE = new RegExp(`${ESC}\\[[0-9;]*[A-Za-z]`, 'g')
const ALLOWED_ESCAPE = new RegExp(`^${ESC}\\[(H|0m|(2;)?38;5;\\d{1,3}m)`)

function visible(text: string): string {
  return text.replace(ANY_ESCAPE, '')
}

/** The 28 lines of a frame, without the leading ESC[H. */
function linesOf(frame: string): string[] {
  return frame.slice(3).split('\r\n')
}

function line(frame: string, n: number): string {
  const found = linesOf(frame)[n - 1]
  if (found === undefined) throw new Error(`the frame has no line ${n}`)
  return found
}

interface Shown {
  ch: string
  sgr: string | null
}

/** The visible cells of one line, each with the escape sequence in force for it. */
function cellsOf(text: string): Shown[] {
  const out: Shown[] = []
  let sgr: string | null = null
  let i = 0
  while (i < text.length) {
    if (text[i] === ESC) {
      let j = i + 1
      while (j < text.length && !/[A-Za-z]/.test(text[j] ?? '')) j += 1
      const seq = text.slice(i + 1, j + 1)
      sgr = seq === '[0m' ? null : seq
      i = j + 1
    } else {
      out.push({ ch: text[i] ?? '', sgr })
      i += 1
    }
  }
  return out
}

/** What the frame shows for arena cell (x, y): line y + 2, column x + 2, both 1-based. */
function at(frame: string, x: number, y: number): Shown {
  const found = cellsOf(line(frame, y + 2))[x + 1]
  if (found === undefined) throw new Error(`no cell at ${x},${y}`)
  return found
}

function count(text: string, glyph: string): number {
  return text.split(glyph).length - 1
}

function cells(pairs: [number, number][]): Cell[] {
  return pairs.map(([x, y]) => ({ x, y }))
}

function rider(id: string, color: number, trail: [number, number][], dir: Dir = 'right', alive = true): Rider {
  const last = trail[trail.length - 1]
  if (last === undefined) throw new Error('a rider needs at least one trail cell')
  return { id, color, head: { x: last[0], y: last[1] }, dir, alive, trail: cells(trail), isBot: false }
}

function game(riders: Rider[], extra: Partial<GameState> = {}): GameState {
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
    rng: 1,
    ...extra,
  }
}

/** A ghost whose path is 20 cells along row `y`, from x = 10 to x = 29. */
function ghostOnRow(y: number, pos: number, color = 201): Ghost {
  const path: Cell[] = []
  for (let x = 10; x < 30; x += 1) path.push({ x, y })
  return { riderId: 'gone', color, path, pos }
}

/** Frames from a game of four riders that all go straight until the round is over. */
function straightFrames(): string[] {
  const frames: string[] = []
  let state = newGame(1, FOUR)
  for (let i = 0; i < 80; i += 1) {
    frames.push(render(state, 'red'))
    state = step(state, {})
  }
  return frames
}

describe('render', () => {
  it('the frame starts with ESC[H', () => {
    expect(render(newGame(1, FOUR)).startsWith(`${ESC}[H`)).toBe(true)
    expect(count(render(newGame(1, FOUR)), `${ESC}[H`)).toBe(1)
  })

  it('it has 28 lines split on \\r\\n and no trailing \\r\\n', () => {
    for (const frame of [render(newGame(1, FOUR)), render(newGame(2, FOUR), 'red'), render(game([]))]) {
      expect(linesOf(frame)).toHaveLength(28)
      expect(frame.endsWith('\r\n')).toBe(false)
      expect(count(frame, '\n')).toBe(27)
      expect(count(frame, '\r')).toBe(27)
    }
  })

  it('each line has 62 visible cells after removing /\\x1b\\[[0-9;]*[A-Za-z]/g', () => {
    const frames = [
      ...straightFrames(),
      render(game([rider('red', 196, [[0, 0]])], { ghosts: [ghostOnRow(5, 12)] }), 'red'),
      render(game([rider('red', 196, [[59, 23]])], { phase: 'intermission', intermissionLeft: 30, winner: 'red' })),
      render(game([])),
    ]
    for (const frame of frames) {
      for (const text of linesOf(frame)) {
        expect(visible(text)).toHaveLength(62)
      }
    }
  })

  it('line 1 and line 26 are 62 #', () => {
    const frame = render(newGame(1, FOUR), 'red')
    expect(visible(line(frame, 1))).toBe('#'.repeat(62))
    expect(visible(line(frame, 26))).toBe('#'.repeat(62))
    expect(line(frame, 1)).toBe(WALL_LINE)
    expect(line(frame, 26)).toBe(WALL_LINE)
  })

  it('lines 2 to 25 have a # on each side of 60 arena cells', () => {
    const frame = render(game([]))
    for (let n = 2; n <= 25; n += 1) {
      expect(line(frame, n)).toBe(EMPTY_ROW)
    }
  })

  it('for newGame(1, <4 riders>) each head is on line y + 2 at column x + 2', () => {
    const state = newGame(1, FOUR)
    const frame = render(state)
    for (const r of state.riders) {
      const column = visible(line(frame, r.head.y + 2))[r.head.x + 1]
      expect(column).toBe('▓')
      expect(at(frame, r.head.x, r.head.y)).toEqual({ ch: '▓', sgr: `[38;5;${r.color}m` })
    }
    expect(count(frame, '▓')).toBe(4)
  })

  it('the corners of the arena are next to the walls', () => {
    const state = game([
      rider('red', 196, [[0, 0]]),
      rider('cyan', 51, [[59, 0]]),
      rider('gold', 220, [[0, 23]]),
      rider('pink', 201, [[59, 23]]),
    ])
    const frame = render(state)
    expect(line(frame, 2)).toBe(`${WALL}${ESC}[38;5;196m▓${R}${' '.repeat(58)}${ESC}[38;5;51m▓${R}${WALL}`)
    expect(line(frame, 25)).toBe(`${WALL}${ESC}[38;5;220m▓${R}${' '.repeat(58)}${ESC}[38;5;201m▓${R}${WALL}`)
  })

  it('a trail cell is █', () => {
    const state = game([
      rider('red', 196, [
        [3, 4],
        [4, 4],
        [5, 4],
      ]),
    ])
    const frame = render(state)
    expect(at(frame, 3, 4)).toEqual({ ch: '█', sgr: '[38;5;196m' })
    expect(at(frame, 4, 4)).toEqual({ ch: '█', sgr: '[38;5;196m' })
    expect(at(frame, 5, 4)).toEqual({ ch: '▓', sgr: '[38;5;196m' })
    expect(at(frame, 6, 4)).toEqual({ ch: ' ', sgr: null })
    expect(count(frame, '█')).toBe(2)
  })

  it('a rider that is not alive has no head, and its trail stays', () => {
    const state = game([
      rider(
        'red',
        196,
        [
          [3, 4],
          [4, 4],
        ],
        'right',
        false,
      ),
    ])
    const frame = render(state)
    expect(count(frame, '▓')).toBe(0)
    expect(at(frame, 4, 4)).toEqual({ ch: '█', sgr: '[38;5;196m' })
    expect(count(frame, '█')).toBe(2)
  })

  it('a hand-made ghost shows 5 ░ cells with ESC[2;38;5;', () => {
    const frame = render(game([], { ghosts: [ghostOnRow(7, 12)] }))
    expect(count(frame, '░')).toBe(5)
    // pos 12 is x = 22; the ghost shows the cells from pos 8 to pos 12, x = 18 to 22.
    for (let x = 18; x <= 22; x += 1) {
      expect(at(frame, x, 7)).toEqual({ ch: '░', sgr: '[2;38;5;201m' })
    }
    expect(at(frame, 17, 7).ch).toBe(' ')
    expect(at(frame, 23, 7).ch).toBe(' ')
    const dim = `${ESC}[2;38;5;201m░${R}`
    expect(line(frame, 9)).toBe(WALL + ' '.repeat(18) + dim.repeat(5) + ' '.repeat(37) + WALL)
  })

  it('a ghost at the start of its path shows 1 cell', () => {
    const frame = render(game([], { ghosts: [ghostOnRow(7, 0)] }))
    expect(count(frame, '░')).toBe(1)
    expect(at(frame, 10, 7)).toEqual({ ch: '░', sgr: '[2;38;5;201m' })
  })

  it('precedence head, trail, ghost', () => {
    // The ghost shows x = 18 to 22 on row 7. A trail crosses x = 20, a head sits on x = 22.
    const state = game(
      [
        rider('red', 196, [
          [20, 6],
          [20, 7],
          [20, 8],
        ]),
        rider('cyan', 51, [[22, 7]]),
      ],
      { ghosts: [ghostOnRow(7, 12)] },
    )
    const frame = render(state)
    expect(at(frame, 18, 7)).toEqual({ ch: '░', sgr: '[2;38;5;201m' })
    expect(at(frame, 19, 7)).toEqual({ ch: '░', sgr: '[2;38;5;201m' })
    expect(at(frame, 20, 7)).toEqual({ ch: '█', sgr: '[38;5;196m' })
    expect(at(frame, 21, 7)).toEqual({ ch: '░', sgr: '[2;38;5;201m' })
    expect(at(frame, 22, 7)).toEqual({ ch: '▓', sgr: '[38;5;51m' })

    // A head on another rider's trail cell: the head wins.
    const crossed = game([
      rider('red', 196, [
        [30, 10],
        [31, 10],
      ]),
      rider('cyan', 51, [[30, 10]]),
    ])
    expect(at(render(crossed), 30, 10)).toEqual({ ch: '▓', sgr: '[38;5;51m' })
  })

  it('the status line for playing is `Round 1  Alive 4/4`', () => {
    const frame = render(newGame(1, FOUR))
    expect(line(frame, 27)).toBe('Round 1  Alive 4/4'.padEnd(62))
    const later = game(
      [rider('red', 196, [[1, 1]]), rider('cyan', 51, [[5, 5]], 'up', false), rider('gold', 220, [[9, 9]])],
      { round: 7 },
    )
    expect(line(render(later, 'red'), 27)).toBe('Round 7  Alive 2/3'.padEnd(62))
  })

  it('for a dead viewer it ends with `You are a ghost`', () => {
    const state = game([rider('red', 196, [[1, 1]], 'up', false), rider('cyan', 51, [[5, 5]]), rider('gold', 220, [[9, 9]])])
    expect(line(render(state, 'red'), 27)).toBe('Round 1  Alive 2/3  You are a ghost'.padEnd(62))
    expect(line(render(state, 'red'), 27).trimEnd().endsWith('You are a ghost')).toBe(true)
    // A living viewer, no viewer, and a viewer that is not a rider are not told so.
    expect(line(render(state, 'cyan'), 27)).toBe('Round 1  Alive 2/3'.padEnd(62))
    expect(line(render(state), 27)).toBe('Round 1  Alive 2/3'.padEnd(62))
    expect(line(render(state, 'nobody-here'), 27)).toBe('Round 1  Alive 2/3'.padEnd(62))
  })

  it('for intermission it contains `Winner: you`, `Winner: red` or `Winner: nobody` as appropriate and `Next round in 3s` at intermissionLeft 30', () => {
    const riders = [rider('red', 196, [[1, 1]]), rider('cyan', 51, [[5, 5]], 'up', false)]
    const won = game(riders, { phase: 'intermission', intermissionLeft: 30, winner: 'red', round: 2 })
    expect(line(render(won, 'red'), 27)).toBe('Round 2 over  Winner: you  Next round in 3s'.padEnd(62))
    expect(line(render(won, 'cyan'), 27)).toBe('Round 2 over  Winner: red  Next round in 3s'.padEnd(62))
    expect(line(render(won), 27)).toBe('Round 2 over  Winner: red  Next round in 3s'.padEnd(62))
    const draw = game(riders, { phase: 'intermission', intermissionLeft: 30, winner: null })
    expect(line(render(draw, 'red'), 27)).toBe('Round 1 over  Winner: nobody  Next round in 3s'.padEnd(62))
    expect(line(render(draw), 27)).toContain('Winner: nobody')
  })

  it('the seconds to the next round are intermissionLeft / 10, rounded up', () => {
    const seconds = (left: number): string => {
      const state = game([rider('red', 196, [[1, 1]])], { phase: 'intermission', intermissionLeft: left, winner: 'red' })
      return line(render(state), 27).trimEnd()
    }
    expect(seconds(30)).toBe('Round 1 over  Winner: red  Next round in 3s')
    expect(seconds(21)).toBe('Round 1 over  Winner: red  Next round in 3s')
    expect(seconds(20)).toBe('Round 1 over  Winner: red  Next round in 2s')
    expect(seconds(11)).toBe('Round 1 over  Winner: red  Next round in 2s')
    expect(seconds(1)).toBe('Round 1 over  Winner: red  Next round in 1s')
  })

  it('a status line longer than 62 cells is cut', () => {
    const long = 'x'.repeat(80)
    const state = game([rider(long, 196, [[1, 1]])], { phase: 'intermission', intermissionLeft: 30, winner: long })
    expect(line(render(state), 27)).toBe(`Round 1 over  Winner: ${long}`.slice(0, 62))
  })

  it('the legend starts with `Steer: WASD / arrows / hjkl   You: `', () => {
    const state = newGame(1, FOUR)
    expect(line(render(state), 28)).toBe(LEGEND.padEnd(62))
    expect(line(render(state, 'nobody-here'), 28)).toBe(LEGEND.padEnd(62))
    for (const r of state.riders) {
      const legend = line(render(state, r.id), 28)
      expect(legend.startsWith(LEGEND)).toBe(true)
      expect(legend).toBe(`${LEGEND}${ESC}[38;5;${r.color}m▓${R}${' '.repeat(26)}`)
    }
  })

  it('every escape sequence matches /\\x1b\\[(H|0m|(2;)?38;5;\\d{1,3}m)/', () => {
    const frames = [
      ...straightFrames(),
      render(game([rider('red', 196, [[0, 0]])], { ghosts: [ghostOnRow(5, 12, 7)] }), 'red'),
      render(game([rider('red', 255, [[59, 23]])], { phase: 'intermission', intermissionLeft: 30, winner: 'red' }), 'red'),
    ]
    let seen = 0
    for (const frame of frames) {
      for (let i = frame.indexOf(ESC); i !== -1; i = frame.indexOf(ESC, i + 1)) {
        // The longest allowed sequence is ESC[2;38;5;NNNm: 13 characters.
        expect(ALLOWED_ESCAPE.test(frame.slice(i, i + 13))).toBe(true)
        seen += 1
      }
      // Every colour that is switched on is switched off again.
      expect(count(frame, `${ESC}[38;5;`) + count(frame, `${ESC}[2;38;5;`)).toBe(count(frame, R))
    }
    expect(seen).toBeGreaterThan(1000)
  })

  it('a small frame is exactly the expected string', () => {
    const state = game([
      rider('red', 196, [
        [0, 0],
        [1, 0],
        [2, 0],
      ]),
    ])
    const red = (glyph: string): string => `${ESC}[38;5;196m${glyph}${R}`
    const expected = [
      WALL_LINE,
      WALL + red('█') + red('█') + red('▓') + ' '.repeat(57) + WALL,
      ...Array.from({ length: 23 }, () => EMPTY_ROW),
      WALL_LINE,
      'Round 1  Alive 1/1'.padEnd(62),
      LEGEND + red('▓') + ' '.repeat(26),
    ]
    expect(render(state, 'red')).toBe(`${ESC}[H${expected.join('\r\n')}`)
  })

  it('the same input gives the same output', () => {
    let state = newGame(3, FOUR)
    for (let i = 0; i < 12; i += 1) state = step(state, {})
    const withGhost: GameState = { ...state, ghosts: [ghostOnRow(2, 9)] }
    const copy: unknown = JSON.parse(JSON.stringify(withGhost))
    const first = render(withGhost, 'cyan')
    expect(render(withGhost, 'cyan')).toBe(first)
    expect(render(JSON.parse(JSON.stringify(withGhost)) as GameState, 'cyan')).toBe(first)
    expect(withGhost).toEqual(copy)
  })
})
