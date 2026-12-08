// PETIR SENJA — players.js
// One job: player entities — movement, stamina, tackles. The players'
// 3D bodies, name chips and control ring live in stage3d.js; this file
// never draws.

import { PITCH, TEAMS, TUNE, GOAL_Y, FORMATIONS } from './config.js';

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

// Re-anchor a team's home positions to one of the FORMATIONS entries.
// The away team always keeps the default shape; only the home team
// (ELANG SENJA) changes shape from the tactics screen. In the second
// half home defends the other end, so the anchor fractions mirror —
// a formation picked after the break still puts the backs in front of
// the goal home is actually defending.
export function applyFormation(players, idx, half) {
  const f = FORMATIONS[idx] || FORMATIONS[0];
  for (const pl of players) {
    if (pl.team !== 'home') continue;
    const key = pl.role === 'DF' && pl.num === 3 ? 'DF2' : pl.role;
    const a = f.anchors[key] || f.anchors[pl.role];
    if (!a) continue;
    const fx = half === 2 ? 1 - a[0] : a[0];
    pl.hx = PITCH.x + fx * PITCH.w;
    pl.hy = PITCH.y + a[1] * PITCH.h;
  }
}

// Formation change from the tactics screen: re-anchor AND move the
// home players (except the one you control) straight to the new shape,
// so the change is visible the moment you resume. The ball stays put.
export function applyFormationAndTeleport(players, idx, controlled, half) {
  applyFormation(players, idx, half);
  for (const pl of players) {
    if (pl.team !== 'home' || pl === controlled) continue;
    pl.x = pl.hx; pl.y = pl.hy;
    pl.vx = 0; pl.vy = 0;
  }
}

export function resetPositions(players, keepScore) {
  for (const pl of players) {
    pl.x = pl.hx; pl.y = pl.hy;
    pl.vx = 0; pl.vy = 0;
    pl.stamina = Math.min(100, pl.stamina + 25);
    pl.dive = 0;
  }
}

// Stay inside the pitch (keepers may step into the net mouth a little).
function clampToPitch(pl) {
  const m = TUNE.playerRadius;
  pl.x = Math.max(PITCH.x - 8 + m * 0.4, Math.min(PITCH.x + PITCH.w + 8 - m * 0.4, pl.x));
  pl.y = Math.max(PITCH.y + m, Math.min(PITCH.y + PITCH.h - m, pl.y));
}

export function movePlayer(pl, tx, ty, dt, sprint) {
  const dx = tx - pl.x, dy = ty - pl.y;
  const d = Math.hypot(dx, dy);
  // speedMul is the difficulty dial: the away team runs slower on MUDAH
  // and faster on LEGEND. Home players stay at 1 unless a system sets it.
  const mul = pl.speedMul ?? 1;
  let top = TUNE.playerSpeed * mul;
  if (sprint && pl.stamina > 1) {
    top = TUNE.sprintSpeed * mul;
    pl.stamina = Math.max(0, pl.stamina - TUNE.sprintDrain * dt);
  } else {
    pl.stamina = Math.min(100, pl.stamina + TUNE.staminaRegen * dt);
  }
  // Tired legs run slower.
  if (pl.stamina < 25) top *= 0.82;
  // Arrive: the wanted speed eases off as the target nears, so a
  // player settles into his spot instead of snapping to a halt on it
  // or orbiting around it at full pace.
  const want = d < 1 ? 0 : Math.min(top, d * 5);
  const wx = d < 1 ? 0 : (dx / d) * want;
  const wy = d < 1 ? 0 : (dy / d) * want;
  // Tight legs: velocity chases the wanted velocity fast, and any
  // slow-down or direction reversal brakes harder still, so a turn
  // plants and goes instead of carving a wide, slippery arc. The
  // same limits bind the AI, so nobody ice-skates.
  const dvx = wx - pl.vx, dvy = wy - pl.vy;
  const dv = Math.hypot(dvx, dvy);
  const curSpeed = Math.hypot(pl.vx, pl.vy);
  const reversing = curSpeed > 30 && (wx * pl.vx + wy * pl.vy) < 0;
  const braking = reversing || want < curSpeed - 6;
  const maxDv = (braking ? TUNE.playerBrake : TUNE.playerAccel) * dt;
  if (dv <= maxDv) {
    pl.vx = wx; pl.vy = wy;
  } else {
    pl.vx += (dvx / dv) * maxDv;
    pl.vy += (dvy / dv) * maxDv;
  }
  pl.x += pl.vx * dt;
  pl.y += pl.vy * dt;
  if (Math.abs(pl.vx) > 4) pl.face = pl.vx > 0 ? 1 : -1;
  clampToPitch(pl);
}

// No input: plant a foot and stop inside one stride. A linear
// brake (not an exponential glide) is what makes releasing the
// stick feel precise instead of icy.
export function coastPlayer(pl, dt) {
  const speed = Math.hypot(pl.vx, pl.vy);
  if (speed > 0) {
    const next = Math.max(0, speed - TUNE.coastBrake * dt);
    const scale = next / speed;
    pl.vx *= scale;
    pl.vy *= scale;
    if (next < 6) { pl.vx = 0; pl.vy = 0; }
  }
  pl.x += pl.vx * dt;
  pl.y += pl.vy * dt;
  clampToPitch(pl);
}

// (The 2D player drawing moved to the 3D stadium in stage3d.js;
// this file now only owns player entities: movement, stamina, tackles.)
