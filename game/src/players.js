// PETIR SENJA — players.js
// One job: player entities — movement, stamina, tackles. The players'
// 3D bodies, name chips and control ring live in stage3d.js; this file
// never draws.

import { PITCH, TEAMS, TUNE, GOAL_Y } from './config.js';

export function makePlayers() {
  const list = [];
  for (const side of ['home', 'away']) {
    const team = TEAMS[side];
    const dir = side === 'home' ? 1 : -1;
    team.players.forEach((p, i) => {
      const anchor = formationAnchor(p.role, i);
      const px = PITCH.x + (dir === 1 ? anchor[0] : 1 - anchor[0]) * PITCH.w;
      const py = PITCH.y + anchor[1] * PITCH.h;
      list.push({
        team: side, name: p.name, role: p.role, num: p.num,
        x: px, y: py, hx: px, hy: py, // home position
        vx: 0, vy: 0, face: dir,
        stamina: 100, tackleCd: 0, dive: 0, diveX: 0, diveY: 0,
        kickCd: 0, flash: 0,
      });
    });
  }
  return list;
}

function formationAnchor(role, i) {
  if (role === 'GK') return [0.04, 0.50];
  if (role === 'DF') return i === 1 ? [0.28, 0.26] : [0.28, 0.74];
  if (role === 'MF') return [0.52, 0.50];
  return [0.72, 0.50];
}

export function resetPositions(players, keepScore) {
  for (const pl of players) {
    pl.x = pl.hx; pl.y = pl.hy;
    pl.vx = 0; pl.vy = 0;
    pl.stamina = Math.min(100, pl.stamina + 25);
    pl.dive = 0;
  }
}

export function movePlayer(pl, tx, ty, dt, sprint) {
  const dx = tx - pl.x, dy = ty - pl.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { pl.vx = 0; pl.vy = 0; return; }
  let speed = TUNE.playerSpeed;
  if (sprint && pl.stamina > 1) {
    speed = TUNE.sprintSpeed;
    pl.stamina = Math.max(0, pl.stamina - TUNE.sprintDrain * dt);
  } else {
    pl.stamina = Math.min(100, pl.stamina + TUNE.staminaRegen * dt);
  }
  // Tired legs run slower.
  if (pl.stamina < 25) speed *= 0.82;
  pl.vx = (dx / d) * speed;
  pl.vy = (dy / d) * speed;
  pl.x += pl.vx * dt;
  pl.y += pl.vy * dt;
  if (Math.abs(pl.vx) > 4) pl.face = pl.vx > 0 ? 1 : -1;
  // Stay inside the pitch (keepers may step into the net mouth a little).
  const m = TUNE.playerRadius;
  pl.x = Math.max(PITCH.x - 8 + m * 0.4, Math.min(PITCH.x + PITCH.w + 8 - m * 0.4, pl.x));
  pl.y = Math.max(PITCH.y + m, Math.min(PITCH.y + PITCH.h - m, pl.y));
}

// (The 2D player drawing moved to the 3D stadium in stage3d.js;
// this file now only owns player entities: movement, stamina, tackles.)
