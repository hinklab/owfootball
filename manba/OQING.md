# Haqiqiy odam modeli va harakat yozuvlari

2026-12-25 da yuklab olindi (67 MB, ikkala safar ham siz ruxsat bergan edingiz). Bu papka o'yinga kirmaydi: undan `prototip/5x5-3d/odam-data.js` (taxminan 2,5 MB) va `mos-data.js` (0,9 MB) yasaladi.

## Nima bor

| Papka | Nima | Qayerdan | Sharti |
|---|---|---|---|
| `rocketbox/model` | `Sports_Male_02`: skeletli futbolchi va 4 ta tekstura | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | MIT |
| `rocketbox/harakat` | 12 ta yurish, yugurish, to'xtash yozuvi | o'sha yer | MIT |
| `cmu` | 6 ta haqiqiy to'p tepish yozuvi (10_01, 02, 03, 05, 06 va 11_01) | [cmu-fbx](https://huggingface.co/datasets/gbionics/cmu-fbx), asli Carnegie Mellon universitetidan | pastda |
| `cmu/yurish` | 60 ta haqiqiy yozuv: yugurish, to'xtash, boshlash, burilish, yon qadam, himoya turishi (16, 102, 104, 127, 128-odamlar), 6,8 MB | o'sha yer | pastda |
| `ovoz` | 22 ta haqiqiy ovoz yozuvi: to'p tepish, muxlislar, qarsak (15,5 MB, 2026-12-26 da sizning ruxsatingiz bilan) | [freesound.org](https://freesound.org), fayl nomi yozuv raqami | 15 tasi CC0, 7 tasi CC BY |
| `skriptlar` | shu fayllardan `odam-data.js` va `mos-data.js` yasaydigan kod | o'zimizniki | |

## Shartlar

- **Rocketbox, MIT.** Sotiladigan o'yinda ham ishlatsa bo'ladi. Litsenziya matni ([LICENSE.md](rocketbox/LICENSE.md)) har nusxa bilan birga yurishi shart. U `odam-data.js` boshida bor, shuning uchun yig'ilgan sahifaning ichida ham bor.
- **CMU.** Sotiladigan mahsulotga qo'shsa bo'ladi, yozuvlarning o'zini alohida sotib bo'lmaydi. Minnatdorchilik matni: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." U ham `odam-data.js` boshida bor.
- **Ovozlar.** CC0 yozuvlar erkin. CC BY yozuvlar sotiladigan o'yinda ham ishlaydi, faqat muallifi ko'rsatilishi shart: ro'yxati `sayt/LITSENZIYALAR.md` da va `ovoz-data.js` boshida. Uchta fayl (264376, 651640, 651643) o'yinda ishlatilmagan. Qayta kesish: `prototip/5x5-3d` papkasida `python -I ovoz-yig.py`.
- O'yin sotuvga chiqqanda hammasi "Mualliflar" ekranida ham ko'rinishi kerak.

## O'zgartirilganlar

- Modeldagi asl forma o'rniga OWFootball formasi chizilgan (namuna: `docs/namuna/futbolchi-varaq.jpg`).
- Butsidagi begona yozuv o'chirilgan.
- Soch va ko'z rangi to'qroq qilingan, soch tolali qatlamlardan yasaladi.
- O'nta futbolchining hammasi shu bitta modeldan. Yuz shakli, teri, soch, soqol, ko'z va forma ranglari o'yin ichida o'zgartiriladi (`niqob.py` yasagan ikkita rang niqobi orqali). Boshqa odam modeli yuklanmagan.

## Qayta yasash

Python kerak (numpy, scipy, Pillow). Bir necha daqiqa ketadi:

```powershell
python -X utf8 D:\Game\OWFootball\manba\skriptlar\yasa.py
```

Natija `manba/skriptlar/od/` da chiqadi. `odam-data.js` o'z nomi bilan, `mos.js` esa `mos-data.js` nomi bilan `prototip/5x5-3d/` ga ko'chiriladi, keyin o'sha papkada `node yig.js` ishga tushiriladi.

## Kutilayotgan to'plam

Anderson Rohr, [Free mocap pack 05: Soccer](https://andersonrohr.gumroad.com/l/mocap_pack5): 21 ta futbol yozuvi (dribling, jonglyorlik, zarba, penalti, darvozabon, himoya, gol bayrami). Bepul, tijoriy o'yinda ishlatsa bo'ladi, to'plamning o'zini alohida tarqatib bo'lmaydi. Uni siz yuklab, ZIP faylni shu papkaga qo'yasiz. Asl fayllar GitHub'ga joylanmaydi.
