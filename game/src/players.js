// PETIR SENJA — players.js
// One job: player entities — movement, stamina, tackles, and the
// cell-shaded anime drawing of a player (bold outline, flat kit, hair,
// number, name tag, stamina ring, control ring).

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

export function drawPlayer(ctx, pl, opts) {
  const team = TEAMS[pl.team];
  const isKeeper = pl.role === 'GK';
  const kit = isKeeper ? team.keeperKit : team.kit;
  const dark = isKeeper ? '#15803D' : team.kitDark;
  const r = TUNE.playerRadius;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(pl.x + 3, pl.y + r * 0.95, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Control ring for the player you drive.
  if (opts.controlled) {
    ctx.strokeStyle = '#FFD23F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, r + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFD23F';
    ctx.beginPath();
    ctx.moveTo(pl.x, pl.y - r - 20);
    ctx.lineTo(pl.x - 7, pl.y - r - 30);
    ctx.lineTo(pl.x + 7, pl.y - r - 30);
    ctx.closePath();
    ctx.fill();
  }

  // Stamina ring (thin arc under the player).
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(pl.x, pl.y, r + 3.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = pl.stamina > 30 ? '#4ADE80' : '#F43F5E';
  ctx.beginPath();
  ctx.arc(pl.x, pl.y, r + 3.5, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * pl.stamina) / 100);
  ctx.stroke();

  // Body: flat kit circle, bold dark outline.
  ctx.fillStyle = kit;
  ctx.strokeStyle = '#101828';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(pl.x, pl.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Kit shading: darker lower half.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(pl.x, pl.y, r, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.fill();
  // Number.
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#101828';
  ctx.lineWidth = 3;
  ctx.font = '900 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText(String(pl.num), pl.x, pl.y + 0.5);
  ctx.fillText(String(pl.num), pl.x, pl.y + 0.5);
  // Hair tuft + head direction tick (anime silhouette).
  ctx.fillStyle = '#101828';
  ctx.beginPath();
  ctx.arc(pl.x - pl.face * 2, pl.y - r - 2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.trim;
  ctx.beginPath();
  ctx.arc(pl.x + pl.face * 6, pl.y - r - 4, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Name tag.
  ctx.font = '700 10px Arial, sans-serif';
  const w = ctx.measureText(pl.name).width + 8;
  ctx.fillStyle = 'rgba(11,30,58,0.85)';
  ctx.fillRect(pl.x - w / 2, pl.y - r - 30, w, 13);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(pl.name, pl.x, pl.y - r - 23);
}
