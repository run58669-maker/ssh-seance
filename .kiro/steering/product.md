---
inclusion: always
---

# Product: SSH Séance

SSH Séance resurrects SSHTron (zachlatta/sshtron, 2016, Go, MIT): a multiplayer Tron lightcycle game you play by typing `ssh` into a terminal. The original code has not been maintained since 2023 and needs a Go toolchain and a server to run.

This is a clean-room rewrite in TypeScript. No Go code is copied; the original is a design reference only.

Scope as of spec v2 (2026-11-26): the judged product is a browser game, one human against three bots, with ghosts and restart. The SSH door is a local demo built only after the browser game is public.

One game engine, two front doors:

1. **Web door (the product).** The same engine runs in the browser and shows the ANSI frame in a terminal-styled page. A judge clicks a link and plays against three bots, with no install and no SSH. The first heading key starts the round; `r` starts a new one.
2. **SSH door (local demo, stretch goal).** `npm start` runs an SSH server on `127.0.0.1:2222`. `ssh -p 2222 localhost` drops you into the arena, as in the original. At most four players, who can join only between rounds.

The Halloween twist: a rider who crashes does not vanish. They come back as a ghost that replays their own last seconds of movement, over and over, and the living must steer around it. That is the séance.

## In scope

- One round of 4 riders on a fixed grid: in the web door one human and three bots; in the SSH door up to four humans, bots for the empty slots.
- WASD and vim keys (hjkl) and arrow keys in both doors.
- Ghost replay of a crashed rider's recent path.
- Simple bots so one human can always play.
- Score: last rider alive wins the round; the next round starts after 3 seconds. `r` restarts at once in the web door.

## Out of scope

- A public SSH server on the internet (cost and operations). The local server listens on 127.0.0.1 only.
- SSH players joining in the middle of a round, more than four players, spectators.
- Accounts, persistent leaderboards, chat, scores across rounds.
- Sound, touch or phone controls (the game needs a keyboard; the page itself and the Devpost text say so).
- A terminal emulator library (xterm.js) and an end-to-end test framework inside the repository.
