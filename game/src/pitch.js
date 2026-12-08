// PETIR SENJA — pitch.js
// One job: draw the pitch, its markings, the goals and the nets.
// Cell-shaded anime look: bold white lines, flat mow stripes, hard shadows.

import { PITCH, GOAL, GOAL_Y, COLORS } from './config.js';

export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;

  // Outer hard shadow, then the grass.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x + 6, y + 8, w, h);
  ctx.fillStyle = COLORS.grassA;
  ctx.fillRect(x, y, w, h);

  // Mow stripes.
  const stripes = 10;
  ctx.fillStyle = COLORS.grassB;
  for (let i = 0; i < stripes; i += 2) {
    ctx.fillRect(x + (i * w) / stripes, y, w / stripes, h);
  }

  // Touchlines, halfway line, centre circle and spot.
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 5, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 150), y + h / 2 - 130, 150, 260);
    ctx.strokeRect(Math.min(gx, gx + dir * 62), y + h / 2 - 74, 62, 148);
    ctx.beginPath();
    ctx.arc(gx + dir * 104, y + h / 2, 5, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    const cx = side === 0 ? x : x + w;
    for (const cy of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawGoals(ctx);
}

function drawGoals(ctx) {
  const { x, y, w, h } = PITCH;
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? -1 : 1;
    const top = GOAL_Y - GOAL.half;
    // Net box (outside the pitch) with hatch.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), top, GOAL.depth, GOAL.half * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (dir * GOAL.depth * i) / 4, top);
      ctx.lineTo(gx + (dir * GOAL.depth * i) / 4, top + GOAL.half * 2);
      ctx.stroke();
    }
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, top + (GOAL.half * 2 * i) / 4);
      ctx.lineTo(gx + dir * GOAL.depth, top + (GOAL.half * 2 * i) / 4);
      ctx.stroke();
    }
    // Goal frame: thick white posts + crossbar.
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx, top);
    ctx.lineTo(gx + dir * GOAL.depth, top);
    ctx.lineTo(gx + dir * GOAL.depth, top + GOAL.half * 2);
    ctx.lineTo(gx, top + GOAL.half * 2);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
}
