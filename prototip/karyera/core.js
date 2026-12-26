/* Karyera yadrosi: hafta, energiya, liga, kubok, tarkib, voqealar, pul, shartnoma. Grafika va brauzerga bog'liq emas, holat oddiy JSON.
   Tashqaridan: yangi() -> [navbat bo'lsa: javob() -> voqeaYop()] -> tanla() ... -> hol 'match' -> matchSozi() -> [match] -> matchTugadi() -> davom() -> ... -> hol 'yakun' -> keyingiMavsum() */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./malumot.js'), require('./voqealar.js')); else root.Karyera = factory(root.Malumot, root.Voqealar);
})(typeof self !== 'undefined' ? self : this, function (M, VQ) {
  'use strict';
  const V = 6, HAFTALAR = 18, KUBOK_HAFTA = [6, 11, 18];
  // UYQU: bir kechada yetishmayotgan energiyaning qancha qismi tiklanadi. GOL: AI o'ziga qarshi o'ynaganda jamoa boshiga o'rtacha gol (sim.js da o'lchangan)
  const UYQU = 0.3, DAM = 0.2, JAMOA_E = 20, GOL = 2.25, KUCH = 0.03, UY = 1.06, POT = 80;
  // OSISH: bitta mashg'ulot va bitta hafta ko'nikmaning potentsialgacha qolgan yo'lini qancha qisqartiradi. AVTO: sinov o'ynalmasa, foydasi. UY_K: uy maydoni ko'nikma o'lchovida
  const OSISH = 0.022, HAFTA_OSISH = 0.0035, AVTO = 0.8, UY_K = 2.2, KN = Object.keys(M.KONIK), BUTSI = 4, OVOZ = 50, ROL = ['dv', 'orqa', 'chap', 'ong', 'old'];
  // MOSLASH: yangi o'rinda tanlov balidan ayiriladi, har o'ynagan matchda bittaga kamayadi. KUTISH: rad etilsa, necha haftadan keyin yana so'rasa bo'ladi
  const MOSLASH = 5, KUTISH = 3, OTGAN = { forma: 6.6, ishonch: 55, mashq: 70 }, ZAXIRA = { forma: 6.05, ishonch: 45, mashq: 62 };
  const OGIR = { forma: 0.4, mahorat: 0.3, ishonch: 0.15, mashq: 0.15 };
  const BOSH = [2, 4, 5], MATCH_KUN = 6, YARIM = 120;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // Tasodif holatning o'zida saqlanadi: bir xil saqlash bir xil davom etadi
  function rnd(K) { let a = (K.r = (K.r + 0x6d2b79f5) | 0), t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const gauss = (K) => Math.sqrt(-2 * Math.log(1 - rnd(K))) * Math.cos(2 * Math.PI * rnd(K));
  function puasson(K, l) { let k = 0, p = Math.exp(-l), s = p; const u = rnd(K); while (u > s && k < 25) { k++; p *= l / k; s += p; } return k; }
  function aralash(K, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(K) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- Klub va liga ---------- */
  // K.klublar: hozirgi ligadagi 8 klub, id esa klubning doimiy raqami (malumot.js). K.dunyo: uchala liga tarkibi va hamma klub kuchi
  const idK = (K, i) => K.klublar[i === undefined ? K.men : i].id, klub = (K, i) => M.KLUBLAR[idK(K, i)], liga = (K) => M.LIGA[K.liga], jamoa = (K) => M.odamlar(idK(K)), on10 = (v) => Math.round(v / 10) * 10;
  const mukofot = (K, n) => on10(M.PUL[n] * liga(K).pul), ishHaq = (K) => liga(K).ish[2];
  // Do'kon narxi ligaga qarab va har mavsum 15% ga o'sadi: maosh oshsa ham tanlov oson bo'lib qolmaydi
  const narx = (K, id) => on10(M.DOKON[id].narx * liga(K).narx * (1 + 0.15 * Math.min(4, K.mavsum - 1)));
  const TUZ = { bosim: 2, chuqur: 8, qarshi: 5, kocha: -6 }; // uslublar teng kuchda chiqishi uchun: AI matchlarida o'lchangan (docs/3, K4)
  function ligaTuz(K, ids, n) { K.liga = n; K.klublar = ids.map((id) => ({ id, nom: M.KLUBLAR[id].nom, qisqa: M.KLUBLAR[id].qisqa, kuch: K.dunyo.kuch[id] })); }
  const dunyoBosh = () => ({ kuch: M.KLUBLAR.map((k) => k.kuch), lig: [0, 1, 2].map((l) => [...Array(8).keys()].map((i) => l * 8 + i)) });

  /* ---------- Ko'nikma ---------- */
  const mahoratHisob = (s) => { s.mahorat = KN.reduce((a, n) => a + s.k[n], 0) / KN.length; }; // umumiy mahorat: oltitasining o'rtachasi
  // rolga xos farqlar: darvozabon va orqa himoyada, hujumchi zarbada kuchli
  const MOS = { dv: [-6, 2, -6, 0, 2, 8], orqa: [-5, 2, -3, -1, 1, 6], chap: [1, 1, 3, 3, 0, -8], ong: [1, 1, 3, 3, 0, -8], old: [6, -1, 3, 1, -1, -8] };
  // Klubning beshta futbolchisi: o'rtachasi klub kuchiga teng, har birining o'z kuchli va zaif tomoni bor. Mavsum davomida o'zgarmaydi
  function jamoaKon(K, kl) {
    const id = idK(K, kl), T = { r: (id + 1) * 7919 + K.mavsum * 104729 }, u = M.KLUBLAR[id].uslub || {}, P = ROL.map((rol) => { const shax = 2.5 * gauss(T); return Object.fromEntries(KN.map((n, i) => [n, MOS[rol][i] + (u[n] || 0) + shax + 2.5 * gauss(T)])); });
    const o = P.reduce((a, p) => a + KN.reduce((b, n) => b + p[n], 0), 0) / (5 * KN.length), kuch = K.klublar[kl].kuch; for (const p of P) for (const n of KN) p[n] = clamp(p[n] - o + kuch, 20, 95);
    return P;
  }
  // Uy maydonining foydasi. Maydon buzilsa yo'qoladi, saqlanib qolsa mahalla to'lib keladi
  // Mashg'ulot foydasi: avtomat 0,8, sinov 0,6-1,3. Shaxsiy murabbiy pastki chegarani ko'taradi, do'st raqobatchi 10% qo'shadi
  const foyda = (K, ball) => Math.max(K.siz.murab > 0 ? 0.95 : 0, ball === null || ball === undefined ? AVTO : 0.6 + 0.7 * clamp(ball, 0, 1)) * (K.odam.raqib >= 65 ? 1.1 : 1);
  const uyK = (K) => (idK(K) ? UY_K : K.maydon.hal === 'yoq' ? 0 : K.maydon.hal === 'bor' ? UY_K * 1.4 : UY_K);
  const sizKon = (K) => { const k = { ...K.siz.k }, b = K.siz.butsi; if (b) k[b] = Math.min(95, k[b] + BUTSI); return k; };
  const SLOT = (K) => M.POZ[K.siz.poz].slot, rolim = (K) => M.POZ[K.siz.poz].rol;
  // Matchdagi o'n futbolchi. Sizning o'rningizda raqobatchingiz turadi, siz tushganda o'rnini sizning ko'nikmangiz oladi
  function matchKon(K, r) {
    const biz = jamoaKon(K, K.men), ular = jamoaKon(K, r.klub), sur = (i, mah) => { const o = KN.reduce((a, n) => a + biz[i][n], 0) / KN.length; for (const n of KN) biz[i][n] = clamp(biz[i][n] - o + mah, 20, 95); };
    for (const w of K.tarkib) if (w.bosh && w.rol !== rolim(K)) sur(ROL.indexOf(w.rol), w.mahorat); sur(SLOT(K), tanlov(K).raq.mahorat);
    const uy = r.tur === 'liga' ? (r.uy ? uyK(K) : -UY_K) : 0, tz = TUZ[klub(K, r.klub).taktika] || 0; return biz.map((p) => Object.fromEntries(KN.map((n) => [n, p[n] + uy]))).concat(ular.map((p) => Object.fromEntries(KN.map((n) => [n, p[n] - uy + tz]))));
  }
  const usulDaraja = (ochko) => 1 + (ochko >= M.DARAJA_OCHKO[1]) + (ochko >= M.DARAJA_OCHKO[2]);
  const usullar = (K) => Object.fromEntries(Object.keys(M.USUL).map((u) => [u, usulDaraja(K.siz.usul[u])]));
  // Bitta mashg'ulot. ball: sinov natijasi 0..1 yoki null (avtomat)
  function osish(K, tur, ball, charchoq) {
    const s = K.siz, k = M.MASHQ[tur].k, q = foyda(K, ball), dan = {}, ga = {};
    for (const n of k) { dan[n] = s.k[n]; s.k[n] += OSISH * (POT - s.k[n]) * q * (charchoq ? 0.5 : 1) * (k.length > 1 ? 0.6 : 1); ga[n] = s.k[n]; }
    mahoratHisob(s); K.sinovN = { tur, ball: ball === undefined ? null : ball, q, charchoq: !!charchoq, dan, ga, h: K.hafta, kun: K.kun };
  }

  /* ---------- Boshlash ---------- */
  // 8 klub, ikki doira: har kim har kim bilan uyda va safarda
  function taqvim(K) {
    const n = 8, a = aralash(K, [...Array(n).keys()]), T = [];
    for (let r = 0; r < n - 1; r++) {
      const j = [];
      for (let i = 0; i < n / 2; i++) { const x = a[i], y = a[n - 1 - i]; j.push((i ? i % 2 : r % 2) ? [y, x] : [x, y]); }
      T.push(j); a.splice(1, 0, a.pop());
    }
    return T.concat(T.map((j) => j.map(([x, y]) => [y, x])));
  }
  function mavsumBoshi(K) {
    K.hafta = 1; K.kun = 0; K.hol = 'kun'; K.natija = null; K.yakun = null; K.tong = [K.siz.E]; // tong: shu haftaning har kuni ertalabki energiya
    K.jadval = K.klublar.map(() => ({ o: 0, g: 0, d: 0, m: 0, u: 0, t: 0 })); K.turlar = taqvim(K); K.natijalar = [];
    let n = 0; K.reja = []; for (let h = 1; h <= HAFTALAR; h++) { const b = KUBOK_HAFTA.indexOf(h); K.reja.push(h === 1 ? { tur: 'tayyor' } : b >= 0 ? { tur: 'kubok', b } : { tur: 'liga', n: n++ }); }
    const q = aralash(K, [...Array(8).keys()]); K.kubok = { b: 0, juft: [0, 2, 4, 6].map((i) => [q[i], q[i + 1]]), tarix: [], golib: -1 };
    K.hafta_ = { mashq: 0, organ: false, vazifa: '' };
    K.siz.mavsum = { o: 0, asosiy: 0, gol: 0, pas: 0, rey: 0, eng: 0, kirim: 0, chiqim: 0 }; K.siz.butsi = null; K.navbat = []; K.kutil = []; K.taklif = 0; K.takliflar = null;
    K.siz.forma = [5.4, 5.4]; K.maq = maqsadBosh(K); // yangi kelgan futbolchi: tarkibda eng past ball
  }
  /* Mavsum maqsadlari: uchta, mavsum boshida belgilanadi. O'rningiz (asos: necha match asosiy tarkibda, rey: o'rtacha reyting), jamoa (orin) va hissangiz (hissa: gol + golli pas, mah: umumiy mahorat).
     Klub mavsum oxirida har bajarilgani uchun mukofot to'laydi */
  function maqsadBosh(K) {
    const Y = K.tarix[K.tarix.length - 1], kuch = K.klublar[K.men].kuch, d = 1 + K.klublar.filter((k) => k.kuch > kuch).length, L = liga(K);
    const oz = !Y || K.klubdan === K.mavsum || !Y.o || Y.asosiy / Y.o < 0.6 ? { id: 'asos', n: Y ? 10 : 8 } : { id: 'rey', n: clamp(Math.round(Y.rey * 10 + 1) / 10, 7, 8.2) };
    return [oz, { id: 'orin', n: d < 4 ? 2 : d < 7 ? 4 : K.liga ? 6 : 4 }, L.talab === undefined && M.LIGA[K.liga + 1].talab > K.siz.mahorat && K.liga ? { id: 'mah', n: M.LIGA[K.liga + 1].talab } : { id: 'hissa', n: Y ? clamp(Math.round((Y.gol + Y.pas) * 0.9), 10, 30) : 15 }];
  }
  function maqsadlar(K) {
    const S = K.siz.mavsum, q = { asos: S.asosiy, rey: S.o ? S.rey / S.o : 0, orin: orin(K), hissa: S.gol + S.pas, mah: K.siz.mahorat };
    return K.maq.map(({ id, n }) => ({ id, n, hozir: q[id], ok: id === 'orin' ? S.o > 0 && q.orin <= n : q[id] >= n - (id === 'rey' ? 0.005 : 0) }));
  }
  // K3: odamlar bilan munosabat (0..100), maydon taqdiri, shartnoma va oldingi tanlovlar
  const boshHayot = () => ({ odam: { ota: 55, raqib: 45, skaut: 0 }, maydon: { ovoz: 20, hal: null }, sh: { haq: M.PUL.haq, imzo: 0, muddat: 1, vada: 0 }, bayroq: {}, korilgan: {} });
  function yangi(o) {
    const K = { ...boshHayot(), v: V, r: (o.seed === undefined ? Math.floor(Math.random() * 1e9) : o.seed) | 0, mavsum: 1, dunyo: dunyoBosh(), liga: 0, klublar: [], men: 0, klubdan: 1, eski: null, xabar: [], tarix: [],
      siz: { ism: (o.ism || '').trim() || 'Futbolchi', poz: M.POZ[o.poz] ? o.poz : 'qanot', yosh: 16, E: 80, k: Object.fromEntries(KN.map((n) => [n, 45])), usul: Object.fromEntries(Object.keys(M.USUL).map((u) => [u, 0])), mahorat: 45, ishonch: 30, munosabat: 50, pul: 0, murab: 0 }, mashg: { tur: 'zarba', oyna: true }, sinovN: null, bilim: {}, yordam: clamp(o.yordam | 0, 0, 2),
      raq: { mahorat: 52 } };
    ligaTuz(K, K.dunyo.lig[0], 0); mavsumBoshi(K); ruxsatBosh(K); K.siz.joy = { [K.siz.poz]: MOSLASH }; tarkibYasa(K);
    xabar(K, jamoa(K).mur, `Xush kelibsiz. Tarkibda ${K.tarkib.length + 2} kishi bor, hozircha oxirgisisiz. O'rningizda oldin ${tanlov(K).qator.slice(0, -1).reverse().map((q) => q.ism).join(', keyin ')} turibdi. Mashg'ulot va matchda bittadan o'tib boring, asosiy tarkib sizniki bo'ladi.`);
    return K;
  }
  function xabar(K, kim, matn) { K.xabar.unshift({ m: K.mavsum, h: K.hafta, k: K.kun, kim, matn, yangi: true }); if (K.xabar.length > 60) K.xabar.length = 60; }

  /* ---------- Tarkib ---------- */
  /* K.raq: sizning o'rningizdagi asosiy futbolchi, K.tarkib: qolgan to'qqiztasi (har o'rinda ikki kishi, siz bilan jami 11). Har birida { ism, rol, bosh: asosiy bo'lib boshlaganmi, mahorat, ishonch, mashq, forma: oxirgi reytinglar, f: odatdagi reytingi, i0: odatdagi ishonch }.
     Hammaning tanlov bali siznikidek hisoblanadi (yig). Klubga yangi kelganingizda ballingiz eng past turadi */
  function tarkibYasa(K) {
    const o = jamoa(K), men = rolim(K), yangi = K.klubdan === K.mavsum, T = { r: (idK(K) + 3) * 6121 + K.mavsum * 7907 }, kon = jamoaKon(K, K.men).map((p) => KN.reduce((a, n) => a + p[n], 0) / KN.length), kishi = (ism, rol, bosh, mahorat) => { const Q = bosh ? OTGAN : ZAXIRA, f = Q.forma + 0.18 * gauss(T), i0 = Q.ishonch + 4 * gauss(T); return { ism, rol, bosh, mahorat, ishonch: i0, i0, mashq: Q.mashq, f, forma: [f, f] }; };
    const raqIsm = K.raq.ism || o[men], almash = raqIsm === o.z[men]; // zaxiradan ko'tarilgan raqobatchi: ismlar takrorlanmasin
    K.raq = { ...K.raq, ism: raqIsm, rol: men, bosh: true, ishonch: OTGAN.ishonch, i0: OTGAN.ishonch, mashq: OTGAN.mashq, f: OTGAN.forma, forma: [OTGAN.forma, OTGAN.forma] };
    K.tarkib = ROL.flatMap((rol, i) => (rol === men ? [] : [kishi(o[rol], rol, true, kon[i])]).concat(kishi(rol === men && almash ? o[rol] : o.z[rol], rol, false, (rol === men ? K.raq.mahorat : kon[i]) - 4 - 1.5 * rnd(T))));
    if (yangi) { const Q = [K.raq, ...K.tarkib].map((w) => [w, ball(w).jami]).sort((a, b) => a[1] - b[1]), past = sizBall(K).jami; Q.forEach(([w, b], n) => { const kam = past + 3 + 0.8 * n + (w === K.raq ? 3 : 0) - b; if (kam > 0) { w.f = Math.min(9, w.f + kam / (12.5 * OGIR.forma)); w.forma = [w.f, w.f]; } }); }
  }
  // Boshqa o'rinda o'ynash ruxsati shu klub murabbiyidan olinadi
  function ruxsatBosh(K) { K.siz.ruxsat = { [K.siz.poz]: true }; K.siz.sorov = {}; }
  const formaBali = (f) => { const a = f.slice(-4); return clamp(12.5 * (a.reduce((x, y) => x + y, 0) / a.length - 2), 0, 100); };
  const yig = (q) => OGIR.forma * q.forma + OGIR.mahorat * q.mahorat + OGIR.ishonch * q.ishonch + OGIR.mashq * q.mashq;
  const ball = (w) => { const q = { forma: formaBali(w.forma), mahorat: w.mahorat, ishonch: w.ishonch, mashq: w.mashq }; q.jami = yig(q); return q; };
  const moslash = (K, poz) => Math.max(0, MOSLASH - (K.siz.joy[poz || K.siz.poz] || 0));
  function sizBall(K) { const q = { forma: formaBali(K.siz.forma), mahorat: K.siz.mahorat, ishonch: K.siz.ishonch, mashq: Math.min(100, 40 + 20 * K.hafta_.mashq), kam: moslash(K) }; q.jami = yig(q) - q.kam; return q; }
  // Butun tarkib, balldan pastga qarab. men: siz
  const tarkib = (K) => [{ men: true, ism: K.siz.ism, rol: rolim(K), ...sizBall(K) }, ...[K.raq, ...K.tarkib].map((w) => ({ ism: w.ism, rol: w.rol, ...ball(w) }))].sort((a, b) => b.jami - a.jami);
  // raq: o'rningizdagi eng kuchli boshqa futbolchi, nishon: sizdan bitta oldindagisi (birinchi bo'lsangiz yo'q), orin: o'rningizdagi navbatingiz, qator: o'sha o'rindagilar
  function tanlov(K) {
    const T = tarkib(K), qator = T.filter((q) => q.rol === rolim(K)), orin = qator.findIndex((q) => q.men) + 1, siz = qator[orin - 1], raq = qator[orin === 1 ? 1 : 0], nishon = orin > 1 ? qator[orin - 2] : null;
    const dam = K.hafta % (K.sh.vada ? 4 : 5) === 0 && (orin < 3 || K.sh.vada > 0), farq = siz.jami - raq.jami, H = K.hafta_, asosiy = !H.zaxira && (!!H.asos || dam || farq > 0); // H.zaxira, H.asos: voqeadagi kelishuv
    return { siz, raq, nishon, qator, orin, jamoa: T, jamoaOrin: T.findIndex((q) => q.men) + 1, dam, farq, asosiy, kelishuv: H.zaxira ? 'zaxira' : H.asos ? 'asos' : '', tushish: asosiy ? 0 : orin === 2 || farq > -3 || H.zaxira || (K.mavsum === 1 && !K.siz.mavsum.o) ? YARIM / 2 : YARIM }; // tushish: matchning nechanchi soniyasida maydonga chiqasiz. O'rningizda ikkinchi bo'lsangiz birinchi bo'lim o'rtasida, uchinchi bo'lsangiz ikkinchi bo'limda. Karyeradagi birinchi matchda uzoq kuttirilmaydi
  }

  /* ---------- Boshqa o'rinda o'ynash ---------- */
  // Murabbiy nimaga qaraydi: ishonch, oxirgi reytinglar va o'sha o'ringa kerakli ko'nikmalar jamoa darajasidan qanchalik yuqori
  function ruxsatFikr(K, poz) { const s = K.siz, Q = M.POZ[poz].k, k = Q.reduce((a, n) => a + s.k[n], 0) / Q.length; return [['ishonch', (s.ishonch - 50) / 80], ['forma', (formaBali(s.forma) - 55) / 90], ['konik', (k - K.klublar[K.men].kuch) / 40]]; }
  const ruxsatEhtimol = (K, poz) => clamp(0.4 + ruxsatFikr(K, poz).reduce((a, q) => a + q[1], 0), 0.05, 0.95);
  // 'hozir' (shu o'rindasiz), 'bor' (ruxsat olingan), 'kut' (rad etilgan, n hafta kutish kerak), 'sora' (so'rasa bo'ladi), 'yopiq' (mavsum yakunida)
  function ruxsat(K, poz) { const s = K.siz, r = s.sorov[poz]; if (s.poz === poz) return { hol: 'hozir' }; if (K.hol === 'yakun' || K.yakun) return { hol: 'yopiq' }; if (s.ruxsat[poz]) return { hol: 'bor' }; const n = r && r.m === K.mavsum ? r.h + KUTISH - K.hafta : 0; return n > 0 ? { hol: 'kut', n } : { hol: 'sora', p: ruxsatEhtimol(K, poz) }; }
  function ruxsatSora(K, poz) {
    if (!M.POZ[poz] || ruxsat(K, poz).hol !== 'sora') return null; const s = K.siz, ok = rnd(K) < ruxsatEhtimol(K, poz), nom = M.POZ[poz].nom.toLowerCase(), past = ruxsatFikr(K, poz).sort((a, b) => a[1] - b[1])[0][0]; let matn;
    if (ok) { s.ruxsat[poz] = true; matn = `Mayli, ${nom} o'rnida ham sinab ko'raman. Avvaliga qiynalasan: o'rganguningcha tanlov balingdan ${moslash(K, poz)} ball ayiraman, har matchda bittaga kamayadi.`; }
    else { s.sorov[poz] = { m: K.mavsum, h: K.hafta }; matn = `Yo'q, hozircha ${M.POZ[s.poz].nom.toLowerCase()}da qolasan. ${{ ishonch: "Avval ishonchimni qozon.", forma: "Avval bir necha matchda yaxshi reyting ol.", konik: `U yerda ${M.POZ[poz].k.map((n) => M.KONIK[n].toLowerCase()).join(', ')} kuchliroq bo'lishi kerak.` }[past]} ${KUTISH} haftadan keyin yana gaplashamiz.`; }
    xabar(K, jamoa(K).mur, matn); K.xabar[0].yangi = false; return { ok, matn };
  }
  // O'rin almashadi: endi o'sha o'rindagi futbolchilar bilan raqobatlashasiz. Eski raqobatchi tarkibda qoladi, u bilan munosabat ham saqlanadi
  function joyAlmash(K, poz) {
    if (ruxsat(K, poz).hol !== 'bor' || (K.hol !== 'kun' && K.hol !== 'match')) return false; K.raq.mun = K.odam.raqib; K.tarkib.push(K.raq); K.siz.poz = poz;
    const i = K.tarkib.findIndex((w) => w.rol === rolim(K) && w.bosh); K.raq = K.tarkib.splice(i, 1)[0]; K.odam.raqib = K.raq.mun === undefined ? 45 : K.raq.mun; return true;
  }

  /* ---------- Hafta ---------- */
  const uyqu = (K) => (K.hafta_.massaj ? 0.42 : UYQU);
  function uxla(K) { K.siz.E = clamp(K.siz.E + uyqu(K) * (100 - K.siz.E), 0, 100); K.kun++; K.tong[K.kun] = K.siz.E; }
  // Erkin bo'lmagan kunlar o'zi o'tadi, keyingi tanlov yoki match kunigacha
  function yur(K) {
    const log = [];
    while (K.hol === 'kun' && !BOSH.includes(K.kun)) {
      if (K.kun === MATCH_KUN) { const r = raqib(K); if (r) { K.hol = 'match'; break; } log.push({ kun: 6, matn: K.reja[K.hafta - 1].tur === 'tayyor' ? "Tayyorgarlik haftasi tugadi" : "Bu hafta matchingiz yo'q" }); haftaYop(K, null); if (K.hol !== 'kun') break; continue; }
      if (K.kun === 1 || K.kun === 3) { K.siz.E = Math.max(0, K.siz.E - JAMOA_E); log.push({ kun: K.kun, matn: "Jamoa mashg'uloti" }); }
      uxla(K);
    }
    if (K.hol === 'kun') voqealar(K);
    return log;
  }
  // Rejaga ko'ra har kunning ertalabki energiyasi (0 dushanba ... 6 yakshanba). reja: { 2: ish, 4: ish, 5: ish }
  function energiyaYoli(K, reja) {
    const y = (K.tong || []).slice(0, K.kun); let E = K.siz.E;
    for (let d = K.kun; d < 7; d++) { y[d] = E; if (BOSH.includes(d)) { const i = reja[d] || 'dam'; if (i === 'dam') E += DAM * (100 - E); E = clamp(E + M.ISH[i].E, 0, 100); } else if (d === 1 || d === 3) E = Math.max(0, E - JAMOA_E); E += uyqu(K) * (100 - E); }
    return y;
  }
  // Shu reja bilan yakshanbaga qanday borasiz: tanlov bali va tushish vaqti
  function taxmin(K, reja) { const c = JSON.parse(JSON.stringify(K)); c.jim = true; c.navbat = []; while (c.hol === 'kun' && c.hafta === K.hafta && c.mavsum === K.mavsum && BOSH.includes(c.kun)) tanla(c, reja[c.kun] || 'dam'); return c.hol === 'match' ? tanlov(c) : null; }
  // sinov: { tur, ball }. Berilmasa, tanlangan mashg'ulot avtomat o'tadi
  function tanla(K, ish, sinov) {
    if (K.navbat.length) throw new Error('Avval voqeaga javob bering');
    if (K.hol !== 'kun' || !BOSH.includes(K.kun) || !M.ISH[ish]) throw new Error('Hozir tanlab bo\'lmaydi: ' + ish);
    const s = K.siz, kun = K.kun, i = M.ISH[ish]; let matn = ish === 'ish' ? liga(K).ish[0] : i.nom;
    if (ish === 'mashq') { const q = s.E < 30 ? 0.5 : 1; K.hafta_.mashq += q; const tur = sinov && M.MASHQ[sinov.tur] ? sinov.tur : K.mashg.tur; osish(K, tur, sinov ? sinov.ball : null, q < 1); matn = M.MASHQ[tur].nom; if (q < 1) matn += '. Charchagansiz, foydasi yarim'; }
    else if (ish === 'jamoa') { s.munosabat = Math.min(100, s.munosabat + 6 * (1 - s.munosabat / 130)); K.odam.raqib = Math.min(100, K.odam.raqib + 1.5); }
    else if (ish === 'kocha') { const T = Object.keys(M.USUL); s.usul.fint += 20; s.usul[T[1 + Math.floor(rnd(K) * (T.length - 1))]] += 20; s.k.dribling += OSISH * 0.4 * (POT - s.k.dribling); mahoratHisob(s); ovoz(K, 0.7); }
    else if (ish === 'ish') { pul(K, ishHaq(K)); K.odam.ota = Math.min(100, K.odam.ota + 1); }
    else if (ish === 'organ') K.hafta_.organ = true;
    else s.E += DAM * (100 - s.E);
    s.E = clamp(s.E + i.E, 0, 100); uxla(K);
    return [{ kun, matn }].concat(yur(K));
  }

  /* ---------- Pul va do'kon (ming so'm) ---------- */
  function pul(K, n) { K.siz.pul = Math.max(0, Math.round(K.siz.pul + n)); const S = K.siz.mavsum; if (n > 0) S.kirim += Math.round(n); else S.chiqim -= Math.round(n); }
  // Mahsulot holati: 'bor' (ishlab turibdi), 'kam' (pul yetmaydi), 'yopiq' (hozir kerak emas) yoki 'ol'
  function dokon(K, id) {
    const s = K.siz, x = M.DOKON[id]; if (!x) return 'yopiq';
    if (K.hol === 'yakun') return 'yopiq'; if (id === 'maydon' && K.maydon.hal) return 'yopiq'; if (s.butsi === id || (id === 'massaj' && K.hafta_.massaj) || (id === 'murab' && s.murab > 0)) return 'bor'; if (id === 'massaj' && (K.hol !== 'kun')) return 'yopiq';
    return s.pul < narx(K, id) ? 'kam' : 'ol';
  }
  const maydonFoyda = (K) => 5 * 1.25 * (1 - K.maydon.ovoz / 100); // do'kondagi yordam hozir necha foiz qo'shishi
  function sotibOl(K, id) {
    if (dokon(K, id) !== 'ol') return false; pul(K, -narx(K, id));
    if (id === 'massaj') K.hafta_.massaj = true; else if (id === 'murab') K.siz.murab = 4; else if (id === 'maydon') { ovoz(K, 5); K.odam.ota = Math.min(100, K.odam.ota + 3); } else K.siz.butsi = id; return true;
  }

  /* ---------- Voqealar ---------- */
  // Tarafdor ko'paygani sari yangisini topish qiyinlashadi, munosabat ham shunday
  const ovoz = (K, n) => { const v = K.maydon.ovoz; if (!K.maydon.hal) K.maydon.ovoz = clamp(v + (n > 0 ? n * 1.25 * (1 - v / 100) : n), 0, 100); }, kop = (a, n) => clamp(a + (n > 0 ? n * Math.min(1, 1.5 - a / 100) : n), 0, 100);
  const mavzu = (id) => VQ.BY[id].sar.replace(/([^?!])$/, '$1.') + ' '; // xabarlarda oqibat oldidan voqea nomi turadi
  // Voqeadagi pul Mahalla ligasi narxida yozilgan, yuqori ligada ko'payadi. Matndagi «200 ming» ham shunga mos o'zgaradi
  const vPul = (K, n) => (n ? on10(n * liga(K).pul) : 0), pulM = (n) => (n >= 1000 ? `${String(Math.round(n / 10) / 100).replace('.', ',')} mln` : `${n} ming`);
  // Matnlar Anorzor odamlari bilan yozilgan, boshqa klubda o'sha roldagi odamning ismi qo'yiladi. {klub}, {liga}, {yuq}: hozirgi klub, liga va skautni tinglaydigan klublar
  function yoz2(K, t) {
    const o = jamoa(K), q = { raq: K.raq.ism, klub: klub(K).nom, liga: liga(K).qisqa, yuq: liga(K).yuq, eski: K.eski ? M.KLUBLAR[K.eski.id].nom : '', eskiraq: K.eski ? K.eski.raq : '' };
    return t.replace(/\{(\w+)\}/g, (a, k) => (k in q ? q[k] : a)).replace(/(\d+) ming/g, (a, n) => pulM(vPul(K, +n))).replace(/Karim aka/g, o.mur).replace(/Rustam/g, o.dv).replace(/Bekzod/g, o.orqa).replace(/Doniyor/g, K.raq.ism === o.chap ? o.ong : o.chap);
  }
  // Oqibatni qo'llaydi va nima o'zgarganini qaytaradi: [[kalit, farq], ...]
  function oqibat(K, f) {
    const s = K.siz, o = K.odam, D = [], q = (n, a, b) => { if (Math.abs(b - a) >= 0.05) D.push([n, b - a]); }; let a;
    if (f.pul) { a = s.pul; pul(K, vPul(K, f.pul)); q('pul', a, s.pul); }
    if (f.E) { a = s.E; s.E = clamp(s.E + f.E, 0, 100); K.tong[K.kun] = s.E; q('E', a, s.E); }
    if (f.ishonch) { a = s.ishonch; s.ishonch = kop(a, f.ishonch); q('ishonch', a, s.ishonch); }
    if (f.jamoa) { a = s.munosabat; s.munosabat = kop(a, f.jamoa); q('jamoa', a, s.munosabat); }
    for (const n of ['ota', 'raqib', 'skaut']) if (f[n]) { a = o[n]; o[n] = kop(a, f[n]); q(n, a, o[n]); }
    if (f.maydon) { a = K.maydon.ovoz; ovoz(K, f.maydon); q('maydon', a, K.maydon.ovoz); }
    if (f.k) { for (const n of Object.keys(f.k)) { a = s.k[n]; s.k[n] = Math.min(POT, a + f.k[n]); q(n, a, s.k[n]); } mahoratHisob(s); }
    if (f.usul) for (const u of Object.keys(f.usul)) { s.usul[u] += f.usul[u]; D.push(['u_' + u, f.usul[u]]); }
    if (f.zaxira) { K.hafta_.zaxira = true; K.hafta_.asos = false; D.push(['zaxira', 0]); } if (f.asos) { K.hafta_.asos = true; K.hafta_.zaxira = false; D.push(['asos', 0]); }
    if (f.bayroq) K.bayroq[f.bayroq] = K.hafta;
    return D;
  }
  // Tanlov kunining boshida: vaqti kelgan oqibatlar, keyin (bo'lsa) yangi voqea. Haftasiga o'rtacha 1,2 ta
  function voqealar(K) {
    if (K.jim || K.navbat.length || K.hafta_.vq === K.kun || (K.kun !== 2 && K.kun !== 4)) return; K.hafta_.vq = K.kun;
    if (K.kun === 2) { const q = K.kutil.filter((x) => x.h <= K.hafta); K.kutil = K.kutil.filter((x) => x.h > K.hafta); for (const x of q) { const c = VQ.BY[x.id].j[x.j].keyin, r = c.sina ? c.var[c.sina(K, x.v) ? 1 : 0] : { n: c.n0, f: c.f }; K.navbat.push({ id: x.id, j: x.j, n: yoz2(K, r.n), d: oqibat(K, r.f), eski: true }); xabar(K, yoz2(K, VQ.KIM[VQ.BY[x.id].kim]), mavzu(x.id) + yoz2(K, r.n)); K.xabar[0].yangi = false; } }
    const r = raqib(K), t = tanlov(K), y = { match: !!r, kubok: !!r && r.tur === 'kubok', asosiy: t.asosiy, raqib: r ? idK(K, r.klub) : -1, orin: orin(K) }, kor = (e) => K.korilgan[e.id] === K.mavsum;
    let e = K.kun === 2 && !K.maydon.hal && VQ.V.find((x) => x.zanjir && !K.korilgan[x.id] && K.hafta >= x.zanjir && (!x.shart || x.shart(K, y)));
    if (!e && rnd(K) < (K.kun === 2 ? 0.72 : 0.46) && (K.hafta > 1 || K.kun === 4)) {
      const Q = VQ.V.filter((x) => !x.zanjir && !kor(x) && K.hafta >= x.h[0] && K.hafta <= x.h[1] && !K.kutil.some((z) => z.id === x.id) && (!x.shart || x.shart(K, y))).map((x) => [x, (x.w || 1) * (K.korilgan[x.id] ? 0.25 : 1) * (x.kim === K.oxirgiKim ? 0.35 : 1)]);
      let u = rnd(K) * Q.reduce((a, x) => a + x[1], 0); for (const [x, w] of Q) { u -= w; if (u <= 0) { e = x; break; } }
    }
    if (e) { K.navbat.push({ id: e.id }); K.korilgan[e.id] = K.mavsum; K.oxirgiKim = e.kim; }
  }
  // Hozirgi voqea, ekran uchun tayyor matnlar bilan. Yo'q bo'lsa null
  function voqea(K) {
    const v = K.navbat[0]; if (!v) return null; const e = VQ.BY[v.id];
    return { id: v.id, kim: yoz2(K, VQ.KIM[e.kim]), sar: e.sar, matn: yoz2(K, e.matn), eski: !!v.eski, tanlandi: v.n !== undefined ? yoz2(K, e.j[v.j].t) : '', natija: v.n, d: v.d || [], j: e.j.map((x) => { const f = x.f || {}, T = x.tas || []; return { t: yoz2(K, x.t), pul: f.pul < 0 ? vPul(K, f.pul) : 0, E: f.E < 0 ? f.E : T.length && T.every((q) => q.f.E < 0) ? Math.max(...T.map((q) => q.f.E)) : 0, zaxira: !!f.zaxira, olsa: !(f.pul < 0 && K.siz.pul < -vPul(K, f.pul)) }; }) };
  }
  function javob(K, i) {
    const v = K.navbat[0]; if (!v || v.n !== undefined) throw new Error('Savol yo\'q'); const x = VQ.BY[v.id].j[i]; if (!x) throw new Error('Bunday javob yo\'q');
    if (x.f && x.f.pul < 0 && K.siz.pul < -vPul(K, x.f.pul)) throw new Error('Pul yetmaydi');
    let r = x; if (x.tas) { let u = rnd(K); r = x.tas[x.tas.length - 1]; for (const q of x.tas) { u -= q.p; if (u <= 0) { r = q; break; } } }
    v.j = i; v.n = yoz2(K, (K.maydon.hal && r.n2) || r.n); v.d = oqibat(K, r.f); const S = K.siz.mavsum;
    if (x.keyin) K.kutil.push({ id: v.id, j: i, h: K.hafta + x.keyin.n, v: { o: S.o, rey: S.rey, gol: S.gol, pas: S.pas } });
    xabar(K, yoz2(K, VQ.KIM[VQ.BY[v.id].kim]), mavzu(v.id) + v.n); K.xabar[0].yangi = false; return v;
  }
  function voqeaYop(K) { if (K.navbat.length && K.navbat[0].n !== undefined) K.navbat.shift(); return K.navbat.length; }
  // Mavsum oxirida mahalla ovoz beradi
  function maydonHal(K) {
    if (K.maydon.hal) return; const bor = K.maydon.ovoz > OVOZ; K.maydon.hal = bor ? 'bor' : 'yoq'; K.maydon.yangi = true; K.odam.ota = clamp(K.odam.ota + (bor ? 10 : -5), 0, 100); if (bor) K.siz.munosabat = Math.min(100, K.siz.munosabat + 6);
    xabar(K, yoz2(K, VQ.KIM.ota), bor ? `Mahalla ovoz berdi: ${Math.round(K.maydon.ovoz)}% maydon tarafida. Maydon qoladi!` : `Mahalla ovoz berdi: maydon tarafida atigi ${Math.round(K.maydon.ovoz)}%. Maydon buziladi.`);
  }

  /* ---------- Shartnoma va transfer ---------- */
  // Boshqa klublar sizga qanchalik qiziqadi: reyting va skaut fikri. 55 dan boshlab taklif keladi
  const qiziqish = (K) => { const S = K.siz.mavsum, rey = S.o ? S.rey / S.o : 6; return S.o < 5 ? 0 : 45 + (rey - 6.8) * 28 + (K.odam.skaut - 25) * 0.5; };
  /* Mavsum oxirida 1-4 taklif. O'z klubingiz: uzoq, maosh, vaqt yoki davom (amaldagi shartnoma). Boshqalar: yuqori (bir liga yuqorida yoki kuchliroq klub; Respublika klublari umumiy mahorati LIGA.talab dan past futbolchini faqat reytingi 8,3 dan oshsa oladi), zaxira (eng kuchli klub, joy kafolatsiz),
     boshqa (shu ligadagi klub, va'da bilan: va'dangiz buzilgan yoki klubingiz tushib ketgan bo'lsa). klub: klub raqami, liga: keyingi mavsumdagi ligasi, vada: asosiy tarkibda chiqadigan matchlar ulushi */
  function takliflar(K) {
    const S = K.siz.mavsum, rey = S.o ? S.rey / S.o : 6, as = S.o ? S.asosiy / S.o : 0, men = idK(K), lig = K.keyingi.lig, qayer = (id) => lig.findIndex((l) => l.includes(id)), kuch = (id) => K.dunyo.kuch[id], x = qayer(men), T = [], mah = K.siz.mahorat;
    const q = clamp(150 * (1 + 0.25 * (rey - 6.5) + 0.3 * as + K.odam.skaut / 250), 130, 400), haq = (l, k) => on10(q * k * M.LIGA[l].pul), band = K.sh.muddat > 1, buzildi = K.sh.vada > 0 && as < K.sh.vada, ol = (o) => T.push({ klub: men, liga: x, imzo: 0, muddat: 1, vada: 0, ...o });
    if (band) ol({ tur: 'davom', haq: Math.max(K.sh.haq, on10(K.sh.haq * (M.LIGA[x].pul / liga(K).pul))), muddat: K.sh.muddat - 1, vada: K.sh.vada }); // klub yuqoriga chiqsa, maosh ham ko'tariladi
    else {
      ol({ tur: 'uzoq', haq: haq(x, 1), imzo: haq(x, 4), muddat: 2 });
      if (rey >= 6.6 || K.odam.skaut >= 35) ol({ tur: 'maosh', haq: haq(x, 1.3) }); if (K.siz.ishonch >= 45 || as >= 0.35) ol({ tur: 'vaqt', haq: haq(x, 0.85), vada: 0.7 });
    }
    const Q = qiziqish(K) - (band && !buzildi ? 15 : 0), yq = Math.min(2, K.liga + 1), y = mah >= (M.LIGA[yq].talab || 0) || rey >= 8.3 ? yq : K.liga, bor = (l, f) => lig[l].filter((id) => id !== men && !T.some((t) => t.klub === id) && f(kuch(id))), yaqin = (a, v) => a.sort((c, d) => Math.abs(kuch(c) - v) - Math.abs(kuch(d) - v) || c - d)[0], C = []; let id;
    if (Q >= 55 && x <= y && (id = yaqin(bor(y, (k) => k <= mah + 10 && (x < y || k > kuch(men) + 2)), mah + 5)) !== undefined) C.push({ tur: 'yuqori', klub: id, liga: y, haq: haq(y, 1.1), imzo: haq(y, 2), muddat: 2 });
    if (Q >= 72 && x <= y && (id = bor(y, (k) => k > kuch(men) + 4 && !C.some((c) => kuch(c.klub) >= k)).sort((a, b) => kuch(b) - kuch(a))[0]) !== undefined) C.push({ tur: 'zaxira', klub: id, liga: y, haq: haq(y, 1.6), imzo: haq(y, 3), muddat: 1 });
    if ((buzildi || x < K.liga) && (id = yaqin(bor(K.liga, (k) => k <= mah + 8).filter((i) => !C.some((c) => c.klub === i)), mah + 1)) !== undefined) C.push({ tur: 'boshqa', klub: id, liga: K.liga, haq: haq(K.liga, 0.95), vada: 0.7 });
    if (C.length > 1 && T.length > 2) T.splice(1, 1); // ko'pi bilan to'rtta: o'z klubingizdan ikkitasi qoladi
    for (const c of C.slice(0, 4 - T.length)) ol(c); return T;
  }

  /* ---------- Match ---------- */
  // Shu haftadagi raqib: { klub, uy, tur, b, n } yoki null
  function raqib(K, h) {
    const q = K.reja[(h || K.hafta) - 1]; if (!q || q.tur === 'tayyor') return null;
    if (q.tur === 'liga') { const j = K.turlar[q.n].find((x) => x.includes(K.men)); return { tur: 'liga', n: q.n, uy: j[0] === K.men, klub: j[0] === K.men ? j[1] : j[0] }; }
    if (K.kubok.b !== q.b) return null; const j = K.kubok.juft.find((x) => x.includes(K.men)); return j ? { tur: 'kubok', b: q.b, uy: true, klub: j[0] === K.men ? j[1] : j[0] } : null;
  }
  const daraja = (K, i) => { const f = K.klublar[i].kuch - K.klublar[K.men].kuch; return f >= 5 ? 2 : f <= -2 ? 0 : 1; };
  // Uslubi ma'lummi: o'rgangansiz yoki shu klub bilan shu mavsumda o'ynagansiz
  const uslubi = (K, i) => (K.hafta_.organ || K.natijalar.some((x) => x.klub === i) ? klub(K, i).taktika : '');
  // sim.js va ko'rinish uchun match sozlamasi
  function matchSozi(K) {
    const r = raqib(K), t = tanlov(K), S = K.siz.mavsum; if (!r || K.hol !== 'match') return null;
    return { role: K.siz.poz, slot: SLOT(K), rel: Math.round(K.siz.munosabat), energy: Math.round(K.siz.E), diff: K.yordam, rd: 1, kon: matchKon(K, r), sizK: sizKon(K), usul: usullar(K), forma: klub(K, r.klub).forma, kor: K.liga, uslub: klub(K, r.klub).taktika, half: YARIM, rey: 1, oltin: r.tur === 'kubok', uy: r.uy, obro: clamp(0.1 + K.siz.ishonch / 250 + (S.o ? (S.rey / S.o - 6) * 0.2 : 0) + K.odam.skaut / 400, 0, 1), vazifa: K.hafta_.vazifa || undefined, tushish: t.tushish, nom: [K.klublar[K.men].nom, K.klublar[r.klub].nom], almash: t.raq.ism, seed: Math.floor(rnd({ r: K.r }) * 1e9) };
  }
  function hisobla(K, a, b, uy) { const d = K.klublar[a].kuch - K.klublar[b].kuch, u = uy ? UY : 1; return [puasson(K, GOL * Math.exp((KUCH * d) / 2) * u), puasson(K, (GOL * Math.exp((-KUCH * d) / 2)) / u)]; }
  function yoz(K, a, b, x, y) { const f = (i, q, z) => { const t = K.jadval[i]; t.o++; t.u += q; t.t += z; if (q > z) t.g++; else if (q === z) t.d++; else t.m++; }; f(a, x, y); f(b, y, x); }
  const ochko = (t) => 3 * t.g + t.d;
  function tartib(K) { return K.jadval.map((t, i) => ({ i, ...t, ochko: ochko(t) })).sort((a, b) => b.ochko - a.ochko || b.u - b.t - (a.u - a.t) || b.u - a.u || a.i - b.i); }
  const orin = (K) => tartib(K).findIndex((q) => q.i === K.men) + 1;

  // Mashg'ulot sinovi uchun: maydondagi o'n futbolchi va sizning ko'nikmangiz
  function sinovSozi(K, tur) { const kon = jamoaKon(K, K.men).concat(jamoaKon({ mavsum: K.mavsum, klublar: [{ id: 4, kuch: M.KLUBLAR[4].kuch }] }, 0)); /* sinov raqibi hamma ligada bir xil: ball solishtirsa bo'ladi */ const role = K.siz.poz === 'hujumchi' ? 'hujumchi' : 'qanot'; /* sinovlar o'ng tomonda o'tadi */ kon[M.POZ[role].slot] = sizKon(K); return { tur, role, energy: Math.round(K.siz.E), diff: K.yordam, kon, usul: usullar(K), kor: K.liga }; }

  /* usul: { fint: nechta, panna: ... } shu matchda. r: { hisob: [biz, ular], rey, gol, pas, ulush (0..1 maydonda o'tgan vaqt), sprint (soniya), vazifaOk, log, tashladi } */
  function matchTugadi(K, r) {
    if (K.hol !== 'match') throw new Error('Match kuni emas');
    const q = raqib(K), t = tanlov(K), s = K.siz, S = s.mavsum, oldin = { orin: orin(K), ishonch: s.ishonch }; let [a, b] = r.hisob, pen = false;
    if (q.tur === 'kubok' && a === b) { pen = true; if (rnd(K) < 0.5 + 0.01 * (K.klublar[K.men].kuch - K.klublar[q.klub].kuch)) a++; else b++; } // oltin gol ham bo'lmadi: penaltilar
    const ulush = clamp(r.ulush === undefined ? 1 : r.ulush, 0, 1), natija = Math.sign(a - b);
    s.E = clamp(s.E - ulush * (40 + 20 * clamp((r.sprint || 0) / Math.max(1, 130 * ulush), 0, 1)), 0, 100);
    s.forma.push(r.rey); s.forma = s.forma.slice(-6); s.ishonch = clamp(s.ishonch + (r.rey - 6.3) * 3 + (r.vazifaOk ? 2 : 0) + (K.hafta_.mashq >= 2 ? 1 : 0) - (r.tashladi ? 6 : 0) + (45 - s.ishonch) * 0.1, 0, 100);
    s.munosabat = clamp(s.munosabat + natija + (r.pas || 0) * 0.5 + (50 - s.munosabat) * 0.03, 0, 100);
    const yangiU = []; for (const u of Object.keys(M.USUL)) { const n = Math.min(40, Math.max(0, (r.usul && r.usul[u]) | 0)), a0 = usulDaraja(s.usul[u]); s.usul[u] += n * M.USUL[u].ochko; if (usulDaraja(s.usul[u]) > a0) yangiU.push([u, usulDaraja(s.usul[u])]); }
    S.o++; if (t.asosiy) S.asosiy++; S.gol += r.gol || 0; S.pas += r.pas || 0; S.rey += r.rey; S.eng = Math.max(S.eng, r.rey); if (ulush > 0) s.joy[s.poz] = Math.min(MOSLASH, (s.joy[s.poz] || 0) + 1);
    for (const n of ['zarba', 'teg', 'paslar']) S[n] = (S[n] || 0) + Math.max(0, r[n] | 0); s.kuch = Math.max(s.kuch || 0, Math.min(45, +r.kuch || 0)); // kuch: karyeradagi eng kuchli zarba, m/s
    const N = { h: K.hafta, tur: q.tur, b: q.b, uy: q.uy, klub: q.klub, hisob: [a, b], pen, rey: r.rey, gol: r.gol || 0, pas: r.pas || 0, asosiy: t.asosiy, ulush, vazifaOk: !!r.vazifaOk, tashladi: !!r.tashladi, log: (r.log || []).slice(0, 12), oldin, usul: yangiU };
    N.pul = { haq: K.sh.haq, galaba: a > b ? mukofot(K, 'galaba') : 0, gol: (r.gol || 0) * mukofot(K, 'gol'), kubok: q.tur === 'kubok' && q.b === 2 ? mukofot(K, a > b ? 'kubok' : 'final') : 0 }; pul(K, N.pul.galaba + N.pul.gol + N.pul.kubok);
    if (K.hafta >= 9) K.odam.skaut = clamp(K.odam.skaut + (r.rey - 6.8) * 2.2, 0, 100);
    if (q.tur === 'kubok' && a > b) { const v = K.maydon.ovoz; ovoz(K, [3, 5, 8][q.b] * (K.bayroq.oyin ? 1.5 : 1)); N.ovoz = K.maydon.ovoz - v; }
    haftaYop(K, N);
    N.orin = orin(K); N.ishonch = s.ishonch; K.natija = N; K.natijalar.push({ h: N.h, tur: N.tur, b: N.b, uy: N.uy, klub: N.klub, hisob: N.hisob, pen, rey: N.rey, gol: N.gol, pas: N.pas, asosiy: N.asosiy });
    K.hol = 'natija'; // mavsum tugagan bo'lsa ham avval match natijasi ko'rinadi
    return N;
  }
  function murabbiyFikri(K, N, keyin) {
    const f = N.tashladi ? 'Matchni tashlab ketdingiz. Buni jamoa ham, men ham unutmaymiz.' : N.rey >= 8 ? "Ajoyib o'yin." : N.rey >= 7 ? "Yaxshi o'ynadingiz." : N.rey >= 6 ? "Yomon emas, lekin ko'proq kutaman." : "Bugun o'zingizni topolmadingiz.", v = N.vazifaOk ? ' Topshiriqni bajardingiz.' : '';
    const e = [["ishonch", "ishonchimni qozonishingiz kerak"], ["mashq", "mashg'ulotda ko'proq ishlang"], ["mahorat", "mahoratda orqadasiz"], ["forma", "keyingi matchlarda reytingni ko'taring"]].map(([k, m]) => [OGIR[k] * ((keyin.nishon || keyin.raq)[k] - keyin.siz[k]), m]).sort((x, y) => y[0] - x[0])[0];
    return f + v + (!keyin.nishon ? ` ${M.POZ[K.siz.poz].nom} o'rnida hozir birinchisiz.` : ` ${keyin.nishon.ism} hali oldinda: ${e[1]}.`);
  }
  // Haftaning qolgan matchlari, jadval, kubok va raqobatchi. N: siz o'ynagan match yoki null
  function haftaYop(K, N) {
    const q = K.reja[K.hafta - 1], R = [];
    if (q.tur === 'liga') for (const [x, y] of K.turlar[q.n]) { const men = x === K.men || y === K.men, h = men && N ? (x === K.men ? N.hisob : [N.hisob[1], N.hisob[0]]) : hisobla(K, x, y, true); yoz(K, x, y, h[0], h[1]); R.push([x, y, h[0], h[1]]); }
    else if (q.tur === 'kubok') {
      const g = []; for (const [x, y] of K.kubok.juft) {
        const men = N && (x === K.men || y === K.men); let h = men ? (x === K.men ? N.hisob : [N.hisob[1], N.hisob[0]]) : hisobla(K, x, y, false);
        if (h[0] === h[1]) h = rnd(K) < 0.5 + 0.01 * (K.klublar[x].kuch - K.klublar[y].kuch) ? [h[0] + 1, h[1]] : [h[0], h[1] + 1]; // oltin gol
        R.push([x, y, h[0], h[1]]); g.push(h[0] > h[1] ? x : y);
      }
      K.kubok.tarix.push(R); K.kubok.b++; if (g.length > 1) { K.kubok.juft = []; for (let i = 0; i < g.length; i += 2) K.kubok.juft.push([g[i], g[i + 1]]); } else { K.kubok.juft = []; K.kubok.golib = g[0]; xabar(K, liga(K).kubok, g[0] === K.men ? (K.liga ? `Kubok sizniki! ${klub(K).nom} tarixiga ismingiz yozildi.` : "Kubok sizniki! Butun mahalla ko'chaga chiqdi.") : `Kubokni ${K.klublar[g[0]].nom} oldi.`); }
    }
    K.oxirgiTur = R;
    for (const w of [K.raq, ...K.tarkib]) { const x = clamp(w.f + 0.8 * gauss(K), 3, 10); w.forma.push(x); w.forma = w.forma.slice(-6); w.ishonch = clamp(w.ishonch + (x - w.f + 0.2) * 2 + (w.i0 - w.ishonch) * 0.05, 20, 90); w.mashq = Math.round(clamp((w.bosh ? OTGAN : ZAXIRA).mashq + 12 * gauss(K), 40, 100)); } K.raq.mahorat += 0.1;
    for (const n of KN) K.siz.k[n] += HAFTA_OSISH * (POT - K.siz.k[n]); mahoratHisob(K.siz); const h = K.hafta;
    if (N) xabar(K, jamoa(K).mur, murabbiyFikri(K, N, tanlov(K))); // shu haftadagi mashg'ulot hali hisobda
    pul(K, K.sh.haq); if (K.siz.murab > 0) K.siz.murab--; if (K.odam.raqib <= 25) K.siz.munosabat = Math.max(0, K.siz.munosabat - 1); if (!K.maydon.hal) ovoz(K, (K.odam.ota - 60) / 40 - 0.3);
    if (h >= HAFTALAR && !idK(K)) maydonHal(K);
    K.hafta_ = { mashq: 0, organ: false, vazifa: '' };
    uxla(K); K.kun = 0; K.tong = [K.siz.E]; if (h >= HAFTALAR) { mavsumYakuni(K); return; } K.hafta++;
  }
  // Natija ekranidan keyin yangi haftaga
  function davom(K) { if (K.hol === 'natija') K.hol = K.yakun ? 'yakun' : 'kun'; return K.hol === 'kun' ? yur(K) : []; }

  /* ---------- Mavsum oxiri ---------- */
  // Boshqa ikki liganing mavsumi: faqat yakuniy o'rinlar kerak
  function ligaYakuni(K, ids) {
    const T = ids.map((id) => ({ id, o: 0, f: 0 })); for (const a of T) for (const b of T) if (a !== b) { const d = K.dunyo.kuch[a.id] - K.dunyo.kuch[b.id], x = puasson(K, GOL * Math.exp((KUCH * d) / 2) * UY), y = puasson(K, (GOL * Math.exp((-KUCH * d) / 2)) / UY); a.f += x - y; b.f += y - x; if (x > y) a.o += 3; else if (x < y) b.o += 3; else { a.o++; b.o++; } }
    return T.sort((a, b) => b.o - a.o || b.f - a.f || a.id - b.id).map((t) => t.id);
  }
  // Har ligadan birinchi ikkitasi yuqoriga chiqadi, oxirgi ikkitasi pastga tushadi
  function kochish(K) {
    const J = [0, 1, 2].map((l) => (l === K.liga ? tartib(K).map((t) => idK(K, t.i)) : ligaYakuni(K, K.dunyo.lig[l]))), chiq = [0, 1].map((l) => J[l].slice(0, 2)), tush = [1, 2].map((l) => J[l].slice(6));
    K.keyingi = { chemp: J.map((j) => j[0]), chiq, tush, lig: [J[0].slice(2).concat(tush[0]), chiq[0].concat(J[1].slice(2, 6), tush[1]), chiq[1].concat(J[2].slice(0, 6))] };
  }
  function mavsumYakuni(K) {
    const S = K.siz.mavsum, o = orin(K), kb = K.kubok.golib === K.men ? "g'olib" : (() => { let q = ''; K.kubok.tarix.forEach((R, i) => { if (R.some((x) => x[0] === K.men || x[1] === K.men)) q = M.KUBOK[i].toLowerCase(); }); return q; })();
    kochish(K); const x = K.keyingi.lig.findIndex((l) => l.includes(idK(K))), chiqish = x > K.liga ? 'yuqori' : x < K.liga ? 'quyi' : '', sov = chiqish === 'yuqori' || o === 1 ? mukofot(K, 'chiqish') : 0, maq = maqsadlar(K), maqPul = maq.filter((q) => q.ok).length * mukofot(K, 'maqsad'); if (sov + maqPul) pul(K, sov + maqPul);
    K.yakun = { mavsum: K.mavsum, liga: K.liga, chiqish, sov, maq, maqPul, yosh: K.siz.yosh, klub: K.klublar[K.men].nom, orin: o, ochko: ochko(K.jadval[K.men]), kubok: kb, o: S.o, asosiy: S.asosiy, gol: S.gol, pas: S.pas, rey: S.o ? S.rey / S.o : 0, eng: S.eng, mahorat: K.siz.mahorat, k: { ...K.siz.k }, chempion: idK(K, tartib(K)[0].i), kirim: S.kirim, chiqim: S.chiqim, maydon: K.maydon.yangi ? K.maydon.hal : '', ovoz: Math.round(K.maydon.ovoz), vada: K.sh.vada, asosiyF: S.o ? S.asosiy / S.o : 0 };
    K.maydon.yangi = false; K.takliflar = takliflar(K); K.taklif = tanlanmagan(K);
    K.tarix.push(K.yakun); K.hol = 'yakun';
  }
  const tanlanmagan = (K) => (K.takliflar.length > 1 ? -1 : 0); // bir nechta taklif bo'lsa, o'yinchi o'zi tanlaydi
  // Tanlangan shartnoma bilan keyingi mavsum maqsadlari qanday bo'ladi: nusxada boshlab ko'riladi
  function keyingiMaqsad(K, i) { const c = JSON.parse(JSON.stringify(K)); keyingiMavsum(c, i); return c.maq; }
  function keyingiMavsum(K, i) {
    if (K.hol !== 'yakun') throw new Error('Mavsum tugamagan');
    const T = K.takliflar[i === undefined ? K.taklif : i]; if (!T) throw new Error('Shartnoma tanlanmagan'); const eskiLiga = K.liga; K.sh = { haq: T.haq, imzo: T.imzo, muddat: T.muddat, vada: T.vada };
    // Klub kuchi asl kuchi bilan yangi ligasining o'rtachasi orasiga intiladi: yuqoriga chiqqan klub futbolchi oladi, tushgani sotadi
    const N = K.keyingi, D = K.dunyo, kocha = T.klub !== idK(K), old = klub(K).nom; D.lig = N.lig; D.lig.forEach((l, n) => l.forEach((id) => { const b = M.KLUBLAR[id].kuch, q = b + (M.LIGA[n].orta - M.LIGA[(id / 8) | 0].orta) * 0.6; D.kuch[id] = Math.round(clamp(D.kuch[id] + 1.5 * gauss(K) + (q - D.kuch[id]) * (n === ((id / 8) | 0) ? 0.3 : 0.6), q - 5, q + 5)); }));
    K.mavsum++; K.siz.yosh++; K.siz.E = 90; const s = K.siz;
    if (kocha) K.eski = { id: idK(K), raq: K.raq.ism };
    ligaTuz(K, D.lig[T.liga], T.liga); K.men = D.lig[T.liga].indexOf(T.klub); K.keyingi = null; const kuch = K.klublar[K.men].kuch;
    if (kocha) { // yangi jamoa: ishonch va munosabat noldan yig'iladi, raqobatchi ham boshqa
      const o = jamoa(K); K.klubdan = K.mavsum; s.ishonch = { yuqori: 42, zaxira: 32, boshqa: 55 }[T.tur] || 45; s.munosabat = 45; s.murab = 0; K.odam.raqib = 45; K.raq = { ism: o[rolim(K)], mahorat: T.tur === 'boshqa' ? Math.max(kuch, s.mahorat - 2) : Math.max(kuch + (T.tur === 'zaxira' ? 5 : 2), s.mahorat + 2), };
      ruxsatBosh(K);
    } else { s.ishonch += (50 - s.ishonch) * 0.3; s.sorov = {}; K.raq.mahorat = Math.max(K.raq.mahorat, s.mahorat - 2, kuch + 1); }
    const f = s.forma.slice(-2); mavsumBoshi(K); s.forma = kocha ? [6.2, 6.2] : f; tarkibYasa(K); if (T.imzo) pul(K, T.imzo); K.odam.skaut *= 0.6;
    xabar(K, jamoa(K).mur, kocha ? `${klub(K).nom} jamoasiga xush kelibsiz. ${old}da yaxshi o'ynaganingizni bilaman, lekin bu yerda o'rinni ${K.raq.ism} egallab turibdi. ${T.vada ? "Va'damiz kuchda: o'ynaysiz." : "Mashg'ulotda ko'rsating, keyin gaplashamiz."}` : `${K.mavsum}-mavsum boshlandi${T.liga > eskiLiga ? `, endi ${liga(K).nom.toLowerCase()}damiz` : T.liga < eskiLiga ? `. ${liga(K).nom}ga tushdik, maqsad bitta: darrov qaytish` : ''}. O'tgan yilgi ishonch saqlanadi, lekin o'rin har hafta yangidan yutiladi.`);
    return K;
  }

  /* ---------- Saqlash ---------- */
  const yozuv = (K) => JSON.stringify(K);
  // Buzilgan yoki begona fayl ochilmaydi. Yangi versiya chiqsa, eski saqlash shu yerda bosqichma-bosqich ko'chiriladi
  function oqi(matn) {
    let K; try { K = JSON.parse(matn); } catch (e) { return null; }
    if (!K || typeof K !== 'object' || typeof K.v !== 'number' || K.v > V || K.v < 1) return null;
    const son = (x) => typeof x === 'number' && Number.isFinite(x);
    if (!K.siz || !K.raq || !son(K.r) || !son(K.hafta) || K.hafta < 1 || K.hafta > HAFTALAR || !son(K.siz.E) || !Array.isArray(K.klublar) || K.klublar.length !== 8 || !Array.isArray(K.jadval) || K.jadval.length !== 8 || !Array.isArray(K.turlar) || K.turlar.length !== 14 || !K.kubok || !['kun', 'match', 'natija', 'yakun'].includes(K.hol)) return null;
    K.siz.ism = String(K.siz.ism).slice(0, 14);
    if (K.v === 1) { // K1: bitta umumiy mahorat bor edi, u oltita ko'nikmaga teng bo'linadi
      if (!son(K.siz.mahorat)) return null;
      K.siz.k = Object.fromEntries(KN.map((n) => [n, K.siz.mahorat])); K.siz.usul = Object.fromEntries(Object.keys(M.USUL).map((u) => [u, 0])); K.mashg = { tur: 'zarba', oyna: true }; K.sinovN = null; K.v = 2;
    }
    if (K.v === 2) { // K2: pul va voqealar yo'q edi. O'tgan haftalar maoshi beriladi, maydon hikoyasi shu haftadan boshlanadi
      if (!K.siz.mavsum) return null; const n = K.hafta - 1; Object.assign(K, boshHayot(), { navbat: [], kutil: [], taklif: 0, takliflar: null }); K.maydon.ovoz += n; Object.assign(K.siz, { pul: n * M.PUL.haq, murab: 0, butsi: null }); K.siz.mavsum.kirim = n * M.PUL.haq; K.siz.mavsum.chiqim = 0; K.v = 3;
    }
    if (K.v === 3) { // K3: bitta liga bor edi, klub raqami jadvaldagi o'rni bilan bir xil. Qolgan ikki liga asl kuchi bilan qo'shiladi
      if (K.men !== 0) return null; K.dunyo = dunyoBosh(); for (let i = 0; i < 8; i++) { if (!K.klublar[i] || !son(K.klublar[i].kuch)) return null; K.dunyo.kuch[i] = K.klublar[i].kuch; } ligaTuz(K, K.dunyo.lig[0], 0); K.klubdan = 1; K.eski = null; for (const y of K.tarix || []) Object.assign(y, { liga: 0, chiqish: '', sov: 0 }); K.v = 4;
      if (K.hol === 'yakun' || K.yakun) { kochish(K); const x = K.keyingi.lig.findIndex((l) => l.includes(0)); Object.assign(K.yakun, { liga: 0, chiqish: x ? 'yuqori' : '', sov: 0 }); K.takliflar = takliflar(K); K.taklif = tanlanmagan(K); }
    }
    if (K.v === 4) { K.bilim = { hammasi: 1 }; K.maq = null; K.v = 5; } // K4: maqsadlar va birinchi hafta maslahatlari yo'q edi
    if (!M.POZ[K.siz.poz]) K.siz.poz = 'qanot'; const kishi = (w) => w && typeof w.ism === 'string' && M.ROL[w.rol] && ['mahorat', 'ishonch', 'mashq', 'f', 'i0'].every((n) => son(w[n])) && Array.isArray(w.forma) && w.forma.length > 0 && w.forma.every(son);
    const eskiT = K.v === 5; if (eskiT) K.v = 6; // K5: tarkibda faqat siz va bitta raqobatchi bor edi. Qolganlari klub kuchiga qarab yasaladi (quyida)
    const L = (l) => Array.isArray(l) && l.length === 3 && l.every((q) => Array.isArray(q) && q.length === 8) && new Set(l.flat()).size === 24 && l.flat().every((id) => M.KLUBLAR[id]);
    if (!K.dunyo || !L(K.dunyo.lig) || !Array.isArray(K.dunyo.kuch) || K.dunyo.kuch.length !== 24 || !K.dunyo.kuch.every(son) || !M.LIGA[K.liga] || !K.klublar.every((k, i) => k && k.id === K.dunyo.lig[K.liga][i] && son(k.kuch)) || !K.klublar[K.men] || (K.yakun && !(K.keyingi && L(K.keyingi.lig))) || (K.eski && !M.KLUBLAR[K.eski.id])) return null;
    for (const k of K.klublar) k.nom = M.KLUBLAR[k.id].nom;
    if (eskiT || !K.siz.ruxsat || !K.siz.sorov || !K.siz.joy) { ruxsatBosh(K); K.siz.joy = { [K.siz.poz]: MOSLASH }; }
    if (eskiT || !kishi(K.raq) || !Array.isArray(K.tarkib) || K.tarkib.length !== 9 || !K.tarkib.every(kishi) || !K.tarkib.some((w) => w.rol === K.raq.rol)) { const w = K.raq, kd = K.klubdan, f = Array.isArray(w.forma) && w.forma.length && w.forma.every(son) ? w.forma : null, i = son(w.ishonch) ? w.ishonch : null; if (!son(w.mahorat)) return null; K.klubdan = -1; tarkibYasa(K); K.klubdan = kd; if (f) K.raq.forma = f; if (i !== null) K.raq.ishonch = i; }
    if (!son(K.siz.pul) || !son(K.siz.murab) || !K.odam || !['ota', 'raqib', 'skaut'].every((n) => son(K.odam[n])) || !K.maydon || !son(K.maydon.ovoz) || !K.sh || !son(K.sh.haq) || !son(K.sh.vada) || !K.bayroq || !K.korilgan || !Array.isArray(K.navbat) || !Array.isArray(K.kutil) || (K.siz.butsi && !['zarba', 'tezlik'].includes(K.siz.butsi)) || (K.hol === 'yakun' && !(Array.isArray(K.takliflar) && K.takliflar.length && K.takliflar.every((t) => t && son(t.haq) && M.KLUBLAR[t.klub] && M.LIGA[t.liga])))) return null;
    if (!K.takliflar) K.taklif = 0; else if (!K.takliflar[K.taklif]) K.taklif = tanlanmagan(K); K.navbat = K.navbat.filter((v) => v && VQ.BY[v.id] && (v.n === undefined || typeof v.n === 'string')); K.kutil = K.kutil.filter((v) => v && VQ.BY[v.id] && VQ.BY[v.id].j[v.j] && VQ.BY[v.id].j[v.j].keyin && v.v);
    if (!K.siz.k || !KN.every((n) => son(K.siz.k[n])) || !K.siz.usul || !Object.keys(M.USUL).every((u) => son(K.siz.usul[u])) || !K.mashg || !M.MASHQ[K.mashg.tur]) return null;
    if (!K.bilim || typeof K.bilim !== 'object') K.bilim = { hammasi: 1 }; if (!Array.isArray(K.maq) || K.maq.length !== 3 || !K.maq.every((q) => q && ['asos', 'rey', 'orin', 'hissa', 'mah'].includes(q.id) && son(q.n))) K.maq = maqsadBosh(K.yakun ? { ...K, tarix: K.tarix.slice(0, -1) } : K);
    return K;
  }
  return { ruxsat, ruxsatSora, joyAlmash, tarkib, maqsadlar, keyingiMaqsad, klub, liga, jamoa, narx, mukofot, ishHaq, uslubi, qiziqish, takliflar, OVOZ, foyda, maydonFoyda, dokon, sotibOl, voqea, javob, voqeaYop, KN, jamoaKon, usulDaraja, usullar, sinovSozi, V, HAFTALAR, YARIM, BOSH, OGIR, yangi, tanla, davom, energiyaYoli, taxmin, tanlov, raqib, daraja, matchSozi, matchTugadi, tartib, orin, keyingiMavsum, yozuv, oqi, yig };
});
