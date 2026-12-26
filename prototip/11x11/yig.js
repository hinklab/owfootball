/* index.html + sim.js + odam.js + view.js ni bitta faylga yig'adi: node yig.js -> ../11x11-sinov.html */
'use strict';
const fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
let html = read('index.html');
for (const f of ['sim.js', 'odam.js', 'view.js']) {
  const tag = `<script src="${f}"></script>`;
  if (!html.includes(tag)) throw new Error(f + ' topilmadi');
  html = html.replace(tag, () => `<script>\n${read(f)}</script>`);
}
const out = path.join(__dirname, '..', '11x11-sinov.html');
fs.writeFileSync(out, html);
console.log(out, Math.round(html.length / 1024) + ' KB');
