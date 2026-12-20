// Builds /nba-quiz/ : daily 10-question NBA trivia quiz (game logic + question bank in /assets/nba-quiz.js) + og image.
// Rebuilt nightly by the GitHub Action so the static past-quiz links stay current (no sharp needed after the first run).
// SERP checked 2026-11-28 ("nba quiz", US): Sporcle, JetPunk, HoopGOAT, airball.gg, Yardbarker.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const URL = 'https://nba-grid.com/nba-quiz/';
const IMG = '/assets/images/nba-quiz-daily-trivia.jpg';
const ctx = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/nba-quiz.js'), 'utf8') + ';this.B=QUIZ_BANK;this.C=QUIZ_CATS;', ctx);
const BANK = ctx.B, CATS = ctx.C, N = BANK.length;

async function image() {
  if (fs.existsSync(path.join(ROOT, IMG.slice(1)))) return;
  const sharp = require('sharp');
  const W = 1280, H = 720, F = 'font-family="Arial, Helvetica, sans-serif"';
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#1c1b1b"/>`;
  s += `<text x="80" y="120" ${F} font-size="64" font-weight="700" font-style="italic" fill="#fcfcfb">NBA QUIZ</text>`;
  s += `<text x="80" y="172" ${F} font-size="28" fill="#c9c4bf">10 trivia questions a day · Easy to hard · NBA GRID</text>`;
  s += `<text x="80" y="262" ${F} font-size="36" font-weight="700" fill="#fcfcfb">Who holds the record for most career steals?</text>`;
  const opts = [['John Stockton', '#6fcf64', '#1a1c1c'], ['Michael Jordan', '#2c2a29', '#fcfcfb'], ['Chris Paul', '#2c2a29', '#fcfcfb'], ['Gary Payton', '#2c2a29', '#fcfcfb']];
  opts.forEach(([t, bg, fg], k) => {
    const x = 80 + (k % 2) * 568, y = 310 + Math.floor(k / 2) * 130;
    s += `<rect x="${x}" y="${y}" width="548" height="106" rx="16" fill="${bg}" stroke="#8a847e" stroke-width="${k ? 2 : 0}"/>`;
    s += `<text x="${x + 32}" y="${y + 66}" ${F} font-size="34" font-weight="700" fill="${fg}">${t}</text>`;
  });
  [1, 1, 0, 1, 1, 1, 0, 1, 1, 1].forEach((ok, k) => { s += `<rect x="${80 + k * 40}" y="${H - 72}" width="30" height="30" rx="5" fill="${ok ? '#6fcf64' : '#e5534b'}"/>`; });
  s += `<text x="${80 + 10 * 40 + 16}" y="${H - 46}" ${F} font-size="32" fill="#f28c28" font-weight="700">8/10</text></svg>`;
  await sharp(Buffer.from(s)).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(ROOT, IMG.slice(1)));
}

// static past-quiz links (US Eastern day numbers; the nightly Action runs after midnight ET; JS relabels in local time)
function pastList() {
  const et = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
  const today = Math.round((Date.UTC(et.getFullYear(), et.getMonth(), et.getDate()) - Date.UTC(2026, 0, 1)) / 86400000) + 1;
  const out = [];
  for (let n = today - 1; n >= Math.max(1, today - 7); n--) {
    const label = new Date(Date.UTC(2026, 0, n)).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
    out.push(`<li><a href="/nba-quiz/?day=${n}#play">NBA Quiz #${String(n).padStart(3, '0')}</a> · ${label}</li>`);
  }
  return out.join('\n');
}

const title = 'NBA Quiz: Free Daily NBA Trivia Questions | NBA GRID';
const h1 = 'NBA Quiz: Today\'s 10 NBA Trivia Questions';
const desc = 'Take today\'s free NBA quiz: 10 trivia questions from easy to hard, with every answer explained. Keep your streak, share your score or play by category.';
// sample questions for readers and search engines; kept OUT of the playable bank so they don't spoil it
const sample = [
  ['How many teams are in the NBA?', '30. There are 15 teams in the Eastern Conference and 15 in the Western Conference.'],
  ['Which team has won the most NBA championships?', 'The Boston Celtics, with 18. Their 2024 title broke a tie with the Los Angeles Lakers, who have 17.'],
  ['Who is the NBA\'s all-time leading scorer?', 'LeBron James. He passed Kareem Abdul-Jabbar\'s record of 38,387 points on Feb. 7, 2023.'],
  ['Who was the first player to score 40,000 career points?', 'LeBron James, on March 2, 2024, against the Denver Nuggets.'],
  ['Who scored 100 points in an NBA game?', 'Wilt Chamberlain, for the Philadelphia Warriors against the New York Knicks on March 2, 1962.'],
  ['Who has the most career assists in NBA history?', 'John Stockton, with 15,806, all with the Utah Jazz.'],
  ['Who has won the most MVP awards?', 'Kareem Abdul-Jabbar, with six. Michael Jordan and Bill Russell won five each.'],
  ['Which team has the best regular-season record ever?', 'The 2015-16 Golden State Warriors, at 73-9. They lost the Finals to Cleveland that season.'],
  ['Who was the No. 1 pick in the 2003 NBA Draft?', 'LeBron James, taken by the Cleveland Cavaliers out of St. Vincent-St. Mary High School in Akron, Ohio.'],
  ['What did the Seattle SuperSonics become?', 'The Oklahoma City Thunder. The team moved to Oklahoma City in 2008 and won the 2025 championship.'],
];
const faqs = [
  ['Is the NBA quiz free?', 'Yes. The NBA quiz on NBA GRID is free to play in your browser, with no account, no app and no sign-up.'],
  ['How many questions are in the daily NBA quiz?', 'Ten multiple-choice questions: three easy, four medium and three hard, in that order. Every answer comes with a short explanation.'],
  ['When does a new NBA quiz come out?', 'A new quiz unlocks every day at midnight in your own time zone, based on the date on your device.'],
  ['How hard is the NBA quiz?', 'Each daily quiz starts easy and gets harder. The easy questions cover recent MVPs and champions most fans know; the hard ones go deep into records, draft history and franchise history.'],
  ['Where do the NBA quiz questions come from?', `NBA GRID writes every question. We use stable historical facts, like awards, titles, draft picks and records, and check them against Basketball-Reference and NBA.com. The bank has ${N} questions in six categories.`],
  ['Can I play the NBA quiz by category?', `Yes. Pick MVPs & Awards, Champions & Finals, NBA Draft, Records & Stats, Teams & History or Legends & Nicknames to get 10 questions from that category. Category games don't count toward your streak.`],
  ['Can I play past NBA quizzes?', 'Yes. The Past Quizzes list on this page links to the last seven days. Past quizzes don\'t count toward your streak.'],
];
const H2 = (t, id) => `<h2${id ? ` id="${id}"` : ''} class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">${t}</h2>`;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const int = (href, txt) => `<a href="${href}" class="text-primary underline">${txt}</a>`;
const ext = (href, txt) => `<a href="${href}" class="text-primary underline" rel="noopener" target="_blank">${txt}</a>`;
const count = c => BANK.filter(q => q[0] === c).length;
const catBtns = Object.entries(CATS).map(([k, v]) => `<button type="button" class="cat-pill" data-quiz-cat="${k}">${esc(v)} (${count(k)})</button>`).join('\n');

const game = `<section id="play" class="mb-lg">
<div class="daily-grid-shell relative overflow-hidden rounded-3xl p-md md:p-lg">
<div class="daily-grid-glow"></div>
<div id="quiz-app" class="relative">
<noscript><p>Turn on JavaScript to play the NBA quiz. Meanwhile, try the NBA trivia questions and answers below.</p></noscript>
</div>
</div>
</section>`;

const body = `
${H2('How to Play the NBA Quiz', 'how-to-play')}
<ul class="list-disc pl-lg space-y-2 text-on-surface-variant">
<li><strong>Answer 10 questions.</strong> Each one has four options and one correct answer.</li>
<li><strong>It gets harder as you go:</strong> three easy, four medium and three hard questions.</li>
<li><strong>Every answer is explained,</strong> so you learn something even when you miss.</li>
<li><strong>Share your score</strong> as a row of 🟩 and 🟥, with no spoilers.</li>
<li><strong>Come back tomorrow</strong> to keep your daily streak going. A new quiz unlocks at midnight your time.</li>
</ul>

${H2('Play NBA Trivia by Category')}
<p>Want more than today's 10? Pick a category for 10 questions from that part of NBA history. Category games don't affect your streak.</p>
<div class="quiz-cats">
${catBtns}
</div>
<ul class="list-disc pl-lg space-y-2 text-on-surface-variant mt-md">
<li><strong>MVPs & Awards:</strong> MVP winners, Rookie of the Year, Defensive Player of the Year, Sixth Man and the NBA Cup.</li>
<li><strong>Champions & Finals:</strong> title teams, Finals MVPs and the series that defined each era.</li>
<li><strong>NBA Draft:</strong> No. 1 picks, famous draft-night trades and the stars who went late.</li>
<li><strong>Records & Stats:</strong> career leaders, single-game records and the best and worst seasons ever.</li>
<li><strong>Teams & History:</strong> relocations, old team names, expansion teams, rules and mascots.</li>
<li><strong>Legends & Nicknames:</strong> "The Mailman," "The Dream," colleges, countries and the Dream Team.</li>
</ul>

${H2('NBA Trivia Questions and Answers')}
<p>Here are 10 classic NBA trivia questions with the answers. None of them are in the playable quiz above, so reading them won't spoil it.</p>
<div class="space-y-md mt-sm">
${sample.map(([q, a], k) => `<div><h3 class="font-headline-md text-[18px] mb-1">${k + 1}. ${esc(q)}</h3><p class="text-on-surface-variant"><strong>Answer:</strong> ${esc(a)}</p></div>`).join('\n')}
</div>

${H2('How We Write the Questions')}
<p>Every question in the NBA GRID quiz is written by our editors, not pulled from user submissions. We stick to facts that don't change, like award winners, championships, draft picks, franchise moves and records that are settled, and check each one against ${ext('https://www.basketball-reference.com/', 'Basketball-Reference')} and ${ext('https://www.nba.com/', 'NBA.com')}. We avoid "current roster" questions that go out of date during the season. The bank has ${N} questions right now, and we add new ones regularly.</p>

${H2('Past NBA Quizzes', 'past')}
<p>Missed a day? Replay any of the last seven quizzes. Past quizzes don't count toward your streak.</p>
<ul id="quiz-past" class="list-disc pl-lg space-y-1 text-on-surface-variant">
${pastList()}
</ul>

${H2('Frequently Asked Questions')}
<div class="space-y-md mt-sm">
${faqs.map(([q, a]) => `<div><h3 class="font-headline-md text-[18px] mb-1">${esc(q)}</h3><p class="text-on-surface-variant">${esc(a)}</p></div>`).join('\n')}
</div>

${H2('More NBA Games')}
<ul class="list-disc pl-lg space-y-2 text-on-surface-variant">
<li>${int('/nba-connections/#play', 'NBA Connections')}: sort 16 NBA names into four groups of four. New puzzle daily.</li>
<li>${int('/blog/nba-immaculate-grid/#play', 'NBA 3x3 Grid (Immaculate Grid basketball)')}: name a player for every team, award and stat square.</li>
<li>${int('/blog/nba-immaculate-grid/#how-to-play', 'How to play NBA Immaculate Grid')}: step-by-step rules for the daily 3x3 grid, plus strategy for going immaculate.</li>
<li>${int('/nba-puzzles/', 'All NBA puzzles')}: every NBA GRID game in one place.</li>
<li>${int('/basketball-quiz/#play', 'Basketball Quiz')}: general basketball questions on rules, the court, history, college hoops and the Olympics.</li>
</ul>`;

// ---------- assemble from the luka weight page ----------
const tpl = fs.readFileSync(path.join(ROOT, 'blog/luka-doncic-weight/index.html'), 'utf8').replace(/\.\.\/\.\.\//g, '../');
const q = s => s.replace(/"/g, '&quot;');
let head = tpl.slice(0, tpl.indexOf('<script type="application/ld+json">'))
  .replace(/blog\/luka-doncic-weight\//g, 'nba-quiz/')
  .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
  .replace(/(name="description" content=")[^"]*/, (m, x) => x + q(desc))
  .replace(/(property="og:title" content=")[^"]*/, (m, x) => x + q(title))
  .replace(/(property="og:description" content=")[^"]*/, (m, x) => x + q(desc))
  .replace(/(name="twitter:title" content=")[^"]*/, (m, x) => x + q(title))
  .replace(/(name="twitter:description" content=")[^"]*/, (m, x) => x + q(desc))
  .replace('property="og:type" content="article"', 'property="og:type" content="website"')
  .replace(/assets\/images\/luka-doncic-weight-chart\.jpg/g, IMG.slice(1));
if (/luka|doncic|weigh/i.test(head)) throw new Error('template leftovers in head: ' + head.match(/.*(luka|doncic|weigh).*/i)[0]);
const org = { '@type': 'Organization', name: 'NBA GRID', url: 'https://nba-grid.com', logo: { '@type': 'ImageObject', url: 'https://nba-grid.com/assets/nba-grid-logo.png', width: 512, height: 512 } };
const ld = [
  { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'NBA Quiz', alternateName: 'NBA GRID Daily NBA Trivia', url: URL, description: desc, image: `https://nba-grid.com${IMG}`, inLanguage: 'en-US', applicationCategory: 'GameApplication', genre: 'Trivia', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: org },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([qq, a]) => ({ '@type': 'Question', name: qq, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'NBA GRID', item: 'https://nba-grid.com' }, { '@type': 'ListItem', position: 2, name: 'NBA Quiz', item: URL }] },
].map(o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`).join('\n');
const afterLd = tpl.slice(tpl.indexOf('</head>'), tpl.indexOf('<main'));
let footer = tpl.slice(tpl.indexOf('</article>') + '</article>'.length);
const CFG = `<script>window.QUIZ_CFG = { name: 'NBA Quiz', url: '/nba-quiz/', key: 'nbaquiz', more: 'try the general <a href="/basketball-quiz/#play">Basketball Quiz</a> or today\\'s <a href="/nba-connections/#play">NBA Connections</a>' };</script>`;
footer = footer.replace('<script src="../script.js"></script>', `<script src="../script.js"></script>\n${CFG}\n<script src="../assets/nba-quiz.js"></script>\n<script src="../assets/quiz-engine.js"></script>`);
if (!footer.includes('nba-quiz.js')) throw new Error('quiz script tag not added');
const main = `<main class="max-w-container-max mx-auto px-grid-margin py-md">
<div class="mb-md font-label-caps text-xs text-on-surface-variant">
<a href="/" class="hover:text-primary transition-colors">HOME</a><span class="mx-1">/</span><span class="text-primary">NBA QUIZ</span>
</div>
<header class="mb-md">
<h1 class="font-display-lg text-headline-lg-mobile md:text-headline-lg uppercase italic tracking-tighter">${h1}</h1>
<p class="text-on-surface-variant text-body-md mt-xs">Ten free NBA trivia questions every day, from easy to hard, with every answer explained. No sign-up.</p>
</header>
${game}
<article class="editorial-article">
<div class="prose-article text-body-lg text-on-surface space-y-md">
${body}
</div>
</article>
`;
const html = head + ld + '\n' + afterLd + main + footer;
(async () => {
  await image();
  fs.mkdirSync(path.join(ROOT, 'nba-quiz'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'nba-quiz', 'index.html'), html);
  const words = body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  console.log('questions', N, '| words', words, '| title', title.length, '| desc', desc.length);
})();
