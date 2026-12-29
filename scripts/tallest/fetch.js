// Data for /blog/tallest-nba-player-right-now/ (same method as scripts/six-eleven/fetch.js, plus blocks).
// 2026-27 per-game stats (G, PTS, TRB, BLK), computed from the season totals table on each of the 30
// Basketball-Reference team pages (the league per-game page stopped serving its table in Dec. 2026).
// Players who changed teams are summed across teams. Heights come from scripts/six-seven/roster-all.json.
// Run: node scripts/tallest/fetch.js && node scripts/tallest/build.js <dateModified ISO>
const fs = require('fs'), path = require('path'), https = require('https');
const get1 = url => new Promise((res, rej) => https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (nba-grid.com tallest players)' } }, r => {
  if (r.statusCode !== 200) return rej(new Error(url + ' HTTP ' + r.statusCode));
  let d = ''; r.on('data', c => d += c); r.on('end', () => res(d));
}).on('error', rej));
const wait = ms => new Promise(r => setTimeout(r, ms));
const get = async (url, tries = 4) => { for (let i = 1; ; i++) { try { return await get1(url); } catch (e) { if (i >= tries || /HTTP 4\d\d/.test(e.message)) throw e; console.log(`retry ${i} ${url}: ${e.code || e.message}`); await wait(15000 * i); } } };
const txt = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
(async () => {
  const TEAMS = ['ATL','BOS','BRK','CHO','CHI','CLE','DAL','DEN','DET','GSW','HOU','IND','LAC','LAL','MEM','MIA','MIL','MIN','NOP','NYK','OKC','ORL','PHI','PHO','POR','SAC','SAS','TOR','UTA','WAS'];
  const cell = (r, k) => { const m = r.match(new RegExp(`data-stat="${k}"[^>]*>([\\s\\S]*?)</t[dh]>`)); return m ? txt(m[1]) : ''; };
  const tot = {};
  for (const tm of TEAMS) {
    const html = await get(`https://www.basketball-reference.com/teams/${tm}/2027.html`);
    const t = html.match(/<table[^>]*id="totals_stats"[\s\S]*?<\/table>/);
    if (!t) throw new Error('no totals_stats table for ' + tm);
    let n = 0;
    for (const [, r] of t[0].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
      const id = (r.match(/data-append-csv="([^"]+)"/) || [])[1];
      if (!id) continue;
      const x = tot[id] ||= { teams: [], g: 0, pts: 0, trb: 0, blk: 0 };
      x.teams.push(tm); x.g += +cell(r, 'games') || 0; x.pts += +cell(r, 'pts') || 0; x.trb += +cell(r, 'trb') || 0; x.blk += +cell(r, 'blk') || 0; n++;
    }
    console.log(tm, n, 'players');
    await wait(4000);
  }
  const avg = (v, g) => g ? (Math.round(v / g * 10) / 10).toFixed(1) : '';
  const stats = {};
  for (const [id, x] of Object.entries(tot)) stats[id] = { team: x.teams.join('/'), g: x.g, pts: avg(x.pts, x.g), trb: avg(x.trb, x.g), blk: avg(x.blk, x.g) };
  fs.writeFileSync(path.join(__dirname, 'data.json'), JSON.stringify({ asOf: new Date().toISOString().slice(0, 10), stats }, null, 1) + '\n');
  console.log(Object.keys(stats).length, 'players with 2026-27 stats');
})();
