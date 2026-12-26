/* Karyera sahifasi: 5x5-3d sahifasiga karyera ekranlari qo'shiladi. node yig.js -> ../karyera.html */
'use strict';
const fs = require('fs'), path = require('path'), U = path.join(__dirname, '..', '5x5-3d');
const read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');
let html = read(U, 'index.html');
const al = (a, b) => { if (html.split(a).length !== 2) throw new Error('Bitta joy kutilgan edi: ' + a.slice(0, 50)); html = html.replace(a, () => b); };
html = html.replace(/ *<p id="yoq3d" hidden>.*<\/p>\r?\n/, ''); if (html.includes('yoq3d')) throw new Error('yoq3d ikkita'); // bu yozuv ekran.html da
al('<section class="ekran" id="bosh">', '<section class="ekran" id="bosh" hidden>'); // sinov sahifasining oynasi karyerada hech qachon ko'rinmaydi
al('<title>OWFootball: 5×5 3D</title>', '<title>OWFootball: karyera</title>');
al('</style>\n</head>', read(__dirname, 'uslub.css') + '</style>\n</head>');
al('<script src="../5x5/aql.js"></script>\n', ''); al('<script src="kuzatuv.js"></script>\n', ''); // aqlni kuzatish faqat sinov sahifasida
al('<script src="three.js"></script>', read(__dirname, 'ekran.html') + '\n<script src="three.js"></script>');
al('<script src="view.js"></script>', '<script src="view.js"></script>\n<script src="sinovlar.js"></script>\n<script src="malumot.js"></script>\n<script src="voqealar.js"></script>\n<script src="core.js"></script>\n<script src="ui.js"></script>');
for (const [d, f] of [[U, 'three.js'], [U, '../5x5/sim.js'], [U, 'harakat.js'], [U, 'odam-data.js'], [U, 'mos-data.js'], [U, 'mos.js'], [U, 'odam.js'], [U, 'tana.js'], [U, 'sahna.js'], [U, 'ovoz-data.js'], [U, 'ovoz.js'], [U, 'view.js'], [__dirname, 'sinovlar.js'], [__dirname, 'malumot.js'], [__dirname, 'voqealar.js'], [__dirname, 'core.js'], [__dirname, 'ui.js']]) {
  const js = read(d, f); if (/<\/script/i.test(js)) throw new Error(f + ' ichida yopuvchi script tegi bor');
  al(`<script src="${f}"></script>`, `<script>\n${js}</script>`);
}
const out = path.join(__dirname, '..', 'karyera.html'); fs.writeFileSync(out, html); console.log(out, Math.round(html.length / 1024) + ' KB');
const ildiz = path.join(__dirname, '..', '..'), sayt = [path.join(ildiz, 'sayt'), ildiz].find((d) => fs.existsSync(path.join(d, '.nojekyll'))); if (sayt) { fs.writeFileSync(path.join(sayt, 'index.html'), html); console.log(path.join(sayt, 'index.html')); } // GitHub'ga joylanadigan nusxa
