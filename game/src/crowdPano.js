// PETIR SENJA — crowdPano.js
// One job: the stadium crowd as real people, not dots. The generated
// crowd panorama (game/assets/crowd.png, already loaded by art.js)
// is cropped to its people band and tiled onto planes that hug the
// three visible stand slopes, so the broadcast view reads as a packed
// stadium. The old instanced dot crowd stays in stage3d.js as a
// fallback for the one case this cannot run: the panorama image
// failing to load. Nothing here touches gameplay — it is pure scenery.

import * as THREE from '../vendor/three.module.min.js';
import { ART } from './art.js';

// The panorama is 2736x912. Its rows: night sky and floodlight towers
// at the top (~0-230px), the packed crowd with flags and SECTION
// banners (~230-830px), a grey wall and a pitch strip at the bottom
// (~830-912px). For a tileable stand band we keep only the crowd
// rows, so no floodlight tower or pitch strip repeats across the stand.
const CROP = { y0: 230, y1: 830 };
const PLANE_H = 20; // the visible slope is ~20 units long, top to bottom

function crowdBandTexture() {
  const img = ART.crowd;
  if (!img) return null;
  const cnv = document.createElement('canvas');
  cnv.width = 2048;
  cnv.height = 448;
  const g = cnv.getContext('2d');
  g.drawImage(img, 0, CROP.y0, img.naturalWidth, CROP.y1 - CROP.y0, 0, 0, cnv.width, cnv.height);
  const tex = new THREE.CanvasTexture(cnv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// One tile of the band, repeated horizontally. The crop is ~4.6:1, so a
// plane 190 wide and 20 tall repeats twice (95x20 per tile, ~4.8:1)
// and a 140-wide end plane repeats one and a half times.
function bandMaterial(baseTex, repeatX) {
  const tex = baseTex.clone();
  tex.repeat.set(repeatX, 1);
  tex.needsUpdate = true;
  return new THREE.MeshBasicMaterial({ map: tex });
}

// The stand slopes, measured from the same geometry buildStands makes:
// the north slope runs from (z=-38, y=11) up to (z=-57, y=17.3), the
// end slopes mirror it. Each plane hugs its slope (tilted 0.32 rad,
// top leaning away from the pitch) and sits 0.7 units proud of the
// surface so it never z-fights with the stand box behind it.
function northPlane(mat) {
  const geo = new THREE.PlaneGeometry(190, PLANE_H);
  geo.rotateX(-0.32);
  const mesh = new THREE.Mesh(geo, mat);
  const base = new THREE.Vector3(0, 14.34, -46.98);
  mesh.position.copy(base);
  return { mesh, base, normal: new THREE.Vector3(0, 0.315, 0.949) };
}

// A second band on the FRONT face of the north stand box — the wall
// facing the broadcast camera. The slope band alone reads as one thin
// strip of people above a big dark wall; this band fills the wall
// itself, so the north stand reads as a packed two-tier crowd. The
// face leans over the pitch (the box is tilted 0.32 rad), so the plane
// tilts the same way and sits 0.7 units proud of the surface.
function northFrontPlane(mat) {
  const geo = new THREE.PlaneGeometry(190, 9);
  geo.rotateX(0.32);
  const mesh = new THREE.Mesh(geo, mat);
  const base = new THREE.Vector3(0, 3.63, -39.84);
  mesh.position.copy(base);
  return { mesh, base, normal: new THREE.Vector3(0, -0.315, 0.949) };
}

function eastPlane(mat) {
  const geo = new THREE.PlaneGeometry(140, PLANE_H);
  geo.rotateY(-Math.PI / 2);
  geo.rotateZ(-0.32);
  const mesh = new THREE.Mesh(geo, mat);
  const base = new THREE.Vector3(78.34, 14.37, 0);
  mesh.position.copy(base);
  return { mesh, base, normal: new THREE.Vector3(-0.949, 0.315, 0) };
}

function westPlane(mat) {
  const geo = new THREE.PlaneGeometry(140, PLANE_H);
  geo.rotateY(Math.PI / 2);
  geo.rotateZ(0.32);
  const mesh = new THREE.Mesh(geo, mat);
  const base = new THREE.Vector3(-78.34, 14.37, 0);
  mesh.position.copy(base);
  return { mesh, base, normal: new THREE.Vector3(0.949, 0.315, 0) };
}

// Build the three pano planes and add them to the scene. Returns null
// when the panorama image is not loaded, so the caller can fall back
// to the dot crowd instead of showing bare stands.
export function buildCrowdPano(scene) {
  const baseTex = crowdBandTexture();
  if (!baseTex) return null;
  const group = new THREE.Group();
  const planes = [
    northPlane(bandMaterial(baseTex, 2)),
    northFrontPlane(bandMaterial(baseTex, 4.6)),
    eastPlane(bandMaterial(baseTex, 1.5)),
    westPlane(bandMaterial(baseTex, 1.5)),
  ];
  for (const p of planes) group.add(p.mesh);
  scene.add(group);
  return { pano: true, group, planes };
}

// The crowd reacts: on a goal the whole band bounces along its slope
// normal, during a special it ripples, otherwise it barely breathes.
// Frozen screenshot frames never advance the clock, so the band holds
// still there — the texture does the work in a still.
export function bobCrowdPano(pano, crowd, t) {
  if (!pano || !pano.planes) return;
  const energy = crowd.energy ?? 0.25;
  const cheer = crowd.mood > 0.3 ? Math.abs(Math.sin(t * 7)) * 0.9 * energy : 0;
  const ripple = crowd.wave > 0 ? Math.abs(Math.sin(t * 9)) * 0.8 * crowd.wave : 0;
  const idle = 0.04 * Math.sin(t * 2);
  const bob = cheer + ripple + idle;
  for (const p of pano.planes) {
    p.mesh.position.set(
      p.base.x + p.normal.x * bob,
      p.base.y + p.normal.y * bob,
      p.base.z + p.normal.z * bob,
    );
  }
}
