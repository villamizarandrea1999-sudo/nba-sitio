// Shared quiz engine for /nba-quiz/ and /basketball-quiz/. Load AFTER the page's question bank
// (QUIZ_BANK, QUIZ_CATS) and after setting window.QUIZ_CFG = { name, url, key, more } (optional moreHtml replaces the
// whole "Want more?" line, e.g. for the /embed/quiz/ iframe).
(function () {
  const app = typeof document !== 'undefined' && document.getElementById('quiz-app');
  if (!app) return;
  const CFG = Object.assign({ name: 'NBA Quiz', url: '/nba-quiz/', key: 'nbaquiz', more: 'try today\'s <a href="/nba-connections/#play">NBA Connections</a>' }, window.QUIZ_CFG || {});
  const LABEL = CFG.name.toUpperCase();
  // localStorage can be blocked (e.g. inside a third-party iframe with strict privacy settings): fall back to memory
  const store = (() => { try { const k = '__nbagrid'; localStorage.setItem(k, k); localStorage.removeItem(k); return localStorage; } catch (e) { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; } })();
  const PER = { E: 3, M: 4, H: 3 }; // daily quiz: 10 questions, easy -> hard
  const now = new Date();
  const todayNo = Math.max(1, Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 0, 1)) / 86400000) + 1);
  const req = parseInt(new URLSearchParams(location.search).get('day'), 10);
  const isArchive = Number.isInteger(req) && req >= 1 && req < todayNo;
  const dayNo = isArchive ? req : todayNo;
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayKey = key(now);
  const pad = n => String(n).padStart(3, '0');
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffled(arr, r) { const a = arr.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; }
  const pool = d => QUIZ_BANK.map((q, n) => n).filter(n => QUIZ_BANK[n][1] === d);

  // daily set: rotates through each difficulty pool without repeats inside a cycle
  function dailySet(day) {
    const out = [];
    ['E', 'M', 'H'].forEach((d, di) => {
      const p = pool(d), k = PER[d], cycleLen = Math.floor(p.length / k);
      const perm = shuffled(p, rng(Math.floor((day - 1) / cycleLen) * 7919 + di * 104729 + 17));
      const s = ((day - 1) % cycleLen) * k;
      out.push(...perm.slice(s, s + k));
    });
    return out;
  }
  function categorySet(cat) {
    const order = { E: 0, M: 1, H: 2 };
    const p = QUIZ_BANK.map((q, n) => n).filter(n => QUIZ_BANK[n][0] === cat);
    return shuffled(p, Math.random).slice(0, 10).sort((a, b) => order[QUIZ_BANK[a][1]] - order[QUIZ_BANK[b][1]]);
  }

  const streak = () => {
    const s = JSON.parse(store.getItem(CFG.key + '-streak') || '{}');
    // a streak whose last day is older than yesterday is already broken: show 0, not the old number
    const y = key(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    if (s.lastPlayed && s.lastPlayed !== todayKey && s.lastPlayed !== y) s.current = 0;
    return s;
  };
  function saveStreak() {
    const s = streak();
    if (s.lastPlayed === todayKey) return s.current || 0;
    const y = key(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    const current = s.lastPlayed === y ? (s.current || 0) + 1 : 1;
    store.setItem(CFG.key + '-streak', JSON.stringify({ current, best: Math.max(current, s.best || 0), lastPlayed: todayKey }));
    return current;
  }

  let mode, set, i, score, log, label, answered, optR;
  function start(m, cat) {
    mode = m; i = 0; score = 0; log = []; answered = false;
    if (m === 'daily') { set = dailySet(dayNo); label = `${LABEL} #${pad(dayNo)}${isArchive ? ' · PAST QUIZ' : ''}`; optR = rng(dayNo * 31337); }
    else { set = categorySet(cat); label = `CATEGORY · ${QUIZ_CATS[cat].toUpperCase()}`; optR = Math.random; }
    render();
  }
  const stat = (v, l) => `<div class="daily-grid-stat"><span class="daily-grid-stat-value">${v}</span><span class="daily-grid-stat-label">${l}</span></div>`;
  function render() {
    if (i >= set.length) return finish();
    const q = QUIZ_BANK[set[i]];
    const opts = shuffled(q[3], optR);
    app.innerHTML = `<span class="font-label-caps text-primary-fixed text-[11px] tracking-widest opacity-80">${label}</span>
<div class="quiz-stats">${stat(`${i + 1}/${set.length}`, 'QUESTION')}${stat(score, 'SCORE')}${stat(streak().current || 0, 'DAY STREAK 🔥')}</div>
<div class="quiz-meta"><span class="quiz-chip quiz-d-${q[1]}">${{ E: 'EASY', M: 'MEDIUM', H: 'HARD' }[q[1]]}</span><span class="quiz-chip">${esc(QUIZ_CATS[q[0]])}</span></div>
<p class="quiz-q">${esc(q[2])}</p>
<div class="quiz-opts">${opts.map(o => `<button type="button" class="quiz-opt" data-ok="${o === q[3][0] ? 1 : 0}">${esc(o)}</button>`).join('')}</div>
<p class="quiz-why" aria-live="polite"></p>
<div class="quiz-row"><button type="button" class="daily-grid-btn-primary quiz-next" hidden>${i === set.length - 1 ? 'SEE YOUR SCORE' : 'NEXT QUESTION'}</button></div>`;
    answered = false;
    app.querySelectorAll('.quiz-opt').forEach(b => b.addEventListener('click', () => pick(b, q)));
    app.querySelector('.quiz-next').addEventListener('click', () => { i++; render(); });
  }
  function pick(b, q) {
    if (answered) return;
    answered = true;
    const ok = b.dataset.ok === '1';
    if (ok) score++;
    log.push(ok);
    app.querySelectorAll('.quiz-opt').forEach(x => { x.disabled = true; if (x.dataset.ok === '1') x.classList.add('is-right'); });
    if (!ok) b.classList.add('is-wrong');
    app.querySelector('.quiz-why').innerHTML = `<strong>${ok ? 'Correct!' : `The answer is ${esc(q[3][0])}.`}</strong> ${esc(q[4])}`;
    app.querySelectorAll('.daily-grid-stat-value')[1].textContent = score;
    const n = app.querySelector('.quiz-next'); n.hidden = false; n.focus({ preventScroll: true });
  }
  const emoji = () => log.map(x => (x ? '🟩' : '🟥')).join('');
  function shareText() {
    const head = mode === 'daily' ? `${CFG.name} #${pad(dayNo)}` : `${CFG.name} · ${QUIZ_CATS[QUIZ_BANK[set[0]][0]]}`;
    return `${head}: ${score}/${set.length}\n${emoji()}\nnba-grid.com${CFG.url}`;
  }
  function finish(alreadyDone) {
    let st = streak().current || 0;
    if (mode === 'daily' && !isArchive && !alreadyDone) {
      if (!store.getItem(CFG.key + '-day-' + dayNo)) store.setItem(CFG.key + '-day-' + dayNo, JSON.stringify({ score, log }));
      st = saveStreak();
    }
    const msg = score === set.length ? 'Perfect score. Hall of Fame stuff.' : score >= 8 ? 'All-NBA level.' : score >= 5 ? 'Solid rotation player.' : 'Rough night. Run it back tomorrow.';
    app.innerHTML = `<span class="font-label-caps text-primary-fixed text-[11px] tracking-widest opacity-80">${label}</span>
<p class="quiz-final">${score}/${set.length}</p>
<p class="quiz-emoji">${emoji()}</p>
<p class="quiz-msg">${msg}${mode === 'daily' && !isArchive ? ` Day streak: ${st} 🔥` : ''}</p>
<div class="quiz-row"><button type="button" class="daily-grid-btn-primary quiz-share">SHARE RESULT</button>
<button type="button" class="daily-grid-btn-ghost quiz-again">${mode === 'daily' ? 'PLAY AGAIN' : 'NEW QUESTIONS'}</button></div>
<p class="quiz-status" aria-live="polite"></p>
<p class="quiz-more">${CFG.moreHtml || `Want more? Pick a category below, replay a past quiz, or ${CFG.more}.`}</p>`;
    app.querySelector('.quiz-share').addEventListener('click', () => {
      const t = shareText();
      if (navigator.clipboard) navigator.clipboard.writeText(t).catch(() => {});
      if (navigator.share) navigator.share({ text: t }).catch(() => {});
      app.querySelector('.quiz-status').textContent = 'RESULT COPIED. SHARE IT!';
    });
    app.querySelector('.quiz-again').addEventListener('click', () => start(mode, mode === 'daily' ? null : QUIZ_BANK[set[0]][0]));
  }

  document.querySelectorAll('[data-quiz-cat]').forEach(b => b.addEventListener('click', () => {
    start('cat', b.dataset.quizCat);
    document.getElementById('play').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  const past = document.getElementById('quiz-past'); // relabel past quizzes with the player's local dates
  if (past) {
    const items = isArchive ? [`<li><a href="${CFG.url}#play">Back to today's quiz</a></li>`] : [];
    for (let n = todayNo - 1; n >= Math.max(1, todayNo - 7); n--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (todayNo - n));
      items.push(`<li><a href="${CFG.url}?day=${n}#play">${CFG.name} #${pad(n)}</a> · ${d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</li>`);
    }
    past.innerHTML = items.join('');
  }
  const done = !isArchive && JSON.parse(store.getItem(CFG.key + '-day-' + dayNo) || 'null');
  if (done) { mode = 'daily'; set = dailySet(dayNo); score = done.score; log = done.log; label = `${LABEL} #${pad(dayNo)} · PLAYED TODAY`; finish(true); }
  else start('daily');
})();
