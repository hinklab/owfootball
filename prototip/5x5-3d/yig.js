/* Hamma qismlarni bitta faylga yig'adi: node yig.js -> ../5x5-3d-sinov.html */
'use strict';
const fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
let html = read('index.html');
const al = (a, b) => { if (html.split(a).length !== 2) throw new Error('Bitta joy kutilgan edi: ' + a.slice(0, 50)); html = html.replace(a, () => b); };
// yangi muxlislar faqat shu sahifada: index.html ga yozilmaydi, chunki karyera ham undan yig'iladi
al('<script src="sahna.js"></script>', '<script src="muxlis-data.js"></script>\n<script src="muxlis.js"></script>\n<script src="sahna.js"></script>');
al('<summary>Sinov sozlamalari</summary>', `<summary>Sinov sozlamalari</summary>
        <div class="qator"><span>Muxlislar</span><div class="tanlov">
          <label><input type="radio" name="muxlis" value="eski"><span>Eski</span></label>
          <label><input type="radio" name="muxlis" value="yangi" checked><span>Yangi</span></label></div></div>`);
for (const f of ['three.js', '../5x5/sim.js', '../5x5/aql.js', 'harakat.js', 'odam-data.js', 'mos-data.js', 'mos.js', 'odam.js', 'tana.js', 'muxlis-data.js', 'muxlis.js', 'sahna.js', 'ovoz-data.js', 'ovoz.js', 'kuzatuv.js', 'view.js']) {
  const tag = `<script src="${f}"></script>`, js = read(f);
  if (!html.includes(tag)) throw new Error(f + ' topilmadi');
  if (/<\/script/i.test(js)) throw new Error(f + " ichida yopuvchi script tegi bor");
  html = html.replace(tag, () => `<script>\n${js}</script>`);
}
const out = path.join(__dirname, '..', '5x5-3d-sinov.html');
fs.writeFileSync(out, html);
console.log(out, Math.round(html.length / 1024) + ' KB');
