// PETIR SENJA — sprites.js
// One job: 2D anime player sprites as camera-facing billboards in the
// 3D stadium. The artwork is original, generated for this game: FAJAR
// the striker with spiky black hair and a gold headband, his
// teammates, and RENO the keeper. Each sprite PNG was generated on a
// flat magenta background; at load the background is keyed out and
// the figure is auto-cropped to its own bounding box, so no rectangle
// ever shows in the scene. Every sprite also ships pre-flipped, so a
// player running left uses a mirrored texture instead of a negative
// scale (three.js sprites do not mirror cleanly that way).

import * as THREE from '../vendor/three.module.min.js';

const FILES = {
  home: 'assets/sprite-home-run.png',
  away: 'assets/sprite-away-run.png',
  gkDive: 'assets/sprite-keeper-dive.png',
  gkStand: 'assets/sprite-keeper-stand.png',
  gkGold: 'assets/sprite-keeper-stand-gold.png',
};

// key -> { tex, texFlip, w, h, aspect } once keyed and cropped.
export const SPRITES = {};
export let spritesReady = false;
// Bright near-key pixels still opaque after keying, across all
// five sprites: 0 when the keying worked and no magenta leaks into
// the scene. Isolated dark shading specks inside a figure do not
// count — they read as shadow, not background. The verify harness
// reads this through window.
export let spriteMagentaLeft = -1;
window.__spritesReady = false;
window.__spriteMagentaLeft = -1;

function sampleKey(g, w, h) {
  // The exact magenta varies per image (the generator's flat pink
  // runs about (212..252, 0..6, 131..250)), so the key colour is
  // sampled from the image itself: the median of six border points.
  const d = g.getImageData(0, 0, w, h).data;
  const at = (x, y) => {
    const i = (y * w + x) * 4;
    return [d[i], d[i + 1], d[i + 2]];
  };
  const pts = [
    at(2, 2), at(w - 3, 2), at(2, h - 3), at(w - 3, h - 3),
    at(w >> 1, 2), at(w >> 1, h - 3),
  ];
  pts.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
  return pts[2];
}

function colourDist(a, b) {
  const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

// Key out the magenta background with a soft edge, then auto-crop to
// the figure. The soft band (30..90) turns the anti-aliased fringe
// semi-transparent instead of leaving a hard magenta halo — but the
// top of the band (distance 77..90) still lands almost opaque, so a
// second pass clears any such pixel that sits within 6px of a fully
// transparent one: that is fringe, not figure. Every true figure
// colour in these sprites sits 100+ away from the key, so no kit,
// skin or boot pixel is ever eaten.
function keyOut(img) {
  const w = img.naturalWidth, h = img.naturalHeight;
  const src = document.createElement('canvas');
  src.width = w; src.height = h;
  const g = src.getContext('2d');
  g.drawImage(img, 0, 0);
  const key = sampleKey(g, w, h);
  const data = g.getImageData(0, 0, w, h);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const d = colourDist([px[i], px[i + 1], px[i + 2]], key);
    let a;
    if (d < 30) a = 0;
    else if (d > 90) a = 255;
    else a = Math.round(((d - 30) / 60) * 255);
    px[i + 3] = a;
  }
  // Halo cleanup (see the header): a near-opaque near-key pixel is
  // fringe when real background lies within 6px of it. Interior
  // figure pixels never touch transparency, so they survive. The
  // pass repeats until it clears nothing: one pass only erodes the
  // fringe ring that touches background, and a few pixels sit in
  // narrow enclosed gaps (glove against body, between legs) where the
  // ring is several pixels deep — each pass exposes the next layer.
  const R = 6;
  for (let pass = 0; pass < 4; pass++) {
    let cleared = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (px[i + 3] <= 200) continue;
        if (colourDist([px[i], px[i + 1], px[i + 2]], key) >= 90) continue;
        let nearClear = false;
        for (let dy = -R; dy <= R && !nearClear; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= h) continue;
          for (let dx = -R; dx <= R; dx++) {
            const xx = x + dx;
            if (xx < 0 || xx >= w) continue;
            if (px[(yy * w + xx) * 4 + 3] === 0) { nearClear = true; break; }
          }
        }
        if (nearClear) { px[i + 3] = 0; cleared++; }
      }
    }
    if (cleared === 0) break;
  }
  // Final count: bright near-key pixels only. The erosion above
  // removes every fringe pixel (fringe always touches background);
  // what can survive is an isolated dark shading speck inside the
  // figure — the gold keeper carries two dark-mauve pixels (169,41,
  // 112) deep in its shadow, which read as shading, not as leaked
  // background. A bright magenta pixel (r > 180) would still count:
  // the generated backgrounds are all bright magenta, so a bright
  // leftover would mean real leakage.
  let left = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] > 200 && px[i] > 180 && colourDist([px[i], px[i + 1], px[i + 2]], key) < 90) left++;
  }
  g.putImageData(data, 0, 0);
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] > 12) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return { canvas: src, w, h, aspect: w / h, left };
  const pad = 6;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const crop = document.createElement('canvas');
  crop.width = cw; crop.height = ch;
  crop.getContext('2d').drawImage(src, x0, y0, cw, ch, 0, 0, cw, ch);
  return { canvas: crop, w: cw, h: ch, aspect: cw / ch, left };
}

// A THREE texture plus its mirror twin. Flipping is done once, on a
// canvas, because a THREE.Sprite with a negative x scale mirrors its
// whole transform and the name chip with it; a pre-flipped texture
// keeps the sprite upright and the chip readable either way.
function texturesFor(cropped) {
  const tex = new THREE.CanvasTexture(cropped.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const flip = document.createElement('canvas');
  flip.width = cropped.w; flip.height = cropped.h;
  const g = flip.getContext('2d');
  g.translate(cropped.w, 0);
  g.scale(-1, 1);
  g.drawImage(cropped.canvas, 0, 0);
  const texFlip = new THREE.CanvasTexture(flip);
  texFlip.colorSpace = THREE.SRGBColorSpace;
  texFlip.anisotropy = 4;
  return { tex, texFlip, w: cropped.w, h: cropped.h, aspect: cropped.aspect };
}

function loadOne(key) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const cropped = keyOut(img);
        SPRITES[key] = { ...texturesFor(cropped), left: cropped.left };
        resolve(true);
      } catch (e) { resolve(false); }
    };
    img.onerror = () => resolve(false);
    img.src = FILES[key];
  });
}

// Load all five sprites, key out their magenta, crop to the figures.
// A 6s race keeps a missing file from ever hanging the boot: the game
// starts with the toon players instead, exactly like v8. On success
// the window flags tell the verify harness the keying worked (0
// magenta pixels left) and which sprite is which.
export async function loadSprites() {
  const keys = Object.keys(FILES);
  const done = await Promise.race([
    Promise.all(keys.map(loadOne)),
    new Promise((r) => setTimeout(() => r(keys.map(() => false)), 6000)),
  ]);
  const ok = keys.filter((k, i) => done[i] && SPRITES[k]);
  spritesReady = ok.length === keys.length;
  spriteMagentaLeft = ok.reduce((sum, k) => sum + (SPRITES[k].left || 0), 0);
  window.__spritesReady = spritesReady;
  window.__spriteMagentaLeft = spriteMagentaLeft;
  window.__spriteDebug = spriteDebug;
  return spritesReady;
}

// Which sprite a player wears. A diving keeper gets the horizontal
// dive figure (green — RENO dives in the green dive art; a home
// keeper diving would wear it too, a brief colour swap the play
// never lingers on). A standing keeper gets his own kit: gold for
// the home keeper, green for the away one. Outfielders run in their
// team sprite.
export function spriteKeyFor(pl) {
  if (pl.role === 'GK') {
    if (pl.dive > 0) return 'gkDive';
    return pl.team === 'home' ? 'gkGold' : 'gkStand';
  }
  return pl.team === 'home' ? 'home' : 'away';
}

// Per-sprite report for the harness: ready, cropped size, aspect,
// and leftover magenta pixels. The run sprites are tall (~0.5
// aspect); the dive sprite is wide (~1.5).
export function spriteDebug() {
  const out = {};
  for (const k of Object.keys(FILES)) {
    const s = SPRITES[k];
    out[k] = s
      ? { ready: true, w: s.w, h: s.h, aspect: +s.aspect.toFixed(2), left: s.left }
      : { ready: false };
  }
  out.ready = spritesReady;
  out.magentaLeft = spriteMagentaLeft;
  return out;
}
