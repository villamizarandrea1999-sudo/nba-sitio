#!/usr/bin/env node
/*
 * Writes today's NBA birthdays into /nba-today/birthdays/ as plain HTML (no JavaScript
 * needed), from scripts/birthdays/players.json (birth dates confirmed on both
 * Basketball-Reference and ESPN; see build-data.js). Runs nightly (~3:37 a.m. ET) in
 * update-schedule-grid.yml, so "today" is the Eastern-time date.
 *
 * Fills the blocks between <!-- AUTO:BDAY-* --> markers: the JSON-LD, the hero date, the
 * byline date and the page body. dateModified changes only when the page content changes.
 *
 * Usage: node scripts/birthdays/build.js [--date YYYY-MM-DD] [--modified ISO-8601]
 *   --date      build for another day (testing); default: today in ET
 *   --modified  exact dateModified to write (manual runs); default: the ET date
 */
const fs = require('fs');
const path = require('path');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const TARGET = path.join(__dirname, '..', '..', 'nba-today', 'birthdays', 'index.html');
const DATA = require('./players.json');
const TEAMS = require('../player-count/current.json').teams;
const URL = 'https://nba-grid.com/nba-today/birthdays/';

const etDate = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(d);
const today = arg('--date') || etDate(new Date());
const modified = arg('--modified');
const D = s => new Date(s + 'T12:00:00Z');
const addDays = (s, n) => new Date(D(s).getTime() + n * 864e5).toISOString().slice(0, 10);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const long = s => D(s).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const md = s => `${MONTHS[+s.slice(5, 7) - 1]} ${+s.slice(8, 10)}`;
const mdy = s => `${md(s)}, ${s.slice(0, 4)}`;
const short = s => D(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const team = p => (TEAMS[p.team] || {}).name || p.team;
const POS = { PG: 'Point guard', SG: 'Shooting guard', SF: 'Small forward', PF: 'Power forward', C: 'Center', G: 'Guard', F: 'Forward' };
const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

// players whose birthday falls on a given date (Feb. 29 birthdays show on Feb. 28 in non-leap years)
const on = day => DATA.players.filter(p => {
  const b = p.born.slice(5);
  if (b === day.slice(5)) return true;
  return b === '02-29' && day.slice(5) === '02-28' && !leap(+day.slice(0, 4));
}).sort((a, b) => a.born.localeCompare(b.born));
const turns = (p, day) => +day.slice(0, 4) - +p.born.slice(0, 4);
const ageOn = (p, day) => turns(p, day) - (p.born.slice(5) > day.slice(5) ? 1 : 0);
const brLink = p => `https://www.basketball-reference.com/players/${p.id[0]}/${p.id}.html`;
const who = (p, day) => `${esc(p.name)} (${esc(team(p))}, turns ${turns(p, day)})`;
const list = a => a.length <= 2 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

function render(today) {
const todays = on(today);
const week = [1, 2, 3, 4, 5, 6, 7].map(n => { const d = addDays(today, n); return { d, ps: on(d) }; });
const weekCount = week.reduce((s, w) => s + w.ps.length, 0);
const nextDay = week.find(w => w.ps.length);
const byAge = [...DATA.players].sort((a, b) => a.born.localeCompare(b.born) || a.name.localeCompare(b.name));
const oldest = byAge.slice(0, 5), youngest = byAge.slice(-5).reverse();
const thisMonth = DATA.players.filter(p => p.born.slice(5, 7) === today.slice(5, 7)).length;
const monthCounts = MONTHS.map((m, i) => ({ m, n: DATA.players.filter(p => +p.born.slice(5, 7) === i + 1).length }));
const topMonth = [...monthCounts].sort((a, b) => b.n - a.n)[0];
const asOf = mdy(DATA.asOf);
const N = todays.length;
const twoWay = p => p.tw ? ' <span class="font-label-caps text-[10px] text-on-surface-variant">(two-way)</span>' : '';

// ---- text pieces reused in the quick answer, FAQ and schema
const quickText = N
  ? `${N} NBA player${N === 1 ? ' has a birthday' : 's have a birthday'} today (${long(today)}): ${list(todays.map(p => who(p, today)))}.`
  : `No NBA players have a birthday today (${long(today)}).${nextDay ? ` The next one is on ${long(nextDay.d)}: ${list(nextDay.ps.map(p => who(p, nextDay.d)))}.` : ''}`;
const plain = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<');
const faq = [
  ['Which NBA players have a birthday today?',
    quickText + ` This list covers every player on a current 2026-27 NBA roster, including two-way players, as of ${asOf}.`],
  ['Who is the oldest NBA player right now?',
    `${esc(oldest[0].name)} of the ${esc(team(oldest[0]))} is the oldest player on a current NBA roster. He was born on ${mdy(oldest[0].born)}, so he is ${ageOn(oldest[0], today)} years old. Next on the list: ${list(oldest.slice(1, 3).map(p => `${esc(p.name)} (${ageOn(p, today)})`))}.`],
  ['Who is the youngest NBA player right now?',
    `${esc(youngest[0].name)} of the ${esc(team(youngest[0]))} is the youngest player on a current NBA roster. He was born on ${mdy(youngest[0].born)}, so he is ${ageOn(youngest[0], today)} years old. Next on the list: ${list(youngest.slice(1, 3).map(p => `${esc(p.name)} (${ageOn(p, today)})`))}.`],
];

// ---- body
const th = h => `<th class="py-2 pr-4 font-label-caps text-xs">${h}</th>`;
const td = (c, last) => `<td class="py-2${last ? '' : ' pr-4'}">${c}</td>`;
const table = (head, rows) => `<div class="overflow-x-auto mt-md"><table class="w-full text-left border-collapse"><thead><tr class="border-b-2 border-on-surface">${head.map(th).join('')}</tr></thead><tbody class="text-on-surface-variant">${rows.map(r => `<tr class="border-b border-on-surface-variant/20">${r.map((c, i) => td(c, i === r.length - 1)).join('')}</tr>`).join('')}</tbody></table></div>`;
const pLink = p => `<a href="${brLink(p)}" class="text-primary underline" rel="noopener" target="_blank">${esc(p.name)}</a>`;
const h2 = (t, id) => `<h2${id ? ` id="${id}"` : ''} class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">${t}</h2>`;

let body = `<div class="article-callout">
<span class="callout-label">QUICK ANSWER</span>
<p><strong>${N ? `${N} NBA player${N === 1 ? ' has a birthday' : 's have a birthday'} today` : 'No NBA players have a birthday today'}</strong> (${long(today)})${N ? `: ${list(todays.map(p => `<strong>${esc(p.name)}</strong> (${esc(team(p))}, turns ${turns(p, today)})`))}.` : '.'}${N ? '' : ` See <a href="#this-week" class="text-primary underline">NBA birthdays this week</a> for who is next${nextDay ? `: ${list(nextDay.ps.map(p => `<strong>${esc(p.name)}</strong>`))} on ${md(nextDay.d)}` : ''}.`}</p>
</div>
<p>This page lists every NBA player celebrating a birthday today, how old each one is turning and whose birthday is coming up this week. It covers all ${DATA.confirmed} players on a 2026-27 NBA roster with a confirmed birth date, from stars to two-way players, not just a handful of famous names. The list changes every day at midnight Eastern time.</p>
${h2(`NBA Players Birthday Today: ${md(today)}`, 'today')}
`;
body += N
  ? table(['Player', 'Team', 'Position', 'Turns', 'Born'], todays.map(p => [`<strong>${pLink(p)}</strong>${twoWay(p)}`, esc(team(p)), POS[p.pos] || esc(p.pos), `<strong>${turns(p, today)}</strong>`, mdy(p.born) + (p.born.slice(5) === '02-29' ? ' (leap day)' : '')]))
    + `\n<p class="mt-sm">${N === 1 ? 'He is' : 'They are'} one of ${thisMonth} current NBA players born in ${MONTHS[+today.slice(5, 7) - 1]}.</p>`
  : `<p>No player on a current NBA roster was born on ${md(today)}. That happens on a few dozen days a year: with about ${DATA.confirmed} players spread across 365 days, many dates have one or two birthdays and some have none. Check <a href="#this-week" class="text-primary underline">NBA birthdays this week</a> below for the next players to celebrate${nextDay ? ` (${list(nextDay.ps.map(p => esc(p.name)))} on ${md(nextDay.d)})` : ''}. ${thisMonth} current NBA players were born in ${MONTHS[+today.slice(5, 7) - 1]}.</p>`;

body += `\n${h2('NBA Birthdays This Week', 'this-week')}
<p>${weekCount} NBA player${weekCount === 1 ? ' has a birthday' : 's have birthdays'} in the next seven days, from ${md(week[0].d)} to ${md(week[6].d)}.</p>
` + table(['Date', 'Player', 'Team', 'Turns'], week.flatMap(w => w.ps.length
  ? w.ps.map((p, i) => [i ? '' : `<strong>${short(w.d)}</strong>`, `${pLink(p)}${twoWay(p)}`, esc(team(p)), String(turns(p, w.d))])
  : [[`<strong>${short(w.d)}</strong>`, '<span class="text-on-surface-variant/70">No birthdays</span>', '', '']]));

body += `\n${h2('Oldest and Youngest NBA Players Right Now')}
<p>Ages as of ${long(today)}, among every player on a current NBA roster.</p>
` + table(['Oldest', 'Team', 'Age', 'Born'], oldest.map(p => [pLink(p), esc(team(p)), String(ageOn(p, today)), mdy(p.born)]))
  + table(['Youngest', 'Team', 'Age', 'Born'], youngest.map(p => [pLink(p), esc(team(p)), String(ageOn(p, today)), mdy(p.born)]));

body += `\n${h2('NBA Birthdays by Month')}
<p>How many current NBA players were born in each month. ${topMonth.m} has the most, with ${topMonth.n}.</p>
` + table(['Month', 'Players'], monthCounts.map(c => [c.m === MONTHS[+today.slice(5, 7) - 1] ? `<strong>${c.m}</strong>` : c.m, String(c.n)]));

body += `\n${h2('Frequently Asked Questions')}
<div class="space-y-md mt-sm">
${faq.map(([q, a]) => `<div><h3 class="font-headline-md text-[18px] mb-1">${q}</h3><p class="text-on-surface-variant">${a}</p></div>`).join('\n')}
</div>
${h2('How This List Works')}
<p>Birthdays and teams come from the 2026-27 team rosters on Basketball-Reference, the same rosters behind our <a href="/blog/how-many-nba-players-are-there/" class="text-primary underline">count of how many NBA players there are</a>, as of ${asOf}. Every birth date was checked against ESPN's team rosters, and a player is listed only when both sources agree. ${DATA.excluded.length} player${DATA.excluded.length === 1 ? ' is' : 's are'} left out because the two sources give different dates. "Turns" is the age a player reaches on that birthday. Players born on February 29 are listed on February 28 in non-leap years.</p>
<p>More from NBA Today: <a href="/nba-today/" class="text-primary underline">tonight's games and last night's scores</a>, the <a href="/blog/tallest-nba-player-right-now/" class="text-primary underline">tallest NBA player</a> and the <a href="/blog/shortest-nba-player/" class="text-primary underline">shortest NBA player</a> right now.</p>
${h2('Sources')}
<ul class="list-disc pl-lg space-y-2">
<li><a href="https://www.basketball-reference.com/leagues/NBA_2027.html" class="text-primary underline" rel="noopener" target="_blank">Basketball-Reference — 2026-27 team rosters (birth dates, teams, positions)</a>, as of ${asOf}</li>
<li><a href="https://www.espn.com/nba/teams" class="text-primary underline" rel="noopener" target="_blank">ESPN — NBA team rosters (birth dates cross-check)</a></li>
</ul>`;

return { body, faq, N, weekCount };
}

const plain = s => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, "\"").replace(/&lt;/g, "<");
const R = render(today);
const tomorrow = addDays(today, 1), T = render(tomorrow);
const { body, faq, N, weekCount } = R;

// ---- JSON-LD
const ld = [
  { '@context': 'https://schema.org', '@type': 'WebPage', name: 'NBA Players Birthday Today', url: URL,
    description: 'Which NBA players have a birthday today, how old they are turning, and whose birthday is coming up this week.',
    datePublished: '2026-10-29', dateModified: '__MOD__', inLanguage: 'en-US',
    isPartOf: { '@type': 'WebSite', name: 'NBA GRID', url: 'https://nba-grid.com/' },
    publisher: { '@type': 'Organization', name: 'NBA GRID', url: 'https://nba-grid.com/' } },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plain(a) } })) },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://nba-grid.com/' },
    { '@type': 'ListItem', position: 2, name: 'NBA Today', item: 'https://nba-grid.com/nba-today/' },
    { '@type': 'ListItem', position: 3, name: 'Birthdays', item: URL }] },
];
const ldHtml = mod => ld.map(o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2).replace('__MOD__', mod)}\n</script>`).join('\n');

// ---- write
let page = fs.readFileSync(TARGET, 'utf8');
const crlf = page.includes('\r\n'); page = page.replace(/\r\n/g, '\n');
const put = (k, v) => {
  const re = new RegExp(`(<!-- AUTO:${k} -->)[\\s\\S]*?(<!-- /AUTO:${k} -->)`);
  if (!re.test(page)) throw new Error('missing marker ' + k);
  page = page.replace(re, (m, a, b) => `${a}${v}${b}`);
};
const oldMod = (page.match(/"dateModified": "([^"]*)"/) || [])[1] || '';
const strip = s => s.replace(/"dateModified": "[^"]*"/g, '').replace(/<time datetime="[^"]*">[^<]*<\/time>/g, '');
const before = strip(page);
put('BDAY-DATE', long(today));
put('BDAY-BODY', '\n' + body + `\n<template id="bday-next" data-date="${tomorrow}" data-label="${long(tomorrow)}">${T.body}</template>
<script>
/* The nightly job can run hours after midnight ET; until it does, show the next day's list
   (built ahead of time above) as soon as the Eastern-time date matches it. */
(function () {
  var t = document.getElementById('bday-next'); if (!t) return;
  var et = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
  if (et !== t.getAttribute('data-date')) return;
  var box = t.parentNode; box.innerHTML = t.innerHTML;
  var d = document.getElementById('birthday-date'); if (d) d.textContent = t.getAttribute('data-label');
})();
</script>\n`);
put('BDAY-LD', '\n' + ldHtml(oldMod || today) + '\n');
const changed = strip(page) !== before;
const mod = modified || (changed ? today : oldMod || today);
page = page.replace(/"dateModified": "[^"]*"/, `"dateModified": "${mod}"`);
put('BDAY-UPDATED', `Updated <time datetime="${mod}">${mdy(mod.slice(0, 10))}</time>`);
if (crlf) page = page.replace(/\n/g, '\r\n');
fs.writeFileSync(TARGET, page);

const words = body.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).length;
console.log(`Birthdays for ${today}: ${N} today, ${weekCount} this week, ${words} words${changed ? '' : ' (no change)'}.`);
module.exports = { words };
