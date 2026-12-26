# OWFootball: texnik reja va bosqichlar

O'yin dizayni: [1-oyin-dizayni.md](1-oyin-dizayni.md). Hozirgi bosqich: [3-karyera-5x5.md](3-karyera-5x5.md). Sana: 2026-12-24.

**Asosiy qaror (2026-12-24):** o'yinchi faqat bitta futbolchini boshqaradi. Hozir faqat uzluksiz 5×5 ustida, 3D da ishlanadi. Pastdagi 11×11 rejasi o'chirilmagan, lekin 5×5 dan keyin qayta ko'riladi. Shu sabab futbol AI'si loyihaning eng katta va eng xavfli qismi. Arxitektura va bosqichlar tartibi shunga qarab tuzilgan.

## 1. Dvijok qarori: Three.js (WebGL 2)

**Qaror (2026-12-24, siz tanladingiz):** hozircha faqat uzluksiz 5×5 ustida ishlanadi va u haqiqiy 3D da, Three.js'da yasaladi. Unity o'rnatilmaydi. Avvalgi Unity 6 tanlovi bekor qilindi.

Sabablari:

- **O'lchandi.** 5×5 3D match sizning GTX 750 Ti'da 1920×1080 da 75 FPS beradi, bitta kadr taxminan 10,5 ms. Bu yangi futbolchi modellari, soya, tomoshabinlar va yorug'lik effektlari bilan.
- **Hech narsa o'rnatilmaydi.** O'yin bitta HTML faylga yig'iladi va brauzerda ochiladi.
- **Tayyor kod saqlanadi.** Match qoidalari va AI allaqachon JavaScript'da yozilgan.
- **Uslub isbotlangan.** Sizning "Mashg'ulot zonasi" o'yiningiz ham Three.js'da.

Kamchiliklari ham bor:

- Tayyor animatsiya to'plamlari va shahar yasash vositalari Unity'dagidan kam. Yozib olingan harakatni o'zimiz o'girib kiritamiz (4.5-bo'lim).
- PC dasturi sifatida chiqarish uchun oxirida qobiq (Electron yoki shunga o'xshash) kerak. Bu hali sinalmagan.
- 11×11 va katta shahar bu dvijokda to'liq sinalmagan. O'sha bosqichga kelganda qaror qayta tekshiriladi.

Unreal Engine 5 sizning kartangizga to'g'ri kelmaydi: tavsiyasi 8 GB video xotira, sizda 2 GB.

**Videokartani yangilash** hozir shart emas. Shahar bosqichida (5-bosqich) qayta ko'riladi.

## 2. Taxminlar

Siz aytmagan narsalarni shunday oldim. Noto'g'ri bo'lsa, reja o'zgaradi:

- Loyihada bir kishi ishlaydi, kodni asosan Claude yozadi, siz sinaysiz va qaror qilasiz.
- Forma, yuz va belgilar sizning namuna rasmingizga qarab yasaladi ([namuna/futbolchi-varaq.jpg](namuna/futbolchi-varaq.jpg)). Odamning tanasi va asosiy harakati tayyor ochiq manbadan olinadi ([manba/OQING.md](../manba/OQING.md)).
- Byudjet kichik, investor yo'q.

## 3. Arxitektura

Asosiy g'oya: **karyera ham, matchning o'zi ham grafikaga bog'liq emas.** Ikkalasi oddiy JavaScript moduli, Three.js qismi faqat ko'rsatadi, ovoz beradi va tugmalarni o'qiydi.

| Qatlam | Vazifasi | Three.js kerakmi |
|---|---|---|
| **Core** | Taqvim, klublar, futbolchilar, transfer, pul, munosabat, voqealar, siz o'ynamagan matchlar | Yo'q |
| **MatchSim** | Uzluksiz match: to'p, 22 futbolchi harakati, AI, qoidalar, charchoq, reyting | Yo'q |
| **MatchView** | Animatsiya, kamera, ovoz, tribuna, boshqaruv | Ha |
| **World** | Shahar, NPC, faoliyatlar, transport | Ha |
| **UI** | Telefon, match ekrani, muzokara | Ha |
| **Data** | Klublar, voqealar, taktikalar, tarjimalar (jadval va JSON) | Yo'q |

**MatchSim nega alohida:**

- AI o'ziga qarshi minglab match o'ynaydi, oynasiz va tez. Uzluksiz 11×11 ni qo'lda sozlab bo'lmaydi: gol o'rtachasi, zarbalar va ofsaydlar faqat shunday o'lchanadi.
- Tezlatish (×3) va zaxiradan kuzatish (×8) deyarli tekin chiqadi: simulyatsiya tezroq aylanadi, kadrlar soni o'zgarmaydi.
- Bir xil boshlang'ich holat bir xil match beradi. Shu tufayli xatoni aynan qaytarish va gol takrorini ko'rsatish oson.

Qoidalar:

- `MatchView` va `World` bir-birini bilmaydi, ikkalasi `Core` orqali gaplashadi.
- Futbolchi va to'p moduli bitta: 11×11 match, 5×5 mashg'ulot, 3×3 ko'cha futboli va shaharda to'p bilan yurish **bitta koddan** foydalanadi. Farqi faqat atrofdagi to'siqlar va odamlar soni.
- Barcha tasodif bitta urug'dan (seed) olinadi.
- Balans raqamlari kodda emas, `Data` ichida.

### Papkalar

```
OWFootball/
  docs/                 reja va qarorlar
  docs/namuna/          sizning namuna rasmlaringiz
  manba/                yuklab olingan odam modeli va harakat yozuvlari, ularni o'giradigan skriptlar
  prototip/5x5/         sim.js: match qoidalari va AI (grafikasiz), eski 2D ko'rinish
  prototip/5x5-3d/      3D ko'rinish
    harakat.js          skelet harakati (fint, qabul, podkat, darvozabon)
    odam.js             haqiqiy odam modeli va yozib olingan yugurish, zarba (o'nta futbolchining hammasi)
    odam-data.js        shu model va yozuvlar, `manba/skriptlar` yasaydi
    mos.js, mos-data.js harakat moslash: 60 ta haqiqiy yozuvdan vaziyatga eng yaqinini tanlaydi
    tana.js             har futbolchining yuzi, sochi, terisi, formasi, raqami
    sahna.js            maydon, tribuna, yorug'lik, effektlar
    view.js             kamera, boshqaruv, ekran yozuvlari
    yig.js              hammasini bitta HTML ga yig'adi
```

## 4. Asosiy tizimlar

### 4.1 Match sikli

- Simulyatsiya sekundiga 50 qadam ishlaydi, to'p uchun har qadam ichida 4 ta kichik qadam. Ekran kadrlari orasi tekislanadi.
- Holat mashinasi: *boshlanish → o'yin → to'xtash → standart → o'yin → tanaffus → yakun*.
- Match soati alohida: 12 daqiqalik matchda 1 haqiqiy soniya 7,5 match soniyasiga teng.
- O'yinchi boshqaradigan futbolchi ham boshqalar kabi buyruq oladi, faqat buyruq AI'dan emas, tugmalardan keladi. Shuning uchun zaxiraga tushganingizda uni AI bemalol davom ettiradi.

### 4.2 Futbol AI'si

To'rt daraja, yuqoridan pastga:

| Daraja | Nimani hal qiladi | Tezligi |
|---|---|---|
| **Jamoa** | Sxema, blok balandligi, pressing, hujum naqshi. Hisob va daqiqaga javob beradi | 2 Hz |
| **Fazo** | Maydon katakchalarida kim ustun: bo'sh zonalar, pas yo'llari, ofsayd chizig'i | 5 Hz |
| **Futbolchi** | To'p bilan: zarba, pas, dribling, ushlab turish. To'psiz: joy ochish, yugurish, ushlash, pressing | 10 Hz |
| **Ijro** | Buyruq harakatga aylanadi, xato miqdori atribut, bosim va charchoqdan | 50 Hz |

- **O'yinchiga moslashish.** Sheriklar siz ochgan joyni "ko'radi", chunki fazo xaritasi hammaga bitta. Pas jozibasi formulasi dizaynning 5.3-bo'limida.
- **Aldamaslik qoidasi.** Raqib AI siz bosgan tugmani bilmaydi, faqat tanangiz va to'p holatini ko'radi, reaksiya kechikishi bilan.
- **Darvozabon:** alohida tizim (joylashuv, reaksiya, chiqish, to'pni o'yinga kiritish).

### 4.3 Qoidalar

Ofsayd, foul va ustunlik, kartochkalar, aut, burchak, darvoza zarbasi, jarima, penalti, qo'shimcha vaqt, almashtirish. Har biri uchun alohida avtomatik test yoziladi. Hakam xatosi 1.0'da yo'q.

### 4.4 To'p

- O'zimizning fizika: tortishish, havo qarshiligi, aylanish (Magnus), sakrash, dumalash, ustun va to'rga urilish. Haqiqiy o'lcham: 0,43 kg, radius 11 sm. Tayyor fizika kutubxonasi ishlatilmaydi, chunki MatchSim grafikasiz ishlashi kerak.
- To'p **oyoqqa yopishtirilmaydi**. Har teginish alohida turtki, masofasi Dribling atributidan. Shuning uchun to'pni yo'qotish adolatli tuyuladi.
- Shaharda to'p xuddi shu fizika bilan yuradi, faqat to'siqlar haqidagi ma'lumotni World beradi.

### 4.5 Animatsiya

Uzluksiz matchda 22 futbolchi doim ko'rinadi, shuning uchun talab yuqori.

- Simulyatsiya tanani boshqaradi, animatsiya unga ergashadi. Aksincha bo'lsa, boshqaruv og'ir tuyuladi.
- Hamma futbolchida yurish, yugurish va to'p tepish haqiqiy odamdan yozib olingan. O'yin tezligi, burilish va to'pga tegish nuqtasi yozuv ustidan to'g'rilanadi (`odam.js`).
- **Harakat moslash (motion matching), 2026-12-25.** To'psiz futbolchi 60 ta haqiqiy yozuvdan har 0,1 soniyada o'z tezligi, yo'li va oyoq holatiga eng yaqin joyni topadi (`mos.js`). To'psiz vaqtning 96% ida ishlaydi. Yozuvda qatnashmagan haqiqiy odam yo'llarida solishtirildi:

| O'lchov | Eski | Harakat moslash |
|---|---|---|
| Haqiqiy odam pozasidan farq | 12,3 sm | 11,6 sm |
| Gavda burilishi xatosi | 10,9° | 7,5° |
| Oyoq sirg'anishi | 30 sm/s | 18,6 sm/s |
| Bo'g'im tezlanishi (haqiqiysi 19,1) | 20,3 | 24,2, ya'ni biroz keskinroq |

- **To'pga aniq tegish, 2026-12-25.** Oyoq to'p bilan birga harakatlanadi, kaft, boldir, son va ko'krak to'p ichiga kirmaydi. 3 sm dan chuqur kirgan kadrlar 1,7–2,7% dan 0,2–1,1% ga tushdi, oyoqniki deyarli yo'qoldi. Qolgani: balanddan tez kelgan to'p son va ko'krakka 1–4 kadr kiradi.
- To'pli futbolchi, fint, qabul, podkat, darvozabon sakrashi va gol quvonchi hali kodda yozilgan (`harakat.js`). Ularga bepul futbol yozuvlari topildi: Anderson Rohr to'plami (`manba/OQING.md`), siz yuklab bergach ulanadi.
- Yetishmaganlarini videodan mocap oluvchi dasturlar bilan yasash mumkin: fintlarni o'zingiz telefonga yozib olasiz.

### 4.6 Ochiq dunyo

- Shahar to'rtta tuman sahnasiga bo'linadi, qo'shnilari oldindan yuklanadi.
- NPC: yaqinda 25–30 ta to'liq, uzoqda sodda nusxa.
- Yorug'lik oldindan pishiriladi: kunduz, kechqurun, tun uchun 3 to'plam. Real vaqtli global yoritish yo'q.
- Bino ichlari alohida kichik sahnalar.

### 4.7 Saqlash

- Versiya raqami birinchi kundan yoziladi va har o'zgarishda eski saqlashni yangisiga o'tkazuvchi kod qo'shiladi. Football Life Simulator 1.0 barcha eski saqlashlarni bekor qildi, bizda bunday bo'lmasin.
- 3 ta avtosaqlash + qo'lda saqlash. Match o'rtasida ham chiqib ketish mumkin: MatchSim holati to'liq saqlanadi.
- Avval vaqtinchalik faylga yoziladi, keyin almashtiriladi, shuning uchun svet o'chsa ham saqlash buzilmaydi.

## 5. Unumdorlik chegaralari

Bular **maqsad**, hali o'lchanmagan. 1-bosqichda 22 ta harakatlanuvchi model, 3-bosqichda to'liq AI bilan tekshiriladi.

| | Minimal (sizning PC) | Tavsiya etilgan (GTX 1060 darajasi) |
|---|---|---|
| Tasvir | 1280×720, past | 1920×1080, o'rta |
| Kadr | matchda 45+, shaharda 30+ | 60 |
| Video xotira | 1,4 GB gacha | 3 GB gacha |
| Ko'rinadigan uchburchak | 600 ming gacha | 1,5 mln gacha |
| MatchSim protsessor vaqti | kadriga 4 ms gacha, ×3 tezlatishda 12 ms gacha | kadriga 3 ms gacha |

- Oynasiz rejimda 12 daqiqalik match 3 soniyadan tez hisoblanishi kerak. Shunda 1000 matchlik sinov 6 yadroda 10 daqiqadan oshmaydi.
- Sizning futbolchingiz 15 ming uchburchak, qolganlari 4–8 ming, uzoqdagilari 1,5 ming.
- Tribuna 2D kartochkalar bilan, bitta materialda.
- Render: Three.js, WebGL 2, bitta real vaqtli soya manbai. Kompyuter sekinlashsa sifat o'zi pasayadi (4 daraja), yuk yengillashganda o'zi qaytadi.

## 6. Testlar

| Nima | Qanday |
|---|---|
| Match statistikasi | MatchLab, 1000 ta AI-AI match: gol 2,4–2,8, zarba 14–18, ofsayd, foul va egalik ham hisobotda |
| Ikki model mosligi | Kuch farqi 0, 5, 10, 20 da MatchSim g'alaba foizi dizaynning 11-bo'limidagi jadvaldan ±4 foizdan ko'p farq qilmaydi |
| Qoidalar | Ofsayd, ustunlik, kartochka va boshqalar uchun alohida test |
| Ishtirok | Test-bot sizning o'rningizda o'ynaydi: teginishlar soni 5.3-jadvalga mos |
| Karyera mantig'i | Core testlari, har o'zgarishda |
| Dunyo barqarorligi | 20 mavsumni avtomatik o'tkazish: klublar bankrot bo'lib ketmaydi, reytinglar shishmaydi |
| Balans | 1000 ta avtomatik karyera: dangasa, oddiy va a'lo o'yinchi natijasi dizayn jadvaliga ±3 aniqlikda tushadi |
| Voqealar | Har voqeaning sharti bajarilishi mumkinligi va tarjimasi borligi avtomatik tekshiriladi |
| Saqlash | Har eski versiya fayli yangisida ochiladi |
| Zavq | Tirik odamlar. Buni hech qanday test almashtirmaydi |

## 7. Bosqichlar

Oy va sana yozmadim: haftasiga necha soat ishlashingizni bilmayman, taxminiy sana esa aldaydi. 2-bosqich tugagach haqiqiy tezlik o'lchanadi va qolganiga muddat qo'yiladi.

Match bosqichma-bosqich kattalashadi: **1×1 → 5×5 → 11×11**. Har bosqich o'ynasa bo'ladigan narsa beradi va tugash sharti bajarilmaguncha keyingisi boshlanmaydi.

### 0. Tayyorgarlik
- Git + LFS; loyiha skeleti; MatchSim oynasiz ishlaydi (Node.js da, tayyor).
- **Tugash sharti:** bo'sh sahna ishga tushadi, testlar o'tadi, birinchi commit bor.

### 1. To'p oyoqda
- Kulrang maydon, bitta futbolchi, to'p, dribling, zarba, pas, atrofga qarash, darvozabon, 2 himoyachi.
- **Tugash sharti:** 10 kishi sinaydi, kamida 7 tasi so'ramasangiz ham 15 daqiqadan ko'p o'ynaydi.
- **To'xtash nuqtasi:** to'pni boshqarish yoqimli bo'lmasa, keyingi bosqichga o'tilmaydi.

### 2. Kichik match: uzluksiz 5×5
**Holati:** gameplay sifatini siz 2026-12-25 da ma'qulladingiz. 10 sinovchi bilan tekshirish hali o'tkazilmagan. Undan keyin 11×11 emas, 5×5 atrofidagi karyera qilinadi: [3-karyera-5x5.md](3-karyera-5x5.md).
- Kichik maydon, darvozabonlar, pas so'rash, yugurish, pressing, ideal zona, tezlatish, nafas va zaxira, oddiy reyting.
- Bu bosqich 11×11 ning asosiy savoliga arzon javob beradi: **to'psiz o'ynash zavqlimi?** Kod esa keyin ko'cha futboli va mashg'ulotga o'tadi.
- **Tugash sharti:** 10 sinovchidan 7 tasi ketma-ket uchinchi matchni o'zi boshlaydi. "To'p menga kelmayapti" degan shikoyat 2 tadan oshmaydi.
- **To'xtash nuqtasi:** to'psiz vaqt zeriktirsa, 11×11 uni yanada kuchaytiradi. Avval shu yerda tuzatiladi.

### 3. To'liq match: uzluksiz 11×11
Loyihaning eng katta bosqichi, shuning uchun uchga bo'lingan:
- **3a. O'yin shakli.** 1 ta sxema (4-3-3), jamoa va fazo darajalari, ofsayd, aut, burchak. *Shart:* AI-AI match uzilishsiz tugaydi, jamoalar chiziqni saqlaydi.
- **3b. To'liq qoidalar va xilma-xillik.** Foul, kartochka, jarima, penalti, almashtirish, charchoq; 4 sxema, 6 uslub, 18 naqsh. *Shart:* gol va zarba o'rtachasi 6-bo'limdagi oraliqda.
- **3c. Siz maydondasiz.** Topshiriqlar, reyting, matn sharhi, zaxiradan chiqish, 3 pozitsiya. *Shart:* sinovchi reytingi nega shunday chiqqanini tushuntira oladi va sheriklar harakatini "ahmoqona" demaydi.
- **To'xtash nuqtasi:** 3b sharti uzoq vaqt bajarilmasa, ko'lam qisqaradi: avval 2 sxema va 3 uslub qoladi. Shunda ham bo'lmasa, 8×8 formatni ko'rib chiqamiz.

### 4. Bitta mavsum (shaharsiz)
- Taqvim, mashg'ulot, energiya, tanlov bali, munosabatlar, shartnoma, transfer, 60 voqea, telefon interfeysi.
- **Tugash sharti:** sinovchi mavsumni tugatib, o'zi ikkinchisini boshlaydi.
- Bu bosqich oxirida qo'lingizda ochiq dunyosiz ham chiqarsa bo'ladigan **futbolchi karyerasi o'yini** bor.

### 5. Vertikal kesim
- Mahalla tumani yakuniy sifatda, to'p bilan yurish, ko'cha futboli 3×3, birinchi hikoya chizig'i, yakuniy grafika va ovoz.
- **Tugash sharti:** 45–60 daqiqalik demo, Steam sahifasi, treyler. Minimal kompyuterda kadr maqsadi bajarilgan.
- **To'xtash nuqtasi:** demo e'tibor tortmasa, qimmat kontent bosqichidan oldin yo'nalish qayta ko'riladi.

### 6. To'liq kontent
- Qolgan 3 tuman, 2 xil xab, 48 klub, 200 voqea, 5 hikoya chizig'i, terma jamoa, qit'a kubogi, Meros kitobi.
- **Tugash sharti:** 16 yoshdan karyera oxirigacha uzilishsiz o'ynaladi.

### 7. Sayqallash
- Yopiq beta, balans, 3 til, unumdorlik, gamepad, xatolar.
- **Tugash sharti:** 20 sinovchidan hech kimda o'yin to'xtab qolmaydi, "tez orada" yozuvli birorta tugma yo'q.

### 8. Chiqarish va keyin
- 1.0, so'ng: himoyachi pozitsiyasi → yangi taktikalar → ikkinchi shahar.

### Vaqt yetmasa, shu tartibda qisqartiriladi

1. Haydaladigan mashina.
2. Yangi shahar tumani.
3. Chet el xabining alohida ko'rinishi.
4. Hikoya chiziqlari 5 dan 3 ga.
5. Sxemalar 4 dan 2 ga, uslublar 6 dan 4 ga, naqshlar 18 dan 10 ga.

**Hech qachon qisqarmaydi:** to'p hissi, uzluksiz match, to'psiz o'yin sifati, atributlarning matchdagi ta'siri, tanlov bali tushuntirishi, saqlash barqarorligi.

## 8. Xavflar

| Xavf | Ehtimol | Zarar | Chora |
|---|---|---|---|
| 11×11 AI ahmoqona o'ynaydi | **Yuqori** | Halokatli | 5×5 dan boshlash, MatchLab o'lchovi, 3-bosqich uchga bo'lingan, qisqartirish yo'li tayyor |
| To'psiz vaqt zeriktiradi | **Yuqori** | Halokatli | 2-bosqich faqat shuni tekshiradi; tezlatish, ideal zona, qahramon koeffitsienti |
| Ko'lam yirik, loyiha tugamaydi | **Yuqori** | Halokatli | 4-bosqich oxirida shaharsiz ham mahsulot bor, qisqartirish tartibi yozilgan |
| To'p boshqaruvi zavqli chiqmaydi | O'rta | Halokatli | 1-bosqich faqat shunga bag'ishlangan |
| Animatsiya arzon ko'rinadi, 22 kishi doim ekranda | Yuqori | Katta | Stilizatsiya, tayyor to'plam, IK, yaqindagilarga ustunlik |
| Matchlar bir-biriga o'xshaydi | O'rta | Katta | 6 uslub, topshiriqlar, match bahosi, shaxsiy raqobat |
| 2 GB video xotira yetmaydi | O'rta | O'rta | 1-bosqichda o'lchanadi, 5-bosqichgacha karta yangilanadi |
| Football Life Simulator tuzalib ketadi | O'rta | O'rta | Ustunligimiz haqiqiy 11×11 gameplay, uni yamoq bilan qo'shish qiyin |
| Voqealar takrorlanib zeriktiradi | O'rta | O'rta | 200 voqea, sovish vaqti, xotira belgilari |
| Huquqiy da'vo | Past | Katta | O'ylab topilgan nomlar, yurist tekshiruvi |

## 9. Bozor va chiqarish

- **Talab bor:** Football Life Simulator'ni SteamSpy bahosiga ko'ra 100–200 ming kishi olgan, lekin bir vaqtdagi eng ko'p o'yinchi atigi 636 ta bo'lgan. Odamlar g'oyani sotib oladi, keyin tashlab ketadi. Bizning vazifa ularni ushlab qolish.
- **Asosiy va'da:** "Bitta futbolchi. To'liq 11×11 match. Butun karyera." Dizayndagi raqiblar jadvalida bu uchalasini ochiq shahar bilan birga beradigan o'yin yo'q.
- **Narx:** taxminan 13–15 $. Yakuniy qaror demo natijasidan keyin.
- **Early Access faqat 6-bosqichdan keyin**, ya'ni karyera boshidan oxirigacha o'ynaladigan bo'lganda. Yarim tayyor chiqarish raqibga eng ko'p salbiy sharh keltirgan.
- **Tartib:** 2-bosqichdan boshlab qisqa gameplay videolari → 5-bosqichda Steam sahifasi va demo → Steam Next Fest → Early Access yoki 1.0.
- **Majburiy to'lov:** Steam Direct, har bir o'yin uchun 100 $. O'zbekistondan to'lov va soliq shartlarini ro'yxatdan o'tishdan oldin tekshirish kerak.

## 10. Birinchi amaliy qadamlar

Hech narsa o'rnatish shart emas. 5×5 3D match tayyor: [prototip/5x5-3d-sinov.html](../prototip/5x5-3d-sinov.html).

1. ~~5×5 3D gameplay~~: ma'qullandi, 2026-12-25.
2. 5×5 karyera, K1–K5 yozildi (oxirgisi: balans, mavsum maqsadlari, birinchi soat, ovoz): `prototip/karyera.html`. Endi siz o'ynab ko'rasiz ([3-karyera-5x5.md](3-karyera-5x5.md), 11-bo'lim).
3. ~~O'yinni GitHub'da havola orqali ochiladigan qilish~~: tayyor, 2026-12-25. Havola: https://hinklab.github.io/owfootball/ (repozitoriy `hinklab/owfootball`, ochiq). Joylanadigan nusxa `sayt/` papkasida, u alohida git repozitoriy. Yangilash: `node prototip/karyera/yig.js`, keyin `sayt/` ichida commit va push. Sahifa bir necha daqiqada yangilanadi. Havolada K5 va undan keyingi tuzatishlar turibdi (2026-12-25 da yangilandi). Oldingi versiyalarda boshlangan karyera yangi versiyada ham ochiladi.
4. Mobil boshqaruv hali yo'q: o'yin klaviatura va sichqonchada boshqariladi.

## 11. Qarorlar

| Savol | Javob | Holati |
|---|---|---|
| Hozir nima ustida ishlanadi? | Faqat uzluksiz 5×5, 3D | **Siz tanladingiz**, 2026-12-24 |
| Yakuniy match qanday? | Uzluksiz 11×11 | 2026-12-24 da tanlangan, brauzer sinovi zerikarli chiqdi, qayta ko'riladi |
| Dvijok? | Three.js, Unity'siz | **Siz tanladingiz**, 2026-12-24 |
| To'p bilan o'ynash qaysi usulda? | FIFA Street (2012) mexanikasi, nomlar o'zimizniki | **Siz tanladingiz**, 2026-12-25 |
| Raqib va sheriklar aqli? | Reja: [4-aql-rejasi.md](4-aql-rejasi.md). A0 (o'lchov va kuzatuv) tayyor, A1 (sheriklarning to'psiz harakati) va A2 (to'pli qaror) yozildi, faqat sinov sahifasida yoqiladi | 2026-12-26, A1 va A2 bahongizni kutyapti |
| Futbolchi modeli va harakati? | Tayyor odam modeli (Microsoft Rocketbox) va yozib olingan yugurish, zarba (CMU). O'nta futbolchining hammasida | **Siz tanladingiz**, 2026-12-25 |
| Gameplay bosqichi tugadimi? | Ha, siz sifatni ma'qulladingiz | **Siz tasdiqladingiz**, 2026-12-25 |
| Keyingi bosqich? | 5×5 atrofidagi karyera: mahalladan boshlash, boshida zaxira, fintlar qulflanmaydi, 2×2 daqiqa | **Siz tasdiqladingiz**, 2026-12-25 |
| Standart match uzunligi? | 2×6 daqiqa | Taxmin, 2-bosqichda sinaladi |
| Haftasiga necha soat, necha kishi? | Bir kishi, soat noma'lum | 1-bosqichdan oldin kerak |
| Shahar Markaziy Osiyo uslubidami? | Ha, Anorobod | 5-bosqichdan oldin tasdiqlash |
| O'yinning yakuniy nomi? | OWFootball (ishchi) | Steam sahifasidan oldin |
| Videokarta yangilanadimi? | 5-bosqichgacha | 5-bosqichdan oldin |

## 12. Manbalar

- [Unreal Engine apparat talablari](https://dev.epicgames.com/documentation/unreal-engine/hardware-and-software-specifications-for-unreal-engine)
- [Three.js](https://threejs.org/)
- [Football Life Simulator, SteamRaw](https://steamraw.com/app/3158270/football-life-simulator), [1.0 e'loni](https://store.steampowered.com/news/app/3158270/view/717920261052041232)
