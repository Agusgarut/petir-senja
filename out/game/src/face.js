// PETIR SENJA — face.js
// One job: original anime characters drawn with canvas paths — a face
// factory, a mid-kick striker figure and a diving keeper. Every line is
// drawn by this code; no image is ever loaded. FAJAR and his teammates
// are our own originals: spiky hair, big eyes, determined expressions,
// cel shading. The style is inspired by dramatic sports anime, the
// geometry is ours.

const INK = '#101828';
const SKIN = '#F7C29B';
const SKIN_SHADE = '#E0A878';
const HAIR = '#241611';
const HAIR_HI = '#8A5A2B';

// A determined anime face. (cx, cy) is the face centre, s is the face
// height in px. expr: 'shout' | 'grin' | 'calm' | 'fierce'.
// palette: { kit, trim } — kit colours the shoulders, trim the headband.
export function drawAnimeFace(ctx, cx, cy, s, expr, palette) {
  const kit = (palette && palette.kit) || '#E8532F';
  const trim = (palette && palette.trim) || '#FFD23F';
  ctx.save();
  ctx.translate(cx, cy);

  // Shoulders + neck under the chin.
  ctx.fillStyle = kit;
  ctx.beginPath();
  ctx.moveTo(-0.52 * s, 0.86 * s);
  ctx.quadraticCurveTo(-0.5 * s, 0.42 * s, -0.26 * s, 0.4 * s);
  ctx.lineTo(0.26 * s, 0.4 * s);
  ctx.quadraticCurveTo(0.5 * s, 0.42 * s, 0.52 * s, 0.86 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, 0.03 * s);
  ctx.stroke();
  // Gold collar stripe.
  ctx.strokeStyle = trim;
  ctx.lineWidth = Math.max(2, 0.045 * s);
  ctx.beginPath();
  ctx.moveTo(-0.3 * s, 0.52 * s);
  ctx.quadraticCurveTo(0, 0.62 * s, 0.3 * s, 0.52 * s);
  ctx.stroke();

  ctx.fillStyle = SKIN;
  ctx.fillRect(-0.09 * s, 0.3 * s, 0.18 * s, 0.16 * s); // neck

  // Face: rounded jaw tapering to a soft chin point.
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.moveTo(-0.4 * s, -0.12 * s);
  ctx.quadraticCurveTo(-0.42 * s, 0.16 * s, -0.24 * s, 0.34 * s);
  ctx.quadraticCurveTo(-0.1 * s, 0.46 * s, 0, 0.46 * s);
  ctx.quadraticCurveTo(0.1 * s, 0.46 * s, 0.24 * s, 0.34 * s);
  ctx.quadraticCurveTo(0.42 * s, 0.16 * s, 0.4 * s, -0.12 * s);
  ctx.quadraticCurveTo(0.38 * s, -0.3 * s, 0, -0.32 * s);
  ctx.quadraticCurveTo(-0.38 * s, -0.3 * s, -0.4 * s, -0.12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, 0.028 * s);
  ctx.stroke();

  // Cel shade: one flat shadow patch on the face's right side + under hair.
  ctx.fillStyle = SKIN_SHADE;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0.4 * s, -0.12 * s);
  ctx.quadraticCurveTo(0.42 * s, 0.16 * s, 0.24 * s, 0.34 * s);
  ctx.quadraticCurveTo(0.34 * s, 0.1 * s, 0.3 * s, -0.12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  drawHair(ctx, s);
  drawEyes(ctx, s, expr);
  drawMouth(ctx, s, expr);

  // Blush slashes on the cheeks.
  ctx.strokeStyle = '#E11D48';
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = Math.max(2, 0.02 * s);
  ctx.beginPath();
  ctx.moveTo(-0.32 * s, 0.2 * s); ctx.lineTo(-0.24 * s, 0.24 * s);
  ctx.moveTo(0.32 * s, 0.2 * s); ctx.lineTo(0.24 * s, 0.24 * s);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Gold headband across the forehead, knot tails on the right.
  ctx.fillStyle = trim;
  ctx.fillRect(-0.4 * s, -0.26 * s, 0.8 * s, 0.075 * s);
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, 0.018 * s);
  ctx.strokeRect(-0.4 * s, -0.26 * s, 0.8 * s, 0.075 * s);
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.moveTo(0.4 * s, -0.24 * s);
  ctx.lineTo(0.56 * s, -0.32 * s);
  ctx.lineTo(0.54 * s, -0.16 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Spiky hair: a back mass of long triangles over the crown, a fringe of
// short spikes over the forehead, two side locks. Highlights in amber.
function drawHair(ctx, s) {
  const spikes = [
    [-0.46, -0.1, -0.62, -0.34, -0.38, -0.3],
    [-0.38, -0.3, -0.44, -0.62, -0.2, -0.42],
    [-0.2, -0.42, -0.14, -0.72, 0.02, -0.44],
    [0.02, -0.44, 0.2, -0.7, 0.3, -0.4],
    [0.3, -0.4, 0.52, -0.58, 0.42, -0.28],
    [0.42, -0.28, 0.62, -0.3, 0.4, -0.08],
  ];
  ctx.fillStyle = HAIR;
  ctx.beginPath();
  ctx.moveTo(-0.42 * s, -0.1 * s);
  for (const [x1, y1, x2, y2, x3, y3] of spikes) {
    ctx.lineTo(x1 * s, y1 * s);
    ctx.lineTo(x2 * s, y2 * s);
    ctx.lineTo(x3 * s, y3 * s);
  }
  ctx.lineTo(0.4 * s, -0.1 * s);
  ctx.quadraticCurveTo(0.3 * s, -0.34 * s, 0, -0.34 * s);
  ctx.quadraticCurveTo(-0.3 * s, -0.34 * s, -0.42 * s, -0.1 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, 0.025 * s);
  ctx.stroke();
  // Fringe spikes over the forehead.
  ctx.fillStyle = HAIR;
  const fringe = [
    [-0.34, -0.3, -0.3, -0.08, -0.18, -0.28],
    [-0.16, -0.28, -0.08, -0.04, 0.02, -0.28],
    [0.04, -0.28, 0.14, -0.06, 0.22, -0.28],
    [0.24, -0.28, 0.34, -0.1, 0.36, -0.28],
  ];
  for (const [x1, y1, x2, y2, x3, y3] of fringe) {
    ctx.beginPath();
    ctx.moveTo(x1 * s, y1 * s);
    ctx.lineTo(x2 * s, y2 * s);
    ctx.lineTo(x3 * s, y3 * s);
    ctx.closePath();
    ctx.fill();
  }
  // Amber highlight strands on the crown.
  ctx.strokeStyle = HAIR_HI;
  ctx.lineWidth = Math.max(2, 0.03 * s);
  ctx.beginPath();
  ctx.moveTo(-0.3 * s, -0.5 * s); ctx.quadraticCurveTo(-0.16 * s, -0.62 * s, -0.02 * s, -0.52 * s);
  ctx.moveTo(0.08 * s, -0.56 * s); ctx.quadraticCurveTo(0.22 * s, -0.6 * s, 0.34 * s, -0.46 * s);
  ctx.stroke();
}

// Big eyes with thick upper lashes; eyebrows angle with the expression.
function drawEyes(ctx, s, expr) {
  const angry = expr === 'shout' || expr === 'fierce';
  for (const side of [-1, 1]) {
    const ex = side * 0.18 * s;
    const ey = 0.03 * s;
    // Sclera.
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 0.105 * s, 0.13 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.5, 0.018 * s);
    ctx.stroke();
    // Iris + pupil + highlights.
    ctx.fillStyle = '#5B2E12';
    ctx.beginPath();
    ctx.arc(ex, ey + 0.01 * s, 0.062 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#101828';
    ctx.beginPath();
    ctx.arc(ex, ey + 0.01 * s, 0.034 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 0.025 * s, ey - 0.035 * s, 0.02 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 0.03 * s, ey + 0.045 * s, 0.011 * s, 0, Math.PI * 2);
    ctx.fill();
    // Thick upper lash.
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2.5, 0.035 * s);
    ctx.beginPath();
    ctx.arc(ex, ey - 0.01 * s, 0.105 * s, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    // Eyebrow: angled down toward the nose when angry/determined.
    ctx.lineWidth = Math.max(3, 0.04 * s);
    ctx.beginPath();
    const inner = angry ? 0.1 * s : 0.07 * s;
    ctx.moveTo(ex - side * 0.1 * s, ey - 0.19 * s);
    ctx.lineTo(ex + side * 0.09 * s, ey - 0.19 * s + (angry ? inner : 0.02 * s));
    ctx.stroke();
  }
  // Tiny nose line.
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, 0.016 * s);
  ctx.beginPath();
  ctx.moveTo(0, 0.14 * s);
  ctx.lineTo(0.03 * s, 0.2 * s);
  ctx.stroke();
}

function drawMouth(ctx, s, expr) {
  const mx = 0, my = 0.3 * s;
  if (expr === 'shout') {
    // Open shout: dark mouth, white teeth on top, tongue below.
    ctx.fillStyle = '#7A1020';
    ctx.beginPath();
    ctx.ellipse(mx, my, 0.11 * s, 0.085 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2, 0.022 * s);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-0.085 * s, my - 0.07 * s, 0.17 * s, 0.035 * s);
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.ellipse(mx, my + 0.05 * s, 0.06 * s, 0.025 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === 'grin') {
    ctx.fillStyle = '#7A1020';
    ctx.beginPath();
    ctx.moveTo(-0.1 * s, my - 0.02 * s);
    ctx.quadraticCurveTo(0, my + 0.11 * s, 0.1 * s, my - 0.02 * s);
    ctx.quadraticCurveTo(0, my + 0.03 * s, -0.1 * s, my - 0.02 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2, 0.022 * s);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-0.08 * s, my - 0.018 * s, 0.16 * s, 0.03 * s);
  } else if (expr === 'fierce') {
    // Gritted teeth.
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-0.09 * s, my - 0.03 * s, 0.18 * s, 0.06 * s);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2, 0.02 * s);
    ctx.strokeRect(-0.09 * s, my - 0.03 * s, 0.18 * s, 0.06 * s);
    ctx.beginPath();
    for (let i = -1; i <= 1; i++) {
      ctx.moveTo(i * 0.045 * s, my - 0.03 * s);
      ctx.lineTo(i * 0.045 * s, my + 0.03 * s);
    }
    ctx.stroke();
  } else {
    // Calm: a small closed smile.
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2, 0.022 * s);
    ctx.beginPath();
    ctx.moveTo(-0.06 * s, my);
    ctx.quadraticCurveTo(0, my + 0.045 * s, 0.06 * s, my);
    ctx.stroke();
  }
}

// --- full-body figures ------------------------------------------------------

// A striker mid-kick, facing right. (x, y) is the ground point under the
// standing foot; h is the figure height in px. The kicking leg reaches
// toward +x where the ball flies; the standing leg plants, the torso
// twists back, the arms counter-balance. Kit from palette.
export function drawKickerFigure(ctx, x, y, h, palette) {
  const kit = (palette && palette.kit) || '#E8532F';
  const dark = (palette && palette.kitDark) || '#A92E12';
  const trim = (palette && palette.trim) || '#FFD23F';
  const s = h; // figure height
  ctx.save();
  ctx.translate(x, y);

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0.02 * s, 0.01 * s, 0.34 * s, 0.045 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const lw = (w) => Math.max(3, w * s);
  // Standing leg (left): hip -> knee (slightly bent forward) -> foot.
  drawLimb(ctx, -0.04 * s, -0.42 * s, -0.08 * s, -0.2 * s, -0.03 * s, 0, dark, lw(0.062));
  drawShoe(ctx, -0.03 * s, 0, 0.1 * s, '#101828');
  // Kicking leg (right): hip -> knee (bent high) -> foot extended to +x.
  drawLimb(ctx, 0.05 * s, -0.42 * s, 0.22 * s, -0.38 * s, 0.38 * s, -0.3 * s, dark, lw(0.062));
  drawShoe(ctx, 0.38 * s, -0.3 * s, 0.12 * s, '#101828');
  // Socks: gold bands on both shins.
  ctx.strokeStyle = trim;
  ctx.lineWidth = lw(0.03);
  ctx.beginPath();
  ctx.moveTo(-0.055 * s, -0.1 * s); ctx.lineTo(-0.035 * s, -0.06 * s);
  ctx.moveTo(0.29 * s, -0.32 * s); ctx.lineTo(0.36 * s, -0.3 * s);
  ctx.stroke();

  // Shorts: dark wedge around the hips.
  ctx.fillStyle = '#1F2937';
  ctx.beginPath();
  ctx.moveTo(-0.12 * s, -0.5 * s);
  ctx.lineTo(0.14 * s, -0.5 * s);
  ctx.lineTo(0.1 * s, -0.36 * s);
  ctx.lineTo(-0.08 * s, -0.36 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw(0.02);
  ctx.stroke();

  // Torso: orange kit, leaning back, twisted toward the kick. Slimmer
  // than the legs so the figure reads athletic, not blocky.
  ctx.fillStyle = kit;
  ctx.beginPath();
  ctx.moveTo(-0.11 * s, -0.5 * s);
  ctx.quadraticCurveTo(-0.17 * s, -0.68 * s, -0.08 * s, -0.76 * s);
  ctx.lineTo(0.1 * s, -0.78 * s);
  ctx.quadraticCurveTo(0.17 * s, -0.66 * s, 0.12 * s, -0.5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw(0.022);
  ctx.stroke();
  // Cel shade on the torso's right side + gold trim stripe.
  ctx.fillStyle = dark;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(0.05 * s, -0.77 * s);
  ctx.quadraticCurveTo(0.17 * s, -0.66 * s, 0.12 * s, -0.5 * s);
  ctx.lineTo(0.01 * s, -0.5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = trim;
  ctx.lineWidth = lw(0.028);
  ctx.beginPath();
  ctx.moveTo(-0.1 * s, -0.56 * s);
  ctx.lineTo(0.11 * s, -0.56 * s);
  ctx.stroke();
  // Kit number 9 on the chest.
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(0.13 * s)}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw(0.02);
  ctx.strokeText('9', -0.02 * s, -0.66 * s);
  ctx.fillText('9', -0.02 * s, -0.66 * s);

  // Arms: left arm thrown back, right arm swinging forward-down.
  drawLimb(ctx, -0.1 * s, -0.72 * s, -0.26 * s, -0.62 * s, -0.34 * s, -0.48 * s, SKIN, lw(0.055));
  drawLimb(ctx, 0.12 * s, -0.73 * s, 0.24 * s, -0.58 * s, 0.3 * s, -0.42 * s, SKIN, lw(0.055));
  // Sleeves (short orange caps at the shoulders).
  ctx.fillStyle = kit;
  ctx.beginPath(); ctx.arc(-0.11 * s, -0.71 * s, 0.055 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0.12 * s, -0.72 * s, 0.055 * s, 0, Math.PI * 2); ctx.fill();

  // Head: the anime face, tilted with the lean, shouting.
  ctx.save();
  ctx.translate(0.03 * s, -0.9 * s);
  ctx.rotate(-0.08);
  drawAnimeFace(ctx, 0, 0, 0.26 * s, 'shout', { kit, trim });
  ctx.restore();
  ctx.restore();
}

// A keeper diving toward +x, body horizontal, arms reaching for the ball.
// (x, y) is the body centre; h is the body length in px.
export function drawDivingKeeper(ctx, x, y, h, palette) {
  const kit = (palette && palette.kit) || '#22C55E';
  const trim = (palette && palette.trim) || '#FFFFFF';
  const s = h;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.12);
  const lw = (w) => Math.max(3, w * s);

  // Trailing legs (to the left), red socks, dark boots.
  drawLimb(ctx, -0.2 * s, 0.02 * s, -0.38 * s, 0.1 * s, -0.5 * s, 0.16 * s, '#1F2937', lw(0.07));
  drawLimb(ctx, -0.2 * s, -0.02 * s, -0.36 * s, -0.12 * s, -0.48 * s, -0.1 * s, '#1F2937', lw(0.07));
  drawShoe(ctx, -0.5 * s, 0.16 * s, 0.09 * s, '#101828');
  drawShoe(ctx, -0.48 * s, -0.1 * s, 0.09 * s, '#101828');
  ctx.strokeStyle = '#E11D48';
  ctx.lineWidth = lw(0.025);
  ctx.beginPath();
  ctx.moveTo(-0.42 * s, 0.12 * s); ctx.lineTo(-0.36 * s, 0.08 * s);
  ctx.moveTo(-0.4 * s, -0.1 * s); ctx.lineTo(-0.34 * s, -0.06 * s);
  ctx.stroke();

  // Torso: green keeper shirt, horizontal.
  ctx.fillStyle = kit;
  ctx.beginPath();
  ctx.moveTo(-0.24 * s, -0.09 * s);
  ctx.quadraticCurveTo(0, -0.14 * s, 0.22 * s, -0.08 * s);
  ctx.lineTo(0.24 * s, 0.06 * s);
  ctx.quadraticCurveTo(0, 0.12 * s, -0.24 * s, 0.07 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw(0.02);
  ctx.stroke();
  // Number 1 on the back.
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(0.11 * s)}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1', -0.02 * s, -0.01 * s);

  // Arms stretched forward (+x), white gloves open.
  drawLimb(ctx, 0.2 * s, -0.05 * s, 0.36 * s, -0.1 * s, 0.46 * s, -0.14 * s, SKIN, lw(0.06));
  drawLimb(ctx, 0.2 * s, 0.05 * s, 0.34 * s, 0.1 * s, 0.44 * s, 0.16 * s, SKIN, lw(0.06));
  for (const [gx, gy] of [[0.49 * s, -0.15 * s], [0.47 * s, 0.17 * s]]) {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(gx, gy, 0.055 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw(0.016);
    ctx.stroke();
  }

  // Head at the front, fierce and focused.
  ctx.save();
  ctx.translate(0.3 * s, -0.02 * s);
  ctx.rotate(0.1);
  drawAnimeFace(ctx, 0, 0, 0.2 * s, 'fierce', { kit, trim });
  ctx.restore();
  ctx.restore();
}

// A two-segment limb (shoulder->elbow->hand) as thick round-capped strokes.
function drawLimb(ctx, x1, y1, x2, y2, x3, y3, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();
}

// A simple boot: a dark wedge pointing +x.
function drawShoe(ctx, x, y, len, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 0.02 * len, -0.32 * len);
  ctx.lineTo(x + len, -0.1 * len);
  ctx.lineTo(x + len, 0.28 * len);
  ctx.lineTo(x - 0.02 * len, 0.32 * len);
  ctx.closePath();
  ctx.fill();
}
