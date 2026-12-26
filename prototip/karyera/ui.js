/* Karyera ekranlari: klub markazi, hafta rejasi, match kuni va saqlash. Hisob core.js da, match ../5x5-3d/view.js da (OWF.karyera). Hamma matn textContent orqali yoziladi */
(function () {
  'use strict';
  const O = window.OWF, C = window.Karyera, M = window.Malumot, V = window.Voqealar, $ = (id) => document.getElementById(id);
  if (!O) return; // 3D ochilmagan: view.js o'zi tushuntirgan
  const KALIT = 'owfkar', ZAXIRA = 'owfkar_z', SOZ = 'owfkar_s';
  const BOLIM = [['hafta', 'Hafta'], ['jamoa', 'Jamoa'], ['jadval', 'Jadval'], ['xabar', 'Xabarlar'], ['dokon', "Do'kon"], ['men', 'Men']];
  const KQ = [0, 1, 2, 3, 4, 5, 6], POZ = Object.fromEntries(Object.entries(M.POZ).map(([k, x]) => [k, x.nom])), YORDAM = ["Ko'p", "O'rtacha", 'Kam'], DARAJA = ['Sizlardan kuchsizroq', 'Sizlarga teng', 'Sizlardan kuchli'];
  let K = null, bolim = 'hafta', ichki = '', soz = { ekran: '1' }, ogoh = '', saqlandi = true;

  /* ---------- Yordamchi ---------- */
  const son = (v, n) => v.toFixed(n === undefined ? 1 : n).replace('.', ','), klub = (i) => K.klublar[i].nom;
  const pulS = (n, qisqa) => { const a = Math.abs(n), t = a >= 1000 ? `${son(a / 1000, a % 100 ? 2 : a % 1000 ? 1 : 0)} mln` : a ? `${a} ming` : '0'; return (n < 0 ? '−' : '') + t + (qisqa && a ? '' : " so'm"); }; // pul ming so'mda saqlanadi
  function h(teg, x, ...ich) {
    const svg = /^(svg|path|circle|text|line|rect|g|polyline)$/.test(teg), e = svg ? document.createElementNS('http://www.w3.org/2000/svg', teg) : document.createElement(teg);
    for (const [k, v] of Object.entries(x || {})) { if (v === undefined || v === false || v === null) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'checked' || k === 'disabled' || k === 'value') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
    for (const c of ich.flat()) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
    return e;
  }
  const p = (matn, sinf) => h('p', { class: sinf }, matn);
  function tanlov(nom, yozuv, variant, qiymat, fn) {
    return [h('span', { class: 'yorliq', id: 'y_' + nom }, yozuv), h('div', { class: 'tanlov', role: 'radiogroup', 'aria-labelledby': 'y_' + nom }, variant.map(([v, t]) => h('label', null, h('input', { type: 'radio', name: nom, value: v, checked: String(v) === String(qiymat), onchange: () => fn(v) }), h('span', null, t))))];
  }
  const juftlik = (q) => h('table', { class: 'juftlik' }, q.filter(Boolean).map(([a, b]) => h('tr', null, h('td', null, a), h('td', null, b))));

  const chal = (nom, v) => O.ovoz && O.ovoz.menyu(nom, v);

  /* ---------- Maqsad va maslahat ---------- */
  const MAQ = { asos: (n) => `Asosiy tarkibda ${n} marta o'ynash`, rey: (n) => `O'rtacha reyting kamida ${son(n)}`, hissa: (n) => `Gol va golli pas: jami ${n} ta`, mah: (n) => `Umumiy mahoratni ${n} ga yetkazish`,
    orin: (n, l) => (n === 2 && l < 2 ? 'Yuqori ligaga chiqish: birinchi ikkitalik' : n > 5 ? 'Ligada qolish: kamida 6-o\'rin' : `Ligada kamida ${n}-o'rin`) };
  const maqHozir = (q) => (q.id === 'orin' ? (K.jadval[K.men].o ? `${q.hozir}-o'rin` : '–') : q.id === 'rey' ? (q.hozir ? son(q.hozir, 2) : '–') : q.id === 'mah' ? son(q.hozir) : `${q.hozir}/${q.n}`);
  const maqRoyxat = (Q, l, yakun) => h('ul', { class: 'maqsad' }, Q.map((q) => h('li', { class: q.ok ? 'ok' : '' }, h('span', null, MAQ[q.id](q.n, l)), h('b', null, yakun ? (q.ok ? 'Bajarildi' : `Bajarilmadi, ${maqHozir(q)}`) : q.hozir === undefined ? '' : maqHozir(q)))));
  // Birinchi mavsumdagi qisqa maslahatlar: har biri bir marta, o'z joyida chiqadi
  const MASLAHAT = {
    reja: "Chorshanba, juma va shanbani o'zingiz rejalaysiz. Mashg'ulot sizni o'stiradi, lekin charchatadi: yakshanbagacha 70 atrofida energiya qoldiring.",
    organ: "Bu hafta birinchi match. «Raqibni o'rganish» ochildi: raqib uslubini oldindan bilasiz va topshiriqni o'zingiz tanlaysiz.",
    kocha: "Yana ikkita ish ochildi: ko'cha o'yini fintlaringizni kuchaytiradi, qo'shimcha ish esa pul beradi. Pulga do'konda butsi yoki massaj olsa bo'ladi.",
    match: "Zaxirada o'tirgan paytingiz tez ko'rsatiladi. Kutmaslik uchun Enter bosing, tushadigan paytingizga o'tadi.",
    natija: () => { const t = C.tanlov(K), q = t.nishon; return `Yaxshi reyting tanlov balingizni ko'taradi. ${!q ? `Hozir ${POZ[K.siz.poz].toLowerCase()}da birinchisiz, keyingi matchni siz boshlaysiz.` : t.orin > 2 ? `Navbatdagi nishon ${q.ism}: undan o'tsangiz, maydonga ertaroq tushasiz.` : `${q.ism}dan o'tsangiz, keyingi matchni siz boshlaysiz.`}`; },
  };
  function maslahat(id) {
    const B = K.bilim; if (B.hammasi || B[id] || K.mavsum > 1) return null; const m = MASLAHAT[id], yop = (k) => () => { B[k] = 1; saqla(); chiz(); };
    return h('div', { class: 'maslahat', role: 'note' }, p(typeof m === 'function' ? m() : m), h('div', null, h('button', { class: 'havola', type: 'button', onclick: yop(id) }, 'Tushunarli'), h('button', { class: 'havola past', type: 'button', onclick: yop('hammasi') }, 'Maslahat kerak emas')));
  }
  const oqildi = (id) => { if (MASLAHAT[id]) K.bilim[id] = 1; }, haftaM = () => (K.hafta === 1 ? 'reja' : K.hafta === 2 ? 'organ' : 'kocha'); // ishga o'tilsa, maslahat o'qilgan hisoblanadi
  // Haftalik ishlar birinchi mavsumda bittalab ochiladi: birinchi haftada uchta, uchinchi haftadan hammasi
  const OCHILISH = { organ: 2, kocha: 3, ish: 3 }, ochiq = (k) => K.mavsum > 1 || !!K.bilim.hammasi || K.hafta >= (OCHILISH[k] || 1);

  /* ---------- Saqlash ---------- */
  function saqla() {
    try { localStorage.setItem(KALIT, C.yozuv(K)); if (K.hol === 'kun') localStorage.setItem(ZAXIRA, C.yozuv(K)); saqlandi = true; } catch (e) { saqlandi = false; }
  }
  function yukla() {
    try { Object.assign(soz, JSON.parse(localStorage.getItem(SOZ) || '{}')); } catch (e) { /* sozlama buzilgan: odatdagisi qoladi */ }
    for (const k of [KALIT, ZAXIRA]) { let q = null; try { q = C.oqi(localStorage.getItem(k) || ''); } catch (e) { saqlandi = false; } if (q && ochiladimi(q)) return; }
    K = null;
  }
  // Fayl tuzilishi to'g'ri ko'rinsa ham, hamma ekran chizilib ko'riladi: xato bersa, eski karyera joyida qoladi
  function ochiladimi(q) {
    const eski = K, eb = bolim; K = q; bolim = 'hafta'; ichki = ''; if (!K.rejam) K.rejam = { 2: 'mashq', 4: 'mashq', 5: 'dam' };
    try { for (const [b] of BOLIM) { bolim = b; EKRAN[b](); } bolim = 'hafta'; return true; } catch (e) { console.warn(e); K = eski; bolim = eb; return false; }
  }
  function faylga() {
    const a = h('a', { href: URL.createObjectURL(new Blob([C.yozuv(K)], { type: 'application/json' })), download: `karyera-${K.mavsum}-mavsum-${K.hafta}-hafta.json` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    ogoh = 'Fayl yuklab olinganlar papkasiga saqlandi.'; chiz();
  }
  $('faylTanla').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; let q = null;
    try { if (f.size < 2e6) q = C.oqi(await f.text()); } catch (x) { q = null; }
    if (q && ochiladimi(q)) { saqla(); ogoh = 'Karyera fayldan ochildi.'; } else ogoh = "Bu fayl ochilmadi: u karyera fayli emas yoki buzilgan. Hozirgi karyerangiz o'zgarmadi.";
    chiz(true);
  });

  /* ---------- Harakatlar ---------- */
  function haftaniOtkaz() {
    const hafta = K.hafta, R = K.rejam; ogoh = ''; oqildi(haftaM());
    while (K.hol === 'kun' && K.hafta === hafta && C.BOSH.includes(K.kun) && !K.navbat.length) { // hafta o'rtasida voqea chiqsa, reja shu yerda to'xtaydi
      if (R[K.kun] === 'mashq' && K.mashg.oyna) { // sinovni o'zingiz o'ynaysiz, keyin shu ekranga qaytasiz
        const tur = K.mashg.tur; saqla(); O.karyera.sinov(C.sinovSozi(K, tur), soz.ekran, (r) => { C.tanla(K, 'mashq', { tur, ball: r ? r.ball : null }); if (K.sinovN) K.sinovN.ochko = r ? r.ochko : null; K.rejam = R; saqla(); if (K.hol === 'kun' && K.hafta !== hafta) haftaOxiri(hafta); bolim = 'hafta'; chiz(true); }); return;
      }
      C.tanla(K, R[K.kun] || 'dam'); K.rejam = R; saqla();
    }
    if (K.hol === 'kun' && K.hafta !== hafta) haftaOxiri(hafta);
    chiz(true);
  }
  function haftaOxiri(hafta) {
    ogoh = hafta === 1 ? (K.mavsum > 1 || K.bilim.hammasi ? 'Tayyorgarlik haftasi tugadi. Endi liga boshlanadi.' : '') : `${hafta}-haftada matchingiz yo'q edi: kubokdan chiqib ketgansiz.`;
  }
  function matchga() {
    const z = C.matchSozi(K); if (!z) return; if (z.tushish) oqildi('match'); saqla(); ogoh = '';
    O.karyera.match(z, soz.ekran, (r) => { C.matchTugadi(K, r); saqla(); bolim = 'hafta'; chiz(true); });
  }
  function keyingi() { oqildi('natija'); C.davom(K); saqla(); ogoh = ''; chiz(true); }
  function mavsum() { C.keyingiMavsum(K, K.taklif); C.davom(K); saqla(); chiz(true); }
  function mashq() { O.karyera.mashq({ role: K ? K.siz.poz : 'qanot', diff: K ? K.yordam : 1 }, soz.ekran, () => { chiz(true); }); }
  function ot(b, i) { if (bolim === 'xabar' && K) { K.xabar.forEach((x) => { x.yangi = false; }); saqla(); } bolim = b; ichki = i || ''; ogoh = ''; javobM = null; chiz(true); }

  /* ---------- Klub belgilari: vimpel va forma rasmi, maydondagi ranglar bilan bir xil ---------- */
  const BIZ = { shirt: '#12294f', naqsh: '#1f5178', zar: '#f4b400', shorts: '#13264c', yol: '#f4b400', sock: '#13264c', ink: '#f4b400', koyu: '#0f2042', inkS: '#f4b400', koyuS: '#0f2042', belgi: '#f4b400' }, DARVOZABON = { shirt: '#00897c', naqsh: '#00b3a3', zar: '#0f2042', ink: '#f2fbf8' };
  const kid = (i) => K.klublar[i].id, rang = (id) => M.KLUBLAR[id].forma || BIZ;
  function vimpel(id, katta) {
    const f = rang(id), y = (d, x) => h('path', { d, ...x }); return h('svg', { class: 'vimpel', viewBox: '0 0 40 50', 'aria-hidden': 'true' }, y('M3 4H37V34L20 48L3 34Z', { fill: f.shirt }), y('M3 24L20 38L37 24V34L20 48L3 34Z', { fill: f.zar }), y('M3 4H37V34L20 48L3 34Z', { fill: 'none', stroke: '#f4ead6', 'stroke-opacity': 0.5, 'stroke-width': katta ? 1.2 : 2 }), y('M0 4H40', { stroke: '#f4ead6', 'stroke-width': katta ? 3 : 4 }), katta && h('text', { x: 20, y: 20.5, fill: f.ink }, M.KLUBLAR[id].qisqa));
  }
  function futbolkaG(f, raqam) {
    const y = (d, fill) => h('path', { d, fill }); return [y('M42 6L22 13L3 45L22 56L30 44V106H90V44L98 56L117 45L98 13L78 6Q60 20 42 6Z', f.shirt), y('M30 58L60 30L90 58V84L60 54L30 84Z', f.naqsh), y('M42 6L22 13L15 25L34 22L51 14Q46 11 42 6ZM78 6L98 13L105 25L86 22L69 14Q74 11 78 6ZM7 38L3 45L22 56L26 50ZM113 38L117 45L98 56L94 50ZM30 60V106H40Q38 82 30 60ZM90 60V106H80Q82 82 90 60Z', f.zar), h('path', { d: 'M42 6L22 13L3 45L22 56L30 44V106H90V44L98 56L117 45L98 13L78 6Q60 20 42 6Z', fill: 'none', stroke: '#fff', 'stroke-opacity': 0.28, 'stroke-width': 1.5 }), raqam && h('text', { class: 'raqam', x: 60, y: 81, 'font-size': 42, fill: f.ink }, raqam)];
  }
  const futbolka = (id, raqam) => h('svg', { class: 'futbolka', viewBox: '0 0 120 110', 'aria-hidden': 'true' }, futbolkaG(rang(id), raqam));
  const klubN = (i) => h('span', { class: 'klubN' }, vimpel(kid(i)), klub(i));
  const pan = (sinf, ...ich) => h('section', { class: 'pan ' + (sinf || '') }, ich.flat(4)), qism = (...ich) => h('div', { class: 'qism' }, ich.flat(4));
  const orni = (i) => { const T = C.tartib(K); return T[0].o ? `${T.findIndex((q) => q.i === i) + 1}-o'rin` : ''; };
  // Futbolchingizning kadrdagi joyi har ekran turida: x o'ngga, f yaqinlik, y ko'krakning balandligi. old: kamera yuzi tomonda
  const QAH = { uchlik: { x: 0, f: 2.1, y: 0.215 }, ikkilik: { x: 0.165, f: 1.7, y: 0.2 }, bir: { x: 0.5, f: 1.9, y: 0.2 }, ustunlar: { x: 0, f: 1.5, y: 0.2 }, toliq: { x: 0, f: 1.5, y: 0.2 }, jadvalS: { x: 0.2, f: 1.6, y: 0.24 } };

  /* ---------- Hafta ---------- */
  function sarlavha(hf) {
    const q = K.reja[hf - 1], r = C.raqib(K, hf);
    if (q.tur === 'tayyor') return "Tayyorgarlik haftasi, match yo'q"; const b = q.tur === 'liga' ? `${C.liga(K).nom}, ${q.n + 1}-tur` : `${C.liga(K).kubok}, ${M.KUBOK[q.b].toLowerCase()}`;
    return r || K.natijalar.some((x) => x.h === hf) ? b : `${b}. Siz qatnashmaysiz`;
  }
  const joyi = (r) => (r && r.tur === 'liga' ? (r.uy ? ', uyda' : ', safarda') : ''), chiz1 = (v) => h('div', { class: 'shkala1' }, h('i', { style: `width:${Math.max(0, Math.min(100, v)).toFixed(1)}%` }));
  // Hafta ustunlari: siz tanlaydigan kunlar keng. Energiya chizig'i ustunlar markazidan o'tadi
  const ENI = [1, 1, 1.9, 1, 1.9, 1.9, 1.15], MARKAZ = ENI.map((e, i) => (1192 * (ENI.slice(0, i).reduce((a, b) => a + b, 0) + e / 2)) / 9.85);
  function energiya(y) {
    const Y = (e) => 42 - (Math.max(25, e) - 25) * 0.28, d0 = K.kun, chiz = (a, b) => y.slice(a, b + 1).map((e, i) => `${MARKAZ[a + i].toFixed(1)},${Y(e).toFixed(1)}`).join(' ');
    return h('svg', { class: 'energiya', viewBox: '0 0 1192 52', role: 'img', 'aria-label': `Energiya: hozir ${Math.round(y[d0])}, yakshanbada ${Math.round(y[6])}` },
      h('polyline', { points: chiz(0, d0), fill: 'none', stroke: '#58c4c0', 'stroke-width': 3, opacity: 0.55 }), h('polyline', { points: chiz(d0, 6), fill: 'none', stroke: '#58c4c0', 'stroke-width': 3, 'stroke-dasharray': '5 6' }),
      y.map((e, d) => h('circle', { cx: MARKAZ[d], cy: Y(e), r: d === d0 || d === 6 ? 6 : 4, fill: d === 6 ? '#ffc94d' : '#58c4c0' })), y.map((e, d) => h('text', { x: MARKAZ[d], y: Y(e) - 11, class: d === 6 ? 'matchE' : d < d0 ? 'otgan' : '' }, Math.round(e))), h('text', { x: (MARKAZ[0] + MARKAZ[1]) / 2, y: (Y(y[0]) + Y(y[1])) / 2 - 9, class: 'nom' }, 'Energiya'));
  }
  const ishNom = (k) => (k === 'ish' ? C.liga(K).ish[0] : M.ISH[k].nom);
  function haftaP(mq) {
    const FOYDA = { mashq: "Ko'nikma va tanlov bali oshadi", jamoa: "Matchda ko'proq pas olasiz", organ: 'Raqib darajasi va topshiriq tanlovi', kocha: 'Usul ochkosi, maydon tarafdorlari', ish: `${pulS(C.ishHaq(K))} beradi`, dam: 'Kuch tezroq tiklanadi' }, ish = Object.keys(M.ISH).filter(ochiq), r = C.raqib(K);
    const ustun = (d) => {
      const nom = h('legend', null, M.KUN[d]);
      if (!C.BOSH.includes(d)) return h('div', { class: 'kun' }, nom, d === 6 && r ? [h('div', null, vimpel(kid(r.klub), true)), p([h('b', null, klub(r.klub)), 'Match'])] : p(d === 0 ? 'Dam olish kuni' : d === 6 ? 'Match yo\'q, dam' : "Jamoa mashg'uloti"));
      if (d < K.kun) return h('div', { class: 'kun' }, nom, p([h('b', null, ishNom(K.rejam[d] || 'dam')), "O'tdi"]));
      return h('fieldset', { class: 'kun' }, nom, ish.map((k) => h('label', null, h('input', { type: 'radio', name: 'kun' + d, value: k, 'aria-label': `${M.KUN[d]}: ${ishNom(k)}`, checked: K.rejam[d] === k, onchange: () => { K.rejam[d] = k; saqla(); chiz(); } }), h('span', null, ishNom(k), M.ISH[k].E ? h('i', null, `−${-M.ISH[k].E}`) : null))), h('p', { class: 'foyda' }, FOYDA[K.rejam[d]] || ''));
    };
    return pan('haftaP', h('div', { class: 'kunlar' }, KQ.map((_, d) => h('h3', { class: d === K.kun ? 'bugun' : d < K.kun ? 'otgan' : '' }, M.KUN[d])), energiya(C.energiyaYoli(K, K.rejam)), KQ.map((_, d) => ustun(d))), mq && mashgTanlov());
  }
  function mashgTanlov() {
    const G = K.mashg; return h('div', { class: 'mashg' }, tanlov('mashgT', "Shaxsiy mashg'ulot", Object.entries(M.MASHQ).map(([k, x]) => [k, x.qisqa]), G.tur, (v) => { G.tur = v; saqla(); chiz(); }),
      h('label', { class: 'belgi' }, h('input', { type: 'checkbox', checked: G.oyna, onchange: (e) => { G.oyna = e.target.checked; saqla(); chiz(); } }), h('span', null, `Sinovni o'zim o'ynayman`, h('small', null, G.oyna ? `foydasi natijaga qarab ×${son(C.foyda(K, 0), 2).replace(/0$/, '')}–${son(C.foyda(K, 1), 2).replace(/0$/, '')}` : `avtomat, foydasi ×${son(C.foyda(K, null), 2).replace(/0$/, '')}`))));
  }
  // Tanlov bali: siz va raqobatchingiz
  const baho = (t) => h('div', { class: 'baho' }, [['Siz', t.siz.jami, 'men'], t.nishon && [t.nishon.ism, t.nishon.jami, '']].filter(Boolean).map(([n, v, s]) => h('div', { class: s }, h('span', null, n), chiz1(v), h('b', null, son(v)))));
  // Oldingizda hech kim qolmasa, taqqoslash o'rniga o'z ko'rsatkichlaringiz. Zarba va sprint sim.js dagi formula bilan: ko'nikma oshsa, maydonda ham shuncha oshadi
  const joyda = () => `${POZ[K.siz.poz]}da`, kmS = (v) => `${Math.round(v * 3.6)} km/soat`, kon1 = (n) => ((K.siz.butsi === n ? Math.min(95, K.siz.k[n] + 4) : K.siz.k[n]) - 60) * 1.2;
  const zarbaV = () => kmS(25 * (1 + 0.002 * kon1('zarba'))), sprintV = () => kmS(7.3 * (1 + 0.0025 * kon1('tezlik')));
  const formaCh = (n) => { const S = K.siz.mavsum.o, F = K.siz.forma.slice(-Math.min(n, S)); return F.length ? h('div', { class: 'formaCh', role: 'img', 'aria-label': 'Oxirgi reytinglar: ' + F.map((x) => son(x)).join(', ') }, F.map((x) => h('span', { class: x >= 7.5 ? 'zor' : x < 6 ? 'past' : '' }, h('i', { style: `height:${Math.max(6, (x - 3) * 5.4).toFixed(0)}px` }), son(x)))) : null; };
  function taroz(t) {
    if (!t) return null; const kim = t.raq.ism, vaqt = t.kelishuv === 'asos' ? 'Murabbiy bilan kelishgansiz: asosiy tarkibdasiz.' : t.kelishuv ? "Kelishuvga ko'ra birinchi bo'lim o'rtasida tushasiz." : t.asosiy ? (t.dam && t.farq <= 0 ? `${kim} bu hafta dam oladi, siz asosiy tarkibdasiz.` : 'Shu reja bilan asosiy tarkibdasiz.') : t.tushish < C.YARIM ? "Zaxiradasiz, birinchi bo'lim o'rtasida tushasiz." : "Zaxiradasiz, ikkinchi bo'limda tushasiz.";
    return [h('h2', null, t.nishon ? `${joyda()} ${t.orin}-o'rindasiz` : `${joyda()} birinchisiz`), baho(t), t.nishon ? null : juftlik([['Zarba kuchi', zarbaV()], ['Sprint', sprintV()]]), p(vaqt)];
  }
  // oxirgi mashg'ulot nima berdi: shu hafta davomida ko'rinib turadi
  function sinovNatija() {
    const N = K.sinovN; if (!N || N.h !== K.hafta) return null;
    return h('div', { class: 'sinovN', role: 'status' }, Object.keys(N.ga).map((n, i) => [i ? ', ' : '', `${M.KONIK[n]} ${son(N.dan[n])} → `, h('b', null, son(N.ga[n]))]).flat(), h('small', null, `${N.ball === null ? 'Avtomat' : `Sinovda ${N.ochko || 0} ochko`}, foydasi ${son(N.q)} barobar${N.charchoq ? ', charchoqdan yarmi' : ''}`));
  }
  function haftaE() {
    const r = C.raqib(K), ms = maslahat(haftaM()), mq = C.BOSH.some((d) => d >= K.kun && K.rejam[d] === 'mashq'), birinchi = K.rejam[K.kun] === 'mashq', taraf = (i) => h('div', null, futbolka(kid(i), i === K.men ? '10' : ''), h('div', null, h('b', null, klub(i)), h('small', null, orni(i)))), Q = r && (r.uy === false ? [r.klub, K.men] : [K.men, r.klub]), t = taroz(C.taxmin(K, K.rejam)), mqs = C.maqsadlar(K);
    return [[pan('', h('h1', null, `${K.hafta}-hafta`), p(sarlavha(K.hafta) + joyi(r), 'xira'), r && h('div', { class: 'juftK' }, taraf(Q[0]), h('span', null, 'va'), taraf(Q[1]))),
      pan('', ms || [t, sinovNatija() || p(`Mavsum maqsadlari: ${mqs.filter((q) => q.ok).length}/${mqs.length} bajarilgan`, 'xira')]), haftaP(mq)], // maslahat turganda tanlov bali yashirinadi: ekran bir qarashga sig'adi
   
    mq && K.mashg.oyna ? (birinchi ? `Sinovga chiqish: ${M.MASHQ[K.mashg.tur].qisqa.toLowerCase()}` : "Navbatdagi mashg'ulotgacha") : r ? "Yakshanbagacha o'tkazish" : "Haftani o'tkazish", haftaniOtkaz, false, 'uchlik'];
  }
  /* ---------- Voqea ---------- */
  const nomD = (n) => ({ pul: 'Pul', E: 'Energiya', ishonch: 'Murabbiy ishonchi', jamoa: 'Jamoadoshlar bilan munosabat', ota: 'Otangiz bilan munosabat', raqib: `${K.raq.ism} bilan munosabat`, skaut: 'Skaut fikri', maydon: 'Maydon tarafdorlari', zaxira: "Shu hafta birinchi bo'lim o'rtasida tushasiz", asos: 'Shu hafta asosiy tarkibdasiz' })[n] || (n.startsWith('u_') ? `${M.USUL[n.slice(2)].nom}: usul ochkosi` : M.KONIK[n]);
  const qiyD = (n, v) => { const b = v > 0 ? '+' : '−', a = Math.abs(v); return n === 'pul' ? b + pulS(a) : n === 'skaut' ? (v > 0 ? 'yaxshilandi' : 'yomonlashdi') : n === 'zaxira' || n === 'asos' ? '' : b + son(a, a < 10 && Math.abs(a - Math.round(a)) > 0.04 ? 1 : 0) + (n === 'maydon' ? '%' : ''); };
  const kimK = (ism) => h('div', { class: 'kim' }, h('i', { 'aria-hidden': 'true' }, ism[0]), h('span', null, ism));
  function voqeaE() {
    const v = C.voqea(K);
    if (v.natija !== undefined) return [[pan('', kimK(v.kim), h('h1', null, v.sar), p(v.eski ? `Oldin tanlaganingiz: «${v.tanlandi}»` : `Siz: «${v.tanlandi}»`, 'xira javobM'), p(v.natija, 'hikoya'),
      v.d.length ? h('ul', { class: 'oqibat' }, v.d.map(([n, q]) => h('li', { class: q < 0 ? 'kam' : q > 0 ? 'kop' : '' }, h('span', null, nomD(n)), h('b', null, qiyD(n, q))))) : p('Hozircha hech narsa o\'zgarmadi.', 'xira'))], 'Davom etish', () => { C.voqeaYop(K); saqla(); chiz(true); }, false, 'bir'];
    const narx = (x) => [x.pul && pulS(x.pul), x.E && `energiya −${Math.round(-x.E)}`, x.zaxira && 'bu hafta asosiy tarkibda emas', !x.olsa && 'pulingiz yetmaydi'].filter(Boolean).join(', ');
    return [[pan('', kimK(v.kim), h('h1', null, v.sar), p(v.matn, 'hikoya'), h('div', { class: 'javoblar' }, v.j.map((x, i) => h('button', { type: 'button', disabled: !x.olsa, onclick: () => { C.javob(K, i); saqla(); chiz(true); } }, x.t, narx(x) ? h('small', null, narx(x)) : null))))], null, "Javobni tanlang. Yozilgan narxi darhol ketadi, oqibatini keyin bilasiz.", false, 'bir'];
  }
  /* ---------- Match kuni va natija ---------- */
  const klubK = (i, raqam) => h('div', { class: 'klubK' }, futbolka(kid(i), raqam), h('div', null, h('b', { class: 'nom' }, klub(i)), h('span', { class: 'xira' }, orni(i))));
  function matchE() {
    const r = C.raqib(K), t = C.tanlov(K), H = K.hafta_; if (H.organ && !H.vazifa) H.vazifa = 'qaytar';
    const us = C.uslubi(K, r.klub), U = Object.entries(C.klub(K, r.klub).uslub || {}).sort((a, b) => b[1] - a[1]).map(([n]) => M.KONIK[n]);
    const joy = t.kelishuv === 'asos' ? 'Murabbiy bilan kelishganingizdek, matchni siz boshlaysiz.' : t.kelishuv ? `Kelishuvga ko'ra ${t.raq.ism} boshlaydi, siz birinchi bo'lim o'rtasida tushasiz.` : t.asosiy ? (t.dam && t.farq <= 0 ? `${t.raq.ism} bugun dam oladi. O'zingizni ko'rsatish uchun yaxshi imkoniyat.` : 'Matchni siz boshlaysiz.') : `${t.tushish < C.YARIM ? "Birinchi bo'lim o'rtasida" : "Ikkinchi bo'limda"} ${t.raq.ism} o'rniga tushasiz.`;
    return [[pan('', klubK(K.men, '10'), h('h2', null, t.asosiy ? 'Asosiy tarkibdasiz' : 'Zaxiradasiz'), baho(t), !t.nishon && formaCh(5), p(joy)),
      pan('', klubK(r.klub), h('div', null, juftlik([['Darajasi', H.organ ? DARAJA[C.daraja(K, r.klub)] : "O'rganmagansiz"], H.organ && U.length === 2 && ['Kuchli tomoni', U[0]], H.organ && U.length === 2 && ['Zaif tomoni', U[1]], r.tur === 'kubok' && ["Durang bo'lsa", 'Oltin gol, keyin penalti'], r.tur === 'kubok' && !K.maydon.hal && ['Yutsangiz', "Maydon tarafdorlari ko'payadi"]]))),
      h('section', { class: 'pan bolak' }, qism(h('h1', null, 'Match kuni'), p(sarlavha(K.hafta) + joyi(r), 'xira'), (!t.asosiy && maslahat('match')) || (!H.organ && sinovNatija())),
        qism(us ? [h('h2', null, `Uslubi: ${M.TAKTIKA[us][0].toLowerCase()}`), p(M.TAKTIKA[us][1])] : [h('h2', null, 'Raqib uslubi'), p("Hali noma'lum. Hafta rejasida raqibni o'rgansangiz, qanday o'ynashini oldindan bilasiz.")]),
        qism(H.organ ? tanlov('vazifa', 'Topshiriqni tanlang', Object.entries(M.VAZIFA), H.vazifa, (v) => { H.vazifa = v; saqla(); }) : [h('h2', null, 'Topshiriq'), p('Murabbiy maydonga chiqayotganda aytadi. Bajarsangiz, ishonchi ortadi.')]))], 'Matchga chiqish', matchga, false, 'uchlik'];
  }
  function natijaE() {
    const N = K.natija, [a, b] = N.hisob, fikr = K.xabar.find((x) => x.kim === C.jamoa(K).mur && x.h === N.h && x.m === K.mavsum), L = N.log.slice().sort((x, y) => Math.abs(y.v) - Math.abs(x.v)), bosh = L.slice(0, 5), qol = L.slice(5).reduce((s, x) => s + x.v, 0), f = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + son(Math.abs(v), Math.abs((v * 10) % 1) > 0.01 && Math.abs((v * 10) % 1) < 0.99 ? 2 : 1);
    if (fikr) fikr.yangi = false; // shu yerda o'qildi
    const uy = N.uy !== false, T = uy ? [K.men, N.klub] : [N.klub, K.men], hs = uy ? [a, b] : [b, a], taraf = (i) => h('div', null, futbolka(kid(i), i === K.men ? '10' : ''), h('span', null, klub(i))), ms = maslahat('natija');
    return [[pan('', h('h1', null, a > b ? "G'alaba" : a === b ? 'Durang' : "Mag'lubiyat"), p(`${N.tur === 'liga' ? `${C.liga(K).nom}${N.uy ? ', uyda' : ', safarda'}` : `${C.liga(K).kubok}, ${M.KUBOK[N.b].toLowerCase()}`}${N.pen ? '. Penaltilar hal qildi' : ''}`, 'xira'), h('div', { class: 'hisobK' }, taraf(T[0]), h('b', null, hs.join(':')), taraf(T[1]))),
      pan('', h('div', { class: 'reyK' }, h('b', null, son(N.rey)), h('span', null, 'Reytingingiz', h('br'), `Gol: ${N.gol}, golli pas: ${N.pas}`)), ms || (fikr && p(`${C.jamoa(K).mur}: ${fikr.matn}`, 'iqtibos')), (N.usul || []).map(([u, d]) => p(`${M.USUL[u].nom}: ${d}-darajaga chiqdi. Raqiblar endi shu usulga ko'proq aldanadi.`, 'yutuq'))),
      h('section', { class: 'pan bolak' }, qism(h('h2', null, "Reyting nimadan yig'ildi"), juftlik([["Boshlang'ich", '6,0'], ...bosh.map((x) => [x.text + (x.n > 1 ? ` (${x.n} marta)` : ''), f(x.v)]), L.length > 5 && ['Qolganlari', f(qol)]])),
        qism(h('h2', null, 'Match nimani o\'zgartirdi'), juftlik([N.tur === 'liga' && ["Ligadagi o'rin", N.oldin.orin === N.orin || K.natijalar.length < 2 ? `${N.orin}` : `${N.oldin.orin} → ${N.orin}`], ['Murabbiy ishonchi', `${Math.round(N.oldin.ishonch)} → ${Math.round(N.ishonch)}`], ['Topshiriq', N.vazifaOk ? 'Bajarildi' : 'Bajarilmadi'], N.pul && ['Bu hafta ishlagan pulingiz', pulS(N.pul.haq + N.pul.galaba + N.pul.gol + N.pul.kubok)], N.ovoz > 0.05 && ['Maydon tarafdorlari', `+${son(N.ovoz, 1)}%`]])),
        qism(h('h2', null, 'Mavsum maqsadlari'), maqRoyxat(C.maqsadlar(K), K.liga)))], K.yakun ? 'Mavsum yakuniga' : 'Keyingi haftaga', keyingi, false, 'uchlik'];
  }
  /* ---------- Mavsum yakuni ---------- */
  // t: core.js dagi taklif. O'z klubingiz va boshqa klublarning sharti bir xil ko'rinishda, klub nomi va ligasi bilan
  const oylik = (t) => `Haftasiga ${pulS(t.haq)}${t.imzo ? `, hozir ${pulS(t.imzo)} imzo puli` : ''}.`;
  const SHART = {
    uzoq: () => ['Qolish: ikki yillik', "Ikki mavsum o'zgarmaydi."], maosh: () => ['Qolish: yuqori maosh', "Asosiy tarkib va'da qilinmaydi."], davom: () => ['Amaldagi shartnoma', 'Oldin imzolagansiz, yana bir mavsum.'],
    vaqt: (t) => ["Qolish: o'yin vaqti", `Matchlarning ${Math.round(t.vada * 100)} foizida asosiy tarkib va'da qilinadi.`],
    yuqori: (t) => [t.liga > K.liga ? "Yuqori ligaga o'tish" : 'Kuchliroq klub', "Ikki yillik. Ishonch va o'rin noldan yutiladi."], zaxira: () => ['Kuchli klub zaxirasi', "Eng yaxshi maosh, lekin o'ringa kuchli raqobatchi bor. Zaxiradan boshlaysiz."],
    boshqa: (t) => [`${C.liga(K).qisqa} ligasida qolish`, `Matchlarning ${Math.round(t.vada * 100)} foizida asosiy tarkib va'da qilinadi.`] };
  const DARAJA2 = (id) => { const f = K.dunyo.kuch[id] - K.siz.mahorat; return f >= 9 ? 'sizdan ancha kuchli jamoa' : f >= 3 ? 'sizdan kuchliroq jamoa' : f > -4 ? 'sizga teng jamoa' : 'siz yetakchi bo\'ladigan jamoa'; };
  function shartKarta(t, i, fn) {
    const [n, m] = SHART[t.tur](t), k = M.KLUBLAR[t.klub], boshqa = t.klub !== kid(K.men);
    return h('label', null, h('input', { type: 'radio', name: 'shart', checked: i === K.taklif, onchange: () => fn(i) }), h('span', null, vimpel(t.klub, true), h('b', null, `${k.nom}, ${M.LIGA[t.liga].nom.toLowerCase()}`), h('small', null, n), h('div', null, boshqa ? `${oylik(t)} ${m} Bu ${DARAJA2(t.klub)}.` : `${oylik(t)} ${m}`)));
  }
  function kochishM(Y) { // ligalar o'rtasidagi harakat, hozirgi ligangiz uchun
    const N = K.keyingi, nom = (a) => a.map((id) => M.KLUBLAR[id].nom).join(' va '), L = Y.liga; return juftlik([L < 2 && ['Yuqoriga chiqdi', nom(N.chiq[L])], L > 0 && ['Pastga tushdi', nom(N.tush[L - 1])], ...[0, 1, 2].filter((l) => l !== L).map((l) => [`${M.LIGA[l].qisqa} chempioni`, M.KLUBLAR[N.chemp[l]].nom])]);
  }
  function yakunE() {
    const Y = K.yakun, L = M.LIGA[Y.liga], maq = h('div'), maqKor = () => { const t = K.takliflar[K.taklif]; maq.replaceChildren(...(t ? [h('h2', null, `${K.mavsum + 1}-mavsum maqsadlari`), maqRoyxat(C.keyingiMaqsad(K, K.taklif), t.liga)] : [])); }, tanla = (i) => { K.taklif = i; saqla(); $('keyingiT').textContent = yozuv(); maqKor(); }, yozuv = () => { const t = K.takliflar[K.taklif]; return !t ? 'Shartnomani tanlash' : t.klub !== kid(K.men) ? `${M.KLUBLAR[t.klub].nom} klubiga o'tish` : `${K.mavsum + 1}-mavsumni boshlash`; };
    const mahK = M.LIGA[2].talab, bosh = Y.orin === 1 ? (Y.liga === 2 ? 'Respublika chempionisiz!' : 'Chempionsiz!') : Y.chiqish === 'yuqori' ? 'Yuqori ligaga chiqdingiz!' : Y.chiqish === 'quyi' ? 'Ligadan tushdingiz' : `${Y.mavsum}-mavsum tugadi`, kb = Y.kubok || 'chorak final';
    return [[pan('', h('h1', null, bosh), p(`${Y.klub} ${Y.ochko} ochko bilan ${Y.orin}-o'rinda.${Y.orin === 1 ? '' : ` Chempion: ${M.KLUBLAR[Y.chempion].nom}.`}${Y.chiqish === 'yuqori' ? ` Klub keyingi mavsumda ${M.LIGA[Y.liga + 1].nom.toLowerCase()}da o'ynaydi.` : Y.chiqish === 'quyi' ? ` Klub keyingi mavsumda ${M.LIGA[Y.liga - 1].nom.toLowerCase()}da o'ynaydi.` : ''}`),
      h('h2', null, 'Mavsumingiz'), juftlik([['Matchlar (asosiy tarkibda)', `${Y.o} (${Y.asosiy})`], ['Gol', String(Y.gol)], ['Golli pas', String(Y.pas)], ["O'rtacha reyting", son(Y.rey, 2)], ['Eng yaxshi reyting', son(Y.eng)], [L.kubok, kb === "g'olib" ? "G'olib" : `${kb[0].toUpperCase()}${kb.slice(1)}`], Y.sov > 0 && ['Klub mukofoti', pulS(Y.sov)], ['Mahorat', K.tarix.length > 1 ? `${son(K.tarix[K.tarix.length - 2].mahorat)} → ${son(Y.mahorat)}` : `45 → ${son(Y.mahorat)}`], Y.k && ["Eng kuchli ko'nikma", ((n) => `${M.KONIK[n]}, ${son(Y.k[n])}`)(C.KN.slice().sort((a, b) => Y.k[b] - Y.k[a])[0])]])),
      pan('', Y.maq && [h('h2', null, 'Mavsum maqsadlari'), maqRoyxat(Y.maq, Y.liga, true), Y.maqPul > 0 && p(`Klub mukofoti: ${pulS(Y.maqPul)}.`)],
        Y.maydon && [h('h2', null, Y.maydon === 'bor' ? 'Maydon qoldi!' : 'Maydon buziladi'), p(Y.maydon === 'bor' ? `Mahallaning ${Y.ovoz} foizi maydonni yoqladi. Anorzorda qolsangiz, keyingi mavsumda uyda sizni ko'proq odam qo'llaydi.` : `Maydonni atigi ${Y.ovoz} foiz yoqladi, yarmidan ko'pi kerak edi. Endi Anorzorning uy matchlari begona maydonda, uy foydasisiz o'tadi.`)],
        h('h2', null, 'Ligalar'), kochishM(Y)),
      pan('', h('h2', null, K.takliflar.length > 1 ? 'Shartnomani tanlang' : 'Shartnoma'), Y.vada > 0 && Y.asosiyF < Y.vada && p("Klub va'da qilgan o'yin vaqtini bermadi. Boshqa klublar buni biladi.", 'xira'), K.takliflar.length > 1 && p(`Hozir haftasiga ${pulS(K.sh.haq)} olasiz.`, 'xira'), h('div', { class: 'shartlar', role: 'radiogroup', 'aria-label': 'Shartnoma' }, K.takliflar.map((t, i) => shartKarta(t, i, tanla))), Y.liga === 1 && K.siz.mahorat < mahK && p(`Respublika klublari umumiy mahorati ${mahK} dan yuqori futbolchi qidiradi. Sizda ${son(K.siz.mahorat)}.`, 'xira'), maq,
        h('h2', null, 'Keyingi mavsum'), p(`Siz ${K.siz.yosh + 1} yoshda bo'lasiz. Mahorat va pul saqlanadi. Boshqa klubga o'tsangiz, murabbiy ishonchi va jamoadagi munosabat yangidan boshlanadi. Do'konda narx har mavsum oshadi, butsi yangilanadi.`))], (maqKor(), yozuv()), () => { if (K.taklif >= 0) return mavsum(); const q = document.querySelector('.shartlar'); q.scrollIntoView({ block: 'center' }); q.querySelector('input').focus({ preventScroll: true }); }, false, 'ustunlar'];
  }

  /* ---------- Boshqa bo'limlar ---------- */
  // Jamoa bo'limi ham Hafta ekranidagi reja bilan hisoblaydi: ikki joyda ikki xil ball chiqmasin
  function holat() {
    if (K.hol === 'match' || K.hol === 'yakun' || K.yakun) return C.tanlov(K);
    const c = JSON.parse(C.yozuv(K)); C.davom(c); return C.taxmin(c, K.rejam) || C.tanlov(c);
  }
  const jamoaTab = () => h('div', { class: 'tanlov', role: 'radiogroup', 'aria-label': "Ko'rinish" }, [['', "Ro'yxat"], ['maydon', 'Maydon'], ['orin', "O'rin almashish"]].map(([v, n]) => h('label', null, h('input', { type: 'radio', name: 'jamoaT', checked: ichki === v, onchange: () => { ichki = v; ogoh = ''; chiz(); } }), h('span', null, n))));
  // Butun tarkib tanlov bali bo'yicha: kim kimdan oldinda, siz nechanchisiz
  const royxat = (t) => h('ol', { class: 'royxat' }, t.jamoa.map((q, i) => h('li', { class: q.men ? 'men' : q.rol === t.siz.rol ? 'raqib' : '' }, h('span', { class: 'n' }, String(i + 1)), h('b', null, q.ism), h('span', { class: 'joy' }, M.ROL[q.rol]), chiz1(q.jami), h('b', { class: 'ball' }, son(q.jami)))));
  function maydonT(t) {
    const X = { dv: [62, 168, '1'], orqa: [190, 168, '4'], chap: [330, 76, '7'], ong: [330, 260, '11'], old: [478, 168, '9'] }, chiziq = { fill: 'none', stroke: '#fff', 'stroke-opacity': 0.42, 'stroke-width': 2 };
    return h('svg', { class: 'tarkib', viewBox: '0 0 560 342', role: 'img', 'aria-label': 'Yakshanba tarkibi' }, h('rect', { x: 0, y: 0, width: 560, height: 342, fill: '#25683a' }), [0, 2, 4, 6].map((i) => h('rect', { x: i * 70, y: 0, width: 70, height: 342, fill: '#2b7341' })), h('rect', { x: 10, y: 10, width: 540, height: 322, ...chiziq }), h('line', { x1: 280, x2: 280, y1: 10, y2: 332, ...chiziq }), h('circle', { cx: 280, cy: 171, r: 44, ...chiziq }), h('path', { d: 'M10 86H70V256H10M550 86H490V256H550', ...chiziq }),
      Object.keys(X).map((rol) => { const [x, y, n] = X[rol], Q = t.jamoa.filter((q) => q.rol === rol), q = rol === t.siz.rol ? (t.asosiy ? t.siz : t.raq) : Q[0], men = !!q.men; return h('g', { transform: `translate(${x} ${y})` }, h('g', { transform: 'translate(-39 -46) scale(.65)' }, futbolkaG(rol === 'dv' ? DARVOZABON : rang(kid(K.men)), men ? '10' : n)), h('rect', { x: -58, y: 28, width: 116, height: 24, fill: men ? '#ffc94d' : 'rgba(10,20,34,.8)' }), h('text', { x: 0, y: 45, style: men ? 'fill:#1b2033' : '' }, `${q.ism.slice(0, 10)} ${Math.round(q.jami)}`)); }));
  }
  // Boshqa o'rinda o'ynash: murabbiydan ruxsat, keyin o'sha o'rindagilar bilan raqobat
  let javobM = null;
  function orinT(t) {
    const EHT = (v) => (v >= 0.65 ? 'Murabbiy rozi bo\'lishi mumkin.' : v >= 0.35 ? 'Murabbiy rozi bo\'lishi ham, rad etishi ham mumkin.' : 'Murabbiy hozir katta ehtimol bilan rad etadi.'), band = K.hol === 'natija' || K.navbat.length > 0;
    return [h('ul', { class: 'orinlar' }, Object.entries(M.POZ).map(([k, x]) => { const r = C.ruxsat(K, k), Q = t.jamoa.filter((q) => q.rol === x.rol && !q.men), kam = Math.max(0, 5 - (K.siz.joy[k] || 0)), kim = Q.map((q) => `${q.ism} ${son(q.jami)}`).join(', ');
      return h('li', { class: r.hol === 'hozir' ? 'men' : '' }, h('div', null, h('b', null, x.nom), h('small', null, `${r.hol === 'hozir' ? 'Raqobatchilar' : "U yerda"}: ${kim}`), h('small', null, r.hol === 'hozir' ? (t.siz.kam ? `O'rganyapsiz: ballingizdan ${t.siz.kam} ayiriladi, har matchda bittaga kamayadi.` : 'Asosiy ko\'nikmalar: ' + x.k.map((n) => M.KONIK[n].toLowerCase()).join(', ') + '.') : r.hol === 'bor' ? (kam ? `Ruxsat bor. Boshida ballingizdan ${kam} ayiriladi.` : 'Ruxsat bor.') : r.hol === 'kut' ? `Rad etilgan. ${r.n} haftadan keyin yana so'rasa bo'ladi.` : r.hol === 'sora' ? EHT(r.p) : "Yangi mavsumda so'rasa bo'ladi.")),
        r.hol === 'hozir' ? h('span', { class: 'bor' }, 'Hozirgi o\'rningiz') : r.hol === 'bor' ? h('button', { class: 'oddiy', type: 'button', disabled: band, onclick: () => { if (!C.joyAlmash(K, k)) return; javobM = null; saqla(); ogoh = `Endi ${x.nom.toLowerCase()}da o'ynaysiz.`; chiz(); } }, "Shu yerda o'ynash") : r.hol === 'sora' ? h('button', { class: 'oddiy', type: 'button', onclick: () => { const j = C.ruxsatSora(K, k); if (!j) return; javobM = j; saqla(); chiz(); } }, "Ruxsat so'rash") : null); })),
      javobM ? h('div', { class: 'maslahat', role: 'status' }, p(`${C.jamoa(K).mur}: «${javobM.matn}»`)) : band ? p("O'rinni hafta rejasi yoki match kunida almashtirsa bo'ladi.", 'xira') : null];
  }
  // O'ngda: oldingizda kimdir bo'lsa u bilan solishtirish, bo'lmasa batafsil shaxsiy ko'rsatkichlar
  function shaxsiy(t) {
    const s = K.siz, S = s.mavsum, n1 = (v) => (S.o ? son(v / S.o) : '–');
    return [h('div', { class: 'birinchi' }, h('b', null, son(t.siz.jami)), h('span', null, `Tanlov balingiz. Tarkibda ${t.jamoaOrin === 1 ? 'eng yuqorisi' : `${t.jamoaOrin}-o'rin`}.`)), formaCh(6),
      juftlik([['Zarba kuchi', zarbaV()], s.kuch > 5 && ['Eng kuchli zarbangiz', kmS(s.kuch)], ['Sprint tezligi', sprintV()], ['Umumiy mahorat', son(s.mahorat)], ['Gol va golli pas', `${S.gol} va ${S.pas}`], S.zarba > 0 && ['Zarbalarning gol bo\'lishi', `${Math.round((100 * Math.min(S.gol, S.zarba)) / S.zarba)}%`], S.teg > 0 && ["Bir matchda to'pga tegish", n1(S.teg)], S.paslar > 0 && ['Bir matchda pas', n1(S.paslar)], ["O'rtacha reyting", S.o ? son(S.rey / S.o, 2) : '–']])];
  }
  function jamoaE() {
    const t = holat(), reja = K.hol === 'match' ? 'Bugun' : K.yakun ? 'Mavsum oxirida' : 'Hafta rejangiz bilan', Q = [['forma', 'Forma'], ['mahorat', 'Mahorat'], ['ishonch', 'Ishonch'], ['mashq', "Mashg'ulot"]], N = t.nishon;
    const xona = (q, x) => h('div', { class: x.men ? 'men' : '' }, h('b', null, son(x[q], 0)), chiz1(x[q]));
    return [[pan('', h('div', { class: 'qator2' }, h('h1', null, klub(K.men)), jamoaTab()), p(ichki === 'orin' ? "Boshqa o'rinda ham o'ynay olsangiz, tarkibga kirish osonlashadi." : `${C.liga(K).nom}, murabbiy ${C.jamoa(K).mur}. Tarkibda ${t.jamoa.length} kishidan ${t.jamoaOrin}-o'rindasiz.`, 'xira'), ichki === 'maydon' ? maydonT(t) : ichki === 'orin' ? orinT(t) : royxat(t)),
      pan('', h('h2', null, `${reja} ${t.asosiy ? 'asosiy tarkibdasiz' : 'zaxiradasiz'}`), N ? [p(`${N.ism}dan o'tish uchun ${son(N.jami - t.siz.jami)} ball kerak.`), h('div', { class: 'juft' }, h('span', { class: 'bosh men' }, K.siz.ism), h('span'), h('span', { class: 'bosh' }, N.ism), h('div', { class: 'jami men' }, h('b', null, son(t.siz.jami))), h('span', null, 'Tanlov bali'), h('div', { class: 'jami' }, h('b', null, son(N.jami))), Q.map(([q, n]) => [xona(q, t.siz), h('span', null, n, h('br'), `${C.OGIR[q] * 100}%`), xona(q, N)]).flat()),
        p(t.siz.kam ? `Yangi o'rin uchun ${t.siz.kam} ball ayirilgan. Forma oxirgi 4 reytingdan yig'iladi.` : "Forma oxirgi 4 reytingdan, ishonch esa yaxshi o'yin va bajarilgan topshiriqdan ortadi.", 'xira')] : shaxsiy(t))], undefined, undefined, false, 'ikkilik'];
  }
  // Mavsum: 18 hafta bir qatorda. Har katakda raqib vimpeli va hisob
  function mavsumCh() {
    const N = K.hol === 'natija' && K.natija, hf = N ? N.h : K.hafta, q = {}; K.natijalar.forEach((x) => { q[x.h] = x; });
    return pan('', h('ol', { class: 'haftalar', 'aria-label': 'Mavsum haftalari' }, K.reja.map((w, i) => { const x = q[i + 1], r = x || C.raqib(K, i + 1), s = x ? (x.hisob[0] > x.hisob[1] ? 'g' : x.hisob[0] === x.hisob[1] ? 'd' : 'm') : ''; return h('li', { class: `${s} ${i + 1 === hf && K.hol !== 'yakun' ? 'hozir' : ''}`, title: `${i + 1}-hafta: ${sarlavha(i + 1)}${x ? `, ${klub(x.klub)} ${x.hisob.join(':')}` : r ? `, ${klub(r.klub)}` : ''}` }, `${i + 1}${w.tur === 'kubok' ? ' kubok' : ''}`, r ? vimpel(kid(r.klub)) : h('div', { class: 'bosh' }), h('b', null, x ? x.hisob.join(':') : '')); })));
  }
  function jadvalE() {
    const J = C.tartib(K), T = K.oxirgiTur || [], kubok = ichki === 'kubok', L = K.liga, li = ([x, y, a, b]) => h('li', { class: x === K.men || y === K.men ? 'men' : '' }, h('span', null, klub(x)), h('b', null, a === undefined ? '–' : `${a}:${b}`), h('span', null, klub(y)));
    const liV = ([x, y, a, b]) => h('li', { class: x === K.men || y === K.men ? 'men' : '' }, h('span', { class: 'klubN' }, klub(x), vimpel(kid(x))), h('b', null, a === undefined ? '–' : `${a}:${b}`), klubN(y)); // kubokda vimpel bilan
    const oxl = K.natijalar.length || J[0].o, bosh = h('div', { class: 'qator2' }, h('h1', null, ichki === 'ligalar' ? 'Ligalar' : kubok ? C.liga(K).kubok : C.liga(K).nom), h('div', { class: 'tanlov', role: 'radiogroup', 'aria-label': 'Musobaqa' }, [['', 'Liga'], ['kubok', 'Kubok'], ['ligalar', 'Hamma liga']].map(([v, n]) => h('label', null, h('input', { type: 'radio', name: 'musobaqa', checked: ichki === v, onchange: () => { ichki = v; chiz(); } }), h('span', null, n)))));
    const izoh = p([L < 2 && `Birinchi ikki o'rin ${M.LIGA[L + 1].nom.toLowerCase()}ga chiqadi.`, L > 0 && 'Oxirgi ikkitasi pastga tushadi.'].filter(Boolean).join(' '), 'xira');
    const ich = ichki === 'ligalar' ? [pan('keng2', bosh, h('div', { class: 'uchU' }, [2, 1, 0].map((l) => h('div', null, h('h2', null, M.LIGA[l].nom), h('ul', { class: 'klublar' }, K.dunyo.lig[l].slice().sort((a, b) => K.dunyo.kuch[b] - K.dunyo.kuch[a]).map((id) => h('li', { class: id === kid(K.men) ? 'men' : '' }, vimpel(id), M.KLUBLAR[id].nom)))))), p("Har mavsum oxirida birinchi ikki klub yuqoriga chiqadi, oxirgi ikkitasi pastga tushadi.", 'xira'))]
      : kubok ? [pan('keng2', bosh, h('div', { class: 'uchU' }, [0, 1, 2].map((b) => { const R = K.kubok.tarix[b] || (K.kubok.b === b ? K.kubok.juft : []); return h('div', null, h('h2', null, `${M.KUBOK[b]}, ${K.reja.findIndex((q) => q.tur === 'kubok' && q.b === b) + 1}-hafta`), R.length ? h('ul', { class: 'hisoblar' }, R.map(liV)) : p("Juftlar hali aniq emas.", 'xira')); })), !K.kubok.juft.length && p(`Kubok egasi: ${klub(K.kubok.golib)}.`))]
      : [pan('', bosh, h('table', { class: 'jadval' }, h('tr', null, ['', 'Klub', "O'yin", "G'alaba", 'Durang', "Mag'lub.", 'Farq', 'Ochko'].map((x) => h('th', { scope: 'col' }, x))), J.map((q, i) => h('tr', { class: [q.i === K.men && 'men', L < 2 && i < 2 && 'chiq', L < 2 && i === 1 && 'chegara', L > 0 && i > 5 && 'tush', L > 0 && i === 5 && 'chegara'].filter(Boolean).join(' ') }, [i + 1, klubN(q.i), q.o, q.g, q.d, q.m, (q.u - q.t > 0 ? '+' : '') + String(q.u - q.t).replace('-', '−'), q.ochko].map((x) => h('td', null, x.nodeType ? x : String(x))))))),
        pan('', h('h2', null, 'Oxirgi hafta natijalari'), oxl && T.length ? h('ul', { class: 'hisoblar' }, T.map(li)) : p('Liga ikkinchi haftada boshlanadi.', 'xira'), h('h2', null, 'Mavsum oxirida'), izoh)];
    return [[...ich, mavsumCh()], undefined, undefined, false, 'jadvalS'];
  }
  // Odamlar: munosabat nima berishi ham yozilgan
  function odamlar() {
    const s = K.siz, o = K.odam, Y = K.maydon, soz = (v, a) => a.find(([c]) => v < c)[1], bir = (kim, v, holat, nima) => h('li', null, h('b', null, h('span', null, kim), h('small', null, holat)), v === null ? null : chiz1(v), nima);
    const uy = !kid(K.men); return [Y.hal ? (uy ? p(Y.hal === 'bor' ? "Maydon saqlanib qolgan. Uy matchlarida mahalla sizlar bilan." : "Maydon buzilgan. Uy matchlari begona maydonda o'tadi.") : null) : h('div', { class: 'ovoz' }, h('div', null, h('span', null, 'Maydon tarafdorlari'), h('b', null, `${Math.round(Y.ovoz)}%`)), h('div', { class: 'shkala1' }, h('i', { style: `width:${Y.ovoz.toFixed(1)}%` })), p(`Mavsum oxirida mahalla ovoz beradi. Maydon qolishi uchun ${C.OVOZ} foizdan ko'pi kerak.`)),
      h('ul', { class: 'xabarlar odamlar' }, bir('Otangiz', o.ota, soz(o.ota, [[30, 'Sizdan xafa'], [50, 'Gapingiz kam'], [75, 'Yaxshi'], [101, 'Siz bilan faxrlanadi']]), Y.hal ? "Uydagilar har matchingizni kuzatib boradi." : "Aloqangiz yaxshi bo'lsa, maydon tarafdorlari sekinroq kamayadi."),
        bir(`${C.jamoa(K).mur}, murabbiy`, s.ishonch, soz(s.ishonch, [[30, 'Ishonmaydi'], [55, 'Kuzatyapti'], [75, 'Ishonadi'], [101, "To'liq ishonadi"]]), 'Tanlov balining 15 foizi.'),
        bir(`${K.raq.ism}, raqobatchingiz`, o.raqib, soz(o.raqib, [[25.01, 'Dushman'], [45, 'Sovuq'], [65, 'Hurmat qiladi'], [101, "Do'st"]]), o.raqib >= 65 ? "Birga mashq qilasiz: mashg'ulot foydasi 10 foiz ko'p." : o.raqib <= 25 ? 'Janjal jamoadagi munosabatni har hafta tushiradi.' : "Do'st bo'lsa, mashg'ulot foydasi 10 foiz oshadi."),
        bir('Jamoadoshlar', s.munosabat, soz(s.munosabat, [[35, 'Begonasiraydi'], [60, 'Oddiy'], [80, 'Yaxshi'], [101, 'Bir oila']]), "Yaxshi bo'lsa, matchda sizga ko'proq pas keladi."),
        bir('Olimov, skaut', null, !K.bayroq.skaut && o.skaut < 1 ? "Hali ko'rinmagan" : soz(o.skaut, [[15, 'Qiziqmadi'], [35, "Ismingizni bilib oldi"], [60, 'Kuzatyapti'], [101, `Sizni maqtayapti: ${C.liga(K).yuq} tinglaydi`]]), "Fikri yaxshi bo'lsa, mavsum oxirida boshqa klublardan taklif keladi va shartnoma qimmatroq bo'ladi."))];
  }
  const xabarE = () => [[pan('', h('h1', null, 'Xabarlar'), h('ul', { class: 'xabarlar' }, K.xabar.map((x) => h('li', { class: x.yangi ? 'yangi' : '' }, h('b', null, h('span', null, x.kim), h('small', null, `${x.m > 1 || K.mavsum > 1 ? x.m + '-mavsum, ' : ''}${x.h}-hafta`)), x.matn)))), pan('', h('h2', null, 'Atrofingizdagi odamlar'), odamlar())], undefined, undefined, false, 'ikkilik'];
  function dokonE() {
    const s = K.siz, S = s.mavsum, ol = (id) => { const oldin = C.yozuv(K); if (!C.sotibOl(K, id)) return; saqla(); chal('pul'); ogoh = [`Olindi: ${M.DOKON[id].nom}. `, h('button', { class: 'havola', type: 'button', onclick: () => { const q = C.oqi(oldin); if (q) { K = q; saqla(); } ogoh = 'Xarid bekor qilindi.'; chiz(); } }, 'Bekor qilish')]; chiz(); };
    const qator = (id) => { const x = M.DOKON[id], q = C.dokon(K, id); if (id === 'maydon' && K.maydon.hal) return null; const butsi = (id === 'zarba' || id === 'tezlik') && s.butsi && s.butsi !== id;
      return h('li', null, h('div', null, h('b', null, x.nom), h('small', null, x.izoh + (id === 'maydon' ? `: tarafdorlar hozir +${son(C.maydonFoyda(K), 1)}%` : '') + (butsi && q !== 'yopiq' ? ". Hozirgi butsingiz o'rniga" : ''))), q === 'bor' ? h('span', { class: 'bor' }, id === 'murab' ? `Yana ${s.murab} hafta` : id === 'massaj' ? 'Shu hafta bor' : 'Kiyib yuribsiz') : h('div', { class: 'olish' }, h('button', { class: 'oddiy', type: 'button', disabled: q !== 'ol', onclick: () => ol(id), 'aria-label': `${x.nom}, ${pulS(C.narx(K, id))}: olish` }, pulS(C.narx(K, id), true)), q === 'kam' ? h('small', null, `${pulS(C.narx(K, id) - s.pul, true)} yetmaydi`) : q === 'yopiq' ? h('small', null, K.hol === 'yakun' ? 'Yangi mavsumda' : 'Hafta boshida') : null)); };
    return [[pan('', h('h1', null, "Do'kon"), h('ul', { class: 'mollar' }, Object.keys(M.DOKON).map(qator))),
      pan('', h('h2', null, 'Pul qayerdan keladi'), juftlik([['Haftalik maosh', pulS(K.sh.haq)], ["G'alaba", pulS(C.mukofot(K, 'galaba'))], ['Har bir gol', pulS(C.mukofot(K, 'gol'))], [`${C.liga(K).ish[0]}, bir kun`, pulS(C.ishHaq(K))], ['Kubok', pulS(C.mukofot(K, 'kubok'))], [K.liga < 2 ? 'Yuqori ligaga chiqish' : 'Chempionlik', pulS(C.mukofot(K, 'chiqish'))]]), h('h2', null, 'Bu mavsum'), juftlik([['Topdingiz', pulS(S.kirim)], ['Sarfladingiz', pulS(S.chiqim)]]))], undefined, undefined, false, 'ikkilik'];
  }
  const menTab = () => h('div', { class: 'tanlov', role: 'radiogroup', 'aria-label': "Ko'rinish" }, [['', "Ko'rsatkichlar"], ['sozlama', 'Sozlamalar']].map(([v, n]) => h('label', null, h('input', { type: 'radio', name: 'menT', checked: ichki === v, onchange: () => { ichki = v; ogoh = ''; chiz(); } }), h('span', null, n))));
  const xotiraO = () => !saqlandi && h('div', { class: 'ogoh' }, p("Brauzer xotirasi yopiq: karyera o'zi saqlanmayapti. O'yindan chiqishdan oldin faylga saqlang."));
  function menE() {
    if (ichki === 'boshqaruv') return boshqaruvE(); if (ichki === 'yangi') return yangiE(true); if (ichki === 'sozlama') return sozlamaE();
    const S = K.siz.mavsum, s = K.siz;
    return [[pan('', h('div', { class: 'qator2' }, h('h1', null, s.ism), menTab()), p(`${POZ[s.poz]}, ${s.yosh} yosh. Umumiy mahorat ${son(s.mahorat)}`, 'xira'), xotiraO(), h('div', { class: 'konik' }, C.KN.map((n) => h('div', null, h('span', null, M.KONIK[n]), h('b', null, son(s.k[n])), chiz1(s.k[n])))),
      juftlik([['Bu mavsumdagi matchlar', String(S.o)], ['Gol va golli pas', `${S.gol} va ${S.pas}`], S.o > 0 && ["O'rtacha reyting", son(S.rey / S.o, 2)], ['Oxirgi reytinglar', S.o ? s.forma.slice(-Math.min(4, S.o)).map((x) => son(x)).join('\u2002') : "Hali match yo'q"], ['Haftalik maosh', pulS(K.sh.haq)], ['Shartnoma', K.sh.muddat > 1 ? 'keyingi mavsum oxirigacha' : 'shu mavsum oxirigacha'], K.sh.vada > 0 && ["Va'da qilingan o'yin vaqti", `${Math.round(K.sh.vada * 100)}% asosiy tarkib`], s.butsi && ['Butsi', M.DOKON[s.butsi].nom]])),
    pan('', K.hol !== 'yakun' && [h('h2', null, 'Mavsum maqsadlari'), maqRoyxat(C.maqsadlar(K), K.liga)],
      h('h2', null, 'Usullar'), h('table', { class: 'usul' }, Object.entries(M.USUL).map(([u, x]) => { const o = s.usul[u], d = C.usulDaraja(o), k = M.DARAJA_OCHKO[d], b = M.DARAJA_OCHKO[d - 1]; return h('tr', null, h('th', { scope: 'row' }, x.nom), h('td', null, `${d}-daraja`), h('td', null, d > 2 ? "Eng yuqori" : h('span', { title: `${o} ochko, keyingi daraja ${k} da` }, chiz1((100 * (o - b)) / (k - b))))); })), p("Matchda bajarsangiz, ochko yig'iladi. Daraja oshsa, raqib ko'proq aldanadi.", 'xira'),
      K.tarix.length ? [h('h2', null, "O'tgan mavsumlar"), juftlik(K.tarix.slice(-6).reverse().map((y) => [h('span', null, `${y.mavsum}-mavsum, ${y.klub}`, h('small', { class: 'xira', style: 'display:block' }, `${M.LIGA[y.liga].nom}. ${y.gol} gol, ${y.pas} golli pas, reyting ${son(y.rey)}`)), `${y.orin}-o'rin${y.kubok === "g'olib" ? ', kubok' : ''}`]))] : null)], undefined, undefined, false, 'ikkilik', true];
  }
  function sozlamaE() {
    return [[pan('', h('div', { class: 'qator2' }, h('h1', null, 'Sozlamalar'), menTab()), xotiraO(), tanlov('yordam', 'Matchdagi yordam', YORDAM.map((t, i) => [i, t]), K.yordam, (v) => { K.yordam = +v; saqla(); }), p('Faqat sizning boshqaruvingizga ta\'sir qiladi. Raqib kuchi klubiga qarab o\'zgaradi.', 'xira'),
      O.ovoz && tanlov('ovozS', 'Ovoz', OVOZ, O.ovoz.daraja, (v) => { O.ovoz.daraja = +v; chal('zarba', 0.8); }),
      tanlov('ekranS', 'Match ekrani', [['1', "To'liq ekran"], ['0', 'Oynada']], soz.ekran, (v) => { soz.ekran = v; try { localStorage.setItem(SOZ, JSON.stringify(soz)); } catch (e) { saqlandi = false; } })),
    pan('', h('h2', null, 'Karyera va mashq'), h('div', { class: 'ustun boshqaT' }, [['Boshqaruv tugmalari', () => ot('men', 'boshqaruv')], ['30 soniyalik mashq', mashq], ['Faylga saqlash', faylga], ['Fayldan ochish', () => $('faylTanla').click()], ['Yangi karyera', () => ot('men', 'yangi')]].map(([t, f]) => h('button', { class: 'oddiy', type: 'button', onclick: f }, t))))], undefined, undefined, false, 'ikkilik', true];
  }
  function boshqaruvE() {
    const Q = [...document.querySelectorAll('#bosh .boshqaruv tr')].slice(1).map((r) => [...r.cells]);
    return [[pan('', h('h1', null, 'Boshqaruv'), h('ul', { class: 'tugmaR' }, Q.map((c) => h('li', null, h('div', { style: 'margin-bottom:3px' }, [...c[0].childNodes].map((n) => n.cloneNode(true))), c.length > 2 ? [h('div', null, "To'p sizda: " + c[1].textContent), h('div', { class: 'xira' }, "To'psiz: " + c[2].textContent)] : c[1].textContent))))], 'Orqaga', () => { ichki = K ? 'sozlama' : ''; chiz(true); }, true, 'toliq'];
  }
  const OVOZ = [[0, "O'chiq"], [1, 'Past'], [2, "O'rtacha"], [3, 'Baland']];
  // Yangi karyera birinchi mashg'ulotdan boshlanadi: o'qishdan oldin to'pga tegasiz. Boshqaruvni biladigan odam o'tkazib yuboradi
  const mashqKorilgan = () => { try { return !!localStorage.getItem('owf5x5k'); } catch (e) { return false; } };
  function tanishuvE() {
    const tugat = (m) => { K.bilim.mashq = 1; try { localStorage.setItem('owf5x5k', '1'); } catch (e) { /* xotira yo'q */ } saqla(); ogoh = m; chiz(true); };
    return [[pan('', kimK(V.KIM.murabbiy), h('h1', null, "Avval to'p bilan"), p(`«${K.siz.ism === 'Futbolchi' ? 'Xush' : K.siz.ism + ', xush'} kelibsan. Gapni keyin gaplashamiz, avval maydonga chiq: yugurish, pas, zarba va bitta aldash. Bir daqiqada tugaydi».`, 'hikoya'),
      h('button', { class: 'oddiy', type: 'button', onclick: () => tugat('') }, "Boshqaruvni bilaman, o'tkazib yuborish"))], 'Maydonga chiqish', () => O.karyera.mashq({ role: K.siz.poz, diff: K.yordam }, soz.ekran, () => tugat("Karim aka: «Yaramaydi demayman. Endi haftangni rejalaymiz, birinchi match kelasi yakshanba kuni».")), false, 'bir'];
  }
  const SENSOR = !!window.matchMedia && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches; // telefon yoki planshet: sichqoncha ulanmagan
  let ismT = 0;
  function yangiE(almash) { // yozayotgan ismingiz orqadagi futbolchining kiyimida ham chiqadi
    const q = { ism: '', poz: 'qanot', yordam: 1 }, inp = h('input', { class: 'maydoncha', id: 'ismI', maxlength: 14, autocomplete: 'off', placeholder: 'Masalan, Sanjar', oninput: (e) => { q.ism = e.target.value; if (almash) return; clearTimeout(ismT); ismT = setTimeout(() => { if (!K) O.karyera.korinish(0, BIZ, q.ism.trim()); }, 180); } });
    const bosh = () => { clearTimeout(ismT); K = C.yangi(q); K.rejam = { 2: 'mashq', 4: 'mashq', 5: 'dam' }; if (mashqKorilgan()) K.bilim.mashq = 1; C.davom(K); saqla(); bolim = 'hafta'; ichki = ''; chiz(true); };
    return [[pan('', h('h1', null, almash ? 'Yangi karyera' : 'Karyerani boshlang'), SENSOR && h('div', { class: 'ogoh' }, p("Telefonda hozircha faqat ko'rish mumkin. Match klaviatura va sichqoncha bilan o'ynaladi, kompyuterda oching.")), almash ? h('div', { class: 'ogoh' }, p(`Hozirgi karyerangiz (${K.siz.ism}, ${K.mavsum}-mavsum, ${K.hafta}-hafta) o'chadi.`), h('button', { class: 'oddiy', type: 'button', onclick: faylga }, 'Avval faylga saqlash')) : p(`Siz 16 yoshdasiz va ${M.KLUBLAR[0].nom} mahalla jamoasiga endi qo'shildingiz. Birinchi matchda zaxiradasiz. Mahalla maydonini esa buzmoqchi. Ikkalasi ham shu mavsumda hal bo'ladi.`, 'kirishM'),
      h('label', { class: 'yorliq', for: 'ismI' }, 'Kiyimingizdagi ism'), inp, tanlov('poz', "O'rningiz", Object.entries(POZ), q.poz, (v) => { q.poz = v; }), tanlov('yord', 'Matchdagi yordam', YORDAM.map((t, i) => [i, t]), q.yordam, (v) => { q.yordam = +v; }), p('Yordamni keyin ham almashtirsa bo\'ladi.', 'xira'),
      !almash && h('div', { class: 'ustun' }, h('button', { class: 'oddiy', type: 'button', onclick: () => { ichki = 'boshqaruv'; chiz(true); } }, 'Boshqaruv tugmalari'), h('button', { class: 'oddiy', type: 'button', onclick: () => $('faylTanla').click() }, 'Saqlangan faylni ochish')))], almash ? "Eskisini o'chirib, yangisini boshlash" : 'Karyerani boshlash', bosh, false, 'bir'];
  }
  const EKRAN = { hafta: () => (tanish() ? tanishuvE() : K.hol === 'kun' && K.navbat.length ? voqeaE() : ({ kun: haftaE, match: matchE, natija: natijaE, yakun: yakunE })[K.hol]()), dokon: dokonE, jamoa: jamoaE, jadval: jadvalE, xabar: xabarE, men: menE };

  const tanish = () => !K.bilim.hammasi && !K.bilim.mashq && K.mavsum === 1 && K.hafta === 1;

  /* ---------- Chizish ---------- */
  // Muhim o'zgarishda ovoz: yangi voqea, match natijasi, mavsum yakuni
  let ovozKalit = null;
  function ovozBer() {
    const v = K && K.hol === 'kun' && K.navbat[0], k = !K ? '' : [K.mavsum, K.hafta, K.hol, v ? v.id + (v.n === undefined) : ''].join(), eski = ovozKalit; ovozKalit = k; if (eski === null || eski === k || !K || bolim !== 'hafta') return;
    if (K.hol === 'natija') { const N = K.natija, f = N.hisob[0] - N.hisob[1]; chal(f > 0 || (!f && N.rey >= 7.5) ? 'yaxshi' : f < 0 ? 'yomon' : 'xabar'); }
    else if (K.hol === 'yakun') { const Y = K.yakun; chal(Y.orin === 1 || Y.chiqish === 'yuqori' || Y.kubok === "g'olib" ? 'katta' : Y.chiqish === 'quyi' ? 'yomon' : 'yaxshi'); } else if (v) chal('xabar');
  }
  $('karyera').addEventListener('click', (e) => { const b = e.target.closest('button, label'); if (b) chal(b.closest('#bolim') ? 'varaq' : 'bos'); }, true);
  // Orqadagi maydon, formangiz va kiyimingizdagi ism: qaysi liga va klubda ekaningizga mos turadi
  let korKalit = '';
  function korinish() { const f = K ? rang(kid(K.men)) : BIZ, i = K ? K.siz.ism : '', k = [K ? K.liga : 0, f.shirt, i].join(); if (k === korKalit) return; korKalit = k; O.karyera.korinish(K ? K.liga : 0, f, i); }
  function tepa() {
    if (!K) { $('klubQ').replaceChildren(vimpel(0, true), h('div', null, h('b', null, 'OWFootball'), h('small', null, "Ko'cha futboli karyerasi"))); $('holatQ').replaceChildren(); return; }
    const E = Math.round(K.siz.E), kun = K.hol === 'natija' ? 'Yakshanba' : K.hol === 'yakun' ? 'Mavsum yakuni' : M.KUN[K.kun], hf = K.hol === 'natija' ? K.natija.h : K.hafta, or = orni(K.men);
    $('klubQ').replaceChildren(vimpel(kid(K.men), true), h('div', null, h('b', null, klub(K.men)), h('small', null, C.liga(K).nom + (or ? ', ' + or : ''))));
    $('holatQ').replaceChildren(h('div', null, h('b', null, kun), h('small', null, `${K.mavsum}-mavsum, ${hf}-hafta`)), h('div', { class: 'kuchi' + (E < 40 ? ' kam' : '') }, h('small', null, 'Energiya'), h('i', null, h('s', { style: `width:${E}%` })), h('b', null, String(E))), h('div', { class: 'hamyon' }, h('small', null, 'Pul'), h('b', null, pulS(K.siz.pul, true))));
  }
  function chiz(boshidan) {
    korinish(); ovozBer();
    const e = $('ekran'), joy = [...e.children].map((x) => x.scrollTop), [ich, tugma, ish, oddiy, tur, old] = K ? EKRAN[bolim]() : ichki === 'boshqaruv' ? boshqaruvE() : yangiE(false);
    e.className = tur; e.replaceChildren(...ich); if (!boshidan) joy.forEach((y, i) => { if (y && e.children[i]) e.children[i].scrollTop = y; }); else e.scrollTop = 0;
    $('xabarnoma').replaceChildren(...(ogoh ? [h('div', { class: 'ogoh', role: 'status' }, ogoh)] : [])); O.karyera.qahramon({ ...QAH[tur], old: !!old }); tepa(); $('bolim').hidden = !K;
    if (K) {
      const yangi = K.xabar.filter((x) => x.yangi).length;
      $('bolim').replaceChildren(...BOLIM.map(([b, n]) => h('button', { type: 'button', 'aria-current': b === bolim ? 'page' : null, onclick: () => ot(b) }, n, b === 'xabar' && yangi && bolim !== 'xabar' ? h('span', { class: 'soni', 'aria-label': `${yangi} ta yangi` }, String(yangi)) : null)));
    }
    const KEYIN = { kun: K && K.navbat.length ? 'Voqeaga qaytish' : 'Hafta rejasiga', match: 'Match kuniga', natija: 'Match natijasiga', yakun: 'Mavsum yakuniga' }; // boshqa bo'limlarda tugma navbatdagi ishga qaytaradi
    $('asos').replaceChildren(tugma === null ? h('p', null, ish) : tugma ? h('button', { class: oddiy ? 'oddiy' : 'asosiy', type: 'button', id: 'keyingiT', onclick: ish }, tugma) : h('button', { class: 'oddiy', type: 'button', id: 'keyingiT', onclick: () => ot('hafta') }, KEYIN[K.hol]));
    if (boshidan) { const k = $('karyera'); k.classList.add('kirish'); void k.offsetWidth; k.classList.remove('kirish'); const t = $('keyingiT'); if (t && bolim === 'hafta' && K) t.focus({ preventScroll: true }); }
  }
  yukla(); O.karyera.menyu(); chiz(true);
  let kadr = 0; requestAnimationFrame(function och() { if (++kadr < 3) requestAnimationFrame(och); else $('karyera').classList.remove('yukl'); }); // 3D birinchi marta chizilgach orqadagi maydon ochiladi
  window.OWFK = { get K() { return K; }, chiz, ot, saqla };
})();
