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

export const TUNE = {
  playerSpeed: 168,
  sprintSpeed: 246,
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
