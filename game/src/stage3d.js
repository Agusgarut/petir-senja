// PETIR SENJA — stage3d.js
// One job: the 3D cel-shaded anime stadium. A three.js scene that only
// READS game state — every rule lives in main.js, ai.js and ball.js.
// Toon materials with stepped shading bands, bold ink outlines, a low
// broadcast camera, a striped pitch, goals with nets, low-poly players,
// a night stadium with stands, crowd, floodlights and ad boards.
// The 2D HUD, manga overlays and banners are drawn on a separate overlay
// canvas by hud.js / special.js, on top of this scene.

import * as THREE from '../vendor/three.module.min.js';
import {
  PITCH, GOAL_Y, TEAMS, TUNE, attackingGoalX,
} from './config.js';
import { flightOpacity } from './matchFx.js';
import { FONT } from './fonts.js';
import { tr } from './i18n.js';
import { ART } from './art.js';
import { buildCrowdPano, bobCrowdPano } from './crowdPano.js';
import { buildGoalRig, GOAL_RIG_DEBUG } from './goalRig.js';
import { makeMatchBall, MATCH_BALL_R, MATCH_BALL_DEBUG } from './matchBall.js';
import { syncCometTrail } from './cometTrail.js';
import {
  RUN_FRAME_COUNT, spritesReady, spriteArtFor, spriteKeyFor,
} from './sprites.js';

// 2D pitch pixels -> world units. The 2D pitch is 1140 x 560 px centred on
// (640, 390); the world pitch is 114 x 56 units centred on the origin.
const S = 0.1;
const toX = (px) => (px - 640) * S;
const toZ = (py) => (py - GOAL_Y) * S;
const PITCH_W = PITCH.w * S; // 114
const PITCH_D = PITCH.h * S; // 56

const INK = 0x101828;
const PALETTE = ['#F43F5E', '#F59E0B', '#38BDF8', '#A78BFA', '#FDE68A', '#F8FAFC', '#34D399'];

// --- toon shading -----------------------------------------------------------

function steppedGradient() {
  // Three hard bands — deep shadow, flat mid, hot highlight — so the
  // cel shading reads as poster-flat bands at screenshot scale, not a
  // soft gradient. The shadow band starts darker than v5's, and the
  // mid band is wider, so lit and shaded faces separate hard.
  const steps = new Uint8Array([48, 140, 255]);
  const tex = new THREE.DataTexture(steps, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}
const GRADIENT = steppedGradient();

function toon(color, extra) {
  return new THREE.MeshToonMaterial({
    color, gradientMap: GRADIENT, ...(extra || {}),
  });
}

// Bold ink outline from the hard edges of a mesh. Spheres get an inverted
// hull instead (see rimmed()), because a sphere has no hard edges.
function inkEdges(mesh, color) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, 28);
  const lines = new THREE.LineSegments(
    edges, new THREE.LineBasicMaterial({ color: color ?? INK }),
  );
  mesh.add(lines);
  return lines;
}

// Dark rim around a smooth mesh: a slightly larger black copy, inside-out.
function rimmed(mesh, scale) {
  const shell = new THREE.Mesh(
    mesh.geometry,
    new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }),
  );
  shell.scale.setScalar(scale || 1.07);
  mesh.add(shell);
  return shell;
}

// --- canvas textures --------------------------------------------------------

function textTexture(draw, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// A player name + number chip, always facing the camera (sprite).
function nameChipTexture(name, num, kit) {
  return textTexture((g, w, h) => {
    g.fillStyle = 'rgba(11,30,58,0.88)';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#FFFFFF';
    g.lineWidth = 4;
    g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = kit;
    g.beginPath(); g.arc(34, h / 2, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#FFFFFF';
    g.font = FONT.sans(26);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(num), 34, h / 2 + 1);
    g.font = FONT.sans(30);
    g.textAlign = 'left';
    g.fillText(name, 66, h / 2 + 1);
  }, 256, 64);
}

function boardTexture(word, bg, fg) {
  return textTexture((g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.font = FONT.stencil(44);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(word, w / 2, h / 2 + 2);
  }, 512, 72);
}

// The pitch skin: mow stripes plus every line the game needs, painted once.
function pitchTexture() {
  return textTexture((g, w, h) => {
    const sx = w / PITCH.w, sy = h / PITCH.h;
    const X = (px) => (px - PITCH.x) * sx;
    const Y = (py) => (py - PITCH.y) * sy;
    // Broadcast-bright turf even under the night sky: two clean greens
    // with enough separation to read as mowing bands from the wide
    // camera, and markings thick enough to survive screenshot scale.
    g.fillStyle = '#3DBB5C';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2FA84F';
    for (let i = 0; i < 10; i += 2) g.fillRect((i * w) / 10, 0, w / 10, h);
    g.strokeStyle = '#FFFFFF';
    g.fillStyle = '#FFFFFF';
    g.lineWidth = 5;
    g.strokeRect(X(PITCH.x), Y(PITCH.y), PITCH.w * sx, PITCH.h * sy);
    // Halfway line, centre circle and spot.
    g.beginPath();
    g.moveTo(X(PITCH.x + PITCH.w / 2), Y(PITCH.y));
    g.lineTo(X(PITCH.x + PITCH.w / 2), Y(PITCH.y + PITCH.h));
    g.stroke();
    g.beginPath(); g.arc(X(PITCH.x + PITCH.w / 2), Y(GOAL_Y), 78 * sx, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(X(PITCH.x + PITCH.w / 2), Y(GOAL_Y), 5, 0, Math.PI * 2); g.fill();
    // Boxes, six-yard boxes, penalty spots and corner arcs, both ends.
    for (const side of [0, 1]) {
      const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
      const dir = side === 0 ? 1 : -1;
      g.strokeRect(Math.min(X(gx), X(gx + dir * 150)), Y(GOAL_Y - 130), 150 * sx, 260 * sy);
      g.strokeRect(Math.min(X(gx), X(gx + dir * 62)), Y(GOAL_Y - 74), 62 * sx, 148 * sy);
      g.beginPath(); g.arc(X(gx + dir * 104), Y(GOAL_Y), 5, 0, Math.PI * 2); g.fill();
      for (const cy of [PITCH.y, PITCH.y + PITCH.h]) {
        g.beginPath();
        g.arc(X(gx), Y(cy), 18 * sx, side === 0 ? (cy === PITCH.y ? 0 : -Math.PI / 2) : (cy === PITCH.y ? Math.PI / 2 : Math.PI), Math.PI / 2);
        g.stroke();
      }
    }
  }, 1024, 512);
}

// --- stadium ----------------------------------------------------------------

function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildGround(scene) {
  // Apron kept tight around the pitch (v3): the low broadcast camera
  // already fills the frame, a wide dark apron only reads as dead space.
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(PITCH_W + 16, PITCH_D + 16),
    toon('#2E9E4F'),
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.08;
  apron.receiveShadow = true;
  scene.add(apron);

  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(PITCH_W, PITCH_D),
    new THREE.MeshToonMaterial({ map: pitchTexture(), gradientMap: GRADIENT }),
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.receiveShadow = true;
  scene.add(pitch);
}

function buildStands(scene) {
  // Lighter navy so the crowd dots pop against the terrace at night.
  const standMat = toon('#2E4A75');
  const mkStand = (w, d, x, z, tiltX, tiltZ) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, 15, d), standMat);
    s.position.set(x, 7, z);
    if (tiltX) s.rotation.x = tiltX;
    if (tiltZ) s.rotation.z = tiltZ;
    s.receiveShadow = true;
    scene.add(s);
    return s;
  };
  // Long stands behind each touchline, end stands behind each goal.
  mkStand(PITCH_W + 84, 20, 0, -(PITCH_D / 2 + 22), 0.32, 0);
  mkStand(PITCH_W + 84, 20, 0, PITCH_D / 2 + 22, -0.32, 0);
  mkStand(20, PITCH_D + 84, -(PITCH_W / 2 + 22), 0, 0, -0.32);
  mkStand(20, PITCH_D + 84, PITCH_W / 2 + 22, 0, 0, 0.32);
}

function buildCrowd(scene) {
  // One instanced mesh of seat dots sitting ON the four slopes, colours
  // from the same seven-colour crowd palette as the 2D stands had. The
  // dots are flat bright (unlit) so they read as a crowd even at night,
  // and they sit on the slope surface: the stand top rises away from the
  // pitch, so a dot's height follows its depth (y = 12.6 + 0.332 * depth).
  // v3: more dots, bigger, deeper up the slope, and a centre bias so the
  // middle of each stand reads as packed, not just the corners.
  const COUNT = 2400;
  const geo = new THREE.BoxGeometry(2.0, 2.0, 2.0);
  const mat = new THREE.MeshBasicMaterial({});
  const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const rnd = mulberry(20261208);
  const spots = [];
  const col = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    const edge = Math.floor(rnd() * 4); // 0 north, 1 south, 2 west, 3 east
    // 40% of the crowd sits near the middle of its stand.
    const along = rnd() < 0.4
      ? (rnd() - 0.5) * (PITCH_W + 60) * 0.45
      : (rnd() - 0.5) * (PITCH_W + 60);
    const depth = rnd() * 9; // how far up the slope, 0..9
    const y = 12.6 + 0.332 * depth;
    let x, z;
    if (edge === 0) { x = along; z = -(PITCH_D / 2 + 13) - depth; }
    else if (edge === 1) { x = along; z = PITCH_D / 2 + 13 + depth; }
    else if (edge === 2) { x = -(PITCH_W / 2 + 13) - depth; z = (rnd() - 0.5) * (PITCH_D + 60); }
    else { x = PITCH_W / 2 + 13 + depth; z = (rnd() - 0.5) * (PITCH_D + 60); }
    spots.push({ x, y, z, ph: rnd() * Math.PI * 2, sp: 2 + rnd() * 3 });
    mesh.setColorAt(i, col.set(PALETTE[Math.floor(rnd() * PALETTE.length)]));
  }
  mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false;
  scene.add(mesh);
  return { mesh, spots };
}

function buildFloodlights(scene) {
  // Corner towers on the apron, low enough that the heads read inside
  // the frame from the broadcast cameras; shafts made visible.
  const poleMat = toon('#1F2937');
  const headMat = new THREE.MeshBasicMaterial({ color: '#FFF7D6' });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 18, 8), poleMat);
      pole.position.set(sx * 58, 9, sz * 30);
      scene.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, 1.4), headMat);
      head.position.set(sx * 58, 19, sz * 30);
      head.lookAt(0, 0, 0);
      scene.add(head);
      // A soft shaft of light toward the pitch.
      const shaft = new THREE.Mesh(
        new THREE.ConeGeometry(12, 30, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xFFF2CC, transparent: true, opacity: 0.14,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        }),
      );
      shaft.position.set(sx * 38, 10, sz * 20);
      shaft.lookAt(0, 0, 0);
      shaft.rotateX(Math.PI / 2);
      scene.add(shaft);
    }
  }
}

// Ad-board styles: background + foreground per board slot. The WORDS
// come from the strings table, so the toggle re-words the one board
// that translates ('TENDANGAN PETIR' / 'LIGHTNING SHOT'); the brand
// boards (PETIR SENJA, ELANG SENJA, BADAI BIRU) are the same in both
// languages. Board meshes are kept with their slot index so a
// language switch can repaint just their textures.
const BOARD_STYLE = [
  ['#E11D48', '#FFFFFF'],
  ['#F59E0B', '#101828'],
  ['#0B1E3A', '#FFD23F'],
  ['#2563EB', '#FFFFFF'],
  ['#0F766E', '#FFFFFF'],
];
const boardMeshes = [];

function buildBoards(scene) {
  const words = tr('board');
  const geo = new THREE.BoxGeometry(22, 2.3, 0.4);
  let i = 0;
  // A continuous coloured board run behind the far touchline. The near
  // side stays open because the action bar owns that edge of frame.
  for (const x of [-48, -24, 0, 24, 48]) {
    const [bg, fg] = BOARD_STYLE[i % BOARD_STYLE.length];
    const board = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: boardTexture(words[i % words.length], bg, fg) }));
    board.position.set(x, 1.15, -(PITCH_D / 2 + 2.4));
    scene.add(board);
    boardMeshes.push({ mesh: board, idx: i });
    i++;
  }
}

// Repaint the ad boards in the current language. Called on a language
// switch: the old texture is disposed and a fresh one is painted from
// the strings table. Nothing else in the 3D scene holds text — name
// chips and chest numbers are proper names and numbers.
export function refreshBoardTexts() {
  if (!boardMeshes.length) return;
  const words = tr('board');
  for (const { mesh, idx } of boardMeshes) {
    const [bg, fg] = BOARD_STYLE[idx % BOARD_STYLE.length];
    const old = mesh.material.map;
    mesh.material.map = boardTexture(words[idx % words.length], bg, fg);
    mesh.material.needsUpdate = true;
    if (old) old.dispose();
  }
}

function buildStars(scene) {
  const n = 260;
  const pos = new Float32Array(n * 3);
  const rnd = mulberry(77);
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2;
    const e = 0.25 + rnd() * 1.1;
    const r = 230;
    pos[i * 3] = Math.cos(a) * Math.cos(e) * r;
    pos[i * 3 + 1] = Math.sin(e) * r * 0.7 + 8;
    pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xFFFFFF, size: 1.4, sizeAttenuation: false, fog: false })));
}

// --- players and ball -------------------------------------------------------

function makeToonPlayer(pl) {
  const team = TEAMS[pl.team];
  const keeper = pl.role === 'GK';
  const kit = keeper ? team.keeperKit : team.kit;
  const dark = keeper ? '#15803D' : team.kitDark;
  const g = new THREE.Group();
  const kitMat = toon(kit);
  const darkMat = toon(dark);
  const skinMat = toon('#F2C29B');

  // Legs (they swing when the player runs).
  const legGeo = new THREE.BoxGeometry(0.62, 1.5, 0.62);
  const legL = new THREE.Mesh(legGeo, darkMat);
  legL.position.set(-0.42, 0.75, 0);
  const legR = new THREE.Mesh(legGeo, darkMat);
  legR.position.set(0.42, 0.75, 0);
  legL.castShadow = legR.castShadow = true;
  inkEdges(legL); inkEdges(legR);
  // Thick ink rims on the limbs too (v6): the edge lines alone read
  // as 1px hairlines at screenshot scale; the hull shell is what
  // makes the silhouette pop against the grass.
  rimmed(legL, 1.18); rimmed(legR, 1.18);
  g.add(legL, legR);

  // Torso, flat kit with a darker lower half painted on the front.
  const torso = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.9, 1.15), kitMat);
  torso.position.y = 2.45;
  torso.castShadow = true;
  inkEdges(torso);
  rimmed(torso, 1.08);
  g.add(torso);
  const shade = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.85, 1.17), darkMat);
  shade.position.y = 1.95;
  g.add(shade);
  // Kit number on the chest, facing the player's front (+z local).
  const numTex = textTexture((c, w, h) => {
    c.fillStyle = '#FFFFFF';
    c.font = FONT.sans(64);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.strokeStyle = '#101828'; c.lineWidth = 8;
    c.strokeText(String(pl.num), w / 2, h / 2);
    c.fillText(String(pl.num), w / 2, h / 2);
  }, 96, 96);
  const num = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.MeshBasicMaterial({ map: numTex, transparent: true }),
  );
  num.position.set(0, 2.6, 0.6);
  g.add(num);

  // Arms, swinging against the legs.
  const armGeo = new THREE.BoxGeometry(0.5, 1.5, 0.5);
  const armL = new THREE.Mesh(armGeo, kitMat);
  armL.position.set(-1.28, 2.5, 0);
  const armR = new THREE.Mesh(armGeo, kitMat);
  armR.position.set(1.28, 2.5, 0);
  armL.castShadow = armR.castShadow = true;
  inkEdges(armL); inkEdges(armR);
  rimmed(armL, 1.18); rimmed(armR, 1.18);
  g.add(armL, armR);

  // Head: skin sphere, dark hair cap, trim headband.
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.78, 18, 14), skinMat);
  head.position.y = 4.05;
  head.castShadow = true;
  rimmed(head, 1.13);
  g.add(head);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.82, 18, 12),
    toon('#101828'),
  );
  hair.scale.set(1, 0.62, 1);
  hair.position.set(0, 4.42, -0.12);
  g.add(hair);
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 1.5), toon(team.trim));
  band.position.y = 4.32;
  g.add(band);

  // Name + number chip floating above the head, always facing the camera.
  const chip = new THREE.Sprite(new THREE.SpriteMaterial({
    map: nameChipTexture(pl.name, pl.num, kit), transparent: true, depthWrite: false,
  }));
  chip.scale.set(7.2, 1.8, 1);
  chip.position.y = 5.6;
  g.add(chip);

  g.userData.parts = { legL, legR, armL, armR, torso, head, chip };
  g.userData.walk = Math.random() * Math.PI * 2;
  return g;
}

// --- 2D anime sprite players -------------------------------------------------
// v9: the match-view players are camera-facing billboards carrying the
// generated anime art, not the low-poly block figures. A sprite always
// faces the camera (THREE.Sprite), so the figure reads from the low
// broadcast angle; a soft blob shadow and the name chip stay exactly
// where the toon players had them, and the group scale still follows
// the cover framing. The sprite is flipped by swapping to its
// pre-mirrored texture, never by a negative scale.

// Standing height in world units; the width follows the figure's own
// aspect so a tall run pose stays narrow and the wide dive pose stays
// flat. A diving keeper lies down: wide and low instead of tall.
const SPRITE_H = 5.0;
const SPRITE_W_MAX = 6.2;

function makeSpritePlayer(pl) {
  const team = TEAMS[pl.team];
  const kit = pl.role === 'GK' ? team.keeperKit : team.kit;
  const g = new THREE.Group();
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: null, transparent: true, depthWrite: false,
  }));
  spr.center.set(0.5, 0);
  g.add(spr);
  // Blob shadow under the feet, same look as the ball's blob.
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 20),
    new THREE.MeshBasicMaterial({ color: 0x052E16, transparent: true, opacity: 0.44, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.03;
  blob.scale.set(1.35, 0.9, 1);
  g.add(blob);
  const chip = new THREE.Sprite(new THREE.SpriteMaterial({
    map: nameChipTexture(pl.name, pl.num, kit), transparent: true, depthWrite: false,
  }));
  chip.scale.set(7.2, 1.8, 1);
  chip.position.y = 5.6;
  g.add(chip);
  g.userData.isSprite = true;
  g.userData.parts = { spr, chip };
  g.userData.spriteKey = '';
  // Run-cycle state: distance covered selects the generated stride
  // frame, so sprinting cycles the legs faster than jogging and a
  // standing player can settle into the ready pose. The random start
  // offset stops a whole team stepping in unison.
  g.userData.stride = {
    distance: Math.random() * 204,
    frame: 0,
    lx: null,
    ly: null,
  };
  return g;
}

// Per-frame sprite sync: pick the art for this player's job, flip it
// by texture choice, size it from its aspect, and keep the chip
// counter-scaled in the cover framing like the toon branch does.
function syncSpritePlayer(g, pl, ps, state) {
  const { spr, chip } = g.userData.parts;
  const stride = g.userData.stride;
  const spd = Math.hypot(pl.vx, pl.vy);
  const stagedRun = Number.isFinite(pl.runFrame);
  const moving = pl.role !== 'GK' && (spd > 28 || stagedRun);
  if (pl.role !== 'GK' && stride.lx !== null && !stagedRun) {
    const covered = Math.hypot(pl.x - stride.lx, pl.y - stride.ly);
    // Clamp the step so a kickoff teleport cannot spin the cycle.
    stride.distance += Math.min(covered, 30);
  }
  stride.lx = pl.x;
  stride.ly = pl.y;
  stride.frame = stagedRun
    ? ((pl.runFrame % RUN_FRAME_COUNT) + RUN_FRAME_COUNT) % RUN_FRAME_COUNT
    : Math.floor(stride.distance / 34) % RUN_FRAME_COUNT;
  const key = spriteKeyFor(pl, stride.frame, moving);
  const art = spriteArtFor(pl, stride.frame, moving);
  if (!art) return;
  const diving = pl.role === 'GK' && pl.dive > 0;
  // Face the run direction; idle players face their attacking end. A
  // diving keeper faces the dive target instead.
  let faceLeft;
  if (diving) {
    const tx = pl.diveTX ?? pl.diveX ?? pl.x;
    faceLeft = tx < pl.x;
  } else if (moving && Math.abs(pl.vx) > 8) {
    faceLeft = pl.vx < 0;
  } else {
    faceLeft = pl.face < 0;
  }
  spr.material.map = faceLeft ? art.texFlip : art.tex;
  spr.material.needsUpdate = true;
  const baseW = Math.min(SPRITE_W_MAX, SPRITE_H * art.aspect);
  const celebrating = !!pl.celebrate && pl.role !== 'GK';
  if (diving) {
    spr.scale.set(SPRITE_W_MAX, SPRITE_W_MAX / art.aspect, 1);
  } else if (celebrating) {
    // The scorer reads bigger in the low goal camera: same FAJAR art,
    // lifted and enlarged for the beat, name chip still attached.
    spr.scale.set(baseW * 1.14, SPRITE_H * 1.14, 1);
  } else {
    spr.scale.set(baseW, SPRITE_H, 1);
  }
  // The generated frames do the leg work now. Only a whisper of
  // flight height remains, tied to the two extended-stride frames;
  // there is no squash-and-stretch pretending a frozen pose is a
  // cycle. The blob shadow stays pinned to the turf.
  const flight = moving && (stride.frame === 0 || stride.frame === 3);
  const celebBounce = celebrating
    ? 0.34 + Math.abs(Math.sin((state ? state.time : 0) * 7)) * 0.42
    : 0;
  spr.position.y = celebrating ? celebBounce : flight ? 0.05 : 0;
  // Run lean: the figure tilts forward into its run, so even a frozen
  // frame reads as motion in a direction. Live players lean from
  // their velocity; a staged preset (frozen, vx = 0) leans from the
  // explicit pl.lean the preset sets (-0.12 leans right, +0.12 leans
  // left). Keepers never lean — the stand pose is front-facing and
  // the dive is already horizontal. The sprite pivots on its feet
  // (center 0.5, 0), so the lean reads as a forward pitch, not a spin.
  let lean = 0;
  if (!diving && pl.role !== 'GK') {
    if (celebrating) {
      lean = (pl.face < 0 ? 1 : -1) * 0.07;
    } else if (moving && spd > 28) {
      lean = (pl.vx < 0 ? 1 : -1) * Math.min(0.11, spd * 0.00045);
    } else if (pl.lean) {
      lean = pl.lean;
    }
  }
  spr.material.rotation = lean;
  const chipBoost = celebrating ? 1.22 : 1;
  chip.scale.set((7.2 * chipBoost) / ps, (1.8 * chipBoost) / ps, 1);
  chip.position.y = diving ? 3.2 : celebrating ? 6.7 : 5.6;
  g.userData.spriteKey = key;
}

// --- match presentation overlays --------------------------------------------
// Tactics made visible in the still frame: a white/gold ring under the
// carrier, dotted arcs for passes and shots, a dashed aim guide in the
// final third, and yellow arrows for teammates making off-ball runs.

function flatRing(radius, tube, color, opacity) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, tube, 8, 40),
    new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.14;
  return ring;
}

function dotTrail(count, radius, color) {
  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(radius, 10, 8);
  for (let i = 0; i < count; i++) {
    const dot = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.95, depthWrite: false,
    }));
    group.add(dot);
  }
  group.visible = false;
  return group;
}

function buildPresentation(scene) {
  const carrierOuter = flatRing(2.55, 0.17, 0xFFFFFF, 0.96);
  const carrierInner = flatRing(1.95, 0.11, 0xFFD23F, 0.96);
  const target = flatRing(1.65, 0.15, 0xFFFFFF, 0.95);
  const flightDots = dotTrail(20, 0.22, 0xFFFFFF);
  const aimDots = dotTrail(16, 0.16, 0x7DD3FC);
  const runArrows = [];
  for (let i = 0; i < 3; i++) {
    const arrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0.25, 0),
      6.5,
      0xFFD23F,
      2.0,
      1.25,
    );
    arrow.visible = false;
    runArrows.push(arrow);
    scene.add(arrow);
  }
  scene.add(carrierOuter, carrierInner, target, flightDots, aimDots);
  return {
    carrierOuter, carrierInner, target, flightDots, aimDots, runArrows,
  };
}

function placeArc(group, fromX, fromY, toX2, toY2, lift, opacity) {
  const dots = group.children;
  group.visible = opacity > 0.02;
  if (!group.visible) return;
  const midX = (fromX + toX2) / 2;
  const midY = (fromY + toY2) / 2;
  for (let i = 0; i < dots.length; i++) {
    const p = dots.length === 1 ? 0 : i / (dots.length - 1);
    const q = 1 - p;
    const x = q * q * fromX + 2 * q * p * midX + p * p * toX2;
    const y = q * q * fromY + 2 * q * p * midY + p * p * toY2;
    const h = 0.35 + Math.sin(p * Math.PI) * lift;
    dots[i].position.set(toX(x), h, toZ(y));
    dots[i].material.opacity = opacity * (0.45 + 0.55 * p);
    const s = 0.75 + p * 0.55;
    dots[i].scale.setScalar(s);
  }
}

function syncPresentation(state) {
  const fx = stage.presentation;
  if (!fx) return;
  const { ball } = state;
  const carrier = ball.owner;
  const showCarrier = !!carrier && state.phase === 'play' && !state.ceremony;
  fx.carrierOuter.visible = showCarrier;
  fx.carrierInner.visible = showCarrier;
  if (showCarrier) {
    const pulse = 1 + Math.sin(state.time * 6) * 0.05;
    for (const ring of [fx.carrierOuter, fx.carrierInner]) {
      ring.position.set(toX(ball.x), 0.14, toZ(ball.y));
      ring.scale.setScalar(pulse);
    }
  }

  const flight = state.flightFx;
  const fOpacity = flightOpacity(flight);
  if (flight && fOpacity > 0) {
    const lift = flight.kind === 'pass' ? 1.15 : 3.4;
    placeArc(
      fx.flightDots,
      flight.fromX, flight.fromY,
      flight.targetX, flight.targetY,
      lift, fOpacity,
    );
    fx.flightDots.children.forEach((dot) => {
      dot.material.color.set(flight.kind === 'pass' ? 0xFFFFFF : 0xFFD23F);
    });
    fx.target.visible = true;
    fx.target.position.set(toX(flight.targetX), 0.16, toZ(flight.targetY));
    fx.target.material.opacity = fOpacity;
    fx.target.scale.setScalar(1 + Math.sin(state.time * 9) * 0.08);
  } else {
    fx.flightDots.visible = false;
    fx.target.visible = false;
  }

  // Aim guide: only when the controlled carrier is close enough that a
  // shot is a real option. It points at the far side of the mouth from
  // his lane, so it reads as a chosen corner, not a centre magnet.
  const pl = state.controlled;
  const gx = attackingGoalX(state.half, 'home');
  const inRange = pl && ball.owner === pl && state.phase === 'play'
    && !state.ceremony && !flight
    && Math.hypot(gx - pl.x, GOAL_Y - pl.y) < 390;
  if (inRange) {
    const aimY = GOAL_Y + (pl.y < GOAL_Y ? 42 : -42);
    placeArc(fx.aimDots, ball.x, ball.y, gx, aimY, 0.55, 0.82);
    fx.target.visible = true;
    fx.target.position.set(toX(gx), 0.16, toZ(aimY));
    fx.target.material.opacity = 0.9;
    fx.target.scale.setScalar(0.82);
  } else {
    fx.aimDots.visible = false;
  }

  // Off-ball run arrows for the two fastest home support runners.
  const homeAttacking = (carrier && carrier.team === 'home')
    || (flight && flight.team === 'home');
  const runners = state.phase === 'play' && homeAttacking
    ? state.players
      .filter((p) => p.team === 'home' && p.role !== 'GK' && p !== carrier)
      .map((p) => ({ p, speed: Math.hypot(p.vx, p.vy) }))
      .filter((r) => r.speed > 92)
      .sort((a, b) => b.speed - a.speed)
      .slice(0, fx.runArrows.length)
    : [];
  fx.runArrows.forEach((arrow, i) => {
    const run = runners[i];
    arrow.visible = !!run;
    if (!run) return;
    const dir = new THREE.Vector3(run.p.vx * S, 0, run.p.vy * S).normalize();
    arrow.position.set(
      toX(run.p.x) + dir.x * 3.2,
      0.28,
      toZ(run.p.y) + dir.z * 3.2,
    );
    arrow.setDirection(dir);
    arrow.setLength(5.2 + run.speed * 0.012, 1.9, 1.2);
  });
  window.__presentationDebug = () => ({
    carrierRing: fx.carrierOuter.visible,
    flightArc: fx.flightDots.visible,
    aimGuide: fx.aimDots.visible,
    runArrows: fx.runArrows.filter((a) => a.visible).length,
    targetRing: fx.target.visible,
  });
}

// --- stage: init + per-frame sync -------------------------------------------

let stage = null;

export function initStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(1280, 720, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x12345F);
  scene.fog = new THREE.Fog(0x12345F, 190, 380);

  // Close broadcast camera: low and near, so the cel shading, the kits
  // and the players actually read at screenshot size. The wide framing
  // survives for the cover/goal/fulltime presets via state.camWide.
  const camera = new THREE.PerspectiveCamera(47, 1280 / 720, 0.1, 600);
  camera.position.set(0, 58, 68);
  camera.lookAt(0, 0, -2);

  // Warm key light with shadows + cool sky fill, anime poster contrast.
  // Stronger key than v5 so the three toon bands separate hard.
  const hemi = new THREE.HemisphereLight(0xBFE3FF, 0x2E7D46, 1.08);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xFFF2CC, 2.15);
  sun.position.set(45, 85, 35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -75;
  sun.shadow.camera.right = 75;
  sun.shadow.camera.top = 45;
  sun.shadow.camera.bottom = -45;
  sun.shadow.camera.far = 260;
  sun.shadow.bias = -0.002;
  scene.add(sun);

  buildGround(scene);
  const goalRigs = [buildGoalRig(scene, -1), buildGoalRig(scene, 1)];
  window.__goalRig = GOAL_RIG_DEBUG;
  buildStands(scene);
  // The stands wear the crowd panorama now: real people, flags and
  // banners instead of the coloured dots, which read as confetti at
  // screenshot scale. The dots survive only as a fallback for the one
  // case the panorama cannot load.
  const pano = buildCrowdPano(scene);
  const crowd = pano || buildCrowd(scene);
  window.__panoReady = !!pano;
  buildFloodlights(scene);
  buildBoards(scene);
  buildStars(scene);

  // Gold ring + marker for the player you drive.
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.9, 0.14, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0xFFD23F }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.12;
  scene.add(ring);
  const marker = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 1.3, 4),
    new THREE.MeshBasicMaterial({ color: 0xFFD23F }),
  );
  marker.rotation.x = Math.PI;
  scene.add(marker);

  const presentation = buildPresentation(scene);
  const playerLayer = new THREE.Group();
  scene.add(playerLayer);
  const ballGroup = makeMatchBall();
  window.__matchBall = MATCH_BALL_DEBUG;
  scene.add(ballGroup);

  stage = {
    renderer, scene, camera, crowd, ring, marker, presentation,
    playerLayer, ballGroup,
    goalRigs, playerGroups: new Map(), lastPlayers: null,
    camX: 0, dummy: new THREE.Object3D(),
  };
  // Harness hook: the live stage, so the verify harness can project
  // world points to screen pixels and measure the proportions it
  // sees (ball vs player, crossbar vs keeper) instead of trusting
  // the constants. Same pattern as the other __ hooks.
  window.__stage3d = stage;
  // Harness hook: which art each player currently wears — 'toon' when
  // the sprite art did not load, otherwise the sprite key.
  window.__spriteKeys = () => Array.from(stage.playerGroups.values())
    .map((g) => g.userData.spriteKey || 'toon');
  window.__runDebug = () => Array.from(stage.playerGroups.entries())
    .map(([pl, g]) => ({
      name: pl.name,
      key: g.userData.spriteKey || 'toon',
      frame: g.userData.stride ? g.userData.stride.frame : null,
      distance: g.userData.stride ? Math.round(g.userData.stride.distance) : null,
      speed: Math.round(Math.hypot(pl.vx, pl.vy)),
    }));
  return stage;
}

function syncPlayers(state) {
  if (stage.lastPlayers !== state.players) {
    // A new match made new player objects: rebuild the layer. When
    // the sprite art loaded, the layer is billboards; otherwise it is
    // the toon figures, exactly like v8 — the game never depends on
    // the art loading.
    while (stage.playerLayer.children.length) {
      stage.playerLayer.remove(stage.playerLayer.children[0]);
    }
    stage.playerGroups = new Map();
    for (const pl of state.players) {
      const g = spritesReady ? makeSpritePlayer(pl) : makeToonPlayer(pl);
      stage.playerLayer.add(g);
      stage.playerGroups.set(pl, g);
    }
    stage.lastPlayers = state.players;
  }
  // Cover framing (camMode 'medium') pulls the camera back until the
  // whole pitch and both nets sit inside the frame, then scales the
  // groups 1.75x around their feet so the anime figures still read.
  // Name chips are counter-scaled. Live play and wide presets keep
  // scale 1: the 2D rules never see this, it is visual only.
  const ps = state.camMode === 'medium' ? 1.75 : 1;
  for (const pl of state.players) {
    const g = stage.playerGroups.get(pl);
    if (!g) continue;
    g.scale.setScalar(ps);
    g.position.set(toX(pl.x), 0, toZ(pl.y));
    if (g.userData.isSprite) {
      syncSpritePlayer(g, pl, ps, state);
      continue;
    }
    const { legL, legR, armL, armR, chip } = g.userData.parts;
    chip.scale.set(7.2 / ps, 1.8 / ps, 1);
    // Face the run direction; idle players face their attacking end.
    const moving = Math.hypot(pl.vx, pl.vy) > 12;
    if (moving) {
      g.rotation.y = Math.atan2(pl.vx * S, pl.vy * S);
      g.userData.walk += Math.hypot(pl.vx, pl.vy) * S * 0.055;
      const sw = Math.sin(g.userData.walk) * 0.5;
      legL.rotation.x = sw; legR.rotation.x = -sw;
      armL.rotation.x = -sw * 0.8; armR.rotation.x = sw * 0.8;
    } else {
      g.rotation.y = pl.face > 0 ? Math.PI / 2 : -Math.PI / 2;
      legL.rotation.x = 0; legR.rotation.x = 0;
      armL.rotation.x = 0; armR.rotation.x = 0;
    }
    // A diving keeper leans hard sideways, toward the dive target.
    if (pl.role === 'GK' && pl.dive > 0) {
      const dir = (pl.diveTY ?? pl.y) >= pl.y ? 1 : -1;
      g.rotation.x = dir * Math.min(1, pl.dive * 1.6) * 1.05;
    } else {
      g.rotation.x = 0;
    }
  }
}

function syncBall(state) {
  const { ball } = state;
  const g = stage.ballGroup;
  const h = Math.max(0, ball.z) * S;
  // Cover framing: v10 scaled the ball UP 1.5x with the players and
  // it landed bigger than the goal is tall. v11 scales it DOWN 0.75x
  // instead: visual radius 0.75 in the cover, diameter 1.5 against
  // an 8.0-tall player — about a fifth of a player's height, clearly
  // a soccer ball and clearly smaller than the goal. Live play keeps
  // scale 1 (visual radius 1.0, the same as the 2D physics ball).
  // The group's height is the scaled radius, so the ball rests ON
  // the grass instead of sinking into it (the v9 ball sat
  // half-buried in the cover).
  const bs = state.camMode === 'medium' ? 0.75 : 1;
  const restY = MATCH_BALL_R * bs;
  g.position.set(toX(ball.x), restY + h, toZ(ball.y));
  g.userData.ball.scale.setScalar(bs);
  // Rolling rotation from actual ground travel: the axis is
  // perpendicular to the ball's world-space movement and the angle
  // is distance over radius, so a dribble touch, a pass and a rocket
  // all turn the panels at the speed the ball is really travelling.
  const roll = g.userData.roll || { x: ball.x, y: ball.y };
  const dx = (ball.x - roll.x) * S;
  const dz = (ball.y - roll.y) * S;
  const travel = Math.hypot(dx, dz);
  if (travel > 0.0001 && ball.z <= 1) {
    const axis = new THREE.Vector3(dz / travel, 0, -dx / travel);
    const turn = new THREE.Quaternion().setFromAxisAngle(
      axis,
      travel / Math.max(0.2, MATCH_BALL_R * bs),
    );
    g.userData.ball.quaternion.premultiply(turn);
  }
  g.userData.roll = { x: ball.x, y: ball.y };
  // Blob shadow: smaller and fainter the higher the ball flies. It is a
  // child of the ball group, so its position is local to the ball.
  const shrink = Math.max(0.45, 1 - h / 9);
  g.userData.blob.scale.setScalar(shrink * bs);
  g.userData.blob.material.opacity = 0.35 * shrink;
  g.userData.blob.position.set(0, 0.03 - (restY + h), 0);
  // Comet trail: the ball's recent positions, newest first, as local
  // points. Older points sit lower (the ball rose since it was there),
  // so the trail reads as a rising shot. Shown only while the ball
  // really flies; in a frozen preset the seeded trail history makes it
  // show without any physics running.
  const speed = Math.hypot(ball.vx, ball.vy);
  const pts = ball.trail || [];
  const local = [];
  const drop = 1 + h * 0.6 - (restY + h);
  for (let i = 0; i < 7; i++) {
    const p = pts[pts.length - 1 - i];
    if (p && speed > 240) {
      local.push({
        x: toX(p.x) - toX(ball.x),
        y: drop * (i / 6),
        z: toZ(p.y) - toZ(ball.y),
      });
    } else {
      local.push(null);
    }
  }
  // Trail size follows the ball's visual radius (v10's ghosts were
  // sized for a 2.25-radius ball and would dwarf the v11 ball).
  const trailScale = (MATCH_BALL_R * bs) / 2.25;
  syncCometTrail(g.userData.comet, local, speed > 240, trailScale);
}

function syncCrowd(state) {
  const { crowd } = state;
  const t = crowd.t || 0;
  // The panorama band bounces as one piece on goals and specials; the
  // dot fallback keeps its old per-dot jump.
  if (stage.crowd.pano) {
    bobCrowdPano(stage.crowd, crowd, t);
    return;
  }
  const { mesh, spots } = stage.crowd;
  const d = stage.dummy;
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    let dy = Math.sin(t * s.sp + s.ph) * 0.35 * crowd.energy;
    if (crowd.mood === 1) dy -= Math.abs(Math.sin(t * 7 + s.ph)) * 1.5 * crowd.energy;
    if (crowd.mood === -1) dy += 0.5;
    if (crowd.wave > 0) dy -= Math.abs(Math.sin(s.x * 0.03 - t * 9)) * 1.7 * crowd.wave;
    d.position.set(s.x, s.y + dy, s.z);
    d.rotation.set(0, 0, 0);
    d.scale.setScalar(1);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

function syncGoals(state) {
  // The cover framing scales the players 1.75x; the goal rigs scale
  // with them, so the crossbar stays 1.4x a player's height in every
  // framing. The group origin sits on the goal line, so scaling never
  // moves the posts off the line — only mouth, net depth and height
  // grow around it.
  const ps = state.camMode === 'medium' ? 1.75 : 1;
  for (const rig of stage.goalRigs) rig.scale.setScalar(ps);
}

export function drawStage3D(state) {
  if (!stage) return;
  syncPlayers(state);
  syncBall(state);
  syncCrowd(state);
  syncGoals(state);
  syncPresentation(state);

  // Control ring + marker track the player you drive.
  const showRing = state.controlled && state.phase === 'play';
  stage.ring.visible = !!showRing;
  stage.marker.visible = !!showRing;
  if (showRing) {
    const pl = state.controlled;
    stage.ring.position.set(toX(pl.x), 0.12, toZ(pl.y));
    // The marker floats above the controlled player's head: higher in
    // the cover framing, where the players stand 1.75x tall.
    const my = (state.camMode === 'medium' ? 12.4 : 7.4) + Math.sin(state.time * 4) * 0.5;
    stage.marker.position.set(toX(pl.x), my, toZ(pl.y));
    stage.marker.rotation.y += 0.06;
  }

  // Broadcast camera. General play is wide enough to read the whole
  // pitch and both nets; as the ball enters either final third the
  // camera eases lower and closer. The cover uses the same wide read
  // with enlarged figures. A goal cuts the other way: low beside the
  // net, keeper and scorer large, then back out for the kickoff set.
  const ballWX = toX(state.ball.x);
  const mode = state.camMode || 'close';
  const CAMS = {
    close: { y: 58, z: 68, fov: 47, lookY: 0, follow: 0.12 },
    medium: { y: 66, z: 72, fov: 46, lookY: 0, follow: 0.04 },
    wide: { y: 68, z: 70, fov: 46, lookY: 2, follow: 0 },
  };
  const cfg = CAMS[mode] || CAMS.close;
  const sh = state.shake || 0;
  const jx = (Math.random() - 0.5) * sh * 0.35;
  const jy = (Math.random() - 0.5) * sh * 0.2;
  const goalBeat = state.goalCam && state.ceremony
    && state.ceremony.stage === 'goal';
  if (goalBeat) {
    const p = Math.max(0, Math.min(1,
      state.ceremony.t / Math.max(0.1, state.ceremony.dur)));
    // Fast push-in, long hold on the net, gentle release at the end.
    const push = p < 0.3
      ? 1 - Math.pow(1 - p / 0.3, 3)
      : p > 0.86 ? Math.max(0, 1 - (p - 0.86) / 0.14) : 1;
    const gx = toX(state.goalCam.goalX);
    const side = gx >= 0 ? 1 : -1;
    const wideX = ballWX * 0.12;
    const camX = wideX + ((gx - side * 25) - wideX) * push;
    const camY = 58 + (14 - 58) * push;
    const camZ = 68 + (34 - 68) * push;
    stage.camX = camX;
    stage.camera.position.set(camX + jx, camY + jy, camZ);
    stage.camera.fov = 47 - push * 5;
    stage.camera.updateProjectionMatrix();
    stage.camera.lookAt(
      wideX * 0.5 + (gx - wideX * 0.5) * push,
      0 + 4.2 * push,
      -2 + 2 * push,
    );
    window.__cameraDebug = () => ({
      mode: 'goal', push, x: camX, y: camY, z: camZ,
      fov: stage.camera.fov,
    });
  } else if (state.shotFrozen) {
    const tx = ballWX * cfg.follow;
    stage.camera.position.set(tx + jx, cfg.y + jy, cfg.z);
    stage.camera.fov = cfg.fov;
    stage.camera.updateProjectionMatrix();
    stage.camera.lookAt(tx * 0.5, cfg.lookY, -2);
    window.__cameraDebug = () => ({
      mode, x: tx, y: cfg.y, z: cfg.z, fov: cfg.fov,
    });
  } else {
    const edge = Math.max(0, Math.min(1,
      (Math.abs(ballWX) / (PITCH_W / 2) - 0.24) / 0.46));
    const close = edge * edge * (3 - 2 * edge);
    const follow = 0.12 + close * 0.26;
    stage.camX += (ballWX * follow - stage.camX) * 0.045;
    const camY = 58 - close * 15;
    const camZ = 68 - close * 17;
    stage.camera.position.set(stage.camX + jx, camY + jy, camZ);
    stage.camera.fov = 47 + close * 3;
    stage.camera.updateProjectionMatrix();
    stage.camera.lookAt(stage.camX * 0.62, close * 1.5, -2);
    window.__cameraDebug = () => ({
      mode: close > 0.55 ? 'final-third' : 'wide',
      close, x: stage.camX, y: camY, z: camZ, fov: stage.camera.fov,
    });
  }

  stage.renderer.render(stage.scene, stage.camera);
}
