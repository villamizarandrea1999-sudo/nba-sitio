#!/usr/bin/env node
/*
 * Rebuilds the standings tables on /nba-standings/ from ESPN's public standings feed
 * (official seeds, with the NBA's tiebreakers applied) and the "last night" line from
 * ESPN's scoreboard, the same source /nba-games/ uses. Runs nightly in
 * .github/workflows/update-schedule-grid.yml. Only the HTML between STANDINGS_START /
 * STANDINGS_END, the "through" date, the last-night line and dateModified change.
 * If ESPN fails or returns an incomplete table, the page is left untouched.
 */
const fs = require('fs');
const path = require('path');
const G = require('../assets/nba-games.js');

const TARGET = path.join(__dirname, '..', 'nba-standings', 'index.html');
const STANDINGS = 'https://site.api.espn.com/apis/v2/sports/basketball/nba/standings?season=2027';
const UA = { headers: { 'User-Agent': 'Mozilla/5.0 (nba-grid.com builder)' } };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const ord = n => n + (['st', 'nd', 'rd'][n - 1] || 'th');
const nick = n => (/Trail Blazers$/.test(n) ? 'Trail Blazers' : n.split(' ').slice(-1)[0]);
const long = k => G.longDate(k).replace(/^[A-Za-z]+, /, '');           // "December 4, 2026"

async function json(url) {
  const r = await fetch(url, UA);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}

(async () => {
  let conf;
  try {
    const j = await json(STANDINGS);
    conf = {};
    for (const c of j.children || []) {
      const key = /East/.test(c.name) ? 'East' : /West/.test(c.name) ? 'West' : null;
      if (!key) continue;
      conf[key] = c.standings.entries.map(e => {
        const s = Object.fromEntries(e.stats.map(x => [x.name, x.displayValue]));
        return { name: e.team.displayName, seed: +s.playoffSeed, W: +s.wins, L: +s.losses, pct: s.winPercent, gb: s.gamesBehind,
          home: s.Home, road: s.Road, l10: s['Last Ten Games'], streak: s.streak };
      }).sort((a, b) => a.seed - b.seed);
    }
    for (const k of ['East', 'West']) if (!conf[k] || conf[k].length !== 15 || conf[k].some((t, i) => t.seed !== i + 1)) throw new Error(`${k}: incomplete standings`);
  } catch (e) { console.warn('standings: skipped, ' + e.message); return; }

  // last game day with final scores (today counts only once every game is over)
  const today = G.etKey(new Date());
  let asOf = null, lastDay = [];
  try {
    for (let n = 0; n < 10 && !asOf; n++) {
      const k = G.addDays(today, -n);
      const gs = ((await json(G.SB + k)).events || []).map(G.parse);
      const fin = gs.filter(g => g.completed);
      if (fin.length && (n > 0 || fin.length === gs.length)) { asOf = k; lastDay = fin; }
    }
  } catch (e) { console.warn('standings: scoreboard unavailable, ' + e.message); }

  function confTable(key, label) {
    const body = conf[key].map((t, i) => {
      const zone = i < 6 ? 'st-playoff' : i < 10 ? 'st-playin' : 'st-out';
      const line = i === 5 || i === 9 ? ' st-cut' : '';
      const gb = !t.gb || t.gb === '-' || t.gb === '0' ? '—' : t.gb;
      return `<tr class="${zone}${line}"><td class="st-rank">${i + 1}</td><th scope="row">${esc(t.name)}</th><td>${t.W}</td><td>${t.L}</td><td>${esc(t.pct)}</td><td>${esc(gb)}</td><td>${esc(t.home)}</td><td>${esc(t.road)}</td><td>${esc(t.l10)}</td><td>${esc(t.streak)}</td></tr>`;
    }).join('\n');
    return `<h2 class="font-headline-md text-headline-md uppercase italic ${key === 'East' ? 'mt-sm' : 'mt-lg'} mb-sm">${label} Standings</h2>
<div class="overflow-x-auto mt-md">
<table class="st-table">
<caption class="sr-only">${label} standings, 2026-27 NBA season</caption>
<thead><tr><th>#</th><th>Team</th><th>W</th><th>L</th><th>Pct</th><th>GB</th><th>Home</th><th>Road</th><th>L10</th><th>Strk</th></tr></thead>
<tbody>
${body}
</tbody>
</table>
</div>`;
  }

  let page = fs.readFileSync(TARGET, 'utf8');
  const before = page;
  const prevAsOf = (page.match(/<span class="st-asof">([^<]*)<\/span>/) || [])[1];
  // seeds as they stood before this update, read from the tables being replaced
  const block = (page.match(/<!-- STANDINGS_START -->([\s\S]*?)<!-- STANDINGS_END -->/) || [])[1] || '';
  const tables = block.split(/Western Conference Standings/);
  const prevSeeds = { East: [...(tables[0] || '').matchAll(/<th scope="row">([^<]*)<\/th>/g)].map(m => m[1].replace(/&amp;/g, '&')),
    West: [...(tables[1] || '').matchAll(/<th scope="row">([^<]*)<\/th>/g)].map(m => m[1].replace(/&amp;/g, '&')) };

  page = page.replace(/(<!-- STANDINGS_START -->)[\s\S]*?(<!-- STANDINGS_END -->)/, `$1\n${confTable('East', 'Eastern Conference')}\n\n${confTable('West', 'Western Conference')}\n$2`);
  if (asOf) {
    const asOfH = long(asOf);
    page = page.replace(/(<span class="st-asof">)[^<]*(<\/span>)/g, `$1${asOfH}$2`);
    // the last-night line is rewritten only when a new game day comes in
    if (prevAsOf !== asOfH && lastDay.length) {
      const res = lastDay.sort((a, b) => new Date(a.start) - new Date(b.start)).map(g => {
        const [w, l] = g.home.winner ? [g.home, g.away] : [g.away, g.home];
        return `${esc(nick(w.name))} beat ${esc(nick(l.name))} ${w.score}-${l.score}`;
      });
      const moves = [];
      for (const k of ['East', 'West']) conf[k].forEach((t, i) => {
        const j = prevSeeds[k].indexOf(t.name);
        if (j > i) moves.push(`${esc(nick(t.name))} to ${ord(i + 1)} in the ${k} (from ${ord(j + 1)})`);
      });
      const shown = res.length > 6 ? res.slice(0, 6).join('; ') + `; plus ${res.length - 6} more` : res.join('; ');
      const night = `<strong>Last night (${asOfH.replace(/, \d{4}$/, '')}):</strong> ${shown}.` + (moves.length ? ` <strong>Moving up:</strong> ${moves.slice(0, 5).join('; ')}.` : ' No seed changes.');
      page = page.replace(/(<p class="st-night">)[\s\S]*?(<\/p>)/, `$1${night}$2`);
    }
  }
  if (page !== before) {
    const d = `${today.slice(0, 4)}-${today.slice(4, 6)}-${today.slice(6, 8)}`;
    page = page.replace(/"dateModified": "[^"]*"/, `"dateModified": "${d}"`)
      .replace(/(<span class="byline-updated">Updated <time datetime=")[^"]*(">)[^<]*(<\/time>)/, `$1${d}$2${long(today)}$3`);
    fs.writeFileSync(TARGET, page);
  }
  console.log(`Standings (ESPN) through ${asOf || '?'}: East leader ${conf.East[0].name}, West leader ${conf.West[0].name}${page === before ? ', no change' : ''}.`);
})();
