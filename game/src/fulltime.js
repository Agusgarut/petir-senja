// PETIR SENJA — fulltime.js
// One job: the upgraded FULL TIME screen. It keeps the v1-v4 stats
// table and adds a match rating computed from the real stats, three
// stat boxes, and two working buttons: PLAY AGAIN [ENTER] restarts a
// match, TITLE [ESC] goes back to the title menu. The rating is
// S+ / A / B / C from goals, shots, passes, tackles, specials and
// possession — no made-up numbers anywhere.

import { W, H, TEAMS } from './config.js';
import { FONT, outlinedText } from './fonts.js';
import { tr } from './i18n.js';

const INK = '#101828';
const PAPER = '#FFF6DB';
const GOLD = '#FFD23F';
const RED = '#E11D48';

const CARD = { x: 320, y: 100, w: 640, h: 500 };
const BTN_AGAIN = { x: 360, y: 520, w: 300, h: 56 };
const BTN_TITLE = { x: 680, y: 520, w: 280, h: 56 };

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// Rating from the real match stats. A 2-1 win with 9 shots, 31
// passes, 6 tackles and 2 specials lands around 90 — S+. A goalless
// game with few actions lands in C.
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

function drawStatBoxes(ctx, state) {
  const y = 462, h = 40, bw = 180, gap = 20;
  const boxLabels = tr('fulltime.boxes');
  const boxes = [
    { label: boxLabels[0], value: `${state.stats.shots.home} - ${state.stats.shots.away}` },
    { label: boxLabels[1], value: `${state.stats.specials.home} - ${state.stats.specials.away}` },
    { label: boxLabels[2], value: state.rating || matchRating(state) },
  ];
  boxes.forEach((b, i) => {
    const x = CARD.x + 40 + i * (bw + gap);
    ctx.fillStyle = '#0B1E3A';
    ctx.fillRect(x, y, bw, h);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, bw, h);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = FONT.stencil(11);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, x + 10, y + 12);
    ctx.fillStyle = GOLD;
    // The rating value is a screamer; the other two are bold sans.
    ctx.font = b.label === 'RATING' ? FONT.display(22) : FONT.sans(19);
    ctx.fillText(b.value, x + 10, y + 29);
  });
}

export function drawFullTimeV5(ctx, state) {
  // Lighter dim than v5 (0.55, was 0.78): the night stadium, pitch
  // and crowd now read through behind the card instead of a flat dark
  // void, so the screen feels like the end of a real match.
  ctx.fillStyle = 'rgba(5,8,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  const { x: px, y: py, w: pw, h: ph } = CARD;
  // Paper card.
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeRect(px, py, pw, ph);
  // Red header: the full-time shout as a Bangers screamer, white on red.
  ctx.fillStyle = RED;
  ctx.fillRect(px, py, pw, 64);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  outlinedText(ctx, tr('fulltime.title'), W / 2, py + 33, FONT.display(40), '#FFFFFF', INK, 6);
  // Rating badge: gold circle overlapping the header's top-right.
  const rating = state.rating || matchRating(state);
  const bx = px + pw - 40, by = py + 8;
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
  // Score + winner.
  ctx.fillStyle = INK;
  ctx.font = FONT.stencil(44);
  ctx.fillText(`${TEAMS.home.short}  ${state.score.home} — ${state.score.away}  ${TEAMS.away.short}`, W / 2, py + 112);
  ctx.font = FONT.sans(17);
  const winner = state.score.home > state.score.away ? tr('fulltime.winHome')
    : state.score.away > state.score.home ? tr('fulltime.winAway') : tr('fulltime.draw');
  ctx.fillStyle = RED;
  ctx.fillText(winner, W / 2, py + 146);
  // Stats table.
  const rowLabels = tr('fulltime.rows');
  const rows = [
    [rowLabels[0], state.stats.shots.home, state.stats.shots.away],
    [rowLabels[1], state.stats.passes.home, state.stats.passes.away],
    [rowLabels[2], state.stats.tackles.home, state.stats.tackles.away],
    [rowLabels[3], state.stats.saves.home, state.stats.saves.away],
    [rowLabels[4], state.stats.specials.home, state.stats.specials.away],
    [rowLabels[5], `${state.stats.possession.home}%`, `${state.stats.possession.away}%`],
  ];
  ctx.font = FONT.sans(16);
  let ry = py + 182;
  for (const [label, hv, av] of rows) {
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(label, px + 56, ry);
    ctx.textAlign = 'center';
    ctx.fillText(String(hv), W / 2 - 110, ry);
    ctx.fillText(String(av), W / 2 + 110, ry);
    ctx.strokeStyle = 'rgba(16,24,40,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 40, ry + 11);
    ctx.lineTo(px + pw - 40, ry + 11);
    ctx.stroke();
    ry += 28;
  }
  drawStatBoxes(ctx, state);
  // Buttons.
  ctx.fillStyle = RED;
  ctx.fillRect(BTN_AGAIN.x, BTN_AGAIN.y, BTN_AGAIN.w, BTN_AGAIN.h);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(BTN_AGAIN.x, BTN_AGAIN.y, BTN_AGAIN.w, BTN_AGAIN.h);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = FONT.sans(19);
  // drawStatBoxes leaves textAlign at 'left'; the buttons and the
  // footer below are centred, so set it explicitly here.
  ctx.textAlign = 'center';
  ctx.fillText(tr('fulltime.again'), BTN_AGAIN.x + BTN_AGAIN.w / 2, BTN_AGAIN.y + 29);
  ctx.fillStyle = '#0B1E3A';
  ctx.fillRect(BTN_TITLE.x, BTN_TITLE.y, BTN_TITLE.w, BTN_TITLE.h);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.strokeRect(BTN_TITLE.x, BTN_TITLE.y, BTN_TITLE.w, BTN_TITLE.h);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(tr('fulltime.titleBtn'), BTN_TITLE.x + BTN_TITLE.w / 2, BTN_TITLE.y + 29);
  // The R shortcut lives BELOW the card (v6): inside the card it
  // sat 10px from the bottom edge and read as cramped. Out here, on
  // the dimmed stadium with clear space above it, it breathes — and
  // in v7 it is 17px with an ink outline, so it reads at a glance
  // instead of hiding as small print.
  outlinedText(ctx, tr('fulltime.rNote'), W / 2, py + ph + 36, FONT.sans(17), '#FFFFFF', INK, 4);
}

export function handleFullTimeClick(state, x, y) {
  if (inRect(x, y, BTN_AGAIN)) return 'again';
  if (inRect(x, y, BTN_TITLE)) return 'title';
  return null;
}
