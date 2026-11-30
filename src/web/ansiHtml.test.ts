import { describe, expect, it } from 'vitest'
import { newGame } from '../engine/game'
import { render } from '../render/ansi'
import { ansiToHtml, xterm256 } from './ansiHtml'

const ESC = '\u001b'
const R = `${ESC}[0m`
const fg = (n: number): string => `${ESC}[38;5;${n}m`
const dimFg = (n: number): string => `${ESC}[2;38;5;${n}m`

describe('xterm256', () => {
  it('xterm256(196) is #ff0000', () => {
    expect(xterm256(196)).toBe('#ff0000')
  })

  it('xterm256(51) is #00ffff', () => {
    expect(xterm256(51)).toBe('#00ffff')
  })

  it('xterm256(240) is #585858', () => {
    expect(xterm256(240)).toBe('#585858')
  })

  it('xterm256(16) is #000000', () => {
    expect(xterm256(16)).toBe('#000000')
  })

  it('xterm256(231) is #ffffff', () => {
    expect(xterm256(231)).toBe('#ffffff')
  })

  it('the other colours of the game: 220 is #ffd700 and 201 is #ff00ff', () => {
    expect(xterm256(220)).toBe('#ffd700')
    expect(xterm256(201)).toBe('#ff00ff')
  })

  it('16 to 231 are the 6x6x6 cube with levels 0, 95, 135, 175, 215, 255', () => {
    const levels = ['00', '5f', '87', 'af', 'd7', 'ff']
    for (let r = 0; r < 6; r += 1) {
      for (let g = 0; g < 6; g += 1) {
        for (let b = 0; b < 6; b += 1) {
          expect(xterm256(16 + 36 * r + 6 * g + b)).toBe(`#${levels[r]}${levels[g]}${levels[b]}`)
        }
      }
    }
  })

  it('232 to 255 are grey, 8 + 10 * (n - 232)', () => {
    expect(xterm256(232)).toBe('#080808')
    expect(xterm256(233)).toBe('#121212')
    expect(xterm256(255)).toBe('#eeeeee')
  })

  it('0 to 15 are the standard table', () => {
    expect(xterm256(0)).toBe('#000000')
    expect(xterm256(1)).toBe('#800000')
    expect(xterm256(7)).toBe('#c0c0c0')
    expect(xterm256(8)).toBe('#808080')
    expect(xterm256(9)).toBe('#ff0000')
    expect(xterm256(15)).toBe('#ffffff')
  })

  it('every index from 0 to 255 is #rrggbb in lower case', () => {
    for (let n = 0; n <= 255; n += 1) {
      expect(xterm256(n)).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  it('an index that is not 0 to 255 gives the default colour', () => {
    for (const n of [-1, 256, 999, 1.5, Number.NaN]) {
      expect(xterm256(n)).toBe('#c0c0c0')
    }
  })
})

describe('ansiToHtml', () => {
  it('ESC[H is removed', () => {
    expect(ansiToHtml(`${ESC}[Hab`)).toBe('ab')
    expect(ansiToHtml(`${ESC}[H`)).toBe('')
  })

  it('`ab` with no escapes becomes `ab`', () => {
    expect(ansiToHtml('ab')).toBe('ab')
    expect(ansiToHtml('Round 1  Alive 4/4   ')).toBe('Round 1  Alive 4/4   ')
  })

  it('`\\x1b[38;5;196mX\\x1b[0m` becomes `<span style="color:#ff0000">X</span>`', () => {
    expect(ansiToHtml(`${fg(196)}X${R}`)).toBe('<span style="color:#ff0000">X</span>')
  })

  it('`\\x1b[38;5;240m##\\x1b[0m` becomes two spans, one per character', () => {
    const one = '<span style="color:#585858">#</span>'
    expect(ansiToHtml(`${fg(240)}##${R}`)).toBe(one + one)
  })

  it('`█` in colour 51 becomes `<span class="b" style="background:#00ffff"> </span>`', () => {
    expect(ansiToHtml(`${fg(51)}█${R}`)).toBe('<span class="b" style="background:#00ffff"> </span>')
  })

  it('a dim `░` has `opacity:.45`', () => {
    expect(ansiToHtml(`${dimFg(201)}░${R}`)).toBe('<span class="b" style="background:#ff00ff;opacity:.45"> </span>')
    // A block that is not dim has no opacity.
    expect(ansiToHtml(`${fg(201)}░${R}`)).toBe('<span class="b" style="background:#ff00ff"> </span>')
  })

  it('`▓` has class `b h`', () => {
    expect(ansiToHtml(`${fg(196)}▓${R}`)).toBe('<span class="b h" style="background:#ff0000"> </span>')
  })

  it('`<`, `>` and `&` are escaped, with and without an active colour', () => {
    expect(ansiToHtml('a<b>&c')).toBe('a&lt;b&gt;&amp;c')
    expect(ansiToHtml(`${fg(196)}<>&${R}`)).toBe(
      '<span style="color:#ff0000">&lt;</span><span style="color:#ff0000">&gt;</span><span style="color:#ff0000">&amp;</span>',
    )
    expect(ansiToHtml('&lt;')).toBe('&amp;lt;')
  })

  it('`\\r\\n` becomes `\\n`', () => {
    expect(ansiToHtml(`${ESC}[Hab\r\ncd\r\nef`)).toBe('ab\ncd\nef')
    expect(ansiToHtml('ab\r\n')).toBe('ab\n')
  })

  it('ESC[0m ends the colour and the dim flag', () => {
    expect(ansiToHtml(`${fg(196)}X${R}Y`)).toBe('<span style="color:#ff0000">X</span>Y')
    expect(ansiToHtml(`${dimFg(201)}░${R}${fg(51)}█${R}`)).toBe(
      '<span class="b" style="background:#ff00ff;opacity:.45"> </span><span class="b" style="background:#00ffff"> </span>',
    )
  })

  it('every line starts with no colour and not dim', () => {
    expect(ansiToHtml(`${fg(196)}X\r\nY`)).toBe('<span style="color:#ff0000">X</span>\nY')
    expect(ansiToHtml(`${dimFg(196)}░\r\n█`)).toBe(
      '<span class="b" style="background:#ff0000;opacity:.45"> </span>\n<span class="b" style="background:#c0c0c0"> </span>',
    )
  })

  it('a block with no colour set is #c0c0c0', () => {
    expect(ansiToHtml('█')).toBe('<span class="b" style="background:#c0c0c0"> </span>')
    expect(ansiToHtml('▓')).toBe('<span class="b h" style="background:#c0c0c0"> </span>')
  })

  it('a plain space is a bare space, also between coloured cells', () => {
    expect(ansiToHtml(`${fg(240)}#${R}  ${fg(240)}#${R}`)).toBe(
      '<span style="color:#585858">#</span>  <span style="color:#585858">#</span>',
    )
  })

  it('an escape sequence it does not understand is dropped and changes nothing', () => {
    expect(ansiToHtml(`a${ESC}[2Jb${ESC}[1mc${ESC}[31md`)).toBe('abcd')
    expect(ansiToHtml(`${fg(196)}X${ESC}[1mY${R}`)).toBe(
      '<span style="color:#ff0000">X</span><span style="color:#ff0000">Y</span>',
    )
    expect(ansiToHtml(`a${ESC}[Hb`)).toBe('ab')
    expect(ansiToHtml(`a${ESC}`)).toBe('a')
  })

  it('a line of the frame: wall, trail, head, ghost, spaces, wall', () => {
    const wall = `${fg(240)}#${R}`
    const text = `${ESC}[H${wall}${fg(51)}█${R}${fg(51)}▓${R} ${dimFg(196)}░${R}${wall}\r\nRound 1  Alive 4/4`
    expect(ansiToHtml(text)).toBe(
      [
        '<span style="color:#585858">#</span>' +
          '<span class="b" style="background:#00ffff"> </span>' +
          '<span class="b h" style="background:#00ffff"> </span>' +
          ' ' +
          '<span class="b" style="background:#ff0000;opacity:.45"> </span>' +
          '<span style="color:#585858">#</span>',
        'Round 1  Alive 4/4',
      ].join('\n'),
    )
  })

  it('the same input gives the same output', () => {
    const text = `${ESC}[H${fg(51)}█${R} a<b\r\n${dimFg(196)}░${R}`
    expect(ansiToHtml(text)).toBe(ansiToHtml(text))
  })

  it('ansiToHtml(render(newGame(1, <4 riders>), "you")) has 28 lines', () => {
    const riders = [
      { id: 'you', color: 51, isBot: false },
      { id: 'red', color: 196, isBot: true },
      { id: 'gold', color: 220, isBot: true },
      { id: 'pink', color: 201, isBot: true },
    ]
    const html = ansiToHtml(render(newGame(1, riders), 'you'))
    expect(html.split('\n')).toHaveLength(28)
  })
})
