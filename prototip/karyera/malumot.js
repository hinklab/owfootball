/* Karyera ma'lumotlari: klublar, ismlar, matnlar. Raqamlar va hisob core.js da. Hamma nom o'ylab topilgan */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Malumot = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // kuch: jamoaning umumiy darajasi. uslub: qaysi ko'nikmasi kuchli va zaif. forma: maydondagi ranglari (belgi: yozuvlar yonidagi chiziq). Birinchisi siz boshlaydigan klub.
  // taktika: raqib bo'lganda maydonda o'zini qanday tutadi (sim.js, TAKTIKA). Tartib raqami saqlashda ishlatiladi: 0-7 Mahalla, 8-15 Shahar, 16-23 Respublika ligasidan boshlaydi
  const KLUBLAR = [
    { nom: 'Anorzor', qisqa: 'ANR', kuch: 46, taktika: 'bosim' },
    { nom: 'Bozorboshi', qisqa: 'BZR', kuch: 52, uslub: { zarba: 4, chidam: -4 }, taktika: 'kocha',
      forma: { shirt: '#e6e9ef', naqsh: '#c3cad8', zar: '#b81d35', shorts: '#b81d35', yol: '#eef0f4', sock: '#e6e9ef', ink: '#a81a30', koyu: '#f4f6fa', inkS: '#f4f6fa', koyuS: '#a81a30', belgi: '#d3283f' } },
    { nom: "Temiryo'l", qisqa: 'TMR', kuch: 50, uslub: { chidam: 5, pas: -5 }, taktika: 'bosim',
      forma: { shirt: '#d9661c', naqsh: '#b84f10', zar: '#1d1f26', shorts: '#1d1f26', yol: '#e8772b', sock: '#1d1f26', ink: '#16181e', koyu: '#f3e9dc', inkS: '#f08a3c', koyuS: '#16181e', belgi: '#e8772b' } },
    { nom: 'Tegirmon', qisqa: 'TGR', kuch: 48, uslub: { pas: 5, tezlik: -5 }, taktika: 'chuqur',
      forma: { shirt: '#e9ece4', naqsh: '#c2d3bf', zar: '#1f7a45', shorts: '#1f7a45', yol: '#e9ece4', sock: '#1f7a45', ink: '#1a6a3b', koyu: '#f4f6ee', inkS: '#f4f6ee', koyuS: '#1a6a3b', belgi: '#3fa869' } },
    { nom: "Ko'prikboshi", qisqa: 'KPR', kuch: 47, uslub: { himoya: 5, zarba: -5 }, taktika: 'chuqur',
      forma: { shirt: '#84bfe2', naqsh: '#a9d5ee', zar: '#f3f6f8', shorts: '#f3f6f8', yol: '#4f94bd', sock: '#84bfe2', ink: '#17324a', koyu: '#f3f6f8', inkS: '#17324a', koyuS: '#f3f6f8', belgi: '#84bfe2' } },
    { nom: "G'ishtzavod", qisqa: 'GSH', kuch: 45, uslub: { himoya: 4, dribling: -4 }, taktika: 'qarshi',
      forma: { shirt: '#a8301d', naqsh: '#8c2415', zar: '#eadfcb', shorts: '#eadfcb', yol: '#a8301d', sock: '#a8301d', ink: '#f4eada', koyu: '#7c1d10', inkS: '#8c2415', koyuS: '#f4eada', belgi: '#c5442e' } },
    { nom: 'Choyxona', qisqa: 'CHX', kuch: 44, uslub: { pas: 4, chidam: -4 }, taktika: 'qarshi',
      forma: { shirt: '#efc21f', naqsh: '#d9a90f', zar: '#1c5a3a', shorts: '#1c5a3a', yol: '#efc21f', sock: '#efc21f', ink: '#174b30', koyu: '#fbe58a', inkS: '#f2cf4a', koyuS: '#174b30', belgi: '#efc21f' } },
    { nom: "Yangi ko'cha", qisqa: 'YNG', kuch: 42, uslub: { dribling: 5, himoya: -5 }, taktika: 'kocha',
      forma: { shirt: '#e48aae', naqsh: '#d06e97', zar: '#23232b', shorts: '#23232b', yol: '#f3c3d6', sock: '#e48aae', ink: '#1d1d24', koyu: '#fbe6ee', inkS: '#f3c3d6', koyuS: '#1d1d24', belgi: '#e48aae' } },
    /* Shahar ligasi */
    { nom: 'Tramvay', qisqa: 'TRM', kuch: 65, uslub: { tezlik: 5, dribling: -5 }, taktika: 'bosim',
      forma: { shirt: '#b3202c', naqsh: '#8d1520', zar: '#f2c230', shorts: '#1c1d24', yol: '#b3202c', sock: '#b3202c', ink: '#fbe9b0', koyu: '#7c1019', inkS: '#f2c230', koyuS: '#1c1d24', belgi: '#d63a45' } },
    { nom: 'Chinor', qisqa: 'CHN', kuch: 63, uslub: { himoya: 5, tezlik: -5 }, taktika: 'chuqur',
      forma: { shirt: '#1f6b46', naqsh: '#17563a', zar: '#e8dfc4', shorts: '#e8dfc4', yol: '#1f6b46', sock: '#1f6b46', ink: '#f3ecd6', koyu: '#124430', inkS: '#17563a', koyuS: '#f3ecd6', belgi: '#3f9a6c' } },
    { nom: 'Ipakchi', qisqa: 'IPK', kuch: 62, uslub: { pas: 5, himoya: -5 }, taktika: 'qarshi',
      forma: { shirt: '#6d3fa0', naqsh: '#8658bb', zar: '#f0d9ff', shorts: '#f0e9f7', yol: '#6d3fa0', sock: '#6d3fa0', ink: '#f7ecff', koyu: '#4a2673', inkS: '#5a3189', koyuS: '#f7ecff', belgi: '#9a6bd0' } },
    { nom: 'Universitet', qisqa: 'UNV', kuch: 61, uslub: { pas: 4, chidam: -4 }, taktika: 'bosim',
      forma: { shirt: '#f1f2f5', naqsh: '#d3dae6', zar: '#2a4f9c', shorts: '#2a4f9c', yol: '#f1f2f5', sock: '#f1f2f5', ink: '#24468c', koyu: '#ffffff', inkS: '#f1f2f5', koyuS: '#2a4f9c', belgi: '#5b82cf' } },
    { nom: 'Eski shahar', qisqa: 'ESK', kuch: 59, uslub: { dribling: 5, chidam: -5 }, taktika: 'kocha',
      forma: { shirt: '#17908c', naqsh: '#0f7571', zar: '#f4e3b8', shorts: '#123f45', yol: '#17908c', sock: '#17908c', ink: '#fbf1d6', koyu: '#0b5552', inkS: '#f4e3b8', koyuS: '#123f45', belgi: '#35b5b0' } },
    { nom: "Soybo'yi", qisqa: 'SOY', kuch: 58, uslub: { zarba: 5, pas: -5 }, taktika: 'qarshi',
      forma: { shirt: '#4a8fd0', naqsh: '#377ab8', zar: '#ffffff', shorts: '#ffffff', yol: '#4a8fd0', sock: '#4a8fd0', ink: '#ffffff', koyu: '#255a8e', inkS: '#2f6ba6', koyuS: '#ffffff', belgi: '#6aa9e4' } },
    { nom: 'Shamol', qisqa: 'SHM', kuch: 57, uslub: { dribling: 4, zarba: -4 }, taktika: 'kocha',
      forma: { shirt: '#f0f1ee', naqsh: '#d5d8d2', zar: '#e0762a', shorts: '#22252c', yol: '#f0f1ee', sock: '#e0762a', ink: '#c95f16', koyu: '#ffffff', inkS: '#f0a366', koyuS: '#22252c', belgi: '#e98a45' } },
    { nom: 'Yulduztepa', qisqa: 'YLD', kuch: 55, uslub: { chidam: 5, dribling: -5 }, taktika: 'chuqur',
      forma: { shirt: '#2b2d36', naqsh: '#3b3e4a', zar: '#f0b429', shorts: '#2b2d36', yol: '#2b2d36', sock: '#2b2d36', ink: '#f6c653', koyu: '#17181e', inkS: '#f0b429', koyuS: '#2b2d36', belgi: '#f0b429' } },
    /* Respublika ligasi */
    { nom: 'Sherdil', qisqa: 'SHD', kuch: 81, uslub: { zarba: 5, himoya: -5 }, taktika: 'bosim',
      forma: { shirt: '#d99a1c', naqsh: '#bf8210', zar: '#1b1a20', shorts: '#1b1a20', yol: '#d99a1c', sock: '#d99a1c', ink: '#17161b', koyu: '#f3cf7c', inkS: '#1b1a20', koyuS: '#1b1a20', belgi: '#e9b44a' } },
    { nom: 'Qalqon', qisqa: 'QLQ', kuch: 79, uslub: { himoya: 5, dribling: -5 }, taktika: 'chuqur',
      forma: { shirt: '#8f1d2c', naqsh: '#721421', zar: '#dfe3ea', shorts: '#dfe3ea', yol: '#8f1d2c', sock: '#8f1d2c', ink: '#f1f3f7', koyu: '#5c0d18', inkS: '#7c1724', koyuS: '#f1f3f7', belgi: '#b93a4b' } },
    { nom: 'Oltin vodiy', qisqa: 'OLV', kuch: 77, uslub: { pas: 5, chidam: -5 }, taktika: 'qarshi',
      forma: { shirt: '#f3f0e4', naqsh: '#e2dabd', zar: '#b98a1d', shorts: '#f3f0e4', yol: '#f3f0e4', sock: '#b98a1d', ink: '#8f6810', koyu: '#ffffff', inkS: '#8f6810', koyuS: '#ffffff', belgi: '#d6a93f' } },
    { nom: 'Chaqmoq', qisqa: 'CHQ', kuch: 76, uslub: { tezlik: 5, pas: -5 }, taktika: 'qarshi',
      forma: { shirt: '#1a1c23', naqsh: '#2a2d38', zar: '#35c4e8', shorts: '#1a1c23', yol: '#1a1c23', sock: '#35c4e8', ink: '#5ad4f2', koyu: '#0e0f14', inkS: '#35c4e8', koyuS: '#1a1c23', belgi: '#35c4e8' } },
    { nom: 'Sarbon', qisqa: 'SRB', kuch: 74, uslub: { chidam: 5, tezlik: -5 }, taktika: 'bosim',
      forma: { shirt: '#b5673a', naqsh: '#99522a', zar: '#f5e8d2', shorts: '#4a2a1b', yol: '#b5673a', sock: '#b5673a', ink: '#fff3dd', koyu: '#7a3d1c', inkS: '#f5e8d2', koyuS: '#4a2a1b', belgi: '#cf8456' } },
    { nom: "Dasht yo'li", qisqa: 'DSH', kuch: 73, uslub: { dribling: 5, himoya: -5 }, taktika: 'kocha',
      forma: { shirt: '#cdb98e', naqsh: '#b8a274', zar: '#3c4a2b', shorts: '#3c4a2b', yol: '#cdb98e', sock: '#cdb98e', ink: '#333f24', koyu: '#efe3c4', inkS: '#3c4a2b', koyuS: '#3c4a2b', belgi: '#d9c79d' } },
    { nom: 'Kumushkent', qisqa: 'KMS', kuch: 71, uslub: { pas: 4, zarba: -4 }, taktika: 'chuqur',
      forma: { shirt: '#aeb7c4', naqsh: '#98a2b1', zar: '#1d3a5f', shorts: '#1d3a5f', yol: '#aeb7c4', sock: '#aeb7c4', ink: '#17304f', koyu: '#dfe5ec', inkS: '#1d3a5f', koyuS: '#1d3a5f', belgi: '#b9c3d1' } },
    { nom: 'Anhor', qisqa: 'ANH', kuch: 69, uslub: { dribling: 4, chidam: -4 }, taktika: 'kocha',
      forma: { shirt: '#1c5fb0', naqsh: '#164d92', zar: '#f3f5f8', shorts: '#f3f5f8', yol: '#1c5fb0', sock: '#1c5fb0', ink: '#ffffff', koyu: '#0f3a70', inkS: '#17508f', koyuS: '#ffffff', belgi: '#4a86d0' } },
  ];
  // orta: ligadagi o'rtacha kuch, pul: maosh va mukofotlar necha barobar, narx: do'kon necha barobar qimmat, yuq: skautni tinglaydigan klublar, ish: qo'shimcha ish va haqi
  const LIGA = [
    { nom: 'Mahalla ligasi', qisqa: 'Mahalla', kubok: 'Mahalla kubogi', orta: 47, pul: 1, narx: 1, yuq: 'shahar klublari', ish: ['Novvoyxonada ish', 'Ish: novvoyxona', 120] },
    { nom: 'Shahar ligasi', qisqa: 'Shahar', kubok: 'Shahar kubogi', orta: 60, pul: 2.5, narx: 2.4, yuq: 'respublika klublari', ish: ["Bolalarga mashq o'tish", "Ish: bolalar to'garagi", 260] },
    { nom: 'Respublika ligasi', talab: 60, qisqa: 'Respublika', kubok: 'Respublika kubogi', orta: 75, pul: 7, narx: 6.5, yuq: 'eng kuchli klublar', ish: ['Reklama suratga olish', 'Ish: reklama', 700] },
  ];
  // raqib uslubi: nomi va unga qarshi nima qilish kerakligi
  const TAKTIKA = {
    bosim: ['Bosim', "Ikki kishi bo'lib siqadi. To'pni ushlab turmang: tez pas bering, orqasi ochiq qoladi."],
    chuqur: ['Chuqur himoya', "Darvozasi oldida to'planadi. Uzoqdan uring yoki fint bilan bittasini chiqarib yuboring."],
    qarshi: ['Qarshi hujum', "To'pni olgach darrov oldinga ketadi. Yo'qotsangiz, tez orqaga qayting."],
    kocha: ["Ko'cha uslubi", "Fint qiladi va tez-tez tashlanadi. Shoshmay kuting, tashlanganida o'tib keting."],
  };
  // jamoadoshlar: rol va ism. Raqobatchi sizning o'rningizda o'ynaydi
  const JAMOA = [{ rol: 'dv', ism: 'Rustam' }, { rol: 'orqa', ism: 'Bekzod' }, { rol: 'chap', ism: 'Doniyor' }, { rol: 'ong', ism: 'Sardor' }, { rol: 'old', ism: 'Jahongir' }, { rol: 'dv', ism: 'Aziz' }, { rol: 'orqa', ism: 'Husan' }, { rol: 'chap', ism: 'Elyor' }, { rol: 'ong', ism: 'Umid' }, { rol: 'old', ism: 'Jamol' }]; // birinchi beshtasi asosiy, qolgani zaxira
  // Boshqa klublardagi odamlar: ism klub raqamidan kelib chiqadi, har safar bir xil. Qo'shimchalar to'g'ri tushishi uchun k, q, g bilan tugaydigan ism yo'q
  const ISM = ['Akmal', 'Alisher', 'Anvar', 'Asror', 'Azamat', 'Behruz', 'Davron', 'Dilshod', 'Diyor', 'Eldor', 'Farhod', 'Feruz', 'Ilhom', 'Islom', 'Jamshid', 'Jasur', 'Javohir', 'Kamron', 'Komil', 'Laziz', 'Mansur', 'Murod', 'Nodir', 'Odil', 'Ravshan', 'Sanjar', 'Sarvar', 'Sherzod', 'Shohruh', 'Sunnat', 'Temur', 'Xurshid', 'Zafar', 'Ziyod'];
  const MURABBIYLAR = ['Karim', 'Sobir', 'Nurmat', 'Hakim', 'Rahim', 'Vali', 'Tohir', 'Qodir', 'Yusuf', 'Bahodir', 'Shuhrat', 'Ilyos', 'Mahmud', 'Olim', 'Parviz', 'Sattor', 'Botir', 'Hamid', 'Ismoil', 'Latif', 'Nosir', 'Rasul', 'Sharif', 'Tolib'];
  function odamlar(id) {
    if (!id) return { mur: 'Karim aka', ...Object.fromEntries(JAMOA.slice(0, 5).map((q) => [q.rol, q.ism])), z: Object.fromEntries(JAMOA.slice(5).map((q) => [q.rol, q.ism])) };
    const a = ISM.slice(); let r = id * 7919 + 17; const o = { mur: MURABBIYLAR[id] + ' aka' }; for (const q of [o, (o.z = {})]) for (const rol of ['dv', 'orqa', 'chap', 'ong', 'old']) { r = (r * 16807) % 2147483647; q[rol] = a.splice(r % a.length, 1)[0]; } return o; // z: zaxiradagi beshtasi
  }
  // Siz o'ynay oladigan o'rinlar: rol (tarkibdagi joyi), slot (maydondagi tartib raqami), k (murabbiy shu o'rin uchun qaraydigan ko'nikmalar)
  const POZ = {
    qanot: { nom: "O'ng qanot", rol: 'ong', slot: 3, k: ['dribling', 'tezlik', 'pas'] }, chap: { nom: 'Chap qanot', rol: 'chap', slot: 2, k: ['dribling', 'tezlik', 'pas'] }, hujumchi: { nom: 'Markaz hujumchi', rol: 'old', slot: 4, k: ['zarba', 'dribling', 'chidam'] },
  };
  const ROL = { dv: 'Darvozabon', orqa: 'Himoyachi', chap: 'Chap qanot', ong: "O'ng qanot", old: 'Markaz hujumchi' };
  const KUN = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
  const KUBOK = ['Chorak final', 'Yarim final', 'Final'];
  const VAZIFA = {
    qaytar: "To'pni 3 marta qaytarib olish",
    yarat: '2 marta zarbaga olib keladigan pas berish',
    zona: "To'psiz vaqtning yarmini kerakli joyda o'tkazish",
  };
  const ISH = {
    mashq: { nom: "Shaxsiy mashg'ulot", E: -14, izoh: "Tanlagan ko'nikmangiz oshadi" },
    jamoa: { nom: 'Jamoadoshlar bilan vaqt', E: -6, izoh: "Sheriklar sizga ko'proq pas beradi" },
    organ: { nom: "Raqibni o'rganish", E: -6, izoh: "Raqib darajasini bilasiz, topshiriqni o'zingiz tanlaysiz" },
    kocha: { nom: "Ko'cha o'yini", E: -18, izoh: "Usul ochkosi, ozroq dribling, maydon tarafdorlari" },
    ish: { nom: 'Ish', E: -10, izoh: '' }, // nomi va haqi ligaga bog'liq: LIGA.ish
    dam: { nom: 'Dam olish', E: 0, izoh: "Kuch tezroq tiklanadi" },
  };
  const KONIK = { zarba: 'Zarba', pas: 'Pas', dribling: 'Dribling', tezlik: 'Tezlik', chidam: 'Chidamlilik', himoya: 'Himoya' };
  // shaxsiy mashg'ulot turlari: qaysi sinov qaysi ko'nikmani oshiradi (sinovlarning o'zi sinovlar.js da)
  const MASHQ = {
    zarba: { nom: 'Nishonga zarba', qisqa: 'Zarba', k: ['zarba'] }, pas: { nom: 'Pas darvozachalari', qisqa: 'Pas', k: ['pas'] }, dribling: { nom: 'Konuslar orasidan dribling', qisqa: 'Dribling', k: ['dribling'] },
    himoya: { nom: '1×1 himoya', qisqa: 'Himoya', k: ['himoya'] }, sprint: { nom: 'Sprint va burilish', qisqa: 'Sprint', k: ['tezlik', 'chidam'] },
  };
  // usullar: matchda har muvaffaqiyatli bajarilgani shuncha ochko beradi. 1-darajadan boshlanadi, DARAJA_OCHKO ga yetganda ko'tariladi
  const USUL = { fint: { nom: 'Fint', ochko: 10 }, aldash: { nom: 'Taglik bilan aldash', ochko: 15 }, vaqt: { nom: 'Hamladan qochish', ochko: 15 }, panna: { nom: 'Oyoq orasidan', ochko: 30 }, osh: { nom: 'Ustidan oshirish', ochko: 25 } }, DARAJA_OCHKO = [0, 150, 450];
  // Pul: ming so'm, Mahalla ligasida. Yuqori ligada LIGA.pul va LIGA.narx ga ko'paytiriladi. chiqish: yuqori ligaga chiqish yoki chempionlik mukofoti, maqsad: har bir bajarilgan mavsum maqsadi
  const PUL = { haq: 150, galaba: 200, gol: 50, kubok: 1500, final: 500, chiqish: 1000, maqsad: 300 };
  const DOKON = {
    zarba: { nom: 'Zarba butsisi', narx: 900, izoh: 'Matchda zarba +4. Mavsum oxirigacha yetadi' },
    tezlik: { nom: 'Yengil butsi', narx: 900, izoh: 'Matchda tezlik +4. Mavsum oxirigacha yetadi' },
    massaj: { nom: 'Massaj', narx: 200, izoh: 'Shu hafta energiya tezroq tiklanadi' },
    murab: { nom: 'Shaxsiy murabbiy, 4 hafta', narx: 1200, izoh: "O'zingiz o'ynamagan mashg'ulot 80% emas, 95% foyda beradi" },
    maydon: { nom: 'Maydon himoyasiga yordam', narx: 500, izoh: "Varaqa va e'lonlar" },
  };
  return { PUL, DOKON, KONIK, MASHQ, USUL, DARAJA_OCHKO, KLUBLAR, LIGA, TAKTIKA, POZ, ROL, odamlar, KUN, KUBOK, VAZIFA, ISH };
});
