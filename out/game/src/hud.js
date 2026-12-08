// PETIR SENJA — hud.js
// One job: everything drawn over the pitch — scoreboard, match clock,
// special meter, stamina, banners, title screen and the FULL TIME screen
// with match stats. Big readable type; nothing overlaps the play.

import { W, H, PITCH, TEAMS, GOAL_Y, GAME_MINUTES, MATCH_REAL_SECONDS } from './config.js';

export function gameClock(state) {
  const mins = (state.clock / MATCH_REAL_SECONDS) * GAME_MINUTES;
  const m = Math.floor(mins);
  const s = Math.floor((mins - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function drawHUD(ctx, state) {
  const { score } = state;
  // Top bar.
  ctx.fillStyle = '#0B1E3A';
  ctx.fillRect(0, 0, W, 66);
  ctx.fillStyle = '#FFD23F';
  ctx.fillRect(0, 66, W, 4);

  // Home block (left), away block (right), clock in the middle.
  drawTeamBlock(ctx, 24, TEAMS.home, score.home, 'left');
  drawTeamBlock(ctx, W - 24, TEAMS.away, score.away, 'right');

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 30px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(gameClock(state), W / 2, 30);
  ctx.font = '700 12px Arial, sans-serif';
  ctx.fillStyle = '#FFD23F';
  ctx.fillText(state.phase === 'play' ? "BABAK PENUH • 90'" : state.phase.toUpperCase(), W / 2, 54);

  // Special meter (centre-left under the bar) + stamina (centre-right).
  // The chip sits over the stands (y 62..100), never over the pitch.
  const meterW = 300;
  const mx = W / 2 - meterW - 190;
  drawMeter(ctx, mx, 78, meterW, 16, state.meter.home / 100, '#E8532F', 'PETIR ELANG SENJA', state.meter.home >= 100);
  const mx2 = W / 2 + 190;
  drawMeter(ctx, mx2, 78, meterW, 16, state.meter.away / 100, '#2563EB', 'PETIR BADAI BIRU', state.meter.away >= 100);

  // Controlled player's stamina chip.
  const pl = state.controlled;
  if (pl && state.phase === 'play') {
    ctx.fillStyle = 'rgba(11,30,58,0.85)';
    ctx.fillRect(24, H - 34, 250, 26);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 12px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`KAMU: ${pl.name}  #${pl.num}  STAMINA`, 34, H - 21);
    ctx.fillStyle = pl.stamina > 30 ? '#4ADE80' : '#F43F5E';
    ctx.fillRect(196, H - 29, 66 * (pl.stamina / 100), 16);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(196, H - 29, 66, 16);
  }

  // Controls hint (bottom right).
  ctx.fillStyle = 'rgba(11,30,58,0.85)';
  ctx.fillRect(W - 444, H - 34, 420, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 12px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD gerak • SPACE umpan • X tembak • SHIFT sprint • E PETIR', W - 434, H - 21);

  // Event banner (GOAL / throw-in / etc).
  if (state.banner && state.banner.t > 0) drawBanner(ctx, state.banner);

  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'fulltime') drawFullTime(ctx, state);
}

function drawTeamBlock(ctx, x, team, goals, side) {
  const align = side === 'left' ? 'left' : 'right';
  const kx = side === 'left' ? x : x - 44;
  ctx.fillStyle = team.kit;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(kx + 22, 30, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(team.short, kx + 22, 30);
  ctx.font = '900 22px Arial, sans-serif';
  ctx.textAlign = align;
  ctx.fillText(team.name, side === 'left' ? x + 56 : x - 56, 30);
  ctx.font = '900 34px Arial, sans-serif';
  ctx.fillStyle = '#FFD23F';
  ctx.fillText(String(goals), side === 'left' ? x + 330 : x - 330, 32);
}

function drawMeter(ctx, x, y, w, h, frac, color, label, ready) {
  ctx.fillStyle = 'rgba(11,30,58,0.9)';
  ctx.fillRect(x - 4, y - 16, w + 8, h + 6);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 11px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(label, x, y - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = ready ? '#FFD23F' : color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  if (ready) {
    ctx.fillStyle = '#FFD23F';
    ctx.font = '900 13px Arial, sans-serif';
    ctx.fillText('SIAP! TEKAN E', x + w + 10, y + h - 2);
  }
}

function drawBanner(ctx, banner) {
  const alpha = Math.min(1, banner.t * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  const bw = 560, bh = 74;
  const bx = (W - bw) / 2, by = 150;
  ctx.fillStyle = banner.color || '#E11D48';
  ctx.strokeStyle = '#101828';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(bx + 18, by);
  ctx.lineTo(bx + bw - 18, by);
  ctx.lineTo(bx + bw, by + bh / 2);
  ctx.lineTo(bx + bw - 18, by + bh);
  ctx.lineTo(bx + 18, by + bh);
  ctx.lineTo(bx, by + bh / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 34px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(banner.text, W / 2, by + bh / 2 + 1);
  if (banner.sub) {
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillText(banner.sub, W / 2, by + bh + 22);
  }
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  // Manga burst behind the title.
  ctx.save();
  ctx.translate(W / 2, 250);
  ctx.fillStyle = '#FFD23F';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 200 : 150;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#E11D48';
  ctx.strokeStyle = '#101828';
  ctx.lineWidth = 10;
  ctx.font = '900 92px Arial, sans-serif';
  ctx.strokeText('PETIR SENJA', W / 2, 218);
  ctx.fillText('PETIR SENJA', W / 2, 218);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 30px Arial, sans-serif';
  ctx.fillText('— ANIME SOCCER CLASH —', W / 2, 292);
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillStyle = '#FFD23F';
  ctx.fillText('ELANG SENJA  vs  BADAI BIRU', W / 2, 340);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '400 17px Arial, sans-serif';
  ctx.fillText('Bawa bola ke gawang lawan. Isi meter PETIR dengan umpan, tekel, dan tembakan,', W / 2, 400);
  ctx.fillText('lalu lepaskan TENDANGAN PETIR. Pertandingan 90 menit dalam 2 menit.', W / 2, 428);
  ctx.font = '900 26px Arial, sans-serif';
  ctx.fillStyle = '#FFD23F';
  ctx.fillText(state.blink ? '»  TEKAN ENTER / KLIK UNTUK KICK-OFF' : '', W / 2, 500);
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('WASD gerak • SPACE umpan • X / klik tembak • SHIFT sprint • E tendangan petir', W / 2, 560);
}

function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,20,0.78)';
  ctx.fillRect(0, 0, W, H);
  const pw = 640, ph = 430;
  const px = (W - pw) / 2, py = 120;
  // Paper card.
  ctx.fillStyle = '#FFF6DB';
  ctx.strokeStyle = '#101828';
  ctx.lineWidth = 6;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeRect(px, py, pw, ph);
  ctx.fillStyle = '#E11D48';
  ctx.fillRect(px, py, pw, 64);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 34px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FULL TIME!', W / 2, py + 33);
  ctx.fillStyle = '#101828';
  ctx.font = '900 44px Arial, sans-serif';
  ctx.fillText(`${TEAMS.home.short}  ${state.score.home} — ${state.score.away}  ${TEAMS.away.short}`, W / 2, py + 116);
  ctx.font = '700 17px Arial, sans-serif';
  const winner = state.score.home > state.score.away ? 'ELANG SENJA MENANG!'
    : state.score.away > state.score.home ? 'BADAI BIRU MENANG!' : 'IMBANG — SAMA KUAT!';
  ctx.fillStyle = '#E11D48';
  ctx.fillText(winner, W / 2, py + 152);

  // Stats table.
  const rows = [
    ['Tembakan', state.stats.shots.home, state.stats.shots.away],
    ['Umpan sukses', state.stats.passes.home, state.stats.passes.away],
    ['Tekel menang', state.stats.tackles.home, state.stats.tackles.away],
    ['Penyelamatan', state.stats.saves.home, state.stats.saves.away],
    ['Tendangan petir', state.stats.specials.home, state.stats.specials.away],
    ['Penguasaan', `${state.stats.possession.home}%`, `${state.stats.possession.away}%`],
  ];
  ctx.font = '700 17px Arial, sans-serif';
  let ry = py + 196;
  for (const [label, hv, av] of rows) {
    ctx.fillStyle = '#101828';
    ctx.textAlign = 'left';
    ctx.fillText(label, px + 56, ry);
    ctx.textAlign = 'center';
    ctx.fillText(String(hv), W / 2 - 110, ry);
    ctx.fillText(String(av), W / 2 + 110, ry);
    ctx.strokeStyle = 'rgba(16,24,40,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 40, ry + 12);
    ctx.lineTo(px + pw - 40, ry + 12);
    ctx.stroke();
    ry += 32;
  }
  ctx.fillStyle = '#E11D48';
  ctx.font = '900 22px Arial, sans-serif';
  ctx.fillText('TEKAN R UNTUK MAIN LAGI', W / 2, py + ph - 28);
}
