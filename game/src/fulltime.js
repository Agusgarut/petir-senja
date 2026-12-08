// PETIR SENJA — fulltime.js
// One job: the upgraded FULL TIME screen. It keeps the v1-v4 stats
// table and adds a match rating computed from the real stats, three
// stat boxes, and two working buttons: PLAY AGAIN [ENTER] restarts a
// match, TITLE [ESC] goes back to the title menu. The rating is
// S+ / A / B / C from goals, shots, passes, tackles, specials and
// possession — no made-up numbers anywhere.

import { W, H, TEAMS } from './config.js';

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
  const boxes = [
    { label: 'TEMBAKAN', value: `${state.stats.shots.home} - ${state.stats.shots.away}` },
    { label: 'TENDANGAN PETIR', value: `${state.stats.specials.home} - ${state.stats.specials.away}` },
    { label: 'RATING', value: state.rating || matchRating(state) },
  ];
  boxes.forEach((b, i) => {
    const x = CARD.x + 40 + i * (bw + gap);
    ctx.fillStyle = '#0B1E3A';
    ctx.fillRect(x, y, bw, h);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, bw, h);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '700 11px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, x + 10, y + 12);
    ctx.fillStyle = GOLD;
    ctx.font = '900 19px Arial, sans-serif';
    ctx.fillText(b.value, x + 10, y + 29);
  });
}

export function drawFullTimeV5(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,20,0.78)';
  ctx.fillRect(0, 0, W, H);
  const { x: px, y: py, w: pw, h: ph } = CARD;
  // Paper card.
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeRect(px, py, pw, ph);
  // Red header.
  ctx.fillStyle = RED;
  ctx.fillRect(px, py, pw, 64);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 34px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FULL TIME!', W / 2, py + 33);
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
  ctx.font = '900 30px Arial, sans-serif';
  ctx.fillText(rating, bx, by + 1);
  // Score + winner.
  ctx.fillStyle = INK;
  ctx.font = '900 44px Arial, sans-serif';
  ctx.fillText(`${TEAMS.home.short}  ${state.score.home} — ${state.score.away}  ${TEAMS.away.short}`, W / 2, py + 112);
  ctx.font = '700 17px Arial, sans-serif';
  const winner = state.score.home > state.score.away ? 'ELANG SENJA MENANG!'
    : state.score.away > state.score.home ? 'BADAI BIRU MENANG!' : 'IMBANG — SAMA KUAT!';
  ctx.fillStyle = RED;
  ctx.fillText(winner, W / 2, py + 146);
  // Stats table.
  const rows = [
    ['Tembakan', state.stats.shots.home, state.stats.shots.away],
    ['Umpan sukses', state.stats.passes.home, state.stats.passes.away],
    ['Tekel menang', state.stats.tackles.home, state.stats.tackles.away],
    ['Penyelamatan', state.stats.saves.home, state.stats.saves.away],
    ['Tendangan petir', state.stats.specials.home, state.stats.specials.away],
    ['Penguasaan', `${state.stats.possession.home}%`, `${state.stats.possession.away}%`],
  ];
  ctx.font = '700 16px Arial, sans-serif';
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
  ctx.font = '900 19px Arial, sans-serif';
  // drawStatBoxes leaves textAlign at 'left'; the buttons and the
  // footer below are centred, so set it explicitly here.
  ctx.textAlign = 'center';
  ctx.fillText('PLAY AGAIN  [ENTER]', BTN_AGAIN.x + BTN_AGAIN.w / 2, BTN_AGAIN.y + 29);
  ctx.fillStyle = '#0B1E3A';
  ctx.fillRect(BTN_TITLE.x, BTN_TITLE.y, BTN_TITLE.w, BTN_TITLE.h);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.strokeRect(BTN_TITLE.x, BTN_TITLE.y, BTN_TITLE.w, BTN_TITLE.h);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('TITLE  [ESC]', BTN_TITLE.x + BTN_TITLE.w / 2, BTN_TITLE.y + 29);
  ctx.fillStyle = 'rgba(16,24,40,0.6)';
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillText('R juga bisa untuk main lagi', W / 2, py + ph - 10);
}

export function handleFullTimeClick(state, x, y) {
  if (inRect(x, y, BTN_AGAIN)) return 'again';
  if (inRect(x, y, BTN_TITLE)) return 'title';
  return null;
}
