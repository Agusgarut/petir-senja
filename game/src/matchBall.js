// PETIR SENJA — matchBall.js
// One job: the match ball as a ball a screenshot can actually read.
// The v9 ball was a grey disc: a toon material whose shadow band
// (48) swallowed the white, and pentagon patches so small (13px on a
// 256px wrap) that none showed at screenshot size. v10 fixed the
// readability but overcorrected the size: radius 1.5, scaled 1.5x in
// the cover, landed a ball whose diameter was nearly the goal's
// height — bigger than the keeper's head. v11 puts it back to real
// proportion: radius 1.0 (the 2D physics ball is 0.9, so the visual
// now matches the rules instead of floating 1.7x over them), still
// white with FEW, BIG black pentagons, painted on a 512px wrap so a
// patch spans a quarter of the visible face, lit by nothing
// (MeshBasicMaterial) so the white stays white under the night
// lights. The ink rim gives the outline; the blob shadow and the
// comet trail live here too, so stage3d.js only syncs them.

import * as THREE from '../vendor/three.module.min.js';
import { makeCometTrail } from './cometTrail.js';

// The ball's own radius in world units. v10 was 1.5 — with the
// cover framing on top it landed ~40px across in the cover, nearly
// the goal's height. v11 is 1.0: a diameter about a fifth of a
// player's height in the cover framing (the cover scales it 0.75x,
// the players 1.6x), clearly a soccer ball and clearly smaller than
// the goal. A literal 1/8 would be a ~9px speck at this camera
// distance, so the ball keeps enough size to show its panels.
export const MATCH_BALL_R = 1.0;

// Debug report for the verify harness.
export const MATCH_BALL_DEBUG = {
  radius: MATCH_BALL_R,
  patches: 7,
  material: 'basic',
  trail: 'comet',
  trailGhosts: 7,
};

// The wrap: white with a soft bottom shade for roundness, then big
// black pentagons staggered across the face. A patch is 46px on a
// 512px wrap — about a quarter of the visible hemisphere — so any
// side of the ball shows one or two unmistakable black panels. The
// edge pair (0,128) / (512,128) is the same panel split by the wrap,
// so the seam never shows a half pentagon.
function matchBallTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, 512, 256);
  // Soft shade toward the bottom: roundness without a light.
  const shade = g.createLinearGradient(0, 0, 0, 256);
  shade.addColorStop(0, 'rgba(255,255,255,0)');
  shade.addColorStop(1, 'rgba(16,24,40,0.20)');
  g.fillStyle = shade;
  g.fillRect(0, 0, 512, 256);
  const patch = (cx, cy, r) => {
    g.fillStyle = '#101828';
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
  };
  patch(128, 64, 46);
  patch(384, 64, 46);
  patch(256, 128, 48);
  patch(64, 192, 46);
  patch(448, 192, 46);
  patch(0, 128, 46);
  patch(512, 128, 46);
  // Panel seams: short grey strokes joining the patches, so the
  // white reads as stitched panels instead of blank plastic.
  g.strokeStyle = 'rgba(100,116,139,0.55)';
  g.lineWidth = 3;
  const seam = (x1, y1, x2, y2) => {
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  };
  seam(128, 64, 256, 128);
  seam(384, 64, 256, 128);
  seam(256, 128, 64, 192);
  seam(256, 128, 448, 192);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeMatchBall() {
  const g = new THREE.Group();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(MATCH_BALL_R, 28, 20),
    new THREE.MeshBasicMaterial({ map: matchBallTexture() }),
  );
  ball.castShadow = true;
  // Ink rim: a slightly larger black copy, inside-out. The outline is
  // what separates the white ball from the white pitch lines.
  const shell = new THREE.Mesh(
    ball.geometry,
    new THREE.MeshBasicMaterial({ color: 0x101828, side: THREE.BackSide }),
  );
  shell.scale.setScalar(1.08);
  ball.add(shell);
  g.add(ball);
  // Blob shadow on the ground: shrinks and fades as the ball rises.
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(MATCH_BALL_R, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.03;
  g.add(blob);
  // Comet trail: stretched gold ghosts strung behind the ball. The
  // v9 ghosts were faint pale dots; a comet reads as speed even in a
  // frozen preset frame. v11 sizes the ghosts to the ball (they
  // stretch to bridge the gap between trail points, and their
  // thickness follows the ball's radius), so the smaller ball keeps
  // a continuous gold streak instead of a dotted line.
  const comet = makeCometTrail(g);
  g.userData.ball = ball;
  g.userData.blob = blob;
  g.userData.comet = comet;
  return g;
}
