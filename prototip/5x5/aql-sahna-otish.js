/* 9 ta o'tish sahnasi (docs/4-aql-rejasi.md, A4): qarshi hujum va qayta bosim.
   node aql-sahna-otish.js [takrorlar soni, 40] [sahna raqami]
   Sinaladigan jamoa doim biz (hujumda darvoza o'ngda, x = 22; himoyada chapda, x = -22). 1-5: to'pni hozir oldik, raqib hozirgi aql bilan. 6-8: to'pni hozir yo'qotdik, to'pli raqib sahnada aytilganini qiladi. 9: to'p sizda.
   Tekshiruv faqat maydondagi holatga qaraydi, aqlning ichki nomlariga emas. Joylar har takrorda 0,4 m gacha siljiydi, yarmida maydon aks ettiriladi. */
'use strict';
const S = require('./sim.js'), A = require('./aql.js'), { hyp, L } = S, DT = S.DT;
const ORQA = 1, CHAP = 2, ONG = 3, OLD = 4, BIZ = [1, 2, 3, 4]; // raqib: 6-9
const uzoq = (m, i) => hyp(m.P[i].x - m.b.x, m.P[i].y - m.b.y), otildi = (m, B, i) => m.P[i].vx > 4.5 && m.P[i].x > m.b.x + 0.5;

/* biz, ular: maydon futbolchilarining joyi; top: to'p kimda (6-9 raqib); yur: to'pli raqib qayoqqa yuradi
   davom(m, B, t): bir marta bo'lsa yetadi; oxir(m, B): oxirida; ulush [qachondan, vaqtning qancha qismi] + shart. saqla: to'p raqibga o'tsa, o'tmadi. B: boshidagi holat */
const SAHNA = [
  { nom: "To'p olindi: tez oldinga", kutiladi: "Oldinda ikki raqib, ikki sherik yonda: 3 soniya ichida to'p kamida 12 m oldinga siljiydi", kerak: 0.7,
    biz: [[-10, 1], [-6, 0], [-5, 7], [-3, -6]], ular: [[6, 0], [3, 4], [-9, 3], [-10, -5]], top: CHAP, T: 3, davom: (m, B) => m.b.x > B.b.x + 12 },
  { nom: 'Ikki qanotga otiladi', kutiladi: "To'p olindi: 3 soniya ichida ikki sherik to'pdan oldinga yugurayotgan va ular orasida kamida 6 m bor", kerak: 0.7,
    biz: [[-10, 1], [-6, 0], [-5, 7], [-4, -6]], ular: [[6, 0], [3, 4], [-9, 3], [-10, -5]], top: CHAP, T: 3, davom: (m, B) => { const Q = BIZ.filter((i) => i !== m.b.owner && otildi(m, B, i)); return Q.some((i) => Q.some((j) => Math.abs(m.P[i].y - m.P[j].y) > 6)); } },
  { nom: 'Orqada odam qoladi', kutiladi: "Hamma birdan ketib qolmaydi: vaqtning yarmidan ko'pida bitta sherik to'pdan orqada yoki u bilan bir chiziqda", kerak: 0.75,
    biz: [[-10, 1], [-6, 0], [-5, 7], [-4, -6]], ular: [[6, 0], [3, 4], [-9, 3], [-10, -5]], top: CHAP, T: 2.6, ulush: [0.8, 0.55], shart: (m) => BIZ.some((i) => i !== m.b.owner && m.P[i].x < m.b.x + 0.5) },
  { nom: 'Uch kishi bittaga qarshi', kutiladi: "Oldinda bitta himoyachi qoldi: 5 soniya ichida zarba bo'ladi", kerak: 0.6,
    biz: [[-10, 1], [-3, 0], [-2, 7], [-1, -7]], ular: [[9, 0], [-6, 4], [-8, 3], [-9, -5]], top: CHAP, T: 5, davom: (m) => m.st.shots[0] > 0 },
  { nom: 'Yopiq bo\'lsa shoshmaydi', kutiladi: "To'rttala raqib ham to'p bilan darvoza orasida: 3 soniyadan keyin to'p hali ham bizda", kerak: 0.75,
    biz: [[-13, 1], [-9, 0], [-8, 8], [-4, -7]], ular: [[5, 0], [-1, 6], [-2, -5], [-5, 1]], top: CHAP, T: 3, saqla: true, oxir: () => true },
  { nom: 'Ikki kishi darrov siqadi', kutiladi: "To'pni raqib yarmida yo'qotdik: 1,6 soniya ichida ikki odamimiz to'pga 3 m dan yaqin", kerak: 0.7,
    biz: [[-2, 1], [6, -5], [7, 5], [12, 0]], ular: [[9, 0], [6, 9], [7, -9], [-3, 0]], top: 6, T: 1.6, davom: (m) => BIZ.filter((i) => uzoq(m, i) < 3).length > 1 },
  { nom: 'Qolganlari orqaga qaytadi', kutiladi: "O'sha payt: 2,5 soniyadan keyin kamida ikki odamimiz to'p bilan o'z darvozamiz orasida, to'pdan 4 m dan chuqurroq kamida bittasi", kerak: 0.75,
    biz: [[2, 1], [8, -5], [9, 5], [13, 0]], ular: [[9, 0], [6, 9], [7, -9], [-1, 0]], top: 6, yur: [-0.45, 0], T: 2.5, oxir: (m) => BIZ.filter((i) => m.P[i].x < m.b.x).length > 1 && BIZ.some((i) => m.P[i].x < m.b.x - 4) },
  { nom: 'Keyin tinchlanadi', kutiladi: "4 soniyadan keyin to'p yana olinmagan bo'lsa: to'pga bitta odam yopishadi, orqasida qoplovchi bor (to'pdan 2,5–7 m, darvoza tomonda)", kerak: 0.7,
    biz: [[-2, 1], [6, -5], [7, 5], [12, 0]], ular: [[9, 0], [6, 9], [7, -9], [-3, 0]], top: 6, T: 5.5, ulush: [4, 0.55], shart: (m) => BIZ.filter((i) => uzoq(m, i) < 2.4).length < 2 && BIZ.some((i) => m.P[i].x < m.b.x - 1.5 && uzoq(m, i) > 2.5 && uzoq(m, i) < 7) },
  { nom: "Siz to'p oldingiz: sheriklar otiladi", kutiladi: "To'p sizda, siz oldinga yuguryapsiz: 3 soniya ichida ikki sherik to'pdan oldinga yugurayotgan", kerak: 0.7,
    biz: [[-10, 1], [-6, 0], [-5, 7], [-4, -6]], ular: [[6, 0], [3, 4], [-9, 3], [-10, -5]], siz: true, T: 3, davom: (m, B) => m.P.filter((p) => p.team === 0 && p.role !== 'dv' && p.i !== m.u && otildi(m, B, p.i)).length > 1 },
];
function oyna(z, seed, yangi, yoz) {
  const oy = seed % 2 ? -1 : 1, HAR = { ega(m, p) { p.fintT = 9; p.reja = null; p.dx = z.yur ? z.yur[0] : 0; p.dy = z.yur ? oy * z.yur[1] : 0; p.run = false; return true; } }, him = z.top > 5;
  const m = S.createMatch(Object.assign({ seed: 9800 + seed, diff: 1, tabiiy: true, kocha: true, half: 120, aql: [yangi ? A.YANGI : null, him ? HAR : null] }, z.siz ? null : { user: false, auto: true }));
  let r = (seed * 7919 + 13) >>> 0; const sil = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return (r / 4294967296 - 0.5) * 0.8; };
  const qoy = (p, x, y) => { p.x = p.px = x + sil(); p.y = p.py = oy * (y + sil()); p.vx = p.vy = 0; p.tx = p.x; p.ty = p.y; p.spot = null; p.vz = null; };
  let joy = z.biz; if (z.siz) { const boshqa = m.P.filter((p) => p.team === 0 && p.role !== 'dv' && p.i !== m.u); qoy(m.P[m.u], ...z.biz[1]); [0, 2, 3].forEach((k, n) => qoy(boshqa[n], ...z.biz[k])); } else joy.forEach(([x, y], k) => qoy(m.P[k + 1], x, y));
  z.ular.forEach(([x, y], k) => qoy(m.P[k + 6], x, y));
  const o = m.P[z.siz ? m.u : z.top], b = m.b, s = o.team ? -1 : 1; m.t = 20; b.owner = b.last = o.i; b.kicker = b.passTo = -1; b.kickT = m.t - 3; b.x = b.px = o.x + 0.45 * s; b.y = b.py = o.y; o.got = m.t; o.touchT = 0; o.qab = null; o.fx = s; o.fy = 0; m.ctrl = o.team; m.transT = m.t; m.brainT = 0;
  for (const p of m.P) if (p !== o) { const dx = b.x - p.x, dy = b.y - p.y, d = hyp(dx, dy) || 1; p.fx = dx / d; p.fy = dy / d; }
  const B = { b: { x: b.x, y: b.y } }; let n = 0, h = 0;
  for (let k = 0; k * DT < z.T; k++) {
    const t = k * DT; if (him) { for (const i of BIZ) m.P[i].tackT = Math.max(m.P[i].tackT, 0.3); if (!z.yur) { o.vx = o.vy = 0; b.x = o.x - 0.45; b.y = o.y; b.z = b.vx = b.vy = b.vz = 0; } }
    S.step(m, z.siz ? { mx: 1, my: 0, sprint: true } : null); m.ev.length = 0;
    if (z.davom && z.davom(m, B, t)) return true;
    if (yoz && k % 15 === 0) console.log(t.toFixed(1), "to'p", b.owner, `${b.x.toFixed(1)},${(oy * b.y).toFixed(1)}`, m.P.filter((p) => p.role !== 'dv').map((p) => `${p.i}:${p.team === (him ? 0 : 0) ? p.ish : ''} ${p.x.toFixed(1)},${(oy * p.y).toFixed(1)}`).join(' | '));
    if (m.phase !== 'play') return z.davom || z.saqla ? !!z.saqla && m.score[0] > 0 : null;
    if (b.owner >= 0 && m.P[b.owner].team !== o.team) return him ? null : z.siz ? null : z.ulush ? null : false; // to'pni oldirdik: qarshi hujum chiqmadi
    if (z.ulush && t >= z.ulush[0]) { n++; if (z.shart(m)) h++; }
  }
  return z.davom ? false : z.ulush ? h / n >= z.ulush[1] : !!z.oxir(m, B);
}
function baho(z, N, yangi) { let ha = 0, n = 0; for (let s = 1; s <= N; s++) { const r = oyna(z, s, yangi); if (r === null) continue; n++; if (r) ha++; } return { ulush: n ? ha / n : 0, n }; }

if (require.main === module) {
  const N = +process.argv[2] || 40, faqat = +process.argv[3] || 0, t0 = Date.now(); let otdi = 0, jami = 0; const f = (x) => `${Math.round(100 * x)}%`;
  if (process.argv[4]) { for (const s of process.argv[4].split(',')) console.log(s, oyna(SAHNA[faqat - 1], +s, process.argv[5] !== 'eski', true)); return; } // bitta takrorni yozib ko'rsatadi
  console.log(`${N} takrordan. Sahna`.padEnd(52) + 'Hozirgi'.padStart(9) + 'Yangi'.padStart(8) + 'Kerak'.padStart(8));
  SAHNA.forEach((z, k) => {
    if (faqat && faqat !== k + 1) return; const e = baho(z, N, false), y = baho(z, N, true), ok = y.ulush >= z.kerak && y.n >= N * 0.6; jami++; if (ok) otdi++;
    console.log(`${String(k + 1).padStart(2)}. ${z.nom}`.padEnd(52) + f(e.ulush).padStart(9) + f(y.ulush).padStart(8) + f(z.kerak).padStart(8) + (ok ? "   o'tdi" : "   O'TMADI") + (y.n < N ? ` (${y.n} ta takror hisobda)` : '')); console.log(`    Kutiladi: ${z.kutiladi}`);
  });
  console.log(`\nJami: ${otdi}/${jami} o'tdi, ${((Date.now() - t0) / 1000).toFixed(1).replace('.', ',')} s`); process.exitCode = otdi === jami ? 0 : 1;
}
module.exports = { SAHNA, baho };
