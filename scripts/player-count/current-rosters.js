// Current rosters = ESPN's live team rosters (who is on the team today), classified with Basketball-Reference's
// "(TW)" two-way flags from rosters.json (B-Ref lists everyone who has been on the roster this season, so its
// totals can include players who were traded or waived). Writes current.json and prints any name it can't match.
const fs = require('fs'), path = require('path'), https = require('https');
const get = url => new Promise((res, rej) => https.get(url, r => { let s = ''; r.on('data', d => s += d); r.on('end', () => { try { res(JSON.parse(s)); } catch (e) { rej(e); } }); }).on('error', rej));
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^ronald /, 'ron ').replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, '').replace(/[^a-z]/g, '');
const ESPN_TO_BREF = { ATL: 'ATL', BOS: 'BOS', BKN: 'BRK', CHA: 'CHO', CHI: 'CHI', CLE: 'CLE', DAL: 'DAL', DEN: 'DEN', DET: 'DET', GS: 'GSW', HOU: 'HOU', IND: 'IND', LAC: 'LAC', LAL: 'LAL', MEM: 'MEM', MIA: 'MIA', MIL: 'MIL', MIN: 'MIN', NO: 'NOP', NY: 'NYK', OKC: 'OKC', ORL: 'ORL', PHI: 'PHI', PHX: 'PHO', POR: 'POR', SAC: 'SAC', SA: 'SAS', TOR: 'TOR', UTAH: 'UTA', WSH: 'WAS' };
(async () => {
  const bref = JSON.parse(fs.readFileSync(path.join(__dirname, 'rosters.json'), 'utf8'));
  const teams = (await get('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams')).sports[0].leagues[0].teams.map(t => t.team);
  // ESPN's roster endpoint can lag behind its own transactions feed; use the feed to drop players who were waived
  // after their last signing, and to spot two-way and 10-day deals B-Ref hasn't listed yet.
  const tx = (await get('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/transactions?limit=300')).transactions
    .map(x => ({ date: x.date, team: x.team && x.team.abbreviation, sentences: (x.description || '').split(/\.\s+/) }));
  const lastMove = (espnAb, name) => {
    for (const x of [...tx].sort((a, b) => b.date.localeCompare(a.date))) {
      if (x.team !== espnAb) continue;
      const s = x.sentences.find(z => norm(z).includes(norm(name)));
      if (s) return { kind: /^waived/i.test(s.trim()) ? 'waived' : 'signed', twoWay: /two-?way|twpo-way/i.test(s), tenDay: /10-day/i.test(s), date: x.date.slice(0, 10) };
    }
    return null;
  };
  const out = { asOf: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date()), teams: {}, dropped: [], tenDay: [] }, unmatched = [];
  for (const t of teams) {
    const ab = ESPN_TO_BREF[t.abbreviation];
    if (!ab) throw new Error('unknown ESPN abbreviation ' + t.abbreviation);
    const r = await get(`https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/${t.id}/roster`);
    const names = r.athletes.map(a => a.displayName);
    const pos = Object.fromEntries(r.athletes.map(a => [a.displayName, (a.position && a.position.abbreviation) || '']));
    const b = bref.teams[ab], tw = new Set(b.twoWay.map(norm)), std = new Set(b.standard.map(norm));
    const twoWay = [], standard = [];
    for (const n of names) {
      const m = lastMove(t.abbreviation, n);
      // ESPN's feed can miss a re-signing (e.g. waived, then signed to a two-way days later): B-Ref's (TW) flag wins
      if (m && m.kind === 'waived' && !tw.has(norm(n))) { out.dropped.push(`${ab}: ${n} (waived ${m.date})`); continue; }
      // a 10-day deal runs out after 10 days unless re-signed (a new signing would be the latest move); ESPN's roster can keep the player for days
      if (m && m.tenDay && (Date.now() - new Date(m.date + 'T12:00:00Z')) / 864e5 > 11) { out.dropped.push(`${ab}: ${n} (10-day from ${m.date} expired)`); continue; }
      if (m && m.tenDay) out.tenDay.push(`${ab}: ${n} (10-day, ${m.date})`);
      if (tw.has(norm(n)) || (m && m.twoWay)) twoWay.push(n);
      else { if (!std.has(norm(n)) && !(m && m.kind === 'signed')) unmatched.push(`${ab}: ${n}`); standard.push(n); }
    }
    out.teams[ab] = { name: b.name, standard, twoWay, pos: Object.fromEntries([...standard, ...twoWay].map(n => [n, pos[n]])) };
  }
  fs.writeFileSync(path.join(__dirname, 'current.json'), JSON.stringify(out, null, 1));
  const T = Object.values(out.teams);
  console.log('standard', T.reduce((a, t) => a + t.standard.length, 0), '| two-way', T.reduce((a, t) => a + t.twoWay.length, 0));
  console.log(Object.entries(out.teams).map(([k, t]) => `${k} ${t.standard.length}+${t.twoWay.length}`).join(' '));
  console.log('dropped (waived per ESPN feed):', out.dropped.join('; ') || 'none');
  console.log('10-day deals:', out.tenDay.join('; ') || 'none');
  console.log('not on B-Ref roster and no ESPN signing found (counted as standard):', unmatched.join('; ') || 'none');
  const bad = Object.entries(out.teams).filter(([k, t]) => t.twoWay.length > 3 || t.standard.length > 15 + out.tenDay.filter(x => x.startsWith(k)).length || t.standard.length < 14);
  if (bad.length) console.log('CHECK THESE TEAMS:', bad.map(([k, t]) => `${k} ${t.standard.length}+${t.twoWay.length}`).join(', '));
})().catch(e => { console.error(e); process.exit(1); });
