// Builds /blog/who-are-nba-centers/ and its chart (same template and method as the height pages).
// Positions (C, C-F, F-C): official NBA.com team rosters. Heights and 2026-27 stats: Basketball-Reference team pages.
// All-time list: Basketball-Reference player pages (legends.json). Nothing on the page is typed in by hand except
// the prose that frames the numbers.
// Refresh: node scripts/nba-centers/fetch.js && node scripts/nba-centers/fetch-legends.js, delete the chart image,
// then node scripts/nba-centers/build.js <publish ISO> [<updated ISO>]
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const PUB = process.argv[2] || '2026-12-31', UPDATED = process.argv[3] || PUB;
const fmtDate = iso => new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const PUB_H = fmtDate(PUB), UPDATED_H = fmtDate(UPDATED);
const D = JSON.parse(fs.readFileSync(path.join(__dirname, 'data.json'), 'utf8'));
const LG = JSON.parse(fs.readFileSync(path.join(__dirname, 'legends.json'), 'utf8'));
const SLUG = 'who-are-nba-centers', URL = `https://nba-grid.com/blog/${SLUG}/`;
const IMG = '/assets/images/nba-centers-2026-27-scoring-chart.jpg';
const TEAMS = {ATL:'Atlanta Hawks',BOS:'Boston Celtics',BRK:'Brooklyn Nets',CHO:'Charlotte Hornets',CHI:'Chicago Bulls',CLE:'Cleveland Cavaliers',DAL:'Dallas Mavericks',DEN:'Denver Nuggets',DET:'Detroit Pistons',GSW:'Golden State Warriors',HOU:'Houston Rockets',IND:'Indiana Pacers',LAC:'LA Clippers',LAL:'Los Angeles Lakers',MEM:'Memphis Grizzlies',MIA:'Miami Heat',MIL:'Milwaukee Bucks',MIN:'Minnesota Timberwolves',NOP:'New Orleans Pelicans',NYK:'New York Knicks',OKC:'Oklahoma City Thunder',ORL:'Orlando Magic',PHI:'Philadelphia 76ers',PHO:'Phoenix Suns',POR:'Portland Trail Blazers',SAC:'Sacramento Kings',SAS:'San Antonio Spurs',TOR:'Toronto Raptors',UTA:'Utah Jazz',WAS:'Washington Wizards'};
const list = arr => arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const inch = h => { const [f, i] = h.split('-').map(Number); return f * 12 + i; };
const ftx = h => `${h.split('-')[0]}'${h.split('-')[1]}"`;
const DATA_DATE = fmtDate(D.asOf), LEG_DATE = fmtDate(LG.asOf);

// ---------- current centers ----------
const P = D.players.map(p => ({ ...p, inches: inch(p.htB || p.ht), htShow: ftx(p.htB || p.ht) }));
const N = P.length, TOTAL = D.nbaRosterSize;
const GROUPS = [['C', 'Centers (C)', 'listed only at center'], ['C-F', 'Center-Forwards (C-F)', 'center first, forward second'], ['F-C', 'Forward-Centers (F-C)', 'forward first, center second']];
const by = {}; GROUPS.forEach(([k]) => by[k] = P.filter(p => p.pos === k));
const played = P.filter(p => p.g >= 10);
const top = (k, n = 5) => [...played].sort((a, b) => b[k] - a[k]).slice(0, n);
const topPts = top('pts'), topReb = top('trb'), topBlk = top('blk');
const tallest = [...P].sort((a, b) => b.inches - a.inches)[0];
const tallestAll = P.filter(p => p.inches === tallest.inches);
const shortest = [...P].sort((a, b) => a.inches - b.inches)[0];
const avgH = P.reduce((a, p) => a + p.inches, 0) / N, AVG_TXT = `${Math.floor(avgH / 12)}'${(avgH % 12).toFixed(1)}"`;
const TW = P.filter(p => p.tw).length;
const famous = topPts.slice(0, 4);
// ranking: Box Plus/Minus (Basketball-Reference), min. 15 games and 20 minutes a game; ties broken by Win Shares
const MIN_G = 15, MIN_MPG = 20;
const ranked = P.filter(p => p.g >= MIN_G && +p.mpg >= MIN_MPG && p.bpm !== '').sort((a, b) => b.bpm - a.bpm || b.ws - a.ws);
const top10 = ranked.slice(0, 10), next20 = ranked.slice(10, 30);
if (top10.length < 10) throw new Error('fewer than 10 ranked centers');
const topAst = top('ast');
console.log('top 10 by BPM:', top10.map(p => `${p.name} ${p.bpm}`).join('; '), '| eligible', ranked.length);
// starting center per team: the listed center with the most starts for that team this season
const teamRows = Object.keys(TEAMS).map(t => {
  const c = P.filter(p => p.team === t), s = [...c].sort((a, b) => b.gsTeam - a.gsTeam || b.g - a.g)[0];
  return { t, n: c.length, s: s && s.gsTeam > 0 ? s : null };
});
const noStarter = teamRows.filter(r => !r.s).map(r => TEAMS[r.t]);
const zeroTeams = teamRows.filter(r => !r.n).map(r => TEAMS[r.t]);
console.log({ N, TOTAL, groups: GROUPS.map(([k]) => k + ' ' + by[k].length), TW, AVG_TXT, tallest: tallestAll.map(p => p.name + ' ' + p.htShow), shortest: shortest.name + ' ' + shortest.htShow, topPts: topPts.map(p => p.name + ' ' + p.pts), noStarter, zeroTeams, brefCenters: D.brefCenters, unmatched: D.unmatched });

// ---------- all-time: only players whose B-Ref position starts with "Center", ranked by MVPs, then titles, then All-Star picks ----------
const count = (b, re) => { const x = b.find(s => re.test(s)); if (!x) return 0; const m = x.match(/^(\d+)x/); return m ? +m[1] : 1; };
const L = LG.legends.filter(l => /^Center/.test(l.pos)).map(l => ({ ...l, mvp: count(l.bling, /^(\d+x |\d{4}-\d{2} )?MVP$/), champ: count(l.bling, /NBA Champ$/), allstar: count(l.bling, /All Star$/) }))
  .sort((a, b) => b.mvp - a.mvp || b.champ - a.champ || b.allstar - a.allstar).slice(0, 10);
const notC = LG.legends.filter(l => !/^Center/.test(l.pos));
console.log('all-time:', L.map(l => `${l.name} ${l.mvp}/${l.champ}/${l.allstar}`).join('; '), '| not listed as Center first:', notC.map(l => `${l.name} (${l.pos})`).join(', '));
if (L.length < 10) throw new Error('fewer than 10 verified centers');
const PRI = [/^(\d+x |\d{4}-\d{2} )?MVP$/, /NBA Champ$/, /Finals MVP$/, /Def\. POY$/, /Scoring Champ$/, /TRB Champ$/, /BLK Champ$/, /All Star$/, /^Hall of Fame$/];
const pick = b => PRI.map(re => b.find(s => re.test(s))).filter(Boolean).slice(0, 4).join(', ');
const lname = l => l.name.replace(/\s+/g, ' ');
const jokic = LG.legends.find(l => l.id === 'jokicni01'), jokicMvp = jokic ? count(jokic.bling, /^(\d+x |\d{4}-\d{2} )?MVP$/) : 0;
const jokicNow = P.find(p => p.id === 'jokicni01');

// ---------- chart: top 10 scorers among centers ----------
async function chart() {
  if (fs.existsSync(path.join(ROOT, IMG.slice(1)))) return;
  const sharp = require('sharp');
  const t10 = top('pts', 10), W = 1280, H = 720, Lm = 330, Rm = 90, T = 160, B = 70, rowH = (H - T - B) / 10, max = Math.ceil(+t10[0].pts / 5) * 5;
  const F = 'font-family="Arial, Helvetica, sans-serif"';
  const x = v => Lm + (v / max) * (W - Lm - Rm);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#1c1b1b"/>`;
  s += `<text x="60" y="74" ${F} font-size="44" font-weight="700" fill="#fcfcfb">Top-scoring NBA centers, 2026-27</text>`;
  s += `<text x="60" y="116" ${F} font-size="23" fill="#c9c4bf">Points per game · players listed C, C-F or F-C on NBA.com · min. 10 games · NBA GRID</text>`;
  t10.forEach((p, i) => {
    const y = T + i * rowH, h = rowH - 12, w = x(+p.pts) - Lm, first = i === 0;
    s += `<text x="${Lm - 16}" y="${y + h / 2 + 8}" text-anchor="end" ${F} font-size="23" font-weight="${first ? 700 : 400}" fill="#fcfcfb">${esc(p.name)}</text>`;
    s += `<rect x="${Lm}" y="${y}" width="${w}" height="${h}" rx="4" fill="${first ? '#f28c28' : '#8a847e'}"/>`;
    s += `<text x="${Lm + w + 10}" y="${y + h / 2 + 8}" ${F} font-size="23" font-weight="700" fill="#fcfcfb">${p.pts}</text>`;
  });
  s += `<text x="60" y="${H - 26}" ${F} font-size="18" fill="#8a847e">Positions: NBA.com team rosters. Stats: Basketball-Reference season totals, ${DATA_DATE}.</text></svg>`;
  await sharp(Buffer.from(s)).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(ROOT, IMG.slice(1)));
}

// ---------- content ----------
const title = 'NBA Centers 2026-27: Who Are the Centers on Every Team?';
const h1 = 'Who Are the NBA Centers? Every Center in 2026-27';
const plv = (p, v) => `<strong>${esc(p.name)}</strong> (${TEAMS[p.team]}, ${v})`;
const desc = `Who are the NBA centers? All ${N} players listed at C, C-F or F-C on 2026-27 rosters, each team's starting center, real stats and the best centers ever.`;
const tr = (i, len) => i < len - 1 ? ' class="border-b border-on-surface-variant/20"' : '';
const th = c => `<th class="py-2 pr-4 font-headline-md text-sm uppercase">${c}</th>`;
const table = (heads, body, id) => `<div class="overflow-x-auto mt-md">\n<table${id ? ` id="${id}"` : ''} class="w-full text-left border-collapse">\n<thead><tr class="border-b-2 border-on-surface">${heads.map(th).join('')}</tr></thead>\n<tbody class="text-on-surface-variant">\n${body}\n</tbody>\n</table>\n</div>`;
const H2 = (t, id) => `<h2${id ? ` id="${id}"` : ''} class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">${t}</h2>`;
const H3 = (t, id) => `<h3${id ? ` id="${id}"` : ''} class="font-headline-md text-[20px] mt-md mb-xs">${t}</h3>`;
const int = (href, txt) => `<a href="${href}" class="text-primary underline">${txt}</a>`;
const ext = (href, txt) => `<a href="${href}" class="text-primary underline" rel="noopener" target="_blank">${txt}</a>`;
const bref = (id, txt) => ext(`https://www.basketball-reference.com/players/${id[0]}/${id}.html`, txt);
const dash = v => v === '' || v == null ? '—' : v;
const lastName = n => n.split(' ').slice(-1)[0];
const rowsOf = arr => [...arr].sort((a, b) => (b.g ? +b.pts : -1) - (a.g ? +a.pts : -1) || lastName(a.name).localeCompare(lastName(b.name)))
  .map((p, i, a) => `<tr${tr(i, a.length)}><td class="py-2 pr-4"><strong>${esc(p.name)}</strong>${p.tw ? ' <span class="text-xs">(two-way)</span>' : ''}</td><td class="py-2 pr-4">${TEAMS[p.team]}</td><td class="py-2 pr-4">${p.htShow}</td><td class="py-2 pr-4">${p.g}</td><td class="py-2 pr-4">${p.g ? p.pts : '—'}</td><td class="py-2 pr-4">${p.g ? p.trb : '—'}</td><td class="py-2 pr-4">${p.g ? p.ast : '—'}</td><td class="py-2">${p.g ? p.blk : '—'}</td></tr>`).join('\n');
const teamTable = teamRows.map((r, i) => `<tr${tr(i, teamRows.length)}><td class="py-2 pr-4">${TEAMS[r.t]}</td><td class="py-2 pr-4">${r.s ? `<strong>${esc(r.s.name)}</strong> (${r.s.pos})` : '—'}</td><td class="py-2 pr-4">${r.s ? r.s.gsTeam : '—'}</td><td class="py-2 pr-4">${r.s ? dash(r.s.pts) : '—'}</td><td class="py-2 pr-4">${r.s ? dash(r.s.trb) : '—'}</td><td class="py-2 pr-4">${r.s ? dash(r.s.ast) : '—'}</td><td class="py-2">${r.n}</td></tr>`).join('\n');
const rankRows = (arr, start) => arr.map((p, i) => `<tr${tr(i, arr.length)}><td class="py-2 pr-4">${start + i}</td><td class="py-2 pr-4"><strong>${esc(p.name)}</strong></td><td class="py-2 pr-4">${TEAMS[p.team]}</td><td class="py-2 pr-4">${p.pos}</td><td class="py-2 pr-4"><strong>${p.bpm}</strong></td><td class="py-2 pr-4">${p.ws}</td><td class="py-2 pr-4">${p.pts}</td><td class="py-2 pr-4">${p.trb}</td><td class="py-2 pr-4">${p.ast}</td><td class="py-2">${p.blk}</td></tr>`).join('\n');
const RANK_HEADS = ['#', 'Player', 'Team', 'Pos.', 'BPM', 'WS', 'PPG', 'RPG', 'APG', 'BPG'];
const LEAD = [['Points', topPts, 'pts'], ['Rebounds', topReb, 'trb'], ['Assists', topAst, 'ast'], ['Blocks', topBlk, 'blk']];
const leadRows = [0, 1, 2, 3, 4].map(i => `<tr${tr(i, 5)}><td class="py-2 pr-4">${i + 1}</td>${LEAD.map(([, arr, k], j) => `<td class="py-2${j < 3 ? ' pr-4' : ''}">${arr[i] ? `<strong>${esc(arr[i].name)}</strong> ${arr[i][k]}` : '—'}</td>`).join('')}</tr>`).join('\n');
const legRows = L.map((l, i) => `<tr${tr(i, L.length)}><td class="py-2 pr-4">${i + 1}</td><td class="py-2 pr-4"><strong>${bref(l.id, lname(l))}</strong></td><td class="py-2">${esc(pick(l.bling))}</td></tr>`).join('\n');
const grpTxt = GROUPS.map(([k, label]) => `${by[k].length} ${label.split(' (')[0].toLowerCase().replace(/s$/, by[k].length === 1 ? '' : 's')} (${k})`);

const faqs = [
  ['Who are the NBA centers right now?', `${N} players on 2026-27 NBA rosters are listed at center on NBA.com as of ${DATA_DATE}: ${list(grpTxt)}. The top scorers among them this season are ${list(famous.map(p => `${p.name} (${TEAMS[p.team]}, ${p.pts} points a game)`))}. The full list, with each team's starting center, is on this page.`],
  ['Who are the top 5 NBA centers?', `Ranked by Box Plus/Minus (BPM) on Basketball-Reference, among centers with at least ${MIN_G} games and ${MIN_MPG} minutes a game, the top 5 NBA centers in 2026-27 as of ${DATA_DATE} are ${list(top10.slice(0, 5).map(p => `${p.name} (${TEAMS[p.team]}, ${p.bpm} BPM)`))}.`],
  ['Who are the top 10 centers in the NBA for 2026?', `For the 2026-27 season, as of ${DATA_DATE}, the top 10 centers by Box Plus/Minus (Basketball-Reference; minimum ${MIN_G} games and ${MIN_MPG} minutes a game) are ${list(top10.map((p, i) => `${i + 1}. ${p.name} (${p.bpm})`))}. The ranking uses players NBA.com lists at C, C-F or F-C.`],
  ['How many centers are in the NBA?', `${N} of the ${TOTAL} players on NBA.com team rosters (${Math.round(N / TOTAL * 100)}%) are listed at C, C-F or F-C as of ${DATA_DATE}, ${TW} of them on two-way contracts. Counting only pure centers (C), there are ${by.C.length}. Basketball-Reference, which gives each player a single position, lists ${D.brefCenters} players at center.`],
  ['What is the difference between C, C-F and F-C?', `They are NBA.com roster listings. C means the player is listed only at center. In a two-position listing the first position comes first in his role, so C-F is a center who also plays forward and F-C is a forward who also plays center. This season there are ${list(grpTxt)}.`],
  ['Who is the best center in the NBA right now?', `By this season's numbers, ${topPts[0].name} leads all centers in scoring at ${topPts[0].pts} points a game, ${topReb[0].name} leads in rebounding at ${topReb[0].trb} and ${topBlk[0].name} leads in blocks at ${topBlk[0].blk} (minimum 10 games, Basketball-Reference).${jokicMvp ? ` Nikola Jokić has won ${jokicMvp} MVP awards, the most of any active center.` : ''}`],
  ['Who is the best NBA center of all time?', `By the record book, ${lname(L[0])}: ${pick(L[0].bling)}, per Basketball-Reference. ${list(L.slice(1, 4).map(lname))} round out the top four by MVP awards and titles.`],
  ['Who is the tallest center in the NBA?', `${list(tallestAll.map(p => `${p.name} (${TEAMS[p.team]})`))}, listed at ${tallest.htShow} on Basketball-Reference. See the full list of the ${int('/blog/tallest-nba-player-right-now/', 'tallest NBA players right now')}.`],
];
const plain = s => s.replace(/<[^>]+>/g, '');

const body = `
<div class="article-callout">
<span class="callout-label">QUICK ANSWER</span>
<p>NBA centers are the "5" in a lineup: usually a team's tallest player, who protects the rim, rebounds and scores close to the basket. <strong>${N} players</strong> on 2026-27 NBA rosters are listed at center on NBA.com, as of ${DATA_DATE}: <strong>${by.C.length}</strong> pure centers (C), <strong>${by['C-F'].length}</strong> center-forwards (C-F) and <strong>${by['F-C'].length}</strong> forward-centers (F-C). The top-scoring centers this season are ${list(famous.map(p => `<strong>${esc(p.name)}</strong> (${p.pts} PPG)`))}.</p>
</div>
<img class="hero-image" src="${IMG}" width="1280" height="720" alt="Bar chart of the ten top-scoring NBA centers in 2026-27, led by ${esc(topPts[0].name)} at ${topPts[0].pts} points per game" loading="eager" fetchpriority="high"/>
<p class="article-caption">The 10 top scorers among players listed at C, C-F or F-C (minimum 10 games). Chart by NBA GRID from Basketball-Reference stats.</p>

<p>When people ask who the NBA centers are, they usually get one of two things: a ranked top 10 from an opinion column, or a raw stats table. This page gives you the whole position instead. It has every player listed at center on all 30 rosters, each team's starting center, this season's real numbers and the greatest centers in league history.</p>

${H2('Top 10 NBA Centers Right Now (2026-27)', 'top-10')}
<p>This ranking orders centers by Box Plus/Minus (BPM), Basketball-Reference's estimate of points per 100 possessions a player adds over a league-average player, among the ${ranked.length} centers with at least ${MIN_G} games and ${MIN_MPG} minutes a game. Data as of ${DATA_DATE}.</p>
${table(RANK_HEADS, rankRows(top10, 1))}
<p class="article-caption">BPM and Win Shares (WS) from the advanced stats on Basketball-Reference team pages, ${DATA_DATE}; per-game stats from its season totals. For traded players, BPM is the minutes-weighted average of each team stint and WS is the sum. Positions from NBA.com rosters.</p>
${H3('Centers 11-30', 'top-30')}
${table(RANK_HEADS, rankRows(next20, 11))}
<p class="article-caption">Same criterion and sources as the top 10.</p>

${H2('NBA Center Stat Leaders 2026-27', 'leaders')}
<p>The top five centers in each category, per game, among players listed at C, C-F or F-C with at least 10 games.</p>
${table(['#', 'Points', 'Rebounds', 'Assists', 'Blocks'], leadRows)}
<p class="article-caption">Per-game averages from Basketball-Reference season totals, ${DATA_DATE}.</p>
<p>Among centers with at least 10 games, the top scorers are ${list(topPts.slice(0, 3).map(p => plv(p, `${p.pts} points a game`)))}. The leading rebounders are ${list(topReb.slice(0, 3).map(p => plv(p, `${p.trb} a game`)))}, and the top shot-blockers are ${list(topBlk.slice(0, 3).map(p => plv(p, `${p.blk} a game`)))}.</p>
${jokicNow && jokicNow.g ? `<p><strong>Nikola Jokić</strong>${jokicMvp ? `, a ${jokicMvp}-time MVP,` : ''} is averaging ${jokicNow.pts} points and ${jokicNow.trb} rebounds in ${jokicNow.g} games for the ${TEAMS[jokicNow.team]}.</p>` : ''}

${H2('Every NBA Center in 2026-27', 'list')}
<p>The three tables below follow NBA.com's position listings. Heights are from Basketball-Reference rosters, the same source as our ${int('/blog/6-10-nba-players/', `6'10"`)} and ${int('/blog/6-11-nba-players/', `6'11"`)} lists, and the stats are real 2026-27 per-game averages, sorted by points. The average listed height of the ${N} centers is about <strong>${AVG_TXT}</strong>, ranging from ${esc(shortest.name)} (${shortest.htShow}) to ${list(tallestAll.map(p => esc(p.name)))} (${tallest.htShow}).</p>
<div class="mt-md"><label for="c-filter" class="font-label-caps text-xs text-on-surface-variant">Search all centers</label>
<input id="c-filter" type="search" placeholder="Player or team" autocomplete="off" class="mt-1 w-full md:w-80 border border-on-surface-variant/40 rounded px-3 py-2 text-base bg-surface"/></div>
<p id="c-none" class="text-on-surface-variant mt-sm" hidden>No center matches that search.</p>
${GROUPS.map(([k, label, what]) => `${H3(`${label}: ${by[k].length}`, 'pos-' + k.toLowerCase())}
<p>${by[k].length} players are ${what} on NBA.com.</p>
${table(['Player', 'Team', 'Ht.', 'G', 'PPG', 'RPG', 'APG', 'BPG'], rowsOf(by[k]), 'c-' + k.toLowerCase())}`).join('\n')}
<script>
(function () {
  var f = document.getElementById('c-filter'), none = document.getElementById('c-none');
  var rows = document.querySelectorAll('table[id^="c-"] tbody tr');
  var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, ''); };
  f.addEventListener('input', function () {
    var q = norm(f.value.trim()), n = 0;
    rows.forEach(function (r) { var hit = !q || norm(r.textContent).indexOf(q) > -1; r.hidden = !hit; if (hit) n++; });
    none.hidden = n > 0;
  });
})();
</script>
<p class="article-caption">Positions from NBA.com team rosters, ${DATA_DATE}; only players on a roster that day are included. Heights from Basketball-Reference rosters. Stats are 2026-27 per-game averages computed from Basketball-Reference season totals; for traded players they cover all teams this season.</p>

${H2('Starting Center for Every NBA Team', 'by-team')}
<p>For each team, this is the listed center (C, C-F or F-C) with the most starts for that team in 2026-27, followed by how many centers are on its roster.${zeroTeams.length ? ` ${list(zeroTeams)} ${zeroTeams.length === 1 ? 'has' : 'have'} no player listed at center on NBA.com, so a forward fills the role.` : ''}${noStarter.length > zeroTeams.length ? ` Where no listed center has started a game, the cell is empty.` : ''}</p>
${table(['Team', 'Starting Center', 'Starts', 'PPG', 'RPG', 'APG', 'Centers'], teamTable)}
<p class="article-caption">Starts (GS) for the current team and per-game stats from Basketball-Reference, ${DATA_DATE}. Positions from NBA.com team rosters. A team can start a player listed as a forward at center; this table only counts players NBA.com lists at center.</p>

${H2('What Does a Center Do?')}
<p>The center is traditionally a team's tallest player and works closest to the basket. On defense, he protects the rim and finishes possessions with rebounds. On offense, he sets screens, rolls to the rim and scores inside. Today's centers stretch that job description: some run the offense from the top of the key, and many take threes. That's one reason NBA.com lists so many players at C-F or F-C. In this season's numbers, the ${by.C.length} pure centers average ${(by.C.filter(p => p.g >= 10).reduce((a, p) => a + +p.trb, 0) / Math.max(1, by.C.filter(p => p.g >= 10).length)).toFixed(1)} rebounds a game (minimum 10 games).</p>

${H2('The Best NBA Centers of All Time', 'all-time')}
<p>This ranking only includes players whose Basketball-Reference position starts with center (some, like Tim Duncan, are listed as "Center and Power Forward").${notC.length ? ` That leaves out ${list(notC.map(l => `${lname(l)} (listed as ${l.pos.toLowerCase()})`))}.` : ''} Players are ordered by MVP awards, then NBA titles, then All-Star picks, and every honor comes from the player's Basketball-Reference page.</p>
${table(['#', 'Player', 'Honors'], legRows)}
<p class="article-caption">Positions and honors from each player's Basketball-Reference page, checked ${LEG_DATE}.</p>

${H2('NBA Players by Height and Position')}
<p>Most centers are 6'10" or taller. See ${int('/blog/6-10-nba-players/', `every 6'10" NBA player`)}, ${int('/blog/6-11-nba-players/', `every 6'11" NBA player`)} and the ${int('/blog/tallest-nba-player-right-now/', 'tallest NBA player right now')}, or ${int('/blog/how-many-nba-players-are-there/', 'how many NBA players there are')} on each team.</p>

<div class="article-callout">
<span class="callout-label">PLAY TODAY'S GRID</span>
<p>Know your bigs? Put them to work in today's ${int('/blog/nba-immaculate-grid/#play', 'NBA 3x3 Grid')}: name a player for every team, award and stat square.</p>
</div>

${H2('Frequently Asked Questions')}
<div class="space-y-md mt-sm">
${faqs.map(([q, a]) => `<div><h3 class="font-headline-md text-[18px] mb-1">${esc(q)}</h3><p class="text-on-surface-variant">${a.includes('<a ') ? a : esc(a)}</p></div>`).join('\n')}
</div>

${H2('Sources')}
<ul class="list-disc pl-lg space-y-2">
<li>${ext('https://www.nba.com/teams', 'NBA.com — official 2026-27 team rosters (positions: C, C-F, F-C)')}</li>
<li>${ext('https://www.basketball-reference.com/leagues/NBA_2027.html', 'Basketball-Reference — 2026-27 team pages (roster heights, games started and season totals used for the per-game averages)')}</li>
<li>Basketball-Reference player pages for the all-time list (listed position and honors), linked in the table above</li>
</ul>`;

// ---------- assemble from the shortest-player template (same as the height pages) ----------
const tpl = fs.readFileSync(path.join(ROOT, 'blog/shortest-nba-player/index.html'), 'utf8');
const q = s => s.replace(/"/g, '&quot;');
let head = tpl.slice(0, tpl.indexOf('<script type="application/ld+json">'))
  .replace(/blog\/shortest-nba-player\//g, `blog/${SLUG}/`)
  .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
  .replace(/(name="description" content=")[^"]*/, (m, a) => a + q(desc))
  .replace(/(property="og:title" content=")[^"]*/, (m, a) => a + q(title))
  .replace(/(property="og:description" content=")[^"]*/, (m, a) => a + q(desc))
  .replace(/<meta property="og:image" content="[^"]*"\/>(\s*<meta property="og:image:(width|height)" content="\d+"\/>)*/, `<meta property="og:image" content="https://nba-grid.com${IMG}"/>\n<meta property="og:image:width" content="1280"/>\n<meta property="og:image:height" content="720"/>`)
  .replace(/(property="article:published_time" content=")[^"]*/, (m, a) => a + PUB)
  .replace(/(property="article:modified_time" content=")[^"]*/, (m, a) => a + UPDATED);
if (head.includes('shortest')) throw new Error('template leftovers in head');
const org = { '@type': 'Organization', name: 'NBA GRID', url: 'https://nba-grid.com', logo: { '@type': 'ImageObject', url: 'https://nba-grid.com/assets/nba-grid-logo.png', width: 512, height: 512 }, sameAs: ['https://www.facebook.com/nbagrid/', 'https://www.youtube.com/@nbagrid'] };
const ld = [
  { '@context': 'https://schema.org', '@type': 'Article', inLanguage: 'en-US', headline: h1, description: desc, image: [`https://nba-grid.com${IMG}`], datePublished: PUB, dateModified: UPDATED, mainEntityOfPage: URL, author: { '@type': 'Person', name: 'Davis Vance', url: 'https://nba-grid.com/author/davis-vance/', jobTitle: 'Sports Journalist' }, publisher: org },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([qq, a]) => ({ '@type': 'Question', name: qq, acceptedAnswer: { '@type': 'Answer', text: plain(a) } })) },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'NBA GRID', item: 'https://nba-grid.com' }, { '@type': 'ListItem', position: 2, name: 'Guides', item: 'https://nba-grid.com/nba-games/' }, { '@type': 'ListItem', position: 3, name: 'NBA Centers', item: URL }] },
].map(o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`).join('\n');
const afterLd = tpl.slice(tpl.indexOf('</head>'), tpl.indexOf('<main'));
const authorBox = tpl.slice(tpl.indexOf('<div class="article-author-box">'), tpl.indexOf('<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-md">More From NBA GRID'));
const footer = tpl.slice(tpl.indexOf('</article>'));
const words = body.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const main = `<main class="max-w-container-max mx-auto px-grid-margin py-md">
<div class="mb-md font-label-caps text-xs text-on-surface-variant">
<a href="/" class="hover:text-primary transition-colors">HOME</a><span class="mx-1">/</span><span class="text-primary">NBA CENTERS</span>
</div>
<article class="editorial-article">
<header class="mb-lg">
<span class="article-tag">Explainer</span>
<h1>${esc(h1)}</h1>
<p class="article-dek">All ${N} players listed at center on current NBA rosters, the starting center for all 30 teams, their real 2026-27 stats and the best centers in league history.</p>
<div class="article-meta">
<span>By <a href="/author/davis-vance/" rel="author" class="hover:text-primary underline">Davis Vance</a></span>
<span>•</span>
<span class="byline-published">Published <time datetime="${PUB}">${PUB_H}</time></span>${UPDATED !== PUB ? `\n<span>•</span>\n<span class="byline-updated">Updated <time datetime="${UPDATED}">${UPDATED_H}</time></span>` : ''}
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
<a href="../6-11-nba-players/">
<img width="1280" height="720" src="/assets/images/6-11-nba-players-height-chart.jpg" alt="6'11 NBA Players in 2026-27" loading="lazy"/>
<div class="related-title">6'11 NBA Players in 2026-27</div>
</a>
<a href="../6-10-nba-players/">
<img width="1280" height="720" src="/assets/images/6-10-nba-players-height-chart.jpg" alt="6'10 NBA Players in 2026-27" loading="lazy"/>
<div class="related-title">6'10 NBA Players in 2026-27</div>
</a>
</div>
<div class="flex flex-wrap gap-sm mt-xl pt-lg border-t border-on-surface-variant/10">
<a href="/blog/nba-immaculate-grid/#play" class="border border-on-surface font-label-caps text-xs px-sm py-xs hover:bg-on-surface hover:text-surface transition-colors">PLAY TODAY'S GRID</a>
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
