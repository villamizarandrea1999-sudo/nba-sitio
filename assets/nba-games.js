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
      rec: ((t.records || [])[0] || {}).summary || '', winner: !!t.winner
    };
  }
  function parse(ev) {
    var c = ev.competitions[0], st = ev.status.type;
    var home = c.competitors.filter(function (t) { return t.homeAway === 'home'; })[0];
    var away = c.competitors.filter(function (t) { return t.homeAway === 'away'; })[0];
    var nat = [];
    (c.broadcasts || []).forEach(function (b) { if (b.market === 'national') nat = nat.concat(b.names || []); });
    return {
      id: ev.id, note: ((c.notes || [])[0] || {}).headline || '', start: ev.date, state: st.state, completed: !!st.completed, detail: st.shortDetail || '',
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
  function tbd(g) { return g.away.abbr === 'TBD' && g.home.abbr === 'TBD'; }
  function matchup(g) {
    if (tbd(g)) return esc(g.note || 'Matchup TBD') + ' <span class="text-xs">(teams TBD)</span>';
    var live = g.state !== 'pre';
    return team(g.away, live, g.completed && g.away.winner) + '<br/><span class="text-xs">at</span> ' +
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
  function todayTable(gs) {
    if (!gs.length) return '<p>No NBA games are scheduled today.</p>';
    var live = gs.filter(function (g) { return g.state === 'in'; }).length;
    var done = gs.filter(function (g) { return g.state === 'post'; }).length;
    var lead = '<p><strong>' + gs.length + ' NBA game' + (gs.length === 1 ? '' : 's') + ' today.</strong> ' +
      (live ? live + ' in progress now. ' : '') + (done ? done + ' final. ' : '') +
      'All times Eastern; scores update live while this page is open.</p>';
    return lead + table(['Time / Status', 'Matchup', 'TV'], sortGames(gs).map(function (g) { return row([status(g), matchup(g), esc(g.tv)]); }));
  }
  function scheduleTable(gs, empty) {
    if (!gs.length) return '<p>' + empty + '</p>';
    return '<p>' + gs.length + ' game' + (gs.length === 1 ? '' : 's') + ' on the schedule. All times Eastern.</p>' +
      table(['Tip-off', 'Matchup', 'TV'], sortGames(gs).map(function (g) { return row([status(g), matchup(g), esc(g.tv)]); }));
  }
  function resultsTable(gs) {
    var fin = gs.filter(function (g) { return g.state === 'post'; });
    if (!fin.length) return '<p>No NBA games were played last night.</p>';
    return table(['Final', 'Score'], sortGames(fin).map(function (g) { return row([esc(g.detail || 'Final'), matchup(g)]); }));
  }
  function weekList(days) {
    var any = days.some(function (d) { return d.games.length; });
    if (!any) return '<p>No NBA games are scheduled in the next few days.</p>';
    return '<ul class="list-disc pl-6 space-y-1">' + days.map(function (d) {
      var gs = sortGames(d.games);
      return '<li><strong>' + shortDate(d.key) + '</strong> (' + gs.length + ' game' + (gs.length === 1 ? '' : 's') + '): ' +
        (gs.length ? gs.map(function (g) { return (tbd(g) ? esc(g.note || 'TBD') : esc(g.away.abbr) + ' at ' + esc(g.home.abbr)) + (g.tv.indexOf('Local') === 0 ? '' : ' (' + esc(g.tv) + ')'); }).join(', ') : 'no games') + '</li>';
    }).join('') + '</ul>';
  }
  var api = {
    SB: SB, etKey: etKey, addDays: addDays, longDate: longDate, shortDate: shortDate, parse: parse,
    todayTable: todayTable, scheduleTable: scheduleTable, resultsTable: resultsTable, weekList: weekList
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---- browser: keep today's table live ----
  var box = document.getElementById('games-today-table');
  if (!box || !window.fetch) return;
  var head = document.getElementById('games-today-date');
  var timer = null;
  function refresh() {
    var key = etKey(new Date());
    fetch(SB + key, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var gs = (j.events || []).map(parse);
      box.innerHTML = todayTable(gs);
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
