// PETIR SENJA — config.js
// One job: every tunable number, team, and name in one place.
// All teams and players are fictional originals. No real clubs or players.

export const W = 1280;
export const H = 720;

// Pitch rectangle (top-down). Goals sit on the left / right ends.
export const PITCH = { x: 70, y: 110, w: 1140, h: 560 };
export const GOAL = { half: 62, depth: 26 }; // goal-mouth half-height, net depth px
export const GOAL_Y = PITCH.y + PITCH.h / 2;

// Match: 120 real seconds play as a full 90-minute game.
export const MATCH_REAL_SECONDS = 120;
export const GAME_MINUTES = 90;

export const TEAMS = {
  home: {
    key: 'home',
    name: 'ELANG SENJA',
    short: 'ELS',
    kit: '#E8532F',      // ember orange
    kitDark: '#A92E12',
    trim: '#FFD23F',     // gold trim
    keeperKit: '#FFD23F',
    players: [
      { name: 'RAKA',  role: 'GK',  num: 1 },
      { name: 'BIMO',  role: 'DF',  num: 4 },
      { name: 'DIMAS', role: 'DF',  num: 3 },
      { name: 'ARGA',  role: 'MF',  num: 8 },
      { name: 'FAJAR', role: 'FW',  num: 9 },
    ],
  },
  away: {
    key: 'away',
    name: 'BADAI BIRU',
    short: 'BDB',
    kit: '#2563EB',      // storm blue
    kitDark: '#163A8C',
    trim: '#7DD3FC',
    keeperKit: '#22C55E',
    players: [
      { name: 'RENO',  role: 'GK',  num: 1 },
      { name: 'DIKA',  role: 'DF',  num: 2 },
      { name: 'SENA',  role: 'DF',  num: 5 },
      { name: 'YOGA',  role: 'MF',  num: 10 },
      { name: 'TAMA',  role: 'FW',  num: 11 },
    ],
  },
};

// Formation anchors, in pitch fractions (0..1 across, 0..1 down).
// Home attacks right (+x), away attacks left (-x).
export const FORMATION = {
  GK:  [0.04, 0.50],
  DF:  [0.28, 0.26],
  DF2: [0.28, 0.74],
  MF:  [0.52, 0.50],
  FW:  [0.72, 0.50],
};

// Three home formations the tactics screen can switch between. Each one
// is a full anchor set per role (GK, two DFs, MF, FW), in the same pitch
// fractions as FORMATION. Names are ours: PETIR = balanced, BADAI =
// attacking, BENTENG = deep block. Switching one re-anchors the home
// players' home positions immediately.
export const FORMATIONS = [
  {
    name: '2-1-1 PETIR', short: 'PETIR',
    desc: 'Seimbang — bek dua, gelandang satu, striker satu.',
    anchors: { GK: [0.04, 0.50], DF: [0.28, 0.26], DF2: [0.28, 0.74], MF: [0.52, 0.50], FW: [0.72, 0.50] },
  },
  {
    name: '1-2-1 BADAI', short: 'BADAI',
    desc: 'Menyerang — satu bek, dua gelandang naik, striker tinggi.',
    anchors: { GK: [0.04, 0.50], DF: [0.30, 0.50], DF2: [0.55, 0.74], MF: [0.55, 0.28], FW: [0.80, 0.50] },
  },
  {
    name: '2-2-0 BENTENG', short: 'BENTENG',
    desc: 'Bertahan — dua bek, dua gelandang dalam, striker turun.',
    anchors: { GK: [0.04, 0.50], DF: [0.22, 0.26], DF2: [0.22, 0.74], MF: [0.42, 0.35], FW: [0.60, 0.50] },
  },
];

export const TUNE = {
  playerSpeed: 168,
  sprintSpeed: 246,
  playerAccel: 2400,  // px/s^2 toward the wanted velocity: tight legs,
  // near top speed in about a tenth of a second, no floaty ramp
  playerBrake: 3600,  // px/s^2 when slowing or reversing: plants a foot
  coastBrake: 1500,   // px/s^2 with no input: stops in a stride, no slide
  sprintDrain: 34,     // stamina per second while sprinting
  staminaRegen: 16,    // per second while not sprinting
  tackleRange: 26,
  tackleCooldown: 1.1,
  stealChance: 0.55,
  passSpeed: 470,
  shootSpeed: 760,
  specialSpeed: 1180,
  ballFriction: 1.9,   // exponential damping per second
  ballRadius: 9,
  playerRadius: 15,
  gkDiveSpeed: 300,
  meterPerPass: 9,
  meterPerTackle: 13,
  meterPerShotOnTarget: 16,
  specialDuration: 1.25, // manga freeze seconds
};

export const COLORS = {
  grassA: '#2FA84F',
  grassB: '#279A45',
  line: '#FFFFFF',
  board: '#0B1E3A',
  ink: '#101828',
  paper: '#FFF6DB',
  gold: '#FFD23F',
  red: '#E11D48',
};

// Difficulty, picked on the title menu. It really changes the away
// team: their running speed and how many of them press the carrier.
// DERBY SENJA (title menu mode) adds one more away presser on top.
export const DIFF = {
  mudah:  { speed: 0.82, press: 1, label: 'MUDAH' },
  normal: { speed: 1.00, press: 2, label: 'NORMAL' },
  legend: { speed: 1.18, press: 3, label: 'LEGEND' },
};

// Mentality, picked on the tactics screen. It really changes the home
// team: how many press the carrier and how far up the support players
// push ahead of the ball.
export const MENTALITY = {
  bertahan: { press: 1, support: 90,  label: 'BERTAHAN' },
  seimbang: { press: 2, support: 150, label: 'SEIMBANG' },
  menyerang: { press: 3, support: 230, label: 'MENYERANG' },
};

// --- which way is each team attacking? ------------------------------------
// Home attacks the right goal in the first half; at half time the teams
// swap ends, so in the second half home attacks left. Every system that
// cares about direction — shots, the PETIR rocket, keeper ends, AI
// steering, goal detection — asks these helpers with the current half
// instead of hard-coding "home attacks right".
export function attackDirFor(half, team) {
  const homeRight = half !== 2;
  if (team === 'home') return homeRight ? 1 : -1;
  return homeRight ? -1 : 1;
}

// X of the goal line a team is attacking / defending this half.
export function attackingGoalX(half, team) {
  return attackDirFor(half, team) > 0 ? PITCH.x + PITCH.w : PITCH.x;
}
export function defendingGoalX(half, team) {
  return attackDirFor(half, team) > 0 ? PITCH.x : PITCH.x + PITCH.w;
}

// The team attacking the goal on a given side of the pitch.
export function teamAttackingSide(half, side) {
  const rightAttacker = attackDirFor(half, 'home') > 0 ? 'home' : 'away';
  if (side === 'right') return rightAttacker;
  return rightAttacker === 'home' ? 'away' : 'home';
}
