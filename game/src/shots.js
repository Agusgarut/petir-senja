// PETIR SENJA — shots.js
// One job: deterministic scene presets for the 4 screenshots, driven by
// ?shot=cover|special|menu|fulltime. The game itself is untouched; presets
// only place players, the ball, the clock and the effects, then freeze the
// frame so a screenshot is a real render of the game's own code.

import { PITCH, GOAL_Y, TEAMS } from './config.js';
import { tr } from './i18n.js';
import { matchRating } from './fulltime.js';

export function applyShotPreset(state, name) {
  const { players, ball } = state;
  const home = players.filter((p) => p.team === 'home');
  const away = players.filter((p) => p.team === 'away');
  const fw = home.find((p) => p.role === 'FW');
  const mf = home.find((p) => p.role === 'MF');
  const gkAway = away.find((p) => p.role === 'GK');
  const fwAway = away.find((p) => p.role === 'FW');

  if (name === 'cover') {
    // v8: the cover is a shot moment, not a midfield kickoff. FAJAR has
    // just struck from the edge of the box: the ball is in flight toward
    // the away goal, rising, with a seeded trail behind it so the ghost
    // trail shows in the frozen frame. A defender closes, the keeper is
    // set on his line, a teammate makes the far-post run. The camera
    // (medium) still keeps both goals in frame.
    state.phase = 'play';
    state.camMode = 'medium'; // both goals in frame, players ~80px tall
    state.clock = 31; // ~23'
    state.score = { home: 0, away: 0 };
    ball.x = PITCH.x + PITCH.w * 0.84; ball.y = GOAL_Y - 40;
    ball.z = 40; // rising, just above the crossbar's height
    ball.vx = 520; ball.vy = -40;
    ball.owner = null;
    // Trail history for the frozen frame: seven points arcing back
    // toward midfield, newest last, so the ghost trail reads.
    ball.trail = [];
    for (let i = 7; i >= 1; i--) {
      ball.trail.push({ x: ball.x - i * 38, y: ball.y + i * 7, s: 520 });
    }
    fw.x = ball.x - 55; fw.y = ball.y + 20; // follow-through, behind the shot
    mf.x = ball.x - 200; mf.y = GOAL_Y + 120; // far-post run
    const df = away.find((p) => p.role === 'DF');
    df.x = ball.x - 85; df.y = ball.y - 70; // closing, a step too late
    fwAway.x = PITCH.x + PITCH.w * 0.55; fwAway.y = GOAL_Y + 150;
    gkAway.x = PITCH.x + PITCH.w - 28; gkAway.y = GOAL_Y + 12; // set on the line
    gkAway.dive = 0;
    state.meter.home = 88; state.meter.away = 41;
    state.controlled = fw;
    state.events.push({ type: 'note', team: 'home', t: 0 });
  } else if (name === 'special') {
    state.phase = 'play';
    state.camMode = 'close'; // the cinematic frame covers the screen
    state.clock = 72; // ~54'
    state.score = { home: 1, away: 0 };
    fw.x = PITCH.x + PITCH.w * 0.62; fw.y = GOAL_Y - 30;
    ball.x = fw.x + 20; ball.y = fw.y + 8;
    ball.owner = fw;
    gkAway.x = PITCH.x + PITCH.w - 40; gkAway.y = GOAL_Y + 20;
    gkAway.dive = 0.4; gkAway.diveX = -120; gkAway.diveY = 40;
    state.meter.home = 100; state.meter.away = 55;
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
    state.banner = { text: 'GOOOL!  ELANG SENJA!', sub: tr('banner.goalSub'), t: 2.2, color: '#E11D48' };
    state.crowd.energy = 1; state.crowd.mood = 1;
    state.confetti = makeConfetti();
    state.meter.home = 22; state.meter.away = 70;
    state.controlled = fw;
  } else if (name === 'menu') {
    // The v5 title menu: DERBY SENJA + LEGEND picked, so the menu shows
    // its selected states, with the kicker art and feature cards.
    state.phase = 'title';
    state.menu = { mode: 1, diff: 2 };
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
