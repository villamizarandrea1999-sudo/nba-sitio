// Data for /blog/who-are-nba-centers/.
// Positions: official NBA.com team rosters (POSITION = C, C-F or F-C), the only source that splits C-F / F-C.
// Heights: Basketball-Reference roster table on each team page (same source as the height pages).
// 2026-27 per-game stats (G, GS, MP, PTS, TRB, AST, BLK) and advanced stats (BPM, WS): Basketball-Reference season totals on each team page,
// summed across teams for traded players (the league per-game page stopped serving its table in Dec. 2026).
// Run: node scripts/nba-centers/fetch.js && node scripts/nba-centers/build.js <dateModified ISO>
const fs = require('fs'), path = require('path'), https = require('https');
const get1 = (url, hops = 0) => new Promise((res, rej) => https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (nba-grid.com centers list)' } }, r => {
  if ([301, 302, 307, 308].includes(r.statusCode)) { r.resume(); if (hops >= 5) return rej(new Error(url + ' too many redirects')); return get1(new URL(r.headers.location, url).href, hops + 1).then(res, rej); }
  if (r.statusCode !== 200) return rej(new Error(url + ' HTTP ' + r.statusCode));
  let d = ''; r.setEncoding('utf8'); r.on('data', c => d += c); r.on('end', () => res(d));
}).on('error', rej));
const wait = ms => new Promise(r => setTimeout(r, ms));
const get = async (url, tries = 4) => { for (let i = 1; ; i++) { try { return await get1(url); } catch (e) { if (i >= tries || /HTTP 4\d\d/.test(e.message)) throw e; console.log(`retry ${i} ${url}: ${e.code || e.message}`); await wait(15000 * i); } } };
const txt = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, '').replace(/[^a-z]/g, '');
// B-Ref abbreviation -> NBA.com team id
const TEAMS = { ATL: 1610612737, BOS: 1610612738, BRK: 1610612751, CHO: 1610612766, CHI: 1610612741, CLE: 1610612739, DAL: 1610612742, DEN: 1610612743, DET: 1610612765, GSW: 1610612744, HOU: 1610612745, IND: 1610612754, LAC: 1610612746, LAL: 1610612747, MEM: 1610612763, MIA: 1610612748, MIL: 1610612749, MIN: 1610612750, NOP: 1610612740, NYK: 1610612752, OKC: 1610612760, ORL: 1610612753, PHI: 1610612755, PHO: 1610612756, POR: 1610612757, SAC: 1610612758, SAS: 1610612759, TOR: 1610612761, UTA: 1610612762, WAS: 1610612764 };
(async () => {
  const cell = (r, k) => { const m = r.match(new RegExp(`data-stat="${k}"[^>]*>([\\s\\S]*?)</t[dh]>`)); return m ? txt(m[1]) : ''; };
  const tot = {}, bref = {}, nba = [], statName = {};
  for (const [tm, nid] of Object.entries(TEAMS)) {
    const html = await get(`https://www.basketball-reference.com/teams/${tm}/2027.html`);
    const t = html.match(/<table[^>]*id="totals_stats"[\s\S]*?<\/table>/);
    const ro = html.match(/<table[^>]*id="roster"[\s\S]*?<\/table>/);
    const adv = html.match(/<table[^>]*id="advanced"[\s\S]*?<\/table>/);
    if (!adv) throw new Error('no advanced table for ' + tm);
    if (!t || !ro) throw new Error('missing tables for ' + tm);
    for (const [, r] of t[0].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
      const id = (r.match(/data-append-csv="([^"]+)"/) || [])[1]; if (!id) continue;
      const x = tot[id] ||= { teams: [], g: 0, gs: 0, mp: 0, pts: 0, trb: 0, ast: 0, blk: 0, gsBy: {}, ws: 0, bpmMp: 0, advMp: 0 };
      statName[tm + ':' + norm(txt((r.match(/data-stat="name_display"[^>]*>([\s\S]*?)<\/t[dh]>/) || [])[1] || ''))] = id;
      const g = +cell(r, 'games') || 0, gs = +cell(r, 'games_started') || 0;
      x.teams.push(tm); x.g += g; x.gs += gs; x.gsBy[tm] = gs; x.mp += +cell(r, 'mp') || 0; x.pts += +cell(r, 'pts') || 0; x.trb += +cell(r, 'trb') || 0; x.ast += +cell(r, 'ast') || 0; x.blk += +cell(r, 'blk') || 0;
    }
    // advanced: Win Shares add up across teams; BPM is combined as a minutes-weighted average of each team stint
    for (const [, r] of adv[0].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
      const id = (r.match(/data-append-csv="([^"]+)"/) || [])[1]; if (!id || !tot[id]) continue;
      const mp = +cell(r, 'mp') || 0, bpm = cell(r, 'bpm');
      tot[id].ws += +cell(r, 'ws') || 0;
      if (bpm !== '' && mp) { tot[id].bpmMp += +bpm * mp; tot[id].advMp += mp; }
    }
    for (const [, r] of ro[0].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
      const id = (r.match(/data-stat="player"[^>]*><a href='\/players\/[a-z]\/([a-z0-9]+)\.html'/) || [])[1]; if (!id) continue;
      const name = txt((r.match(/data-stat="player"[^>]*>([\s\S]*?)<\/td>/) || [])[1] || '').replace(/\s*\(TW\)\s*$/, '');
      bref[tm + ':' + norm(name)] = { id, name, team: tm, pos: cell(r, 'pos'), ht: cell(r, 'height'), tw: /\(TW\)/.test(r) };
    }
    const nh = await get(`https://www.nba.com/team/${nid}`);
    const d = JSON.parse(nh.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)[1]);
    for (const p of d.props.pageProps.team.roster) nba.push({ team: tm, name: p.PLAYER, pos: p.POSITION, ht: p.HEIGHT, slug: p.PLAYER_SLUG, pid: p.PLAYER_ID });
    console.log(tm, 'ok');
    await wait(4000);
  }
  const avg = (v, g) => g ? (Math.round(v / g * 10) / 10).toFixed(1) : '';
  const players = [], unmatched = [];
  for (const p of nba.filter(p => ['C', 'C-F', 'F-C'].includes(p.pos))) {
    // fallback: on the NBA.com roster and in the team's B-Ref stats table, but not (yet) in its B-Ref roster table
    const sid = statName[p.team + ':' + norm(p.name)];
    const b = bref[p.team + ':' + norm(p.name)] || (sid && { id: sid, name: p.name, pos: '', ht: p.ht, tw: false, fromNba: true });
    if (!b) { unmatched.push(p.team + ' ' + p.name); continue; }
    const s = tot[b.id] || { teams: [], g: 0, gs: 0, mp: 0, pts: 0, trb: 0, ast: 0, blk: 0, gsBy: {}, ws: 0, bpmMp: 0, advMp: 0 };
    players.push({ ...p, id: b.id, bName: b.name, brefPos: b.pos, htB: b.ht, htFrom: b.fromNba ? 'NBA.com' : 'Basketball-Reference', tw: b.tw, g: s.g, gs: s.gs, gsTeam: s.gsBy[p.team] || 0, statTeams: s.teams.join('/'), mpg: avg(s.mp, s.g), pts: avg(s.pts, s.g), trb: avg(s.trb, s.g), ast: avg(s.ast, s.g), blk: avg(s.blk, s.g), ws: s.g ? s.ws.toFixed(1) : '', bpm: s.advMp ? (s.bpmMp / s.advMp).toFixed(1) : '' });
  }
  fs.writeFileSync(path.join(__dirname, 'data.json'), JSON.stringify({ asOf: new Date().toISOString().slice(0, 10), nbaRosterSize: nba.length, brefCenters: Object.values(bref).filter(b => b.pos === 'C').length, unmatched, players }, null, 1) + '\n');
  console.log(players.length, 'centers;', 'unmatched:', unmatched);
})();
