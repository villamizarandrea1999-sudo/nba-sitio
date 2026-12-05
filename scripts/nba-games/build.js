#!/usr/bin/env node
/*
 * Fills /nba-games/ (between NBA_GAMES_START / NBA_GAMES_END) with today's games, tomorrow's
 * games, last night's final scores and the next week's schedule, from ESPN's public scoreboard
 * (no key). Runs nightly (~3:37 a.m. ET) in update-schedule-grid.yml; assets/nba-games.js
 * keeps today's table live in the browser. If ESPN fails, the page is left untouched.
 */
const fs = require('fs');
const path = require('path');
const G = require('../../assets/nba-games.js');
const TARGET = path.join(__dirname, '..', '..', 'nba-games', 'index.html');

async function day(key) {
  const r = await fetch(G.SB + key, { headers: { 'User-Agent': 'Mozilla/5.0 (nba-grid.com builder)' } });
  if (!r.ok) throw new Error(`ESPN ${key}: HTTP ${r.status}`);
  const j = await r.json();
  if (!Array.isArray(j.events)) throw new Error(`ESPN ${key}: no events array`);
  return j.events.map(G.parse);
}

(async () => {
  const today = G.etKey(new Date());
  const keys = [-1, 0, 1, 2, 3, 4, 5, 6, 7].map(n => G.addDays(today, n));
  let data;
  try { data = await Promise.all(keys.map(day)); } catch (e) { console.warn('nba-games: skipped, ' + e.message); return; }
  const [yest, tod, tom, ...week] = data;
  const iso = k => `${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6, 8)}`;
  const h2 = (id, t) => `<h2 id="${id}" class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">${t}</h2>`;
  const html = [
    '<p class="font-label-caps text-xs"><a href="#today" class="text-primary underline">TODAY</a><span class="mx-2">·</span><a href="#tomorrow" class="text-primary underline">TOMORROW</a><span class="mx-2">·</span><a href="#scores" class="text-primary underline">LAST NIGHT\'S SCORES</a><span class="mx-2">·</span><a href="#schedule" class="text-primary underline">NEXT 7 DAYS</a></p>',
    h2('today', `NBA Games Today: <span id="games-today-date">${G.longDate(today)}</span>`),
    `<div id="games-today-table" data-date="${today}">${G.todayTable(tod, today)}</div>`,
    h2('tomorrow', `NBA Games Tomorrow: ${G.longDate(keys[2])}`),
    G.scheduleTable(tom, 'No NBA games are scheduled tomorrow.', keys[2]),
    h2('scores', `Last Night's NBA Scores: ${G.longDate(keys[0])}`),
    G.resultsTable(yest),
    h2('schedule', 'NBA Games Schedule: Next 7 Days'),
    G.weekTable(week.map((games, i) => ({ key: keys[3 + i], games }))),
    '<p class="text-on-surface-variant text-body-md mt-sm">Schedule, TV and scores from ESPN\'s scoreboard, refreshed every night; today\'s table updates live in your browser. National TV is listed when a game is on ABC, ESPN, NBC, Peacock, Prime Video or NBA TV; everything else airs on the teams\' local channels and NBA League Pass.</p>'
  ].join('\n');

  let page = fs.readFileSync(TARGET, 'utf8');
  const before = page;
  if (!/<!-- NBA_GAMES_START -->[\s\S]*?<!-- NBA_GAMES_END -->/.test(page)) throw new Error('markers missing in nba-games/index.html');
  page = page.replace(/(<!-- NBA_GAMES_START -->)[\s\S]*?(<!-- NBA_GAMES_END -->)/, `$1\n${html}\n$2`);
  // the game lists are new content every day, so the page's modified date follows them
  const d = iso(today), nice = new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  if (page !== before) {
    page = page.replace(/"dateModified": "[^"]*"/, `"dateModified": "${d}"`);
    page = page.replace(/(<span class="byline-updated">Updated <time datetime=")[^"]*(">)[^<]*(<\/time>)/, `$1${d}$2${nice}$3`);
  }
  if (page !== before) { fs.writeFileSync(TARGET, page); console.log(`nba-games: ${tod.length} today, ${tom.length} tomorrow, ${yest.length} last night.`); }
  else console.log('nba-games: no change.');
})();
