// Builds /blog/nba-cup-bracket-2026/: live knockout bracket (ESPN scoreboard), final group standings,
// schedule, prize money, format and past champions. Runs nightly in update-schedule-grid.yml so results
// land without a manual edit; assets/nba-cup.js also refreshes the bracket in the browser.
// Facts checked 2026-12-05:
//  - group standings + seeds: nba.com/nba-cup/2026/standings and /bracket
//  - dates, venues, TV, results: ESPN scoreboard (Group Play Oct 30 - Nov 27; QF Dec 4-5; SF Dec 8/9; final Dec 11, Hinkle Fieldhouse)
//  - format (semis at higher seed, final at neutral site, final not counted): Yahoo Sports explainer + Wikipedia + DAZN
//  - prize money: AP figures as reported by Yahoo Sports; same figures credited to NBC Sports by DAZN
// dateModified moves only when the bracket/results block changes.
const fs = require('fs'), path = require('path');
const G = require('../../assets/nba-games.js');
const C = require('../../assets/nba-cup.js');
const ROOT = path.resolve(__dirname, '../..');
const PUB = '2026-12-05', PUB_H = 'December 5, 2026';
const SLUG = 'nba-cup-bracket-2026', URL = `https://nba-grid.com/blog/${SLUG}/`;
const OUT = path.join(ROOT, 'blog', SLUG, 'index.html');
const IMG = '/assets/images/nba-cup-bracket-2026.jpg';

// final group tables from NBA.com: [team, W, L, DIFF, PTS, status]  x = won group, wc = wild card
const GROUPS = {
  'East Group A': [['Detroit Pistons', 3, 1, 46, 429, 'x'], ['Toronto Raptors', 3, 1, 34, 464], ['Orlando Magic', 3, 1, -1, 427], ['Brooklyn Nets', 1, 3, -35, 409], ['Milwaukee Bucks', 0, 4, -44, 401]],
  'East Group B': [['Philadelphia 76ers', 3, 1, 12, 415, 'x'], ['Miami Heat', 3, 1, 28, 490], ['Cleveland Cavaliers', 2, 2, 2, 470], ['Indiana Pacers', 1, 3, -51, 437], ['New York Knicks', 1, 3, 9, 423]],
  'East Group C': [['Atlanta Hawks', 3, 1, 22, 447, 'x'], ['Boston Celtics', 3, 1, 67, 461, 'wc'], ['Washington Wizards', 2, 2, -2, 441], ['Chicago Bulls', 2, 2, -16, 422], ['Charlotte Hornets', 0, 4, -71, 361]],
  'West Group A': [['Dallas Mavericks', 4, 0, 40, 461, 'x'], ['Denver Nuggets', 3, 1, 10, 481], ['Houston Rockets', 2, 2, 5, 476], ['Phoenix Suns', 1, 3, -13, 444], ['Utah Jazz', 0, 4, -42, 426]],
  'West Group B': [['Memphis Grizzlies', 3, 1, 23, 468, 'x'], ['Minnesota Timberwolves', 3, 1, 34, 464], ['Oklahoma City Thunder', 2, 2, 29, 472], ['New Orleans Pelicans', 1, 3, -42, 445], ['LA Clippers', 1, 3, -44, 415]],
  'West Group C': [['Portland Trail Blazers', 3, 1, 34, 470, 'x'], ['San Antonio Spurs', 3, 1, 51, 457, 'wc'], ['Golden State Warriors', 2, 2, -24, 420], ['Los Angeles Lakers', 2, 2, -12, 421], ['Sacramento Kings', 0, 4, -49, 430]],
};
const PRIZE = [['Champion', 604985], ['Runner-up', 241994], ['Lost in semifinals', 120997], ['Lost in quarterfinals', 60499]];
const PAST = [['2025', 'New York Knicks', 'San Antonio Spurs', 'Jalen Brunson', 'Las Vegas'], ['2024', 'Milwaukee Bucks', 'Oklahoma City Thunder', 'Giannis Antetokounmpo', 'Las Vegas'], ['2023', 'Los Angeles Lakers', 'Indiana Pacers', 'LeBron James', 'Las Vegas']];

const title = 'NBA Cup Bracket 2026: Standings, Schedule, Results & Prize Money';
const h1 = 'NBA Cup Bracket 2026: Standings, Schedule, Results & Prize Money';
const desc = 'The 2026 NBA Cup bracket with every knockout result, the semifinal and final schedule, final group standings, wild cards and prize money per player. Updated after every game.';
const faqs = [
  ['What is the NBA Cup?', 'The Emirates NBA Cup is the NBA\'s in-season tournament. It began in 2023 as the In-Season Tournament and was renamed the Emirates NBA Cup in 2024. Teams play four group games, and eight teams advance to a single-elimination knockout round that ends with the championship game in December.'],
  ['Who is in the 2026 NBA Cup bracket?', 'Eight teams made the knockout round. In the West: the Dallas Mavericks (1), Portland Trail Blazers (2), Memphis Grizzlies (3) and San Antonio Spurs (4, wild card). In the East: the Detroit Pistons (1), Atlanta Hawks (2), Philadelphia 76ers (3) and Boston Celtics (4, wild card). The Spurs, Grizzlies, Celtics and Hawks won their quarterfinals.'],
  ['When are the 2026 NBA Cup semifinals?', 'Both semifinals are on Tuesday, December 8, 2026, at the higher seed\'s arena: the Boston Celtics at the Atlanta Hawks at 7:00 PM ET in the East, and the San Antonio Spurs at the Memphis Grizzlies at 9:30 PM ET in the West. Both games are on Prime Video.'],
  ['When and where is the 2026 NBA Cup final?', 'The championship game is Friday, December 11, 2026, at 8:00 PM ET at Hinkle Fieldhouse in Indianapolis, on Prime Video. It is the first NBA Cup final away from Las Vegas.'],
  ['How much money do NBA Cup winners get?', 'According to the Associated Press, each player on a standard contract with the 2026 champion gets $604,985. Runners-up get $241,994, semifinal losers $120,997 and quarterfinal losers $60,499. Players on two-way contracts get half.'],
  ['Do NBA Cup games count in the standings?', 'Yes, except the final. Group games, quarterfinals and semifinals count as regular-season games. The championship game does not count in the standings or in player stats.'],
  ['What channel is the NBA Cup on?', 'Every 2026 knockout game, from the quarterfinals to the final, is on Amazon Prime Video. Group-stage games aired on Prime Video, NBC, ESPN and local channels.'],
  ['Who won the NBA Cup last year?', 'The New York Knicks won the 2025 NBA Cup, beating the San Antonio Spurs in the final, and Jalen Brunson was named tournament MVP. The Knicks did not get out of their group in 2026.'],
];

const H2 = (t, id) => `<h2${id ? ` id="${id}"` : ''} class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">${t}</h2>`;
const H3 = t => `<h3 class="font-headline-md text-[18px] mt-md mb-1">${t}</h3>`;
const ext = (href, txt) => `<a href="${href}" class="text-primary underline" rel="noopener" target="_blank">${txt}</a>`;
const int = (href, txt) => `<a href="${href}" class="text-primary underline">${txt}</a>`;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const q = s => s.replace(/"/g, '&quot;');
const th = c => `<th class="py-2 pr-4 font-label-caps text-xs">${c}</th>`;
const table = (heads, rows) => `<div class="overflow-x-auto mt-sm">\n<table class="w-full text-left border-collapse">\n<thead><tr class="border-b-2 border-on-surface">${heads.map(th).join('')}</tr></thead>\n<tbody class="text-on-surface-variant">\n${rows.map(r => `<tr class="border-b border-on-surface-variant/20">${r.map((c, j) => `<td class="py-2${j < r.length - 1 ? ' pr-4' : ''}">${c}</td>`).join('')}</tr>`).join('\n')}\n</tbody>\n</table>\n</div>`;
const money = n => '$' + n.toLocaleString('en-US');
const signed = n => (n > 0 ? '+' : '') + n;

function groupTable(name, rows) {
  return H3(name) + table(['Team', 'W-L', 'Point diff', 'Points', ''], rows.map(r => [
    r[5] ? `<strong>${esc(r[0])}</strong>` : esc(r[0]), `${r[1]}-${r[2]}`, signed(r[3]), String(r[4]),
    r[5] === 'x' ? 'Won group' : r[5] === 'wc' ? 'Wild card' : 'Out']));
}

function scheduleRows(games) {
  const m = C.model(games);
  const fmt = g => {
    if (!g) return ['', ''];
    if (g.completed) { const w = g.home.winner ? g.home : g.away, l = g.home.winner ? g.away : g.home; return [`<strong>${esc(w.name)}</strong> ${w.score}, ${esc(l.name)} ${l.score}`, esc(g.venue)]; }
    return [`${esc(g.away.name)} at ${esc(g.home.name)}`, esc(g.venue)];
  };
  const day = g => g ? new Date(g.start).toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric' }) : '';
  const time = g => g ? (g.completed ? 'Final' + (/OT/.test(g.detail) ? '/OT' : '') : g.state === 'in' ? 'Live' : (/TBD/i.test(g.detail) ? 'TBD' : G.tipTime(g.start))) : '';
  const rows = [], qf = [];
  for (const c of ['West', 'East']) for (const g of [m[c].q1, m[c].q2]) if (g) qf.push([c, g]);
  qf.sort((a, b) => new Date(a[1].start) - new Date(b[1].start));
  for (const [c, g] of qf) { const [mt, v] = fmt(g); rows.push([`${c} quarterfinal`, day(g), mt, time(g), v]); }
  for (const c of ['West', 'East']) {
    const x = m[c];
    if (x.semi) { const [mt, v] = fmt(x.semi); rows.push([`${c} semifinal`, day(x.semi), mt, time(x.semi), v]); }
    else rows.push([`${c} semifinal`, 'Dec. 8 or 9', `${x.w1 ? esc(x.w1) : 'TBD'} vs. ${x.w2 ? esc(x.w2) : 'TBD'}`, 'TBD', 'Higher seed\'s arena']);
  }
  if (m.final) { const [mt, v] = fmt(m.final); rows.push(['Championship', day(m.final), mt, time(m.final), v + ', Indianapolis']); }
  else rows.push(['Championship', 'Fri., Dec. 11', `${m.West.champ ? esc(m.West.champ) : 'West champion'} vs. ${m.East.champ ? esc(m.East.champ) : 'East champion'}`, '8:00 PM ET', 'Hinkle Fieldhouse, Indianapolis']);
  return rows;
}

async function image() {
  const file = path.join(ROOT, IMG.slice(1));
  if (fs.existsSync(file)) return;
  const sharp = require('sharp');
  const W = 1280, H = 720, F = 'font-family="Arial, Helvetica, sans-serif"', TX = '#fcfcfb', MU = '#c9c4bf', HI = '#f28c28', BG = '#1c1b1b', BX = '#2b2a29';
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="${BG}"/>`;
  s += `<text x="640" y="70" text-anchor="middle" ${F} font-size="40" font-weight="700" fill="${TX}">2026 NBA Cup knockout bracket</text>`;
  s += `<text x="640" y="108" text-anchor="middle" ${F} font-size="22" fill="${MU}">Quarterfinals Dec. 4-5 · Semifinals Dec. 8-9 · Final Dec. 11, Indianapolis</text>`;
  const team = (x, y, seed, name) => `<rect x="${x}" y="${y}" width="250" height="44" rx="4" fill="${BX}"/><text x="${x + 16}" y="${y + 29}" ${F} font-size="20" font-weight="700" fill="${HI}">${seed}</text><text x="${x + 44}" y="${y + 29}" ${F} font-size="21" fill="${TX}">${name}</text>`;
  const pair = (x, y, a, b) => team(x, y, a[1], short(a[0])) + team(x, y + 50, b[1], short(b[0]));
  const short = n => /Trail Blazers$/.test(n) ? 'Trail Blazers' : n.split(' ').slice(-1)[0];
  const side = (c, x, sx, lx) => {
    const S = C.SEEDS[c];
    let o = `<text x="${x + 125}" y="170" text-anchor="middle" ${F} font-size="24" font-weight="700" fill="${HI}">${c.toUpperCase()}</text>`;
    o += pair(x, 200, S[0], S[3]) + pair(x, 400, S[1], S[2]);
    o += `<rect x="${sx}" y="300" width="200" height="94" rx="4" fill="none" stroke="${MU}" stroke-width="2" stroke-dasharray="6 6"/><text x="${sx + 100}" y="353" text-anchor="middle" ${F} font-size="19" fill="${MU}">${c} semifinal</text>`;
    o += `<path d="M${lx[0]},247 H${lx[1]} V347 H${lx[2]} M${lx[0]},447 H${lx[1]} V347" fill="none" stroke="${MU}" stroke-width="2"/>`;
    return o;
  };
  s += side('West', 60, 360, [310, 335, 360]);
  s += side('East', 970, 720, [970, 945, 920]);
  s += `<rect x="565" y="300" width="150" height="94" rx="4" fill="${HI}"/><text x="640" y="342" text-anchor="middle" ${F} font-size="22" font-weight="700" fill="${BG}">FINAL</text><text x="640" y="372" text-anchor="middle" ${F} font-size="17" fill="${BG}">Dec. 11</text>`;
  s += `<path d="M560,347 H565 M715,347 H720" stroke="${MU}" stroke-width="2"/>`;
  s += `<text x="640" y="${H - 30}" text-anchor="middle" ${F} font-size="17" fill="${MU}">Seeds from NBA.com. No. 4 = wild card. Chart by NBA GRID.</text></svg>`;
  await sharp(Buffer.from(s)).jpeg({ quality: 84, mozjpeg: true }).toFile(file);
}

(async () => {
  let games = [];
  try {
    for (const d of C.DATES) {
      const r = await fetch(G.SB + d, { headers: { 'User-Agent': 'Mozilla/5.0 (nba-grid.com builder)' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      games = games.concat(((await r.json()).events || []).map(G.parse));
    }
  } catch (e) {
    if (fs.existsSync(OUT)) { console.warn('nba-cup: ESPN unavailable, page left as is: ' + e.message); return; }
    throw e;
  }
  const bracket = C.render(games), summary = C.summary(games), sched = scheduleRows(games);
  // text that follows the bracket, so the page never says "eight teams" once the field is smaller
  const m = C.model(games), W = m.West, E = m.East;
  const nm = t => 'the ' + esc(t);
  const listN = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const res = g => { const w = g.home.winner ? g.home : g.away, l = g.home.winner ? g.away : g.home; return `${nm(w.name)} beat ${nm(l.name)} ${w.score}-${l.score}`; };
  const alive = m.champion ? [m.champion] : [W, E].flatMap(x => x.champ ? [x.champ] : [x.w1, x.w2].filter(Boolean));
  const WORD = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight' };
  const stageLine = m.champion
    ? `The 2026 ${int('#bracket', 'NBA Cup')} is over: <strong>${nm(m.champion)}</strong> won it, beating ${nm(m.champion === W.champ ? E.champ : W.champ)} in the final.`
    : W.champ && E.champ
      ? `The 2026 ${int('#bracket', 'NBA Cup bracket')} is down to two teams: <strong>${nm(W.champ)}</strong> (West) and <strong>${nm(E.champ)}</strong> (East) meet in the final.`
      : `The 2026 ${int('#bracket', 'NBA Cup bracket')} is down to ${WORD[alive.length] || alive.length} teams: ${listN(alive.map(nm))}.`;
  const semisDone = [E, W].filter(x => x.semi && x.semi.completed);
  if (semisDone.length) {
    const parts = [E, W].map(x => x.semi && x.semi.completed ? res(x.semi) + ' in the ' + (x === E ? 'East' : 'West') : null).filter(Boolean);
    faqs[1][1] = faqs[1][1].replace(/ The Spurs, Grizzlies, Celtics and Hawks won their quarterfinals\.[\s\S]*$/, ' The Spurs, Grizzlies, Celtics and Hawks won their quarterfinals.') +
      (W.champ && E.champ ? ` The ${esc(W.champ)} and ${esc(E.champ)} won the semifinals and ${m.champion ? 'met' : 'meet'} in the final.` : ` The ${esc((W.champ || E.champ))} won ${W.champ ? 'the West' : 'the East'} semifinal.`);
    faqs[2][1] = `Both semifinals were played on Tuesday, December 8, 2026, at the higher seed's arena${semisDone.length === 2 ? '' : ' (one result is in)'}: ${parts.join(', and ').replace(/<[^>]+>/g, '')}.`;
  }
  if (W.champ && E.champ) faqs[3][1] = m.champion
    ? `The championship game was played on Friday, December 11, 2026, at Hinkle Fieldhouse in Indianapolis. The ${esc(m.champion)} beat the ${esc(m.champion === W.champ ? E.champ : W.champ)} ${(m.final.home.winner ? m.final.home : m.final.away).score}-${(m.final.home.winner ? m.final.away : m.final.home).score}. It was the first NBA Cup final away from Las Vegas.`
    : `The ${esc(W.champ)} and the ${esc(E.champ)} play for the title on Friday, December 11, 2026, at 8:00 PM ET at Hinkle Fieldhouse in Indianapolis, on Prime Video. It is the first NBA Cup final away from Las Vegas.`;
  const live = `<!-- CUP_LIVE_START -->\n<div class="article-callout">\n<span class="callout-label">WHERE THE BRACKET STANDS</span>\n<p id="cup-summary">${summary}</p>\n</div>\n${H2('2026 NBA Cup Bracket', 'bracket')}\n<div id="cup-bracket">${bracket}</div>\n<p class="article-caption">Seeds from NBA.com; No. 4 in each conference is the wild card. Results and times from ESPN's scoreboard. The bracket refreshes while this page is open.</p>\n${H2('NBA Cup Knockout Schedule & Results', 'schedule')}\n${table(['Round', 'Date', 'Matchup / result', 'Time (ET)', 'Arena'], sched)}\n<p class="article-caption">All knockout games are on Prime Video.</p>\n<!-- CUP_LIVE_END -->`;

  // keep the publish date; move dateModified only when the live block changes
  // dateModified is a full Eastern-time timestamp, shown in the byline as "Updated Dec. 5, 2026, 11:30 AM ET"
  const nowET = () => {
    const d = new Date();
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'shortOffset' }).formatToParts(d).map(x => [x.type, x.value]));
    const off = (p.timeZoneName.match(/GMT([+-]\d+)/) || [, '-5'])[1];
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00${off[0]}${off.slice(1).padStart(2, '0')}:00`;
  };
  let UPDATED = nowET();
  if (fs.existsSync(OUT)) {
    const old = fs.readFileSync(OUT, 'utf8');
    const oldLive = (old.match(/<!-- CUP_LIVE_START -->[\s\S]*?<!-- CUP_LIVE_END -->/) || [''])[0];
    const oldMod = (old.match(/"dateModified": "([^"]+)"/) || [])[1];
    if (oldLive === live && oldMod && oldMod.includes('T')) UPDATED = oldMod;
  }
  const upD = new Date(UPDATED);
  const UPDATED_H = upD.toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' }) + ', ' +
    upD.toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }) + ' ET';

  const body = `
${live}
${H2('What Is the NBA Cup?', 'what-is-the-nba-cup')}
<p>The <strong>Emirates NBA Cup</strong> is the NBA's in-season tournament. It started in 2023 as the In-Season Tournament and took its current name, with Emirates as title sponsor, in 2024. All 30 teams play four group games between late October and the end of November, and the best eight move on to a single-elimination knockout round in December. Every game except the final also counts in the regular-season standings, and the players on the eight knockout teams compete for prize money.</p>
<p>${stageLine} The group stage ended on November 27, and the six group winners plus one wild card from each conference moved into a single-elimination knockout round: quarterfinals on December 4 and 5, both semifinals on December 8, and the championship game on <strong>December 11 at Hinkle Fieldhouse in Indianapolis</strong>. Below are the full bracket, the knockout schedule, the final group standings, how the seeds were set and how much money the players are playing for.</p>

${H2('NBA Cup Standings 2026: Final Group Tables', 'standings')}
<p>Thirty teams played four group games each between October 30 and November 27, in three groups of five per conference. The winner of each group advanced, along with the second-place team with the best record in each conference. Both wild cards went 3-1: the <strong>Boston Celtics</strong> (+67 point differential) in the East and the <strong>San Antonio Spurs</strong> (+51) in the West.</p>
${Object.entries(GROUPS).map(([n, r]) => groupTable(n, r)).join('\n')}
<p class="article-caption">Final group standings from NBA.com. Point differential and points are group-stage totals.</p>
<p>Several groups came down to tiebreakers. Three teams finished 3-1 in East Group A and split their head-to-head games, so the Pistons won the group on point differential. The Raptors (3-1, +34) and Heat (3-1, +28) missed the wild card because the Celtics' +67 was the best mark among the East's second-place teams. In the West, the Timberwolves (+34) and Nuggets (+10) lost the wild-card race to the Spurs (+51).</p>

${H2('How the 2026 NBA Cup Bracket Works', 'format')}
<ul class="list-disc pl-lg space-y-2">
<li><strong>Seeding:</strong> the three group winners in each conference are seeded 1 to 3 by group record and tiebreakers. The wild card is always the No. 4 seed, even with a better record than a group winner.</li>
<li><strong>Quarterfinals:</strong> No. 1 hosts No. 4, and No. 2 hosts No. 3.</li>
<li><strong>Semifinals:</strong> new this season, they are played at the higher seed's home arena instead of a neutral site, on December 8 and/or 9.</li>
<li><strong>Final:</strong> a neutral-site game on December 11 at Hinkle Fieldhouse, the historic Butler University arena in Indianapolis. The first three NBA Cup finals were played in Las Vegas.</li>
<li><strong>Group tiebreakers:</strong> head-to-head result, then group point differential, then total group points, then the previous season's record. Wild-card ties skip head-to-head, so point differential decides them.</li>
</ul>

${H2('NBA Cup Prize Money 2026', 'prize-money')}
<p>The NBA Cup pays bonuses to the players on the eight knockout teams. The amount depends on how far the team goes; it is a single award for the finishing position, not bonuses added round by round.</p>
${table(['Finish', 'Per player (standard contract)'], PRIZE.map(([a, b]) => [a, `<strong>${money(b)}</strong>`]))}
<p class="article-caption">2026 figures reported by the Associated Press. Players on two-way contracts receive 50%.</p>

${H2('Do NBA Cup Games Count in the Standings?', 'standings-count')}
<p>Yes, all but one. Every group game, quarterfinal and semifinal counts as a regular-season game, so the Cup has been shaping the ${int('/nba-standings/', 'NBA standings')} since late October. The championship game is the only exception: it doesn't count in the standings or in player stats, so the two finalists play 83 games this season instead of 82.</p>

${H2('Past NBA Cup Champions', 'champions')}
${table(['Year', 'Champion', 'Runner-up', 'Tournament MVP', 'Final played in'], PAST.map(r => [r[0], `<strong>${r[1]}</strong>`, r[2], r[3], r[4]]))}
<p>The Knicks, last year's champions, finished 1-3 in East Group B and did not reach the knockout round. The Spurs, who lost the 2025 final, are back in the bracket as the West wild card.</p>

<div class="article-callout">
<span class="callout-label">TONIGHT'S GAMES & SCORES</span>
<p>Cup games are marked in our ${int('/nba-games/', 'NBA games today')} tables, with tip-off times, TV and live scores for every game. Want a break between games? Try today's ${int('/nba-puzzles/', 'NBA puzzles')}.</p>
</div>

${H2('Frequently Asked Questions')}
<div class="space-y-md mt-sm">
${faqs.map(([qq, a]) => `<div><h3 class="font-headline-md text-[18px] mb-1">${esc(qq)}</h3><p class="text-on-surface-variant">${esc(a)}</p></div>`).join('\n')}
</div>

${H2('Sources')}
<ul class="list-disc pl-lg space-y-2">
<li>${ext('https://www.nba.com/nba-cup/2026/standings', 'NBA.com — Emirates NBA Cup 2026 standings and tiebreaker rules')}</li>
<li>${ext('https://www.nba.com/nba-cup/2026/bracket', 'NBA.com — Emirates NBA Cup 2026 bracket')}</li>
<li>${ext('https://www.nba.com/news/nba-cup-semifinals-home-arenas-2026-27', 'NBA.com — NBA Cup semifinals move to the higher seeds\' home arenas')}</li>
<li>${ext('https://pr.nba.com/hinkle-fieldhouse-emirates-nba-cup-2026-championship/', 'NBA Communications — Hinkle Fieldhouse to host the Emirates NBA Cup 2026 Championship')}</li>
<li>${ext('https://www.espn.com/nba/schedule', 'ESPN — NBA schedule and scoreboard (dates, arenas, TV, results)')}</li>
<li>${ext('https://sports.yahoo.com/articles/nba-cup-explained-format-rules-000933916.html', 'Yahoo Sports — NBA Cup explained: format, tiebreakers and prize money (AP figures)')}</li>
<li>${ext('https://www.dazn.com/en-US/news/basketball/nba-cup-format-prize-money-schedule-how-to-watch/wvedlgc55xil1rxnvfuvucr6h', 'DAZN — NBA Cup format, prize money and how to watch')}</li>
</ul>`;

  const tpl = fs.readFileSync(path.join(ROOT, 'blog/luka-doncic-weight/index.html'), 'utf8');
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
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Article', inLanguage: 'en-US', headline: h1, description: desc, image: [`https://nba-grid.com${IMG}`], datePublished: PUB, dateModified: UPDATED, mainEntityOfPage: URL, author: { '@type': 'Person', name: 'Davis Vance', url: 'https://nba-grid.com/author/davis-vance/', jobTitle: 'Sports Journalist' }, publisher: org },
    { '@context': 'https://schema.org', '@type': 'SportsEvent', name: '2026 NBA Cup Championship', sport: 'Basketball', startDate: '2026-12-11T20:00:00-05:00', eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: { '@type': 'Place', name: 'Hinkle Fieldhouse', address: { '@type': 'PostalAddress', addressLocality: 'Indianapolis', addressRegion: 'IN', addressCountry: 'US' } }, organizer: { '@type': 'Organization', name: 'NBA', url: 'https://www.nba.com' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([qq, a]) => ({ '@type': 'Question', name: qq, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'NBA GRID', item: 'https://nba-grid.com' }, { '@type': 'ListItem', position: 2, name: 'NBA Games', item: 'https://nba-grid.com/nba-games/' }, { '@type': 'ListItem', position: 3, name: 'NBA Cup Bracket 2026', item: URL }] },
  ].map(o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`).join('\n');
  const afterLd = tpl.slice(tpl.indexOf('</head>'), tpl.indexOf('<main'));
  const authorBox = tpl.slice(tpl.indexOf('<div class="article-author-box">'), tpl.indexOf('<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-md">More From NBA GRID'));
  const footer = tpl.slice(tpl.indexOf('</article>')).replace('</body>', '<script src="/assets/nba-games.js" defer></script>\n<script src="/assets/nba-cup.js" defer></script>\n</body>');
  const words = body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  const updatedSpan = `\n<span>•</span>\n<span class="byline-updated">Updated <time datetime="${UPDATED}">${UPDATED_H}</time></span>`;
  const related = [['/nba-games/', 'NBA Games Today: Schedule, Scores & TV', '/assets/images/nba-games-arena-crowd.jpg', 1024, 678], ['/nba-standings/', 'NBA Standings 2026-27', '/assets/images/nba-standings-2026-27.jpg', 1280, 720], ['/blog/how-to-watch-nba-games-live/', 'How to Watch NBA Games Live', '/assets/images/how-to-watch-nba-games-live.jpg', 640, 427]];
  const main = `<main class="max-w-container-max mx-auto px-grid-margin py-md">
<div class="mb-md font-label-caps text-xs text-on-surface-variant">
<a href="/" class="hover:text-primary transition-colors">HOME</a><span class="mx-1">/</span><a href="/nba-games/" class="hover:text-primary transition-colors">NBA GAMES</a><span class="mx-1">/</span><span class="text-primary">NBA CUP BRACKET 2026</span>
</div>
<article class="editorial-article">
<header class="mb-lg">
<span class="article-tag">NBA Cup</span>
<h1>${h1}</h1>
<p class="article-dek">Eight teams, three rounds, one trophy in Indianapolis. The full 2026 Emirates NBA Cup bracket with every result, the semifinal and final schedule, the final group standings and the prize money.</p>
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
<img class="hero-image" src="${IMG}" width="1280" height="720" alt="2026 NBA Cup knockout bracket: West seeds Mavericks, Trail Blazers, Grizzlies, Spurs; East seeds Pistons, Hawks, 76ers, Celtics; final December 11 in Indianapolis" loading="lazy" decoding="async"/>
<p class="article-caption">The 2026 NBA Cup knockout bracket as seeded after the group stage.</p>
</div>
${authorBox}<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-md">More From NBA GRID</h2>
<div class="related-articles-grid grid grid-cols-1 md:grid-cols-3 gap-grid-gutter mb-lg">
${related.map(([h, t, img, w, hh]) => `<a href="${h}">\n<img width="${w}" height="${hh}" src="${img}" alt="${q(t)}" loading="lazy"/>\n<div class="related-title">${esc(t)}</div>\n</a>`).join('\n')}
</div>
<div class="flex flex-wrap gap-sm mt-xl pt-lg border-t border-on-surface-variant/10">
<a href="/nba-games/" class="border border-on-surface font-label-caps text-xs px-sm py-xs hover:bg-on-surface hover:text-surface transition-colors">NBA GAMES TODAY</a>
<a href="/" class="border border-on-surface font-label-caps text-xs px-sm py-xs hover:bg-on-surface hover:text-surface transition-colors">BACK TO HOME</a>
</div>
`;
  for (const r of related) if (!fs.existsSync(path.join(ROOT, r[2].slice(1)))) throw new Error('missing related image ' + r[2]);
  const html = head + ld + '\n' + afterLd + main + footer;
  await image();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, html);
  console.log('nba-cup: words', words, '| title', title.length, '| desc', desc.length, '| updated', UPDATED);
})();
