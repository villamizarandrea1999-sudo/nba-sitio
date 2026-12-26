// Data for /blog/6-10-nba-players/ (same method as scripts/six-nine/fetch.js; separate data.json so the 6'9" page keeps its own snapshot).
// 1) 2026-27 per-game stats (G, PTS, TRB) from Basketball-Reference's league per-game page.
// 2) For the all-time list: each candidate's listed height and honors ("bling" list) from his Basketball-Reference page,
//    so the page only shows players B-Ref lists at 6-10 and only honors B-Ref prints.
// Heights for the current list come from scripts/six-seven/roster-all.json (same source as the 6'7" page).
// Run: node scripts/player-count/fetch-rosters.js && node scripts/player-count/current-rosters.js
//      && node scripts/six-seven/fetch.js && node scripts/six-ten/fetch.js && node scripts/six-ten/build.js
const fs = require('fs'), path = require('path'), https = require('https');
const get1 = url => new Promise((res, rej) => https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (nba-grid.com 6-10 players)' } }, r => {
  if (r.statusCode !== 200) return rej(new Error(url + ' HTTP ' + r.statusCode));
  let d = ''; r.on('data', c => d += c); r.on('end', () => res(d));
}).on('error', rej));
const wait = ms => new Promise(r => setTimeout(r, ms));
// B-Ref sometimes drops the connection mid-run (ECONNRESET): retry a few times before giving up
const get = async (url, tries = 4) => { for (let i = 1; ; i++) { try { return await get1(url); } catch (e) { if (i >= tries || /HTTP 4\d\d/.test(e.message)) throw e; console.log(`retry ${i} ${url}: ${e.code || e.message}`); await wait(15000 * i); } } };
const txt = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
// candidates for "best 6'10" players ever"; the build keeps only those B-Ref lists at 6-10
const LEGENDS = ['russebi01', 'mikange01', 'malonmo01', 'mchalke01', 'davisan02', 'bellawa01', 'mournal01', 'stoudam01',
  'kempsh01', 'nancela01', 'chambto01', 'odomla01', 'jacksja02', 'sabondo01', 'mobleev01', 'banchpa01', 'howardw01',
  'boshch01', 'garneke01', 'duncati01', 'waltobi01', 'reedwi01', 'thurmna01', 'laniebo01', 'gasolpa01', 'aldrila01',
  'wallara01', 'onealje01', 'duranke01', 'antetgi01', 'simmobe01', 'robinda01', 'parisro01', 'sikmaja01', 'johnsla02'];

(async () => {
  const html = await get('https://www.basketball-reference.com/leagues/NBA_2027_per_game.html');
  const t = html.match(/<table[^>]*id="per_game_stats"[\s\S]*?<\/table>/);
  if (!t) throw new Error('no per_game_stats table');
  const cell = (r, k) => { const m = r.match(new RegExp(`data-stat="${k}"[^>]*>([\\s\\S]*?)</t[dh]>`)); return m ? txt(m[1]) : ''; };
  const stats = {};
  for (const [, r] of t[0].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const id = (r.match(/data-append-csv="([^"]+)"/) || [])[1];
    if (!id || stats[id]) continue; // first row = season total (2TM/3TM) for traded players
    stats[id] = { team: cell(r, 'team_name_abbr'), g: +cell(r, 'games') || 0, pts: cell(r, 'pts_per_g'), trb: cell(r, 'trb_per_g') };
  }
  const legends = [];
  for (const id of LEGENDS) {
    await wait(4000);
    const p = await get(`https://www.basketball-reference.com/players/${id[0]}/${id}.html`);
    const name = txt((p.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || id);
    const ht = (p.match(/<span>(\d-\d{1,2})<\/span>,?(&nbsp;|\s)*<span>\d+lb<\/span>/) || [])[1] || '';
    const bling = [...((p.match(/<ul id="bling">([\s\S]*?)<\/ul>/) || [])[1] || '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(m => txt(m[1]));
    legends.push({ id, name, ht, bling });
    console.log(id, name, ht, bling.join(' | '));
  }
  fs.writeFileSync(path.join(__dirname, 'data.json'), JSON.stringify({ asOf: new Date().toISOString().slice(0, 10), stats, legends }, null, 1));
  console.log(Object.keys(stats).length, 'players with 2026-27 stats');
})();
