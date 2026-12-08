// PETIR SENJA — cinemaArt.js
// One job: the full-screen cinematic frame for a PETIR special shot,
// recomposed around the generated artwork. The layout follows the
// reference the user sent: a packed crowd panorama on top, a huge
// kicker panel left, a diving keeper panel right, a lightning ball
// between them, a big DUAR! burst and a face panel with a speech
// bubble top-right. The HUD action bar still draws after this frame.
// Gameplay is untouched — this file only draws the frozen manga beat.

import { W, H } from './config.js';
import { FONT, outlinedText, screamText } from './fonts.js';
import { tr } from './i18n.js';
import { ART, artReady, drawCover, drawCrowdBand, drawArtFace, framePanel } from './art.js';

// Panel geometry on the 1280x720 frame.
const KICKER = { x: 24, y: 130, w: 720, h: 480 };
const KEEPER = { x: 800, y: 250, w: 440, h: 290 };
// The lightning ball inside the kicker art: 78% across, 44% down.
const BALL = { x: KICKER.x + 0.78 * KICKER.w, y: KICKER.y + 0.44 * KICKER.h };
const BURST = { x: 760, y: 310 };
const FACE_PANEL = { x: 906, y: 10, w: 364, h: 196 };

function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dimAndSky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(6,10,28,0.85)');
  g.addColorStop(0.55, 'rgba(10,18,44,0.55)');
  g.addColorStop(1, 'rgba(8,14,34,0.75)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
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
  const gx = 560, gy = 92;
  const glow = ctx.createRadialGradient(gx, gy, 8, gx, gy, 190);
  glow.addColorStop(0, 'rgba(255,247,214,0.85)');
  glow.addColorStop(0.4, 'rgba(255,247,214,0.22)');
  glow.addColorStop(1, 'rgba(255,247,214,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(gx - 190, gy - 190, 380, 380);
}

function speedLines(ctx, t) {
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

function duarBurst(ctx, cx, cy, p) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(p, p);
  ctx.rotate(-0.06);
  ctx.beginPath();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = i % 2 === 0 ? 150 : 94;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#101828';
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.stroke();
  // The shout is a Bangers screamer with a hot gold glow — it has to
  // hit as hard as the lightning ball does. DUAR! becomes BOOM! in
  // English; PETIR! becomes LIGHTNING!.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  screamText(ctx, tr('cinema.burst'), 0, -18, FONT.display(84), '#FFFFFF', 8, '#FFD23F');
  outlinedText(ctx, tr('cinema.burstSub'), 0, 44, FONT.display(40), '#FFD23F', '#101828', 6);
  ctx.restore();
}

// --- face panel (top-right, generated shout face + speech bubble) ---------

function facePanel(ctx, p) {
  const { x: px, y: py, w: pw, h: ph } = FACE_PANEL;
  ctx.save();
  ctx.translate(px + pw / 2, py + ph / 2);
  ctx.rotate(-0.025);
  ctx.scale(p, p);
  ctx.translate(-pw / 2, -ph / 2);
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
  // FAJAR close-up from the faces sheet, big on the left.
  drawArtFace(ctx, 92, 104, 168, 'shout');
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
  ctx.lineTo(bx + 18, by + bh + 22);
  ctx.lineTo(bx + 26, by + bh);
  ctx.lineTo(bx + 14, by + bh);
  ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - 14);
  ctx.lineTo(bx, by + 14);
  ctx.quadraticCurveTo(bx, by, bx + 14, by);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#101828';
  ctx.font = FONT.dialog(21);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = tr('cinema.face');
  lines.forEach((ln, i) => ctx.fillText(ln, bx + bw / 2, by + 30 + i * 26));
  ctx.restore();
}

// --- hero panels -------------------------------------------------------------

function heroPanels(ctx) {
  // Kicker: big panel, slight tilt, art cover-fitted inside the frame.
  ctx.save();
  ctx.translate(KICKER.x + KICKER.w / 2, KICKER.y + KICKER.h / 2);
  ctx.rotate(-0.012);
  framePanel(ctx, -KICKER.w / 2, -KICKER.h / 2, KICKER.w, KICKER.h);
  if (ART.kicker) drawCover(ctx, ART.kicker, -KICKER.w / 2 + 6, -KICKER.h / 2 + 6, KICKER.w - 12, KICKER.h - 12);
  ctx.restore();
  // Keeper: same framing, art flipped so he dives left, toward the ball.
  ctx.save();
  ctx.translate(KEEPER.x + KEEPER.w / 2, KEEPER.y + KEEPER.h / 2);
  ctx.rotate(0.012);
  framePanel(ctx, -KEEPER.w / 2, -KEEPER.h / 2, KEEPER.w, KEEPER.h);
  if (ART.keeper) {
    ctx.save();
    ctx.scale(-1, 1);
    drawCover(ctx, ART.keeper, -KEEPER.w / 2 + 6, -KEEPER.h / 2 + 6, KEEPER.w - 12, KEEPER.h - 12);
    ctx.restore();
  }
  ctx.restore();
}

function fallbackPanels(ctx) {
  // Art failed to load: dark panels with the shout, so the frame still
  // reads as a manga beat instead of a blank screen.
  ctx.fillStyle = '#0B1E3A';
  ctx.fillRect(KICKER.x, KICKER.y, KICKER.w, KICKER.h);
  ctx.fillRect(KEEPER.x, KEEPER.y, KEEPER.w, KEEPER.h);
  ctx.fillStyle = '#FFD23F';
  ctx.font = FONT.display(48);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tr('cinema.fallback'), W / 2, KICKER.y + KICKER.h / 2);
}

export function drawCinemaArt(ctx, state) {
  const s = state.special;
  if (!s) return;
  const p = Math.min(1, s.t / 0.2); // slam-in over the first 0.2s
  ctx.save();
  ctx.globalAlpha = p;
  dimAndSky(ctx);
  drawCrowdBand(ctx, 0, 0, W, 330);
  floodlightGlow(ctx);
  if (artReady) heroPanels(ctx);
  else fallbackPanels(ctx);
  speedLines(ctx, s.t);
  lightTrail(ctx);
  // Burst low between ball and keeper: it clears the PETIR gauge and
  // the top-right face panel.
  duarBurst(ctx, BURST.x, BURST.y, p);
  facePanel(ctx, p);
  // The bottom edge belongs to the HUD action bar (drawn after this).
  ctx.restore();
}
