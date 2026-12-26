// Builds /nba-puzzles/ : hub for NBA GRID's free daily games (Connections, 3x3 Grid, NBA Quiz, Basketball Quiz).
// Targets "nba puzzles" / "basketball trivia games" — NOT "nba games" (that intent belongs to /nba-games/, the schedule page).
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const SLUG = 'nba-puzzles', URL = `https://nba-grid.com/${SLUG}/`;
const IMG = '/assets/images/nba-puzzles-daily-games.jpg';
const bankSize = f => { const c = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, f), 'utf8') + ';this.n=QUIZ_BANK.length', c); return c.n; };
const NBA_Q = bankSize('assets/nba-quiz.js'), BB_Q = bankSize('assets/basketball-quiz.js');

const GAMES = [
  { name: 'NBA Connections', url: '/nba-connections/', play: '/nba-connections/#play', icon: 'extension', tag: 'DAILY · GROUPS',
    what: 'Sort 16 NBA names into four hidden groups of four. Groups can be awards, colleges, jersey numbers, old team names or wordplay.',
    how: 'Pick four tiles and submit. You get four mistakes.', tests: 'Spotting patterns across NBA history' },
  { name: 'NBA 3x3 Grid', url: '/blog/nba-immaculate-grid/', play: '/blog/nba-immaculate-grid/#play', icon: 'grid_view', tag: 'DAILY · GRID',
    what: 'Name a player for every square of a 3x3 grid, where each row and column is a team, award or stat. It plays like Immaculate Grid basketball.',
    how: 'Fill all nine squares; three wrong answers end the grid.', tests: 'How deep your player knowledge goes' },
  { name: 'NBA Quiz', url: '/nba-quiz/', play: '/nba-quiz/#play', icon: 'quiz', tag: 'DAILY · NBA TRIVIA',
    what: `10 multiple-choice NBA trivia questions a day, from easy to hard, on MVPs, champions, the draft, records, teams and legends. ${NBA_Q} questions in the bank.`,
    how: 'Answer 10 questions; every answer is explained.', tests: 'NBA history and records' },
  { name: 'Basketball Quiz', url: '/basketball-quiz/', play: '/basketball-quiz/#play', icon: 'sports_basketball', tag: 'DAILY · BASKETBALL IQ',
    what: `10 questions a day on the whole sport: rules, the court, the history of the game, college hoops, the Olympics and the WNBA. ${BB_Q} questions in the bank.`,
    how: 'Answer 10 questions; every answer is explained.', tests: 'Rules, terms and basketball history' },
];

async function image() {
  if (fs.existsSync(path.join(ROOT, IMG.slice(1)))) return;
  const sharp = require('sharp');
  const W = 1280, H = 720, F = 'font-family="Arial, Helvetica, sans-serif"';
  const cols = ['#f0d24a', '#6fcf64', '#6f97ec', '#a875f0'];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#1c1b1b"/>`;
  s += `<text x="80" y="120" ${F} font-size="64" font-weight="700" font-style="italic" fill="#fcfcfb">NBA PUZZLES</text>`;
  s += `<text x="80" y="172" ${F} font-size="28" fill="#c9c4bf">Four free daily basketball games · NBA GRID</text>`;
  GAMES.forEach((g, k) => {
    const x = 80 + (k % 2) * 568, y = 230 + Math.floor(k / 2) * 220;
    s += `<rect x="${x}" y="${y}" width="548" height="196" rx="20" fill="#2c2a29" stroke="${cols[k]}" stroke-width="4"/>`;
    s += `<rect x="${x + 28}" y="${y + 30}" width="16" height="136" rx="8" fill="${cols[k]}"/>`;
    s += `<text x="${x + 70}" y="${y + 92}" ${F} font-size="42" font-weight="700" fill="#fcfcfb">${g.name}</text>`;
    s += `<text x="${x + 70}" y="${y + 140}" ${F} font-size="24" fill="#c9c4bf">${g.tag.replace('DAILY · ', 'Daily · ').toLowerCase().replace(/^d/, 'D')}</text>`;
  });
  s += '</svg>';
  await sharp(Buffer.from(s)).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(ROOT, IMG.slice(1)));
}

const title = 'NBA Puzzles: Free Daily Basketball Trivia & Puzzle Games';
const h1 = 'NBA Puzzles: Free Daily Basketball Trivia Games';
const desc = 'Four free daily NBA puzzles in one place: NBA Connections, the 3x3 Grid, the NBA Quiz and the Basketball Quiz. No sign-up, and a new puzzle every day.';
const faqs = [
  ['Are the NBA puzzles free?', 'Yes. All four NBA GRID puzzles are free to play in your browser, with no account, no app and no sign-up.'],
  ['When do new NBA puzzles come out?', 'Every game gets a new puzzle each day at midnight in your own time zone, based on the date on your device.'],
  ['Which NBA puzzle is the hardest?', 'It depends on what you know. The 3x3 Grid rewards deep player knowledge, NBA Connections rewards spotting patterns, and the last three questions of each quiz are hard on purpose.'],
  ['Can I play past NBA puzzles?', 'Yes. NBA Connections and both quizzes list the last seven days on their pages, and the 3x3 Grid has an archive menu above the board. Past puzzles don\'t count toward your streak.'],
  ['Do the NBA puzzles keep a streak?', 'Yes. All four games keep a daily streak in your browser, so it stays on the device you play on.'],
  ['Are these the official NBA or New York Times games?', 'No. NBA GRID is an independent fan site. Our puzzles use formats fans know, like Connections and Immaculate Grid, but they aren\'t affiliated with the NBA, The New York Times or Sports Reference.'],
];
const H2 = (t, id) => `<h2${id ? ` id="${id}"` : ''} class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">${t}</h2>`;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const cards = GAMES.map(g => `<a href="${g.play}" class="today-card">
<div class="today-card-icon"><span class="material-symbols-outlined">${g.icon}</span></div>
<span class="font-label-caps text-xs text-primary mb-xs block">${g.tag}</span>
<h3 class="font-headline-md text-[16px] uppercase leading-tight">${g.name}</h3>
<p class="text-on-surface-variant text-body-md mt-xs">${esc(g.what)}</p>
<span class="font-label-caps text-xs text-primary mt-sm block">PLAY TODAY'S PUZZLE →</span>
</a>`).join('\n');
const rows = GAMES.map((g, i) => `<tr${i < GAMES.length - 1 ? ' class="border-b border-on-surface-variant/20"' : ''}><td class="py-2 pr-4"><a href="${g.url}" class="text-primary underline">${g.name}</a></td><td class="py-2 pr-4">${esc(g.how)}</td><td class="py-2">${esc(g.tests)}</td></tr>`).join('\n');

const body = `
${H2('Which NBA Puzzle Should You Play?')}
<div class="overflow-x-auto mt-md">
<table class="w-full text-left border-collapse">
<thead><tr class="border-b-2 border-on-surface"><th class="py-2 pr-4 font-headline-md text-sm uppercase">Puzzle</th><th class="py-2 pr-4 font-headline-md text-sm uppercase">How it works</th><th class="py-2 pr-4 font-headline-md text-sm uppercase">What it tests</th></tr></thead>
<tbody class="text-on-surface-variant">
${rows}
</tbody>
</table>
</div>
<p>New to basketball trivia? Start with the <a href="/basketball-quiz/#play" class="text-primary underline">Basketball Quiz</a>, whose easy questions cover the basic rules. If you follow the NBA every night, the <a href="/blog/nba-immaculate-grid/#play" class="text-primary underline">3x3 Grid</a> and <a href="/nba-connections/#play" class="text-primary underline">NBA Connections</a> are the bigger challenge.</p>

${H2('How NBA GRID Puzzles Work')}
<ul class="list-disc pl-lg space-y-2 text-on-surface-variant">
<li><strong>A new puzzle every day</strong> for every game, unlocking at midnight your time.</li>
<li><strong>Free and instant:</strong> no account, no download, and it works on your phone.</li>
<li><strong>Daily streaks</strong> in every game, saved in your browser.</li>
<li><strong>Share without spoilers:</strong> results are shared as rows of colored squares.</li>
<li><strong>Past puzzles:</strong> missed a day? Every game lets you replay earlier puzzles.</li>
</ul>

${H2('How We Make the Puzzles')}
<p>NBA GRID's editors build every puzzle and write every question. We use facts that don't change, like awards, championships, draft picks, franchise history and the rules of the game, and check them against sources such as Basketball-Reference, NBA.com and the official rulebooks. We avoid "current roster" questions that go out of date during the season.</p>

${H2('Frequently Asked Questions')}
<div class="space-y-md mt-sm">
${faqs.map(([q, a]) => `<div><h3 class="font-headline-md text-[18px] mb-1">${esc(q)}</h3><p class="text-on-surface-variant">${esc(a)}</p></div>`).join('\n')}
</div>

${H2('More From NBA GRID')}
<ul class="list-disc pl-lg space-y-2 text-on-surface-variant">
<li><a href="/nba-today/" class="text-primary underline">NBA Today</a>: tonight's games, last night's scores and the standings.</li>
<li><a href="/blog/how-many-nba-players-are-there/" class="text-primary underline">How many NBA players are there?</a> The roster count for every team.</li>
<li><a href="/blog/shortest-nba-player/" class="text-primary underline">Shortest NBA player right now</a> and the <a href="/blog/tallest-nba-player-right-now/" class="text-primary underline">tallest NBA player right now</a>.</li>
<li><a href="/blog/nba-immaculate-grid/#how-to-play" class="text-primary underline">How to play NBA Immaculate Grid</a>: step-by-step rules for the daily 3x3 grid, plus strategy for going immaculate.</li>
<li><a href="/embed/" class="text-primary underline">Embed NBA GRID puzzles</a> on your blog, forum or class page for free.</li>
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
  { '@context': 'https://schema.org', '@type': 'CollectionPage', name: h1, url: URL, description: desc, inLanguage: 'en-US', image: `https://nba-grid.com${IMG}`, publisher: org,
    mainEntity: { '@type': 'ItemList', numberOfItems: GAMES.length, itemListElement: GAMES.map((g, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'WebApplication', name: g.name, url: `https://nba-grid.com${g.url}`, applicationCategory: 'GameApplication', operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } } })) } },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([qq, a]) => ({ '@type': 'Question', name: qq, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'NBA GRID', item: 'https://nba-grid.com' }, { '@type': 'ListItem', position: 2, name: 'NBA Puzzles', item: URL }] },
].map(o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`).join('\n');
const afterLd = tpl.slice(tpl.indexOf('</head>'), tpl.indexOf('<main'));
const footer = tpl.slice(tpl.indexOf('</article>') + '</article>'.length);
const main = `<main class="max-w-container-max mx-auto px-grid-margin py-md">
<div class="mb-md font-label-caps text-xs text-on-surface-variant">
<a href="/" class="hover:text-primary transition-colors">HOME</a><span class="mx-1">/</span><span class="text-primary">NBA PUZZLES</span>
</div>
<header class="mb-md">
<h1 class="font-display-lg text-headline-lg-mobile md:text-headline-lg uppercase italic tracking-tighter">${h1}</h1>
<p class="text-on-surface-variant text-body-md mt-xs">Four free daily basketball games: group NBA names, fill a 3x3 grid or answer 10 trivia questions. No sign-up, and a new puzzle every day.</p>
</header>
<section id="play" class="mb-lg">
<div class="grid grid-cols-1 md:grid-cols-2 gap-grid-gutter">
${cards}
</div>
</section>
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
  console.log('words', body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length, '| title', title.length, '| desc', desc.length);
})();
