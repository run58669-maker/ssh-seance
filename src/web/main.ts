// The web door (design.md, "Web door"): one human against three bots, drawn into a <pre>.
// The same advanceWithBots and render as the SSH door. Nothing is loaded after the page.

import { advanceWithBots } from '../bots/advance'
import { newGame, newRound } from '../engine/game'
import { type Dir } from '../engine/types'
import { render } from '../render/ansi'
import { ansiToHtml } from './ansiHtml'
import { keyToCommand } from './input'

const VIEWER = 'you'

const RIDERS = [
  { id: VIEWER, color: 51, isBot: false },
  { id: 'red', color: 196, isBot: true },
  { id: 'gold', color: 220, isBot: true },
  { id: 'pink', color: 201, isBot: true },
]

const TICK_MS = 100

const HINT_BEFORE = 'Press W A S D, an arrow key or H J K L to start'
const HINT_AFTER = 'R starts a new round'

/** The `seed` query parameter when it is an integer, else a seed from the clock. */
function readSeed(): number {
  const raw = new URLSearchParams(window.location.search).get('seed')
  if (raw !== null && /^-?\d+$/.test(raw)) {
    const seed = Number(raw)
    if (Number.isSafeInteger(seed)) return seed
  }
  return Date.now() & 0x7fffffff
}

let state = newGame(readSeed(), RIDERS)
let started = false
let pending: Dir | undefined

const screen = document.getElementById('screen')
const hint = document.getElementById('hint')

function draw(): void {
  if (screen) screen.innerHTML = ansiToHtml(render(state, VIEWER))
}

function showHint(): void {
  if (hint) hint.textContent = started ? HINT_AFTER : HINT_BEFORE
}

window.addEventListener('keydown', (event) => {
  const command = keyToCommand(event.key)
  if (command === null) return
  event.preventDefault()
  if (command.type === 'dir') {
    // The last key within a tick wins.
    pending = command.dir
  } else {
    state = newRound(state)
    pending = undefined
  }
  started = true
  showHint()
})

setInterval(() => {
  if (!started) return
  state = advanceWithBots(state, { [VIEWER]: pending })
  pending = undefined
  draw()
}, TICK_MS)

draw()
showHint()
