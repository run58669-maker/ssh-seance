import { describe, expect, it } from 'vitest'

import { parseKeys, type Key } from './keys'

/** The bytes of an ASCII string. */
function bytes(text: string): Uint8Array {
  return Uint8Array.from(text, (ch) => ch.charCodeAt(0))
}

describe('parseKeys', () => {
  const letters: Array<[string, Key]> = [
    ['w', 'up'],
    ['a', 'left'],
    ['s', 'down'],
    ['d', 'right'],
    ['W', 'up'],
    ['A', 'left'],
    ['S', 'down'],
    ['D', 'right'],
    ['h', 'left'],
    ['j', 'down'],
    ['k', 'up'],
    ['l', 'right'],
    ['H', 'left'],
    ['J', 'down'],
    ['K', 'up'],
    ['L', 'right'],
  ]
  it.each(letters)('the letter %s gives %s', (letter, key) => {
    expect(parseKeys(bytes(letter))).toEqual([key])
  })

  const arrows: Array<[number, Key]> = [
    [0x41, 'up'],
    [0x42, 'down'],
    [0x43, 'right'],
    [0x44, 'left'],
  ]
  it.each(arrows)('the bytes 1b 5b %i give %s', (last, key) => {
    expect(parseKeys(Uint8Array.of(0x1b, 0x5b, last))).toEqual([key])
  })

  it('q gives quit', () => {
    expect(parseKeys(bytes('q'))).toEqual(['quit'])
  })

  it('the byte 03 (Ctrl+C) gives quit', () => {
    expect(parseKeys(Uint8Array.of(0x03))).toEqual(['quit'])
  })

  it('a lone 1b gives nothing', () => {
    expect(parseKeys(Uint8Array.of(0x1b))).toEqual([])
  })

  it('1b followed by x gives nothing', () => {
    expect(parseKeys(Uint8Array.of(0x1b, 0x78))).toEqual([])
  })

  it('1b 5b with no third byte gives nothing', () => {
    expect(parseKeys(Uint8Array.of(0x1b, 0x5b))).toEqual([])
  })

  it('dw gives right then up', () => {
    expect(parseKeys(bytes('dw'))).toEqual(['right', 'up'])
  })

  it('an arrow between two letters keeps the order', () => {
    expect(parseKeys(Uint8Array.of(0x61, 0x1b, 0x5b, 0x41, 0x73))).toEqual(['left', 'up', 'down'])
  })

  it('unknown bytes give nothing', () => {
    expect(parseKeys(bytes('xyz 09\r\n'))).toEqual([])
    expect(parseKeys(Uint8Array.of(0x00, 0x7f, 0xff))).toEqual([])
  })

  it('an empty buffer gives nothing', () => {
    expect(parseKeys(new Uint8Array(0))).toEqual([])
  })
})
