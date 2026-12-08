// PETIR SENJA — ball.js
// One job: the ball — physics, dribble, pass, shoot, special shot, and
// out-of-play detection (throw-in, goal kick, corner, goal).

import { PITCH, GOAL, GOAL_Y, TUNE } from './config.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2, y: GOAL_Y,
    vx: 0, vy: 0, z: 0, vz: 0,
    lastTouch: 'home', owner: null, trail: [],
  };
}

export function resetBallKickoff(ball, team) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = GOAL_Y;
  ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  ball.owner = null;
  ball.specialShot = false;
  ball.lastTouch = team;
  ball.trail = [];
}

export function kickBall(ball, fromX, fromY, tx, ty, speed, lift) {
  const dx = tx - fromX, dy = ty - fromY;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = lift || 0;
  ball.owner = null;
}

export function updateBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.exp(-TUNE.ballFriction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 520 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  const speed = Math.hypot(ball.vx, ball.vy);
  ball.trail.push({ x: ball.x, y: ball.y, s: speed });
  if (ball.trail.length > 14) ball.trail.shift();
  return speed;
}

// Returns 'goal-home' | 'goal-away' | 'throw' | 'goalkick' | 'corner' | null
export function checkOutOfPlay(ball) {
  const { x, y, w, h } = PITCH;
  if (ball.y < y || ball.y > y + h) return 'throw';
  if (ball.x < x) {
    if (Math.abs(ball.y - GOAL_Y) < GOAL.half) return 'goal-away';
    return ball.lastTouch === 'home' ? 'corner' : 'goalkick';
  }
  if (ball.x > x + w) {
    if (Math.abs(ball.y - GOAL_Y) < GOAL.half) return 'goal-home';
    return ball.lastTouch === 'away' ? 'corner' : 'goalkick';
  }
  return null;
}

export function drawBall(ctx, ball, t) {
  // Speed trail + speed lines when it flies.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 260) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.5;
    const n = Math.min(6, Math.floor(speed / 160));
    for (let i = 0; i < n; i++) {
      const f = 0.25 + i * 0.12;
      const bx = ball.x - ball.vx * 0.02 * f * 10;
      const by = ball.y - ball.vy * 0.02 * f * 10;
      const off = (i - n / 2) * 7;
      ctx.beginPath();
      ctx.moveTo(bx + off * 0.4, by + off);
      ctx.lineTo(bx - ball.vx * 0.03 - off * 0.2, by - ball.vy * 0.03 + off);
      ctx.stroke();
    }
  }
  const sh = ball.z;
  const y = ball.y - sh * 0.12;
  // Shadow shrinks as the ball rises.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 8, 10 - Math.min(5, sh * 0.02), 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball: white, bold outline, black patches.
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#101828';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(ball.x, y, TUNE.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#101828';
  ctx.beginPath();
  ctx.arc(ball.x - 2, y - 1, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 5, y + 4, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 3, y - 5, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Spin glint.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(ball.x - 4, y - 4, 2, 0, Math.PI * 2);
  ctx.fill();
}
