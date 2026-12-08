// PETIR SENJA — ball.js
// One job: the ball — physics, dribble, pass, shoot, special shot, and
// out-of-play detection (throw-in, goal kick, corner, goal). The ball's
// 3D body, shadow and trail live in stage3d.js; this file never draws.

import { PITCH, GOAL, GOAL_Y, TUNE, teamAttackingSide } from './config.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2, y: GOAL_Y,
    vx: 0, vy: 0, z: 0, vz: 0,
    lastTouch: 'home', owner: null, touch: null, trail: [],
  };
}

export function resetBallKickoff(ball, team) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = GOAL_Y;
  ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  ball.owner = null;
  ball.touch = null;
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
  ball.touch = null;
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

// Returns 'goal-home' | 'goal-away' | 'throw' | 'goalkick' | 'corner' | null.
// Half-aware: a goal in the left net is scored by whoever attacks left
// this half, and a corner is given when the defending team touched it
// last — both answers flip at half time with the teams.
export function checkOutOfPlay(ball, half) {
  const { x, y, w, h } = PITCH;
  if (ball.y < y || ball.y > y + h) return 'throw';
  const side = ball.x < x ? 'left' : ball.x > x + w ? 'right' : null;
  if (!side) return null;
  const attacker = teamAttackingSide(half || 1, side);
  if (Math.abs(ball.y - GOAL_Y) < GOAL.half) {
    return attacker === 'home' ? 'goal-home' : 'goal-away';
  }
  const defender = attacker === 'home' ? 'away' : 'home';
  return ball.lastTouch === defender ? 'corner' : 'goalkick';
}

// (The 2D ball drawing moved to the 3D stadium in stage3d.js;
// this file now only owns the ball's physics and out-of-play rules.)
