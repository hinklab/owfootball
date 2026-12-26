# 5×5 karyera rejasi

Sana: 2026-12-25. Umumiy dizayn: [1-oyin-dizayni.md](1-oyin-dizayni.md), texnik reja: [2-texnik-reja.md](2-texnik-reja.md), raqib va sheriklar aqli: [4-aql-rejasi.md](4-aql-rejasi.md).

5×5 gameplay sifatini siz 2026-12-25 da ma'qulladingiz. Keyingi ish: shu match atrofida kichik, lekin to'liq karyera. **K1–K5 yozildi** (mavsum skeleti, ko'nikma va mashg'ulot, odamlar va pul, yuqori ligalar, sayqal): `prototip/karyera.html`, holati 11-bo'limda. K5 ning tugash shartini faqat siz ayta olasiz: ikkinchi mavsumni o'zingiz boshlaysizmi?

## 1. Bir qarashda

Siz 16 yoshli bolasiz. Otangiz boshqargan mahalla maydonini buzib, o'rniga bino qurmoqchi. Siz mahalla jamoasiga oltinchi maydon o'yinchisi bo'lib kirasiz: birinchi matchda zaxiradasiz. Birinchi mavsumning savoli ikkita: **asosiy tarkibga kira olasizmi va maydon saqlanib qoladimi?**

| | |
|---|---|
| Bitta hafta | 2–3 daqiqa hayot + 5 daqiqa match |
| Bitta mavsum | 18 hafta, 17 tagacha match, taxminan 2 soat |
| Ligalar | Mahalla → Shahar → Respublika, har birida 8 klub |
| Siz boshqaradigan odam | Doim bitta futbolchi, zaxirada ham, maydonda ham |

**Maqsad mezoni:** siz mavsumni tugatib, ikkinchisini o'zingiz boshlaysiz.

## 2. Hafta

| Kun | Nima bo'ladi |
|---|---|
| Dushanba | Dam. Match oqibatlari: xabarlar, jadval, murabbiy fikri |
| Seshanba, payshanba | Jamoa mashg'uloti (energiya −20) |
| Chorshanba, juma, shanba | **Sizning tanlovingiz**, har kuni bittadan ish |
| Yakshanba | Match (energiya taxminan −50) |

Bo'sh kunda qilinadigan ishlar:

| Ish | Energiya | Beradi |
|---|---|---|
| Shaxsiy mashg'ulot | −14 | Tanlangan ko'nikma |
| Ko'cha o'yini | −18 | Uslub ochkosi, ozroq dribling, tanishlar |
| Ish (novvoyxonada) | −10 | 120 ming so'm |
| Jamoadoshlar yoki oila | −6 | Munosabat, kayfiyat |
| Raqibni o'rganish | −6 | Keyingi match uchun bitta maslahat (masalan, "ularning o'ng himoyachisi tez aldanadi") |
| Dam | 0 | Qo'shimcha tiklanish |

**Tanlov haqiqiy bo'lishi uchun** uyqu tiklanishi haftada qanday ishlashini hisoblab ko'rdim. Umumiy dizayndagi 45% bu yerda juda saxiy chiqdi: qanday yashasangiz ham matchga tetik borasiz. Shuning uchun 30% olinadi:

| Hafta | Match kuni energiya | Matchdagi kuch zaxirasi |
|---|---|---|
| Uch kun dam | 91 | 95 |
| Ikki mashg'ulot, bir dam | 79 | 87 |
| Uch mashg'ulot | 63 | 78 |
| Mashg'ulot va ikki ko'cha o'yini | 57 | 74 |

Kuch zaxirasi formulasi (40 + 0,6 × energiya) matchda hozir ham ishlayapti.

## 3. Mavsum

- 1 hafta tayyorgarlik, 14 tur liga (8 klub, uyda va safarda), 3 bosqichli **Mahalla kubogi**.
- Birinchi ikki o'rin yuqori ligaga chiqadi. Hisobda chempionga taxminan 28, ikkinchi o'ringa 24–25 ochko kerak bo'ldi (42 dan).
- Kubok maydon taqdiriga bog'liq: finalga chiqsangiz, mahalla maydonni himoya qilish uchun ovoz yig'adi.
- Siz o'ynamagan matchlar darhol hisoblanadi. O'yinimizda AI o'ziga qarshi o'ynaganda jamoa boshiga o'rtacha 2,4 gol uradi. Hisoblash usuli shu songa moslanadi, shunda ikki xil dunyo sezilmaydi:

| Kuch farqi (uy jamoasi foydasiga) | G'alaba | Durang | Mag'lubiyat | Jami gol |
|---|---|---|---|---|
| 0 | 46% | 18% | 36% | 4,8 |
| 10 | 59% | 17% | 24% | 4,9 |
| 20 | 71% | 14% | 15% | 5,1 |

## 4. Futbolchi

### 4.1 Oltita ko'nikma

Umumiy dizaynda 12 ta. 5×5 uchun oltitasi yetadi. Qoida: matchda sezilmaydigan ko'nikma qo'shilmaydi.

| Ko'nikma | Matchda nimani o'zgartiradi |
|---|---|
| Zarba | Zarbaning og'ishi |
| Pas | Pas aniqligi va kuchi |
| Dribling | To'p oyoqdan qancha uzoqlashishi, raqibning aldanishi |
| Tezlik | Eng yuqori tezlik va tezlanish |
| Chidamlilik | Sprint davomiyligi, match oxiridagi pasayish |
| Himoya | To'pni tortib olish ehtimoli va vaqti |

60 daraja sinov sahifasidagi ma'qullangan his bilan bir xil. Karyerada 45 dan boshlaysiz, mahalla ligasining o'rtachasi 47, shahar ligasida 58, respublikada 70 atrofida bo'ladi.

### 4.2 O'sish

Potentsialga qancha yaqin bo'lsangiz, o'sish shuncha sekin. Birinchi mavsum oxirida (boshlanishi 45, potentsial 80):

| O'yinchi | Hamma ko'nikma teng | Bittasiga e'tibor |
|---|---|---|
| Haftada 1 mashg'ulot, sust | 48 | 54 |
| Haftada 2 mashg'ulot | 51 | 65 |
| Haftada 3 mashg'ulot, a'lo bajarilgan | 55 | 73 |

Bittasiga berilish kuchli chiqadi, lekin qolganlari orqada qoladi. Ko'nikma har kuni tushib ketmaydi.

### 4.3 Mashg'ulot: beshta qisqa sinov

Har biri 40–60 soniya, tayyor match dvijogida: **nishonga zarba**, **pas darvozachalari**, **konuslar orasidan dribling**, **1×1 himoya**, **sprint va burilish**. Natijangiz o'sishga ta'sir qiladi (0,6–1,3 barobar). Zeriksangiz, avtomatga topshirasiz: 80% natija.

### 4.4 Usullar

Hamma fint birinchi kundan ishlaydi, hech narsa qulflanmaydi. Uslub ochkolari har usulni 1-darajadan 3-darajagacha ko'taradi: raqib shu usulga ko'proq aldanadi. Shunda ko'cha o'yini match uchun foydali bo'ladi va siz o'rgangan narsa tortib olinmaydi.

## 5. Tarkib va zaxira

`tanlov bali = 0,40 × forma + 0,30 × mahorat + 0,15 × ishonch + 0,15 × mashg'ulot`

Sizniki va raqobatchingizniki ekranda yonma-yon turadi, har bandi ko'rinadi. Hisobga ko'ra birinchi marta asosiy tarkibga chiqish:

| O'yinchi | Birinchi marta | Mavsumda asosiy tarkib |
|---|---|---|
| A'lo | 3-tur | 90% |
| Oddiy | 6-tur | 57% |
| Kuchsiz o'ynagan | Raqobatda yutmaydi | 0% |

Oxirgi qator uchun ikkita himoya kerak:

- 5×5 da almashtirish cheklanmagan. **Zaxirada boshlasangiz ham har matchda maydonga tushasiz**, eng kechi tanaffusda. Ungacha o'yin tez ko'rsatiladi.
- Raqobatchi ham charchaydi: taxminan har beshinchi turda o'rnini sizga bo'shatadi.

## 6. Match karyera ichida

- **Raqib kuchi** klub ko'nikmalaridan keladi, sozlamadan emas. Oson, o'rta va qiyin faqat sizga beriladigan yordamni o'zgartiradi (mo'ljal, to'pga yetish).
- **Raqib uslubi** to'rt xil: bosim, chuqur himoya, tez qarshi hujum, yakkama-yakka ustalari.
- **Murabbiy topshirig'i:** hozir 3 xil, 8 taga yetkaziladi.
- **Jamoa munosabati** pas kelishiga ta'sir qiladi. Bu matchda hozir ham bor, faqat sozlamadan emas, munosabatdan olinadi.
- **Klub formalari:** ranglar o'yin ichida almashadi, yangi tekstura kerak emas.

### Reyting qayta sozlanadi

Hozirgi baholash karyeraga yaramaydi: sinov o'yinchilarida matchlarning 29–46 foizi 10,0 bilan tugadi, sizda ham kamida uch marta 10,0 chiqqan. Unda "yaxshi" va "zo'r" match farqlanmaydi. Yangi og'irliklar 28 ta matchlik sinovda:

| | Hozir | Yangi |
|---|---|---|
| Gol / golli pas | +1,0 / +0,7 | +0,6 / +0,4 |
| Boshqa yaxshi harakatlar | to'liq | yarmi |
| G'alaba / mag'lubiyat | hisobga olinmaydi | ±0,2 |
| Oddiy o'yinchi, o'rtacha | 8,5 | 7,0 |
| Kuchli o'yinchi, o'rtacha | 9,6 | 8,4 |

## 7. Odamlar va voqealar

Birinchi mavsumda **30 ta voqea** kerak. Haftasiga taxminan 1,2 ta chiqsa, bir mavsumda takrorlanmaydi. Har birida kamida ikkita ma'noli javob bor, oqibati darhol yoki keyinroq keladi.

| Kim | Birinchi mavsumdagi o'rni |
|---|---|
| Ota | Maydon hikoyasi. Undan boshlanadi, kubok finalida hal bo'ladi |
| Murabbiy | Ishonch, topshiriq, zaxira haqida ochiq gap |
| Raqobatchi | O'rningizga da'vogar tengdosh. Do'st ham, dushman ham bo'lishi mumkin |
| Jamoadoshlar | Munosabat yaxshi bo'lsa, pas ko'proq keladi |
| Skaut | Mavsum ikkinchi yarmidan ko'rinadi, aniq raqam emas, fikr aytadi |

Voqealar oldingi tanlovingizni eslaydi.

## 8. Pul va shartnoma

Valyuta so'm. Raqamlar boshlang'ich qiymat, o'ynab ko'rib sozlanadi.

| Daromad | Ming so'm | Xarid | Ming so'm | Foydasi |
|---|---|---|---|---|
| Haftalik | 150 | Yaxshi butsi | 900 | Zarba yoki tezlikka kichik qo'shimcha |
| G'alaba | 200 | Massaj | 200 | Bir hafta energiya tezroq tiklanadi |
| Gol | 50 | Shaxsiy murabbiy, 4 hafta | 1 200 | Avtomat mashg'ulot 80% emas, 95% |
| Kubok | 500 (final), 1 500 (g'olib) | Maydon himoyasiga yordam | 500, qayta olsa bo'ladi | Maydon tarafdorlari ko'payadi |

Bir mavsumda taxminan 3,8–6,7 mln so'm yig'iladi. Hammasiga yetmaydi, tanlashga to'g'ri keladi.

Mavsum oxirida 1–3 ta taklif keladi: qolish, yuqori liga yoki kuchli klub zaxirasi. Shartnomada uch band bor: haq, muddat, va'da qilingan o'yin vaqti. Va'da buzilsa, ketishga asos bo'ladi.

## 9. Ekranlar

Orqa fonda jonli maydon va o'z futbolchingiz, pastda maydon chetidagi reklama taxtasiga o'xshash menyu. Oltita bo'lim: Hafta, Jamoa (tarkib va tanlov bali), Jadval, Xabarlar, Do'kon, Men. Har ekranda bitta asosiy tugma bor va u doim keyingi ishga olib boradi.

## 10. Texnik tuzilish

```
prototip/karyera/
  core.js       taqvim, liga, tarkib, energiya, o'sish, voqealar. Grafikasiz
  malumot.js    klublar (kuch, uslub, forma), ismlar, mashg'ulot, usul, narx jadvallari
  voqealar.js   45 voqea: matn, javoblar, oqibatlar
  sinovlar.js   beshta mashg'ulot sinovi, match dvijogi ustida
  ui.js         karyera ekranlari
  sinov.js      minglab mavsumni o'zi o'tkazadigan test
```

- `core.js` matchga ikki jamoaning ko'nikmalari, energiya, munosabat va topshiriqni beradi, matchdan hisob, reyting va sarflangan kuchni oladi.
- Yig'ilgan o'yin yana bitta HTML fayl bo'ladi, hech narsa o'rnatilmaydi. Hozirgi sinov sahifasi alohida qoladi.
- **Saqlash:** har kundan keyin avtomatik, versiya raqami bilan. Brauzer xotirasi tozalanib ketishi mumkin, shuning uchun "Faylga saqlash" ham bo'ladi.

## 11. Bosqichlar

Har bosqich oxirida o'ynasa bo'ladigan narsa chiqadi va siz sinab ko'rasiz.

| Bosqich | Nima qilinadi | Tugash sharti |
|---|---|---|
| **K1. Mavsum skeleti** | Hafta, energiya, liga va kubok, tanlov bali, zaxiradan tushish, yangi reyting, saqlash, oddiy telefon | Mavsum boshidan oxirigacha o'ynaladi; 1000 avtomatik mavsum xatosiz o'tadi |
| **K2. Ko'nikma va mashg'ulot** | Har futbolchiga alohida ko'nikma, klub kuchi va formalari, 5 ta mashg'ulot sinovi, usul darajalari | Kuch farqi 0, 10, 20 da natijalar 3-bo'lim jadvalidan ±5 foizdan ko'p farq qilmaydi; ko'nikma 45 va 65 farqi o'ynaganda seziladi |
| **K3. Odamlar va pul** | 30 voqea, munosabatlar, maydon hikoyasi, do'kon, shartnoma | Voqea bir mavsumda takrorlanmaydi; siz kamida bitta tanlovda o'ylanib qolasiz |
| **K4. Yuqori ligalar** | Shahar va Respublika ligasi, transfer, 4 raqib uslubi, maydonning 3 xil ko'rinishi | 3 mavsum uzluksiz o'ynaladi |
| **K5. Sayqal** | Balans, matnlar, ovoz, birinchi soat | Siz ikkinchi mavsumni o'zingiz boshlaysiz |

### K1 holati (2026-12-25)

**Bor:** 18 haftalik mavsum, hafta rejasi (shaxsiy mashg'ulot, jamoadoshlar, raqibni o'rganish, dam), energiya, 8 klubli liga, kubok (durangda 90 soniyagacha oltin gol, keyin penalti hisobi), tanlov bali, zaxiradan tushish (birinchi bo'lim o'rtasida yoki ikkinchi bo'limda), yangi reyting, murabbiy xabarlari, avtomatik saqlash va fayl, keyingi mavsum.

**Rejadan farqi:** ko'cha o'yini, ish va pul hali yo'q, chunki ularning foydasi K2 va K3 da paydo bo'ladi. Mahorat bitta umumiy son, matchga ta'sir qilmaydi. Yuqori ligaga chiqish yo'q (K4). Matchdagi yordam va raqib kuchi ajratildi: raqib kuchi klubga qarab uch darajali.

**Tekshirildi:** 4 xil o'yinchi bilan 4000 avtomatik mavsum xatosiz; sahifaning o'zida bot bilan ikki to'liq mavsum; zaxiradan tushganda o'rtacha reyting 7,0, asosiy tarkibda 7,9 (20 tadan match); 75 FPS; ma'qullangan match qoidalari o'zgarmagan.

**Tekshirilmagan:** odam uchun ketma-ket 17 match qiziq bo'lib turadimi. Buni faqat siz o'ynab bilasiz.

### K2 holati (2026-12-25)

**Bor:**
- Har futbolchida oltita alohida ko'nikma, ular matchdagi zarba, pas, dribling, tezlik, nafas va to'p olishga ta'sir qiladi. Har klubning kuchli va zaif tomoni bor, raqibni o'rgansangiz ko'rinadi.
- Beshta mashg'ulot sinovi: nishonga zarba (45 s), pas darvozachalari (45 s), konuslar orasidan dribling (45 s), 1×1 himoya (5 urinish), sprint va burilish (40 s). Foydasi 0,6–1,3 barobar, avtomatga topshirilsa yoki yarmida chiqilsa 0,8.
- Usul darajalari 1–3: fint, taglik bilan aldash, hamladan qochish, oyoq orasidan, ustidan oshirish. Matchda bajarilsa ochko yig'iladi (150 va 450 da daraja oshadi).
- Yetti raqib klubining o'z formasi, bayrog'i va tablodagi rangi.
- K1 da boshlangan karyera yangi versiyada davom etadi.

**O'lchandi, kuch farqi** (har qatorda 320 match, tasodifiy xato ±5 foizgacha):

| Farq | Matchda: g'alaba / durang / mag'lubiyat | 3-bo'lim jadvali |
|---|---|---|
| 0 | 50 / 17 / 33 | 46 / 18 / 36 |
| 10 | 58 / 17 / 26 | 59 / 17 / 24 |
| 20 | 70 / 18 / 12 | 71 / 14 / 15 |

**O'lchandi, sizning ko'nikmangiz 45 va 65 bo'lganda** (odamga o'xshatilgan bot, 30 tadan match): gol 1,9 → 3,2, reyting 8,0 → 8,9, qaytarib olingan to'p 5,1 → 6,2.

**Tekshirildi:** 2800 avtomatik mavsum xatosiz; sahifada bot bilan bitta to'liq mavsum, sinovlari bilan; 300 ta eski K1 saqlovi ochilib davom etdi; sinovda ham, matchda ham 75 FPS; ko'nikmasiz sinov sahifalarida match qoidalari bit darajasida o'zgarmagan.

**Ochiq qolgan:**
- Sinovlardagi "yaxshi natija" chegaralari bot natijasidan olingan, ya'ni taxminiy. Sizga oson yoki qiyin tuyulsa, moslanadi (`sinovlar.js`, `par`).
- Tekshiruvda bir marta match zaxiradan kirishda o'z-o'zidan pauza holatida ko'rindi. Keyingi 20 dan ortiq urinishda takrorlanmadi, sababi isbotlanmagan. Ehtimoliy sababga (oyna fokusi bir lahzaga yo'qolishi) qarshi himoya qo'yildi.
- Ketma-ket 17 match odam uchun qiziq bo'lib turadimi, hali noma'lum.

### K3 holati (2026-12-25)

**Tayyor:** 33 voqea (77 javob), shundan 6 tasi maydon hikoyasi; munosabatlar (ota, murabbiy, raqobatchi, jamoadoshlar, skaut); pul, novvoyxonadagi ish va ko'cha o'yini; Do'kon bo'limi (5 xarid); mavsum oxirida 1–3 shartnoma taklifi. K1 va K2 saqlashlari ochiladi: o'tgan haftalar maoshi beriladi, maydon hikoyasi shu haftadan boshlanadi.

**Qanday ishlaydi**
- Voqea chorshanba yoki juma kuni, haftalik reja oldidan chiqadi. Javobda darhol ketadigan narsa (pul, energiya, tarkibdagi joy) yozilgan, qolgan oqibati javobdan keyin ko'rinadi. 10 ta javobning oqibati bir necha haftadan keyin qaytadi va o'sha paytdagi o'yiningizga ham qaraydi.
- Maydon: 20% tarafdordan boshlanadi, 18-hafta oxirida 50% dan ko'pi kerak. Kubokda har g'alaba ham tarafdor qo'shadi. Maydon qolsa, uy maydonining foydasi 1,4 barobar, buzilsa, nol.
- Munosabat matchga va o'sishga ta'sir qiladi: jamoadoshlar ko'proq pas beradi, do'st raqobatchi mashg'ulotga 10% qo'shadi, skaut fikri shartnomani qimmatlashtiradi.
- Shartnoma: ikki yillik (imzo puli bilan), yuqori maosh yoki o'yin vaqti va'dasi (matchlarning 70 foizi asosiy tarkibda). Va'da buzilsa, murabbiy gapni o'zi boshlaydi: joy yoki tovon puli.

**Rejadan farqi:** ish choyxonada emas, novvoyxonada (Choyxona raqib klub nomi). Maydonga yordam bitta 1 500 emas, qayta olinadigan 500. Yuqori liga va kuchli klub zaxirasi takliflari K4 da, chunki u yerda klublar hali yo'q. Buzilgan va'da hozir ketishga emas, tovonga olib keladi.

**O'lchandi** (2000 avtomatik mavsum, uch xil javob beradigan odam):

| Kim | Maydon qoldi | Topgan, ming so'm | Sarflagan |
|---|---|---|---|
| Maydon uchun kurashadigan | 100% | 5 490 | 4 136 |
| Faqat o'zini o'ylaydigan | 0% | 6 411 | 5 010 |
| Tasodifiy javob | 34% | 5 793 | 3 763 |

Mavsumda o'rtacha 21 voqea (haftasiga 1,2), takror yo'q; ikkinchi mavsumda 18.

**Tekshirildi:** har voqeaning har javobi va kechikkan oqibati alohida; 600 ta eski saqlov (K1 va K2); sahifada bot bilan ikki marta to'liq mavsum; hamma voqea 1920×1080 va 1366×768 da aylantirmasdan sig'adi; buzuq fayllar; match qoidalari bit darajasida o'zgarmagan. FPS qayta o'lchanmadi, grafika kodi o'zgarmagan.

**Ochiq qolgan:**
- Tanlovlar odamni o'ylantiradimi, buni avtomatik sinov ayta olmaydi.
- ~~Ikkinchi mavsumda maosh oshadi, narxlar esa o'sha.~~ K4 da tuzatildi: narx har mavsum 15% ga va ligaga qarab o'sadi.
- ~~Ikkinchi mavsumga yangi hikoya yo'q.~~ K4 da 12 ta voqea qo'shildi.

### K4 holati (2026-12-25)

Tayyor: `prototip/karyera.html`, havolada ham shu versiya (2026-12-25).

- **Uchta liga, 24 klub.** Birinchi ikki klub yuqoriga chiqadi, oxirgi ikkitasi pastga tushadi. Boshqa ligalarda ham mavsum o'tadi, kuchlar yangi ligaga qarab asta o'zgaradi. Hammasi "Jadval → Hamma liga" da.
- **Transfer.** Mavsum oxirida 1–4 taklif: o'z klubingiz (ikki yillik, yuqori maosh yoki o'yin vaqti) va boshqa klublar (yuqori liga, kuchli klub zaxirasi, va'da buzilsa yoki klub tushib ketsa boshqa klub). Taklif skaut fikri, mahorat va reytingga qarab keladi. Yangi klubda ishonch va o'rin noldan boshlanadi, murabbiy va jamoadoshlar boshqa odamlar.
- **To'rt uslub** matchning o'zida ishlaydi. Raqibni o'rgansangiz yoki shu mavsumda o'ynagan bo'lsangiz, match kunida uslubi va qisqa maslahat chiqadi.
- **Uch xil maydon:** mahalla (shom), shahar (kech, baland uylar orasida), respublika (tungi stadion, ikki qavat tribuna). O'z klubingiz formasi, bayroqlari va reklama yozuvlari ham almashadi. Ranglar o'xshash bo'lsa, raqib ikkinchi formasida chiqadi.
- **Voqealar** 33 tadan 45 taga ko'paydi: yangi jamoa, eski klub, vakil, homiy, jurnal, yuqoriga chiqish va tushib ketish xavfi, yoshlar terma jamoasi.

**Uslublar o'lchovi** (kompyuter o'ziga qarshi, har biri 70–140 match):

| Uslub | Nimasi bilan bilinadi | O'lchangan | Oddiy jamoada |
|---|---|---|---|
| Bosim | To'pli odam atrofida 4 m ichida ikki kishi | vaqtning 38% i | 25% |
| Chuqur himoya | Himoyachilar o'z darvozasidan | 13–15 m | 19–21 m |
| Qarshi hujum | To'pni olgach 5 soniyada oldinga | 7,0–7,5 m | 4,2 m |
| Yakkama-yakka | Matchdagi fintlar | 6–7,5 ta | 3–4 ta |

**Tekshirildi:** 800 mavsum hisobda; K3 da yasalgan 120 saqlov yangisida ochildi va yana uch mavsum davom etdi; sahifada bot uch mavsumni ketma-ket o'ynadi (Anorzor, Mahalla 4-o'rin → Yulduztepa, Shahar 5-o'rin va kubok → Ipakchi, Respublika chempioni), sahifa xatosi chiqmadi; buzuq fayllar; 1920×1080 va 1366×768; 552 juft klub formasi. Yangi parametrlarsiz match qoidalari bit darajasida o'zgarmagan.

**Video kartaga og'irligi** (bitta kadr, bir xil sinovda): mahalla 38,7 ms, shahar 40,3 ms, stadion 35,3 ms, K3 dagi maydon 42,6 ms. Bu nisbiy raqam: sinov video karta tugashini kutadi, o'yinda kadr tezroq chiqadi.

**Rejadan farqi:** uslublar hozirgi AI ustiga yengil qo'yildi. To'liq aql alohida rejada ([4-aql-rejasi.md](4-aql-rejasi.md)). Transferda savdolashish yo'q, taklifni tanlaysiz yoki qolasiz. Uy va safar matchi bitta liga ichida bir xil maydonda o'tadi.

**Ochiq qolgan:**
- Uslublar o'yinda sezilishini raqam ko'rsatadi, his qilinishini faqat siz ayta olasiz.
- Narx va maoshlar taxminiy. Do'konga pul sarflamasangiz, Respublikada katta pul yig'ilib qoladi.
- Kuchli o'yinchi uchinchi mavsumdayoq eng yuqori ligaga yetib, chempion bo'lishi mumkin. K5 da ligalar kuchaytirildi, pastga qarang.
- Uchala ligada match hissi bir xil qiyinlikda: raqib kuchi jamoangizga nisbatan hisoblanadi (gol o'rtachasi 4,4–4,8).

### K5 holati (2026-12-25)

Tayyor: `prototip/karyera.html`. Havolaga keyingi bo'limdagi o'zgarishlar bilan birga chiqdi.

- **Balans.** Shahar klublari 2 ga, Respublika klublari 5 ga kuchaytirildi. Respublika klublari umumiy mahorati 60 dan past futbolchini faqat mavsum reytingi 8,3 dan oshsa chaqiradi. O'z klubingiz bilan yuqoriga chiqsangiz, bu shart yo'q.
- **Mavsum maqsadlari.** Har mavsumda uchta: asosiy tarkib yoki reyting, ligadagi o'rin, gol va golli pas yoki mahorat. Oldingi natijangizga qarab tanlanadi, bajarilgani uchun pul beriladi. Mavsum oxirida keyingi mavsum maqsadlari ko'rinadi: ikkinchi mavsumni boshlashga sabab shu.
- **Birinchi soat.** Karim aka bilan qisqa tanishuv, mashq istalgan payt o'tkazib yuboriladi. Haftalik ishlar birdan emas, 1–3-haftada bittalab ochiladi. Beshta bir martalik maslahat bor, hammasini bitta tugma bilan o'chirsa bo'ladi. Birinchi matchda bo'lim o'rtasida tushasiz, uzoq kutmaysiz.
- **Ovoz.** Hammasi kodning o'zida yasaladi, yuklangan yozuv yo'q: pas, zarba, devor, ustun, to'r, hushtak, menyu tovushlari. Har liganing tribunasi alohida: xavfli hujum, gol, seyv, hisob, uy yoki safar matchi va obro'yingizga javob beradi. Balandligi tanaffusda va "Men" da tanlanadi, M o'chirib yoqadi.
- **Matnlar.** 712 ta yozuv tekshirildi, noaniq so'zlar almashtirildi.
- Eski saqlovlar ochiladi, ularda maslahatlar o'chiq turadi.

**Balans o'lchovi** (match dvijogining o'zida, ikki xil bot, 4 tadan karyera, 5 mavsum; bot odam emas, shuning uchun taxminiy):

| Mavsum | Kuchli bot: liga, 4 ta karyeradagi o'rni | O'rtacha bot: liga, 4 ta karyeradagi o'rni | Umumiy mahorat |
|---|---|---|---|
| 1 | Mahalla: 1, 1, 1, 1 | Mahalla: 2, 4, 1, 7 | 52 |
| 2 | Shahar: 1, 6, 7, 4 | Shahar: 3, 6, 6, 7 | 57 |
| 3 | Bittasi Respublikada: 5; Shahar: 3, 1, 7 | Shahar: 3, 3, 4, 5 | 61–62 |
| 4 | Respublika: 1, 6, 5, 2 | Respublika: 6, 6, 1, 6 | 65 |
| 5 | Respublika: 1, 1, 2, 7 | Respublika: 2, 4, 1, 5 | 68 |

K4 da kuchli bot to'rttala karyerada ham uchinchi mavsumdayoq Respublikada edi, bittasida o'sha mavsumning o'zida chempion bo'lgan. Endi Respublika odatda to'rtinchi mavsumda, birinchi chempionlik to'rtinchi yoki beshinchi mavsumda keladi. Mavsum maqsadlarining 120 tasidan 88 tasi bajarildi.

**Tekshirildi:** 2800 mavsum hisobda; K4 da yasalgan 120 saqlov yangisida ochilib, yana uch mavsum davom etdi; sahifada bot ikki to'liq mavsumni o'ynadi; buzuq fayllar; 1920×1080 va 1366×768; match qoidalari bit darajasida o'zgarmagan. Jonli matchda kadr tezligi K4 bilan bir xil: sinovda 66 FPS atrofida, K4 da 63–68.

**Ochiq qolgan:**
- Ovozni men eshita olmayman, faqat balandligi, chastotasi va uzilishini o'lchadim. Tabiiy chiqqanini siz aytasiz.
- 17 match ketma-ket qiziqmi, tanlovlar o'ylantiradimi, uslublar seziladimi, o'sish tezligi to'g'rimi: hammasiga sizning javobingiz kerak.
- Telefonda boshqaruv hali yo'q.

### K5 dan keyingi tuzatishlar (2026-12-25)

Hammasi sizning izohlaringiz bo'yicha.

- **Interfeys.** Chapdagi telefon olib tashlandi, ekranlar futbol o'yiniga moslab qayta chizildi. Sahifa yangilanganda eski ko'rinish bir lahzaga ham chiqmaydi.
- **Tarkib.** Har futbolchining o'z bali bor va yangi kelgan odam ro'yxatda eng pastda turadi. Taqqoslash doim o'z o'rningizdagi navbatdagi odam bilan. Birinchi bo'lsangiz, uning o'rniga o'z ko'rsatkichlaringiz chiqadi: zarba kuchi, sprint tezligi, reyting, gol va paslar.
- **O'rin so'rash.** O'ng qanot, chap qanot yoki markaz hujumchi o'rnini murabbiydan so'raysiz. Rozi bo'lishi ishonch va ko'nikmalaringizga bog'liq. Yangi o'ringa o'rganguncha tanlov balidan 5 ayiriladi, har matchda bittaga kamayadi.
- **Ovoz.** Uzluksiz tribuna shovqini yo'q. Ko'cha futbolidagidek qisqa hayqiriq, qarsak va hushtaklar, vaziyatga qarab.
- **Darvozabon.** To'p gavdasi ichidan o'tmaydi. Bo'sh to'pga hammadan oldin yetsa, darvozasidan chiqadi: jarima maydoni ichida qo'li bilan oladi, tashqarisida oyog'i bilan ochiq sherigiga beradi va darrov qaytadi. Yaqinga pastdan yumalatib, uzoqqa yelkadan otib beradi, baland to'pga bir tizzasini ko'tarib sakraydi, yotib olgan to'pni ko'kragiga bosadi.
- **So'nggi hujum.** Vaqt tugaganda kimdir hujumda bo'lsa, soat 0:00 da turadi va hujum yakunlanguncha o'ynaladi, ko'pi bilan 18 soniya.
- **Gol va afsus.** Quchoqlash, sheriklarning kelishi va qo'l ko'tarish qayta ishlandi. Yangi nishonlashlar: niqob, sakrab burilish, qo'l yoyib sajda. Zarbasi o'tmagan futbolchi boshini ikki qo'li bilan ushlaydi.
- **Mayda narsalar.** To'sish holati faqat raqib yonida yoqiladi, uzoqdagi to'p kattalashib ko'rinmaydi.

**O'lchandi:**

| Nima | Natija |
|---|---|
| 240 sinov zarbasida to'pning darvozabon ichidan o'tishi | 0 marta (tuzatishdan oldin 800 tadan 7 tasi) |
| Bitta matchda ikki jamoaning jami goli (40 ta qisqa match, 2×1 daqiqa) | 3,0, oldin 2,6; farq tasodifiy xato ichida |
| So'nggi hujum tufayli cho'zilgan bo'limlar (34 match) | 68 tadan 32 tasi, o'rtacha 5–8 soniya |
| Darvozabon jarima maydonidan tashqarida qo'l ishlatishi | 0 marta |
| Oyog'i bilan bergan paslari | 20 tadan 19 tasi sherigiga yetdi |

**Tekshirildi:** 160 mavsum hisobda; K4 saqlovlari yangisida ochildi; uchala o'rinda match; birinchi soat, buzuq fayllar, 1366×768 va 1920×1080. Parametrsiz match qoidalari bit darajasida o'zgarmagan.

**Ochiq qolgan:** nishonlash va darvozabon harakatlarini men kadrlarda ko'rdim, jonli o'yinda qanday ko'rinishini siz aytasiz. Ovozlarni ham eshita olmayman.

### Ikkinchi to'plam tuzatishlar (2026-12-26)

- **Haqiqiy ovozlar.** To'pga tegish, devor, qo'lqop va muxlislar endi haqiqiy yozuvlardan. Har tovushning bir necha varianti bor, ketma-ket bir xili chalinmaydi. Zarba kuchiga va uzoqligiga qarab balandligi o'zgaradi. Muxlislar uch xil: mahalla maydoni, tuman stadioni, to'la tribuna; ular voqeani ko'rib, 0,1–0,5 soniyadan keyin ovoz chiqaradi. Uzluksiz fon yo'q. Hushtak, ustun, to'r va menyu belgilari hisoblab yasalganicha qoldi.
- **Tinglash sahifasi:** `prototip/5x5-3d/ovoz-tinglash.html`. Har bir ovoz alohida tugmada.
- **Sajda.** Har doim maydonning bitta o'zgarmas tomoniga. Oldidagi 5,5 metrlik yo'lak bo'sh bo'lmaguncha futbolchi yotmaydi, sheriklar yonida va orqasida turadi, kamera yon tomondan ko'radi.
- **Pas kelganda.** Sherik uzatgan to'pga futbolchingiz o'zi yuradi, yordam darajasi qanday bo'lsa ham. Pasdan keyin boshqa tugma bilan ataylab chetga yursangiz, boshqaruv sizda qoladi.
- **Mashg'ulot oldidan.** To'p oyog'i ostida kutib turgan sherikning oyog'i endi qimirlamaydi.
- **Pas yo'li yopiq bo'lsa.** Orada raqib tursa, u sherigingizga yaqin bo'lsa ham, uzoq bo'lsa ham, yo'l yopiq hisoblanadi. To'p so'rasangiz, sherigingiz siz ochilguningizcha kutadi va ochilganingizda uzatadi. Uni qattiq siqishsa, ochiqroq sherikka beradi yoki to'pni olib yuradi. Raqib ustidan oshirib berish olib tashlandi. "Orqaga!" so'rovi avvalgidek.
- **Yon chiziq va burchakda qisish.** To'p chetga chiqsa, birinchi raqib bosadi, ikkinchisi qochish yo'lini to'sadi, qolganlari yaqin sheriklarga boradigan pas yo'liga turadi. To'p darvozaga yaqin bo'lsa, bittasi darvoza oldida qoladi. To'p markazga chiqib ketguncha qisish davom etadi. Ikkala jamoa ham shunday himoyalanadi.
- **Burchakdagiga yordam.** Sheriklar narigi tomonga ketib qolmaydi: biri orqangizdan, biri oldingizdan, biri markazdan yaqinlashadi.

| Nima | Oldin | Hozir |
|---|---|---|
| Kutib turgan sherik oyog'ining tezligi | 0,7–2,5 m/s | 0 |
| Tugma bosib turilganda pasni qabul qilish, yordam "Kam" | 33% | 80% |
| O'sha, yordam "O'rtacha" | 66% | 85% |
| O'sha, yordam "Ko'p" | 83% | 84% |
| So'ralgan pas yo'l yopiq paytda berilgan (60 match) | 24% | 1% |
| Raqib ustidan oshirilgan pas (60 match) | 11 | 0 |
| Bir matchda to'pga tegishingiz (60 match) | 16,4 | 14,8 |
| Burchakda to'rt raqib to'pdan necha metrda | 2, 6, 10, 12 | 1, 2, 4, 7 |
| Burchakda eng yaqin sherik | 7,2 m | 5,6 m |
| Hujum burchagidan fintsiz, to'g'riga yugurib chiqish, raqib "O'rta" | 98% | 44% |
| O'sha, yon chiziqda | 90% | 73% |
| O'sha, o'z burchagingizda | 84% | 80% |
| Bir matchdagi gollar (84 match) | 4,5 | 4,9 |
| Sajda, 90 ta sinov golida: tomoni bir xil va oldi bo'sh | o'lchanmagan | 90 tadan 90 tasi |

Burchak raqamlari raqiblar joylashib olgan holatdan. Qarshi hujumda, raqiblar hali orqada bo'lsa, burchakdan chiqish avvalgidek oson. Sheriklar yaqin kelgani uchun qisuvda ham o'rtacha bitta ochiq pas qoladi.

Kodda: `sim.js`, `o.kutPas` va `o.yonSiq` (ikkalasi ham faqat `tabiiy` rejimida, `false` berilsa eski qoida). To'liq himoya aqli A3 bosqichida, bu qisish unga asos bo'ladi.

**Ochiq qolgan:** ovozlar spektri va balandligi bo'yicha tanlandi, men ularni eshita olmayman. Qaysi biri yoqmasligini siz aytasiz.

### Telefonda qotish: sababi va rejasi (2026-12-26)

**Qanday o'lchandi.** Haqiqiy telefonda emas, kompyuterda telefon sharoiti yasab: 412×915 ekran, zichlik 2,625, sensor, protsessor 4 marta yoki chizish 5 marta sekinlashtirilgan. Shuning uchun raqamlar taxminiy, lekin sabablar bir xil.

**Sabablari, kattasidan boshlab:**

1. **Grafika o'zi yengillashmayapti (xato).** O'yin sekinlashganini sezib, grafikani bir pog'ona tushiradi. Birinchi pog'ona atigi 10% foyda beradi, o'yin buni "foydasi yo'q" deb, darrov eng og'ir holatga qaytaradi. Natijada 19 FPS da qolib ketadi, ikkinchi pog'onada esa 56 FPS bo'lardi. Bu kuchsiz kompyuterga ham tegishli.
2. **Telefonga kompyuter sahnasi chiziladi.** Har kadrda 0,9 million uchburchak va 972×2159 nuqta: Full HD kompyuter ekrani bilan teng.
3. **Menyuda ham 3D to'xtamaydi.** Telefonda hozircha faqat menyuni ko'rish mumkin, orqadagi maydon esa match paytidagidek to'liq ishlaydi.
4. **Ochilishda qotadi.** Sahifa siqilgan holda 3,6 MB. Yuklangach, protsessor 4 marta sekin bo'lganda 6 soniyada ochiladi, shundan 3,7 soniya bitta uzluksiz ish: ekran hech narsaga javob bermaydi. Ko'pi 3D bo'yoqlarni (shaderlarni) tayyorlashga ketadi.

**Yengillashtirish nima beradi** (chizish 5 marta sekin bo'lgan taqlidda):

| Holat | FPS |
|---|---|
| Hozir | 19 |
| Telefon rejimi: aniqlik 1,25, tomoshabinsiz, qirra silliqlashsiz, soyalar har kadrda yangilanmaydi | 54 |
| Menyuda 3D chizilmasa | 75 (ekranning eng yuqori tezligi) |

**O'yinning qaysi paytida nima qilinadi:**

| Payt | Telefonda |
|---|---|
| Ochilish | Avval menyu chiqadi, 3D maydon orqada bo'lib-bo'lib tayyorlanadi |
| Menyu | Maydonning bitta turgan kadri, 3D faqat yangi narsa ko'rsatilganda chiziladi |
| Match | Telefon rejimi, 45 FPS dan pasaysa darrov keyingi pog'ona |
| Gol va takror | Effektlar kamroq, tomoshabin soddaroq |

**Ish bosqichlari, qolgan reja bilan navbati:**

| Bosqich | Qachon | Nima qilinadi | Tugadi degani |
|---|---|---|---|
| **T1. Qotmasin** | A3 dan keyin, GitHub'dagi keyingi yangilanish bilan | 1–4 sabablar tuzatiladi. Kompyuterdagi ko'rinish o'zgarmaydi | Shu taqlidda matchda 45 FPS dan kam emas, menyuda qotish yo'q, ochilishda 1 soniyadan uzun to'xtash yo'q |
| **T2. Telefonda o'ynash** | A5 dan keyin: o'shanda pas so'rash va himoya tugmalari yakuniy bo'ladi | Chapda yurish, o'ngda zarba, pas, fint, sprint tugmalari; ekran yotiq holda | Bitta matchni telefonda boshidan oxirigacha o'ynaysiz |
| **T3. Telefon sayqali** | A7 bilan birga | Menyu yozuv va tugmalari barmoqqa mos, sahifa hajmi kamroq | Mavsumning bitta haftasi telefonda qulay o'tadi |

A4–A7 ning har birida yangi aqlning hisob vaqti protsessor 4 marta sekin holatda ham o'lchanadi, telefonda keyin qaytadan qotmasin.

**K1 nega birinchi:** eng katta savolga eng arzon javob beradi. Ketma-ket 17 ta match qiziq bo'lib turadimi? Zeriktirsa, buni voqea va do'kon yozishdan oldin bilamiz.

Vaqt yetmasa, shu tartibda qisqaradi: maydon ko'rinishlari, transfer muzokarasi, do'kon xaridlari, voqealar 30 dan 20 ga.

## 12. Xavflar

| Xavf | Chora |
|---|---|
| Matchlar bir-biriga o'xshab qoladi | Topshiriq, raqib uslubi, kubok; K1 dayoq tekshiriladi |
| Siz juda kuchlisiz, liga oson bo'lib qoladi | Raqib kuchi ligaga bog'liq; oson darajada oxirgi matchlaringiz 4:1 va 5:1 tugagan, demak tekshirish shart |
| Zaxirada o'tirish asabga tegadi | Har matchda kamida bitta bo'lim o'ynaysiz |
| Ko'nikma match hissini buzadi | O'zgarish chegaralangan, hozirgi his 60 darajada saqlanadi |
| Saqlash yo'qoladi | Fayl nusxasi, versiya raqami |

## 13. Tasdiqlangan qarorlar

To'rttalasini siz 2026-12-25 da ma'qulladingiz:

| Savol | Qaror |
|---|---|
| Karyera qayerdan boshlanadi? | Mahalla jamoasi, 16 yosh, maydon hikoyasi bilan |
| Boshida zaxiradamisiz? | Ha, lekin har matchda maydonga tushasiz |
| Fintlar qulflanadimi? | Yo'q, faqat darajasi oshadi |
| Match uzunligi? | Hozirgidek 2×2 daqiqa |

## 14. Raqamlar qayerdan

- **O'lchangan:** gol o'rtachasi 2,4 (AI o'ziga qarshi, 24 match), hozirgi va yangi reyting (28 tadan match, ikki xil sinov o'yinchisi).
- **Hisoblangan:** energiya, o'sish, tarkib, liga ochkolari va daromad kichik hisob dasturida, kuch farqi jadvali 60 000 tadan tasodifiy match bilan. Kuch farqi K2 da matchning o'zida ham o'lchandi (11-bo'lim).
- **Taxmin:** narxlar, ligalarning kuch darajasi, haftasiga 1,2 voqea, match va hafta daqiqalari.
