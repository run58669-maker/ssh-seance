// Turns the ANSI frame of render/ansi.ts into HTML for a <pre> (design.md, "Web door").
// Pure: no DOM API.

const ESC = '\x1b'
const HOME = `${ESC}[H`

/** The colour of a block with no colour set; the page gives bare text the same colour. */
const DEFAULT_COLOR = '#c0c0c0'

/** Colours 0 to 15. */
const SYSTEM = [
  '#000000',
  '#800000',
  '#008000',
  '#808000',
  '#000080',
  '#800080',
  '#008080',
  '#c0c0c0',
  '#808080',
  '#ff0000',
  '#00ff00',
  '#ffff00',
  '#0000ff',
  '#ff00ff',
  '#00ffff',
  '#ffffff',
]

/** The six levels of each channel in the 6x6x6 cube, colours 16 to 231. */
const LEVELS = [0, 95, 135, 175, 215, 255]

function rgb(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

/** The `#rrggbb` of an xterm 256-colour index. An index that is not 0 to 255 gives the default colour. */
export function xterm256(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 255) return DEFAULT_COLOR
  if (n < 16) return SYSTEM[n] ?? DEFAULT_COLOR
  if (n < 232) {
    const c = n - 16
    return rgb(LEVELS[Math.floor(c / 36)] ?? 0, LEVELS[Math.floor(c / 6) % 6] ?? 0, LEVELS[c % 6] ?? 0)
  }
  const grey = 8 + 10 * (n - 232)
  return rgb(grey, grey, grey)
}

function escapeText(ch: string): string {
  if (ch === '&') return '&amp;'
  if (ch === '<') return '&lt;'
  if (ch === '>') return '&gt;'
  return ch
}

const COLOR_PARAMS = /^(2;)?38;5;(\d{1,3})$/

function lineToHtml(line: string): string {
  const chars = Array.from(line)
  let color: string | null = null
  let dim = false
  let html = ''
  let i = 0
  while (i < chars.length) {
    const ch = chars[i] ?? ''
    if (ch === ESC) {
      if (chars[i + 1] !== '[') {
        i += 1
        continue
      }
      // An escape sequence runs to its first letter. Only the three of the frame have an effect.
      let end = i + 2
      while (end < chars.length && !/[A-Za-z]/.test(chars[end] ?? '')) end += 1
      const params = chars.slice(i + 2, end).join('')
      if (chars[end] === 'm') {
        const match = COLOR_PARAMS.exec(params)
        if (params === '0') {
          color = null
          dim = false
        } else if (match) {
          color = xterm256(Number(match[2]))
          if (match[1] !== undefined) dim = true
        }
      }
      i = end + 1
      continue
    }

    if (ch === '█' || ch === '░' || ch === '▓') {
      // A block is a coloured box one cell wide, so the width of the glyph cannot break the grid.
      const cls = ch === '▓' ? 'b h' : 'b'
      const style = `background:${color ?? DEFAULT_COLOR}${dim ? ';opacity:.45' : ''}`
      html += `<span class="${cls}" style="${style}"> </span>`
    } else if (color !== null) {
      html += `<span style="color:${color}">${escapeText(ch)}</span>`
    } else {
      html += escapeText(ch)
    }
    i += 1
  }
  return html
}

/**
 * The HTML for one frame: the leading `ESC[H` is removed, the lines are joined with `\n`,
 * and every line starts with no colour.
 */
export function ansiToHtml(frame: string): string {
  const body = frame.startsWith(HOME) ? frame.slice(HOME.length) : frame
  return body.split('\r\n').map(lineToHtml).join('\n')
}
