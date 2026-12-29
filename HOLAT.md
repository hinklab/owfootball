# OWFootball: hozirgi holat (2026-12-29)

Boshqa kompyuterda davom etish uchun shu fayl yetarli. O'yin: https://hinklab.github.io/owfootball/

## Bu qanday o'yin

Bitta futbolchining karyerasi. New Star Soccer uslubida, match 5×5 ko'cha futboli, 3D, brauzerda (Three.js, Unity'siz). Match his-tuyg'usi FIFA Street 2012 usulida, lekin o'z nomlarimiz bilan: begona brend, klub va futbolchi nomlari ishlatilmaydi.

## Nima tayyor

| Qism | Holati |
|---|---|
| Match (5×5, 3D) | Tayyor, sifatini ma'qullagansiz |
| Karyera K1–K5 | Tayyor: hafta, mashg'ulot, voqealar, do'kon, uch liga, transfer |
| Interfeys, haqiqiy ovozlar, nishonlashlar | Tayyor, yangi ovozlarga bahongiz kutilmoqda |
| Aql A0 (o'lchov asbobi) | Tayyor |
| Aql A1 (sheriklar harakati) | Yozildi, bahongiz kutilmoqda |
| Aql A2 (to'pli odam qarori) | Yozildi, bahongiz kutilmoqda |
| Aql A3 (himoya) | Yozildi va o'lchandi: gol 4,4 (kerak 4,5), daraja ishlaydi, bahongiz kutilmoqda |
| Aql A4 (qarshi hujum, qayta bosim) | Yozildi: gol 4,8 (mo'ljalda), qarshi hujum ulushi 12% (kerak 25%), bahongiz kutilmoqda |
| Aql A5–A7 | Boshlanmagan |
| Telefon | Sababi topildi, tuzatish boshlanmagan |

**Muhim:** yangi aql (A1–A4) hali karyerada yoqilmagan. Uni [sinov sahifasida](https://hinklab.github.io/owfootball/prototip/5x5-3d-sinov.html) ko'rasiz: "Sinov sozlamalari", "Yangi", keyin match boshlang yoki "Aqlni kuzatish" ni bosing.

## Keyin nima qilinadi

1. **Siz:** sinov sahifasida "Yangi" bilan 2 ta match o'ynab, hisobotni yuborasiz.
2. **T1. Telefonda qotmasin.** Sabablari va rejasi: [docs/3-karyera-5x5.md](docs/3-karyera-5x5.md), "Telefonda qotish" bo'limi. Eng kattasi: `sahna.js` dagi `watch()`: 2026-12-28 da tuzatildi, telefonda hali sinalmagan. Qolgani boshlanmagan.
3. **A3 tugadi** (2026-12-29). Gol 4,4: A4 dan keyin 4,8. Ko'cha uslubi yangi aqlda deyarli sezilmaydi, A6 da ko'riladi.
4. **A4 yozildi** (2026-12-29): qarshi hujum va qayta bosim. Qarshi hujum golining ulushi 12%, mo'ljal 25%: sizning bahongizdan keyin qaror qilinadi. Daraja ishlaydi. Uslublardan Bosim, Chuqur va Qarshi seziladi, Ko'cha yo'q (A6).
5. **A5. Siz bilan**, keyin **T2** (telefonda o'ynash tugmalari), **A6** uslub, **A7** va **T3** sayqal.
6. Siz "yoqamiz" desangiz, yangi aql karyerada yoqiladi.

To'liq reja: [docs/4-aql-rejasi.md](docs/4-aql-rejasi.md), 7-bo'lim.

## Sizdan kutilayotgan javoblar

- Yangi ovozlar, pas yo'li va burchakdagi siquv yoqdimi?
- Ketma-ket 17 ta match qiziq bo'lib turadimi? Ikkinchi mavsumni boshlagingiz keladimi?
- To'rt klub uslubi o'yinda seziladimi?
- Anderson Rohr harakat to'plami (ZIP) `manba/` papkasiga qo'yiladi, uni o'zingiz yuklaysiz.

## Boshqa kompyuterda davom ettirish

Kerak: [Git](https://git-scm.com), [Node.js](https://nodejs.org) 20 yoki yangiroq, Chrome yoki Edge.

```powershell
git clone https://github.com/hinklab/owfootball.git
```

Keyin `owfootball` papkasini Claude Code'da ochib, shunday yozing: "HOLAT.md ni o'qib, davom et".

- Karyerangiz (saqlov) brauzerda turadi va o'zi ko'chmaydi. Eski kompyuterda: **Men → Faylga saqlash**. Yangisida: **Saqlangan faylni ochish**.
- Yuborish uchun yangi kompyuterda GitHub'ga `hinklab` bilan o'zingiz kirasiz.
- Eski kompyuterga qaytsangiz, ishni `D:\Game\OWFootball\sayt` papkasida davom ettiring va avval `git pull` qiling. O'sha papka shu omborning o'zi.

## Fayllar qayerda

| Joy | Nima |
|---|---|
| `index.html` | Tayyor karyera o'yini. Qo'lda tahrirlanmaydi, yig'ib chiqariladi |
| `prototip/5x5/sim.js` | Match qoidalari va hozirgi aql |
| `prototip/5x5/aql.js` | Yangi aql (A1–A4) |
| `prototip/5x5-3d/` | 3D ko'rinish: `sahna.js` maydon, `tana.js` futbolchi, `harakat.js` harakat, `view.js` boshqaruv, `ovoz.js` ovoz |
| `prototip/karyera/` | Karyera: `core.js` qoidalar, `ui.js` ekranlar, `voqealar.js` voqealar |
| `prototip/asboblar/` | Sinov asboblari, izohi [OQING.md](prototip/asboblar/OQING.md) da |
| `docs/` | 1 dizayn, 2 texnik reja, 3 karyera, 4 aql rejasi |

Yig'ish:

```powershell
node prototip/karyera/yig.js
```

```powershell
node prototip/5x5-3d/yig.js
```

## Omborga kirmagan narsalar

Bular faqat eski kompyuterda, `D:\Game\OWFootball` da turibdi. Ishni davom ettirish uchun kerak emas, chunki ulardan yasalgan fayllar shu yerda bor.

- `manba/` dagi asl yozuvlar (77 MB): odam modeli, harakat va ovoz yozuvlari. Qayerdan olingani [manba/OQING.md](manba/OQING.md) da.
- Ikki rasm: `futbolchi-varaq.jpg` va `3d-solishtirish.jpg`. Ularda begona brend belgisi bor, ombor esa hammaga ochiq.

## Kelishilgan qoidalar (Claude uchun)

- Javoblar va o'yin matni o'zbekcha, lotin yozuvida, sodda tilda.
- Bosqichma-bosqich: so'ralgan bosqich tugagach to'xtaladi, keyingisi so'zsiz boshlanmaydi. GitHub'ga har safar foydalanuvchi aytgandagina yuboriladi.
- Hech narsa o'rnatilmaydi. Yangi fayl (model, ovoz, harakat) yuklashdan oldin ruxsat so'raladi.
- Faqat bitta futbolchi boshqariladi. 5×5, 11×11 emas.
- Qaytmasligi kerak bo'lgan shikoyatlar: so'ralmagan orqaga pas; yakkama-yakka chiqqan sherik urmasligi; qaytgan to'pga yaqin turgan odam bormasligi; yo'l yopiq bo'lsa ham pas berish; burchakda raqiblar siquvga kelmasligi; doimiy muxlis g'ing'illashi; tugma atrofidagi sariq chiziq.
- Sajda qilganda futbolchi doim bir tomonga qaraydi va oldida hech kim bo'lmaydi.
- `sim.js` o'zgarsa: 2D natija bitigacha bir xil, 3D yangi qoidalar o'chirilganda 9/9 bo'lishi shart (`prototip/asboblar`).
- Yangi versiya yuborilishidan oldin eski saqlov unda ochilishi sinaladi.
- Kompyuter: i5-9400F, GTX 750 Ti 2 GB, 75 Hz. Mo'ljal shu kompyuterda 1920×1080 da 75 FPS.
