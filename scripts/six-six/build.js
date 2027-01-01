// Builds /blog/6-6-nba-players/ and its chart (same method as scripts/six-ten/build.js).
// Heights: scripts/six-seven/roster-all.json (Basketball-Reference team rosters, filtered to players on a roster today
// via scripts/player-count/current.json) — the same source as the 6'7" page.
// Stats and the all-time list: scripts/six-six/data.json (fetch.js). Nothing on the page is typed in by hand except
// the prose that frames the numbers.
// Refresh: see fetch.js, then delete the chart image so it is redrawn, then run this.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const PUB = process.argv[2] || '2027-01-01', PUB_H = 'January 1, 2027'; // run with the publish time (Windows clock, ET)
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/six-seven/roster-all.json'), 'utf8'));
const D = JSON.parse(fs.readFileSync(path.join(__dirname, 'data.json'), 'utf8'));
const UPDATED = PUB, UPDATED_H = PUB_H;
const SLUG = '6-6-nba-players', URL = `https://nba-grid.com/blog/${SLUG}/`;
const IMG = '/assets/images/6-6-nba-players-height-chart.jpg';
const HT = 78; // 6'6"
const TEAMS = {ATL:'Atlanta Hawks',BOS:'Boston Celtics',BRK:'Brooklyn Nets',CHO:'Charlotte Hornets',CHI:'Chicago Bulls',CLE:'Cleveland Cavaliers',DAL:'Dallas Mavericks',DEN:'Denver Nuggets',DET:'Detroit Pistons',GSW:'Golden State Warriors',HOU:'Houston Rockets',IND:'Indiana Pacers',LAC:'LA Clippers',LAL:'Los Angeles Lakers',MEM:'Memphis Grizzlies',MIA:'Miami Heat',MIL:'Milwaukee Bucks',MIN:'Minnesota Timberwolves',NOP:'New Orleans Pelicans',NYK:'New York Knicks',OKC:'Oklahoma City Thunder',ORL:'Orlando Magic',PHI:'Philadelphia 76ers',PHO:'Phoenix Suns',POR:'Portland Trail Blazers',SAC:'Sacramento Kings',SAS:'San Antonio Spurs',TOR:'Toronto Raptors',UTA:'Utah Jazz',WAS:'Washington Wizards'};
const POSN = { PG: 'point guard', SG: 'shooting guard', SF: 'small forward', PF: 'power forward', C: 'center' };
const list = arr => arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const ft = k => `${Math.floor(k / 12)}'${k % 12}"`;
const fmtDate = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const ROSTER_DATE = fmtDate(R.asOf), STATS_DATE = fmtDate(D.asOf);

// ---------- current 6'6" players ----------
const P = R.players.filter(p => p.inches === HT).map(p => {
  const s = D.stats[p.id] || { g: 0 };
  return { ...p, g: s.g, pts: s.g ? s.pts : null, trb: s.g ? s.trb : null, ast: s.g ? s.ast : null };
});
const ALL = R.players.map(p => p.inches);
const N = P.length, TOTAL = ALL.length, TW = P.filter(p => p.tw).length;
const dist = {}; for (let k = Math.min(...ALL); k <= Math.max(...ALL); k++) dist[k] = ALL.filter(x => x === k).length;
if (dist[HT] !== N) throw new Error('distribution mismatch');
const AVG = ALL.reduce((a, b) => a + b, 0) / TOTAL, AVG_TXT = `${Math.floor(AVG / 12)}'${(AVG % 12).toFixed(1)}"`;
const sortedH = [...ALL].sort((a, b) => a - b), MEDIAN = sortedH[Math.floor(TOTAL / 2)];
const BELOW = ALL.filter(x => x < HT).length, ABOVE = ALL.filter(x => x > HT).length, PCT_BELOW = Math.round(BELOW / TOTAL * 100);
const rankHeights = Object.keys(dist).map(Number).sort((a, b) => dist[b] - dist[a]);
const RANK = rankHeights.indexOf(HT) + 1;
const nameOf = n => { const p = P.find(x => x.name === n); if (!p) throw new Error('not 6-6 on current rosters: ' + n); return p; };
const byPos = {}; P.forEach(p => (byPos[p.pos] ||= []).push(p));
const posOrder = ['C', 'PF', 'SF', 'SG', 'PG'].filter(k => byPos[k]);
const played = P.filter(p => p.g >= 10);
const topPts = [...played].sort((a, b) => b.pts - a.pts), topReb = [...played].sort((a, b) => b.trb - a.trb), topAst = [...played].sort((a, b) => b.ast - a.ast);
const noGames = P.filter(p => !p.g);
const FAMOUS = ['Shai Gilgeous-Alexander', 'Jaylen Brown', 'Kawhi Leonard', 'Jimmy Butler', 'Cade Cunningham'].map(nameOf);
const sga = nameOf('Shai Gilgeous-Alexander'), kawhi = nameOf('Kawhi Leonard'), butler = nameOf('Jimmy Butler');
const fmtIn = k => `${Math.floor(k / 12)}'${(k % 12).toFixed(1)}"`;
const leaguePos = {}; R.players.forEach(p => (leaguePos[p.pos] ||= []).push(p.inches));
const posAvg = ['PG', 'SG', 'SF', 'PF', 'C'].filter(k => leaguePos[k]).map(k => [k, leaguePos[k].reduce((a, b) => a + b, 0) / leaguePos[k].length, leaguePos[k].length]);
const avgOf = k => posAvg.find(x => x[0] === k)[1];
console.log({ N, TOTAL, TW, AVG_TXT, MEDIAN: ft(MEDIAN), RANK, pos: posOrder.map(k => k + ' ' + byPos[k].length), topPts: topPts.slice(0, 3).map(p => p.name + ' ' + p.pts), topReb: topReb.slice(0, 3).map(p => p.name + ' ' + p.trb), noGames: noGames.length });

// ---------- all-time: only players B-Ref lists at 6-6 with at least one All-Star pick, ranked by MVPs, then titles, then All-Star picks ----------
const count = (b, re) => { const x = b.find(s => re.test(s)); if (!x) return 0; const m = x.match(/^(\d+)x/); return m ? +m[1] : 1; };
// B-Ref prints ABA MVPs as plain "YYYY-YY MVP"; label them ABA when that season is an ABA season for the player
// (an All-ABA pick that season, or an ABA title won that season) so they are not counted as NBA MVPs
const abaSeason = (b, season) => b.some(x => x === `${season} All-ABA` || x === `${+season.slice(0, 4) + 1} ABA Champ`);
D.legends.forEach(l => { l.bling = l.bling.map(x => { const m = x.match(/^(\d{4}-\d{2}) MVP$/); return m && abaSeason(l.bling, m[1]) ? `${m[1]} ABA MVP` : x; }); });
const L = D.legends.filter(l => l.ht === '6-6').map(l => ({ ...l, mvp: count(l.bling, /^(\d+x |\d{4}-\d{2} )?MVP$/), champ: count(l.bling, /NBA Champ$/), allstar: count(l.bling, /All Star$/), hof: l.bling.some(s => /Hall of Fame/.test(s)) }))
  .filter(l => l.allstar > 0).sort((a, b) => b.mvp - a.mvp || b.champ - a.champ || b.allstar - a.allstar).slice(0, 10);
const dropped = D.legends.filter(l => l.ht !== '6-6').map(l => `${l.name} (${l.ht})`);
console.log('all-time:', L.map(l => `${l.name} ${l.mvp}/${l.champ}/${l.allstar}`).join('; '), '| not 6-6:', dropped.join(', '));
if (L.length < 10) throw new Error('fewer than 10 verified 6-6 legends');
// most important honors first; skips All-Star Game, In-Season Tournament and writers'-association MVPs
const PRI = [/^(\d+x |\d{4}-\d{2} )?MVP$/, /NBA Champ$/, /ABA Champ$/, /ABA MVP$/, /Finals MVP$/, /Def\. POY$/, /Scoring Champ$/, /TRB Champ$/, /All Star$/, /^Hall of Fame$/];
const pick = b => PRI.map(re => b.find(s => re.test(s))).filter(Boolean).slice(0, 4).join(', ');
const lname = l => l.name.replace(/\s+/g, ' ');

// ---------- chart ----------
async function chart() {
  if (fs.existsSync(path.join(ROOT, IMG.slice(1)))) return;
  const sharp = require('sharp');
  const W = 1280, H = 720, Lm = 90, Rm = 40, T = 170, B = 110, cw = W - Lm - Rm, ch = H - T - B;
  const ks = Object.keys(dist).map(Number), bw = cw / ks.length, ymax = 70;
  const y = v => T + ch - (v / ymax) * ch;
  const ftq = k => `${Math.floor(k / 12)}'${k % 12}&quot;`;
  const F = 'font-family="Arial, Helvetica, sans-serif"';
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#1c1b1b"/>`;
  s += `<text x="${Lm}" y="78" ${F} font-size="46" font-weight="700" fill="#fcfcfb">${N} NBA players are listed at 6'6&quot;</text>`;
  s += `<text x="${Lm}" y="122" ${F} font-size="24" fill="#c9c4bf">Players by listed height on 2026-27 rosters (${TOTAL} players) · NBA GRID</text>`;
  for (const g of [20, 40, 60]) s += `<line x1="${Lm}" x2="${W - Rm}" y1="${y(g)}" y2="${y(g)}" stroke="#3a3836" stroke-width="1"/><text x="${Lm - 14}" y="${y(g) + 7}" text-anchor="end" ${F} font-size="20" fill="#8a847e">${g}</text>`;
  ks.forEach((k, i) => {
    const v = dist[k], x = Lm + i * bw + 2, w = bw - 4, top = y(v), hl = k === HT, r = Math.min(4, (T + ch - top) / 2);
    if (v > 0) s += `<path d="M${x},${T + ch} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${T + ch} Z" fill="${hl ? '#f28c28' : '#8a847e'}"/>`;
    if (hl) s += `<text x="${x + w / 2}" y="${top - 14}" text-anchor="middle" ${F} font-size="30" font-weight="700" fill="#fcfcfb">${N}</text>`;
    if (i % 2 === (ks.indexOf(HT) % 2) || hl) s += `<text x="${x + w / 2}" y="${T + ch + 34}" text-anchor="middle" ${F} font-size="${hl ? 24 : 19}" font-weight="${hl ? 700 : 400}" fill="${hl ? '#fcfcfb' : '#8a847e'}">${ftq(k)}</text>`;
  });
  s += `<line x1="${Lm}" x2="${W - Rm}" y1="${T + ch}" y2="${T + ch}" stroke="#8a847e" stroke-width="1.5"/>`;
  s += `<text x="${Lm}" y="${H - 28}" ${F} font-size="18" fill="#8a847e">Source: team rosters via Basketball-Reference, ${ROSTER_DATE}. Includes two-way contracts. League average: ${AVG_TXT.replace('"', '&quot;')}.</text></svg>`;
  await sharp(Buffer.from(s)).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(ROOT, IMG.slice(1)));
}

// ---------- content ----------
const title = "6'6 NBA Players: Full 2026-27 List + Best 6-6 Players Ever";
const desc = "Every NBA player listed at 6'6 in 2026-27 with real stats, the best 6-foot-6 players of all time, and how 6'6 compares in today's NBA.";
const h1 = "6'6 NBA Players in 2026-27";
const legendTop = L[0];
const OUT = ['drexlcl01', 'piercpa01', 'wadedw01', 'hardeja01'].map(id => D.legends.find(l => l.id === id)).filter(l => l && l.ht && l.ht !== '6-6');
const diffMed = HT - MEDIAN, medTxt = diffMed === 0 ? 'right at the middle of the league' : `${Math.abs(diffMed)} inch${Math.abs(diffMed) === 1 ? '' : 'es'} ${diffMed > 0 ? 'above' : 'below'} the middle of the league`;
const lastName = n => n.split(' ').slice(-1)[0];
const faqs = [
  [`Who is 6'6" in the NBA?`, `${N} players on 2026-27 NBA rosters are listed at 6'6" as of ${ROSTER_DATE}, including ${list(FAMOUS.map(p => `${p.name} (${TEAMS[p.team]})`))}. ${TW} of them are on two-way contracts. The full list, with this season's points, rebounds and assists, is above.`],
  [`Is 6'6" tall for the NBA?`, `${HT > MEDIAN ? 'It is a little above the middle of the league' : HT < MEDIAN ? 'It is a little below the middle of the league' : 'It is right at the middle of the league'}. The average listed height on 2026-27 rosters is about ${AVG_TXT} and the median is ${ft(MEDIAN)}, so 6'6" is ${medTxt}: ${BELOW} of the ${TOTAL} rostered players (${PCT_BELOW}%) are shorter and ${ABOVE} are taller. It is a typical height for a wing: the average shooting guard is listed at about ${fmtIn(avgOf('SG'))} and the average small forward at about ${fmtIn(avgOf('SF'))}.`],
  [`What position do 6'6" NBA players play?`, `Mostly wings. Of the ${N} players listed at 6'6" this season, there are ${list(posOrder.map(k => `${byPos[k].length} ${byPos[k].length === 1 ? POSN[k] : POSN[k] + 's'}`))}, according to their 2026-27 roster listings on Basketball-Reference.`],
  [`Are Kawhi Leonard and Jimmy Butler 6'6"?`, `Yes, on their 2026-27 roster listings. Basketball-Reference lists Kawhi Leonard (${TEAMS[kawhi.team]}) and Jimmy Butler (${TEAMS[butler.team]}) at 6'6", which is why they are on this list and not on our 6'7" list, even though both are often called 6'7".${kawhi.g ? ` Leonard is averaging ${kawhi.pts} points in ${kawhi.g} games this season.` : ''}`],
  [`Is Shai Gilgeous-Alexander 6'6"?`, `Yes. Shai Gilgeous-Alexander is listed at 6'6" on the ${TEAMS[sga.team]}' 2026-27 roster, per Basketball-Reference, tall for a point guard.${sga.g ? ` He is averaging ${sga.pts} points, ${sga.trb} rebounds and ${sga.ast} assists in ${sga.g} games this season.` : ''}`],
  [`Who is the best 6'6" player of all time?`, `By the record book, ${lname(legendTop)}: ${pick(legendTop.bling)}, per Basketball-Reference. ${list(L.slice(1, 4).map(lname))} are also listed at 6'6".`],
];
const sorted = [...P].sort((a, b) => (b.g ? +b.pts : -1) - (a.g ? +a.pts : -1) || lastName(a.name).localeCompare(lastName(b.name)));
const tr = (i, len) => i < len - 1 ? ' class="border-b border-on-surface-variant/20"' : '';
const rows = sorted.map((p, i) => `<tr${tr(i, sorted.length)}><td class="py-2 pr-4"><strong>${esc(p.name)}</strong>${p.tw ? ' <span class="text-xs">(two-way)</span>' : ''}</td><td class="py-2 pr-4">${TEAMS[p.team]}</td><td class="py-2 pr-4">${p.pos}</td><td class="py-2 pr-4">${p.g}</td><td class="py-2 pr-4">${p.g ? p.pts : '—'}</td><td class="py-2 pr-4">${p.g ? p.trb : '—'}</td><td class="py-2">${p.g ? p.ast : '—'}</td></tr>`).join('\n');
const bref = (id, txt) => `<a href="https://www.basketball-reference.com/players/${id[0]}/${id}.html" class="text-primary underline" rel="noopener" target="_blank">${txt}</a>`;
const legRows = L.map((l, i) => `<tr${tr(i, L.length)}><td class="py-2 pr-4">${i + 1}</td><td class="py-2 pr-4"><strong>${bref(l.id, lname(l))}</strong></td><td class="py-2">${esc(pick(l.bling))}</td></tr>`).join('\n');
const posRows = posOrder.map((k, i) => `<tr${tr(i, posOrder.length)}><td class="py-2 pr-4"><strong>${k}</strong> (${POSN[k]})</td><td class="py-2 pr-4">${byPos[k].length}</td><td class="py-2">${Math.round(byPos[k].length / N * 100)}%</td></tr>`).join('\n');
const avgRows = posAvg.map(([k, a, n], i) => `<tr${tr(i, posAvg.length)}><td class="py-2 pr-4"><strong>${POSN[k][0].toUpperCase() + POSN[k].slice(1)}</strong></td><td class="py-2 pr-4">${fmtIn(a)}</td><td class="py-2">${n}</td></tr>`).join('\n');
const th = c => `<th class="py-2 pr-4 font-headline-md text-sm uppercase">${c}</th>`;
const table = (heads, body) => `<div class="overflow-x-auto mt-md">\n<table class="w-full text-left border-collapse">\n<thead><tr class="border-b-2 border-on-surface">${heads.map(th).join('')}</tr></thead>\n<tbody class="text-on-surface-variant">\n${body}\n</tbody>\n</table>\n</div>`;
const H2 = (t, id) => `<h2${id ? ` id="${id}"` : ''} class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">${t}</h2>`;
const int = (href, txt) => `<a href="${href}" class="text-primary underline">${txt}</a>`;
const bigs = (byPos.C || []).length + (byPos.PF || []).length;
const others = posOrder.filter(k => k !== 'C' && k !== 'PF').map(k => byPos[k]).flat();
const pl = p => `<strong>${esc(p.name)}</strong> (${TEAMS[p.team]}, ${p.pos})`;
const plv = (p, v) => `<strong>${esc(p.name)}</strong> (${TEAMS[p.team]}, ${v})`;
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const num = n => NUM[n] || String(n);
const mvps = L.filter(l => l.mvp), mostTitles = [...L].sort((a, b) => b.champ - a.champ)[0];

const body = `
<div class="article-callout">
<span class="callout-label">QUICK ANSWER</span>
<p><strong>${N} players</strong> on 2026-27 NBA rosters are listed at <strong>6'6"</strong>, as of ${ROSTER_DATE}. The best known are ${list(FAMOUS.map(p => `<strong>${p.name}</strong>`))}. The greatest 6'6" player ever, by MVPs and titles, is <strong>${lname(legendTop)}</strong>.</p>
</div>
<img class="hero-image" src="${IMG}" width="1280" height="720" alt="Bar chart of NBA players by listed height in 2026-27, with 6 foot 8 highlighted at ${N} players" loading="eager" fetchpriority="high"/>
<p class="article-caption">${N} of ${TOTAL} rostered players are listed at 6'6", the league's No. ${RANK} most common height this season. Chart by NBA GRID from team rosters on Basketball-Reference.</p>

${H2(`Every 6'6" NBA Player in 2026-27`, 'list')}
<p>Like our lists of ${int('/blog/6-7-nba-players/', `6'7" NBA players`)} and ${int('/blog/6-8-nba-players/', `6'8" NBA players`)}, this one uses each player's listed height on his current team's roster. The stats are real 2026-27 per-game averages from Basketball-Reference, not video game ratings, sorted by points per game. ${TW} of the ${N} players are on two-way contracts. ${noGames.length ? `${list(noGames.map(p => esc(p.name)))} ${noGames.length === 1 ? "hasn't" : "haven't"} played an NBA game yet this season, so ${noGames.length === 1 ? 'his stats show' : 'their stats show'} a dash.` : ''}</p>
<div class="mt-md"><label for="h-filter" class="font-label-caps text-xs text-on-surface-variant">Search the list</label>
<input id="h-filter" type="search" placeholder="Player or team" autocomplete="off" class="mt-1 w-full md:w-80 border border-on-surface-variant/40 rounded px-3 py-2 text-base bg-surface"/></div>
${table(['Player', 'Team', 'Pos.', 'G', 'PPG', 'RPG', 'APG'], rows).replace('<table', '<table id="h-table"')}
<p id="h-none" class="text-on-surface-variant" hidden>No 6'6" player matches that search.</p>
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
<p class="article-caption">Heights and positions as listed on 2026-27 team rosters via Basketball-Reference, ${ROSTER_DATE}; only players on a roster that day are included. Stats are 2026-27 per-game averages computed from Basketball-Reference season totals as of ${STATS_DATE}. For traded players, stats cover all teams this season.</p>

${H2(`The Best 6'6" Players This Season`)}
<p>Among 6'6" players with at least 10 games, the top scorers are ${list(topPts.slice(0, 3).map(p => plv(p, `${p.pts} points a game`)))}. On the glass, the leaders are ${list(topReb.slice(0, 3).map(p => plv(p, `${p.trb} rebounds a game`)))}.</p>
<p>${sga.g ? `<strong>Shai Gilgeous-Alexander</strong> shows what 6'6" can do with the ball: he is listed as a point guard and is averaging ${sga.pts} points and ${sga.ast} assists in ${sga.g} games for the ${TEAMS[sga.team]}.` : ''} Among the best passers at this height, the assist leaders are ${list(topAst.slice(0, 3).map(p => plv(p, `${p.ast} assists a game`)))}. Full numbers are on Basketball-Reference for ${bref(sga.id, 'Shai Gilgeous-Alexander')} and ${bref(kawhi.id, 'Kawhi Leonard')}.</p>

${H2(`The Best 6'6" NBA Players of All Time`, 'all-time')}
<p>I only counted players Basketball-Reference lists at exactly 6'6", which rules out some names you might expect. ${list(OUT.map(l => `${lname(l)} is listed at ${l.ht.replace('-', "'")}"`))}. The ranking goes by MVP awards, then NBA titles, then All-Star picks, among players with at least one All-Star selection. Every honor below comes from the player's Basketball-Reference page.</p>
${table(['#', 'Player', 'Honors'], legRows)}
<p class="article-caption">Listed heights and honors from each player's Basketball-Reference page, checked ${STATS_DATE}.</p>
<p>${mvps.length ? `${num(mvps.length).replace(/^./, c => c.toUpperCase())} of the 10 won the league MVP award: ${list(mvps.map(l => `<strong>${lname(l)}</strong> (${l.mvp})`))}.` : `None of the 10 won the NBA's regular-season MVP award${L.some(l => l.bling.some(x => /ABA MVP$/.test(x))) ? `; ${list(L.filter(l => l.bling.some(x => /ABA MVP$/.test(x))).map(l => `<strong>${lname(l)}</strong> (${l.bling.find(x => /ABA MVP$/.test(x))})`))} won it in the ABA` : ''}.`} ${mostTitles.champ ? `<strong>${lname(mostTitles)}</strong> has the most titles on the list, with ${mostTitles.champ}.` : ''}</p>

${H2(`6'6" Players by Position`, 'positions')}
<p>At 6'6" you're usually a wing. Of the ${N} players on this list, <strong>${(byPos.SG || []).length + (byPos.SF || []).length}</strong> are listed at shooting guard or small forward. ${['PG', 'PF', 'C'].filter(k => byPos[k]).map(k => `${byPos[k].length} ${byPos[k].length === 1 ? 'is listed as a ' + POSN[k] : 'are listed as ' + POSN[k] + 's'}`).join(', ').replace(/^./, c => c.toUpperCase())}.${byPos.PG ? ` The point guards: ${list(byPos.PG.map(pl))}.` : ''}</p>
${table(['Position', 'Players', 'Share'], posRows)}
<p class="article-caption">Positions as listed on Basketball-Reference rosters, ${ROSTER_DATE}.</p>

${H2(`Is 6'6" Tall for the NBA?`, 'is-6-6-tall')}
<p>${HT >= MEDIAN ? 'About average.' : 'It is a little below average.'} I counted every listed height on all 30 team rosters, ${TOTAL} players with two-way deals included. The average comes out to about <strong>${AVG_TXT}</strong> and the median is <strong>${ft(MEDIAN)}</strong>, so a 6'6" player is ${medTxt}. ${BELOW} players (${PCT_BELOW}%) are shorter than 6'6" and ${ABOVE} are taller.</p>
<p>By position, 6'6" sits between shooting guard and small forward. Here's the average listed height at each position this season:</p>
${table(['Position', 'Average Height', 'Players'], avgRows)}
<p class="article-caption">Averages of listed heights on 2026-27 team rosters via Basketball-Reference, ${ROSTER_DATE}, by each player's listed position.</p>
<p>A 6'6" player is taller than the average shooting guard (${fmtIn(avgOf('SG'))}) and a bit shorter than the average small forward (${fmtIn(avgOf('SF'))}). For a point guard, where the average is ${fmtIn(avgOf('PG'))}, 6'6" is very tall; next to power forwards (${fmtIn(avgOf('PF'))}) and centers (${fmtIn(avgOf('C'))}), it is small.</p>

${H2('NBA Players by Height')}
<p>One inch taller, see ${int('/blog/6-7-nba-players/', `every 6'7" NBA player`)}, and two inches taller, ${int('/blog/6-8-nba-players/', `every 6'8" NBA player`)}. For the extremes, see the ${int('/blog/tallest-nba-player-right-now/', 'tallest NBA player right now')} and the ${int('/blog/shortest-nba-player/', 'shortest NBA player')}, or check ${int('/blog/how-many-nba-players-are-there/', 'how many NBA players there are')}.</p>

<div class="article-callout">
<span class="callout-label">PLAY TODAY'S GRID</span>
<p>Think you know your 6'6" players? Put them to work in today's ${int('/blog/nba-immaculate-grid/#play', 'NBA 3x3 Grid')}: name a player for every team, award and stat square.</p>
</div>

${H2('Frequently Asked Questions')}
<div class="space-y-md mt-sm">
${faqs.map(([q, a]) => `<div><h3 class="font-headline-md text-[18px] mb-1">${esc(q)}</h3><p class="text-on-surface-variant">${esc(a)}</p></div>`).join('\n')}
</div>

${H2('Sources')}
<ul class="list-disc pl-lg space-y-2">
<li><a href="https://www.basketball-reference.com/leagues/NBA_2027.html" class="text-primary underline" rel="noopener" target="_blank">Basketball-Reference — 2026-27 team rosters (listed heights and positions)</a></li>
<li><a href="https://www.basketball-reference.com/leagues/NBA_2027.html" class="text-primary underline" rel="noopener" target="_blank">Basketball-Reference — 2026-27 team pages (season totals, used for the per-game averages)</a></li>
<li>Basketball-Reference player pages for the all-time list (listed height and honors), linked in the table above</li>
<li><a href="https://www.espn.com/nba/teams" class="text-primary underline" rel="noopener" target="_blank">ESPN — current team rosters (who is on each roster today)</a></li>
</ul>`;

// ---------- assemble from the shortest-player template (same as the 6'7" page) ----------
const tpl = fs.readFileSync(path.join(ROOT, 'blog/shortest-nba-player/index.html'), 'utf8');
const q = s => s.replace(/"/g, '&quot;');
let head = tpl.slice(0, tpl.indexOf('<script type="application/ld+json">'))
  .replace(/blog\/shortest-nba-player\//g, `blog/${SLUG}/`)
  .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
  .replace(/(name="description" content=")[^"]*/, (m, a) => a + q(desc))
  .replace(/(property="og:title" content=")[^"]*/, (m, a) => a + q(title))
  .replace(/(property="og:description" content=")[^"]*/, (m, a) => a + q(desc))
  .replace(/<meta property="og:image" content="[^"]*"\/>/, `<meta property="og:image" content="https://nba-grid.com${IMG}"/>\n<meta property="og:image:width" content="1280"/>\n<meta property="og:image:height" content="720"/>`);
if (head.includes('shortest')) throw new Error('template leftovers in head');
const org = { '@type': 'Organization', name: 'NBA GRID', url: 'https://nba-grid.com', logo: { '@type': 'ImageObject', url: 'https://nba-grid.com/assets/nba-grid-logo.png', width: 512, height: 512 }, sameAs: ['https://www.facebook.com/nbagrid/', 'https://www.youtube.com/@nbagrid'] };
const ld = [
  { '@context': 'https://schema.org', '@type': 'Article', inLanguage: 'en-US', headline: h1, description: desc, image: [`https://nba-grid.com${IMG}`], datePublished: PUB, dateModified: UPDATED, mainEntityOfPage: URL, author: { '@type': 'Person', name: 'Davis Vance', url: 'https://nba-grid.com/author/davis-vance/', jobTitle: 'Sports Journalist' }, publisher: org },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([qq, a]) => ({ '@type': 'Question', name: qq, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'NBA GRID', item: 'https://nba-grid.com' }, { '@type': 'ListItem', position: 2, name: 'Guides', item: 'https://nba-grid.com/nba-games/' }, { '@type': 'ListItem', position: 3, name: `6'6" NBA Players`, item: URL }] },
].map(o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`).join('\n');
const afterLd = tpl.slice(tpl.indexOf('</head>'), tpl.indexOf('<main'));
const authorBox = tpl.slice(tpl.indexOf('<div class="article-author-box">'), tpl.indexOf('<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-md">More From NBA GRID'));
const footer = tpl.slice(tpl.indexOf('</article>'));
const words = body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const main = `<main class="max-w-container-max mx-auto px-grid-margin py-md">
<div class="mb-md font-label-caps text-xs text-on-surface-variant">
<a href="/" class="hover:text-primary transition-colors">HOME</a><span class="mx-1">/</span><span class="text-primary">6'6" NBA PLAYERS</span>
</div>
<article class="editorial-article">
<header class="mb-lg">
<span class="article-tag">Explainer</span>
<h1>${esc(h1)}</h1>
<p class="article-dek">All ${N} players listed at 6'6" on current NBA rosters, with their real 2026-27 points, rebounds and assists, the best 6'6" players in league history, and how 6'6" compares in today's NBA.</p>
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
<a href="../6-7-nba-players/">
<img width="1280" height="720" src="/assets/images/6-7-nba-players-height-chart.jpg" alt="Every 6'7&quot; NBA Player in 2026-27" loading="lazy"/>
<div class="related-title">Every 6'7" NBA Player in 2026-27</div>
</a>
<a href="../6-8-nba-players/">
<img width="1280" height="720" src="/assets/images/6-8-nba-players-height-chart.jpg" alt="6'8 NBA Players in 2026-27" loading="lazy"/>
<div class="related-title">6'8 NBA Players in 2026-27</div>
</a>
<a href="../shortest-nba-player/">
<img width="1280" height="1600" src="/assets/images/outdoor-basketball-game.jpg" alt="Shortest NBA Player Right Now" loading="lazy"/>
<div class="related-title">Shortest NBA Player Right Now</div>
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
