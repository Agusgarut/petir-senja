// PETIR SENJA — ballGhosts.js
// One job: the ball's speed trail, as something a screenshot can
// actually see. The old trail was a 1px THREE.Line — hairline-thin at
// screenshot scale, and invisible in frozen preset frames because the
// ball's trail history was empty there. These are six fading ghost
// balls strung behind the real ball: gold near the ball, pale at the
// tail, each smaller than the last. They live in the ball group, so
// they follow it exactly, and they only show while the ball flies.

import * as THREE from '../vendor/three.module.min.js';

const GHOSTS = 6;

export function makeGhostTrail(parent) {
  const ghosts = [];
  for (let i = 0; i < GHOSTS; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 12, 10),
      new THREE.MeshBasicMaterial({
        color: i < 2 ? 0xFFD23F : 0xFFF6DB,
        transparent: true, opacity: 0.8, depthWrite: false,
      }),
    );
    m.visible = false;
    parent.add(m);
    ghosts.push(m);
  }
  return ghosts;
}

// Place the ghosts on the trail's recent points. localPts is an array
// of up to six local {x, y, z} points, newest first (index 0 sits
// closest to the ball); a null entry hides that ghost. show is false
// while the ball is slow or standing still, so a dribbled ball leaves
// no trail behind it.
export function syncGhostTrail(ghosts, localPts, show) {
  for (let i = 0; i < ghosts.length; i++) {
    const g = ghosts[i];
    const p = show ? localPts[i] : null;
    if (!p) { g.visible = false; continue; }
    g.visible = true;
    g.position.set(p.x, p.y, p.z);
    const f = 1 - i / ghosts.length; // 1 at the ball, ~0.17 at the tail
    g.material.opacity = 0.8 * f + 0.08;
    g.scale.setScalar(1 - i * 0.11);
  }
}
