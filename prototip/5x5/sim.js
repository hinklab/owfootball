/* OWFootball 5x5 sinov: match mantig'i.
   Ekran va tugmalar haqida hech narsa bilmaydi, shuning uchun Node'da ham, brauzerda ham ishlaydi.
   O'qlar: x maydon bo'ylab (-L..L), y eniga (-W..W), z balandlik. 0-jamoa +x tomonga hujum qiladi. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Sim = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const L = 22, W = 14, GW = 2, GH = 2, DT = 1 / 50;
  const JOG = 4.9, SPRINT = 7.3, REACH = 0.85;
  /* Ko'nikmalar (karyera): o.kon berilsa, har futbolchining p.k da oltita soni bor. Hamma formula 60 darajasiga nisbatan yozilgan:
     60 da (yoki o.kon berilmaganda) match aynan avvalgidek. KON: bitta ball nimani qancha o'zgartirishi, g: AI futbolchilarda shu ta'sirning ulushi, siz: siz boshqaradigan odamda.
     Jamoa kuchi natijani jadvaldagidek hal qilishi uchun g o'lchab topilgan, sizniki kattaroq: o'z o'sishingiz qo'lda sezilsin */
  const KON = { zarba: 0.012, kuch: 0.002, pas: 0.012, turt: 0.004, olish: 0.006, aldash: 0.006, tez: 0.0025, qadam: 0.004, nafas: 0.012, tutish: 0.006, dv: 0.004, g: 0.6, siz: 1.2, usul: 0.07 };
  const kd = (p, n) => (p.k ? (p.k[n] - 60) * p.kg : 0), kk = (v) => Math.max(0.5, Math.min(1.6, v)); // kk: ko'paytma haddan oshmasin
  const us = (p, n) => (p.us ? KON.usul * (p.us[n] - 1) : 0); // usul darajasi (1..3): raqib shu usulga ko'proq aldanadi
  // Qiyinlik bo'yicha yordam (oson, o'rta, qiyin): to'pga burish, to'pga yetish masofasi, uzoq to'psiz qolganda e'tibor
  const ASSIST = [0.8, 0.5, 0], LREACH = [1.15, 1, 0.85], UREACH = [1.3, 1.1, REACH], DRY = [1, 0.6, 0.2];
  // Qo'riqchi o'yinchining harakatiga shuncha soniya kech javob beradi: keskin burilish joy ochadi
  const LAG = [0.75, 0.45, 0.2];
  // To'p so'rash: necha soniya kuchda turadi va qanchalik ustun qo'yiladi
  const REQT = [4, 2.5, 1.6], REQK = [2, 1.6, 1.35], REQGATE = [0.14, 0.06, 0], REQWAIT = [0.18, 0.06, 0];
  // Tabiiy rejim: so'raganingizda yo'l yopiq bo'lsa, sherik uni eslab turadi (KUTT soniya) va ochilganingizda beradi. Avvaliga (KUTB) boshqaga pas berishga shoshilmaydi (KUTK), bosim ostida esa ochiqroq sherikka beradi
  const KUTT = 3.5, KUTB = 1.6, KUTK = 0.4, OCHIQ = 0.5, kutadi = (m) => m.o.tabiiy && m.o.kutPas !== false, sorovT = (m) => (kutadi(m) ? Math.max(KUTT, REQT[m.o.diff]) : REQT[m.o.diff]);

  /* `tabiiy` rejim (3D sinov): tana og'irligi bor, tezlik birdan paydo bo'lmaydi.
     Oldinga itarish tezlik oshgani sari kamayadi: a = A0 * (1 - v / V0), professional futbolchi uchun A0 7,5 m/s2, V0 9 m/s.
     Tormoz va burilishni oyoqning yerga ilashishi cheklaydi. Bu rejim yoqilmasa, quyidagilar ishlatilmaydi */
  const A0 = 7.5, V0 = 9, BRK = 7.5, LAT = 8.5, TAU = V0 / A0;
  const AVTO = [0.56, 0.48, 0.4], KUR = { u: [0.74, 0.68, 0.62], a: [0.33, 0.45, 0.58], s: 0.46 }; // Probel bosib turilganda bitta urinishning asosiy ehtimoli, F da 0.55
  const WIND = { zarba: 0.24, pas: 0.17, uz: 0.15, up: 0.12, osh: 0.21, uosh: 0.16 }; // oyoqni ko'tarib to'pga yetguncha ketadigan vaqt
  const FINT = { T: 0.46, land: 0.2, wait: 1.3 };
  /* To'pga har tegishga oyoq yetib borishi kerak: qaror qilingan paytdan XAB soniya keyin tegadi, ungacha to'p o'z holicha yumalaydi.
     p.touchT: navbatdagi tegishgacha qolgan vaqt, p.tr: shu tegishda bajariladigan maxsus ish, p.qab: birinchi tegish hali bo'lmagan, m.teg: raqibning to'pga urishi */
  const XAB = 0.11, OYOQ = 0.86; // oyoq tana markazidan shuncha uzoqqa yetadi
  const yetar = (m, p) => OYOQ + clamp((m.t - (p.tegT || 0) - 0.4) * 0.5, 0, 0.14); // to'pga yetolmay qolsa, oyog'ini cho'zib tegadi

  /* `kocha` rejimi: ko'cha futboli, yakkama-yakka kurash tasodifga emas, asosan vaqt va joyga bog'liq.
     Hujumchi to'p ustida turib himoyachining og'irligini bir tomonga tortadi va ikkinchi tomonga chiqadi; himoyachi masofa saqlab kutadi,
     to'p ochilganda tashlanadi. Tashlangan odam yo'nalishini o'zgartirolmaydi: to'pni o'sha payt olib qochsa, u o'tib ketadi.
     p.sb: to'p ustida turish, p.og: og'irligi qaysi tomonda (-1..1), p.hm: tashlanish, p.ayl: raqibni aylanib o'tish, p.chq: portlab chiqish */
  const SUR = 0.6, SEZDI = [0.45, 0.6, 0.75]; // taglikda to'p bir tomonda turadigan vaqt, raqib shu maromni payqash ehtimoli
  const HMT = [0.56, 0.47, 0.39], ALD = [1, 0.9, 0.76], QOCH = [0.15, 0.26, 0.38]; // raqib qiyinligiga qarab: tashlanish vaqti, aldanuvchanligi, o'zi qochib qolishi
  const USLUB = { panna: [30, 'Oyoq orasidan!'], osh: [25, "Ustidan oshirib o'tdingiz!"], vaqt: [15, 'Hamlasidan qochdingiz'], aldash: [15, "Aldab o'tdingiz"], fint: [10, 'Fint'], devor: [10, "Devor o'yini"], bir: [5, 'Bir teginishda pas'], havo: [20, "Havodan zarba"] };

  /* Jamoa uslubi (karyera raqiblari): o.uslub = [biz, ular], berilmasa match avvalgidek. bosim: yuqorida ikki kishi siqadi, chuqur: o'z yarmida kutadi,
     qarshi: to'pni olgach tez oldinga, kocha: yakkama-yakka va tez tashlanish.
     ikki: ikkinchi bosuvchi qancha masofadan keladi (ichida berilsa, faqat to'p shu chiziqdan chuqur kirganda); yop: qo'riqlash masofasi; past: himoya darvozaga qancha tortiladi; kut: to'p shu chiziqdan o'tmaguncha bosmaydi; bal: hujumda joyi qancha oldinda;
     otil: to'p olingach necha soniya oldinga otiladi; otb: shunda to'p bilan yorib borish istagi; qol: to'p shu chiziqdan chuqur kirmaguncha oldingi odam himoyaga qaytmaydi; tash, sez: tashlanish tezligi va pasga reaksiya; fint, yur, prog, sabr, uz: to'pli qarorlar */
  const TAKTIKA = {
    bosim: { ikki: 16, yop: 0.6, tash: 1.25, sez: 0.8, bal: 1, sabr: 0.7 },
    chuqur: { past: 0.45, kut: 3, ikki: 6, ichida: -5, yop: 0.6, tash: 1.4, bal: 3, otil: 4, otb: 0.2, prog: 0.05, sabr: 0.9, uz: 0.03 },
    qarshi: { past: 0.22, kut: 12, qol: -6, otil: 6, otb: 0.3, prog: 0.2, sabr: 0.8, sez: 0.85, uz: 0.08 },
    kocha: { yop: 0.9, tash: 1.25, fint: 2.2, yur: 0.07, sabr: 1.1 },
  };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const hyp = Math.hypot;
  const RAD = Math.PI / 180;

  // Turgan (yoki v0 tezlikda ketayotgan) odam t soniyada qancha yo'l bosadi
  function cover(t, v0) {
    if (v0 < 0) { t += v0 / BRK; if (t <= 0) return 0; const back = (v0 * v0) / (2 * BRK); return Math.max(0, cover(t, 0) - back); }
    const t1 = v0 < SPRINT ? TAU * Math.log((V0 - v0) / (V0 - SPRINT)) : 0, q = Math.min(t, t1);
    return V0 * q - (V0 - v0) * TAU * (1 - Math.exp(-q / TAU)) + SPRINT * Math.max(0, t - t1);
  }

  function rng(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const gauss = (m) => {
    const u = 1 - m.rnd(), v = m.rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  const ROLES = ['dv', 'orqa', 'chap', 'ong', 'old'];
  const TASKS = [
    { id: 'qaytar', text: "To'pni 3 marta qaytarib oling", need: 3 },
    { id: 'yarat', text: '2 marta zarbaga olib keladigan pas bering', need: 2 },
    { id: 'zona', text: "To'psiz vaqtning yarmini kerakli joyda o'tkazing", need: 50 },
  ];

  /* ---------- Match yaratish ---------- */

  function createMatch(o) {
    o = Object.assign({
      seed: 1, half: 120, role: 'qanot', rel: 50, hero: 1.6, energy: 80, diff: 1,
      user: true, bot: null, auto: false, tabiiy: false, kocha: false,
    }, o);
    if (!o.tabiiy) o.kocha = false;
    if (o.rd === undefined) o.rd = o.diff; // rd: raqib kuchi. diff faqat sizga beriladigan yordam, karyerada ikkalasi alohida beriladi
    const m = {
      o, rnd: rng(o.seed), t: 0, clock: 0, half: 1, phase: 'play', phaseT: 0,
      score: [0, 0], P: [], u: o.user ? (o.role === 'hujumchi' ? 4 : 3) : -1,
      b: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, px: 0, py: 0, pz: 0, owner: -1, held: false,
        last: -1, kicker: -1, kickT: -9, kind: '', passTo: -1, otsin: -1, rolled: {}, T: !!o.tabiiy, w: 0, sx: 0, sy: 0, fr: 0 }, teg: null,
      ctrl: 0, transT: -99, press: [-1, -1], marks: [{}, {}], icpt: [], brainT: 0,
      zone: { x: 0, y: 0, kind: 'joy' }, req: null, att: 1, shot: null, lastPass: null,
      scanT: -99, charge: 0, pasT: -1, buf: null, ev: [], prep: null, fs: { n: 0, ok: 0 }, auto: false, autoT: 0, autoR: false, autoB: false, avto: [0, 0],
      st: {
        shots: [0, 0], onT: [0, 0], pass: [0, 0], passOk: [0, 0], poss: [0, 0], saves: [0, 0],
        touch: new Array(10).fill(0), xg: [0, 0], tackles: [0, 0],
      },
      us: {
        rating: 6, log: [], touches: 0, touchTimes: [], onBall: 0, off: 0, inZone: 0, req: 0, reqOk: 0,
        goals: 0, assists: 0, key: 0, wins: 0, losses: 0, yoq: [0, 0], shots: 0, sprint: 0, scans: 0, decoy: 0,
        zoneHalf: [0, 0], cd: {}, passes: 0, passesOk: 0, passIn: 0, passGot: 0,
      },
      kc: { pot: 0, bank: 0, x: 1, t: -99, son: {}, oxir: '', hamla: [0, 0], urdi: [0, 0], qoch: [0, 0], panna: [0, 0, 0, 0], osh: [0, 0, 0, 0], chiq: [0, 0, 0, 0], reja: [0, 0] }, sinov: null, yopiq: false,
      aq: o.aql && o.tabiiy ? o.aql : [null, null], // aql.js: [biz, ular]. null bo'lsa, shu fayldagi hozirgi aql
      tk: o.uslub && o.tabiiy ? o.uslub.map((u) => TAKTIKA[u] || null) : [null, null], bos2: [-1, -1], yon: [0, 0], yon2: [-1, -1], bal: [-1, -1],
    };
    for (let i = 0; i < 10; i++) {
      const team = i < 5 ? 0 : 1;
      m.P.push({
        i, team, s: team ? -1 : 1, role: ROLES[i % 5], x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0,
        fx: team ? -1 : 1, fy: 0, dx: 0, dy: 0, run: false, N: 100, Z: 88, stun: 0, noT: 0, tackT: 0,
        think: m.rnd() * 0.3, pos: m.rnd() * 0.3, tx: 0, ty: 0, spot: null, got: 0, touchT: 0,
        shield: false, say: '', sayT: -9, diveT: -9, tab: !!o.tabiiy, ax: 0, ay: 0, fint: null, fintT: 0, fintN: -9, fool: null, sk: null, vk: null,
        sb: null, sbT: 0, og: 0, ox: 0, oy: 0, hm: null, ayl: null, chq: 0, jk: 0, sez: 0, reja: null,
        qab: null, tr: null, ish: '', k: o.kon ? o.kon[i] : null, kg: KON.g, us: null, tegT: -9, tdx: team ? -1 : 1, tdy: 0, oq: i % 5 === 2 ? -1 : 1,
      });
    }
    if (m.u >= 0) { m.P[m.u].Z = 40 + 0.6 * o.energy; m.P[m.u].kg = KON.siz; m.P[m.u].us = o.usul || null; }
    m.task = Object.assign({ done: 0, ok: false }, TASKS[Math.floor(m.rnd() * TASKS.length)], TASKS.find((q) => q.id === o.vazifa));
    kickoff(m, 0);
    if (o.mashq) drillStart(m);
    if (o.sinov) o.sinov.boshla(m, ichki); // karyera mashg'uloti: qadamlari tashqarida (karyera/sinovlar.js)
    return m;
  }

  function kickoff(m, team) {
    const at = { dv: [-20.6, 0], orqa: [-12, 0], chap: [-6, -8], ong: [-6, 8], old: [-4.5, 0] };
    for (const p of m.P) {
      let [ax, y] = at[p.role];
      if (p.team === team && p.role === 'old') ax = -0.4;
      p.x = p.px = ax * p.s; p.y = p.py = y; p.vx = p.vy = 0; p.fx = p.s; p.fy = 0;
      p.stun = p.noT = p.tackT = 0; p.spot = null; p.shield = false; p.tx = p.x; p.ty = p.y; p.fint = p.fool = p.sk = p.vk = null; p.ax = p.ay = 0; p.sb = p.hm = p.ayl = p.reja = null; m.fB = null; p.og = p.ox = p.oy = p.chq = p.jk = p.sez = p.sbT = 0; p.qab = p.tr = null;
    }
    const b = m.b, k = m.P.find((p) => p.team === team && p.role === 'old');
    Object.assign(b, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, px: 0, py: 0, pz: 0, sx: 0, sy: 0, w: 0, held: false,
      kicker: -1, passTo: -1, otsin: -1, kind: '', rolled: {} });
    m.phase = 'play'; m.shot = null; m.lastPass = null; m.req = null; m.buf = null; m.charge = 0; m.prep = null; m.teg = null; m.sinov = null; m.yopiq = false;
    m.ctrl = team; m.transT = -99; m.trailU = [];
    own(m, k, true, m.o.tabiiy ? 0.2 : 0);
    k.think = 0.5;
  }

  /* ---------- Yordamchi hisoblar ---------- */

  function nearestOpp(m, x, y, team, skipGK) {
    let d = 99, who = null;
    for (const p of m.P) {
      if (p.team === team || (skipGK && p.role === 'dv')) continue;
      const q = hyp(p.x - x, p.y - y);
      if (q < d) { d = q; who = p; }
    }
    return { d, p: who };
  }

  // Pas yo'li qanchalik ochiq: 0 yopiq, 1 ochiq
  // recv: oxirida kutib turgan qabul qiluvchi bor. Uning orqasidagi qo'riqchi to'pga undan oldin yetolmaydi,
  // faqat yopishib tursa xalaqit beradi
  function lane(m, x0, y0, x1, y1, team, v, recv) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.max(0.1, hyp(dx, dy));
    let best = 1;
    for (const p of m.P) {
      if (p.team === team) continue;
      const u = clamp(((p.x - x0) * dx + (p.y - y0) * dy) / (len * len), 0, 1);
      if (u <= 0.02) continue;
      const perp = hyp(p.x - (x0 + dx * u), p.y - (y0 + dy * u));
      if (recv && (1 - u) * len < 1.2) { best = Math.min(best, clamp((perp - 0.5) / 1.4, 0, 1)); continue; }
      const t = (u * len) / v;
      const margin = perp - 0.75 - (m.o.tabiiy ? cover(Math.max(0, t - 0.3), 0.8) : Math.max(0, t - 0.36) * 5.4);
      best = Math.min(best, clamp((margin + 0.9) / 2, 0, 1));
    }
    return best;
  }

  function xgAt(m, x, y, team) {
    const s = team ? -1 : 1, ax = Math.max(0.3, L - s * x);
    const open = Math.atan2(GW - y, ax) - Math.atan2(-GW - y, ax);
    let v = 0.95 * Math.pow(clamp(open / 1.1, 0, 1), 1.45);
    for (const p of m.P) {
      if (p.team === team || p.role === 'dv') continue;
      const gx = s * L - x, gy = -y, len = hyp(gx, gy);
      const u = ((p.x - x) * gx + (p.y - y) * gy) / (len * len);
      if (u < 0.02 || u > 1) continue;
      if (hyp(p.x - (x + gx * u), p.y - (y + gy * u)) < 0.75) v *= 0.55;
    }
    return v;
  }

  // T soniyada qancha yo'l bosadi va d metrdan keyin qanday tezlik qoladi: maysadagi to'p, k: tepilgandagi aylanishi (1: darrov yumalaydi)
  function yurar(v, k, T, d) {
    let s = v * k, x = 0; const h = DT;
    for (let t = 0; t < T - 1e-6 && v > 0.05; t += h) { const l = v - s; if (l > 0.1) { const j = Math.min(SIRG * h, l / 2.5); v -= j; s += 1.5 * j; } else s = v; const e = Math.max(0, v - yumal(v) * h) / v; v *= e; s *= e; x += v * h; if (d && x >= d) return v; }
    return d ? 0 : x;
  }
  const AYL = 0.45, PT_ = new Map(); // pasda to'p tepilgan zahoti 45% aylanadi
  function pasTez(d, va) {
    const a = Math.round(d * 5), c = Math.round(va * 10), k = a * 1000 + c; if (PT_.has(k)) return PT_.get(k);
    let lo = va, hi = 22; for (let i = 0; i < 14; i++) { const v = (lo + hi) / 2; if (yurar(v, AYL, 9, a / 5) < va) lo = v; else hi = v; } PT_.set(k, hi); return hi;
  }
  /* To'pga tegish. To'pning yo'li faqat oyoq (bosh, ko'krak, qo'l) yetib borgan lahzada o'zgaradi: shuning uchun har tegish oldindan rejalanadi.
     oldin: to'p T soniyadan keyin qayerda bo'ladi; olis: shunda u tanadan qancha uzoqda; tezT: D yo'lni T soniyada bosadigan tezlik */
  function oldin(b, T) { const c = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, T: b.T, w: b.w, sx: b.sx, sy: b.sy }; for (let n = Math.round(T / DT); n > 0; n--) ballPhys(c, DT); return c; }
  const olis = (p, c, T) => hyp(c.x - p.x - p.vx * T, c.y - p.y - p.vy * T), AYT = 0.75; // olib yurganda oyoq to'pni deyarli yumalatib chiqaradi
  function tezT(D, T, k) { let v = D / T; for (let i = 0; i < 3; i++) { const e = yurar(v, k, T); if (e < 1e-3) break; v = clamp((v * D) / e, 0, 14); } return v; }
  // To'p tananing ichidan o'tmaydi: yo'li tanaga juda yaqin bo'lsa, avval yoniga suriladi. (rx, ry) hozirgi, (gx, gy) keyingi joyi, tanaga nisbatan
  function chetla(p, rx, ry, gx, gy) {
    const ex = gx - rx, ey = gy - ry, l2 = ex * ex + ey * ey; if (l2 < 0.01) return [gx, gy, 0];
    const u = -(rx * ex + ry * ey) / l2; if (u < 0.05 || u > 0.95) return [gx, gy, 0];
    const qx = rx + ex * u, qy = ry + ey * u, q = hyp(qx, qy); if (q > 0.27) return [gx, gy, 0];
    const l = Math.sqrt(l2), nx = -ey / l, ny = ex / l, a = qx * nx + qy * ny, n = Math.abs(a) > 0.04 ? Math.sign(a) : (-p.fy * nx + p.fx * ny) * p.oq < 0 ? -1 : 1;
    return [nx * n * 0.44 + gx * 0.15, ny * n * 0.44 + gy * 0.15, n];
  }
  // to'pni T soniyadan keyin tanaga nisbatan (gx, gy) joyda bo'ladigan qilib suradi
  function surtez(p, c, x, y, gx, gy, T, mx) {
    const qx = gx - (c.x - x) + p.vx * T + p.ax * T * T * 0.42, qy = gy - (c.y - y) + p.vy * T + p.ay * T * T * 0.42, D = hyp(qx, qy); if (D < 0.04) return { vx: 0, vy: 0, T };
    const v = Math.min(mx || 11, tezT(D, T, AYT)); return { vx: (qx / D) * v, vy: (qy / D) * v, T };
  }
  const tezlik = (b, r) => { b.vx = r.vx; b.vy = r.vy; b.vz = 0; b.sx = r.vx * AYT; b.sy = r.vy * AYT; b.w = 0; };
  // Olib yurishdagi bitta turtki: yugurganda har qadamda, sprintda har ikki qadamda. c: to'pning tegish paytidagi, (x, y) futbolchining o'sha paytdagi joyi
  function turt(m, p, c, x, y) {
    const sp = hyp(p.vx, p.vy), yur = hyp(p.dx, p.dy) > 0.15, lead = p.shield ? 0.42 : 0.42 + 0.04 * sp; let dx = yur ? p.dx : p.fx, dy = yur ? p.dy : p.fy, T = (sp > 5.6 ? 0.5 : sp > 2.6 ? 0.32 : 0.28) * kk(1 - KON.turt * kd(p, 'dribling'));
    if (p.shield) { const o = nearestOpp(m, x, y, p.team, true); if (o.d < 3 && o.d > 0.1) { dx = x - o.p.x; dy = y - o.p.y; } }
    if (p.i === m.u && (m.buf || m.pasT >= 0 || m.charge > 0)) T = Math.min(T, 0.26); // tepishga tayyorlanyapti: to'pni uzoqqa surmaydi
    if (sp > 4.6 && !(p.run && p.N > 7)) { const e = 4.6 / sp; p = { ...p, vx: p.vx * e, vy: p.vy * e, ax: 0, ay: 0 }; T = 0.32; } // sekinlashayotgan bo'lsa to'pni ham shunga yarasha suradi
    const l = hyp(dx, dy) || 1, [gx, gy, yon] = chetla(p, c.x - x, c.y - y, (dx / l) * lead, (dy / l) * lead); if (yon) T = 0.2;
    if (!p.shield) { // yo'lda raqib bor: to'p uzoqqa surilmaydi, qisqa va tez-tez tegiladi
      const o = nearestOpp(m, x, y, p.team, true); if (o.d < 2.3 && (o.p.x - x) * dx + (o.p.y - y) * dy > 0.3 * o.d * l) { const k = clamp((o.d - 0.6) / 1.4, 0, 1), e = 0.68 + 0.32 * k; return surtez({ ...p, vx: p.vx * e, vy: p.vy * e }, c, x, y, gx, gy, Math.min(T, 0.22 + 0.1 * k)); }
    }
    return surtez(p, c, x, y, gx, gy, T);
  }
  // Navbatdagi rejalangan tegish: { n: necha qadamdan keyin, c: to'pning o'sha paytdagi joyi, vx, vy, vz: tegishdan keyingi tezligi, k: turi, q, u: oyoq va uning qaysi joyi }. Ko'rinish shundan foydalanadi
  function rejaTeg(m, p) {
    const b = m.b, ow = b.owner === p.i && !b.held, qd = (t) => Math.max(0, Math.ceil(t / DT - 1e-4) - 1), ber = (t, k, fn, o) => { const n = qd(t), c = oldin(b, n * DT), x = p.x + p.vx * n * DT, y = p.y + p.vy * n * DT, r = fn ? fn(c, x, y) : { vx: 0, vy: 0 }; return Object.assign({ n, c, x, y, k, vx: r.vx, vy: r.vy, vz: r.vz || 0 }, o); };
    if (m.teg && m.teg.i === p.i) { const g = m.teg; return ber(g.t, g.k, g.v, { xato: g.xato }); }
    if (!ow) return null;
    if (p.tr) return ber(p.tr.t, p.tr.k, p.tr.v, { q: p.tr.q, u: p.tr.u });
    if (m.prep && m.prep.i === p.i) return ber(m.prep.t, m.prep.k, () => ({ vx: m.prep.x * 14, vy: m.prep.y * 14 }));
    const f = p.fint; if (f && f.t < f.L) { const e = f.c[f.n]; if (!e) return null; const ox = f.n === f.c.length - 1; return ber(e[0] - f.t, 'fint', ox ? (c, x, y) => turt(m, chiqYon(p, f), c, x, y) : (c, x, y) => fintSur(p, f, c, x, y), { q: e[1] * f.s, u: e[2] }); }
    if (p.sb && !p.qab) return p.sb.k >= XAB ? { n: 0, c: b, k: 'taglik', vx: b.vx, vy: b.vy, vz: 0 } : ber(XAB - p.sb.k, 'taglik');
    if (p.touchT > 0.4) return null;
    return ber(p.touchT, p.qab ? 'qabul' : 'turt', (c, x, y) => (p.qab && c.z > 0.32 ? havoQabul(p, c, x, y) : turt(m, p, c, x, y)));
  }
  // havodagi to'p ko'krak, son yoki oyoqda so'nadi va oyoq oldiga tushadi
  function havoQabul(p, c, x, y) { const vz = c.z > 0.9 ? 0.6 : 1, tf = (vz + Math.sqrt(vz * vz + 19.62 * c.z)) / 9.81; let vx = (x + p.vx * tf * 0.9 + p.fx * 0.48 - c.x) / tf, vy = (y + p.vy * tf * 0.9 + p.fy * 0.48 - c.y) / tf; const v = hyp(vx, vy); if (v > 6) { vx *= 6 / v; vy *= 6 / v; } return { vx, vy, vz, T: tf }; }

  // d masofaga va tezlikda yetib boradigan boshlang'ich tezlik
  function passSpeed(d, va) {
    let v = va;
    for (let i = 0; i < 20; i++) v += ((1.6 + 0.22 * v) / v) * (d / 20);
    return Math.min(v, 21);
  }

  /* ---------- To'p ---------- */

  /* Tabiiy rejimdagi to'p: havo qarshiligi, yon aylanishdan egilish (b.w, m/s2), sakrash, taxta, to'r devor, ustun va to'sin.
     (sx, sy) aylanish: sirpanmay yumalayotgan to'pda u tezlikka teng. Tepilgan to'p avval maysada sirg'anadi va tez sekinlashadi,
     aylanishi tezligiga yetgach yumalaydi va uzoq ketadi. Ichi bo'sh shar uchun ishqalanish aylanishni tezlikdan 1,5 barobar tez o'zgartiradi */
  const POST = 0.165, SIRG = 3.4; // ustun yarim eni + to'p radiusi; sirg'anish sekinlashuvi (ishqalanish koeffitsienti 0,35)
  const yumal = (v) => 0.55 + 0.09 * v + 0.008 * v * v; // maysada yumalash qarshiligi, m/s2 (FIFA o'lchoviga yaqin: 3,5 m/s dagi to'p 5-6 m yumalaydi)
  function ballPhys3(b, dt) {
    let hit = 0; const sp = hyp(b.vx, b.vy), ox = b.x, oy = b.y;
    if (b.z > 0.01 || b.vz > 0.01) {
      const v = hyp(sp, b.vz), k = Math.max(0, 1 - 0.0125 * v * dt);
      b.vx *= k; b.vy *= k; b.vz = b.vz * k - 9.81 * dt;
      if (b.w && sp > 3) { const a = (b.w * dt) / sp, vx = b.vx; b.vx -= b.vy * a; b.vy += vx * a; }
    } else {
      const lx = b.vx - b.sx, ly = b.vy - b.sy, l = hyp(lx, ly);
      if (l > 0.1) { const j = Math.min(SIRG * dt, l / 2.5) / l; b.vx -= lx * j; b.vy -= ly * j; b.sx += 1.5 * lx * j; b.sy += 1.5 * ly * j; } else { b.sx = b.vx; b.sy = b.vy; }
      const v = hyp(b.vx, b.vy); if (v > 0) { const k = Math.max(0, 1 - (yumal(v) * dt) / v); b.vx *= k; b.vy *= k; b.sx *= k; b.sy *= k; } b.w *= 0.9;
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.z < 0) {
      b.z = 0;
      if (b.vz < -0.7) { // yerga urilganda ishqalanish tezlik bilan aylanishni bir-biriga yaqinlashtiradi: teskari aylangan to'p to'xtaydi, oldinga aylangani tezlashadi
        const e = clamp(0.68 - 0.012 * -b.vz, 0.5, 0.66), lx = b.vx - b.sx, ly = b.vy - b.sy, l = hyp(lx, ly), j = l > 0.05 ? Math.min(0.4 * (1 + e) * -b.vz, 0.4 * l) / l : 0;
        b.vz *= -e; b.vx -= lx * j; b.vy -= ly * j; b.sx += 1.5 * lx * j; b.sy += 1.5 * ly * j; b.w *= 0.5;
      } else b.vz = 0;
    }
    // balandda to'r devor bor: to'p urilib, pastga tushadi. Pastda taxta: qattiqroq qaytaradi
    const mesh = b.z > 1.06, e0 = mesh ? 0.28 : 0.62, tn = mesh ? 0.7 : 0.94, wy = W - 0.11, wx = L - 0.11;
    if (Math.abs(b.y) > wy) { b.y = Math.sign(b.y) * wy; if (Math.sign(b.vy) === Math.sign(b.y)) { hit = Math.abs(b.vy); b.vy *= -e0; b.vx *= tn; b.sx *= 0.6; b.sy *= 0.6; b.w = 0; } }
    if (Math.abs(b.x) > wx) {
      const s = Math.sign(b.x);
      if (Math.abs(ox) <= wx + 1e-6) {
        const k = clamp((wx - Math.abs(ox)) / Math.max(1e-6, Math.abs(b.x - ox)), 0, 1), cy = oy + (b.y - oy) * k, ay = Math.abs(cy), vs = b.vx * s;
        const dy = ay - (GW + 0.055), dz = b.z - (GH + 0.055), bar = ay < GW + 0.1 && Math.abs(dz) < POST, post = !bar && b.z < GH + 0.1 && Math.abs(dy) < POST;
        if ((bar || post) && vs > 0) { // ustun yoki to'sin: qayeriga tegsa, shunga qarab ichkariga, tashqariga yoki tepaga ketadi
          const o = (bar ? dz : dy) / POST, nx = -Math.sqrt(1 - o * o), t = bar ? b.vz : b.vy * Math.sign(cy), vn = vs * nx + t * o;
          if (vn < 0) { const j = -1.72 * vn; b.vx += s * j * nx; if (bar) b.vz = Math.min(8.5, b.vz + j * o); else b.vy += Math.sign(cy) * j * o; hit = -vn; b.w = 0; b.fr = 1; }
          if (b.vx * s > 0 && o < 0) { b.x = s * (wx + 0.02); if (bar) b.z = GH - 0.12; else b.y = Math.sign(cy) * (GW - 0.12); }
          else { b.x = s * wx; if (b.vx * s > 0) b.vx *= -0.3; }
        } else if (!(ay < GW && b.z < GH)) {
          b.x = s * wx;
          if (vs > 0) { hit = vs; b.vx *= -e0; b.vy *= tn; b.sx *= 0.6; b.sy *= 0.6; b.w = 0; }
        }
      } else { // darvoza ichida
        if (Math.abs(b.y) > GW - 0.1) { b.y = Math.sign(b.y) * (GW - 0.1); b.vy *= -0.3; }
        if (b.z > GH - 0.1) { b.z = GH - 0.1; b.vz = Math.min(0, b.vz); }
      }
    }
    return hit;
  }

  function ballPhys(b, dt) {
    if (b.T) return ballPhys3(b, dt);
    let hit = 0;
    const sp = hyp(b.vx, b.vy), ox = b.x, oy = b.y;
    if (b.z > 0.01 || b.vz > 0.01) {
      b.vz -= 9.81 * dt;
      const k = Math.max(0, 1 - 0.012 * sp * dt);
      b.vx *= k; b.vy *= k;
    } else if (sp > 0) {
      const k = Math.max(0, 1 - ((1.6 + 0.22 * sp) * dt) / sp);
      b.vx *= k; b.vy *= k;
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.z < 0) {
      b.z = 0;
      if (b.vz < -1.2) { b.vz *= -0.5; b.vx *= 0.86; b.vy *= 0.86; } else b.vz = 0;
    }
    const wy = W - 0.11, wx = L - 0.11;
    if (Math.abs(b.y) > wy) { b.y = Math.sign(b.y) * wy; if (Math.sign(b.vy) === Math.sign(b.y)) { hit = Math.abs(b.vy); b.vy *= -0.62; } }
    if (Math.abs(b.x) > wx) {
      const s = Math.sign(b.x);
      if (Math.abs(ox) <= wx + 1e-6) {
        // chiziqni kesgan nuqtaga qaraymiz: tez to'p bir qadamda devordan o'tib ketmasin
        const k = clamp((wx - Math.abs(ox)) / Math.max(1e-6, Math.abs(b.x - ox)), 0, 1), cy = oy + (b.y - oy) * k;
        if (!(Math.abs(cy) < GW - 0.05 && b.z < GH - 0.05)) {
          b.x = s * wx;
          if (Math.sign(b.vx) === s) { hit = Math.abs(b.vx); b.vx *= -0.6; }
        }
      } else { // darvoza ichida
        if (Math.abs(b.y) > GW - 0.1) { b.y = Math.sign(b.y) * (GW - 0.1); b.vy *= -0.3; }
        if (b.z > GH - 0.1) { b.z = GH - 0.1; b.vz = Math.min(0, b.vz); }
      }
    }
    return hit;
  }

  function kick(m, p, vx, vy, vz, kind, to) {
    const b = m.b;
    b.owner = -1; b.held = false; b.vx = vx; b.vy = vy; b.vz = vz || 0;
    { const k = kind === 'zarba' ? 0.1 : vz > 2 ? -0.35 : AYL; b.sx = b.vx * k; b.sy = b.vy * k; } // baland to'p teskari aylanib uchadi
    b.w = 0; b.kicker = b.last = p.i; p.qab = p.tr = null; p.tegT = m.t; b.kickT = m.t; b.kind = kind; b.zar = kind === 'zarba'; b.passTo = to === undefined ? -1 : to; b.rolled = {}; b.otsin = -1;
    p.noT = 0.35; p.shield = false;
    if (m.u >= 0 && to === m.u) { m.us.passIn++; m.brainT = 0; } // to'p tushadigan joy darhol ko'rinsin
    m.ev.push({ k: 'kick', i: p.i, v: hyp(vx, vy), x: b.x, y: b.y, z: b.z });
  }

  // Darvozabon to'pni qo'li bilan faqat jarima maydonida ushlaydi (maydondagi chiziq bilan bir xil: 6 x 12 m). Tashqarida oyog'i bilan o'ynaydi
  const qutida = (m, p) => (m.o.tabiiy ? L - Math.abs(p.x) < 5.9 && Math.abs(p.y) < 5.9 && L - Math.abs(m.b.x) < 6.1 && Math.abs(m.b.y) < 6.1 : L - Math.abs(p.x) < 6.5);
  function own(m, p, quiet, tc) { // tc: tabiiy rejimda birinchi tegishgacha qolgan vaqt, ungacha to'p o'z yo'lida ketadi
    const b = m.b, prev = b.last >= 0 ? m.P[b.last] : null;
    const wasPass = b.kind === 'pas' && b.kicker >= 0 ? m.P[b.kicker] : null, zar = b.zar, tepdi = b.kicker === m.u;
    b.zar = false; b.owner = p.i; if (tepdi && p.i === m.u) b.kicker = -1; // o'ziga oshirib olgan to'p: keyingi yo'qotish pas hisoblanmaydi
    b.last = p.i; b.passTo = -1; b.kind = '';
    b.held = p.role === 'dv' && qutida(m, p);
    if (!m.o.tabiiy || b.held) b.vz = b.z = 0;
    p.got = m.t; p.touchT = tc || 0; p.qab = m.o.tabiiy && !b.held ? { t: tc || 0 } : null; p.tr = null; p.think = (nearestOpp(m, p.x, p.y, p.team, true).d < 1.8 ? 0.4 : 0.8) + m.rnd() * 0.4;
    p.dir = p.role === 'dv' ? undefined : freeDir(m, p).a;
    if (m.o.kocha) { // Probel bilan olingan to'p tugma qo'yib yuborilguncha tana bilan yopiladi, to'p ustida to'xtab qolmaydi
      if (p.i === m.u && m.auto && !(wasPass && wasPass.team === p.team)) m.yopiq = true;
      egaKocha(m, p);
    }
    if (quiet) return;
    m.st.touch[p.i]++;
    if (wasPass) {
      if (wasPass.team === p.team && wasPass !== p) {
        m.st.passOk[p.team]++;
        m.lastPass = { from: wasPass.i, to: p.i, t: m.t };
        if (wasPass.i === m.u) m.us.passesOk++;
        if (p.i === m.u) m.us.passGot++;
      }
    }
    if (p.team !== m.ctrl) {
      m.ctrl = p.team; m.transT = m.t; m.marks = [{}, {}]; m.press = [-1, -1]; m.brainT = 0;
      m.ev.push({ k: 'turn', team: p.team });
      if (m.u >= 0) {
        if (p.i === m.u) { rate(m, 0.1, "To'pni qaytarib oldingiz", 'win', 2); m.us.wins++; task(m, 'qaytar', 1); }
        else if (prev && prev.i === m.u && p.team === 1 && !zar) { // darvozabon ushlagan yoki to'silgan zarba yo'qotish emas
          m.us.losses++; m.us.yoq[tepdi ? 1 : 0]++;
          if (prev.x < 0) rate(m, -0.2, "O'z yarmingizda to'p yo'qotdingiz", 'loss', 3);
        }
      }
    }
    if (p.i === m.u) {
      m.us.touches++; m.us.touchTimes.push(m.t);
      if (wasPass && wasPass.team === 0 && m.req && m.t - m.req.t < 6) { m.us.reqOk++; m.att = Math.min(1.1, m.att + 0.12); }
      m.req = null;
      m.ev.push({ k: 'mine' });
    }
  }

  /* ---------- Reyting ---------- */

  function rate(m, v, text, key, cd) {
    if (m.u < 0 || m.mashq) return;
    if (key) { if (m.us.cd[key] !== undefined && m.t - m.us.cd[key] < cd) return; m.us.cd[key] = m.t; }
    if (m.o.rey) v = text === 'Gol' ? 0.6 : text === 'Golli pas' ? 0.4 : v > 0 && key !== 'natija' ? v / 2 : v; // karyera shkalasi: 10,0 kamdan-kam chiqadi
    m.us.rating = clamp(m.us.rating + v, 3, 10);
    const row = m.us.log.find((r) => r.text === text);
    if (row) { row.v += v; row.n++; } else m.us.log.push({ text, v, n: 1 });
    m.ev.push({ k: 'rate', v, text });
  }
  function task(m, id, add) {
    if (m.u < 0 || m.task.id !== id || m.task.ok) return;
    m.task.done += add;
    if (m.task.done >= m.task.need) { m.task.ok = true; rate(m, 0.3, "Murabbiy topshirig'i bajarildi"); }
  }

  /* ---------- Zarba va pas ---------- */

  // Tabiiy rejimdagi zarba: gz bo'lsa sichqoncha ko'rsatgan balandlikka, bo'lmasa kuchga qarab.
  // Burchak ostidan darvozabondan uzoq burchakka urilganda to'p tashqaridan aylanib kiradi
  function aimShot(m, p, ty, power, gz, sig, d) {
    const b = m.b, me = p.i === m.u && m.o.bot === null, gx = p.s * L, dz = kd(p, 'zarba'), og = kk(1 - KON.zarba * dz), v = (14.5 + 10.5 * power) * kk(1 + KON.kuch * dz), sz = (me ? 0.05 + 0.011 * d + 0.12 * power : 0.2) * og; sig *= og;
    const over = Math.max(0, power - 0.93) / 0.07; // haddan ortiq kuch: to'p tepaga ketadi
    let zt = gz !== undefined ? gz : me ? 0.2 + 1.5 * Math.pow(power, 1.6) : m.rnd() < 0.38 ? 1 + 0.75 * m.rnd() : 0.12 + 0.5 * m.rnd();
    zt = Math.max(0.1, zt + gauss(m) * sz) + over * (0.3 + 0.8 * m.rnd());
    const g = m.P[p.team ? 0 : 5], side = Math.sign(ty - g.y) || 1, curl = power < 0.93 && d > 6 && Math.abs(p.y - ty) > 1.5 ? clamp((Math.abs(p.y - ty) - 1.5) / 4, 0, 1) * (2 + 2.5 * power) : 0;
    const t = (Math.exp(0.0125 * d) - 1) / (0.0125 * v), a = Math.atan2(ty - b.y, gx - b.x) + gauss(m) * sig, w = -side * p.s * curl;
    kick(m, p, Math.cos(a - (w * t) / (2 * v)) * v, Math.sin(a - (w * t) / (2 * v)) * v, clamp((zt - b.z + 4.905 * t * t) / t + 0.006 * v * (zt / t), zt < 0.3 && b.z < 0.2 ? 0.4 : -0.5 * v, 0.5 * v), 'zarba');
    b.w = w;
  }
  function shoot(m, p, ty, power, gz) {
    const s = p.s, gx = s * L, d = hyp(gx - p.x, ty - p.y);
    const near = nearestOpp(m, p.x, p.y, p.team, true).d;
    const press = clamp((2.6 - near) / 2, 0, 1);
    const sig = 3.7 * (1 + 0.8 * press * 0.4) * RAD;
    const v = 14.5 + 10 * power, a = Math.atan2(ty - m.b.y, gx - m.b.x) + gauss(m) * sig;
    const t = d / v;
    let zt = 0.25 + power * 1.15 + gauss(m) * 0.22;
    if (power > 0.9) zt += 0.9 * ((power - 0.9) / 0.1);
    const z0 = m.o.tabiiy ? m.b.z : 0, vz = z0 > 0.3 ? (zt - z0 + 4.9 * t * t) / t : Math.max(0, (zt + 4.9 * t * t) / t);
    const xg = xgAt(m, p.x, p.y, p.team);
    m.st.shots[p.team]++; m.st.xg[p.team] += xg;
    let assist = -1;
    if (m.lastPass && m.lastPass.to === p.i && m.t - m.lastPass.t < 5) assist = m.lastPass.from;
    m.shot = { by: p.i, team: p.team, xg, t: m.t, assist, havo: m.b.z > 0.35 };
    if (assist === m.u && m.u >= 0) { m.us.key++; rate(m, 0.2, 'Zarbaga olib kelgan pas'); task(m, 'yarat', 1); }
    if (p.i === m.u) m.us.shots++;
    else if (m.u >= 0 && p.team === 1 && m.marks[0][m.u] === p.i && hyp(p.x - m.P[m.u].x, p.y - m.P[m.u].y) > 4)
      rate(m, -0.1, "Ushlashingiz kerak bo'lgan raqib zarba berdi", 'mark', 6);
    decoy(m, p);
    if (m.o.tabiiy) aimShot(m, p, ty, power, gz, p.i === m.u && m.o.bot === null ? (1.5 + 0.9 * power + 1.6 * press) * RAD : sig, d);
    else kick(m, p, Math.cos(a) * v, Math.sin(a) * v, vz, 'zarba');
    m.ev.push({ k: 'shot', team: p.team });
  }

  // Raqibni ergashtirib ketib sherikka joy ochish
  function decoy(m, p) {
    if (m.u < 0 || p.team !== 0 || p.i === m.u) return;
    const u = m.P[m.u];
    if (hyp(u.vx, u.vy) < 3 || hyp(u.x - p.x, u.y - p.y) < 4) return;
    if (nearestOpp(m, u.x, u.y, 0, true).d < 2.6 && nearestOpp(m, p.x, p.y, 0, true).d > 3) {
      m.us.decoy++; rate(m, 0.1, 'Sherikka joy ochdingiz', 'decoy', 15);
    }
  }

  // Oshirma pas: yo'lini to'sgan raqibning ustidan. Qabul qiluvchining ko'kragi yoki oyog'iga tushadi
  const LOFT = 8.5, LOB = 0.2; // LOB: pas tugmasi shuncha bosib turilsa, pas baland bo'ladi
  const GOALAIM = [[1.76, 1.7], [1.84, 1.8], [2.2, 2.3]]; // qiyinlikka qarab mo'ljal ustundan qancha ichkarida ushlanadi
  function loftOk(m, p, x, y) {
    const d = hyp(x - p.x, y - p.y); if (!m.o.tabiiy || p.role === 'dv' || d < LOFT || d > 24) return false;
    for (const q of m.P) {
      if (q.team === p.team) continue;
      const u = ((q.x - p.x) * (x - p.x) + (q.y - p.y) * (y - p.y)) / d, e = hyp(q.x - p.x - ((x - p.x) * u) / d, q.y - p.y - ((y - p.y) * u) / d);
      if ((u > 0 && u < 2 && e < 0.8) || (d - u < 3 && hyp(q.x - x, q.y - y) < 1.8)) return false; // to'p hali past yoki qabul joyi band
    }
    return true;
  }
  function loftTo(m, p, x, y, to) {
    const d = hyp(x - m.b.x, y - m.b.y), t = m.o.tabiiy ? clamp(0.55 + d / 15, 0.9, 2) : clamp(d / 11.5, 0.75, 1.5), a = Math.atan2(y - m.b.y, x - m.b.x) + gauss(m) * 3 * RAD * kk(1 - KON.pas * kd(p, 'pas')), v = (d * (1 + gauss(m) * 0.04)) / t;
    m.st.pass[p.team]++; if (p.i === m.u) m.us.passes++;
    if (p.i === m.u && p.x < 9 && x > 9) rate(m, 0.1, 'Xavfli zonaga olib kirdingiz', 'zone', 12);
    decoy(m, p);
    kick(m, p, Math.cos(a) * v * 1.06, Math.sin(a) * v * 1.06, 4.9 * t, 'pas', to);
  }

  function passTo(m, p, x, y, to, through) {
    const d = Math.max(1.5, hyp(x - m.b.x, y - m.b.y));
    const sig = 2.7 * RAD * (through ? 1.1 : 1) * kk(1 - KON.pas * kd(p, 'pas'));
    const a = Math.atan2(y - m.b.y, x - m.b.x) + gauss(m) * sig;
    const v = m.o.tabiiy ? pasTez(d, through ? 4.4 : 7) : passSpeed(d, through ? 4.2 : 7);
    m.st.pass[p.team]++;
    if (p.i === m.u) m.us.passes++;
    if (p.i === m.u && p.x < 9 && x > 9) rate(m, 0.1, 'Xavfli zonaga olib kirdingiz', 'zone', 12);
    decoy(m, p);
    kick(m, p, Math.cos(a) * v, Math.sin(a) * v, 0, 'pas', to);
  }

  // Sherikning tezligini hisobga olib nishon nuqtasi
  function leadPoint(m, from, q) {
    const d = hyp(q.x - from.x, q.y - from.y), t = d / 9;
    return { x: clamp(q.x + q.vx * t * 0.8, -L + 1, L - 1), y: clamp(q.y + q.vy * t * 0.8, -W + 1, W - 1), d };
  }

  /* ---------- AI: to'p bilan qaror ---------- */

  // Darvoza tomonga eng bo'sh yurish yo'nalishi
  function freeDir(m, p) {
    const ga = Math.atan2(-p.y, p.s * L - p.x);
    let sc = -9, a = ga;
    for (const off of [0, 28, -28, 58, -58, 95, -95, 150]) {
      const c = ga + off * RAD, cx = Math.cos(c), cy = Math.sin(c);
      if (Math.abs(p.x + cx * 4.5) > L - 0.8 || Math.abs(p.y + cy * 4.5) > W - 0.8) continue;
      let free = 4;
      for (const q of m.P) {
        if (q.team === p.team) continue;
        const u = clamp((q.x - p.x) * cx + (q.y - p.y) * cy, 0, 4.5);
        free = Math.min(free, hyp(q.x - (p.x + cx * u), q.y - (p.y + cy * u)));
      }
      const s = free / 4 - Math.abs(off) / 260;
      if (s > sc) { sc = s; a = c; }
    }
    return { a, sc };
  }

  // Darvozagacha yo'lda faqat darvozabon qolganmi
  function clearRun(m, p) {
    const gx = p.s * L - p.x, gy = -p.y, d = hyp(gx, gy); if (p.s * p.x < -2 || Math.abs(p.y) > 9) return false;
    for (const q of m.P) {
      if (q.team === p.team || q.role === 'dv' || q.stun > 0.4) continue;
      const u = ((q.x - p.x) * gx + (q.y - p.y) * gy) / d, l = Math.abs((q.x - p.x) * gy - (q.y - p.y) * gx) / d;
      if (u > -0.2 && u < d && l < 1.1 + 0.22 * u) return false;
    }
    return true;
  }
  function decide(m, p) {
    const aq = m.aq[p.team]; if (aq && aq.qaror && aq.qaror(m, p, ichki)) return;
    const s = p.s, gk = p.role === 'dv';
    const near = nearestOpp(m, p.x, p.y, p.team, true).d, hold = m.t - p.got;
    const noise = () => (m.rnd() - 0.5) * (p.team === 1 ? [0.34, 0.2, 0.1][m.o.rd] : 0.2);
    let best = { u: -1, k: 'yur' }, x0 = 0; const tk = m.tk[p.team], tez = tk && tk.otil && m.t - m.transT < tk.otil;

    if (!gk) {
      const fd = freeDir(m, p), bd = fd.sc;
      p.dir = fd.a;
      best = { u: 0.34 + 0.4 * bd - 0.06 * hold - (near < 1.4 ? 0.12 : 0) + noise(), k: 'yur' };
      if (tk) best.u += (tk.yur || 0) + (tez && s * Math.cos(p.dir) > 0.5 ? tk.otb : 0); // qarshi hujumda oldinga yorib boradi
      const xg = xgAt(m, p.x, p.y, p.team);
      const us = xg * 2.5 + (xg > 0.3 ? 0.2 : 0) + noise();
      if (xg > 0.07 && us > best.u) best = { u: us, k: 'zarba' };
      x0 = xg; p.brk = m.o.tabiiy && clearRun(m, p);
      if (p.brk) { // darvozabon bilan yakkama-yakka: o'zi yorib kiradi va uradi
        const dg = hyp(s * L - p.x, p.y);
        if (dg < 8.2 || (near < 1.2 && xg > 0.13)) best = { u: 2.6, k: 'zarba' }; else { best = { u: 1.6, k: 'yur' }; p.dir = Math.atan2(-p.y * (dg > 11 ? 0.75 : 0.95), s * L - p.x); }
      }
    }

    let mine = null;
    // o'yinchi uzoq to'psiz qolsa, sheriklar uni ko'proq izlaydi
    const kt = p.team === 0 && kutadi(m), asked = p.team === 0 && m.req && m.t - m.req.t < sorovT(m);
    const dry = m.u >= 0 ? DRY[m.o.diff] * clamp((m.t - (m.us.touches ? m.us.touchTimes[m.us.touches - 1] : 0) - 8) / 14, 0, 1) : 0;
    for (const q of m.P) {
      if (q.team !== p.team || q === p) continue;
      if (q.role === 'dv' && (near > 2 || s * p.x > 2)) continue;
      const isU = q.i === m.u;
      const through = isU && asked && m.req.through;
      const tp = leadPoint(m, p, q);
      if (through) {
        const sp = hyp(q.vx, q.vy);
        const rx = sp > 1.5 ? q.vx / sp : s, ry = sp > 1.5 ? q.vy / sp : 0;
        tp.x = clamp(q.x + rx * 6.5, -L + 1.2, L - 1.2); tp.y = clamp(q.y + ry * 6.5, -W + 1.2, W - 1.2);
        tp.d = hyp(tp.x - p.x, tp.y - p.y);
      }
      if (tp.d < 2.5 || tp.d > 32) continue;
      let ln = lane(m, p.x, p.y, tp.x, tp.y, p.team, 9, isU);
      if (kt && isU && !through) { // orangizda raqib tursa ham yo'l yopiq: ekrandagi chiziq bilan bir xil hisob. Yugurayotgan yo'lingizning oldi yopiq bo'lsa, yaqinroq nuqtaga beradi
        const l0 = lane(m, p.x, p.y, q.x, q.y, p.team, 9, true), X = tp.x, Y = tp.y;
        for (const f of [0.55, 0.2]) { if (ln > 0.62 || l0 <= OCHIQ) break; const x = q.x + (X - q.x) * f, y = q.y + (Y - q.y) * f, l = lane(m, p.x, p.y, x, y, p.team, 9, true); if (l > ln) { ln = l; tp.x = x; tp.y = y; } }
        ln = Math.min(ln, l0);
      }
      const open = clamp(nearestOpp(m, tp.x, tp.y, p.team, true).d / 4.5, 0, 1);
      const prog = clamp((s * (tp.x - p.x)) / 16, -0.7, 1);
      let u = Math.pow(ln, 1.4) * (0.2 + 0.36 * open + (tk && tk.prog ? 0.28 + tk.prog * (tk.otil && !tez ? 0.3 : 1) : 0.28) * prog + 0.75 * xgAt(m, tp.x, tp.y, p.team));
      if (near < 1.4) u += 0.08 * ln;
      else if (!gk && hold < 2.4) u -= (tk && tk.sabr ? 0.38 * tk.sabr : 0.38) * (1 - hold / 2.4) * (isU ? (asked ? 0 : 1 - dry) : 1); // bosim bo'lmasa shoshilmaydi
      if (q.role === 'dv') u *= 0.55;
      if (isU) {
        // qahramon koeffitsienti yopiq yo'lni ochib bermaydi
        const k = (0.6 + (0.8 * m.o.rel) / 100) * m.o.hero * m.att * (asked ? REQK[m.o.diff] : 1) * (1 + 0.6 * dry);
        u *= k > 1 ? 1 + (k - 1) * clamp((ln - 0.35) / 0.4, 0, 1) : k;
        mine = { ln, open };
        if (kt && ln > OCHIQ) u += asked && m.req.yop ? 0.35 : ln > 0.65 ? (asked ? 0.15 : 0.07) : 0; // ochiqsiz: sherik sizni ko'radi. So'raganingizdan keyin ochilgan bo'lsangiz, aniq beradi
      } else if (asked && near > 1.3) u -= kt ? (m.t - m.req.t < KUTB ? KUTK : 0) : REQWAIT[m.o.diff]; // so'ragan o'yinchi ochilishini biroz kutadi
      u += noise() * 0.6;
      if (p.brk && !gk) { // yonidagi sherik ancha yaxshi joyda bo'lsagina unga beradi. So'ralmagan orqaga pas yo'q
        if (s * tp.x > s * p.x - 0.5 && open > 0.45 && xgAt(m, tp.x, tp.y, p.team) > Math.max(0.2, x0 * 1.5)) u += 1; else if (!(isU && asked)) continue; else u += 0.35;
      } else if (m.o.tabiiy && !gk && isU && !asked && x0 > 0.2 && s * tp.x < s * p.x - 1) u -= 0.45 * clamp(x0 / 0.35, 0, 1); // zarba joyida turib so'ralmagan orqaga pas bermaydi
      if (m.o.tabiiy && !gk) {
        // yugurib ketayotib orqaga pas berish qiyin: avval buriladi
        const sp = hyp(p.vx, p.vy); if (sp > 2) { const c = ((tp.x - p.x) * p.vx + (tp.y - p.y) * p.vy) / (sp * tp.d); if (c < -0.3) u -= 0.2 * (-0.3 - c) / 0.7; }
        if (!(kt && isU && !through) && ln < 0.45 && open > 0.35 && loftOk(m, p, tp.x, tp.y)) { const w = u + (0.6 - Math.pow(ln, 1.4)) * (0.2 + 0.36 * open + 0.28 * prog) - 0.05 + (tk && tk.uz || 0); if (w > best.u) best = { u: w, k: 'pas', q, tp, loft: true }; continue; }
      }
      if (ln > Math.max(kt && isU ? OCHIQ : 0, (near < 1.3 ? 0.42 : 0.6) - (isU ? Math.max(0.14 * dry, asked ? REQGATE[m.o.diff] : 0) : 0)) && u > best.u) best = { u, k: 'pas', q, tp, through };
    }

    // To'p so'ralgan bo'lsa, sherik javob beradi
    if (m.req && !m.req.ans && p.team === 0 && m.u >= 0) {
      m.req.ans = true; m.req.yop = !!mine && mine.ln <= OCHIQ;
      if (best.k === 'pas' && best.q.i === m.u) say(m, p, 'Ol!');
      else {
        say(m, p, m.o.diff === 0 && best.k !== 'zarba' ? 'Ochil!' : kt && mine && mine.ln <= OCHIQ ? "Yo'l yopiq!" : !mine || mine.open < 0.5 ? 'Yopiqsan!' : mine.ln < 0.35 ? "Yo'l yopiq!" : best.k === 'zarba' ? 'Zarba!' : 'Kut!');
        if (m.o.diff > 0 && (!mine || mine.open < 0.5)) m.att = Math.max(0.7, m.att - 0.08);
      }
    }

    if (best.k === 'zarba') {
      const g = m.P[p.team ? 0 : 5];
      const side = g.y > 0.25 ? -1 : g.y < -0.25 ? 1 : m.rnd() < 0.5 ? -1 : 1;
      const ty = side * (1.15 + m.rnd() * 0.5), pw = 0.45 + m.rnd() * 0.4;
      windup(m, p, WIND.zarba, 'zarba', s * L, ty, pw, () => shoot(m, p, ty, pw));
    } else if (best.k === 'pas') {
      const tp = best.tp, q = best.q, thr = best.through, lo = best.loft;
      const ket = windup(m, p, lo ? WIND.osh : WIND.pas, 'pas', tp.x, tp.y, 0, (T) => (lo ? loftTo : passTo)(m, p, clamp(tp.x + q.vx * T, -L + 1, L - 1), clamp(tp.y + q.vy * T, -W + 1, W - 1), q.i, thr), lo);
      if (kt && ket && m.prep && q.i === m.u && !thr) m.prep.kim = q.i;
      if (best.q.i === m.u && ket) { say(m, p, 'Ol!'); m.ev.push({ k: 'sizga' }); }
    }
    p.think = 0.14 + m.rnd() * 0.12;
  }

  // Zarba yoki pas oldidan oyoqni ko'tarish: shu vaqtda to'pni tortib olsa, tepish amalga oshmaydi
  // T: oyoq silkinishi uchun kerakli vaqt. To'p o'zi qulay joyga keladigan payt tanlanadi; kelmasa, avval bir turtib to'g'rilab oladi
  function windup(m, p, T, k, x, y, pw, fn, lo) {
    const b = m.b;
    if (!m.o.tabiiy) { fn(0); return true; }
    if (b.held) { // darvozabon qo'lda: avval qo'li siltanadi, to'p kaftdan chiqadi. Yaqinga yerdan yumalatadi, uzoqqa yoki baland bo'lsa yelkadan otadi
      const d = hyp(x - p.x, y - p.y) || 1, kx = (x - p.x) / d, ky = (y - p.y) / d, u = lo || d > 11 ? 'tepadan' : 'yumalat', T0 = u === 'yumalat' ? 0.46 : 0.54; // qadam tashlab, qo'lini to'liq siltab otadi
      m.prep = { i: p.i, k: 'otish', t: T0, T: T0, a: Math.atan2(ky, kx), x: kx, y: ky, ux: kx, uy: ky, pw: 0, lo: !!lo, d, qol: u, fn: (t) => {
        const f = u === 'yumalat' ? 0.55 : 0.42; b.x = p.x + kx * f - ky * 0.16; b.y = p.y + ky * f + kx * 0.16; b.z = 0; fn(t); if (b.owner === p.i) return; b.z = u === 'yumalat' ? 0.1 : 1.8; if (b.z > 1 && b.vz > 1) b.vz = Math.max(0, b.vz - (b.z * 4.905) / b.vz);
      } };
      return true;
    }
    const sp = hyp(p.vx, p.vy), d = hyp(x - p.x, y - p.y) || 1, kx = (x - p.x) / d, ky = (y - p.y) / d;
    // to'p tayanch oyoq yonida bo'lishi kerak: yugurish va tepish yo'nalishi o'rtasida, tanadan yarim metrcha oldinda
    let ux = kx + (sp > 1 ? (0.7 * p.vx) / sp : 0), uy = ky + (sp > 1 ? (0.7 * p.vy) / sp : 0); const n = hyp(ux, uy);
    if (n > 0.4) { ux /= n; uy /= n; } else { ux = kx; uy = ky; }
    let bt = -1, bc = 9; const c = oldin(b, 0);
    for (let j = 1; j * DT <= T + 0.161; j++) {
      ballPhys(c, DT); const t = j * DT; if (t < Math.max(0.09, 0.7 * T) - 1e-6) continue;
      const rx = c.x - p.x - p.vx * t, ry = c.y - p.y - p.vy * t, r = hyp(rx, ry), al = rx * kx + ry * ky, lt = Math.abs(rx * ky - ry * kx);
      if (r > 0.8 || r < 0.18 || c.z > 1.1 || (al < -0.05 && lt < 0.22)) continue; // yetmaydi yoki o'z tanasi to'sib turibdi
      const e = Math.abs(t - T) * 2 + 1.3 * hyp(rx - ux * 0.46, ry - uy * 0.46); if (e < bc) { bc = e; bt = t; }
    }
    if (bt < 0) {
      const t1 = clamp(p.touchT, XAB, XAB + 0.06), c1 = oldin(b, t1); if (olis(p, c1, t1) > yetar(m, p) || c1.z > 0.32 || p.qab) return false;
      const v = (c, x, y) => { const [gx, gy] = chetla(p, c.x - x, c.y - y, ux * 0.46, uy * 0.46); return surtez(p, c, x, y, gx, gy, T, 9); };
      p.tr = { t: t1, k: 'tuz', v, fn: () => tezlik(b, v(b, p.x, p.y)) }; bt = t1 + T;
    }
    p.touchT = bt + 0.1; p.fint = p.qab = null;
    m.prep = { i: p.i, k, t: bt, T: bt, a: Math.atan2(ky, kx), x: kx, y: ky, ux, uy, pw, fn, lo: !!lo, d };
    return true;
  }

  /* ---------- Fint ---------- */

  /* Har fintning to'pga tegishlari: [payti, oyoq (1: chiqish tomonidagi, -1: ikkinchisi), oyoqning qaysi joyi, keyingi tegishgacha to'p boradigan joy (oldinga, chiqish tomoniga)].
     Oxirgi tegish to'pni chiqish tomoniga olib ketadi */
  const TEGISH = {
    gavda: [[0.24, 1, 'tashqi']], qaychi: [[0.3, 1, 'tashqi']], soxta: [[0.26, -1, 'ichki']],
    elastiko: [[0.12, -1, 'tashqi', 0.5, -0.22], [0.25, -1, 'ichki']], mettyus: [[0.12, 1, 'ichki', 0.5, -0.16], [0.26, 1, 'tashqi']],
    kroketa: [[0.12, -1, 'ichki', 0.46, 0.2], [0.24, 1, 'ichki']], vkesim: [[0.12, -1, 'tag', 0.24, -0.12], [0.28, -1, 'ichki']],
    ruletka: [[0.12, -1, 'tag', 0.16, 0.14], [0.36, 1, 'tag']], tortma: [[0.12, -1, 'tag', 0, 0.42], [0.34, 1, 'tashqi']], kruyff: [[0.2, -1, 'ichki', -0.1, 0.42], [0.4, 1, 'tashqi']],
  };
  // oila (gavda, qaychi, kroketa, tortma, soxta) qoidani beradi, ko'rinishi vaziyatga qarab shu oiladan tanlanadi
  function fintTuri(k, sp, n) {
    if (k === 'qaychi') return n && sp < 4.2 ? 'elastiko' : 'qaychi';
    if (k === 'gavda') return n === 1 ? 'mettyus' : 'gavda';
    if (k === 'kroketa') return sp < 1.4 ? 'vkesim' : n ? 'ruletka' : 'kroketa';
    if (k === 'tortma') return n === 1 ? 'tortma' : 'kruyff';
    return k;
  }
  const fintSur = (p, f, c, x, y) => { const e = f.c[f.n], T = f.c[f.n + 1][0] - e[0]; return surtez(p, c, x, y, f.hx * e[3] - f.hy * f.s * e[4], f.hy * e[3] + f.hx * f.s * e[4], T, 9); };
  // fintdan chiqish yo'nalishi
  const chiqYon = (p, f) => { const rx = -f.hy * f.s, ry = f.hx * f.s, n = hyp(p.dx, p.dy), l = n > 0.2 ? (p.dx * rx + p.dy * ry) / n : 0; let dx = p.dx, dy = p.dy; if (f.k === 'tortma') { dx = -f.hx * 0.96 + rx * 0.28; dy = -f.hy * 0.96 + ry * 0.28; } else if (l < 0.35 || f.t < f.L) { dx = f.hx * 0.8 + rx * 0.6; dy = f.hy * 0.8 + ry * 0.6; } return { i: p.i, team: p.team, x: p.x, y: p.y, vx: p.vx, vy: p.vy, ax: p.ax, ay: p.ay, fx: p.fx, fy: p.fy, oq: p.oq, shield: false, dx, dy }; };

  // Gavda va oyoq bir tomonga ketadi, to'p bilan boshqa tomonga chiqiladi. s: chiqish tomoni (+1 o'ng)
  function feint(m, p, dx, dy) {
    const b = m.b;
    if (p.fintT > 0 || p.fint || p.tr || p.qab || m.prep || b.held || b.owner !== p.i || p.stun > 0 || (m.teg && m.teg.o === p.i)) return false;
    const sp = hyp(p.vx, p.vy), hx = sp > 1 ? p.vx / sp : p.fx, hy = sp > 1 ? p.vy / sp : p.fy;
    let o = null, od = 4.5;
    for (const q of m.P) { if (q.team === p.team || q.role === 'dv') continue; const ex = q.x - p.x, ey = q.y - p.y, d = hyp(ex, ey); if (d < od && (ex * hx + ey * hy) / d > 0.1) { od = d; o = q; } }
    const n = hyp(dx, dy), lat = n > 0.2 ? (hx * dy - hy * dx) / n : 0;
    let s = Math.abs(lat) > 0.25 ? Math.sign(lat) : 0;
    if (!s && o) { const l = hx * (o.y - p.y) - hy * (o.x - p.x); s = Math.abs(l) > 0.25 ? -Math.sign(l) : 0; }
    // yon chiziqqa taqalib qolmaydigan tomon
    if (!s) s = Math.abs(p.y + hx * 3) > Math.abs(p.y - hx * 3) ? -1 : 1;
    // turi vaziyatga qarab: orqaga bossa to'pni tovon ostida tortib buriladi, zarba kuchi yig'ilgan bo'lsa soxta zarba,
    // raqib juda yaqin bo'lsa kroketa (to'pni bir oyoqdan ikkinchisiga), tez yugurganda gavda, aks holda qaychi
    const back = n > 0.2 && (hx * dx + hy * dy) / n < -0.6, seq = (p.i + Math.round(m.t * 3)) % 3;
    const xg = p.i === m.u ? 0 : xgAt(m, p.x, p.y, p.team);
    const k = back ? 'tortma' : (p.i === m.u && m.charge > 0) || (p.i !== m.u && xg > 0.12 && seq < 2) ? 'soxta' : od < 1.7 && sp < 5 && seq !== 1 ? 'kroketa' : sp > 3.4 || seq === 0 ? 'gavda' : 'qaychi';
    const f = m.o.fint || fintTuri(k, sp, Math.floor(m.t * 7.3 + p.i * 3) % 3), c = TEGISH[f], t1 = c[0][0], c1 = oldin(b, t1); if (olis(p, c1, t1) > OYOQ || c1.z > 0.3) return false; // to'p oyoq yetadigan joyda bo'lsa boshlanadi
    if (k === 'soxta' && p.i === m.u) { m.charge = 0; m.qoyib = true; }
    p.fint = { t: 0, s, hx, hy, k, f, c, n: 0, L: c[c.length - 1][0] }; p.sb = null;
    p.touchT = p.fint.L; p.fintT = FINT.wait;
    m.ev.push({ k: 'fint', i: p.i, s, f, oila: k, L: p.fint.L });
    if (p.i === m.u) m.fs.n++;
    return true;
  }
  function feintStep(m, p, dt) {
    const f = p.fint, was = f.t; f.t += dt;
    if (m.b.owner !== p.i || p.stun > 0) { p.fint = null; return; }
    const rx = -f.hy * f.s, ry = f.hx * f.s, back = f.k === 'tortma'; // chiqish tomoni
    while (f.n < f.c.length - 1 && f.t >= f.c[f.n][0] - 1e-6) { if (olis(p, m.b, 0) < 1.05) { tezlik(m.b, fintSur(p, f, m.b, p.x, p.y)); m.ev.push({ k: 'touch', i: p.i, a: Math.atan2(m.b.vy, m.b.vx), f: true }); } f.n++; }
    if (f.t < f.L - 1e-6) {
      if (back) { p.dx = p.dy = 0; } else if (f.k === 'kroketa') { const w = f.f === 'ruletka' ? 0.2 : 0.45; p.dx = f.hx * 0.7 + rx * w; p.dy = f.hy * 0.7 + ry * w; } else { p.dx = f.hx * 0.75 - rx * 0.3; p.dy = f.hy * 0.75 - ry * 0.3; }
      p.run = false; p.touchT = f.L - f.t; return;
    }
    if (was < f.L - 1e-6) {
      // aldangan raqib yolg'on tomonga og'adi va bir zum qaytolmaydi
      const again = m.t - p.fintN < 4.5 ? 0.25 : 0; p.fintN = m.t; let got = 0;
      for (const q of m.P) {
        if (q.team === p.team || q.role === 'dv') continue;
        const ex = q.x - p.x, ey = q.y - p.y, d = hyp(ex, ey);
        if (d > 3.8 || (ex * f.hx + ey * f.hy) / d < (m.o.tabiiy ? -0.25 : 0)) continue;
        const base = p.i === m.u ? [0.78, 0.66, 0.54][m.o.diff] : p.team === 1 ? [0.38, 0.5, 0.6][m.o.rd] : 0.5;
        const pr = base * kk(1 + KON.aldash * (kd(p, 'dribling') - kd(q, 'himoya'))) * (d < 0.9 ? 0.55 : d < 2.7 ? 1 : 1 - (d - 2.7) * 0.6) - again + (m.o.kocha ? 0.35 * clamp(-(q.ox * rx + q.oy * ry), -0.7, 1) + (q.hm ? 0.3 : 0) : 0) + us(p, 'fint');
        if (m.rnd() < pr) { got++; q.hm = null; q.jk = 0; if (q.i !== m.u || m.auto) { q.fool = { t: 0.36 + m.rnd() * 0.16, x: back ? 0 : -rx, y: back ? 0 : -ry }; q.tackT = Math.max(q.tackT, 0.55); } }
      }
      if (p.i === m.u && got) { m.fs.ok++; rate(m, 0.1, 'Fint bilan aldab ketdingiz', 'fint', 12); uslub(m, 'fint'); }
      p.touchT = 0; f.n++;
    }
    // chiqish: tashqi oyoqdan itarilib, yon tomonga tezlashadi
    { const y = chiqYon(p, f); p.dx = y.dx; p.dy = y.dy; }
    if (p.N > 12) p.run = true;
    if (f.t > f.L + FINT.T - FINT.land) p.fint = null;
  }

  // O'yinchiga pas yo'li: 0 yopiq .. 1 ochiq. HUD, chiziq rangi va botlar bitta shu hisobdan foydalanadi
  function laneToUser(m) {
    const o = m.b.owner >= 0 ? m.P[m.b.owner] : null, u = m.P[m.u];
    return o && o.team === 0 && o !== u ? lane(m, o.x, o.y, u.x, u.y, 0, 9, true) : 0;
  }
  const isOpen = (m) => laneToUser(m) > 0.65;

  function say(m, p, text) { p.say = text; p.sayT = m.t; }

  /* ---------- AI: to'psiz joylashuv ---------- */

  /* Yon chiziq va burchak: to'pli odam u yerga kirsa, chiziq himoyachiga "sherik" bo'ladi. Raqiblar joylaridan siljiydi: birinchisi bosadi,
     ikkinchisi ichkaridan yopadi, qolganlari yaqin sheriklarga boradigan pas yo'liga turadi. Hujumdagi sheriklar esa yordamga yaqinlashadi.
     Natija 0 (o'rtada) .. 1 (chiziq yonida) */
  const yonda = (m) => (m.o.tabiiy && m.o.yonSiq !== false ? clamp((Math.abs(m.b.y) - 6.5) / 3, 0, 1) : 0), YORDAM = [10, 14, 18]; // YORDAM: ikkinchi himoyachi necha metrdan yordamga keladi, raqib darajasiga qarab

  function slot(m, p) {
    const s = p.s, bx = s * m.b.x, by = m.b.y;
    const c = m.b.owner >= 0 && m.P[m.b.owner].team === p.team ? m.P[m.b.owner] : null;
    let ax, y;
    if (p.role === 'orqa') { ax = clamp(bx - 9, -15, 5); y = -by * 0.25; }
    else if (p.role === 'old') { ax = clamp(bx + 10, -3, 17); y = clamp(-by * 0.4, -5, 5); }
    else {
      y = p.role === 'chap' ? -9 : 9;
      ax = clamp(bx + 4, -8, 15);
      if (Math.sign(y) !== Math.sign(by) && bx > 6) y *= 0.55; // uzoq ustunga kirish
      if (c && c.role === 'orqa' && Math.sign(y) !== Math.sign(by || 1)) ax = clamp(bx - 6, -14, 4);
    }
    const yn = c && c !== p ? yonda(m) : 0;
    if (yn > 0) { // sherigi chiziqda qisilgan: orqadagi orqasidan, oldingi oldidan, narigi qanot markazdan yordam beradi
      const q = p.role === 'orqa' ? [clamp(bx - 6.5, -15, 9), by * 0.5] : p.role === 'old' ? [clamp(bx + 6, -6, 16), by * 0.3] : Math.sign(y) === Math.sign(by) ? [ax, y] : [clamp(bx + (bx > 6 ? 2 : -1), -9, 14), -by * 0.12];
      ax += (q[0] - ax) * yn; y += (q[1] - y) * yn;
    }
    const tk = m.tk[p.team]; if (tk) ax = clamp(ax + (tk.bal || 0) + (tk.otil && m.t - m.transT < tk.otil && p.role !== 'orqa' ? 6 : 0), -16, 18);
    return { x: ax * s, y };
  }

  function spotScore(m, p, x, y, sl) {
    const b = m.b, op = Math.min(6, nearestOpp(m, x, y, p.team, true).d) / 6;
    const isU = p.i === m.u;
    let sc = op + (isU ? 2.6 : 0.95) * lane(m, b.x, b.y, x, y, p.team, 9, isU) + 0.6 * xgAt(m, x, y, p.team);
    sc -= (isU ? 0.04 : 0.07) * hyp(x - sl.x, y - sl.y) + 0.03 * hyp(x - p.x, y - p.y);
    if (hyp(x - b.x, y - b.y) < 4.5) sc -= 0.5;
    for (const q of m.P) if (q.team === p.team && q !== p && q.role !== 'dv' && hyp(q.x - x, q.y - y) < 5) sc -= 0.35;
    return sc;
  }

  // Bo'sh joy qidirish. AI ham, o'yinchining "ideal zona"si ham shu bitta funksiyadan
  function findSpot(m, p) {
    const sl = slot(m, p);
    let best = null, bs = -99;
    if (p.spot) { best = p.spot; bs = spotScore(m, p, best.x, best.y, sl) + 0.16; }
    for (let r = 0; r < 3; r++) {
      const n = r ? 8 : 1, rad = (p.i === m.u ? [0, 3.5, 7] : [0, 3, 5.5])[r];
      for (let k = 0; k < n; k++) {
        const a = (k * Math.PI) / 4 + r * 0.4;
        const x = clamp(sl.x + Math.cos(a) * rad, -L + 1.5, L - 1.5), y = clamp(sl.y + Math.sin(a) * rad, -W + 1.2, W - 1.2);
        const sc = spotScore(m, p, x, y, sl);
        if (sc > bs) { bs = sc; best = { x, y }; }
      }
    }
    p.spot = best;
    return best;
  }

  function markPoint(m, p, a) {
    if (a.i === m.u && m.trailU && m.trailU.length) a = m.trailU[0];
    const gx = -p.s * L, d = Math.max(0.1, hyp(gx - a.x, a.y));
    const tk = m.tk[p.team], far = (hyp(a.x - m.b.x, a.y - m.b.y) > 14 ? 3.6 : 2.3) * (tk && tk.yop || 1);
    if (tk && tk.past) { const k = tk.past * clamp((d - 7) / 8, 0, 1); a = { x: a.x + (gx - a.x) * k, y: a.y * (1 - 0.55 * k) }; } // chuqur turadi va markazni yopadi
    const bd = Math.max(0.1, hyp(m.b.x - a.x, m.b.y - a.y)), yn = m.yon[p.team];
    if (yn && !(m.bal[p.team] === p.i && -p.s * m.b.x > 8)) { // pas yo'lining ustida, sal darvoza tomonda turadi: to'p uzatilsa oldidan chiqib oladi
      const k = clamp(bd * 0.42, 1.6, 5), x = a.x + ((m.b.x - a.x) / bd) * k + ((gx - a.x) / d) * 0.7, y = a.y + ((m.b.y - a.y) / bd) * k + (-a.y / d) * 0.7;
      return { x: clamp(x, -L + 0.8, L - 0.8), y: clamp(y, -W + 0.6, W - 0.6) };
    }
    return {
      x: clamp(a.x + ((gx - a.x) / d) * far + ((m.b.x - a.x) / bd) * 0.7, -L + 0.8, L - 0.8),
      y: clamp(a.y + (-a.y / d) * far + ((m.b.y - a.y) / bd) * 0.7, -W + 0.6, W - 0.6),
    };
  }

  const PERM = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

  function teamBrain(m) {
    const b = m.b, own_ = b.owner >= 0 ? m.P[b.owner] : null;
    m.icpt = [];
    if (!own_) {
      // to'p yo'lini oldindan hisoblash
      const c = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, T: b.T, w: b.w, sx: b.sx, sy: b.sy }, path = [];
      for (let k = 0; k <= 30; k++) { path.push([c.x, c.y, c.z]); for (let j = 0; j < 5; j++) ballPhys(c, DT); }
      for (const p of m.P) {
        let r = { t: 3.5, x: c.x, y: c.y }; const lag = m.o.tabiiy ? Math.max(p.stun, p.sk ? p.sk.E - p.sk.t : 0) : 0; // yerdagi odam to'pga darhol yugurolmaydi
        for (let k = 0; k <= 30; k++) {
          const t = k * 0.1, qx = path[k][0] - p.x, qy = path[k][1] - p.y, qd = hyp(qx, qy);
          const need = !m.o.tabiiy ? Math.max(0, qd - 0.6) / 6.6 + 0.06 : qd < 0.6 || cover(Math.max(0, t - 0.06 - lag), (qx * p.vx + qy * p.vy) / qd) >= qd - 0.6 ? 0 : 99;
          if (path[k][2] < 1.2 && need <= t) { r = { t, x: path[k][0], y: path[k][1] }; break; }
        }
        r.x = clamp(r.x, -L + 0.5, L - 0.5); r.y = clamp(r.y, -W + 0.4, W - 0.4);
        m.icpt[p.i] = r;
      }
    }
    for (let tm = 0; tm < 2; tm++) {
      if (tm === m.ctrl) { m.press[tm] = m.bos2[tm] = m.yon2[tm] = -1; m.yon[tm] = 0; continue; }
      const tk = m.tk[tm], def = m.P.filter((p) => p.team === tm && p.role !== 'dv' && !(tk && tk.qol && p.role === 'old' && (tm ? -1 : 1) * b.x > tk.qol));
      const car = own_ && own_.team !== tm ? own_ : null;
      let pr = -1;
      if (car && !car.held && car.role !== 'dv' && !(tk && tk.kut !== undefined && (tm ? -1 : 1) * b.x > tk.kut)) {
        let bd = 99;
        for (const p of def) {
          const goalSide = (p.x - car.x) * p.s < 0.5 ? 0 : 1.8;
          const d = hyp(p.x - b.x, p.y - b.y) + goalSide - (m.press[tm] === p.i ? 1.2 : 0);
          if (d < bd) { bd = d; pr = p.i; }
        }
      }
      m.press[tm] = pr; m.bos2[tm] = -1;
      if (tk && tk.ikki && pr >= 0 && (tk.ichida ? (tm ? -1 : 1) * b.x < tk.ichida : (tm ? -1 : 1) * b.x > -9)) { let bd = tk.ikki; for (const p of def) if (p.i !== pr) { const d = hyp(p.x - b.x, p.y - b.y) - (m.bos2[tm] === p.i ? 1 : 0); if (d < bd) { bd = d; m.bos2[tm] = p.i; } } } // ikkinchi bosuvchi
      const yn = car && pr >= 0 && (yonda(m) > 0.5 || (m.yon[tm] && Math.abs(b.y) > 4.5)) ? 1 : 0; m.yon[tm] = yn; // qisuv boshlangach, to'p markazga chiqib ketguncha davom etadi
     
      if (yn > 0.5 && m.bos2[tm] < 0) { let bd = tm ? YORDAM[m.o.rd] : 11; for (const p of def) if (p.i !== pr) { const d = hyp(p.x - b.x, p.y - b.y) - (m.yon2[tm] === p.i ? 2 : 0) - (p.role === 'old' ? -3 : 0); if (d < bd) { bd = d; m.bos2[tm] = p.i; } } }
      m.yon2[tm] = m.bos2[tm]; m.bal[tm] = -1;
      const free = def.filter((p) => p.i !== pr && p.i !== m.bos2[tm]);
      let att = m.P.filter((p) => p.team !== tm && p.role !== 'dv' && p !== car);
      const s = tm ? -1 : 1;
      att.sort((a, c) => hyp(a.x + s * L, a.y) - hyp(c.x + s * L, c.y));
      att = att.slice(0, 3);
      let bc = 1e9, bp = PERM[0];
      if (free.length >= 3 && att.length >= 3) {
        for (const pm of PERM) {
          let c = 0;
          for (let k = 0; k < 3; k++) {
            const d = hyp(free[k].x - att[pm[k]].x, free[k].y - att[pm[k]].y);
            c += d * d - (m.marks[tm][free[k].i] === att[pm[k]].i ? 14 : 0);
          }
          if (c < bc) { bc = c; bp = pm; }
        }
      }
      const mk = {};
      free.forEach((p, k) => { if (k < 3 && att[bp[k]]) mk[p.i] = att[bp[k]].i; });
      if (free.length > 3) mk[free[3].i] = att[0].i;
      if (yn > 0.5 && free.length && free.length < 3) { // qolgan himoyachilar to'pga yaqin sheriklarni oladi, eng qisqa yo'l bilan
        const ya = att.slice().sort((a, c) => hyp(a.x - b.x, a.y - b.y) - hyp(c.x - b.x, c.y - b.y)).slice(0, free.length), D = (p, a) => hyp(p.x - a.x, p.y - a.y) - (m.marks[tm][p.i] === a.i ? 2 : 0);
        for (const k in mk) delete mk[k];
        if (free.length > 1 && ya.length > 1) { const t = D(free[0], ya[0]) + D(free[1], ya[1]) <= D(free[0], ya[1]) + D(free[1], ya[0]); mk[free[0].i] = ya[t ? 0 : 1].i; mk[free[1].i] = ya[t ? 1 : 0].i; } else if (ya[0]) mk[free[0].i] = ya[0].i;
        for (const p of free) if (ya[1] && mk[p.i] === ya[1].i) m.bal[tm] = p.i; // u uzoqroq sherikni oladi: to'p darvozaga yaqin bo'lsa, darvoza oldini tashlab ketmaydi
      }
      m.marks[tm] = mk;
    }
    if (m.u >= 0) userZone(m, own_);
  }

  function userZone(m, own_) {
    const u = m.P[m.u];
    let z;
    if (own_ === u) z = { x: u.x, y: u.y, kind: 'top' };
    else if (!own_ && m.icpt[m.u] && m.b.passTo === m.u) z = { x: m.icpt[m.u].x, y: m.icpt[m.u].y, kind: 'qabul' };
    else if (!own_ && m.icpt[m.u] && m.P.every((p) => p.team !== 0 || p === u || m.icpt[p.i].t >= m.icpt[m.u].t) && m.b.passTo < 0)
      z = { x: m.icpt[m.u].x, y: m.icpt[m.u].y, kind: 'boshtop' };
    else if (m.ctrl === 0) {
      const sp = findSpot(m, u);
      z = { x: sp.x, y: sp.y, kind: m.t - m.transT < 3 && m.transT > 0 ? 'qarshi' : 'joy' };
    } else if (m.press[0] === m.u) z = { x: m.b.x, y: m.b.y, kind: 'bosim' };
    else {
      const a = m.P[m.marks[0][m.u]];
      const q = a ? markPoint(m, u, a) : { x: -8, y: 0 };
      z = { x: q.x, y: q.y, kind: 'ushla', man: a ? a.i : -1 };
    }
    m.zone = z;
  }

  function goTo(p, x, y, sprint, stop) {
    p.tx = x; p.ty = y; // kuzatuv uchun: qayerga ketyapti
    const dx = x - p.x, dy = y - p.y, d = hyp(dx, dy);
    if (d < (stop || 0.35)) { p.dx = p.dy = 0; p.run = false; return d; }
    // tabiiy rejimda oldindan sekinlashadi: tormoz yo'li tezlik kvadratiga bog'liq
    const k = p.tab ? Math.min(1, Math.sqrt(2 * 5.2 * d) / (sprint ? SPRINT : JOG)) : Math.min(1, d / 1.2);
    p.dx = (dx / d) * k; p.dy = (dy / d) * k;
    p.run = !!sprint && p.N > 12;
    return d;
  }

  function aiMove(m, p, dt) {
    const b = m.b, own_ = b.owner >= 0 ? m.P[b.owner] : null, u = m.u, aq = m.aq[p.team]; // p.ish: hozirgi vazifasi, uni faqat kuzatuv va o'lchov o'qiydi
    if (own_ === p) {
      p.ish = 'top';
      if (b.held) {
        p.dx = p.dy = 0;
        if (p.sk || (m.prep && m.prep.i === p.i)) return; // hali yerda (avval turadi) yoki otyapti
        if (m.t - p.got > 0.9 && (p.think -= dt) <= 0) {
          decide(m, p);
          if (b.owner === p.i && m.t - p.got > 2.6) longThrow(m, p);
        }
        return;
      }
      if (m.prep) { p.run = false; return; }
      if (p.reja) { rejaStep(m, p, dt); return; }
      if (p.role === 'dv' && m.o.tabiiy) { dvOyoqda(m, p); return; }
      if (aq && aq.ega && aq.ega(m, p, dt, ichki)) return;
      if ((p.think -= dt) <= 0) decide(m, p);
      if (b.owner !== p.i || m.prep) return;
      const a = p.dir === undefined ? Math.atan2(-p.y, p.s * L - p.x) : p.dir;
      p.dx = Math.cos(a); p.dy = Math.sin(a);
      p.run = nearestOpp(m, p.x, p.y, p.team, true).d > 2.2 && p.N > 35 && p.s * p.x < 14;
      if (p.brk) p.run = p.N > 12 && p.s * p.x < 12.5;
      if (p.role === 'dv') p.dx = p.dy = 0;
      else if (m.o.tabiiy && p.fintT <= 0 && !p.fint) {
        // qarshisidan raqib chiqsa, ba'zan fint bilan o'tadi
        const o = nearestOpp(m, p.x, p.y, p.team, true);
        if (m.o.kocha) { aiKocha(m, p, o, dt); return; }
        if (o.d > 1 && o.d < 2.7 && ((o.p.x - p.x) * p.dx + (o.p.y - p.y) * p.dy) / o.d > 0.45 && m.rnd() < (p.team === 1 ? [0.6, 1, 1.4][m.o.rd] : 1) * dt * 1.6) feint(m, p, 0, 0);
      }
      return;
    }
    if (p.role === 'dv') { p.ish = 'darvoza'; keeper(m, p, own_); return; }

    if (!own_) {
      const ic = m.icpt[p.i];
      // raqib pasiga darhol emas, reaksiya kechikishi bilan javob beradi
      const slow = (b.kicker >= 0 ? m.P[b.kicker].team !== p.team : m.o.tabiiy && b.passTo < 0) && m.t - b.kickT < (p.team === 1 ? [0.48, 0.36, 0.26][m.o.rd] : 0.36) * (m.tk[p.team] && m.tk[p.team].sez || 1);
      if (ic && !slow) {
        let go = b.passTo === p.i;
        if (!go) {
          go = true;
          for (const q of m.P) {
            if (q.team !== p.team || q === p || !m.icpt[q.i]) continue;
            if (q.role === 'dv') { if (q.chiq && b.passTo !== p.i) go = false; continue; } // to'pga darvozabon chiqyapti
            if (m.icpt[q.i].t < ic.t - 0.001) {
              if (q.i === u && m.o.bot !== 'ai') {
                // o'yinchi to'pga ketayotgan bo'lsagina unga qoldiramiz
                const d = hyp(ic.x - q.x, ic.y - q.y) || 1;
                if (((ic.x - q.x) * q.vx + (ic.y - q.y) * q.vy) / d > 1.2) go = false;
              } else go = false;
            }
          }
          if (b.passTo >= 0 && m.P[b.passTo].team === p.team && b.passTo !== p.i) go = false;
        }
        if (go) { p.ish = b.passTo === p.i ? 'qabul' : 'topga'; goTo(p, ic.x, ic.y, hyp(ic.x - p.x, ic.y - p.y) > 1.5, 0.1); return; }
      }
    }

    if (p.team === m.ctrl) {
      if (aq && aq.hujum && aq.hujum(m, p, dt, ichki)) return;
      p.ish = 'joy';
      if ((p.pos -= dt) <= 0) { findSpot(m, p); p.pos = 0.25 + m.rnd() * 0.15; }
      const sp = p.spot || slot(m, p);
      const d = hyp(sp.x - p.x, sp.y - p.y);
      goTo(p, sp.x, sp.y, d > 5 || (m.t - m.transT < 4 && d > 2.5));
      return;
    }
    if (aq && aq.himoya && aq.himoya(m, p, own_, dt, ichki)) return;
    if (own_ && m.bos2[p.team] === p.i && !own_.held) { p.ish = 'ikkinchi'; siqish(m, p, own_); return; }
    const mk = m.marks[p.team][p.i];
    let pressing = m.press[p.team] === p.i;
    // o'yinchi o'z vazifasini tashlab ketsa, xavfli joyda sherik yordamga keladi
    if (!pressing && u >= 0 && p.team === 0 && m.press[0] === u && own_ && own_.s * own_.x > 8) {
      const pu = m.P[u];
      if (hyp(pu.x - b.x, pu.y - b.y) > 3.5) {
        let near = true;
        for (const q of m.P) if (q.team === 0 && q !== p && q.i !== u && q.role !== 'dv' && hyp(q.x - b.x, q.y - b.y) < hyp(p.x - b.x, p.y - b.y)) near = false;
        pressing = near;
      }
    }
    if (pressing && own_) p.ish = 'bosadi';
    if (pressing && own_ && m.o.kocha && !own_.held) { jokey(m, p, own_, dt); return; }
    if (pressing && own_) {
      const gx = -p.s * L, gd = Math.max(0.1, hyp(gx - b.x, b.y)), d = hyp(p.x - b.x, p.y - b.y);
      const off = d > 2.2 ? 0.9 : 0.35;
      goTo(p, b.x + ((gx - b.x) / gd) * off + own_.vx * 0.18, b.y + (-b.y / gd) * off + own_.vy * 0.18, d > 2.2, 0.15);
      if (d < 1.15 && p.tackT <= 0) {
        const gap = hyp(own_.x - b.x, own_.y - b.y) - d; // to'p oyoqdan uzilganda urinadi
        const rate_ = m.o.tabiiy ? (p.team === 1 ? [0.9, 1.4, 2][m.o.rd] : 1.4) * clamp(1 + gap * 1.6, 0.45, 1.9) : p.team === 1 ? [0.6, 1, 1.7][m.o.rd] : 1;
        if (m.rnd() < rate_ * dt) tackle(m, p, false);
      } else if (m.o.tabiiy && p.tackT <= 0 && d < 2 && !own_.held && hyp(p.vx, p.vy) > 4.6 && hyp(own_.vx, own_.vy) > 3.4 && m.rnd() < 1.1 * dt) tackle(m, p, false);
      return;
    }
    p.ish = mk !== undefined ? 'qoriq' : 'kutadi';
    if (mk !== undefined) {
      const q = markPoint(m, p, m.P[mk]);
      goTo(p, q.x, q.y, hyp(q.x - p.x, q.y - p.y) > 2.6);
      return;
    }
    if (m.tk[p.team] && m.tk[p.team].qol && p.role === 'old') { goTo(p, clamp(b.x + p.s * 9, -9, 9), clamp(-b.y * 0.4, -5, 5), false); return; } // qarshi hujumni kutadi
    goTo(p, -p.s * 10, 0);
  }

  // Qisuvda to'pli odam to'g'ri himoyachining ustiga yugursa, u kutib o'tirmaydi: fintsiz o'tib ketish qiyin
  function tosiq(m, p, o) {
    if (!m.yon[p.team]) return 0; const sp = hyp(o.vx, o.vy), dx = p.x - o.x, dy = p.y - o.y, d = hyp(dx, dy) || 1; if (sp < 3) return 0;
    return (p.team === 1 ? [1.5, 2.6, 4][m.o.rd] : 2.6) * clamp(((o.vx * dx + o.vy * dy) / (sp * d) - 0.3) / 0.5, 0, 1);
  }

  // Ikkinchi bosuvchi: eng yaqin pas yo'lini to'sib yaqinlashadi, to'p ochilsa tashlanadi
  function siqish(m, p, o) {
    const b = m.b;
    if (m.yon[p.team] && !(m.tk[p.team] && m.tk[p.team].ikki)) { // chiziq yonida: to'pli odam qochmoqchi bo'lgan tomonda, u turgan bo'lsa ichkarida, bosuvchi yopmagan yo'lda kutadi
      const bo = m.press[p.team] >= 0 ? m.P[m.press[p.team]] : p, gx = -p.s * L, gd = Math.max(0.1, hyp(gx - b.x, b.y)), sp = hyp(o.vx, o.vy), sy = -Math.sign(b.y) || 1, px = bo.x - b.x, py = bo.y - b.y, pl = hyp(px, py) || 1;
      let ux = (gx - b.x) / gd, uy = -b.y / gd; const ix = p.s * 0.45, il = hyp(ix, 1);
      if (sp > 2 && (o.vy * sy) / sp > -0.35) { ux = o.vx / sp; uy = o.vy / sp; } else if ((px * ix + py * sy) / (il * pl) < (px * ux + py * uy) / pl) { ux = ix / il; uy = sy / il; }
      const r = (sp > 2 ? 1.6 : 2.2) + 0.32 * sp, x = clamp(b.x + ux * r, -L + 0.8, L - 0.8), y = clamp(b.y + uy * r, -W + 0.6, W - 0.6), d = hyp(p.x - b.x, p.y - b.y);
      goTo(p, x, y, hyp(x - p.x, y - p.y) > 1.2, 0.15);
      if (d < 1.6 && m.o.kocha && p.tackT <= 0 && !p.hm && m.rnd() < ((p.team === 1 ? [0.5, 0.9, 1.4][m.o.rd] : 0.9) + tosiq(m, p, o)) * DT) hamla(m, p);
      return;
    }
    let q = null, bd = 99; for (const r of m.P) if (r.team === o.team && r !== o && r.role !== 'dv') { const d = hyp(r.x - b.x, r.y - b.y) + 0.6 * hyp(r.x - p.x, r.y - p.y); if (d < bd) { bd = d; q = r; } }
    const l = q ? hyp(q.x - b.x, q.y - b.y) || 1 : 1, x = q ? b.x + ((q.x - b.x) / l) * 1.7 : b.x, y = q ? b.y + ((q.y - b.y) / l) * 1.7 : b.y, d = hyp(p.x - b.x, p.y - b.y);
    goTo(p, x + o.vx * 0.2, y + o.vy * 0.2, hyp(x - p.x, y - p.y) > 1.8, 0.15);
    if (d < 1.4 && m.o.kocha && p.tackT <= 0 && !p.hm && m.rnd() < 0.8 * DT) hamla(m, p);
  }

  function longThrow(m, p) {
    let q = null, bd = -99;
    for (const r of m.P) if (r.team === p.team && r !== p) { const d = nearestOpp(m, r.x, r.y, p.team, true).d; if (d > bd) { bd = d; q = r; } }
    const d = hyp(q.x - p.x, q.y - p.y), t = clamp(d / 12, 0.5, 1.6);
    const ot = () => { m.st.pass[p.team]++; kick(m, p, (q.x - p.x) / t, (q.y - p.y) / t, 4.9 * t, 'pas', q.i); m.b.z = 1.4; };
    if (m.o.tabiiy) windup(m, p, 0, 'pas', q.x, q.y, 0, ot, true); else ot();
  }

  // Darvozabonning o'qi: n to'p kelgan tomonga qaragan, l unga perpendikulyar (sakrash chizig'i). Burchak ostidan kelgan
  // to'pga ham ko'ndalang sakraydi, shuning uchun yaqin va uzoq burchak uchun shart bir xil
  function gkAxis(p, x, y) {
    const f = clamp(0.85 * Math.atan2((y - p.y) * p.s, Math.max(0.3, (x - p.x) * p.s)), -0.9, 0.9), c = Math.cos(f), q = Math.sin(f);
    return { nx: c * p.s, ny: q * p.s, lx: -q, ly: c, ox: p.x, oy: p.y };
  }
  const lat = (w, x, y) => (x - w.ox) * w.lx + (y - w.oy) * w.ly;
  // To'p sakrash chizig'ini qachon va qayerda kesib o'tadi: u chiziq bo'ylab joyi (yg, zg: darvoza chizig'ida)
  function crossing(m, p, w) {
    const b = m.b, c = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, T: b.T, w: b.w * 0.5 }, dp = (q) => (q.x - p.x) * w.nx + (q.y - p.y) * w.ny - 0.2; let r = null;
    if (dp(c) <= 0) return null;
    for (let k = 1; k <= 72 && c.vx * p.s < 0; k++) {
      ballPhys(c, DT);
      if (!r && dp(c) <= 0) r = { t: k * DT, u: lat(w, c.x, c.y), x: c.x, y: c.y, z: c.z, yg: c.y, zg: c.z };
      if (r) { r.yg = c.y; r.zg = c.z; }
      if ((c.x + p.s * L) * p.s < 0.25) { if (!r) r = { t: k * DT, u: lat(w, c.x, c.y), x: c.x, y: c.y, z: c.z, yg: c.y, zg: c.z }; break; }
    }
    return r;
  }

  // Tabiiy rejimda darvozabon: qarorni bir marta qabul qiladi, uchayotganda yo'nalishini o'zgartirolmaydi,
  // yiqilgach turib olguncha yura olmaydi. p.sk: T to'pga yetish, L yerga tushish, U tura boshlash, E tik turish payti.
  // p.vk: qo'li qayergacha yeta olishi (seyv ehtimoli shundan)
  function stretch(w, y) {
    const e = y - w.y; w.d = Math.abs(e) > 0.5;
    w.v += clamp(clamp(e / 0.25, -1, 1) * (w.d ? 5.4 : JOG) - w.v, -23 * DT, 23 * DT); w.y += w.v * DT;
  }
  const saveP = (off, reach, v, z, g) => KON.dv * kd(g, 'himoya') + 0.97 - (off / reach) * 0.42 - Math.max(0, v - 15) * 0.02 - Math.max(0, z - 1.4) * 0.35;
  function guard(m, p, own_) {
    const b = m.b;
    if (own_ || -p.s * b.vx < 5 || (b.kicker >= 0 && m.P[b.kicker].team === p.team)) return false;
    let w = p.vk; if (!w || w.k !== b.kickT) { w = p.vk = gkAxis(p, b.x, b.y); w.k = b.kickT; w.y = 0; w.v = p.vx * w.lx + p.vy * w.ly; w.d = false; w.u = m.rnd(); }
    const c = crossing(m, p, w);
    if (!c || Math.abs(c.yg) > GW + 0.3 || c.zg > GH + 0.3) return false;
    p.dx = p.dy = 0; p.run = false;
    const dy = c.u - lat(w, p.x, p.y), ad = Math.abs(dy), low = c.z < 0.6, near = low ? 0.42 : 0.62;
    // yaqindan urilgan zarba: sakrashga vaqt yo'q, oyog'i yoki qo'lini cho'zadi
    const yoy = () => { p.sk = { k: 'yoy', t: 0, side: dy < 0 ? -1 : 1, ax: w, cx: c.x, cy: c.y, T: c.t, L: c.t + 0.1, U: c.t + 0.28, E: c.t + 0.7, z: c.z, dy, v: 0, got: false }; };
    if (m.t - b.kickT <= (p.team === 1 ? [0.34, 0.27, 0.21][m.o.rd] : 0.27)) { if (!p.sk && c.t < 0.2 && ad > 0.25 && ad < 1.1 && c.z < 1.6) yoy(); return true; }
    stretch(w, c.u);
    if (p.sk) return true;
    if (ad <= near) {
      const q = clamp(dy / 0.25, -1, 1); p.dx = w.lx * q; p.dy = w.ly * q;
      if (low && c.t < 0.25 && hyp(b.vx, b.vy) > 9) yoy();
    } else if (c.t > 0.46) { const q = Math.sign(dy) * Math.min(1, (ad - near) / 0.3); p.dx = w.lx * q; p.dy = w.ly * q; } // vaqt bor: avval yon qadam
    else {
      const T = Math.max(c.t, 0.08), ext = 1.05 - 0.25 * clamp((c.z - 1) / 0.8, 0, 1), side = dy < 0 ? -1 : 1;
      const zt = c.z < 0.5 ? 0.34 : c.z < 1.2 ? 0.34 + ((c.z - 0.5) / 0.7) * 0.4 : 0.74 + clamp((c.z - 1.2) / 0.8, 0, 1) * 0.28;
      const zp = Math.max(zt, 0.84 - 5 * Math.max(0, T - 0.05) ** 2), fall = T + 0.92 * Math.sqrt((2 * (zp - 0.17)) / 9.81);
      // qo'li yetadimi yoki yo'qmi oldindan ma'lum: ko'rinishda qo'l to'pga tegadi yoki ozgina yetmaydi
      const q = { y: w.y, v: w.v, d: w.d }; for (let k = 0; k < Math.round(T / DT) - 1; k++) stretch(q, c.u);
      const of = Math.abs(c.u - q.y), rc = q.d ? 1.4 : 1, ok = of <= rc && c.z <= 2.1 && w.u <= saveP(of, rc, hyp(b.vx, b.vy) * 0.97, c.z, p);
      p.sk = { k: 'sak', t: 0, side, ax: w, cx: c.x, cy: c.y, ok, T, L: fall, U: fall + 0.2, E: fall + 1, z: c.z, dy, v: clamp((ad - ext) / Math.max(0.06, T - 0.07), 0.7, 3.5), zp, got: false };
      m.ev.push({ k: 'sakradi', i: p.i });
    }
    return true;
  }

  // Bo'sh to'p jarima maydonidan tashqarida, lekin darvozabon unga hammadan oldin yetadi: chiqib oladi
  function chiqadi(m, p, own_) {
    const b = m.b, ic = m.icpt[p.i]; if (own_ || !ic || p.stun > 0 || (b.passTo >= 0 && b.passTo !== p.i && m.P[b.passTo].team === p.team)) return false;
    const f = L + p.s * ic.x; if (f > (p.chiq ? 17 : 15.5) || Math.abs(ic.y) > 12.5 || ic.t > 3.2) return false;
    for (const q of m.P) if (q !== p && m.icpt[q.i]) {
      const t = m.icpt[q.i].t; if (q.team !== p.team) { if (t < ic.t + (p.chiq ? 0.08 : 0.28)) return false; continue; }
      const d = hyp(ic.x - q.x, ic.y - q.y) || 1, bor = q.i !== m.u || ((ic.x - q.x) * q.vx + (ic.y - q.y) * q.vy) / d > 1.2; // o'yinchi to'pga ketayotgan bo'lsa, unga qoldiradi
      if (bor && t < ic.t - (p.chiq ? 0.6 : 0.35)) return false; // sherik ancha oldin yetsa, o'ziga qoldiradi
    }
    return true;
  }
  // Jarima maydonidan tashqarida to'p darvozabonning oyog'ida: eng yaqin ochiq sherigiga pas beradi, bosim ostida uzoqqa tepadi
  function dvOyoqda(m, p) {
    const o = nearestOpp(m, p.x, p.y, p.team, true), hold = m.t - p.got, tor = o.d < 2.4 || hold > 1.6; p.dx = p.dy = 0; p.run = false; p.ish = 'top';
    let q = null, bu = -9, uz = null, bz = -9;
    for (const r of m.P) {
      if (r.team !== p.team || r === p) continue; const t = leadPoint(m, p, r), ln = Math.min(lane(m, p.x, p.y, t.x, t.y, p.team, 9, r.i === m.u), r.i === m.u && kutadi(m) ? lane(m, p.x, p.y, r.x, r.y, p.team, 9, true) : 1), op = clamp(nearestOpp(m, t.x, t.y, p.team, true).d / 4.5, 0, 1);
      if (t.d > 2.5 && ln > 0.55 && op > 0.3) { const u = 0.9 * ln + 0.5 * op - 0.045 * t.d + (m.req && r.i === m.u && m.t - m.req.t < 2 ? 0.35 : 0); if (u > bu) { bu = u; q = { r, t }; } }
      const z = op + 0.03 * t.d + 0.02 * p.s * t.x; if (t.d > 7 && z > bz) { bz = z; uz = { r, t }; }
    }
    const e = q || (tor ? uz : null); if (!e) { const c = p.y > 0 ? -0.4 : 0.4; p.dx = p.s * 0.6; p.dy = c; return; } // hali hech kim ochiq emas: sekin oldinga yuradi
    if (hold < (tor ? 0.1 : 0.35)) return;
    const lo = !q, { r, t } = e; if (windup(m, p, lo ? WIND.osh : WIND.pas, 'pas', t.x, t.y, 0, (T) => (lo ? loftTo : passTo)(m, p, clamp(t.x + r.vx * T, -L + 1, L - 1), clamp(t.y + r.vy * T, -W + 1, W - 1), r.i), lo) && r.i === m.u) { if (kutadi(m) && !lo) m.prep.kim = r.i; m.ev.push({ k: 'sizga' }); }
  }

  function keeper(m, p, own_) {
    const b = m.b, gx = -p.s * L, toGoal = -p.s * b.vx;
    p.dive = false;
    if (m.o.tabiiy) { if (guard(m, p, own_) || p.sk) return; } else if (!own_ && toGoal > 5) {
      const tc = Math.abs((gx + p.s * 0.5 - b.x) / b.vx), yc = b.y + b.vy * tc;
      const react = p.team === 1 ? [0.34, 0.27, 0.21][m.o.rd] : 0.27;
      if (tc < 1.4 && Math.abs(yc) < GW + 0.7) {
        if (m.t - b.kickT > react) {
          const dy = yc - p.y;
          p.dx = 0; p.dy = clamp(dy / 0.25, -1, 1); p.run = false; p.dive = Math.abs(dy) > 0.5; p.diveT = p.dive ? m.t : p.diveT;
        } else { p.dx = 0; p.dy = 0; }
        return;
      }
    }
    if (!own_ && m.icpt[p.i] && L - Math.abs(m.icpt[p.i].x) < 6 && Math.abs(m.icpt[p.i].y) < 7 && Math.sign(m.icpt[p.i].x) === Math.sign(gx)) {
      const ic = m.icpt[p.i];
      let first = true;
      for (const q of m.P) if (q !== p && m.icpt[q.i] && m.icpt[q.i].t < ic.t - 0.05) first = false;
      if (first) { goTo(p, ic.x, ic.y, true, 0.1); return; }
    }
    if (m.o.tabiiy && (p.chiq = chiqadi(m, p, own_))) { const ic = m.icpt[p.i]; goTo(p, ic.x, ic.y, hyp(ic.x - p.x, ic.y - p.y) > 1.2, 0.1); return; }
    const d = Math.max(0.1, hyp(b.x - gx, b.y)), solo = m.o.tabiiy && own_ && own_.team !== p.team && !b.held && d < 15 && clearRun(m, own_), out = solo ? clamp(d * 0.44, 1, 5) : clamp(d * 0.16, 0.7, 2.6);
    if (solo) { // yakkama-yakka: oldinga chiqib burchakni yopadi, to'p oyoqdan uzilsa ustiga tashlanadi
      const e = hyp(b.x - p.x, b.y - p.y), g = hyp(own_.x - b.x, own_.y - b.y);
      if (e < 1.25 && p.tackT <= 0 && m.rnd() < (g > 0.5 ? 5 : 2) * DT) tackle(m, p, false);
      const x = gx + ((b.x - gx) / d) * out, y = clamp((b.y / d) * out, -4, 4); goTo(p, x, y, hyp(x - p.x, y - p.y) > 1.2, 0.12); return;
    }
    const jx = gx + ((b.x - gx) / d) * out, jy = clamp((b.y / d) * out * 1.25, -1.7, 1.7); goTo(p, jx, jy, m.o.tabiiy && hyp(jx - p.x, jy - p.y) > 2.2, 0.12); // uzoqda qolgan bo'lsa yugurib qaytadi
  }

  /* ---------- Kurash ---------- */

  // tez: tashlanish oxirida, oyoq to'pga yetib bo'lgan. Tabiiy rejimda oyoq T soniyada cho'ziladi, natija tegish lahzasida kuchga kiradi (m.teg)
  function tackle(m, p, user, auto, tez) {
    const b = m.b; if (m.teg) return false;
    if (m.o.tabiiy && !auto && b.owner >= 0 && !b.held && m.P[b.owner].team !== p.team) {
      const ex = b.x + b.vx * 0.12 - p.x, ey = b.y + b.vy * 0.12 - p.y, e = hyp(ex, ey) || 1, sp = hyp(p.vx, p.vy);
      if (sp > 4.4 && e > 1.05 && e < 2.1 && (ex * p.vx + ey * p.vy) / (e * sp) > 0.55) return slide(m, p, user, ex / e, ey / e);
    }
    p.tackT = user && !auto ? 0.55 : 0.8;
    if (b.owner < 0 || b.held) return false;
    const o = m.P[b.owner];
    if (o.team === p.team) return false;
    const db = hyp(p.x - b.x, p.y - b.y), od = hyp(o.x - b.x, o.y - b.y);
    if (db > (user ? 1.6 : 1.2)) return false;
    // aniq paytda bosilgan F Probelning o'zi urinishidan kuchliroq
    let pr = auto ? AVTO[m.o.diff] : user ? 0.55 : p.team === 1 ? [0.22, 0.3, 0.4][m.o.rd] : 0.3;
    if (m.o.tabiiy && !auto) pr = user ? KUR.u[m.o.diff] : p.team === 1 ? KUR.a[m.o.rd] : KUR.s; // ikki tomon uchun ham to'p osonroq olinadi
    if (m.o.kocha && !user) pr += 0.27; // tashlanish vaqtida to'p qochirilmadi
    pr += clamp(od - db, -0.5, 0.7) * 0.4;
    if (o.shield) pr -= m.o.tabiiy ? 0.18 : 0.24;
    const dd = Math.max(0.1, hyp(p.x - o.x, p.y - o.y));
    if (((p.x - o.x) * o.fx + (p.y - o.y) * o.fy) / dd < -0.3) pr -= 0.16;
    if (o.fint) pr -= 0.12;
    pr += KON.olish * (kd(p, 'himoya') - kd(o, 'dribling'));
    const yl = m.o.kocha && dd < 1 && Math.abs(((p.x - o.x) * o.fx + (p.y - o.y) * o.fy) / dd) < 0.6 && hyp(o.vx, o.vy) > 2 && hyp(p.vx, p.vy) > 2; // yelkama-yelka
    if (yl) { const w = 1.1 / dd; o.vx += (o.x - p.x) * w; o.vy += (o.y - p.y) * w; }
    if (!m.o.tabiiy) {
      m.ev.push({ k: 'tackle', i: p.i });
      if (m.rnd() < clamp(pr, 0.05, 0.85)) {
        m.st.tackles[p.team]++; o.stun = 0.35; o.noT = 0.45;
        if (m.rnd() < 0.6) { b.owner = -1; own(m, p); } else uzildi(m, o.i, Math.atan2(p.y - o.y, p.x - o.x) + (m.rnd() - 0.5) * 1.6, 4.5);
        return true;
      }
      p.stun = user ? 0.4 : 0.5; return false;
    }
    const T = tez ? DT : clamp((db - 0.6) / 4.5, 0.1, 0.22), yutdi = m.rnd() < clamp(pr, 0.05, 0.85), uch = !yutdi && db < 1 && !o.shield && m.rnd() < 0.38, a0 = m.rnd(), olib = yutdi && a0 < 0.6;
    const a = yutdi ? Math.atan2(p.y - o.y, p.x - o.x) + (m.rnd() - 0.5) * 1.6 : 0, c = oldin(b, T), ex = c.x - p.x - p.vx * T, ey = c.y - p.y - p.vy * T, e = hyp(ex, ey) || 1; let ua = 0, uv = 0; if (uch) { ua = Math.atan2(ey, ex) + (m.rnd() - 0.5) * 2.2; uv = 2.6 + m.rnd() * 2.4; }
    if (e > 0.62 && !yl) { const v = Math.min(2.6, ((e - 0.62) / T) * 0.8); p.vx += (ex / e) * v; p.vy += (ey / e) * v; } // to'p tomonga katta qadam
    m.ev.push(yl ? { k: 'tackle', i: p.i, f: 'yelka', o: o.i, T } : { k: 'tackle', i: p.i, T });
    m.teg = { i: p.i, o: o.i, t: T, k: 'ol', xato: !yutdi && !uch, v: yutdi && !olib ? () => ({ vx: Math.cos(a) * 4.5, vy: Math.sin(a) * 4.5 }) : uch ? () => ({ vx: Math.cos(ua) * uv, vy: Math.sin(ua) * uv }) : (c, x, y) => turt(m, p, c, x, y), fn: () => {
      if (b.owner !== o.i || b.held || !(yutdi || uch) || hyp(p.x - b.x, p.y - b.y) > 1.12) return;
      o.fint = o.tr = null;
      if (yutdi) { o.stun = 0.35; o.noT = 0.45; if (hyp(o.vx, o.vy) > 4 && m.rnd() < 0.42) fall(m, o, o.fx, o.fy); if (olib) { b.owner = -1; own(m, p); } else uzildi(m, o.i, a, 4.5); return; }
      // oyoq uchi tegdi: to'p hech kimniki emas, kim chaqqon bo'lsa o'shaniki
      uzildi(m, p.i, ua, uv); b.vx += o.vx * 0.3; b.vy += o.vy * 0.3; if (m.rnd() < 0.3) b.vz = 1 + m.rnd() * 1.5; b.w = 0;
      o.noT = Math.max(o.noT, 0.3); p.noT = Math.max(p.noT, 0.3); p.stun = 0.25; m.brainT = 0;
    } };
    if (yutdi) { m.st.tackles[p.team]++; return true; }
    p.stun = T + (yl ? 0.1 : user ? 0.3 : 0.34);
    return false;
  }
  // To'p egasidan uzildi: a yo'nalishda v tezlikda ketadi
  function uzildi(m, last, a, v) { const b = m.b; b.owner = -1; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.sx = b.vx * 0.3; b.sy = b.vy * 0.3; b.last = last; b.kind = ''; b.passTo = -1; b.kickT = m.t; b.kicker = -1; b.rolled = {}; b.otsin = -1; }

  // Podkat: yerga sirpanib, to'pni chetga uradi. O'xshamasa, turib olguncha o'yindan chiqadi
  // Podkatda yoki tez yugurib ketayotganda chalinib yiqilish: ketayotgan tomoniga yonboshlab tushadi, sirg'anadi, turadi
  function fall(m, o, ux, uy) {
    if (o.role === 'dv' || o.sk) return;
    const sp = hyp(o.vx, o.vy); if (sp > 1.5) { ux = o.vx / sp; uy = o.vy / sp; }
    const g = (ux * o.fy - uy * o.fx > 0 ? 1 : -1) * 1.1, nx = ux * Math.cos(g) - uy * Math.sin(g), ny = uy * Math.cos(g) + ux * Math.sin(g), lx = -ny, ly = nx, T = 0.17, L = 0.4;
    o.sk = { k: 'sak', yiq: true, t: 0, side: lx * ux + ly * uy < 0 ? -1 : 1, ax: { nx, ny, lx, ly, ox: o.x, oy: o.y }, cx: o.x + o.vx * T + ux * 0.95, cy: o.y + o.vy * T + uy * 0.95, ok: false, T, L, U: L + 0.18, E: L + 0.95, z: 0.1, dy: 0, v: 0, zp: 0.5, got: false };
    o.stun = Math.max(o.stun, o.sk.E); o.noT = Math.max(o.noT, o.sk.E + 0.05); o.tackT = Math.max(o.tackT, o.sk.E + 0.2); o.fint = o.fool = null; o.dx = o.dy = 0; o.run = false;
    m.ev.push({ k: 'yiqildi', i: o.i });
  }
  function slide(m, p, user, ux, uy) {
    const b = m.b, o = m.P[b.owner], behind = (ux * o.fx + uy * o.fy) > 0.6; // orqadan kelsa to'pga yetish qiyin
    p.tackT = 1.5; p.stun = 1.1; p.pdk = { t: m.t, ux, uy }; p.vx = p.vx * 0.55 + ux * 3; p.vy = p.vy * 0.55 + uy * 3;
    const T = clamp((hyp(b.x - p.x, b.y - p.y) - 0.7) / 7 + 0.12, 0.24, 0.34), pr = (user ? 0.7 : p.team === 1 ? [0.5, 0.58, 0.66][m.o.rd] : 0.56) - (o.shield ? 0.2 : 0) - (behind ? 0.2 : 0) - (o.fint ? 0.1 : 0) + KON.olish * (kd(p, 'himoya') - kd(o, 'dribling')), yutdi = m.rnd() <= pr, a = Math.atan2(uy, ux) + (m.rnd() - 0.5) * 1.2;
    m.ev.push({ k: 'tackle', i: p.i, f: 'podkat', T });
    m.teg = { i: p.i, o: o.i, t: T, k: 'podkat', xato: !yutdi, v: () => ({ vx: Math.cos(a) * 6.5, vy: Math.sin(a) * 6.5 }), fn: () => {
      if (!yutdi || b.owner !== o.i || b.held || hyp(p.x - b.x, p.y - b.y) > 1.35) return;
      m.st.tackles[p.team]++; o.fint = o.tr = null; o.stun = 0.4; o.noT = 0.5; if (m.rnd() < 0.85) fall(m, o, ux, uy); uzildi(m, p.i, a, 6.5); p.noT = 0.6; m.brainT = 0;
    } };
    if (!yutdi) return false;
    return true;
  }

  /* ---------- Ko'cha futboli ---------- */

  function uslub(m, k) {
    const c = m.kc; if (!m.o.kocha || m.u < 0 || m.mashq) return;
    // har xil usul ketma-ket chiqsa ko'paytma oshadi, bir xilini takrorlasa ochko kamayadi
    const [v, text] = USLUB[k], bir = c.oxir === k; c.x = m.t - c.t > 9 ? 1 : bir ? c.x : Math.min(3, c.x + 0.5);
    const q = Math.round(v * c.x * (bir ? 0.6 : 1)); c.pot += q; c.t = m.t; c.oxir = k; c.son[k] = (c.son[k] || 0) + 1;
    m.ev.push({ k: 'uslub', v: q, text, x: c.x, n: k });
  }
  // Yig'ilgan ochko faqat jamoa gol urganda hisobga o'tadi, raqib gol ursa kuyadi
  function golKocha(m, team, s) {
    const c = m.kc; m.sinov = m.yut = null; if (m.u < 0 || m.mashq) return;
    if (team === 0 && s && s.by === m.u && s.havo) uslub(m, 'havo');
    if (c.pot) { m.ev.push({ k: team ? 'kuydi' : 'bank', v: c.pot }); if (!team) { c.bank += c.pot; rate(m, clamp(c.pot / 150, 0.05, 0.5), "Uslub ochkolari golga aylandi"); } }
    c.pot = 0; c.x = 1; c.oxir = '';
  }
  // To'p kimgadir o'tdi: kutilayotgan usul (oyoq orasi, ustidan, devor) o'xshadimi
  function egaKocha(m, p) {
    const y = m.yut; m.sinov = null; p.ayl = null;
    if (y) {
      m.yut = null; const oz = p.i === y.i, ok = m.t - y.t < 3 && (y.k === 'bir' ? p.team === y.team && !oz : y.k === 'devor' ? p.team === y.team : oz);
      if (ok) { if (m.kc[y.k]) m.kc[y.k][y.i === m.u ? 1 : 3]++; if (y.i === m.u && (y.k !== 'devor' || y.d < 3.2)) uslub(m, y.k); }
    }
    if (p.team === 1) { m.kc.x = 1; m.kc.oxir = ''; }
  }

  function qarash(m, p, o) { // to'p ustida turgan odam eng yaqin raqibga yuzlanadi
    const q = p.sb; let x = p.s * L - p.x, y = -p.y * 0.4; if (o.p && o.d < 6) { x = o.p.x - p.x; y = o.p.y - p.y; }
    const d = hyp(x, y) || 1; q.hx = x / d; q.hy = y / d;
  }
  // To'p ustida: taglik bilan bosilgan tomonga yarim metrgacha suradi, tana sekin ergashadi. Orqaga bosilsa to'p oyoq tagiga tortiladi.
  // Oyoq to'pdan uzilmaydi: tezligi silliq o'zgaradi. Avval oyoq to'p ustiga chiqib oladi (XAB)
  function taglik(m, p, dt) {
    const b = m.b, q = p.sb; p.touchT = XAB; if (olis(p, b, 0) > OYOQ) { q.k = 0; return; } q.k = (q.k || 0) + dt; if (q.k < XAB) return;
    const i = hyp(p.dx, p.dy), k = i > 1 ? 1 / i : 1, f = (p.dx * p.fx + p.dy * p.fy) * k, l = (p.dy * p.fx - p.dx * p.fy) * k, u = 0.36 + 0.2 * f, w = 0.5 * l;
    const ex = p.x + p.fx * u - p.fy * w - b.x, ey = p.y + p.fy * u + p.fx * w - b.y, e = hyp(ex, ey) || 1, v = Math.min(9 * e, 3.4), ax = p.vx + (ex / e) * v - b.vx, ay = p.vy + (ey / e) * v - b.vy, a = hyp(ax, ay), g = Math.min(1, (34 * dt) / (a || 1));
    b.vx += ax * g; b.vy += ay * g; b.vz = 0; b.sx = b.vx; b.sy = b.vy;
    if ((q.ev = (q.ev || 0) - dt) <= 0 && e > 0.12) { q.ev = 0.24; m.ev.push({ k: 'taglik', i: p.i, a: Math.atan2(ey, ex), l: e, T: 0.2 }); }
  }

  // Himoyachining og'irligi to'p va hujumchi siljiyotgan tomonga ko'chadi. Har yangi aldashga boshqacha ishonadi (q.sl)
  function ogirlik(m, dt) {
    const b = m.b, o = b.owner >= 0 && !b.held && m.P[b.owner].role !== 'dv' ? m.P[b.owner] : null;
    for (const q of m.P) {
      let g = 0;
      if (o && q.team !== o.team && q.role !== 'dv' && q.stun <= 0 && !q.fool && !q.hm) {
        const nx = q.x - o.x, ny = q.y - o.y, d = hyp(nx, ny);
        if (d < 3.4 && d > 0.1) {
          const lx = -ny / d, ly = nx / d, h = clamp(((b.x - o.x) * lx + (b.y - o.y) * ly) * 1.9 + ((o.vx - q.vx) * lx + (o.vy - q.vy) * ly) * 0.16, -1, 1), s = Math.abs(h) > 0.25 ? Math.sign(h) : 0;
          if (s && s !== q.sg) { q.sg = s; q.sl = Math.min(1, (q.team === 1 ? ALD[m.o.rd] : 0.88) * (0.35 + 0.85 * m.rnd()) * (m.t - (q.ald || -9) < 5 ? 0.8 : 1) * kk(1 + KON.aldash * (kd(o, 'dribling') - kd(q, 'himoya')))); }
          g = h * (q.sl || 0) * clamp(3.4 - d, 0, 1); q.lx = lx; q.ly = ly;
        } else q.sg = 0;
      } else q.sg = 0;
      q.og += (g - q.og) * Math.min(1, dt / 0.15); q.ox = (q.lx || 0) * q.og; q.oy = (q.ly || 0) * q.og;
    }
  }

  // To'p ustidan portlab chiqish: himoyachi og'irligi teskari oyoqda bo'lsa yoki tashlanib bo'lgan bo'lsa, ortda qoladi
  function chiqish(m, p, dx, dy, jim) {
    const b = m.b, n = hyp(dx, dy) || 1, ex = dx / n, ey = dy / n, T = 0.3, u = p.i === m.u ? 0 : 2; let yut = 0;
    const usti = p.sb && p.sb.k >= XAB; p.fint = p.qab = null; p.chq = 0.45; p.sbT = m.t + 0.35; p.sb = null; m.kc.chiq[u]++;
    { // oyoq to'p ustida bo'lsa darrov, aks holda yetib borgach itaradi
      const v = (c, x, y) => { const [gx, gy, yon] = chetla(p, c.x - x, c.y - y, ex * 1.05, ey * 1.05), t = yon ? 0.2 : T; return surtez(p, c, x, y, gx, gy, t, 8.5); };
      p.tr = { t: usti ? 0.06 : XAB, k: 'chiq', v, fn: () => { const r = v(b, p.x, p.y); tezlik(b, r); p.touchT = r.T; m.ev.push({ k: 'touch', i: p.i, a: ey === undefined ? 0 : Math.atan2(b.vy, b.vx) }); } }; p.touchT = T;
    }
    for (const q of m.P) {
      if (q.team === p.team || q.role === 'dv' || q.stun > 0 || q.fool) continue;
      const nx = q.x - p.x, ny = q.y - p.y, d = hyp(nx, ny); if (d > 3 || d < 0.1) continue;
      const f = (ex * nx + ey * ny) / d; if (f < -0.25) continue; // orqaga chiqish hech kimni aldamaydi
      const w = -(q.ox * ex + q.oy * ey) * (p.i === m.u ? 1.7 : 1.5) * (1 + 1.5 * us(p, 'aldash'));
      if (w > 0.5) { if (q.i === m.u && !m.auto) continue; const g = hyp(q.ox, q.oy) || 1; q.fool = { t: 0.24 + 0.36 * Math.min(1.2, w), x: (q.ox / g) * 0.8, y: (q.oy / g) * 0.8 }; q.tackT = Math.max(q.tackT, 0.8); q.hm = null; q.jk = 0; q.ald = m.t; yut++; }
      else if (!q.hm && f > 0.88 && d < 1.7 && q.tackT <= 0) { if (tackle(m, q, false)) return; } // to'g'ri raqibning ustiga chiqdi
    }
    if (yut) m.kc.chiq[u + 1]++;
    m.ev.push({ k: 'chiqdi', i: p.i, a: Math.atan2(ey, ex), ok: yut });
    if (yut && p.i === m.u && !jim) uslub(m, 'aldash');
  }

  // Himoyachi: masofa saqlab orqaga chekinadi, to'p oyoqdan uzilganda yoki kutib charchaganda tashlanadi
  function jokey(m, p, o, dt) {
    const b = m.b, gx = -p.s * L, gd = Math.max(0.1, hyp(gx - b.x, b.y)), d = hyp(p.x - b.x, p.y - b.y), gap = hyp(o.x - b.x, o.y - b.y), sp = hyp(o.vx, o.vy);
    const old = ((p.x - b.x) * (gx - b.x) - (p.y - b.y) * b.y) / (gd * (d || 1)), yaqin = d < 2.5 && old > 0.2; // old: to'p bilan darvoza orasidami
    const xavf = clamp((7 - gd) / 4, 0, 1), off = d > 3 ? 0.9 : old > 0 ? (1.12 + 0.13 * sp) * (1 - 0.4 * xavf) : 0.35;
    goTo(p, b.x + ((gx - b.x) / gd) * off + o.vx * 0.2, b.y + (-b.y / gd) * off + o.vy * 0.2, d > 2.4 || old < 0, 0.1);
    p.jk = yaqin ? p.jk + dt : Math.max(0, p.jk - 2 * dt);
    if (p.tackT > 0 || p.hm) return;
    if (d < 1.55) {
      const r = (p.team === 1 ? [0.6, 1, 1.5][m.o.rd] : 1) * (m.tk[p.team] && m.tk[p.team].tash || 1) * (0.3 + 0.9 * clamp(p.jk - 0.3, 0, 1.2) + 1.5 * clamp((gap - 0.55) / 0.5, 0, 1) + xavf) + tosiq(m, p, o);
      if (m.rnd() < r * dt) hamla(m, p);
    } else if (d < 2 && hyp(p.vx, p.vy) > 4.6 && sp > 3.4 && m.rnd() < 1.1 * dt) tackle(m, p, false);
  }
  // To'p taglikda bir maromda surilaversa, himoyachi uning maromini o'qib oladi va T soniyadan keyin bo'ladigan joyiga tashlanadi. Qancha uzoq surilsa, shuncha aniq
  function surilish(m, o, T) {
    const q = o.sb, b = m.b; if (m.rnd() > SEZDI[m.o.diff] + 0.5 * Math.max(0, q.t - 1)) return null;
    const s = q.st + T - 0.12 > (q.lim || SUR) ? -q.s : q.s, lx = -o.fy, ly = o.fx;
    return [o.x + o.vx * T * 0.35 + o.fx * 0.38 + lx * s * 0.45, o.y + o.vy * T * 0.35 + o.fy * 0.38 + ly * s * 0.45];
  }
  // Tashlanish: to'p boradigan joyga katta qadam. Boshlangach yo'nalishini o'zgartirolmaydi
  function hamla(m, p) {
    const b = m.b, o = m.P[b.owner], T = o.i === m.u ? HMT[m.o.diff] : 0.32, k = o.sb && o.sb.s ? surilish(m, o, T) : null, x = k ? k[0] : b.x + o.vx * T * 0.9, y = k ? k[1] : b.y + o.vy * T * 0.9, d = hyp(x - p.x, y - p.y) || 1;
    p.hm = { t: 0, T, x, y, ux: (x - p.x) / d, uy: (y - p.y) / d, d }; p.jk = 0; p.fool = null; m.kc.hamla[p.team]++;
    m.ev.push({ k: 'hamla', i: p.i, T, a: Math.atan2(y - p.y, x - p.x), x, y });
    if ((o.i !== m.u || m.o.bot) && !o.reja && m.rnd() < (o.team === 1 ? QOCH[m.o.rd] : 0.26)) o.sez = T * (0.25 + 0.35 * m.rnd());
  }
  function hamlaStep(m, p, dt) {
    const h = p.hm, b = m.b, o = b.owner >= 0 ? m.P[b.owner] : null; h.t += dt;
    if (p.stun > 0 || b.held) { p.hm = null; return; }
    const left = (h.x - p.x) * h.ux + (h.y - p.y) * h.uy - 0.62, k = left > 0 && h.t > 0.22 * h.T ? 1 : 0.1; p.dx = h.ux * k; p.dy = h.uy * k; p.run = k > 0.5; // avval cho'kadi, keyin katta qadam
    if (h.t < h.T) return;
    p.hm = null; if (!o || o.team === p.team) { p.tackT = 0.4; return; }
    const e = hyp(b.x - h.x, b.y - h.y), qochdi = e > 0.48 - 0.7 * us(o, 'vaqt') || b.z > 0.22 || hyp(p.x - b.x, p.y - b.y) > 1.1;
    if (!qochdi) { if (tackle(m, p, false, false, true)) m.kc.urdi[p.team]++; return; }
    // to'p joyida yo'q: og'irligi oldinga ketgan, qayta turguncha o'yindan chiqadi
    p.tackT = 1.1; p.stun = 0.42 + 0.16 * m.rnd(); m.kc.qoch[p.team]++; m.ev.push({ k: 'adashdi', i: p.i });
    if (o.i === m.u && !(o.sb && o.sb.s)) uslub(m, 'vaqt'); // to'p o'zi surilib qutulgan bo'lsa, ochko yo'q
  }
  // Raqib tashlanganini payqagan AI to'pni bo'sh tomonga olib qochadi
  function qochish(m, p) {
    let q = null, d = 2.6; for (const r of m.P) if (r.hm && r.team !== p.team) { const e = hyp(r.x - p.x, r.y - p.y); if (e < d) { d = e; q = r; } }
    if (!q || m.b.owner !== p.i || m.prep) return;
    const g = Math.atan2(-p.y, p.s * L - p.x); let best = -9, a = g;
    for (const s of [-1, 1]) for (const f of [0.35, 0.8]) { const c = Math.cos(f), k = Math.sin(f), ex = -q.hm.uy * s * c + Math.cos(g) * k, ey = q.hm.ux * s * c + Math.sin(g) * k, x = p.x + ex * 2.4, y = p.y + ey * 2.4; if (Math.abs(x) > L - 0.7 || Math.abs(y) > W - 0.7) continue; const w = Math.min(4, nearestOpp(m, x, y, p.team, true).d) + ex * p.s; if (w > best) { best = w; a = Math.atan2(ey, ex); } }
    chiqish(m, p, Math.cos(a), Math.sin(a), true); p.dir = a; p.think = Math.max(p.think, 0.35);
  }

  // Oyoq orasidan: hamla qilayotgan yoki yonga qadam qo'ygan odamning oyog'i ochiq, past turib kutayotganniki yopiq
  function panna(m, p, q) {
    const b = m.b, d0 = hyp(q.x - b.x, q.y - b.y); if (b.held || m.prep || p.stun > 0 || q.sk || d0 < 0.45 || d0 > 2.5 || p.tr || p.qab || olis(p, oldin(b, XAB), XAB) > OYOQ) return false;
    p.sb = p.reja = p.fint = null; p.fintT = 1.6; p.tr = { t: XAB, k: 'panna', v: () => { const d = hyp(q.x - b.x, q.y - b.y) || 1; return { vx: ((q.x - b.x) / d) * 5.5, vy: ((q.y - b.y) / d) * 5.5 }; }, fn: () => pannaT(m, p, q) }; return true;
  }
  function pannaT(m, p, q) {
    const b = m.b, d0 = hyp(q.x - b.x, q.y - b.y);
    const T = d0 / 5.4, qx = q.x + q.vx * T * 0.6, qy = q.y + q.vy * T * 0.6, d = hyp(qx - b.x, qy - b.y) || 1, ux = (qx - b.x) / d, uy = (qy - b.y) / d, yon = Math.abs(-uy * q.vx + ux * q.vy), me = p.i === m.u && !m.o.bot;
    const pr = clamp((me ? [0.56, 0.46, 0.36][m.o.diff] : p.team === 1 ? [0.2, 0.3, 0.42][m.o.rd] : 0.3) + (q.hm ? 0.42 : 0) + 0.2 * clamp(yon / 2, 0, 1) + 0.22 * Math.abs(q.og) - (q.jk > 0.7 && yon < 0.6 && !q.hm ? 0.16 : 0) - (d > 1.9 ? 0.12 : 0) + KON.olish * (kd(p, 'dribling') - kd(q, 'himoya')) + us(p, 'panna'), 0.08, 0.93), ok = m.rnd() < pr;
    const v = clamp(pasTez(d + 2.3, 2.6), 4.6, 6.6), l = (q.x - p.x) * uy - (q.y - p.y) * ux, bo = Math.abs(p.y + ux * 2.5) > W - 1.6 ? -Math.sign(p.y) * Math.sign(ux || 1) : 0; // aylanib o'tadigan tomoni
    const s = bo || (Math.abs(q.og) > 0.2 ? -Math.sign(q.ox * -uy + q.oy * ux) : Math.abs(p.dx * -uy + p.dy * ux) > 0.25 ? Math.sign(p.dx * -uy + p.dy * ux) : l > 0 ? 1 : -1);
    kick(m, p, ux * v, uy * v, 0, 'panna', -1); b.passTo = p.i; p.noT = 0.3; p.sb = p.reja = null; p.fintT = 1.6; p.chq = 0.6;
    if (ok) b.otsin = q.i; else m.teg = { i: q.i, o: -1, t: clamp((d - 0.42) / v, 0.06, 0.6), k: 'ol', v: () => ({ vx: 0, vy: 0 }), fn: () => pannaXato(m, q, ux, uy, b.kickT) };
    p.ayl = { q: q.i, s, t: 0.75, ux, uy }; m.sinov = { q: q.i, ok, t: m.t, kt: b.kickT, ux, uy }; m.yut = { k: 'panna', i: p.i, team: p.team, t: m.t }; m.kc.panna[p.i === m.u ? 0 : 2]++; m.brainT = 0;
    q.hm = null; q.noT = Math.max(q.noT, ok ? 0.7 : T + 0.1); if (ok) { q.fool = { t: q.i === m.u && !m.auto ? 0.2 + T * 0.5 : 0.42 + T, x: 0, y: 0 }; q.tackT = Math.max(q.tackT, 0.9); q.ald = m.t; }
    m.ev.push({ k: 'panna', i: p.i, q: q.i, ok, T, a: Math.atan2(uy, ux), s });
    return true;
  }
  function sinovStep(m) { // to'p raqibning oyog'iga yetdi: o'tmasa unda qoladi yoki urilib qaytadi
    const s = m.sinov, b = m.b, q = m.P[s.q]; if (b.kickT !== s.kt) { m.sinov = null; return false; }
    const e = (b.x - q.x) * s.ux + (b.y - q.y) * s.uy; if (s.ok) { if (e > 0.6) { m.sinov = null; b.otsin = -1; } return false; }
    m.sinov = null; return false;
  }
  function pannaXato(m, q, ux, uy) { // to'p raqibning oyog'iga yetdi: unda qoladi yoki urilib qaytadi
    const b = m.b; if (b.owner >= 0 || b.kind !== 'panna' || hyp(b.x - q.x, b.y - q.y) > 0.95) return;
    m.sinov = null; m.P[b.kicker].ayl = null; q.noT = 0;
    if (m.rnd() < 0.55) { own(m, q); return; }
    const v = 2.4 + 2.4 * m.rnd(); uzildi(m, q.i, Math.atan2(-uy, -ux) + (m.rnd() - 0.5) * 2.4, v); b.vz = 0.8 * m.rnd(); m.yut = null; m.brainT = 0;
    m.ev.push({ k: 'tegdi', i: q.i, v });
  }

  // Ustidan oshirish: tashlangan oyoq ustidan past, tik turgan raqibning boshidan baland
  function oshir(m, p, dx, dy) {
    const b = m.b; if (b.held || m.prep || p.fint || p.fintT > 0 || p.stun > 0 || b.z > 0.3 || b.owner !== p.i || p.tr || p.qab || olis(p, oldin(b, XAB), XAB) > OYOQ) return false;
    p.sb = p.reja = null; p.fintT = 1.1; p.tr = { t: XAB, k: 'oshir', v: (c, x, y) => ({ vx: p.fx * 3.4, vy: p.fy * 3.4, vz: 5 }), fn: () => oshirT(m, p, dx, dy) }; return true;
  }
  function oshirT(m, p, dx, dy) {
    const b = m.b, n = hyp(dx, dy); let hx = n > 0.2 ? dx / n : p.fx, hy = n > 0.2 ? dy / n : p.fy, q = null, qd = 3.2;
    for (const r of m.P) { if (r.team === p.team || r.role === 'dv' || r.sk) continue; const ex = r.x - p.x, ey = r.y - p.y, d = hyp(ex, ey); if (d < qd && (ex * hx + ey * hy) / d > 0.55) { qd = d; q = r; } }
    p.fintT = 1.1; p.sb = p.reja = null; m.kc.osh[p.i === m.u ? 0 : 2]++;
    const w = q && q.hm ? q.hm.t / q.hm.T : 0;
    if (q && q.hm && qd < 2 && m.rnd() < (w > 0.3 ? 0.9 : 0.5)) { // to'p oyoq uchidan sakrab o'tadi, egasi ortidan
      const s = (hx * -q.hm.uy + hy * q.hm.ux) > 0 ? 1 : -1; hx = hx * 0.75 - q.hm.uy * s * 0.6; hy = hy * 0.75 + q.hm.ux * s * 0.6; const h = hyp(hx, hy) || 1, v = Math.max(3.2, hyp(p.vx, p.vy) * 0.8 + 1.4);
      b.vx = (hx / h) * v; b.vy = (hy / h) * v; b.vz = 2.7; b.sx = -0.3 * b.vx; b.sy = -0.3 * b.vy; p.touchT = 0.58; p.chq = 0.6; m.kc.osh[p.i === m.u ? 1 : 3]++;
      m.ev.push({ k: 'oshirdi', i: p.i, past: true, a: Math.atan2(hy, hx) }); return true;
    }
    if (q) { hx = (q.x + q.vx * 0.3 - b.x); hy = (q.y + q.vy * 0.3 - b.y); const h = hyp(hx, hy) || 1; hx /= h; hy /= h; }
    const vz = 6.3, T = 1.14, D = clamp(q ? qd + 1.9 : 3.4, 2.9, 4.8), v = D / T, tez = q ? -(q.vx * hx + q.vy * hy) : 0, ok = !q || m.rnd() < (qd < 1.75 || tez > 1.2 ? [0.95, 0.88, 0.78] : [0.62, 0.48, 0.34])[m.o.diff] + us(p, 'osh'); // yaqin yoki ustiga kelayotgan raqib burilib ulgurmaydi
    kick(m, p, hx * v, hy * v, vz, 'osh', -1); b.passTo = p.i; p.noT = 0.5; p.chq = 0.7; m.yut = { k: 'osh', i: p.i, team: p.team, t: m.t }; m.brainT = 0;
    if (q) { q.hm = null; if (ok) b.otsin = q.i; b.rolled['h' + q.i] = ok ? 1 : 0; q.noT = Math.max(q.noT, ok ? 1.5 : 0.42); q.fool = { t: ok ? (q.i === m.u && !m.auto ? 0.3 : 0.55) : 0.18, x: 0, y: 0 }; q.tackT = Math.max(q.tackT, 0.6); q.ald = m.t; p.ayl = { q: q.i, s: Math.abs(q.og) > 0.2 ? -Math.sign(q.ox * -hy + q.oy * hx) : p.y * hx > 0 ? -1 : 1, t: 0.8, ux: hx, uy: hy }; }
    m.ev.push({ k: 'oshirdi', i: p.i, a: Math.atan2(hy, hx) });
    return true;
  }

  // Devorga pas: taxtaga urib, o'ziga qaytaradi. Sichqoncha taxtani ko'rsatsa yoki o'sha tomonda sherik bo'lmasa
  function devorJoy(p, b, ax, ay, ad, best, klav) {
    const wy = W - 0.11, wx = L - 0.11, ty = Math.abs(ay) > 0.05 ? (Math.sign(ay) * wy - b.y) / ay : 99, tx = Math.abs(ax) > 0.05 ? (Math.sign(ax) * wx - b.x) / ax : 99, t = Math.min(tx, ty);
    if (t > 7.5 || t < 0.4 || (tx < ty && Math.abs(b.y + ay * tx) < GW + 0.4) || (best && klav)) return null; // klaviaturada nishon yo'q: sherik bo'lsa, pas unga
    if (best) { const d = hyp(best.x - p.x, best.y - p.y) || 1; if (ad < t - 0.7 || ((best.x - p.x) * ax + (best.y - p.y) * ay) / d > 0.96) return null; }
    return { t, x: b.x + ax * t, y: b.y + ay * t, yon: ty < tx };
  }
  function devor(m, p, ax, ay, ad, best, klav) {
    const b = m.b, j = devorJoy(p, b, ax, ay, ad, best, klav); if (!j) return false;
    const v = clamp(pasTez(j.t + 3, 3.6) * 1.12, 6.5, 14), d = nearestOpp(m, p.x, p.y, p.team, true).d;
    kick(m, p, ax * v, ay * v, 0, 'devor', -1); b.passTo = p.i; m.yut = { k: 'devor', i: p.i, team: p.team, t: m.t, d }; m.brainT = 0;
    return true;
  }

  // AI: qarshisida raqib tursa, uni bir tomonga tortib ikkinchi tomonga chiqadi, oyoq orasidan o'tkazadi yoki fint qiladi
  function aiKocha(m, p, o, dt) {
    if (!o.p || o.d < 0.9 || o.d > 2.7 || ((o.p.x - p.x) * p.dx + (o.p.y - p.y) * p.dy) / o.d < 0.4 || m.rnd() > (p.team === 1 ? [0.6, 1, 1.4][m.o.rd] : 1) * (m.tk[p.team] && m.tk[p.team].fint || 1) * dt * 1.6) return;
    const r = m.rnd();
    if (r < 0.4) { const l = m.rnd() < 0.5 ? -1 : 1; p.reja = { t: 0, T: 0.3 + 0.3 * m.rnd(), s: l, q: o.p.i }; p.fintT = 1.8; p.sb = { t: 0 }; }
    else if (r < 0.52 && o.d < 2.1 && Math.abs(p.x) < 17) { if (!panna(m, p, o.p)) feint(m, p, 0, 0); }
    else feint(m, p, 0, 0);
  }
  function rejaStep(m, p, dt) {
    const r = p.reja, q = m.P[r.q], o = nearestOpp(m, p.x, p.y, p.team, true), nx = q.x - p.x, ny = q.y - p.y, d = hyp(nx, ny) || 1, lx = -ny / d, ly = nx / d; r.t += dt;
    if (d > 4 || p.stun > 0) { p.reja = p.sb = null; return; }
    if (!p.sb) p.sb = { t: 0 }; p.sb.t += dt; p.run = false; qarash(m, p, o);
    if (r.t < r.T) { if (Math.abs(p.y + ly * r.s * 1.2) > W - 0.8) r.s = -r.s; p.dx = lx * r.s * 0.9; p.dy = ly * r.s * 0.9; return; }
    // og'irligi qaysi tomonda bo'lsa, teskarisiga; aldanmagan bo'lsa oldingi tomonning teskarisiga
    const s = Math.abs(q.og) > 0.3 ? -Math.sign(q.ox * lx + q.oy * ly) : -r.s, g = Math.atan2(-p.y, p.s * L - p.x), ex = lx * s * 0.85 + Math.cos(g) * 0.6, ey = ly * s * 0.85 + Math.sin(g) * 0.6;
    p.reja = null; const c0 = m.kc.chiq[p.i === m.u ? 1 : 3]; chiqish(m, p, ex, ey, true); m.kc.reja[0]++; m.kc.reja[1] += m.kc.chiq[p.i === m.u ? 1 : 3] - c0; p.dir = Math.atan2(ey, ex); p.dx = Math.cos(p.dir); p.dy = Math.sin(p.dir); p.think = 0.4;
  }

  function kochaStep(m, p, dt) {
    const b = m.b; p.chq = Math.max(0, p.chq - dt);
    if (b.owner !== p.i) { p.sb = p.reja = null; p.sez = 0; } else if (p.sez > 0 && (p.sez -= dt) <= 0) qochish(m, p);
    if (p.hm) hamlaStep(m, p, dt);
    const a = p.ayl; if (!a) return;
    const q = m.P[a.q], x = q.x - a.uy * a.s * 0.95 + a.ux * 0.35, y = q.y + a.ux * a.s * 0.95 + a.uy * 0.35, d = hyp(x - p.x, y - p.y); a.t -= dt;
    if (a.t <= 0 || d < 0.4 || p.stun > 0 || (p.x - q.x) * a.ux + (p.y - q.y) * a.uy > 0.1 || (b.owner >= 0 && b.owner !== p.i)) { p.ayl = null; return; }
    p.dx = (x - p.x) / d; p.dy = (y - p.y) / d; p.run = p.N > 5; // raqibning yonidan aylanib o'tadi
  }

  // O'yinchi. Probel: raqib orqadan yopishgan bo'lsa to'pni tanasi bilan yopadi, aks holda to'p ustida turadi. Raqib qarshisida bo'lsa,
  // to'pni o'zi chapga-o'ngga suradi (A yoki D bosilsa, o'sha tomonga). Raqib og'ganda Probel qo'yib yuborilsa (yoki Shift bosilsa), portlab chiqadi
  function sizKocha(m, p, inp, dx, dy, n, mine) {
    const ol = mine && !m.b.held && !m.prep && !p.fint && p.stun <= 0, o = nearestOpp(m, p.x, p.y, p.team, true), ex = o.p ? (o.p.x - p.x) / (o.d || 1) : 0, ey = o.p ? (o.p.y - p.y) / (o.d || 1) : 0;
    if (!inp.shield) m.yopiq = false;
    // hech narsa bosilmay to'xtab turilsa ham, qarshidagi raqib oldida to'pni taglik ostiga oladi
    const pasda = inp.pass || inp.through || inp.passHold || m.pasT >= 0 || !!m.buf, tur = ol && !inp.shield && !inp.shoot && !pasda && m.charge <= 0 && n < 0.2 && (p.sb ? o.d < 3.2 : m.t > p.sbT && o.d < 2.6 && hyp(p.vx, p.vy) < 1.6 && ex * p.fx + ey * p.fy > 0.3);
    if (!ol || !(inp.shield || tur)) { if (p.sb && ol && n > 0.2 && !pasda) { const [x, y] = ochiqTomon(p, o, ex, ey, dx, dy, n); chiqish(m, p, x, y); } p.sb = null; return null; }
    if (!p.sb && !m.yopiq && m.t > p.sbT) { if (o.d < 1.25 && ex * p.fx + ey * p.fy < -0.1) m.yopiq = true; else p.sb = { t: 0, r: false, s: 0, st: 0 }; }
    if (!p.sb) return null;
    const q = p.sb; p.shield = false; q.t += DT; if (!inp.sprint) q.r = true;
    if (inp.sprint && q.r && n > 0.2) { const [x, y] = ochiqTomon(p, o, ex, ey, dx, dy, n); chiqish(m, p, x, y); return null; }
    qarash(m, p, o);
    if (o.d > 3.2 || (n > 0.2 && (dx * ex + dy * ey) / n < 0.35)) { q.s = 0; return null; } // yonga yoki orqaga bosilsa, to'p o'sha tomonga suriladi
    const lx = -ey, ly = ex, g0 = o.p.ox * lx + o.p.oy * ly, g = g0 * q.s, a = n > 0.2 ? (dx * lx + dy * ly) / n : 0, asl = Math.abs(a) > 0.3 ? -Math.sign(a) : 0; q.st += DT;
    // asl: raqibni ketmoqchi bo'lgan tomoningizning teskarisiga ko'proq tortadi. To'g'ri raqibga bosilsa, avval chetga: ochiq joy maydon ichkarisida qoladi
    if (!q.s) { q.s = asl || (Math.abs(g0) > 0.3 ? Math.sign(g0) : p.y * ly > 0 ? 1 : -1); q.st = 0; }
    else if (q.st > (q.lim = asl && q.s !== asl ? SUR * 0.4 : g > 0.36 ? SUR + 0.3 : SUR)) { q.s = -q.s; q.st = 0; } // raqib og'gan bo'lsa, payqashingiz uchun biroz kutadi
    if (Math.abs(p.y + ly * q.s * 1.2) > W - 0.7) { q.s = -q.s; q.st = 0; }
    const f = n > 0.2 && o.d > 1.9 ? 0.4 : 0;
    return [lx * q.s * 0.85 + ex * f, ly * q.s * 0.85 + ey * f];
  }
  // To'g'ri raqibga qarab bosilgan bo'lsa, og'irligi yo'q (ochiq) tomonni, raqib tashlanayotgan bo'lsa, oyog'i bormaydigan tomonni o'zi tanlaydi
  function ochiqTomon(p, o, ex, ey, dx, dy, n) {
    if (!o.p || o.d > 3 || (dx * ex + dy * ey) / n < 0.77) return [dx, dy];
    const lx = -ey, ly = ex, h = o.p.hm, g = h ? (h.x - p.x) * lx + (h.y - p.y) * ly : o.p.ox * lx + o.p.oy * ly, s = Math.abs(g) > (h ? 0.08 : 0.2) ? -Math.sign(g) : p.y * ly > 0 ? -1 : 1;
    return [lx * s * 0.88 + (dx / n) * 0.5, ly * s * 0.88 + (dy / n) * 0.5];
  }
  function sizUsul(m, p, dx, dy, n) { // F: to'p ustida turganda yoki raqib tashlanganda raqib tomonga bosilsa, oyoq orasidan
    if (n < 0.2 || p.fintT > 0 || p.fint || m.prep || p.stun > 0) return false; let q = null, bd = 2.6;
    for (const r of m.P) { if (r.team === p.team || r.role === 'dv' || !(p.sb || r.hm)) continue; const ex = r.x - p.x, ey = r.y - p.y, d = hyp(ex, ey); if (d < bd && (ex * dx + ey * dy) / (d * n) > 0.8) { bd = d; q = r; } }
    return !!q && panna(m, p, q);
  }

  /* ---------- Bosh bilan o'ynash ---------- */

  // Bosh bilan o'ynash 0,12 soniya oldin hal bo'ladi: tana ko'tarilib, peshona to'pga yetib borguncha
  function header(m) {
    if (m.teg || m.t - m.b.kickT < 0.18) return false; const b = oldin(m.b, 0.12);
    if (b.z < 1.35 || b.z > 2.25 || b.vz > 1.5) return false;
    for (const p of m.P) {
      if (p.role === 'dv' || p.stun > 0 || p.noT > 0 || m.b.rolled['h' + p.i] || m.b.otsin === p.i || olis(p, b, 0.12) > 0.62) continue;
      const user = p.i === m.u && m.o.bot === null, foe = m.b.kicker >= 0 && m.P[m.b.kicker].team !== p.team, r0 = m.rnd(); let fn = null, a = 0;
      if (user) {
        if (!m.buf || (b.z > 2 && !foe)) continue; // o'yinchi tugma bossagina: aks holda to'pni ko'kragida oladi
        const f = m.buf; m.buf = null; a = Math.atan2(f.aim[1], f.aim[0]);
        fn = () => {
          m.us.touches++; m.us.touchTimes.push(m.t); if (f.k === 'zarba') { const ty = f.aim[0] > 0.05 ? p.y + (f.aim[1] / f.aim[0]) * (L - p.x) : 0; m.st.touch[p.i]++; shoot(m, p, clamp(f.aim[3] === undefined ? ty : f.aim[3], -1.72, 1.72), -0.15 + 0.15 * f.pw, f.aim[4] === undefined ? undefined : clamp(f.aim[4], 0.15, 1.7)); return; }
          m.us.passes++; m.st.pass[0]++; const q = pickMate(m, p, f.aim[0], f.aim[1], f.aim[2]), x = q ? q.x : p.x + f.aim[0] * 7, y = q ? q.y : p.y + f.aim[1] * 7, d = hyp(x - p.x, y - p.y) || 1, v = clamp(d * 1.1, 5, 10); kick(m, p, ((x - p.x) / d) * v, ((y - p.y) / d) * v, f.lob ? 4 : 1, 'pas', q ? q.i : -1);
        };
      } else {
        m.b.rolled['h' + p.i] = 1; const s = p.s;
        if (xgAt(m, p.x, p.y, p.team) > 0.1 && r0 < 0.75) { const ty = (m.rnd() < 0.5 ? -1 : 1) * (0.9 + m.rnd() * 0.7), pw = -0.2 + m.rnd() * 0.15; a = Math.atan2(ty - p.y, s * L - p.x); fn = () => { m.st.touch[p.i]++; shoot(m, p, ty, pw); }; }
        else if (foe && m.rnd() < 0.6) { a = Math.atan2((p.y > 0 ? 1 : -1) * (0.3 + m.rnd() * 0.5), s); const v = 8 + m.rnd() * 3; fn = () => { m.st.touch[p.i]++; kick(m, p, Math.cos(a) * v, Math.sin(a) * v, 2.5, 'bosh'); }; } // himoyachi to'pni uzoqqa qaytaradi
        else continue;
      }
      m.teg = { i: p.i, o: -1, t: 0.12, k: 'bosh', v: () => ({ vx: Math.cos(a) * 9, vy: Math.sin(a) * 9 }), fn: () => { const c = m.b; if (c.owner < 0 && hyp(c.x - p.x, c.y - p.y) < 0.85 && c.z > 1.15) fn(); } };
      return true;
    }
    return false;
  }
  /* ---------- O'yinchi ---------- */

  // Probel bosib turilganda qayerga borish kerak: to'pli raqibga darvoza tomondan yaqinlashadi, raqibiga ketgan pasning
  // oldini oladi, egasiz to'pga birinchi bo'lsa yuguradi, qolgan paytda o'z raqibini ushlab turadi
  function autoDef(m, p) {
    const b = m.b, z = m.zone, o = b.owner >= 0 ? m.P[b.owner] : null;
    if (z.kind === 'ushla') m.myMan = z.man;
    if (!o && b.passTo !== p.i && z.kind === 'boshtop' && m.icpt[p.i]) { const c = m.icpt[p.i], d = hyp(c.x - p.x, c.y - p.y); return { x: c.x, y: c.y, d, run: d > 1.2, stop: 0.1 }; }
    if (m.ctrl !== 1) return null;
    if (o && o.team === 1 && !b.held) {
      const d = hyp(p.x - b.x, p.y - b.y);
      m.autoB = m.press[0] === p.i || d < (m.autoB ? 5 : 3.5) || (o.i === m.myMan && d < 9);
      if (m.autoB) {
        m.autoR = d > (m.autoR ? 1.9 : 2.8); // quvish va yaqin kurash orasida titramaydi
        const gd = Math.max(0.1, hyp(-L - b.x, b.y)), off = 0.35 + 0.55 * clamp((d - 1.6) / 1.4, 0, 1);
        return { x: b.x + ((-L - b.x) / gd) * off + o.vx * 0.2, y: b.y + (-b.y / gd) * off + o.vy * 0.2, d, run: m.autoR, stop: 0.15, hit: d < 1.3 };
      }
    } else if (!o && b.passTo > 4 && m.icpt[p.i] && m.icpt[b.passTo]) {
      const c = m.icpt[p.i], q = m.icpt[b.passTo];
      if (c.t < 3 && c.t <= q.t - 0.15) return { x: c.x, y: c.y, d: hyp(c.x - p.x, c.y - p.y), run: true, stop: 0.1 };
      if (b.passTo === m.myMan) { const g = Math.max(0.1, hyp(-L - q.x, q.y)), x = q.x + ((-L - q.x) / g) * 1.1, y = q.y + (-q.y / g) * 1.1, d = hyp(x - p.x, y - p.y); return { x, y, d, run: d > 3 }; }
    }
    return z.kind === 'ushla' || z.kind === 'bosim' ? { x: z.x, y: z.y, d: hyp(z.x - p.x, z.y - p.y), run: false } : null;
  }

  // Sherik sizga pas berdi: yordam darajasidan qat'i nazar o'yinchi to'p keladigan joyga o'zi yuradi, pas paytida bosib turgan tugmangiz bunga xalal bermaydi.
  // Faqat siz pasdan keyin boshqa tugma bosib, to'pdan teskari tomonga 0,25 soniya yursangiz, boshqaruv sizga qaytadi (to'p oyog'ingizga yetib qolgan bo'lmasa)
  function qabulKet(m, p, ic, dx, dy) {
    const b = m.b, n = hyp(dx, dy), ex = ic.x - p.x, ey = ic.y - p.y, e = hyp(ex, ey) || 1; let q = m.qy;
    if (!q || q.t !== b.kickT) q = m.qy = { t: b.kickT, x: dx / n, y: dy / n, T: 0, ket: false };
    const eski = (dx * q.x + dy * q.y) / n > 0.9, tomon = (dx * ex + dy * ey) / (n * e);
    if (eski || tomon > -0.2 || ic.t < 0.35) { q.T = 0; if (tomon > -0.2) q.ket = false; } else if ((q.T += DT) > 0.25) q.ket = true;
    return q.ket;
  }
  function userMove(m, p, inp) {
    const b = m.b, mine = b.owner === p.i;
    let dx = inp.mx || 0, dy = inp.my || 0;
    const n = hyp(dx, dy);
    if (n > 1) { dx /= n; dy /= n; }
    p.shield = mine && !!inp.shield;
    p.run = !!inp.sprint && n > 0.2 && p.N > 1 && !p.shield;
    const sur = m.o.kocha ? sizKocha(m, p, inp, dx, dy, n, mine) : null;
    const au = m.o.tabiiy && inp.shield && !mine ? autoDef(m, p) : null;
    m.auto = !!au;
    if (au) {
      // yo'nalish ham bosilsa: nishon tomonga bo'lsa kuchliroq yordam beradi, boshqa tomonga bo'lsa o'yinchini tinglaydi
      const ad = hyp(au.x - p.x, au.y - p.y), mos = n < 0.2 || (dx * (au.x - p.x) + dy * (au.y - p.y)) > 0.4 * hyp(dx, dy) * ad;
      const w = n < 0.2 ? 1 : mos ? (au.d < 5 ? 0.8 : 0.5) : au.d < 1.6 ? 0.6 : au.d < 5 ? 0.35 : 0, run = p.run;
      goTo(p, au.x, au.y, false, au.stop);
      dx = dx * (1 - w) + p.dx * w; dy = dy * (1 - w) + p.dy * w;
      p.run = (run || (mos && !!au.run && p.N > 20)) && hyp(dx, dy) > 0.2;
      // to'p oyoqdan uzilganini kutadi, lekin cho'zib yubormaydi
      m.autoT = au.hit ? (m.autoT || 0) + DT : 0;
      const o = b.owner >= 0 ? m.P[b.owner] : null;
      if (au.hit && !inp.tackle && !p.fool && p.tackT <= 0 && p.stun <= 0 && m.autoT > 0.2 && (hyp(o.x - b.x, o.y - b.y) > hyp(p.x - b.x, p.y - b.y) || m.autoT > 0.5)) {
        m.autoT = 0; m.avto[0]++;
        if (tackle(m, p, true, true)) m.avto[1]++;
      }
    } else if (inp.shield && !mine && m.ctrl === 1 && m.zone.kind === 'ushla' && n < 0.2) {
      goTo(p, m.zone.x, m.zone.y, false); dx = p.dx; dy = p.dy; p.run = false;
    } else if (b.owner < 0 && b.passTo === p.i && m.icpt[p.i]) {
      // pas kelayotganda o'yinchini to'p tomonga burib turadi: tugma bosilmasa to'liq, bosilsa qiyinlikka qarab
      const ic = m.icpt[p.i], yur = m.o.tabiiy && m.o.qabulYur !== false, w = n < 0.15 ? 1 : yur ? (qabulKet(m, p, ic, dx, dy) ? 0 : 1) : ASSIST[m.o.diff], run = p.run;
      const d = goTo(p, ic.x, ic.y, false, 0.1);
      dx = dx * (1 - w) + p.dx * w; dy = dy * (1 - w) + p.dy * w;
      p.run = (run && !(yur && w && d < 0.9)) || (w > 0 && p.N > 12 && d > 0.6 && d / Math.max(0.1, ic.t) > 4.2);
    } else if (m.o.tabiiy && b.owner < 0 && b.passTo < 0 && m.icpt[p.i] && p.noT <= 0 && !m.prep) {
      // egasiz to'p: unga hammadan oldin yetadigan bo'lsangiz va boshqa tomonga ketmayotgan bo'lsangiz, o'yinchi to'pga buriladi
      const ic = m.icpt[p.i], ex = ic.x - p.x, ey = ic.y - p.y, e = hyp(ex, ey) || 1; let t = 9;
      for (const q of m.P) if (q !== p && m.icpt[q.i]) t = Math.min(t, m.icpt[q.i].t);
      const w = e > 7 || ic.t > t + 0.35 ? 0 : n < 0.15 ? (m.t - b.kickT > 0.25 ? 1 : 0) : (dx * ex + dy * ey) / (n * e) > 0.35 ? [0.8, 0.65, 0.45][m.o.diff] : 0;
      if (w > 0) { const run = p.run, d = goTo(p, ic.x, ic.y, false, 0.1); dx = dx * (1 - w) + p.dx * w; dy = dy * (1 - w) + p.dy * w; p.run = run || (p.N > 12 && d > 0.8); }
    }
    p.dx = sur ? sur[0] : dx; p.dy = sur ? sur[1] : dy;

    const aim = () => {
      if (inp.aim) { const ax = inp.aim.x - p.x, ay = inp.aim.y - p.y, d = hyp(ax, ay); if (d > 0.6) return [ax / d, ay / d, d, inp.aim.gy, inp.aim.gz]; }
      return n > 0.2 ? [dx, dy, 10, undefined, undefined, true] : [p.fx, p.fy, 10, undefined, undefined, true];
    };
    // zarba: bosib turish = kuch
    if (!inp.shoot) m.qoyib = false; // soxta zarbadan keyin tugma qo'yib yuborilmaguncha yangi zarba yig'ilmaydi
    if (inp.shoot) { if (!m.qoyib && (mine || hyp(b.x - p.x, b.y - p.y) < 7)) m.charge = Math.min(1, m.charge + DT / 0.85); }
    else if (m.charge > 0) { m.buf = { k: 'zarba', t: m.t, pw: m.charge, aim: aim() }; m.charge = 0; }
    if (inp.pass) {
      if (mine || (b.passTo === p.i && hyp(b.x - p.x, b.y - p.y) < 5)) { if (m.o.tabiiy && inp.passHold) m.pasT = m.t; else m.buf = { k: 'pas', t: m.t, aim: aim() }; }
      else request(m, false);
    }
    if (m.pasT >= 0) { // tugma qo'yib yuborilsa oddiy pas, bosib turilsa baland pas
      const lob = m.t - m.pasT >= LOB;
      if (!(mine || (b.passTo === p.i && b.owner < 0))) m.pasT = -1;
      else if (lob || !inp.passHold) { m.buf = { k: 'pas', t: m.t, aim: aim(), lob }; m.pasT = -1; }
    }
    if (inp.through) {
      if (mine || (b.passTo === p.i && hyp(b.x - p.x, b.y - p.y) < 5)) m.buf = { k: 'yoriq', t: m.t, aim: aim() };
      else request(m, true);
    }
    if (inp.tackle && mine && m.o.tabiiy && !(m.o.kocha && sizUsul(m, p, dx, dy, n)) && !feint(m, p, dx, dy)) m.fB = { t: m.t, dx, dy }; // to'p oyoqdan uzoq bo'lsa, yetib kelishi bilan boshlanadi
    if (m.fB && (!mine || m.t - m.fB.t > 0.28 || feint(m, p, m.fB.dx, m.fB.dy))) m.fB = null;
    if (inp.osh && mine && m.o.kocha) oshir(m, p, dx, dy);
    if (inp.tackle && !mine && p.tackT <= 0) { if (!tackle(m, p, true)) p.tackT = Math.max(p.tackT, 0.4); }
    if (inp.scan && m.t - m.scanT > 2.6) { m.scanT = m.t; m.us.scans++; }

    if (m.buf && m.t - m.buf.t > 0.7) m.buf = null;
    if (m.buf && b.owner === p.i && p.stun <= 0 && !m.prep) {
      const f = m.buf, z = f.k === 'zarba'; m.buf = null;
      if (!z) f.lo = f.lob || userLoft(m, p, f);
      if (!windup(m, p, z ? WIND.uz : f.lo ? WIND.uosh : WIND.up, z ? 'zarba' : 'pas', p.x + f.aim[0] * 9, p.y + f.aim[1] * 9, z ? f.pw : 0, () => (z ? userShot : userPass)(m, p, f), f.lo)) m.buf = f; // to'p hali oyoqqa yetmagan: kelishi bilan tepadi
    }
  }

  function userShot(m, p, f) {
    const [ax, ay] = f.aim, need = L - p.x;
    // nishon darvoza chizig'ini qayerda kesadi
    let ty = ax > 0.05 ? p.y + (ay / ax) * need : NaN;
    if (m.o.tabiiy && f.aim[4] !== undefined && p.x > -4) { // sichqoncha darvozaning o'zini ko'rsatyapti
      const [e, h] = GOALAIM[m.o.diff];
      shoot(m, p, clamp(f.aim[3], -e, e), f.pw, clamp(f.aim[4], 0.15, h)); return;
    }
    if (Math.abs(ty) < 4.2) shoot(m, p, clamp(ty, -1.72, 1.72), f.pw);
    else {
      const v = 14.5 + 10 * f.pw;
      kick(m, p, ax * v, ay * v, 1.5 + 3 * f.pw, 'zarba');
    }
  }

  // Nishon yo'nalishidagi sherik
  function pickMate(m, p, ax, ay, ad) {
    let best = null, bs = -9;
    for (const q of m.P) {
      if (q.team !== 0 || q === p) continue;
      const d = hyp(q.x - p.x, q.y - p.y) || 1, c = ((q.x - p.x) * ax + (q.y - p.y) * ay) / d;
      const sc = c * 2 - Math.abs(d - Math.min(ad, 16)) * 0.012 - (q.role === 'dv' ? 0.25 : 0);
      if (c > 0.74 && sc > bs) { bs = sc; best = q; }
    }
    return best;
  }

  function userLoft(m, p, f) {
    const q = m.o.tabiiy && pickMate(m, p, f.aim[0], f.aim[1], f.aim[2]); if (!q) return false;
    const t = leadPoint(m, p, q); return lane(m, p.x, p.y, t.x, t.y, p.team, 9, true) < 0.3 && loftOk(m, p, t.x, t.y);
  }
  function userPass(m, p, f) {
    const [ax, ay, ad] = f.aim, thr = f.k === 'yoriq', best = pickMate(m, p, ax, ay, ad);
    if (!best && f.lob) { const e = clamp(ad, 5, 20); loftTo(m, p, clamp(p.x + ax * e, -L + 1, L - 1), clamp(p.y + ay * e, -W + 1, W - 1), -1); return; }
    if (m.o.kocha && !f.lob && !thr && devor(m, p, ax, ay, ad, best, f.aim[5])) return;
    if (m.o.kocha && best && m.t - p.got < 0.45) m.yut = { k: 'bir', i: p.i, team: p.team, t: m.t };
    if (!best) { passTo(m, p, clamp(p.x + ax * 9, -L + 1, L - 1), clamp(p.y + ay * 9, -W + 1, W - 1), -1, false); return; }
    const t = leadPoint(m, p, best);
    if (thr) { t.x = clamp(best.x + best.vx * 0.5 + 5, -L + 1.2, L - 1.6); t.y = clamp(best.y + best.vy * 0.6, -W + 1.2, W - 1.2); }
    if (f.lo) loftTo(m, p, t.x, t.y, best.i); else passTo(m, p, t.x, t.y, best.i, thr);
  }

  function request(m, through) {
    const b = m.b, o = b.owner >= 0 ? m.P[b.owner] : null;
    if (m.t - (m.reqT || -9) < 0.8) return;
    m.reqT = m.t;
    const u = m.P[m.u];
    say(m, u, through ? 'Orqaga!' : 'Menga!');
    if (!o || o.team !== 0 || o.i === m.u) { if (m.ctrl === 1) m.ev.push({ k: 'raqibda' }); return; }
    m.us.req++;
    m.req = { t: m.t, through, ans: false };
    if (!b.held) o.think = Math.min(o.think, 0.05); else if (m.t - o.got > 0.4) o.think = 0;
  }

  // Sinov uchun: o'yinchi o'rnida bot
  function botInput(m) {
    const p = m.P[m.u], z = m.zone, inp = { mx: 0, my: 0 };
    if (m.o.bot === 'tur') return inp;
    if (m.o.bot === 'yangi' || m.o.bot === 'sorovchi' || m.o.bot === 'adashgan' || m.o.bot === 'tasodif') return noviceInput(m, p, inp);
    const dx = z.x - p.x, dy = z.y - p.y, d = hyp(dx, dy);
    if (d > 0.6) { inp.mx = dx / d; inp.my = dy / d; inp.sprint = d > 4 && p.N > 30; }
    if (m.ctrl === 0 && m.b.owner >= 0 && m.b.owner !== m.u && m.t - (m.reqT || -9) > 3 && nearestOpp(m, p.x, p.y, 0, true).d > 2.5) inp.pass = true;
    if (z.kind === 'bosim' && hyp(m.b.x - p.x, m.b.y - p.y) < 1.2 && p.tackT <= 0 && m.rnd() < 0.05) inp.tackle = true;
    return inp;
  }

  // Yangi o'yinchi: zonaga kech reaksiya qiladi, 8 yo'nalishda yuradi, ba'zan to'xtab qaraydi, sprint qilmaydi.
  // 'adashgan' ko'rsatmalarga qaramaydi, ko'proq oldinga yuguradi, unga kelayotgan pasni ham sezmaydi.
  // 'yangi' to'p so'ramaydi, 'sorovchi' ochiq qolganini sezsa ~1 soniyada so'raydi
  function noviceInput(m, p, inp) {
    const s = m.botS || (m.botS = { t: 0, x: p.x, y: p.y, idle: false, open: 0, hold: 0 }), b = m.b;
    if ((s.t -= DT) <= 0) { s.t = 0.9 + m.rnd() * 0.9; s.x = m.zone.x; s.y = m.zone.y; s.idle = m.rnd() < 0.3; }
    if (b.owner === p.i) {
      s.hold += DT;
      inp.mx = 1; inp.my = Math.abs(p.y) > 4 ? -Math.sign(p.y) * 0.5 : 0;
      if (p.x > 8) { inp.aim = { x: L, y: (m.rnd() - 0.5) * 3 }; inp.shoot = s.hold % 1 < 0.5; }
      else if (s.hold > 1.3) {
        const q = m.P.filter((r) => r.team === 0 && r !== p && r.role !== 'dv').sort((a, c) => hyp(a.x - p.x, a.y - p.y) - hyp(c.x - p.x, c.y - p.y))[0];
        inp.aim = { x: q.x, y: q.y }; inp.pass = true; s.hold = 0;
      }
      return inp;
    }
    s.hold = 0;
    if (m.o.bot === 'adashgan' || m.o.bot === 'tasodif') {
      // 'tasodif' ham shunday yuradi, lekin jamoada to'p borligida har ~12 soniyada tasodifiy paytda so'raydi
      if (m.o.bot === 'tasodif' && b.owner >= 0 && m.P[b.owner].team === 0 && m.t - (m.reqT || 0) > 4 && m.rnd() < DT / 5) inp.pass = true;
      if ((s.go = (s.go || 0) - DT) <= 0) { s.go = 0.6 + m.rnd() * 1.4; const r = m.rnd(); s.a = r < 0.2 ? null : r < 0.55 ? 0 : Math.floor(m.rnd() * 8) * Math.PI / 4; s.run = m.rnd() < 0.3; if (p.x > 14) s.a = Math.PI; }
      if (s.a !== null) { inp.mx = Math.cos(s.a); inp.my = Math.sin(s.a); inp.sprint = s.run; }
      return inp;
    }
    const dx = s.x - p.x, dy = s.y - p.y, d = hyp(dx, dy);
    if (d > 1.4 && !s.idle) { const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4); inp.mx = Math.cos(a); inp.my = Math.sin(a); }
    if (m.o.bot === 'sorovchi') {
      const o = b.owner >= 0 ? m.P[b.owner] : null;
      s.open = o && o.team === 0 && isOpen(m) ? s.open + DT : 0;
      if (s.open > 0.7 && m.t - (m.reqT || -9) > 2.5) inp.pass = true;
    }
    return inp;
  }

  /* ---------- Mashq: yugurish, to'p so'rash, pas, zarba ---------- */

  function drillStart(m) {
    const u = m.P[m.u], mate = m.P[1], foe = m.P[6];
    const put = (p, x, y) => { p.x = p.px = p.tx = x; p.y = p.py = p.ty = y; p.vx = p.vy = 0; };
    // qolganlar chekkada turadi, bitta raqib esa pas yo'lini to'sadi
    [[2, -20, -12], [m.u === 3 ? 4 : 3, -20, 12], [7, 12, -12.5], [8, 12, 12.5], [9, 18, -12.5]].forEach((q) => put(m.P[q[0]], q[1], q[2]));
    put(u, -5, 6); put(mate, 4, -8); put(foe, -2.2, 0);
    m.mashq = { step: 0, wait: 0, lost: 0, mate: 1 };
    m.b.owner = -1; m.b.x = mate.x; m.b.y = mate.y;
    own(m, mate, true); m.b.held = false; m.ctrl = 0;
  }

  // Qadamlar: 0 zonaga yugurish, 1 to'p so'rash, 2 qabul, 3 pas qaytarish, 4 zarba. Ko'cha rejimida qabuldan keyin 5 (to'pni taglik bilan surish) va 6 (teskari tomonga chiqish)
  function drill(m, inp, dt) {
    const D = m.mashq, b = m.b, u = m.P[m.u], mate = m.P[D.mate], next = (s) => { D.step = s; D.wait = 0; m.ev.push({ k: 'qadam' }); };
    if ((m.brainT -= dt) <= 0) { teamBrain(m); m.brainT = 0.1; }
    const incoming = b.owner < 0 && b.passTo === m.u;
    if (D.step < 2) m.zone = { x: 3, y: 6, kind: 'joy' };
    else if (!incoming && b.owner !== m.u) m.zone = { x: 6, y: 3, kind: 'joy' };
    for (const p of m.P) {
      p.stun = Math.max(0, p.stun - dt); p.tackT = Math.max(0, p.tackT - dt);
      p.noT = p === u || p === mate || p.role === 'dv' ? Math.max(0, p.noT - dt) : 1;
      p.fintT = Math.max(0, p.fintT - dt);
      if (p === u) { userMove(m, p, inp); if (p.fint) feintStep(m, p, dt); }
      else if (p.role === 'dv' && p.team === 1) keeper(m, p, b.owner >= 0 ? m.P[b.owner] : null);
      else if (p === mate && b.owner < 0 && b.passTo !== m.u && b.kind !== 'zarba' && m.icpt[1]) goTo(p, m.icpt[1].x, m.icpt[1].y, true, 0.1);
      else if (p.i === 6 && D.step > 4) { const q = p.og && Math.abs(p.og) > 0.2 ? 0.35 : 0; goTo(p, u.x + 2 + 0.2 * u.vx, u.y + p.oy * q, true, 0.1); p.run = hyp(p.x - u.x, p.y - u.y) > 3.5; }
      else p.dx = p.dy = 0;
      if (m.o.kocha) { kochaStep(m, p, dt); if (p.fool) { p.dx = p.fool.x; p.dy = p.fool.y; p.run = false; if ((p.fool.t -= dt) <= 0) p.fool = null; } }
      integrate(m, p, dt);
    }
    if (m.o.kocha) { ogirlik(m, dt); if (m.P[6].sg) m.P[6].sl = 0.95; collide(m); }
    u.N = Math.max(u.N, 60);
    const shots = m.us.shots, passes = m.us.passes;
    ballStep(m, dt);
    if (m.phase === 'goal') return;
    D.wait += dt;
    const give = () => { const q = leadPoint(m, mate, u); m.req = null; passTo(m, mate, q.x, q.y, m.u, false); say(m, mate, 'Ol!'); m.ev.push({ k: 'sizga' }); };
    if (D.step === 0 && hyp(u.x - 3, u.y - 6) < 1.9 && lane(m, b.x, b.y, u.x, u.y, 0, 9) > 0.75) next(1);
    else if (D.step === 1 && m.req && b.owner === D.mate) { give(); next(2); }
    else if (D.step === 2 && b.owner === m.u) next(m.o.kocha ? 5 : 3);
    else if (D.step === 5 || D.step === 6) { // aldash: o'xshamasa qaytadan suradi, 25 soniyadan keyin baribir davom etadi
      D.jami = (D.jami || 0) + dt;
      if (m.kc.chiq[1] > 0 && !u.sb && u.chq <= 0 || D.jami > 25) next(3);
      else if (D.step === 5) { if (u.sb && inp.shield && m.P[6].x - u.x > 0.9 && Math.abs(m.P[6].og) > 0.55 && (D.surdi = (D.surdi || 0) + dt) > 0.3) next(6); }
      else if (D.wait > 2.5 && !u.sb && u.chq <= 0) { D.surdi = 0; next(5); }
    }
    else if (D.step === 3 && passes > 0 && b.owner === D.mate) next(4);
    else if (D.step === 4) {
      if (shots > 0 && m.t - (D.shotT || (D.shotT = m.t)) > 1.8) m.phase = 'end';
    }
    // sherikda qolib ketgan to'pni u yana sizga beradi
    if (D.step >= 2 && b.owner === D.mate && D.wait > 0.8 && m.t - mate.got > 0.8) give();
    // to'p yo'qolib ketsa, sherik qaytadan oladi
    D.lost = b.owner === m.u || b.owner === D.mate || (D.step === 4 && shots > 0) ? 0 : D.lost + dt;
    if (D.lost > 3) {
      D.lost = 0; b.owner = -1; b.x = mate.x; b.y = mate.y; b.vx = b.vy = b.vz = b.z = 0;
      own(m, mate, true); b.held = false; m.ctrl = 0; m.req = null;
      if (D.step === 2) next(1);
    }
  }

  // Vaqt tugaganda boshlangan hujum oxirigacha o'ynaladi: gol, to'p boy berilishi, darvozabon ushlashi yoki o'z yarmiga qaytishi bilan tugaydi, ko'pi bilan 18 soniya
  function hujumTugasin(m) {
    if (!m.o.tabiiy || !m.o.kocha || (m.o.oltin && m.half === 2 && m.score[0] === m.score[1] && m.clock < m.o.half * 2 + 90)) return false;
    const b = m.b, t = m.ctrl, x = (t ? -1 : 1) * b.x, g = m.score[0] + m.score[1]; let q = m.oxir;
    if (!q) { if (b.held || x < 0 || (b.owner >= 0 && m.P[b.owner].team !== t)) return false; q = m.oxir = { t: m.t, team: t, g }; m.ev.push({ k: 'oxirgi', team: t }); }
    return t === q.team && g === q.g && !b.held && x > -3 && m.t - q.t < 18;
  }

  /* ---------- Asosiy qadam ---------- */

  function step(m, inp) {
    const dt = DT, b = m.b;
    for (const p of m.P) { p.px = p.x; p.py = p.y; }
    b.px = b.x; b.py = b.y; b.pz = b.z;
    if (m.phase === 'half' || m.phase === 'end') return;
    m.t += dt;
    if (m.mg) { m.o.sinov.qadam(m, inp || {}, dt, ichki); return; }

    if (m.phase === 'goal') {
      m.phaseT -= dt;
      for (const p of m.P) {
        p.dx = p.dy = 0;
        if (m.o.tabiiy && !m.mashq) {
          const sc = m.scorer >= 0 ? m.P[m.scorer] : null, won = p.team !== m.koTeam; p.fint = p.fool = null;
          if (p === sc) { if (m.phaseT < m.goalT - 0.25 && m.phaseT > 1) { goTo(p, p.s * (L - 4), (p.y < 0 ? -1 : 1) * (W - 3), true, 1); p.run = true; } }
          else if (won && sc && p.role !== 'dv' && m.phaseT < m.goalT - 0.4 - (p.i % 5) * 0.07) goTo(p, sc.x - p.s * 0.5, sc.y - Math.sign(sc.y || 1) * (0.7 + (p.i % 3) * 0.5), true, 0.9);
        }
        integrate(m, p, dt);
      }
      if (m.o.tabiiy) collide(m);
      ballPhys(b, dt);
      if (Math.abs(b.x) > L + 1.3) { b.x = Math.sign(b.x) * (L + 1.3); b.vx *= -0.1; b.vy *= 0.3; }
      if (m.phaseT <= 0) { if (m.mashq) m.phase = 'end'; else kickoff(m, m.koTeam); }
      return;
    }
    if (m.mashq) { drill(m, inp || {}, dt); return; }

    m.clock += dt;
    if (m.clock >= m.o.half * m.half && !(m.shot && m.t - m.shot.t < 1.2) && !hujumTugasin(m)) {
      if (m.o.oltin && m.half === 2 && m.score[0] === m.score[1] && m.clock < m.o.half * 2 + 90) { if (!m.oltin) { m.oltin = true; m.ev.push({ k: 'oltin' }); } } // kubokda durang: keyingi gol hal qiladi, ko'pi bilan 90 soniya
      else {
      halfRating(m); if (m.oxir) { m.oxir = null; m.clock = m.o.half * m.half; }
      m.phase = m.half === 1 ? 'half' : 'end';
      m.ev.push({ k: m.phase });
      if (m.half === 2 && m.o.rey && m.score[0] !== m.score[1]) rate(m, m.score[0] > m.score[1] ? 0.2 : -0.2, m.score[0] > m.score[1] ? "G'alaba" : "Mag'lubiyat", 'natija', 0);
      if (m.o.auto && m.phase === 'half') resume(m);
      return;
      }
    }

    if ((m.brainT -= dt) <= 0) { teamBrain(m); for (let t = 0; t < 2; t++) if (m.aq[t] && m.aq[t].jamoa) m.aq[t].jamoa(m, t, ichki); m.brainT = b.owner < 0 ? 0.1 : 0.2; }

    if (m.u >= 0) {
      const q = m.P[m.u], T = m.trailU || (m.trailU = []);
      T.push({ x: q.x, y: q.y }); if (T.length > LAG[m.o.diff] / DT) T.shift();
    }
    const user = m.u >= 0 && m.o.bot !== 'ai';
    for (const p of m.P) {
      p.stun = Math.max(0, p.stun - dt); p.noT = Math.max(0, p.noT - dt); p.tackT = Math.max(0, p.tackT - dt);
      p.shield = p.i === m.u ? p.shield : false;
      if (user && p.i === m.u) {
        if (m.o.bot === 'zona' && b.owner === p.i) aiMove(m, p, dt);
        else userMove(m, p, m.o.bot ? botInput(m) : inp || {});
      } else aiMove(m, p, dt);
      if (m.o.tabiiy) {
        p.fintT = Math.max(0, p.fintT - dt);
        if (p.fint) feintStep(m, p, dt);
        if (m.o.kocha) kochaStep(m, p, dt);
        if (p.fool) { p.dx = p.fool.x; p.dy = p.fool.y; p.run = false; if ((p.fool.t -= dt) <= 0) p.fool = null; }
      }
      integrate(m, p, dt);
    }
    if (m.o.kocha) ogirlik(m, dt);
    collide(m);
    ballStep(m, dt);
    stats(m, dt);
  }

  // To'qnashuv. Tabiiy rejimda gavdalar turtishadi: bir-biriga yaqinlashish tezligi yo'qoladi, to'pni yopib turgan mahkamroq turadi
  function collide(m) {
    const tb = m.o.tabiiy;
    for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) {
      const p = m.P[i], q = m.P[j], dx = q.x - p.x, dy = q.y - p.y, d = hyp(dx, dy);
      if (!tb) { if (d < 0.72 && d > 1e-4) { const k = (0.72 - d) / 2 / d; p.x -= dx * k; p.y -= dy * k; q.x += dx * k; q.y += dy * k; } continue; }
      const yer = (o) => o.sk && o.sk.k === 'sak' && o.sk.t > 0.12, R = yer(p) || yer(q) ? 0.55 : 0.76; if (d >= R || d < 1e-4) continue;
      const nx = dx / d, ny = dy / d, mp = p.shield ? 1.7 : 1, mq = q.shield ? 1.7 : 1, a = mq / (mp + mq), vn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny, k = R - d > 0.14 ? R - d - 0.08 : (R - d) * 0.4;
      if (vn < 0) { p.vx += nx * vn * a; p.vy += ny * vn * a; q.vx -= nx * vn * (1 - a); q.vy -= ny * vn * (1 - a); }
      p.x -= nx * k * a; p.y -= ny * k * a; q.x += nx * k * (1 - a); q.y += ny * k * (1 - a);
    }
  }
  // To'p oyoq yetmaydigan joyda bo'lsa, egasi avval unga boradi; tepish oldidan qadamini to'pga moslaydi
  function topga(m, p) {
    const b = m.b, w = m.prep && m.prep.i === p.i ? m.prep : null, T = w ? w.t : p.tr ? p.tr.t : clamp(p.touchT, 0, 0.3), c = oldin(b, T); let ex = c.x - p.x - p.vx * T, ey = c.y - p.y - p.vy * T, e = hyp(ex, ey) || 1;
    if (w) { ex -= w.ux * 0.46; ey -= w.uy * 0.46; e = hyp(ex, ey); if (e > 0.08) { const k = Math.min(0.85, e / 0.3); if (e > 0.2 && hyp(p.vx, p.vy) > 3) p.run = p.N > 5; p.dx = p.dx * (1 - k) + (ex / e) * k; p.dy = p.dy * (1 - k) + (ey / e) * k; } return; }
    if (p.qab && c.z > 0.55) { if (e > 0.24) { const k = clamp((e - 0.24) / 0.2, 0, 1); p.dx = p.dx * (1 - k) + (ex / e) * k; p.dy = p.dy * (1 - k) + (ey / e) * k; } return; }
    const kut = p.i === m.u && (m.buf || m.pasT >= 0 || m.charge > 0), lim = kut ? 0.42 : 0.66; // pas yoki zarba tugmasi bosilgan: to'pni oyoqqa yaqin tutadi, uzoqda bo'lsa to'g'ri to'pga yuradi
    if (e > lim && !(p.fint && p.fint.t < p.fint.L)) { const k = clamp((e - lim) / (kut ? 0.15 : 0.3), 0, 1); p.dx = p.dx * (1 - k) + (ex / e) * k; p.dy = p.dy * (1 - k) + (ey / e) * k; if (e > (kut ? 0.6 : 0.9)) p.run = true; } // o'z to'pi ortidan charchagan bo'lsa ham yuguradi
  }
  function integrate(m, p, dt) {
    const mine = m.b.owner === p.i;
    if (p.tab) { if (!mine) p.tr = p.qab = null; else if (!m.b.held && p.stun <= 0 && !p.sk) topga(m, p); }
    if (p.sk) { // darvozabon havoda yoki yerda: oyoqlari uni boshqarmaydi
      const k = p.sk, sp = hyp(p.vx, p.vy) || 1; k.t += dt;
      if (k.yiq && k.t < k.L) { const q = Math.max(0, 1 - (3.5 * dt) / sp); p.vx *= q; p.vy *= q; }
      else if (k.t < k.L && k.k === 'sak') { const ex = k.side * k.v * k.ax.lx - p.vx, ey = k.side * k.v * k.ax.ly - p.vy, e = hyp(ex, ey), q = e > 23 * dt ? (23 * dt) / e : 1; p.vx += ex * q; p.vy += ey * q; }
      else { const q = Math.max(0, 1 - ((k.k === 'sak' ? 14 : 16) * dt) / sp); p.vx *= q; p.vy *= q; }
      p.x = clamp(p.x + p.vx * dt, -L + 0.35, L - 0.35); p.y = clamp(p.y + p.vy * dt, -W + 0.35, W - 0.35); p.fx = k.ax.nx; p.fy = k.ax.ny; p.ax = p.ay = 0; if (k.yiq && k.t > k.U) p.stun = Math.max(p.stun, k.E - k.t);
      if (k.t > k.E) p.sk = null;
      return;
    }
    if (p.stun > 0) { p.dx *= 0.15; p.dy *= 0.15; p.run = false; }
    let v = (p.run ? SPRINT : JOG) * kk(1 + KON.tez * kd(p, 'tezlik'));
    v *= 0.9 + (0.1 * p.Z) / 100;
    if (mine) v *= p.sb ? 0.36 : p.shield ? 0.55 : p.chq > 0 ? 1 : 0.9;
    if (p.team === 1) v *= [0.93, 1, 1.03][m.o.rd];
    if (p.dive) v = 5.4;
    const ax = p.dx * v - p.vx, ay = p.dy * v - p.vy, al = hyp(ax, ay), mx = (mine ? 19 : 23) * dt;
    let k = al > mx ? mx / al : 1;
    if (m.o.tabiiy && !p.dive) {
      const s0 = hyp(p.vx, p.vy), ux = s0 > 0.6 ? p.vx / s0 : ax / (al || 1), uy = s0 > 0.6 ? p.vy / s0 : ay / (al || 1);
      const f = ax * ux + ay * uy, l = ay * ux - ax * uy, z = (0.88 + (0.12 * p.Z) / 100) * (p.role === 'dv' ? 1.35 : 1) * kk(1 + KON.qadam * kd(p, 'tezlik')), up = p.hm ? 1.7 : (p.fint && p.fint.t > p.fint.L) || p.chq > 0 ? 1.3 : 1;
      const e = hyp(f / ((f > 0 ? A0 * Math.max(0.1, 1 - s0 / V0) * up : BRK) * z * dt), l / (LAT * z * up * dt));
      k = e > 1 ? 1 / e : 1; p.ax = (ax * k) / dt; p.ay = (ay * k) / dt;
    }
    p.vx += ax * k; p.vy += ay * k;
    p.x = clamp(p.x + p.vx * dt, -L + 0.35, L - 0.35); p.y = clamp(p.y + p.vy * dt, -W + 0.35, W - 0.35);
    const sp = hyp(p.vx, p.vy);
    let hx = p.fx, hy = p.fy;
    if (p.sb && p.sb.hx !== undefined) { hx = p.sb.hx; hy = p.sb.hy; }
    else if (sp > 0.8) { hx = p.vx / sp; hy = p.vy / sp; }
    else { const d = hyp(m.b.x - p.x, m.b.y - p.y); if (d > 0.7) { hx = (m.b.x - p.x) / d; hy = (m.b.y - p.y) / d; } }
    const r = Math.min(1, dt * 12);
    p.fx += (hx - p.fx) * r; p.fy += (hy - p.fy) * r;
    const fl = hyp(p.fx, p.fy) || 1; p.fx /= fl; p.fy /= fl;
    // nafas va kuch zaxirasi: match uzunligiga moslangan (asos 720 soniya)
    const T = m.o.half * 2, ch = kk(1 - KON.nafas * kd(p, 'chidam'));
    if (p.run && sp > 4.5) { p.N = Math.max(0, p.N - 12 * dt * ch); p.Z = Math.max(5, p.Z - 0.15 * dt * (720 / T) * ch); }
    else p.N = Math.min(100, p.N + ((8 * p.Z) / 100) * dt * (2 - ch));
    p.Z = Math.max(5, p.Z - ((20 * dt) / T) * ch);
  }

  function ballStep(m, dt) {
    if (m.o.tabiiy) { topQadam(m, dt); return; }
    const b = m.b;
    if (b.owner >= 0) {
      const p = m.P[b.owner];
      if (b.held) { b.x = p.x + p.fx * 0.4; b.y = p.y + p.fy * 0.4; b.z = 1; b.vx = b.vy = b.vz = 0; return; }
      const d = hyp(b.x - p.x, b.y - p.y);
      if (d > 1.9) { b.owner = -1; b.kicker = -1; b.kickT = m.t; b.rolled = {}; m.brainT = 0; }
      else {
        // har teginish alohida turtki, to'p oyoqqa yopishmaydi
        p.touchT -= dt;
        const moving = hyp(p.dx, p.dy) > 0.15;
        let dx = moving ? p.dx : p.fx, dy = moving ? p.dy : p.fy;
        const dl = hyp(dx, dy) || 1; dx /= dl; dy /= dl;
        const turn = moving && b.vx * dx + b.vy * dy < 0.35 * hyp(b.vx, b.vy);
        if (d >= 1.25 && p.i === m.u) { b.vx = (p.x - b.x) * 5; b.vy = (p.y - b.y) * 5; } // cho'zilib olingan to'p oyoqqa keladi
        if (d < 1.25 && (p.touchT <= 0 || (turn && p.touchT < 0.14))) {
          const sp = hyp(p.vx, p.vy), T = p.run ? 0.32 : 0.2, lead = p.shield ? 0.42 : 0.42 + 0.095 * sp;
          if (p.shield) { const o = nearestOpp(m, p.x, p.y, p.team, true); if (o.d < 3) { dx = (p.x - o.p.x) / o.d; dy = (p.y - o.p.y) / o.d; } }
          b.vx = (p.x + p.vx * T + dx * lead - b.x) / T; b.vy = (p.y + p.vy * T + dy * lead - b.y) / T;
          const bs = hyp(b.vx, b.vy); if (bs > 11) { b.vx *= 11 / bs; b.vy *= 11 / bs; }
          p.touchT = T;
          if (sp > 2) m.ev.push({ k: 'touch', i: p.i });
        }
      }
    }
    const hit = ballPhys(b, dt);
    if (hit > 2) m.ev.push({ k: 'wall', v: hit, x: b.x, y: b.y });
    if (Math.abs(b.x) > L + 0.12) { goal(m, b.x > 0 ? 0 : 1); return; }
    if (b.owner >= 0 || save(m)) return;
    // bo'sh to'pni olish
    let best = null, bd = 9;
    for (const p of m.P) {
      if (p.noT > 0 || p.stun > 0 || b.z > 1.3) continue;
      const d = hyp(p.x - b.x, p.y - b.y);
      if (d < (p.role === 'dv' ? 1 : p.i === m.u && b.passTo === m.u ? UREACH[m.o.diff] : REACH) && d < bd) {
        if (b.kicker >= 0 && p.i !== b.passTo) {
          const bv = hyp(b.vx, b.vy);
          if (bv > 3) {
            if (b.rolled[p.i]) continue; // bitta to'pga bitta urinish
            if (m.rnd() > olaOladi(m, p, bv)) { b.rolled[p.i] = 1; continue; }
          }
        }
        bd = d; best = p;
      }
    }
    if (!best) return;
    if (ushlolmadi(m, best)) { otilib(m, best); return; }
    own(m, best);
  }
  // Raqib yoki sherik tepgan to'pni to'sib olish ehtimoli
  function olaOladi(m, p, bv) { const b = m.b, foe = m.P[b.kicker].team !== p.team; return foe ? clamp((1.05 - bv / 20) * kk(1 + KON.tutish * kd(p, 'himoya')), 0.18, 0.9) : b.kind === 'zarba' ? 0 : clamp(1.1 - bv / 12, 0.1, 0.9); }
  // o'yinchiga atalgan pasda to'pga qarab yugurish jazolanmaydi: osonda to'p doim oyoqda qoladi
  function ushlolmadi(m, p) { const b = m.b, siz = p.i === m.u && b.passTo === m.u, v = siz ? hyp(b.vx, b.vy) : hyp(b.vx - p.vx, b.vy - p.vy); return !m.mashq && !(siz && m.o.diff === 0) && (v > 15 || m.rnd() > 0.99 - Math.max(0, v - 9) * 0.03); }
  function otilib(m, p, a) { // to'liq ushlay olmadi, to'p oyog'idan otilib ketdi
    const b = m.b, v = hyp(b.vx, b.vy) * 0.35; if (a === undefined) a = Math.atan2(b.vy, b.vx) + (m.rnd() - 0.5) * 2.4;
    b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.last = p.i; b.kicker = -1; b.passTo = -1; b.rolled = {}; b.kickT = m.t; p.noT = 0.25; m.brainT = 0; m.ev.push({ k: 'touch', i: p.i });
  }

  /* Tabiiy rejimdagi to'p qadami. To'p tezligi faqat shu yerlarda o'zgaradi: rejalangan tegish (egasi yoki m.teg), tepish, tanaga yoki devorga urilish, darvozabonning qo'li */
  function topQadam(m, dt) {
    const b = m.b, W_ = m.prep;
    if (m.teg && (m.teg.t -= dt) <= 1e-6) { const g = m.teg; m.teg = null; if (m.P[g.i].sk ? g.k === 'podkat' : true) g.fn(); if (m.phase !== 'play') return; }
    if (W_ && m.prep === W_) {
      if (b.owner !== W_.i || m.P[W_.i].stun > 0) { m.prep = null; m.ev.push({ k: 'bekor', i: W_.i }); }
      else if (W_.kim === m.u && W_.t > (W_.k === 'otish' ? 0.12 : 0.05) && laneToUser(m) < 0.3) { m.prep = null; m.P[W_.i].think = 0.05; if (m.req) { m.req.yop = true; say(m, m.P[W_.i], 'Kut!'); } m.ev.push({ k: 'bekor', i: W_.i }); } // oyog'ini ko'targanda raqib yo'lga kirib qoldi: bermaydi
      else if ((W_.t -= dt) <= 1e-6) { m.prep = null; if (olis(m.P[W_.i], b, 0) < 1) W_.fn(W_.T); else m.ev.push({ k: 'bekor', i: W_.i }); }
    }
    if (b.owner >= 0) {
      const p = m.P[b.owner];
      if (b.held) { b.x = p.x + p.fx * 0.4; b.y = p.y + p.fy * 0.4; b.z = 1; b.vx = b.vy = b.vz = b.sx = b.sy = 0; return; }
      if (hyp(b.x - p.x, b.y - p.y) > 1.9) { b.owner = -1; b.kicker = -1; b.kickT = m.t; b.rolled = {}; m.brainT = 0; } else olibYur(m, p, dt);
    }
    const ox = b.x, oy = b.y, hit = ballPhys(b, dt);
    if (b.fr) { b.fr = 0; m.ev.push({ k: 'ustun', v: hit, x: b.x, y: b.y }); b.kickT = m.t; m.brainT = 0; }
    else if (hit > 2) { m.ev.push({ k: 'wall', v: hit, x: b.x, y: b.y }); const g = b.rolled.gk; b.rolled = g && b.kind === 'zarba' ? { gk: 1 } : {}; if (b.kind === 'zarba') b.kind = ''; m.brainT = 0; }
    if (Math.abs(b.x) > L + 0.12) { goal(m, b.x > 0 ? 0 : 1); return; }
    gavda(m, ox, oy);
    if (b.owner >= 0) return;
    if (m.o.kocha && m.sinov) sinovStep(m);
    if (save(m) || header(m) || m.teg) return;
    olishReja(m);
  }
  // Egasi to'pni olib yuradi: har tegish alohida, oyoq yetmasa tegish kechikadi
  function olibYur(m, p, dt) {
    const b = m.b;
    if (p.tr) { if ((p.tr.t -= dt) <= 1e-6) { const r = p.tr; p.tr = null; p.tegT = m.t; if (olis(p, b, 0) < 1.05) r.fn(); } return; }
    if (m.prep || (p.fint && p.fint.t < p.fint.L - 1e-6) || (m.teg && m.teg.o === p.i) || p.stun > 0) return;
    if (p.sb && !p.qab) { taglik(m, p, dt); return; }
    p.touchT -= dt;
    const n = hyp(p.dx, p.dy), vb = hyp(b.vx, b.vy);
    if (!p.qab && n > 0.15 && vb > 0.6 && (b.vx * p.dx + b.vy * p.dy) / n < 0.35 * vb && p.touchT > XAB && m.t - p.tegT > 0.1) p.touchT = XAB; // burilish: oyoq darrov to'pga boradi
    if (p.touchT > XAB + 1e-6) return;
    const T = Math.max(0, p.touchT), c = oldin(b, T);
    if (olis(p, c, T) > (p.qab ? OYOQ + 0.16 : yetar(m, p)) || (c.z > 0.32 && !p.qab)) { p.touchT = Math.min(p.touchT + dt, XAB); return; }
    if (p.touchT > 1e-6) return;
    const q = p.qab, vx = b.vx, vy = b.vy; p.qab = null; p.tegT = m.t;
    if (q && b.z > 0.32) { const r = havoQabul(p, b, p.x, p.y); m.ev.push({ k: 'qabul', i: p.i, z: b.z }); b.vx = r.vx; b.vy = r.vy; b.vz = r.vz; b.sx = r.vx * 0.3; b.sy = r.vy * 0.3; b.w = 0; p.touchT = r.T; return; }
    const r = turt(m, p, b, p.x, p.y); tezlik(b, r); p.touchT = r.T;
    if (hyp(b.vx - vx, b.vy - vy) > 0.5) m.ev.push({ k: 'touch', i: p.i, a: Math.atan2(b.vy - vy, b.vx - vx) });
  }
  // To'p gavdaning ichidan o'tmaydi: tananing o'qiga 27 sm dan yaqin kelsa, uriladi
  function gavda(m, ox, oy) {
    const b = m.b; if (b.held || b.z > 1.72) return;
    if (b.z < 0.3) for (const p of m.P) { // podkatda yerda yotgan oyoq: to'p uning ichidan o'tmaydi
      const s = p.pdk; if (!s) continue; const t = m.t - s.t; if (t > 0.85 || p.stun <= 0) { p.pdk = null; continue; } if (t < 0.2 || p.i === b.owner || (m.teg && m.teg.i === p.i)) continue;
      const cx = b.x - p.x, cy = b.y - p.y, u = clamp(cx * s.ux + cy * s.uy, 0.05, 0.82), ex = cx - s.ux * u, ey = cy - s.uy * u, d = hyp(ex, ey); if (d > 0.17) continue;
      const nx = d > 1e-4 ? ex / d : -s.uy, ny = d > 1e-4 ? ey / d : s.ux, vn = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny; b.x += nx * (0.17 - d); b.y += ny * (0.17 - d); if (vn >= 0) continue;
      const vx = b.vx - nx * vn * 1.45, vy = b.vy - ny * vn * 1.45, o = b.owner >= 0 ? m.P[b.owner] : null; if (o) { if (o.team !== p.team) m.st.tackles[p.team]++; o.fint = o.tr = null; o.noT = 0.4; p.noT = 0.6; m.brainT = 0; }
      uzildi(m, p.i, Math.atan2(vy, vx), Math.max(1.2, hyp(vx, vy))); m.ev.push({ k: 'tegdi', i: p.i, v: -vn }); return;
    }
    if (b.owner < 0 && b.z < 0.42) for (const p of m.P) { // yerda yotgan darvozabon: to'p uning ustidan yoki ichidan o'tmaydi
      const k = p.sk; if (!k || k.k !== 'sak' || k.t < k.T + 0.05 || k.t > k.E - 0.3) continue; const ux = k.ax.lx * k.side, uy = k.ax.ly * k.side, r = clamp((k.t - k.U) / (k.E - k.U), 0, 1), cx = b.x - p.x, cy = b.y - p.y, u = clamp(cx * ux + cy * uy, -0.7 * (1 - r), 0.85 - 0.5 * r), ex = cx - ux * u, ey = cy - uy * u, d = hyp(ex, ey); if (d > 0.24) continue;
      const o = (ox - p.px) * k.ax.nx + (oy - p.py) * k.ax.ny < 0 ? -1 : 1, nx = d > 0.02 ? ex / d : k.ax.nx * o, ny = d > 0.02 ? ey / d : k.ax.ny * o, vn = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny; b.x += nx * (0.24 - d); b.y += ny * (0.24 - d); if (vn >= 0) continue;
      b.vx -= nx * vn * 1.35; b.vy -= ny * vn * 1.35; b.sx = b.vx * 0.2; b.sy = b.vy * 0.2; b.w = 0; b.last = p.i; if (vn < -2) { b.passTo = -1; b.kickT = m.t; m.brainT = 0; m.ev.push({ k: 'tegdi', i: p.i, v: -vn }); } return;
    }
    for (const p of m.P) {
      if (p.i === b.owner || p.sk || b.otsin === p.i || (m.teg && m.teg.i === p.i) || (p.i === b.kicker && m.t - b.kickT < 0.3)) continue;
      if (p.role === 'dv' && b.owner < 0 && b.kicker >= 0 && m.P[b.kicker].team !== p.team && -p.s * b.vx >= 4 && !b.rolled.gk) continue; // darvozaga uchgan to'p: darvozabon uni qaytara oladimi, buni save hal qiladi
      const R = b.owner >= 0 ? 0.24 : hyp(b.vx, b.vy) > 11 ? 0.21 : 0.27, ax = ox - p.px, ay = oy - p.py, cx = b.x - p.x, cy = b.y - p.y, ex = cx - ax, ey = cy - ay, l2 = ex * ex + ey * ey; if (l2 < 1e-7) continue;
      const k = ax * ex + ay * ey, q = ax * ax + ay * ay - R * R; if (k >= 0) continue; let u = 0;
      if (q > 0) { const D = k * k - l2 * q; if (D <= 0) continue; u = (-k - Math.sqrt(D)) / l2; if (u > 1) continue; }
      let nx = ax + ex * u, ny = ay + ey * u; const l = hyp(nx, ny) || 1; nx /= l; ny /= l; const vn = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny; if (vn >= 0) continue;
      b.x = p.x + nx * R; b.y = p.y + ny * R;
      if (b.owner >= 0) { b.vx -= nx * vn; b.vy -= ny * vn; b.sx = b.vx; b.sy = b.vy; if (vn < -2.5) m.ev.push({ k: 'tegdi', i: p.i, v: -vn }); continue; } // olib yurilayotgan to'p oyoqqa ishqalanib o'tadi
      const e = 1.25 + 0.2 * m.rnd(), g = (m.rnd() - 0.5) * 0.5 * vn; b.vx = p.vx * 0.4 + 0.6 * b.vx - nx * vn * (e - 0.4) - ny * g; b.vy = p.vy * 0.4 + 0.6 * b.vy - ny * vn * (e - 0.4) + nx * g;
      { const o = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny; if (o < 0.4) { b.vx += nx * (0.4 - o); b.vy += ny * (0.4 - o); } }
      if (vn < -5) b.vz = Math.max(b.vz, 0) + (0.3 + 1.7 * m.rnd()) * Math.min(1.6, -vn / 9); b.sx = b.vx * 0.2; b.sy = b.vy * 0.2; b.w = 0; b.last = p.i;
      if (vn < -2) { b.passTo = -1; b.kickT = m.t; if (b.kind === 'panna' || b.kind === 'osh') { m.sinov = null; } if (b.kind !== 'zarba') b.kind = ''; b.rolled[p.i] = m.t; m.brainT = 0; m.ev.push({ k: 'tegdi', i: p.i, v: -vn }); }
      return;
    }
  }
  // Bo'sh to'pni olish: kim unga XAB atrofida oyog'ini yetkaza olsa, o'sha rejalaydi, to'p esa oyoq yetguncha o'z yo'lida ketadi
  function olishReja(m) {
    const b = m.b, N = 8, yo = [[b.x, b.y, b.z]], c = oldin(b, 0); for (let k = 1; k <= N; k++) { ballPhys(c, DT); yo.push([c.x, c.y, c.z]); }
    let best = null, bs = 99, bk = 0, bd = 0;
    for (const p of m.P) {
      if (p.noT > 0 || p.stun > 0 || b.otsin === p.i) continue; const dv = p.role === 'dv', R = dv ? (hyp(b.vx, b.vy) > 7 ? 0.55 : 1) : Math.min(1.02, p.i === m.u && b.passTo === m.u ? UREACH[m.o.diff] : p.i === m.u && !m.o.bot ? LREACH[m.o.diff] : REACH);
      let d = 9, k = 0; const n = dv ? 2 : N;
      for (let j = 1; j <= n; j++) {
        if (yo[j][2] > 1.3) continue; const ax = yo[j - 1][0] - p.x - p.vx * (j - 1) * DT, ay = yo[j - 1][1] - p.y - p.vy * (j - 1) * DT, ex = yo[j][0] - p.x - p.vx * j * DT - ax, ey = yo[j][1] - p.y - p.vy * j * DT - ay, u = clamp(-(ax * ex + ay * ey) / (ex * ex + ey * ey || 1), 0, 1), e = hyp(ax + ex * u, ay + ey * u), bal = yo[j][2] > 0.55 && !dv;
        if (e < d - 1e-3) { d = e; k = u < 0.5 && j > 1 ? j - 1 : j; } if (d < (bal ? 0.27 : 0.5)) break; // baland to'p songa yoki ko'krakka yetguncha yaqinlashadi
      }
      if (d >= R || (k === n && d > (yo[k][2] > 0.55 ? 0.3 : 0.5) && !dv)) continue; // hali yaqinlashyapti
      if (b.kicker >= 0 && p.i !== b.passTo) {
        const bv = hyp(b.vx, b.vy), foe = m.P[b.kicker].team !== p.team;
        if (bv > 3) {
          if (b.rolled[p.i] && !(m.t - b.rolled[p.i] > 0.4)) continue; // bitta to'pga bitta urinish
          if (m.rnd() > olaOladi(m, p, bv)) {
            b.rolled[p.i] = m.t;
            if (foe && !dv && d < 0.62 && yo[k][2] < 1.1 && m.rnd() < (b.kicker === m.u && !m.o.bot ? [0.25, 0.42, 0.6][m.o.diff] : 0.6)) { // oyoqqa tegib ketadi
              const a = Math.atan2(b.vy, b.vx) + (m.rnd() < 0.5 ? -1 : 1) * (0.25 + 0.7 * m.rnd()), v = bv * (0.4 + 0.3 * m.rnd()), vz = 1 + (0.6 + 2.6 * m.rnd()) * Math.min(1.4, bv / 12);
              m.teg = { i: p.i, o: -1, t: k * DT, k: 'toqnash', v: () => ({ vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz }), fn: () => { if (b.owner >= 0) return; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.vz = vz; b.sx = b.vx * 0.2; b.sy = b.vy * 0.2; b.w = 0; b.last = p.i; b.passTo = -1; b.kickT = m.t; m.brainT = 0; m.ev.push({ k: 'tegdi', i: p.i, v }); } };
              return;
            }
            continue;
          }
        }
      }
      const e = k * 0.05 + d; if (e < bs) { bs = e; best = p; bk = k; bd = d; }
    }
    if (!best) return;
    if (best.role === 'dv' && qutida(m, best)) { if (ushlolmadi(m, best)) otilib(m, best); else own(m, best); return; }
    let k = bk; if (k < 4) { const j = Math.max(k, 4); if (hyp(yo[j][0] - best.x - best.vx * j * DT, yo[j][1] - best.y - best.vy * j * DT) < 0.8) k = j; } // oyoq yetib olishi uchun vaqt
    { const yq = yo[k][2] > 0.55 ? 0.26 : 0.6; if (bd > yq) { const ex = yo[k][0] - best.x - best.vx * k * DT, ey = yo[k][1] - best.y - best.vy * k * DT, e = hyp(ex, ey) || 1, v = Math.min(2.2, ((e - yq) / (k * DT)) * 0.7); if (v > 0) { best.vx += (ex / e) * v; best.vy += (ey / e) * v; } } } // cho'zilib qadam tashlaydi
    if (ushlolmadi(m, best)) { const a = Math.atan2(b.vy, b.vx) + (m.rnd() - 0.5) * 2.4; m.teg = { i: best.i, o: -1, t: k * DT, k: 'ol', v: () => ({ vx: Math.cos(a) * 3, vy: Math.sin(a) * 3 }), fn: () => { if (b.owner < 0) otilib(m, best, a); } }; return; }
    own(m, best, false, k * DT);
  }

  function save(m) {
    const b = m.b;
    if (b.kicker < 0) return false;
    const g = m.P[m.P[b.kicker].team ? 0 : 5];
    if (b.rolled.gk || m.P[b.kicker] === g) return false;
    const toGoal = -g.s * b.vx;
    const tb = m.o.tabiiy, w = !tb ? { y: g.y, d: g.dive } : g.vk && g.vk.k === b.kickT ? g.vk : { nx: g.s, ny: 0, lx: 0, ly: 1, ox: g.x, oy: g.y, y: 0, d: false };
    if (toGoal < 4) return false;
    if (!tb) { if (Math.abs(b.x - g.x) > 0.55) return false; } else { const q = (b.x - g.x) * w.nx + (b.y - g.y) * w.ny; if (q > 0.2 || q < -0.8) return false; }
    // To'p to'g'ri gavdasiga kelyapti: tasodif hal qilmaydi, ko'krak, qorin yoki oyoqqa tegadi. Joyi darvozabon chizig'ini kesib o'tgan lahzaga qaytarib olinadi
    const vn = tb ? b.vx * w.nx + b.vy * w.ny : 0, orq = vn < -1 ? ((b.x - g.x) * w.nx + (b.y - g.y) * w.ny) / vn : 0, hx = b.x - b.vx * orq, hy = b.y - b.vy * orq, bz = b.z - b.vz * orq;
    const yon = tb ? (hx - g.x) * w.lx + (hy - g.y) * w.ly : 9, sk = tb && g.sk && g.sk.k === 'sak' ? g.sk : null; let tana = tb && !sk && bz < 1.75 && Math.abs(yon) < (g.sk ? 0.4 : 0.27);
    if (sk && sk.t > 0.6 * sk.T) { const e = yon * sk.side, h = sk.t < sk.T ? sk.zp : Math.max(0.17, sk.zp - (sk.zp - 0.17) * ((sk.t - sk.T) / (sk.L - sk.T)) ** 2); tana = e > -0.2 && e < 0.66 && Math.abs(bz - h - 0.24 * Math.max(0, e)) < 0.3; } // uchayotgan yoki tushayotgan gavda
    if (tb && !tana) { const t = (g.s * b.x + L) / toGoal; if (Math.abs(b.y + b.vy * t) > GW + 0.3 || b.z + b.vz * t - 4.9 * t * t > GH + 0.3) return false; } // chetga ketayotgan to'pga tegmaydi
    const bu = tb ? lat(w, b.x, b.y) : b.y, off = Math.max(Math.abs(bu - w.y), tb && Math.abs(bu - lat(w, g.x, g.y)) > (g.sk ? 1.45 : 1) ? 9 : 0), reach = w.d ? 1.4 : 1.0;
    b.rolled.gk = 1;
    if (!tana && (off > reach || b.z > 2.1)) return false;
    const v = hyp(b.vx, b.vy);
    const pr = saveP(off, reach, v, b.z, g) * (tb && b.kicker === m.u && !m.o.bot ? [0.88, 0.94, 1][m.o.diff] : 1);
    if (b.kind === 'zarba') m.st.onT[m.P[b.kicker].team]++;
    if ((w.u === undefined ? m.rnd() : w.u) > pr && !tana) return false;
    if (tb && orq > 0) { b.x = hx + w.nx * 0.14; b.y = hy + w.ny * 0.14; b.z = Math.max(0.11, bz); } // to'p orqasidan emas, oldidan qaytadi
    m.st.saves[g.team]++;
    m.ev.push({ k: 'save', team: g.team, i: g.i });
    if (g.sk) g.sk.got = true;
    settleShot(m, false);
    if (v < 17 && m.rnd() < 0.62) { own(m, g); return true; }
    const side = Math.sign(b.y - g.y) || 1;
    b.vx = g.s * (2.5 + m.rnd() * 4); b.vy = side * (4 + m.rnd() * 4); b.vz = m.o.tabiiy ? 1.2 + m.rnd() * (b.z > 0.7 ? 4.5 : 2) : 1.5; b.w = 0; b.last = g.i; b.kicker = -1; b.kickT = m.t; b.passTo = -1; b.kind = ''; b.rolled = {};
    g.noT = 0.4; m.brainT = 0;
    return true;
  }

  function settleShot(m, scored) {
    const s = m.shot;
    if (!s) return;
    m.shot = null;
    if (m.u < 0) return;
    if (s.by === m.u && !scored && s.xg > 0.34) rate(m, -0.3, 'Katta imkoniyat boy berildi');
  }

  function goal(m, team) {
    const s = m.shot && m.shot.team === team ? m.shot : null;
    m.score[team]++;
    if (s) m.st.onT[team]++;
    if (m.u >= 0) {
      if (s && s.by === m.u) { m.us.goals++; rate(m, 1, 'Gol'); }
      else if (s && s.assist === m.u) { m.us.assists++; rate(m, 0.7, 'Golli pas'); }
    }
    settleShot(m, true);
    if (m.o.kocha) golKocha(m, team, s);
    m.ev.push({ k: 'goal', team, by: s ? s.by : -1, assist: s ? s.assist : -1 });
    m.phase = 'goal'; m.phaseT = m.goalT = m.o.tabiiy && !m.mashq ? 3.4 : 2.4; m.scorer = s && m.P[s.by].team === team ? s.by : -1; m.prep = null; m.koTeam = 1 - team; m.b.owner = -1;
  }

  function stats(m, dt) {
    const b = m.b;
    m.st.poss[m.ctrl] += dt;
    if (m.shot && m.t - m.shot.t > 1.6) settleShot(m, false);
    if (m.req && m.t - m.req.t > 6) m.req = null;
    if (m.u < 0) return;
    const p = m.P[m.u], us = m.us;
    if (p.run) us.sprint += dt;
    if (b.owner === m.u) {
      us.onBall += dt;
      if (p.px < 9 && p.x >= 9) rate(m, 0.1, 'Xavfli zonaga olib kirdingiz', 'zone', 12);
    } else {
      us.off += dt; us.zoneHalf[0] += dt;
      if (hyp(p.x - m.zone.x, p.y - m.zone.y) < 3.5) { us.inZone += dt; us.zoneHalf[1] += dt; }
    }
  }

  function halfRating(m) {
    if (m.u < 0) return;
    const z = m.us.zoneHalf, q = z[0] > 1 ? z[1] / z[0] : 0;
    m.us.zoneHalf = [0, 0];
    if (q >= 0.45) rate(m, q >= 0.6 ? 0.2 : 0.1, 'Joy intizomi');
    else if (q < 0.25) rate(m, q < 0.12 ? -0.3 : -0.15, "Joyingizni tashlab yurdingiz");
    if (m.half === 2 && m.task.id === 'zona') {
      m.task.done = Math.round((100 * m.us.inZone) / Math.max(1, m.us.off));
      if (m.task.done >= m.task.need) { m.task.ok = true; rate(m, 0.3, "Murabbiy topshirig'i bajarildi"); }
    }
  }

  function resume(m) {
    if (m.phase !== 'half') return;
    m.half = 2;
    for (const p of m.P) { p.N = 100; p.Z = Math.min(100, p.Z + 4); }
    kickoff(m, 1);
  }

  // Zaxiradan tushish: shu paytgacha o'rningizda sherik o'ynagan, endi uni siz boshqarasiz
  function almashtir(m, i, energy, k, usul) {
    m.u = i; m.trailU = null; const p = m.P[i]; if (k) p.k = k; p.kg = KON.siz; p.us = usul || null; p.N = 100; p.Z = 40 + 0.6 * energy; p.reja = p.sb = p.hm = p.ayl = null; p.shield = false; m.charge = 0; m.pasT = -1; m.buf = null; m.req = null; m.brainT = 0;
  }

  const ichki = { userMove, feintStep, kochaStep, integrate, ballStep, ballPhys, collide, ogirlik, teamBrain, passTo, own, goTo, leadPoint, aiKocha, rejaStep, nearestOpp, hamla, tackle, windup, shoot, loftTo, loftOk, freeDir, clearRun, xgAt, say, feint, WIND, YORDAM: { REQT, REQK, REQGATE, REQWAIT, DRY } };
  return { L, W, GW, GH, DT, cover, REQT, sorovT, KON, TAKTIKA, almashtir, ballPhys, oldin, rejaTeg, laneToUser, isOpen, createMatch, step, resume, nearestOpp, lane, pickMate, devorJoy, GOALAIM, clamp, hyp };
});
