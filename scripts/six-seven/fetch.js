// Pulls every 2026-27 team roster from Basketball-Reference (height, position, weight, birth date, experience, id)
// and keeps the players who are on a roster today per scripts/player-count/current.json (ESPN + B-Ref reconciliation).
// Output: roster-all.json, used by build.js for the 6'7" list and the league height distribution.
// Run: node scripts/player-count/current-rosters.js first (fresh current.json), then this, then build.js.
const fs = require('fs'), path = require('path'), https = require('https');
const get1 = url => new Promise((res, rej) => https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (nba-grid.com roster heights)' } }, r => {
  if (r.statusCode !== 200) return rej(new Error(url + ' HTTP ' + r.statusCode));
  let d = ''; r.on('data', c => d += c); r.on('end', () => res(d));
}).on('error', rej));
const wait = ms => new Promise(r => setTimeout(r, ms));
// B-Ref sometimes drops the connection mid-run (ECONNRESET): retry a few times before giving up
const get = async (url, tries = 4) => { for (let i = 1; ; i++) { try { return await get1(url); } catch (e) { if (i >= tries || /HTTP 4\d\d/.test(e.message)) throw e; console.log(`retry ${i} ${url}: ${e.code || e.message}`); await wait(15000 * i); } } };
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+(jr|sr|ii|iii|iv)$/, '').replace(/^ronald /, 'ron ').trim();
(async () => {
  const cur = JSON.parse(fs.readFileSync(path.join(__dirname, '../player-count/current.json'), 'utf8'));
  const out = [];
  for (const ab of Object.keys(cur.teams)) {
    const html = await get(`https://www.basketball-reference.com/teams/${ab}/2027.html`);
    const t = html.match(/<table[^>]*id="roster"[\s\S]*?<\/table>/);
    if (!t) throw new Error('no roster table for ' + ab);
    const rows = [...t[0].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(m => m[1]).filter(r => r.includes('data-stat="player"') && r.includes('<td'));
    const cell = (r, k) => { const m = r.match(new RegExp(`data-stat="${k}"[^>]*>([\\s\\S]*?)</t[dh]>`)); return m ? m[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim() : ''; };
    const team = cur.teams[ab], std = new Set(team.standard.map(norm)), tw = new Set(team.twoWay.map(norm));
    for (const r of rows) {
      const name = cell(r, 'player').replace(/\s*\(TW\)\s*$/, '');
      const id = (r.match(/\/players\/\w\/(\w+)\.html/) || [])[1];
      const n = norm(name);
      if (!std.has(n) && !tw.has(n)) continue;           // no longer on the roster
      const ht = cell(r, 'height'), [ft, inch] = ht.split('-').map(Number);
      out.push({ name, team: ab, tw: tw.has(n), pos: cell(r, 'pos'), ht, inches: ft * 12 + inch, wt: cell(r, 'weight'), birth: cell(r, 'birth_date'), exp: cell(r, 'years_experience'), id });
    }
    await wait(4000);
  }
  const expected = Object.values(cur.teams).reduce((a, t) => a + t.standard.length + t.twoWay.length, 0);
  const missing = Object.entries(cur.teams).flatMap(([ab, t]) => [...t.standard, ...t.twoWay].filter(p => !out.some(o => o.team === ab && norm(o.name) === norm(p))).map(p => ab + ': ' + p));
  fs.writeFileSync(path.join(__dirname, 'roster-all.json'), JSON.stringify({ asOf: cur.asOf, players: out }, null, 1));
  console.log(`${out.length} of ${expected} current players matched; missing: ${missing.join(', ') || 'none'}`);
})();
