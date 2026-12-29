# OWFootball: loyiha haqida hammasi

Yozilgan: 2026-12-29. **Loyiha pauzada**, egasi hozir boshqa ishlar bilan band.

Bu fayl yangi Claude chati uchun: loyiha nima, nima qilingan, nima qolgan va qanday davom etiladi. Avval shuni o'qing. Chuqurroq kerak bo'lsa, [docs](docs) papkasidagi rejalarga o'ting.

**Yangi chatga shunday yozing:** "LOYIHA.md ni o'qib chiq va holatni qisqa aytib ber. Men aytmaguncha hech narsani boshlama."

---

## 1. Bir qarashda

| | |
|---|---|
| O'yin | Bitta futbolchining karyerasi: mahalla maydonidan Respublika ligasigacha |
| Match | 5×5 ko'cha futboli, 3D, 2×2 daqiqa, siz doim bitta odamni boshqarasiz |
| Namuna | Karyera New Star Soccer uslubida, to'p bilan o'ynash FIFA Street 2012 usulida, nomlar o'zimizniki |
| Texnologiya | JavaScript va Three.js, brauzerda ochiladi. Unity yo'q, hech narsa o'rnatilmaydi |
| O'yin havolasi | https://hinklab.github.io/owfootball/ |
| Sinov sahifasi | https://hinklab.github.io/owfootball/prototip/5x5-3d-sinov.html |
| Ombor | https://github.com/hinklab/owfootball, hammaga ochiq |

**Eng muhim uch narsa:**

1. Karyera o'yini to'liq o'ynaladi (K1–K5 tayyor).
2. Raqib va sheriklarning **yangi aqli** (A1–A4) yozilgan, lekin **karyerada yoqilmagan**, faqat sinov sahifasida ishlaydi. Egasi uni hali o'ynab baholamagan.
3. **A4 ning kodi hammasidan keyin yozilgan.** U omborda bor-yo'qligini 2-bo'limdagi usul bilan tekshiring.

---

## 2. A4 kodi qayerda

2026-12-29 da A4 (qarshi hujum va qayta bosim) faqat egasining noutbukida edi: `Desktop\Claude\owfootball` papkasi, `aql/a4-otish` tarmog'i, commit qilinmagan. GitHub'dagi `main` da esa A3 turgan edi.

**Tekshirish:** omborda `prototip/5x5/aql-sahna-otish.js` fayli bormi?

- **Bor bo'lsa,** A4 yuborilgan, hammasi joyida.
- **Yo'q bo'lsa,** A4 hali o'sha noutbukda. Uni qaytadan yozmang, avval egasidan noutbukdagi o'zgarishlarni yuborishni so'rang. `HOLAT.md` va `docs/4-aql-rejasi.md` ham bu holda A3 gacha bo'lgan holatni ko'rsatadi, A4 natijasi shu faylning 5-bo'limida.

---

## 3. Vaqt bo'yicha nima qilindi

| Sana | Ish |
|---|---|
| 2026-12-24 | O'yin dizayni va texnik reja. 11×11 brauzer sinovi zerikarli chiqdi, 5×5 tanlandi |
| 2026-12-25 | 5×5 3D match ma'qullandi. Karyera K1–K5 yozildi. O'yin havolaga chiqdi. Aql rejasi va o'lchov asbobi (A0) |
| 2026-12-26 | Haqiqiy ovozlar, sajda, pas yo'li, burchakda qisish. Yangi aql: A1 (sheriklar harakati), A2 (to'pli odam qarori), A3 (himoya). Telefonda qotish sababi topildi |
| 2026-12-28 | Loyiha noutbukka ko'chirildi. Kuchsiz kompyuterda tezlik tuzatildi, karyera yangilandi. Yangi 3D muxlis sinab ko'rildi |
| 2026-12-29 | A3 yakunlandi va GitHub'ga yuborildi. A4 yozildi va o'lchandi. Loyiha pauzaga qo'yildi |

---

## 4. Karyera: nima tayyor

Hikoya: 16 yoshli bola mahalla jamoasiga zaxira bo'lib kiradi. Otasi boshqargan maydonni buzib, o'rniga bino qurmoqchi. Birinchi mavsum savoli: asosiy tarkibga kirasizmi va maydon saqlanib qoladimi?

| Bosqich | Nima bor |
|---|---|
| **K1. Mavsum** | 18 haftalik mavsum, hafta rejasi, energiya, liga va kubok, tarkib uchun kurash, saqlash |
| **K2. Ko'nikma** | 6 ko'nikma (zarba, pas, dribling, tezlik, chidamlilik, himoya), 5 mashg'ulot sinovi, fintlarning 3 darajasi, klub formalari |
| **K3. Odamlar va pul** | Voqealar, munosabatlar, maydon hikoyasi, ish, do'kon, shartnoma |
| **K4. Yuqori ligalar** | 3 liga (Mahalla, Shahar, Respublika), 24 klub, transfer, 4 raqib uslubi, 3 xil maydon, jami 45 voqea |
| **K5. Sayqal** | Balans, mavsum maqsadlari, birinchi soat, ovoz, yangi interfeys |

Keyin qo'shilgani: tarkib ro'yxati va o'rin so'rash, darvozabon harakatlari, so'nggi hujum qoidasi, gol nishonlashlar, haqiqiy ovoz yozuvlari.

Eski saqlovlar yangi versiyada ochiladi. Batafsil: [docs/3-karyera-5x5.md](docs/3-karyera-5x5.md).

---

## 5. Yangi aql: nima tayyor

Maqsad: futbolchilar yolg'iz emas, birga o'ylasin. Biri joy ochadi, ikkinchisi kiradi, uchinchisi orqani yopadi.

| Bosqich | Nima | Holati |
|---|---|---|
| A0 | O'lchov va kuzatish asbobi | Tayyor |
| A1 | Sheriklarning to'psiz harakati, 9 xil harakat (devor, orqaga kirish va boshqalar) | Yozildi |
| A2 | To'pli odam qarori: pas, olib yurish, zarba, bir teginishda pas | Yozildi |
| A3 | Himoya: bosuvchi, qoplovchi, yo'l to'suvchi, muvozanat | Yozildi, o'lchandi |
| A4 | Qarshi hujum va qayta bosim | Yozildi, o'lchandi |
| A5 | Siz bilan o'ynash: sherik sizni tushunadi | Boshlanmagan |
| A6 | Klub uslublari va raqib sizning odatingizni o'rganishi | Boshlanmagan |
| A7 | Ko'rish burchagi, qiyinlik, karyera hisobini moslash | Boshlanmagan |

A1–A4 ning hammasi **egasining bahosini kutyapti**. Rejadagi qoida: raqam yaxshi bo'lsa ham, egasiga yoqmasa, bosqich tugamagan hisoblanadi.

### Hozirgi raqamlar

Kompyuter o'ziga qarshi o'ynagan. A3: 179 ta match, A4: 227 ta, yulduzchali qatorlarda 145 ta.

| O'lchov | A3 | A4 | Mo'ljal | |
|---|---|---|---|---|
| Gol, ikki jamoa | 4,36 | 4,78 ± 0,25 | 4,5–6 | Yetdi |
| Zarba, ikki jamoa | 15,5 | 16,0 | 12–16 | Chegarada |
| Qarshi hujumdan gol ulushi | 8% | 12% | 25–35% | **Yetmadi** |
| Pas aniqligi | 81% | 80% | 80%+ | Yetdi |
| Bir teginishda pas | 12% | 14% | 12–18% | Yetdi |
| Uch va undan ko'p pasli hujum | 45% | 42% | 40%+ | Yetdi |
| Orqaga pas | 19% | 18% | 25% dan kam | Yetdi |
| Ochiq sherik yo'q | 26% | 27% | 25% gacha | **Yetmadi** |
| To'p ortidagi himoyachi | 2,55 | 2,43 | 2,8+ | **Yetmadi** |
| To'pni olgach 3 soniyada siljish* | 3,5 m | 4,8 m | | |
| To'pni 5 soniyada qaytarib olish* | 39% | 42% | | |

Yangi aql eskisini 58 matchda o'rtacha 3,74:1,19 yutadi.

### Klub uslublari A4 bilan

| Uslub | Gol | Zarba | Nimasi seziladi |
|---|---|---|---|
| Bosim | 5,70 | 18,6 | Ochiq o'yin, gol eng ko'p. Zarba juda ko'p |
| Chuqur | 3,94 | 13,8 | Yopiq o'yin, gol eng kam |
| Qarshi | 4,95 | 16,2 | Qarshi hujumi ikki barobar xavfli |
| Ko'cha | 4,73 | 15,6 | Deyarli sezilmaydi |

Oson va qiyin daraja to'g'ri ishlaydi (oson +0,71, qiyin −0,78 gol farqi, 41 tadan match).

### A4 qanday ishlaydi

- **Qarshi hujum:** to'p olinganda oldinda ko'pi bilan 2 raqib bo'lsa boshlanadi, eng ko'pi 6 soniya va 4 pas. Ikki sherik ikki qanotga otiladi, eng orqadagisi qoladi.
- **Qayta bosim:** to'p oldinda yo'qotilsa, ikki kishi 3 soniya siqadi, qolganlari qaytadi.
- **Sonlar:** `prototip/5x5/aql.js` dagi `OTI`. `T: 0` qarshi hujumni, `Tq: 0` qayta bosimni o'chiradi.

```js
OTI = { T: 6, n: 2, bx: 4, fx: 13, pas: 4, kim: 2, yx: 10, yy: 6, t0: 0.12, bosh: 1.3, old: 0.06, orq: 0.08,
        yur: 0.1, yon: 0.04, kut: 0.17, o1: 3, o2: 5, yoch: 0.6, Tq: 3, qx: -6, qd: 8 }   // SOZ.zmin: 0.15
```

**25% ga nega yetmadi.** Gol to'p olingandan keyin 6 soniyada bo'lishi kerak, hujumlarning deyarli yarmi ungacha uziladi. Hujum tezlashtirilsa ulush 11% ga chiqdi, lekin zarba 17,8 ga ko'payib, o'yin shoshqaloq bo'ldi. 25% taxminiy mo'ljal edi, uni pasaytirish kerak bo'lishi mumkin.

Batafsil: [docs/4-aql-rejasi.md](docs/4-aql-rejasi.md).

---

## 6. Tezlik, telefon va modellar

- **Noutbuk (Intel UHD, 1920×1080).** Match 31–36 dan 46–54 FPS ga chiqdi. Og'ir qirra silliqlash o'rniga yengili qo'yildi va grafika pog'onasi xatosi tuzatildi. Karyerada ham bor.
- **Telefon.** Menyular ochiladi, lekin match o'ynalmaydi: tugmalar yo'q. Qotish sabablaridan biri (grafika pog'onasi) tuzatildi, haqiqiy telefonda sinalmagan. Qolgani boshlanmagan.
- **Yangi 3D muxlis.** Sinov sahifasida bor ("Muxlislar: Eski / Yangi"), karyerada yo'q. Tezlikni oshirmadi. Hamma bir xil o'tiradi va qimirlamaydi.
- **ForgeGUI.** Ulangan, lekin 3D model ham, ovoz ham faqat **pullik tarifda** ochiladi. Hech narsa yasalmadi. Bepul yo'l: odamlar Microsoft Rocketbox'dan, ovozlar freesound.org dan.

---

## 7. Ma'lum kamchiliklar

- Ikki hujum sahnasi chegaradan sal past: "Devor qaytadi" (57%, kerak 60%) va "Bosimdan chiqish" (68%, kerak 70%).
- Ko'cha uslubi yangi aqlda sezilmaydi, Bosim uslubida zarba juda ko'p.
- To'p ortidagi himoyachilar soni mo'ljaldan kam.
- Karyerada narx va maoshlar taxminiy. Do'konga pul sarflanmasa, Respublikada ko'p pul yig'ilib qoladi.
- Bir marta match zaxiradan kirishda o'zi pauza bo'lib qolgan, 20 dan ortiq urinishda takrorlanmadi. Himoya qo'yilgan, sababi isbotlanmagan.
- Noutbukda ba'zan 46 FPS gacha tushadi, uzoqdagi mayda yozuvlar biroz yemirilgan ko'rinadi.

---

## 8. Keyin nima qilish mumkin

### Rejadagi navbat

| № | Ish | Nima beradi |
|---|---|---|
| 1 | **Egasi 2 ta match o'ynaydi** (sinov sahifasi, "Yangi" aql) | A1–A4 yoqdimi, qarshi hujum mo'ljali qancha bo'lsin |
| 2 | **Yangi aqlni karyerada yoqish** | Hamma ish o'yinchiga ko'rinadi. Faqat egasi "yoqamiz" desa |
| 3 | **T1. Telefonda qotmasin** | Menyu tez ochiladi, telefon rejimi |
| 4 | **A5. Siz bilan** | Yugursangiz sherik tushunadi, pas berib yugursangiz qaytaradi |
| 5 | **T2. Telefonda o'ynash** | Ekrandagi tugmalar, matchni telefonda o'ynash |
| 6 | **A6. Uslub va moslashish** | Har klub boshqacha o'ynaydi, raqib odatingizni o'rganadi. Ko'cha va Bosim shu yerda tuzatiladi |
| 7 | **A7 va T3. Sayqal** | Ko'r nuqta, qiyinlik, telefon menyusi |

**Tavsiya:** 1, keyin 2. Aql uchun ko'p ish qilingan, lekin karyera o'ynayotgan odam uni hali ko'rmayapti.

### Yangi aqlni karyerada yoqish uchun

1. `prototip/karyera/yig.js` hozir `aql.js` ni ataylab olib tashlaydi, uni qo'shish kerak.
2. Matchga `aql: [Aql.YANGI, Aql.YANGI]` berilishi kerak. Sinov sahifasida bu `prototip/5x5-3d/view.js` dagi `createMatch` chaqiruvida.
3. O'ynalmagan matchlar formulasi yangi gol soniga moslanadi (rejada A7).
4. Eski saqlov ochilishi, FPS va bitta to'liq mavsum sinaladi.

### Boshqa g'oyalar (rejada yo'q yoki uzoqroq)

- Yana 2–3 xil muxlis, golda turib sakrashi va qarsak chalishi.
- Do'kon va maosh balansi, ayniqsa Respublika ligasida.
- Gamepad: kodda bor (`view.js`), lekin alohida sinalgani hujjatlarda yozilmagan. Tekshirib, tugmalarini sozlash.
- Ochiq dunyo va shahar hayoti: [docs/1-oyin-dizayni.md](docs/1-oyin-dizayni.md), 9-bo'lim.
- Steam'ga chiqarish: [docs/2-texnik-reja.md](docs/2-texnik-reja.md), 9-bo'lim. Undan oldin yakuniy nom va "Mualliflar" ekrani kerak.
- 11×11 match: brauzer sinovi zerikarli chiqqan, hozir qilinmaydi.

---

## 9. Egasidan kutilayotgan javoblar

- Yangi aql (A1–A4) yoqdimi? O'yin jonlimi yoki shoshqaloqmi?
- Qarshi hujum gollari ulushi 12% da qolsinmi yoki oshirilsinmi?
- Yangi ovozlar, pas yo'li va burchakdagi siquv yoqdimi?
- Ketma-ket 17 ta match qiziqmi? Ikkinchi mavsumni boshlagingiz keladimi?
- To'rt klub uslubi o'yinda seziladimi?
- Raqib sizning odatingizni o'rgansinmi (A6)? Tavsiya: o'rta va qiyinda ha, osonda yo'q.

---

## 10. Fayllar qayerda

| Joy | Nima |
|---|---|
| `index.html` | Tayyor karyera o'yini. **Qo'lda tahrirlanmaydi**, yig'ib chiqariladi |
| `prototip/5x5-3d-sinov.html` | Tayyor sinov sahifasi, bu ham yig'iladi |
| `prototip/5x5/sim.js` | Match qoidalari, to'p fizikasi va eski aql |
| `prototip/5x5/aql.js` | Yangi aql. Sozlanadigan sonlar: `SOZ` (hujum), `HIM` (himoya), `OTI` (o'tish, A4) |
| `prototip/5x5/aql-sahna*.js` | Aql uchun tayyor sinov sahnalari |
| `prototip/5x5-3d/` | 3D: `sahna.js` maydon, `tana.js` futbolchi, `harakat.js` harakat, `view.js` boshqaruv, `ovoz.js` ovoz, `kuzatuv.js` aqlni kuzatish |
| `prototip/karyera/` | `core.js` qoidalar, `ui.js` ekranlar, `voqealar.js` voqealar, `malumot.js` klublar va narxlar, `sinovlar.js` mashg'ulotlar |
| `prototip/asboblar/` | Sinov asboblari, izohi [OQING.md](prototip/asboblar/OQING.md) da |
| `prototip/11x11/` | Eski 11×11 sinovi, ishlatilmaydi |
| `manba/skriptlar/` | Model va harakatlarni tayyorlaydigan Python kodi |
| `docs/` | 1 dizayn, 2 texnik reja, 3 karyera, 4 aql |
| `LITSENZIYALAR.md` | Ishlatilgan model va ovozlarning mualliflari |

**Omborda yo'q narsalar** (davom etish uchun shart emas): model, harakat va ovozlarning asl yozuvlari eski kompyuterda, `D:\Game\OWFootball\manba`. Yangi muxlisning asl fayllari va uni yasagan skript noutbukda, `manba/rocketbox/muxlis`.

---

## 11. Ishga tushirish va tekshirish

Kerak: Git, Node.js 20+, Chrome yoki Edge. `npm install` kerak emas.

```powershell
git clone https://github.com/hinklab/owfootball.git
```

Yig'ish:

```powershell
node prototip/5x5-3d/yig.js
```

```powershell
node prototip/karyera/yig.js
```

Birinchisi sinov sahifasini, ikkinchisi karyerani (`index.html`) yig'adi. **Karyerani o'zgartirish so'ralmagan bo'lsa, ikkinchisini ishlatmang.** `main` ga yuborilgan narsa bir necha daqiqada havolada hammaga ko'rinadi.

Tekshiruvlar:

| Buyruq | Kutilgan natija |
|---|---|
| `node prototip/asboblar/tenglik-2d.js` | Ikki qator bir xil |
| `node prototip/asboblar/tenglik-3d.js` | 9/9 |
| `node prototip/5x5/aql-sahna.js 60` | Kamida 18/20 |
| `node prototip/5x5/aql-sahna-himoya.js 40` | 12/12 |
| `node prototip/5x5/aql-sahna-otish.js 60` | 9/9 (A4 bilan birga keladi) |
| `node prototip/5x5/aql-olchov.js 36 4` | Eski va yangi aql jadvali |
| `node prototip/karyera/sinov.js 200` | Xato yo'q |

- **O'lchov tasodifga juda sezgir.** Bitta matchda gol soni taxminan ±2 ga tebranadi. Variantlarni solishtirish uchun har biriga 100–200 match kerak, g'olib yangi matchlarda qayta tekshiriladi.
- **Bulutdagi chat uchun:** `brauzer.js` Windows'dagi Edge bilan ishlaydi, boshqa tizimda fayl boshidagi yo'l almashtiriladi. FPS ni bulutda o'lchab bo'lmaydi, u haqiqiy kompyuterda tekshiriladi.

Yangi aqlni ko'rish: sinov sahifasi → **Sinov sozlamalari** → **O'yinchilar aqli: Yangi** → **Matchni boshlash** yoki **Aqlni kuzatish**. Match paytida **N** kim nima qilayotganini ko'rsatadi.

Karyera saqlovi brauzerda turadi va boshqa kompyuterga o'zi o'tmaydi: **Men → Faylga saqlash**, keyin u yerda **Saqlangan faylni ochish**.

---

## 12. Claude uchun qoidalar

**Muloqot**
- Javoblar va o'yin matni o'zbekcha, lotin yozuvida, sodda tilda, texnik so'zlarsiz.
- Natija jadvalda ko'rsatiladi. Yetmagan mo'ljal va tekshirilmagan narsa ochiq aytiladi.

**Ish tartibi**
- Bosqichma-bosqich: so'ralgan bosqich tugagach to'xtaladi, keyingisi so'zsiz boshlanmaydi.
- GitHub'ga faqat egasi aytganda yuboriladi.
- Dastur o'rnatilmaydi. Yangi fayl (model, ovoz) yuklashdan oldin manbasi va hajmi aytilib, ruxsat so'raladi.
- ForgeGUI krediti va har qanday pulli narsa so'ramasdan ishlatilmaydi.
- Ombor hammaga ochiq: parol, kalit va shaxsiy pochta yozilmaydi. Commit `hinklab` nomidan, GitHub'ning yashirin (`noreply`) pochtasi bilan qilinadi.

**O'yin**
- Faqat bitta futbolchi boshqariladi. 5×5, 11×11 emas.
- Begona brend, klub va futbolchi nomlari ishlatilmaydi.
- `sim.js` o'zgarsa, 2D natija bitigacha bir xil va 3D 9/9 bo'lishi shart.
- Yangi versiyadan oldin eski saqlov ochilishi sinaladi.
- Yangi aqlning bir hisob qadami o'rtacha +0,2 ms dan, eng og'iri 3 ms dan oshmaydi.
- Sajdada futbolchi doim bir tomonga qaraydi va oldida hech kim bo'lmaydi.

**Qaytmasligi kerak bo'lgan shikoyatlar**
- So'ralmagan orqaga pas.
- Yakkama-yakka chiqqan sherik urmasligi.
- Qaytgan to'pga yaqin turgan odam bormasligi.
- Yo'l yopiq bo'lsa ham pas berish.
- Burchakda raqiblar siquvga kelmasligi.
- Muxlislarning doimiy g'ing'illashi.
- Tugma atrofidagi sariq chiziq.

---

## 13. Hujjatlar

| Fayl | Nima uchun |
|---|---|
| **LOYIHA.md** | Shu fayl: umumiy ko'rinish, birinchi o'qiladi |
| [HOLAT.md](HOLAT.md) | Qisqa kundalik holat |
| [docs/1-oyin-dizayni.md](docs/1-oyin-dizayni.md) | Katta orzu: to'liq o'yin qanday bo'lishi mumkin |
| [docs/2-texnik-reja.md](docs/2-texnik-reja.md) | Texnologiya tanlovi, qarorlar, Steam |
| [docs/3-karyera-5x5.md](docs/3-karyera-5x5.md) | Karyera rejasi, K1–K5 natijalari, telefon rejasi |
| [docs/4-aql-rejasi.md](docs/4-aql-rejasi.md) | Aql rejasi va har bosqichning o'lchovlari |

Ish davom etganda shu faylning 2, 5, 8 va 9-bo'limlari yangilanadi.
