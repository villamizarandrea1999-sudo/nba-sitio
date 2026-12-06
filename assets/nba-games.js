/*
 * NBA games tables for /nba-games/. One file, two jobs:
 *  - Node: scripts/nba-games/build.js requires it to render the static tables every night.
 *  - Browser: refreshes today's table from ESPN's public scoreboard so scores stay live
 *    while the page is open (every 60 s while a game is in progress).
 */
(function () {
  var SB = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=';
  var TZ = 'America/New_York';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  // YYYYMMDD of a Date in Eastern time (the NBA's schedule day)
  function etKey(d) { return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d).replace(/-/g, ''); }
  function addDays(key, n) {
    var d = new Date(Date.UTC(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6, 8) + n, 12));
    return d.toISOString().slice(0, 10).replace(/-/g, '');
  }
  function longDate(key) {
    return new Date(Date.UTC(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6, 8), 12))
      .toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  }
  function shortDate(key) {
    return new Date(Date.UTC(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6, 8), 12))
      .toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }
  function tipTime(iso) {
    return new Date(iso).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }) + ' ET';
  }
  function side(t) {
    return {
      name: t.team.displayName, abbr: t.team.abbreviation, score: t.score,
      rec: ((t.records || [])[0] || {}).summary || '', winner: !!t.winner,
      top: (function () { var l = (t.leaders || []).filter(function (x) { return x.name === 'points'; })[0]; l = l && l.leaders && l.leaders[0]; return l ? { name: l.athlete.displayName, pts: l.displayValue } : null; })()
    };
  }
  function parse(ev) {
    var c = ev.competitions[0], st = ev.status.type;
    var home = c.competitors.filter(function (t) { return t.homeAway === 'home'; })[0];
    var away = c.competitors.filter(function (t) { return t.homeAway === 'away'; })[0];
    var nat = [];
    (c.broadcasts || []).forEach(function (b) { if (b.market === 'national') nat = nat.concat(b.names || []); });
    return {
      id: ev.id, venue: (c.venue || {}).fullName || '', city: ((c.venue || {}).address || {}).city || '', note: ((c.notes || [])[0] || {}).headline || '', start: ev.date, state: st.state, completed: !!st.completed, detail: st.shortDetail || '',
      home: side(home), away: side(away), tv: nat.length ? nat.join(' / ') : 'Local TV / League Pass'
    };
  }
  function status(g) {
    if (g.state === 'pre') return /TBD/i.test(g.detail) ? 'TBD' : tipTime(g.start);
    if (g.state === 'in') return '<span class="text-primary font-bold">LIVE</span> ' + esc(g.detail);
    return esc(g.detail || 'Final');
  }
  function team(t, showScore, bold) {
    var r = t.rec ? ' <span class="text-xs">(' + esc(t.rec) + ')</span>' : '';
    var s = showScore ? ' <span class="font-bold">' + esc(t.score) + '</span>' : '';
    var n = esc(t.name);
    return (bold ? '<strong>' + n + '</strong>' : n) + r + s;
  }
  function tbd(g) { return !g.group && g.away.abbr === 'TBD' && g.home.abbr === 'TBD'; }
  // "NBA Cup - Quarterfinals" -> stage "Quarterfinals"; "... - May be played on Dec. 9" -> alt "Dec 9"
  function cupStage(g) { var m = /NBA Cup\s*-\s*([A-Za-z ]+?)(?:\s*-|$)/.exec(g.note || ''); return m ? m[1].trim() : ''; }
  function altDay(g) { var m = /May be played on ([A-Z][a-z]{2})\.? (\d{1,2})/.exec(g.note || ''); return m ? m[1] + ' ' + m[2] : ''; }
  function badge(g) {
    var st = cupStage(g);
    if (!st) return '';
    var one = st.replace(/finals$/i, 'final').replace(/^Championship$/i, 'Championship');
    return '<a href="/blog/nba-cup-bracket-2026/" class="font-label-caps text-[10px] text-primary block hover:underline">NBA CUP ' + esc(one.toUpperCase()) + '</a>';
  }
  function monthDay(key) {
    return new Date(Date.UTC(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6, 8), 12)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  }
  // games whose teams are not set yet (Cup knockouts) collapse into one row per round
  function collapse(gs, key) {
    var out = [], groups = {};
    gs.forEach(function (g) {
      if (!tbd(g)) { out.push(g); return; }
      var k = g.note || 'TBD';
      if (!groups[k]) { groups[k] = { group: true, n: 0, note: g.note, start: g.start, state: 'pre', detail: 'TBD', tv: g.tv, key: key }; out.push(groups[k]); }
      groups[k].n++;
    });
    return out;
  }
  function matchup(g) {
    if (g.group) {
      var st = cupStage(g), alt = altDay(g);
      var title = st ? 'NBA Cup ' + st : (g.note || 'Matchup TBD');
      return '<strong>' + esc(title) + (alt && g.key ? ' (' + esc(monthDay(g.key)) + ' or ' + esc(alt) + ')' : '') + '</strong>: ' +
        g.n + ' game' + (g.n === 1 ? '' : 's') + ', teams TBD';
    }
    var live = g.state !== 'pre';
    return badge(g) + team(g.away, live, g.completed && g.away.winner) + '<br/><span class="text-xs">at</span> ' +
      team(g.home, live, g.completed && g.home.winner);
  }
  var TH = '<thead><tr class="border-b-2 border-on-surface">';
  function th(h) { return '<th class="py-2 pr-4 font-label-caps text-xs">' + h + '</th>'; }
  function td(c, last) { return '<td class="py-2 align-top' + (last ? '' : ' pr-4') + '">' + c + '</td>'; }
  function table(head, rows) {
    return '<div class="overflow-x-auto mt-md"><table class="w-full text-left border-collapse">' + TH +
      head.map(th).join('') + '</tr></thead><tbody class="text-on-surface-variant">' + rows.join('') + '</tbody></table></div>';
  }
  function row(cells) {
    return '<tr class="border-b border-on-surface-variant/20">' + cells.map(function (c, i) { return td(c, i === cells.length - 1); }).join('') + '</tr>';
  }
  function sortGames(gs) { return gs.slice().sort(function (a, b) { return new Date(a.start) - new Date(b.start); }); }
  // Today: status/time, matchup with live scores, TV
  function todayTable(gs, key) {
    if (!gs.length) return '<p>No NBA games are scheduled today.</p>';
    var live = gs.filter(function (g) { return g.state === 'in'; }).length;
    var done = gs.filter(function (g) { return g.state === 'post'; }).length;
    var lead = '<p><strong>' + gs.length + ' NBA game' + (gs.length === 1 ? '' : 's') + ' today.</strong> ' +
      (live ? live + ' in progress now. ' : '') + (done ? done + ' final. ' : '') +
      'All times Eastern; scores update live while this page is open.</p>';
    return lead + table(['Time / Status', 'Matchup', 'TV'], collapse(sortGames(gs), key).map(function (g) { return row([status(g), matchup(g), esc(g.tv)]); }));
  }
  function scheduleTable(gs, empty, key) {
    if (!gs.length) return '<p>' + empty + '</p>';
    return '<p>' + gs.length + ' game' + (gs.length === 1 ? '' : 's') + ' on the schedule. All times Eastern.</p>' +
      table(['Tip-off', 'Matchup', 'TV'], collapse(sortGames(gs), key).map(function (g) { return row([status(g), matchup(g), esc(g.tv)]); }));
  }
  function resultsTable(gs) {
    var fin = gs.filter(function (g) { return g.state === 'post'; });
    if (!fin.length) return '<p>No NBA games were played last night.</p>';
    return table(['Final', 'Score'], sortGames(fin).map(function (g) { return row([esc(g.detail || 'Final'), matchup(g)]); }));
  }
  // next days as one table: date, tip-off, full team names, TV
  function weekTable(days) {
    var any = days.some(function (d) { return d.games.length; });
    if (!any) return '<p>No NBA games are scheduled in the next few days.</p>';
    var alts = {};
    days.forEach(function (d) { d.games.forEach(function (g) { var a = altDay(g); if (a) alts[a] = cupStage(g) || 'NBA Cup'; }); });
    var rows = [];
    days.forEach(function (d) {
      var date = '<strong>' + esc(shortDate(d.key)) + '</strong>';
      var items = collapse(sortGames(d.games), d.key);
      if (!items.length) {
        var md = monthDay(d.key);
        rows.push(row([date, '—', 'No games scheduled' + (alts[md] ? ' (the NBA Cup ' + esc(alts[md].toLowerCase()) + ' may be played this day)' : ''), '']));
        return;
      }
      items.forEach(function (g, i) { rows.push(row([i ? '' : date, status(g), matchup(g), esc(g.tv)])); });
    });
    return table(['Date', 'Tip-off', 'Matchup', 'TV'], rows);
  }
  var api = {
    SB: SB, etKey: etKey, addDays: addDays, longDate: longDate, shortDate: shortDate, parse: parse,
    cupStage: cupStage, tipTime: tipTime, todayTable: todayTable, scheduleTable: scheduleTable, resultsTable: resultsTable, weekTable: weekTable
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  window.NBAGames = api;

  // ---- browser: keep today's table live ----
  var box = document.getElementById('games-today-table');
  if (!box || !window.fetch) return;
  var head = document.getElementById('games-today-date');
  var timer = null;
  function refresh() {
    var key = etKey(new Date());
    fetch(SB + key, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var gs = (j.events || []).map(parse);
      box.innerHTML = todayTable(gs, key);
      if (head && box.getAttribute('data-date') !== key) { head.textContent = longDate(key); box.setAttribute('data-date', key); }
      var pending = gs.some(function (g) { return g.state !== 'post'; });
      var live = gs.some(function (g) { return g.state === 'in'; });
      clearTimeout(timer);
      if (pending) timer = setTimeout(refresh, live ? 60000 : 300000);
    }).catch(function () { /* keep the static table */ });
  }
  refresh();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
})();
