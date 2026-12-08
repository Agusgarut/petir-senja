// PETIR SENJA — matchFx.js
// One job: short-lived presentation facts for a struck ball. Rules code
// records where a pass, shot or PETIR rocket was aimed; stage3d.js turns
// that record into a readable arc and target ring for a beat, then it
// fades. This file never moves the ball or decides an outcome.

export function noteBallFlight(state, kind, player, targetX, targetY, speed) {
  if (!state || !state.ball) return null;
  const flight = {
    kind,
    team: player ? player.team : state.ball.lastTouch,
    playerName: player ? player.name : '',
    fromX: state.ball.x,
    fromY: state.ball.y,
    targetX,
    targetY,
    speed: Math.round(speed || Math.hypot(state.ball.vx, state.ball.vy)),
    t: 0,
    dur: kind === 'pass' ? 0.85 : 1.15,
  };
  state.flightFx = flight;
  if (player) state.ball.lastPlayer = player;
  return flight;
}

export function updateBallFlight(state, dt) {
  const flight = state ? state.flightFx : null;
  if (!flight) return;
  flight.t += Math.max(0, dt || 0);
  if (flight.t >= flight.dur) state.flightFx = null;
}

// The goal beat is presentation state, not a second ceremony: restart.js
// still owns timing and the kickoff, while stage3d.js reads this record to
// cut toward the net and lift the scorer into a celebration pose.
export function noteGoalPresentation(state, team, scorer, goalX, minute) {
  const beat = {
    team,
    scorer,
    scorerName: scorer ? scorer.name : '',
    scorerNum: scorer ? scorer.num : '',
    goalX,
    minute,
    t: 0,
  };
  state.goalCam = beat;
  if (scorer) scorer.celebrate = 1;
  return beat;
}

export function clearGoalPresentation(state) {
  if (!state) return;
  if (state.goalCam && state.goalCam.scorer) {
    state.goalCam.scorer.celebrate = 0;
  }
  state.goalCam = null;
}

export function flightOpacity(flight) {
  if (!flight) return 0;
  const p = Math.max(0, Math.min(1, flight.t / flight.dur));
  // Arrive quickly, hold long enough to read, then leave cleanly.
  if (p < 0.16) return p / 0.16;
  if (p > 0.72) return Math.max(0, (1 - p) / 0.28);
  return 1;
}
