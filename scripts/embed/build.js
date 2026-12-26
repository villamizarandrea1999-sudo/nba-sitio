// Builds the embeddable game pages and the page that explains them:
//   /embed/grid/  compact NBA GRID 3x3 (same markup and script as /blog/nba-immaculate-grid/#play)
//   /embed/quiz/  compact NBA Quiz (same question bank and engine as /nba-quiz/)
//   /embed/       "Embed NBA GRID Puzzles": iframe code with Copy buttons and live previews (indexable, in sitemap.xml)
// The two game embeds are noindex, canonical to the real game page, and not in the sitemap. They carry a visible
// "Puzzle by NBA GRID" credit (nofollow, new tab). Progress and streaks use the same localStorage keys as the full
// games (inside another site's iframe the browser keeps them separate, per embedding site).
// Run: node scripts/embed/build.js   (re-run after changing the grid section on /blog/nba-immaculate-grid/)
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const SITE = 'https://nba-grid.com';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (dir, html) => { fs.mkdirSync(path.join(ROOT, dir), { recursive: true }); fs.writeFileSync(path.join(ROOT, dir, 'index.html'), html); };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const q = s => s.replace(/"/g, '&quot;');

const GAMES = [
  { id: 'grid', name: 'NBA GRID 3x3', page: '/blog/nba-immaculate-grid/', height: 960,
    blurb: 'The daily 3x3 grid: name a player who fits each row and column. Three strikes, a Deep Cut rarity score and a streak.' },
  { id: 'quiz', name: 'NBA Quiz', page: '/nba-quiz/', height: 760,
    blurb: '10 NBA trivia questions a day, from easy to hard, with a day streak and a spoiler-free share.' },
];
const iframeCode = g => `<iframe src="${SITE}/embed/${g.id}/" title="${g.name} daily puzzle by NBA GRID" width="100%" height="${g.height}" style="border:0;max-width:640px" loading="lazy"></iframe>`;

// ---------- shared head pieces from a full page ----------
const full = read('blog/nba-immaculate-grid/index.html');
const ga = full.slice(full.indexOf('<script>'), full.indexOf('</script>') + 9);
if (!/gtag\('config'/.test(ga)) throw new Error('analytics snippet not found');
const fonts = [...full.matchAll(/<link rel="(?:preconnect|stylesheet)"[^>]*fonts\.(?:googleapis|gstatic)[^>]*>/g)].map(m => m[0]).join('\n');

const embedPage = (g, title, body, scripts) => `<!DOCTYPE html>
<html lang="en"><head>
${ga}
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>${esc(title)}</title>
<meta name="robots" content="noindex"/>
<link rel="canonical" href="${SITE}${g.page}"/>
<link rel="icon" href="/favicon.svg" type="image/svg+xml"/>
<link rel="stylesheet" href="/tailwind.css"/>
${fonts}
<link rel="stylesheet" href="/style.css"/>
<style>
  body { margin: 0; }
  .embed-wrap { max-width: 640px; margin: 0 auto; padding: 12px; }
  .embed-credit { margin: 12px 0 0; text-align: center; font-size: 13px; opacity: .85; }
  .embed-credit a { color: inherit; font-weight: 700; text-decoration: underline; }
</style>
</head>
<body class="bg-background text-on-surface font-body-md">
<main class="embed-wrap">
${body}
<p class="embed-credit">Puzzle by <a href="${SITE}${g.page}" rel="nofollow noopener" target="_blank">NBA GRID</a></p>
</main>
${scripts}
</body></html>
`;

// ---------- /embed/grid/ ----------
const gridStart = full.indexOf('<section id="play" class="g3-shell"');
const gridEnd = full.indexOf('</section>', gridStart) + '</section>'.length;
if (gridStart < 0) throw new Error('grid section not found on /blog/nba-immaculate-grid/');
let gridSection = full.slice(gridStart, gridEnd);
const before = gridSection;
gridSection = gridSection.replace('<div id="g3-root" data-src="/assets/data/nba-3x3.json">', `<div id="g3-root" data-src="/assets/data/nba-3x3.json" data-share-url="${SITE}/blog/nba-immaculate-grid/">`);
if (gridSection === before) throw new Error('g3-root markup changed: update scripts/embed/build.js');
const gridScriptSrc = (full.match(/<script src="(\/assets\/js\/nba-3x3\.js[^"]*)"/) || [])[1];
if (!gridScriptSrc) throw new Error('grid script not found');
write('embed/grid', embedPage(GAMES[0], 'NBA GRID 3x3 · Daily NBA Grid (embed)', gridSection,
  `<script src="${gridScriptSrc.replace(/\?.*$/, '')}?v=2"></script>`));

// ---------- /embed/quiz/ ----------
const quizPage = read('nba-quiz/index.html');
for (const s of ['assets/nba-quiz.js', 'assets/quiz-engine.js']) if (!quizPage.includes(s)) throw new Error('quiz page no longer loads ' + s);
const quizSection = `<section id="play">
<div class="daily-grid-shell relative overflow-hidden rounded-3xl p-md md:p-lg">
<div class="daily-grid-glow"></div>
<div id="quiz-app" class="relative">
<noscript><p>Turn on JavaScript to play today's NBA Quiz.</p></noscript>
</div>
</div>
</section>`;
const quizCfg = `<script>window.QUIZ_CFG = { name: 'NBA Quiz', url: '/nba-quiz/', key: 'nbaquiz', moreHtml: 'A new quiz unlocks every day at midnight your time.' };</script>`;
write('embed/quiz', embedPage(GAMES[1], 'NBA Quiz · Daily NBA Trivia (embed)', quizSection,
  `${quizCfg}\n<script src="/assets/nba-quiz.js"></script>\n<script src="/assets/quiz-engine.js?v=2"></script>`));

// ---------- /embed/ (indexable) ----------
const SLUG = 'embed', URL = `${SITE}/${SLUG}/`;
const title = 'Embed NBA GRID Puzzles: Free Daily NBA Games for Your Site';
const h1 = 'Embed NBA GRID Puzzles';
const desc = 'Put the daily NBA GRID 3x3 or NBA Quiz on your blog, forum or class page for free. Copy one line of iframe code; the puzzle updates itself every day.';
const faqs = [
  ['Is it free to embed NBA GRID puzzles?', 'Yes. Both embeds are free for blogs, forums, schools and fan sites. Keep the "Puzzle by NBA GRID" credit at the bottom of the frame.'],
  ['Do I need to update the embed every day?', 'No. The same code always shows that day\'s puzzle, which changes at midnight in each player\'s own time zone.'],
  ['Do players keep their streaks in the embed?', 'Yes. Progress and streaks are saved in the player\'s browser. Browsers keep data from an embedded game separate for each site, so a streak started on your site continues on your site.'],
  ['Can I change the size of the embed?', 'Yes. The width adapts to your page up to 640 pixels. If the game is cut off at the bottom, raise the height value in the code.'],
];
const H2 = (t, id) => `<h2${id ? ` id="${id}"` : ''} class="font-headline-md text-headline-md uppercase italic mt-lg mb-sm">${t}</h2>`;
const int = (href, txt) => `<a href="${href}" class="text-primary underline">${txt}</a>`;
const block = g => `${H2(`${g.name}`, `embed-${g.id}`)}
<p>${g.blurb} Full version: ${int(g.page, g.name)}.</p>
<div class="embed-code-box">
<pre class="embed-code" id="code-${g.id}"><code>${esc(iframeCode(g))}</code></pre>
<button type="button" class="daily-grid-btn-primary embed-copy" data-copy="code-${g.id}">Copy</button>
<span class="embed-copied" aria-live="polite"></span>
</div>
<p class="article-caption">Preview: this is exactly what your readers will see.</p>
<div class="embed-preview">${iframeCode(g).replace(`src="${SITE}/embed/`, 'src="/embed/')}</div>`;
const body = `
<div class="article-callout">
<span class="callout-label">FREE FOR YOUR SITE</span>
<p>Blogs, forums, fan sites and teachers can put today's NBA puzzle on their own pages for free. Copy one line of code, paste it into your page, and the puzzle <strong>updates itself every day</strong>. No sign-up and no API key.</p>
</div>

${H2('How It Works', 'how-it-works')}
<ol class="list-decimal pl-lg space-y-2">
<li><strong>Pick a game</strong> below: the ${int('/blog/nba-immaculate-grid/', 'NBA GRID 3x3')} or the ${int('/nba-quiz/', 'NBA Quiz')}.</li>
<li><strong>Click "Copy"</strong> to copy its iframe code.</li>
<li><strong>Paste it</strong> into your page's HTML: an HTML block in WordPress, a custom HTML embed on your forum, or an embed field in Google Sites.</li>
</ol>
<p>A new puzzle unlocks every day at midnight in each player's time zone. Players keep their progress and daily streaks in their own browser, and a small "Puzzle by NBA GRID" credit sits under the game.</p>

${GAMES.map(block).join('\n\n')}

${H2('Good to Know')}
<ul class="list-disc pl-lg space-y-2">
<li><strong>For classrooms:</strong> the NBA Quiz mixes easy, medium and hard questions, and every answer comes with a one-line explanation.</li>
<li><strong>Mobile-friendly:</strong> both games fit phones; the frame takes the width of your column up to 640 pixels.</li>
<li><strong>Keep the credit:</strong> please leave the "Puzzle by NBA GRID" line visible.</li>
<li><strong>More games:</strong> see all our ${int('/nba-puzzles/', 'NBA puzzles')}, including ${int('/nba-connections/', 'NBA Connections')}.</li>
</ul>

${H2('Frequently Asked Questions')}
<div class="space-y-md mt-sm">
${faqs.map(([qq, a]) => `<div><h3 class="font-headline-md text-[18px] mb-1">${esc(qq)}</h3><p class="text-on-surface-variant">${esc(a)}</p></div>`).join('\n')}
</div>`;
const css = `<style>
.embed-code-box { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 12px; }
.embed-code { flex: 1 1 100%; margin: 0; padding: 12px; overflow-x: auto; white-space: pre-wrap; word-break: break-all; font-family: 'JetBrains Mono', monospace; font-size: 13px; line-height: 1.5; background: rgba(0,0,0,.06); border-radius: 8px; }
.embed-copied { font-size: 13px; }
.embed-preview { margin-top: 8px; }
</style>`;
const copyJs = `<script>
document.querySelectorAll('.embed-copy').forEach(function (b) {
  b.addEventListener('click', function () {
    var code = document.getElementById(b.dataset.copy).textContent, msg = b.nextElementSibling;
    var done = function () { msg.textContent = 'Copied!'; setTimeout(function () { msg.textContent = ''; }, 2000); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(code).then(done, fallback); else fallback();
    function fallback() { var t = document.createElement('textarea'); t.value = code; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) { msg.textContent = 'Select the code and copy it.'; } t.remove(); }
  });
});
</script>`;

const tpl = read('blog/luka-doncic-weight/index.html').replace(/\.\.\/\.\.\//g, '../');
let head = tpl.slice(0, tpl.indexOf('<script type="application/ld+json">'))
  .replace(/blog\/luka-doncic-weight\//g, `${SLUG}/`)
  .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
  .replace(/(name="description" content=")[^"]*/, (m, x) => x + q(desc))
  .replace(/(property="og:title" content=")[^"]*/, (m, x) => x + q(title))
  .replace(/(property="og:description" content=")[^"]*/, (m, x) => x + q(desc))
  .replace(/(name="twitter:title" content=")[^"]*/, (m, x) => x + q(title))
  .replace(/(name="twitter:description" content=")[^"]*/, (m, x) => x + q(desc))
  .replace('property="og:type" content="article"', 'property="og:type" content="website"')
  .replace(/assets\/images\/luka-doncic-weight-chart\.jpg/g, 'assets/images/nba-puzzles-daily-games.jpg');
if (/luka|doncic|weigh/i.test(head)) throw new Error('template leftovers in head: ' + head.match(/.*(luka|doncic|weigh).*/i)[0]);
if (!fs.existsSync(path.join(ROOT, 'assets/images/nba-puzzles-daily-games.jpg'))) throw new Error('share image missing');
const org = { '@type': 'Organization', name: 'NBA GRID', url: SITE, logo: { '@type': 'ImageObject', url: `${SITE}/assets/nba-grid-logo.png`, width: 512, height: 512 } };
const ld = [
  { '@context': 'https://schema.org', '@type': 'WebPage', name: h1, url: URL, description: desc, inLanguage: 'en-US', publisher: org },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([qq, a]) => ({ '@type': 'Question', name: qq, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'NBA GRID', item: SITE }, { '@type': 'ListItem', position: 2, name: 'NBA Puzzles', item: `${SITE}/nba-puzzles/` }, { '@type': 'ListItem', position: 3, name: 'Embed', item: URL }] },
].map(o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`).join('\n');
const afterLd = tpl.slice(tpl.indexOf('</head>'), tpl.indexOf('<main')).replace('</head>', `${css}\n</head>`);
const footer = tpl.slice(tpl.indexOf('</article>') + '</article>'.length).replace('</body>', `${copyJs}\n</body>`);
const main = `<main class="max-w-container-max mx-auto px-grid-margin py-md">
<div class="mb-md font-label-caps text-xs text-on-surface-variant">
<a href="/" class="hover:text-primary transition-colors">HOME</a><span class="mx-1">/</span><a href="/nba-puzzles/" class="hover:text-primary transition-colors">NBA PUZZLES</a><span class="mx-1">/</span><span class="text-primary">EMBED</span>
</div>
<article class="editorial-article">
<header class="mb-lg">
<span class="article-tag">For Publishers</span>
<h1>${h1}</h1>
<p class="article-dek">Free daily NBA games for your blog, forum or classroom page. One line of code, a new puzzle every day.</p>
</header>
<div class="prose-article text-body-lg text-on-surface space-y-md">
${body}
</div>
</article>
`;
if (!footer.includes('href="/embed/"')) throw new Error('footer has no /embed/ link: add it to the template page footer first');
write(SLUG, head + ld + '\n' + afterLd + main + footer);
console.log('embed pages built:', GAMES.map(g => `/embed/${g.id}/`).join(', '), '+ /embed/');
GAMES.forEach(g => console.log(iframeCode(g)));
