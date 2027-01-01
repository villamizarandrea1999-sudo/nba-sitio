// Builds /blog/6-7-nba-players/ and its chart from roster-all.json (every current player with B-Ref listed height).
// Refresh: node scripts/player-count/fetch-rosters.js && node scripts/player-count/current-rosters.js && node scripts/six-seven/fetch.js && node scripts/six-seven/build.js
// (delete the chart image first so it is redrawn with the new counts)
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const PUB = '2026-11-05', PUB_H = 'November 5, 2026';
const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, 'roster-all.json'), 'utf8'));
// Page edit date (byline + dateModified); the data dates below (UPD, STATS_DATE) come from the data files.
const UPDATED = process.argv[2] || '2026-12-25'; // run with the edit time (Windows clock, ET)
const UPDATED_H = new Date(UPDATED.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const ASOF = new Date(DATA.asOf + 'T12:00:00');
// 2026-27 stats (PPG/RPG/APG, BPM, WS) from Basketball-Reference, this page's own snapshot: node scripts/six-seven/fetch-stats.js
const ST = JSON.parse(fs.readFileSync(path.join(__dirname, 'stats.json'), 'utf8'));
const STATS_DATE = new Date(ST.asOf + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
// players on current rosters that Basketball-Reference does not list yet: height from ESPN's roster
const FALLBACK = [{ name: 'Dylan Cardwell', team: 'SAC', inches: 82 }];
const SLUG = '6-7-nba-players', URL = `https://nba-grid.com/blog/${SLUG}/`;
const IMG = '/assets/images/6-7-nba-players-height-chart.jpg';
const TEAMS = {ATL:'Atlanta Hawks',BOS:'Boston Celtics',BRK:'Brooklyn Nets',CHO:'Charlotte Hornets',CHI:'Chicago Bulls',CLE:'Cleveland Cavaliers',DAL:'Dallas Mavericks',DEN:'Denver Nuggets',DET:'Detroit Pistons',GSW:'Golden State Warriors',HOU:'Houston Rockets',IND:'Indiana Pacers',LAC:'LA Clippers',LAL:'Los Angeles Lakers',MEM:'Memphis Grizzlies',MIA:'Miami Heat',MIL:'Milwaukee Bucks',MIN:'Minnesota Timberwolves',NOP:'New Orleans Pelicans',NYK:'New York Knicks',OKC:'Oklahoma City Thunder',ORL:'Orlando Magic',PHI:'Philadelphia 76ers',PHO:'Phoenix Suns',POR:'Portland Trail Blazers',SAC:'Sacramento Kings',SAS:'San Antonio Spurs',TOR:'Toronto Raptors',UTA:'Utah Jazz',WAS:'Washington Wizards'};
const list = arr => arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
const age = b => { const d = new Date(b); let a = ASOF.getFullYear() - d.getFullYear(); if (ASOF < new Date(ASOF.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
const P = DATA.players.filter(p => p.ht === '6-7').map(p => ({ ...p, exp: p.exp === '0' ? 'R' : p.exp, age: age(p.birth) }));
const ALL = [...DATA.players.map(p => p.inches), ...FALLBACK.filter(x => !DATA.players.some(p => p.name === x.name)).map(x => x.inches)];
const N = P.length, TOTAL = ALL.length, TW = P.filter(p => p.tw).length;
const dist = {}; for (let k = Math.min(...ALL); k <= Math.max(...ALL); k++) dist[k] = ALL.filter(x => x === k).length;
const MODE = Math.max(...Object.values(dist)), MODES = Object.keys(dist).filter(k => dist[k] === MODE).map(Number);
const ft = k => `${Math.floor(k / 12)}'${k % 12}"`;
const BELOW = ALL.filter(x => x < 79).length, ABOVE = ALL.filter(x => x > 79).length;
const AVG = ALL.reduce((a, b) => a + b, 0) / TOTAL, AVG_TXT = `${Math.floor(AVG / 12)}'${(AVG % 12).toFixed(1)}"`;
const sortedH = [...ALL].sort((a, b) => a - b), MEDIAN = sortedH[Math.floor(TOTAL / 2)];
const others = Object.keys(dist).map(Number).filter(k => k !== 79).sort((a, b) => dist[b] - dist[a]);
const TIED = MODES.length > 1 && MODES.includes(79), TOP = MODES.length === 1 && MODES[0] === 79;
if (!TOP && !TIED) throw new Error('6-7 is no longer the most common height: rewrite the headline claims');
const modeClaim = TOP ? `the NBA's most common height` : `tied with ${list(MODES.filter(k => k !== 79).map(ft))} as the NBA's most common height`;
const UPD = new Date(DATA.asOf + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const byTeam = {}; P.forEach(p => (byTeam[p.team] ||= []).push(p));
const zero = Object.keys(TEAMS).filter(t => !byTeam[t]).map(t => TEAMS[t]);
const maxTeam = Math.max(...Object.values(byTeam).map(a => a.length));
const topTeams = Object.keys(byTeam).filter(t => byTeam[t].length === maxTeam).map(t => TEAMS[t]);
const oldest = [...P].sort((a, b) => new Date(a.birth) - new Date(b.birth))[0];
const youngest = [...P].sort((a, b) => new Date(b.birth) - new Date(a.birth))[0];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const int = (href, txt) => `<a href="${href}" class="text-primary underline">${txt}</a>`;
const bref = (id, txt) => `<a href="https://www.basketball-reference.com/players/${id[0]}/${id}.html" class="text-primary underline" rel="noopener" target="_blank">${txt}</a>`;
const nameOf = n => { const p = P.find(x => x.name === n); if (!p) throw new Error('missing ' + n); return p; };
const pgs = P.filter(p => p.pos === 'PG'), sgs = P.filter(p => p.pos === 'SG');
const st = p => ST.stats[p.id] && ST.stats[p.id].g ? ST.stats[p.id] : null;
const POS_NAME = { PG: 'point guard', SG: 'shooting guard', SF: 'small forward', PF: 'power forward', C: 'center' };
const byPos = {}; P.forEach(p => (byPos[p.pos] ||= []).push(p));
const posOrder = Object.keys(byPos).sort((a, b) => byPos[b].length - byPos[a].length);
const posText = list(posOrder.map(k => `${byPos[k].length} ${POS_NAME[k]}${byPos[k].length === 1 ? '' : 's'}`));
const fmtIn = k => `${Math.floor(k / 12)}'${(k % 12).toFixed(1)}"`;
const leaguePos = {}; DATA.players.forEach(p => (leaguePos[p.pos] ||= []).push(p.inches));
const posAvg = ['PG', 'SG', 'SF', 'PF', 'C'].filter(k => leaguePos[k]).map(k => [k, leaguePos[k].reduce((a, b) => a + b, 0) / leaguePos[k].length, leaguePos[k].length]);
const PCT_BELOW = Math.round(BELOW / TOTAL * 100), PCT_ABOVE = Math.round(ABOVE / TOTAL * 100);
const MIN_G = 10, qualified = P.filter(p => st(p) && st(p).g >= MIN_G);
const topPts = [...qualified].sort((a, b) => st(b).pts - st(a).pts), topReb = [...qualified].sort((a, b) => st(b).trb - st(a).trb);
const sgSorted = [...sgs].sort((a, b) => (st(b) ? +st(b).pts : -1) - (st(a) ? +st(a).pts : -1));
const noGames = P.filter(p => !st(p));
if (!topPts.length || !sgSorted.length || !st(sgSorted[0])) throw new Error('stats missing: rerun scripts/six-seven/fetch-stats.js');
// "right now" ranking: Box Plus/Minus (Basketball-Reference), min. 15 games and 20 minutes a game, ties broken by Win Shares
const R_G = 15, R_MPG = 20;
const ranked = P.filter(p => st(p) && st(p).g >= R_G && +st(p).mpg >= R_MPG && st(p).bpm !== '').sort((a, b) => st(b).bpm - st(a).bpm || st(b).ws - st(a).ws);
const rank10 = ranked.slice(0, 10);
if (rank10.length < 10) throw new Error('fewer than 10 ranked 6-7 players');
console.log('BPM top 10:', rank10.map(p => `${p.name} ${st(p).bpm}`).join('; '), '| eligible', ranked.length);
console.log({ N, TW, maxTeam, topTeams, zero, oldest: oldest.name + ' ' + oldest.age, youngest: youngest.name + ' ' + youngest.age, pg: pgs.map(g => g.name), sg: sgs.map(g => g.name) });

// ---------- chart ----------
if (dist[79] !== N) throw new Error('distribution mismatch');
async function chart() {
  if (fs.existsSync(path.join(ROOT, IMG.slice(1)))) return;
  const sharp = require('sharp');
  const W = 1280, H = 720, L = 90, R = 40, T = 170, B = 110, cw = W - L - R, ch = H - T - B;
  const ks = Object.keys(dist).map(Number), bw = cw / ks.length, ymax = 70;
  const y = v => T + ch - (v / ymax) * ch;
  const ftq = k => `${Math.floor(k / 12)}'${k % 12}&quot;`;
  const F = 'font-family="Arial, Helvetica, sans-serif"';
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#1c1b1b"/>`;
  s += `<text x="${L}" y="78" ${F} font-size="46" font-weight="700" fill="#fcfcfb">6'7&quot; is the NBA's ${TOP ? 'most common height' : 'median and most common height'}</text>`;
  s += `<text x="${L}" y="122" ${F} font-size="24" fill="#c9c4bf">Players by listed height on 2026-27 rosters (${TOTAL} players) · NBA GRID</text>`;
  for (const g of [20, 40, 60]) s += `<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" stroke="#3a3836" stroke-width="1"/><text x="${L - 14}" y="${y(g) + 7}" text-anchor="end" ${F} font-size="20" fill="#8a847e">${g}</text>`;
  ks.forEach((k, i) => {
    const v = dist[k], x = L + i * bw + 2, w = bw - 4, top = y(v), hl = k === 79, r = Math.min(4, (T + ch - top) / 2);
    if (v > 0) s += `<path d="M${x},${T + ch} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${T + ch} Z" fill="${hl ? '#f28c28' : '#8a847e'}"/>`;
    if (hl) s += `<text x="${x + w / 2}" y="${top - 14}" text-anchor="middle" ${F} font-size="30" font-weight="700" fill="#fcfcfb">${N}</text>`;
    if (i % 2 === 0 || hl) s += `<text x="${x + w / 2}" y="${T + ch + 34}" text-anchor="middle" ${F} font-size="${hl ? 24 : 19}" font-weight="${hl ? 700 : 400}" fill="${hl ? '#fcfcfb' : '#8a847e'}">${ftq(k)}</text>`;
  });
  s += `<line x1="${L}" x2="${W - R}" y1="${T + ch}" y2="${T + ch}" stroke="#8a847e" stroke-width="1.5"/>`;
  s += `<text x="${L}" y="${H - 28}" ${F} font-size="18" fill="#8a847e">Source: team rosters via Basketball-Reference, ${UPD}. Includes two-way contracts.${TIED ? ` 6'7&quot; is tied for the most players.` : ''}</text></svg>`;
  await sharp(Buffer.from(s)).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(ROOT, IMG.slice(1)));
}

// ---------- content ----------
const title = "6'7 NBA Players: Full 2026-27 List by Team + Best 6-7s Ever";
const desc = `Every NBA player listed at 6'7" this season, team by team, plus the best 6'7" players right now and of all time, and where the "6-7" meme comes from.`;
const faqs = [
  [`How many NBA players are 6 ft 7?`, `${N} players on 2026-27 NBA rosters are listed at 6 ft 7 in (6'7") as of ${UPD}, out of ${TOTAL} rostered players, two-way contracts included (${TW} of the ${N} are on two-way deals). Heights are from the team rosters on Basketball-Reference.`],
  [`Which NBA players are 6'7"?`, `${N} players on 2026-27 NBA rosters are listed at 6'7" as of ${UPD}, including LaMelo Ball, OG Anunoby, Khris Middleton, Amen and Ausar Thompson, Dyson Daniels and Brandon Miller. ${TW} of the ${N} are on two-way contracts.`],
  [`Is 6'7" tall for an NBA player?`, `Not by NBA standards. 6'7" is right in the middle: it's the league's median height and ${TOP ? 'its most common one' : 'tied for its most common one'} this season. Of ${TOTAL} rostered players, ${BELOW} are shorter and ${ABOVE} are taller, and the average listing is about ${AVG_TXT}.`],
  [`Who is the best 6'7" NBA player of all time?`, `Julius Erving has the best case. Dr. J made 11 NBA All-Star teams, won the 1981 NBA MVP plus three ABA MVPs, and took home three titles (two ABA, one NBA). Rick Barry, Clyde Drexler and Paul Pierce are 6'7" Hall of Famers too.`],
  [`Are Kawhi Leonard and Jimmy Butler 6'7"?`, `Not on paper right now. Both get called 6'7" a lot, but their 2026-27 roster listings say 6'6" (Leonard with Toronto, Butler with Golden State). That's why you won't find them on our list.`],
  [`What does "6-7" mean, and what does LaMelo Ball have to do with it?`, `"6-7" comes from the song "Doot Doot (6 7)" by Philadelphia rapper Skrilla. TikTok edits paired the song with highlights of LaMelo Ball, who is listed at 6'7", and the phrase spread from there. Dictionary.com named "67" its 2025 Word of the Year.`],
  [`What position do 6'7" NBA players play?`, `Mostly forward. Of the ${N} players listed at 6'7" this season, there are ${posText}, according to their 2026-27 roster listings on Basketball-Reference.`],
  [`Who is the best 6'7" shooting guard in the NBA?`, `By this season's numbers, ${sgSorted[0].name} of the ${TEAMS[sgSorted[0].team]}. He leads the ${sgs.length} players listed as 6'7" shooting guards in scoring, at ${st(sgSorted[0]).pts} points per game as of ${STATS_DATE}, per Basketball-Reference.`],
  [`Who scores the most among 6'7" NBA players this season?`, `${topPts[0].name} of the ${TEAMS[topPts[0].team]}, at ${st(topPts[0]).pts} points per game as of ${STATS_DATE} (minimum ${MIN_G} games), per Basketball-Reference. ${topPts[1].name} is next at ${st(topPts[1]).pts}.`],
  [`Is LaMelo Ball 6'7"?`, `Yes. LaMelo Ball is listed at 6'7" on the ${TEAMS[nameOf('LaMelo Ball').team]}' 2026-27 roster, per Basketball-Reference. That height is the basketball link to the "6-7" meme.`],
  [`What NBA player is 7'6"?`, `Tacko Fall, who is on a two-way contract with the Philadelphia 76ers, is listed at 7'6" on 2026-27 rosters, the tallest listing of any player attached to an NBA team this season.`],
];
const lastName = n => n.split(' ').slice(-1)[0];
const sorted = [...P].sort((a, b) => TEAMS[a.team].localeCompare(TEAMS[b.team]) || lastName(a.name).localeCompare(lastName(b.name)));
const tr = (i, len) => i < len - 1 ? ' class="border-b border-on-surface-variant/20"' : '';
const rows = sorted.map((p, i) => `<tr${tr(i, sorted.length)}><td class="py-2 pr-4"><strong>${esc(p.name)}</strong>${p.tw ? ' <span class="text-xs">(two-way)</span>' : ''}</td><td class="py-2 pr-4">${TEAMS[p.team]}</td><td class="py-2 pr-4">${p.pos}</td><td class="py-2 pr-4">${p.age}</td><td class="py-2 pr-4">${p.exp === 'R' ? 'Rookie' : p.exp}</td><td class="py-2 pr-4">${st(p) ? st(p).pts : '—'}</td><td class="py-2 pr-4">${st(p) ? st(p).trb : '—'}</td><td class="py-2">${st(p) ? st(p).ast : '—'}</td></tr>`).join('\n');
const rankRows = rank10.map((p, i) => `<tr${tr(i, rank10.length)}><td class="py-2 pr-4">${i + 1}</td><td class="py-2 pr-4"><strong>${esc(p.name)}</strong></td><td class="py-2 pr-4">${TEAMS[p.team]}</td><td class="py-2 pr-4">${p.pos}</td><td class="py-2 pr-4"><strong>${st(p).bpm}</strong></td><td class="py-2 pr-4">${st(p).ws}</td><td class="py-2 pr-4">${st(p).pts}</td><td class="py-2 pr-4">${st(p).trb}</td><td class="py-2">${st(p).ast}</td></tr>`).join('\n');
const sgRows = sgSorted.map((p, i) => `<tr${tr(i, sgSorted.length)}><td class="py-2 pr-4"><strong>${esc(p.name)}</strong>${p.tw ? ' <span class="text-xs">(two-way)</span>' : ''}</td><td class="py-2 pr-4">${TEAMS[p.team]}</td><td class="py-2 pr-4">${st(p) ? st(p).g : 0}</td><td class="py-2 pr-4">${st(p) ? st(p).pts : '—'}</td><td class="py-2">${st(p) ? st(p).trb : '—'}</td></tr>`).join('\n');
const posRows = posOrder.map((k, i) => `<tr${tr(i, posOrder.length)}><td class="py-2 pr-4"><strong>${POS_NAME[k][0].toUpperCase() + POS_NAME[k].slice(1)}</strong> (${k})</td><td class="py-2 pr-4">${byPos[k].length}</td><td class="py-2">${Math.round(byPos[k].length / N * 100)}%</td></tr>`).join('\n');
const avgRows = posAvg.map(([k, a, n], i) => `<tr${tr(i, posAvg.length)}><td class="py-2 pr-4"><strong>${POS_NAME[k][0].toUpperCase() + POS_NAME[k].slice(1)}</strong></td><td class="py-2 pr-4">${fmtIn(a)}</td><td class="py-2">${n}</td></tr>`).join('\n');
const best = [
  ['Khris Middleton', '3× All-Star, 2021 NBA champion, 2020 Olympic gold'],
  ['LaMelo Ball', 'All-Star, 2020-21 Rookie of the Year'],
  ['OG Anunoby', '2× NBA champion, 2× All-Defensive, 2022-23 steals leader'],
  ['Dyson Daniels', '2024-25 Most Improved Player, 2× All-Defensive, 2024-25 steals leader'],
  ['Amen Thompson', '2024-25 All-Defensive, 2023-24 All-Rookie'],
  ['Ausar Thompson', '2025-26 All-Defensive, 2025-26 steals leader'],
  ['Harrison Barnes', '2015 NBA champion, 2016 Olympic gold'],
  ['Herbert Jones', '2023-24 All-Defensive, 2021-22 All-Rookie'],
  ['Jerami Grant', '2020 Olympic gold, 12 NBA seasons'],
  ['Dillon Brooks', '2022-23 All-Defensive'],
];
const bestRows = best.map(([n, h], i) => { const p = nameOf(n); return `<tr${tr(i, best.length)}><td class="py-2 pr-4">${i + 1}</td><td class="py-2 pr-4"><strong>${n}</strong></td><td class="py-2 pr-4">${TEAMS[p.team]}</td><td class="py-2">${h}</td></tr>`; }).join('\n');
const legends = [
  ['Julius Erving', '1971–1987', 'Hall of Fame (1993), 1981 NBA MVP, 3× ABA MVP, 11× NBA All-Star, 1983 NBA title'],
  ['Rick Barry', '1965–1980', 'Hall of Fame (1987), 1975 NBA champion and Finals MVP, 8× NBA All-Star, 1967 scoring title'],
  ['Clyde Drexler', '1983–1998', 'Hall of Fame (2004), 1995 NBA champion, 10× All-Star, 1992 Olympic gold'],
  ['Paul Pierce', '1998–2017', 'Hall of Fame (2021), 2008 NBA champion and Finals MVP, 10× All-Star'],
  ['Bernard King', '1977–1993', 'Hall of Fame (2013), 1985 scoring title, 4× All-Star, 2× All-NBA First Team'],
  ['Shawn Marion', '1999–2015', '2011 NBA champion, 4× All-Star, 2× All-NBA Third Team'],
];
const legRows = legends.map(([n, y, h], i) => `<tr${tr(i, legends.length)}><td class="py-2 pr-4"><strong>${n}</strong></td><td class="py-2 pr-4">${y}</td><td class="py-2">${h}</td></tr>`).join('\n');
const th = c => `<th class="py-2 pr-4 font-headline-md text-sm uppercase">${c}</th>`;
const table = (heads, body) => `<div class="overflow-x-auto mt-md">\n<table class="w-full text-left border-collapse">\n<thead><tr class="border-b-2 border-on-surface">${heads.map(th).join('')}</tr></thead>\n<tbody class="text-on-surface-variant">\n${body}\n</tbody>\n</table>\n</div>`;
const H2 = t => `<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">${t}</h2>`;
const who = arr => list(arr.map(g => `<strong>${g.name}</strong> (${TEAMS[g.team]})`));
const teamSentence = topTeams.length === 1 ? `The ${topTeams[0]} have the most 6'7" players, with ${maxTeam}.` : `${list(topTeams)} lead the league with ${maxTeam} each.`;
const zeroSentence = zero.length ? ` ${list(zero)} ${zero.length === 1 ? 'is the only team' : 'are the only teams'} without a player listed at 6'7".` : ` All 30 teams have at least one.`;

const body = `
<div class="article-callout">
<span class="callout-label">QUICK ANSWER</span>
<p><strong>${N} players</strong> on 2026-27 NBA rosters are listed at <strong>6'7"</strong> as of ${UPD}${TOP ? ', more than at any other height' : `, ${modeClaim}`}. The best known include <strong>LaMelo Ball</strong>, <strong>OG Anunoby</strong>, <strong>Khris Middleton</strong> and the <strong>Thompson twins</strong>. The greatest 6'7" player ever is <strong>Julius Erving</strong>.</p>
</div>
<img class="hero-image" src="${IMG}" width="1280" height="720" alt="Bar chart of NBA players by listed height in 2026-27, with 6 foot 7 at ${N} players${TIED ? ', tied for the tallest bar' : ', the tallest bar'}" loading="eager" fetchpriority="high"/>
<p class="article-caption">6'7" is ${TOP ? 'the peak of' : 'tied for the peak of'} the league's height curve: ${N} of ${TOTAL} rostered players. Chart by NBA GRID from team rosters on Basketball-Reference.</p>

${H2(TOP ? `6'7" Is the NBA's Most Common Height` : `6'7" Is the NBA's Median (and Most Common) Height`)}
<p>I counted every listed height on all 30 team rosters for 2026-27. That's ${TOTAL} players, two-way deals included. ${TOP ? `No number came up more than 6'7": ${N} players, or about ${Math.round(N / TOTAL * 100)}% of the league. ${ft(others[0])} was next with ${dist[others[0]]}, then ${ft(others[1])} with ${dist[others[1]]}.` : `6'7" and ${list(MODES.filter(k => k !== 79).map(ft))} came up the most, with ${N} players each, or about ${Math.round(N / TOTAL * 100)}% of the league apiece. When I first counted in early November, 6'7" led on its own; trades, waivers and signings since then have evened it out.`}</p>
<p>It's the median, too. Put every player in a line from shortest to tallest and the guy in the middle is ${ft(MEDIAN)}, with ${BELOW} players below 6'7" and ${ABOVE} above. The average lands around ${AVG_TXT}. So is 6'7" tall for the NBA? Not really. In this league it's about as normal as it gets. For the extremes, see our guides to the <a href="/blog/tallest-nba-player-right-now/" class="text-primary underline">tallest NBA player right now</a> and the <a href="/blog/shortest-nba-player/" class="text-primary underline">shortest NBA player</a>, or find out <a href="/blog/how-many-nba-players-are-there/" class="text-primary underline">how many NBA players there are</a> in total.</p>
<p>Two inches taller, the list looks very different: see <a href="/blog/6-9-nba-players/" class="text-primary underline">every 6'9" NBA player</a> this season, with their points and rebounds.</p>
<p>Three inches up, at 6'10", it's almost all centers and power forwards: here's <a href="/blog/6-10-nba-players/" class="text-primary underline">every 6'10" NBA player</a> this season.</p>
<p>And at 6'11", here's <a href="/blog/6-11-nba-players/" class="text-primary underline">every 6'11" NBA player</a>, from Nikola Jokić to Kevin Durant.</p>
<p>One inch taller, here's <a href="/blog/6-8-nba-players/" class="text-primary underline">every 6'8" NBA player</a> in 2026-27.</p>
<p>One inch shorter, here's <a href="/blog/6-6-nba-players/" class="text-primary underline">every 6'6" NBA player</a> in 2026-27, including Shai Gilgeous-Alexander, Kawhi Leonard and Jimmy Butler.</p>

${H2(`Every 6'7" NBA Player in 2026-27`)}
<p>Here's the full list, sorted by team. ${TW} of the ${N} are on two-way contracts, so they split time between the big club and its G League affiliate. ${teamSentence}${zeroSentence} The oldest is ${oldest.name} (${oldest.age}); the youngest is ${youngest.name} (${youngest.age}).</p>
<div class="mt-md"><label for="h-filter" class="font-label-caps text-xs text-on-surface-variant">Search the list</label>
<input id="h-filter" type="search" placeholder="Player or team" autocomplete="off" class="mt-1 w-full md:w-80 border border-on-surface-variant/40 rounded px-3 py-2 text-base bg-surface"/></div>
${table(['Player', 'Team', 'Pos.', 'Age', 'NBA Seasons', 'PPG', 'RPG', 'APG'], rows).replace('<table', '<table id="h-table"')}
<p id="h-none" class="text-on-surface-variant" hidden>No 6'7" player matches that search.</p>
<script>
(function () {
  var f = document.getElementById('h-filter'), rows = document.querySelectorAll('#h-table tbody tr'), none = document.getElementById('h-none');
  f.addEventListener('input', function () {
    var q = f.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), n = 0;
    rows.forEach(function (r) { var hit = !q || r.textContent.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').indexOf(q) > -1; r.hidden = !hit; if (hit) n++; });
    none.hidden = n > 0;
  });
})();
</script>
<p class="article-caption">Heights as listed on 2026-27 team rosters via Basketball-Reference, checked ${UPD}. Only players on a roster that day are included. Ages as of ${UPD}. "NBA Seasons" counts prior seasons of experience. Rosters move with every trade and signing, so I'll keep this list updated through the season. PPG and RPG are 2026-27 per-game averages via Basketball-Reference as of ${STATS_DATE}; a dash means no games played this season. For traded players, stats cover all teams.</p>
<p>On the court this season, <strong>${topPts[0].name}</strong> leads the 6'7" group in scoring at ${st(topPts[0]).pts} points per game, ahead of ${topPts[1].name} (${st(topPts[1]).pts}) and ${topPts[2].name} (${st(topPts[2]).pts}). ${topReb[0].name} is the top rebounder at ${st(topReb[0]).trb} a game (minimum ${MIN_G} games).</p>

${H2(`The Best 6'7" Players in the NBA Right Now`)}
<h3 class="font-headline-md text-[20px] mt-md mb-xs">Best 6'7" NBA Players Right Now (2026-27), by BPM</h3>
<p>This table ranks this season's play by Box Plus/Minus (BPM), Basketball-Reference's estimate of points per 100 possessions a player adds over a league-average player, among the ${ranked.length} players listed at 6'7" with at least ${R_G} games and ${R_MPG} minutes a game. Data as of ${STATS_DATE}.</p>
${table(['#', 'Player', 'Team', 'Pos.', 'BPM', 'WS', 'PPG', 'RPG', 'APG'], rankRows)}
<p class="article-caption">BPM and Win Shares (WS) from the Advanced table on Basketball-Reference team pages, ${STATS_DATE}; per-game stats from its season totals. For traded players, BPM is the minutes-weighted average of each team stint and WS is the sum.</p>
<h3 class="font-headline-md text-[20px] mt-md mb-xs">By career résumé</h3>
<p>Any ranking is partly a matter of taste, so I stuck to the record books for this one. Players are ordered by All-Star selections, then titles and major awards. Each honor comes from the player's career page on Basketball-Reference or Wikipedia.</p>
${table(['#', 'Player', 'Team', 'Career Highlights'], bestRows)}
<p><strong>LaMelo Ball</strong> is the biggest name here, meme or no meme. He won Rookie of the Year in 2020-21, has an All-Star nod and plays for Minnesota now. <strong>Khris Middleton</strong> has the better résumé, though. He's a three-time All-Star and was a key piece of Milwaukee's 2021 title team, and these days he's in Washington. What jumps out about this group is the defense. <strong>Dyson Daniels</strong>, <strong>OG Anunoby</strong> and <strong>Ausar Thompson</strong> have all led the NBA in steals, and Daniels picked up Most Improved Player in 2024-25. Want the full numbers? Basketball-Reference has them for ${bref('ballla01', 'LaMelo Ball')} and ${bref('daniedy01', 'Dyson Daniels')}.</p>

${H2(`6'7" NBA Players by Position`)}
<p>Most 6'7" players are forwards. Going by their 2026-27 roster listings, the ${N} include ${posText}. Small forward is the natural home for this height: long enough to defend bigger wings, quick enough to stay with guards.</p>
${table(['Position', '6\'7" Players', 'Share'], posRows)}
<p class="article-caption">Positions as listed on 2026-27 team rosters via Basketball-Reference, ${UPD}. Each player is listed at one position, so wings who split time at guard and forward appear under their listed spot.</p>

${H2(`6'7" Point Guards and Shooting Guards`)}
<p>Most guys at this height play on the wing or at forward. A handful handle the ball, though. The point guards are ${who(pgs)}. At shooting guard you've got ${who(sgs)}. When your point guard is 6'7", he sees right over the defense, and that's a big reason Ball and Josh Giddey can make the passes they do.</p>
<p>Looking for 6'7" shooting guards specifically? There are ${sgs.length} this season. <strong>${sgSorted[0].name}</strong> leads them in scoring at ${st(sgSorted[0]).pts} points per game.</p>
${table(['Shooting Guard', 'Team', 'Games', 'PPG', 'RPG'], sgRows)}
<p class="article-caption">2026-27 per-game averages via Basketball-Reference as of ${STATS_DATE}, sorted by points per game.</p>

${H2(`Is 6'7" Tall for the NBA?`)}
<p>Not by NBA standards. I counted every listed height on all 30 team rosters, ${TOTAL} players with two-way deals included. The average comes out to about <strong>${AVG_TXT}</strong> and the median is <strong>${ft(MEDIAN)}</strong>, so a 6'7" player sits right in the middle of the league. ${BELOW} players (${PCT_BELOW}%) are shorter than 6'7" and ${ABOVE} (${PCT_ABOVE}%) are taller.</p>
<p>Position changes the answer. Next to guards, 6'7" is big; next to power forwards and centers, it's small. For a small forward it's right on the average. Here's the average listed height at each position this season:</p>
${table(['Position', 'Average Height', 'Players'], avgRows)}
<p class="article-caption">Averages of listed heights on 2026-27 team rosters via Basketball-Reference, ${UPD}, by each player's listed position.</p>
<p>Two inches up, at ${int('/blog/6-9-nba-players/', '6\'9"')}, you're mostly looking at power forwards and centers. For the extremes, see the ${int('/blog/tallest-nba-player-right-now/', 'tallest NBA player right now')} and the ${int('/blog/shortest-nba-player/', 'shortest NBA player')}, and check ${int('/blog/how-many-nba-players-are-there/', 'how many NBA players there are')} in total.</p>

${H2(`The Best 6'7" NBA Players of All Time`)}
<p>I went by listed height here, and that knocks out a few names people usually throw into this debate. Scottie Pippen, Tracy McGrady, Paul George and Grant Hill? All listed at 6'8". And Kawhi Leonard and Jimmy Butler are down as 6'6" on their current rosters.</p>
${table(['Player', 'Career', 'Highlights'], legRows)}
<p class="article-caption">Listed heights and honors from each player's Wikipedia profile.</p>
<p>It's hard to argue against <strong>Julius Erving</strong> at No. 1. Dr. J won three ABA MVPs, then the 1981 NBA MVP, made 11 NBA All-Star teams and finally got his ring with Philadelphia in 1983. <strong>Rick Barry</strong> was Finals MVP in 1975. <strong>Paul Pierce</strong> won the same award with Boston in 2008. And <strong>Clyde Drexler</strong>? A title with Houston in 1995, plus gold with the 1992 Dream Team.</p>

${H2(`Why 6'7" Is a Meme Now: LaMelo Ball and "6-7"`)}
<p>Heard kids shouting "six-seven" and wondered what's going on? Blame a song. <strong>"Doot Doot (6 7)"</strong> is a track by Philly rapper <strong>Skrilla</strong> that first came out in December 2024 and got its official release on February 7, 2025. People on TikTok started cutting <strong>LaMelo Ball</strong> highlights to the beat drop (he's listed at 6'7"), and in 2025 those edits blew up.</p>
<p>After that it turned into a joke that could mean pretty much anything, all over TikTok and Instagram. Skrilla has said himself that there's no set meaning. Dictionary.com even made "67" its Word of the Year in October 2025. The basketball side of it is simple enough: 6'7" is LaMelo's height, and it's the most common height in the NBA.</p>

<div class="article-callout">
<span class="callout-label">PLAY TODAY'S NBA GAMES</span>
<p>Like NBA trivia? Take today's ${int('/nba-quiz/#play', 'NBA Quiz')}, 10 questions from easy to hard, or sort 16 names into four groups in ${int('/nba-connections/#play', 'NBA Connections')}.</p>
</div>

${H2('Frequently Asked Questions')}
<div class="space-y-md mt-sm">
${faqs.map(([q, a]) => `<div><h3 class="font-headline-md text-[18px] mb-1">${esc(q)}</h3><p class="text-on-surface-variant">${esc(a)}</p></div>`).join('\n')}
</div>

${H2('Sources')}
<ul class="list-disc pl-lg space-y-2">
<li><a href="https://www.basketball-reference.com/leagues/NBA_2027.html" class="text-primary underline" rel="noopener" target="_blank">Basketball-Reference — 2026-27 NBA season and team rosters</a></li>
<li><a href="https://www.basketball-reference.com/leagues/NBA_2027_per_game.html" class="text-primary underline" rel="noopener" target="_blank">Basketball-Reference — 2026-27 NBA player per-game stats</a> (PPG, RPG and APG, as of ${STATS_DATE})</li>
<li><a href="https://www.basketball-reference.com/leagues/NBA_2027.html" class="text-primary underline" rel="noopener" target="_blank">Basketball-Reference — 2026-27 team pages</a> (season totals and Advanced tables: BPM and Win Shares, as of ${STATS_DATE})</li>
<li><a href="https://en.wikipedia.org/wiki/Julius_Erving" class="text-primary underline" rel="noopener" target="_blank">Wikipedia — Julius Erving</a> (plus the profiles of Barry, Drexler, Pierce, King, Marion, Middleton, Barnes and Grant)</li>
<li><a href="https://en.wikipedia.org/wiki/6-7" class="text-primary underline" rel="noopener" target="_blank">Wikipedia — 6-7 (meme)</a></li>
<li><a href="https://whyy.org/articles/meaning-6-7-skrilla-philadelphia/" class="text-primary underline" rel="noopener" target="_blank">WHYY — What "6-7" means and its Philadelphia roots</a></li>
<li><a href="https://bleacherreport.com/articles/25240758-how-nba-star-lamelo-ball-accidentally-sparked-tiktok-6-7-meme" class="text-primary underline" rel="noopener" target="_blank">Bleacher Report — How LaMelo Ball sparked the 6-7 meme</a></li>
</ul>`;

// ---------- assemble from the shortest-player template ----------
const tpl = fs.readFileSync(path.join(ROOT, 'blog/shortest-nba-player/index.html'), 'utf8');
const q = s => s.replace(/"/g, '&quot;');
let head = tpl.slice(0, tpl.indexOf('<script type="application/ld+json">'))
  .replace(/blog\/shortest-nba-player\//g, `blog/${SLUG}/`)
  .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
  .replace(/(name="description" content=")[^"]*/, (m, a) => a + q(desc))
  .replace(/(property="og:title" content=")[^"]*/, (m, a) => a + title)
  .replace(/(property="og:description" content=")[^"]*/, (m, a) => a + q(desc))
  .replace(/<meta property="og:image" content="[^"]*"\/>/, `<meta property="og:image" content="https://nba-grid.com${IMG}"/>\n<meta property="og:image:width" content="1280"/>\n<meta property="og:image:height" content="720"/>`);
if (head.includes('shortest')) throw new Error('template leftovers in head');
const ld = [
  { '@context': 'https://schema.org', '@type': 'Article', inLanguage: 'en-US', headline: `Every 6'7" NBA Player in 2026-27`, description: desc, image: [`https://nba-grid.com${IMG}`], datePublished: PUB, dateModified: UPDATED, mainEntityOfPage: URL, author: { '@type': 'Person', name: 'Davis Vance', url: 'https://nba-grid.com/author/davis-vance/', jobTitle: 'Sports Journalist' }, publisher: { '@type': 'Organization', name: 'NBA GRID', url: 'https://nba-grid.com', logo: { '@type': 'ImageObject', url: 'https://nba-grid.com/assets/nba-grid-logo.png', width: 512, height: 512 }, sameAs: ['https://www.facebook.com/nbagrid/', 'https://www.youtube.com/@nbagrid'] } },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([qq, a]) => ({ '@type': 'Question', name: qq, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'NBA GRID', item: 'https://nba-grid.com' }, { '@type': 'ListItem', position: 2, name: 'Guides', item: 'https://nba-grid.com/nba-games/' }, { '@type': 'ListItem', position: 3, name: `6'7" NBA Players`, item: URL }] },
].map(o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`).join('\n');
const afterLd = tpl.slice(tpl.indexOf('</head>'), tpl.indexOf('<main'));
const authorBox = tpl.slice(tpl.indexOf('<div class="article-author-box">'), tpl.indexOf('<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-md">More From NBA GRID'));
const footer = tpl.slice(tpl.indexOf('</article>'));
const words = body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const main = `<main class="max-w-container-max mx-auto px-grid-margin py-md">
<div class="mb-md font-label-caps text-xs text-on-surface-variant">
<a href="/" class="hover:text-primary transition-colors">HOME</a><span class="mx-1">/</span><span class="text-primary">6'7" NBA PLAYERS</span>
</div>
<article class="editorial-article">
<header class="mb-lg">
<span class="article-tag">Explainer</span>
<h1>Every 6'7" NBA Player in 2026-27</h1>
<p class="article-dek">6'7" is ${TOP ? 'the most common height in the NBA' : 'the NBA\'s median height and tied for its most common'} this season. Here are all ${N} players listed at 6'7" on current rosters, the best of them now and ever, and how LaMelo Ball turned the number into a meme.</p>
<div class="article-meta">
<span>By <a href="/author/davis-vance/" rel="author" class="hover:text-primary underline">Davis Vance</a></span>
<span>•</span>
<span class="byline-published">Published <time datetime="${PUB}">${PUB_H}</time></span>
<span>•</span>
<span class="byline-updated">Updated <time datetime="${UPDATED}">${UPDATED_H}</time></span>
<span>•</span>
<span>${Math.max(1, Math.round(words / 230))} min read</span>
</div>
</header>
<div class="prose-article text-body-lg text-on-surface space-y-md">
${body}
</div>
${authorBox}<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-md">More From NBA GRID</h2>
<div class="related-articles-grid grid grid-cols-1 md:grid-cols-3 gap-grid-gutter mb-lg">
<a href="../tallest-nba-player-right-now/">
<img width="1280" height="2096" src="/assets/images/tallest-player-hoop-closeup.jpg" alt="Tallest NBA Player Right Now" loading="lazy"/>
<div class="related-title">Tallest NBA Player Right Now</div>
</a>
<a href="../shortest-nba-player/">
<img width="1280" height="1600" src="/assets/images/outdoor-basketball-game.jpg" alt="Shortest NBA Player Right Now" loading="lazy"/>
<div class="related-title">Shortest NBA Player Right Now</div>
</a>
<a href="../how-many-nba-players-are-there/">
<img width="1280" height="853" src="/assets/images/nba-players-count.jpg" alt="How Many NBA Players Are There" loading="lazy"/>
<div class="related-title">How Many NBA Players Are There?</div>
</a>
</div>
<div class="flex flex-wrap gap-sm mt-xl pt-lg border-t border-on-surface-variant/10">
<a href="/" class="border border-on-surface font-label-caps text-xs px-sm py-xs hover:bg-on-surface hover:text-surface transition-colors">BACK TO HOME</a>
</div>
`;
const html = head + ld + '\n' + afterLd + main + footer;
(async () => {
  await chart();
  fs.mkdirSync(path.join(ROOT, 'blog', SLUG), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'blog', SLUG, 'index.html'), html);
  console.log('words', words, '| title', title.length, '| desc', desc.length);
})();
