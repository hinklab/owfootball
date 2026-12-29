/* Raqib va sheriklar aqli (reja: docs/4-aql-rejasi.md).
   Match uni o.aql = [biz, ular] orqali oladi: har biri null (sim.js dagi hozirgi aql) yoki YANGI. Ikki jamoa har xil aql bilan o'ynashi ham mumkin.
   YANGI ning funksiyalari (bo'lmasa, o'sha joyda hozirgi aql ishlayveradi):
     jamoa(m, team, S)    jamoa fikri, 0,1-0,2 soniyada bir
     hujum(m, p, dt, S)   to'psiz hujumchi, true qaytarsa o'zi yurgan
     himoya(m, p, ega, dt, S)  himoyachi, true qaytarsa o'zi yurgan
     ega(m, p, dt, S)     to'pli odam, har qadamda: qaror va olib yurish, true qaytarsa o'zi hal qilgan
     qaror(m, p, S)       darvozabon to'p qo'lida turganda, true qaytarsa o'zi hal qilgan
   Har futbolchi nima qilayotganini p.ish ga yozadi, nishoni p.tx, p.ty da (goTo yozadi). To'pli odamning oxirgi qarori p.qr da. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./sim.js')); else root.Aql = factory(root.Sim);
})(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';
  const hyp = Math.hypot;

  const { L, W, clamp } = S;

  /* ---------- Maydon xaritasi ---------- */
  // 2 metrli 308 katak: har biriga ikki jamoadan kim necha soniyada yetadi. Tana og'irligi hisobda: qarama-qarshi ketayotgan odam avval to'xtaydi
  const KAT = 2, NX = 22, NY = 14, MD = 104;
  const YET = (() => { // [boshlang'ich tezlik -7,5..7,5 har 0,5][masofa har 0,5 m] -> soniya
    const J = []; for (let k = 0; k <= 30; k++) { const v0 = -7.5 + k * 0.5, q = new Float32Array(MD + 1); let t = 0; for (let d = 1; d <= MD; d++) { while (S.cover(t, v0) < d * 0.5) t += 0.01; q[d] = t; } J.push(q); } return J;
  })();
  function vaqt(p, x, y, R) { // R: oyog'i shuncha metrga yetadi
    const dx = x - p.x, dy = y - p.y, d = hyp(dx, dy), v = d > 0.3 ? (dx * p.vx + dy * p.vy) / d : 0, q = YET[clamp(Math.round(v * 2) + 15, 0, 30)], k = Math.min(MD - 1, Math.max(0, R ? d - R : d) * 2), n = k | 0;
    return q[n] + (q[n + 1] - q[n]) * (k - n) + Math.max(p.stun, p.sk ? p.sk.E - p.sk.t : 0);
  }
  const kx = (n) => -L + 1 + KAT * (n % NX), ky = (n) => -W + 1 + KAT * ((n / NX) | 0);
  // Shu katakdan gol ehtimoli, faqat darvoza burchagidan. 0-jamoa uchun, 1-jamoaga ko'zgu
  const GOL = Float32Array.from({ length: NX * NY }, (_, n) => { const x = Math.max(0.3, L - kx(n)), y = ky(n), a = Math.atan2(S.GW - y, x) - Math.atan2(-S.GW - y, x); return 0.95 * Math.pow(clamp(a / 1.1, 0, 1), 1.45); });
  const kat = (x, y) => clamp(((x + L) / KAT) | 0, 0, NX - 1) + NX * clamp(((y + W) / KAT) | 0, 0, NY - 1);
  const gol = (n, t) => GOL[t ? n - (n % NX) + NX - 1 - (n % NX) : n];
  function xarita(m) {
    const X = m.xar || (m.xar = { t: -1, T: [new Float32Array(NX * NY), new Float32Array(NX * NY)] }); if (X.t === m.t) return X; X.t = m.t;
    X.T[0].fill(9); X.T[1].fill(9);
    for (const p of m.P) { const q = X.T[p.team]; for (let n = 0; n < NX * NY; n++) { const t = vaqt(p, kx(n), ky(n)); if (t < q[n]) q[n] = t; } }
    return X;
  }

  /* Sozlash sonlari (metr, soniya). Matchlar va tayyor sahnalar bo'yicha qidirib topilgan (docs/4-aql-rejasi.md, A1 holati) */
  const SOZ = {
    // vazifalarning asosiy joyi, to'pli odamga nisbatan: oldinga (x) va yonga (y), m
    yox: -2, yoy: 5.965, yoq: -3.5, ox: 1.5, oy: 5.61, kex: 3.665, key: 8.554, klx: 3.731, kly: 5.472, usx: 5.644, usy: 1.5,
    // pas yo'li qachon ochiq: yo'l (0..1) va eng yaqin raqib (m), pastki va yuqori chegara
    l0: 0.448, l1: 0.791, n0: 1.4, n1: 2.656,
    // bahodagi og'irliklar: ochiqlik (yordam uchun alohida), qisman ochiqlik, zarba joyi, asosiy joydan uzoqlik, orqada turish, oldingi odamning orqaga qaytishi
    og: 4.172, ogy: 5, qiy: 0.384, xg: 0.997, ch: 0.063, och: 0.5, ort: 3.3, orb: 0.233, usk: 0.697,
    // oraliqlar: to'pli odamga yaqinlik, sheriklar orasi, sizning atrofingiz (radius va narx, yugurish nishoni uchun radius)
    yaq: 4.469, yn: 0.89, uzd: 6, uzy: 0.094, al: 7.859, ora: 6.061, sir: 12, siw: 5, sin: 8, sio: 0.4,
    // harakat: qayta ko'rish oralig'i, sprint tezligi va narxi, ergashish, tasodifiy rejalar soni, rejada qolish foydasi, fikrdan qaytish narxi
    kn: 0.2, tz: 6.8, ter: 0.164, erg: 0.8, sina: 12, qol: 0.255, sk: 0.627,
    // yugurishlar: oralig'i (oddiy va to'pli odam bo'sh bo'lganda), eng kam baho, uzoq kutilsa yon berish, yopiq yugurish qachon to'xtaydi
    yug: 1.705, yub: 0.787, or: 0.241, ors: 0.9, ork: 0.456, orp: 0, uch: -0.177, dev: -0.186, golv: 2.2, zq: -1.265, yk: 14, tay: 0.4, tas: 1.302,
    // tayanchning to'pga chiqib kelishi va himoya ortda qolgan holat
    kd: 6, ko: 0.3, kc: 1.921, qn: 2,
    // To'pli qaror, hammasi gol ehtimoli birligida. Olib yurish: tasodif, bosim narxi va masofasi, uzoq ushlash, bo'sh yo'l, burilish, yo'nalishda qolish, sherikka yo'l ochadigan tomon
    shov: 0.02, yb: 0.03, yr: 1.75, yh: 0.016, yo: 0.017, burl: 0.016, yq: 0.107, yoch: 2.2,
    // bosim yo'q paytdagi yurish (to'la tezlikdan), fint qaysi chiziqdan oldinda (m)
    yus: 0.45, fnt: 4,
    // zarba: og'irligi, eng kam gol ehtimoli, yakkama-yakkada bosim ostida qachon uradi va necha metrdan uradi
    zk: 0.95, zmin: 0.15, yxg: 0.36, dgz: 9.7,
    // pas: foydasi, bir teginishda berish (oddiy va bosim ostida), xato va orqaga pas narxi, eng kam ishonch (oddiy, bosim ostida, bir teginishda), xavfli joyga ishonch chegarasi pastroq, oshirish ishonchi
    pb: 0.038, bb: -0.045, bbq: 0.125, xato: 0.038, orq2: 0.05, pm: 0.707, pmb: 0.568, bp: 0.88, pv: 1.639, lp: 0.25,
    // siz: munosabat va so'rov og'irligi; devorni qaytarish
    sizB: 0.15, sorB: 0.1, dvb: 0.05,
    // to'pni olgandan keyin birinchi qarorgacha (s): eng kami va tasodifiy qo'shimcha; bir teginishdagi xato: zarba (m), pas (masofaning ulushi)
    t0: 0.308, t1: 0.195, bxz: 0.5, bxp: 0.05,
  };

  /* ---------- O'tish: to'p endi olindi yoki yo'qotildi ---------- */
  const OTI = {
    // qarshi hujum: necha soniya, oldinda ko'pi bilan nechta raqib, to'p qayerdan orqada olinsa boshlanadi, qaysi chiziqdan o'tsa tugaydi, ko'pi bilan nechta pas
    T: 6, n: 2, bx: 4, fx: 13, pas: 4,
    // yuguruvchilar: soni, to'pdan qancha oldinga, qanotga qancha
    kim: 2, yx: 10, yy: 6,
    // to'pli odam: birinchi qarorgacha (s), sprint uchun bo'sh joy (m), oldinga pas foydasi, orqaga pas narxi, oldi ochiq bo'lsa olib yurish foydasi, yonga pas narxi, oldi ochiqligida pas berishga shoshmaslik, yugurayotgan sherikning necha metr oldiga beradi, sherikka yo'l ochish og'irligi
    t0: 0.12, bosh: 1.3, old: 0.06, orq: 0.08, yur: 0.1, yon: 0.04, kut: 0.17, o1: 3, o2: 5, yoch: 0.6,
    // qayta bosim: necha soniya, to'p o'z darvozamizdan kamida qancha uzoqda (markazga nisbatan), ikkinchi bosuvchi qancha masofadan keladi
    Tq: 3, qx: -6, qd: 8,
  };
  const qarshida = (m, t) => !!(m.fikr && m.fikr[t] && m.fikr[t].Q); // t jamoasi hozir qarshi hujumda
  // Qarshi hujum to'p olinganda boshlanadi. Raqib qaytib ulgursa, pas ko'paysa yoki vaqt o'tsa, oddiy hujumga o'tadi
  function qarshiHol(m, t, H, a, yangi) {
    const s = t ? -1 : 1, tk = m.tk[t], T = OTI.T && tk && tk.otil ? Math.max(OTI.T, tk.otil) : OTI.T; let n = 0; for (const q of m.P) if (q.team !== t && q.role !== 'dv' && s * (q.x - a.x) > 0) n++;
    if (yangi) H.Q = T && m.transT > 0 && m.t - m.transT < 0.5 && s * a.x < OTI.bx && n <= OTI.n ? { t: m.t, pas: 0 } : null;
    else if (H.Q && (m.t - H.Q.t > T || n > OTI.n || s * a.x > OTI.fx || H.Q.pas > OTI.pas)) H.Q = null;
  }

  /* ---------- Jamoa fikri ---------- */
  // To'p kimda (yoki kimga ketyapti) va u qayerda bo'ladi: hamma shu odamga qarab harakat qiladi
  const QT = 0.1, p0 = (o) => o.sb || o.reja || o.stun > 0; // QT: oldindan ko'rish qadami, s
  function markaz(m, t) {
    const b = m.b, o = b.owner >= 0 ? m.P[b.owner] : null; if (o) { // to'pli odam qayerga ketyapti: hozirgi tezligi asta u ko'zlagan tomonga buriladi
      const k = b.held || m.prep || p0(o) ? 0 : (o.run ? 6.4 : 4.3), ux = o.dx * k, uy = o.dy * k, EX = [0], EY = [0]; let x = 0, y = 0, vx = o.vx, vy = o.vy; for (let j = 1; j <= 12; j++) { vx += (ux - vx) * 0.25; vy += (uy - vy) * 0.25; const e = j > 7 ? 0.5 : 1; x += vx * QT * e; y += vy * QT * e; EX.push(clamp(b.x + x, -L + 1, L - 1) - b.x); EY.push(clamp(b.y + y, -W + 1, W - 1) - b.y); }
      return { p: o, x: b.x, y: b.y, tb: 0, vx: o.vx, vy: o.vy, EX, EY };
    }
    let q = b.passTo >= 0 && m.P[b.passTo].team === t ? m.P[b.passTo] : null; if (!q) for (const p of m.P) if (p.team === t && p.role !== 'dv' && m.icpt[p.i] && (!q || m.icpt[p.i].t < m.icpt[q.i].t)) q = p;
    const c = q && m.icpt[q.i]; return c ? { p: q, x: c.x, y: c.y, tb: c.t, vx: 0, vy: 0 } : { p: q, x: b.x, y: b.y, tb: 0, vx: 0, vy: 0 };
  }
  function holat(m, t, a) {
    const s = t ? -1 : 1, f = s * a.x; if (m.ctrl !== t) return m.t - m.transT < 3 && m.transT > 0 ? 'qayta' : 'himoya';
    if (OTI.T) { if (qarshida(m, t)) return 'qarshi'; } else if (m.transT > 0 && m.t - m.transT < 4 && f < 14) { let n = 0; for (const q of m.P) if (q.team !== t && q.role !== 'dv' && s * q.x > f) n++; if (n <= 2) return 'qarshi'; }
    return f > L - 12 ? 'yakun' : f > 0 ? 'hujum' : 'qurish';
  }

  /* ---------- Hujumdagi harakatlar ---------- */
  /* p.vz: futbolchining hozirgi vazifasi { k: nomi, t: boshlangan payti, x, y: nishon }. Ikki xil:
     joy (yordam, kenglik, ustun): to'p bilan birga suriladi, nishon odam yuguradigan tezlikdan tez ko'chmaydi;
     yugurish (T berilgan: devor, orqaga, uchinchi, almash, uzoq, joyoch): nishon boshida tanlanadi va T tugamaguncha tashlab ketilmaydi */
  const joy = (k, p, m, o) => (p.vz = Object.assign({ k, t: m.t, x: p.x, y: p.y, tom: 0, kn: 0 }, o));
  const yugur = (k, p, m, g, T, o) => (p.vz = Object.assign({ k, t: m.t, x: g.x, y: g.y, T }, o));
  const yuguradi = (p) => !!(p.vz && p.vz.T);

  // Vazifaning asosiy joyi, to'pli odamga nisbatan
  function asos(m, t, v, p, a, hol) {
    const s = t ? -1 : 1, f = s * a.x; let x, y;
    if (v.k === 'yordam') { // to'pning sal orqasida, yon tomonda: qo'riqchisi darvoza tomonda turgani uchun pas yo'li shu yerda ochiq
      if (!v.tom || a.y * v.tom > 4) v.tom = Math.abs(a.y) > 2.5 ? -Math.sign(a.y) : Math.sign(p.y - a.y) || 1;
      x = f + (f < -14 ? 4.5 : hol === 'yakun' && Math.abs(a.y) <= 7 ? SOZ.yoq : SOZ.yox); y = a.y + v.tom * SOZ.yoy;
      if (a.och) { x = f + SOZ.ox; y = a.y + v.tom * SOZ.oy; } // to'pli odam o'tib ketdi: u bilan yonma-yon yuguradi
    } else if (v.k === 'ustun') { x = clamp(f + SOZ.usx, -8, L - 4.5); y = clamp(a.y * 0.45, -5, 5); if (!v.tom) v.tom = Math.sign(p.y - a.y) || 1; y += v.tom * SOZ.usy; }
    else { // kenglik: to'pdan yon tomonda, chiziqqa yaqin, lekin pas yetadigan masofada
      if (!v.tom || (a.y * v.tom > 7 && !v.band)) v.tom = Math.abs(a.y) > 7 ? -Math.sign(a.y) : Math.sign(p.y - a.y) || 1;
      x = f + (hol === 'yakun' ? 0 : SOZ.kex); y = clamp(v.tom * 11.5, a.y - SOZ.key, a.y + SOZ.key); if (Math.abs(a.y) > 7 && v.tom * a.y < 0) { x = f + SOZ.klx; y = a.y + v.tom * SOZ.kly; } // to'p chiziqda: ikki sherik ichkarida, biri oldinroq, biri orqaroq
    }
    if (v.uz && v.k === 'ustun') { x = clamp(f + 14, -4, L - 4); y = clamp(a.y * 0.3 + v.tom * (f > 6 ? 5 : 2.5), -7, 7); } // uzoqda turib himoyani cho'zadi: qo'riqchisi u yerda bo'shroq ushlaydi
    return { x: s * clamp(x, -L + 2, L - 2), y: clamp(y, -W + 1.3, W - 1.3) };
  }
  /* Bir qadam oldinni ko'rish. Futbolchi shu yo'l bilan yugursa, keyingi 1,2 soniyada pas yo'li qanchalik ochiq bo'ladi? Raqiblar ham joyida turmaydi:
     o'z qo'riqchisi ortidan keladi (lekin kechikadi, joy shundan ochiladi), bosuvchi to'pga yopishgan, qolganlari hozirgi yo'lida ketadi. To'pli odam ham yuryapti */
  const bal = (l, near) => clamp((l - SOZ.l0) / (SOZ.l1 - SOZ.l0), 0, 1) * clamp((near - SOZ.n0) / (SOZ.n1 - SOZ.n0), 0, 1);
  /* Reja: uch bo'lak, har biri 0,4 soniya, har birida tezlik (yo'nalish va shiddat). Masalan: avval raqib tomonga, keyin keskin orqaga. J: [ux0, uy0, ux1, uy1, ux2, uy2].
     Har 0,2 soniyada pas yo'li qanchalik ochiqligi yig'iladi, yaqin kelajak ko'proq hisobga olinadi */
  function sinab(m, t, p, J, a, w, R) {
    const s = t ? -1 : 1, bos = m.press[1 - t], qis = m.yon[1 - t]; let x = p.x, y = p.y, vx = p.vx, vy = p.vy, wx = 0, wy = 0, wvx = 0, wvy = 0, sum = 0, og = 0; if (w) { wx = w.x; wy = w.y; wvx = w.vx; wvy = w.vy; }
    for (let k = 1; k <= 12; k++) {
      const T = k * QT, e0 = Math.min(T, 0.9) * 0.8, ax = a.EX ? a.EX[k] : 0, ay = a.EY ? a.EY[k] : 0, bx = a.x + ax, by = a.y + ay, n = k <= 4 ? 0 : k <= 8 ? 2 : 4; let ex = J[n] - vx, ey = J[n + 1] - vy, e = hyp(ex, ey), q = e > 0.65 ? 0.65 / e : 1; vx += ex * q; vy += ey * q; x += vx * QT; y += vy * QT;
      const dx = x - bx, dy = y - by, len = hyp(dx, dy) || 0.1;
      if (w) { // qo'riqchi: darvoza tomonda 2,3 m (to'p 14 m dan uzoqda bo'lsa 3,6 m), to'p tomonga 0,7 m turmoqchi, to'p chiziq yonida bo'lsa pas yo'lining o'zida (sim.js, markPoint)
        const gx = s * L - x, gd = hyp(gx, y) || 1, far = qis ? 0.7 : len > 14 ? 3.6 : 2.3, yq = qis ? clamp(len * 0.42, 1.6, 5) : 0.7, tx = x + (gx / gd) * far - (dx / len) * yq - wx, ty = y - (y / gd) * far - (dy / len) * yq - wy, d = hyp(tx, ty) || 0.1, v = Math.min(d > 2.6 ? 7.3 : 4.9, Math.sqrt(10.4 * d));
        ex = (tx / d) * v - wvx; ey = (ty / d) * v - wvy; e = hyp(ex, ey); q = e > 0.65 ? 0.65 / e : 1; wvx += ex * q; wvy += ey * q; wx += wvx * QT; wy += wvy * QT;
      }
      if (k & 1) continue; let l = 1, near = 9;
      for (const r of m.P) {
        if (r.team === t) continue; let rx, ry;
        if (r === w) { rx = wx; ry = wy; } else if (r.i === bos) { rx = r.x + ax; ry = r.y + ay; } else { rx = r.x + r.vx * e0; ry = r.y + r.vy * e0; }
        if (r.role !== 'dv') near = Math.min(near, hyp(rx - x, ry - y));
        const u = clamp(((rx - bx) * dx + (ry - by) * dy) / (len * len), 0, 1); if (u <= 0.02) continue;
        const z = hyp(rx - bx - dx * u, ry - by - dy * u) - 0.75; if (z > 4) continue; const c = z - S.cover(Math.max(0, (u * len) / 9 - 0.3), 0.8); if (c < 1.1) l = Math.min(l, clamp((c + 0.9) / 2, 0, 1));
      }
      const f = 1 - 0.05 * k; og += f; sum += f * (bal(l, near) + SOZ.qiy * (l + clamp(near / 3, 0, 1)));
    }
    R.x = x; R.y = y; return ((p.vz && p.vz.k === 'yordam' ? SOZ.ogy : SOZ.og) * sum) / og;
  }
  const RR = {}, tasodif = (m) => { let a = (m.aqR === undefined ? m.o.seed ^ 0x5bd1e995 : m.aqR) + 0x6d2b79f5 | 0; m.aqR = a; a = Math.imul(a ^ (a >>> 15), 1 | a); a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a; return ((a ^ (a >>> 14)) >>> 0) / 4294967296; }; // matchning o'z tasodifiga tegmaydi, lekin shu urug'dan chiqadi
  function sur(m, t, p, a, hol) {
    const v = p.vz; if (m.t < v.kn) return; const ox = a.EX ? a.EX[12] : 0, oy = a.EY ? a.EY[12] : 0, w = qoriqchi(m, p), g = asos(m, t, v, p, { x: a.x + ox, y: a.y + oy }, hol), gx = g.x - p.x, gy = g.y - p.y, gd = hyp(gx, gy) || 0.1, tez = p.N > 25 ? (a.och ? 7.3 : SOZ.tz) : 4.6, siz = m.o.bot !== 'ai' ? m.u : -1, u = siz >= 0 ? m.P[siz] : null, joyBer = u && u.team === t && u !== a.p && ochiq(m, u) ? SOZ.sio : 1; let bs = -99, B = null; // siz ochiq tursangiz, sheriklar pas uchun siz bilan talashmaydi
    const kor = (J, nx) => {
      let c = joyBer * sinab(m, t, p, J, a, w, RR) - nx; const x = RR.x, y = RR.y; if (Math.abs(x) > L - 1 || Math.abs(y) > W - 0.8) return;
      if (v.kel) c -= 0.12 * hyp(x - a.x - ox, y - a.y - oy); else {
        c -= (a.och ? SOZ.och : SOZ.ch) * hyp(x - g.x, y - g.y); const d = hyp(x - a.x - ox, y - a.y - oy); if (d < SOZ.yaq) c -= SOZ.yn * (SOZ.yaq - d); else if (v.k === 'yordam' && d > SOZ.uzd) c -= SOZ.uzy * (d - SOZ.uzd);
        if (v.k === 'ustun') { const o = (x - a.x - ox) * (t ? -1 : 1); if (o < 4) c -= SOZ.usk * (4 - o); } // oldingi odam to'pdan oldinda qoladi, hamma birdan orqaga qaytmaydi
        if (v.k !== 'yordam') c += SOZ.xg * gol(kat(x, y), t); // zarba bo'ladigan joy
        const orq = ((a.x + ox - x) * (t ? -1 : 1)) / (d + 1) - (v.k === 'yordam' ? SOZ.orb : 0); if (orq > 0) c -= SOZ.ort * orq; // orqada turgan odamga pas orqaga ketadi
      }
      for (const q of m.P) if (q.team === t && q !== p && q !== a.p && q.role !== 'dv') { const e = hyp(q.x + q.vx * 0.6 - x, q.y + q.vy * 0.6 - y); const r = q.i === siz ? SOZ.sir : SOZ.ora; if (e < r) c -= (q.i === siz ? SOZ.siw : 0.7) * (1 - e / r); }
      if (hyp(p.x + J[0] * 0.4 - v.x, p.y + J[1] * 0.4 - v.y) > 2.9) c -= SOZ.sk; // fikridan qaytish uchun yangi yo'l sezilarli yaxshi bo'lishi kerak
      if (c > bs) { bs = c; B = J; }
    };
    const ozgar = (J) => SOZ.ter * ((hyp(J[0], J[1]) > 5 ? 0.5 : 0) + (hyp(J[2], J[3]) > 5 ? 0.3 : 0) + (hyp(J[4], J[5]) > 5 ? 0.2 : 0)), yon = (n, r) => [Math.cos((n * Math.PI) / 6) * r, Math.sin((n * Math.PI) / 6) * r];
    const z = Math.min(4.6, gd * 1.6), cx = (ox / 0.95) * SOZ.erg, cy = (oy / 0.95) * SOZ.erg, ix = (gx / gd) * z, iy = (gy / gd) * z;
    kor([cx, cy, cx, cy, cx, cy], 0); kor([ix, iy, ix, iy, ix, iy], 0); if (v.J) { const J = v.kq ? [v.J[2], v.J[3], v.J[4], v.J[5], v.J[4], v.J[5]] : v.J; kor(J, ozgar(J) - SOZ.qol); }
    for (let k = 0; k < 12; k++) { const u = yon(k, tez), J = [...u, ...u, ...u]; kor(J, ozgar(J)); }
    for (let k = 0; k < SOZ.sina; k++) { const u = () => { const r = tasodif(m); return r < 0.15 ? [0, 0] : yon(tasodif(m) * 12, r < 0.5 ? 4.6 : tez); }, J = [...u(), ...u(), ...u()]; if (r2(m)) { J[4] = J[2]; J[5] = J[3]; } kor(J, ozgar(J)); }
    if (!B) B = [ix, iy, ix, iy, ix, iy]; v.J = B; v.kq = !v.kq; v.ux = B[0]; v.uy = B[1]; v.tez = hyp(B[0], B[1]) > 5; v.kn = m.t + SOZ.kn; // bitta bo'lakni oxirigacha bajaradi, keyin qayta ko'radi
    v.x = clamp(p.x + B[0] * 0.4, -L + 1, L - 1); v.y = clamp(p.y + B[1] * 0.4, -W + 0.8, W - 0.8);
  }
  const r2 = (m) => tasodif(m) < 0.5;

  // Yugurish nishoni: xaritadan raqibdan oldin yetadigan, to'p ham yeta oladigan eng xavfli joy
  function nishon(m, t, p, a, kech) {
    const s = t ? -1 : 1, E = m.xar.T[1 - t], f0 = s * p.x, C = [];
    for (let n = 0; n < NX * NY; n++) {
      const x = kx(n), y = ky(n), f = s * x; if (f < f0 + 3 || f > f0 + 13 || f < s * a.x + 1 || Math.abs(y - p.y) > 8 || f > L - 2) continue;
      const tr = vaqt(p, x, y); if (tr > 2.5) continue;
      const tb = kech + 0.35 + hyp(x - a.x, y - a.y) / 10, z = E[n] - Math.max(tr, tb); if (z < SOZ.zq) continue;
      let c = SOZ.golv * gol(n, t) + 0.018 * (f - f0) + 0.4 * clamp(z, SOZ.zq, 0.8) - 0.1 * Math.max(0, tr - tb);
      for (const q of m.P) if (q.team === t && q !== p && q !== a.p) { const w = q.vz && q.i !== m.u ? q.vz : q; if (hyp(w.x - x, w.y - y) < (q.i === m.u ? SOZ.sin : 4.5)) c -= 0.3; }
      C.push({ x, y, c, tr });
    }
    C.sort((q, w) => w.c - q.c); let best = null;
    for (const c of C.slice(0, 5)) { c.c *= 0.35 + 0.65 * S.lane(m, a.x, a.y, c.x, c.y, t, 10, false); if (!best || c.c > best.c) best = c; }
    return best;
  }
  const qoriqchi = (m, p) => { const M = m.marks[1 - p.team]; for (const k in M) if (M[k] === p.i) return m.P[k]; return S.nearestOpp(m, p.x, p.y, p.team, true).p; };
  const kormayapti = (q, p) => { const d = hyp(p.x - q.x, p.y - q.y) || 1; return ((p.x - q.x) * q.fx + (p.y - q.y) * q.fy) / d < 0.25; };

  function hujumJamoa(m, t, H, a, hol) {
    const s = t ? -1 : 1, b = m.b, siz = m.u >= 0 && m.o.bot !== 'ai' ? m.u : -1;
    const D = m.P.filter((p) => p.team === t && p.role !== 'dv' && p !== a.p && p.i !== siz);
    if (a.p && a.p.vz) a.p.vz = null; a.n0 = 0; for (const q of m.P) if (q.team !== t && q.role !== 'dv' && s * (q.x - a.x) > 0) a.n0++; // to'pli odam oldida nechta raqib qoldi
    a.och = a.n0 <= SOZ.qn && !!a.EX && s * a.EX[12] > 3; // himoya ortda qoldi, to'pli odam oldinga yuguryapti
    // tugagan yugurishlar: o'sha joydan joy vazifasiga o'tadi, nishon sakramaydi
    for (const p of D) { const v = p.vz; if (v && v.T && (m.t - v.t > v.T || (!v.kut && v.k !== 'otilish' && m.t - v.t > SOZ.tas && S.nearestOpp(m, p.x, p.y, t, true).d < 1.6 && S.lane(m, a.x, a.y, p.x, p.y, t, 9, false) < 0.25) || (hyp(v.x - p.x, v.y - p.y) < 1 && !v.kut) || (v.k === 'uzoq' && Math.abs(a.y) < 4))) { joy('kenglik', p, m, { x: v.x, y: v.y, tom: Math.sign(v.y - a.y) || 1 }); H.yT = m.t; } }
    const yord = () => D.find((p) => p.vz && p.vz.k === 'yordam');
    const bosh = () => D.filter((p) => !yuguradi(p) && !(p.vz && p.vz.k === 'yordam') && p.N > 30);

    const yugurish = (k, p, g, o) => {
      yugur(k, p, m, g, clamp(vaqt(p, g.x, g.y) + 0.4, 0.8, 2.8), o); H.yT = m.t; H.son[k] = (H.son[k] || 0) + 1;
      // shu yo'lakda turgan boshqa sherik qo'riqchisini olib chiqib ketadi
      for (const q of bosh()) { const w = qoriqchi(m, q); if (q === p || !w || hyp(w.x - g.x, w.y - g.y) > 5) continue; const y = clamp(q.y + (Math.sign(q.y - g.y) || 1) * 6, -W + 1.5, W - 1.5); if (Math.abs(y - q.y) > 3) { yugur('joyoch', q, m, { x: q.x - s * 1.5, y }, 1.4); H.son.joyoch = (H.son.joyoch || 0) + 1; } break; }
    };
    // Pas ketdi: bergan odam va uchinchi odam shu zahoti yuguradi. Shart: orqada xavfsiz yordamga boshqa odam qoladi
    if (b.kickT !== H.kickT) {
      H.kickT = b.kickT; if (H.Q) H.Q.pas++; const A = b.kicker >= 0 ? m.P[b.kicker] : null, B = b.passTo >= 0 ? m.P[b.passTo] : null;
      if (A && B && b.kind === 'pas' && A.team === t && B.team === t && b.owner < 0 && B.role !== 'dv') {
        const old = s * (B.x - A.x), yaqin = (p) => hyp(p.x - a.x, p.y - a.y) < SOZ.yk, yetadi = (p) => yaqin(p) && S.lane(m, a.x, a.y, p.x, p.y, t, 9, false) > SOZ.tay; let qol = D.length;
        if (D.includes(A) && A.N > 30 && old > -2.5 && D.some((p) => p !== A && yaqin(p))) {
          const g = nishon(m, t, A, a, a.tb + 0.1);
          if (g && g.c > SOZ.dev) {
            const yon = old < 2.5; yugurish(yon ? 'almash' : 'devor', A, g); qol--;
            if (yon) { const q = bosh().sort((c, d) => hyp(c.x - A.x, c.y - A.y) - hyp(d.x - A.x, d.y - A.y))[0]; if (q && hyp(q.x - A.x, q.y - A.y) > 3) joy('kenglik', q, m, { x: q.vz ? q.vz.x : q.x, y: q.vz ? q.vz.y : q.y, tom: Math.sign(A.y - a.y) || 1, band: true }); }
          }
        }
        if (s * B.x > -14 && qol > 1 && old > -2.5) { let q = null, bg = null; for (const p of D) { const g = p === A || yuguradi(p) || p.N < 30 || !D.some((e) => e !== p && !yuguradi(e) && yetadi(e)) ? null : nishon(m, t, p, a, a.tb + 0.2); if (g && g.c > SOZ.uch && (!bg || g.c > bg.c)) { bg = g; q = p; } } if (q) yugurish('uchinchi', q, bg); }
      }
    }
    if (H.Q && !H.Q.boldi) { // qarshi hujum boshlandi: eng orqadagi odam yordamda qoladi, qolganlari otilishga bo'sh
      H.Q.boldi = true; const q = D.slice().sort((c, d) => s * (c.x - d.x))[0]; for (const p of D) p.vz = null; if (q) joy('yordam', q, m);
    }
    // Xavfsiz yordam doim band
    if (!yord() && D.length) {
      let q = null, bc = 1e9; for (const p of D) { const g = asos(m, t, { k: 'yordam' }, p, a, hol), c = hyp(g.x - p.x, g.y - p.y) + (yuguradi(p) ? 9 : 0) - (p.role === 'orqa' ? 2 : 0) + (s * p.x > s * a.x + 3 ? 2 : 0); if (c < bc) { bc = c; q = p; } }
      joy('yordam', q, m, q.vz && !q.vz.T ? { x: q.vz.x, y: q.vz.y } : null);
    }
    { // yordamchi uzoqda qolib ketsa, yaqinroqdagi sherik shu ishni oladi
      const q = yord(), d = (p) => hyp(p.x + p.vx * 0.3 - a.x - a.vx * 0.5, p.y + p.vy * 0.3 - a.y - a.vy * 0.5); if (q && !H.Q && d(q) > SOZ.al) { let r = null, bd = d(q) - 2.5; for (const p of D) if (p !== q && !yuguradi(p) && d(p) < bd) { bd = d(p); r = p; } if (r) { const e = r.vz && r.vz.k !== 'yordam' ? r.vz.k : 'kenglik'; joy('yordam', r, m); joy(e, q, m, { uz: true }); } }
    }

    // Qarshi hujum: ikki sherik to'pdan oldinga, ikki qanotga otiladi. Uchinchisi (yordam) orqada qoladi
    if (H.Q) {
      const band = D.filter((p) => p.vz && p.vz.k === 'otilish'), u = siz >= 0 && m.P[siz].team === t && a.p !== m.P[siz] && s * (m.P[siz].x - a.x) > 0 ? m.P[siz] : null; // siz oldinda bo'lsangiz, sizning qanotingiz bo'sh qoldiriladi
      for (const p of band) { const v = p.vz; v.x = s * clamp(Math.max(s * v.x, s * a.x + OTI.yx), -L + 3, L - 4); v.T = m.t - v.t + 0.6; } // nishon to'p bilan birga oldinga suriladi, yugurish qarshi hujum tugaguncha davom etadi
      const tomlar = band.map((p) => p.vz.tom).concat(u ? [Math.sign(u.y) || 1] : []);
      for (const p of bosh().sort((c, d) => s * (d.x - c.x))) {
        if (tomlar.length >= OTI.kim) break; let tom = tomlar.length ? -tomlar[0] : Math.sign(p.y - a.y) || 1; if (!tomlar.length && Math.abs(a.y) > 5) tom = -Math.sign(a.y);
        const g = { x: s * clamp(Math.max(s * a.x + OTI.yx, s * p.x + 5), -L + 3, L - 4), y: clamp(tom * OTI.yy, -W + 2, W - 2) }; yugur('otilish', p, m, g, clamp(vaqt(p, g.x, g.y) + 0.3, 0.8, 2.6), { tom }); tomlar.push(tom); H.yT = m.t; H.son.otilish = (H.son.otilish || 0) + 1;
      }
    }
    // To'pli odam boshini ko'tardi: orqaga kirish yoki uzoq ustun
    const o = b.owner >= 0 ? m.P[b.owner] : null, n = o ? S.nearestOpp(m, o.x, o.y, t, true).d : 0;
    if (o && m.t - o.got > 0.25 && n > 1 && !D.some(yuguradi) && m.t - H.yT > (hol === 'qarshi' ? 0.2 : n > 2.5 ? SOZ.yub : SOZ.yug)) {
      if (Math.abs(a.y) > 6.5 && s * a.x > 6) { const tom = -Math.sign(a.y), g = { x: s * (L - 3), y: tom * 2.3 }; const q = bosh().filter((p) => p.y * tom > -3).sort((c, d) => hyp(c.x - g.x, c.y - g.y) - hyp(d.x - g.x, d.y - g.y))[0]; if (q && hyp(q.x - g.x, q.y - g.y) > 2.5) yugurish('uzoq', q, g, { kut: true }); }
      if (!D.some(yuguradi)) { let q = null, bg = null; for (const p of bosh()) { const g = nishon(m, t, p, a, 0.15); if (!g) continue; const w = qoriqchi(m, p); g.c += w && kormayapti(w, p) ? 0.12 : 0; if (g.c > Math.max(SOZ.orp, (hol === 'qarshi' ? 0.3 : siz >= 0 && m.P[siz].team === t ? SOZ.ors : SOZ.or) - SOZ.ork * Math.max(0, m.t - H.yT - (n > 2.5 ? SOZ.yub : SOZ.yug))) && (!bg || g.c > bg.c)) { bg = g; q = p; } } if (q) yugurish('orqaga', q, bg); }
    }
    // Qolganlar: bittasi oldinda ustun, boshqasi kenglikda
    const J = D.filter((p) => !yuguradi(p) && !(p.vz && p.vz.k === 'yordam')), us = J.find((p) => p.vz && p.vz.k === 'ustun');
    if (hol !== 'qarshi' && J.length > 1 && !us) { const q = J.sort((c, d) => s * d.x + (d.role === 'old' ? 4 : 0) - s * c.x - (c.role === 'old' ? 4 : 0))[0]; joy('ustun', q, m, q.vz ? { x: q.vz.x, y: q.vz.y } : null); }
    const K = []; for (const p of J) { if (!p.vz) joy('kenglik', p, m); if (p.vz.k === 'kenglik') K.push(p); }
    if (K.length > 1 && K[0].vz.tom && K[0].vz.tom === K[1].vz.tom) { K.sort((c, d) => c.y - d.y); K[0].vz.tom = -1; K[1].vz.tom = 1; }
    // Tayanch navbat bilan: uzoqda himoyani cho'zadi, keyin to'pga keskin chiqib keladi (v.kel) va yana qaytadi
    const u = J.find((p) => p.vz.k === 'ustun');
    if (u) {
      const v = u.vz, d = hyp(u.x - a.x - a.vx * 0.3, u.y - a.y - a.vy * 0.3); if (v.uz === undefined) v.uz = true;
      if (v.kel && (d < SOZ.kd || m.t - v.kt > 1.5)) { v.kel = false; v.uz = true; H.kT = m.t; }
      if (!v.kel && (b.owner >= 0 || a.tb < 0.35) && m.t - (H.kT || 0) > SOZ.ko && hyp(u.x - a.x, u.y - a.y) >= 9 && u.N >= 25) {
        const g = Math.atan2(a.y + a.vy * 0.6 - u.y, a.x + a.vx * 0.6 - u.x), ux = Math.cos(g) * SOZ.tz, uy = Math.sin(g) * SOZ.tz;
        if (sinab(m, t, u, [ux, uy, ux, uy, ux, uy], a, qoriqchi(m, u), RR) / SOZ.og > SOZ.kc) { v.kel = true; v.kt = m.t; v.kn = 0; v.uz = false; }
      }
    }
    for (const p of D) if (p.vz && !p.vz.T) sur(m, t, p, a, hol);
  }

  /* ---------- To'pli odamning qarori ---------- */
  // Pasning belgilari: yo'lini kim to'sadi, oxirida kim birinchi, sherik ulguradimi, burilish, bosim
  function pasBelgi(m, p, q, x, y, thr, bir) {
    const b = m.b, bx = b.x + p.vx * 0.17, by = b.y + p.vy * 0.17, dx = x - bx, dy = y - by, d = hyp(dx, dy) || 0.1, v = thr ? 7 : 9, ta = 0.17 + d / v; let yol = 1, oxir = 1;
    for (const r of m.P) { if (r.team === p.team) continue; for (let k = 1; k <= 6; k++) { const u = k / 6, z = vaqt(r, bx + dx * u, by + dy * u, 0.8) - 0.17 - (u * d) / v; if (k < 6) yol = Math.min(yol, z); else oxir = Math.min(oxir, z); } }
    const near = S.nearestOpp(m, p.x, p.y, p.team, true).d;
    return [1, clamp(yol, -0.5, 0.7), clamp(oxir, -0.6, 0.8), Math.min(0.6, Math.max(0, vaqt(q, x, y, 0.6) - ta)), S.lane(m, bx, by, x, y, p.team, 9, false), d / 10, (d * d) / 100, clamp((1.6 - near) / 1.6, 0, 1), (dx * p.fx + dy * p.fy) / d, bir ? 1 : 0, thr ? 1 : 0, hyp(p.vx, p.vy) / 5];
  }
  // To'p (x, y) da t jamoasining q odamida bo'lsa, tk soniyadan keyin vaziyat qanday
  function joyBelgi(m, t, q, x, y, tk, I) {
    const s = t ? -1 : 1, f = s * x, e = Math.min(tk, 0.5) * 0.8; let bosh = 1.2, old = 0, oxg = 0, och = 0, n = 0;
    for (const r of m.P) if (r.team !== t && r.role !== 'dv') { bosh = Math.min(bosh, vaqt(r, x, y, 0.9) - tk + 0.2); if (s * (r.x + r.vx * e) > f + 0.5) old++; }
    for (const k of m.P) {
      if (k.team !== t || k === q || k.role === 'dv') continue; const kx_ = k.x + k.vx * e, ky_ = k.y + k.vy * e, d = hyp(kx_ - x, ky_ - y); if (d < 2.5 || d > 24) continue;
      const l = S.lane(m, x, y, kx_, ky_, t, 9, false), o = clamp((S.nearestOpp(m, kx_, ky_, t, true).d - 0.8) / 2, 0, 1), g = l * (0.4 + 0.6 * o); oxg = Math.max(oxg, g * I.xgAt(m, kx_, ky_, t)); if (l * o > och) och = l * o; if (l * o > 0.5) n++;
    }
    return [1, I.xgAt(m, x, y, t), f / 22, Math.max(0, f / 22) ** 2, Math.abs(y) / 14, clamp(bosh, -0.3, 1.2), old / 4, I.clearRun(m, { s, team: t, x, y }) ? 1 : 0, oxg, och, n / 3];
  }

  // Og'irliklar matchlardan o'lchab topilgan (6 700 pas, 30 000 holat): pas yetib borishi, shu holatdan keyin 10 soniyada gol urish va gol yeyish ehtimoli
  const PAS = [0.82, 4.18, -0.04, -4.57, 0.97, 0.04, -0.2, -2.6, 0.02, -0.25, -0.22, 0.22], GOLU = [-2.62, 1.68, 2.23, -1.23, -0.4, 0.1, -0.07, 0.28, 0.59, 0.12, -0.22], GOLY = [-3.63, 0.78, -2.49, -0.41, -0.09, -0.13, -0.58, -0.3, 0.52, -0.52, 0.5];
  const ehtimol = (w, F) => { let z = 0; for (let i = 0; i < w.length; i++) z += w[i] * F[i]; return 1 / (1 + Math.exp(-z)); };
  const qiymat = (F) => ehtimol(GOLU, F) - ehtimol(GOLY, F); // holat qanchalik foydali
  const yoqot = (f) => 0.03 + 0.11 / (1 + Math.exp(0.16 * (f + 6))); // to'p shu joyda yo'qolsa, qancha xavf
  // Olib yurish yo'nalishi: darvoza tomondagi eng bo'sh yo'l. Oldingi yo'nalishi sezilarli yomonlashmasa, o'shanda qoladi
  function yonal(m, p, I, wy) {
    const g = Math.atan2(-p.y, p.s * L - p.x), oldi = m.t - p.got > 0.2 && p.dir !== undefined ? p.dir : null; let sc = -9, a = g;
    const kor = (c, off, q) => { const cx = Math.cos(c), cy = Math.sin(c); if (Math.abs(p.x + cx * 4.5) > L - 0.8 || Math.abs(p.y + cy * 4.5) > W - 0.8) return; let bo = 4; for (const r of m.P) { if (r.team === p.team) continue; const u = clamp((r.x - p.x) * cx + (r.y - p.y) * cy, 0, 4.5); bo = Math.min(bo, hyp(r.x - p.x - cx * u, r.y - p.y - cy * u)); } const e = bo / 4 - Math.abs(off) / 4.54 + q; if (e > sc) { sc = e; a = c; B0 = bo; } }; let B0 = 0;
    if (I) for (const o of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.8]) { // qaysi tomonga yursa, sheriklariga yo'l ham ochiladi
      const c = g + o, x = p.x + Math.cos(c) * 1.8, y = p.y + Math.sin(c) * 1.8; if (Math.abs(x) > L - 0.8 || Math.abs(y) > W - 0.8) continue; const F = joyBelgi(m, p.team, p, x, y, 0.4, I); kor(c, o, wy * F[9]);
    } else for (const o of [0, 0.49, -0.49, 1.01, -1.01, 1.66, -1.66, 2.62]) kor(g + o, o, 0); if (oldi !== null) kor(oldi, Math.atan2(Math.sin(oldi - g), Math.cos(oldi - g)), SOZ.yq);
    return { a, sc: B0 / 4 };
  }
  // Oldinga yo'l qanchalik bo'sh (0..1): darvoza tomondagi eng yaqin raqib 3 m da bo'lsa 0, 9 m da 1
  const oldiOchiq = (m, p) => { let d = 9; for (const r of m.P) if (r.team !== p.team && r.role !== 'dv' && p.s * (r.x - p.x) > -0.5 && Math.abs(r.y - p.y) < 5) d = Math.min(d, hyp(r.x - p.x, r.y - p.y)); return clamp((d - 3) / 6, 0, 1); };
  // Hamma yo'lni solishtiradi: zarba, har sherikka uch xil pas (oyog'iga, oldiga, uzoqroq oldiga), olib yurish. Birligi: gol ehtimoli
  function tanlov(m, p, I, bir) {
    const s = p.s, t = p.team, dv = p.role === 'dv', near = S.nearestOpp(m, p.x, p.y, t, true).d, hold = m.t - p.got, f = s * p.x, rd = t === 1 ? m.o.rd : 1, sh = () => (m.rnd() - 0.5) * SOZ.shov * [1.6, 1, 0.6][rd] * (near < 1.4 ? 1.4 : 1), Y = I.YORDAM, dif = m.o.diff, tk = m.tk[t], Q = !dv && qarshida(m, t), ochq = Q ? oldiOchiq(m, p) : 0;
    const olgan = m.lastPass && m.lastPass.to === p.i && m.t - m.lastPass.t < 2 ? m.lastPass.from : -1, xg = dv ? 0 : I.xgAt(m, p.x, p.y, t), yorib = !dv && I.clearRun(m, p), B = { k: 'yur', u: -9 }, siz = m.u >= 0 && t === 0 ? m.u : -1, sorov = siz >= 0 && m.req && m.t - m.req.t < S.sorovT(m), kut = siz >= 0 && m.o.tabiiy && m.o.kutPas !== false; // kut: sizga pas faqat turgan joyingizga yo'l ochiq bo'lsa beriladi (sim.js bilan bir xil qoida)
    const quruq = siz >= 0 ? Y.DRY[dif] * clamp((m.t - (m.us.touches ? m.us.touchTimes[m.us.touches - 1] : 0) - 8) / 14, 0, 1) : 0; let men = null;
    if (!dv) {
      const d = yonal(m, p, SOZ.yoch > 0 && !yorib ? I : null, Q ? OTI.yoch : SOZ.yoch); B.dir = d.a; const cx = Math.cos(d.a), cy = Math.sin(d.a), q = { x: clamp(p.x + cx * 2.5, -L + 1, L - 1), y: clamp(p.y + cy * 2.5, -W + 1, W - 1) };
      let yq = near; for (const r of m.P) if (r.team !== t && r.role !== 'dv') yq = Math.min(yq, hyp(r.x + r.vx * 0.4 - p.x - cx * 1.4, r.y + r.vy * 0.4 - p.y - cy * 1.4)); // yarim soniyadan keyin kim yaqin bo'ladi
      B.u = qiymat(joyBelgi(m, t, p, q.x, q.y, 0.5, I)) - SOZ.yb * clamp((SOZ.yr - yq) / 1.2, 0, 1) - SOZ.yh * Math.max(0, hold - 0.6) + SOZ.yo * (d.sc - 0.6) - SOZ.burl * (1 - cx * p.fx - cy * p.fy) * (hold < 0.6 ? 1 : 0.4) + (Q ? OTI.yur * s * cx * ochq : 0) + (tk ? ((tk.yur || 0) + (tk.otil && m.t - m.transT < tk.otil && s * cx > 0.5 ? tk.otb : 0)) * 0.1 : 0) + sh();
      const uz = SOZ.zk * xg + sh(); if (xg > SOZ.zmin && uz > B.u) { B.k = 'zarba'; B.u = uz; }
      if (yorib && !bir) { const dg = hyp(s * L - p.x, p.y); if (dg < SOZ.dgz || (near < 1.2 && xg > SOZ.yxg)) { B.k = 'zarba'; B.u = 1; } else { B.k = 'yur'; B.u = 0.5; B.dir = Math.atan2(-p.y * (dg > 11 ? 0.75 : 0.95), s * L - p.x); } } // yakkama-yakka: o'zi yorib kiradi va uradi
      if (yorib && bir && xg > 0.25) { B.k = 'zarba'; B.u = 1; }
    }
    for (const q of m.P) {
      if (q.team !== t || q === p) continue; if (q.role === 'dv' && (near > 2 || f > 2 || bir)) continue;
      const isU = q.i === siz, thrU = isU && sorov && m.req.through, l0 = kut && isU ? S.lane(m, p.x, p.y, q.x, q.y, t, 9, true) : 1, yop = l0 <= 0.5 && !thrU, sp = hyp(q.vx, q.vy), otl = Q && s * q.vx > 3 && !isU, n = q.role !== 'dv' && sp > 2.2 ? 3 : 1;
      for (let k = otl ? 1 : 0; k < n; k++) { // qarshi hujumda yugurayotgan sherikka to'p oyog'iga emas, oldiga beriladi
        const L0 = I.leadPoint(m, p, q); let x = L0.x, y = L0.y, thr = false; if (k || thrU) { const e = thrU ? 6.5 : sp * 0.45 + (k === 1 ? (otl ? OTI.o1 : 1.5) : otl ? OTI.o2 : 3.5), ux = sp > 1.5 ? q.vx / sp : s, uy = sp > 1.5 ? q.vy / sp : 0; x = clamp(q.x + ux * e, -L + 1.2, L - 1.2); y = clamp(q.y + uy * e, -W + 1.2, W - 1.2); thr = true; }
        const d = hyp(x - p.x, y - p.y); if (d < 2.5 || d > 28) continue;
        const F = pasBelgi(m, p, q, x, y, thr, bir), P = ehtimol(PAS, F); if (yop) { if (!men || P > men.P) men = { P, och: F[2], yop }; continue; }
        const H = joyBelgi(m, t, q, x, y, 0.17 + d / (thr ? 7 : 9), I), V = q.role === 'dv' ? 0.01 : qiymat(H), old = (s * (x - p.x)) / d;
        let u = P * (V + SOZ.pb + (bir ? SOZ.bb + SOZ.bbq * clamp((2.8 - near) / 1.4, 0, 1) : 0)) - (1 - P) * (yoqot(s * (p.x + x) / 2) + SOZ.xato) - (old < -0.35 ? SOZ.orq2 : 0) + sh() * 0.6 + (q.i === olgan && old > 0.2 && s * q.vx > 2.5 ? SOZ.dvb : 0) + (tk && tk.prog ? tk.prog * 0.1 * old : 0) + (Q ? (old > 0 ? OTI.old * old : OTI.orq * old) - OTI.yon * clamp(1 - Math.abs(old) / 0.6, 0, 1) - OTI.kut * ochq : 0); const top = clamp((V - 0.05) * SOZ.pv, 0, 0.2) + (isU ? Math.max(0.14 * quruq, sorov ? 0.18 + Y.REQGATE[dif] : 0) : 0); // joyi xavfli bo'lsa, ishonch kamroq bo'lsa ham beradi
        if (yorib && !dv) { const so = isU && sorov; if (!(P > (so ? 0.7 : 0.85) && s * x > f - 0.5 && H[1] > Math.max(so ? 0.2 : 0.32, xg * (so ? 1.2 : 1.8)))) continue; u += 1; } // yakkama-yakka: faqat darvoza oldida ancha yaxshi turgan sherikka, so'rasangiz sizga sal yaxshiroq joy ham yetadi
        else if (isU) {
          if (!sorov && s * x < f - 1 && (xg > 0.1 || (f > 2 && near > 1.2))) continue; // so'ramagan bo'lsangiz, zarba joyidan yoki bosim yo'q paytda sizga orqaga pas bermaydi
          const g = (0.6 + (0.8 * m.o.rel) / 100) * m.o.hero * m.att * (sorov ? Y.REQK[dif] : 1) * (1 + 0.6 * quruq); u += SOZ.sizB * (g - 1) * clamp((P - 0.45) / 0.3, 0, 1) + (sorov ? SOZ.sorB * (kut && m.req.yop ? 2 : 1) * clamp((P - 0.35) / 0.3, 0, 1) : 0); if (!men || P > men.P) men = { P, och: F[2] };
        } else if (sorov && near > 1.3 && !(kut && m.t - m.req.t > 1.6)) u -= (kut ? 0.4 : Y.REQWAIT[dif]) * 0.15; // so'raganingizdan keyin ochilishingizni biroz kutadi
        if (P < (near < 1.3 ? SOZ.pmb : SOZ.pm) - top) continue;
        if (P > 0.75) B.bor = true; // ishonchli pas bor: o'z yarmida bosim ostida fint qilib o'tirmaydi
        if (u > B.u) { B.u = u; B.k = 'pas'; B.q = q; B.x = x; B.y = y; B.thr = thr; B.P = P; B.lo = false; }
      }
      if (!dv && !bir && q.role !== 'dv' && !(kut && isU && !thrU)) { const L0 = I.leadPoint(m, p, q), P = SOZ.lp; if (S.lane(m, p.x, p.y, L0.x, L0.y, t, 9, isU) < 0.45 && S.nearestOpp(m, L0.x, L0.y, t, true).d > 2.2 && I.loftOk(m, p, L0.x, L0.y)) { const u = P * (qiymat(joyBelgi(m, t, q, L0.x, L0.y, 1.1, I)) + SOZ.pb) - (1 - P) * (yoqot(s * L0.x) + SOZ.xato) + (tk && tk.uz ? tk.uz * 0.2 : 0) + sh() * 0.6; if (u > B.u && !yorib) { B.u = u; B.k = 'pas'; B.q = q; B.x = L0.x; B.y = L0.y; B.thr = false; B.P = P; B.lo = true; } } }
    }
    B.yorib = yorib; B.men = men; return B;
  }
  const xatoli = (m, p, n) => (m.rnd() + m.rnd() + m.rnd() - 1.5) * 2 * (p.k ? clamp(1.6 - p.k[n] / 100, 0.6, 1.4) : 1); // taxminan normal, ko'nikmasi yaxshi odamda kichikroq
  function bajar(m, p, B, I) { // tanlangan ishni oyoqqa topshiradi. To'pni to'xtatmay tepsa, aniqligi pastroq
    p.qr = B; B.t = m.t; const bir = B.bir = !!p.qab;
    if (B.k === 'zarba') { const g = m.P[p.team ? 0 : 5], side = g.y > 0.25 ? -1 : g.y < -0.25 ? 1 : m.rnd() < 0.5 ? -1 : 1, ty = side * (1.15 + m.rnd() * 0.5) + (bir ? SOZ.bxz * xatoli(m, p, 'zarba') : 0), pw = 0.45 + m.rnd() * 0.4; return I.windup(m, p, I.WIND.zarba, 'zarba', p.s * L, ty, pw, () => I.shoot(m, p, ty, pw)); }
    const { q, thr, lo } = B; let { x, y } = B; if (bir) { const e = SOZ.bxp * hyp(x - p.x, y - p.y); x += e * xatoli(m, p, 'pas'); y += e * xatoli(m, p, 'pas'); }
    const ok = I.windup(m, p, lo ? I.WIND.osh : I.WIND.pas, 'pas', x, y, 0, (T) => (lo ? I.loftTo : I.passTo)(m, p, clamp(x + (thr ? 0 : q.vx * T), -L + 1, L - 1), clamp(y + (thr ? 0 : q.vy * T), -W + 1, W - 1), q.i, thr), lo);
    if (ok && q.i === m.u) { if (!lo && !(m.req && m.req.through) && m.prep && m.o.tabiiy && m.o.kutPas !== false) m.prep.kim = q.i; I.say(m, p, 'Ol!'); m.ev.push({ k: 'sizga' }); } return ok;
  }
  function javob(m, p, B, I) { // to'p so'ralgan bo'lsa, sherik javob beradi
    if (!m.req || m.req.ans || p.team !== 0 || m.u < 0) return; m.req.ans = true; const kut = m.o.tabiiy && m.o.kutPas !== false, yop = !B.men || B.men.och < 0.1; m.req.yop = !!(B.men && B.men.yop); if (B.k === 'pas' && B.q.i === m.u) return;
    I.say(m, p, m.o.diff === 0 && B.k !== 'zarba' ? 'Ochil!' : kut && m.req.yop ? "Yo'l yopiq!" : yop ? 'Yopiqsan!' : B.men.P < 0.5 ? "Yo'l yopiq!" : B.k === 'zarba' ? 'Zarba!' : 'Kut!'); if (m.o.diff > 0 && yop) m.att = Math.max(0.7, m.att - 0.08);
  }

  /* ---------- Himoya ---------- */
  /* To'rt vazifa: bosadi (to'pli odamni siqib boradi), qoplaydi (bosuvchining ortida, u aldansa chiqadi), tosadi (yaqin xavfli sherikka pas yo'lida),
     muvozanat (eng chuqur yoki uzoq tomondagi odam, darvoza tomonda). To'rtinchi raqib, odatda to'p ortidagi yordamchi, ataylab ochiq qoladi.
     Vazifalar har 0,2 soniyada, kim qayerga tez yetishiga qarab taqsimlanadi. Bosuvchi aldansa, hammasi bir payt siljiydi.
     Chiziq yonidagi qisuv (m.yon) sim.js dagi qoida bilan ishlaydi */
  const HIM = {
    // bosuvchi: masofa, yolg'iz qolganda qo'shimcha masofa, chetga haydash burchagi
    bo: 1.45, bt: 0.13, by: 0.7, bi: 0.28, bv: 0.22, old: 0.35,
    // tashlanish belgilari (soniyadagi ehtimol): belgisiz, to'p oyoqdan uzildi, orqasi bilan qabul qildi, orqasi bilan turibdi, uzoq kutdi (orqasi yopiq), darvozaga yaqin, ustiga yugurdi
    h0: 0.08, huz: 1.2, hqa: 0.35, hor: 0.5, hsa: 1.2, hxa: 1.2, hto: 1.6, uz0: 0.62, yst: 1.6, xr: 8,
    // qoplovchi: to'pdan masofa, darvozaga yaqin bo'lsa ulushi, xavfli odam tomonga siljish
    qo: 5.6, qu: 0.55, qs: 0.3,
    // yo'l to'suvchi: odamdan to'p tomonga (masofaning ulushi, eng kam, eng ko'p), darvoza tomonga
    tk: 0.28, t0: 1.2, t1: 3.5, th: 1.1, tcb: 0.8,
    // muvozanat: odamdan darvoza tomonga (asos, uzoqlashgan sari qo'shimcha, eng kam, eng ko'p), to'p tomonga, markazga siljish; to'pdan kamida shuncha chuqur
    m0: 1.8, mk: 0.28, mm: 1.6, mx: 4.5, mt: 1, my: 0.25, tch: 2.5, ych: 6,
    // taqsimlash: kechikish narxi, vazifasida qolish, aldangan yoki ortda qolgan bosuvchi
    wb: 2.2, wq: 1, wt: 1, wm: 1.2, qol: 0.35, ald: 3.5, ort: 1.5, tez: 4.8, kx: 2,
  };
  const PERM4 = (() => { const R = [], f = (a, q) => { if (!q.length) R.push(a); q.forEach((x, i) => f([...a, x], q.filter((_, j) => j !== i))); }; f([], [0, 1, 2, 3]); return R; })();
  const iz = (m, a) => (a.i === m.u && m.trailU && m.trailU.length ? m.trailU[0] : a); // sizning harakatingizga biroz kech javob beradi
  // Bosuvchi ortda qoldimi: yiqildi, tashlanib adashdi yoki to'p undan darvozaga yaqinroq
  function ortda(m, p) {
    const b = m.b, gx = -p.s * L - b.x, gd = hyp(gx, b.y) || 1, dx = p.x - b.x, dy = p.y - b.y; return p.stun > 0.15 || !!p.sk || ((dx * gx - dy * b.y) / gd < -0.3 && hyp(dx, dy) > 0.9);
  }
  // Vazifaning joyi. Z: jamoaning himoya holati, k: vazifa
  function joyH(m, t, Z, k) {
    const sA = t ? 1 : -1, gx = sA * L, b = m.b, o = Z.a, bx = Z.tb > 0 ? Z.x : clamp(b.x + o.vx * HIM.old, -L + 1, L - 1), by = Z.tb > 0 ? Z.y : clamp(b.y + o.vy * HIM.old, -W + 1, W - 1), gd = hyp(gx - bx, by) || 1, nx = (gx - bx) / gd, ny = -by / gd, tk = m.tk[t]; let x, y;
    if (k === 'bosadi') { let r = 1.5; if (tk && tk.kut !== undefined && -sA * bx > tk.kut) r = Math.min(gd - 3, (-sA * bx - tk.kut + 1) / Math.max(0.2, sA * nx)); x = bx + nx * r; y = by + ny * r; }
    else if (k === 'qoplaydi') {
      const r = Math.min(HIM.qo, gd * HIM.qu); x = bx + nx * r; y = by + ny * r; const a = Z.tos || Z.muv; if (a) { const ex = a.x - x, ey = a.y - y, e = hyp(ex, ey) || 1, w = Math.min(1.5, e * HIM.qs); x += (ex / e) * w * 0.5; y += (ey / e) * w; }
    } else {
      const a0 = k === 'tosadi' ? Z.tos : Z.muv; if (!a0) return { x: gx - sA * 6, y: 0 }; const a1 = iz(m, a0), ol = HIM.old * 0.7 * clamp((hyp(gx - a1.x, a1.y) - 3) / 10, 0, 1), a = { x: a1.x + a0.vx * ol, y: a1.y + a0.vy * ol }, // darvoza yaqinida oldindan yugurmaydi, odamning o'zida qoladi
        bd = hyp(bx - a.x, by - a.y) || 1, ad = hyp(gx - a.x, a.y) || 1, ux = (bx - a.x) / bd, uy = (by - a.y) / bd, vx = (gx - a.x) / ad, vy = -a.y / ad, yop = (tk && tk.yop) || 1;
      if (k === 'tosadi') { const e = clamp(bd * HIM.tk, HIM.t0, HIM.t1) * yop, h = HIM.th * yop; x = a.x + ux * e + vx * h; y = a.y + uy * e + vy * h; if (sA * x < sA * bx + HIM.tcb) x = bx + sA * HIM.tcb; }
      else { const h = clamp(HIM.m0 + HIM.mk * (bd - 6), HIM.mm, HIM.mx) * yop * clamp(ad / 15, 0.3, 1); // darvoza yaqinida odamga yopishadi
        x = a.x + vx * h + ux * HIM.mt; y = (a.y + vy * h + uy * HIM.mt) * (1 - HIM.my * clamp((bd - 8) / 10, 0, 1)); if (sA * x < sA * bx + HIM.tch) x = bx + sA * HIM.tch; }
    }
    if (tk && tk.past && k !== 'bosadi') { const e = tk.past * clamp((hyp(gx - x, y) - 7) / 8, 0, 1); x += (gx - x) * e; y *= 1 - 0.55 * e; } // chuqur turadigan jamoa
    return { x: clamp(x, -L + 0.8, L - 0.8), y: clamp(y, -W + 0.6, W - 0.6) };
  }
  const HV = ['bosadi', 'qoplaydi', 'tosadi', 'muvozanat'];
  function himoyaJamoa(m, t) {
    const Z = (m.hmy || (m.hmy = [null, null]))[t] || (m.hmy[t] = { rol: {}, ald: -9 }), A = 1 - t, sA = t ? 1 : -1, b = m.b, a = markaz(m, A), car = b.owner >= 0 && m.P[b.owner].team === A ? m.P[b.owner] : null, tk = m.tk[t];
    if (!a.p || a.p.role === 'dv' || (car && car.held)) { Z.rol = {}; return; }
    Z.x = a.x; Z.y = a.y; Z.tb = car ? 0 : a.tb || 0.01; Z.a = a.p;
    const siz = t === 0 && m.u >= 0 && m.o.bot !== 'ai' ? m.u : -1, def = m.P.filter((p) => p.team === t && p.role !== 'dv' && !(tk && tk.qol && p.role === 'old' && -sA * b.x > tk.qol));
    // eng xavfli ikki sherik: darvozaga yaqin, oldinda, yugurib kirayotgan
    const fa = sA * a.x, O = m.P.filter((q) => q.team === A && q.role !== 'dv' && q !== a.p).map((q) => { const x = q.x + q.vx * 0.5, y = q.y + q.vy * 0.5, d = hyp(x - a.x, y - a.y); return { q, d, c: 1.5 * gol(kat(x, y), A) + 0.25 * clamp((sA * x - fa) / 10, -1, 1) + 0.25 * clamp((sA * q.vx) / 6, 0, 1) + 0.15 * clamp((14 - d) / 10, 0, 1) + (q === Z.tos || q === Z.muv ? 0.12 : 0) }; }).sort((c, d) => d.c - c.c).slice(0, 2);
    if (O.length > 1 && O[0].d - (O[0].q === Z.tos ? 1.5 : 0) > O[1].d - (O[1].q === Z.tos ? 1.5 : 0)) O.reverse(); Z.tos = O[0] ? O[0].q : null; Z.muv = O[1] ? O[1].q : null;
    if (m.yon[t]) { // chiziq yonidagi qisuv: ikki kishi to'pda, uchinchisi eng yaqin sherikda. To'rtinchisi: to'p darvozaga yaqin bo'lsa eng xavfli odamda (ko'pincha uzoq ustun), aks holda keyingi yaqin sherikda
      Z.rol = {}; const P = def.filter((p) => p.i !== m.press[t] && p.i !== m.bos2[t]).slice(0, 2), T = m.P.filter((q) => q.team === A && q.role !== 'dv' && q !== a.p).sort((c, d) => hyp(c.x - b.x, c.y - b.y) - hyp(d.x - b.x, d.y - b.y)), chuq = fa > HIM.ych; if (!P.length || T.length < 2) return;
      if (chuq) { const w = O.find((c) => c.q !== T[0]); T[1] = w ? w.q : T[1]; } const D = (p, q) => hyp(p.x - q.x, p.y - q.y) - (m.marks[t][p.i] === q.i ? 2 : 0), tog = P.length < 2 || D(P[0], T[0]) + D(P[1], T[1]) <= D(P[0], T[1]) + D(P[1], T[0]), mk = {};
      mk[P[0].i] = T[tog ? 0 : 1].i; if (P[1]) mk[P[1].i] = T[tog ? 1 : 0].i; m.marks[t] = mk; m.bal[t] = chuq ? (tog ? (P[1] ? P[1].i : -1) : P[0].i) : -1; return;
    }
    const kech = HIM.kx * (t === 1 ? [0.4, 0.15, 0.05][m.o.rd] : 0.12), eski = m.P.find((p) => Z.rol[p.i] === 'bosadi'); if (car && eski && ortda(m, eski)) { if (Z.kim !== eski.i) { Z.kim = eski.i; Z.ald = m.t; } } else Z.kim = -1;
    if (Z.kim >= 0 && m.t - Z.ald < kech) return; // qoplovchi buni sal kechroq payqaydi
    // siz o'z vazifangizni qilyapsizmi: yo'q bo'lsa, sheriklar bosish va qoplashni o'zlari oladi
    const V = def.length > 3 ? HV : def.length === 3 ? ['bosadi', 'qoplaydi', 'muvozanat'] : ['bosadi', 'qoplaydi'], J = {}; for (const k of V) J[k] = joyH(m, t, Z, k);
    const narx = (p, k) => {
      const g = J[k], w = k === 'bosadi' ? HIM.wb : k === 'qoplaydi' ? HIM.wq : k === 'tosadi' ? HIM.wt : HIM.wm; let c = vaqt(p, g.x, g.y);
      if (k === 'bosadi' && car) { if (ortda(m, p)) c += HIM.ald; else if (sA * p.x < sA * b.x) c += HIM.ort * 0.3; }
      return w * c - (Z.rol[p.i] === k ? (p.i === siz ? 2 : 1) * HIM.qol : 0);
    };
    const NAR = def.map((p) => HV.map((k) => (J[k] ? narx(p, k) : 0))); // har odam va vazifa uchun narx bir marta hisoblanadi
    const taqsim = (P, V) => { let bc = 1e9, B = null; const ni = P.map((p) => def.indexOf(p)), vi = V.map((k) => HV.indexOf(k)); for (const pm of PERM4) { let c = 0, ok = true; const R = {}; for (let i = 0; i < P.length; i++) { const k = V[pm[i]]; if (!k) { if (P.length > V.length) continue; ok = false; break; } c += NAR[ni[i]][vi[pm[i]]]; R[P[i].i] = k; } if (!ok || (P.length < 4 && pm.slice(P.length).some((x) => x < P.length))) continue; if (c < bc) { bc = c; B = R; } } return B || {}; };
    let R = taqsim(def, V);
    if (siz >= 0 && R[siz]) {
      const u = m.P[siz], k = R[siz], g = k === 'bosadi' ? { x: a.x, y: a.y } : J[k], dx = g.x - u.x, dy = g.y - u.y, d = hyp(dx, dy); Z.siz = k;
      if (d > (k === 'bosadi' ? 3.5 : 5) && (dx * u.vx + dy * u.vy) / (d || 1) < 2) { const P = def.filter((p) => p !== u); R = taqsim(P, ['bosadi', 'qoplaydi', 'muvozanat'].slice(0, P.length)); R[siz] = undefined; }
    }
    Z.qay = !!car && m.transT > 0 && m.t - m.transT < OTI.Tq && -sA * b.x > OTI.qx; let b2 = null; // to'p hozirgina oldinda yo'qotildi: ikki kishi darrov siqadi, qolganlari darvoza tomonga qaytadi
    if (Z.qay) {
      const e = (p) => hyp(p.x + p.vx * 0.3 - b.x, p.y + p.vy * 0.3 - b.y), S1 = def.filter((p) => p.i !== siz && R[p.i] !== 'bosadi').sort((c, d) => e(c) - e(d)); b2 = S1.length > 1 && e(S1[0]) < OTI.qd ? S1[0] : null;
      if (b2) { const bk = Object.keys(R).find((i) => R[i] === 'bosadi'), sr = siz >= 0 ? R[siz] : undefined, P = S1.slice(1), N = taqsim(P, ['qoplaydi', 'muvozanat'].filter((k) => k !== sr)); if (bk !== undefined) N[bk] = 'bosadi'; if (sr) N[siz] = sr; R = N; }
    }
    Z.rol = R; const bi = def.find((p) => R[p.i] === 'bosadi'), qo = def.find((p) => R[p.i] === 'qoplaydi'), ti = def.find((p) => R[p.i] === 'tosadi'), mu = def.find((p) => R[p.i] === 'muvozanat'); Z.qop = qo || null;
    m.press[t] = car && bi && !(tk && tk.kut !== undefined && -sA * b.x > tk.kut) ? bi.i : -1; if (b2) m.bos2[t] = b2.i; else if (!(tk && tk.ikki)) m.bos2[t] = -1;
    const mk = {}; if (ti && Z.tos) mk[ti.i] = Z.tos.i; if (mu && Z.muv) mk[mu.i] = Z.muv.i; m.marks[t] = mk;
    if (siz >= 0 && b.owner !== siz && m.zone && m.zone.kind !== 'boshtop') { const k = Z.siz; if (k === 'bosadi' && car) m.zone = { x: b.x, y: b.y, kind: 'bosim' }; else { const g = joyH(m, t, Z, k); m.zone = { x: g.x, y: g.y, kind: 'ushla', qop: k === 'qoplaydi', man: k === 'tosadi' && Z.tos ? Z.tos.i : k === 'muvozanat' && Z.muv ? Z.muv.i : -1 }; } }
  }
  // Bosuvchi: masofa saqlab siqib boradi, chetga haydaydi. To'pga faqat belgi bo'lganda tashlanadi
  function bosish(m, p, o, dt, Z, I) {
    const b = m.b, gx = -p.s * L, gd = Math.max(0.1, hyp(gx - b.x, b.y)), nx = (gx - b.x) / gd, ny = -b.y / gd, dx = p.x - b.x, dy = p.y - b.y, d = hyp(dx, dy), gap = hyp(o.x - b.x, o.y - b.y), sp = hyp(o.vx, o.vy), old = (dx * nx + dy * ny) / (d || 1), xavf = clamp((HIM.xr - gd) / 4, 0, 1), q = Z.qop, yop = !!q && hyp(q.x - b.x, q.y - b.y) < 6.5 && (q.x - b.x) * nx + (q.y - b.y) * ny > 0.5; // yop: ortida qoplovchi bor
    let ux = nx, uy = ny - Math.sign(b.y) * HIM.bi * clamp((Math.abs(b.y) - 1.5) / 2, 0, 1) * (1 - xavf) * (m.yon[p.team] ? 0.5 : 1); const ul = hyp(ux, uy) || 1; ux /= ul; uy /= ul;
    const uz = clamp((d - 2) / 2, 0, 1), old2 = HIM.bv + (clamp(d / 9, HIM.bv, 0.9) - HIM.bv) * uz; // uzoqdan kelayotganda to'pli odam boradigan joyga chiqadi, yolg'iz bo'lsa kattaroq masofada to'xtaydi
    const off = old > 0 || d > 3 ? (HIM.bo + HIM.bt * sp + (yop ? 0 : HIM.by)) * (1 - 0.4 * xavf) : 0.35;
    I.goTo(p, b.x + ux * off + o.vx * old2, b.y + uy * off + o.vy * old2, d > 2.4 || old < 0, 0.1);
    p.jk = d < 2.5 && old > 0.2 ? p.jk + dt : Math.max(0, p.jk - 2 * dt); if (p.tackT > 0 || p.hm) return;
    const kuch = (p.team === 1 ? [0.6, 1, 1.5][m.o.rd] : 1) * ((m.tk[p.team] && m.tk[p.team].tash) || 1);
    if (d < 1.6) {
      const qr = o.fx * nx + o.fy * ny, yangi = m.t - o.got < 0.4; // qr: to'pli odam darvozaga qarab turibdimi
      const yol = yop || m.yon[p.team] || Z.qay ? 1 : 0.3; // ortida qoplovchi bo'lmasa, shoshmaydi
      const r = HIM.h0 * yol + HIM.huz * clamp((gap - HIM.uz0) / 0.4, 0, 1) + yol * (yangi ? HIM.hqa * (qr < -0.2 ? 1 : 0.3) : 0) + (qr < -0.4 ? HIM.hor : 0) + HIM.hsa * yol * clamp((p.jk - 1.2) / 1.5, 0, 1) + HIM.hxa * xavf + (sp > 3 ? HIM.hto * (m.yon[p.team] ? HIM.yst : yol) * clamp((o.vx * dx + o.vy * dy) / (sp * (d || 1)) - 0.5, 0, 0.5) * 2 : 0);
      if (m.rnd() < r * kuch * dt) I.hamla(m, p);
    } else if (d < 2 && hyp(p.vx, p.vy) > 4.6 && sp > 3.4 && old < 0.5 && m.rnd() < 1.1 * dt) I.tackle(m, p, false);
  }

  const YANGI = {
    himoya(m, p, o, dt, I) {
      const t = p.team, Z = m.hmy && m.hmy[t], k = Z && Z.rol[p.i]; if (Z && m.yon[t] && m.press[t] === p.i && o && o.team !== t && !o.held) { p.ish = 'bosadi'; bosish(m, p, o, dt, Z, I); return true; } if (!k || m.yon[t] || (o && (o.team === t || o.held)) || (m.bos2[t] === p.i && o)) return false;
      p.ish = k; const bos = k !== 'bosadi' && Z.kim < 0 ? m.P.find((q) => Z.rol[q.i] === 'bosadi') : null; if (bos && o && ortda(m, bos)) m.brainT = 0; // aldandi: vazifalar darrov qayta bo'linadi
      if (k === 'bosadi' && o && o === Z.a && m.press[t] === p.i) { bosish(m, p, o, dt, Z, I); return true; }
      const g = joyH(m, t, Z, k), dx = g.x - p.x, dy = g.y - p.y, d = hyp(dx, dy), q = k === 'tosadi' ? Z.tos : k === 'muvozanat' ? Z.muv : Z.a, v = q && d > 0.6 ? (q.vx * dx + q.vy * dy) / d : 0; // v: nishonning o'zi qanchalik tez uzoqlashyapti
      I.goTo(p, g.x, g.y, d > (k === 'bosadi' ? 1.5 : 2.4) || v + d > HIM.tez || (d > 1 && (p.x - m.b.x) * (t ? 1 : -1) < 0.5)); return true;
    },
    ega(m, p, dt, I) {
      const rd = p.team === 1 ? m.o.rd : 1;
      if (p.aqG !== p.got) { // to'p endi keldi: qaror u kelguncha tayyor bo'lgan bo'lishi mumkin
        p.aqG = p.got; p.bor = true; p.think = (qarshida(m, p.team) ? OTI.t0 : SOZ.t0) + m.rnd() * SOZ.t1 + [0.2, 0, -0.08][rd];
        if (p.qab && m.b.z < 0.6 && m.rnd() < [0.5, 0.8, 0.95][rd]) { const B = tanlov(m, p, I, true); if (B.k !== 'yur' && (B.k !== 'pas' || B.P > SOZ.bp) && bajar(m, p, B, I)) { javob(m, p, B, I); p.think = 0.3; return true; } }
      }
      if ((p.think -= dt) <= 0) { const B = tanlov(m, p, I, false); javob(m, p, B, I); p.brk = B.yorib; p.bor = !!B.bor && p.s * p.x < SOZ.fnt; if (B.dir !== undefined) p.dir = B.dir; p.think = 0.13 + m.rnd() * 0.07; if (B.k !== 'yur') { if (bajar(m, p, B, I)) return true; p.think = 0.05; } } // to'p hali oyoqdan uzoq: kelishi bilan tepadi
      const a = p.dir === undefined ? Math.atan2(-p.y, p.s * L - p.x) : p.dir, o = S.nearestOpp(m, p.x, p.y, p.team, true); p.dx = Math.cos(a); p.dy = Math.sin(a);
      p.run = p.brk ? p.N > 12 && p.s * p.x < 12.5 : o.d > 2.2 && p.N > 35 && p.s * p.x < 14 && m.t - m.transT < 4;
      const Q = qarshida(m, p.team); if (Q && !p.brk) p.run = o.d > OTI.bosh && p.N > 20 && p.s * p.x < 14;
      if (!p.run && !Q && SOZ.yus < 1 && o.d > 2 && m.t - m.transT > 2 && p.s * p.x < 12) { p.dx *= SOZ.yus; p.dy *= SOZ.yus; } // bosim yo'q: boshini ko'tarib, sekin olib yuradi
      if (p.fintT <= 0 && !p.fint && !p.bor) I.aiKocha(m, p, o, dt);
      return true;
    },
    qaror(m, p, I) { // darvozabon qo'lidan
      if (p.role !== 'dv') return false; const B = tanlov(m, p, I, false); javob(m, p, B, I); if (B.k === 'pas') bajar(m, p, B, I); p.think = 0.14 + m.rnd() * 0.12; return true;
    },
    jamoa(m, t) {
      const H = (m.fikr || (m.fikr = [null, null]))[t] || (m.fikr[t] = { hol: '', t: m.t, son: {}, kickT: -9, yT: -9, ctrl: -1 }); xarita(m);
      const a = markaz(m, t); if (m.ctrl !== t) H.Q = null; else qarshiHol(m, t, H, a, H.ctrl !== t); const hol = holat(m, t, a); if (hol !== H.hol) { H.hol = hol; H.t = m.t; }
      if (m.ctrl !== t) { if (H.ctrl !== m.ctrl) for (const p of m.P) if (p.team === t) p.vz = null; H.ctrl = m.ctrl; himoyaJamoa(m, t); return; }
      if (H.ctrl !== t) { H.ctrl = t; H.kickT = m.b.kickT; H.yT = m.t; }
      if (a.p) hujumJamoa(m, t, H, a, hol);
    },
    hujum(m, p, dt, I) {
      const v = p.vz; if (!v) { p.ish = 'kenglik'; I.goTo(p, p.x, p.y, false); return true; }
      p.ish = v.k; const dx = v.x - p.x, dy = v.y - p.y, d = hyp(dx, dy);
      if (v.T) { const k = v.kut || d < 0.1 ? 0 : 1.5 / d; I.goTo(p, v.x + dx * k, v.y + dy * k, true); p.tx = v.x; p.ty = v.y; } // yugurishda nishon oldida sekinlashmaydi
      else { const n = hyp(v.ux || 0, v.uy || 0); if (n < 0.4) I.goTo(p, p.x, p.y, false); else { I.goTo(p, p.x + (v.ux / n) * 6, p.y + (v.uy / n) * 6, v.tez); if (!v.tez) { const k = Math.min(1, n / 4.9); p.dx *= k; p.dy *= k; } } p.tx = v.x; p.ty = v.y; }
      return true;
    },
  };
  const tanla = (kim) => (kim === 'yangi' ? [YANGI, YANGI] : [null, null]);

  // Vazifalar: ekrandagi nomi va turi (top: to'p bilan bog'liq, hujum, himoya)
  const ISH = {
    top: ["To'p bilan", 'top'], qabul: ['Pas oladi', 'top'], topga: ["To'pga boradi", 'top'],
    joy: ['Joy qidiradi', 'hujum'],
    yordam: ['Xavfsiz yordam', 'hujum'], kenglik: ['Kenglikda', 'hujum'], ustun: ['Tayanch', 'hujum'],
    devor: ['Devorga yuguradi', 'hujum'], orqaga: ['Orqaga kiradi', 'hujum'], uchinchi: ['Uchinchi odam', 'hujum'], almash: ['Almashadi', 'hujum'], joyoch: ['Joy ochadi', 'hujum'], uzoq: ['Uzoq ustunga', 'hujum'], otilish: ['Qarshi hujumga otiladi', 'hujum'],
    bosadi: ['Bosadi', 'himoya'], ikkinchi: ['Ikkinchi bosuvchi', 'himoya'], qoplaydi: ['Qoplaydi', 'himoya'], tosadi: ["Pas yo'lini to'sadi", 'himoya'], muvozanat: ['Muvozanat', 'himoya'], qoriq: ["Odam qo'riqlaydi", 'himoya'], kutadi: ['Kutadi', 'himoya'], darvoza: ['Darvozada', 'himoya'],
  };

  // Ochiq sherik: eng yaqin raqibdan 2 m dan uzoq va unga pas yo'li ochiq
  const yol = (m, p) => S.lane(m, m.b.x, m.b.y, p.x, p.y, p.team, 9, false);
  const ochiq = (m, p) => S.nearestOpp(m, p.x, p.y, p.team, true).d > 2 && yol(m, p) > 0.6;

  /* ---------- Hisob: o'yin qanday ketyapti ---------- */
  // Bitta hisob ikki joyda ishlaydi: aql-olchov.js jadvali va ekrandagi kuzatuv. qadam() har S.step dan keyin chaqiriladi, matchga ta'siri yo'q
  const BOSH = () => ({ match: 0, sek: 0, gol: 0, qarshi: 0, zarba: 0, pas: 0, pasOk: 0, tepdi: 0, orqaga: 0, bir: 0, hujum: 0, zanjir: 0, ega: 0, yoq: 0, ikki: 0, sherik: 0, tez: 0, sakrash: 0, sakT: 0, ortida: 0 });
  function hisob() {
    const R = BOSH(), N = []; let n = 0, oxirgi = -1, oldi = 0, tepT = -9, jamoa = -1, tS = 0, zan = 0, olib = false, faza = '', ozida = false; R.match = 1;
    return {
      R,
      qadam(m) {
        const b = m.b, o = b.owner >= 0 ? m.P[b.owner] : null; n++;
        R.zarba = m.st.shots[0] + m.st.shots[1]; R.pas = m.st.pass[0] + m.st.pass[1]; R.pasOk = m.st.passOk[0] + m.st.passOk[1]; R.gol = m.score[0] + m.score[1];
        if (m.phase !== faza) { // o'yin markazdan qayta boshlandi yoki to'xtadi
          if (m.phase === 'goal' && olib && ozida && m.koTeam === 1 - jamoa && m.t - tS < QARSHI) R.qarshi++;
          faza = m.phase; jamoa = oxirgi = -1; N.length = 0; tepT = b.kickT;
        }
        if (m.phase !== 'play') return;
        R.sek += S.DT;
        if (b.kickT !== tepT) { // to'p tepildi
          tepT = b.kickT; const k = m.P[b.kicker];
          if (k && k.role !== 'dv' && (b.kind === 'pas' || b.passTo >= 0)) { R.tepdi++; if (m.t - oldi < 0.45) R.bir++; if ((k.s * b.vx) / (hyp(b.vx, b.vy) || 1) < -0.35) R.orqaga++; }
        }
        if (o && o.i !== oxirgi) {
          oldi = m.t;
          if (o.team === jamoa) zan++;
          else { if (jamoa >= 0) { R.hujum++; if (zan >= 3) R.zanjir++; } olib = jamoa >= 0; jamoa = o.team; tS = m.t; zan = 0; ozida = o.s * o.x < 0; }
          oxirgi = o.i;
        }
        for (const p of m.P) { // yugurish nishoni birdan 3 m dan ko'proqqa ko'chdimi
          const w = ISH[p.ish]; if (p.role === 'dv' || p === o || p.i === m.u || p.team !== m.ctrl || !w || w[1] !== 'hujum') { N[p.i] = null; continue; }
          const q = N[p.i]; R.sakT += S.DT; if (q && hyp(q[0] - p.tx, q[1] - p.ty) > 3) R.sakrash++; N[p.i] = [p.tx, p.ty];
        }
        if (!o || o.role === 'dv' || n % 5) return;
        let k = 0; R.ega++;
        for (const p of m.P) {
          if (p.role === 'dv' || p === o) continue;
          if (p.team !== o.team) { if ((p.x - b.x) * o.s > 0) R.ortida++; continue; }
          if (ochiq(m, p)) k++; R.sherik++; if (p.s * p.vx > 4.6) R.tez++;
        }
        if (!k) R.yoq++; if (k > 1) R.ikki++;
      },
    };
  }
  const QARSHI = 6; // to'pni o'z yarmida olgandan keyin shuncha soniya ichidagi gol: qarshi hujum
  const qosh = (A, B) => { for (const k in B) A[k] += B[k]; return A; };

  const foiz = (v) => Math.round(v * 100) + '%', son = (v, n) => v.toFixed(n === undefined ? 1 : n).replace('.', ',');
  // Reja jadvali (2-bo'lim). [nomi, hisobi, yozilishi, mo'ljal, bajarildimi]
  const JADVAL = [
    ["To'pli odamning birorta ham ochiq sherigi yo'q", (R) => R.yoq / R.ega, foiz, '25% dan kam', (v) => v <= 0.25],
    ['Kamida ikkita ochiq sherik bor', (R) => R.ikki / R.ega, foiz, "45% dan ko'p", (v) => v >= 0.45],
    ['Pas aniqligi', (R) => R.pasOk / R.pas, foiz, '80–85%', (v) => v >= 0.8],
    ['Bir jamoaning aniq pasi, daqiqada', (R) => (R.pasOk * 30) / R.sek, son, '7–9', (v) => v >= 7 && v <= 9],
    ["Uch va undan ko'p qabulli hujum", (R) => R.zanjir / R.hujum, foiz, '40%', (v) => v >= 0.4],
    ['Orqaga berilgan pas', (R) => R.orqaga / R.tepdi, foiz, '25% dan kam', (v) => v <= 0.25],
    ['Bir teginishda pas', (R) => R.bir / R.tepdi, foiz, '12–18%', (v) => v >= 0.12 && v <= 0.18],
    ['Oldinga tez yugurayotgan sherik', (R) => R.tez / R.sherik, foiz, '25–30%', (v) => v >= 0.25 && v <= 0.3],
    ["Yugurish nishoni 3 m dan ko'p sakrashi, soniyada", (R) => R.sakrash / R.sakT, (v) => son(v, 2), '0,3 dan kam', (v) => v <= 0.3],
    ["To'p bilan darvoza orasidagi himoyachi (4 tadan)", (R) => R.ortida / R.ega, son, "2,8 dan ko'p", (v) => v >= 2.8],
    ['Gol, ikki jamoa, bir matchda', (R) => R.gol / R.match, son, '4,5–6', (v) => v >= 4.5 && v <= 6],
    ['Zarba, ikki jamoa, bir matchda', (R) => R.zarba / R.match, son, '12–16', (v) => v >= 12 && v <= 16],
    ['Qarshi hujumdan urilgan gol', (R) => R.qarshi / R.gol, foiz, '25–35%', (v) => v >= 0.25 && v <= 0.35],
  ];
  return { YANGI, SOZ, HIM, OTI, pasBelgi, joyBelgi, tanla, vaqt, xarita, kx, ky, NX, NY, ISH, yol, ochiq, hisob, BOSH, qosh, JADVAL, QARSHI, foiz, son };
});
