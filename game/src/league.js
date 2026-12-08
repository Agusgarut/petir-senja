// PETIR SENJA — league.js
// One job: LIGA SENJA, a 16-club double round-robin season. Every club,
// name, colour and crest shape here is original to this game. The player
// plays ELANG SENJA's fixture in the normal match engine; the other seven
// fixtures in the matchday are simulated from club strength. Progress is
// kept in localStorage when the browser allows it and in memory when it
// does not, so the static game still works fully offline.

export const LEAGUE_CLUBS = [
  { id: 'ELS', name: 'ELANG SENJA', short: 'ELS', color: '#E11D48', trim: '#FFD23F', crest: 'bolt', strength: 82 },
  { id: 'BDB', name: 'BADAI BIRU', short: 'BDB', color: '#2563EB', trim: '#7DD3FC', crest: 'wave', strength: 80 },
  { id: 'KLM', name: 'KILAT MARITIM', short: 'KLM', color: '#0F766E', trim: '#FDE68A', crest: 'bolt', strength: 78 },
  { id: 'SRT', name: 'SURYA TIMUR', short: 'SRT', color: '#F97316', trim: '#FFF7ED', crest: 'sun', strength: 77 },
  { id: 'BGN', name: 'BINTANG GUNUNG', short: 'BGN', color: '#7C3AED', trim: '#FDE68A', crest: 'peak', strength: 76 },
  { id: 'LMR', name: 'LAUT MERAH', short: 'LMR', color: '#991B1B', trim: '#FCA5A5', crest: 'wave', strength: 75 },
  { id: 'PJR', name: 'PANJI RIMBA', short: 'PJR', color: '#15803D', trim: '#BBF7D0', crest: 'leaf', strength: 74 },
  { id: 'KKT', name: 'KSATRIA KOTA', short: 'KKT', color: '#475569', trim: '#E2E8F0', crest: 'shield', strength: 73 },
  { id: 'OMB', name: 'OMBAK SELATAN', short: 'OMB', color: '#0891B2', trim: '#A5F3FC', crest: 'wave', strength: 72 },
  { id: 'TNB', name: 'TUNAS BARA', short: 'TNB', color: '#B45309', trim: '#FDE68A', crest: 'flame', strength: 71 },
  { id: 'SLR', name: 'SELARAS FC', short: 'SLR', color: '#DB2777', trim: '#FBCFE8', crest: 'ring', strength: 70 },
  { id: 'MHK', name: 'MAHKOTA TIMUR', short: 'MHK', color: '#A16207', trim: '#FEF3C7', crest: 'crown', strength: 69 },
  { id: 'RWJ', name: 'RAWA JATI', short: 'RWJ', color: '#365314', trim: '#D9F99D', crest: 'leaf', strength: 68 },
  { id: 'CKR', name: 'CAKRA LANGIT', short: 'CKR', color: '#4338CA', trim: '#C7D2FE', crest: 'ring', strength: 67 },
  { id: 'BNR', name: 'BINAR PELABUHAN', short: 'BNR', color: '#0369A1', trim: '#BAE6FD', crest: 'anchor', strength: 66 },
  { id: 'PKB', name: 'PUNCAK KABUT', short: 'PKB', color: '#64748B', trim: '#F1F5F9', crest: 'peak', strength: 65 },
];

const CLUB_BY_ID = Object.fromEntries(LEAGUE_CLUBS.map((c) => [c.id, c]));
const STORAGE_KEY = 'petir-senja-league-v1';
let memorySeason = null;

export function clubById(id) {
  return CLUB_BY_ID[id] || LEAGUE_CLUBS[0];
}

// Circle-method round robin: 15 rounds with every club meeting once,
// then the same fixtures reversed for rounds 16-30.
export function leagueFixtures() {
  const ids = LEAGUE_CLUBS.map((c) => c.id);
  const rounds = [];
  let ring = ids.slice(1);
  for (let round = 0; round < 15; round++) {
    const line = [ids[0], ...ring];
    const fixtures = [];
    for (let i = 0; i < 8; i++) {
      const a = line[i];
      const b = line[15 - i];
      fixtures.push(round % 2 === 0
        ? { home: a, away: b }
        : { home: b, away: a });
    }
    rounds.push(fixtures);
    ring = [ring[ring.length - 1], ...ring.slice(0, -1)];
  }
  const secondLeg = rounds.map((fixtures) => fixtures.map((f) => ({
    home: f.away, away: f.home,
  })));
  return [...rounds, ...secondLeg];
}

function blankRow() {
  return {
    played: 0, won: 0, drawn: 0, lost: 0,
    gf: 0, ga: 0, points: 0,
  };
}

export function newSeason(seed = 20261208) {
  return {
    version: 1,
    seed,
    matchday: 1,
    table: Object.fromEntries(LEAGUE_CLUBS.map((c) => [c.id, blankRow()])),
    previousPositions: Object.fromEntries(
      LEAGUE_CLUBS.map((c, i) => [c.id, i + 1]),
    ),
    lastResults: [],
    completed: false,
  };
}

function validSeason(value) {
  return !!value
    && value.version === 1
    && Number.isFinite(value.matchday)
    && value.matchday >= 1 && value.matchday <= 31
    && value.table
    && LEAGUE_CLUBS.every((c) => value.table[c.id]);
}

export function saveSeason(season) {
  memorySeason = season;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(season));
  } catch (e) {
    // Private/file contexts can refuse storage; the in-memory season
    // still carries the campaign through this sitting.
  }
  return season;
}

export function loadSeason() {
  if (memorySeason && validSeason(memorySeason)) return memorySeason;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (validSeason(parsed)) {
      memorySeason = parsed;
      return parsed;
    }
  } catch (e) {
    // Fall through to a fresh season.
  }
  return saveSeason(newSeason());
}

export function resetSeason() {
  return saveSeason(newSeason());
}

export function nextLeagueFixture(season) {
  if (!season || season.matchday > 30) return null;
  const fixtures = leagueFixtures()[season.matchday - 1] || [];
  const fixture = fixtures.find((f) => f.home === 'ELS' || f.away === 'ELS');
  if (!fixture) return null;
  const opponentId = fixture.home === 'ELS' ? fixture.away : fixture.home;
  return {
    matchday: season.matchday,
    home: fixture.home,
    away: fixture.away,
    opponent: clubById(opponentId),
    playerHome: fixture.home === 'ELS',
  };
}

export function leagueStandings(season) {
  const rows = LEAGUE_CLUBS.map((club) => {
    const row = season.table[club.id] || blankRow();
    return {
      club,
      ...row,
      gd: row.gf - row.ga,
      previous: season.previousPositions[club.id] || 16,
    };
  });
  rows.sort((a, b) => b.points - a.points
    || b.gd - a.gd
    || b.gf - a.gf
    || b.club.strength - a.club.strength
    || a.club.name.localeCompare(b.club.name));
  return rows.map((row, i) => ({
    ...row,
    position: i + 1,
    movement: row.previous - (i + 1),
  }));
}

function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function simulatedGoals(expected, rnd) {
  // Small Poisson-flavoured sampler, capped at five. Strength moves the
  // expectation; it never guarantees a result.
  const lambda = Math.max(0.25, Math.min(3.1, expected));
  const limit = Math.exp(-lambda);
  let goals = 0;
  let p = 1;
  do {
    goals += 1;
    p *= rnd();
  } while (p > limit && goals < 6);
  return Math.min(5, goals - 1);
}

function applyResult(season, homeId, awayId, homeGoals, awayGoals) {
  const home = season.table[homeId];
  const away = season.table[awayId];
  home.played += 1; away.played += 1;
  home.gf += homeGoals; home.ga += awayGoals;
  away.gf += awayGoals; away.ga += homeGoals;
  if (homeGoals > awayGoals) {
    home.won += 1; away.lost += 1; home.points += 3;
  } else if (homeGoals < awayGoals) {
    away.won += 1; home.lost += 1; away.points += 3;
  } else {
    home.drawn += 1; away.drawn += 1;
    home.points += 1; away.points += 1;
  }
}

// Complete the current matchday with ELANG SENJA's played score. The
// played match is always presented as ELANG SENJA at home in the match
// engine, so its score is mapped back into fixture orientation here.
export function completeLeagueMatchday(
  season, playerGoals, opponentGoals, persist = true,
) {
  if (!season || season.matchday > 30) return season;
  const before = leagueStandings(season);
  season.previousPositions = Object.fromEntries(
    before.map((row) => [row.club.id, row.position]),
  );
  const matchday = season.matchday;
  const fixtures = leagueFixtures()[matchday - 1] || [];
  const rnd = seededRandom((season.seed || 1) + matchday * 7919);
  const results = [];
  fixtures.forEach((fixture, index) => {
    let homeGoals;
    let awayGoals;
    if (fixture.home === 'ELS' || fixture.away === 'ELS') {
      homeGoals = fixture.home === 'ELS' ? playerGoals : opponentGoals;
      awayGoals = fixture.away === 'ELS' ? playerGoals : opponentGoals;
    } else {
      const home = clubById(fixture.home);
      const away = clubById(fixture.away);
      const edge = (home.strength - away.strength) * 0.055;
      homeGoals = simulatedGoals(1.38 + edge, rnd);
      awayGoals = simulatedGoals(1.08 - edge, rnd);
      // A deterministic nudge per fixture stops identical scorelines
      // clustering when two pairings have the same strength gap.
      if (index % 5 === 0 && homeGoals === awayGoals && rnd() > 0.72) {
        homeGoals += 1;
      }
    }
    applyResult(season, fixture.home, fixture.away, homeGoals, awayGoals);
    results.push({ ...fixture, homeGoals, awayGoals, matchday });
  });
  season.lastResults = results;
  season.matchday += 1;
  season.completed = season.matchday > 30;
  return persist ? saveSeason(season) : season;
}

// Player of the match from facts the engine really tracked: goals are
// named, team stats break the tie toward the side that drove the game.
// A goalless match still names the busiest home player by role value.
export function playerOfTheMatch(state) {
  const scorers = state.scorers || [];
  const goals = new Map();
  for (const goal of scorers) {
    const key = `${goal.team}:${goal.name}`;
    goals.set(key, (goals.get(key) || 0) + 1);
  }
  let best = null;
  for (const pl of state.players) {
    if (pl.role === 'GK' && !(state.stats.saves[pl.team] > 0)) continue;
    const teamStats = state.stats;
    let score = (goals.get(`${pl.team}:${pl.name}`) || 0) * 100;
    score += teamStats.passes[pl.team] * (pl.role === 'MF' ? 0.8 : 0.35);
    score += teamStats.tackles[pl.team] * (pl.role === 'DF' ? 2.2 : 0.8);
    score += teamStats.shots[pl.team] * (pl.role === 'FW' ? 2.4 : 0.7);
    score += teamStats.saves[pl.team] * (pl.role === 'GK' ? 18 : 0);
    if (state.score[pl.team] > state.score[pl.team === 'home' ? 'away' : 'home']) {
      score += 12;
    }
    if (!best || score > best.score) {
      best = {
        name: pl.name, num: pl.num, team: pl.team,
        goals: goals.get(`${pl.team}:${pl.name}`) || 0,
        score: Math.round(score),
      };
    }
  }
  return best;
}

export function leagueDebug(season) {
  if (!season) return null;
  const next = nextLeagueFixture(season);
  const standings = leagueStandings(season);
  const els = standings.find((row) => row.club.id === 'ELS');
  return {
    matchday: season.matchday,
    completed: season.completed,
    nextOpponent: next ? next.opponent.name : null,
    elsPosition: els ? els.position : null,
    elsPoints: els ? els.points : null,
    elsPlayed: els ? els.played : null,
    clubs: LEAGUE_CLUBS.length,
    rounds: leagueFixtures().length,
  };
}
