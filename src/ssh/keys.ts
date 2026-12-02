// Terminal bytes to game keys (design.md, "SSH door"). Pure: no Node API.

import { type Dir } from '../engine/types'

export type Key = Dir | 'quit'

const ESC = 0x1b
const BRACKET = 0x5b // [
const CTRL_C = 0x03

/** The key for one plain byte, or undefined when the byte does nothing. */
function byteToKey(byte: number): Key | undefined {
  if (byte === CTRL_C) return 'quit'
  switch (String.fromCharCode(byte).toLowerCase()) {
    case 'w':
    case 'k':
      return 'up'
    case 'a':
    case 'h':
      return 'left'
    case 's':
    case 'j':
      return 'down'
    case 'd':
    case 'l':
      return 'right'
    case 'q':
      return 'quit'
    default:
      return undefined
  }
}

/** The heading for the last byte of `ESC [ A` to `ESC [ D`, or undefined. */
function arrowToDir(byte: number): Dir | undefined {
  switch (byte) {
    case 0x41:
      return 'up'
    case 0x42:
      return 'down'
    case 0x43:
      return 'right'
    case 0x44:
      return 'left'
    default:
      return undefined
  }
}

/**
 * The keys in one buffer of terminal input, in order.
 * Letters w, a, s, d and h, j, k, l (either case) are headings. The three
 * bytes `ESC [ A`, `B`, `C`, `D` are up, down, right, left. q and Ctrl+C
 * (byte 0x03) are `'quit'`. An Escape byte that does not start an arrow
 * sequence is skipped on its own, and every other byte is skipped.
 */
export function parseKeys(buf: Uint8Array): Key[] {
  const keys: Key[] = []
  let i = 0
  while (i < buf.length) {
    const byte = buf[i] as number
    if (byte === ESC) {
      const dir = buf[i + 1] === BRACKET ? arrowToDir(buf[i + 2] as number) : undefined
      if (dir !== undefined) {
        keys.push(dir)
        i += 3
        continue
      }
      i += 1
      continue
    }
    const key = byteToKey(byte)
    if (key !== undefined) keys.push(key)
    i += 1
  }
  return keys
}
