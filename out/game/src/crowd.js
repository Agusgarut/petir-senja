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
  crowd.mood *= 0.995; // the mood fades on its own now that nothing draws it
  crowd.t = t;
}

// (The 2D stands drawing moved to the 3D stadium in stage3d.js;
// this file now only owns crowd state: energy, mood and the wave.)
