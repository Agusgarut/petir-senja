// PETIR SENJA — fonts.js
// One job: the game's type system. Five open-licensed (SIL OFL)
// faces, vendored under game/vendor/fonts/ and loaded only from
// local relative paths — zero network at runtime. Every canvas text
// in the game uses one of these five, so the whole game reads as one
// dramatic action-sports anime/manga voice:
//   display — Bangers: the loud screamers (titles, GOOOL!, DUAR!, S+)
//   stencil — Black Ops One: the sharp HUD (teams, score, PETIR gauge)
//   mono    — Share Tech Mono: the match clock, digits never jump
//   dialog  — Comic Neue Bold: hand-lettered speech bubbles
//   sans    — Archivo Black: action bar, tags, buttons, small labels
// The @font-face declarations live in style.css; this file waits for
// the faces and gives every drawer one shared outlined-text helper,
// so a screamer is always a thick black outline + loud fill + glow —
// and one heavy-mono helper, so the monospace clock can be bold even
// though Share Tech Mono ships in a single weight.

export const FONT = {
  display: (px) => `${px}px Bangers, 'Arial Black', sans-serif`,
  stencil: (px) => `${px}px 'Black Ops One', 'Arial Black', sans-serif`,
  mono: (px) => `${px}px 'Share Tech Mono', monospace`,
  dialog: (px) => `700 ${px}px 'Comic Neue', 'Comic Sans MS', sans-serif`,
  sans: (px) => `${px}px 'Archivo Black', 'Arial Black', sans-serif`,
};

// One load spec per face: what to load, what to check afterwards.
const SPECS = [
  ['16px Bangers', '16px Bangers'],
  ['16px "Black Ops One"', '16px "Black Ops One"'],
  ['16px "Share Tech Mono"', '16px "Share Tech Mono"'],
  ['700 16px "Comic Neue"', '700 16px "Comic Neue"'],
  ['16px "Archivo Black"', '16px "Archivo Black"'],
];

export function loadFonts() {
  // Resolves true when every face checks out, false on timeout — a
  // slow or missing face must never hang the game; the fallbacks in
  // FONT still render, just in a plainer voice.
  const loads = SPECS.map(([spec]) => document.fonts.load(spec).catch(() => false));
  return Promise.race([
    Promise.all(loads).then(() => {
      const ok = SPECS.every(([, check]) => {
        try { return document.fonts.check(check); } catch (e) { return false; }
      });
      window.__fontsReady = ok;
      return ok;
    }),
    new Promise((resolve) => setTimeout(() => resolve(false), 3000)),
  ]);
}

// --- shared text helpers ----------------------------------------------------

// One outlined line: thick ink stroke first, loud fill on top. Round
// joins keep the outline smooth around Bangers' comic letterforms.
// The caller owns textAlign / textBaseline; this only sets the font.
export function outlinedText(ctx, text, x, y, font, fill, stroke, lw) {
  ctx.font = font;
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  if (stroke && lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

// A screamer: outlined text plus a hot glow behind it, for the goal
// banner, the DUAR! burst and the full-time header.
export function screamText(ctx, text, x, y, font, fill, lw, glowColor) {
  ctx.save();
  if (glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 24;
  }
  outlinedText(ctx, text, x, y, font, fill, '#101828', lw);
  ctx.restore();
}

// Heavy mono text: Share Tech Mono ships in one weight only, so a bold
// clock is faked — an outer outline in the outline colour, then a thick
// stroke in the FILL colour before the fill itself. The fill-colour
// stroke fattens every stem by a couple of pixels, so the digits read
// as heavy as the stencil score beside them, and the font stays
// monospace, so the digits never jump. The caller owns textAlign /
// textBaseline; this only sets the font.
export function heavyMono(ctx, text, x, y, font, fill, outline, outlineLw) {
  ctx.font = font;
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  if (outline && outlineLw > 0) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = outlineLw;
    ctx.strokeText(text, x, y);
  }
  ctx.strokeStyle = fill;
  ctx.lineWidth = 3;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}
