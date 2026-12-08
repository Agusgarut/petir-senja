// PETIR SENJA — special.js
// One job: the special-shot meter and the dramatic manga sequence.
// When the meter is full, the shooter freezes the match for a manga beat:
// three slanted panels, halftone dots, speed lines, a close-up face and a
// giant shout — then the ball rockets at the goal with a light trail.
// The rocket leaves from the ball's real touch position, not from a
// point glued to the shooter's boots.

import { GOAL_Y, TUNE, W, H, attackingGoalX } from './config.js';
import { FONT } from './fonts.js';
import { kickBall } from './ball.js';
import { noteBallFlight } from './matchFx.js';

export function triggerSpecial(state, shooter) {
  if (state.meter[shooter.team] < 100 || state.special) return false;
  state.special = {
    t: 0, dur: TUNE.specialDuration, shooter,
    done: false,
  };
  state.stats.specials[shooter.team] += 1;
  return true;
}

export function updateSpecial(state, dt) {
  const s = state.special;
  if (!s) return;
  s.t += dt;
  if (s.t >= s.dur && !s.done) {
    s.done = true;
    // The rocket: near-unstoppable, with lift and a light trail. It
    // flies at the goal the shooter's team attacks THIS half — after
    // the swap the PETIR turns around with everyone else.
    const gx = attackingGoalX(state.half, s.shooter.team);
    const aimY = GOAL_Y + (Math.random() - 0.5) * 60;
    noteBallFlight(state, 'special', s.shooter, gx, aimY, TUNE.specialSpeed);
    kickBall(state.ball, state.ball.x, state.ball.y, gx, aimY, TUNE.specialSpeed, 200);
    state.ball.specialShot = true; // the keeper reacts late and slow to it
    state.ball.lastTouch = s.shooter.team;
    state.stats.shots[s.shooter.team] += 1;
    state.shake = 14;
    state.specialFx = { t: 0, dur: 0.9 };
    state.meter[s.shooter.team] = 0;
    state.events.push({ type: 'special', team: s.shooter.team, t: state.time });
  }
  if (s.done && s.t >= s.dur + 0.25) state.special = null;
}

export function drawSpecial(ctx, state) {
  const s = state.special;
  if (!s) return;
  const p = Math.min(1, s.t / 0.25); // panels slam in fast
  // Dim the pitch.
  ctx.fillStyle = `rgba(5,8,20,${0.55 * p})`;
  ctx.fillRect(0, 0, W, H);
  // Three slanted manga panels.
  const panels = [
    { x: 90, y: 150, w: 330, h: 300, tilt: -0.06, label: 'PETIR!' },
    { x: 470, y: 120, w: 360, h: 380, tilt: 0.03, label: 'SHOOT!' },
    { x: 880, y: 160, w: 310, h: 290, tilt: -0.04, label: 'GOAL?!' },
  ];
  for (const pn of panels) {
    ctx.save();
    ctx.translate(pn.x + pn.w / 2, pn.y + pn.h / 2);
    ctx.rotate(pn.tilt);
    ctx.scale(p, p);
    // Paper + halftone.
    ctx.fillStyle = '#FFF6DB';
    ctx.fillRect(-pn.w / 2, -pn.h / 2, pn.w, pn.h);
    ctx.fillStyle = 'rgba(16,24,40,0.16)';
    for (let hx = -pn.w / 2 + 12; hx < pn.w / 2; hx += 18) {
      for (let hy = -pn.h / 2 + 12; hy < pn.h / 2; hy += 18) {
        ctx.beginPath();
        ctx.arc(hx, hy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Speed lines bursting from the centre.
    ctx.strokeStyle = 'rgba(225,29,72,0.85)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r1 = 46, r2 = 96 + (i % 3) * 26;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    // Shout text.
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = '#101828';
    ctx.lineWidth = 7;
    ctx.font = FONT.display(58);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(pn.label, 0, 6);
    ctx.fillText(pn.label, 0, 6);
    // Bold frame.
    ctx.strokeStyle = '#101828';
    ctx.lineWidth = 8;
    ctx.strokeRect(-pn.w / 2, -pn.h / 2, pn.w, pn.h);
    ctx.restore();
  }
  // Bottom shout bar.
  ctx.fillStyle = '#E11D48';
  ctx.fillRect(0, H - 92, W, 92);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#101828';
  ctx.lineWidth = 6;
  ctx.font = FONT.display(48);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const shout = `${s.shooter.name} — TENDANGAN PETIR!`;
  ctx.strokeText(shout, W / 2, H - 46);
  ctx.fillText(shout, W / 2, H - 46);
}
