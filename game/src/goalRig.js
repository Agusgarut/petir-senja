// PETIR SENJA — goalRig.js
// One job: the two goals as solid, readable structures. The v9 goals
// read as thin wireframe rectangles: 0.32-radius posts and a faint
// 2px mesh that vanished into the grass. This rig makes them read at
// screenshot scale — thick white posts and crossbar with ink rims, a
// dense bright net weave, and a dark interior so the net box has real
// depth. The net hangs OUTWARD, behind the goal line (v9 hung it
// inward, into the pitch, so a shot visibly crossed the back net
// before the goal registered). The keeper still stands in front of
// the mouth, untouched. Positions, mouth size and net depth come
// from config.js, so the rules never see this file.

import * as THREE from '../vendor/three.module.min.js';
import { PITCH, GOAL } from './config.js';

const S = 0.1; // 2D pitch pixels -> world units, same as stage3d.js
const PITCH_W = PITCH.w * S; // 114
const MOUTH_HALF = GOAL.half * S; // 6.2
const NET_DEPTH = GOAL.depth * S; // 2.6
// v11: the crossbar sits at 1.4x a live player's height (players
// stand 5.0 tall), so it towers over the keeper instead of brushing
// his hair — v10's 3.6 was shorter than the players, which is why
// the goal read as a toy. The mouth stays at the 2D scoring width
// (±6.2): widening it past the rules would let balls visually enter
// the net without scoring, and past the painted six-yard box (±7.4),
// which would look wrong to anyone who knows soccer. So the rig is
// 12.4 wide x 7.0 tall (1.77:1) instead of regulation 3:1 — tall
// enough to read as a real goal, narrow enough to stay honest with
// the rules and the lines. In the cover framing stage3d.js scales
// the whole rig 1.6x like the players, so the ratio holds there too
// (crossbar 11.2 vs an 8.0-tall player).
const GOAL_H = 7.0;

// v10 dimensions: posts you can actually see from the broadcast
// camera. A 0.55 radius reads ~10px thick at screenshot scale; the
// v9 0.32 posts were hairlines.
const POST_R = 0.55;
const INK = 0x101828;

// Debug report for the verify harness: what the rig actually built.
export const GOAL_RIG_DEBUG = {
  postRadius: POST_R,
  netCellPx: 10,
  netLinePx: 4,
  netOpacity: 0.9,
  depthPanel: true,
  netBehindLine: true,
  goalHeight: GOAL_H,
  mouthHalf: MOUTH_HALF,
  mouthWidth: MOUTH_HALF * 2,
  widthHeightRatio: (MOUTH_HALF * 2) / GOAL_H,
};

// Hard three-band cel gradient, local to this module so the rig does
// not depend on stage3d.js internals.
function rigGradient() {
  const steps = new Uint8Array([48, 140, 255]);
  const tex = new THREE.DataTexture(steps, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}
const GRADIENT = rigGradient();

function rigToon(color) {
  return new THREE.MeshToonMaterial({ color, gradientMap: GRADIENT });
}

// Inverted-hull ink rim: a slightly larger black copy, inside-out,
// so the silhouette pops against the grass and the net.
function inkHull(mesh, scale) {
  const shell = new THREE.Mesh(
    mesh.geometry,
    new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }),
  );
  shell.scale.setScalar(scale);
  mesh.add(shell);
  return shell;
}

// One fresh net-weave texture. The weave is a dense grid — 10px
// cells, 4px lines, near-white — so the mesh reads as a mesh instead
// of a smudge. rx/ry repeat the weave so the cells stay square on
// each face (the back is wide, the sides are shallow).
function netWeave(rx, ry) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 128);
  g.strokeStyle = 'rgba(255,255,255,0.95)';
  g.lineWidth = 4;
  for (let x = 0; x <= 256; x += 10) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke();
  }
  for (let y = 0; y <= 128; y += 10) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  return tex;
}

// A weave sized to the face it covers, so the cells stay square when
// the goal changes height: the canvas holds 25.6 cells across and
// 12.8 down, and a cell reads ~0.34 world units on the pitch. v10
// hard-coded the repeats for a 3.6-tall goal; at 7.0 the cells would
// have stretched twice as tall as wide.
const NET_CELL = 0.34;
function netMatFor(w, h) {
  return new THREE.MeshBasicMaterial({
    map: netWeave(w / (25.6 * NET_CELL), h / (12.8 * NET_CELL)),
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

// Build one goal. side -1: home goal at the left end (x = -57);
// +1: away goal at the right. The net hangs outward, behind the
// goal line: the mouth faces the pitch, the box opens away from it.
export function buildGoalRig(scene, side) {
  const g = new THREE.Group();
  const gx = side * PITCH_W / 2;
  const dir = side; // outward, away from the pitch
  const postMat = rigToon('#FFFFFF');
  const postGeo = new THREE.CylinderGeometry(POST_R, POST_R, GOAL_H, 12);
  for (const z of [-MOUTH_HALF, MOUTH_HALF]) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(0, GOAL_H / 2, z);
    post.castShadow = true;
    inkHull(post, 1.18);
    g.add(post);
  }
  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(POST_R, POST_R, MOUTH_HALF * 2, 12),
    postMat,
  );
  bar.rotation.x = Math.PI / 2;
  bar.position.set(0, GOAL_H, 0);
  bar.castShadow = true;
  inkHull(bar, 1.18);
  g.add(bar);

  // Net: back + roof + two sides, one dense weave each, each sized
  // to its own face so the cells stay square.
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(MOUTH_HALF * 2, GOAL_H),
    netMatFor(MOUTH_HALF * 2, GOAL_H),
  );
  back.position.set(dir * NET_DEPTH, GOAL_H / 2, 0);
  back.rotation.y = Math.PI / 2;
  g.add(back);
  const roof = new THREE.Mesh(
    new THREE.PlaneGeometry(NET_DEPTH, MOUTH_HALF * 2),
    netMatFor(NET_DEPTH, MOUTH_HALF * 2),
  );
  roof.rotation.x = -Math.PI / 2;
  roof.position.set(dir * NET_DEPTH / 2, GOAL_H, 0);
  g.add(roof);
  for (const z of [-MOUTH_HALF, MOUTH_HALF]) {
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(NET_DEPTH, GOAL_H),
      netMatFor(NET_DEPTH, GOAL_H),
    );
    wall.position.set(dir * NET_DEPTH / 2, GOAL_H / 2, z);
    g.add(wall);
  }
  // Dark interior: a navy panel just behind the back net, so the box
  // reads as a shaded 3D volume instead of a flat frame. It sits
  // outside the mouth's sightline to the keeper, who stands in front
  // of the goal line and stays silhouetted against it.
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(MOUTH_HALF * 2 - 0.4, GOAL_H - 0.3),
    new THREE.MeshBasicMaterial({
      color: 0x0B1E3A, transparent: true, opacity: 0.45,
      side: THREE.DoubleSide, depthWrite: false,
    }),
  );
  shade.position.set(dir * (NET_DEPTH + 0.05), GOAL_H / 2 - 0.05, 0);
  shade.rotation.y = Math.PI / 2;
  g.add(shade);

  g.position.x = gx;
  scene.add(g);
  return g;
}
