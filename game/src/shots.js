// PETIR SENJA — shots.js
// One job: deterministic scene presets for the 4 screenshots, driven by
// ?shot=cover|special|menu|fulltime. The game itself is untouched; presets
// only place players, the ball, the clock and the effects, then freeze the
// frame so a screenshot is a real render of the game's own code.

import { PITCH, GOAL_Y, TEAMS } from './config.js';
import { claimBall, releaseBall } from './dribble.js';
import { noteBallFlight, noteGoalPresentation } from './matchFx.js';
import { tr } from './i18n.js';
import { matchRating } from './fulltime.js';
import {
  newSeason, completeLeagueMatchday, nextLeagueFixture, clubById,
} from './league.js';

export function applyShotPreset(state, name) {
  const { players, ball } = state;
  const home = players.filter((p) => p.team === 'home');
  const away = players.filter((p) => p.team === 'away');
  const fw = home.find((p) => p.role === 'FW');
  const mf = home.find((p) => p.role === 'MF');
  const gkAway = away.find((p) => p.role === 'GK');
  const fwAway = away.find((p) => p.role === 'FW');

  if (name === 'cover') {
    // v10: the cover is a shot moment with a story every player tells.
    // v11: the ball flies into the top corner UNDER the taller bar
    // (crossbar 7.0 now, ball at 5.8), and it is small again — a real
    // soccer ball, not a moon. FAJAR has just struck from the edge of
    // the box: the ball is in flight toward the away goal, rising,
    // with a seeded trail behind it so the comet trail shows in the
    // frozen frame. The whole frame runs TOWARD the ball or the goal
    // — nobody runs away from it. Home surge right (FAJAR
    // follow-through, ARGA far-post run, both full-backs pushing up);
    // away scramble right too (DIKA closing the shooter a step too
    // late, SENA dropping to the line, YOGA and TAMA tracking back).
    // Every outfield face and lean is set explicitly: the frozen
    // preset never runs physics, so vx is 0 and the flip would
    // otherwise fall back to each team's idle facing — which sent the
    // whole away team running left, away from the ball at their end.
    // Keepers face the ball (RAKA right, RENO left). The camera
    // (medium) still keeps both goals in frame.
    state.phase = 'play';
    state.camMode = 'medium'; // both goals in frame, players ~80px tall
    state.clock = 31; // ~23'
    state.score = { home: 0, away: 0 };
    ball.x = PITCH.x + PITCH.w * 0.84; ball.y = GOAL_Y - 40;
    ball.z = 58; // rising into the top corner, just under the bar
    // (v11 crossbar is 7.0 world units = 70 in 2D units; v10's 40
    // sat just above the old 3.6 bar, which would now sail over it)
    ball.vx = 520; ball.vy = -40;
    releaseBall(ball);
    // Trail history for the frozen frame: seven points arcing back
    // toward midfield, newest last, so the comet trail reads. v11
    // seeds them closer together (22px, was 38) so the smaller ball
    // keeps a continuous streak instead of spaced-out puffs.
    ball.trail = [];
    for (let i = 7; i >= 1; i--) {
      ball.trail.push({ x: ball.x - i * 22, y: ball.y + i * 4, s: 520 });
    }
    // stage: place a player, face him at the play, lean him into the
    // run, and choose his generated stride frame. The cover uses all
    // six phases across the outfield so nobody is an identical frozen
    // copy. lean -0.12 tilts right, +0.12 tilts left; keepers stay 0.
    const stage = (pl, x, y, face, lean, runFrame) => {
      pl.x = x; pl.y = y; pl.face = face; pl.lean = lean || 0;
      pl.runFrame = runFrame;
      pl.vx = 0; pl.vy = 0;
    };
    const bimo = home.find((p) => p.name === 'BIMO');
    const dimas = home.find((p) => p.name === 'DIMAS');
    const gkHome = home.find((p) => p.role === 'GK');
    const sena = away.find((p) => p.name === 'SENA');
    const yoga = away.find((p) => p.role === 'MF');
    stage(fw, ball.x - 55, ball.y + 20, 1, -0.12, 2); // follow-through, behind the shot
    stage(mf, ball.x - 200, GOAL_Y + 120, 1, -0.12, 3); // far-post run
    stage(bimo, 520, GOAL_Y - 110, 1, -0.12, 1); // full-back pushing up
    stage(dimas, 520, GOAL_Y + 110, 1, -0.12, 4); // full-back pushing up
    stage(gkHome, PITCH.x + 45, GOAL_Y, 1, 0); // set, watching the ball
    const df = away.find((p) => p.role === 'DF');
    stage(df, ball.x - 85, ball.y - 70, 1, -0.12, 0); // closing, a step too late
    stage(sena, ball.x + 52, GOAL_Y + 80, 1, -0.12, 5); // dropping to the line
    stage(yoga, ball.x - 268, GOAL_Y + 40, 1, -0.12, 1); // tracking back
    stage(fwAway, ball.x - 248, GOAL_Y + 150, 1, -0.12, 4); // tracking back
    stage(gkAway, PITCH.x + PITCH.w - 28, GOAL_Y + 12, -1, 0); // set on the line
    gkAway.dive = 0;
    state.meter.home = 88; state.meter.away = 41;
    state.stats.possession = { home: 54, away: 46 };
    state.stats.passes = { home: 14, away: 11 };
    state.stats.shots = { home: 4, away: 3 };
    state.stats.tackles = { home: 3, away: 4 };
    fw.stamina = 82;
    // Support runners carry real velocity in the frozen frame so the
    // yellow off-ball arrows show; their stride frames stay staged.
    mf.vx = 142; mf.vy = -18;
    bimo.vx = 128; bimo.vy = 12;
    // The shot arc the live game draws for a beat after a strike.
    ball.x = fw.x + 18; ball.y = fw.y - 6;
    noteBallFlight(
      state, 'shot', fw,
      PITCH.x + PITCH.w, GOAL_Y - 42, 760,
    );
    state.flightFx.t = 0.34;
    ball.x = PITCH.x + PITCH.w * 0.84; ball.y = GOAL_Y - 40;
    state.controlled = fw;
    state.events.push({ type: 'note', team: 'home', t: 0 });
  } else if (name === 'special') {
    state.phase = 'play';
    state.camMode = 'close'; // the cinematic frame covers the screen
    state.clock = 72; // ~54'
    state.score = { home: 1, away: 0 };
    fw.x = PITCH.x + PITCH.w * 0.62; fw.y = GOAL_Y - 30;
    ball.x = fw.x + 20; ball.y = fw.y + 8;
    claimBall(ball, fw, 0);
    gkAway.x = PITCH.x + PITCH.w - 40; gkAway.y = GOAL_Y + 20;
    gkAway.dive = 0.4; gkAway.diveX = -120; gkAway.diveY = 40;
    state.meter.home = 100; state.meter.away = 55;
    state.stats.possession = { home: 57, away: 43 };
    state.stats.passes = { home: 24, away: 18 };
    state.stats.shots = { home: 6, away: 4 };
    state.stats.tackles = { home: 5, away: 6 };
    state.scorers = [{ team: 'home', name: 'FAJAR', num: 9, minute: 31 }];
    state.controlled = fw;
    state.special = { t: 0.55, dur: 1.25, shooter: fw, done: false };
    state.crowd.wave = 1;
  } else if (name === 'goal') {
    state.phase = 'play';
    state.camMode = 'wide'; // celebration across the full pitch
    state.clock = 88; // ~66'
    state.score = { home: 1, away: 0 };
    ball.x = PITCH.x + PITCH.w - 14; ball.y = GOAL_Y + 6;
    ball.vx = 60; ball.vy = 0;
    fw.x = PITCH.x + PITCH.w - 120; fw.y = GOAL_Y - 60;
    mf.x = PITCH.x + PITCH.w - 200; mf.y = GOAL_Y + 80;
    // Keeper pulled in from the goal line so his name chip stays in frame.
    gkAway.x = PITCH.x + PITCH.w - 50; gkAway.y = GOAL_Y + 70;
    gkAway.dive = 0.5; gkAway.diveX = -80; gkAway.diveY = 120;
    state.scorers = [{ team: 'home', name: fw.name, num: fw.num, minute: 66 }];
    noteGoalPresentation(state, 'home', fw, PITCH.x + PITCH.w, 66);
    state.ceremony = { stage: 'goal', t: 1.15, dur: 2.6, kickTeam: 'away' };
    state.banner = {
      text: `GOOOL!  ${fw.name} #${fw.num}  66'`,
      sub: `ELANG SENJA   •   1 — 0   •   ${tr('banner.goalSub')}`,
      t: 2.6, color: '#E11D48',
    };
    state.crowd.energy = 1; state.crowd.mood = 1;
    state.confetti = makeConfetti();
    state.meter.home = 22; state.meter.away = 70;
    state.controlled = fw;
  } else if (name === 'menu') {
    // Title menu with LIGA SENJA + LEGEND picked, so the menu shows the
    // season mode, next opponent and selected states.
    state.phase = 'title';
    state.menu = { mode: 2, diff: 2 };
    state.league = newSeason();
    state.leagueNext = nextLeagueFixture(state.league);
    state.blink = true;
  } else if (name === 'fulltime') {
    state.phase = 'fulltime';
    state.camMode = 'wide';
    state.clock = 120;
    state.score = { home: 2, away: 1 };
    state.stats.shots = { home: 9, away: 7 };
    state.stats.passes = { home: 31, away: 24 };
    state.stats.tackles = { home: 6, away: 5 };
    state.stats.saves = { home: 3, away: 4 };
    state.stats.specials = { home: 2, away: 1 };
    state.stats.possession = { home: 54, away: 46 };
    state.scorers = [
      { team: 'home', name: 'FAJAR', num: 9, minute: 23 },
      { team: 'away', name: 'TAMA', num: 11, minute: 57 },
      { team: 'home', name: 'ARGA', num: 8, minute: 81 },
    ];
    state.mode = 'liga';
    state.menu = { mode: 2, diff: 1 };
    state.opponent = clubById('PKB');
    state.league = completeLeagueMatchday(newSeason(), 2, 1, false);
    state.leagueNext = nextLeagueFixture(state.league);
    state.leagueApplied = true;
    state.rating = matchRating(state);
    state.blink = true;
  }
  state.shotFrozen = true; // every preset frame is frozen: the game renders
  // live, but the clock and the players hold still for a clean still
}

export function makeConfetti() {
  const parts = [];
  const colors = ['#FFD23F', '#E11D48', '#38BDF8', '#4ADE80', '#F8FAFC'];
  for (let i = 0; i < 130; i++) {
    parts.push({
      x: 200 + Math.random() * 880,
      y: -20 - Math.random() * 260,
      vx: (Math.random() - 0.5) * 60,
      vy: 90 + Math.random() * 130,
      c: colors[i % colors.length],
      s: 4 + Math.random() * 5,
      r: Math.random() * Math.PI,
    });
  }
  return parts;
}
