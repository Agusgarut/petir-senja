// PETIR SENJA — main.js
// One job: wire everything together — the state machine, the frame loop,
// possession, goals, restarts, and the render order. All game rules live
// here; rendering and brains live in the other files.

import { W, H, PITCH, GOAL, GOAL_Y, TEAMS, TUNE, MATCH_REAL_SECONDS, DIFF } from './config.js';
import { makePlayers, resetPositions, movePlayer, applyFormation, applyFormationAndTeleport } from './players.js';
import { makeBall, resetBallKickoff, updateBall, checkOutOfPlay, kickBall } from './ball.js';
import { updateAI, nearestToBall, bestPassTarget, passTo, shootAtGoal } from './ai.js';
import { triggerSpecial, updateSpecial } from './special.js';
import { drawCinemaArt } from './cinemaArt.js';
import { loadArt } from './art.js';
import { loadFonts } from './fonts.js';
import { loadSprites } from './sprites.js';
import { drawMatchFrame } from './hud3.js';
import { makeCrowd, updateCrowd, crowdCheer, crowdGroan, crowdWave } from './crowd.js';
import { gameClock } from './hud.js';
import { drawTitleMenu, handleTitleClick } from './titleMenu.js';
import { drawTactics, handleTacticsClick } from './tactics.js';
import { drawFullTimeV5, matchRating, handleFullTimeClick } from './fulltime.js';
import { I18N, tr } from './i18n.js';
import { makeInput, moveVector, consumePress, clearPresses } from './input.js';
import { ensureAudio, sfxKick, sfxWhistle, sfxCheer, sfxSpecial } from './audio.js';
import { applyShotPreset, makeConfetti } from './shots.js';
import { initStage, drawStage3D, refreshBoardTexts } from './stage3d.js';

// Two stacked canvases: #game is the WebGL canvas for the 3D stadium,
// #hud sits on top of it (pointer-events none, so the mouse still reaches
// the game canvas) and carries the 2D HUD, manga panels, banners and
// confetti. The old 2D pitch/player/ball/crowd drawing is gone: the whole
// scene is rendered in 3D by stage3d.js.
const canvas = document.getElementById('game');
const overlay = document.getElementById('hud');
const ctx = overlay.getContext('2d');
// The 3D stage is built after the fonts load (see the boot chain at
// the bottom): its name chips and ad boards are painted with the
// vendored faces, and building it early would freeze Arial into them.

export function newState() {
  const players = makePlayers();
  const ball = makeBall();
  return {
    phase: 'title', // title | play | tactics | fulltime
    time: 0,
    clock: 0, // real seconds of play elapsed
    score: { home: 0, away: 0 },
    meter: { home: 0, away: 0 },
    players, ball,
    crowd: makeCrowd(),
    controlled: players.find((p) => p.team === 'home' && p.role === 'FW'),
    banner: null,
    special: null,
    specialFx: null,
    confetti: null,
    shake: 0,
    deadBall: false, // set while a goal / dead-ball reset is pending, so the
    // out-of-play check cannot fire again on the same ball; the
    // post-goal kickoff clears it (waiting out a tactics pause)
    blink: true,
    blinkT: 0,
    events: [],
    shotFrozen: false,
    camMode: 'close', // camera framing: 'close' live play, 'medium' cover,
    // 'wide' goal/fulltime — see stage3d.js
    // Title-menu picks, kept across restarts: mode 0 = LAGA CEPAT,
    // 1 = DERBY SENJA; diff 0 = MUDAH, 1 = NORMAL, 2 = LEGEND.
    menu: { mode: 0, diff: 1 },
    mode: 'cepat', // 'cepat' | 'derby'
    difficulty: 'normal', // 'mudah' | 'normal' | 'legend'
    formation: 0, // index into FORMATIONS
    mentality: 'seimbang', // 'bertahan' | 'seimbang' | 'menyerang'
    pressCount: 2, // away pressers, set from difficulty at kick-off
    rating: null, // S+ / A / B / C, set at full time
    stats: {
      shots: { home: 0, away: 0 },
      passes: { home: 0, away: 0 },
      tackles: { home: 0, away: 0 },
      saves: { home: 0, away: 0 },
      specials: { home: 0, away: 0 },
      possession: { home: 50, away: 50 },
      possTime: { home: 0, away: 0 },
    },
  };
}

let state = newState();
const input = makeInput(canvas);
let last = performance.now();

// Test / screenshot hooks. The game never reads these in normal play.
window.__game = {
  state: () => state,
  start: () => startMatch(),
  setClock: (s) => { state.clock = s; },
  press: (k) => input.pressed.add(k.toLowerCase()),
  lang: () => I18N.lang,
  setLang: (l) => { I18N.set(l); syncPageLang(); refreshBoardTexts(); },
  tr: (p) => tr(p),
};

// --- language ------------------------------------------------------------------

// One language at a time, everywhere: the toggle flips the strings
// table, and every frame draws from tr() fresh, so the whole screen
// re-words on the next frame. The only cached text is the 3D ad-board
// textures, repainted here, plus the page hint line under the canvas.
function syncPageLang() {
  const hint = document.querySelector('.hint');
  if (hint) hint.textContent = tr('page.hint');
  document.documentElement.lang = I18N.lang;
}

function toggleLang() {
  I18N.toggle();
  syncPageLang();
  refreshBoardTexts();
}

function startMatch() {
  // Title picks survive a restart: the player keeps their mode,
  // difficulty, formation and mentality from match to match.
  const keep = {
    menu: state.menu,
    formation: state.formation,
    mentality: state.mentality,
  };
  state = newState();
  state.menu = keep.menu;
  state.formation = keep.formation;
  state.mentality = keep.mentality;
  state.mode = state.menu.mode === 1 ? 'derby' : 'cepat';
  state.difficulty = ['mudah', 'normal', 'legend'][state.menu.diff];
  // The picks really change the match: formation re-anchors the home
  // team, difficulty sets the away team's speed and pressers (DERBY
  // SENJA adds one more presser on top).
  applyFormation(state.players, state.formation);
  const d = DIFF[state.difficulty];
  for (const pl of state.players) {
    pl.speedMul = pl.team === 'away' ? d.speed : 1;
  }
  state.pressCount = d.press + (state.mode === 'derby' ? 1 : 0);
  state.phase = 'play';
  resetBallKickoff(state.ball, 'home');
  sfxWhistle(false);
}

// Back to the title menu (ESC on the FULL TIME screen), keeping the
// player's picks so they can change mode or difficulty and kick off.
function toTitle() {
  const keep = {
    menu: state.menu,
    formation: state.formation,
    mentality: state.mentality,
  };
  state = newState();
  state.menu = keep.menu;
  state.formation = keep.formation;
  state.mentality = keep.mentality;
  state.phase = 'title';
}

function endMatch() {
  state.phase = 'fulltime';
  state.blink = true;
  sfxWhistle(true);
  const pt = state.stats.possTime;
  const tot = Math.max(1, pt.home + pt.away);
  state.stats.possession.home = Math.round((pt.home / tot) * 100);
  state.stats.possession.away = 100 - state.stats.possession.home;
  state.rating = matchRating(state);
}

function kickoffAfterGoal(scoringTeam) {
  resetPositions(state.players);
  resetBallKickoff(state.ball, scoringTeam === 'home' ? 'away' : 'home');
  state.controlled = state.players.find((p) => p.team === 'home' && p.role === 'FW');
  state.special = null;
  state.deadBall = false;
}

function doGoal(team) {
  state.deadBall = true;
  state.ball.vx = 0; state.ball.vy = 0; // the ball stays in the net
  state.ball.x = team === 'home' ? PITCH.x + PITCH.w - 6 : PITCH.x + 6;
  state.score[team] += 1;
  const scorer = team === 'home' ? 'ELANG SENJA' : 'BADAI BIRU';
  state.banner = {
    text: `GOOOL!  ${scorer}!`,
    sub: `${state.score.home} — ${state.score.away}   •   ${tr('banner.goalSubMin')} ${gameClock(state)}`,
    t: 2.4, color: team === 'home' ? '#E11D48' : '#2563EB',
  };
  state.confetti = makeConfetti();
  state.shake = 8;
  if (team === 'home') { crowdCheer(state.crowd, true); sfxCheer(); }
  else crowdGroan(state.crowd);
  state.events.push({ type: 'goal', team, t: state.time });
  // The timeout belongs to THIS state object: if the player restarts
  // before it fires, the new match must not be reset by the old goal.
  // And if the player is sitting in the tactics pause when the timer
  // fires, the kickoff waits instead of being skipped — a skipped
  // kickoff would leave deadBall true and the match stuck forever.
  const scoredState = state;
  const waitKickoff = () => {
    if (state !== scoredState) return;
    if (state.phase === 'play') { kickoffAfterGoal(team); return; }
    setTimeout(waitKickoff, 300);
  };
  setTimeout(waitKickoff, 2400);
}

function restartAfterDeadBall(kind) {
  state.deadBall = true;
  const { ball } = state;
  const labels = {
    throw: tr('banner.throwIn'), goalkick: tr('banner.goalKick'), corner: tr('banner.corner'),
  };
  state.banner = { text: labels[kind], sub: '', t: 1.1, color: '#0B1E3A' };
  resetPositions(state.players);
  // Place the ball: throw at the touchline, goal kick in the box, corner at the arc.
  if (kind === 'throw') {
    ball.x = Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.w - 40, ball.x));
    ball.y = ball.y < PITCH.y + PITCH.h / 2 ? PITCH.y + 30 : PITCH.y + PITCH.h - 30;
  } else if (kind === 'goalkick') {
    const outRight = ball.x > PITCH.x + PITCH.w / 2;
    // The goal kick is taken from the box at the end the ball went out.
    ball.x = outRight ? PITCH.x + PITCH.w - 120 : PITCH.x + 120;
    ball.y = GOAL_Y;
  } else {
    ball.x = ball.x > PITCH.x + PITCH.w / 2 ? PITCH.x + PITCH.w - 30 : PITCH.x + 30;
    ball.y = ball.y < GOAL_Y ? PITCH.y + 30 : PITCH.y + PITCH.h - 30;
  }
  ball.vx = 0; ball.vy = 0; ball.owner = null;
  state.controlled = state.players.find((p) => p.team === 'home' && p.role === 'FW');
  state.deadBall = false; // the ball is back inside the pitch
}

// --- controlled-player actions ------------------------------------------------

function controlledActs(dt) {
  const pl = state.controlled;
  const { ball } = state;
  if (!pl || state.phase !== 'play') return;
  const mv = moveVector(input);
  const sprint = input.keys.has('shift');
  if (mv.active) {
    const sp = sprint && pl.stamina > 1 ? TUNE.sprintSpeed : TUNE.playerSpeed;
    const tx = pl.x + mv.x * 60, ty = pl.y + mv.y * 60;
    movePlayer(pl, tx, ty, dt, sprint);
    if (ball.owner === pl) {
      ball.x = pl.x + pl.face * 20;
      ball.y = pl.y + 8;
      ball.vx = pl.vx; ball.vy = pl.vy;
    }
  } else {
    pl.stamina = Math.min(100, pl.stamina + TUNE.staminaRegen * dt);
    pl.vx = 0; pl.vy = 0;
  }

  // Pick up a loose ball.
  if (!ball.owner && Math.hypot(ball.x - pl.x, ball.y - pl.y) < 26) {
    ball.owner = pl;
    ball.lastTouch = pl.team;
    ball.specialShot = false;
  }

  if (ball.owner === pl) {
    if (consumePress(input, ' ') || consumePress(input, 'spacebar')) {
      const mate = bestPassTarget(state, pl);
      if (mate) { passTo(state, pl, mate); sfxKick(0.4); }
    }
    if (consumePress(input, 'x') || input.mouse.clicked) {
      const gx = PITCH.x + PITCH.w;
      const aimY = input.mouse.clicked
        ? Math.max(GOAL_Y - 70, Math.min(GOAL_Y + 70, input.mouse.cy))
        : GOAL_Y + (Math.random() - 0.5) * 90;
      pl.kickCd = 0.9;
      kickBall(ball, pl.x, pl.y, gx, aimY, TUNE.shootSpeed, 110);
      ball.lastTouch = pl.team;
      state.stats.shots.home += 1;
      sfxKick(1);
    }
    if (consumePress(input, 'e') || consumePress(input, 'c')) {
      if (triggerSpecial(state, pl)) { sfxSpecial(); crowdWave(state.crowd); }
    }
  }
}

// --- frame loop ----------------------------------------------------------------

function update(dt) {
  state.time += dt;
  state.blinkT += dt;
  if (state.blinkT > 0.55) { state.blink = !state.blink; state.blinkT = 0; }
  updateCrowd(state.crowd, dt, state.time);

  // L switches language anywhere — title, match, tactics, full time,
  // even a frozen preset frame. It runs before the phase branches and
  // before the frozen-frame early return, so it works on every screen.
  if (consumePress(input, 'l')) toggleLang();

  // Frozen preset frames (screenshots) never advance banners, clock or play.
  if (state.shotFrozen) { clearPresses(input); return; }

  if (state.banner) state.banner.t -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
  if (state.specialFx) {
    state.specialFx.t += dt;
    if (state.specialFx.t > state.specialFx.dur) state.specialFx = null;
  }
  if (state.confetti) {
    for (const c of state.confetti) {
      c.x += c.vx * dt; c.y += c.vy * dt; c.r += dt * 4;
    }
    state.confetti = state.confetti.filter((c) => c.y < H + 20);
    if (!state.confetti.length) state.confetti = null;
  }

  if (state.phase === 'title') {
    // Arrow keys cycle the picks; ENTER or the KICK OFF button starts.
    if (consumePress(input, 'arrowleft') || consumePress(input, 'arrowright')) {
      state.menu.mode = 1 - state.menu.mode;
    }
    if (consumePress(input, 'arrowup')) state.menu.diff = Math.max(0, state.menu.diff - 1);
    if (consumePress(input, 'arrowdown')) state.menu.diff = Math.min(2, state.menu.diff + 1);
    let clicked = null;
    if (input.mouse.clicked) clicked = handleTitleClick(state, input.mouse.cx, input.mouse.cy);
    if (clicked === 'lang-id' || clicked === 'lang-en') {
      I18N.set(clicked === 'lang-id' ? 'id' : 'en');
      syncPageLang();
      refreshBoardTexts();
    } else if (consumePress(input, 'enter') || clicked === 'start') {
      ensureAudio();
      startMatch();
    }
    clearPresses(input);
    return;
  }

  if (state.phase === 'tactics') {
    // Frozen: no clock, no AI while the tactics screen is open.
    if (consumePress(input, '1')) { state.formation = 0; applyFormationAndTeleport(state.players, 0, state.controlled); }
    if (consumePress(input, '2')) { state.formation = 1; applyFormationAndTeleport(state.players, 1, state.controlled); }
    if (consumePress(input, '3')) { state.formation = 2; applyFormationAndTeleport(state.players, 2, state.controlled); }
    const mLeft = consumePress(input, 'arrowleft');
    const mRight = consumePress(input, 'arrowright');
    if (mLeft || mRight) {
      const keys = ['bertahan', 'seimbang', 'menyerang'];
      let i = (keys.indexOf(state.mentality) + (mRight ? 1 : -1) + 3) % 3;
      state.mentality = keys[i];
    }
    let tClicked = null;
    if (input.mouse.clicked) tClicked = handleTacticsClick(state, input.mouse.cx, input.mouse.cy);
    if (consumePress(input, 'tab') || consumePress(input, 'enter') || tClicked === 'resume') {
      state.phase = 'play';
    }
    clearPresses(input);
    return;
  }

  if (state.phase === 'fulltime') {
    let fClicked = null;
    if (input.mouse.clicked) fClicked = handleFullTimeClick(state, input.mouse.cx, input.mouse.cy);
    if (consumePress(input, 'r') || consumePress(input, 'enter') || fClicked === 'again') startMatch();
    else if (consumePress(input, 'escape') || fClicked === 'title') toTitle();
    clearPresses(input);
    return;
  }

  // TAB opens the tactics pause (not during a special freeze).
  if (!state.special && consumePress(input, 'tab')) {
    state.phase = 'tactics';
    clearPresses(input);
    return;
  }

  // Special freeze: the match waits while the manga beat plays.
  updateSpecial(state, dt);
  const frozen = !!state.special && !state.special.done;

  if (!frozen) {
    state.clock += dt;
    // Possession clock.
    if (state.ball.owner) state.stats.possTime[state.ball.owner.team] += dt;

    // Auto-switch control to the home player nearest the ball.
    if (!state.ball.owner || state.ball.owner.team !== 'home') {
      const near = nearestToBall(state.players, 'home', state.ball);
      if (near) state.controlled = near;
    } else if (state.ball.owner.team === 'home') {
      state.controlled = state.ball.owner;
    }

    controlledActs(dt);
    updateAI(state, dt);

    // Ball physics + loose-ball pickup by anyone.
    const speed = updateBall(state.ball, dt);
    if (!state.ball.owner) {
      for (const pl of state.players) {
        if (Math.hypot(state.ball.x - pl.x, state.ball.y - pl.y) < 24 && speed < 420) {
          state.ball.owner = pl;
          state.ball.lastTouch = pl.team;
          state.ball.specialShot = false;
          state.ball.vx = 0; state.ball.vy = 0;
          break;
        }
      }
    }

    const out = state.deadBall ? null : checkOutOfPlay(state.ball);
    if (out === 'goal-home') doGoal('home');
    else if (out === 'goal-away') doGoal('away');
    else if (out) restartAfterDeadBall(out);

    if (state.clock >= MATCH_REAL_SECONDS) endMatch();
  }

  if (consumePress(input, 'p')) { /* pause is a no-op in v1: kept for the hint line */ }
  clearPresses(input);
}

function render() {
  // The 3D stadium first (shake now moves the camera, inside stage3d),
  // then the 2D overlay: confetti, the cinematic special, the HUD. The
  // overlay canvas is cleared every frame so the 3D scene shows through.
  // Live match frames use the new reference-layout HUD (hud3.js); the
  // title menu, tactics pause and FULL TIME screens draw their own
  // screens (titleMenu.js, tactics.js, fulltime.js).
  drawStage3D(state);
  ctx.clearRect(0, 0, W, H);
  if (state.confetti) {
    for (const c of state.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.r);
      ctx.fillStyle = c.c;
      ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2);
      ctx.restore();
    }
  }
  drawCinemaArt(ctx, state);
  if (state.phase === 'play') drawMatchFrame(ctx, state);
  else if (state.phase === 'title') drawTitleMenu(ctx, state);
  else if (state.phase === 'tactics') {
    // The frozen match frame stays behind the tactics panel.
    drawMatchFrame(ctx, state);
    drawTactics(ctx, state);
  }
  else if (state.phase === 'fulltime') drawFullTimeV5(ctx, state);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// Screenshot presets (?shot=...) run before the first frame.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  applyShotPreset(state, shot);
  state.shotFrozen = true;
  if (shot === 'cover') state.phase = 'play';
}
// Art, fonts and the sprite figures load first so screenshots never
// catch a half-drawn frame or a fallback font; all three loaders time
// out on their own, so a missing file can never hang the game. When
// the sprites fail, the stage falls back to the toon players.
Promise.all([loadArt(), loadFonts(), loadSprites()]).then(() => {
  initStage(canvas);
  window.__ready = true;
  requestAnimationFrame(frame);
});
