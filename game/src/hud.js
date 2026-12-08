// PETIR SENJA — hud.js
// One job: the shared match-clock helper, used by the match HUD, the
// tactics screen and the screenshot presets. The old drawHUD / title /
// FULL TIME drawing lived here in v1-v4; in v5 the title menu is in
// titleMenu.js, the tactics pause in tactics.js and the FULL TIME
// screen in fulltime.js, and the live match frame in hud3.js.

import { GAME_MINUTES, MATCH_REAL_SECONDS } from './config.js';

export function gameClock(state) {
  const mins = (state.clock / MATCH_REAL_SECONDS) * GAME_MINUTES;
  const m = Math.floor(mins);
  const s = Math.floor((mins - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
