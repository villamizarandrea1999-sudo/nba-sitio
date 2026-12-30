// Data for /blog/6-8-nba-players/ (same method as scripts/six-eleven/fetch.js; separate data.json so each height page keeps its own snapshot).
// 1) 2026-27 per-game stats (G, PTS, TRB, AST), computed from the season totals table on each of the 30 Basketball-Reference
//    team pages (the league per-game page stopped serving its table in Dec. 2026). Players who changed teams are summed
//    across teams, so their averages cover the whole season.
// 2) For the all-time list: each candidate's listed height and honors ("bling" list) from his Basketball-Reference page,
//    so the page only shows players B-Ref lists at 6-8 and only honors B-Ref prints.
// Heights for the current list come from scripts/six-seven/roster-all.json (same source as the 6'7" page).
// Run: node scripts/player-count/fetch-rosters.js && node scripts/player-count/current-rosters.js
//      && node scripts/six-seven/fetch.js && node scripts/six-eight/fetch.js && node scripts/six-eight/build.js
const fs = require('fs'), path = require('path'), https = require('https');
const get1 = url => new Promise((res, rej) => https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (nba-grid.com 6-8 players)' } }, r => {
  if (r.statusCode !== 200) return rej(new Error(url + ' HTTP ' + r.statusCode));
  let d = ''; r.on('data', c => d += c); r.on('end', () => res(d));
}).on('error', rej));
const wait = ms => new Promise(r => setTimeout(r, ms));
// B-Ref sometimes drops the connection mid-run (ECONNRESET): retry a few times before giving up
const get = async (url, tries = 4) => { for (let i = 1; ; i++) { try { return await get1(url); } catch (e) { if (i >= tries || /HTTP 4\d\d/.test(e.message)) throw e; console.log(`retry ${i} ${url}: ${e.code || e.message}`); await wait(15000 * i); } } };
const txt = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
// candidates for "best 6'8" players ever"; the build keeps only those B-Ref lists at 6-8
const LEGENDS = ['pippesc01', 'wilkido01', 'hillgr01', 'mcgratr01', 'georgpa01', 'tatumja01', 'lucasje01', 'haywosp01',
  'hawkico01', 'loveke01', 'siakapa01', 'gayru01', 'mashbja01', 'ricegl01', 'harrito02', 'jamisan01', 'gervige01', 'ervinju01',
  'englial01', 'kingbe01', 'barryri01', 'piercpa01', 'leonaka01', 'butleji01', 'anthoca01', 'rodmade01', 'schrede01', 'griffbl01',
  'grangda01', 'abdursh01', 'millspa01', 'kirilan01', 'worthja01', 'mariosh01', 'marrish01', 'jonesbo01', 'howelba01', 'heinsto01',
  'ingrabr01', 'randlju01', 'brandel01', 'cunnibi01', 'debusda01', 'unselwe01', 'websech01', 'mcdyean01', 'barkle01'];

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
      const x = tot[id] ||= { teams: [], g: 0, pts: 0, trb: 0, ast: 0 };
      x.teams.push(tm); x.g += +cell(r, 'games') || 0; x.pts += +cell(r, 'pts') || 0; x.trb += +cell(r, 'trb') || 0; x.ast += +cell(r, 'ast') || 0; n++;
    }
    console.log(tm, n, 'players');
    await wait(4000);
  }
  const avg = (v, g) => g ? (Math.round(v / g * 10) / 10).toFixed(1) : '';
  const stats = {};
  for (const [id, x] of Object.entries(tot)) stats[id] = { team: x.teams.join('/'), g: x.g, pts: avg(x.pts, x.g), trb: avg(x.trb, x.g), ast: avg(x.ast, x.g) };
  const legends = [];
  for (const id of LEGENDS) {
    await wait(4000);
    let p; try { p = await get(`https://www.basketball-reference.com/players/${id[0]}/${id}.html`); } catch (e) { console.log('skip', id, e.message); continue; }
    const name = txt((p.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || id);
    const ht = (p.match(/<span>(\d-\d{1,2})<\/span>,?(&nbsp;|\s)*<span>\d+lb<\/span>/) || [])[1] || '';
    const bling = [...((p.match(/<ul id="bling">([\s\S]*?)<\/ul>/) || [])[1] || '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(m => txt(m[1]));
    legends.push({ id, name, ht, bling });
    console.log(id, name, ht, bling.join(' | '));
  }
  fs.writeFileSync(path.join(__dirname, 'data.json'), JSON.stringify({ asOf: new Date().toISOString().slice(0, 10), stats, legends }, null, 1));
  console.log(Object.keys(stats).length, 'players with 2026-27 stats');
})();
