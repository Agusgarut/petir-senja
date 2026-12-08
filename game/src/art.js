// PETIR SENJA — art.js
// One job: load the generated anime artwork (local files, zero network
// at runtime) and draw it into the game — faces, hero panels and the
// packed crowd panorama. The artwork is original, made for this game:
// FAJAR the teen striker with spiky black hair and a gold headband,
// his teammates, and RENO the keeper. Nothing here is traced from any
// existing character; the style is dramatic sports anime, the faces
// and figures are ours.

const FILES = {
  kicker: 'assets/kicker.png',
  faces: 'assets/faces.png',
  keeper: 'assets/keeper.png',
  crowd: 'assets/crowd.png',
};

export const ART = { kicker: null, faces: null, keeper: null, crowd: null };
export let artReady = false;

function loadOne(key) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { ART[key] = img; resolve(true); };
    img.onerror = () => resolve(false);
    img.src = FILES[key];
  });
}

export function loadArt() {
  // Resolves true when every image is in, false on timeout. The game
  // always starts either way; the cinema falls back to dark panels
  // when an image is missing, so a slow disk can never hang the game.
  return Promise.race([
    Promise.all(Object.keys(FILES).map(loadOne)).then((ok) => {
      artReady = ok.every(Boolean);
      return artReady;
    }),
    new Promise((resolve) => setTimeout(() => resolve(false), 4000)),
  ]);
}

// Draw an image cover-fitting a rectangle: centre-cropped, never
// stretched, so a wide hero shot fills a panel of any shape.
export function drawCover(ctx, img, dx, dy, dw, dh) {
  if (!img) return;
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const sa = iw / ih, da = dw / dh;
  let sw, sh, sx, sy;
  if (sa > da) { sh = ih; sw = ih * da; sx = (iw - sw) / 2; sy = 0; }
  else { sw = iw; sh = iw / da; sx = 0; sy = (ih - sh) / 2; }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

// --- faces ------------------------------------------------------------------
// The faces sheet is three square panels side by side (2736x912):
// shout | grin | calm. 'fierce' reuses the shout panel — it is the
// closest intense expression. Each panel is drawn with a small inset
// so its thin black border never bleeds into the portrait.
const FACE = { shout: 0, grin: 1, calm: 2, fierce: 0 };
const SHEET_W = 2736, SHEET_H = 912, PANEL = 912;

export function drawArtFace(ctx, cx, cy, s, expr) {
  const img = ART.faces;
  if (!img) return false;
  const idx = FACE[expr] ?? 0;
  const inset = 14;
  const sx = idx * PANEL + inset, sy = inset;
  const sw = PANEL - inset * 2, sh = SHEET_H - inset * 2;
  ctx.drawImage(img, sx, sy, sw, sh, cx - s / 2, cy - s / 2, s, s);
  return true;
}

// --- crowd ------------------------------------------------------------------
// The crowd panorama is a 3:1 stand shot; its bottom strip is pitch, so
// only the top 86% is used — the stands, the flags and the floodlights.
export function drawCrowdBand(ctx, x, y, w, h) {
  const img = ART.crowd;
  if (!img) return false;
  const sh = img.naturalHeight * 0.86;
  const sa = img.naturalWidth / sh, da = w / h;
  let sw, sx;
  if (sa > da) { sw = sh * da; sx = (img.naturalWidth - sw) / 2; }
  else { sw = img.naturalWidth; sx = 0; }
  ctx.drawImage(img, sx, 0, sw, sh, x, y, w, h);
  return true;
}

// A manga panel frame: thick white mat + ink outline around a rect.
export function framePanel(ctx, x, y, w, h) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
  ctx.strokeStyle = '#101828';
  ctx.lineWidth = 4;
  ctx.strokeRect(x - 6, y - 6, w + 12, h + 12);
}
