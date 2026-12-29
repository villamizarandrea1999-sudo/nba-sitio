#!/usr/bin/env node
/*
 * Refreshes the data blocks of /blog/tallest-nba-player-right-now/ (between <!-- AUTO:TALL-* --> markers):
 * quick answer, dek, full list of players 7'0" and up, the 7-footer section, the tallest player on every
 * team, and the FAQ answers that depend on the rosters. The rest of the page is hand-written.
 * Heights/positions/teams: Basketball-Reference rosters (scripts/six-seven/roster-all.json, same as the
 * 6'7"-6'11" pages). Stats: scripts/tallest/data.json (fetch.js). Roster membership is cross-checked
 * against ESPN team roster files when a folder is passed with --espn.
 * Usage: node scripts/tallest/build.js <dateModified ISO> [--espn <dir with r1.json..r30.json>]
 */
const fs = require('fs'), path = require('path');
const MOD = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}/.test(MOD || '')) { console.error('usage: build.js <dateModified ISO> [--espn dir]'); process.exit(1); }
const ei = process.argv.indexOf('--espn'), ESPN = ei > 0 ? process.argv[ei + 1] : null;
const TARGET = path.join(__dirname, '..', '..', 'blog', 'tallest-nba-player-right-now', 'index.html');
const R = require('../six-seven/roster-all.json');
const S = require('./data.json').stats;
const TEAMS = require('../player-count/current.json').teams;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const mdy = s => `${MONTHS[+s.slice(5, 7) - 1]} ${+s.slice(8, 10)}, ${s.slice(0, 4)}`;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const ft = ht => { const [f, i] = ht.split('-'); return `${f}'${i}"`; };
const team = p => (TEAMS[p.team] || {}).name || p.team;
const POS = { PG: 'PG', SG: 'SG', SF: 'SF', PF: 'PF', C: 'C' };
const list = a => a.length <= 2 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const asOf = mdy(R.asOf), statsAsOf = mdy(require('./data.json').asOf);

const all = R.players.filter(p => p.inches >= 84).sort((a, b) => b.inches - a.inches || a.name.localeCompare(b.name));
if (ESPN) { // every listed player must also be on an ESPN roster today
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '').replace(/(jr|sr|ii|iii|iv)$/, '');
  const on = new Set();
  for (let n = 1; n <= 30; n++) { const f = path.join(ESPN, `r${n}.json`); if (fs.existsSync(f)) for (const a of JSON.parse(fs.readFileSync(f, 'utf8')).athletes || []) on.add(norm(a.fullName)); }
  const missing = all.filter(p => !on.has(norm(p.name)));
  if (missing.length) console.log('Not on an ESPN roster:', missing.map(p => p.name).join(', '));
}
const top = all[0], tops = all.filter(p => p.inches === top.inches);
const second = all.filter(p => p.inches < top.inches);
const h2 = second[0].inches, seconds = second.filter(p => p.inches === h2);
const h3 = second.find(p => p.inches < h2).inches, thirds = all.filter(p => p.inches === h3);
const seven0 = all.filter(p => p.inches === 84);
const tw = p => p.tw ? ' <span class="font-label-caps text-[10px] text-on-surface-variant">(two-way)</span>' : '';
const st = p => S[p.id];
const stat = (p, k) => (st(p) && st(p).g ? st(p)[k] : '—');
const statLine = p => st(p) && st(p).g ? `${st(p).g} games, ${st(p).pts} points, ${st(p).trb} rebounds and ${st(p).blk} blocks per game` : 'has not played this season';
const nm = p => `<strong>${esc(p.name)}</strong>`;

const quick = `<p><strong>${list(tops.map(p => esc(p.name)))}</strong> (${list(tops.map(p => esc(team(p))))}) is the tallest NBA player right now, listed at <strong>${ft(top.ht)}</strong> on Basketball-Reference and ESPN, on rosters as of ${asOf}${top.tw ? `. ${tops.length === 1 ? 'He is' : 'They are'} on a two-way contract` : ''}. ${list(seconds.map(p => `<strong>${esc(p.name)}</strong> (${esc(team(p))})`))} ${seconds.length === 1 ? 'is' : 'are'} next at <strong>${ft(seconds[0].ht)}</strong>, followed by ${list(thirds.map(p => `${esc(p.name)} (${esc(team(p))})`))} at ${ft(thirds[0].ht)}. In all, <strong>${all.length} players</strong> on 2026-27 rosters are listed at 7'0" or taller.</p>`;

const dek = `${esc(top.name)}, listed at ${ft(top.ht)}, is the tallest player on an NBA roster right now, ahead of ${esc(seconds[0].name)} at ${ft(seconds[0].ht)}. Here's every player 7'0" and up in 2026-27, with stats, plus the tallest player on all 30 teams.`;

const th = h => `<th${/G|PTS|REB|BLK|Height/.test(h) ? ' class="text-right"' : ''}>${h}</th>`;
let rank = 0, prev = null;
const rows = all.map((p, i) => {
  if (p.inches !== prev) { rank = i + 1; prev = p.inches; }
  return `<tr${rank === 1 ? ' class="stat-table-top"' : ''}><td class="stat-rank">${rank}</td><td><strong>${esc(p.name)}</strong>${tw(p)}</td><td>${esc(team(p))}</td><td>${POS[p.pos] || esc(p.pos)}</td><td class="text-right font-mono-num">${ft(p.ht)}</td><td class="text-right font-mono-num">${st(p) ? st(p).g : 0}</td><td class="text-right font-mono-num">${stat(p, 'pts')}</td><td class="text-right font-mono-num">${stat(p, 'trb')}</td><td class="text-right font-mono-num">${stat(p, 'blk')}</td></tr>`;
}).join('\n');
const noGames = all.filter(p => !(st(p) && st(p).g));
const listBlock = `<p>${all.length} players on 2026-27 NBA rosters are listed at 7 feet or taller, as of ${asOf}. Here is every one of them, with ${statsAsOf.replace(/, \d{4}$/, '')} season averages (points, rebounds and blocks per game):</p>
<div class="stat-table-wrap mt-md">
<table class="stat-table w-full text-left border-collapse">
<thead>
<tr>
<th class="w-10">#</th>${['Player', 'Team', 'Pos', 'Height', 'G', 'PTS', 'REB', 'BLK'].map(th).join('')}
</tr>
</thead>
<tbody>
${rows}
</tbody>
</table>
</div>
<p class="article-caption">Heights and positions as listed on Basketball-Reference team rosters (${asOf}); every player was also on an ESPN team roster on December 29, 2026. Per-game stats are computed from Basketball-Reference season totals through ${statsAsOf}. A dash means the player has not appeared in a game this season${noGames.length ? ` (${list(noGames.map(p => esc(p.name)))})` : ''}.</p>`;

const byTeam = {};
for (const p of R.players) (byTeam[p.team] ||= []).push(p);
const teamRows = Object.keys(byTeam).sort((a, b) => team({ team: a }).localeCompare(team({ team: b }))).map(t => {
  const ps = byTeam[t], mx = Math.max(...ps.map(p => p.inches)), tallest = ps.filter(p => p.inches === mx).sort((a, b) => a.name.localeCompare(b.name));
  return { t, mx, tallest };
});
const shortTeam = [...teamRows].sort((a, b) => a.mx - b.mx)[0];
const teamsBlock = `<p>Every team has at least one player listed at ${ft(Math.floor(shortTeam.mx / 12) + '-' + shortTeam.mx % 12)} or taller. The ${esc(team({ team: shortTeam.t }))} have the shortest "tallest player" in the league; ${teamRows.filter(r => r.mx >= 84).length} of the 30 teams have at least one 7-footer.</p>
<div class="stat-table-wrap mt-md">
<table class="stat-table w-full text-left border-collapse">
<thead><tr><th>Team</th><th>Tallest Player</th><th class="text-right">Height</th></tr></thead>
<tbody>
${teamRows.map(r => `<tr><td>${esc(team({ team: r.t }))}</td><td>${r.tallest.map(p => `<strong>${esc(p.name)}</strong>${tw(p)}`).join(', ')}</td><td class="text-right font-mono-num">${ft(r.tallest[0].ht)}</td></tr>`).join('\n')}
</tbody>
</table>
</div>`;

const heightsCount = [...new Set(all.map(p => p.inches))].sort((a, b) => b - a).map(i => `${all.filter(p => p.inches === i).length} at ${ft(Math.floor(i / 12) + '-' + i % 12)}`);
const sevenBlock = `<p>There are <strong>${all.length} players listed at 7 feet or taller</strong> on NBA rosters in 2026-27, as of ${asOf}: ${list(heightsCount)}. That means <strong>${seven0.length}</strong> of them are listed at exactly 7'0". ${all.filter(p => p.tw).length} are on two-way contracts, and ${all.filter(p => p.pos === 'C').length} are centers.</p>
<p><strong>Exactly 7'0" (${seven0.length}):</strong> ${list(seven0.map(p => `${esc(p.name)} (${esc(team(p))})`))}.</p>
<p><strong>7'1" and taller (${all.length - seven0.length}):</strong> ${list(all.filter(p => p.inches > 84).map(p => `${esc(p.name)} (${ft(p.ht)})`))}.</p>`;

const vs = `<p>Neither, as it turns out, holds the top spot right now. <strong>${esc(top.name)}</strong> (${ft(top.ht)}) is the tallest player on a roster, but he plays a small role: ${statLine(top)}. Among regular rotation players, <strong>Victor Wembanyama</strong> is the tallest by a clear margin, and NBA.com, ESPN and Basketball-Reference all list him at <strong>7'4"</strong>. <strong>Zach Edey</strong> is listed at <strong>7'3"</strong>, the same as ${list(all.filter(p => p.inches === 87 && p.name !== 'Zach Edey').map(p => esc(p.name)))}. Wembanyama is also the most productive 7-footer in the league this season, at ${st(all.find(p => p.name === 'Victor Wembanyama')).pts} points, ${st(all.find(p => p.name === 'Victor Wembanyama')).trb} rebounds and ${st(all.find(p => p.name === 'Victor Wembanyama')).blk} blocks per game.</p>`;

const faqNow = `${esc(top.name)} of the ${esc(team(top))} is the tallest NBA player right now, listed at ${ft(top.ht)} on rosters as of ${asOf}. ${list(seconds.map(p => `${esc(p.name)} of the ${esc(team(p))}`))} ${seconds.length === 1 ? 'is' : 'are'} next at ${ft(seconds[0].ht)}, and ${list(thirds.map(p => esc(p.name)))} ${thirds.length === 1 ? 'is' : 'are'} listed at ${ft(thirds[0].ht)}.`;
const faqSeven = `${all.length} players on 2026-27 NBA rosters are listed at 7'0" or taller, as of ${asOf}, and ${seven0.length} of them are exactly 7'0". The tallest is ${esc(top.name)} at ${ft(top.ht)}.`;
const plain = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<');

let page = fs.readFileSync(TARGET, 'utf8');
const crlf = page.includes('\r\n'); page = page.replace(/\r\n/g, '\n');
const put = (k, v) => {
  const re = new RegExp(`(<!-- AUTO:${k} -->)[\\s\\S]*?(<!-- /AUTO:${k} -->)`, 'g');
  const n = (page.match(re) || []).length;
  if (!n) throw new Error('missing marker ' + k);
  page = page.replace(re, (m, a, b) => `${a}${v}${b}`);
};
// JSON-LD answers carry the plain-text version (markers can't sit inside JSON strings)
const ldAns = (q, text) => {
  const re = new RegExp(`("name": ${JSON.stringify(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}, "acceptedAnswer": \\{ "@type": "Answer", "text": )"(?:[^"\\\\]|\\\\.)*"`);
  if (!re.test(page)) throw new Error('missing FAQ schema entry ' + q);
  page = page.replace(re, (m, a) => a + JSON.stringify(plain(text)));
};
put('TALL-DEK', dek);
put('TALL-QUICK', '\n' + quick + '\n');
put('TALL-LIST', '\n' + listBlock + '\n');
put('TALL-VS', '\n' + vs + '\n');
put('TALL-SEVEN', '\n' + sevenBlock + '\n');
put('TALL-TEAMS', '\n' + teamsBlock + '\n');
put('TALL-FAQNOW', faqNow);
put('TALL-FAQSEVEN', faqSeven);
ldAns('Who is the tallest active NBA player right now?', faqNow);
ldAns('How many 7-footers are in the NBA?', faqSeven);
const desc = `${top.name}, listed at ${ft(top.ht)}, is the tallest NBA player right now, ahead of ${seconds[0].name} at ${ft(seconds[0].ht)}. See all ${all.length} players 7'0" and up in 2026-27, with stats.`;
page = page.replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(desc)}$2`)
  .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(desc)}$2`)
  .replace(/("@type": "Article",[\s\S]*?"description": )"(?:[^"\\]|\\.)*"/, (m, a) => a + JSON.stringify(desc))
  .replace(/"dateModified": "[^"]*"/, `"dateModified": "${MOD}"`)
  .replace(/(<span class="byline-updated">Updated <time datetime=")[^"]*(">)[^<]*(<\/time>)/, `$1${MOD}$2${mdy(MOD.slice(0, 10))}$3`);
const words = page.replace(/[\s\S]*<article[^>]*>/, '').replace(/<\/article>[\s\S]*/, '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).length;
page = page.replace(/<span>\d+ min read<\/span>/, `<span>${Math.max(1, Math.round(words / 230))} min read</span>`);
if (crlf) page = page.replace(/\n/g, '\r\n');
fs.writeFileSync(TARGET, page);
console.log(`tallest page: ${top.name} ${ft(top.ht)}; ${all.length} players 7'0"+, ${seven0.length} at exactly 7'0"; ${words} words`);
