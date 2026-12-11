// Updates /blog/how-many-nba-players-are-there/ with the current roster count by team (from current.json).
// Refresh: node scripts/player-count/fetch-rosters.js && node scripts/player-count/current-rosters.js && node scripts/player-count/build.js
// The table lives between <!-- AUTO:ROSTER-COUNT --> markers; the as-of date, totals, quick answer and FAQ follow it.
// Run this only when the counts are actually refreshed: it moves dateModified to the data date.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const F = path.join(ROOT, 'blog/how-many-nba-players-are-there/index.html');
const cur = JSON.parse(fs.readFileSync(path.join(__dirname, 'current.json'), 'utf8'));
const AS_OF = cur.asOf, d = new Date(AS_OF + 'T12:00:00Z');
const H = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const S = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).replace(/^(\w{3}) /, (m, x) => (x === 'May' ? x : x + '.') + ' ').replace('Jun. ', 'June ').replace('Jul. ', 'July ').replace('Sep. ', 'Sept. ');
const T = Object.values(cur.teams).sort((a, b) => a.name.localeCompare(b.name));
const std = T.reduce((a, t) => a + t.standard.length, 0), tw = T.reduce((a, t) => a + t.twoWay.length, 0), all = std + tw;
const tenDayTeams = new Set(cur.tenDay.map(x => x.split(':')[0]));
const abOf = name => Object.keys(cur.teams).find(k => cur.teams[k].name === name);
const n15 = T.filter(t => t.standard.length === 15).length, n14 = T.filter(t => t.standard.length === 14).length;
const over = T.filter(t => t.standard.length > 15).map(t => `${t.name.split(' ').slice(0, -1).join(' ')} has ${t.standard.length}, including a 10-day contract`);
const rows = T.map((t, i) => `<tr${i < T.length - 1 ? ' class="border-b border-on-surface-variant/20"' : ''}><td class="py-2 pr-4">${t.name}${tenDayTeams.has(abOf(t.name)) ? '*' : ''}</td><td class="py-2 pr-4">${t.standard.length}</td><td class="py-2 pr-4">${t.twoWay.length}</td><td class="py-2"><strong>${t.standard.length + t.twoWay.length}</strong></td></tr>`).join('\n');
const table = `<!-- AUTO:ROSTER-COUNT -->
<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">NBA Roster Count by Team (2026-27)</h2>
<p>As of ${S}, NBA teams are carrying <strong>${all} players</strong>: <strong>${std}</strong> on standard contracts and <strong>${tw}</strong> on two-way contracts. ${n15} teams have 15 standard contracts and ${n14} have 14${over.length ? ', ' + over.join(', ') : ''}, and every team has filled all three two-way spots${tw === 90 ? '' : ' or nearly all of them'}.</p>
<div class="overflow-x-auto mt-md">
<table class="w-full text-left border-collapse">
<thead><tr class="border-b-2 border-on-surface"><th class="py-2 pr-4 font-headline-md text-sm uppercase">Team</th><th class="py-2 pr-4 font-headline-md text-sm uppercase">Standard</th><th class="py-2 pr-4 font-headline-md text-sm uppercase">Two-way</th><th class="py-2 pr-4 font-headline-md text-sm uppercase">Total</th></tr></thead>
<tbody class="text-on-surface-variant">
${rows}
<tr class="border-t-2 border-on-surface"><td class="py-2 pr-4"><strong>NBA total</strong></td><td class="py-2 pr-4"><strong>${std}</strong></td><td class="py-2 pr-4"><strong>${tw}</strong></td><td class="py-2"><strong>${all}</strong></td></tr>
</tbody>
</table>
</div>
<p class="article-caption">Rosters as of ${S}, from Basketball-Reference team rosters and ESPN team rosters and transactions.${tenDayTeams.size ? ' *Includes a player on a 10-day contract, which counts as a standard roster spot.' : ''} Rosters change with every signing, waiver and trade, so we refresh this table during the season.</p>
<!-- /AUTO:ROSTER-COUNT -->`;

// every player, by team, with a search box (names stay in the HTML so search engines read them)
const tenDayNames = new Set(cur.tenDay.map(x => x.replace(/^\w+:\s*/, '').replace(/\s*\(.*$/, '')));
const escH = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// one table: player, team, position, contract; rows grouped by team, filtered in the browser (rows stay in the HTML)
const POS = { PG: 'Point guard', SG: 'Shooting guard', SF: 'Small forward', PF: 'Power forward', C: 'Center', G: 'Guard', F: 'Forward' };
const nick = n => /Trail Blazers$/.test(n) ? 'Trail Blazers' : n.split(' ').slice(-1)[0];
const missingPos = [];
const plRows = T.flatMap(t => {
  const ab = abOf(t.name), pos = (cur.teams[ab].pos || {});
  const row = (p, kind) => {
    const ps = pos[p] || '';
    if (!ps) missingPos.push(`${ab}: ${p}`);
    return `<tr data-team="${ab}"><td>${escH(p)}</td><td><span class="pl-full">${escH(t.name)}</span><span class="pl-nick">${escH(nick(t.name))}</span></td><td>${ps ? `<abbr title="${POS[ps] || ps}">${ps}</abbr>` : '–'}</td><td>${kind}</td></tr>`;
  };
  return [...t.standard.slice().sort().map(p => row(p, tenDayNames.has(p) ? 'Standard (10-day)' : 'Standard')),
    ...t.twoWay.slice().sort().map(p => row(p, 'Two-way'))];
});
if (plRows.length !== all) throw new Error(`player list has ${plRows.length} rows, count says ${all}`);
if (missingPos.length > 5) throw new Error('positions missing (rerun current-rosters.js): ' + missingPos.slice(0, 5).join(', '));
const list = `<!-- AUTO:PLAYER-LIST -->
<h2 id="player-list" class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">Every NBA Player on a 2026-27 Roster (Searchable)</h2>
<p>Here are all ${all} players on NBA rosters as of ${S}, with their team, position and contract type. Search by name or pick a team to filter the list. Players on 10-day contracts are marked; they count as standard roster spots.</p>
<div class="pl-search"><label for="pl-q" class="sr-only">Search NBA players by name</label><input id="pl-q" type="search" placeholder="Search a player, e.g. Wembanyama" autocomplete="off"/><label for="pl-t" class="sr-only">Filter by team</label><select id="pl-t"><option value="">All 30 teams</option>${T.map(t => `<option value="${abOf(t.name)}">${escH(t.name)}</option>`).join('')}</select><span id="pl-count" class="text-xs text-on-surface-variant">${all} players</span></div>
<div class="overflow-x-auto"><table class="pl-table w-full text-left border-collapse">
<thead><tr><th scope="col">Player</th><th scope="col">Team</th><th scope="col">Pos.</th><th scope="col">Contract</th></tr></thead>
<tbody>
${plRows.join('\n')}
</tbody></table></div>
<p id="pl-none" class="text-on-surface-variant" hidden>No player matches that search.</p>
<script>
(function () {
  var q = document.getElementById('pl-q'), sel = document.getElementById('pl-t'), rows = document.querySelectorAll('.pl-table tbody tr'), count = document.getElementById('pl-count'), none = document.getElementById('pl-none');
  var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, ''); };
  var names = Array.prototype.map.call(rows, function (r) { return norm(r.cells[0].textContent); });
  function run() {
    var v = norm(q.value.trim()), t = sel.value, shown = 0;
    rows.forEach(function (r, i) { var hit = (!t || r.getAttribute('data-team') === t) && (!v || names[i].indexOf(v) >= 0); r.hidden = !hit; if (hit) shown++; });
    count.textContent = v || t ? shown + ' of ${all} players' : '${all} players';
    none.hidden = shown > 0;
  }
  q.addEventListener('input', run); sel.addEventListener('change', run);
})();
</script>
<p class="article-caption">Rosters as of ${S}. Players and positions from ESPN's team rosters; two-way and 10-day contracts from Basketball-Reference team rosters and ESPN's transactions feed.</p>
<!-- /AUTO:PLAYER-LIST -->`;

let h = fs.readFileSync(F, 'utf8');
const rep = (re, to, label) => { if (!re.test(h)) throw new Error('not found: ' + label); h = h.replace(re, to); };
if (h.includes('<!-- AUTO:ROSTER-COUNT -->')) rep(/<!-- AUTO:ROSTER-COUNT -->[\s\S]*?<!-- \/AUTO:ROSTER-COUNT -->/, table, 'table');
else rep(/(<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">Roster Size at a Glance<\/h2>)/, table + '\n\n$1', 'glance heading');
if (h.includes('<!-- AUTO:PLAYER-LIST -->')) rep(/<!-- AUTO:PLAYER-LIST -->[\s\S]*?<!-- \/AUTO:PLAYER-LIST -->/, list, 'player list');
else rep(/(<!-- \/AUTO:ROSTER-COUNT -->)/, '$1\n\n' + list, 'after table');
// numbers that follow the table
rep(/(<span class="callout-label">QUICK ANSWER<\/span>\s*<p>)[\s\S]*?(<\/p>)/, `$1As of ${S}, there are <strong>${all} players on NBA rosters</strong>: ${std} on standard contracts and ${tw} on two-way contracts. The league's limit is 450 standard roster spots (30 teams × 15 players), or 540 counting the three two-way spots each team can add. <a href="#player-list" class="text-primary underline">See every player, team by team</a>.$2`, 'quick answer');
h = h.replace(/<li><strong>On NBA rosters[^<]*<\/strong>[^<]*<\/li>\n?/g, '');
rep(/(<li><strong>Max total rostered players \(incl\. two-way\):<\/strong> ~540<\/li>)/, `$1\n<li><strong>On NBA rosters (${S}):</strong> ${all} (${std} standard, ${tw} two-way)</li>`, 'glance list');
const faq1 = `As of ${S}, ${all} players are on NBA rosters: ${std} on standard contracts and ${tw} on two-way contracts. The maximum is 450 standard roster spots, 15 for each of the 30 teams, plus up to three two-way players per team.`;
rep(/("name": "How many NBA players are there right now\?", "acceptedAnswer": \{ "@type": "Answer", "text": ")[^"]*/, `$1${faq1}`, 'faq1 ld');
rep(/(How many NBA players are there right now\?<\/h3><p class="text-on-surface-variant">)[^<]*/, `$1${faq1}`, 'faq1 html');
rep(/"dateModified": "[^"]*"/, `"dateModified": "${AS_OF}"`, 'dateModified');
h = h.replace(/\r?\n<span>•<\/span>\r?\n<span class="byline-updated">Updated <time datetime="[^"]*">[^<]*<\/time><\/span>/g, '');
rep(/(<span class="byline-published">Published <time datetime="2026-08-15">August 15, 2026<\/time><\/span>)/, `$1\n<span>•</span>\n<span class="byline-updated">Updated <time datetime="${AS_OF}">${H}</time></span>`, 'byline');
h = h.replace('>ESPN — NBA team rosters and transactions</a>', '>ESPN — NBA team rosters (players and positions) and transactions</a>');
fs.writeFileSync(F, h);
console.log(`as of ${AS_OF}: ${all} players (${std} standard, ${tw} two-way); ${n15} teams at 15, ${n14} at 14`);
