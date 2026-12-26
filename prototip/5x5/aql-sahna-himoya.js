/* 12 ta himoya sahnasi (docs/4-aql-rejasi.md, A3).
   node aql-sahna-himoya.js [takrorlar soni, 40] [sahna raqami]
   Hujum biz (darvoza o'ngda, x = 22), himoya raqib: hozirgi yoki yangi aql bilan. To'pli odam sahnada aytilgan ishni qiladi: turadi, yuguradi yoki bitta pas beradi.
   Tekshiruv faqat maydondagi holatga qaraydi (kim to'p bilan darvoza orasida, qancha uzoqda), aqlning ichki nomlariga emas. 11-12 da himoyadagi jamoa biz: o'zingiz bosasiz yoki turib qolasiz.
   Joylar har takrorda 0,4 m gacha siljiydi, yarmida maydon aks ettiriladi. */
'use strict';
const S = require('./sim.js'), A = require('./aql.js'), { hyp, L } = S, DT = S.DT;
const ORQA = 1, CHAP = 2, ONG = 3, OLD = 4, R = (i) => 5 + i, HJ = [6, 7, 8, 9]; // raqib: R(1) orqa, R(2) chap, R(3) ong, R(4) old
// to'pga nisbatan joy. a: darvoza tomonga necha metr, l: to'p-darvoza chizig'idan necha metr chetda, d: masofa, c: musbat bo'lsa chiziq (chet) tomonda, manfiy bo'lsa markaz tomonda
const joyi = (m, p) => { const b = m.b, gx = L - b.x, gd = hyp(gx, b.y), nx = gx / gd, ny = -b.y / gd, dx = p.x - b.x, dy = p.y - b.y, yon = dy * nx - dx * ny; return { a: dx * nx + dy * ny, l: Math.abs(yon), d: hyp(dx, dy), c: yon * Math.sign(b.y || 1) }; };
const eng = (m, T) => T.map((i) => joyi(m, m.P[i])).sort((c, d) => c.d - d.d)[0]; // to'pga eng yaqin himoyachi

/* joy: [hujumchilar], [himoyachilar]; top: to'p kimda; yur: [x, y, sprintmi]; pas: [kimga, qachon, tezlik]; kir: [kim, x, y] shu joyga yuguradi; qoq: aldanib qolgan himoyachi
   ok turlari: davom (bir marta bo'lsa yetadi), ulush (qachondan, vaqtning qancha qismi) + shart, hamma (boshidan oxirigacha buzilmasin), oxir (oxirida) */
const SAHNA = [
  { nom: "Bosuvchi aldandi, ikkinchisi yopadi", kutiladi: "To'pli odam bosuvchidan o'tib darvozaga yugurdi: 1,3 soniya ichida boshqa himoyachi uning oldida, 2,2 m dan yaqin", kerak: 0.75,
    biz: [[-6, 2], [1, 0], [2, 8], [8, -5]], ular: [[9, -4], [3.5, 6.5], [0.4, 0.3], [4.5, -3.5]], top: CHAP, yur: [1, 0, true], qoq: R(3), T: 1.3, davom: (m) => HJ.some((i) => { const q = joyi(m, m.P[i]); return i !== R(3) && q.a > 0.4 && q.d < 2.2; }) },
  { nom: 'Aldangan odam qaytadi', kutiladi: "Aldangan bosuvchi turib qolmaydi: 2,4 soniya ichida yana to'p bilan darvoza orasida", kerak: 0.6,
    biz: [[-6, 2], [-3, 0], [-1, 8], [6, -5]], ular: [[8, -4], [2, 6], [-3.4, 0.3], [4, -1]], top: CHAP, yur: [0.45, 0, false], qoq: R(3), T: 2.4, davom: (m, B, t) => t > 1.2 && joyi(m, m.P[R(3)]).a > 0 },
  { nom: 'Qoplovchi joyida', kutiladi: "To'pli odam turibdi, bosuvchi oldida: vaqtning yarmidan ko'pida uning ortida, to'pdan 2,5–6,5 m da yana bir himoyachi bor", kerak: 0.75,
    biz: [[-7, -3], [0, 1], [1, -9], [8, 5]], ular: [[10.3, 4.6], [3.5, -8], [2, 1], [5, -6]], top: CHAP, T: 2.6, ulush: [1.1, 0.55], shart: (m) => HJ.some((i) => { const q = joyi(m, m.P[i]); return q.a > 2.5 && q.d < 6.5 && q.l < 3; }) },
  { nom: 'Chetga haydaydi', kutiladi: "To'p qanotda: bosuvchi markaz tomonda turadi, chiziq tomonni ochiq qoldiradi", kerak: 0.7,
    biz: [[-7, 0], [-2, -7], [2, 5.5], [9, 0]], ular: [[11, 0], [0, -6], [5, 4], [6, 1]], top: ONG, T: 2.4, ulush: [1, 0.6], shart: (m) => { const q = eng(m, HJ); return q.d < 3 && q.a > 0 && q.c < -0.12; } },
  { nom: 'Ikki kishiga qarshi bitta', kutiladi: "Bitta himoyachi ikki kishiga qarshi: 1,2 soniya tashlanmaydi, to'p bilan darvoza orasida qoladi", kerak: 0.75,
    biz: [[-7, 0], [0, -3], [1, 4], [-6, 7]], ular: [[5, -1], [-6, 5], [-7, -3], [-8, 1]], top: CHAP, yur: [0.8, 0.05, false], T: 1.2, hamma: (m) => { const p = m.P[R(1)]; return !p.hm && !p.pdk && p.stun < 0.1 && joyi(m, p).a > -0.2; } },
  { nom: 'Uzoq ustun yopiq', kutiladi: "To'p qanotda, darvozaga yaqin, narigi tomondan bitta raqib kiryapti: himoyachi undan 2,2 m dan yaqin va darvoza tomonda", kerak: 0.75,
    biz: [[3, 2], [9, -8], [13, 8], [8, 3]], ular: [[14, 2], [13, -2], [9.5, 4], [14, 6]], top: ONG, kir: [CHAP, 18.5, -2.4], T: 2, oxir: (m) => { const a = m.P[CHAP]; return HJ.some((i) => { const p = m.P[i]; return hyp(p.x - a.x, p.y - a.y) < 2.2 && hyp(L - p.x, p.y) < hyp(L - a.x, a.y) + 0.4; }); } },
  { nom: "To'p ortiga qaytish", kutiladi: "To'p yo'qotildi, uch himoyachi oldinda qolib ketgan: 3 soniyada kamida uchtasi to'p bilan darvoza orasida", kerak: 0.75,
    biz: [[-10, 2], [-6, -4], [-3, 5], [3, 0]], ular: [[6, 1], [-8, -7], [-7, 7], [-11, -1]], top: CHAP, yur: [0.55, 0, false], T: 3, oxir: (m) => HJ.filter((i) => m.P[i].x > m.b.x).length >= 3 },
  { nom: 'Belgisiz tashlanmaydi', kutiladi: "To'p oyoq tagida, hujumchi qarab turibdi: 1,3 soniya ichida hech kim to'pga tashlanmaydi", kerak: 0.75,
    biz: [[-7, -3], [0, 1], [1, -9], [8, 5]], ular: [[10, 4], [3.5, -8], [1.7, 0.9], [5, 0]], top: CHAP, T: 1.3, hamma: (m) => !HJ.some((i) => m.P[i].hm || m.P[i].pdk) },
  { nom: 'Orqasi bilan qabul', kutiladi: "Oldingi raqib to'pni darvozaga orqasi bilan oldi: 0,8 soniya ichida himoyachi to'pga 1,3 m gacha yaqinlashadi", kerak: 0.75,
    biz: [[-5, 0], [1, -7], [1, 7], [8, 0]], ular: [[11, 0.3], [3, -6], [3, 6], [-1, 2]], top: ORQA, pas: [OLD, 0.1, 12], T: 2.4, qabul: 0.8, davom: (m) => HJ.some((i) => joyi(m, m.P[i]).d < 1.3) },
  { nom: "Yo'l to'siladi", kutiladi: "Yaqin va oldindagi sherikka (8 m) pas yo'li vaqtning yarmidan ko'pida yopiq yoki yarim yopiq", kerak: 0.7,
    biz: [[-7, -3], [0, -2], [6, 5], [7, -9]], ular: [[9, 0], [8.5, -8], [8.3, 5.5], [2, -1.8]], top: CHAP, T: 2.6, ulush: [1, 0.55], shart: (m) => S.lane(m, m.b.x, m.b.y, m.P[ONG].x, m.P[ONG].y, 0, 9, true) < 0.6 },
];
function oyna(z, seed, yangi, yoz) {
  const oy = seed % 2 ? -1 : 1, HAR = { // hujumchilar faqat sahnada aytilganini qiladi
    ega(m, p) { const y = z.yur && p.i === z.top ? z.yur : null; p.fintT = 9; p.reja = null; p.dx = y ? y[0] : 0; p.dy = y ? oy * y[1] : 0; p.run = !!(y && y[2]); return true; },
    hujum(m, p, dt, I) { if (!z.kir || p.i !== z.kir[0]) return false; I.goTo(p, z.kir[1], oy * z.kir[2], true); return true; },
  };
  const m = S.createMatch({ seed: 9000 + seed, user: false, auto: true, diff: 1, tabiiy: true, kocha: true, half: 120, aql: [HAR, yangi ? A.YANGI : null] });
  let r = (seed * 7919 + 13) >>> 0; const sil = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return (r / 4294967296 - 0.5) * 0.8; };
  const qoy = (p, x, y) => { p.x = p.px = x + sil(); p.y = p.py = oy * (y + sil()); p.vx = p.vy = 0; p.tx = p.x; p.ty = p.y; p.spot = null; p.vz = null; };
  z.biz.forEach(([x, y], k) => qoy(m.P[k + 1], x, y)); z.ular.forEach(([x, y], k) => qoy(m.P[k + 6], x, y));
  const o = m.P[z.top], b = m.b; b.owner = b.last = o.i; b.kicker = b.passTo = -1; b.x = b.px = o.x + 0.45; b.y = b.py = o.y; o.got = m.t - 2; o.touchT = 0; o.qab = null; o.fx = 1; o.fy = 0; m.ctrl = 0; m.transT = -99; m.brainT = 0;
  for (const p of m.P) if (p !== o) { const dx = b.x - p.x, dy = b.y - p.y, d = hyp(dx, dy) || 1; p.fx = dx / d; p.fy = dy / d; }
  if (z.qoq !== undefined) { m.P[z.qoq].stun = 0.7; m.P[z.qoq].noT = 0.8; }
  const kuz = () => (oy > 0 ? m : Object.assign({}, m, { P: m.P.map((p) => Object.assign({}, p, { y: -p.y, vy: -p.vy })), b: Object.assign({}, m.b, { y: -m.b.y, vy: -m.b.vy }) })), B = kuz();
  let tepdi = false, bor = false, n = 0, h = 0, butun = true, oldi = -1;
  for (let k = 0; k * DT < z.T; k++) {
    const t = k * DT;
    if (!z.yur && !tepdi && b.owner === o.i) { o.vx = o.vy = 0; b.x = o.x + 0.45; b.y = o.y; b.z = b.vx = b.vy = b.vz = 0; }
    if (!z.hamma) for (const i of HJ) m.P[i].tackT = Math.max(m.P[i].tackT, 0.3); // tashlanish faqat u tekshirilayotgan sahnada bor
    if (z.pas && !tepdi && t >= z.pas[1]) {
      const q = m.P[z.pas[0]], dx = q.x - b.x, dy = q.y - b.y, d = hyp(dx, dy); tepdi = true;
      Object.assign(b, { owner: -1, kicker: o.i, last: o.i, kickT: m.t, kind: 'pas', passTo: q.i, otsin: -1, rolled: {}, vx: (dx / d) * z.pas[2], vy: (dy / d) * z.pas[2], vz: 0 }); o.noT = 0.35; m.brainT = 0; q.spot = { x: q.x, y: q.y }; q.pos = 9;
    }
    S.step(m, null); m.ev.length = 0; if (m.phase !== 'play') return null; if (b.owner >= 0 && m.P[b.owner].team === 1) return z.hamma ? false : z.pas ? true : null;
    if (yoz && k % 15 === 0) console.log(t.toFixed(1), "to'p", `${b.x.toFixed(1)},${(oy * b.y).toFixed(1)}`, HJ.map((i) => { const p = m.P[i]; return `${i}:${p.ish} ${p.x.toFixed(1)},${(oy * p.y).toFixed(1)}${p.stun > 0 ? '*' : ''}`; }).join(' | '));
    const q = kuz(); if (oldi < 0 && z.qabul && b.owner === z.pas[0]) oldi = t;
    if (z.davom && !bor && (!z.qabul || (oldi >= 0 && t - oldi < z.qabul)) && z.davom(q, B, t)) bor = true;
    if (z.ulush && t >= z.ulush[0]) { n++; if (z.shart(q)) h++; } if (z.hamma && !z.hamma(q)) butun = false;
  }
  if (z.qabul && oldi < 0) return null;
  return (!z.davom || bor) && (!z.ulush || h / n >= z.ulush[1]) && butun && (!z.oxir || !!z.oxir(kuz(), B));
}
function baho(z, N, yangi) { let ha = 0, n = 0; for (let s = 1; s <= N; s++) { const r = (z.oyna || oyna)(z, s, yangi); if (r === null) continue; n++; if (r) ha++; } return { ulush: n ? ha / n : 0, n }; }

/* Siz himoyadasiz (chapdagi darvoza bizniki). To'pli raqib tik turmaydi, sekin olib yuradi. siz: 'bosadi' (to'pga borasiz) yoki 'turadi' */
function sizBilan(z, seed, yangi) {
  const oy = seed % 2 ? -1 : 1, HAR = { ega(m, p) { p.fintT = 9; p.reja = null; p.dx = -0.4; p.dy = 0; p.run = false; return true; } };
  const m = S.createMatch({ seed: 9500 + seed, diff: 1, tabiiy: true, kocha: true, half: 120, aql: [yangi ? A.YANGI : null, HAR] });
  let r = (seed * 7919 + 13) >>> 0; const sil = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return (r / 4294967296 - 0.5) * 0.8; };
  const qoy = (p, x, y) => { p.x = p.px = x + sil(); p.y = p.py = oy * (y + sil()); p.vx = p.vy = 0; p.tx = p.x; p.ty = p.y; p.spot = null; p.vz = null; };
  const u = m.P[m.u], boshqa = m.P.filter((p) => p.team === 0 && p.role !== 'dv' && p !== u); qoy(u, z.men[0], z.men[1]); z.biz.forEach(([x, y], k) => qoy(boshqa[k], x, y)); z.ular.forEach(([x, y], k) => qoy(m.P[k + 6], x, y));
  const o = m.P[6], b = m.b; b.owner = b.last = o.i; b.kicker = b.passTo = -1; b.x = b.px = o.x - 0.45; b.y = b.py = o.y; o.got = m.t - 2; o.touchT = 0; o.qab = null; o.fx = -1; o.fy = 0; m.ctrl = 1; m.transT = -99; m.brainT = 0;
  let n = 0, h = 0;
  for (let k = 0; k * DT < z.T; k++) {
    const t = k * DT, dx = b.x - 1.4 - u.x, dy = b.y - u.y, d = hyp(dx, dy) || 1; for (const p of m.P) p.tackT = Math.max(p.tackT, 0.3);
    S.step(m, z.siz === 'bosadi' ? { mx: d > 0.3 ? dx / d : 0, my: d > 0.3 ? dy / d : 0, sprint: d > 3 } : { mx: 0, my: 0 }); m.ev.length = 0; if (m.phase !== 'play' || b.owner !== o.i) return null;
    if (t >= z.ulush[0]) { n++; if (z.shart(m, boshqa, o)) h++; }
  }
  return h / n >= z.ulush[1];
}
const orada = (m, p) => { const b = m.b, gx = -L - b.x, gd = hyp(gx, b.y), nx = gx / gd, ny = -b.y / gd, dx = p.x - b.x, dy = p.y - b.y; return { a: dx * nx + dy * ny, d: hyp(dx, dy), l: Math.abs(dy * nx - dx * ny) }; };
SAHNA.push(
  { nom: 'Siz bosyapsiz: sherik qoplaydi', kutiladi: "Siz to'pli raqibning oldidasiz: vaqtning yarmidan ko'pida ortingizda, to'pdan 2,5–7 m da sherik turadi, boshqa sherik to'pga yopishmaydi", kerak: 0.75, oyna: sizBilan, siz: 'bosadi', T: 3,
    men: [3, 1], biz: [[-4, 6], [-3, -6], [0, -3]], ular: [[6, 0], [2, -8], [0, 7], [-5, 2]], ulush: [1.2, 0.55], shart: (m, T) => T.some((p) => { const q = orada(m, p); return q.a > 2.2 && q.d < 7 && q.l < 3; }) && !T.some((p) => orada(m, p).d < 1.8) },
  { nom: 'Siz turib qoldingiz: sherik bosadi', kutiladi: "To'pga eng yaqin siz, lekin qimirlamayapsiz: 1,5 soniyadan keyin sherik to'pli raqibning oldida, 3 m dan yaqin", kerak: 0.75, oyna: sizBilan, siz: 'turadi', T: 3,
    men: [2, 5], biz: [[-6, 2], [-3, -6], [-1, -2]], ular: [[7, 1], [2, -8], [0, 9], [-6, 3]], ulush: [1.5, 0.55], shart: (m, T) => T.some((p) => { const q = orada(m, p); return q.a > 0 && q.d < 3; }) },
);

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
