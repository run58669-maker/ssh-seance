import { describe, expect, it } from 'vitest'
import { keyToCommand } from './input'

describe('keyToCommand', () => {
  it('covers w, a, s, d', () => {
    expect(keyToCommand('w')).toEqual({ type: 'dir', dir: 'up' })
    expect(keyToCommand('a')).toEqual({ type: 'dir', dir: 'left' })
    expect(keyToCommand('s')).toEqual({ type: 'dir', dir: 'down' })
    expect(keyToCommand('d')).toEqual({ type: 'dir', dir: 'right' })
  })

  it('covers h, j, k, l', () => {
    expect(keyToCommand('h')).toEqual({ type: 'dir', dir: 'left' })
    expect(keyToCommand('j')).toEqual({ type: 'dir', dir: 'down' })
    expect(keyToCommand('k')).toEqual({ type: 'dir', dir: 'up' })
    expect(keyToCommand('l')).toEqual({ type: 'dir', dir: 'right' })
  })

  it('covers the four arrows (as ArrowUp and so on)', () => {
    expect(keyToCommand('ArrowUp')).toEqual({ type: 'dir', dir: 'up' })
    expect(keyToCommand('ArrowLeft')).toEqual({ type: 'dir', dir: 'left' })
    expect(keyToCommand('ArrowDown')).toEqual({ type: 'dir', dir: 'down' })
    expect(keyToCommand('ArrowRight')).toEqual({ type: 'dir', dir: 'right' })
  })

  it('covers upper-case letters', () => {
    expect(keyToCommand('W')).toEqual({ type: 'dir', dir: 'up' })
    expect(keyToCommand('A')).toEqual({ type: 'dir', dir: 'left' })
    expect(keyToCommand('S')).toEqual({ type: 'dir', dir: 'down' })
    expect(keyToCommand('D')).toEqual({ type: 'dir', dir: 'right' })
    expect(keyToCommand('H')).toEqual({ type: 'dir', dir: 'left' })
    expect(keyToCommand('J')).toEqual({ type: 'dir', dir: 'down' })
    expect(keyToCommand('K')).toEqual({ type: 'dir', dir: 'up' })
    expect(keyToCommand('L')).toEqual({ type: 'dir', dir: 'right' })
    expect(keyToCommand('ARROWUP')).toEqual({ type: 'dir', dir: 'up' })
  })

  it('covers r', () => {
    expect(keyToCommand('r')).toEqual({ type: 'restart' })
    expect(keyToCommand('R')).toEqual({ type: 'restart' })
  })

  it('returns null for other keys', () => {
    const others = ['', ' ', 'q', 'e', 'x', '1', 'Enter', 'Escape', 'Tab', 'Shift', 'Up', 'ww', 'constructor', 'toString', '__proto__']
    for (const key of others) {
      expect(keyToCommand(key)).toBeNull()
    }
  })
})
