/* 20 ta tayyor sahna (docs/4-aql-rejasi.md, 9-bo'lim, 2-band): 1-12 to'psiz harakat (A1), 13-20 to'pli qaror (A2).
   node aql-sahna.js [takrorlar soni, 40] [sahna raqami]
   Har sahnada odamlar oldindan qo'yib chiqiladi, "kutiladi" qatori esa nima bo'lishi kerakligini aytadi. Tekshiruv faqat maydondagi holatga qaraydi
   (kim qayerda, pas yo'li ochiqmi), aqlning ichki nomlariga emas. Shuning uchun hozirgi va yangi aqlni bir xil o'lchaydi.
   Hujum qilayotgan jamoa biz (darvoza o'ngda, x = 22), raqib doim hozirgi himoya bilan o'ynaydi. Joylar har takrorda 0,5 m gacha siljiydi, yarmida maydon aks ettiriladi.
   1-12 da to'pli odam sahnada aytilgan ishni qiladi, 13-20 da u o'zi hal qiladi. */
'use strict';
const S = require('./sim.js'), A = require('./aql.js'), { hyp } = S, DT = S.DT;
const ORQA = 1, CHAP = 2, ONG = 3, OLD = 4, R = (i) => 5 + i; // raqib: R(1) orqa, R(2) chap, R(3) ong, R(4) old

/* joy: [bizning 4 maydon futbolchisi], [raqibning 4 tasi]; top: to'p kimda; pas: [kimga, qachon, tezlik]; yur: to'pli odam qayoqqa ketadi [x, y, sprintmi]; siz: sizning yugurishingiz
   kerak: shu sahna o'tgan hisoblanishi uchun takrorlarning kamida shuncha qismi kutilgandek bo'lishi shart */
const SAHNA = [
  { nom: 'Devor', kutiladi: "Pas bergan odam darrov yuguradi: pasdan keyin 2 soniyada kamida 6 m oldinda va o'z himoyachisiga yetib olgan (orada 1 m dan kam)", kerak: 0.7,
    biz: [[-6, -3], [0, -8], [1, 6], [6.5, -0.5]], ular: [[8.8, -0.4], [3.2, 5.6], [3.5, -6], [-1, -2]], top: ONG, pas: [OLD, 0.2, 11], T: 2.2,
    ok: (m, B) => m.P[ONG].x - B.P[ONG].x >= 6 && m.P[ONG].x > m.P[R(2)].x - 1 },
  { nom: 'Orqaga kirish', kutiladi: "To'pli odam bosimsiz: 3 soniya ichida bitta sherik oldinga yugurib, o'z qo'riqchisiga yetib oladi (orada 1 m dan kam)", kerak: 0.7,
    biz: [[-6, 2], [0, -3], [3, 8], [6.5, 1.5]], ular: [[9, 1], [5.5, 6.5], [3.6, -2.4], [-3, 2]], top: CHAP, T: 3, davom: (m, B) => [ONG, OLD, ORQA].some((i) => { const p = m.P[i], w = qor(m, p); return p.vx > 4 && p.x > w.x - 1 && p.x > m.b.x + 3; }) },
  { nom: 'Uchinchi odam', kutiladi: "A dan B ga pas ketganda, to'p yetib borguncha uchinchi sherik oldinga yugurayotgan bo'ladi", kerak: 0.7,
    biz: [[-7, 1], [1, -6], [0, 5], [7, 0]], ular: [[9, 0], [2.5, 4.4], [3.4, -5], [-4, 1]], top: ORQA, pas: [CHAP, 0.2, 10], T: 1.5, davom: (m, B) => [ONG, OLD].some((i) => m.P[i].vx > 2.5 && hyp(m.P[i].vx, m.P[i].vy) > 4.5) },
  { nom: 'Ustun', kutiladi: "Oldingi odamga pas ketdi: 1,8 soniyada uning ikki yonida bittadan sherik bor, kamida bittasi oldinga yuguryapti", kerak: 0.7,
    biz: [[-5, 0], [2, -6], [2, 6], [9, 0]], ular: [[11.2, 0], [4.2, 4.8], [4.2, -4.8], [-2, 3]], top: ORQA, pas: [OLD, 0.2, 13], T: 1.8,
    ok: (m) => { const o = m.P[OLD], q = [ORQA, CHAP, ONG].map((i) => m.P[i]).filter((p) => hyp(p.x - o.x, p.y - o.y) < 11); return q.some((p) => p.y > o.y + 1.5) && q.some((p) => p.y < o.y - 1.5) && q.some((p) => p.vx > 3); } },
  { nom: 'Almashish', kutiladi: "Yonga pas: bergan odam oldinga ketadi (1,8 soniyada 4 m), uning o'rniga boshqa sherik yaqinlashadi", kerak: 0.6,
    biz: [[-5, 3], [-4, -6], [-4, 10], [6, 0]], ular: [[8.4, 0], [-1.5, 8], [-1.8, -5], [-2.6, 2.7]], top: ORQA, pas: [ONG, 0.2, 9], T: 1.8,
    ok: (m, B) => { const a = B.P[ORQA], d = (p) => hyp(p.x - a.x, p.y - a.y); return m.P[ORQA].x - a.x >= 4 && [CHAP, OLD].some((i) => d(m.P[i]) < 5.5 || d(B.P[i]) - d(m.P[i]) > 2.5); } },
  { nom: 'Joy ochish', kutiladi: "Yugurish yo'lida turgan sherik 1,6 soniyada kamida 3 m chetga chiqadi va qo'riqchisini kamida 2 m ergashtiradi", kerak: 0.6,
    biz: [[-6, -4], [0, -7], [2, 4], [9, 3]], ular: [[11, 2.6], [4, 3], [2.4, -6], [-3, -3]], top: ONG, pas: [CHAP, 0.2, 11], T: 1.8,
    ok: (m, B) => { const s = (i) => hyp(m.P[i].x - B.P[i].x, m.P[i].y - B.P[i].y); return s(OLD) >= 3 && s(R(1)) >= 2; } },
  { nom: 'Uzoq ustun', kutiladi: "To'p qanotda, darvozaga yaqin: 1,8 soniyada bitta sherik uzoq ustun oldida bo'ladi", kerak: 0.7,
    biz: [[3, 2], [9, -5], [14, 11], [12, 2]], ular: [[15.5, 2], [15.5, 8.6], [12, -3.6], [6, 3]], top: ONG, T: 2.2, davom: (m) => [ORQA, CHAP, OLD].some((i) => m.P[i].x > 15.5 && m.P[i].y < 0.5 && m.P[i].y > -5.5) },
  { nom: 'Kenglik', kutiladi: "Hamma o'rtada to'planib qolgan: 2,5 soniyada jamoa eniga kamida 11 m yoyiladi va bitta odam chetga chiqadi", kerak: 0.8,
    biz: [[-7, 0], [-2, -2], [-1, 2], [5, 0]], ular: [[7.4, 0], [1.2, 1.8], [0.3, -1.8], [-4, 0]], top: ORQA, T: 2.5,
    ok: (m) => { const y = [ORQA, CHAP, ONG, OLD].map((i) => m.P[i].y); return Math.max(...y) - Math.min(...y) >= 11 && y.some((q) => Math.abs(q) > 6.5); } },
  { nom: 'Xavfsiz yordam', kutiladi: "To'pli odam bosim ostida, sheriklar uzoqda: 1,2–2,6 soniya oralig'ining ko'p qismida 9 m dan yaqin ochiq sherik bor", kerak: 0.75,
    biz: [[-6, -1], [-1, -10], [-1, 10], [5, 0]], ular: [[6.3, 0], [2, 8.4], [2, -8.4], [-3, -1]], top: OLD, T: 2.6, ulush: [1.2, 0.5], shart: (m) => ochiqlar(m, OLD).some((p) => hyp(p.x - m.b.x, p.y - m.b.y) < 9) },
  { nom: "Ikki kishi bitta himoyachiga qarshi", kutiladi: "To'pli odam yuguryapti: 0,6–1,8 soniyada sherik u bilan yonma-yon (2,5 m dan ortiq qolmaydi). Himoyachi ikkovini yopolmaydi: yo sherik ochiq, yo darvozaga yo'l ochiq", kerak: 0.75,
    biz: [[-6, 0], [4, -3], [3, 4], [-3, 7]], ular: [[11, 0], [0, 3], [0, -3], [-6, 2]], top: CHAP, yur: [1, 0.1, true], T: 1.8, ulush: [0.6, 0.6], shart: (m) => { const p = m.P[ONG]; return p.x > m.b.x - 2.5 && Math.abs(p.y - m.b.y) > 3 && (A.ochiq(m, p) || S.lane(m, m.b.x, m.b.y, 16, 0, 0, 14, false) > 0.6); } },
  { nom: 'Bosuvchi aldandi', kutiladi: "To'pli odam bosuvchidan o'tdi: 2 soniya ichida oldinda yugurayotgan sherik ham, ochiq sherik ham bor", kerak: 0.75,
    biz: [[-6, 2], [1, 0], [2, 7], [7, -3]], ular: [[9.2, -2.4], [4.2, 5.8], [0.2, 0.2], [-4, 2]], top: CHAP, yur: [1, 0, true], qoq: R(3), T: 2,
    davom: (m) => [ORQA, ONG, OLD].some((i) => m.P[i].vx > 4 && m.P[i].x > m.b.x) && ochiqlar(m, CHAP).length > 0 },
  { nom: 'Siz orqaga kirdingiz', kutiladi: "Siz himoya ortiga yugurdingiz: sheriklar sizning yo'lingizga kirmaydi (4 m), to'pli odamning yonida ochiq yordamchi bor", kerak: 0.75,
    biz: [[-7, 1], [0, -3], [3, 6], [8, -2]], ular: [[10.4, -1.6], [5, 5], [1.6, -2.4], [-4, 0]], top: CHAP, siz: [1, -0.25], T: 1.8, ulush: [0.6, 0.45], shart: (m) => ochiqlar(m, CHAP).some((p) => p.i !== ONG && hyp(p.x - m.b.x, p.y - m.b.y) < 10),
    ok: (m) => [ORQA, OLD].every((i) => hyp(m.P[i].x - m.P[ONG].x, m.P[i].y - m.P[ONG].y) > 4) },
];
/* To'pli qaror. pas: to'p shu odamga uzatiladi, keyin u o'zi hal qiladi; pas bo'lmasa, to'p boshidan unda. sora: siz to'p so'raysiz.
   natija(L, m, B): L da voqealar tartib bilan: { t, k: 'pas' | 'zarba' | 'ol', i: kim, q: kimga }. null: sahna boshlanmay buzildi */
const birinchi = (L, k) => L.find((e) => e.k === k), oldi = (L, i, t) => L.find((e) => e.k === 'ol' && e.i === i && e.t > (t || 0));
SAHNA.push(
  { nom: 'Devor qaytadi', kutiladi: "Pas bergan odam yugurdi, himoyachisi joyida qoldi: sherigi to'pni unga 1,2 soniya ichida qaytaradi", kerak: 0.6,
    biz: [[-6, 6], [2, -4], [-2, 8], [6.5, 1.5]], ular: [[8.7, 1.5], [3.6, -4], [0, 6.6], [-3, 5]], top: CHAP, pas: [OLD, 0.1, 11], yugur: [CHAP, 13, -5], qoq: R(2), T: 2.6,
    natija: (L) => { const e = oldi(L, OLD); if (!e) return null; const p = L.find((q) => q.k === 'pas' && q.i === OLD); return !!p && p.q === CHAP && p.t - e.t < 1.2; } },
  { nom: 'Bir teginishda pas', kutiladi: "To'p kelayotgan odamga bosuvchi yaqinlashdi, oldida ochiq sherik bor: to'pni to'xtatmay (0,45 soniyada) uzatadi", kerak: 0.6,
    biz: [[-8, 0], [0, -5], [5, 0], [8, 9]], ular: [[10, 1], [0.2, -3.4], [9, 8], [-5, 0]], top: ORQA, pas: [CHAP, 0.1, 11], T: 2.2,
    natija: (L) => { const e = oldi(L, CHAP); if (!e) return null; const p = L.find((q) => q.k === 'pas' && q.i === CHAP); return !!p && p.t - e.t < 0.45; } },
  { nom: 'Yakkama-yakka', kutiladi: "Oldida faqat darvozabon, sherigi ortda ochiq: pas bermaydi, o'zi yorib kirib uradi", kerak: 0.9,
    biz: [[-4, 0], [9, 1], [5, 6], [6, -6]], ular: [[4, 1], [2, 5], [3, -5], [-3, 0]], top: CHAP, T: 2.6, natija: (L) => { const e = L.find((q) => q.k !== 'ol'); return !!e && e.k === 'zarba' && e.i === CHAP; } },
  { nom: "So'ralmagan orqaga pas yo'q", kutiladi: "Sherik zarba joyida, siz uning ortidasiz va to'p so'ramadingiz: sizga orqaga pas bermaydi", kerak: 0.9, user: true, siz: [0, 0],
    biz: [[-4, 0], [13, 1], [7, 4], [12, -7]], ular: [[15, 0], [5, 8], [14, -6], [2, 0]], top: CHAP, T: 1.6, natija: (L) => { const p = birinchi(L, 'pas'); return !p || p.q !== ONG; } },
  { nom: "Ochiq, lekin foydasiz", kutiladi: "Bir sherik burchakda butunlay ochiq, ikkinchisi darvoza oldida yarim ochiq: burchakdagiga pas bermaydi (zarba, olib kirish yoki darvoza oldidagiga pas)", kerak: 0.7,
    biz: [[2, 3], [10, -7], [19.5, -12.3], [14.5, 1.5]], ular: [[17, 2.6], [11.8, -6.2], [4, 2], [6, -2]], top: CHAP, T: 2, natija: (L) => { const e = L.find((q) => q.k !== 'ol'); return !e || e.k === 'zarba' || !(e.q === ONG && Math.abs(e.y) > 8 && e.x > 15); } },
  { nom: 'Bosimdan chiqish', kutiladi: "O'z yarmida bosuvchi yopishib keldi, yonida ochiq sherik bor: 1,2 soniya ichida pas beradi va to'p yetib boradi", kerak: 0.7, olish: true,
    biz: [[-10, 0], [-11, 8], [-2, -9], [8, 0]], ular: [[10, 0], [-3.4, 6], [0, -7.6], [-8.4, 0.2]], top: ORQA, T: 2.6, natija: (L) => { const p = birinchi(L, 'pas'), e = p && L.find((q) => q.k === 'ol' && q.t > p.t); return !!p && p.i === ORQA && p.t < 1.2 && !!e && e.i < 5; } },
  { nom: "Bo'sh yo'l", kutiladi: "Oldi ochiq, hech kim bosmayapti: 1,5 soniyada to'p kamida 5 m oldinga siljiydi", kerak: 0.8,
    biz: [[-8, -4], [-4, 1], [-3, 9], [9, -4]], ular: [[11, -3], [6, 7], [8, 2], [1, -9]], top: CHAP, T: 1.5, natija: (L, m, B) => m.b.x - B.P[CHAP].x > 5 },
  { nom: "Siz to'p so'radingiz", kutiladi: "Siz ochiqsiz va to'p so'radingiz: 1,5 soniya ichida pas sizga keladi", kerak: 0.8, user: true, siz: [0.4, 0], sora: 0.1,
    biz: [[-7, -3], [0, -4], [4, 7], [9, -3]], ular: [[11, -2], [9, 2.5], [2.4, -5.2], [-3, -2]], top: CHAP, T: 1.6, natija: (L) => { const p = birinchi(L, 'pas'); return !!p && p.q === ONG && p.t < 1.5; } },
);
const qor = (m, p) => { const M = m.marks[1 - p.team]; for (const k in M) if (M[k] === p.i) return m.P[k]; return S.nearestOpp(m, p.x, p.y, p.team, true).p; };
const ochiqlar = (m, i) => m.P.filter((p) => p.team === 0 && p.i !== i && p.role !== 'dv' && A.ochiq(m, p));

function qoy(z, seed, yangi) {
  const m = S.createMatch({ seed: 7000 + seed, user: !!z.siz, role: 'qanot', auto: !z.siz, diff: 1, tabiiy: true, kocha: true, half: 120, aql: yangi ? [A.YANGI, null] : null });
  let r = (seed * 7919 + 13) >>> 0; const o5 = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296 - 0.5; }, oy = seed % 2 ? -1 : 1; // sahnaning o'z tasodifi
  const joy = (p, x, y) => { p.x = p.px = x + o5(); p.y = p.py = oy * (y + o5()); p.vx = p.vy = 0; p.tx = p.x; p.ty = p.y; p.spot = null; p.vz = null; };
  z.biz.forEach(([x, y], k) => joy(m.P[k + 1], x, y)); z.ular.forEach(([x, y], k) => joy(m.P[k + 6], x, y));
  const o = m.P[z.top], b = m.b; b.owner = b.last = o.i; b.kicker = b.passTo = -1; b.x = b.px = o.x + 0.45; b.y = b.py = o.y; o.got = m.t - 0.5; o.touchT = 0; o.qab = null; o.fx = 1; o.fy = 0; m.ctrl = 0; m.transT = -99; m.brainT = 0;
  for (const p of m.P) { const dx = b.x - p.x, dy = b.y - p.y, d = hyp(dx, dy) || 1; if (p !== o) { p.fx = dx / d; p.fy = dy / d; } }
  if (z.qoq !== undefined) { m.P[z.qoq].stun = 0.7; m.P[z.qoq].noT = 0.8; }
  return { m, oy };
}

// To'pli qaror sahnasi: hamma voqea L ga yoziladi
function oynaQaror(z, seed, yangi) {
  const { m, oy } = qoy(z, seed, yangi), B = { P: m.P.map((p) => ({ x: p.x, y: oy * p.y })) }, o = m.P[z.top], L = [], b = m.b; let tepdi = !z.pas, kt = b.kickT, ega = b.owner; o.think = 0;
  for (let k = 0; k * DT < z.T; k++) {
    const t = k * DT; if (!z.olish) for (const q of m.P) if (q.team === 1) q.tackT = Math.max(q.tackT, 0.5);
    if (!tepdi) { o.think = 1; o.vx = o.vy = o.dx = o.dy = 0; b.owner = o.i; b.x = o.x + 0.45; b.y = o.y; b.z = b.vx = b.vy = b.vz = 0; }
    if (!tepdi && t >= z.pas[1]) {
      const q = m.P[z.pas[0]], dx = q.x - b.x, dy = q.y - b.y, d = hyp(dx, dy); tepdi = true; o.noT = 0.35; m.brainT = 0;
      Object.assign(b, { owner: -1, kicker: o.i, last: o.i, kickT: m.t, kind: 'pas', passTo: q.i, otsin: -1, rolled: {}, vx: (dx / d) * z.pas[2], vy: (dy / d) * z.pas[2], vz: 0 }); kt = b.kickT; ega = -1;
    }
    if (z.yugur && tepdi) { const p = m.P[z.yugur[0]]; if (b.owner !== p.i && b.passTo !== p.i) p.vz = p.spot = { k: 'devor', t: m.t, T: 9, kut: true, x: z.yugur[1], y: oy * z.yugur[2] }, p.pos = 9; }
    S.step(m, z.siz ? { mx: z.siz[0], my: oy * z.siz[1], pass: z.sora !== undefined && Math.abs(t - z.sora) < DT / 2 } : null); m.ev.length = 0; if (m.phase !== 'play') break;
    if (b.kickT !== kt) { kt = b.kickT; if (b.kicker >= 0) L.push({ t, k: b.zar ? 'zarba' : 'pas', i: b.kicker, q: b.passTo, x: b.passTo >= 0 ? m.P[b.passTo].x : 0, y: b.passTo >= 0 ? m.P[b.passTo].y : 0 }); ega = -1; }
    if (b.owner >= 0 && b.owner !== ega) { ega = b.owner; L.push({ t, k: 'ol', i: ega }); }
  }
  return z.natija(L, { b: { x: b.x, y: oy * b.y } }, B);
}
// Bitta takror: true, false yoki null (sahna buzildi: to'p kutilmaganda yo'qoldi)
function oyna(z, seed, yangi) {
  if (z.natija) return oynaQaror(z, seed, yangi);
  const { m, oy } = qoy(z, seed, yangi), B = { P: m.P.map((p) => ({ x: p.x, y: oy * p.y })) }, o = m.P[z.top]; let tepdi = false, bor = false, n = 0, h = 0;
  const kuz = () => (oy > 0 ? m : { P: m.P.map((p) => Object.assign({}, p, { y: -p.y, vy: -p.vy })), marks: m.marks, b: Object.assign({}, m.b, { y: -m.b.y, vy: -m.b.vy }), press: m.press, u: m.u, o: m.o, t: m.t });
  for (let k = 0; k * DT < z.T; k++) {
    const t = k * DT; for (const q of m.P) if (q.team === 1) q.tackT = Math.max(q.tackT, 0.5); // sahnada to'pga tashlanish yo'q: harakat tekshirilyapti, duel emas
    if (m.b.owner === o.i || z.pas) { o.think = 1; if (!z.yur && !tepdi) { const b = m.b; o.vx = o.vy = 0; b.owner = o.i; b.x = o.x + 0.45; b.y = o.y; b.z = b.vx = b.vy = b.vz = 0; } if (!tepdi) { o.dx = z.yur ? z.yur[0] : 0; o.dy = z.yur ? oy * z.yur[1] : 0; o.run = !!(z.yur && z.yur[2]); o.dir = Math.atan2(o.dy, o.dx || 1); } }
    if (z.pas && !tepdi && t >= z.pas[1]) { // pas: to'p qabul qiluvchining oyog'iga
      const q = m.P[z.pas[0]], b = m.b, dx = q.x - b.x, dy = q.y - b.y, d = hyp(dx, dy); tepdi = true;
      Object.assign(b, { owner: -1, kicker: o.i, last: o.i, kickT: m.t, kind: 'pas', passTo: q.i, otsin: -1, rolled: {}, vx: (dx / d) * z.pas[2], vy: (dy / d) * z.pas[2], vz: 0 }); o.noT = 0.35; m.brainT = 0;
    }
    if (tepdi && m.b.owner >= 0 && m.P[m.b.owner].team === 0) m.P[m.b.owner].think = 1; // qabul qilgan odam to'pni ushlab turadi
    S.step(m, z.siz ? { mx: z.siz[0], my: oy * z.siz[1], sprint: true } : null); m.ev.length = 0;
    if (m.phase !== 'play' || m.ctrl !== 0) return null;
    const q = kuz(); if (z.davom && !bor && z.davom(q, B)) bor = true; if (z.ulush && t >= z.ulush[0]) { n++; if (z.shart(q)) h++; }
  }
  return (!z.davom || bor) && (!z.ulush || h / n >= z.ulush[1]) && (!z.ok || !!z.ok(kuz(), B));
}
function baho(z, N, yangi) { let ha = 0, n = 0; for (let s = 1; s <= N; s++) { const r = oyna(z, s, yangi); if (r === null) continue; n++; if (r) ha++; } return { ulush: n ? ha / n : 0, n }; }

if (require.main === module) {
  const N = +process.argv[2] || 40, faqat = +process.argv[3] || 0, t0 = Date.now(); let otdi = 0, jami = 0; const f = (x) => `${Math.round(100 * x)}%`;
  console.log(`${N} takrordan. Sahna`.padEnd(52) + 'Hozirgi'.padStart(9) + 'Yangi'.padStart(8) + 'Kerak'.padStart(8));
  SAHNA.forEach((z, k) => {
    if (faqat && faqat !== k + 1) return; const e = baho(z, N, false), y = baho(z, N, true), ok = y.ulush >= z.kerak && y.n >= N * 0.6; jami++; if (ok) otdi++;
    console.log(`${String(k + 1).padStart(2)}. ${z.nom}`.padEnd(52) + f(e.ulush).padStart(9) + f(y.ulush).padStart(8) + f(z.kerak).padStart(8) + (ok ? "   o'tdi" : "   O'TMADI") + (y.n < N ? ` (${y.n} ta takror hisobda)` : '')); console.log(`    Kutiladi: ${z.kutiladi}`);
  });
  console.log(`\nJami: ${otdi}/${jami} o'tdi, ${((Date.now() - t0) / 1000).toFixed(1).replace('.', ',')} s`); process.exitCode = otdi === jami ? 0 : 1;
}
module.exports = { SAHNA, baho };
