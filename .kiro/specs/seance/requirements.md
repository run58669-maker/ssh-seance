# Requirements: SSH Séance

Spec v2 (2026-11-26). Scope shrunk from v1: the judged product is the web door, one human against three bots, with ghosts and restart. The SSH door is a local demo for at most four players who join only between rounds. Changes from v1 are listed in design.md, section "Review decisions".

## Glossary

- **Arena:** the rectangular grid, 60 columns by 24 rows inside a one-cell wall.
- **Rider:** a player, human or bot. Each has a head cell, a heading (up, down, left, right) and a trail.
- **Trail:** every cell a living rider's head has occupied this round.
- **Tick:** one engine step. Every living rider moves one cell.
- **Ghost:** what a crashed rider becomes. It has a recorded path and a position in it.
- **Intermission:** the 30 ticks between the end of a round and the start of the next.
- **Door:** a front end that feeds inputs to the engine and shows frames: the web door (the judged product) or the SSH door (local demo).

## Requirement 1: Riding

**User story:** As a player, I want my lightcycle to move and leave a wall behind it, so that the game plays like SSHTron.

1. WHEN a tick runs THE engine SHALL move every living rider's head one cell in its heading and add the new cell to its trail.
2. WHEN a rider's input for the tick is a heading that is not the exact reverse of its current heading THE engine SHALL turn the rider to that heading before moving it.
3. IF a rider's input is the exact reverse of its current heading THEN THE engine SHALL ignore the input.
4. IF a rider's head moves into a wall, any trail cell, or a ghost cell THEN THE engine SHALL mark that rider as crashed in that tick.
5. IF two riders' heads move into the same cell in the same tick THEN THE engine SHALL mark both as crashed.
6. WHEN one or zero riders remain alive THE engine SHALL end the round, record the survivor (if any) as the winner, and start a new round after 3 seconds (30 ticks).
7. WHILE a round is in intermission THE engine SHALL keep every rider where it is, ignore all inputs, and keep advancing ghosts until the 30 ticks have passed.
8. IF a game or a round is started with no riders or with more than 4 riders THEN THE engine SHALL throw a RangeError and SHALL NOT drop any rider silently.

## Requirement 2: Ghosts

**User story:** As a player, I want crashed riders to come back as ghosts, so that every crash changes the arena and the game feels haunted.

1. WHEN a rider crashes THE engine SHALL remove its trail from the arena and create a ghost whose path is the rider's last 20 head cells, oldest first.
2. WHILE a ghost exists THE engine SHALL advance it one cell along its path every tick and loop back to the start of its path after the last cell.
3. THE engine SHALL treat a ghost's current cell and up to 4 cells immediately behind it on its path as ghost cells for collisions. At the start of a loop there are fewer than 4 cells behind it, and the engine SHALL NOT wrap around to the end of the path.
4. IF a rider crashed with fewer than 20 head cells THEN THE engine SHALL use all of them as the ghost's path.
5. WHEN a new round starts THE engine SHALL remove every ghost.
6. WHEN a ghost is created THE engine SHALL place it at the first cell of its path and SHALL first advance it on the next tick.

## Requirement 3: Controls

**User story:** As a player, I want the original's keys, so that it feels like SSHTron.

1. WHEN a human presses w, a, s or d THE door SHALL send up, left, down or right for that rider's next tick.
2. WHEN a human presses k, h, j or l THE door SHALL send up, left, down or right for that rider's next tick.
3. WHEN a human presses an arrow key (in the SSH door the bytes ESC [ A, B, C or D) THE door SHALL send the matching heading and SHALL NOT treat the Escape byte as a quit.
4. WHEN a human presses q or Ctrl+C in the SSH door THE door SHALL treat it as a disconnect (requirement 5.5) and close the session.
5. IF a human presses several heading keys within one tick THEN THE door SHALL send only the last one.
6. WHEN a human presses r in the web door THE door SHALL start a new round at once, with the same riders and no ghosts.

## Requirement 4: Web door

**User story:** As a judge, I want to click a link and play in my browser, so that I can try the game without installing anything.

1. WHEN the page loads THE web door SHALL show a round with one human rider and three bot riders, drawn in a terminal-styled page from the engine's ANSI frame.
2. THE web door SHALL run entirely in the browser from static files, with no requests other than the page and its own assets, and no focus or click needed before keys work.
3. WHEN the round ends THE web door SHALL show the winner and the round count for the 3 seconds before the next round.
4. THE web door SHALL show a one-line key legend under the arena.
5. WHEN the page loads THE web door SHALL hold the round at tick 0 and show a line asking for a heading key, until the human presses the first heading key.
6. WHILE the human rider is crashed and the round continues THE web door SHALL keep running the round, tell the human that their ghost is walking, and accept r (requirement 3.6).
7. THE web door SHALL show, under the arena, a fixed text that says what the game is, that a crashed rider comes back as a ghost, and that the game needs a keyboard, and SHALL show the same keyboard note when JavaScript is off.

## Requirement 5: SSH door

**User story:** As a terminal user, I want to ssh in and play with other people on the same machine, as I could with SSHTron.

1. WHEN a client connects with `ssh -p 2222 localhost` THE SSH door SHALL accept it without a password and add a human rider at the start of the next round; until then THE SSH door SHALL show that client the current frame and a line saying it joins next round.
2. THE SSH door SHALL run one shared game for every connected client and send each client the same frame every tick.
3. THE SSH door SHALL run every round with exactly 4 riders: the connected humans first, then bots for the remaining slots.
4. IF a client's terminal is smaller than 62 columns by 28 rows THEN THE SSH door SHALL show a message asking for a larger window instead of the arena, and SHALL check again when the window changes size.
5. WHEN a client disconnects THE SSH door SHALL hand its rider to a bot until the round ends, and drop it from the next round.
6. IF 4 humans are already connected THEN THE SSH door SHALL send the new client the text "Arena full (4 riders)." and close the connection.
7. THE SSH door SHALL listen on 127.0.0.1 only. It is a local demo.

## Requirement 6: Same game everywhere

**User story:** As the developer, I want the engine to be deterministic, so that a game can be replayed and tested exactly.

1. THE engine and the bots SHALL take all randomness (spawn order, bot tie-breaks) from the seeded generator stored in the game state, and the bot function SHALL return the advanced generator state to its caller. A door adds no randomness other than the first seed.
2. WHEN the same seed and the same input log are replayed THE engine, with the bots, SHALL produce the same sequence of states.
3. THE ANSI renderer SHALL produce the same string for the same state and viewer in Node and in the browser, and every frame SHALL be exactly 28 lines of 62 visible cells.
