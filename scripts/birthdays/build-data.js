#!/usr/bin/env node
/*
 * Builds scripts/birthdays/players.json: the birth date of every player on a current
 * 2026-27 NBA roster. Rosters and birth dates come from Basketball-Reference
 * (scripts/six-seven/roster-all.json, the same roster pull used by the height and
 * player-count pages). Each date is cross-checked against ESPN's team rosters; a player
 * is kept only when both sources give the same date. Conflicts are listed in `excluded`.
 *
 * Usage: node scripts/birthdays/build-data.js <dir with ESPN roster files r1.json..r30.json>
 * (fetch them from https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/{1..30}/roster)
 */
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('usage: build-data.js <espn roster dir>'); process.exit(1); }
const roster = require('../six-seven/roster-all.json');
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/^ronald /, 'ron ').replace(/[^a-z]/g, '').replace(/(jr|sr|ii|iii|iv)$/, '');
const espn = {};
for (let n = 1; n <= 30; n++) {
  const f = path.join(dir, `r${n}.json`);
  if (!fs.existsSync(f)) continue;
  for (const a of JSON.parse(fs.readFileSync(f, 'utf8')).athletes || []) espn[norm(a.fullName)] = (a.dateOfBirth || '').slice(0, 10);
}
// confirmed separately on ESPN athlete pages (not on ESPN's roster feed under the same name)
const manual = { derozde01: '1989-08-07' };
const iso = b => { const d = new Date(b + ' 12:00 UTC'); return isNaN(d) ? null : d.toISOString().slice(0, 10); };
const players = [], excluded = [];
for (const p of roster.players) {
  const br = iso(p.birth), es = manual[p.id] || espn[norm(p.name)];
  const base = { name: p.name, team: p.team, tw: p.tw, pos: p.pos, id: p.id };
  if (br && es && br === es) players.push({ ...base, born: br });
  else excluded.push({ ...base, bref: br, espn: es || null });
}
players.sort((a, b) => a.born.slice(5).localeCompare(b.born.slice(5)) || a.born.localeCompare(b.born) || a.name.localeCompare(b.name));
const out = { asOf: roster.asOf, total: roster.players.length, confirmed: players.length, players, excluded };
fs.writeFileSync(path.join(__dirname, 'players.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`${players.length} of ${roster.players.length} players with a confirmed birth date; ${excluded.length} excluded.`);
