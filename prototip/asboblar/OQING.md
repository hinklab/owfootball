# Sinov asboblari

Hammasi shu papkadan ishga tushiriladi. Node 20+ kerak, `.py` fayllarga Python va numpy.

| Buyruq | Nima tekshiradi | Kutilgan natija |
|---|---|---|
| `node tenglik-2d.js` | 2D qoidalar o'zgarmaganini | Ikki qator bir xil |
| `node tenglik-3d.js` | 3D qoidalar yangi qoidalar o'chirilganda o'zgarmaganini | 9/9 |
| `node ../5x5/aql-olchov.js 36 4` | Hozirgi va yangi aql jadvali, 1 daqiqa | docs/4 dagi jadval |
| `node ../5x5/aql-sahna.js 60` | 20 ta hujum sahnasi | kamida 18 tasi |
| `node ../5x5/aql-sahna-himoya.js 40` | 12 ta himoya sahnasi | 12/12 |
| `node ../5x5/aql-sahna-otish.js 60` | 9 ta o'tish sahnasi | 9/9 |
| `node ../karyera/sinov.js 200` | 800 karyera mavsumi | Xato yo'q |
| `bash himoya-olchov.sh nom '{}' x 0 14` | 56 match, himoya tafsiloti. Ikkinchi so'z: sinab ko'riladigan sonlar, masalan `'{"bo":1.3}'`; `x` o'rniga `duel` (yangi himoya eskisiga qarshi) yoki `siz` | |
| `node sonlar-namuna.js 540 n.jsonl`, keyin `python sonlar-hisob.py n.jsonl` | Har match tasodifiy sonlar bilan: qaysi son nimaga ta'sir qiladi | |
| `node brauzer.js sahifa-karyera.js SAHIFA` | Karyera ochiladi, match boshlanadi, saqlov qoladi | sahifa xatolari: yo'q |
| `node brauzer.js sahifa-aql.js SINOV_SAHIFASI` | Yangi aql sinov sahifasida | 75 FPS, xato yo'q |
| `node brauzer.js telefon-sekin.js SAHIFA` | Kuchsiz telefon taqlidi | T1 dan keyin 45+ FPS |

SAHIFA: `file:///` bilan boshlangan to'liq manzil yoki https://hinklab.github.io/owfootball/. `brauzer.js` Windows dagi Edge ni ishlatadi, boshqa tizimda yo'li fayl boshida almashtiriladi. Tezlik o'lchanayotganda boshqa og'ir ish yurmasin.
