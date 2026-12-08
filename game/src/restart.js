// PETIR SENJA — restart.js
// One job: the dead-ball ceremonies. A goal is not a teleport back
// into live play: the GOOOL banner plays while everyone stands still
// and the ball rests in the net, then both teams are set in their own
// halves with the ball on the center spot and the conceding team at
// it, a KICK OFF beat plays, the whistle blows, and only then is the
// match live again. Half time runs the same machinery: banner, the
// teams swap ends, kickoff set, whistle. This file also owns the
// denied-special feedback timer (the gauge flash + BELUM SIAP pill
// that hud3.js draws), so pressing PETIR too early is never silent.

import { PITCH, GOAL_Y, TEAMS, MATCH_REAL_SECONDS, attackDirFor } from './config.js';
import { claimBall, releaseBall } from './dribble.js';
import { tr } from './i18n.js';
import { sfxWhistle, sfxHalfWhistle, sfxDenied } from './audio.js';

export const CENTER_X = PITCH.x + PITCH.w / 2;
const HALF_AT = MATCH_REAL_SECONDS / 2; // 45:00 on the match clock

// Ceremony beats run on wall-clock seconds (the frame loop passes an
// uncapped dt), so the banner always gets its moment even when the
// renderer is slow — the match clock itself stays frozen throughout.
const GOAL_BEAT = 2.6; // low goal camera + scorer celebration, then kickoff
const HALF_BEAT = 2.0;
const SET_BEAT = 1.4; // teams set, SIAP banner: long enough to read
const GO_BEAT = 0.85; // MULAI! flash while the whistle sounds

function standStill(state) {
  for (const pl of state.players) { pl.vx = 0; pl.vy = 0; }
}

// A goal just went in. Freeze the scene under the banner; the kickoff
// belongs to the team that conceded.
export function beginGoalCeremony(state, scoringTeam) {
  state.ceremony = {
    stage: 'goal', t: 0, dur: GOAL_BEAT,
    kickTeam: scoringTeam === 'home' ? 'away' : 'home',
  };
  state.deadBall = true;
  standStill(state);
}

// 45:00. Banner with the score, then the swap. The second-half
// kickoff goes to the team that did not kick off the first half —
// home always starts the match, so away restarts after the break.
export function beginHalfTime(state) {
  state.ceremony = { stage: 'halftime', t: 0, dur: HALF_BEAT, kickTeam: 'away' };
  state.deadBall = true;
  state.banner = {
    text: tr('banner.halfTime'),
    sub: `${TEAMS.home.short} ${state.score.home} — ${state.score.away} ${TEAMS.away.short}`,
    t: HALF_BEAT, color: '#0B1E3A',
  };
  standStill(state);
  sfxHalfWhistle();
}

// Teams set for a kickoff: everyone in their own half at their
// formation anchor, the ball exactly on the center spot, the
// conceding team's striker just behind it in his own half. The
// ready banner says wait for the whistle; nobody moves, and the
// match clock does not run, until the whistle and the MULAI flash.
export function beginKickoffSet(state, kickTeam) {
  setKickoffFormation(state, kickTeam);
  state.ceremony = { stage: 'set', t: 0, dur: SET_BEAT, kickTeam };
  state.deadBall = true;
  state.banner = {
    text: tr('banner.kickoff'), sub: tr('banner.readySub'),
    t: SET_BEAT, color: '#0B1E3A',
  };
}

export function setKickoffFormation(state, kickTeam) {
  const { ball } = state;
  ball.x = CENTER_X;
  ball.y = GOAL_Y;
  ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  releaseBall(ball);
  ball.specialShot = false;
  ball.trail = [];
  let kicker = null;
  for (const pl of state.players) {
    const dir = attackDirFor(state.half, pl.team);
    // Own half is the side opposite the attacking direction. Anchors
    // past halfway (the MF at 0.52) step well back behind the line:
    // a kickoff set is not a wall of opponents breathing on the
    // kicker — the team taking kickoff gets the same breathing room
    // a console football game gives at the center spot.
    let x = pl.hx;
    if (dir > 0) x = Math.min(x, CENTER_X - 95);
    else x = Math.max(x, CENTER_X + 95);
    pl.x = x;
    pl.y = pl.hy;
    pl.vx = 0; pl.vy = 0;
    pl.dive = 0;
    pl.celebrate = 0;
    pl.face = dir;
    pl.stamina = Math.min(100, pl.stamina + 25);
    if (pl.team === kickTeam && pl.role === 'FW') kicker = pl;
  }
  if (kicker) {
    // Just inside his own half, ball on the spot in front of him:
    // every player is strictly on his own side at the whistle.
    const kdir = attackDirFor(state.half, kickTeam);
    kicker.x = CENTER_X - kdir * 20;
    kicker.y = GOAL_Y;
    kicker.face = kdir;
    claimBall(ball, kicker, 0);
    ball.lastTouch = kickTeam;
  }
  state.controlled = state.players.find((p) => p.team === 'home' && p.role === 'FW');
  state.special = null;
}

// The half-time swap: flip the half and mirror every formation
// anchor to the other end. Positions themselves are reset by the
// kickoff set that follows, and every direction question in the game
// is answered from state.half, so nothing keeps attacking the old
// goal once this runs.
function swapSides(state) {
  state.half = 2;
  const mirrorX = (x) => PITCH.x * 2 + PITCH.w - x;
  for (const pl of state.players) {
    pl.hx = mirrorX(pl.hx);
    pl.face = -pl.face;
  }
}

// Advance the ceremony. Returns nothing; the frame loop skips live
// play while state.ceremony is set, so players, ball and clock all
// hold still until the whistle at the end of the set beat.
export function updateCeremony(state, dt) {
  const c = state.ceremony;
  if (!c) return;
  c.t += dt;
  if (c.t < c.dur) return;
  if (c.stage === 'goal') {
    // A goal right on half time goes straight to the break instead
    // of a kickoff the referee would whistle dead a frame later.
    if (state.half === 1 && state.clock >= HALF_AT) {
      beginHalfTime(state);
      return;
    }
    beginKickoffSet(state, c.kickTeam);
  } else if (c.stage === 'halftime') {
    swapSides(state);
    beginKickoffSet(state, c.kickTeam);
  } else {
    // The whistle moment, recorded before anyone moves: ball on the
    // center spot, every player in his own half, conceding team at
    // the ball, clock still frozen. Then the blast + MULAI flash,
    // and only now does play (and the clock) go live.
    state.lastKickoff = {
      kickTeam: c.kickTeam,
      ballX: state.ball.x,
      ballY: state.ball.y,
      owner: state.ball.owner ? state.ball.owner.name : null,
      ownerTeam: state.ball.owner ? state.ball.owner.team : null,
      halvesOk: state.players.every((pl) => (
        attackDirFor(state.half, pl.team) > 0
          ? pl.x < CENTER_X : pl.x > CENTER_X
      )),
      clock: state.clock,
    };
    state.ceremony = null;
    state.deadBall = false;
    // The press waits a beat after the whistle (ai.js counts it down):
    // kickoff is a chance to build, not an instant ambush.
    state.pressReact = 0.85;
    state.banner = {
      text: tr('banner.go'), sub: '', t: GO_BEAT, color: '#15803D',
    };
    sfxWhistle(false);
  }
}

// --- denied-special feedback -------------------------------------------------
// Pressing PETIR without a full meter (or without the ball) used to do
// nothing at all, which read as a broken jurus. Now it flashes the
// gauge, shows BELUM SIAP, and buzzes — the trigger conditions
// themselves are unchanged.

export function denySpecial(state) {
  state.denied = { t: 0.9 };
  sfxDenied();
}

export function updateDenied(state, dt) {
  if (!state.denied) return;
  state.denied.t -= dt;
  if (state.denied.t <= 0) state.denied = null;
}
