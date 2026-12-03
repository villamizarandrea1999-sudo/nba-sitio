// Builds /basketball-quiz/ : daily 10-question GENERAL basketball quiz (rules, court, history, terms, college,
// Olympics/FIBA/WNBA). Bank: /assets/basketball-quiz.js. Engine: /assets/quiz-engine.js (shared with /nba-quiz/).
// Kept distinct from /nba-quiz/ (NBA-only trivia) so the two pages target different intents; they link to each other.
// SERP checked 2026-11-29 ("basketball quiz", US): Sporcle, JetPunk, PGC Basketball IQ Quiz, airball.gg, Britannica.
// Rebuilt nightly by the GitHub Action so the static past-quiz links stay current (no sharp needed after the first run).
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const SLUG = 'basketball-quiz', URL = `https://nba-grid.com/${SLUG}/`;
const IMG = '/assets/images/basketball-quiz-rules-history.jpg';
const ctx = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/basketball-quiz.js'), 'utf8') + ';this.B=QUIZ_BANK;this.C=QUIZ_CATS;', ctx);
const BANK = ctx.B, CATS = ctx.C, N = BANK.length;

async function image() {
  if (fs.existsSync(path.join(ROOT, IMG.slice(1)))) return;
  const sharp = require('sharp');
  const W = 1280, H = 720, F = 'font-family="Arial, Helvetica, sans-serif"';
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#1c1b1b"/>`;
  s += `<text x="80" y="120" ${F} font-size="64" font-weight="700" font-style="italic" fill="#fcfcfb">BASKETBALL QUIZ</text>`;
  s += `<text x="80" y="172" ${F} font-size="28" fill="#c9c4bf">Rules · Court · History · College · Olympics · WNBA · NBA GRID</text>`;
  s += `<text x="80" y="262" ${F} font-size="36" font-weight="700" fill="#fcfcfb">How high is a regulation basketball rim?</text>`;
  [['10 feet', 1], ['9 feet', 0], ['11 feet', 0], ['12 feet', 0]].forEach(([t, ok], k) => {
    const x = 80 + (k % 2) * 568, y = 310 + Math.floor(k / 2) * 130;
    s += `<rect x="${x}" y="${y}" width="548" height="106" rx="16" fill="${ok ? '#6fcf64' : '#2c2a29'}" stroke="#8a847e" stroke-width="${ok ? 0 : 2}"/>`;
    s += `<text x="${x + 32}" y="${y + 66}" ${F} font-size="34" font-weight="700" fill="${ok ? '#1a1c1c' : '#fcfcfb'}">${t}</text>`;
  });
  [1, 1, 1, 0, 1, 1, 1, 1, 0, 1].forEach((ok, k) => { s += `<rect x="${80 + k * 40}" y="${H - 72}" width="30" height="30" rx="5" fill="${ok ? '#6fcf64' : '#e5534b'}"/>`; });
  s += `<text x="${80 + 10 * 40 + 16}" y="${H - 46}" ${F} font-size="32" fill="#f28c28" font-weight="700">8/10</text></svg>`;
  await sharp(Buffer.from(s)).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(ROOT, IMG.slice(1)));
}

function pastList() {
  const et = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
  const today = Math.round((Date.UTC(et.getFullYear(), et.getMonth(), et.getDate()) - Date.UTC(2026, 0, 1)) / 86400000) + 1;
  const out = [];
  for (let n = today - 1; n >= Math.max(1, today - 7); n--) {
    const label = new Date(Date.UTC(2026, 0, n)).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
    out.push(`<li><a href="/${SLUG}/?day=${n}#play">Basketball Quiz #${String(n).padStart(3, '0')}</a> · ${label}</li>`);
  }
  return out.join('\n');
}

const title = 'Basketball Quiz: Rules, History & Basketball IQ Questions';
const h1 = 'Basketball Quiz: Test Your Basketball IQ';
const desc = 'Free basketball quiz: 10 questions a day on the rules, the court, history, college hoops, the Olympics and the WNBA, with every answer explained.';
// sample questions shown as text; kept OUT of the playable bank so they don't spoil it
const sample = [
  ['How many players are on a basketball team?', 'Five per team are on the court at once. An NBA team can carry up to 15 players on standard contracts plus three on two-way deals. See exactly how many players every NBA team has in our <a href="/blog/how-many-nba-players-are-there/" class="text-primary underline">NBA roster count by team</a>.'],
  ['How long is a basketball game?', 'It depends on the level. NBA games are 48 minutes (four 12-minute quarters). WNBA and FIBA games, including the Olympics, are 40 minutes (four 10-minute quarters). NCAA men\'s games are 40 minutes in two 20-minute halves.'],
  ['What are the five positions in basketball?', 'Point guard (1), shooting guard (2), small forward (3), power forward (4) and center (5). Many teams now play "positionless" lineups, but the numbers are still used to describe roles.'],
  ['How many points is a dunk worth?', 'Two points, the same as any other basket made from inside the three-point line.'],
  ['What is a jump ball?', 'The referee tosses the ball up between two opposing players, who try to tap it to a teammate. It starts the game at center court and, in the NBA, settles held-ball situations.'],
  ['What is a technical foul?', 'A foul for unsportsmanlike conduct or certain administrative violations, like arguing with a referee or hanging on the rim. The other team gets a free throw.'],
  ['What is the difference between a block and a charge?', 'If the defender is still moving or isn\'t set when contact happens, it\'s a blocking foul on the defense. If the defender has established position outside the restricted area first, it\'s a charge, an offensive foul.'],
  ['What is a fast break?', 'An attack in which the offense pushes the ball up the court quickly, before the defense can get back and set up.'],
  ['What is "the paint"?', 'The painted rectangle between the baseline and the free-throw line, also called the lane or the key. Offensive players can\'t stay in it for more than three seconds at a time.'],
  ['Who adapted basketball for women?', 'Senda Berenson, a physical education teacher at Smith College, adapted Naismith\'s rules for women in 1892, the year after the game was invented.'],
];
const faqs = [
  ['Is this basketball quiz free?', 'Yes. The basketball quiz on NBA GRID is free to play in your browser, with no account, no app and no sign-up.'],
  ['How many questions are in the basketball quiz?', 'Ten multiple-choice questions a day: three easy, four medium and three hard. Every answer comes with a short explanation.'],
  ['What topics does the basketball quiz cover?', 'Rules and violations, the court and equipment, the history of the game, basketball terms and positions, college basketball and March Madness, and the Olympics, FIBA and the WNBA.'],
  ['Is this a basketball IQ test?', 'It tests how well you know the game: the rules, the terms and the history behind it. Your score out of 10 is a fun measure of your basketball IQ, not a scientific one.'],
  ['How is the Basketball Quiz different from the NBA Quiz?', 'The Basketball Quiz covers the whole sport, from Naismith\'s peach baskets to FIBA and college rules. The NBA Quiz is only about the NBA: its MVPs, champions, draft, records and teams.'],
  ['When does a new basketball quiz come out?', 'A new quiz unlocks every day at midnight in your own time zone. You can also play by category any time, or replay the last seven days.'],
  ['Is the basketball quiz good for kids?', 'Yes. The easy questions cover the basic rules and terms, so it works for young players and new fans, and the explanations teach the answer either way.'],
];
const H2 = (t, id) => `<h2${id ? ` id="${id}"` : ''} class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">${t}</h2>`;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const strip = s => s.replace(/<[^>]+>/g, '');
const int = (href, txt) => `<a href="${href}" class="text-primary underline">${txt}</a>`;
const ext = (href, txt) => `<a href="${href}" class="text-primary underline" rel="noopener" target="_blank">${txt}</a>`;
const count = c => BANK.filter(q => q[0] === c).length;
const catBtns = Object.entries(CATS).map(([k, v]) => `<button type="button" class="cat-pill" data-quiz-cat="${k}">${esc(v)} (${count(k)})</button>`).join('\n');

const game = `<section id="play" class="mb-lg">
<div class="daily-grid-shell relative overflow-hidden rounded-3xl p-md md:p-lg">
<div class="daily-grid-glow"></div>
<div id="quiz-app" class="relative">
<noscript><p>Turn on JavaScript to play the basketball quiz. Meanwhile, try the basketball trivia questions and answers below.</p></noscript>
</div>
</div>
</section>`;

const body = `
${H2('How to Play the Basketball Quiz', 'how-to-play')}
<ul class="list-disc pl-lg space-y-2 text-on-surface-variant">
<li><strong>Answer 10 questions.</strong> Each one has four options and one correct answer.</li>
<li><strong>It gets harder as you go:</strong> three easy, four medium and three hard questions.</li>
<li><strong>Every answer is explained,</strong> including how the rules differ between the NBA, college and FIBA.</li>
<li><strong>Share your score</strong> as a row of 🟩 and 🟥, with no spoilers.</li>
<li><strong>Come back tomorrow</strong> for a new quiz and keep your daily streak going.</li>
</ul>

${H2('Basketball Quiz Categories')}
<p>Pick a category for 10 questions on one part of the game. Category games don't affect your streak.</p>
<div class="quiz-cats">
${catBtns}
</div>
<ul class="list-disc pl-lg space-y-2 text-on-surface-variant mt-md">
<li><strong>Rules & Violations:</strong> fouls, traveling, the shot clock, three seconds in the lane and goaltending.</li>
<li><strong>Court & Equipment:</strong> rim height, court size, the three-point line and ball sizes.</li>
<li><strong>Origins & History:</strong> James Naismith, the first game in 1891 and the moments that shaped the sport.</li>
<li><strong>Terms & Positions:</strong> pick and roll, and-one, box out, the Euro step and the five positions.</li>
<li><strong>College & March Madness:</strong> the NCAA tournament, the Final Four and college basketball's great coaches.</li>
<li><strong>Olympics, FIBA & WNBA:</strong> Olympic champions, the FIBA World Cup and WNBA history.</li>
</ul>

${H2('What Your Score Says About Your Basketball IQ')}
<ul class="list-disc pl-lg space-y-2 text-on-surface-variant">
<li><strong>10/10:</strong> You could referee the game. Perfect scores are rare because the last three questions are hard on purpose.</li>
<li><strong>8-9:</strong> High basketball IQ. You know the rules and the history, not just the highlights.</li>
<li><strong>5-7:</strong> A solid fan. Try the Rules & Violations category to close the gaps.</li>
<li><strong>0-4:</strong> Everyone starts somewhere. Read the explanations and run it back tomorrow.</li>
</ul>

${H2('Basketball Trivia Questions and Answers')}
<p>Here are 10 common basketball questions with the answers. None of them are in the playable quiz above, so reading them won't spoil it.</p>
<div class="space-y-md mt-sm">
${sample.map(([q, a], k) => `<div><h3 class="font-headline-md text-[18px] mb-1">${k + 1}. ${esc(q)}</h3><p class="text-on-surface-variant"><strong>Answer:</strong> ${a}</p></div>`).join('\n')}
</div>

${H2('How We Write the Questions')}
<p>NBA GRID's editors write every question. We stick to facts that don't change, like rule specifics, court dimensions, history and championships, and check them against official and reference sources such as the ${ext('https://official.nba.com/', 'official NBA rulebook')}, ${ext('https://www.fiba.basketball/', 'FIBA')}, the ${ext('https://www.hoophall.com/', 'Naismith Basketball Hall of Fame')} and ${ext('https://www.sports-reference.com/', 'Sports Reference')}. When the NBA, college and FIBA rules differ, the question says which one it means. The bank has ${N} questions right now, and we add more regularly.</p>

${H2('Past Basketball Quizzes', 'past')}
<p>Missed a day? Replay any of the last seven quizzes. Past quizzes don't count toward your streak.</p>
<ul id="quiz-past" class="list-disc pl-lg space-y-1 text-on-surface-variant">
${pastList()}
</ul>

${H2('Frequently Asked Questions')}
<div class="space-y-md mt-sm">
${faqs.map(([q, a]) => `<div><h3 class="font-headline-md text-[18px] mb-1">${esc(q)}</h3><p class="text-on-surface-variant">${esc(a)}</p></div>`).join('\n')}
</div>

${H2('More Basketball Games')}
<ul class="list-disc pl-lg space-y-2 text-on-surface-variant">
<li>${int('/nba-quiz/#play', 'NBA Quiz')}: 10 NBA-only trivia questions a day on MVPs, champions, the draft and records.</li>
<li>${int('/nba-connections/#play', 'NBA Connections')}: sort 16 NBA names into four groups of four.</li>
<li>${int('/blog/nba-immaculate-grid/#play', 'NBA 3x3 Grid (Immaculate Grid basketball)')}: name a player for every team, award and stat square.</li>
<li>${int('/nba-puzzles/', 'All NBA puzzles')}: every NBA GRID game in one place.</li>
</ul>`;

// ---------- assemble from the luka weight page ----------
const tpl = fs.readFileSync(path.join(ROOT, 'blog/luka-doncic-weight/index.html'), 'utf8').replace(/\.\.\/\.\.\//g, '../');
const q = s => s.replace(/"/g, '&quot;');
let head = tpl.slice(0, tpl.indexOf('<script type="application/ld+json">'))
  .replace(/blog\/luka-doncic-weight\//g, `${SLUG}/`)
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
  { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Basketball Quiz', alternateName: 'NBA GRID Basketball IQ Quiz', url: URL, description: desc, image: `https://nba-grid.com${IMG}`, inLanguage: 'en-US', applicationCategory: 'GameApplication', genre: 'Trivia', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: org },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([qq, a]) => ({ '@type': 'Question', name: qq, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'NBA GRID', item: 'https://nba-grid.com' }, { '@type': 'ListItem', position: 2, name: 'Basketball Quiz', item: URL }] },
].map(o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`).join('\n');
const afterLd = tpl.slice(tpl.indexOf('</head>'), tpl.indexOf('<main'));
let footer = tpl.slice(tpl.indexOf('</article>') + '</article>'.length);
const CFG = `<script>window.QUIZ_CFG = { name: 'Basketball Quiz', url: '/${SLUG}/', key: 'bbquiz', more: 'take the <a href="/nba-quiz/#play">NBA Quiz</a> or today\\'s <a href="/nba-connections/#play">NBA Connections</a>' };</script>`;
footer = footer.replace('<script src="../script.js"></script>', `<script src="../script.js"></script>\n${CFG}\n<script src="../assets/basketball-quiz.js"></script>\n<script src="../assets/quiz-engine.js"></script>`);
if (!footer.includes('quiz-engine.js')) throw new Error('quiz script tags not added');
const main = `<main class="max-w-container-max mx-auto px-grid-margin py-md">
<div class="mb-md font-label-caps text-xs text-on-surface-variant">
<a href="/" class="hover:text-primary transition-colors">HOME</a><span class="mx-1">/</span><span class="text-primary">BASKETBALL QUIZ</span>
</div>
<header class="mb-md">
<h1 class="font-display-lg text-headline-lg-mobile md:text-headline-lg uppercase italic tracking-tighter">${h1}</h1>
<p class="text-on-surface-variant text-body-md mt-xs">Ten free basketball questions a day on the rules, the court, the history of the game, college hoops and the Olympics. Every answer explained.</p>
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
  fs.mkdirSync(path.join(ROOT, SLUG), { recursive: true });
  fs.writeFileSync(path.join(ROOT, SLUG, 'index.html'), html);
  const words = strip(body).split(/\s+/).filter(Boolean).length;
  console.log('questions', N, '| words', words, '| title', title.length, '| desc', desc.length);
})();
