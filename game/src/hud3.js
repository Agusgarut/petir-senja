// PETIR SENJA — hud3.js
// One job: the match HUD in the reference layout — top-left scoreboard
// with a huge blocky clock, top-centre segmented PETIR gauge, top-right
// face panel with a speech line, and a bottom action bar of four manga
// panels with small character portraits. Everything is drawn by this
// code (faces from art.js, the generated artwork). Title and FULL TIME screens stay in hud.js;
// this file only draws the live match frame.

import { W, H, PITCH, TEAMS } from './config.js';
import { FONT, heavyMono, screamText } from './fonts.js';
import { tr } from './i18n.js';
import { gameClock } from './hud.js';
import { drawArtFace } from './art.js';

const INK = '#101828';
const PAPER = '#FFF6DB';

// --- top-left scoreboard -----------------------------------------------------

function drawScoreboard(ctx, state) {
  // White angled panel with halftone dots, top-left.
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(576, 0);
  ctx.lineTo(534, 118);
  ctx.lineTo(0, 152);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();
  // Halftone dots on the paper.
  ctx.fillStyle = 'rgba(16,24,40,0.12)';
  for (let hx = 12; hx < 540; hx += 18) {
    for (let hy = 10; hy < 140; hy += 18) {
      ctx.beginPath();
      ctx.arc(hx, hy, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Team names with the score block between them.
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = FONT.stencil(24);
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS.home.name, 22, 30);
  ctx.textAlign = 'right';
  ctx.fillText(state.opponent ? state.opponent.name : TEAMS.away.name, 548, 30);
  // Black score block.
  ctx.fillStyle = INK;
  ctx.fillRect(238, 10, 108, 42);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = FONT.stencil(30);
  ctx.textAlign = 'center';
  ctx.fillText(`${state.score.home} - ${state.score.away}`, 292, 32);
  // The huge blocky clock — Share Tech Mono, so the digits never
  // jump, drawn heavy: a thick fill-colour stroke fattens every stem
  // so the digits carry the same weight as the stencil score above.
  ctx.font = FONT.mono(64);
  ctx.textAlign = 'left';
  heavyMono(ctx, gameClock(state), 24, 100, FONT.mono(64), INK, '#FFFFFF', 9);
}

// --- top-centre PETIR gauge --------------------------------------------------

function drawGauge(ctx, state) {
  // Slanted dark panel, top-centre.
  const x0 = 596, y0 = 12, gw = 420, gh = 46;
  ctx.fillStyle = '#0B1E3A';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x0 + gw, y0);
  ctx.lineTo(x0 + gw - 22, y0 + gh);
  ctx.lineTo(x0 - 22, y0 + gh);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Label + lightning bolt.
  ctx.fillStyle = '#FFFFFF';
  ctx.font = FONT.stencil(24);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(tr('hud.gauge'), x0 + 14, y0 + gh / 2 + 1);
  drawBolt(ctx, x0 + 96, y0 + gh / 2, 15, '#FFD23F');
  // Eight segments: filled cyan for the home meter, gold when full.
  // A denied PETIR press flashes the whole gauge red for a beat, so
  // the player sees exactly which meter is not ready yet.
  const segW = 30, segGap = 5, sx = x0 + 122, sy = y0 + 11, sh = 24;
  const filled = Math.round((state.meter.home / 100) * 8);
  const ready = state.meter.home >= 100;
  const denied = !!(state.denied && state.denied.t > 0);
  const flashOn = denied && Math.floor(state.denied.t * 10) % 2 === 0;
  for (let i = 0; i < 8; i++) {
    const on = i < filled;
    ctx.fillStyle = flashOn
      ? (on ? '#F43F5E' : 'rgba(244,63,94,0.35)')
      : on ? (ready ? '#FFD23F' : '#38BDF8') : 'rgba(255,255,255,0.16)';
    ctx.fillRect(sx + i * (segW + segGap), sy, segW, sh);
    ctx.strokeStyle = flashOn ? '#F43F5E' : '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx + i * (segW + segGap), sy, segW, sh);
  }
  // Away meter: one thin bar underneath.
  const ax = x0 + 8, ay = y0 + gh + 30, aw = gw - 16, ah = 9;
  ctx.fillStyle = 'rgba(11,30,58,0.85)';
  ctx.fillRect(ax - 3, ay - 12, aw + 6, ah + 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = FONT.sans(10);
  ctx.textAlign = 'left';
  ctx.fillText(
    `${tr('hud.gauge')} ${state.opponent ? state.opponent.name : TEAMS.away.name}`,
    ax, ay - 2,
  );
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(ax, ay, aw, ah);
  ctx.fillStyle = '#2563EB';
  ctx.fillRect(ax, ay, aw * Math.max(0, Math.min(1, state.meter.away / 100)), ah);
  // Ready shout last, so the away bar never paints over it — and
  // on a dark pill (v6): the text sits over the busy crowd band in
  // the special frame, and without a backing it drowned in the
  // panorama. The pill clears the away bar above it and the kicker
  // panel below it. The denied shout takes the same pill in red:
  // BELUM SIAP, right where the eye already is.
  if (ready || denied) {
    const pillW = 190, pillH = 30;
    const pillX = x0 + gw / 2 - pillW / 2, pillY = y0 + gh + 42;
    ctx.fillStyle = 'rgba(11,30,58,0.92)';
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 8);
    ctx.fill();
    ctx.strokeStyle = denied ? '#F43F5E' : '#FFD23F';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = denied ? '#F43F5E' : '#FFD23F';
    ctx.font = FONT.sans(16);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tr(denied ? 'hud.denied' : 'hud.ready'), x0 + gw / 2, pillY + pillH / 2 + 1);
  }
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

// --- top-right face panel ----------------------------------------------------

function speechLines(state) {
  if (state.special) return tr('hud.speech.special');
  if (state.banner && state.banner.text && state.banner.text.startsWith('GOOOL')) {
    return tr('hud.speech.goal');
  }
  if (state.meter.home >= 100) return tr('hud.speech.charged');
  return tr('hud.speech.idle');
}

function drawFacePanel(ctx, state) {
  const px = 1044, py = 10, pw = 226, ph = 138;
  ctx.save();
  ctx.translate(px + pw / 2, py + ph / 2);
  ctx.rotate(-0.02);
  ctx.translate(-pw / 2, -ph / 2);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, pw, ph);
  ctx.fillStyle = 'rgba(16,24,40,0.12)';
  for (let hx = 8; hx < pw; hx += 15) {
    for (let hy = 8; hy < ph; hy += 15) {
      ctx.beginPath();
      ctx.arc(hx, hy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 0, pw, ph);
  // FAJAR close-up from the faces sheet, on the left.
  drawArtFace(ctx, 62, 78, 104, 'shout');
  // Speech bubble on the right.
  const lines = speechLines(state);
  const bx = 118, by = 16, bw = 98, bh = 34 + lines.length * 24;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bx + 10, by);
  ctx.lineTo(bx + bw - 10, by);
  ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + 10);
  ctx.lineTo(bx + bw, by + bh - 10);
  ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - 10, by + bh);
  ctx.lineTo(bx + 30, by + bh);
  ctx.lineTo(bx + 12, by + bh + 14); // tail toward the face
  ctx.lineTo(bx + 18, by + bh);
  ctx.lineTo(bx + 10, by + bh);
  ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - 10);
  ctx.lineTo(bx, by + 10);
  ctx.quadraticCurveTo(bx, by, bx + 10, by);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = FONT.dialog(15);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((ln, i) => ctx.fillText(ln, bx + bw / 2, by + 26 + i * 24));
  ctx.restore();
}

// --- bottom action bar -------------------------------------------------------

// Action names and key hints come from the strings table — the
// toggle re-words them whole. Colours and expressions are layout,
// not language, so they stay here.
const ACTIONS = [
  { key: '[D]', color: '#2563EB', expr: 'grin' },
  { key: '[P]', color: '#2563EB', expr: 'calm' },
  { key: '[S]', color: '#E11D48', expr: 'shout', special: true },
  { key: '[T]', color: '#2563EB', expr: 'fierce' },
];

// Shrink a bold-sans label one pixel at a time until it fits maxW.
// The caller owns fillStyle / align / baseline; this only sets font.
function fitLabel(ctx, text, maxW, startPx) {
  let px = startPx;
  ctx.font = FONT.sans(px);
  while (px > 12 && ctx.measureText(text).width > maxW) {
    px -= 1;
    ctx.font = FONT.sans(px);
  }
}

function drawActionBar(ctx, state) {
  const y0 = H - 104, ph = 94, pw = 305, gap = 6;
  const ready = state.meter.home >= 100;
  // The special panel flashes with the gauge on a denied press — on
  // the phone the player's eyes (and thumb) are down here, not on the
  // gauge, so the "not yet" has to show on the button itself.
  const deniedFlash = !!(state.denied && state.denied.t > 0)
    && Math.floor(state.denied.t * 10) % 2 === 0;
  const labels = tr('hud.actions');
  const liveLabels = tr('hud.live');
  const s = state.stats;
  const liveValues = [
    `${s.possession.home}%`,
    `${s.passes.home} - ${s.passes.away}`,
    `${s.shots.home} - ${s.shots.away}`,
    `${s.tackles.home} - ${s.tackles.away}`,
  ];
  ACTIONS.forEach((a, i) => {
    const x = 20 + i * (pw + gap);
    ctx.save();
    // Slanted panel: top edge shifted right.
    ctx.beginPath();
    ctx.moveTo(x + 10, y0);
    ctx.lineTo(x + pw, y0);
    ctx.lineTo(x + pw - 10, y0 + ph);
    ctx.lineTo(x, y0 + ph);
    ctx.closePath();
    const dimmed = a.special && !ready;
    ctx.fillStyle = a.special && deniedFlash ? '#F43F5E' : dimmed ? '#7A1020' : a.color;
    ctx.fill();
    ctx.strokeStyle = a.special && deniedFlash ? '#FFFFFF'
      : a.special && ready ? '#FFD23F' : '#FFFFFF';
    ctx.lineWidth = a.special && (ready || deniedFlash) ? 5 : 3.5;
    ctx.stroke();
    if (a.special && ready) {
      ctx.save();
      ctx.shadowColor = '#FFD23F';
      ctx.shadowBlur = 18;
      ctx.stroke();
      ctx.restore();
    }
    // Portrait on the right: a generated face, a different expression
    // per action (shout / grin / calm — the sheet holds three).
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + pw - 108, y0 + 4, 100, ph - 8);
    ctx.clip();
    drawArtFace(ctx, x + pw - 56, y0 + ph / 2 + 14, 76, a.expr);
    ctx.restore();
    // Label + key hint on the left. Archivo Black runs wider than
    // the Arial it replaced, so the label shrinks until it fits the
    // space left of the portrait — "[S] SPECIAL SHOT" clipped under
    // the portrait at a fixed 21px. The hints are 15px full white
    // now (v7): at 13px and 0.85 alpha they read thin next to the
    // heavy stencil score and the bold labels.
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    fitLabel(ctx, `${a.key} ${labels[i].name}`, pw - 130, 20);
    ctx.fillText(`${a.key} ${labels[i].name}`, x + 14, y0 + 25);
    ctx.font = FONT.sans(13);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillText(labels[i].hint, x + 14, y0 + 47);
    // Every panel carries a live number, not just a control reminder:
    // possession, passes, shots and tackles update with the match.
    ctx.fillStyle = '#FFD23F';
    ctx.font = FONT.sans(17);
    ctx.fillText(liveValues[i], x + 14, y0 + 72);
    const valueW = ctx.measureText(liveValues[i]).width;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = FONT.sans(10);
    ctx.fillText(liveLabels[i], x + 22 + valueW, y0 + 72);
    if (a.special) {
      // Charge bar along the panel's bottom edge.
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(x + 14, y0 + ph - 10, pw - 140, 6);
      ctx.fillStyle = ready ? '#FFD23F' : '#38BDF8';
      ctx.fillRect(x + 14, y0 + ph - 10, (pw - 140) * Math.max(0, Math.min(1, state.meter.home / 100)), 6);
      if (ready) {
        ctx.fillStyle = '#FFD23F';
        ctx.font = FONT.sans(13);
        ctx.fillText(tr('hud.readyShort'), x + 150, y0 + 47);
      }
    }
    ctx.restore();
  });
}

// --- stamina + banner ---------------------------------------------------------

function drawStamina(ctx, state) {
  const pl = state.controlled;
  if (!pl || state.phase !== 'play') return;
  const x = 24, y = 162, w = 260, h = 12;
  ctx.fillStyle = 'rgba(11,30,58,0.85)';
  ctx.fillRect(x - 6, y - 18, w + 12, h + 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = FONT.stencil(11);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(
    `${tr('hud.stamina')}  ${pl.name} #${pl.num}  ${Math.round(pl.stamina)}%`,
    x, y - 4,
  );
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = pl.stamina > 30 ? '#4ADE80' : '#F43F5E';
  ctx.fillRect(x, y, w * (pl.stamina / 100), h);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
}

function drawRadar(ctx, state) {
  if (state.phase !== 'play') return;
  const x = W - 196, y = H - 232, w = 176, h = 104;
  ctx.save();
  ctx.fillStyle = 'rgba(11,30,58,0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();
  const px = x + 10, py = y + 10, pw = w - 20, ph = h - 20;
  ctx.fillStyle = '#2FA84F';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px, py, pw, ph);
  ctx.beginPath();
  ctx.moveTo(px + pw / 2, py);
  ctx.lineTo(px + pw / 2, py + ph);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px + pw / 2, py + ph / 2, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(px, py + ph * 0.28, 18, ph * 0.44);
  ctx.strokeRect(px + pw - 18, py + ph * 0.28, 18, ph * 0.44);
  const mapX = (v) => px + ((v - PITCH.x) / PITCH.w) * pw;
  const mapY = (v) => py + ((v - PITCH.y) / PITCH.h) * ph;
  for (const pl of state.players) {
    ctx.fillStyle = pl.team === 'home' ? '#F43F5E' : '#38BDF8';
    ctx.strokeStyle = pl === state.controlled ? '#FFD23F' : '#101828';
    ctx.lineWidth = pl === state.controlled ? 2.5 : 1;
    ctx.beginPath();
    ctx.arc(mapX(pl.x), mapY(pl.y), pl.role === 'GK' ? 3 : 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#101828';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(mapX(state.ball.x), mapY(state.ball.y), 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBanner3(ctx, banner) {
  const alpha = Math.min(1, banner.t * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  const bw = 560, bh = 70;
  const bx = (W - bw) / 2, by = 168;
  ctx.fillStyle = banner.color || '#E11D48';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(bx + 20, by);
  ctx.lineTo(bx + bw - 20, by);
  ctx.lineTo(bx + bw, by + bh / 2);
  ctx.lineTo(bx + bw - 20, by + bh);
  ctx.lineTo(bx + 20, by + bh);
  ctx.lineTo(bx, by + bh / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // The shout itself is a Bangers screamer: thick ink outline, white
  // fill, hot glow — it has to read as a roar, not a label.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  screamText(ctx, banner.text, W / 2, by + bh / 2 + 1, FONT.display(40), '#FFFFFF', 7,
    banner.color === '#2563EB' ? '#38BDF8' : '#FFD23F');
  if (banner.sub) {
    ctx.font = FONT.sans(15);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(banner.sub, W / 2, by + bh + 22);
  }
  ctx.restore();
}

export function drawMatchFrame(ctx, state) {
  drawScoreboard(ctx, state);
  drawGauge(ctx, state);
  // The cinematic special draws its own face panel; the HUD one stays
  // out of the way while it plays, or the two faces collide.
  if (!state.special) drawFacePanel(ctx, state);
  drawStamina(ctx, state);
  drawRadar(ctx, state);
  drawActionBar(ctx, state);
  if (state.banner && state.banner.t > 0) drawBanner3(ctx, state.banner);
}
