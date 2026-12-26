// Builds /blog/nba-christmas-day-games-2026/ (schedule, times, TV, one section per game) and its schedule graphic.
// Sources, checked 2026-12-13: NBA.com Christmas slate article (games, ET times, ABC/ESPN, every Christmas stat below),
// NBA.com games page for Dec. 25 (matchups, times, records, season scoring averages), ESPN scoreboard for Dec. 25
// (arenas, ABC/ESPN), ESPN scoreboard for Dec. 11 (Celtics 94-84 Spurs in the NBA Cup final), ESPN Timberwolves roster
// (Anthony Edwards listed Out). Never add a stat or record that isn't in those sources.
// Records and averages are a snapshot (AS_OF): refresh them, and the injury line, the week of Christmas.
// Refreshed 2026-12-24: records from ESPN standings (matching Basketball-Reference), Doncic's average from
// Basketball-Reference, injuries from the NBA's official injury report (INJ_*), each "Out" also listed Out by ESPN.
// Only players with status "Out" on the official report; a team whose report was "NOT YET SUBMITTED" gets nothing.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const PUB = '2026-12-13', PUB_H = 'December 13, 2026';
const UPDATED = '2026-12-26T11:16:00-05:00', UPDATED_H = 'December 26, 2026, 11:16 AM ET';
const AS_OF = 'Dec. 24';
const INJ_AS_OF = '6:15 PM ET, Dec. 24';
const SLUG = 'nba-christmas-day-games-2026', URL = `https://nba-grid.com/blog/${SLUG}/`;
const IMG = '/assets/images/nba-christmas-day-games-2026.jpg';
const SRC = {
  nbaXmas: 'https://www.nba.com/news/nba-on-christmas-day-schedule-2026-27',
  nbaGames: 'https://www.nba.com/games?date=2026-12-25',
  espnXmas: 'https://www.espn.com/nba/schedule/_/date/20261225',
  espnCup: 'https://www.espn.com/nba/scoreboard/_/date/20261211',
  espnMin: 'https://www.espn.com/nba/team/roster/_/name/min/minnesota-timberwolves',
  nbaInj: 'https://ak-static.cms.nba.com/referee/injury/Injury-Report_2026-12-24_06_15PM.pdf',
  espnInj: 'https://www.espn.com/nba/injuries',
  bref: 'https://www.basketball-reference.com/leagues/NBA_2027_per_game.html',
};

// away, home, ET, PT, arena, city, ISO start, records (away, home) as of AS_OF
const GAMES = [
  { away: 'San Antonio Spurs', home: 'New York Knicks', et: '12:00 PM', pt: '9:00 AM', arena: 'Madison Square Garden', city: 'New York', region: 'NY', start: '2026-12-25T12:00:00-05:00', rec: ['26-6', '15-15'], id: 'spurs-knicks' },
  { away: 'Miami Heat', home: 'Boston Celtics', et: '2:30 PM', pt: '11:30 AM', arena: 'TD Garden', city: 'Boston', region: 'MA', start: '2026-12-25T14:30:00-05:00', rec: ['20-10', '22-8'], id: 'heat-celtics' },
  { away: 'Philadelphia 76ers', home: 'Los Angeles Lakers', et: '5:00 PM', pt: '2:00 PM', arena: 'Crypto.com Arena', city: 'Los Angeles', region: 'CA', start: '2026-12-25T17:00:00-05:00', rec: ['19-11', '23-7'], id: 'sixers-lakers' },
  { away: 'Oklahoma City Thunder', home: 'Minnesota Timberwolves', et: '8:00 PM', pt: '5:00 PM', arena: 'Target Center', city: 'Minneapolis', region: 'MN', start: '2026-12-25T20:00:00-05:00', rec: ['16-14', '21-10'], id: 'thunder-timberwolves' },
  { away: 'Denver Nuggets', home: 'Golden State Warriors', et: '10:30 PM', pt: '7:30 PM', arena: 'Chase Center', city: 'San Francisco', region: 'CA', start: '2026-12-25T22:30:00-05:00', rec: ['16-12', '15-15'], id: 'nuggets-warriors' },
];
// Official injury report, players listed Out (empty list = report submitted, nobody out).
const INJ = {
  'spurs-knicks': [['Spurs', ["De'Aaron Fox", 'Keldon Johnson', 'Jayden Quaintance']], ['Knicks', ['Mohamed Diawara', 'Miles McBride', 'Landry Shamet']]],
  'heat-celtics': [['Heat', []], ['Celtics', ['Amari Williams']]],
  'sixers-lakers': [['76ers', ['Joel Embiid', 'Ariel Hukporti']], ['Lakers', ['Luka Dončić']]],
  'nuggets-warriors': [['Nuggets', ['Trevon Brazile', 'DeMar DeRozan', 'Spencer Jones']], ['Warriors', ['Jimmy Butler III', "De'Anthony Melton", 'Moses Moody', 'Kristaps Porziņģis']]],
  'thunder-timberwolves': [['Thunder', ['Chet Holmgren', 'Ajay Mitchell', 'Thomas Sorber', 'Cason Wallace', 'Jalen Williams', 'Jaylin Williams']], ['Timberwolves', ['Joan Beringer', 'Anthony Edwards', 'Bones Hyland', 'Terrence Shannon Jr.']]],
};
// Games added from a later report keep their own time and PDF (the others stay on INJ_AS_OF / SRC.nbaInj).
const INJ_SRC = {
  'sixers-lakers': ['8:30 PM ET, Dec. 24', 'https://ak-static.cms.nba.com/referee/injury/Injury-Report_2026-12-24_08_30PM.pdf'],
  'nuggets-warriors': ['8:30 PM ET, Dec. 24', 'https://ak-static.cms.nba.com/referee/injury/Injury-Report_2026-12-24_08_30PM.pdf'],
};
// Final scores, added only once a game is final (ESPN scoreboard/box score). One entry per finished game:
// id: { score: [away, home], ot: '' | 'OT' | '2OT', top: [[awayTopScorers, pts], [homeTopScorers, pts]], src: ESPN game URL }
// (top scorers: array of names, more than one only on a tie). No entry = game not final, nothing shown.
const RESULTS = {
  'spurs-knicks': { score: [93, 91], ot: '', top: [[['Victor Wembanyama'], 41], [['Jalen Brunson'], 32]], src: 'https://www.espn.com/nba/game/_/gameId/401909097' },
  'heat-celtics': { score: [85, 131], ot: '', top: [[['Giannis Antetokounmpo'], 21], [['Jayson Tatum'], 30]], src: 'https://www.espn.com/nba/game/_/gameId/401909098' },
  'sixers-lakers': { score: [126, 104], ot: '', top: [[['Tyrese Maxey'], 29], [['Austin Reaves'], 25]], src: 'https://www.espn.com/nba/game/_/gameId/401909099' },
  'thunder-timberwolves': { score: [114, 107], ot: '', top: [[['Shai Gilgeous-Alexander'], 38], [['Jaden McDaniels'], 22]], src: 'https://www.espn.com/nba/game/_/gameId/401909100' },
  'nuggets-warriors': { score: [116, 108], ot: '', top: [[['Jamal Murray'], 27], [['Stephen Curry'], 23]], src: 'https://www.espn.com/nba/game/_/gameId/401909101' },
};
const short = n => /Timberwolves|Warriors|Celtics|Knicks|Lakers|Nuggets|Thunder|Spurs|Heat|76ers/.exec(n)[0];

async function chart() {
  const file = path.join(ROOT, IMG.slice(1));
  if (fs.existsSync(file)) return;
  const sharp = require('sharp');
  const W = 1280, H = 720, F = 'font-family="Arial, Helvetica, sans-serif"';
  const BG = '#14231c', HI = '#e4b04a', TX = '#fcfcfb', MU = '#a9b8ae', RED = '#c0392b';
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="${BG}"/>`;
  s += `<rect x="0" y="0" width="${W}" height="10" fill="${RED}"/>`;
  s += `<text x="64" y="92" ${F} font-size="46" font-weight="700" fill="${TX}">NBA Christmas Day 2026</text>`;
  s += `<text x="64" y="136" ${F} font-size="24" fill="${MU}">Friday, Dec. 25 · All five games on ABC/ESPN · Times ET</text>`;
  GAMES.forEach((g, i) => {
    const y = 190 + i * 96;
    s += `<rect x="64" y="${y}" width="${W - 128}" height="80" rx="8" fill="#1d3328"/>`;
    s += `<text x="96" y="${y + 51}" ${F} font-size="30" font-weight="700" fill="${HI}">${g.et}</text>`;
    s += `<text x="330" y="${y + 51}" ${F} font-size="30" font-weight="700" fill="${TX}">${short(g.away)} at ${short(g.home)}</text>`;
    s += `<text x="${W - 96}" y="${y + 50}" text-anchor="end" ${F} font-size="22" fill="${MU}">${g.arena}</text>`;
  });
  s += `<text x="64" y="${H - 22}" ${F} font-size="17" fill="${MU}">Schedule from NBA.com. Graphic by NBA GRID.</text></svg>`;
  await sharp(Buffer.from(s)).jpeg({ quality: 84, mozjpeg: true }).toFile(file);
}

// ---------- content ----------
const title = 'NBA Christmas Day Games 2026: Schedule, Times & TV Channels';
const h1 = 'NBA Christmas Day Games 2026';
const desc = 'All 5 NBA games on Christmas Day 2026, from Spurs-Knicks at noon to Nuggets-Warriors at night, with start times, TV channels and what to watch for.';
const faqs = [
  ['How many NBA games are on Christmas Day 2026?', 'There are five NBA games on Christmas Day, Friday, December 25, 2026: Spurs at Knicks, Heat at Celtics, 76ers at Lakers, Thunder at Timberwolves and Nuggets at Warriors.'],
  ['What time is the first NBA game on Christmas Day 2026?', 'The first game, San Antonio Spurs at New York Knicks, tips off at 12:00 PM ET (9:00 AM PT) at Madison Square Garden. The last game, Denver Nuggets at Golden State Warriors, starts at 10:30 PM ET (7:30 PM PT).'],
  ['What channel are the NBA Christmas games on?', 'All five NBA Christmas Day games air on ABC and ESPN, according to the NBA\'s official schedule.'],
  ['Who has played the most NBA Christmas games?', 'LeBron James has played in more Christmas games than anyone, with 20, and is set to extend the record to 21 with the 76ers at the Lakers. Among teams, the Knicks have played on Christmas since the league\'s first Christmas games in 1947, and the Spurs game will be their 59th on December 25.'],
  ['Who has the best record on Christmas Day?', 'According to NBA.com, the Miami Heat own the best Christmas winning percentage at .857 (12-2), and Heat coach Erik Spoelstra is 9-0 on Christmas.'],
  ['Is Spurs vs. Knicks on Christmas a Finals rematch?', 'Yes. The Spurs and Knicks met in the 2026 NBA Finals, which New York won, and they open the Christmas slate at noon ET at Madison Square Garden.'],
];

const H2 = (t, id) => `<h2${id ? ` id="${id}"` : ''} class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">${t}</h2>`;
const ext = (href, txt) => `<a href="${href}" class="text-primary underline" rel="noopener" target="_blank">${txt}</a>`;
const int = (href, txt) => `<a href="${href}" class="text-primary underline">${txt}</a>`;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const th = c => `<th class="py-2 pr-4 font-label-caps text-xs">${c}</th>`;
const rows = GAMES.map(g => `<tr class="border-b border-on-surface-variant/20"><td class="py-2 pr-4"><a href="#${g.id}" class="text-primary underline">${esc(g.away)} at ${esc(g.home)}</a></td><td class="py-2 pr-4" style="white-space:nowrap"><strong>${g.et}</strong></td><td class="py-2 pr-4" style="white-space:nowrap">${g.pt}</td><td class="py-2 pr-4" style="white-space:nowrap">ABC/ESPN</td><td class="py-2">${g.arena}, ${g.city}</td></tr>`).join('\n');
const recLine = g => `<p class="article-caption">${short(g.away)} ${g.rec[0]}, ${short(g.home)} ${g.rec[1]} as of ${AS_OF}. ${g.et} ET / ${g.pt} PT, ${g.arena}, ABC/ESPN.</p>`;
const andJoin = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const injLine = g => INJ[g.id] ? `<p class="article-caption"><strong>Injury report (as of ${(INJ_SRC[g.id] || [INJ_AS_OF])[0]}):</strong> ${INJ[g.id].map(([t, ps]) => ps.length ? `${t}: ${esc(andJoin(ps))} out.` : `${t}: no players listed out.`).join(' ')} Per the ${ext((INJ_SRC[g.id] || [0, SRC.nbaInj])[1], "NBA's official injury report")}, checked against ${ext(SRC.espnInj, 'ESPN')}.</p>` : '';
const resultsSection = () => {
  const done = GAMES.filter(g => RESULTS[g.id]);
  if (!done.length) return '';
  const r = g => { const x = RESULTS[g.id], w = x.score[0] > x.score[1] ? 0 : 1, t = [short(g.away), short(g.home)];
    return `<tr class="border-b border-on-surface-variant/20"><td class="py-2 pr-4"><a href="#${g.id}" class="text-primary underline">${esc(g.away)} at ${esc(g.home)}</a></td><td class="py-2 pr-4" style="white-space:nowrap"><strong>${t[w]} ${x.score[w]}-${x.score[1 - w]}</strong>${x.ot ? ` (${x.ot})` : ''}</td><td class="py-2 pr-4">${x.top.map((tp, i) => `${t[i]}: ${esc(andJoin(tp[0]))} ${tp[1]}`).join('<br/>')}</td><td class="py-2 pr-4">${ext(x.src, 'ESPN box score')}</td></tr>`; };
  return `${H2('NBA Christmas Day 2026 Results', 'results')}
<div class="overflow-x-auto mt-sm">
<table class="w-full text-left border-collapse">
<thead><tr class="border-b-2 border-on-surface">${['Game', 'Final', 'Top scorer (points)', 'Source'].map(th).join('')}</tr></thead>
<tbody class="text-on-surface-variant">
${done.map(r).join('\n')}
</tbody>
</table>
</div>
<p class="article-caption">${done.length} of ${GAMES.length} games final. Scores and top scorers from ESPN box scores${done.length < GAMES.length ? '; games still to finish are added when they end' : ''}.</p>
`;
};
const G = Object.fromEntries(GAMES.map(g => [g.id, g]));

const body = `
<div class="article-callout">
<span class="callout-label">QUICK ANSWER</span>
<p>There are <strong>5 NBA games on Christmas Day</strong>, Friday, December 25, 2026, all on <strong>ABC and ESPN</strong>. It starts with the Finals rematch, <strong>Spurs at Knicks at 12:00 PM ET</strong>, and ends with <strong>Nuggets at Warriors at 10:30 PM ET</strong>.</p>
</div>

${resultsSection()}${H2('NBA Christmas Day 2026 Schedule', 'schedule')}
<div class="overflow-x-auto mt-sm">
<table class="w-full text-left border-collapse">
<thead><tr class="border-b-2 border-on-surface">${['Game', 'Time (ET)', 'Time (PT)', 'TV', 'Arena'].map(th).join('')}</tr></thead>
<tbody class="text-on-surface-variant">
${rows}
</tbody>
</table>
</div>
<p class="article-caption">Games, times and TV from NBA.com's official Christmas schedule; arenas from ESPN. Checked ${PUB_H}.</p>
<img class="hero-image" src="${IMG}" width="1280" height="720" alt="NBA Christmas Day 2026 schedule graphic: Spurs at Knicks 12:00 PM ET, Heat at Celtics 2:30 PM, 76ers at Lakers 5:00 PM, Thunder at Timberwolves 8:00 PM and Nuggets at Warriors 10:30 PM" loading="lazy"/>

${H2('How to Watch the NBA Christmas Games', 'how-to-watch')}
<p>Every Christmas Day game is a national broadcast on <strong>ABC and ESPN</strong>, so you won't need a team's local channel or NBA League Pass for any of them. For streaming options, see our guide on ${int('/blog/how-to-watch-nba-games-live/', 'how to watch NBA games live')}, and for the rest of the week's games, check our ${int('/nba-games/', 'NBA games today')} page.</p>

${H2(`Spurs vs. Knicks: 12:00 PM ET`, G['spurs-knicks'].id)}
<p>The day opens with a rematch of the <strong>2026 NBA Finals</strong>, which the Knicks won. The teams also met on Christmas in 2024, when New York won 117-114 despite <strong>Victor Wembanyama</strong>'s 42 points, 18 rebounds, four assists and four blocks.</p>
<p>This will be the Knicks' <strong>59th Christmas game</strong> and their 51st at home on December 25. San Antonio comes in at ${G['spurs-knicks'].rec[0]}, though it lost the NBA Cup final to Boston 94-84 on December 11. Wembanyama is averaging 31.6 points a game, per NBA.com. For the full preview, odds and head-to-head history, see our ${int('/blog/spurs-vs-knicks/', 'Spurs vs. Knicks preview')}.</p>
${recLine(G['spurs-knicks'])}
${injLine(G['spurs-knicks'])}

${H2(`Heat vs. Celtics: 2:30 PM ET`, G['heat-celtics'].id)}
<p>Miami is back on Christmas for the first time since 2023, and it's <strong>Giannis Antetokounmpo</strong>'s first December 25 game with the Heat. In his six Christmas games, he has scored at least 30 points three times and grabbed at least 12 rebounds five times.</p>
<p>Christmas has been kind to Miami: the Heat own the best Christmas winning percentage in the league at <strong>.857 (12-2)</strong>, and Erik Spoelstra is 9-0 as a head coach on December 25. Boston, playing its 39th Christmas game (the third-most all-time), comes in as the ${int('/blog/nba-cup-bracket-2026/', '2026 NBA Cup champion')}.</p>
${recLine(G['heat-celtics'])}
${injLine(G['heat-celtics'])}

${H2(`76ers vs. Lakers: 5:00 PM ET`, G['sixers-lakers'].id)}
<p><strong>LeBron James</strong> returns to Los Angeles to face his former team, now in a 76ers uniform. He already holds the record for Christmas games played, with 20, and this will be his 21st. He is also No. 1 in Christmas points (525), has the most Christmas wins of any player (11) and needs four assists to pass Oscar Robertson (145) for the Christmas record.</p>
<p>On the other side is <strong>Luka Dončić</strong>, the only active player with a 50-point Christmas game (50 for Dallas against Phoenix in 2023). He is averaging 36.0 points a game this season, per Basketball-Reference. Philadelphia also brings Joel Embiid, Jaylen Brown and Tyrese Maxey.</p>
${recLine(G['sixers-lakers'])}
${injLine(G['sixers-lakers'])}

${H2(`Thunder vs. Timberwolves: 8:00 PM ET`, G['thunder-timberwolves'].id)}
<p>Minnesota plays on Christmas for the third straight season and the fifth time in franchise history, and <strong>LaMelo Ball</strong> is set for his Christmas debut in a Timberwolves uniform. Anthony Edwards scored 44 points in last year's Christmas loss to Denver, but ESPN lists him as out after his October knee surgery; follow his status in our ${int('/blog/anthony-edwards-injury/', 'Anthony Edwards injury tracker')}.</p>
<p>Oklahoma City beat Minnesota in the 2025 Western Conference Finals. Last Christmas, several Thunder players made their December 25 debut, including <strong>Shai Gilgeous-Alexander</strong>, who had 22 points in a 117-102 loss to the Spurs.</p>
${recLine(G['thunder-timberwolves'])}
${injLine(G['thunder-timberwolves'])}

${H2(`Nuggets vs. Warriors: 10:30 PM ET`, G['nuggets-warriors'].id)}
<p><strong>Nikola Jokić</strong> has three triple-doubles in six Christmas games, including 56 points, 16 rebounds and 15 assists in an overtime win over Minnesota last season. Teammate Jamal Murray set the Christmas record for 3-pointers in that same season, with nine.</p>
<p>For Golden State, this is its 16th Christmas game in the past 17 seasons and its 14th in a row. <strong>Stephen Curry</strong> is tied with Klay Thompson for third in Christmas 3-pointers, with 28.</p>
${recLine(G['nuggets-warriors'])}
${injLine(G['nuggets-warriors'])}

${H2('Frequently Asked Questions')}
<div class="space-y-md mt-sm">
${faqs.map(([q, a]) => `<div><h3 class="font-headline-md text-[18px] mb-1">${esc(q)}</h3><p class="text-on-surface-variant">${esc(a)}</p></div>`).join('\n')}
</div>

${H2('Sources')}
<ul class="list-disc pl-lg space-y-2">
<li>${ext(SRC.nbaXmas, 'NBA.com — NBA Finals rematch at MSG tips off 2026 NBA on Christmas Day action (schedule, TV and Christmas history)')}</li>
<li>${ext(SRC.nbaGames, 'NBA.com — Games for December 25, 2026 (matchups, times, records, season averages)')}</li>
<li>${ext(SRC.espnXmas, 'ESPN — NBA schedule for December 25, 2026 (arenas, broadcasts)')}</li>
<li>${ext(SRC.espnCup, 'ESPN — NBA Cup final, December 11, 2026 (Celtics 94, Spurs 84)')}</li>
<li>${ext(SRC.espnMin, 'ESPN — Minnesota Timberwolves roster and injury status')}</li>
<li>${ext(SRC.nbaInj, `NBA — Official injury report, ${INJ_AS_OF}`)}</li>
<li>${ext(SRC.espnInj, 'ESPN — NBA injuries (cross-check of the official report)')}</li>
<li>${ext(SRC.bref, 'Basketball-Reference — 2026-27 NBA player per-game stats')}</li>
</ul>

<div class="article-callout">
<span class="callout-label">PLAY TODAY'S GRID</span>
<p>Waiting for tip-off? Try today's ${int('/nba-connections/#play', 'NBA Connections')} or the ${int('/nba-quiz/#play', 'NBA Quiz')}.</p>
</div>`;

// ---------- assemble from the luka weight page (same Article layout) ----------
const tpl = fs.readFileSync(path.join(ROOT, 'blog/luka-doncic-weight/index.html'), 'utf8');
const q = s => s.replace(/"/g, '&quot;');
let head = tpl.slice(0, tpl.indexOf('<script type="application/ld+json">'))
  .replace(/blog\/luka-doncic-weight\//g, `blog/${SLUG}/`)
  .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
  .replace(/(name="description" content=")[^"]*/, (m, x) => x + q(desc))
  .replace(/(property="og:title" content=")[^"]*/, (m, x) => x + q(title))
  .replace(/(property="og:description" content=")[^"]*/, (m, x) => x + q(desc))
  .replace(/(name="twitter:title" content=")[^"]*/, (m, x) => x + q(title))
  .replace(/(name="twitter:description" content=")[^"]*/, (m, x) => x + q(desc))
  .replace(/luka-doncic-weight-chart\.jpg/g, IMG.split('/').pop());
if (/luka|doncic|weigh/i.test(head)) throw new Error('template leftovers in head: ' + head.match(/.*(luka|doncic|weigh).*/i)[0]);
const org = { '@type': 'Organization', name: 'NBA GRID', url: 'https://nba-grid.com', logo: { '@type': 'ImageObject', url: 'https://nba-grid.com/assets/nba-grid-logo.png', width: 512, height: 512 }, sameAs: ['https://www.facebook.com/nbagrid/', 'https://www.youtube.com/@nbagrid'] };
const team = n => ({ '@type': 'SportsTeam', name: n });
const ld = [
  { '@context': 'https://schema.org', '@type': 'Article', inLanguage: 'en-US', headline: h1, description: desc, image: [`https://nba-grid.com${IMG}`], datePublished: PUB, dateModified: UPDATED, mainEntityOfPage: URL, author: { '@type': 'Person', name: 'Davis Vance', url: 'https://nba-grid.com/author/davis-vance/', jobTitle: 'Sports Journalist' }, publisher: org },
  ...GAMES.map(g => ({ '@context': 'https://schema.org', '@type': 'SportsEvent', name: `${g.away} at ${g.home}`, description: `NBA Christmas Day game, ${g.et} ET on ABC/ESPN.`, sport: 'Basketball', startDate: g.start, eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', homeTeam: team(g.home), awayTeam: team(g.away), location: { '@type': 'Place', name: g.arena, address: { '@type': 'PostalAddress', addressLocality: g.city, addressRegion: g.region, addressCountry: 'US' } }, organizer: { '@type': 'Organization', name: 'NBA', url: 'https://www.nba.com' } })),
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([qq, a]) => ({ '@type': 'Question', name: qq, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'NBA GRID', item: 'https://nba-grid.com' }, { '@type': 'ListItem', position: 2, name: 'NBA Games', item: 'https://nba-grid.com/nba-games/' }, { '@type': 'ListItem', position: 3, name: 'NBA Christmas Day Games 2026', item: URL }] },
].map(o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`).join('\n');
const afterLd = tpl.slice(tpl.indexOf('</head>'), tpl.indexOf('<main'));
const authorBox = tpl.slice(tpl.indexOf('<div class="article-author-box">'), tpl.indexOf('<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-md">More From NBA GRID'));
const footer = tpl.slice(tpl.indexOf('</article>'));
const words = body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const updatedSpan = UPDATED !== PUB ? `\n<span>•</span>\n<span class="byline-updated">Updated <time datetime="${UPDATED}">${UPDATED_H}</time></span>` : '';
const related = [['spurs-vs-knicks', null], ['nba-2026-27-schedule', null], ['how-to-watch-nba-games-live', null]];
for (const r of related) r[1] = fs.readFileSync(path.join(ROOT, 'blog', r[0], 'index.html'), 'utf8').match(/<h1[^>]*>([^<]*)/)[1].trim().replace(/&amp;/g, '&');
const rcard = (slug, t) => `<a href="../${slug}/">\n<img width="1280" height="720" src="IMG" alt="${q(t)}" loading="lazy"/>\n<div class="related-title">${esc(t)}</div>\n</a>`;
const main = `<main class="max-w-container-max mx-auto px-grid-margin py-md">
<div class="mb-md font-label-caps text-xs text-on-surface-variant">
<a href="/" class="hover:text-primary transition-colors">HOME</a><span class="mx-1">/</span><a href="/nba-games/" class="hover:text-primary transition-colors">NBA GAMES</a><span class="mx-1">/</span><span class="text-primary">CHRISTMAS DAY 2026</span>
</div>
<article class="editorial-article">
<header class="mb-lg">
<span class="article-tag">Game Preview</span>
<h1>${h1}</h1>
<p class="article-dek">Five games, one day: the full NBA Christmas schedule for 2026 with start times in ET and PT, the TV channel for each game and the storyline to follow in all five.</p>
<div class="article-meta">
<span>By <a href="/author/davis-vance/" rel="author" class="hover:text-primary underline">Davis Vance</a></span>
<span>•</span>
<span class="byline-published">Published <time datetime="${PUB}">${PUB_H}</time></span>${updatedSpan}
<span>•</span>
<span>${Math.max(1, Math.round(words / 230))} min read</span>
</div>
</header>
<div class="prose-article text-body-lg text-on-surface space-y-md">
${body}
</div>
${authorBox}<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-md">More From NBA GRID</h2>
<div class="related-articles-grid grid grid-cols-1 md:grid-cols-3 gap-grid-gutter mb-lg">
${related.map(([s, t]) => rcard(s, t)).join('\n')}
</div>
<div class="flex flex-wrap gap-sm mt-xl pt-lg border-t border-on-surface-variant/10">
<a href="/" class="border border-on-surface font-label-caps text-xs px-sm py-xs hover:bg-on-surface hover:text-surface transition-colors">BACK TO HOME</a>
</div>
`;
let html = head + ld + '\n' + afterLd + main + footer;
for (const [slug] of related) {
  const h = fs.readFileSync(path.join(ROOT, 'blog', slug, 'index.html'), 'utf8');
  const m = h.match(/<img class="hero-image" src="([^"]+)" width="(\d+)" height="(\d+)"/) || h.match(/<img class="hero-image"[^>]*?src="([^"]+)"[^>]*?width="(\d+)" height="(\d+)"/) || h.match(/<meta property="og:image" content="https:\/\/nba-grid\.com([^"]+)"/);
  if (!m) throw new Error('no hero image in ' + slug);
  html = html.replace(new RegExp(`(<a href="\\.\\./${slug}/">\\n<img )width="\\d+" height="\\d+" src="IMG"`), m[2] ? `$1width="${m[2]}" height="${m[3]}" src="${m[1]}"` : `$1width="1280" height="720" src="${m[1]}"`);
}
if (html.includes('src="IMG"')) throw new Error('related image not resolved');
(async () => {
  await chart();
  fs.mkdirSync(path.join(ROOT, 'blog', SLUG), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'blog', SLUG, 'index.html'), html);
  console.log('words', words, '| title', title.length, '| desc', desc.length);
})();
