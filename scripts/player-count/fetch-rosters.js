// Pulls every 2026-27 roster from Basketball-Reference (team pages, roster table; two-way players are marked "(TW)")
// and writes rosters.json: { asOf, teams: { ABBR: { name, standard: [...], twoWay: [...] } } }.
// Run: node scripts/player-count/fetch-rosters.js   (about 2 minutes: 4 s between requests to respect B-Ref limits)
const fs = require('fs'), path = require('path'), https = require('https');
const TEAMS = { ATL: 'Atlanta Hawks', BOS: 'Boston Celtics', BRK: 'Brooklyn Nets', CHO: 'Charlotte Hornets', CHI: 'Chicago Bulls', CLE: 'Cleveland Cavaliers', DAL: 'Dallas Mavericks', DEN: 'Denver Nuggets', DET: 'Detroit Pistons', GSW: 'Golden State Warriors', HOU: 'Houston Rockets', IND: 'Indiana Pacers', LAC: 'LA Clippers', LAL: 'Los Angeles Lakers', MEM: 'Memphis Grizzlies', MIA: 'Miami Heat', MIL: 'Milwaukee Bucks', MIN: 'Minnesota Timberwolves', NOP: 'New Orleans Pelicans', NYK: 'New York Knicks', OKC: 'Oklahoma City Thunder', ORL: 'Orlando Magic', PHI: 'Philadelphia 76ers', PHO: 'Phoenix Suns', POR: 'Portland Trail Blazers', SAC: 'Sacramento Kings', SAS: 'San Antonio Spurs', TOR: 'Toronto Raptors', UTA: 'Utah Jazz', WAS: 'Washington Wizards' };
const get = url => new Promise((res, rej) => https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (nba-grid.com roster count)' } }, r => {
  if (r.statusCode !== 200) return rej(new Error(url + ' ' + r.statusCode));
  let s = ''; r.on('data', d => s += d); r.on('end', () => res(s));
}).on('error', rej));
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = { asOf: new Date().toISOString().slice(0, 10), source: 'Basketball-Reference team roster pages (2026-27)', teams: {} };
  for (const [ab, name] of Object.entries(TEAMS)) {
    const html = await get(`https://www.basketball-reference.com/teams/${ab}/2027.html`);
    const t = html.match(/<table[^>]*id="roster"[\s\S]*?<\/table>/);
    if (!t) throw new Error('no roster table for ' + ab);
    const players = [...t[0].matchAll(/<td[^>]*data-stat="player"[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim());
    const twoWay = players.filter(p => /\(TW\)/.test(p)).map(p => p.replace(/\s*\(TW\)/, ''));
    const standard = players.filter(p => !/\(TW\)/.test(p));
    out.teams[ab] = { name, standard, twoWay };
    console.log(ab, standard.length, '+', twoWay.length);
    await wait(4000);
  }
  fs.writeFileSync(path.join(__dirname, 'rosters.json'), JSON.stringify(out, null, 1));
})().catch(e => { console.error(e.message); process.exit(1); });
