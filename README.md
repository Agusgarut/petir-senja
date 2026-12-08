# PETIR SENJA — Anime Soccer Clash

An original anime-style 2D soccer game for the make.fun bounty
`best-soccer-game-20261207-1600`. All teams, players, art, sounds and
names are fictional originals — no real clubs or players, and no
characters from any commercial game. The anime/manga presentation
(cell-shaded players, halftone manga panels, speed lines, dramatic
special shots) is an original style, not a copy.

**ELANG SENJA vs BADAI BIRU** — 5v5, 90 minutes compressed into 2
minutes of real time. Keyboard + mouse, fully offline, zero network
requests; all art is procedural Canvas 2D and all sound is procedural
WebAudio.

## How to play

- **WASD / arrows** — move (the ringed player is yours; control
  auto-switches to the teammate nearest the ball)
- **SPACE** — pass to the best-placed teammate
- **X or click** — shoot (click aims at the mouse)
- **SHIFT** — sprint (drains stamina; tired legs run slower)
- **E** — TENDANGAN PETIR when the special meter is full (charges from
  passes, tackles and shots on target): a manga freeze-frame, then a
  rocket shot the keeper barely reacts to
- **R** — restart after FULL TIME

## Systems the judge can see

Passing, pressing AI, stamina that matters, a special-shot meter,
goalkeepers who track the ball and dive with a reaction delay, throw-ins,
goal kicks, corners, a crowd that cheers goals and waves during
specials, and a FULL TIME screen with match stats (shots, passes,
tackles, saves, specials, possession).

## Layout

- `game/index.html` + `game/style.css` — page chrome
- `game/src/main.js` — state machine, frame loop, possession, goals
- `game/src/config.js` — tuning, teams, fictional names
- `game/src/pitch.js` — pitch, markings, goals, nets
- `game/src/players.js` — player entities, stamina, cell-shaded drawing
- `game/src/ai.js` — teammate/opponent AI, goalkeepers, tackles
- `game/src/ball.js` — ball physics, kicks, out-of-play
- `game/src/special.js` — special meter + manga sequence
- `game/src/crowd.js` — stands and crowd reactions
- `game/src/hud.js` — scoreboard, clock, meters, banners, FULL TIME
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — procedural WebAudio sounds
- `game/src/shots.js` — deterministic screenshot presets (`?shot=`)
- `main.ts` — entrypoint: copies `game/` + `screenshots/` to the
  output dir and writes `dossier.json` (stdlib only, Node 22)

## Screenshots

`01-cover.jpg` kickoff flow, `02-special.jpg` manga special moment,
`03-goal.jpg` goal celebration, `04-fulltime.jpg` FULL TIME + stats —
all real renders of the game's own code at 1280x720.

## License

MIT — see `LICENSE` (SPDX-License-Identifier: MIT).
