// PETIR SENJA — tactics.js
// One job: the TAB tactics pause — a frozen match with a live mini
// pitch drawn from the real player positions, pass lines to the best
// teammates, live telemetry from the real match stats, a formation
// selector that really repositions the home team, a mentality selector
// that really changes how the home team presses and supports, and a
// RESUME button. The match stays paused while this is open. All names
// and features are ours; only the structure (pause + pitch diagram +
// telemetry + formation + mentality + resume) follows the pattern the
// user pointed at.

import { W, H, PITCH, GOAL_Y, TEAMS, FORMATIONS, MENTALITY } from './config.js';
import { gameClock } from './hud.js';
import { applyFormationAndTeleport } from './players.js';

const INK = '#101828';
const PAPER = '#FFF6DB';
const GOLD = '#FFD23F';
const RED = '#E11D48';
const NAVY = '#0B1E3A';

const PANEL = { x: 60, y: 36, w: 1160, h: 648 };
const PITCH_BOX = { x: 90, y: 116, w: 540, h: 340 };
const FORMATION_RECTS = [
  { x: 680, y: 322, w: 160, h: 54 },
  { x: 855, y: 322, w: 160, h: 54 },
  { x: 1030, y: 322, w: 160, h: 54 },
];
const MENTALITY_KEYS = ['bertahan', 'seimbang', 'menyerang'];
const MENTALITY_RECTS = [
  { x: 680, y: 444, w: 160, h: 54 },
  { x: 855, y: 444, w: 160, h: 54 },
  { x: 1030, y: 444, w: 160, h: 54 },
];
const RESUME_RECT = { x: 680, y: 560, w: 510, h: 64 };

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// Map a pitch coordinate onto the mini pitch box.
function toMini(px, py) {
  return {
    x: PITCH_BOX.x + ((px - PITCH.x) / PITCH.w) * PITCH_BOX.w,
    y: PITCH_BOX.y + ((py - PITCH.y) / PITCH.h) * PITCH_BOX.h,
  };
}

// The two best pass options from the ball owner: teammates ahead of
// the ball, scored by forward progress minus distance minus pressure.
// Returns up to two players, best first.
function passOptions(state) {
  const owner = state.ball.owner;
  if (!owner) return [];
  const dir = owner.team === 'home' ? 1 : -1;
  const scored = state.players
    .filter((q) => q.team === owner.team && q !== owner && q.role !== 'GK')
    .map((q) => {
      const d = Math.hypot(q.x - owner.x, q.y - owner.y);
      const forward = (q.x - owner.x) * dir;
      const pressured = state.players.some(
        (o) => o.team !== owner.team && Math.hypot(o.x - q.x, o.y - q.y) < 60,
      );
      return { q, score: forward * 1.4 - d * 0.4 - (pressured ? 90 : 0) };
    })
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, 2).map((s) => s.q);
}

function drawMiniPitch(ctx, state) {
  const { x, y, w, h } = PITCH_BOX;
  // Blueprint board.
  ctx.fillStyle = '#12325E';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  for (let gx = x + 54; gx < x + w; gx += 54) {
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
  }
  for (let gy = y + 34; gy < y + h; gy += 34) {
    ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
  }
  // Markings.
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 42, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(x, y + h / 2 - 62, 58, 124);
  ctx.strokeRect(x + w - 58, y + h / 2 - 62, 58, 124);
  // Pass lines first (under the dots): gold dashed from the owner to
  // the two best pass options.
  const owner = state.ball.owner;
  if (owner) {
    const o = toMini(owner.x, owner.y);
    ctx.save();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 7]);
    for (const mate of passOptions(state)) {
      const m = toMini(mate.x, mate.y);
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Players: home orange, away blue, number inside.
  for (const pl of state.players) {
    const p = toMini(pl.x, pl.y);
    ctx.fillStyle = pl.team === 'home' ? TEAMS.home.kit : TEAMS.away.kit;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 10px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(pl.num), p.x, p.y + 0.5);
    if (pl === state.controlled) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // The ball: white with a gold ring.
  const b = toMini(state.ball.x, state.ball.y);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 11, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPitchLegend(ctx) {
  const y = 474;
  ctx.font = '700 13px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  // Gold dashed sample.
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(90, y); ctx.lineTo(130, y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('UMPAN TERBAIK', 138, y);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(268, y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillText('BOLA', 280, y);
  ctx.fillStyle = TEAMS.home.kit;
  ctx.beginPath(); ctx.arc(336, y, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ELANG SENJA', 348, y);
  ctx.fillStyle = TEAMS.away.kit;
  ctx.beginPath(); ctx.arc(458, y, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('BADAI BIRU', 470, y);
}

// --- telemetry -----------------------------------------------------------------

function drawTelemetry(ctx, state) {
  const s = state.stats;
  ctx.fillStyle = GOLD;
  ctx.font = '900 15px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TELEMETRI LANGSUNG', 680, 124);
  const rows = [
    { label: 'Penguasaan', hv: s.possession.home, av: s.possession.away, unit: '%' },
    { label: 'Tembakan', hv: s.shots.home, av: s.shots.away, unit: '' },
    { label: 'Umpan sukses', hv: s.passes.home, av: s.passes.away, unit: '' },
    { label: 'Tekel menang', hv: s.tackles.home, av: s.tackles.away, unit: '' },
  ];
  let y = 150;
  for (const row of rows) {
    const tot = row.hv + row.av;
    const frac = tot === 0 ? 0.5 : row.hv / tot;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 14px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(row.label, 680, y);
    // Split bar: home orange from the left, away blue from the right.
    const bx = 800, bw = 300, bh = 16;
    ctx.fillStyle = TEAMS.away.kit;
    ctx.fillRect(bx, y - bh / 2, bw, bh);
    ctx.fillStyle = TEAMS.home.kit;
    ctx.fillRect(bx, y - bh / 2, bw * frac, bh);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, y - bh / 2, bw, bh);
    ctx.font = '900 14px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = GOLD;
    ctx.fillText(`${row.hv}${row.unit}`, bx - 8, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7DD3FC';
    ctx.fillText(`${row.av}${row.unit}`, bx + bw + 8, y);
    y += 38;
  }
}

// --- selectors -----------------------------------------------------------------

function drawSelector(ctx, label, y, rects, names, selected, desc) {
  ctx.fillStyle = GOLD;
  ctx.font = '900 15px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 680, y);
  rects.forEach((r, i) => {
    const on = i === selected;
    ctx.fillStyle = on ? GOLD : 'rgba(255,255,255,0.10)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = on ? INK : '#FFFFFF';
    ctx.lineWidth = on ? 3.5 : 2;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = on ? INK : '#FFFFFF';
    ctx.font = '900 16px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(names[i], r.x + r.w / 2, r.y + r.h / 2 + 1);
  });
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '400 13px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(desc, 680, y + 74);
}

export function drawTactics(ctx, state) {
  // Dim the frozen match behind the panel.
  ctx.fillStyle = 'rgba(5,8,20,0.82)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = NAVY;
  ctx.fillRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.strokeRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  // Header: title left, score + clock + mode right.
  ctx.fillStyle = GOLD;
  ctx.font = '900 28px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAKTIK — ELANG SENJA', 90, 72);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 19px Arial, sans-serif';
  ctx.textAlign = 'right';
  const modeTag = state.mode === 'derby' ? 'DERBY SENJA' : 'LAGA CEPAT';
  ctx.fillText(`ELS ${state.score.home} - ${state.score.away} BDB  •  ${gameClock(state)}  •  ${modeTag}`, 1190, 72);
  // Left: mini pitch + legend. Right: telemetry + selectors + resume.
  drawMiniPitch(ctx, state);
  drawPitchLegend(ctx);
  drawTelemetry(ctx, state);
  const fNames = FORMATIONS.map((f) => f.short);
  drawSelector(ctx, 'FORMASI  (1 / 2 / 3)', 306, FORMATION_RECTS, fNames,
    state.formation, FORMATIONS[state.formation].desc);
  const mNames = MENTALITY_KEYS.map((k) => MENTALITY[k].label);
  const mIdx = MENTALITY_KEYS.indexOf(state.mentality);
  const mDesc = {
    bertahan: 'Satu pemain pressing, gelandang menahan di belakang bola.',
    seimbang: 'Dua pemain pressing, gelandang naik setengah lapangan.',
    menyerang: 'Tiga pemain pressing, gelandang naik jauh ke depan.',
  }[state.mentality];
  drawSelector(ctx, 'MENTALITAS  (← / →)', 428, MENTALITY_RECTS, mNames, mIdx, mDesc);
  // Resume.
  ctx.fillStyle = GOLD;
  ctx.fillRect(RESUME_RECT.x, RESUME_RECT.y, RESUME_RECT.w, RESUME_RECT.h);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeRect(RESUME_RECT.x, RESUME_RECT.y, RESUME_RECT.w, RESUME_RECT.h);
  ctx.fillStyle = INK;
  ctx.font = '900 26px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LANJUT MAIN   [TAB]', RESUME_RECT.x + RESUME_RECT.w / 2, RESUME_RECT.y + 33);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 14px Arial, sans-serif';
  ctx.fillText('1/2/3 ganti formasi  •  ←/→ ganti mentalitas  •  TAB lanjut main', W / 2, 664);
}

// --- clicks --------------------------------------------------------------------

export function handleTacticsClick(state, x, y) {
  for (let i = 0; i < FORMATION_RECTS.length; i++) {
    if (inRect(x, y, FORMATION_RECTS[i])) {
      state.formation = i;
      applyFormationAndTeleport(state.players, i, state.controlled);
      return 'formation';
    }
  }
  for (let i = 0; i < MENTALITY_RECTS.length; i++) {
    if (inRect(x, y, MENTALITY_RECTS[i])) {
      state.mentality = MENTALITY_KEYS[i];
      return 'mentality';
    }
  }
  if (inRect(x, y, RESUME_RECT)) return 'resume';
  return null;
}
