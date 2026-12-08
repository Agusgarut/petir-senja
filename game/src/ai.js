// PETIR SENJA — ai.js
// One job: brains for every player you do NOT control — teammates holding
// shape and supporting, opponents pressing and tackling, both goalkeepers
// tracking the ball and diving at shots. Plus tackle resolution.
// Direction always comes from the half-aware helpers in config.js: after
// the half-time swap every target in here turns around with the teams.

import {
  PITCH, GOAL, TUNE, GOAL_Y, MENTALITY,
  attackDirFor, attackingGoalX, defendingGoalX,
} from './config.js';
import { movePlayer } from './players.js';
import { kickBall } from './ball.js';
import { ballWithinReach, claimBall, releaseBall } from './dribble.js';
import { noteBallFlight } from './matchFx.js';

// Where a player stands when the play does not need him on the ball:
// his formation anchor, slid toward the ball's side of the pitch and
// a little toward its height. The block moves as a block; the player
// keeps his lane and his distance from the play. Shape, not swarm —
// the v10 converge-everyone rule read as the whole team chasing the
// same loose ball like it owed them money.
function shapeSpot(state, pl) {
  const { ball } = state;
  const slideX = (ball.x - (PITCH.x + PITCH.w / 2)) * 0.35;
  const tx = pl.hx + slideX;
  const ty = pl.hy + (ball.y - GOAL_Y) * 0.18;
  return [
    Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.w - 40, tx)),
    Math.max(PITCH.y + 30, Math.min(PITCH.y + PITCH.h - 30, ty)),
  ];
}

// Teammates keep a body's width between them: nobody stacks on top of
// a teammate while the shape settles. The controlled player is never
// shoved — you are driving him.
function separateTeammates(state) {
  const out = state.players.filter((p) => p.role !== 'GK');
  for (let i = 0; i < out.length; i++) {
    for (let j = i + 1; j < out.length; j++) {
      const a = out[i], b = out[j];
      if (a.team !== b.team) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = 30;
      if (d <= 0.01 || d >= min) continue;
      const push = (min - d) / 2;
      const ux = dx / d, uy = dy / d;
      if (a !== state.controlled) { a.x -= ux * push; a.y -= uy * push; }
      if (b !== state.controlled) { b.x += ux * push; b.y += uy * push; }
    }
  }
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

// Console-football tempo: a change of possession is not a starting
// pistol for the press. Defenders need a beat to read the new picture
// before anyone engages, so the receiver can take his touch, look up
// and choose. The same breath applies at every kickoff whistle.
const PRESS_REACTION = 0.85;

function tickPressReaction(state, dt) {
  const ownerTeam = state.ball.owner ? state.ball.owner.team : null;
  if (state.lastKickoff && state.pressKickoffSeen !== state.lastKickoff) {
    state.pressKickoffSeen = state.lastKickoff;
    state.pressReact = PRESS_REACTION;
    state.pressOwnerTeam = ownerTeam;
  } else if (ownerTeam && ownerTeam !== state.pressOwnerTeam) {
    state.pressOwnerTeam = ownerTeam;
    state.pressReact = PRESS_REACTION;
  }
  state.pressReact = Math.max(0, (state.pressReact || 0) - dt);
  return state.pressReact > 0;
}

export function updateAI(state, dt) {
  const { players, ball } = state;
  const controlled = state.controlled;
  state.pressHolding = tickPressReaction(state, dt);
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
  separateTeammates(state);
  resolveTackles(state, dt);
}

function updateCarrier(state, pl, dt) {
  const { ball } = state;
  const gx = attackingGoalX(state.half, pl.team);
  const dGoal = Math.hypot(gx - pl.x, GOAL_Y - pl.y);
  const pressed = nearestOpponent(state, pl, 90);
  const separation = Math.hypot(ball.x - pl.x, ball.y - pl.y);
  const reach = ballWithinReach(ball, pl, 54);
  // Shoot when close; pass when pressed; otherwise dribble at goal.
  // Both decisions wait until the touch has been collected: an AI
  // carrier cannot strike a ball that is still rolling ahead of him.
  if (reach && dGoal < 300 && pl.kickCd <= 0) {
    shootAtGoal(state, pl);
    return;
  }
  if (reach && pressed && pl.kickCd <= 0) {
    const mate = bestPassTarget(state, pl);
    if (mate) { passTo(state, pl, mate); return; }
  }
  if (!reach) {
    // Run onto the loose touch. The intercept point follows the
    // ball's roll, so a heavy touch is collected in stride instead
    // of the carrier steering for where it used to be.
    const lead = Math.min(0.28, separation / 520);
    movePlayer(pl, ball.x + ball.vx * lead, ball.y + ball.vy * lead, dt, separation > 62);
    return;
  }
  // Dribble toward goal with a slight lane change. dribble.js owns
  // the ball between touches; nothing here pins it to his feet.
  const ty = GOAL_Y + (pl.hy - GOAL_Y) * 0.25;
  movePlayer(pl, pl.x + attackDirFor(state.half, pl.team) * 120, ty, dt, false);
}

function updateSupport(state, pl, dt) {
  const { ball } = state;
  const dir = attackDirFor(state.half, pl.team);
  // How far up the support player pushes depends on mentality (home
  // team only — the away team always pushes a fixed 150).
  const advance = pl.team === 'home'
    ? (MENTALITY[state.mentality] || MENTALITY.seimbang).support
    : 150;
  // Staggered by role, so the team keeps its layers instead of lining
  // up on one vertical stripe level with the ball: the striker runs
  // beyond it, the midfielder offers beside it, the backs stay behind
  // it as cover. Lanes come from the anchors, so width survives too.
  const rolePush = pl.role === 'FW' ? 1 : pl.role === 'MF' ? 0.5 : -0.45;
  const tx = Math.max(PITCH.x + 60, Math.min(PITCH.x + PITCH.w - 60,
    ball.x + dir * advance * rolePush));
  const ty = pl.hy + (ball.y - GOAL_Y) * 0.22;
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
  const rank = sorted.indexOf(pl);
  // One man engages on the calmer settings; a second only joins on
  // the hardest ones (pressN 3+). Everyone else screens or holds the
  // formation shape — a team that keeps its distances, console-style,
  // instead of five men collapsing onto the ball.
  const engageN = pressN >= 3 ? 2 : 1;
  if (rank < engageN && !state.pressHolding) {
    // Jockey, do not glue: close down to a standoff on the goal side
    // of the carrier and mirror him there, showing him away from
    // goal. The pounce is saved for a heavy touch that separates
    // from the boots — that is when a real defender steps in.
    const gx = defendingGoalX(state.half, pl.team);
    const dx = gx - carrier.x, dy = GOAL_Y - carrier.y;
    const gd = Math.hypot(dx, dy) || 1;
    const separation = Math.hypot(ball.x - carrier.x, ball.y - carrier.y);
    const dist = Math.hypot(pl.x - carrier.x, pl.y - carrier.y);
    if (separation > 34) {
      const ix = carrier.x + carrier.vx * 0.18;
      const iy = carrier.y + carrier.vy * 0.18;
      movePlayer(pl, ix, iy, dt, dist > 120 && pl.stamina > 40);
    } else {
      const STANDOFF = 74;
      const jx = carrier.x + (dx / gd) * STANDOFF + carrier.vx * 0.3;
      const jy = carrier.y + (dy / gd) * STANDOFF + carrier.vy * 0.3;
      // Sprint only while far away — or while restoring the standoff
      // after the carrier has run at him. Holding the jockey distance
      // he runs at jog pace, slower than a sprinting carrier, so pace
      // is a genuine escape route instead of a treadmill.
      movePlayer(pl, jx, jy, dt, (dist > 185 || dist < 58) && pl.stamina > 40);
    }
  } else if (rank < pressN) {
    // Screen: goal-side of the carrier, close enough to step in,
    // far enough that the carrier still has one man to beat. Extra
    // screeners offset to alternating sides so they never stack.
    const gx = defendingGoalX(state.half, pl.team);
    const dx = gx - carrier.x, dy = GOAL_Y - carrier.y;
    const d = Math.hypot(dx, dy) || 1;
    const side = rank % 2 === 0 ? 80 : -80;
    const sx = carrier.x + (dx / d) * 190 - (dy / d) * side;
    const sy = carrier.y + (dy / d) * 190 + (dx / d) * side;
    // The screener keeps his lane at distance, sprinting only to
    // restore it — he is cover, not a second man glued to the ball.
    const sDist = Math.hypot(pl.x - carrier.x, pl.y - carrier.y);
    movePlayer(pl, sx, sy, dt, sDist < 115 && pl.stamina > 40);
  } else {
    const [tx, ty] = shapeSpot(state, pl);
    movePlayer(pl, tx, ty, dt, false);
  }
}

function updateChase(state, pl, dt) {
  const { ball } = state;
  // Loose ball: the nearest man from each team contests it, everyone
  // else holds the shape. The v10 rule sent every outfielder
  // converging on the loose ball, which read as a swarm chasing a
  // dropped wallet; real teams send one and keep their lanes.
  const chaser = nearestToBall(state.players, pl.team, ball);
  if (chaser === pl) {
    // Intercept: run at where the ball will be, not where it is. A
    // rolling ball outruns a chaser who only aims at its current spot.
    const d = Math.hypot(ball.x - pl.x, ball.y - pl.y);
    const t = Math.min(0.8, d / TUNE.sprintSpeed);
    movePlayer(pl, ball.x + ball.vx * t, ball.y + ball.vy * t, dt, true);
  } else {
    const [tx, ty] = shapeSpot(state, pl);
    movePlayer(pl, tx, ty, dt, false);
  }
}

function updateKeeper(state, pl, dt) {
  const { ball } = state;
  // The keeper's own goal this half — after the swap he guards the
  // other end, and every sign below follows from that.
  const gx = defendingGoalX(state.half, pl.team);
  const dir = attackDirFor(state.half, pl.team);
  pl.diveCd = Math.max(0, (pl.diveCd || 0) - dt);

  // Body block: a shot that actually hits the keeper is smothered and cleared.
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const towardGoal = dir > 0 ? ball.vx < 0 : ball.vx > 0;
  if (towardGoal && ballSpeed > 250 && Math.hypot(ball.x - pl.x, ball.y - pl.y) < 30) {
    ball.vx = dir * 320;
    ball.vy = (Math.random() - 0.5) * 260;
    releaseBall(ball);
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

  // Hold the line, tracking the ball's height. The keeper stands a
  // step in front of whichever goal he is defending this half.
  const tx = gx + dir * 26;
  const ty = GOAL_Y + (ball.y - GOAL_Y) * 0.32;
  movePlayer(pl, tx, ty, dt, false);

  // React to a shot: lunge for the point where the ball will cross the line.
  // Close-range corner shots beat the reaction; long or central ones get saved.
  const ballToGoal = dir > 0 ? ball.vx < -450 : ball.vx > 450;
  const dist = Math.abs(ball.x - gx);
  if (ballToGoal && dist < 320 && pl.diveCd <= 0 && Math.abs(ball.y - GOAL_Y) < 130) {
    pl.diveDelay = ball.specialShot ? 0.3 : 0.22;
    pl.diveTX = gx; pl.diveTY = ball.y;
    pl.diveCd = 1.2;
  }
}

function resolveTackles(state, dt) {
  const { ball, players } = state;
  // No tackling during the reaction breath after a turnover or a
  // kickoff: the new carrier always gets his first touch in peace.
  if (state.pressHolding) return;
  if (!ball.owner || ball.owner === state.controlled) {
    // Opponents (and teammates) can tackle the carrier.
    if (!ball.owner) return;
  }
  const carrier = ball.owner;
  if (!carrier) return;
  const separation = Math.hypot(ball.x - carrier.x, ball.y - carrier.y);
  for (const pl of players) {
    if (pl.team === carrier.team || pl.role === 'GK' || pl.tackleCd > 0) continue;
    const dCarrier = Math.hypot(pl.x - carrier.x, pl.y - carrier.y);
    const dBall = Math.hypot(pl.x - ball.x, pl.y - ball.y);
    // A separated touch can be stolen at the ball itself, especially
    // after a sprint knock or a sharp turn. This is the price of
    // carrying it further from the boots.
    if (separation > 36 && dBall < 28 && Math.random() < 0.82) {
      pl.tackleCd = TUNE.tackleCooldown;
      claimBall(ball, pl, 0.18);
      state.stats.tackles[pl.team] += 1;
      state.meter[pl.team] = Math.min(100, state.meter[pl.team] + TUNE.meterPerTackle);
      return;
    }
    if (dCarrier < TUNE.tackleRange) {
      pl.tackleCd = TUNE.tackleCooldown;
      if (Math.random() < TUNE.stealChance) {
        // Loose ball pops free; tackler becomes the owner if close.
        releaseBall(ball);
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
    const dir = attackDirFor(state.half, pl.team);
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
  const tx = mate.x + mate.vx * 0.25;
  const ty = mate.y + mate.vy * 0.25;
  pl.kickCd = 0.5;
  noteBallFlight(state, 'pass', pl, tx, ty, TUNE.passSpeed);
  kickBall(ball, ball.x, ball.y, tx, ty, TUNE.passSpeed, 0);
  ball.lastTouch = pl.team;
  state.stats.passes[pl.team] += 1;
  state.meter[pl.team] = Math.min(100, state.meter[pl.team] + TUNE.meterPerPass);
  state.events.push({ type: 'pass', team: pl.team, t: state.time });
}

export function shootAtGoal(state, pl) {
  const { ball } = state;
  const gx = attackingGoalX(state.half, pl.team);
  const aimY = GOAL_Y + (Math.random() - 0.5) * 90;
  pl.kickCd = 0.9;
  noteBallFlight(state, 'shot', pl, gx, aimY, TUNE.shootSpeed);
  kickBall(ball, ball.x, ball.y, gx, aimY, TUNE.shootSpeed, 120);
  ball.lastTouch = pl.team;
  state.stats.shots[pl.team] += 1;
  state.events.push({ type: 'shoot', team: pl.team, t: state.time });
  if (Math.abs(aimY - GOAL_Y) < GOAL.half + 20) {
    state.meter[pl.team] = Math.min(100, state.meter[pl.team] + TUNE.meterPerShotOnTarget);
  }
}
