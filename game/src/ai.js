// PETIR SENJA — ai.js
// One job: brains for every player you do NOT control — teammates holding
// shape and supporting, opponents pressing and tackling, both goalkeepers
// tracking the ball and diving at shots. Plus tackle resolution.

import { PITCH, GOAL, TEAMS, TUNE, GOAL_Y, MENTALITY } from './config.js';
import { movePlayer } from './players.js';
import { kickBall } from './ball.js';

function goalX(team) {
  return team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
}
function ownGoalX(team) {
  return team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
}
function attackDir(team) {
  return team === 'home' ? 1 : -1;
}

export function nearestToBall(players, team, ball) {
  let best = null, bd = 1e9;
  for (const pl of players) {
    if (pl.team !== team || pl.role === 'GK') continue;
    const d = Math.hypot(pl.x - ball.x, pl.y - ball.y);
    if (d < bd) { bd = d; best = pl; }
  }
  return best;
}

export function updateAI(state, dt) {
  const { players, ball } = state;
  const controlled = state.controlled;
  for (const pl of players) {
    if (pl === controlled) continue;
    pl.tackleCd = Math.max(0, pl.tackleCd - dt);
    pl.kickCd = Math.max(0, pl.kickCd - dt);
    if (pl.role === 'GK') { updateKeeper(state, pl, dt); continue; }
    const hasBall = ball.owner === pl;
    if (hasBall) {
      updateCarrier(state, pl, dt);
    } else if (ball.owner && ball.owner.team === pl.team) {
      updateSupport(state, pl, dt);
    } else if (ball.owner) {
      updatePress(state, pl, dt);
    } else {
      updateChase(state, pl, dt);
    }
  }
  resolveTackles(state, dt);
}

function updateCarrier(state, pl, dt) {
  const { ball } = state;
  const gx = goalX(pl.team);
  const dGoal = Math.hypot(gx - pl.x, GOAL_Y - pl.y);
  const pressed = nearestOpponent(state, pl, 90);
  // Shoot when close; pass when pressed; otherwise dribble at goal.
  if (dGoal < 300 && pl.kickCd <= 0) {
    shootAtGoal(state, pl);
    return;
  }
  if (pressed && pl.kickCd <= 0) {
    const mate = bestPassTarget(state, pl);
    if (mate) { passTo(state, pl, mate); return; }
  }
  // Dribble toward goal with a slight lane change.
  const ty = GOAL_Y + (pl.hy - GOAL_Y) * 0.25;
  movePlayer(pl, pl.x + attackDir(pl.team) * 120, ty, dt, false);
  // Ball follows the carrier's feet.
  ball.x = pl.x + pl.face * 20;
  ball.y = pl.y + 8;
  ball.vx = pl.vx; ball.vy = pl.vy;
}

function updateSupport(state, pl, dt) {
  const { ball } = state;
  const dir = attackDir(pl.team);
  // How far up the support player pushes depends on mentality (home
  // team only — the away team always pushes a fixed 150).
  const advance = pl.team === 'home'
    ? (MENTALITY[state.mentality] || MENTALITY.seimbang).support
    : 150;
  const tx = Math.max(PITCH.x + 60, Math.min(PITCH.x + PITCH.w - 60, ball.x + dir * advance));
  const ty = pl.hy + (ball.y - GOAL_Y) * 0.3;
  movePlayer(pl, tx, ty, dt, false);
}

function updatePress(state, pl, dt) {
  const { ball } = state;
  const carrier = ball.owner;
  // How many press: the home team's mentality, the away team's
  // difficulty (state.pressCount, set at kick-off; DERBY SENJA adds 1).
  const pressN = pl.team === 'home'
    ? (MENTALITY[state.mentality] || MENTALITY.seimbang).press
    : (state.pressCount ?? 2);
  const mates = state.players.filter((q) => q.team === pl.team && q.role !== 'GK');
  const sorted = [...mates].sort((a, b) =>
    Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y));
  const pressing = sorted.slice(0, pressN).includes(pl);
  if (pressing) {
    // Cut the carrier off: run at where he will be, not where he is.
    // The old target (carrier + 0.08s of his velocity + a 3px nudge)
    // trailed him forever when he sprinted away.
    const ix = carrier.x + carrier.vx * 0.25;
    const iy = carrier.y + carrier.vy * 0.25;
    movePlayer(pl, ix, iy, dt, pl.stamina > 40);
  } else {
    // Hold goal-side: a point between the ball and your own goal, in
    // your own lane, blended with your home anchor. Never an empty
    // corner, never away from the play.
    const gx = ownGoalX(pl.team);
    const tx = ball.x + (gx - ball.x) * 0.4;
    const ty = GOAL_Y + (ball.y - GOAL_Y) * 0.4;
    movePlayer(pl, pl.hx * 0.5 + tx * 0.5, pl.hy * 0.5 + ty * 0.5, dt, false);
  }
}

function updateChase(state, pl, dt) {
  const { ball } = state;
  // Loose ball: the nearest player chases, everyone else converges.
  // The old non-chaser shape drift (hx + 0.3 * ball offset) sent
  // players back toward their anchors — away from a loose ball at
  // their end. Now every outfielder's target is closer to the ball
  // than they are, so nobody ever runs away from a loose ball.
  const chaser = nearestToBall(state.players, pl.team, ball);
  if (chaser === pl) {
    // Intercept: run at where the ball will be, not where it is. A
    // rolling ball outruns a chaser who only aims at its current spot.
    const d = Math.hypot(ball.x - pl.x, ball.y - pl.y);
    const t = Math.min(0.8, d / TUNE.sprintSpeed);
    movePlayer(pl, ball.x + ball.vx * t, ball.y + ball.vy * t, dt, true);
  } else {
    // Converge: a spot on the ball's side of your home anchor, no
    // farther than half your current distance from the ball. You
    // close in while keeping your side of the shape.
    const dx = pl.hx - ball.x, dy = pl.hy - ball.y;
    const d = Math.hypot(dx, dy) || 1;
    const hold = Math.min(170, Math.hypot(pl.x - ball.x, pl.y - ball.y) * 0.5);
    movePlayer(pl, ball.x + (dx / d) * hold, ball.y + (dy / d) * hold, dt, false);
  }
}

function updateKeeper(state, pl, dt) {
  const { ball } = state;
  const gx = ownGoalX(pl.team);
  pl.diveCd = Math.max(0, (pl.diveCd || 0) - dt);

  // Body block: a shot that actually hits the keeper is smothered and cleared.
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const towardGoal = pl.team === 'home' ? ball.vx < 0 : ball.vx > 0;
  if (towardGoal && ballSpeed > 250 && Math.hypot(ball.x - pl.x, ball.y - pl.y) < 30) {
    ball.vx = attackDir(pl.team) * 320;
    ball.vy = (Math.random() - 0.5) * 260;
    ball.owner = null;
    ball.specialShot = false;
    state.stats.saves[pl.team] += 1;
    state.events.push({ type: 'save', team: pl.team, t: state.time });
    pl.dive = 0; pl.diveDelay = 0;
    return;
  }

  // Reaction delay: the keeper sees the shot, then lunges.
  if (pl.diveDelay > 0) {
    pl.diveDelay -= dt;
    if (pl.diveDelay <= 0) pl.dive = 0.6;
    return;
  }
  if (pl.dive > 0) {
    pl.dive -= dt;
    const dx = pl.diveTX - pl.x, dy = pl.diveTY - pl.y;
    const d = Math.hypot(dx, dy);
    const sp = ball.specialShot ? 150 : 260; // a PETIR shot beats the keeper
    if (d > 4) { pl.x += (dx / d) * sp * dt; pl.y += (dy / d) * sp * dt; }
    return;
  }

  // Hold the line, tracking the ball's height.
  const tx = gx + (pl.team === 'home' ? 26 : -26);
  const ty = GOAL_Y + (ball.y - GOAL_Y) * 0.32;
  movePlayer(pl, tx, ty, dt, false);

  // React to a shot: lunge for the point where the ball will cross the line.
  // Close-range corner shots beat the reaction; long or central ones get saved.
  const ballToGoal = pl.team === 'home' ? ball.vx < -450 : ball.vx > 450;
  const dist = Math.abs(ball.x - gx);
  if (ballToGoal && dist < 320 && pl.diveCd <= 0 && Math.abs(ball.y - GOAL_Y) < 130) {
    pl.diveDelay = ball.specialShot ? 0.3 : 0.22;
    pl.diveTX = gx; pl.diveTY = ball.y;
    pl.diveCd = 1.2;
  }
}

function resolveTackles(state, dt) {
  const { ball, players } = state;
  if (!ball.owner || ball.owner === state.controlled) {
    // Opponents (and teammates) can tackle the carrier.
    if (!ball.owner) return;
  }
  const carrier = ball.owner;
  if (!carrier) return;
  for (const pl of players) {
    if (pl.team === carrier.team || pl.role === 'GK' || pl.tackleCd > 0) continue;
    const d = Math.hypot(pl.x - carrier.x, pl.y - carrier.y);
    if (d < TUNE.tackleRange) {
      pl.tackleCd = TUNE.tackleCooldown;
      if (Math.random() < TUNE.stealChance) {
        // Loose ball pops free; tackler becomes the owner if close.
        ball.owner = null;
        ball.vx = (Math.random() - 0.5) * 260;
        ball.vy = (Math.random() - 0.5) * 260;
        ball.lastTouch = pl.team;
        state.stats.tackles[pl.team] += 1;
        state.meter[pl.team] = Math.min(100, state.meter[pl.team] + TUNE.meterPerTackle);
      }
    }
  }
}

export function nearestOpponent(state, pl, range) {
  let best = null, bd = range;
  for (const q of state.players) {
    if (q.team === pl.team) continue;
    const d = Math.hypot(q.x - pl.x, q.y - pl.y);
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}

export function bestPassTarget(state, pl) {
  let best = null, bs = -1e9;
  for (const q of state.players) {
    if (q.team !== pl.team || q === pl || q.role === 'GK') continue;
    const dir = attackDir(pl.team);
    const forward = (q.x - pl.x) * dir;
    const d = Math.hypot(q.x - pl.x, q.y - pl.y);
    if (d < 40) continue;
    const oppNear = nearestOpponent(state, q, 60);
    const score = forward * 1.4 - d * 0.4 - (oppNear ? 90 : 0);
    if (score > bs) { bs = score; best = q; }
  }
  return best;
}

export function passTo(state, pl, mate) {
  const { ball } = state;
  pl.kickCd = 0.5;
  kickBall(ball, pl.x, pl.y, mate.x + mate.vx * 0.25, mate.y + mate.vy * 0.25, TUNE.passSpeed, 0);
  ball.lastTouch = pl.team;
  state.stats.passes[pl.team] += 1;
  state.meter[pl.team] = Math.min(100, state.meter[pl.team] + TUNE.meterPerPass);
  state.events.push({ type: 'pass', team: pl.team, t: state.time });
}

export function shootAtGoal(state, pl) {
  const { ball } = state;
  const gx = goalX(pl.team);
  const aimY = GOAL_Y + (Math.random() - 0.5) * 90;
  pl.kickCd = 0.9;
  kickBall(ball, pl.x, pl.y, gx, aimY, TUNE.shootSpeed, 120);
  ball.lastTouch = pl.team;
  state.stats.shots[pl.team] += 1;
  state.events.push({ type: 'shoot', team: pl.team, t: state.time });
  if (Math.abs(aimY - GOAL_Y) < GOAL.half + 20) {
    state.meter[pl.team] = Math.min(100, state.meter[pl.team] + TUNE.meterPerShotOnTarget);
  }
}
