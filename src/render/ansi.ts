// The ANSI frame both doors show (design.md, "Render"). Pure: no Node or DOM API.

import { cellKey } from '../engine/cells'
import { ghostCells } from '../engine/ghost'
import { ARENA_HEIGHT, ARENA_WIDTH, type GameState } from '../engine/types'

const ESC = '\x1b'
const HOME = `${ESC}[H`
const RESET = `${ESC}[0m`

/** A frame is the arena, a wall line above and below it, the status line and the legend. */
export const FRAME_LINES = ARENA_HEIGHT + 4

/** Every line of a frame is this many visible cells: the arena and a wall on each side. */
export const FRAME_CELLS = ARENA_WIDTH + 2

const WALL_COLOR = 240
const LEGEND = 'Steer: WASD / arrows / hjkl   You: '

function colored(color: number, text: string): string {
  return `${ESC}[38;5;${color}m${text}${RESET}`
}

function dimmed(color: number, text: string): string {
  return `${ESC}[2;38;5;${color}m${text}${RESET}`
}

/** Plain text padded with spaces or cut to the width of a frame line. */
function fit(text: string): string {
  return text.slice(0, FRAME_CELLS).padEnd(FRAME_CELLS)
}

/** What every taken arena cell shows. The first match wins: head, then trail, then ghost. */
function arenaCells(state: GameState): Map<string, string> {
  const shown = new Map<string, string>()
  const put = (key: string, text: string): void => {
    if (!shown.has(key)) shown.set(key, text)
  }
  for (const rider of state.riders) {
    if (rider.alive) put(cellKey(rider.head), colored(rider.color, '▓'))
  }
  for (const rider of state.riders) {
    for (const cell of rider.trail) put(cellKey(cell), colored(rider.color, '█'))
  }
  for (const ghost of state.ghosts) {
    for (const cell of ghostCells(ghost)) put(cellKey(cell), dimmed(ghost.color, '░'))
  }
  return shown
}

function statusLine(state: GameState, viewerId: string | undefined): string {
  if (state.phase === 'playing') {
    const alive = state.riders.filter((rider) => rider.alive).length
    const viewer = state.riders.find((rider) => rider.id === viewerId)
    const ghost = viewer !== undefined && !viewer.alive ? '  You are a ghost' : ''
    return fit(`Round ${state.round}  Alive ${alive}/${state.riders.length}${ghost}`)
  }
  const winner = state.winner === null ? 'nobody' : state.winner === viewerId ? 'you' : state.winner
  const seconds = Math.ceil(state.intermissionLeft / 10)
  return fit(`Round ${state.round} over  Winner: ${winner}  Next round in ${seconds}s`)
}

function legendLine(state: GameState, viewerId: string | undefined): string {
  const viewer = state.riders.find((rider) => rider.id === viewerId)
  if (viewer === undefined) return fit(LEGEND)
  return LEGEND + colored(viewer.color, '▓') + ' '.repeat(FRAME_CELLS - LEGEND.length - 1)
}

/**
 * The frame for `state` as one string: `ESC[H`, then 28 lines of 62 visible cells joined
 * with `\r\n`, with no newline at the end. `viewerId` is the rider the frame is drawn for.
 */
export function render(state: GameState, viewerId?: string): string {
  const shown = arenaCells(state)
  const wall = colored(WALL_COLOR, '#')
  const wallLine = colored(WALL_COLOR, '#'.repeat(FRAME_CELLS))

  const lines: string[] = [wallLine]
  for (let y = 0; y < ARENA_HEIGHT; y += 1) {
    let row = wall
    for (let x = 0; x < ARENA_WIDTH; x += 1) {
      row += shown.get(cellKey({ x, y })) ?? ' '
    }
    lines.push(row + wall)
  }
  lines.push(wallLine, statusLine(state, viewerId), legendLine(state, viewerId))

  return HOME + lines.join('\r\n')
}
