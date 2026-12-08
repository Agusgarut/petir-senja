// PETIR SENJA — main.js
// One job: wire everything together — the state machine, the frame loop,
// possession, goals, restarts, and the render order. All game rules live
// here; rendering and brains live in the other files.

import { W, H, PITCH, GOAL_Y, TUNE, MATCH_REAL_SECONDS, DIFF, attackingGoalX } from './config.js';
import { makePlayers, resetPositions, movePlayer, coastPlayer, applyFormation, applyFormationAndTeleport } from './players.js';
import { makeBall, updateBall, checkOutOfPlay, kickBall } from './ball.js';
import { claimBall, releaseBall, updateTouchDribble } from './dribble.js';
import {
  noteBallFlight, updateBallFlight,
  noteGoalPresentation, clearGoalPresentation,
} from './matchFx.js';
import { updateAI, nearestToBall, bestPassTarget, passTo } from './ai.js';
import { triggerSpecial, updateSpecial } from './special.js';
import {
  beginGoalCeremony, beginHalfTime, beginKickoffSet,
  updateCeremony, denySpecial, updateDenied,
} from './restart.js';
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
import {
  loadSeason, resetSeason, nextLeagueFixture,
  completeLeagueMatchday, clubById, leagueDebug,
} from './league.js';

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
  const league = loadSeason();
  return {
    phase: 'title', // title | play | tactics | fulltime
    half: 1, // 1 | 2 — home attacks right, then left after the swap
    ceremony: null, // dead-ball beat: goal | halftime | set (restart.js)
    denied: null, // denied-special feedback timer { t } (restart.js)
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
    flightFx: null, // pass/shot arc shown briefly by stage3d.js
    goalCam: null, // low goal-camera beat during the goal ceremony
    scorers: [], // { team, name, num, minute } for banner + full time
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
    league,
    leagueNext: nextLeagueFixture(league),
    leagueApplied: false,
    opponent: clubById('BDB'),
    mode: 'cepat', // 'cepat' | 'derby' | 'liga'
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

// Unlock audio on the very first tap, touch or key, so the kickoff
// whistle is actually audible on a phone instead of being swallowed
// by the browser's autoplay policy.
for (const ev of ['pointerdown', 'touchstart', 'keydown']) {
  window.addEventListener(ev, () => ensureAudio(), { passive: true });
}

// Test / screenshot hooks. The game never reads these in normal play.
window.__game = {
  state: () => state,
  start: () => startMatch(),
  setClock: (s) => { state.clock = s; },
  press: (k) => input.pressed.add(k.toLowerCase()),
  league: () => leagueDebug(state.league),
  resetLeague: () => {
    state.league = resetSeason();
    state.leagueNext = nextLeagueFixture(state.league);
    return leagueDebug(state.league);
  },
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
  ensureAudio();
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
  state.mode = state.menu.mode === 2 ? 'liga'
    : state.menu.mode === 1 ? 'derby' : 'cepat';
  state.difficulty = ['mudah', 'normal', 'legend'][state.menu.diff];
  if (state.mode === 'liga') {
    state.league = loadSeason();
    if (state.league.completed) state.league = resetSeason();
    state.leagueNext = nextLeagueFixture(state.league);
    state.opponent = state.leagueNext
      ? state.leagueNext.opponent : clubById('BDB');
  } else {
    state.opponent = clubById('BDB');
  }
  // The picks really change the match: formation re-anchors the home
  // team, difficulty sets the away team's speed and pressers (DERBY
  // SENJA adds one more presser on top).
  applyFormation(state.players, state.formation, state.half);
  const d = DIFF[state.difficulty];
  for (const pl of state.players) {
    pl.speedMul = pl.team === 'away' ? d.speed : 1;
  }
  state.pressCount = d.press + (state.mode === 'derby' ? 1 : 0)
    + (state.mode === 'liga' && state.opponent.strength >= 78 ? 1 : 0);
  state.phase = 'play';
  // Match start gets the same ceremony as every restart: teams set in
  // their own halves, ball on the center spot, KICK OFF beat, whistle.
  beginKickoffSet(state, 'home');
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
  if (state.mode === 'liga' && !state.leagueApplied) {
    state.league = completeLeagueMatchday(
      state.league, state.score.home, state.score.away,
    );
    state.leagueApplied = true;
    state.leagueNext = nextLeagueFixture(state.league);
  }
}

function doGoal(team) {
  state.deadBall = true;
  state.ball.vx = 0; state.ball.vy = 0; // the ball stays in the net
  releaseBall(state.ball);
  // Park the ball in the net it just crossed — whichever end that is
  // this half, the scoring team attacked it.
  const netX = attackingGoalX(state.half, team);
  state.ball.x = netX > PITCH.x + PITCH.w / 2 ? netX - 6 : netX + 6;
  state.score[team] += 1;
  // Credit the player who struck it. A deflection can leave lastPlayer
  // on the other team, so fall back to the scoring outfielder nearest
  // the net rather than naming the wrong man.
  let scorer = state.ball.lastPlayer;
  if (!scorer || scorer.team !== team || scorer.role === 'GK') {
    scorer = state.players
      .filter((p) => p.team === team && p.role !== 'GK')
      .sort((a, b) => Math.hypot(a.x - state.ball.x, a.y - state.ball.y)
        - Math.hypot(b.x - state.ball.x, b.y - state.ball.y))[0];
  }
  const minute = Math.min(90, Math.floor((state.clock / MATCH_REAL_SECONDS) * 90) + 1);
  const teamName = team === 'home'
    ? 'ELANG SENJA' : (state.opponent ? state.opponent.name : 'BADAI BIRU');
  state.scorers.push({
    team, name: scorer.name, num: scorer.num, minute,
  });
  noteGoalPresentation(state, team, scorer, netX, minute);
  state.banner = {
    text: `GOOOL!  ${scorer.name} #${scorer.num}  ${minute}'`,
    sub: `${teamName}   •   ${state.score.home} — ${state.score.away}   •   ${tr('banner.goalSubMin')} ${gameClock(state)}`,
    t: 2.6, color: team === 'home' ? '#E11D48' : '#2563EB',
  };
  state.confetti = makeConfetti();
  state.shake = 8;
  if (team === 'home') { crowdCheer(state.crowd, true); sfxCheer(); }
  else crowdGroan(state.crowd);
  state.events.push({
    type: 'goal', team, scorer: scorer.name, minute, t: state.time,
  });
  // The ceremony owns what happens next: banner beat with everyone
  // standing still, then the kickoff set at the center spot for the
  // conceding team, KICK OFF beat, whistle, live. No timers to go
  // stale across a restart, no teleport into live play.
  beginGoalCeremony(state, team);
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
  ball.vx = 0; ball.vy = 0; releaseBall(ball);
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
    movePlayer(pl, pl.x + mv.x * 60, pl.y + mv.y * 60, dt, sprint);
  } else {
    // Keys up: pull up over a few strides, never a dead stop.
    coastPlayer(pl, dt);
    pl.stamina = Math.min(100, pl.stamina + TUNE.staminaRegen * dt);
  }

  // Pick up a loose ball — but never a ball that is still flying: the
  // PETIR rocket leaves the shooter's feet at full speed inside
  // updateSpecial, before this runs, and an unconditional pickup here
  // caught it at his own feet and pinned it dead. Passes (470) still
  // arrive receivable; rockets (1180) and shots (760) fly on.
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  if (!ball.owner && ballSpeed < 520
    && Math.hypot(ball.x - pl.x, ball.y - pl.y) < 26) {
    claimBall(ball, pl);
  }

  if (ball.owner === pl) {
    // No pinning: dribble.js knocks the ball ahead in touches and
    // lets friction own it between collections. Actions strike the
    // ball where it actually is, so a pass or shot never snaps it
    // back to the carrier's boots first.
    if (consumePress(input, ' ') || consumePress(input, 'spacebar')) {
      const mate = bestPassTarget(state, pl);
      if (mate) { passTo(state, pl, mate); sfxKick(0.4); }
    }
    if (consumePress(input, 'x') || input.mouse.clicked) {
      // Shoot at the goal home attacks THIS half.
      const gx = attackingGoalX(state.half, 'home');
      const aimY = input.mouse.clicked
        ? Math.max(GOAL_Y - 70, Math.min(GOAL_Y + 70, input.mouse.cy))
        : GOAL_Y + (Math.random() - 0.5) * 90;
      pl.kickCd = 0.9;
      noteBallFlight(state, 'shot', pl, gx, aimY, TUNE.shootSpeed);
      kickBall(ball, ball.x, ball.y, gx, aimY, TUNE.shootSpeed, 110);
      ball.lastTouch = pl.team;
      state.stats.shots.home += 1;
      sfxKick(1);
    }
  }

  // PETIR is heard even when it cannot fire: a press without a full
  // meter, or without the ball, flashes the gauge and buzzes instead
  // of vanishing — silence read as a broken jurus on the phone.
  if (consumePress(input, 'e') || consumePress(input, 'c')) {
    if (ball.owner === pl && triggerSpecial(state, pl)) {
      sfxSpecial();
      crowdWave(state.crowd);
    } else {
      denySpecial(state);
    }
  }
}

// --- frame loop ----------------------------------------------------------------

// dt is game time (capped, so a slow renderer slows the match instead
// of teleporting it); realDt is wall time, used only for ceremony
// beats, banners and the denied flash so they always get their moment.
function update(dt, realDt) {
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

  if (state.banner) state.banner.t -= realDt;
  updateDenied(state, realDt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
  if (state.specialFx) {
    state.specialFx.t += dt;
    if (state.specialFx.t > state.specialFx.dur) state.specialFx = null;
  }
  updateBallFlight(state, realDt);
  if (state.goalCam && (!state.ceremony || state.ceremony.stage !== 'goal')) {
    clearGoalPresentation(state);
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
    if (consumePress(input, '1')) { state.formation = 0; applyFormationAndTeleport(state.players, 0, state.controlled, state.half); }
    if (consumePress(input, '2')) { state.formation = 1; applyFormationAndTeleport(state.players, 1, state.controlled, state.half); }
    if (consumePress(input, '3')) { state.formation = 2; applyFormationAndTeleport(state.players, 2, state.controlled, state.half); }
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

  // TAB opens the tactics pause (not during a special freeze, and not
  // mid-ceremony — the restart beat is short and the referee owns it).
  if (!state.special && !state.ceremony && consumePress(input, 'tab')) {
    state.phase = 'tactics';
    clearPresses(input);
    return;
  }

  // Special freeze: the match waits while the manga beat plays.
  updateSpecial(state, dt);
  const frozen = !!state.special && !state.special.done;

  // Dead-ball ceremony: goal banner, half-time swap, kickoff set.
  // Players, ball and match clock all hold still until the whistle.
  if (state.ceremony) {
    updateCeremony(state, realDt);
    clearPresses(input);
    return;
  }

  if (!frozen) {
    // 45:00 — the break. Checked before the clock advances so the
    // whistle lands on the minute, and only in live play: a goal
    // ceremony running over the mark hands straight to half time
    // inside updateCeremony instead.
    if (state.half === 1 && state.clock >= MATCH_REAL_SECONDS / 2) {
      beginHalfTime(state);
      clearPresses(input);
      return;
    }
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

    // Ball physics first, then the carrier's next touch. Between
    // touches the ball is genuinely loose in space even though
    // possession still belongs to the carrier.
    const speed = updateBall(state.ball, dt);
    updateTouchDribble(state, dt);
    if (!state.ball.owner) {
      for (const pl of state.players) {
        if (Math.hypot(state.ball.x - pl.x, state.ball.y - pl.y) < 24 && speed < 420) {
          claimBall(state.ball, pl, 0.12);
          break;
        }
      }
    }

    const out = state.deadBall ? null : checkOutOfPlay(state.ball, state.half);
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
  const realDt = Math.min(0.25, (now - last) / 1000);
  const dt = Math.min(0.05, realDt);
  last = now;
  update(dt, realDt);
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
