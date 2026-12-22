// EdgeOutlier Live Odds & Scoreboard Proxy (zero-dependency Node 22+)
// Keeps your API key off the client APK and caches responses to protect quota.
//
// Usage:
//   ODDS_API_KEY=your_key_here PORT=8787 node server/live-odds-proxy.mjs
//
// Endpoints:
//   GET /health
//   GET /api/odds/:sport   (sport: nfl | nba | nhl)
//   GET /api/scores/:sport (sport: nfl | nba | nhl)

import http from 'node:http';

const PORT = Number(process.env.PORT || 8787);
const ODDS_API_KEY = process.env.ODDS_API_KEY || '';
const CACHE_TTL_MS = Number(process.env.CACHE_TTL_MS || 60_000);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';

const SPORT_KEYS = {
  nfl: 'americanfootball_nfl',
  nba: 'basketball_nba',
  nhl: 'icehockey_nhl',
};

const cache = new Map();

function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'public, max-age=30',
  });
  res.end(JSON.stringify(body));
}

async function fetchCached(cacheKey, url) {
  const now = Date.now();
  const hit = cache.get(cacheKey);
  if (hit && now - hit.ts < CACHE_TTL_MS) {
    return { ...hit.payload, cached: true };
  }
  const resp = await fetch(url);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Upstream ${resp.status}: ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  const payload = {
    source: 'the-odds-api',
    fetchedAt: new Date(now).toISOString(),
    remainingQuota: resp.headers.get('x-requests-remaining'),
    usedQuota: resp.headers.get('x-requests-used'),
    data,
  };
  cache.set(cacheKey, { ts: now, payload });
  return { ...payload, cached: false };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  if (url.pathname === '/health') {
    return sendJson(res, 200, {
      ok: true,
      oddsKeyConfigured: Boolean(ODDS_API_KEY),
      cacheTtlMs: CACHE_TTL_MS,
      sports: Object.keys(SPORT_KEYS),
    });
  }

  const match = url.pathname.match(/^\/api\/(odds|scores)\/(nfl|nba|nhl)$/);
  if (!match) {
    return sendJson(res, 404, { error: 'Not found. Try /health, /api/odds/{nfl|nba|nhl}, or /api/scores/{nfl|nba|nhl}' });
  }

  const [, kind, sport] = match;
  if (!ODDS_API_KEY) {
    return sendJson(res, 503, {
      error: 'ODDS_API_KEY is not configured on the server.',
      setup: 'Set ODDS_API_KEY from https://the-odds-api.com/ and restart the proxy.',
    });
  }

  const sportKey = SPORT_KEYS[sport];
  const upstream =
    kind === 'odds'
      ? `https://api.the-odds-api.com/v4/sports/${sportKey}/odds/?apiKey=${encodeURIComponent(ODDS_API_KEY)}&regions=us&markets=h2h,spreads,totals&oddsFormat=american`
      : `https://api.the-odds-api.com/v4/sports/${sportKey}/scores/?apiKey=${encodeURIComponent(ODDS_API_KEY)}&daysFrom=2`;

  try {
    const payload = await fetchCached(`${kind}:${sport}`, upstream);
    return sendJson(res, 200, payload);
  } catch (err) {
    return sendJson(res, 502, { error: String(err.message || err) });
  }
});

server.listen(PORT, () => {
  console.log(`EdgeOutlier proxy listening on http://localhost:${PORT} (odds key: ${ODDS_API_KEY ? 'set' : 'missing'})`);
});
