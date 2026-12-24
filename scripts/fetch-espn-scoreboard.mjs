// Fetches REAL live NFL, NBA, and NHL scoreboards from ESPN's public scoreboard API.
// Cost: FREE (no API key, no Odds API credits used).
// Safe to run every 30 minutes in GitHub Actions on a public repo.
//
// Saves compact JSON snapshot to: data/espn-scoreboard.json

import fs from 'node:fs';
import path from 'node:path';

const OUT_PATH = path.resolve(process.cwd(), 'data', 'espn-scoreboard.json');
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });

const FEEDS = [
  { sport: 'NFL', url: 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard' },
  { sport: 'NBA', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard' },
  { sport: 'NHL', url: 'https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard' },
];

async function fetchJson(url) {
  const resp = await fetch(url, {
    headers: {
      'Accept': 'application/json',
      'User-Agent': 'Mozilla/5.0 EdgeOutlier/1.16',
    },
  });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} for ${url}`);
  }
  return resp.json();
}

function normalizeTeam(compTeam) {
  if (!compTeam) return { code: '?', name: 'TBD', score: null, record: '', winner: false };
  const t = compTeam.team || {};
  const rec = Array.isArray(compTeam.records) && compTeam.records[0] ? compTeam.records[0].summary || '' : '';
  const scoreRaw = compTeam.score;
  const score = (scoreRaw !== undefined && scoreRaw !== null && scoreRaw !== '') ? Number(scoreRaw) : null;
  return {
    code: t.abbreviation || '?',
    name: t.displayName || t.shortDisplayName || t.name || 'TBD',
    shortName: t.shortDisplayName || t.name || t.displayName || 'TBD',
    score: Number.isFinite(score) ? score : null,
    record: rec,
    winner: Boolean(compTeam.winner),
  };
}

function normalizeEvent(ev, sport) {
  const comp = Array.isArray(ev.competitions) ? ev.competitions[0] : null;
  const competitors = (comp && Array.isArray(comp.competitors)) ? comp.competitors : [];
  const homeRaw = competitors.find(c => c.homeAway === 'home') || competitors[0];
  const awayRaw = competitors.find(c => c.homeAway === 'away') || competitors[1];
  const st = (ev.status && ev.status.type) || {};
  const state = st.state || 'pre'; // 'pre' | 'in' | 'post'
  const statusText = st.shortDetail || st.detail || st.description || '';
  const venue = (comp && comp.venue && comp.venue.fullName) ? comp.venue.fullName : '';
  const broadcasts = (comp && Array.isArray(comp.broadcasts))
    ? comp.broadcasts.flatMap(b => Array.isArray(b.names) ? b.names : []).filter(Boolean)
    : [];
  const oddsObj = (comp && Array.isArray(comp.odds) && comp.odds[0]) ? comp.odds[0] : null;
  const oddsSummary = oddsObj
    ? [oddsObj.details, (typeof oddsObj.overUnder === 'number' ? `O/U ${oddsObj.overUnder}` : '')].filter(Boolean).join(' · ')
    : '';

  return {
    id: String(ev.id || `${sport}-${ev.shortName || Math.random()}`),
    sport,
    date: ev.date || null,
    shortName: ev.shortName || '',
    state,
    statusText,
    venue,
    broadcast: broadcasts[0] || '',
    odds: oddsSummary,
    away: normalizeTeam(awayRaw),
    home: normalizeTeam(homeRaw),
  };
}

const counts = {};
const games = [];
const errors = [];

for (const feed of FEEDS) {
  try {
    const data = await fetchJson(feed.url);
    const events = Array.isArray(data.events) ? data.events : [];
    const list = events.map(ev => normalizeEvent(ev, feed.sport));
    counts[feed.sport] = list.length;
    games.push(...list);
    console.log(`[${feed.sport}] fetched ${list.length} games`);
  } catch (err) {
    const msg = err?.message || String(err);
    console.warn(`[${feed.sport}] error:`, msg);
    counts[feed.sport] = 0;
    errors.push(`${feed.sport}: ${msg}`);
  }
}

// Sort: LIVE first, then upcoming (soonest first), then FINAL
const stateOrder = { in: 0, pre: 1, post: 2 };
games.sort((a, b) => {
  const sDiff = (stateOrder[a.state] ?? 1) - (stateOrder[b.state] ?? 1);
  if (sDiff !== 0) return sDiff;
  return String(a.date || '').localeCompare(String(b.date || ''));
});

const now = new Date();
const snapshot = {
  source: 'espn-public-scoreboard',
  updatedAt: now.toISOString(),
  counts,
  totalGames: games.length,
  errors,
  games,
};

if (games.length === 0 && errors.length > 0 && fs.existsSync(OUT_PATH)) {
  console.warn('All feeds errored; keeping previous espn-scoreboard.json intact.');
  process.exit(0);
}
fs.writeFileSync(OUT_PATH, JSON.stringify(snapshot, null, 2) + '\n');
console.log(`Saved ${OUT_PATH}: ${games.length} total games across NFL/NBA/NHL.`);
