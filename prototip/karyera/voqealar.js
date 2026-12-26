/* Karyera voqealari. Matn va oqibatlar shu yerda, qachon chiqishini core.js hal qiladi. Hamma odam o'ylab topilgan.
   h: [birinchi, oxirgi hafta]; zanjir: maydon hikoyasi, tartib bilan va albatta chiqadi; w: tanlanish og'irligi; shart(K): qo'shimcha shart
   j: javoblar. t: tugma yozuvi, n: nima bo'ldi, f: oqibat, tas: tasodifiy oqibatlardan biri (p ehtimol), keyin: necha haftadan keyin nima bo'ladi (sina(K, v): 0 yoki 1, var: ikki xil oqibat)
   f kalitlari: pul (ming so'm), E, ishonch, jamoa, ota, raqib, skaut, maydon, k: { ko'nikma }, usul: { ochko }, zaxira (shu hafta zaxirada), asos (shu hafta asosiy tarkibda), bayroq
   pul Mahalla ligasi narxida yoziladi: yuqori ligada oqibat ham, matndagi «200 ming» ham o'zi ko'payadi. n2: maydon taqdiri hal bo'lgandan keyingi matn. Ismlar va {klub}, {yuq}, {eski} core.js dagi yoz2 da almashadi */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Voqealar = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const KIM = { ota: 'Otangiz', ona: 'Onangiz', murabbiy: 'Karim aka, murabbiy', raqib: '{raq}, raqobatchingiz', skaut: 'Olimov, skaut', bekzod: 'Bekzod, jamoadosh', doniyor: 'Doniyor, jamoadosh', rustam: 'Rustam, darvozabon', novvoy: 'Salim aka, novvoy', quruvchi: 'Quruvchilar vakili', muxbir: 'Mahalliy muxbir', mahalla: 'Mahalla bolalari', begona: 'Notanish odam', eski: '{eskiraq}, {eski} futbolchisi', vakil: 'Alimov, futbol vakili', homiy: "Kiyim do'koni vakili", terma: 'Yoshlar terma jamoasi' };
  const S = (K) => K.siz.mavsum, oxir = (K, n) => K.natijalar.slice(-n), ulush = (K) => (S(K).o ? S(K).asosiy / S(K).o : 0), bor = (K, b) => !!K.bayroq[b], yangi = (K) => K.mavsum > 1 && K.klubdan === K.mavsum;
  const V = [
    /* ---------- Maydon hikoyasi ---------- */
    { id: 'maydon1', zanjir: 1, kim: 'ota', sar: 'Maydonga xat keldi', matn: "Tumandan xat keldi: maydonimiz o'rniga ko'p qavatli uy qurmoqchi. Mavsum oxirida mahalla ovoz beradi. Yarmidan ko'pi qarshi chiqsa, maydon qoladi. Hozir odamlarning ko'pi «baribir buzishadi» deb o'tiribdi.", j: [
      { t: "Imzo yig'ishga yordam beraman", n: "Kechqurun uch ko'chani aylanib chiqdingiz. Yetti kishi darrov imzo chekdi.", f: { E: -8, maydon: 5, ota: 6 } },
      { t: "Men o'yinim bilan yordam beraman", n: "Otangiz bosh irg'adi: «Unda kubokda uzoqroq boringlar. Odamlar g'olib jamoaning maydonini buzdirmaydi».", f: { ishonch: 3, ota: 1, bayroq: 'oyin' } }] },
    { id: 'maydon2', zanjir: 4, kim: 'ota', sar: "Mahalla yig'ini", matn: "Bugun kechqurun mahalla yig'ini. Yoshlardan ham kimdir gapirsa, kattalar boshqacha qaraydi. Kelasanmi?", j: [
      { t: "So'zga chiqaman", n: "Ovozingiz qaltiradi, lekin hamma eshitdi. Ikki oqsoqol sizni qo'llab-quvvatladi.", f: { E: -6, maydon: 5, ota: 5 } },
      { t: "Butun jamoani olib boraman", n: "Yettovingiz formada kirib kelganingizda xona jim bo'ldi. Bu gapdan kuchliroq chiqdi.", f: { E: -8, maydon: 7, jamoa: -3, ota: 4 } },
      { t: 'Match yaqin, dam olaman', n: "Otangiz indamadi. Yig'inga o'n ikki kishi kelibdi.", f: { E: 6, ota: -6 } }] },
    { id: 'maydon3', zanjir: 7, kim: 'quruvchi', sar: 'Kutilmagan taklif', matn: "Sizni ko'chada to'xtatishdi: «Yaxshi o'ynaysiz. Maydon haqida gapirmay qo'ysangiz, 800 ming so'm beramiz. Hech kim bilmaydi».", j: [
      { t: 'Rad etaman', n: "«O'ylab ko'ring», dedi u va tashrif qog'ozini qoldirdi. Siz uni yirtib tashladingiz.", f: { maydon: 2, ota: 4 } },
      { t: 'Pulni olaman', n: "Konvert cho'ntakda. Ertasi kuni imzo yig'ayotganlar oldidan tez o'tib ketdingiz.", f: { pul: 800, maydon: -9, bayroq: 'oldi' } },
      { t: "Hammaga aytib beraman", n: "Kechgacha butun mahalla bildi. Odamlar jahl bilan imzo cheka boshladi.", f: { maydon: 7, ota: 3 }, keyin: { n: 2, n0: "Quruvchilar maydon yo'lagini uch kunga yopib qo'yishdi. Jamoa mashg'ulotga aylanma yo'ldan qatnadi.", f: { E: -10, jamoa: -3 } } }] },
    { id: 'maydon4', zanjir: 9, shart: (K) => bor(K, 'oldi'), kim: 'ota', sar: 'Konvert', matn: "Otangiz stol ustiga bo'sh konvertni qo'ydi: «Buni kiyimingdan topdim. O'zing aytasanmi yoki men so'raymi?»", j: [
      { t: 'Pulni maydonga beraman', n: "Pulni imzo yig'ayotganlarga topshirdingiz. Unga e'lon taxtasi va bosma varaqalar olindi.", f: { pul: -800, maydon: 9, ota: 14 } },
      { t: "Tan olaman, pul uyga ketdi", n: "«Uyga pul kerak edi», dedingiz. Otangiz uzoq jim qoldi: «Kerak bo'lsa, menga aytarding».", f: { ota: -4 } },
      { t: "Bu mening ishim, deyman", n: "Eshik qattiq yopildi. Bir hafta gaplashmadingiz.", f: { ota: -16 } }] },
    { id: 'maydon5', zanjir: 12, kim: 'muxbir', sar: 'Besh daqiqalik suhbat', matn: "Mahalliy sahifa siz bilan suhbat yozmoqchi. Vaqt bitta mavzuga yetadi. Nima haqida gapirasiz?", j: [
      { t: 'Maydon haqida', n: "«Men shu yerda birinchi golimni urganman». Shu gap sarlavhaga chiqdi.", f: { maydon: 7, ota: 4 } },
      { t: "O'zim haqimda", n: "Fintlaringiz videosi ham qo'shildi. Uni mahalladan tashqarida ham ko'rishdi.", f: { skaut: 12, jamoa: -3 } }] },
    { id: 'maydon6', zanjir: 15, kim: 'ota', sar: 'Hashar', matn: "Shanba kuni maydonda hashar: devorni oqlaymiz, darvoza to'rini almashtiramiz. Ovoz berishdan oldin odamlar maydonni chiroyli ko'rsin. Lekin ertasiga match bor.", j: [
      { t: 'Hasharda ishlayman', n: "Oqshomga qo'llaringiz ohak bo'ldi, lekin maydon yangidek. Kimdir choy ko'tarib keldi, kimdir qo'shiq boshladi.", f: { E: -16, maydon: 7, jamoa: 3, ota: 4 } },
      { t: "Bo'yoqqa pul beraman", n: "Sizning pulingizga olingan bo'yoq ikki devorga yetdi.", f: { pul: -400, maydon: 6, ota: 2 } },
      { t: 'Matchga tayyorlanaman', n: "Karim aka to'g'ri qilganingizni aytdi. Otangiz esa hasharda sizni ikki marta so'rashganini aytdi.", f: { ishonch: 3, ota: -5 } }] },

    /* ---------- Murabbiy ---------- */
    { id: 'mur1', h: [2, 8], w: 2, shart: (K) => ulush(K) < 0.4 && S(K).o >= 1, kim: 'murabbiy', sar: 'Zaxira haqida ochiq gap', matn: "Mashg'ulotdan keyin Karim aka sizni olib qoldi: «Zaxirada o'tirish yoqmayotganini ko'rib turibman. Gapir».", j: [
      { t: 'Nimam yetishmayapti?', n: "U daftarini ochdi va uchta kamchilikni ko'rsatdi. Achchiq, lekin aniq.", f: { ishonch: 4 } },
      { t: "Uch hafta bering, isbotlayman", n: "«Yaxshi. Uch haftadan keyin shu yerda gaplashamiz», dedi u.", f: { ishonch: 1 }, keyin: { n: 3, sina: (K, v) => (S(K).rey - v.rey) / Math.max(1, S(K).o - v.o) >= 7 ? 1 : 0, var: [{ n: "Karim aka va'dangizni eslatdi: «Uch hafta o'tdi. Men hali kutyapman».", f: { ishonch: -5 } }, { n: "Karim aka va'dangizni eslatdi: «Aytganingni qilding. Buni unutmayman».", f: { ishonch: 10 } }] } }] },
    { id: 'mur2', h: [2, 17], kim: 'murabbiy', sar: 'Kechikdingiz', matn: "Jamoa mashg'ulotiga yigirma daqiqa kechikdingiz. Hamma saf tortib turibdi, Karim aka soatiga qaradi: «Eshitaman».", j: [
      { t: "Uxlab qoldim, deyman", n: "«Hech bo'lmasa rostini aytding». Mashg'ulotdan keyin yana yigirma daqiqa yugurdingiz.", f: { E: -9, ishonch: 3 } },
      { t: 'Avtobusni bahona qilaman', tas: [{ p: 0.5, n: "Karim aka bosh irg'adi va mashqni davom ettirdi. O'tib ketdi.", f: {} }, { p: 0.5, n: "«Qiziq, men ham o'sha avtobusda keldim», dedi Karim aka. Kimdir kulib yubordi.", f: { ishonch: -7 } }] }] },
    { id: 'mur3', h: [3, 16], kim: 'murabbiy', sar: 'Kichik guruh', matn: "«O'n yoshli bolalarga bir soat mashq o'tib bera olasanmi? Ularning murabbiyi kasal. Senga taqlid qilishadi».", j: [
      { t: "Mashq o'tib beraman", n: "Bolalar har bir harakatingizni takrorladi. Ota-onalar devor yonida uzoq qarab turdi.", f: { E: -9, ishonch: 4, maydon: 3 } },
      { t: "Haq to'lansa, roziman", n: "Klub 150 ming so'm to'ladi. Karim aka esa «hisob-kitobni yaxshi bilar ekansan» deb qo'ydi.", f: { E: -9, pul: 150, ishonch: -3 } },
      { t: "O'zimga vaqt kerak", n: "«Tushunarli», dedi u. Mashqni Doniyor o'tib berdi.", f: { ishonch: -1 } }] },
    { id: 'mur4', h: [4, 17], w: 1.5, shart: (K) => K.siz.E < 88, kim: 'murabbiy', sar: "Tizza og'riyapti", matn: "Ertalab tizzangiz og'rib uyg'ondingiz. Qattiq emas, lekin zinadan tushayotganda bilinadi. Match yakshanba kuni.", j: [
      { t: 'Murabbiyga aytaman', n: "«To'g'ri qilding. Bu hafta birinchi bo'limni zaxirada ko'rasan», dedi Karim aka va muz berdi.", f: { E: 14, ishonch: 3, zaxira: true } },
      { t: 'Yashiraman', tas: [{ p: 0.6, n: "Ikki kunda o'tib ketdi. Hech kim sezmadi.", f: {} }, { p: 0.4, n: "Mashg'ulotda og'riq kuchaydi, yarmida to'xtadingiz. Karim akaning jahli chiqqani yuzidan ko'rinib turdi.", f: { E: -22, ishonch: -5 } }] }] },
    { id: 'mur5', h: [3, 17], w: 3, shart: (K, y) => { const q = oxir(K, 1)[0]; return y.match && q && q.rey < 6.2; }, kim: 'murabbiy', sar: 'Yomon match', matn: "Kiyinish xonasi jim. Karim aka sizga qaradi: «Bugun nima bo'ldi?»", j: [
      { t: "Ayb menda", n: "«Buni ayta oladigan odam kam», dedi u. Jamoadoshlar yelkangizga qoqdi.", f: { ishonch: 3, jamoa: 2 } },
      { t: "Menga pas kelmadi", n: "Xonada hech kim indamadi. Sheriklar ko'zini olib qochdi.", f: { jamoa: -9, ishonch: 1 } },
      { t: 'Keyingi matchda javob beraman', n: "«Kutaman», dedi u.", f: {}, keyin: { n: 1, sina: (K) => { const q = oxir(K, 1)[0]; return q && q.rey >= 7.3 ? 1 : 0; }, var: [{ n: "Karim aka: «Javobni hali olmadim».", f: { ishonch: -4 } }, { n: "Karim aka: «Mana bu javob!»", f: { ishonch: 7 } }] } }] },
    { id: 'mur6', h: [6, 18], w: 6, shart: (K, y) => y.kubok && y.asosiy, kim: 'murabbiy', sar: 'Kubok tarkibi', matn: "«{raq} bir oydan beri kutyapti. Kubokda uni boshlatmoqchiman, sen birinchi bo'lim o'rtasida tushasan. Xafa bo'lmaysanmi?»", j: [
      { t: 'Jamoa muhimroq', n: "{raq} qo'lingizni siqdi. Karim aka daftariga nimadir yozib qo'ydi.", f: { zaxira: true, ishonch: 6, raqib: 9, jamoa: 4 } },
      { t: "Men o'zim boshlashim kerak", n: "«Yaxshi, joying seniki. Lekin endi javobgarlik ham seniki».", f: { asos: true, ishonch: -4, raqib: -7 } }] },

    /* ---------- Raqobatchi ---------- */
    { id: 'raq1', h: [2, 7], w: 2, kim: 'raqib', sar: 'Birga mashq', matn: "«Baribir bitta joyga ikkimiz da'vogarmiz. Mashg'ulotdan keyin birga ishlasak, ikkimiz ham o'samiz. Nima deysan?»", j: [
      { t: 'Kelishdik', n: "Qorong'i tushguncha 1×1 o'ynadingiz. U chap tomonga yomon burilar ekan, siz esa shoshilar ekansiz.", f: { E: -10, raqib: 14, k: { dribling: 0.6 } } },
      { t: "Yo'q, biz raqobatchimiz", n: "«O'zing bilasan», dedi u va quloqchinini taqdi.", f: { raqib: -9 } }] },
    { id: 'raq2', h: [3, 13], shart: (K) => K.siz.pul >= 200, kim: 'raqib', sar: 'Yirtilgan butsi', matn: "{raq}ning butsisi yirtilibdi. «Oylik kelguncha 200 ming berib tura olasanmi? Otamdan so'rolmayman».", j: [
      { t: 'Beraman', n: "U pulni ikki qo'llab oldi. Ertasi kuni yangi butsida birinchi bo'lib sizga pas berdi.", f: { pul: -200, raqib: 13, jamoa: 2 }, keyin: { n: 4, n0: "{raq} 200 ming so'mni qaytardi, ustiga ikkita issiq non ham olib keldi.", f: { pul: 200, raqib: 3 } } },
      { t: "O'zimga ham kerak", n: "U bosh irg'adi. O'sha hafta eski butsisini yelimlab o'ynadi.", f: { raqib: -6 } }] },
    { id: 'raq3', h: [4, 17], w: 3, shart: (K) => K.odam.raqib <= 38, kim: 'bekzod', sar: "Orqadan gap", matn: "Bekzod sekin aytdi: «{raq} seni murabbiyga yaxshi ko'rinish uchun hammasini qiladi deb yuribdi. Bilib qo'y».", j: [
      { t: "O'zi bilan gaplashaman", n: "Suhbat og'ir boshlandi, lekin qo'l berishib tugadi.", f: { raqib: 13, jamoa: 2 } },
      { t: "Men ham u haqda aytaman", n: "Hafta oxirida jamoa ikkiga bo'lindi. Stolda ham ikki tomonda o'tirishdi.", f: { raqib: -12, jamoa: -7 } },
      { t: "Mashg'ulotda javob beraman", n: "Butun alamingizni ishga soldingiz. Karim aka buni ko'rdi, sababini so'ramadi.", f: { E: -8, ishonch: 4, raqib: -2 } }] },
    { id: 'raq4', h: [9, 16], w: 3, shart: (K, y) => K.odam.raqib >= 58 && y.asosiy && y.match, kim: 'raqib', sar: 'Katta iltimos', matn: "«Yakshanba kuni tog'am shahardan murabbiyini olib keladi. Bir marta, faqat bir marta mendan boshlashsin. Keyin qarzimni uzaman».", j: [
      { t: 'Joyimni beraman', n: "U birinchi bo'limni umridagi eng yaxshi match qilib o'ynadi. Sizni quchoqlab yig'lab yubordi.", f: { zaxira: true, raqib: 18, jamoa: 6 }, keyin: { n: 2, n0: "{raq} murabbiyga borib, sizdan o'rgangan narsalarini aytibdi. Karim aka: «Bunaqa gapni raqobatchidan birinchi marta eshitdim».", f: { ishonch: 8 } } },
      { t: 'Joyni maydonda yutamiz', n: "«Haqsan», dedi u, lekin ko'zini olib qochdi.", f: { raqib: -8 } }] },
    { id: 'raq5', h: [8, 16], kim: 'raqib', sar: 'Sababsiz kelmadi', matn: "{raq} ikki kundan beri mashg'ulotda yo'q. Sizga yozdi: «Uyda muammo. Karim akaga aytma, iltimos». Karim aka esa sizdan so'rayapti.", j: [
      { t: 'Bilaman, lekin ayta olmayman', n: "«Do'stlik yaxshi narsa», dedi Karim aka va boshqa so'ramadi, lekin yoqmagani ko'rinib turdi.", f: { ishonch: -3, raqib: 12 }, keyin: { n: 2, n0: "{raq} hammasini Karim akaga o'zi aytib berdi, sizni ham maqtadi.", f: { ishonch: 6 } } },
      { t: 'Hammasini aytaman', n: "Karim aka {raq}ning uyiga bordi. Muammo hal bo'ldi, lekin u siz bilan gaplashmay qo'ydi.", f: { ishonch: 3, raqib: -13 } }] },
    { id: 'raq6', h: [5, 17], kim: 'raqib', sar: 'Garov', matn: "«Yakkama-yakka, besh golgacha. Yutqazgan hammaga somsa olib beradi». Butun jamoa aylana bo'lib turibdi.", j: [
      { t: "O'ynayman", tas: [{ p: 0.5, n: "Beshinchi golni oyoq orasidan urdingiz. Shovqin ko'chagacha eshitildi.", f: { E: -9, raqib: 4, jamoa: 5, usul: { panna: 40 } } }, { p: 0.5, n: "4:5. Sakkizta somsa olib keldingiz, lekin kechasi hamma kuldi.", f: { E: -9, pul: -80, raqib: 5, jamoa: 5 } }] },
      { t: 'Matchga kuch asrayman', n: "«Qo'rqdi!» deb qichqirishdi. Hazil edi, lekin biroz tegib ketdi.", f: { jamoa: -3, ishonch: 1 } }] },

    /* ---------- Jamoadoshlar ---------- */
    { id: 'jam1', h: [2, 16], kim: 'bekzod', sar: "Tug'ilgan kun", matn: "«Bugun tug'ilgan kunim, hamma keladi. Sen ham kelasan-a? Ertaga dam olib olasan».", j: [
      { t: 'Oxirigacha qolaman', n: "Uyga yarim tunda qaytdingiz. Ertalab bosh og'ir, lekin endi hamma sizni laqabingiz bilan chaqiradi.", f: { E: -14, jamoa: 10 } },
      { t: "Sovg'a berib, erta ketaman", n: "Bekzod sovg'adan xursand bo'ldi. Soat o'nda uyda edingiz.", f: { pul: -100, E: -4, jamoa: 6 } },
      { t: 'Match oldidan bormayman', n: "Ertasi kuni hamma o'sha oqshom haqida gapirdi, siz jim tingladingiz.", f: { jamoa: -5, ishonch: 1 } }] },
    { id: 'jam2', h: [3, 17], w: 2, shart: (K) => { const q = oxir(K, 1)[0]; return q && q.hisob[0] < q.hisob[1]; }, kim: 'doniyor', sar: "Kimning aybi?", matn: "Yutqazilgan matchdan keyin hamma Doniyorga baqiryapti: gol uning xatosidan bo'ldi. U sizga qaradi.", j: [
      { t: 'Doniyorni himoya qilaman', n: "«Hammamiz yutqazdik», dedingiz. Baqiriq to'xtadi. Bir-ikki kishi norozi qoldi.", f: { jamoa: 7, ishonch: -2 } },
      { t: "Xatoni ochiq aytaman", n: "Karim aka rozi bo'ldi. Doniyor esa keyingi mashg'ulotda sizga bir marta ham pas bermadi.", f: { ishonch: 4, jamoa: -7 } }] },
    { id: 'jam3', h: [2, 14], shart: (K) => K.siz.pul >= 150, kim: 'rustam', sar: 'Jamoa xaltasi', matn: "«Yangi to'plar olyapmiz, har kimdan 150 ming. Klub yarmini beradi. Qo'shilasanmi?»", j: [
      { t: "Qo'shilaman", n: "To'rtta yangi to'p keldi. Bittasiga hammaning ismi yozildi.", f: { pul: -150, jamoa: 7, k: { pas: 0.4 } } },
      { t: 'Bu safar qila olmayman', n: "Rustam yelka qisdi. Ro'yxatda faqat sizning ismingiz yonida belgi yo'q.", f: { jamoa: -5 } }] },
    { id: 'jam4', h: [2, 17], kim: 'rustam', sar: "Yana o'ttizta zarba", matn: "«Mashg'ulotdan keyin qolib, menga o'ttizta zarba berasanmi? Menga ham foyda, senga ham».", j: [
      { t: 'Qolaman', n: "O'ttizta va'da qilgandingiz, yetmishta bo'ldi. Oxirgilari burchakka ketdi.", f: { E: -11, k: { zarba: 0.8 }, jamoa: 3 } },
      { t: "Bugun kuchim yo'q", n: "«Mayli, boshqa safar», dedi Rustam. U qolib, devorga zarba berdi.", f: { jamoa: -2, E: 3 } }] },
    { id: 'jam5', h: [4, 16], w: 4, shart: (K) => { const q = oxir(K, 3); return q.length === 3 && q.every((x) => !x.pas) && q.some((x) => x.gol); }, kim: 'doniyor', sar: "Pas bermaysan", matn: "«Uch matchdan beri sendan pas kutyapman. Gol urishing yaxshi, lekin biz ham shu yerdamiz».", j: [
      { t: "Ko'proq pas beraman", n: "«Ko'ramiz», dedi u. Ikki haftadan keyin eslaydi.", f: { jamoa: 2 }, keyin: { n: 2, sina: (K, v) => (S(K).pas > v.pas ? 1 : 0), var: [{ n: "Doniyor: «Pas berishni va'da qilgan eding». Hamma eshitdi.", f: { jamoa: -8 } }, { n: "Doniyor golli pasingizdan keyin birinchi bo'lib yoningizga yugurib keldi.", f: { jamoa: 9 } }] } },
      { t: 'Gol urish mening ishim', n: "Doniyor kuldi, lekin hazilga olmadi. Karim aka eshitib, indamadi.", f: { jamoa: -7, ishonch: 2, k: { zarba: 0.3 } } }] },

    /* ---------- Skaut ---------- */
    { id: 'skaut1', h: [9, 13], w: 6, shart: (K, y) => y.match, kim: 'murabbiy', sar: 'Tribunada notanish odam', matn: "«Yakshanba kuni skaut Olimov keladi, uni {yuq} tinglaydi. Qanday o'ynashni o'zing hal qil».", j: [
      { t: "O'zimni ko'rsataman", n: "Hafta bo'yi faqat shu haqda o'yladingiz.", f: { skaut: 5, bayroq: 'skaut' }, keyin: { n: 1, sina: (K) => { const q = oxir(K, 1)[0]; return q && (q.gol > 0 || q.rey >= 7.8) ? 1 : 0; }, var: [{ n: "Olimov tanaffusda ketib qolibdi. Karim aka: «Yana keladi, xavotir olma».", f: { skaut: -4, jamoa: -2 } }, { n: "Olimov daftariga ismingizni yozib, tagiga chizibdi.", f: { skaut: 18 } }] } },
      { t: "Jamoa uchun o'ynayman", n: "Karim aka jilmaydi: «Yaxshi skaut aynan shunga qaraydi».", f: { ishonch: 4, bayroq: 'skaut' }, keyin: { n: 1, sina: (K) => { const q = oxir(K, 1)[0]; return q && q.hisob[0] > q.hisob[1] ? 1 : 0; }, var: [{ n: "Olimov: «Jamoa yutqazsa, yaxshi harakatlar ham ko'rinmay ketadi». Lekin sizni eslab qolibdi.", f: { skaut: 5 } }, { n: "Olimov: «Jamoani yaxshi qiladigan bola ekan». Bu katta maqtov.", f: { skaut: 13, jamoa: 3 } }] } }] },
    { id: 'skaut2', h: [11, 17], w: 5, shart: (K, y) => !K.liga && bor(K, 'skaut') && y.match, kim: 'skaut', sar: 'Shahardagi sinov', matn: "«Shanba kuni shaharda sinov mashg'uloti bor, bir o'rin ushlab turibman. Bilaman, yakshanba matching bor. Tanlov seniki».", j: [
      { t: 'Sinovga boraman', n: "Ikki soat yo'l, bir yarim soat mashg'ulot. U yerdagi tezlik boshqacha ekan, lekin yo'qolib qolmadingiz.", f: { E: -20, skaut: 16, ishonch: -4 } },
      { t: 'Match muhimroq', n: "«Hurmat qilaman», dedi Olimov. Karim aka buni kimdandir eshitibdi.", f: { ishonch: 7, skaut: 3 } }] },
    { id: 'skaut3', h: [12, 18], w: 4, shart: (K) => bor(K, 'skaut'), kim: 'skaut', sar: 'U haqda nima deysan?', matn: "«{raq} haqida nima deysan? Ikkovingni ham kuzatyapman, lekin o'rin bitta bo'lishi mumkin».", j: [
      { t: 'Halol maqtayman', n: "Olimov uzoq qarab turdi: «Raqobatchisini maqtaydigan odam kam uchraydi». Gap {raq}ga ham yetib bordi.", f: { raqib: 10, skaut: 3 } },
      { t: 'Kamchiligini aytaman', tas: [{ p: 0.5, n: "Olimov yozib oldi. {raq} haqidagi qiziqishi pasaydi shekilli.", f: { skaut: 8 } }, { p: 0.5, n: "Olimov daftarini yopdi: «Men o'yinchini so'radim, g'iybatni emas». {raq} ham eshitibdi.", f: { skaut: -8, raqib: -10 } }] },
      { t: "O'zingiz ko'ring, deyman", n: "«To'g'ri javob», dedi u, lekin ko'proq kutgandi.", f: {} }] },

    /* ---------- Uy va mahalla ---------- */
    { id: 'uy1', h: [4, 12], w: 1.5, shart: (K) => K.siz.yosh <= 17, kim: 'ona', sar: 'Ertaga imtihon', matn: "«Ertaga matematikadan imtihon. Yana futbol deb o'tirib qolma. Yiqilsang, otang bilan o'zing gaplashasan».", j: [
      { t: "Yarim tungacha o'qiyman", n: "To'rt oldingiz. Ertasi kuni mashg'ulotda ko'zingiz yumilib ketdi.", f: { E: -12, ota: 7 } },
      { t: 'Uxlab, match uchun kuch yig\'aman', tas: [{ p: 0.45, n: "Omad: savollar tanish chiqdi, uch oldingiz.", f: { E: 5 } }, { p: 0.55, n: "Qayta topshirishga qoldingiz. Otangiz butsingizni ikki kunga olib qo'ydi.", f: { E: 5, ota: -10, ishonch: -2 } }] }] },
    { id: 'uy2', h: [5, 15], shart: (K) => K.siz.pul >= 300, kim: 'ona', sar: 'Muzlatkich buzildi', matn: "«Muzlatkich ishlamay qoldi, usta 400 ming so'radi. Otang maoshi hali kelmadi. Sendan so'rashga uyalaman-u...»", j: [
      { t: 'Hammasini beraman', n: "Onangiz pulni emas, sizni quchoqladi.", f: { pul: -400, ota: 12 } },
      { t: 'Yarmini beraman', n: "Qolganini qo'shnidan olib turishdi.", f: { pul: -200, ota: 5 } },
      { t: "O'zim yordamlashaman", n: "Usta bilan birga eski qismlarni tashidingiz, ish arzonga tushdi. Kechgacha belingiz og'ridi.", f: { E: -15, ota: 7 } }] },
    { id: 'novvoy', h: [3, 14], w: 1.5, shart: (K) => !K.maydon.hal, kim: 'novvoy', sar: 'Kichik homiy', matn: "«Yaxshi o'ynayapsan. Mashg'ulotga novvoyxonam nomi yozilgan ko'ylakda chiqsang, 300 ming beraman. Yoki boshqa taklifing bormi?»", j: [
      { t: "Ko'ylakni kiyaman", n: "Jamoa uni «issiq non» deb atay boshladi. Pul cho'ntakda.", f: { pul: 300, jamoa: -3 } },
      { t: 'Yaxshisi, maydonga homiy bo\'ling', n: "Salim aka o'ylanib qoldi, keyin peshtaxtasiga imzo varag'ini qo'ydi: nonga kelgan har kim ko'radi.", f: { maydon: 6, ota: 3 } }] },
    { id: 'bolalar', h: [2, 16], kim: 'mahalla', sar: "Ko'chada bir o'yin", matn: "Uyga ketayotganingizda o'nta bola yo'lingizni to'sdi: «Bitta o'yin! Faqat bitta!»", j: [
      { t: "O'ynab beraman", n: "Bitta o'yin uchtaga aylandi. Derazalardan ota-onalari ham qarab turdi.", f: { E: -12, maydon: 4, usul: { fint: 20, panna: 20 } } },
      { t: "Fintni o'rgatib ketaman", n: "Besh daqiqa turib, bitta harakatni ko'rsatdingiz. Ertasi kuni hammasi shuni qilib yurardi.", f: { E: -4, maydon: 2 } },
      { t: "Bugun ilojim yo'q", n: "Ular «xo'p» dedi va orqangizdan uzoq qarab qoldi.", f: { E: 2 } }] },
    { id: 'video', h: [4, 17], w: 3, shart: (K) => { const q = oxir(K, 1)[0]; return q && q.rey >= 7.8; }, kim: 'bekzod', sar: 'Videongiz tarqalyapti', matn: "«Oxirgi matchdagi harakating videoga tushibdi, ikki mingta odam ko'ribdi! Qayerga joylaymiz?»", j: [
      { t: "O'z sahifamga", n: "Obunachilar ko'paydi. Bekzod videoni o'zi olganini kimdir eslatib o'tdi.", f: { skaut: 7, jamoa: -5 } },
      { t: 'Jamoa sahifasiga', n: "Tagida maydon haqida ham yozildi. Izohlarda mahalladan ko'chib ketganlar ham bor edi.", n2: "Bir kechada jamoa sahifasiga yuzlab odam qo'shildi. Kiyinish xonasida hamma shu videoni ko'rsatib yurdi.", f: { jamoa: 5, maydon: 3 } }] },
    { id: 'begona', h: [7, 16], w: 1.5, shart: (K, y) => y.match, kim: 'begona', sar: 'Yomon taklif', matn: "Avtobus bekatida bir kishi yoningizga o'tirdi: «Yakshanba kuni sekinroq o'ynasang, 1000 ming so'm. Hech kim sezmaydi».", j: [
      { t: 'Turib ketaman', n: "Orqangizga qaramay ketdingiz. Bu haqda hech kimga aytmadingiz.", f: {}, keyin: { n: 2, n0: "Kimdir sizni o'sha odam bilan ko'rgan ekan. Karim aka: «Nega darrov aytmading?»", f: { ishonch: -6 } } },
      { t: 'Murabbiyga aytaman', n: "Karim aka rahmat aytdi va kerakli joyga qo'ng'iroq qildi. Hafta savol-javob bilan o'tdi.", f: { E: -10, ishonch: 8 } }] },

    /* ---------- Keyingi mavsumlar: yangi klub, yuqori liga ---------- */
    { id: 'yangi1', h: [1, 4], w: 16, shart: yangi, kim: 'bekzod', sar: 'Yangi jamoadagi birinchi kunlar', matn: "«Bizda odat bor: yangi kelgan odam kiyinish xonasida qo'shiq aytadi. Navbat senga keldi». O'n juft ko'z sizga qarab turibdi.", j: [
      { t: 'Baland ovozda aytaman', n: "Ohangni topa olmadingiz, lekin oxirida hamma birga aytdi. Endi sizni ismingiz bilan chaqirishadi.", f: { E: -3, jamoa: 10 } },
      { t: "Qo'shiq o'rniga hammaga somsa olaman", n: "Somsa besh daqiqada tugadi. «Qo'shiq qarz», dedi Bekzod.", f: { pul: -120, jamoa: 6 } },
      { t: "Men bu yerga o'ynashga keldim", n: "Xona jim bo'ldi. Karim aka eshikdan eshitib turgan ekan, jilmayib qo'ydi.", f: { ishonch: 2, jamoa: -8 } }] },
    { id: 'yangi2', h: [2, 7], w: 10, shart: yangi, kim: 'murabbiy', sar: "Bu yerda boshqacha o'ynashadi", matn: "«Eski jamoangda to'pni istagancha ushlab turgansan. Bizda ikki soniyada olib qo'yishadi. Qanday ishlaymiz?»", j: [
      { t: "Har kuni ortiqcha ishlayman", n: "Mashg'ulotdan keyin yarim soat faqat bir tegishda pas berdingiz. Oyoqlaringiz og'ir, lekin to'p tezroq ketyapti.", f: { E: -12, ishonch: 4, k: { pas: 0.8 } } },
      { t: "O'z uslubimni saqlayman", n: "«Ko'ramiz, qancha chidaysan», dedi u. Mashg'ulotda ikki kishini fint bilan o'tdingiz.", f: { ishonch: -3, k: { dribling: 0.7 } } },
      { t: "Avval kuzatib, o'rganaman", n: "«To'g'ri. Uch haftadan keyin nimani ko'rganingni aytasan».", f: { ishonch: 1 }, keyin: { n: 3, sina: (K, v) => ((S(K).rey - v.rey) / Math.max(1, S(K).o - v.o) >= 6.8 ? 1 : 0), var: [{ n: "Karim aka: «Kuzatish yaxshi, lekin maydonda hali ko'rmadim».", f: { ishonch: -4 } }, { n: "Karim aka: «Tez o'rganar ekansan. Shunday davom et».", f: { ishonch: 8 } }] } }] },
    { id: 'yangi3', h: [2, 10], w: 8, shart: (K) => yangi(K) && K.liga > 0, kim: 'ona', sar: 'Uydan uzoqda', matn: "«Har kuni ikki soat yo'l yurasan, ovqating ham o'z vaqtida emas. Klub yaqinidan xona topsakmi? Yoki uyda qolasanmi?»", j: [
      { t: 'Xona olaman', n: "Xona kichkina, lekin mashg'ulotgacha besh daqiqa. Onangiz har kuni qo'ng'iroq qiladi.", f: { pul: -350, E: 12, ota: -3 } },
      { t: 'Uyda qolaman', n: "Avtobusda uxlashga o'rgandingiz. Kechki ovqatda otangiz matchlarni bittalab so'raydi.", f: { E: -9, ota: 7 } },
      { t: "Bekzod bilan birga turaman", n: "Ovqatni navbat bilan pishirasiz. Bekzodning galida hamma tashqarida ovqatlanadi.", f: { pul: -170, E: 4, jamoa: 6 } }] },
    { id: 'eski1', h: [2, 17], w: 18, shart: (K, y) => !!K.eski && y.raqib === K.eski.id, kim: 'eski', sar: 'Eski jamoangiz bilan match', matn: "{eskiraq} yozdi: «Yakshanba kuni bir-birimizga qarshi chiqamiz. Bizga gol ursang, nishonlaysanmi?»", j: [
      { t: 'Nishonlamayman', n: "Bu gap eski jamoangizda tarqaldi. Otangiz ham eshitib, xursand bo'libdi.", f: { ota: 7 } },
      { t: 'Albatta nishonlayman', n: "Suhbat yangi jamoangizga yetib bordi. Mashg'ulotda sizga chapak chalishdi.", f: { jamoa: 6, ota: -4 } },
      { t: "Javobini maydonda ko'rasan", n: "«Kutaman», deb yozdi {eskiraq}.", f: {}, keyin: { n: 1, sina: (K) => { const q = oxir(K, 1)[0]; return q && q.gol > 0 ? 1 : 0; }, var: [{ n: "{eskiraq} xabar yubordi: «Gol qani?» Uni yangi jamoadoshlaringiz ham o'qidi.", f: { jamoa: -3 } }, { n: "{eskiraq} bitta so'z yozdi: «Ko'rdim». Karim aka esa bu golni ikki marta qayta ko'rdi.", f: { ishonch: 6, skaut: 5 } }] } }] },
    { id: 'turnir', h: [3, 14], w: 2.5, shart: (K) => K.mavsum > 1 && K.maydon.hal === 'bor', kim: 'mahalla', sar: 'Maydonda turnir', matn: "Saqlanib qolgan maydonda bolalar turniri bo'ladi. «Kubokni siz topshirasiz-a? Hammaga aytib qo'ydik!»", j: [
      { t: 'Boraman', n: "Kubokni ko'targan bola sizning raqamingizni kiyib olgan ekan. Otangiz devor yonida turib, hech narsa demadi.", f: { E: -7, ota: 9 } },
      { t: 'Sovrinlarga pul beraman', n: "Har bir bolaga yangi to'p tegdi. Kubokni otangiz topshirdi.", f: { pul: -250, ota: 7 } },
      { t: "Vaqtim yo'q", n: "«Xo'p», deb yozishdi. Turnirda sizning o'rningizga plakatingizni osishibdi.", f: { E: 3, ota: -7 } }] },
    { id: 'orni', h: [3, 14], w: 2.5, shart: (K) => K.mavsum > 1 && K.maydon.hal === 'yoq', kim: 'ota', sar: "Maydon o'rnida", matn: "Maydon o'rnida qurilish boshlandi, bolalar mashinalar orasida o'ynayapti. «Tumandan kichik maydoncha so'ramoqchimiz. Sen borsang, quloq solishadi».", j: [
      { t: 'Birga boraman', n: "Ikki soat kutdingiz, o'n daqiqa gapirdingiz. Bog' yonidan joy ajratishga va'da berishdi.", f: { E: -10, ota: 13 } },
      { t: "Pul bilan yordam beraman", n: "Ikkita kichik darvoza va to'r olindi. Bolalar uni har kuni o'zlari yig'ishtirib qo'yishadi.", f: { pul: -350, ota: 9 } },
      { t: 'Endi kech, deyman', n: "Otangiz kiyimini kiydi va o'zi ketdi.", f: { ota: -9 } }] },
    { id: 'vakil', h: [5, 15], w: 2.5, shart: (K) => K.mavsum > 1, kim: 'vakil', sar: 'Vakil taklifi', matn: "«Men futbolchilar nomidan klublar bilan gaplashaman. Xizmat haqim 500 ming so'm, foydasini mavsum oxirida ko'rasiz. O'zingiz gaplashib yursangiz, kim eshitadi?»", j: [
      { t: 'Kelishdik', n: "Bir haftada uchta klubga videolaringizni yuboribdi.", f: { pul: -500, skaut: 16 } },
      { t: "O'yinim o'zi gapiradi", n: "«Yaxshi gap, lekin uni ham kimdir eshitishi kerak», dedi u va raqamini qoldirdi.", f: { ishonch: 2 } },
      { t: 'Avval otamga ko\'rsataman', n: "Otangiz shartnomani oxirigacha o'qidi va ikkita bandni o'chirtirdi. Vakil arzonroqqa rozi bo'ldi.", f: { pul: -300, skaut: 9, ota: 5 } }] },
    { id: 'homiy', h: [3, 14], w: 2, shart: (K) => K.liga > 0, kim: 'homiy', sar: 'Kiyim reklamasi', matn: "«Bizning kiyimda uchta surat, 350 ming so'm. Bir kunlik ish, juma kuni kechqurun tugaydi».", j: [
      { t: 'Suratga tushaman', n: "Uch surat o'n uch soatga cho'zildi. Bekatdagi katta suratda o'zingizni tanimay o'tib ketdingiz.", f: { pul: 350, E: -13, ishonch: -2 } },
      { t: 'Butun jamoa bilan tushamiz', n: "Pul hammaga bo'lindi, kulgi ham. Eng yaxshi surat Rustamniki chiqdi.", f: { pul: 70, E: -6, jamoa: 8 } },
      { t: 'Match oldidan yo\'q', n: "Karim aka bu haqda eshitib, bosh irg'adi.", f: { ishonch: 4 } }] },
    { id: 'jurnal', h: [4, 15], w: 2, shart: (K) => K.liga > 0, kim: 'muxbir', sar: 'Kameralar oldida', matn: "«Ayrimlar sizni bu ligaga hali erta deyapti. Ularga nima deysiz?» Mikrofonlar sizga burildi.", j: [
      { t: 'Javobni maydonda beraman', n: "Ertasi kuni shu gap sarlavhaga chiqdi. Endi hamma kutyapti.", f: { ishonch: 2 }, keyin: { n: 2, sina: (K, v) => ((S(K).rey - v.rey) / Math.max(1, S(K).o - v.o) >= 7 ? 1 : 0), var: [{ n: "O'sha muxbir yozdi: «Javobni hali kutyapmiz».", f: { skaut: -5 } }, { n: "Yangi sarlavha: «U javobini berdi».", f: { skaut: 11, ishonch: 3 } }] } },
      { t: 'Jamoamni maqtayman', n: "Jamoadoshlar yozuvni xonada ovoz chiqarib o'qishdi.", f: { jamoa: 6 } },
      { t: "Ular meni hali tanimaydi", n: "Video tez tarqaldi. Olimov ko'ribdi, Karim aka ham.", f: { skaut: 6, ishonch: -4 } }] },
    { id: 'chiqish', h: [13, 17], w: 9, shart: (K, y) => y.orin <= 3 && K.liga < 2, kim: 'murabbiy', sar: 'Yuqori liga yaqin', matn: "«Birinchi ikki o'rin yuqoriga chiqadi, biz shu yerdamiz. Hammaning qo'li qaltirayapti. Shu haftani qanday o'tkazamiz?»", j: [
      { t: "Jamoa bilan o'zim gaplashaman", n: "Uzoq gapirmadingiz: «Biz bu yerga tasodifan kelmadik». Keyin hamma kulib yubordi.", f: { E: -4, jamoa: 7 } },
      { t: "Qo'shimcha mashq so'rayman", n: "Chiroqlar o'chguncha zarba va tez paslarni takrorladingiz. Karim aka eng oxirida ketdi.", f: { E: -12, ishonch: 6, k: { chidam: 0.5 } } },
      { t: 'Hamma dam olsin', n: "Ikki kun futbol haqida gapirilmadi. Kimdir yengil tortdi, kimdir yanada xavotir oldi.", f: { E: 8, ishonch: -2 } }] },
    { id: 'tushish', h: [12, 17], w: 9, shart: (K, y) => y.orin >= 6 && K.liga > 0, kim: 'rustam', sar: "Pastdagi ikki o'rin", matn: "«Oxirgi ikki klub ligadan tushadi. Bittasi allaqachon boshqa jamoa bilan gaplashibdi. Sen-chi? Rostini ayt».", j: [
      { t: 'Oxirigacha shu yerdaman', n: "Rustam qo'lingizni siqdi va buni hammaga aytdi. O'sha kuni mashg'ulot boshqacha o'tdi.", f: { jamoa: 9, ishonch: 4 } },
      { t: 'Men ham gaplashyapman', n: "«Hech bo'lmasa yolg'on gapirmading», dedi u. Olimov esa ertasiga qo'ng'iroq qildi.", f: { skaut: 10, jamoa: -9 } }] },
    { id: 'terma', h: [5, 15], w: 5, shart: (K, y) => K.liga === 2 && y.match && S(K).o >= 3 && S(K).rey / S(K).o >= 6.8, kim: 'terma', sar: 'Terma jamoaga chaqiruv', matn: "Sizni yoshlar terma jamoasining uch kunlik yig'iniga chaqirishdi. Klubda esa yakshanba kuni match bor, joyingizni boshqa odam kutyapti.", j: [
      { t: 'Boraman', n: "Ko'kragida bayroq bor formani birinchi marta kiydingiz. Otangiz suratni devorga ilib qo'ydi.", f: { E: -18, skaut: 14, ota: 10, ishonch: -3 } },
      { t: 'Bu safar klubda qolaman', n: "Karim aka buni kutmagan ekan: «Bunaqa gapni kam eshitganman». Terma jamoa yana chaqirishini aytdi.", f: { ishonch: 8, ota: -4 } }] },

    /* ---------- Shartnoma va'dasi ---------- */
    { id: 'vada', h: [8, 16], w: 9, shart: (K) => K.sh.vada > 0 && S(K).o >= 5 && ulush(K) < K.sh.vada, kim: 'murabbiy', sar: "Buzilgan va'da", matn: "Shartnomangizda asosiy tarkib va'da qilingan, siz esa ko'proq zaxiradasiz. Karim aka buni o'zi boshladi: «Haqsan. Qanday hal qilamiz?»", j: [
      { t: "Va'da bajarilsin", n: "«Yaxshi. Bu hafta sendan boshlaymiz», dedi u. Jamoadagilar buni sezdi.", f: { asos: true, ishonch: -2, raqib: -4 } },
      { t: 'Tovon pulini olaman', n: "Klub 500 ming so'm to'ladi. Va'da haqida boshqa gap bo'lmadi.", f: { pul: 500 } }] },
  ];
  return { KIM, V, BY: Object.fromEntries(V.map((e) => [e.id, e])) };
});
