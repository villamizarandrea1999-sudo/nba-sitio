// Updates /blog/shortest-nba-player/ (a hand-written page) with data blocks that can be refreshed:
//   <!-- AUTO:SHORT-LIST -->  every player listed at 6'1" or shorter on a current roster, with 2026-27 points and assists
//   <!-- AUTO:SHORT-TEAMS --> the shortest player on each of the 30 teams
// plus the quick answer, the "shortest right now" FAQ (visible + FAQPage) and the "under 6 feet" FAQ, which name the
// current shortest player(s) from the data. Everything else on the page is left as written.
// Heights: scripts/six-seven/roster-all.json (Basketball-Reference rosters, players on a roster today per ESPN + B-Ref).
// Stats: scripts/six-eleven/data.json (Basketball-Reference per-game, with assists).
// Refresh: node scripts/player-count/fetch-rosters.js && node scripts/player-count/current-rosters.js
//          && node scripts/six-seven/fetch.js && node scripts/six-eleven/fetch.js && node scripts/shortest/build.js
// Dates: pass the update time, e.g.  node scripts/shortest/build.js 2026-12-27T15:30:00-05:00
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const FILE = path.join(ROOT, 'blog/shortest-nba-player/index.html');
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/six-seven/roster-all.json'), 'utf8'));
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/six-eleven/data.json'), 'utf8'));
const WHEN = process.argv[2];
if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[-+]\d\d:\d\d$/.test(WHEN || '')) throw new Error('pass the update time: node scripts/shortest/build.js 2026-12-27T15:30:00-05:00');
const TEAMS = {ATL:'Atlanta Hawks',BOS:'Boston Celtics',BRK:'Brooklyn Nets',CHO:'Charlotte Hornets',CHI:'Chicago Bulls',CLE:'Cleveland Cavaliers',DAL:'Dallas Mavericks',DEN:'Denver Nuggets',DET:'Detroit Pistons',GSW:'Golden State Warriors',HOU:'Houston Rockets',IND:'Indiana Pacers',LAC:'LA Clippers',LAL:'Los Angeles Lakers',MEM:'Memphis Grizzlies',MIA:'Miami Heat',MIL:'Milwaukee Bucks',MIN:'Minnesota Timberwolves',NOP:'New Orleans Pelicans',NYK:'New York Knicks',OKC:'Oklahoma City Thunder',ORL:'Orlando Magic',PHI:'Philadelphia 76ers',PHO:'Phoenix Suns',POR:'Portland Trail Blazers',SAC:'Sacramento Kings',SAS:'San Antonio Spurs',TOR:'Toronto Raptors',UTA:'Utah Jazz',WAS:'Washington Wizards'};
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const jstr = s => JSON.stringify(s).slice(1, -1);
const list = arr => arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
const ft = k => `${Math.floor(k / 12)}'${k % 12}"`;
const fmtDate = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const ROSTER_DATE = fmtDate(R.asOf), STATS_DATE = fmtDate(D.asOf), DAY = WHEN.slice(0, 10), DAY_H = fmtDate(DAY);
const lastName = n => n.split(' ').filter(w => !/^(Jr\.|Sr\.|II|III|IV)$/.test(w)).slice(-1)[0];
if (Object.keys(TEAMS).some(t => !R.players.some(p => p.team === t))) throw new Error('a team has no players in roster-all.json');

const P = R.players.map(p => { const s = D.stats[p.id] || { g: 0 }; return { ...p, g: s.g, pts: s.g ? s.pts : null, ast: s.g ? s.ast : null }; });
const MIN = Math.min(...P.map(p => p.inches));
const shortest = P.filter(p => p.inches === MIN).sort((a, b) => lastName(a.name).localeCompare(lastName(b.name)));
const small = P.filter(p => p.inches <= 73).sort((a, b) => a.inches - b.inches || lastName(a.name).localeCompare(lastName(b.name)));
const under6 = P.filter(p => p.inches < 72);
const TOTAL = P.length;
const teamMin = Object.keys(TEAMS).sort((a, b) => TEAMS[a].localeCompare(TEAMS[b])).map(t => {
  const ps = P.filter(p => p.team === t), m = Math.min(...ps.map(p => p.inches));
  return { t, m, who: ps.filter(p => p.inches === m).sort((a, b) => lastName(a.name).localeCompare(lastName(b.name))) };
});
const tallestShort = teamMin.reduce((a, b) => (b.m > a.m ? b : a));
console.log({ MIN: ft(MIN), shortest: shortest.map(p => p.name + ' ' + p.team), small: small.length, under6: under6.length, TOTAL, tallestTeamMin: TEAMS[tallestShort.t] + ' ' + ft(tallestShort.m) });

// ---------- blocks ----------
const tr = (i, len) => i < len - 1 ? ' class="border-b border-on-surface-variant/20"' : '';
const th = c => `<th class="py-2 pr-4 font-headline-md text-sm uppercase">${c}</th>`;
const table = (heads, body) => `<div class="overflow-x-auto mt-md">\n<table class="w-full text-left border-collapse">\n<thead><tr class="border-b-2 border-on-surface">${heads.map(th).join('')}</tr></thead>\n<tbody class="text-on-surface-variant">\n${body}\n</tbody>\n</table>\n</div>`;
const nm = p => `<strong>${esc(p.name)}</strong>${p.tw ? ' <span class="text-xs">(two-way)</span>' : ''}`;
const whoNames = shortest.map(p => `<strong>${esc(p.name)}</strong> (${TEAMS[p.team]})`);
const shortList = `<p>Every player listed at 6'1" or shorter on a 2026-27 NBA roster: <strong>${small.length} players</strong> as of ${ROSTER_DATE}, shortest first. Points and assists are real 2026-27 per-game averages, from season totals on Basketball-Reference.</p>
${table(['Player', 'Team', 'Pos.', 'Height', 'G', 'PPG', 'APG'], small.map((p, i) => `<tr${tr(i, small.length)}><td class="py-2 pr-4">${nm(p)}</td><td class="py-2 pr-4">${TEAMS[p.team]}</td><td class="py-2 pr-4">${p.pos}</td><td class="py-2 pr-4">${ft(p.inches)}</td><td class="py-2 pr-4">${p.g}</td><td class="py-2 pr-4">${p.g ? p.pts : '—'}</td><td class="py-2">${p.g ? p.ast : '—'}</td></tr>`).join('\n'))}
<p class="article-caption">Heights and positions as listed on 2026-27 team rosters via Basketball-Reference, ${ROSTER_DATE}; only players on a roster that day are included, two-way contracts too. Stats via Basketball-Reference as of ${STATS_DATE}; a dash means no NBA games yet this season.</p>`;
const teamRows = teamMin.map((x, i) => `<tr${tr(i, teamMin.length)}><td class="py-2 pr-4">${TEAMS[x.t]}</td><td class="py-2 pr-4">${x.who.map(nm).join(', ')}</td><td class="py-2 pr-4">${x.who.map(p => p.pos).join(', ')}</td><td class="py-2">${ft(x.m)}</td></tr>`).join('\n');
const teams = `<p>The smallest player on every roster, by listed height. Ties are shown together. ${list(teamMin.filter(x => x.m === MIN).map(x => TEAMS[x.t]))} ${teamMin.filter(x => x.m === MIN).length === 1 ? 'has' : 'have'} the league's shortest player at ${ft(MIN)}; at the other end, the shortest player on the ${TEAMS[tallestShort.t]} is ${ft(tallestShort.m)}.</p>
${table(['Team', 'Shortest Player', 'Pos.', 'Height'], teamRows)}
<p class="article-caption">Listed heights on 2026-27 team rosters via Basketball-Reference, ${ROSTER_DATE}, two-way contracts included.</p>`;

// ---------- answers that depend on the data ----------
const quick = `<p>${shortest.length === 1 ? `${whoNames[0]} is` : `${list(whoNames)} are tied as`} the shortest ${shortest.length === 1 ? 'player' : 'players'} on an NBA roster right now, listed at <strong>${ft(MIN)}</strong> on Basketball-Reference as of ${ROSTER_DATE}. Yuki Kawamura (5'7"), who held the title earlier this season, is now a free agent, per ESPN. The shortest player in NBA history is still <strong>Muggsy Bogues</strong>, at 5'3".</p>`;
const faqNow = `${shortest.length === 1 ? `${shortest[0].name} of the ${TEAMS[shortest[0].team]} is` : `${list(shortest.map(p => `${p.name} (${TEAMS[p.team]})`))} are tied as`} the shortest ${shortest.length === 1 ? 'player' : 'players'} on a 2026-27 NBA roster, listed at ${ft(MIN)} on Basketball-Reference as of ${ROSTER_DATE}. Yuki Kawamura, listed at 5'7", was the shortest earlier this season but is now a free agent, per ESPN.`;
const faqUnder = `${under6.length} of the ${TOTAL} players on 2026-27 NBA rosters are listed under 6 feet, as of ${ROSTER_DATE}: ${list(under6.map(p => `${p.name} (${ft(p.inches)})`))}. Heights are from team rosters on Basketball-Reference.`;
const UNDER_Q = 'How many NBA players are under 6 feet?';

// ---------- apply ----------
let s = fs.readFileSync(FILE, 'utf8');
const crlf = s.includes('\r\n'); s = s.replace(/\r\n/g, '\n');
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`expected 1 match, found ${n}: ${a.slice(0, 80)}`); s = s.replace(a, b); };
const H2 = (t, id) => `<h2${id ? ` id="${id}"` : ''} class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">${t}</h2>`;
const ext = (href, txt) => `<a href="${href}" class="text-primary underline" rel="noopener" target="_blank">${txt}</a>`;
const int = (href, txt) => `<a href="${href}" class="text-primary underline">${txt}</a>`;
if (!s.includes('<!-- AUTO:SHORT-LIST -->')) {
  // first run: put the data blocks in place and correct the text that named Kawamura as the current shortest player
  const ul = s.match(/(<h2[^>]*>Shortest Active NBA Players Today<\/h2>\n)<ul class="list-disc pl-lg space-y-2">\n[\s\S]*?<\/ul>\n/);
  if (!ul) throw new Error('list under "Shortest Active NBA Players Today" not found');
  s = s.replace(ul[0], `${ul[1]}<!-- AUTO:SHORT-LIST -->\n<!-- /AUTO:SHORT-LIST -->\n`);
  once('<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">Who Used to Top This List</h2>',
    `${H2('Shortest Player on Every NBA Team', 'every-team')}\n<!-- AUTO:SHORT-TEAMS -->\n<!-- /AUTO:SHORT-TEAMS -->\n<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">Who Used to Top This List</h2>`);
  once('<p>What doesn\'t change is the all-time record.', `<p><strong>Update, ${DAY_H}:</strong> Kawamura is no longer on an NBA roster; ${ext('https://www.espn.com/nba/player/_/id/5159895/yuki-kawamura', 'ESPN lists him as a free agent')}. The players above are the shortest on current rosters.</p>\n<p>What doesn't change is the all-time record.`);
  once('<td class="py-2">Current shortest active NBA player</td>', '<td class="py-2">Shortest player on an NBA roster early in 2026-27; now a free agent, per ESPN</td>');
  once('<p class="article-dek">Yuki Kawamura is listed at 5\'7" and stands as the shortest player on an NBA roster this season — but he\'s still four inches taller than the shortest player in league history.</p>',
    '<p class="article-dek"><!-- AUTO:SHORT-DEK --><!-- /AUTO:SHORT-DEK --></p>');
  const qa = s.match(/(<span class="callout-label">QUICK ANSWER<\/span>\n)<p>[\s\S]*?<\/p>/);
  if (!qa) throw new Error('quick answer not found');
  s = s.replace(qa[0], `${qa[1]}<!-- AUTO:SHORT-QUICK -->\n<!-- /AUTO:SHORT-QUICK -->`);
  // FAQ: the "right now" answer is data-driven; add the under-6-feet question
  once('<div><h3 class="font-headline-md text-[18px] mb-1">Who is the shortest active NBA player right now?</h3><p class="text-on-surface-variant">Yuki Kawamura, who signed with the Los Angeles Clippers in August 2026, is listed at 5\'7" and is the shortest player attached to an NBA roster in the 2026-27 season. He began his career with the Memphis Grizzlies and spent time with the Chicago Bulls in between.</p></div>',
    `<div><h3 class="font-headline-md text-[18px] mb-1">Who is the shortest active NBA player right now?</h3><p class="text-on-surface-variant"><!-- AUTO:SHORT-FAQNOW --><!-- /AUTO:SHORT-FAQNOW --></p></div>`);
  once('<div><h3 class="font-headline-md text-[18px] mb-1">Who is the shortest NBA player of all time?</h3>',
    `<div><h3 class="font-headline-md text-[18px] mb-1">${UNDER_Q}</h3><p class="text-on-surface-variant"><!-- AUTO:SHORT-FAQUNDER --><!-- /AUTO:SHORT-FAQUNDER --></p></div>\n<div><h3 class="font-headline-md text-[18px] mb-1">Who is the shortest NBA player of all time?</h3>`);
  once('{ "@type": "Question", "name": "Who is the shortest NBA player of all time?"',
    `{ "@type": "Question", "name": "${UNDER_Q}", "acceptedAnswer": { "@type": "Answer", "text": "" } },\n    { "@type": "Question", "name": "Who is the shortest NBA player of all time?"`);
  // links to the other height pages and the data sources
  once('Here is <a href="/blog/6-7-nba-players/" class="text-primary underline">every 6\'7" NBA player</a> this season.</p>',
    `Here is <a href="/blog/6-7-nba-players/" class="text-primary underline">every 6'7" NBA player</a> this season.</p>\n<p>More height lists: the ${int('/blog/tallest-nba-player-right-now/', 'tallest NBA player right now')} and every NBA player listed at ${int('/blog/6-9-nba-players/', `6'9"`)}, ${int('/blog/6-10-nba-players/', `6'10"`)} and ${int('/blog/6-11-nba-players/', `6'11"`)}.</p>`);
  once('<li><a href="https://www.espn.com/nba/player/_/id/5159895/yuki-kawamura" class="text-primary underline" rel="noopener" target="_blank">ESPN — Yuki Kawamura Player Page</a></li>',
    `<li><a href="https://www.espn.com/nba/player/_/id/5159895/yuki-kawamura" class="text-primary underline" rel="noopener" target="_blank">ESPN — Yuki Kawamura Player Page</a></li>
<li>${ext('https://www.basketball-reference.com/leagues/NBA_2027.html', 'Basketball-Reference — 2026-27 team rosters (listed heights and positions)')}</li>
<li>${ext('https://www.basketball-reference.com/leagues/NBA_2027.html', 'Basketball-Reference — 2026-27 team pages (season totals, used for the per-game averages)')}</li>
<li>${ext('https://www.espn.com/nba/teams', 'ESPN — current team rosters (who is on each roster today)')}</li>`);
}
const fill = (name, content) => {
  const re = new RegExp(`(<!-- AUTO:${name} -->)[\\s\\S]*?(<!-- /AUTO:${name} -->)`);
  if (!re.test(s)) throw new Error('marker missing: ' + name);
  const nl = /SHORT-(LIST|TEAMS|QUICK)$/.test(name) ? '\n' : '';
  s = s.replace(re, (m, a, b) => a + nl + content + nl + b);
};
fill('SHORT-LIST', shortList);
fill('SHORT-TEAMS', teams);
fill('SHORT-QUICK', quick);
fill('SHORT-DEK', `${list(shortest.map(p => esc(p.name)))} ${shortest.length === 1 ? 'is' : 'are'} the shortest ${shortest.length === 1 ? 'player' : 'players'} on an NBA roster right now, at ${ft(MIN)}. Here's every player 6'1" and under, the shortest player on all 30 teams, and the shortest players in league history.`);
fill('SHORT-FAQNOW', esc(faqNow));
fill('SHORT-FAQUNDER', esc(faqUnder));
// FAQPage schema mirrors the visible answers
const setAns = (q, a) => {
  const re = new RegExp(`(\\{ "@type": "Question", "name": "${q.replace(/[?]/g, '\\?')}", "acceptedAnswer": \\{ "@type": "Answer", "text": ")[^"\\\\]*(?:\\\\.[^"\\\\]*)*(" \\} \\})`);
  if (!re.test(s)) throw new Error('schema question missing: ' + q);
  s = s.replace(re, (m, a1, b1) => a1 + jstr(a) + b1);
};
setAns('Who is the shortest active NBA player right now?', faqNow);
setAns(UNDER_Q, faqUnder);
// descriptions and dates
const desc = `${list(shortest.map(p => p.name))} ${shortest.length === 1 ? 'is' : 'are'} the shortest NBA ${shortest.length === 1 ? 'player' : 'players'} right now at ${ft(MIN)}. Muggsy Bogues is the shortest ever at 5'3". Full list of players 6'1" and under, plus every team's shortest.`;
s = s.replace(/(<meta name="description" content=")[^"]*/, (m, a) => a + desc.replace(/"/g, '&quot;'))
  .replace(/(<meta property="og:description" content=")[^"]*/, (m, a) => a + desc.replace(/"/g, '&quot;'))
  .replace(/("@type": "Article",[\s\S]*?"description": ")[^"\\]*(?:\\.[^"\\]*)*(")/, (m, a, b) => a + jstr(desc) + b)
  .replace(/"dateModified": "[^"]*"/, `"dateModified": "${WHEN}"`)
  .replace(/<span class="byline-updated">Updated <time datetime="[^"]*">[^<]*<\/time><\/span>/, `<span class="byline-updated">Updated <time datetime="${WHEN}">${DAY_H}</time></span>`);
if (!s.includes(`"dateModified": "${WHEN}"`) || !s.includes(`<time datetime="${WHEN}">`)) throw new Error('dates not updated');
const words = s.slice(s.indexOf('<div class="prose-article'), s.indexOf('<div class="article-author-box">')).replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
s = s.replace(/<span>\d+ min read<\/span>/, `<span>${Math.max(1, Math.round(words / 230))} min read</span>`);
if (crlf) s = s.replace(/\n/g, '\r\n');
fs.writeFileSync(FILE, s);
console.log('shortest page updated |', words, 'words');
