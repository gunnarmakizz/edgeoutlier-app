// Fetches live NFL, NBA, and NHL scores & h2h odds from The Odds API
// and saves a compact snapshot to data/live-data.json.
//
// Cost: 1 credit (odds h2h, us) + 1 credit (scores) = 2 credits per league (6 credits/run).
// At 2 runs/day => ~360 credits/month (safely within the 500/month free tier).
//
// Usage:
//   ODDS_API_KEY=your_key node scripts/fetch-live-data.mjs

import fs from 'node:fs';
import path from 'node:path';

const API_KEY = process.env.ODDS_API_KEY || '';
if (!API_KEY) {
  console.error('Missing ODDS_API_KEY environment variable. Add it in GitHub Repo Settings -> Secrets and variables -> Actions.');
  process.exit(1);
}

const SPORTS = [
  { code: 'NFL', key: 'americanfootball_nfl' },
  { code: 'NBA', key: 'basketball_nba' },
  { code: 'NHL', key: 'icehockey_nhl' },
];

const OUT_PATH = path.resolve(process.cwd(), 'data', 'live-data.json');
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });

let lastRemaining = null;
let lastUsed = null;

async function fetchJson(url) {
  const resp = await fetch(url);
  const rem = resp.headers.get('x-requests-remaining');
  const used = resp.headers.get('x-requests-used');
  if (rem !== null) lastRemaining = Number(rem);
  if (used !== null) lastUsed = Number(used);
  if (!resp.ok) {
    const txt = await resp.text().catch(() => '');
    throw new Error(`HTTP ${resp.status}: ${txt.slice(0, 180)}`);
  }
  return resp.json();
}

function summarizeBookmakers(bookmakers) {
  const out = {};
  if (!Array.isArray(bookmakers)) return out;
  for (const b of bookmakers) {
    const h2h = Array.isArray(b.markets) ? b.markets.find(m => m.key === 'h2h') : null;
    if (!h2h || !Array.isArray(h2h.outcomes)) continue;
    const prices = {};
    for (const o of h2h.outcomes) {
      if (o && o.name && typeof o.price === 'number') prices[o.name] = o.price;
    }
    if (Object.keys(prices).length >= 2) {
      out[b.key] = { title: b.title || b.key, h2h: prices };
    }
  }
  return out;
}

const sportsOut = {};
const allGames = [];

for (const sp of SPORTS) {
  const oddsUrl = `https://api.the-odds-api.com/v4/sports/${sp.key}/odds/?apiKey=${encodeURIComponent(API_KEY)}&regions=us&markets=h2h&oddsFormat=american`;
  const scoresUrl = `https://api.the-odds-api.com/v4/sports/${sp.key}/scores/?apiKey=${encodeURIComponent(API_KEY)}`;

  const [oddsRes, scoresRes] = await Promise.allSettled([fetchJson(oddsUrl), fetchJson(scoresUrl)]);
  const oddsArr = oddsRes.status === 'fulfilled' && Array.isArray(oddsRes.value) ? oddsRes.value : [];
  const scoresArr = scoresRes.status === 'fulfilled' && Array.isArray(scoresRes.value) ? scoresRes.value : [];

  if (oddsRes.status === 'rejected') console.warn(`[${sp.code}] odds error:`, oddsRes.reason?.message || oddsRes.reason);
  if (scoresRes.status === 'rejected') console.warn(`[${sp.code}] scores error:`, scoresRes.reason?.message || scoresRes.reason);

  const byId = new Map();
  for (const g of scoresArr) {
    byId.set(g.id, {
      id: g.id,
      sport: sp.code,
      homeTeam: g.home_team,
      awayTeam: g.away_team,
      commenceTime: g.commence_time,
      completed: Boolean(g.completed),
      scores: Array.isArray(g.scores) ? g.scores : null,
      lastUpdate: g.last_update || null,
      books: {},
    });
  }
  for (const g of oddsArr) {
    const existing = byId.get(g.id) || {
      id: g.id,
      sport: sp.code,
      homeTeam: g.home_team,
      awayTeam: g.away_team,
      commenceTime: g.commence_time,
      completed: false,
      scores: null,
      lastUpdate: null,
      books: {},
    };
    existing.books = summarizeBookmakers(g.bookmakers);
    byId.set(g.id, existing);
  }

  const list = [...byId.values()].sort((a, b) => String(a.commenceTime).localeCompare(String(b.commenceTime)));
  sportsOut[sp.code] = list.length;
  allGames.push(...list);
  console.log(`[${sp.code}] saved ${list.length} games`);
}

const snapshot = {
  source: 'the-odds-api',
  updatedAt: new Date().toISOString(),
  quota: {
    remaining: lastRemaining,
    used: lastUsed,
  },
  counts: sportsOut,
  games: allGames,
};

fs.writeFileSync(OUT_PATH, JSON.stringify(snapshot, null, 2));
console.log(`Wrote ${OUT_PATH} (${allGames.length} total games, quota remaining: ${lastRemaining})`);
