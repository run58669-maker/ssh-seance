// Keyboard keys to game commands (design.md, "Web door"). Pure: no DOM API.

import { type Dir } from '../engine/types'

export type Command = { type: 'dir'; dir: Dir } | { type: 'restart' }

/**
 * The command for a `KeyboardEvent.key` value, or null when the key does nothing.
 * The key is lower-cased first, so W and w are the same.
 */
export function keyToCommand(key: string): Command | null {
  switch (key.toLowerCase()) {
    case 'w':
    case 'k':
    case 'arrowup':
      return { type: 'dir', dir: 'up' }
    case 'a':
    case 'h':
    case 'arrowleft':
      return { type: 'dir', dir: 'left' }
    case 's':
    case 'j':
    case 'arrowdown':
      return { type: 'dir', dir: 'down' }
    case 'd':
    case 'l':
    case 'arrowright':
      return { type: 'dir', dir: 'right' }
    case 'r':
      return { type: 'restart' }
    default:
      return null
  }
}
