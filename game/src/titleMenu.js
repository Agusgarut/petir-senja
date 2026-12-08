// PETIR SENJA — titleMenu.js
// One job: the title screen — the first thing the game shows. Big
// PETIR SENJA title with the generated kicker art, three feature cards
// with small canvas-drawn diagrams, a mode + difficulty select that
// really changes the match, and a big KICK OFF button. Everything here
// is ours: our teams, our names, our art, our features. The layout
// pattern (title + feature cards + mode select + big KICK OFF) follows
// the structure the user pointed at, with none of that entry's names,
// text or concepts in it.

import { W, H, TEAMS, DIFF } from './config.js';
import { ART, drawCover, drawCrowdBand, drawArtFace } from './art.js';

const INK = '#101828';
const PAPER = '#FFF6DB';
const GOLD = '#FFD23F';
const RED = '#E11D48';
const NAVY = '#0B1E3A';

// Button rects, filled in by drawTitleMenu every frame and read by
// handleTitleClick. The verify script clicks these exact centres.
export const TITLE_RECTS = {
  kickoff: { x: 40, y: 624, w: 1200, h: 58 },
  mode: [
    { x: 40, y: 472, w: 320, h: 44 },
    { x: 380, y: 472, w: 320, h: 44 },
  ],
  diff: [
    { x: 40, y: 544, w: 208, h: 44 },
    { x: 260, y: 544, w: 208, h: 44 },
    { x: 480, y: 544, w: 220, h: 44 },
  ],
};

const MODE_NAMES = ['LAGA CEPAT', 'DERBY SENJA'];
const DIFF_NAMES = ['MUDAH', 'NORMAL', 'LEGEND'];

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function drawBolt(ctx, x, y, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + 0.1 * h, y - 0.5 * h);
  ctx.lineTo(x - 0.28 * h, y + 0.08 * h);
  ctx.lineTo(x - 0.02 * h, y + 0.08 * h);
  ctx.lineTo(x - 0.1 * h, y + 0.5 * h);
  ctx.lineTo(x + 0.28 * h, y - 0.08 * h);
  ctx.lineTo(x + 0.02 * h, y - 0.08 * h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawMiniBall(ctx, x, y, r) {
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.45);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    ctx.lineTo(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45);
  }
  ctx.closePath();
  ctx.fill();
}

function drawTitleBackdrop(ctx) {
  // Night sky, crowd strip on top, floodlight glow.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0A1230');
  g.addColorStop(0.55, '#101C42');
  g.addColorStop(1, '#0A0F24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  drawCrowdBand(ctx, 0, 0, W, 92);
  ctx.fillStyle = 'rgba(5,8,20,0.55)';
  ctx.fillRect(0, 0, W, 92);
  const glow = ctx.createRadialGradient(990, 320, 10, 990, 320, 320);
  glow.addColorStop(0, 'rgba(255,247,214,0.16)');
  glow.addColorStop(1, 'rgba(255,247,214,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(670, 0, 610, 640);
}

function drawTitleHead(ctx) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  // Big title with ink outline.
  ctx.font = '900 78px Arial, sans-serif';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.strokeText('PETIR SENJA', 40, 92);
  ctx.fillStyle = RED;
  ctx.fillText('PETIR SENJA', 40, 92);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 25px Arial, sans-serif';
  ctx.fillText('— ANIME SOCCER CLASH —', 42, 146);
  ctx.fillStyle = GOLD;
  ctx.font = '700 17px Arial, sans-serif';
  ctx.fillText('Tendangan petir, panel manga, stamina yang terasa.', 42, 180);
  // Matchup chips.
  const cy = 216;
  ctx.font = '900 19px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = TEAMS.home.kit;
  ctx.fillRect(40, cy - 20, 268, 40);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(40, cy - 20, 268, 40);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ELS  •  ELANG SENJA', 174, cy + 1);
  ctx.fillStyle = GOLD;
  ctx.font = '900 24px Arial, sans-serif';
  ctx.fillText('VS', 340, cy + 1);
  ctx.fillStyle = TEAMS.away.kit;
  ctx.fillRect(372, cy - 20, 268, 40);
  ctx.strokeStyle = '#FFFFFF';
  ctx.strokeRect(372, cy - 20, 268, 40);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 19px Arial, sans-serif';
  ctx.fillText('BDB  •  BADAI BIRU', 506, cy + 1);
}

// --- feature cards ----------------------------------------------------------

const CARDS = [
  {
    title: 'TENDANGAN PETIR',
    lines: ['Isi meter PETIR, tekan E,', 'bola jadi roket berpetir.'],
  },
  {
    title: 'PANEL MANGA',
    lines: ['Freeze-frame sinematik di', 'setiap tendangan spesial.'],
  },
  {
    title: 'STAMINA & TEKANAN',
    lines: ['Sprint menguras stamina,', 'pressing merebut bola.'],
  },
];

function drawCardDiagram(ctx, idx, cx, cy) {
  if (idx === 0) {
    // Lightning ball: ball + gold bolt + speed lines.
    drawMiniBall(ctx, cx - 18, cy, 26);
    drawBolt(ctx, cx + 22, cy - 2, 52, GOLD);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    for (const [x1, y1, x2, y2] of [[-72, -18, -52, -18], [-72, 14, -50, 14], [58, -20, 76, -20], [56, 16, 74, 16]]) {
      ctx.beginPath();
      ctx.moveTo(cx + x1, cy + y1);
      ctx.lineTo(cx + x2, cy + y2);
      ctx.stroke();
    }
  } else if (idx === 1) {
    // Three slanted manga mini-panels.
    const labels = ['PETIR!', 'SHOOT!', 'GOAL?!'];
    for (let i = 0; i < 3; i++) {
      const px = cx - 78 + i * 56;
      ctx.save();
      ctx.translate(px, cy);
      ctx.rotate(i === 1 ? 0.05 : -0.05);
      ctx.fillStyle = PAPER;
      ctx.fillRect(-24, -30, 48, 60);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.strokeRect(-24, -30, 48, 60);
      ctx.fillStyle = RED;
      ctx.font = '900 11px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labels[i], 0, 1);
      ctx.restore();
    }
  } else {
    // Stamina bar + a pressing chase (two dots, one arrow). No label
    // over the bar: the card title already says STAMINA, and a label
    // here collided with it.
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(cx - 78, cy - 26, 156, 14);
    ctx.fillStyle = '#4ADE80';
    ctx.fillRect(cx - 78, cy - 26, 156 * 0.68, 14);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 78, cy - 26, 156, 14);
    // Chase: blue carrier, orange presser closing in.
    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.arc(cx + 34, cy + 22, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#E8532F';
    ctx.beginPath();
    ctx.arc(cx - 8, cy + 22, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy + 22);
    ctx.lineTo(cx + 20, cy + 22);
    ctx.lineTo(cx + 14, cy + 16);
    ctx.moveTo(cx + 20, cy + 22);
    ctx.lineTo(cx + 14, cy + 28);
    ctx.stroke();
  }
}

function drawFeatureCards(ctx) {
  const y0 = 268, ch = 170, cw = 208, gap = 18;
  CARDS.forEach((card, i) => {
    const x = 40 + i * (cw + gap);
    ctx.fillStyle = 'rgba(11,30,58,0.92)';
    ctx.fillRect(x, y0, cw, ch);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y0, cw, ch);
    // Number tab.
    ctx.fillStyle = RED;
    ctx.fillRect(x, y0, 34, 30);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 18px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), x + 17, y0 + 16);
    // Title + diagram + description.
    ctx.fillStyle = GOLD;
    ctx.font = '900 16px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(card.title, x + 12, y0 + 48);
    drawCardDiagram(ctx, i, x + cw / 2, y0 + 92);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '400 13px Arial, sans-serif';
    ctx.fillText(card.lines[0], x + 12, y0 + 138);
    ctx.fillText(card.lines[1], x + 12, y0 + 156);
  });
}

// --- mode / difficulty / kick-off --------------------------------------------

function drawOptionRow(ctx, label, y, rects, names, selected) {
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 15px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 40, y - 12);
  rects.forEach((r, i) => {
    const on = i === selected;
    ctx.fillStyle = on ? GOLD : 'rgba(11,30,58,0.92)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = on ? INK : '#FFFFFF';
    ctx.lineWidth = on ? 3.5 : 2.5;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = on ? INK : '#FFFFFF';
    ctx.font = '900 19px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(names[i], r.x + r.w / 2, r.y + r.h / 2 + 1);
  });
}

function drawKickOff(ctx, state) {
  const r = TITLE_RECTS.kickoff;
  ctx.fillStyle = RED;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = state.blink ? GOLD : '#FFFFFF';
  ctx.lineWidth = state.blink ? 5 : 3.5;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 30px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KICK OFF   [ENTER]', r.x + r.w / 2, r.y + r.h / 2 + 1);
}

function drawHeroPanel(ctx) {
  // The generated kicker art, framed as a manga panel on the right.
  const x = 740, y = 56, w = 500, h = 540;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(0.012);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.strokeRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12);
  if (ART.kicker) drawCover(ctx, ART.kicker, -w / 2, -h / 2, w, h - 48);
  else {
    ctx.fillStyle = NAVY;
    ctx.fillRect(-w / 2, -h / 2, w, h - 48);
    drawBolt(ctx, 0, -40, 120, GOLD);
  }
  // Caption strip inside the panel.
  ctx.fillStyle = RED;
  ctx.fillRect(-w / 2, h / 2 - 48, w, 48);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FAJAR #9 — TENDANGAN PETIR', 0, h / 2 - 24);
  ctx.restore();
  // FAJAR face + speech bubble overlapping the panel's top-left corner.
  drawArtFace(ctx, 742, 92, 96, 'shout');
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(806, 48, 190, 56, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '900 16px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AYO, MENANG', 901, 66);
  ctx.fillText('HARI INI!', 901, 88);
}

export function drawTitleMenu(ctx, state) {
  drawTitleBackdrop(ctx);
  drawTitleHead(ctx);
  drawFeatureCards(ctx);
  drawOptionRow(ctx, 'MODE', 472, TITLE_RECTS.mode, MODE_NAMES, state.menu.mode);
  drawOptionRow(ctx, 'LEVEL  —  LAWAN MAKIN CEPAT & MENGEJAR', 544, TITLE_RECTS.diff, DIFF_NAMES, state.menu.diff);
  drawKickOff(ctx, state);
  drawHeroPanel(ctx);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 14px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD gerak  •  SPACE umpan  •  X tembak  •  SHIFT sprint  •  E PETIR  •  TAB taktik', W / 2, 706);
}

// --- clicks ------------------------------------------------------------------

export function handleTitleClick(state, x, y) {
  if (inRect(x, y, TITLE_RECTS.kickoff)) return 'start';
  for (let i = 0; i < TITLE_RECTS.mode.length; i++) {
    if (inRect(x, y, TITLE_RECTS.mode[i])) { state.menu.mode = i; return 'mode'; }
  }
  for (let i = 0; i < TITLE_RECTS.diff.length; i++) {
    if (inRect(x, y, TITLE_RECTS.diff[i])) { state.menu.diff = i; return 'diff'; }
  }
  return null;
}
