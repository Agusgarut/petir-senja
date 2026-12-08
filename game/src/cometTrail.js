// PETIR SENJA — cometTrail.js
// One job: the ball's speed trail as something a screenshot can
// actually see. The v9 ghosts were six pale dots that barely
// registered; a comet is seven stretched gold ellipsoids, each one
// longer along the direction of travel than across it, brightest and
// fattest at the ball and fading to a pale tail. Additive blending
// makes them glow against the grass instead of washing out. They
// live in the ball group, so they follow it exactly, and they only
// show while the ball really flies; in a frozen preset the seeded
// trail history makes them show without any physics running. v11:
// the ghosts stretch to bridge the gap between trail points and
// their thickness follows the ball's size, so the smaller v11 ball
// keeps a continuous streak instead of a dotted line.

import * as THREE from '../vendor/three.module.min.js';

const COMETS = 7;

export function makeCometTrail(parent) {
  const ghosts = [];
  for (let i = 0; i < COMETS; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(1.0, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xFFD23F,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    m.visible = false;
    parent.add(m);
    ghosts.push(m);
  }
  return ghosts;
}

// Place the comets on the trail's recent points. localPts is an array
// of up to seven local {x, y, z} points, newest first (index 0 sits
// closest to the ball); a null entry hides that comet. show is false
// while the ball is slow or standing still, so a dribbled ball
// leaves no trail behind it. sizeScale follows the ball's visual
// radius (1.0 at v11's live size): the trail stays proportional to
// the ball instead of dwarfing it the way the v10 ghosts would at
// v11's size. Each comet STRETCHES to bridge the gap to its
// neighbour, so the streak stays continuous whether the points are
// a frame apart in live play or seeded wide in a frozen preset —
// the v10 ghosts had a fixed length, which left gaps once the ball
// shrank. The head is a long gold streak, the tail a short pale puff.
export function syncCometTrail(ghosts, localPts, show, sizeScale) {
  const ts = sizeScale || 1;
  // Flight direction in local space: newest point minus oldest
  // visible one, flattened to the ground plane. The comets stretch
  // along it; when there is no usable direction they stay round.
  let dx = 0, dz = 0;
  if (show) {
    const first = localPts[0];
    let last = null;
    for (let i = localPts.length - 1; i >= 0; i--) {
      if (localPts[i]) { last = localPts[i]; break; }
    }
    if (first && last && (first !== last)) {
      dx = first.x - last.x;
      dz = first.z - last.z;
    }
  }
  const len = Math.hypot(dx, dz);
  const ang = len > 0.01 ? Math.atan2(-dz, dx) : 0;
  for (let i = 0; i < ghosts.length; i++) {
    const gh = ghosts[i];
    const p = show ? localPts[i] : null;
    if (!p) { gh.visible = false; continue; }
    gh.visible = true;
    gh.position.set(p.x, p.y, p.z);
    // Length bridges the gap to the next point (1.15x so neighbours
    // overlap), never shorter than the ball is wide; thickness
    // follows the ball. Long near the ball, short at the tail; gold
    // head, pale tail.
    let gap = 0;
    const next = localPts[i + 1];
    const prev = i > 0 ? localPts[i - 1] : null;
    if (next) gap = Math.hypot(p.x - next.x, p.z - next.z);
    else if (prev) gap = Math.hypot(p.x - prev.x, p.z - prev.z);
    const stretch = Math.max(gap * 1.15, 2.2 * ts);
    const f = 1 - i / ghosts.length; // 1 at the ball, ~0.14 at the tail
    gh.rotation.y = ang;
    gh.scale.set(stretch, (0.85 - i * 0.05) * ts, (0.85 - i * 0.05) * ts);
    gh.material.opacity = 0.95 * f + 0.08;
    const warm = i < 2 ? 0xFFD23F : i < 4 ? 0xFFE98A : 0xFFF6DB;
    gh.material.color.setHex(warm);
  }
}
