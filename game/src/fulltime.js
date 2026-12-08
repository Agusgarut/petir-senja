// PETIR SENJA — fulltime.js
// One job: the full-time report. Left side is the match that was just
// played — score, named scorers with minutes, real stat bars, player of
// the match and rating. Right side is the LIGA SENJA table: sixteen
// original clubs, played/won/drawn/lost, goals, goal difference, points
// and movement arrows. Buttons restart or return to the title.

import { W, H, TEAMS } from './config.js';
import { FONT, outlinedText } from './fonts.js';
import { tr } from './i18n.js';
import { leagueStandings, playerOfTheMatch } from './league.js';

const INK = '#101828';
const PAPER = '#FFF6DB';
const GOLD = '#FFD23F';
const RED = '#E11D48';
const NAVY = '#0B1E3A';

const CARD = { x: 58, y: 62, w: 1164, h: 574 };
const BTN_AGAIN = { x: 92, y: 556, w: 300, h: 54 };
const BTN_TITLE = { x: 412, y: 556, w: 250, h: 54 };

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function matchRating(state) {
  const s = state.stats;
  const pts = (state.score.home - state.score.away) * 25
    + s.shots.home * 2
    + s.passes.home * 0.4
    + s.tackles.home * 3
    + s.specials.home * 8
    + (s.possession.home - 50) * 0.3;
  if (pts >= 90) return 'S+';
  if (pts >= 70) return 'A';
  if (pts >= 50) return 'B';
  return 'C';
}

function crest(ctx, club, x, y, r) {
  ctx.save();
  ctx.fillStyle = club.color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.82, y - r * 0.55);
  ctx.lineTo(x + r * 0.72, y + r * 0.55);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.72, y + r * 0.55);
  ctx.lineTo(x - r * 0.82, y - r * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = club.trim;
  ctx.font = FONT.sans(Math.max(7, r * 0.72));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(club.short.slice(0, 1), x, y + 0.5);
  ctx.restore();
}

function statBar(ctx, label, home, away, x, y, w) {
  const total = Math.max(1, home + away);
  ctx.fillStyle = INK;
  ctx.font = FONT.sans(13);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y);
  ctx.textAlign = 'right';
  ctx.fillText(`${home} - ${away}`, x + w, y);
  const by = y + 11;
  ctx.fillStyle = 'rgba(16,24,40,0.18)';
  ctx.fillRect(x, by, w, 8);
  ctx.fillStyle = RED;
  ctx.fillRect(x, by, w * (home / total), 8);
  ctx.fillStyle = '#2563EB';
  ctx.fillRect(x + w * (home / total), by, w * (away / total), 8);
}

function drawMatchReport(ctx, state) {
  const x = CARD.x + 34;
  const w = 560;
  const opponent = state.opponent || TEAMS.away;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = FONT.stencil(40);
  ctx.fillText(
    `${TEAMS.home.short}  ${state.score.home} — ${state.score.away}  ${opponent.short}`,
    x + w / 2, CARD.y + 104,
  );
  const winner = state.score.home > state.score.away
    ? tr('fulltime.winHome')
    : state.score.away > state.score.home
      ? `${opponent.name} ${tr('fulltime.winAway').split(' ').slice(-1)[0]}`
      : tr('fulltime.draw');
  ctx.fillStyle = RED;
  ctx.font = FONT.sans(16);
  ctx.fillText(winner, x + w / 2, CARD.y + 136);

  // Named scorers, in the order the goals went in.
  ctx.fillStyle = NAVY;
  ctx.fillRect(x, CARD.y + 154, w, 58);
  ctx.fillStyle = GOLD;
  ctx.font = FONT.sans(12);
  ctx.textAlign = 'left';
  ctx.fillText(tr('fulltime.scorers'), x + 14, CARD.y + 168);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = FONT.sans(14);
  const scorers = state.scorers || [];
  const scorerText = scorers.length
    ? scorers.map((g) => `${g.name} ${g.minute}'`).join('   •   ')
    : tr('fulltime.noGoals');
  ctx.fillText(scorerText, x + 14, CARD.y + 193);

  const labels = tr('fulltime.rows');
  const s = state.stats;
  const bars = [
    [labels[5], s.possession.home, s.possession.away],
    [labels[0], s.shots.home, s.shots.away],
    [labels[1], s.passes.home, s.passes.away],
    [labels[2], s.tackles.home, s.tackles.away],
    [labels[3], s.saves.home, s.saves.away],
    [labels[4], s.specials.home, s.specials.away],
  ];
  bars.forEach(([label, home, away], i) => {
    statBar(ctx, label, home, away, x, CARD.y + 238 + i * 34, w);
  });

  const potm = playerOfTheMatch(state);
  const py = CARD.y + 452;
  ctx.fillStyle = GOLD;
  ctx.fillRect(x, py, w, 42);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, py, w, 42);
  ctx.fillStyle = INK;
  ctx.font = FONT.sans(12);
  ctx.textAlign = 'left';
  ctx.fillText(tr('fulltime.potm'), x + 14, py + 21);
  ctx.font = FONT.stencil(21);
  ctx.textAlign = 'right';
  ctx.fillText(
    potm
      ? `${potm.name} #${potm.num}${potm.goals ? ` • ${potm.goals} ${tr('fulltime.scorers').includes('GOAL') ? 'GOAL' : 'GOL'}` : ''}`
      : '-',
    x + w - 14, py + 21,
  );
}

function drawLeagueTable(ctx, state) {
  const x = CARD.x + 632;
  const y = CARD.y + 86;
  const w = 498;
  const season = state.league;
  const playedMatchday = season
    ? Math.max(0, Math.min(30, season.matchday - 1)) : 0;
  ctx.fillStyle = NAVY;
  ctx.fillRect(x, y, w, 34);
  ctx.fillStyle = GOLD;
  ctx.font = FONT.stencil(17);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(tr('fulltime.leagueTable'), x + 12, y + 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = FONT.sans(12);
  ctx.textAlign = 'right';
  ctx.fillText(
    `${tr('fulltime.matchday')} ${playedMatchday}/30`,
    x + w - 12, y + 18,
  );

  const cols = [
    [x + 18, 'center'], [x + 54, 'left'], [x + 268, 'center'],
    [x + 294, 'center'], [x + 320, 'center'], [x + 346, 'center'],
    [x + 376, 'center'], [x + 406, 'center'], [x + 438, 'center'],
    [x + 474, 'center'],
  ];
  const head = tr('fulltime.tableHead');
  ctx.fillStyle = 'rgba(16,24,40,0.72)';
  ctx.font = FONT.sans(10);
  head.forEach((label, i) => {
    ctx.textAlign = cols[i][1];
    ctx.fillText(label, cols[i][0], y + 48);
  });

  if (!season) return;
  const rows = leagueStandings(season);
  rows.forEach((row, i) => {
    const ry = y + 68 + i * 24.5;
    const ours = row.club.id === 'ELS';
    if (ours) {
      ctx.fillStyle = 'rgba(255,210,63,0.42)';
      ctx.fillRect(x, ry - 11, w, 23);
    } else if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(16,24,40,0.055)';
      ctx.fillRect(x, ry - 11, w, 23);
    }
    if (i === 3 || i === 12) {
      ctx.strokeStyle = i === 3 ? '#16A34A' : RED;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, ry + 12);
      ctx.lineTo(x + w, ry + 12);
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.font = FONT.sans(12);
    ctx.textAlign = 'center';
    ctx.fillText(String(row.position), cols[0][0], ry);
    crest(ctx, row.club, x + 43, ry, 8);
    ctx.textAlign = 'left';
    ctx.font = FONT.sans(11);
    ctx.fillText(row.club.name, cols[1][0] + 8, ry);
    const move = row.movement > 0 ? '▲' : row.movement < 0 ? '▼' : '•';
    ctx.fillStyle = row.movement > 0 ? '#15803D'
      : row.movement < 0 ? RED : 'rgba(16,24,40,0.45)';
    ctx.font = FONT.sans(10);
    ctx.fillText(move, x + 238, ry);
    ctx.fillStyle = INK;
    ctx.font = FONT.sans(12);
    const values = [
      row.played, row.won, row.drawn, row.lost,
      row.gf, row.ga, row.gd > 0 ? `+${row.gd}` : row.gd, row.points,
    ];
    values.forEach((value, vi) => {
      ctx.textAlign = 'center';
      ctx.font = vi === values.length - 1 ? FONT.sans(14) : FONT.sans(12);
      ctx.fillText(String(value), cols[vi + 2][0], ry);
    });
  });
}

export function drawFullTimeV5(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  const { x: px, y: py, w: pw, h: ph } = CARD;
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeRect(px, py, pw, ph);
  ctx.fillStyle = RED;
  ctx.fillRect(px, py, pw, 62);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  outlinedText(
    ctx, tr('fulltime.title'), W / 2, py + 32,
    FONT.display(40), '#FFFFFF', INK, 6,
  );
  const rating = state.rating || matchRating(state);
  const bx = px + pw - 42;
  const by = py + 8;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(bx, by, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = FONT.display(34);
  ctx.fillText(rating, bx, by + 1);

  drawMatchReport(ctx, state);
  drawLeagueTable(ctx, state);

  ctx.fillStyle = RED;
  ctx.fillRect(BTN_AGAIN.x, BTN_AGAIN.y, BTN_AGAIN.w, BTN_AGAIN.h);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(BTN_AGAIN.x, BTN_AGAIN.y, BTN_AGAIN.w, BTN_AGAIN.h);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = FONT.sans(18);
  ctx.textAlign = 'center';
  ctx.fillText(
    tr('fulltime.again'),
    BTN_AGAIN.x + BTN_AGAIN.w / 2, BTN_AGAIN.y + 28,
  );
  ctx.fillStyle = NAVY;
  ctx.fillRect(BTN_TITLE.x, BTN_TITLE.y, BTN_TITLE.w, BTN_TITLE.h);
  ctx.strokeStyle = '#FFFFFF';
  ctx.strokeRect(BTN_TITLE.x, BTN_TITLE.y, BTN_TITLE.w, BTN_TITLE.h);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    tr('fulltime.titleBtn'),
    BTN_TITLE.x + BTN_TITLE.w / 2, BTN_TITLE.y + 28,
  );
  outlinedText(
    ctx, tr('fulltime.rNote'), W / 2, py + ph + 34,
    FONT.sans(16), '#FFFFFF', INK, 4,
  );
}

export function handleFullTimeClick(state, x, y) {
  if (inRect(x, y, BTN_AGAIN)) return 'again';
  if (inRect(x, y, BTN_TITLE)) return 'title';
  return null;
}
