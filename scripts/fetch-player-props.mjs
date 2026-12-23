// Fetches REAL US sportsbook player props from The Odds API for featured
// upcoming NFL, NBA, and NHL games that contain players tracked in EdgeOutlier.
//
// Free-tier safe design:
//   - Reuses event IDs already saved in data/live-data.json (0 credits spent on /events).
//   - Fetches ONLY the specific prop markets needed by tracked players in that game.
//   - Checks x-requests-remaining after EVERY call and stops immediately if below
//     MIN_CREDITS_BUFFER (default: 80) so it never starves update-live-data.yml.
//   - Merges into data/player-props.json so earlier quotes stay visible until stale (>24h).
//
// Usage:
//   ODDS_API_KEY=your_key node scripts/fetch-player-props.mjs

import fs from 'node:fs';
import path from 'node:path';

const API_KEY = process.env.ODDS_API_KEY || '';
if (!API_KEY) {
  console.error('Missing ODDS_API_KEY environment variable. Add it in GitHub Repo Settings -> Secrets and variables -> Actions.');
  process.exit(1);
}

const MAX_EVENTS = Math.max(1, Number(process.env.MAX_EVENTS || 2));
const MIN_CREDITS_BUFFER = Math.max(0, Number(process.env.MIN_CREDITS_BUFFER || 80));

const LIVE_DATA_PATH = path.resolve(process.cwd(), 'data', 'live-data.json');
const OUT_PATH = path.resolve(process.cwd(), 'data', 'player-props.json');
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });

const SPORT_KEY_BY_LEAGUE = {
  NFL: 'americanfootball_nfl',
  NBA: 'basketball_nba',
  NHL: 'icehockey_nhl',
};

// Map The Odds API bookmaker keys -> EdgeOutlier book codes
const BOOK_MAP = {
  draftkings: 'DK',
  fanduel: 'FD',
  betmgm: 'MGM',
  williamhill_us: 'CZR',
  espnbet: 'ESPN',
  fanatics: 'FAN',
  betrivers: 'BR',
  ballybet: 'BAL',
  fliff: 'FLF',
  kalshi: 'KAL',
  pinnacle: 'PIN',
  lowvig: 'LOW',
};

// Tracked players in EdgeOutlier + their exact Odds API market key
const TRACKED_PROPS = [
  { id: 'shedeur-sanders-cle', sport: 'NFL', teamName: 'Cleveland Browns', player: 'Shedeur Sanders', market: 'player_pass_yds', stat: 'PASS YDS' },
  { id: 'josh-allen-buf', sport: 'NFL', teamName: 'Buffalo Bills', player: 'Josh Allen', market: 'player_pass_yds', stat: 'PASS YDS' },
  { id: 'jahmyr-gibbs-det', sport: 'NFL', teamName: 'Detroit Lions', player: 'Jahmyr Gibbs', market: 'player_rush_yds', stat: 'RUSH YDS' },
  { id: 'joe-burrow-cin', sport: 'NFL', teamName: 'Cincinnati Bengals', player: 'Joe Burrow', market: 'player_pass_yds', stat: 'PASS YDS' },
  { id: 'jaxon-smith-njigba-sea', sport: 'NFL', teamName: 'Seattle Seahawks', player: 'Jaxon Smith-Njigba', market: 'player_reception_yds', stat: 'REC YDS' },
  { id: 'myles-garrett-lar', sport: 'NFL', teamName: 'Los Angeles Rams', player: 'Myles Garrett', market: 'player_sacks', stat: 'SACKS' },

  { id: 'luka-doncic-lal', sport: 'NBA', teamName: 'Los Angeles Lakers', player: 'Luka Doncic', market: 'player_points', stat: 'PTS' },
  { id: 'nikola-jokic-den', sport: 'NBA', teamName: 'Denver Nuggets', player: 'Nikola Jokic', market: 'player_points_rebounds_assists', stat: 'PRA' },
  { id: 'victor-wembanyama-sas', sport: 'NBA', teamName: 'San Antonio Spurs', player: 'Victor Wembanyama', market: 'player_rebounds', stat: 'REB' },
  { id: 'shai-okc', sport: 'NBA', teamName: 'Oklahoma City Thunder', player: 'Shai Gilgeous-Alexander', market: 'player_points', stat: 'PTS' },
  { id: 'giannis-mia', sport: 'NBA', teamName: 'Miami Heat', player: 'Giannis Antetokounmpo', market: 'player_points', stat: 'PTS' },
  { id: 'jayson-tatum-bos', sport: 'NBA', teamName: 'Boston Celtics', player: 'Jayson Tatum', market: 'player_points_rebounds_assists', stat: 'PRA' },
  { id: 'cooper-flagg-dal', sport: 'NBA', teamName: 'Dallas Mavericks', player: 'Cooper Flagg', market: 'player_points_rebounds_assists', stat: 'PRA' },
  { id: 'scottie-barnes-tor', sport: 'NBA', teamName: 'Toronto Raptors', player: 'Scottie Barnes', market: 'player_points', stat: 'PTS' },

  { id: 'connor-mcdavid-edm', sport: 'NHL', teamName: 'Edmonton Oilers', player: 'Connor McDavid', market: 'player_points', stat: 'PTS' },
  { id: 'leon-draisaitl-edm', sport: 'NHL', teamName: 'Edmonton Oilers', player: 'Leon Draisaitl', market: 'player_points', stat: 'PTS' },
  { id: 'evan-bouchard-edm', sport: 'NHL', teamName: 'Edmonton Oilers', player: 'Evan Bouchard', market: 'player_assists', stat: 'AST' },
  { id: 'kirill-kaprizov-min', sport: 'NHL', teamName: 'Minnesota Wild', player: 'Kirill Kaprizov', market: 'player_points', stat: 'PTS' },
];

function normName(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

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

// Load existing snapshot so we can merge fresh quotes without wiping earlier games
let existing = { source: 'the-odds-api', updatedAt: null, quota: {}, props: {} };
if (fs.existsSync(OUT_PATH)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(OUT_PATH, 'utf8'));
    if (parsed && typeof parsed === 'object') {
      existing = {
        ...existing,
        ...parsed,
        props: parsed.props && typeof parsed.props === 'object' ? parsed.props : {},
      };
    }
  } catch (err) {
    console.warn('Could not parse existing player-props.json, starting fresh:', err.message);
  }
}

// Reuse upcoming games from data/live-data.json (0 credits spent on /events!)
if (!fs.existsSync(LIVE_DATA_PATH)) {
  console.log('data/live-data.json not found — exiting cleanly.');
  process.exit(0);
}
const liveData = JSON.parse(fs.readFileSync(LIVE_DATA_PATH, 'utf8'));
const games = Array.isArray(liveData.games) ? liveData.games : [];

// Seed quota check from live-data.json if available
if (liveData.quota && typeof liveData.quota.remaining === 'number') {
  lastRemaining = liveData.quota.remaining;
  lastUsed = liveData.quota.used ?? null;
  if (lastRemaining < MIN_CREDITS_BUFFER) {
    console.log(`Skipping props fetch to protect free quota (remaining=${lastRemaining} < buffer=${MIN_CREDITS_BUFFER}).`);
    existing.updatedAt = existing.updatedAt || new Date().toISOString();
    existing.quota = { remaining: lastRemaining, used: lastUsed, buffer: MIN_CREDITS_BUFFER, skippedReason: 'low-quota-buffer' };
    fs.writeFileSync(OUT_PATH, JSON.stringify(existing, null, 2) + '\n');
    process.exit(0);
  }
}

const nowMs = Date.now();
const candidates = [];

for (const g of games) {
  if (!g || g.completed || !g.id || !SPORT_KEY_BY_LEAGUE[g.sport]) continue;
  const startMs = Date.parse(g.commenceTime || '');
  // Only target upcoming games (not already started >15m ago, within next 4 days)
  if (!Number.isFinite(startMs) || startMs < nowMs - 15 * 60 * 1000 || startMs > nowMs + 96 * 3600 * 1000) continue;

  const matched = TRACKED_PROPS.filter(p =>
    p.sport === g.sport && (p.teamName === g.homeTeam || p.teamName === g.awayTeam)
  );
  if (!matched.length) continue;

  const markets = [...new Set(matched.map(p => p.market))];
  candidates.push({ game: g, matched, markets, startMs });
}

// Prioritize soonest games, then games with the most tracked players
candidates.sort((a, b) => {
  const soonDiff = (Math.floor(a.startMs / (6 * 3600 * 1000))) - (Math.floor(b.startMs / (6 * 3600 * 1000)));
  if (soonDiff !== 0) return soonDiff;
  return b.matched.length - a.matched.length;
});

const selected = candidates.slice(0, MAX_EVENTS);
console.log(`Found ${candidates.length} candidate games; fetching up to ${selected.length} (buffer=${MIN_CREDITS_BUFFER} credits).`);

let eventsFetched = 0;
let propsUpdated = 0;
const fetchedAt = new Date().toISOString();
const errors = [];

for (const item of selected) {
  if (lastRemaining !== null && lastRemaining < MIN_CREDITS_BUFFER) {
    console.log(`Stopping early — remaining=${lastRemaining} < buffer=${MIN_CREDITS_BUFFER}`);
    break;
  }

  const sportKey = SPORT_KEY_BY_LEAGUE[item.game.sport];
  const marketsParam = item.markets.join(',');
  const url = `https://api.the-odds-api.com/v4/sports/${sportKey}/events/${encodeURIComponent(item.game.id)}/odds?apiKey=${encodeURIComponent(API_KEY)}&regions=us&markets=${encodeURIComponent(marketsParam)}&oddsFormat=american`;

  try {
    const data = await fetchJson(url);
    eventsFetched += 1;
    const bookmakers = Array.isArray(data.bookmakers) ? data.bookmakers : [];

    for (const tp of item.matched) {
      const targetNorm = normName(tp.player);
      const booksOut = {};

      for (const bm of bookmakers) {
        const code = BOOK_MAP[bm.key];
        if (!code || !Array.isArray(bm.markets)) continue;
        const mkt = bm.markets.find(m => m.key === tp.market);
        if (!mkt || !Array.isArray(mkt.outcomes)) continue;

        const matchingOutcomes = mkt.outcomes.filter(o => normName(o.description) === targetNorm);
        if (!matchingOutcomes.length) continue;

        // Group by line point so we always pick the main line (most balanced Over/Under juice)
        // instead of blindly taking the first alternate line returned by a bookmaker.
        const byPoint = new Map();
        for (const o of matchingOutcomes) {
          if (!o || typeof o.point !== 'number' || typeof o.price !== 'number') continue;
          const k = String(o.point);
          if (!byPoint.has(k)) byPoint.set(k, { line: o.point, over: null, under: null });
          const slot = byPoint.get(k);
          const side = String(o.name || '').toLowerCase();
          if (side === 'over') slot.over = o.price;
          else if (side === 'under') slot.under = o.price;
        }
        const candidates = [...byPoint.values()];
        if (!candidates.length) continue;
        const twoSided = candidates.filter(c => typeof c.over === 'number' && typeof c.under === 'number');
        const pool = twoSided.length ? twoSided : candidates;
        pool.sort((a, b) => {
          const dA = (typeof a.over === 'number' && typeof a.under === 'number') ? Math.abs(a.over - a.under) : 9999;
          const dB = (typeof b.over === 'number' && typeof b.under === 'number') ? Math.abs(b.over - b.under) : 9999;
          return dA - dB;
        });
        const bestLine = pool[0];

        booksOut[code] = {
          bookTitle: bm.title || bm.key,
          line: bestLine.line,
          over: bestLine.over,
          under: bestLine.under,
          lastUpdate: bm.last_update || mkt.last_update || fetchedAt,
        };
      }

      if (Object.keys(booksOut).length > 0) {
        existing.props[tp.id] = {
          id: tp.id,
          player: tp.player,
          sport: tp.sport,
          market: tp.market,
          stat: tp.stat,
          eventId: item.game.id,
          awayTeam: item.game.awayTeam,
          homeTeam: item.game.homeTeam,
          commenceTime: item.game.commenceTime,
          fetchedAt,
          books: booksOut,
        };
        propsUpdated += 1;
      }
    }

    console.log(`[${item.game.sport}] ${item.game.awayTeam} @ ${item.game.homeTeam} -> fetched (${marketsParam}), remaining=${lastRemaining}`);
  } catch (err) {
    const msg = err?.message || String(err);
    console.warn(`[${item.game.sport}] ${item.game.id} error:`, msg);
    errors.push(`${item.game.sport}/${item.game.id}: ${msg}`);
  }
}

// Drop props older than 72 hours so stale games don't linger forever
for (const [id, entry] of Object.entries(existing.props)) {
  const ts = Date.parse(entry?.fetchedAt || '');
  if (!Number.isFinite(ts) || nowMs - ts > 72 * 3600 * 1000) {
    delete existing.props[id];
  }
}

const snapshot = {
  source: 'the-odds-api',
  updatedAt: fetchedAt,
  eventsFetched,
  propsUpdated,
  totalProps: Object.keys(existing.props).length,
  quota: {
    remaining: lastRemaining,
    used: lastUsed,
    buffer: MIN_CREDITS_BUFFER,
  },
  errors: errors.slice(0, 5),
  props: existing.props,
};

fs.writeFileSync(OUT_PATH, JSON.stringify(snapshot, null, 2) + '\n');
console.log(`Saved ${OUT_PATH}: ${snapshot.totalProps} total real props (${propsUpdated} updated this run).`);
