// PETIR SENJA — crowd.js
// One job: the stands around the pitch and how the crowd reacts.
// Dots with team colours; they jump on goals, slump when conceded, wave
// during a special shot. Pure canvas, no assets.

import { PITCH, W, H } from './config.js';

const STRIP_COLORS = ['#F43F5E', '#F59E0B', '#38BDF8', '#A78BFA', '#FDE68A', '#F8FAFC', '#34D399'];

export function makeCrowd() {
  const dots = [];
  const rnd = mulberry(20261208);
  // Top and bottom strips.
  for (let i = 0; i < 520; i++) {
    const top = i < 260;
    dots.push({
      x: 20 + rnd() * (W - 40),
      y: top ? 78 + rnd() * 24 : H - 26 + rnd() * 18,
      c: STRIP_COLORS[Math.floor(rnd() * STRIP_COLORS.length)],
      r: 3.4 + rnd() * 2.2,
      ph: rnd() * Math.PI * 2,
      sp: 2 + rnd() * 3,
    });
  }
  // Side strips.
  for (let i = 0; i < 260; i++) {
    const left = i < 130;
    dots.push({
      x: left ? 12 + rnd() * 42 : W - 54 + rnd() * 42,
      y: PITCH.y + 10 + rnd() * (PITCH.h - 20),
      c: STRIP_COLORS[Math.floor(rnd() * STRIP_COLORS.length)],
      r: 3.4 + rnd() * 2.2,
      ph: rnd() * Math.PI * 2,
      sp: 2 + rnd() * 3,
    });
  }
  return { dots, energy: 0.25, mood: 0, wave: 0 };
}

function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function crowdCheer(crowd, big) {
  crowd.energy = big ? 1 : 0.75;
  crowd.mood = 1;
}

export function crowdGroan(crowd) {
  crowd.energy = 0.45;
  crowd.mood = -1;
}

export function crowdWave(crowd) {
  crowd.wave = 1;
}

export function updateCrowd(crowd, dt, t) {
  crowd.energy = Math.max(0.2, crowd.energy - dt * 0.35);
  crowd.wave = Math.max(0, crowd.wave - dt * 0.5);
  crowd.t = t;
}

export function drawCrowd(ctx, crowd) {
  const t = crowd.t || 0;
  // Stand boards behind the dots.
  ctx.fillStyle = '#12233F';
  ctx.fillRect(0, 70, W, 34);
  ctx.fillRect(0, H - 32, W, 32);
  ctx.fillRect(0, PITCH.y, 60, PITCH.h);
  ctx.fillRect(W - 60, PITCH.y, 60, PITCH.h);
  // Ad boards on the stand edge.
  ctx.fillStyle = '#FFD23F';
  ctx.fillRect(0, 102, W, 4);
  ctx.fillRect(0, H - 36, W, 4);

  for (const d of crowd.dots) {
    let dy = Math.sin(t * d.sp + d.ph) * 1.6 * crowd.energy;
    if (crowd.mood === 1) dy -= Math.abs(Math.sin(t * 7 + d.ph)) * 7 * crowd.energy;
    if (crowd.mood === -1) dy += 2.5;
    if (crowd.wave > 0) dy -= Math.abs(Math.sin(d.x * 0.03 - t * 9)) * 8 * crowd.wave;
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y + dy, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  crowd.mood *= 0.995;
}
