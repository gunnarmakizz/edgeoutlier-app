# Live Odds & Scoreboard Backend

EdgeOutlier currently bundles offline sample data so the APK runs with zero server dependencies.  
When you are ready for live odds and live game scores, run `live-odds-proxy.mjs` behind HTTPS so your API key is **never** shipped inside the Android app.

## Quick Start

1. Get a free API key from [The Odds API](https://the-odds-api.com/) (`500` requests/month on the free tier).
2. Run locally with Node 22+:
   ```bash
   ODDS_API_KEY="your_key_here" PORT=8787 node server/live-odds-proxy.mjs
   ```
3. Verify health:
   ```bash
   curl http://localhost:8787/health
   curl http://localhost:8787/api/scores/nfl
   curl http://localhost:8787/api/odds/nba
   ```

## Endpoints

| Route | Purpose |
|---|---|
| `GET /health` | Confirms proxy status & whether `ODDS_API_KEY` is configured |
| `GET /api/odds/{nfl\|nba\|nhl}` | Live US sportsbook lines (`h2h`, `spreads`, `totals`, American odds) |
| `GET /api/scores/{nfl\|nba\|nhl}` | Live & recent scores (`daysFrom=2`) |

Responses are cached in memory for `CACHE_TTL_MS` (default `60000` ms / 60 seconds) to protect your monthly API quota.

## Deploying

Deploy `live-odds-proxy.mjs` to any Node 22 host (Cloud Run, Fly.io, Render, Railway) with:
- Environment variable `ODDS_API_KEY`
- Environment variable `ALLOWED_ORIGIN` (optional, defaults to `*`)
- HTTPS enabled

Then point EdgeOutlier's live fetch base URL to your deployed HTTPS endpoint (and update `PRIVACY_POLICY.md` and the Play Console Data Safety form if you add any user accounts or analytics).
