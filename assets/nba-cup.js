/*
 * 2026 NBA Cup knockout bracket for /blog/nba-cup-bracket-2026/. Needs assets/nba-games.js (window.NBAGames
 * in the browser, require() in Node). scripts/nba-cup/build.js renders it nightly; in the browser it
 * re-renders from ESPN's scoreboard so results show up as soon as games end.
 */
(function () {
  var G = typeof module !== 'undefined' && module.exports ? require('./nba-games.js') : window.NBAGames;
  // seeds from NBA.com's 2026 bracket (4 = wild card)
  var SEEDS = {
    West: [['Dallas Mavericks', 1], ['Portland Trail Blazers', 2], ['Memphis Grizzlies', 3], ['San Antonio Spurs', 4]],
    East: [['Detroit Pistons', 1], ['Atlanta Hawks', 2], ['Philadelphia 76ers', 3], ['Boston Celtics', 4]]
  };
  var DATES = ['20261204', '20261205', '20261208', '20261209', '20261211'];
  var FINAL_INFO = 'Fri., Dec. 11 · 8:00 PM ET · Hinkle Fieldhouse, Indianapolis · Prime Video';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function seedOf(name) {
    for (var c in SEEDS) for (var i = 0; i < 4; i++) if (SEEDS[c][i][0] === name) return SEEDS[c][i][1];
    return '';
  }
  function short(name) { return /Trail Blazers$/.test(name) ? 'Trail Blazers' : name.split(' ').slice(-1)[0]; }
  function findGame(games, a, b, stage) {
    return games.filter(function (g) {
      if (stage && G.cupStage(g).indexOf(stage) !== 0) return false;
      var n = [g.home.name, g.away.name];
      return n.indexOf(a) >= 0 && (b ? n.indexOf(b) >= 0 : true);
    })[0] || null;
  }
  function winner(g) { return g && g.completed ? (g.home.winner ? g.home.name : g.away.name) : null; }
  function when(g) {
    var d = new Date(g.start);
    var day = d.toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric' });
    return day + ' · ' + (/TBD/i.test(g.detail) ? 'time TBD' : G.tipTime(g.start));
  }
  // one match: two team lines + a footer (result, live status or date/venue/TV)
  function box(label, a, b, g, fallback) {
    function line(name, placeholder) {
      if (!name) return '<div class="cup-team cup-tbd">' + esc(placeholder) + '</div>';
      var t = g ? (g.home.name === name ? g.home : g.away) : null;
      var won = g && g.completed && t && t.winner, lost = g && g.completed && t && !t.winner;
      var score = g && g.state !== 'pre' && t ? '<span class="cup-score">' + esc(t.score) + '</span>' : '';
      return '<div class="cup-team' + (won ? ' cup-won' : '') + (lost ? ' cup-lost' : '') + '"><span class="cup-seed">' + seedOf(name) + '</span><span class="cup-name">' + esc(short(name)) + '</span>' + score + '</div>';
    }
    var foot;
    if (g && g.completed) foot = 'Final' + (/OT/.test(g.detail) ? '/OT' : '') + ' · ' + esc(g.venue || '');
    else if (g && g.state === 'in') foot = '<strong class="text-primary">LIVE</strong> ' + esc(g.detail);
    else if (g && g.away.abbr !== 'TBD') foot = esc(when(g)) + (g.venue ? ' · ' + esc(g.venue) : '') + ' · ' + esc(g.tv);
    else foot = esc(fallback);
    return '<div class="cup-match"><div class="cup-label">' + esc(label) + '</div>' + line(a[0], a[1]) + line(b[0], b[1]) + '<div class="cup-foot">' + foot + '</div></div>';
  }
  function model(games) {
    var m = {};
    ['West', 'East'].forEach(function (c) {
      var s = SEEDS[c];
      var q1 = findGame(games, s[0][0], s[3][0], 'Quarter'), q2 = findGame(games, s[1][0], s[2][0], 'Quarter');
      var w1 = winner(q1), w2 = winner(q2);
      var semi = w1 && w2 ? findGame(games, w1, w2, 'Semi') : null;
      m[c] = { s: s, q1: q1, q2: q2, w1: w1, w2: w2, semi: semi, champ: winner(semi) };
    });
    var finals = games.filter(function (g) { return /NBA Cup Championship/i.test(g.note); });
    var fin = m.West.champ && m.East.champ ? findGame(finals, m.West.champ, m.East.champ) : null;
    m.final = fin; m.champion = winner(fin);
    return m;
  }
  function render(games) {
    var m = model(games), out = '';
    function conf(c) {
      var x = m[c], s = x.s;
      return '<div class="cup-conf cup-' + c.toLowerCase() + '"><div class="cup-conf-name">' + c + '</div>' +
        '<div class="cup-round cup-qf"><div class="cup-round-name">Quarterfinals</div>' +
        box('No. 1 vs. No. 4 (wild card)', [s[0][0]], [s[3][0]], x.q1, '') +
        box('No. 2 vs. No. 3', [s[1][0]], [s[2][0]], x.q2, '') + '</div>' +
        '<div class="cup-round cup-sf"><div class="cup-round-name">' + c + ' Semifinal</div>' +
        box('Higher seed hosts', [x.w1, 'Winner ' + short(s[0][0]) + '/' + short(s[3][0])], [x.w2, 'Winner ' + short(s[1][0]) + '/' + short(s[2][0])], x.semi, 'Dec. 8 · Prime Video') + '</div></div>';
    }
    out += '<div class="cup-bracket">' + conf('West') +
      '<div class="cup-final"><div class="cup-round-name">Championship</div>' +
      box('NBA Cup Final', [m.West.champ, 'West champion'], [m.East.champ, 'East champion'], m.final, FINAL_INFO) +
      (m.champion ? '<div class="cup-champ">🏆 ' + esc(m.champion) + ' win the 2026 NBA Cup</div>' : '') + '</div>' +
      conf('East') + '</div>';
    return out;
  }
  // one-paragraph status for the top of the article
  function summary(games) {
    var m = model(games), done = [], semis = [], next = [];
    function beat(g) { var w = g.home.winner ? g.home : g.away, l = g.home.winner ? g.away : g.home; return 'the ' + short(w.name) + ' beat the ' + short(l.name) + ' ' + w.score + '-' + l.score + (/OT/.test(g.detail) ? ' in overtime' : '') + (w.top ? ' (' + w.top.name + ' ' + w.top.pts + ' points)' : ''); }
    if (m.champion) return 'The <strong>' + esc(m.champion) + '</strong> won the 2026 NBA Cup: ' + esc(beat(m.final)) + ' in the championship game at Hinkle Fieldhouse in Indianapolis.';
    ['West', 'East'].forEach(function (c) {
      var x = m[c];
      [x.q1, x.q2].forEach(function (g) {
        if (!g) return;
        if (g.completed) done.push(beat(g));
        else next.push([g.start, short(g.away.name) + ' at ' + short(g.home.name) + ' (' + when(g) + ')']);
      });
      if (x.semi && !x.semi.completed) next.push([x.semi.start, c + ' semifinal: ' + short(x.semi.away.name) + ' at ' + short(x.semi.home.name) + (x.semi.state === 'in' ? ' (live now)' : ' (' + when(x.semi) + ')')]);
      if (x.semi && x.semi.completed) semis.push('in the ' + c + ', ' + beat(x.semi));
    });
    var s = '';
    if (semis.length) s += 'Semifinal result' + (semis.length > 1 ? 's' : '') + ': ' + semis.join('; ') + '. ' + (done.length ? 'Quarterfinals: ' + done.join('; ') + '. ' : '');
    else if (done.length) s += 'So far in the knockout round, ' + done.join('; ') + '. ';
    if (next.length) s += 'Next: ' + next.sort(function (a, b) { return new Date(a[0]) - new Date(b[0]); }).map(function (n) { return n[1]; }).join('; ') + '. ';
    if (m.West.champ && m.East.champ && !m.champion) s += 'Next: the final, ' + short(m.West.champ) + ' vs. ' + short(m.East.champ) + (m.final && m.final.state === 'in' ? ' (live now)' : '') + ', ' + esc(FINAL_INFO.replace(/ · /g, ', ')) + '.';
    return esc(s).replace(/&amp;/g, '&');
  }
  function fetchAll() {
    return Promise.all(DATES.map(function (d) {
      return fetch(G.SB + d, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { return (j.events || []).map(G.parse); });
    })).then(function (a) { return [].concat.apply([], a); });
  }
  var api = { DATES: DATES, SEEDS: SEEDS, render: render, summary: summary, model: model };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  var el = document.getElementById('cup-bracket'), sum = document.getElementById('cup-summary');
  if (!el || !window.fetch || !G) return;
  function refresh() {
    fetchAll().then(function (games) {
      el.innerHTML = render(games);
      if (sum) sum.innerHTML = summary(games);
      var live = games.some(function (g) { return g.state === 'in' && G.cupStage(g); });
      if (live) setTimeout(refresh, 60000);
    }).catch(function () {});
  }
  refresh();
})();
