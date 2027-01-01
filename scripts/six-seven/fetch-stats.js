// 2026-27 stats for /blog/6-7-nba-players/ (its own snapshot, so refreshing it never changes the 6'9" page's data).
// Per-game G, MP, PTS, TRB, AST from the season totals on each Basketball-Reference team page, and BPM / WS from
// the same pages' Advanced table. Traded players: totals and WS are summed across teams; BPM is the minutes-weighted
// average of each team stint (same method as scripts/nba-centers/fetch.js).
// Run: node scripts/six-seven/fetch-stats.js && node scripts/six-seven/build.js <dateModified ISO>
const fs = require('fs'), path = require('path'), https = require('https');
const get1 = url => new Promise((res, rej) => https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (nba-grid.com 6-7 players)' } }, r => {
  if (r.statusCode !== 200) { r.resume(); return rej(new Error(url + ' HTTP ' + r.statusCode)); }
  let d = ''; r.setEncoding('utf8'); r.on('data', c => d += c); r.on('end', () => res(d));
}).on('error', rej));
const wait = ms => new Promise(r => setTimeout(r, ms));
const get = async (url, tries = 4) => { for (let i = 1; ; i++) { try { return await get1(url); } catch (e) { if (i >= tries || /HTTP 4\d\d/.test(e.message)) throw e; console.log(`retry ${i} ${url}: ${e.code || e.message}`); await wait(15000 * i); } } };
const txt = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
const TEAMS = ['ATL','BOS','BRK','CHO','CHI','CLE','DAL','DEN','DET','GSW','HOU','IND','LAC','LAL','MEM','MIA','MIL','MIN','NOP','NYK','OKC','ORL','PHI','PHO','POR','SAC','SAS','TOR','UTA','WAS'];
(async () => {
  const cell = (r, k) => { const m = r.match(new RegExp(`data-stat="${k}"[^>]*>([\\s\\S]*?)</t[dh]>`)); return m ? txt(m[1]) : ''; };
  const rows = t => [...t.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(m => m[1]).map(r => [(r.match(/data-append-csv="([^"]+)"/) || [])[1], r]).filter(([id]) => id);
  const tot = {};
  for (const tm of TEAMS) {
    const html = await get(`https://www.basketball-reference.com/teams/${tm}/2027.html`);
    const t = html.match(/<table[^>]*id="totals_stats"[\s\S]*?<\/table>/), a = html.match(/<table[^>]*id="advanced"[\s\S]*?<\/table>/);
    if (!t || !a) throw new Error('missing tables for ' + tm);
    for (const [id, r] of rows(t[0])) {
      const x = tot[id] ||= { teams: [], g: 0, mp: 0, pts: 0, trb: 0, ast: 0, ws: 0, bpmMp: 0, advMp: 0 };
      x.teams.push(tm); x.g += +cell(r, 'games') || 0; x.mp += +cell(r, 'mp') || 0; x.pts += +cell(r, 'pts') || 0; x.trb += +cell(r, 'trb') || 0; x.ast += +cell(r, 'ast') || 0;
    }
    for (const [id, r] of rows(a[0])) {
      if (!tot[id]) continue;
      const mp = +cell(r, 'mp') || 0, bpm = cell(r, 'bpm');
      tot[id].ws += +cell(r, 'ws') || 0;
      if (bpm !== '' && mp) { tot[id].bpmMp += +bpm * mp; tot[id].advMp += mp; }
    }
    console.log(tm, 'ok');
    await wait(4000);
  }
  const avg = (v, g) => g ? (Math.round(v / g * 10) / 10).toFixed(1) : '';
  const stats = {};
  for (const [id, x] of Object.entries(tot)) stats[id] = { team: x.teams.join('/'), g: x.g, mpg: avg(x.mp, x.g), pts: avg(x.pts, x.g), trb: avg(x.trb, x.g), ast: avg(x.ast, x.g), ws: x.g ? x.ws.toFixed(1) : '', bpm: x.advMp ? (x.bpmMp / x.advMp).toFixed(1) : '' };
  fs.writeFileSync(path.join(__dirname, 'stats.json'), JSON.stringify({ asOf: new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }), stats }, null, 1) + '\n');
  console.log(Object.keys(stats).length, 'players with 2026-27 stats');
})();
