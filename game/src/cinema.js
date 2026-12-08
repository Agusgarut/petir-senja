// PETIR SENJA — cinema.js
// One job: the full-screen cinematic frame for a PETIR special shot.
// When the meter is full and the shooter strikes, the match freezes for
// a dramatic manga beat in the reference style: a huge canvas-drawn
// anime FAJAR mid-kick, a lightning-wrapped ball, a diving keeper,
// packed crowd and floodlights behind, speed lines, a DUAR! burst and
// a top-right face panel with a speech line. Everything is drawn by
// this code (plus face.js); no image is ever loaded. The old three-panel
// manga beat is replaced by this frame.

import { W, H, TEAMS } from './config.js';
import { drawAnimeFace, drawKickerFigure, drawDivingKeeper } from './face.js';

function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Ball centre in the cinematic frame (the composition's anchor point).
const BALL = { x: 640, y: 430, r: 55 };

function dimAndSky(ctx) {
  // Night gradient over the dimmed 3D scene.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(6,10,28,0.82)');
  g.addColorStop(0.55, 'rgba(10,18,44,0.55)');
  g.addColorStop(1, 'rgba(8,14,34,0.72)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Stars.
  const rnd = mulberry(99);
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W, y = rnd() * 200;
    ctx.globalAlpha = 0.25 + rnd() * 0.6;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function floodlightGlow(ctx) {
  // Two floodlight heads glowing above the crowd, top centre-left.
  const gx = 560, gy = 92;
  const glow = ctx.createRadialGradient(gx, gy, 8, gx, gy, 190);
  glow.addColorStop(0, 'rgba(255,247,214,0.85)');
  glow.addColorStop(0.4, 'rgba(255,247,214,0.22)');
  glow.addColorStop(1, 'rgba(255,247,214,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(gx - 190, gy - 190, 380, 380);
  ctx.fillStyle = '#FFF7D6';
  ctx.strokeStyle = '#101828';
  ctx.lineWidth = 4;
  for (const ox of [-46, 46]) {
    ctx.fillRect(gx + ox - 34, gy - 16, 68, 32);
    ctx.strokeRect(gx + ox - 34, gy - 16, 68, 32);
    ctx.fillStyle = '#FFE98A';
    for (let i = 0; i < 4; i++) ctx.fillRect(gx + ox - 26 + i * 14, gy - 9, 9, 18);
    ctx.fillStyle = '#FFF7D6';
  }
}

function crowdBand(ctx, t) {
  // A packed stand behind the action: dark terrace + coloured dots +
  // a few raised-arm silhouettes. It sits behind the kicker and keeper.
  ctx.fillStyle = '#16233F';
  ctx.fillRect(0, 236, W, 118);
  ctx.fillStyle = '#0B1E3A';
  ctx.fillRect(0, 236, W, 10);
  const rnd = mulberry(2026);
  const cols = ['#F43F5E', '#F59E0B', '#38BDF8', '#A78BFA', '#FDE68A', '#F8FAFC', '#34D399'];
  for (let i = 0; i < 420; i++) {
    const x = rnd() * W;
    const y = 252 + rnd() * 92;
    const bob = Math.sin(t * 5 + i) * 3;
    ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
    ctx.beginPath();
    ctx.arc(x, y + bob, 3 + rnd() * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Raised arms: little dark silhouettes cheering.
  ctx.strokeStyle = '#0B1E3A';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = 30 + rnd() * (W - 60);
    const y = 300 + rnd() * 40;
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 10); ctx.lineTo(x - 12, y - 8);
    ctx.moveTo(x + 8, y + 10); ctx.lineTo(x + 12, y - 8);
    ctx.stroke();
  }
}

function speedLines(ctx, t) {
  // White streaks bursting away from the ball, flickering with time.
  const rnd = mulberry(400 + Math.floor(t * 9));
  ctx.save();
  ctx.translate(BALL.x, BALL.y);
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2;
    const len = 130 + rnd() * 260;
    const r0 = 110 + rnd() * 60;
    ctx.strokeStyle = `rgba(255,255,255,${0.18 + rnd() * 0.4})`;
    ctx.lineWidth = 2 + rnd() * 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * (r0 + len), Math.sin(a) * (r0 + len));
    ctx.stroke();
  }
  ctx.restore();
}

function lightTrail(ctx) {
  // The ball's light trail streaking toward the goal (right).
  const g = ctx.createLinearGradient(BALL.x, BALL.y, W, BALL.y - 30);
  g.addColorStop(0, 'rgba(125,211,252,0.9)');
  g.addColorStop(0.5, 'rgba(125,211,252,0.35)');
  g.addColorStop(1, 'rgba(125,211,252,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(BALL.x + 20, BALL.y - 26);
  ctx.lineTo(W, BALL.y - 58);
  ctx.lineTo(W, BALL.y - 6);
  ctx.lineTo(BALL.x + 20, BALL.y + 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(BALL.x + 30, BALL.y - 8);
  ctx.lineTo(W - 40, BALL.y - 36);
  ctx.stroke();
}

// --- lightning ball, burst, face panel --------------------------------------

function lightningBall(ctx, t) {
  const { x, y, r } = BALL;
  // Electric glow.
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.6);
  glow.addColorStop(0, 'rgba(125,211,252,0.55)');
  glow.addColorStop(1, 'rgba(125,211,252,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
  // The ball: white with dark pentagons.
  ctx.save();
  ctx.shadowColor = '#7DD3FC';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#101828';
  const spots = [[-0.42, -0.35], [0.38, -0.42], [0.05, 0.05], [-0.5, 0.35], [0.45, 0.38]];
  for (const [dx, dy] of spots) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const px = x + dx * r + Math.cos(a) * r * 0.22;
      const py = y + dy * r + Math.sin(a) * r * 0.22;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#101828';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Lightning arcs orbiting the ball: jagged polylines, animated by t.
  const rnd = mulberry(700 + Math.floor(t * 12));
  for (let a = 0; a < 3; a++) {
    const start = rnd() * Math.PI * 2;
    let px = x + Math.cos(start) * r * 0.9;
    let py = y + Math.sin(start) * r * 0.9;
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 5;
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let i = 0; i < 6; i++) {
      px += (rnd() - 0.5) * 90;
      py += (rnd() - 0.5) * 90;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  // Sparks.
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 14; i++) {
    const ang = rnd() * Math.PI * 2;
    const d = r * (1.2 + rnd() * 1.3);
    ctx.beginPath();
    ctx.arc(x + Math.cos(ang) * d, y + Math.sin(ang) * d, 2 + rnd() * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function duarBurst(ctx, cx, cy, p) {
  // Black starburst with the shout. Scales in with the slam.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(p, p);
  ctx.rotate(-0.06);
  ctx.beginPath();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = i % 2 === 0 ? 118 : 72;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#101828';
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic 900 58px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DUAR!', 0, -14);
  ctx.fillStyle = '#FFD23F';
  ctx.font = '900 26px Arial, sans-serif';
  ctx.fillText('PETIR!', 0, 34);
  ctx.restore();
}

function facePanel(ctx, shooter, p) {
  // Top-right slanted panel: FAJAR close-up + speech bubble, manga style.
  const px = 906, py = 10, pw = 364, ph = 196;
  ctx.save();
  ctx.translate(px + pw / 2, py + ph / 2);
  ctx.rotate(-0.025);
  ctx.scale(p, p);
  ctx.translate(-pw / 2, -ph / 2);
  // Paper + halftone.
  ctx.fillStyle = '#FFF6DB';
  ctx.fillRect(0, 0, pw, ph);
  ctx.fillStyle = 'rgba(16,24,40,0.14)';
  for (let hx = 10; hx < pw; hx += 16) {
    for (let hy = 10; hy < ph; hy += 16) {
      ctx.beginPath();
      ctx.arc(hx, hy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = '#101828';
  ctx.lineWidth = 7;
  ctx.strokeRect(0, 0, pw, ph);
  // The face, big on the left.
  drawAnimeFace(ctx, 92, 108, 150, 'shout', { kit: TEAMS.home.kit, trim: TEAMS.home.trim });
  // Speech bubble on the right.
  const bx = 176, by = 22, bw = 172, bh = 128;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#101828';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(bx + 14, by);
  ctx.lineTo(bx + bw - 14, by);
  ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + 14);
  ctx.lineTo(bx + bw, by + bh - 14);
  ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - 14, by + bh);
  ctx.lineTo(bx + 44, by + bh);
  ctx.lineTo(bx + 18, by + bh + 22); // tail toward the face
  ctx.lineTo(bx + 26, by + bh);
  ctx.lineTo(bx + 14, by + bh);
  ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - 14);
  ctx.lineTo(bx, by + 14);
  ctx.quadraticCurveTo(bx, by, bx + 14, by);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#101828';
  ctx.font = '900 21px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FAJAR!', bx + bw / 2, by + 30);
  ctx.fillText('PERCAYA', bx + bw / 2, by + 60);
  ctx.fillText('PADA', bx + bw / 2, by + 86);
  ctx.fillText('PETIRMU!', bx + bw / 2, by + 112);
  ctx.restore();
}

export function drawCinema(ctx, state) {
  const s = state.special;
  if (!s) return;
  const p = Math.min(1, s.t / 0.2); // slam-in over the first 0.2s
  const shooter = s.shooter || { name: 'FAJAR' };
  ctx.save();
  ctx.globalAlpha = p;
  dimAndSky(ctx);
  floodlightGlow(ctx);
  crowdBand(ctx, s.t);
  speedLines(ctx, s.t);
  lightTrail(ctx);
  // The kicker, the ball, the diving keeper.
  drawKickerFigure(ctx, 430, 648, 440, {
    kit: TEAMS.home.kit, kitDark: TEAMS.home.kitDark, trim: TEAMS.home.trim,
  });
  lightningBall(ctx, s.t);
  ctx.save();
  ctx.translate(1000, 470);
  ctx.scale(-1, 1); // dive toward the ball: head + gloves reach left
  drawDivingKeeper(ctx, 0, 0, 300, {
    kit: TEAMS.away.keeperKit, trim: '#FFFFFF',
  });
  ctx.restore();
  // Burst placed low between ball and keeper: it clears the PETIR gauge
  // and the top-right face panel, which it used to cover.
  duarBurst(ctx, 820, 252, p);
  facePanel(ctx, shooter, p);
  // Shout strip along the very bottom is the HUD action bar (drawn after
  // this by hud3.js); the cinema leaves the bottom edge to it.
  ctx.restore();
}
