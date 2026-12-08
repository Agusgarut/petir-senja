# PETIR SENJA — Anime Soccer Clash

An original anime/manga soccer game for the make.fun bounty
`best-soccer-game-20261207-1600`. Every club, player, name, crest and
piece of generated art is fictional and original. FAJAR #9 leads
ELANG SENJA in red with a gold headband; the presentation uses manga
panels, halftone paper, speed lines and a lightning special shot.

**5v5, 90 match minutes in 2 real minutes.** Fully offline, zero
network requests, local vendored fonts/art/three.js, procedural
WebAudio. Indonesian and English are complete in-game languages.

## Modes

- **LAGA CEPAT** — quick match.
- **DERBY SENJA** — harder pressing opponent.
- **LIGA SENJA** — 16 original clubs, 30 matchdays, double round
  robin. Play ELANG SENJA's fixture; the other seven matches are
  simulated from club strength. The full-time screen shows the table
  with played, won, drawn, lost, goals for/against, goal difference,
  points and movement arrows. Progress persists in localStorage when
  available and in memory otherwise.

Difficulty changes opponent speed and pressing; formation and
mentality are live tactical choices, not menu decoration.

## How to play

- **WASD / arrows** — move; control auto-switches to the home player
  nearest the ball, and the controlled player carries a gold marker.
- **SPACE** — pass to the best-placed teammate.
- **X or click** — shoot; click aims at the mouse.
- **SHIFT** — sprint; stamina drains and tired legs slow down.
- **E** — TENDANGAN PETIR at a full meter. Pressing early shows
  BELUM SIAP / NOT READY instead of failing silently.
- **TAB** — tactics pause: formation, mentality, live telemetry.
- **L** — Indonesian / English anywhere.
- **ENTER / ESC / R** — restart or return to title at full time.

## Match feel and systems

- Six-frame generated run cycles for both outfield kits, advanced by
  distance travelled; standing players use a neutral ready pose.
  Stride phases differ between players and lean follows velocity.
- Touch dribbling: the ball is knocked ahead, rolls with friction and
  visible rotation, and is collected again. Sprint touches travel
  further and can be stolen; sharp turns leave the ball behind.
- Bright broadcast pitch with striped grass, firm markings, both
  nets, dense crowd, coloured boards and readable player shadows.
- Wide camera for general play, closer in the final third, and a low
  goal camera for the scorer celebration before the kickoff ceremony.
- Carrier ring, pass/shot arcs, target ring, final-third aim guide,
  off-ball run arrows, live possession/passes/shots/tackles/stamina
  numbers and a mini-map radar.
- Shape-holding AI: one or two pressers, screeners and support lanes
  instead of a whole-team swarm. Keepers track, react late to PETIR,
  dive, save and stay down through the goal beat.
- Kickoff ceremony after goals, half-time side swap at 45:00,
  throw-ins, goal kicks, corners, crowd reactions and confetti.
- Full-time report: named scorers with minutes, stat bars, player of
  the match, S+/A/B/C rating and the league table.

## Layout

- `game/index.html` + `game/style.css` — page chrome
- `game/src/main.js` — state machine, frame loop, goals, restarts
- `game/src/config.js` — tuning, teams, formations, direction rules
- `game/src/dribble.js` — touch carrying, collection, loose touches
- `game/src/matchFx.js` — pass/shot arcs and goal-presentation state
- `game/src/league.js` — 16 clubs, fixtures, simulation, table, POTM
- `game/src/players.js` — movement, stamina, tackles
- `game/src/ai.js` — support, pressing, carriers, keepers, tackles
- `game/src/ball.js` — ball physics and out-of-play rules
- `game/src/restart.js` — kickoff, goal and half-time ceremonies
- `game/src/sprites.js` — magenta keying and run-cycle sheet slicing
- `game/src/stage3d.js` — three.js stadium, cameras, presentation FX
- `game/src/hud3.js` — scoreboard, PETIR gauge, live numbers, radar
- `game/src/titleMenu.js` — mode, difficulty and league selection
- `game/src/tactics.js` — formation, mentality and telemetry pause
- `game/src/fulltime.js` — scorers, stat bars, POTM, league table
- `game/src/i18n.js` — complete Indonesian and English strings
- `game/src/shots.js` — deterministic screenshot presets (`?shot=`)
- `main.ts` — entrypoint: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` (stdlib only, Node 22)

## Screenshots

`01-cover.jpg` whole-pitch shot moment with varied stride poses,
`02-special.jpg` manga PETIR moment, `03-menu.jpg` league menu,
`04-fulltime.jpg` scorers, stat bars and league table — all real
renders of the game's own code at 1280x720, each under 256 KiB.

## License

MIT — see `LICENSE` (SPDX-License-Identifier: MIT).
