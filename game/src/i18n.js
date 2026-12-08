// PETIR SENJA — i18n.js
// One job: every visible string in the game, in two complete
// dictionaries — full Indonesian and full English. No drawer
// hard-codes a UI string anywhere else: every screen reads through
// tr(). Switching language re-renders everything on the next frame,
// because every frame draws from tr() fresh (the only cached text is
// the 3D ad-board textures, which refreshBoardTexts() rebuilds).
// Proper names never translate: PETIR SENJA, ELANG SENJA, BADAI BIRU,
// FAJAR, RENO and every player name stay the same in both languages.
// Screamers stay too: GOOOL! and the S+ grade read the same in both.
// The default language is Indonesian.

const ID = {
  page: {
    hint: 'PETIR SENJA — Anime Soccer Clash  •  ELANG SENJA vs BADAI BIRU  •  WASD gerak, SPACE umpan, X / klik tembak, SHIFT sprint, E Tendangan Petir',
  },
  menu: {
    subtitle: '— ANIME SOCCER CLASH —',
    tagline: 'Tendangan petir, panel manga, stamina yang terasa.',
    vs: 'VS',
    modeLabel: 'MODE',
    levelLabel: 'LEVEL  —  LAWAN MAKIN CEPAT & MENGEJAR',
    modes: ['LAGA CEPAT', 'DERBY SENJA', 'LIGA SENJA'],
    leagueNext: 'LIGA • PEKAN {md}/30 • LAWAN {opp}',
    leagueDone: 'LIGA SELESAI • MULAI MUSIM BARU',
    diffs: ['MUDAH', 'NORMAL', 'LEGEND'],
    kickoff: 'MULAI   [ENTER]',
    heroCaption: 'FAJAR #9 — TENDANGAN PETIR',
    bubble: ['AYO, MENANG', 'HARI INI!'],
    footer: 'WASD gerak  •  SPACE umpan  •  X tembak  •  SHIFT sprint  •  E PETIR  •  TAB taktik',
    cards: [
      { title: 'TENDANGAN PETIR', lines: ['Isi meter PETIR, tekan E,', 'bola jadi roket berpetir.'] },
      { title: 'PANEL MANGA', lines: ['Freeze-frame sinematik di', 'setiap tendangan spesial.'] },
      { title: 'STAMINA & TEKANAN', lines: ['Sprint menguras stamina,', 'pressing merebut bola.'] },
    ],
  },
  hud: {
    gauge: 'PETIR',
    gaugeAway: 'PETIR BADAI BIRU',
    ready: 'SIAP! TEKAN E',
    readyShort: 'SIAP!',
    denied: 'BELUM SIAP!',
    stamina: 'STAMINA',
    live: ['PENGUASAAN', 'UMPAN SUKSES', 'TEMBAKAN', 'TEKEL MENANG'],
    speech: {
      special: ['FAJAR!', 'PERCAYA PADA', 'PETIRMU!'],
      goal: ['GOOOL!', 'ITU BARU', 'PETIR!'],
      charged: ['PETIR SIAP!', 'TEKAN E!'],
      idle: ['AYO FAJAR!', 'GAS TERUS!'],
    },
    actions: [
      { name: 'DRIBEL', hint: 'WASD' },
      { name: 'UMPAN', hint: 'SPACE' },
      { name: 'TEMBAKAN PETIR', hint: 'E' },
      { name: 'TEKEL', hint: 'SHIFT' },
    ],
  },
  cinema: {
    burst: 'DUAR!',
    burstSub: 'PETIR!',
    face: ['FAJAR!', 'PERCAYA', 'PADA', 'PETIRMU!'],
    fallback: 'TENDANGAN PETIR!',
  },
  banner: {
    throwIn: 'LEMPARAN KE DALAM',
    goalKick: 'TENDANGAN GAWANG',
    corner: 'TENDANGAN SUDUT',
    kickoff: 'KICK OFF',
    readySub: 'SIAP — TUNGGU PELUIT',
    go: 'MULAI!',
    halfTime: 'HALF TIME',
    goalSub: 'FAJAR #9 — tendangan keras dari luar kotak!',
    goalSubMin: 'menit',
  },
  tactics: {
    title: 'TAKTIK — ELANG SENJA',
    legendBest: 'UMPAN TERBAIK',
    legendBall: 'BOLA',
    telemetry: 'TELEMETRI LANGSUNG',
    telemetryRows: ['Penguasaan', 'Tembakan', 'Umpan sukses', 'Tekel menang'],
    formationLabel: 'FORMASI  (1 / 2 / 3)',
    formationDesc: [
      'Seimbang — bek dua, gelandang satu, striker satu.',
      'Menyerang — satu bek, dua gelandang naik, striker tinggi.',
      'Bertahan — dua bek, dua gelandang dalam, striker turun.',
    ],
    mentalityLabel: 'MENTALITAS  (← / →)',
    mentality: ['BERTAHAN', 'SEIMBANG', 'MENYERANG'],
    mentalityDesc: {
      bertahan: 'Satu pemain pressing, gelandang menahan di belakang bola.',
      seimbang: 'Dua pemain pressing, gelandang naik setengah lapangan.',
      menyerang: 'Tiga pemain pressing, gelandang naik jauh ke depan.',
    },
    resume: 'LANJUT MAIN   [TAB]',
    footer: '1/2/3 ganti formasi  •  ←/→ ganti mentalitas  •  TAB lanjut main',
  },
  fulltime: {
    title: 'WAKTU HABIS!',
    winHome: 'ELANG SENJA MENANG!',
    winAway: 'BADAI BIRU MENANG!',
    draw: 'IMBANG — SAMA KUAT!',
    rows: ['Tembakan', 'Umpan sukses', 'Tekel menang', 'Penyelamatan', 'Tendangan petir', 'Penguasaan'],
    boxes: ['TEMBAKAN', 'TENDANGAN PETIR', 'RATING'],
    scorers: 'PENCETAK GOL',
    noGoals: 'Tidak ada gol',
    potm: 'PEMAIN TERBAIK',
    leagueTable: 'KLASEMEN LIGA SENJA',
    matchday: 'PEKAN',
    tableHead: ['#', 'KLUB', 'M', 'M', 'S', 'K', 'GM', 'GK', 'SG', 'POIN'],
    again: 'MAIN LAGI  [ENTER]',
    titleBtn: 'MENU  [ESC]',
    rNote: 'R juga bisa untuk main lagi',
  },
  board: ['PETIR SENJA', 'ELANG SENJA', 'TENDANGAN PETIR', 'BADAI BIRU'],
};

const EN = {
  page: {
    hint: 'PETIR SENJA — Anime Soccer Clash  •  ELANG SENJA vs BADAI BIRU  •  WASD move, SPACE pass, X / click shoot, SHIFT sprint, E Lightning Shot',
  },
  menu: {
    subtitle: '— ANIME SOCCER CLASH —',
    tagline: 'Lightning shots, manga panels, stamina you can feel.',
    vs: 'VS',
    modeLabel: 'MODE',
    levelLabel: 'LEVEL  —  FASTER, HARDER-PRESSING OPPONENT',
    modes: ['QUICK MATCH', 'DERBY SENJA', 'SENJA LEAGUE'],
    leagueNext: 'LEAGUE • MATCHDAY {md}/30 • VS {opp}',
    leagueDone: 'SEASON COMPLETE • START A NEW SEASON',
    diffs: ['EASY', 'NORMAL', 'LEGEND'],
    kickoff: 'KICK OFF   [ENTER]',
    heroCaption: 'FAJAR #9 — LIGHTNING SHOT',
    bubble: ['COME ON,', 'WIN TODAY!'],
    footer: 'WASD move  •  SPACE pass  •  X shoot  •  SHIFT sprint  •  E LIGHTNING  •  TAB tactics',
    cards: [
      { title: 'LIGHTNING SHOT', lines: ['Fill the LIGHTNING meter, press E,', 'the ball becomes a lightning rocket.'] },
      { title: 'MANGA PANELS', lines: ['A cinematic freeze-frame on', 'every special shot.'] },
      { title: 'STAMINA & PRESSING', lines: ['Sprinting drains stamina,', 'pressing wins the ball back.'] },
    ],
  },
  hud: {
    gauge: 'LIGHTNING',
    gaugeAway: 'BADAI BIRU LIGHTNING',
    ready: 'READY! PRESS E',
    readyShort: 'READY!',
    denied: 'NOT READY!',
    stamina: 'STAMINA',
    live: ['POSSESSION', 'PASSES FOUND', 'SHOTS', 'TACKLES WON'],
    speech: {
      special: ['FAJAR!', 'BELIEVE IN', 'YOUR LIGHTNING!'],
      goal: ['GOOOL!', "THAT'S REAL", 'LIGHTNING!'],
      charged: ['LIGHTNING READY!', 'PRESS E!'],
      idle: ['GO FAJAR!', 'KEEP GOING!'],
    },
    actions: [
      { name: 'DRIBBLING', hint: 'WASD' },
      { name: 'PASS', hint: 'SPACE' },
      { name: 'SPECIAL SHOT', hint: 'E' },
      { name: 'TACKLE', hint: 'SHIFT' },
    ],
  },
  cinema: {
    burst: 'BOOM!',
    burstSub: 'LIGHTNING!',
    face: ['FAJAR!', 'BELIEVE IN', 'YOUR', 'LIGHTNING!'],
    fallback: 'LIGHTNING SHOT!',
  },
  banner: {
    throwIn: 'THROW-IN',
    goalKick: 'GOAL KICK',
    corner: 'CORNER KICK',
    kickoff: 'KICK OFF',
    readySub: 'READY — WAIT FOR THE WHISTLE',
    go: 'PLAY!',
    halfTime: 'HALF TIME',
    goalSub: 'FAJAR #9 — a rocket from outside the box!',
    goalSubMin: 'min',
  },
  tactics: {
    title: 'TACTICS — ELANG SENJA',
    legendBest: 'BEST PASS',
    legendBall: 'BALL',
    telemetry: 'LIVE TELEMETRY',
    telemetryRows: ['Possession', 'Shots', 'Successful passes', 'Tackles won'],
    formationLabel: 'FORMATION  (1 / 2 / 3)',
    formationDesc: [
      'Balanced — two defenders, one midfielder, one striker.',
      'Attacking — one defender, two midfielders push up, high striker.',
      'Defensive — two defenders, two deep midfielders, striker drops back.',
    ],
    mentalityLabel: 'MENTALITY  (← / →)',
    mentality: ['DEFENSIVE', 'BALANCED', 'ATTACKING'],
    mentalityDesc: {
      bertahan: 'One player presses, midfielders hold behind the ball.',
      seimbang: 'Two players press, midfielders push up half the pitch.',
      menyerang: 'Three players press, midfielders push far forward.',
    },
    resume: 'RESUME   [TAB]',
    footer: '1/2/3 switch formation  •  ←/→ switch mentality  •  TAB resume match',
  },
  fulltime: {
    title: 'FULL TIME!',
    winHome: 'ELANG SENJA WIN!',
    winAway: 'BADAI BIRU WIN!',
    draw: 'DRAW — ALL SQUARE!',
    rows: ['Shots', 'Successful passes', 'Tackles won', 'Saves', 'Lightning shots', 'Possession'],
    boxes: ['SHOTS', 'LIGHTNING SHOTS', 'RATING'],
    scorers: 'GOALSCORERS',
    noGoals: 'No goals',
    potm: 'PLAYER OF THE MATCH',
    leagueTable: 'SENJA LEAGUE TABLE',
    matchday: 'MATCHDAY',
    tableHead: ['#', 'CLUB', 'P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'PTS'],
    again: 'PLAY AGAIN  [ENTER]',
    titleBtn: 'TITLE  [ESC]',
    rNote: 'You can also press R to play again',
  },
  board: ['PETIR SENJA', 'ELANG SENJA', 'LIGHTNING SHOT', 'BADAI BIRU'],
};

// The current language lives here, not on the game state: newState()
// rebuilds the state on every restart, and the language must survive
// that. Default is Indonesian.
export const I18N = {
  lang: 'id',
  set(l) { if (l === 'id' || l === 'en') this.lang = l; },
  toggle() { this.lang = this.lang === 'id' ? 'en' : 'id'; return this.lang; },
};

// Read one string by dotted path: tr('menu.kickoff'),
// tr('hud.speech.goal'), tr('tactics.mentalityDesc.bertahan').
// A missing path returns the path itself, so a typo shows up loud
// instead of crashing the frame.
export function tr(path) {
  const dict = I18N.lang === 'en' ? EN : ID;
  const parts = path.split('.');
  let cur = dict;
  for (const p of parts) {
    if (cur == null) return path;
    cur = cur[p];
  }
  return cur === undefined ? path : cur;
}
