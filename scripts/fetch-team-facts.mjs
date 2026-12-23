// Fetches real team standings, splits, scoring averages, streaks & computed Edge Facts
// for all 94 major league teams (32 NFL, 30 NBA, 32 NHL).
// - NFL (32): ESPN public standings JSON (free, no key)
// - NBA (30): ESPN public standings JSON (free, no key)
// - NHL (32): NHL official public standings API (free, no key)
//
// Saves compact JSON to data/team-facts.json. Zero Odds API credits used.
//
// Usage:
//   node scripts/fetch-team-facts.mjs

import fs from 'node:fs';
import path from 'node:path';

const OUT_PATH = path.resolve(process.cwd(), 'data', 'team-facts.json');
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
const UA = 'Mozilla/5.0 EdgeOutlier/1.7';

async function fetchJson(url) {
  const resp = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
  return resp.json();
}

function statMap(entry) {
  const m = {};
  for (const s of (entry.stats || [])) {
    if (s && s.name) m[s.name] = s.displayValue ?? String(s.value ?? '');
  }
  return m;
}

function parseWinPct(recStr) {
  if (!recStr) return null;
  const parts = String(recStr).split('-').map(n => Number(n));
  if (parts.length < 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return null;
  const total = parts[0] + parts[1] + (Number.isFinite(parts[2]) ? parts[2] : 0);
  return total > 0 ? parts[0] / total : null;
}

function parseStreakCount(st) {
  const m = String(st || '').match(/^([WLOT]+)(\d+)$/i);
  return m ? { type: m[1].toUpperCase(), count: Number(m[2]) } : null;
}

function buildEdgeFact(t) {
  const unit = t.league === 'NHL' ? 'G/gm' : 'PPG';
  const st = parseStreakCount(t.streak);
  const homePct = parseWinPct(t.home);
  const roadPct = parseWinPct(t.road);
  const splitGap = (homePct !== null && roadPct !== null) ? homePct - roadPct : 0;

  if (st && st.type === 'W' && st.count >= 4) {
    return `Hot streak: Won ${st.count} straight${t.l10 ? ` (${t.l10} L10)` : ''}${t.defRank && t.defRank <= 10 ? ` · #${t.defRank} defense (${t.paPg} ${unit})` : ''}.`;
  }
  if (st && st.type === 'L' && st.count >= 4) {
    return `Cold skid: Lost ${st.count} straight${t.l10 ? ` (${t.l10} L10)` : ''}${t.paPg != null ? ` · allowing ${t.paPg} ${unit}` : ''}.`;
  }
  if (t.defRank && t.defRank <= 5) {
    return `Elite defense: #${t.defRank} ${t.league} allowing ${t.paPg} ${unit} (${t.diffStr} diff).`;
  }
  if (t.offRank && t.offRank <= 5) {
    return `Top offense: #${t.offRank} ${t.league} scoring ${t.pfPg} ${unit} (${t.diffStr} diff).`;
  }
  if (Math.abs(splitGap) >= 0.25) {
    return splitGap > 0
      ? `Strong home split: ${t.home} at home vs. ${t.road} on road.`
      : `Road warriors: ${t.road} on road vs. ${t.home} at home.`;
  }
  if (t.defRank && t.defRank >= (t.totalTeams - 4)) {
    return `Soft defense target: #${t.defRank} ${t.league} allowing ${t.paPg} ${unit}.`;
  }
  if (t.l10) {
    return `Form: ${t.l10} in last 10 · ${t.pfPg} for / ${t.paPg} against ${unit} (${t.diffStr} diff).`;
  }
  return `Splits: ${t.home} home · ${t.road} road · ${t.pfPg} PF / ${t.paPg} PA ${unit}.`;
}

function addRanks(list) {
  const total = list.length;
  const byDef = [...list].sort((a, b) => (a.paPg ?? 999) - (b.paPg ?? 999));
  byDef.forEach((t, i) => { t.defRank = i + 1; t.totalTeams = total; });
  const byOff = [...list].sort((a, b) => (b.pfPg ?? -999) - (a.pfPg ?? -999));
  byOff.forEach((t, i) => { t.offRank = i + 1; });
  for (const t of list) t.edgeFact = buildEdgeFact(t);
}

async function fetchEspnLeague(league, sportPath) {
  const d = await fetchJson(`https://site.api.espn.com/apis/v2/sports/${sportPath}/standings`);
  const list = [];
  for (const child of (d.children || [])) {
    for (const ent of (child.standings?.entries || [])) {
      const m = statMap(ent);
      const wins = Number(m.wins ?? 0);
      const losses = Number(m.losses ?? 0);
      const ties = Number(m.ties ?? 0);
      const gp = Math.max(1, wins + losses + ties);
      const pfPgRaw = m.avgPointsFor != null ? Number(m.avgPointsFor) : (Number(m.pointsFor ?? 0) / gp);
      const paPgRaw = m.avgPointsAgainst != null ? Number(m.avgPointsAgainst) : (Number(m.pointsAgainst ?? 0) / gp);
      const pfPg = Number.isFinite(pfPgRaw) ? Number(pfPgRaw.toFixed(1)) : null;
      const paPg = Number.isFinite(paPgRaw) ? Number(paPgRaw.toFixed(1)) : null;
      const diffNum = (pfPg != null && paPg != null) ? Number((pfPg - paPg).toFixed(1)) : 0;
      const diffStr = `${diffNum > 0 ? '+' : ''}${diffNum.toFixed(1)}`;
      list.push({
        league,
        abbr: ent.team?.abbreviation || '',
        fullName: ent.team?.displayName || '',
        record: m.overall || `${wins}-${losses}`,
        home: m.Home || '—',
        road: m.Road || '—',
        l10: m['Last Ten Games'] || null,
        div: m['vs. Div.'] || null,
        streak: m.streak || '—',
        pfPg,
        paPg,
        diff: diffNum,
        diffStr,
      });
    }
  }
  addRanks(list);
  return list;
}

async function fetchNhl() {
  const d = await fetchJson('https://api-web.nhle.com/v1/standings/now');
  const list = (d.standings || []).map(s => {
    const gp = Math.max(1, Number(s.gamesPlayed ?? 1));
    const pfPg = Number((Number(s.goalFor ?? 0) / gp).toFixed(2));
    const paPg = Number((Number(s.goalAgainst ?? 0) / gp).toFixed(2));
    const diffNum = Number((pfPg - paPg).toFixed(2));
    const diffStr = `${diffNum > 0 ? '+' : ''}${diffNum.toFixed(2)}`;
    const fullName = s.teamName?.default || '';
    return {
      league: 'NHL',
      abbr: s.teamAbbrev?.default || '',
      fullName,
      record: `${s.wins}-${s.losses}-${s.otLosses}`,
      home: `${s.homeWins}-${s.homeLosses}-${s.homeOtLosses}`,
      road: `${s.roadWins}-${s.roadLosses}-${s.roadOtLosses}`,
      l10: `${s.l10Wins}-${s.l10Losses}-${s.l10OtLosses}`,
      div: null,
      streak: `${s.streakCode || ''}${s.streakCount ?? ''}` || '—',
      pfPg,
      paPg,
      diff: diffNum,
      diffStr,
    };
  });
  addRanks(list);
  return list;
}

const byKey = {};
const counts = {};

for (const [lg, fn] of [
  ['NFL', () => fetchEspnLeague('NFL', 'football/nfl')],
  ['NBA', () => fetchEspnLeague('NBA', 'basketball/nba')],
  ['NHL', () => fetchNhl()],
]) {
  const rows = await fn();
  counts[lg] = rows.length;
  for (const r of rows) {
    // Normalize accents so "Montréal Canadiens" matches "Montreal Canadiens"
    const norm = r.fullName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    byKey[`${lg}:${norm}`] = r;
  }
  console.log(`[${lg}] ${rows.length} teams fetched (sample: ${rows[0]?.fullName} ${rows[0]?.record} -> ${rows[0]?.edgeFact})`);
}

const out = {
  updatedAt: new Date().toISOString(),
  counts,
  totalTeams: Object.keys(byKey).length,
  teams: byKey,
};

fs.writeFileSync(OUT_PATH, JSON.stringify(out, null, 2));
console.log(`Wrote ${OUT_PATH} (${out.totalTeams} teams)`);
