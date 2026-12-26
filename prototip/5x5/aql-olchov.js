/* Aql o'lchovi: rejadagi jadval (docs/4-aql-rejasi.md, 2-bo'lim) bitta buyruq bilan.
   node aql-olchov.js [matchlar soni, 36] [oqimlar soni, 4]
   Hozirgi va yangi aql bir xil urug'li matchlarda o'zi o'ziga qarshi o'ynaydi, keyin bir-biriga qarshi. Oxirida sizning ulushingiz: o'rningizda sinov boti */
'use strict';
const W = require('worker_threads'), S = require('./sim.js'), A = require('./aql.js');

const QUR = { user: false, auto: true, diff: 1, tabiiy: true, kocha: true, half: 120 };
function match(seed, o) {
  const m = S.createMatch(Object.assign({ seed }, QUR, o)), h = A.hisob(), T = []; let n = 0;
  while (m.phase !== 'end' && n++ < 60000) { const t = process.hrtime.bigint(); S.step(m, null); T.push(Number(process.hrtime.bigint() - t) / 1e6); m.ev.length = 0; h.qadam(m); }
  return { m, R: h.R, T, buzuq: m.phase !== 'end' };
}
function ish({ tur, seed }) {
  const yangi = tur === 'yangi' || tur === 'sizY';
  if (tur === 'duel') { const t = seed % 2, a = [null, null]; a[t] = A.YANGI; const q = match(seed >> 1, { aql: a }); // har urug' ikki marta: tomonlar almashadi, maydon tasodifi yeyishadi
    return { tur, seed, y: q.m.score[t], e: q.m.score[1 - t], buzuq: q.buzuq }; }
  const siz = tur.startsWith('siz'), q = match(seed, Object.assign({ aql: A.tanla(yangi ? 'yangi' : '') }, siz ? { user: true, bot: 'zona', role: seed % 2 ? 'hujumchi' : 'qanot' } : null));
  const T = q.T.sort((a, b) => a - b);
  return { tur, R: q.R, ort: T.reduce((a, b) => a + b, 0) / T.length, og: T[Math.floor(T.length * 0.999)], siz: siz ? { teg: q.m.us.touches, hissa: q.m.us.goals + q.m.us.assists, gol: q.m.score[0], rey: q.m.us.rating } : null, buzuq: q.buzuq };
}
if (!W.isMainThread) { W.parentPort.on('message', (q) => W.parentPort.postMessage(ish(q))); return; }

const N = +process.argv[2] || 36, navbat = [], J = { eski: [], yangi: [], duel: [], sizE: [], sizY: [] }, t0 = Date.now();
for (let k = 0; k < N; k++) { navbat.push({ tur: 'eski', seed: 1 + k }, { tur: 'yangi', seed: 1 + k }, { tur: 'duel', seed: 1002 + k }); if (k % 2) navbat.push({ tur: 'sizE', seed: 901 + (k >> 1) }, { tur: 'sizY', seed: 901 + (k >> 1) }); }
const jami = navbat.length, IP = Math.min(+process.argv[3] || 4, Math.max(1, require('os').cpus().length - 2)); let tayyor = 0;
for (let i = 0; i < IP; i++) {
  const w = new W.Worker(__filename), ber = () => { const q = navbat.shift(); if (q) w.postMessage(q); else w.terminate(); };
  w.on('message', (r) => { J[r.tur].push(r); if (++tayyor === jami) chiqar(); ber(); }); w.on('error', (e) => { console.error(e); process.exit(1); }); ber();
}
function chiqar() {
  const { son, foiz } = A, yig = (L) => L.reduce((a, r) => A.qosh(a, r.R), A.BOSH()), E = yig(J.eski), Y = yig(J.yangi), ort = (L, f) => L.reduce((a, r) => a + f(r), 0) / Math.max(1, L.length), qator = (a, b, c, d) => console.log(a.padEnd(52) + b.padStart(9) + c.padStart(9) + '   ' + d);
  qator(`${N} match, 240 soniyadan, o'rta daraja`, 'Hozirgi', 'Yangi', "Mo'ljal"); console.log('-'.repeat(88));
  for (const [nom, f, yoz, maq, ok] of A.JADVAL) qator(nom, yoz(f(E)), yoz(f(Y)), maq.padEnd(14) + (ok(f(Y)) ? 'yetdi' : 'yetmadi'));
  qator('Bir hisob qadami: o\'rtacha, ms', son(ort(J.eski, (r) => r.ort), 3), son(ort(J.yangi, (r) => r.ort), 3), "+0,2 dan kam");
  const orta = (L) => L.map((r) => r.og).sort((a, b) => a - b)[L.length >> 1];
  qator('Mingtadan eng og\'iri, ms', son(orta(J.eski)), son(orta(J.yangi)), '3 dan kam');
  const s = (L, f) => ort(L, (r) => f(r.siz));
  console.log(`\nSiz (o'rningizda sinov boti, ${J.sizE.length} match)`);
  qator("To'pga teginish, bir matchda", son(s(J.sizE, (x) => x.teg)), son(s(J.sizY, (x) => x.teg)), 'hozirgidan kam emas');
  const his = (L) => L.reduce((a, r) => a + r.siz.hissa, 0) / Math.max(1, L.reduce((a, r) => a + r.siz.gol, 0));
  qator('Jamoa gollaridagi hissangiz', foiz(his(J.sizE)), foiz(his(J.sizY)), 'hozirgidan kam emas');
  qator('Reyting', son(s(J.sizE, (x) => x.rey), 2), son(s(J.sizY, (x) => x.rey), 2), '');
  const juft = {}; for (const r of J.duel) juft[r.seed >> 1] = (juft[r.seed >> 1] || 0) + (r.y - r.e) / 2; // bitta urug'dagi ikki match birga bitta o'lchov
  const F = Object.values(juft), of = F.reduce((a, b) => a + b, 0) / F.length, xato = 1.96 * Math.sqrt(F.reduce((a, b) => a + (b - of) ** 2, 0) / Math.max(1, F.length - 1) / F.length);
  console.log(`\nYangi aql hozirgisiga qarshi, ${J.duel.length} match: gol ${son(ort(J.duel, (r) => r.y))}:${son(ort(J.duel, (r) => r.e))}, farqi ${son(of)} ± ${son(xato)}${Math.abs(of) <= xato ? ' (farq sezilarli emas)' : ''}`);
  if (!Object.keys(A.YANGI).length) console.log(JSON.stringify(E) === JSON.stringify(Y) && !of ? "Yangi aql hali bo'sh, ikkala ustun aynan bir xil: ulanish to'g'ri ishlayapti" : "DIQQAT: yangi aql bo'sh, lekin ustunlar farq qilyapti");
  const b = Object.values(J).flat().filter((r) => r.buzuq).length; if (b) console.log(`DIQQAT: ${b} match oxiriga yetmadi`);
  console.log(`Vaqt: ${son((Date.now() - t0) / 1000)} s`);
}
