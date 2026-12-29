# Raqib va sheriklar aqli rejasi

Sana: 2026-12-25. **Holat: A0 (asbob) tayyor, A1 (harakat va vazifa) va A2 (to'pli qaror) yozildi, ikkalasi ham sizning bahongizni kutyapti. Keyingisi A3 (himoya).** Yangi aql alohida yoqiladi, yoqilmasa o'yin hozirgidek. To'rt raqib uslubi karyeraning K4 bosqichida hozirgi AI ustiga yengil ko'rinishda qo'yildi (`sim.js`, `o.uslub`), to'liq varianti shu rejaning A6 bosqichida qoladi. Bog'liq hujjatlar: [3-karyera-5x5.md](3-karyera-5x5.md), [2-texnik-reja.md](2-texnik-reja.md).

## 1. Bir qarashda

Hozir har bir futbolchi yolg'iz o'ylaydi: "menga eng yaxshi joy qayerda?" Reja ularni **birga** o'ylaydigan qiladi: biri joy ochadi, ikkinchisi o'sha joyga kiradi, uchinchisi orqani yopadi. Sizga bu shunday ko'rinishi kerak:

- To'p sizda bo'lsa, doim kamida ikkita ma'noli yo'l bor: xavfsiz pas va xavfli pas.
- Pas berib yugursangiz, sherik buni tushunadi va qaytaradi.
- Raqib sizga tashlanmaydi, siqib boradi. Uni aldasangiz, ortidagi sherigi yopadi, lekin u tashlab kelgan odam ochiq qoladi.
- Bozorboshi bilan Tegirmonga qarshi match ikki xil o'yin bo'ladi.

**Muvaffaqiyat mezoni:** siz bir match ichida kamida uch marta "bu chiroyli bo'ldi" deydigan hujumni ko'rasiz, va raqib bir xil fintga uchinchi marta aldanmaydi.

## 2. Hozir qanday o'ynayapti

36 ta match (AI o'ziga qarshi, 240 soniyadan, o'rta daraja) o'lchandi. Jadval `node aql-olchov.js` buyrug'idan (A0 holati, 7-bo'lim):

| O'lchov | Hozir | Mo'ljal | Nega shunday chiqyapti |
|---|---|---|---|
| To'pli odamning **birorta ham** ochiq sherigi yo'q | 48% vaqt | 25% dan kam | Sheriklar bir-biriga qarab emas, har biri o'zicha joy tanlaydi |
| Kamida ikkita ochiq sherik bor | 16% | 45% dan ko'p | Shu sabab |
| Pas aniqligi | 71% | 80–85% | Ochiq odam yo'q, pas baribir beriladi |
| Bir jamoaning aniq pasi, daqiqada | 6,8 | 7–9 | Haqiqiy futzalda 5,3–10,7 (14-bo'lim) |
| Uch va undan ko'p qabulli hujum | 26% | 40% | Zanjir tez uziladi |
| Orqaga berilgan pas | 36% | 25% dan kam | Oldinda ochiq odam yo'q |
| Bir teginishda pas | 0% | 12–18% | Futbolchi to'p kelgandan **keyin** o'ylay boshlaydi |
| Oldinga tez yugurayotgan sherik | 17% | 25–30% | "Orqaga kirish" degan vazifaning o'zi yo'q |
| Yugurish nishoni 3 m dan ko'proq sakrashi | soniyada 0,95 marta | 0,3 dan kam | Joy har 0,25–0,4 soniyada qaytadan tanlanadi, yugurish oxiriga yetmaydi |
| To'p bilan darvoza orasidagi himoyachi | 4 tadan 2,1 | 2,8 dan ko'p | Bitta odam bosadi, qolgani odam ushlaydi, hech kim qoplamaydi |
| Gol, zarba (ikki jamoa) | 4,6 va 15,3 | 4,5–6 va 12–16 | Bu sizga yoqqan, **o'zgarmaydi** |
| Qarshi hujumdan urilgan gol | 22% | 25–35% | Alohida qarshi hujum fikri yo'q, tasodifan chiqadi |

"Ochiq sherik" deganim: eng yaqin raqibdan 2 m dan uzoq va unga pas yo'li ochiq. "Qarshi hujum goli": to'p o'z yarmida olingan va 6 soniya ichida gol bo'lgan. Mo'ljallar mening bahom (taxminiy), pas qatorlari haqiqiy futzal o'lchoviga tayanadi.

Yana ikkita kuzatuv:

- **Qiyinlik aqlni o'zgartirmaydi.** Oson, o'rta va qiyin raqib bir xil o'ylaydi, farqi faqat reaksiya vaqti va xato miqdorida.
- **Hamma hammasini ko'radi.** Futbolchi orqasidagi odamni ham bir zumda biladi. Shu sabab ko'r nuqtadan yugurib kirish hozir foyda bermaydi.

## 3. Asosiy g'oya: olti qavat

Har futbolchining qarori olti savoldan o'tadi. Hozir bizda 6 to'liq bor, 3 va 5 sodda ko'rinishda, qolgani yo'q.

| № | Qavat | Savol | Qanchada bir yangilanadi |
|---|---|---|---|
| 1 | Ko'rish | Men nimani ko'ryapman, nimani eslayman? | 0,1 s |
| 2 | Maydon xaritasi | Qaysi joyga kim birinchi yetadi? | 0,2 s |
| 3 | Jamoa fikri | Hozir nima qilyapmiz: quramizmi, yoramizmi, qaytamizmi? | 0,3 s yoki voqea bo'lganda |
| 4 | Vazifa | Shu fikrda **mening** ishim nima va u qachon tugaydi? | Vazifa tugaganda |
| 5 | Qaror | To'p menda: pas, olib yurish, zarba, fint? | 0,15 s, to'p kelishidan oldin ham |
| 6 | Ijro | Oyoq va tana buni bajara oladimi? | Har qadam (bor) |

### 3.1. Ko'rish

- Ko'rish burchagi taxminan 200°, orqa tomon ko'rinmaydi. Futbolchi har 1–2 soniyada yelkasi osha qaraydi va bu boshining harakatidan ko'rinadi: siz raqibning sizni payqaganini bilib olasiz.
- Ko'rmagan odamini oxirgi ko'rgan joyi va tezligi bo'yicha **eslab** turadi. Eslagani eskirgan sari xatosi oshadi.
- Yaxshi futbolchi tez-tez qaraydi. Yomoni to'pga tikilib qoladi: uning ortidan yugurib kirsa bo'ladi.

### 3.2. Maydon xaritasi

- 44×28 m maydon 2 metrli 308 katakka bo'linadi. Har katak uchun: ikki jamoadan kim necha soniyada yetadi. Yugurish hisobi (`cover`) tana og'irligini hisobga oladi va tayyor.
- Undan uchta baho chiqadi: **bo'sh joy** (biz oldin yetamiz), **xavf** (shu joydan gol ehtimoli), **pas yetadimi**. Futbol tahlilida bu usul "pitch control" deb ataladi.
- Sheriklar endi "raqibdan uzoqmi" deb emas, "u yerga to'p kelganda men birinchi bo'lamanmi" deb o'ylaydi.

### 3.3. Jamoa fikri

Jamoa har payt bitta holatda bo'ladi:

| Holat | Qachon | Maqsad |
|---|---|---|
| Qurish | To'p bizda, orqada | Bosimdan chiqish, kenglik |
| Hujum | To'p raqib yarmida | Himoyani surish, bo'shliq ochish |
| Yakunlash | Darvozaga 12 m dan yaqin | Zarba, uzoq ustun, qaytgan to'p |
| Qarshi hujum | To'p olindi, raqib ochiq (taxminan 4 s) | Tez, ko'pi bilan 3 pas |
| Qayta bosim | To'p yo'qotildi (taxminan 3 s) | Ikki kishi siqadi, ikkisi orqaga |
| Himoya | Raqib to'pda | Markazni yopish, chetga haydash |

### 3.4. Vazifa: hozirgi eng katta bo'shliq

Joy o'rniga **harakat** tanlanadi. Harakatning boshlanish belgisi, yo'li va tugashi bor, yarmida tashlab ketilmaydi (faqat to'p yo'qolsa yoki yo'li yopilsa).

Hujumdagi harakatlar:

| Harakat | Nima bo'ladi | Boshlanish belgisi |
|---|---|---|
| **Devor** | Pas berib yuguradi, sherik bir teginishda qaytaradi | Himoyachi pas bergan odamga qarab qoldi |
| **Orqaga kirish** | Himoyachining ortidan yugurib o'tadi | To'pli odam boshini ko'tardi, himoyachi to'pga qaradi |
| **Uchinchi odam** | A dan B ga pas, C allaqachon B ning oldida yuguryapti | A dan B ga pas ketgan zahoti |
| **Ustun** | Oldingi odam orqasi bilan to'p ushlaydi, ikki sherik ikki yonidan yuguradi | Oldingi odamga pas |
| **Almashish** | Pas bergan odam oldinga ketadi, uning joyini yonidagi oladi (3-1 aylanishi) | Yonga pas |
| **Joy ochish** | O'z himoyachisini olib ketib, sherikka yo'l ochadi | Sherik o'sha yo'lakka kelyapti |
| **Uzoq ustun** | Qanotdagi to'pga qarshi tomondan kiradi | To'p chiziq bo'yida |
| **Kenglik** | Chiziqqa yaqin turib himoyani cho'zadi | Hech kim chetda emas |
| **Xavfsiz yordam** | To'p ortida, 45° da, doim ochiq turadi (hozir yon tomonda, 45° A2 da qayta sinaldi, sababi 7-bo'limda) | Doim bitta odam shuni bajaradi |

**Qoida:** to'pli odamga har payt kamida ikkita pas yo'li: bittasi xavfsiz, bittasi oldinga. Bu futzal aylanishlarining asosiy tamoyili. Jamoa fikri vazifalarni shunday taqsimlaydi.

Himoyadagi vazifalar:

| Vazifa | Nima qiladi |
|---|---|
| **Bosuvchi** | 1,2–1,8 m masofada siqib boradi, kuchsiz oyoq yoki chetga haydaydi. Tashlanish faqat belgi bo'lganda: to'p oyoqdan uzildi, orqasi bilan qabul qildi, yomon birinchi teginish |
| **Qoplovchi** | Bosuvchidan 3–4 m orqada, ichki tomonda. U aldansa, shu chiqadi |
| **Yo'l to'suvchi** | Odamni emas, unga boradigan pas yo'lini yopadi |
| **Muvozanat** | Uzoq tomonda, darvozaga yaqin, uzoq ustunni qo'riqlaydi |

Bosuvchi aldanganda vazifalar **bir payt** almashadi: qoplovchi bosuvchi bo'ladi, bosuvchi orqadan yangi qoplovchi. Shu siljish haqiqiy himoyani "tirik" ko'rsatadi, va aynan shu payt boshqa joy ochiladi.

### 3.5. Qaror: bir qadam oldinni ko'rish

- Hozir pas "u ochiqmi?" deb baholanadi. Endi savol: **"u to'pni olgach nima qila oladi?"** Ochiq, lekin burchakda qolgan odamga pas arzonlashadi, yarim ochiq, lekin darvozaga qarab turgan odamga pas qimmatlashadi.
- Futbolchi to'p unga **kelayotganda** qaror qiladi. Shunda bir teginishda pas va qaytarish paydo bo'ladi. Sizda bu imkon bor (to'p kelayotganda tugma bosish), sheriklar va raqibda yo'q edi.
- Fikridan qaytish uchun yangi yo'l eskisidan **sezilarli** yaxshi bo'lishi kerak. Ikkilanish kamayadi.
- Xato saqlanadi: bosim ostida ko'rish torayadi, qaror sekinlashadi, noto'g'ri oyoq ishlatiladi. Mukammal robot kerak emas.

## 4. Siz bilan o'ynash

Siz bitta futbolchini boshqarasiz, shuning uchun bu bo'lim eng muhimi.

- **Yugurishingiz tushuniladi.** Himoyachi ortiga kirsangiz, bu "pas ber" degani: tugma bosish shart emas, lekin bossangiz ustunlik oshadi.
- **Pas berib yugursangiz**, sherik devorni qaytarishga urinadi. Qaytarmasa, sababini aytadi: "Yo'l yopiq!"
- **Siz to'pdasiz:** kamida bitta sherik xavfsiz yordamda, bittasi oldinga yuguradi. Turib qolsangiz, harakatni ikkinchi marta qiladi.
- **Siz joyingizni tashlab ketsangiz**, sherik qoplaydi, lekin buni ko'radi: munosabat va murabbiy bahosi o'zgaradi.
- **Siz tugatgan muammolar qaytmaydi.** Oldingi izohlaringiz doimiy tekshiruvga aylanadi: so'ralmaganda orqaga pas berilmasligi, yakkama-yakka chiqqan sherik o'zi urishi, qaytgan to'pga yaqin turgan odam borishi.
- Munosabat ma'no kasb etadi: yaxshi munosabatda sherik xavfli pasni ham sizga beradi, yomonida faqat xavfsizini.

## 5. Klub uslublari

Karyerada sakkizta klub bor, lekin farqi faqat ko'nikma sonlarida (±5). K4 rejasidagi "4 raqib uslubi" shu yerda paydo bo'ladi:

| Uslub | Hujumda | Himoyada | Qanday yengiladi | Kimga mos |
|---|---|---|---|---|
| **Bosim** | To'pni olib darhol oldinga | Yuqorida, ikki kishi siqadi | Tez pas, devor. 2-bo'limda charchaydi | Temiryo'l |
| **Pas** | Uzun zanjir, almashish | O'rta chiziq, yo'l to'sadi | Yuqori bosim, xatoga majburlash | Tegirmon, Choyxona |
| **Qal'a** | Qarshi hujum, ustun | Past, markaz yopiq | Uzoq zarba, kenglik, sabr | Ko'prikboshi, G'ishtzavod |
| **Ko'cha** | Yakkama-yakka, fint | Odam odamga, tez tashlanadi | Uni aldash oson, lekin o'zi ham aldaydi | Yangi ko'cha, Bozorboshi |

- **Moslashish.** Raqib sizning odatingizni sanaydi: qaysi tomonga chiqasiz, qaysi fintni ishlatasiz. Uch marta bir xil qilsangiz, o'sha tomonni yopadi. Boshqasini qilsangiz, aynan shu yopilgani sizga yo'l ochadi. Tanaffusda murabbiyi bitta narsani o'zgartiradi va siz buni ko'rasiz.
- **Raqobatchingiz** (karyeradagi odam) o'z xarakteri bilan o'ynaydi va sizni eslab qoladi.

## 6. Qiyinlik

Raqib **aldamaydi**: tezligi va kuchi oshirilmaydi. Farqi aqlda:

| | Oson | O'rta | Qiyin |
|---|---|---|---|
| Atrofga qarash | 2,5 s da bir | 1,5 s da bir | 0,8 s da bir |
| Qaror tezligi | Sekin | O'rtacha | To'p kelishidan oldin |
| Uchinchi odam harakati | Yo'q | Ba'zan | Tez-tez |
| Qoplash | Kech | O'z vaqtida | O'z vaqtida, yo'lni ham to'sadi |
| Odatingizni o'rganish | Yo'q | 4 martadan keyin | 2–3 martadan keyin |

Sonlar taxminiy, A7 da sozlanadi. Sizga beriladigan yordam (to'pga burish, yetish masofasi) alohida qoladi.

## 7. Bosqichlar

Har bosqichdan keyin o'ynasa bo'ladigan versiya bor va siz "yaxshi" demaguningizcha keyingisi boshlanmaydi. Yangi aql alohida yoqiladi, eskisi bilan yonma-yon solishtirasiz.

| Bosqich | Nima qilinadi | Siz nimani sezasiz | Tugadi degani | Hajmi |
|---|---|---|---|---|
| **A0. Asbob** | O'lchov skripti, maydon ustida vazifa va yo'llarni chizadigan sinov ko'rinishi, eski/yangi tugmasi | Hali hech narsa | 2-bo'limdagi jadval bitta buyruq bilan chiqadi | Kichik |
| **A1. Harakat va vazifa** | Maydon xaritasi, jamoa fikri, hujumdagi 9 harakat | Doim pas beradigan odam bor, sheriklar yugurib kiradi | Ochiq sheriksiz vaqt ≤25%, nishon sakrashi ≤0,3 | Katta |
| **A2. To'pli qaror** | Bir qadam oldinni ko'rish, to'p kelmasdan qaror, bir teginishda pas | Devor va uchinchi odam hujumlari, to'p tezroq yuradi | Aniqlik ≥80%, bir teginish ≥12%, uchlik zanjir ≥40% | O'rta |
| **A3. Himoya** | To'rt vazifa, almashish, tashlanish belgilari | Raqib siqib boradi, aldasangiz ikkinchisi yopadi | To'p ortida ≥2,8 himoyachi, gol soni 4,5–6 | Katta |
| **A4. O'tish** | Qarshi hujum va qayta bosim | To'p olinganda o'yin portlaydi | Gollarning 25–35% i qarshi hujumdan | O'rta |
| **A5. Siz bilan** | 4-bo'lim to'liq, sheriklar gapi | Sherik sizni tushunadi | Oldingi izohlaringizning hammasi tekshiruvdan o'tadi, siz ham tasdiqlaysiz | O'rta |
| **A6. Uslub va moslashish** | 4 uslub, odat o'rganish, raqobatchi | Har klub boshqa o'yin | Uslubni belgisiz taniysiz: 4 matchdan 3 tasida | O'rta |
| **A7. Ko'rish va sozlash** | Ko'rish burchagi va xotira, qiyinlik, karyera hisobini qayta moslash | Ko'r nuqtadan kirish ishlaydi | Mavsum natijalari jadvalga mos, FPS o'zgarmagan | O'rta |

### A0 holati: tayyor (2026-12-25)

- **O'lchov.** `prototip/5x5` papkasida `node aql-olchov.js` (taxminan 40 soniya, 36 match; boshqa son yozsa ham bo'ladi: `node aql-olchov.js 60`, ikkinchi son oqimlar soni). 2-bo'lim jadvalini chiqaradi: hozirgi, yangi, mo'ljal. Yana: bir qadam vaqti, sizning ulushingiz (o'rningizda sinov boti) va yangi aqlning hozirgisiga qarshi natijasi, xatosi bilan.
- **Ko'rish.** [5x5-3d-sinov.html](../prototip/5x5-3d-sinov.html), "Sinov sozlamalari", "Aqlni kuzatish": ikki jamoani ham kompyuter o'ynaydi. Har kimning vazifasi boshi ustida, qayerga ketayotgani uzuq chiziqda, pas yo'llari yashil (ochiq), sariq (qisman) yoki qizil (yopiq). Oddiy matchda N tugmasi shu yozuvlarni ochadi.
- **Eski/yangi.** Shu sozlamada "Hozirgi / Yangi" tanlovi, kuzatuvda B tugmasi: o'sha match boshqa aql bilan boshidan ketadi. Yangisi hozircha bo'sh, shuning uchun farqi yo'q.
- **Tekshirildi.** 2D qoidalar bitigacha, 3D 9/9. Bo'sh yangi aql bilan matchlar aynan bir xil. To'rtta ulanish joyi ikkala jamoada ham chaqiriladi. Yozuvlar yoqilganda FPS o'zgarmadi (73,7 va 73,3). Karyera sahifasiga kuzatuv qo'shilmagan.
- **Boshlang'ich "siz" raqamlari** (18 match, sinov boti): to'pga 40,1 marta teginish, jamoa gollarining 79% ida hissa. Keyingi bosqichlarda shulardan kamaymasligi kerak.
- **Eslatma.** 36 matchda gol soni ±0,7 ga tebranadi (taxminiy), 4,6 mo'ljalning pastki chetida. Gol bo'yicha qaror qilinadigan bosqichda match soni ko'paytiriladi.

### A1 holati: yozildi, bitta mo'ljalga yetmadi (2026-12-26)

**Nima o'zgardi.** To'p jamoada bo'lganda sheriklar endi birga harakat qiladi. Kod `prototip/5x5/aql.js` da, `sim.js` da faqat bitta tayyor hisob (`cover`) tashqariga ochildi.

- **Maydon xaritasi.** 308 katakning har biriga ikki jamoadan kim necha soniyada yetishi. Yugurish nishoni shundan tanlanadi.
- **Jamoa fikri.** Holat (qurish, hujum, yakunlash, qarshi hujum) va vazifalar taqsimoti. Xavfsiz yordam deyarli doim band (vaqtning 99,7%).
- **Bir qadam oldinni ko'rish.** Har sherik 0,2 soniyada bir marta bir nechta yo'lni 1,2 soniya oldinga "o'ynab ko'radi": qo'riqchisi qanday kelishini ham hisoblab, pas yo'li eng ochiq bo'ladiganini tanlaydi. Qo'riqchini avval bir tomonga tortib, keyin boshqa tomonga chiqish shundan paydo bo'ladi.
- **9 harakat.** Hammasi matchda uchraydi. Bir jamoa bir matchda o'rtacha (taxminiy): orqaga kirish 16, almashish 8, devor 6, uchinchi odam 4, joy ochish 3, uzoq ustun 2 marta. Kenglik, ustun va xavfsiz yordam doimiy vazifa.
- **Siz bilan.** Sheriklar sizning joyingizga va yugurish yo'lingizga kirmaydi. Siz ochiq tursangiz, pas uchun siz bilan talashmaydi.

**Raqamlar** (`node aql-olchov.js 60`, 60 match, ikkala ustun bir xil matchlarda):

| O'lchov | Hozirgi aql | Yangi aql | A1 mo'ljali | |
|---|---|---|---|---|
| Birorta ham ochiq sherik yo'q | 48% | 32% | 25% dan ko'p emas | **Yetmadi** |
| Nishonning sakrashi, soniyada | 0,95 | 0,26 | 0,3 dan ko'p emas | Yetdi |
| Orqaga pas | 34% | 32% | 36% dan oshmasin | Yetdi |
| Pas aniqligi | 70% | 74% | | |
| Aniq pas, daqiqada | 6,7 | 7,7 | | |
| Oldinga tez yugurayotgan sherik | 17% | 22% | | |
| Gol, ikki jamoa (200 match) | 4,1 | 4,3 | 4,5–6 | Chegaradan 0,2 past |
| Zarba, ikki jamoa (200 match) | 16,5 | 16,9 | 12–16 | Chegaradan sal yuqori |
| Bir hisob qadami, o'rtacha | 0,04 ms | 0,11 ms | +0,2 dan kam | Yetdi |
| Eng og'ir qadam (mingtadan biri) | 0,3 ms | 1,2 ms | 3 dan kam | Yetdi |
| Sizning teginishingiz (220 match) | 37,9 | 37,4 | kamaymasin | Farqi xato ichida (±1,7) |
| Gollardagi hissangiz (220 match) | 74% | 75% | kamaymasin | Yetdi |

**Gol va zarba.** Jadval yangi darvozabon qoidalari bilan o'lchangan (to'p gavdasiga tegsa qaytadi, darvozabon oldinga chiqadi). Shu sabab hozirgi aqlning goli ham 4,6 dan 4,1 ga tushgan. Avvalgi darvozabon bilan yangi aql 4,9 gol beradi (100 match, ±0,4). Golni mo'ljalga qaytarish hali qilinmadi, A2 da zarba qarori bilan birga sozlanadi.

**Nega 25% ga yetmadi.** 100 dan ortiq sozlama sinaldi, 25–28% gacha tushirsa bo'ladi, lekin unda devor, uchinchi odam va almashish deyarli yo'qoladi (bir matchda 1 tadan). To'pli odam sekin yurganda ochiq sheriksiz vaqt 27%, tez olib yugurganda esa 42%: sherik ham yugurishi kerak, qo'riqchisi yonida keladi. Hozirgi to'pli qaror ko'p olib yuradi va kech pas beradi. Buni A2 o'zgartiradi, shuning uchun 25% A2 oxirida qayta o'lchanadi.

**Rejadan farqi.** Xavfsiz yordam to'p ortida 45° da emas, yon tomonda turadi. Hozirgi to'pli qaror orqadagi ochiq odamga ko'p pas beradi: 45° da turganda orqaga pas 47% gacha chiqdi. A2 da burchak qayta ko'riladi.

**12 ta tayyor sahna.** `node aql-sahna.js` (taxminan 10 soniya). Har birida odamlar oldindan qo'yib chiqiladi, nima kutilishi yozilgan. Tekshiruv faqat maydondagi holatga qaraydi, shuning uchun ikki aqlni bir xil baholaydi. 60 takrordan:

| Sahna | Hozirgi | Yangi | Kerak |
|---|---|---|---|
| Devor | 70% | 100% | 70% |
| Orqaga kirish | 45% | 89% | 70% |
| Uchinchi odam | 0% | 77% | 70% |
| Ustun | 32% | 78% | 70% |
| Almashish | 0% | 80% | 60% |
| Joy ochish | 100% | 93% | 60% |
| Uzoq ustun | 100% | 100% | 70% |
| Kenglik | 100% | 96% | 80% |
| Xavfsiz yordam | 36% | 82% | 75% |
| Ikki kishi bitta himoyachiga qarshi | 3% | 78% | 75% |
| Bosuvchi aldandi | 25% | 78% | 75% |
| Siz orqaga kirdingiz | 0% | 96% | 75% |

Kutilgan natijalar oldindan yozildi, lekin birinchi natijadan keyin beshta sahnaning sharti yoki vaqti yumshatildi: Devor, Orqaga kirish, Uchinchi odam, Ikki kishi bitta himoyachiga qarshi, Bosuvchi aldandi. Dastlabki shartlar odam tezligiga sig'masdi (masalan, 1,4 soniyada joyidan turib qo'riqchidan o'tib ketish) yoki himoyaning to'g'ri javobini xato deb hisoblardi. Devor va Ustun sahnalarida raqib pas chizig'ining o'zida turgani uchun joyi ham surildi. Yumshatilgan shartlar hozirgi aqlga ham bir xil qo'llanadi.

**Tekshirildi.** 2D qoidalar bitigacha bir xil. 3D qoidalar faqat A1 o'zgarishi bilan 9/9. Darvozabon qoidalari ataylab o'zgargani uchun eski asos bilan endi mos kelmaydi, keyingi solishtirish 2026-12-26 dagi `sim.js` bilan qilinadi. Bo'sh aql matchni o'zgartirmaydi, yangi aql bir xil urug'da bir xil match beradi, sizga vazifa bermaydi. Sinov sahifasida xato yo'q, FPS bir xil: yangi aql 68,5, hozirgisi 68,7.

**Ko'rish.** [5x5-3d-sinov.html](../prototip/5x5-3d-sinov.html), "Sinov sozlamalari", "Yangi", keyin "Aqlni kuzatish" yoki oddiy match. Karyerada yangi aql hali yoqilmagan.

**Qolgani.** Ochiq sheriksiz vaqt 32% dan 25% ga va gol 4,3 dan 4,5 ga (ikkalasi A2 da), sizning bahongiz, keyin karyerada yoqish.

### A2 holati: yozildi, uchta asosiy mo'ljal bajarildi (2026-12-26)

**Nima o'zgardi.** To'pli odam endi "sherigim ochiqmi?" deb emas, "u to'pni olgach nima bo'ladi?" deb hal qiladi. Kod `prototip/5x5/aql.js` da. `sim.js` da bitta ulanish joyi (`ega`) ochildi, tayyor hisoblar tashqariga berildi.

- **Bir xil o'lchov.** Zarba, pas va olib yurish bitta birlikda solishtiriladi: shundan keyin 10 soniyada gol urish ehtimolidan gol yeyish ehtimoli ayiriladi. Og'irliklar kompyuter o'ynagan matchlardan hisoblandi (taxminan 6 700 pas va 30 000 holat).
- **Pas.** Har sherikka uch xil pas ko'riladi: oyog'iga, oldiga, uzoqroq oldiga. Har birining yetib borish ehtimoli hisoblanadi. Burchakdagi ochiq odam arzon, darvoza oldidagi yarim ochiq odam qimmat.
- **Bir teginishda.** To'p kelayotganda qaror tayyor bo'ladi. Ishonchi yetarli bo'lsa, to'pni to'xtatmay uzatadi yoki uradi, bosim ostida ko'proq. Aniqligi oddiy pasdan past, har safar ham ulgurmaydi (o'rta darajada 80%).
- **Olib yurish.** Bosim bo'lmasa sekin yuradi va sheriklariga pas yo'li ochiladigan tomonga siljiydi. Yo'nalishini sezilarli foyda bo'lmasa almashtirmaydi.
- **Siz bilan.** So'ramasangiz, zarba joyidan yoki bosim yo'q paytda sizga orqaga pas bermaydi. Yakkama-yakka chiqqan sherik o'zi uradi, faqat ancha yaxshi joydagi odamga beradi. So'raganingizda yo'l yopiq bo'lsa kutadi, ochilganingizda beradi, ustingizdan oshirib bermaydi (shu kungi yangi qoida bilan bir xil).

**Raqamlar** (`node aql-olchov.js 60`). Shu kuni o'yinga yangi qoidalar qo'shildi (chiziq yonida siquv, yo'l yopiq bo'lsa pas kutadi), shuning uchun hozirgi aql ustuni ham A1 dagidan farq qiladi:

| O'lchov | Hozirgi aql | Yangi aql | Mo'ljal | |
|---|---|---|---|---|
| Pas aniqligi | 71% | 81% | 80% dan kam emas | Yetdi |
| Bir teginishda pas | 0% | 14% | 12–18% | Yetdi |
| Uch va undan ko'p qabulli hujum | 27% | 48% | 40% dan kam emas | Yetdi |
| Gol, ikki jamoa (120 match) | 4,2 | 5,8 | 4,5–6 | Yetdi |
| Orqaga pas | 36% | 23% | 25% dan kam | Yetdi |
| Nishonning sakrashi, soniyada | 1,02 | 0,23 | 0,3 dan ko'p emas | Yetdi |
| Birorta ham ochiq sherik yo'q | 42% | 29% | 25% dan ko'p emas | **Yetmadi** |
| Zarba, ikki jamoa (120 match) | 17,1 | 17,0 | 12–16 | **1 ta ko'p** |
| Bir jamoaning aniq pasi, daqiqada | 7,0 | 13,3 | 7–9 | **Mo'ljaldan tez** |
| Bir hisob qadami, o'rtacha | 0,06 ms | 0,15 ms | +0,2 dan kam | Yetdi |
| Eng og'ir qadam (mingtadan biri) | 1,1 ms | 2,7 ms | 3 dan kam | Yetdi, chegaraga yaqin |
| Sizning teginishingiz (100 match) | 34,4 | 38,1 | kamaymasin | Yetdi |
| Gol va assistingiz, bir matchda (100 match) | 1,8 | 2,3 | kamaymasin | Yetdi |
| Jamoa gollaridagi hissangiz (100 match) | 72% | 67% | kamaymasin | **5% past**, farqi xato ichida (±7%) |

Yangi aql hozirgisiga qarshi 60 matchda o'rtacha 3,4:1,9 yutadi.

**Hissa nega past.** Siz bir matchda avvalgidan ko'p gol va assist qilasiz, lekin sheriklar ham o'zi ko'proq uradi: jamoangiz 2,5 emas, 3,4 gol uradi. Raqib ham kuchaydi: 2,6 emas, 3,0 gol uradi.

**Tezlik haqida.** Haqiqiy futzalda daqiqada 5,3–10,7 pas, bizda 13,3. To'p juda tez yurgandek tuyulsa, birinchi qarorgacha bo'lgan vaqt (`t0`) uzaytiriladi. Bunda bir teginishda pas ham kamayadi: sinovda 0,1–0,15 soniya qo'shilganda pas daqiqada 1–2 taga kamaydi, bir teginish 9–14% ga tushdi (har biri 14 match). Buni sizning bahongizdan keyin hal qilish to'g'ri.

**45° yordam.** Qayta sinaldi: ochiq sheriksiz vaqt 1–3% ga kamaydi, orqaga pas esa 23% dan 28–35% ga chiqdi (chiziq yonidagi yangi qoidadan oldin, har biri 14 match). Shuning uchun yordamchi yon tomonda qoldi.

**Chiziq yonida.** To'pli odam chiziqqa qisilganda 9 m ichida o'rtacha 1,4 sherik bor (hozirgi aqlda 0,8), to'p 38% emas, 31% holatda yo'qotiladi (14 match).

**8 ta yangi sahna.** `node aql-sahna.js`, endi 20 ta. Yangilarida to'pli odam o'zi hal qiladi. 60 takrordan:

| Sahna | Hozirgi | Yangi | Kerak |
|---|---|---|---|
| Devor qaytadi | 0% | 61% | 60% |
| Bir teginishda pas | 0% | 68% | 60% |
| Yakkama-yakka | 100% | 100% | 90% |
| So'ralmagan orqaga pas yo'q | 62% | 100% | 90% |
| Ochiq, lekin foydasiz | 45% | 78% | 70% |
| Bosimdan chiqish | 72% | 72% | 70% |
| Bo'sh yo'l | 97% | 87% | 80% |
| Siz to'p so'radingiz | 100% | 100% | 80% |

A1 dagi 12 sahna ham o'tadi (73–100%). Kutilgan natijalar oldindan yozildi, lekin birinchi natijadan keyin to'rtta sahna o'zgardi. "Devor qaytadi", "Bir teginishda pas" va "Siz to'p so'radingiz" da odamlarning joyi surildi: boshida yozilgan holat (masalan, "siz ochiqsiz") maydonda chiqmayotgan edi. "Ochiq, lekin foydasiz" da joylar bilan birga shart ham yumshatildi: avval "birinchi pas darvoza oldidagiga" edi, endi "burchakdagiga bermaydi". "Devor qaytadi" va "Bosimdan chiqish" chegaradan zo'rg'a o'tadi.

**Tekshirildi.** 2D qoidalar bitigacha bir xil. 3D qoidalar 9/9 (shu kungi yangi qoidalar o'chirilganda). Ulanish tekshiruvi 62/62: yangi aql bir xil urug'da bir xil match beradi, yo'l yopiq bo'lsa sizga pas bermaydi. Sinov sahifasida menyu, match, tanaffus va kuzatuv xatosiz ishladi, FPS bir xil: yangi aql 75, hozirgisi 72–74 (monitor chegarasi 75).

**Ko'rish.** [5x5-3d-sinov.html](../prototip/5x5-3d-sinov.html), "Sinov sozlamalari", "Yangi", keyin "Aqlni kuzatish" yoki oddiy match. Kuzatuvda "Bir teginishda pas" va "Bir teginishda zarba" yozuvlari chiqadi. Karyerada yangi aql hali yoqilmagan.

**Qolgani.** Sizning bahongiz. Ochiq sheriksiz vaqt (29%), zarba soni va pas tezligi A3 dan keyin qayta o'lchanadi, chunki yangi himoya uchalasini ham o'zgartiradi.

### A3 holati: yozildi, ikkita mo'ljalga yetmadi (2026-12-26)

**Nima o'zgardi.** Himoyachilar endi yakka-yakka emas, to'rt vazifa bilan ishlaydi. Kod `prototip/5x5/aql.js`, "Himoya" bo'limi (`HIM` sonlari, `himoyaJamoa`, `bosish`). `sim.js` da faqat ikkita tayyor hisob (`hamla`, `tackle`) tashqariga ochildi.

- **Bosadi.** To'pli odamning oldida turadi, markaz tomonni yopib, chetga haydaydi. To'pga faqat belgi bo'lganda tashlanadi: to'p oyoqdan uzildi, orqasi bilan qabul qildi, uzoq ushladi, darvozaga yaqin. Ortida qoplovchi bo'lmasa shoshmaydi.
- **Qoplaydi.** Bosuvchining ortida turadi. U aldansa, oldinga shu chiqadi.
- **Pas yo'lini to'sadi.** Yaqin xavfli sherikka boradigan yo'lda turadi.
- **Muvozanat.** Eng chuqur yoki uzoq tomondagi raqibni, ko'pincha uzoq ustunni yopadi.
- **Almashish.** Vazifalar har 0,2 soniyada kim qayerga tez yetishiga qarab taqsimlanadi. Bosuvchi aldansa, hammasi bir payt siljiydi.
- **Siz bilan.** Siz to'pga borsangiz, sherik ortingizni yopadi va yoningizga yopishmaydi. Turib qolsangiz, bosishni sherik oladi. Sizga "ortini yoping" vazifasi tushsa, ekranda shunday yoziladi.
- **Chiziq yonida.** Siz so'ragan siquv qoidasi (ikki kishi to'pda, qolganlari yaqin sheriklarda) o'z joyida.

**Raqamlar** (`node aql-olchov.js 36 4`, 36 match):

| O'lchov | Hozirgi aql | Yangi aql | Mo'ljal | |
|---|---|---|---|---|
| To'p bilan darvoza orasidagi himoyachi | 2,1 | 2,6 | 2,8 dan kam emas | **Yetmadi** |
| Gol, ikki jamoa | 4,3 | 3,9 (alohida 56 matchda 4,25) | 4,5–6 | **Yetmadi** |
| Zarba, ikki jamoa | 17,6 | 14,6 | 12–16 | Yetdi |
| Birorta ham ochiq sherik yo'q | 41% | 26% | 25% dan ko'p emas | 1% yetmadi (A2 da 29% edi) |
| Pas aniqligi | 71% | 81% | 80% dan kam emas | Yetdi |
| Orqaga pas | 36% | 22% | 25% dan kam | Yetdi |
| Bir teginishda pas | 0% | 12% | 12–18% | Yetdi |
| Uchlik zanjir | 25% | 44% | 40% dan kam emas | Yetdi |
| Bir hisob qadami, o'rtacha | 0,06 ms | 0,16 ms | +0,2 dan kam | Yetdi |
| Eng og'ir qadam (mingtadan biri) | 1,3 ms | 2,7 ms | 3 dan kam | Yetdi |
| Sizning teginishingiz (18 match) | 33,4 | 33,9 | kamaymasin | Yetdi |
| Jamoa gollaridagi hissangiz (18 match) | 61% | 56% | kamaymasin | Farqi xato ichida, 100+ matchda qayta o'lchanadi |

Yangi aql hozirgisini 36 matchda o'rtacha 3,1:1,2 yutadi (A2 da 3,4:1,9 edi).

**2,8 ga nega yetmadi.** Eng katta o'zgarish kerakli joyda bo'ldi: to'p darvozamizga yaqinlashganda (10 match) orada 1,0 emas, 1,9 himoyachi bor. Maydon o'rtasida 3,0. O'rtachani to'p endigina yo'qotilgan soniyalar va chiziq yonidagi siquv tushiradi. Birinchisi A4 ning (o'tish) ishi.

**Gol nega kam.** 957 match har xil sonlar bilan o'ynaldi: himoyani bo'shashtirish golni deyarli qaytarmaydi, zarba va dribling qarori qaytaradi. Shuning uchun A2 dagi sakkizta son yangilandi. Qolgan yarim golni A4 dagi qarshi hujum berishi kerak: hozir gollarning atigi 8% i undan, mo'ljal 25–35%.

**12 ta himoya sahnasi.** `node aql-sahna-himoya.js 40`, hammasi o'tadi:

| Sahna | Hozirgi | Yangi | Kerak |
|---|---|---|---|
| Bosuvchi aldandi, ikkinchisi yopadi | 3% | 100% | 75% |
| Aldangan odam qaytadi | 8% | 70% | 60% |
| Qoplovchi joyida | 0% | 100% | 75% |
| Chetga haydaydi | 0% | 100% | 70% |
| Ikki kishiga qarshi bitta | 65% | 100% | 75% |
| Uzoq ustun yopiq | 48% | 100% | 75% |
| To'p ortiga qaytish | 50% | 100% | 75% |
| Belgisiz tashlanmaydi | 25% | 90% | 75% |
| Orqasi bilan qabul | 100% | 100% | 75% |
| Yo'l to'siladi | 98% | 90% | 70% |
| Siz bosyapsiz: sherik qoplaydi | 5% | 89% | 75% |
| Siz turib qoldingiz: sherik bosadi | 31% | 100% | 75% |

Hujumning 20 sahnasidan 18 tasi o'tadi. "Devor qaytadi" 59% (kerak 60%) va "Bosimdan chiqish" 67% (kerak 70%) chegaradan sal past.

**Tekshirildi.** 2D qoidalar bitigacha bir xil, 3D 9/9, 800 karyera mavsumi xatosiz, sinov sahifasida 75 FPS va xato yo'q. Karyerada yangi aql hali yoqilmagan.

**Tekshirilmagan:** oson va qiyin darajadagi farq (qoplovchi osonda 0,8, o'rtada 0,3, qiyinda 0,1 soniya kechikadi, lekin natijaga ta'siri o'lchanmadi) va to'rt klub uslubi yangi himoya bilan.

**Qolgani.** Quyidagi yakunda.

### A3 yakuni: gol, daraja va uslub o'lchandi (2026-12-29)

**Gol.** Avval 12 ta son 325 matchda tasodifiy o'zgartirildi, keyin eng yaxshi to'plam yangi matchlarda eskisi bilan yonma-yon tekshirildi (har biri 183 match):

| O'lchov | Avval | Hozir | Mo'ljal |
|---|---|---|---|
| Gol, ikki jamoa | 4,13 ± 0,28 | 4,37 ± 0,28 | 4,5–6, **0,13 yetmadi** |
| Zarba, ikki jamoa | 14,7 | 15,3 | 12–16 |
| Bir teginishda pas | 12,2% | 12,2% | 12–18% |
| Orqaga pas | 22% | 20% | 25% dan kam |
| Pas aniqligi | 81% | 81% | 80% dan kam emas |
| To'p ortidagi himoyachi | 2,57 | 2,57 | 2,8, **yetmadi** |

- **O'zgargan sonlar** (`SOZ`): `yb` 0,055 → 0,03, `dgz` 8,2 → 9,7 (yorib kirganda necha metrdan uradi, yangi son), `yxg` 0,246 → 0,36, `zmin` 0,09 → 0,1, `pb` 0,045 → 0,038, `bb` -0,06 → -0,045.
- **Aniqligi.** +0,24 farq shu 183 matchning o'zida xato ichida, demak o'sish ehtimoli katta, lekin isbotlanmagan.
- **Zarbaning joyi va kuchi** ham sinaldi (to'rt variant, 74 tadan match): farqi tasodifdan ajralmadi, tegilmadi.
- **Nega to'xtadi.** Zarba soni chegaraga yaqin (15,3 / 16). Qolgan gol qarshi hujumdan kelishi kerak, bu A4 ning ishi: hozir gollarning 7% i undan.

**Daraja** (raqib oson yoki qiyin, siz tomon o'rtada, 32 tadan match). Gol farqi biz tomondan: oson +0,81 ± 0,68, qiyin -0,69 ± 0,69. Daraja ishlaydi. Qiyin raqib bir teginishda ko'proq o'ynaydi.

**To'rt klub uslubi** (raqib shu uslubda, 86–87 tadan match):

| Uslub | Gol, ikki jamoa | Raqib foydasiga farq | Zarba | Nimasi bilan ajraladi |
|---|---|---|---|---|
| Uslubsiz | 4,37 | 0,12 ± 0,28 | 15,3 | |
| Bosim | 5,10 ± 0,47 | 0,14 ± 0,44 | 17,6 | Ochiq o'yin, gol va zarba eng ko'p |
| Chuqur | 3,17 ± 0,36 | -0,32 ± 0,38 | 12,9 | Yopiq o'yin, gol eng kam, orqada 2,76 kishi |
| Qarshi | 4,30 ± 0,38 | 0,30 ± 0,37 | 15,1 | Oldinga o'ynaydi: orqaga pas 13% |
| Ko'cha | 4,01 ± 0,34 | 0,31 ± 0,33 | 14,9 | Raqamlarda uslubsizdan deyarli farq qilmaydi |

Kuch bo'yicha birortasi ham isbotlangan ustunlikka ega emas. Chuqur sal kuchsiz bo'lishi mumkin, Ko'cha esa yangi aqlda deyarli sezilmaydi: ikkalasi A6 da ko'riladi.

**Siz** (o'rningizda sinov boti, qanot, 48 tadan match): teginish 40,2 → 40,5, gol va assist 0,96 → 1,25 (farqi xato ichida, kamaymagani aniqroq).

**Tekshirildi.** 2D bitigacha bir xil, 3D 9/9, himoya sahnalari 12/12, hujum 18/20: "Devor qaytadi" 59% va "Bosimdan chiqish" 67%, ikkalasi avval ham shunday edi. Sinov sahifasida xato yo'q. Karyeraga tegilmadi.

**Qolgani.** Sizning bahongiz (A1, A2, A3 birga).

### A4 holati: yozildi, gol yetdi, qarshi hujum ulushi yetmadi (2026-12-29)

**Nima o'zgardi.** To'p qo'ldan qo'lga o'tgan soniyalar endi alohida o'ynaladi. Kod `prototip/5x5/aql.js`, "O'tish" bo'limi (`OTI` sonlari). `sim.js` ga tegilmadi. `T: 0` qarshi hujumni, `Tq: 0` qayta bosimni o'chiradi.

- **Sabab.** Yangi aql to'pni o'z yarmida olgach sekinlab pas o'ynardi: 3 soniyada 3,1 m siljirdi (hozirgi aql 6,3 m), 6 soniya ichida bir matchda 0,95 zarba berardi (hozirgisi 2,79).
- **Qarshi hujum.** To'p olinganda oldinda ko'pi bilan ikki raqib bo'lsa boshlanadi (eng ko'pi 6 soniya, 4 pas). Ikki sherik ikki qanotga otiladi, eng orqadagisi orqada qoladi. To'pli odam himoyachi yaqinlashguncha o'zi olib yuradi, keyin yugurayotgan sherikning oldiga beradi. Raqib qaytib ulgursa, oddiy hujumga o'tadi.
- **Qayta bosim.** To'p oldinda yo'qotilsa, 3 soniya ikki kishi siqadi, qolgan ikkisi darvoza tomonga qaytadi.
- **Siz bilan.** To'pni siz olsangiz ham sheriklar otiladi. Siz oldinda bo'lsangiz, qanotingiz bo'sh qoldiriladi.

**Raqamlar.** Uch alohida o'lchov, har safar yangi matchlar. A3: 179 match, A4: 145 match.

| O'lchov | A3 | A4 | Mo'ljal | |
|---|---|---|---|---|
| Gol, ikki jamoa | 4,36 ± 0,26 | 4,86 ± 0,34 | 4,5–6 | Yetdi |
| Qarshi hujumdan gol ulushi | 8% | 10% | 25–35% | **Yetmadi** |
| Shundan bir matchda gol | 0,35 | 0,51 | | |
| O'z yarmida olgach 6 s ichida zarba | 1,45 | 1,97 | | |
| Olgach 3 soniyada siljish | 3,5 m | 4,8 m | | |
| To'pni 5 soniyada qaytarib olish | 39% | 42% | | |
| Zarba, ikki jamoa | 15,5 | 16,4 | 12–16 | **0,4 ko'p** |
| Pas aniqligi | 81% | 80% | 80% dan kam emas | Yetdi |
| Bir teginishda pas | 12% | 14% | 12–18% | Yetdi |
| Uchlik zanjir | 45% | 42% | 40% dan kam emas | Yetdi |
| Orqaga pas | 19% | 18% | 25% dan kam | Yetdi |
| Ochiq sherik yo'q | 26% | 27% | 25% dan ko'p emas | **2% yetmadi** |
| To'p ortidagi himoyachi | 2,55 | 2,45 | 2,8 dan kam emas | **Yomonlashdi** |
| Bir hisob qadami, o'rtacha | 0,16 ms | 0,16 ms | +0,2 dan kam | Yetdi |

Yangi aql hozirgisini 58 matchda 3,74:1,19 yutadi. **Siz** (sinov boti, 94 tadan match): teginish 40,5 → 39,6 (farqi xato ichida), gol va assist 1,07 → 1,30 (xato ichida).

**25% ga nega yetmadi.** O'lchov gol to'p olingandan keyin 6 soniyada bo'lishini talab qiladi. Bir matchda 20 marta olinadi, shundan 35% ida oldinda ko'pi bilan ikki raqib bor. Hujumlarning 32% i pasda, 12% i oyoqdan uziladi. 322 matchda 19 ta son tasodifiy o'zgartirildi, birortasi ulushni keskin oshirmadi. Tez-tez hujum qilish (oldinda 4 raqib bo'lsa ham) ulushni 11% ga chiqaradi, lekin zarba 17,8 ga, zanjir 34% ga buziladi. Mo'ljalning o'zi (taxminiy edi) yaxshi himoyaga nisbatan baland bo'lishi mumkin: buni sizning bahongizdan keyin ko'rib chiqish kerak.

**Himoyachilar soni nega kamaydi.** Ikki kishi oldinda siqadi, hujumga ikki kishi otiladi: to'p yo'qotilsa, orqada kamroq odam qoladi. Yo'qotilgandan keyingi 5 soniyada yeyilgan gol bo'yicha javob aniq emas: asosiy o'lchovda 0,68 → 0,61, sinov boti bilan 0,53 → 0,73.

**9 ta o'tish sahnasi.** `node aql-sahna-otish.js 60`, hammasi o'tadi:

| Sahna | Hozirgi | Yangi | Kerak |
|---|---|---|---|
| To'p olindi: tez oldinga | 80% | 98% | 70% |
| Ikki qanotga otiladi | 0% | 90% | 70% |
| Orqada odam qoladi | 100% | 100% | 75% |
| Uch kishi bittaga qarshi | 93% | 97% | 60% |
| Yopiq bo'lsa shoshmaydi | 58% | 92% | 75% |
| Ikki kishi darrov siqadi | 60% | 100% | 70% |
| Qolganlari orqaga qaytadi | 100% | 98% | 75% |
| Keyin tinchlanadi | 2% | 85% | 70% |
| Siz to'p oldingiz: sheriklar otiladi | 0% | 93% | 70% |

Kutilgan natijalar oldindan yozildi, lekin ikkitasining vaqti natijadan keyin uzaytirildi: "Ikki qanotga otiladi" (2 → 3 soniya, avval 50–57% edi) va "Siz to'p oldingiz" (2,2 → 3 soniya, avval 50% edi). Hamma bir chiziqdan bir xil tezlikda yuguradi, to'pdan o'tib olishga 2 soniya yetmaydi. Vaqt ikkala aqlga bir xil.

**Tekshirildi.** 2D bitigacha bir xil, 3D 9/9, himoya 12/12, hujum 18/20 ("Devor qaytadi" 57%, "Bosimdan chiqish" 68%, A3 dagi ikkitasi). O'tish qismlari o'chirilsa, match A3 bilan bitigacha bir xil. Sinov sahifasida xato yo'q. Karyeraga tegilmadi.

**Daraja va klub uslublari A4 bilan** (2026-12-29, yangi matchlar). Raqib shu daraja yoki uslubda, biz o'rta va uslubsiz.

| Raqib | Match | Biz : raqib | Farq biz tomondan |
|---|---|---|---|
| Oson | 41 | 2,63 : 1,93 | +0,71 ± 0,55 |
| Qiyin | 41 | 1,88 : 2,66 | -0,78 ± 0,48 |

Daraja avvalgidek ishlaydi. Uslublar (uslubsiz 227, qolgani 226 tadan match):

| Uslub | Gol, A3 da | Gol, A4 da | Zarba | Farq biz tomondan | Raqibning qarshi hujum goli (186 match) | Nimasi bilan ajraladi |
|---|---|---|---|---|---|---|
| Uslubsiz | 4,37 | 4,78 ± 0,25 | 16,0 | -0,07 ± 0,27 | 0,26 ± 0,07 | |
| Bosim | 5,10 | 5,70 ± 0,30 | 18,6 | +0,26 ± 0,28 | 0,26 ± 0,07 | Ochiq o'yin, gol va zarba eng ko'p |
| Chuqur | 3,17 | 3,94 ± 0,24 | 13,8 | -0,01 ± 0,23 | 0,17 ± 0,06 | Yopiq o'yin, gol eng kam, zanjir uzun (46%) |
| Qarshi | 4,30 | 4,95 ± 0,24 | 16,2 | +0,11 ± 0,28 | 0,52 ± 0,10 | Qarshi hujumi ikki barobar xavfli |
| Ko'cha | 4,01 | 4,73 ± 0,24 | 15,6 | -0,14 ± 0,29 | 0,30 ± 0,08 | Deyarli ajralmaydi |

- **Kuchi teng.** Birortasi ham sezilarli ustun yoki zaif emas.
- **Qarshi** uslubi endi nomiga mos: o'zining qarshi hujum zarbasi 0,90 emas, 1,84, goli 0,26 emas, 0,52.
- **Bosim** bilan zarba 18,6: mo'ljaldan (12–16) baland, gol esa 6 ga yaqin. A6 da jilovlanadi.
- **Ko'cha** hali ham sezilmaydi. Fint va yakkama-yakkaning o'zi alohida o'lchanmadi. A6 da ko'riladi.
- **Uslubsiz A4 ning aniqroq bahosi** shu 227 matchdan: gol 4,78, zarba 16,0 (chegaraning o'zi), qarshi hujum ulushi 12%.

**Qolgani.** Sizning bahongiz (A1–A4 birga), qarshi hujum ulushining mo'ljali.

**Nega shu tartib:** himoya yaxshilansa-yu hujum o'sha qolsa, gol yo'qoladi va o'yin zerikarli bo'ladi. Shuning uchun avval hujum, keyin himoya. Ko'rish cheklovi oxirida, chunki u hamma qarorni birdan yomonlashtiradi va xatoni topish qiyinlashadi.

**Karyera bilan navbati.** Dastlabki tavsiyam A0–A3 ni K4 dan oldin qilish edi, siz avval karyerani tanladingiz: K4 va K5 yozildi, aql endi boshlandi. O'sha paytdagi sabab: K4 yangi ligalar va klublar qo'shadi, lekin ular bir xil o'ynasa, ikkinchi liga birinchisining takrori bo'ladi. 17 matchni qiziq qiladigan ham aynan raqibning aqli.

## 8. Texnik tuzilish

- Yangi fayl: `prototip/5x5/aql.js`. `sim.js` da faqat ulanish joyi ochildi: `o.aql = [biz, ular]`, har biri hozirgi aql (`null`) yoki yangisi. Shu sabab ikki jamoa har xil aql bilan o'ynab, solishtirsa bo'ladi. Yoqilmasa, match hozirgidek, bitigacha bir xil.
- **Almashadi:** `slot`, `findSpot`, `spotScore`, `markPoint`, `teamBrain` ning himoya qismi, `decide`, `jokey` ning qachon tashlanish qismi.
- **Qoladi:** to'p fizikasi, yugurish, pas yo'li hisobi (`lane`), gol ehtimoli (`xgAt`), tortib olish, fintlar, darvozabon.
- Tasodif faqat matchning o'z urug'idan olinadi: bir xil urug' bir xil match beradi, xatoni qayta ko'rish mumkin.
- **Tezlik.** Hozir bitta hisob qadami o'rtacha 0,07 ms, mingtadan bittasi 2–4 ms (to'rtta match birga hisoblanganda). Yangi aql uchun chegara: o'rtacha +0,2 ms, eng og'iri 3 ms dan oshmaydi. Xarita bir qadamda emas, 10 qadamga bo'lib hisoblanadi.
- **Harakat bilan bog'liqlik.** Bir teginishda pas uchun oyoq to'p kelishidan oldin ko'tariladi. Aniq tegish kodi buni allaqachon oldindan biladi (`rejaTeg`), unga yangi turdagi tegish qo'shiladi.

**Nega neyron tarmoq emas?** U millionlab match o'rgatishni talab qiladi, sababini tushuntirmaydi va sizning "bu joyi noto'g'ri" degan izohingizni to'g'ridan-to'g'ri tuzatib bo'lmaydi. Bu yerdagi usulda har qarorning sababi yozib turiladi. Keyinchalik sonlarni kompyuterga o'z-o'ziga qarshi o'ynatib sozlatish mumkin, bu A7 da ko'riladi.

## 9. Tekshirish

Har bosqichda uch xil tekshiruv:

1. **Raqam:** 2-bo'lim jadvali, 30 tadan ko'p matchda, eski va yangi yonma-yon.
2. **Vaziyat:** 20 ta tayyor sahna (masalan, "ikki kishi bitta himoyachiga qarshi", "bosuvchi aldandi", "siz orqaga kirdingiz"). Har birida nima bo'lishi kerakligi oldindan yozilgan.
3. **Siz:** 2 ta match va hisobot. Raqam yaxshi, lekin sizga yoqmasa, bosqich tugamagan hisoblanadi.

Buzilmasligi kerak: 2D qoidalar bitigacha, 3D qoidalar 9/9 (yangi aql o'chiq holda), butun mavsum xatosiz, FPS.

## 10. Xavflar

| Xavf | Chorasi |
|---|---|
| Himoya kuchayib, gol urib bo'lmay qoladi | Gol soni har bosqichda 4,5–6 oralig'ida ushlanadi |
| Sheriklar shunchalik yaxshiki, siz keraksiz bo'lasiz | Sizning to'pga tegishingiz va golga hissangiz alohida o'lchanadi, hozirgidan kamaymaydi |
| Hamma bir payt oldinga yuguradi | Xavfsiz yordam vazifasi doim band |
| Raqib "hammasini biladigan" ko'rinadi | Ko'rish cheklovi, odat o'rganishdan keyin ham 20–30% xato |
| Karyera natijalari siljiydi | Siz o'ynamagan matchlar formulasi A7 da qayta moslanadi |
| Harakat yetishmaydi (masalan, orqasi bilan to'p ushlash) | Anderson Rohr to'plamidan olinadi, u kelmasa hozirgi usulda yasaladi |

## 11. Bu rejaga kirmaydi

11×11 aqli, onlayn o'yin, siz taktika chizadigan ekran, ofsayd (5×5 da yo'q), sakkizta klubning har bir futbolchisiga alohida xarakter (faqat raqobatchingizga).

## 12. Sizdan kerak bo'ladigan qarorlar

1. ~~Navbat~~: hal bo'ldi, avval karyera (K4, K5), keyin aql.
2. **Odat o'rganish** (A6): raqib sizni o'rganib, yo'lingizni yopsinmi? Tavsiyam: o'rta va qiyinda ha, osonda yo'q.
3. **Sherik gapi:** hozirgidek yozuvda qoladimi? Tavsiyam: ha.

## 13. Manba bo'lgan o'yinlardan bitta saboq

EA o'zining FC 27 sida himoyachilar to'pga **o'zi tashlanishini kamaytirdi**: ular joy egallashga va yordamga ko'proq tayanadi. Biz ham A3 da shu yo'ldan boramiz: aqlli himoya ko'p tashlanish emas, to'g'ri turishdir.

## 14. Raqamlar qayerdan

- Hozirgi holat: `aql-olchov.js`, 36 match, `sim.js` 2026-12-25 holatida. Oson/o'rta/qiyin tezlik o'lchovi 24 matchda.
- Haqiqiy futzal: Dogramaci, Watsford, Murphy, [Activity Profile Differences Between Sub-elite Futsal Teams](https://opus.lib.uts.edu.au/bitstream/10453/137965/1/Dogramaci%20et%20al%202015%20IJES%20Activity%20Profile%20Differences%20in%20Futsal.pdf). Aniq pas, daqiqada: Braziliya 10,7, Ispaniya 8,68, Avstraliya 5,31. Undagi sonlardan aniqlik 87–93% chiqadi. Bizniki pastroq qoladi, chunki maydon va match kichikroq, kurash ko'proq.
- Ikkita pas yo'li tamoyili va aylanishlar: [Total Football Analysis](https://totalfootballanalysis.com/article/futsal-using-principles-to-coach-rotations-in-football-tactics-analysis).
- Himoyachilar haqida: [EA FC 27 Gameplay Deep Dive](https://www.ea.com/games/ea-sports-fc/fc-27/news/pitch-notes-fc27-gameplay-deep-dive).
- Maydon xaritasi g'oyasi (pitch control): [Friends of Tracking, ochiq kod](https://www.github.com/Friends-of-Tracking-Data-FoTD/LaurieOnTracking/blob/master/Metrica_PitchControl.py). Kod ko'chirilmaydi, g'oya olinadi.
