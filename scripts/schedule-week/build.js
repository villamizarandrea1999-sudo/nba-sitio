// Adds a "this week / next week" table at the top of /blog/nba-fantasy-schedule-grid/, read from the
// full-season grid that scripts/generate-schedule-grid.js writes between SCHEDULE_GRID markers.
// Runs nightly right after the grid. The block changes when the week rolls over (and when the schedule
// changes), and only then do dateModified and the visible "Updated" date move.
const fs = require('fs'), path = require('path');
const F = path.join(__dirname, '..', '..', 'blog', 'nba-fantasy-schedule-grid', 'index.html');
const NAMES = { ATL: 'Atlanta Hawks', BOS: 'Boston Celtics', BKN: 'Brooklyn Nets', CHA: 'Charlotte Hornets', CHI: 'Chicago Bulls', CLE: 'Cleveland Cavaliers', DAL: 'Dallas Mavericks', DEN: 'Denver Nuggets', DET: 'Detroit Pistons', GSW: 'Golden State Warriors', HOU: 'Houston Rockets', IND: 'Indiana Pacers', LAC: 'LA Clippers', LAL: 'Los Angeles Lakers', MEM: 'Memphis Grizzlies', MIA: 'Miami Heat', MIL: 'Milwaukee Bucks', MIN: 'Minnesota Timberwolves', NOP: 'New Orleans Pelicans', NYK: 'New York Knicks', OKC: 'Oklahoma City Thunder', ORL: 'Orlando Magic', PHI: 'Philadelphia 76ers', PHX: 'Phoenix Suns', POR: 'Portland Trail Blazers', SAC: 'Sacramento Kings', SAS: 'San Antonio Spurs', TOR: 'Toronto Raptors', UTA: 'Utah Jazz', WAS: 'Washington Wizards' };
const CUP_WEEK = '2026-12-07';   // NBA Cup semifinals (Dec. 8) and final (Dec. 11)

let h = fs.readFileSync(F, 'utf8');
const grid = (h.match(/<!-- SCHEDULE_GRID_START -->([\s\S]*?)<!-- SCHEDULE_GRID_END -->/) || [])[1];
if (!grid) throw new Error('grid markers missing');
const weeks = [...grid.matchAll(/>Wk (\d+)<br><span class="sched-grid-date">(\d+)\/(\d+)<\/span>/g)].map(m => {
  const mo = +m[2], y = mo >= 8 ? 2026 : 2027;
  return { n: +m[1], start: new Date(Date.UTC(y, mo - 1, +m[3])) };
});
const rows = [...grid.matchAll(/<tr><th scope="row">([A-Z]+)<\/th>((?:<td[^>]*>\d+<\/td>)+)<\/tr>/g)].map(m => {
  const v = [...m[2].matchAll(/>(\d+)</g)].map(x => +x[1]);
  return { ab: m[1], weeks: v.slice(2) };   // first two cells are Total and 4+ Wks
});
if (rows.length !== 30 || !weeks.length || rows.some(r => r.weeks.length !== weeks.length)) throw new Error(`grid parse: ${rows.length} teams, ${weeks.length} weeks`);

const todayET = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
const t = new Date(todayET + 'T00:00:00Z');
const wi = weeks.findIndex(w => t >= w.start && t < new Date(w.start.getTime() + 7 * 864e5));
if (wi < 0) { console.log('schedule-week: outside the season, block left as is'); process.exit(0); }
const cur = weeks[wi], nxt = weeks[wi + 1];
const fmt = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const range = w => `${fmt(w.start)}–${fmt(new Date(w.start.getTime() + 6 * 864e5))}`;
const name = ab => NAMES[ab] || ab;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const cls = n => n >= 4 ? ' sched-grid-heavy' : n <= 1 ? ' sched-grid-light' : '';
const data = rows.map(r => ({ ab: r.ab, now: r.weeks[wi], next: nxt ? r.weeks[wi + 1] : null }))
  .sort((a, b) => b.now - a.now || (b.next || 0) - (a.next || 0) || name(a.ab).localeCompare(name(b.ab)));
const by = (k, n) => data.filter(d => d[k] === n).map(d => name(d.ab)).sort();
const summary = w => {
  const k = w === cur ? 'now' : 'next', vals = data.map(d => d[k]), max = Math.max(...vals), min = Math.min(...vals);
  return `<strong>${max} games:</strong> ${list(by(k, max))}. <strong>${min} game${min === 1 ? '' : 's'}:</strong> ${list(by(k, min))}.`;
};
const cupNote = [cur, nxt].some(w => w && w.start.toISOString().slice(0, 10) === CUP_WEEK)
  ? `<p class="text-on-surface-variant text-body-md">NBA Cup week: the semifinals (Dec. 8) and the final (Dec. 11) count for the four teams still alive (the final does not count in the standings), so those teams' totals can change once the matchups are added to the schedule. See the <a href="/blog/nba-cup-bracket-2026/" class="text-primary underline">NBA Cup bracket</a>.</p>` : '';
const block = `<!-- SCHEDULE_WEEK_START -->
<h2 id="this-week" class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">This Week and Next: NBA Games per Team</h2>
<p><strong>This week (Week ${cur.n}, ${range(cur)}):</strong> ${summary(cur)}</p>
${nxt ? `<p><strong>Next week (Week ${nxt.n}, ${range(nxt)}):</strong> ${summary(nxt)}</p>` : ''}
${cupNote}
<div class="overflow-x-auto mt-md"><table class="w-full text-left border-collapse sched-week-table">
<thead><tr class="border-b-2 border-on-surface"><th class="py-2 pr-4 font-label-caps text-xs">Team</th><th class="py-2 pr-4 font-label-caps text-xs">Wk ${cur.n} (${range(cur)})</th>${nxt ? `<th class="py-2 font-label-caps text-xs">Wk ${nxt.n} (${range(nxt)})</th>` : ''}</tr></thead>
<tbody class="text-on-surface-variant">
${data.map(d => `<tr class="border-b border-on-surface-variant/20"><td class="py-1 pr-4">${name(d.ab)}</td><td class="py-1 pr-4 sched-grid-cell${cls(d.now)}">${d.now}</td>${nxt ? `<td class="py-1 sched-grid-cell${cls(d.next)}">${d.next}</td>` : ''}</tr>`).join('\n')}
</tbody></table></div>
<p class="article-caption">Weeks run Monday to Sunday, the standard fantasy scoring week. Full season grid below.</p>
<!-- SCHEDULE_WEEK_END -->`;

const before = h;
if (h.includes('<!-- SCHEDULE_WEEK_START -->')) h = h.replace(/<!-- SCHEDULE_WEEK_START -->[\s\S]*?<!-- SCHEDULE_WEEK_END -->/, () => block);
else {
  const anchor = '<h2 class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">2026-27 Weekly Schedule Grid</h2>';
  if (!h.includes(anchor)) throw new Error('grid heading missing');
  h = h.replace(anchor, () => block + '\n\n' + anchor);
}
if (h !== before) {
  const nice = new Date(todayET + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  h = h.replace(/"dateModified": "[^"]*"/, `"dateModified": "${todayET}"`);
  const upd = `<span class="byline-updated">Updated <time datetime="${todayET}">${nice}</time></span>`;
  if (/<span class="byline-updated">[\s\S]*?<\/span><\/span>|<span class="byline-updated">Updated <time[^>]*>[^<]*<\/time><\/span>/.test(h)) h = h.replace(/<span class="byline-updated">Updated <time[^>]*>[^<]*<\/time><\/span>/, upd);
  else h = h.replace(/(<span class="byline-published">Published <time[^>]*>[^<]*<\/time><\/span>)/, `$1\n<span>•</span>\n${upd}`);
  fs.writeFileSync(F, h);
  console.log(`schedule-week: week ${cur.n} block written, Updated ${todayET}`);
} else console.log('schedule-week: no change');
