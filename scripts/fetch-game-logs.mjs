// Fetches REAL player game logs for all 18 tracked EdgeOutlier players:
// - NHL (4 players): Official NHL public web API (api-web.nhle.com) — free, no key
// - NBA (8 players): ESPN public athlete gamelog API — free, no key
// - NFL (6 players): ESPN public athlete gamelog API — free, no key
//
// Saves compact JSON to data/game-logs.json matching EdgeOutlier's RAW_PROPS game format.
// Zero Odds API credits used. Safe to run nightly in GitHub Actions.
//
// Usage:
//   node scripts/fetch-game-logs.mjs

import fs from 'node:fs';
import path from 'node:path';

const OUT_PATH = path.resolve(process.cwd(), 'data', 'game-logs.json');
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });

const UA = 'Mozilla/5.0 EdgeOutlier/1.6';

const PLAYERS = [
  // NFL (6)
  { id: 'shedeur-sanders-cle', sport: 'NFL', name: 'Shedeur Sanders', espnId: '4432762', stat: 'PASS YDS', opp: 'PIT' },
  { id: 'josh-allen-buf',      sport: 'NFL', name: 'Josh Allen',      espnId: '3918298', stat: 'PASS YDS', opp: 'MIA' },
  { id: 'jahmyr-gibbs-det',    sport: 'NFL', name: 'Jahmyr Gibbs',    espnId: '4429795', stat: 'RUSH YDS', opp: 'CHI' },
  { id: 'joe-burrow-cin',      sport: 'NFL', name: 'Joe Burrow',      espnId: '3915511', stat: 'PASS YDS', opp: 'BAL' },
  { id: 'jaxon-smith-njigba-sea', sport: 'NFL', name: 'Jaxon Smith-Njigba', espnId: '4430878', stat: 'REC YDS', opp: 'SF' },
  { id: 'myles-garrett-lar',   sport: 'NFL', name: 'Myles Garrett',   espnId: '3122132', stat: 'SACKS',    opp: 'PIT' },

  // NBA (8)
  { id: 'luka-doncic-lal',     sport: 'NBA', name: 'Luka Dončić',     espnId: '3945274', stat: 'PTS', opp: 'PHX' },
  { id: 'nikola-jokic-den',    sport: 'NBA', name: 'Nikola Jokić',    espnId: '3112335', stat: 'PRA', opp: 'LAL' },
  { id: 'victor-wembanyama-sas', sport: 'NBA', name: 'Victor Wembanyama', espnId: '5104157', stat: 'REB', opp: 'DEN' },
  { id: 'shai-okc',            sport: 'NBA', name: 'Shai Gilgeous-Alexander', espnId: '4278073', stat: 'PTS', opp: 'DEN' },
  { id: 'giannis-mia',         sport: 'NBA', name: 'Giannis Antetokounmpo', espnId: '3032977', stat: 'PTS', opp: 'BOS' },
  { id: 'jayson-tatum-bos',    sport: 'NBA', name: 'Jayson Tatum',    espnId: '4065648', stat: 'PRA', opp: 'MIA' },
  { id: 'cooper-flagg-dal',    sport: 'NBA', name: 'Cooper Flagg',    espnId: '5041939', stat: 'PRA', opp: 'GSW' },
  { id: 'scottie-barnes-tor',  sport: 'NBA', name: 'Scottie Barnes',  espnId: '4433134', stat: 'PTS', opp: 'BOS' },

  // NHL (4)
  { id: 'connor-mcdavid-edm',  sport: 'NHL', name: 'Connor McDavid',  nhlId: '8478402', stat: 'PTS', opp: 'SJS' },
  { id: 'leon-draisaitl-edm',  sport: 'NHL', name: 'Leon Draisaitl',  nhlId: '8477934', stat: 'PTS', opp: 'SJS' },
  { id: 'evan-bouchard-edm',   sport: 'NHL', name: 'Evan Bouchard',   nhlId: '8480803', stat: 'AST', opp: 'SJS' },
  { id: 'kirill-kaprizov-min', sport: 'NHL', name: 'Kirill Kaprizov', nhlId: '8478864', stat: 'PTS', opp: 'STL' },
];

async function fetchJson(url) {
  const resp = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
  return resp.json();
}

function fmtShortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function calcRestDays(dates) {
  const rests = [];
  for (let i = 0; i < dates.length; i++) {
    if (i === dates.length - 1 || !dates[i] || !dates[i + 1]) {
      rests.push(null);
      continue;
    }
    const diff = Math.round((new Date(dates[i]) - new Date(dates[i + 1])) / 86_400_000);
    rests.push(Number.isFinite(diff) && diff >= 0 ? Math.max(0, diff - 1) : null);
  }
  return rests;
}

function collectEspnEvents(data) {
  const out = [];
  const meta = data && data.events ? data.events : {};
  const seasonTypes = Array.isArray(data && data.seasonTypes) ? data.seasonTypes : [];
  for (const st of seasonTypes) {
    const cats = Array.isArray(st.categories) ? st.categories : [];
    for (const c of cats) {
      const evs = Array.isArray(c.events) ? c.events : [];
      for (const ev of evs) {
        const info = meta[ev.eventId] || {};
        out.push({
          eventId: ev.eventId,
          gameDate: info.gameDate || '',
          opp: (info.opponent && info.opponent.abbreviation) || 'OPP',
          home: info.atVs === 'vs',
          week: info.week || null,
          stats: Array.isArray(ev.stats) ? ev.stats : [],
        });
      }
    }
  }
  out.sort((a, b) => String(b.gameDate).localeCompare(String(a.gameDate)));
  return out;
}

function extractEspnStatValue(p, labels, names, rowStats) {
  const pairs = labels.map((l, i) => ({
    label: String(l || '').toUpperCase(),
    name: String((names && names[i]) || '').toLowerCase(),
    raw: rowStats[i],
  }));
  const findNum = pred => {
    const hit = pairs.find(pred);
    if (!hit) return null;
    const v = parseFloat(String(hit.raw ?? '').replace(/,/g, ''));
    return Number.isFinite(v) ? v : null;
  };

  if (p.sport === 'NBA') {
    const pts = findNum(x => x.label === 'PTS');
    const reb = findNum(x => x.label === 'REB');
    const ast = findNum(x => x.label === 'AST');
    if (p.stat === 'PTS') return pts;
    if (p.stat === 'REB') return reb;
    if (p.stat === 'AST') return ast;
    if (p.stat === 'PRA') {
      if (pts == null && reb == null && ast == null) return null;
      return (pts || 0) + (reb || 0) + (ast || 0);
    }
  }

  if (p.sport === 'NFL') {
    if (p.stat === 'PASS YDS') return findNum(x => x.name === 'passingyards' || (x.label === 'YDS' && x.name.includes('pass')));
    if (p.stat === 'RUSH YDS') return findNum(x => x.name === 'rushingyards' || (x.label === 'YDS' && x.name.includes('rush')));
    if (p.stat === 'REC YDS')  return findNum(x => x.name === 'receivingyards' || (x.label === 'YDS' && x.name.includes('rec')));
    if (p.stat === 'SACKS')    return findNum(x => x.name === 'sacks' || x.label === 'SACK' || x.label === 'SCKS');
  }
  return null;
}

async function fetchNhlPlayer(p) {
  const url = `https://api-web.nhle.com/v1/player/${p.nhlId}/game-log/now`;
  const d = await fetchJson(url);
  const raw = Array.isArray(d && d.gameLog) ? d.gameLog.slice(0, 20) : [];
  const dates = raw.map(g => g.gameDate);
  const rests = calcRestDays(dates);
  const games = raw.map((g, i) => {
    const opp = String(g.opponentAbbrev || 'OPP').toUpperCase();
    const stat = p.stat === 'AST' ? Number(g.assists ?? 0) : Number(g.points ?? 0);
    const isH2H = opp === p.opp;
    return {
      idx: i,
      date: fmtShortDate(g.gameDate),
      rawDate: g.gameDate,
      opp,
      home: g.homeRoadFlag === 'H',
      rest: rests[i],
      oppRank: null,
      stat: Number.isFinite(stat) ? stat : 0,
      isH2H,
      note: isH2H ? `H2H vs ${p.opp}` : `${g.goals ?? 0}G ${g.assists ?? 0}A`,
    };
  });
  return { source: 'nhl-api', count: games.length, games };
}

async function fetchEspnPlayer(p) {
  const sportPath = p.sport === 'NBA' ? 'basketball/nba' : 'football/nfl';
  const url = `https://site.web.api.espn.com/apis/common/v3/sports/${sportPath}/athletes/${p.espnId}/gamelog`;
  const d = await fetchJson(url);
  const labels = Array.isArray(d && d.labels) ? d.labels : [];
  const names = Array.isArray(d && d.names) ? d.names : [];
  const events = collectEspnEvents(d).slice(0, 20);
  const rests = calcRestDays(events.map(e => e.gameDate));
  const games = [];
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const val = extractEspnStatValue(p, labels, names, ev.stats);
    if (val === null) continue;
    const opp = String(ev.opp || 'OPP').toUpperCase();
    const isH2H = opp === p.opp;
    const labelDate = p.sport === 'NFL' && ev.week ? `Wk ${ev.week}` : fmtShortDate(ev.gameDate);
    games.push({
      idx: games.length,
      date: labelDate,
      rawDate: String(ev.gameDate || '').slice(0, 10),
      opp,
      home: Boolean(ev.home),
      rest: rests[i],
      oppRank: null,
      stat: val,
      isH2H,
      note: isH2H ? `H2H vs ${p.opp}` : 'Real log',
    });
  }
  return { source: 'espn-public', count: games.length, games };
}

const outPlayers = {};
let okCount = 0;
let totalGames = 0;

for (const p of PLAYERS) {
  try {
    const res = p.sport === 'NHL' ? await fetchNhlPlayer(p) : await fetchEspnPlayer(p);
    if (res.count > 0) {
      outPlayers[p.id] = {
        sport: p.sport,
        name: p.name,
        stat: p.stat,
        source: res.source,
        games: res.games,
      };
      okCount++;
      totalGames += res.count;
      console.log(`[OK] ${p.sport} ${p.name}: ${res.count} games (latest: ${res.games[0].date} vs ${res.games[0].opp} = ${res.games[0].stat})`);
    } else {
      console.log(`[EMPTY] ${p.sport} ${p.name}: 0 games matched`);
    }
  } catch (err) {
    console.warn(`[WARN] ${p.sport} ${p.name}: ${err.message || err}`);
  }
}

const snapshot = {
  updatedAt: new Date().toISOString(),
  playersSynced: okCount,
  playersTracked: PLAYERS.length,
  totalGames,
  players: outPlayers,
};

fs.writeFileSync(OUT_PATH, JSON.stringify(snapshot, null, 2));
console.log(`Wrote ${OUT_PATH} (${okCount}/${PLAYERS.length} players, ${totalGames} real game logs)`);
