// All-time list for /blog/who-are-nba-centers/: each candidate's listed position and honors ("bling" list)
// from his Basketball-Reference page. Only players whose B-Ref position starts with "Center" are ranked
// (build.js), so the candidate list below cannot add a non-center by mistake.
const fs = require('fs'), path = require('path'), https = require('https');
const get = url => new Promise((res, rej) => https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (nba-grid.com centers list)' } }, r => {
  if (r.statusCode !== 200) return rej(new Error(url + ' HTTP ' + r.statusCode));
  let d = ''; r.setEncoding('utf8'); r.on('data', c => d += c); r.on('end', () => res(d));
}).on('error', rej));
const wait = ms => new Promise(r => setTimeout(r, ms));
const txt = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#9642;/g, '').replace(/\s+/g, ' ').trim();
const IDS = ['abdulka01', 'russebi01', 'chambwi01', 'onealsh01', 'olajuha01', 'duncati01', 'malonmo01', 'robinda01', 'jokicni01',
  'ewingpa01', 'mikange01', 'embiijo01', 'reedwi01', 'cowenda01', 'unselwe01', 'waltobi01', 'howardw01', 'mutomdi01', 'mournal01',
  'parisro01', 'thurmna01', 'bellawa01', 'gasolpa01', 'mcadobo01'];
(async () => {
  const legends = [];
  for (const id of IDS) {
    let p; try { p = await get(`https://www.basketball-reference.com/players/${id[0]}/${id}.html`); } catch (e) { console.log('skip', id, e.message); await wait(4000); continue; }
    const name = txt((p.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || id);
    const pos = txt((p.match(/Position:\s*<\/strong>([\s\S]*?)(?:&#9642;|<\/p>)/) || [])[1] || '');
    const ht = (p.match(/<span>(\d-\d{1,2})<\/span>,?(&nbsp;|\s)*<span>\d+lb<\/span>/) || [])[1] || '';
    const bling = [...((p.match(/<ul id="bling">([\s\S]*?)<\/ul>/) || [])[1] || '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(m => txt(m[1]));
    legends.push({ id, name, pos, ht, bling });
    console.log(id, name, '|', pos, '|', ht, '|', bling.slice(0, 5).join(' / '));
    await wait(4000);
  }
  fs.writeFileSync(path.join(__dirname, 'legends.json'), JSON.stringify({ asOf: new Date().toISOString().slice(0, 10), legends }, null, 1) + '\n');
})();
