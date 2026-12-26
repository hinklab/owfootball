/* OWFootball 5x5 3D: futbolchining skeleti va harakatlari (bo'g'imlar qayerda turishi). Tanani tana.js chizadi.
   Faqat ko'rinish: sim.js dagi holatni o'qiydi, o'yin qoidalariga ta'sir qilmaydi.

   Asosi: haqiqiy yugurish. Yerga tekkan oyoq o'sha joyga qadaladi va ko'tarilguncha qimirlamaydi, tana uning ustidan o'tadi.
   Ikkala oyoq havoda bo'lganda tos erkin tushish qonuni bilan harakatlanadi. Tana tezlanish yo'nalishiga og'adi (a / g).
   Qadam tezligi va oyoqning yerda turish vaqti 3,5-5,4 m/s uchun Kong va de Heer (2008) jadvalidan, qolgani shunga davom. */
(function () {
  'use strict';
  const { clamp, hyp, DT, L: ML, W: MW, GW: MG, rejaTeg, oldin } = window.Sim, PI = Math.PI, TAU = PI * 2, GR = PI / 180, G = 9.81;
  // bo'g'imlar orasi, metrda (bo'yi 1,80 m odam uchun)
  const TH = 0.43, SH = 0.43, UA = 0.28, FA = 0.25, SPINE = 0.52, LEG = TH + SH, FZ = 0.074, PV = 0.15, HT = 0.045;
  const mix = (a, b, k) => a + (b - a) * k;
  const ss = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const frac = (v) => v - Math.floor(v);
  const V = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const M = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  const N = (a) => { const d = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / d, a[1] / d, a[2] / d]; };
  const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  // nuqtalardan o'tadigan silliq egri chiziq
  function eg(xs, ys, x) {
    const n = xs.length; if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 1; while (x > xs[i]) i++;
    const h = xs[i] - xs[i - 1], t = (x - xs[i - 1]) / h, s = (ys[i] - ys[i - 1]) / h, t2 = t * t, t3 = t2 * t;
    const a = i > 1 ? (ys[i] - ys[i - 2]) / (xs[i] - xs[i - 2]) : s, b = i < n - 1 ? (ys[i + 1] - ys[i - 1]) / (xs[i + 1] - xs[i - 1]) : s;
    return (2 * t3 - 3 * t2 + 1) * ys[i - 1] + (t3 - 2 * t2 + t) * h * a + (3 * t2 - 2 * t3) * ys[i] + (t3 - t2) * h * b;
  }

  // tezlik (m/s) -> bir soniyadagi qadam soni va oyoqning yerda turish ulushi (ikki qadamlik davrdan)
  const VS = [0, 0.7, 1.4, 2, 2.7, 3.5, 4, 4.5, 5, 5.4, 7.3, 9];
  const QADAM = [1.6, 1.7, 1.95, 2.35, 2.72, 2.92, 3.02, 3.09, 3.19, 3.26, 3.75, 4.3];
  const TURISH = [0.74, 0.68, 0.62, 0.5, 0.365, 0.315, 0.307, 0.304, 0.29, 0.283, 0.25, 0.22];
  // havodagi oyoq: son burchagi (oldinga +) va tizza bukilishi, gradusda. Yurish, yengil yugurish, sprint
  const KS = [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1];
  const SON = [[-6, 6, 16, 25, 29, 27, 24], [-19, -17, -2, 22, 42, 39, 27], [-20, -20, -3, 36, 66, 60, 33]];
  const TIZ = [[42, 58, 60, 44, 18, 7, 6], [22, 66, 97, 100, 68, 33, 16], [20, 74, 116, 126, 94, 48, 20]];
  // zarba (to'pga tegish payti 0 s): oyoq orqaga, son oldinga ketadi, tizza kechikib qamchidek yoziladi
  const ZT = [-0.24, -0.15, -0.09, -0.045, 0, 0.05, 0.11, 0.2, 0.32], ZS = [4, -24, -33, -5, 26, 54, 76, 70, 34], ZK = [34, 76, 108, 98, 30, 8, 7, 22, 46];
  const PT = [-0.17, -0.1, -0.05, 0, 0.07, 0.16, 0.28], PS = [2, -17, -4, 19, 34, 30, 16], PK = [26, 52, 50, 28, 20, 26, 30];
  const BT = [-0.24, -0.1, 0, 0.1, 0.25, 0.4]; // tana vaqt nuqtalari
  const TR = 0.11; // to'p radiusi (5-o'lchamli to'p)
  /* Oyoqning to'pga tegadigan joylari, butsaning o'lchangan shaklidan: o: to'piq bo'g'imidan tegish nuqtasigacha [oldinga, tashqariga, tepaga], b: shu joy
     oyoq uchidan qancha burchakda turgan tomonga qaragan (+ tashqariga), pt: oyoq uchining qiyaligi, e: to'pga markazidan qancha pastdan tegadi, l: oyoq tanaga nisbatan qancha burila oladi */
  const JOY = {
    ichki: { o: [0.075, -0.043, -0.055], b: -1.5, pt: 0.05, e: 0.18, l: [-0.4, 1.45] }, tashqi: { o: [0.13, 0.05, -0.07], b: 0.95, pt: -0.22, e: 0.12, l: [-1, 0.5] },
    yuza: { o: [0.2, 0.01, -0.07], b: 0, pt: -0.2, e: 0.1, l: [-0.6, 0.6] }, uch: { o: [0.222, 0, -0.08], b: 0, pt: 0.02, e: 0.05, l: [-0.7, 0.7] },
    zarb: { o: [0.1, -0.012, -0.008], b: 0, pt: -0.85, e: 0.3, l: [-0.5, 0.7] }, oshir: { o: [0.17, 0, -0.05], b: 0, pt: 0.12, e: 0.75, l: [-0.5, 0.8] },
    tag: { o: [0.1, 0, -0.117], b: 0, pt: 0.24, e: 0, l: [-0.4, 0.5] }, tovon: { o: [-0.074, 0, -0.05], b: PI, pt: 0.1, e: 0.05, l: [-0.7, 0.9] },
  };
  const ZJ = { ichki: 'ichki', burama: 'ichki', yuza: 'zarb', trivela: 'tashqi', uch: 'uch', oshirma: 'oshir', havodan: 'zarb', yonhavo: 'zarb', yarimhavo: 'zarb', tovon: 'tovon', tashqi: 'tashqi' };

  // maydon chetidagi taxta: oyoq va qo'l uning ichiga kirib ketmaydi (darvoza ichi bundan mustasno)
  const chek = (a, e) => { a[1] = clamp(a[1], e - MW, MW - e); if (Math.abs(a[1]) > MG - 0.12) a[0] = clamp(a[0], e - ML, ML - e); return a; };
  const chekU = (a, e, th) => { const ex = Math.max(e, 0.04 + 0.17 * Math.cos(th) * Math.sign(a[0])), ey = Math.max(e, 0.04 + 0.17 * Math.sin(th) * Math.sign(a[1])); a[1] = clamp(a[1], ey - MW, MW - ey); if (Math.abs(a[1]) > MG - 0.12) a[0] = clamp(a[0], ex - ML, ML - ex); return a; }; // oyoq uchi ham taxtaga kirmaydi

  // Ikki bo'g'inli oyoq-qo'l: uchi maqsadga yetadi, tizza yoki tirsak `hint` tomonga bukiladi
  function ik(a, b, l1, l2, hint) {
    let u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], d = Math.hypot(u[0], u[1], u[2]) || 1e-3;
    u = [u[0] / d, u[1] / d, u[2] / d];
    d = clamp(d, Math.abs(l1 - l2) + 0.06, (l1 + l2) * 0.997);
    const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
    const o = hint[0] * u[0] + hint[1] * u[1] + hint[2] * u[2], n = N([hint[0] - u[0] * o, hint[1] - u[1] * o, hint[2] - u[2] * o]);
    return [V(V(a, u, k), n, h), V(a, u, d)];
  }

  window.Harakat = function () {
    const leg = (q, x, y, th) => ({ q, st: true, w: false, f: 0, x: x - Math.sin(th) * q * 0.1, y: y + Math.cos(th) * q * 0.1, yaw: th, f0: 0, k: 0, ph: 0, df: [0, 0, 0], rb: [0, 0, FZ], al: 0, an: null, px: x, py: y, re: [0, 0, 0], rt: -9, jp: false });
    // har kimning o'z yugurish odati bor: qo'l kengligi, tizza balandligi, og'ishi, qadam tezligi sal farq qiladi
    const uslub = (p) => { const r = (n) => frac(Math.sin((p.i + 1) * n) * 43758.5453); return { qol: 0.92 + 0.2 * r(1.7), keng: (r(2.3) - 0.5) * 0.14, og: (r(3.1) - 0.5) * 0.05, tiz: 0.94 + 0.13 * r(4.7), rit: 0.975 + 0.05 * r(5.9), yon: 0.8 + 0.5 * r(6.1) }; };
    function fresh(p, x, y) {
      const th = Math.atan2(p.fy, p.fx);
      return { x, y, th, ph: (p.i * 0.37) % 1, d: 0.7, rate: 0, vx: 0, vy: 0, ax: 0, ay: 0, sp: 0, hd: 0, act: null, tch: null, tq: 0, rq: 0, rw: 0, tw: [0, 0], legs: [leg(-1, x, y, th), leg(1, x, y, th)], foot: p.i % 5 === 2 ? -1 : 1, D: 0, Dv: 0, dv0: false, d0: -9, side: 1, z: 0, vz: 0, jt: -9, up: 0, gd: 0, sh: 0, st: 0, fl: 0, hol: 0, hold: 0, reach: 0, dn: 0.1, lf: 0, ll: 0, low: 0, dr: 0, py: 0, ty: 0, po: 0, za: 0, kb: 0, hw: 0, hx: 0, hy: 0, bl: 0, bq: 1, blT: -9, qt: 0, qq: 1, qp: null, yo: 0, yoT: -9, yq: 1, rk: '', tk: '', ta: 0, tw_: [0, 0], sb: 0, sq: 1, yk: 0, S: 0, sS: 1, dz: 0.6, tz: 0, rs: 1.5, sm: 0, ht: -9, afT: -9, afs: 0, shT: -9, call: 0, kp: 0, by: 0, kg: 0, go: 0, brk: 0, qd: null, sl: -1, isd: 1, tay: 0, bo: 0, bel: 0, db: 0, tv: 0, ld: 0, tb: 0, sr: 0, sqs: 0, og: 0, fo: 0, pn: 0, lb: 0, tg: false, u: uslub(p), arm: [{}, {}], dt: 0, h: 0.95 + ((p.i * 37) % 10) / 100, pose: null };
    }
    function tizza(g, n, perp, e, dt) {
      if (g.kd && dt > 0) { const p = perp(g.kd), x = X(p, n), sn = x[0] * e[0] + x[1] * e[1] + x[2] * e[2], cs = p[0] * n[0] + p[1] * n[1] + p[2] * n[2], a = Math.atan2(sn, cs), mx = 16 * dt; if (Math.abs(a) > mx) { const b = mx * Math.sign(a), y = X(e, p), c = Math.cos(b), s = Math.sin(b); n = [p[0] * c + y[0] * s, p[1] * c + y[1] * s, p[2] * c + y[2] * s]; } }
      g.kd = n; return n;
    }
    const ez = (v, k, to, up, dn, dt) => { v[k] += (to - v[k]) * (1 - Math.exp(-dt * (to > v[k] ? up : dn))); };
    // prujinadek o'tish: qiymat ham, uning tezligi ham sakramaydi
    const pr2 = (v, k, to, w, dt) => { const u = k + '_', d0 = v[k] - to, w0 = ((v[u] || 0) + w * d0) * dt, e = Math.exp(-w * dt); v[k] = to + (d0 + w0) * e; v[u] = ((v[u] || 0) - w * w0) * e; };
    const li = (q) => (q > 0 ? 1 : 0), fz = (v, q) => frac(v.ph + li(q) * 0.5);

    /* ---------- Hodisalar ---------- */

    function event(m, e) {
      const w = m.vw, b = m.b, t0 = m.t - DT; if (!w) return; // t0: chizilayotgan kadr vaqti hodisadan orqada
      const at = (i) => m.P[i].vw;
      if (e.k === 'kick' && e.i >= 0 && at(e.i)) {
        const p = m.P[e.i], v = at(e.i), a = Math.atan2(b.vy, b.vx), pw = clamp((e.v - 9) / 13, 0, 1), from = w.ball || [e.x, e.y, 0], act = v.act;
        if (act && act.k === 'tep' && Math.abs(act.ti - t0) < 0.07) { act.ti = t0; act.pr = null; act.p = [e.x, e.y, e.z > 0.2 ? e.z : 0]; act.a = a; if (!act.pas && pw > 0.55 && act.u !== 'uch' && v.sp > 1.8 && v.z <= 0) v.vz = 0.9 + 0.5 * pw; return; } // kuchli zarbada tayanch oyoq ham yerdan uziladi // oyoq allaqachon to'pga yetgan
        if (e.z > 1.2 && p.role !== 'dv') { v.act = { k: 'bosh', t: t0, a }; if (v.z < 0.05) v.vz = 2; return; }
        if (act && act.k === 'bosh') return;
        if (p.role === 'dv' && (from[2] > 0.6 || (act && act.k === 'otish'))) { if (!(act && act.k === 'otish')) v.act = { k: 'otish', u: e.v < 10.5 ? 'yumalat' : 'tepadan', t: t0 - 0.12, T: 0.12, L: 0.6, a }; else act.pr = null; return; }
        const r = -(from[0] - v.x) * Math.sin(a) + (from[1] - v.y) * Math.cos(a);
        v.act = { k: 'tep', t: t0, ti: t0, T: 0.13, a, pw, pas: b.kind !== 'zarba' && b.kind !== 'osh' && pw < 0.75, q: r < -0.06 ? -1 : 1, p: from, sd: true, pr: null, u: b.kind === 'osh' ? 'oshirma' : 'ichki', face: a };
      } else if (e.k === 'tackle' && e.i >= 0 && at(e.i)) {
        const v = at(e.i), r = -(b.x - v.x) * Math.sin(v.th) + (b.y - v.y) * Math.cos(v.th);
        if (e.f === 'yelka' && at(e.o)) { // yelka bilan turtish: ikkalasi ham bir-biriga suyanadi
          const u = at(e.o), l = (a, k) => (-(k.x - a.x) * Math.sin(a.th) + (k.y - a.y) * Math.cos(a.th) < 0 ? -1 : 1); v.act = { k: 'yelka', t: t0, L: 0.42, s: l(v, u) }; u.act = { k: 'turtki', t: t0, L: 0.5, s: l(u, v) }; return;
        }
        if (e.f === 'podkat') { v.act = { k: 'podkat', t: t0, T: e.T, L: 1.3, a: Math.atan2(b.y - v.y, b.x - v.x) }; v.sS = r < 0 ? -1 : 1; for (const g of v.legs) g.jp = true; return; }
        // raqib yuzma-yuz: ichki tomoni bilan to'siq; yonida yoki orqasida: ilmoq; to'p uzoqroq: cho'zilib oyoq uchi bilan
        let o = null, d = 9; for (const k of m.P) if (k.team !== m.P[e.i].team) { const l = hyp(k.x - b.x, k.y - b.y); if (l < d) { d = l; o = k; } }
        const bd = hyp(b.x - v.x, b.y - v.y), fr = o ? ((v.x - o.x) * o.fx + (v.y - o.y) * o.fy) / (hyp(v.x - o.x, v.y - o.y) || 1) : 1;
        if (act0(v, t0)) { v.act.ol = true; return; } // tashlanib kelgan oyoq to'pga yetdi: o'sha harakat davom etadi
        v.act = { k: 'ol', t: t0, T: e.T || 0.1, u: bd > 0.95 ? 'uch' : fr > 0.35 ? 'blok' : 'ilmoq', q: swingLeg(v, b), a: Math.atan2(b.y - v.y, b.x - v.x), p: [b.x, b.y, 0.1] }; v.act.hv = !v.legs[li(-v.act.q)].st; kotar(v, v.act.q);
      } else if (e.k === 'fint' && at(e.i)) { const v = at(e.i), f = e.f, q = f === 'mettyus' ? e.s : -e.s; v.act = { k: 'fint', t: t0, s: e.s, f, th: v.th, sd: false, Lt: e.L, L: e.L + (f === 'ruletka' ? 0.6 : 0.4) }; jump(v, q, v.legs[li(-q)].st ? 0.7 : 0.54); if (f !== 'gavda' && f !== 'qaychi') { v.act.sd = true; v.act.q = q; v.act.pw = 0.8; } }
      else if (e.k === 'hamla' && at(e.i)) { // tashlanish: avval cho'kadi, keyin to'p tomondagi oyog'i bilan katta qadam
        const v = at(e.i), l = -(e.x - v.x) * Math.sin(e.a) + (e.y - v.y) * Math.cos(e.a), k = -(b.x - v.x) * Math.sin(v.th) + (b.y - v.y) * Math.cos(v.th);
        v.act = { k: 'hamla', t: t0, T: e.T, L: e.T + 0.14, a: e.a, p: [e.x, e.y], q: Math.abs(k) > 0.1 ? Math.sign(k) : l < 0 ? -1 : l > 0 ? 1 : v.foot, sd: false };
      } else if (e.k === 'adashdi' && at(e.i)) { const v = at(e.i), o = v.act; v.act = { k: 'adash', t: t0, L: 0.62, q: o && o.q ? o.q : v.foot }; for (const g of v.legs) g.jp = true; }
      else if (e.k === 'chiqdi' && at(e.i)) { // to'p ustidan portlab chiqish: to'pni o'sha oyog'ining tashqi yoki ichki tomoni bilan itaradi
        const v = at(e.i), l = Math.sin(wrap(e.a - v.th)); v.ta = clamp(wrap(e.a - v.th), -1.2, 1.2); v.act = { k: 'chiq', t: t0, L: 0.34, a: e.a, s: l < 0 ? -1 : 1 }; for (const g of v.legs) g.jp = true; const g = v.legs[li(v.sq)]; if (!g.st) jump(v, v.sq, 0.8);
      } else if (e.k === 'panna' && e.ok && at(e.q)) { at(e.q).act = { k: 'panna', t: t0, T: e.T, L: e.T + 0.5 }; }
      else if (e.k === 'shot' && m.shot && at(m.shot.by)) at(m.shot.by).shT = t0;
      else if (e.k === 'goal') w.pasci = e.assist;
      else if (e.k === 'save' || ((e.k === 'wall' || e.k === 'ustun') && Math.abs(e.x) > 20)) { for (const p of m.P) if (p.vw && t0 - p.vw.shT < 1.4 && p.role !== 'dv') { p.vw.afT = t0; p.vw.shT = -9; } }
      else if (e.k === 'bekor' && at(e.i) && at(e.i).act && at(e.i).act.pr) { at(e.i).act = null; for (const g of at(e.i).legs) g.jp = true; }
    }
    const act0 = (v, t) => v.act && v.act.k === 'hamla' && t - v.act.t > 0.6 * v.act.T;
    // to'pga tegadigan oyoq: havodagisi, ikkalasi yerda bo'lsa to'pga yaqini
    function swingLeg(v, b) {
      const a = v.legs[0], c = v.legs[1];
      if (a.st !== c.st) return a.st ? 1 : -1;
      if (!a.st) return fz(v, -1) > fz(v, 1) ? -1 : 1;
      return hyp(a.x - b.x, a.y - b.y) < hyp(c.x - b.x, c.y - b.y) ? -1 : 1;
    }
    // T soniyadan keyingi tegishga mos oyoq: o'sha paytda havoda, oldinda bo'ladigani. Turganda to'pga yaqini
    const tegOyoq = (v, b, T) => { if (v.sp < 0.7 || !(v.rate > 0)) return swingLeg(v, b); const a = frac(fz(v, 1) + v.rate * T); return a > 0.58 || a <= 0.08 ? 1 : -1; };
    // yerda turgan oyoq to'pga borishdan oldin ko'tariladi, og'irlik ikkinchi oyoqqa o'tadi: aks holda yerda sirg'alib borardi
    const kotar = (v, q) => { const g = v.legs[li(q)], f = fz(v, q), to = v.sp < 0.3 ? 0.73 : Math.max(v.d + 0.02, 0.56); if (v.z <= 0 && g.st && f < to) { jump(v, q, to); g.qs = true; } }; // qs: qisqa tez qadam, tovon baland otilmaydi
    // Tepish turini va oyoqni tanlash. Nishon tanaga nisbatan qayerda bo'lsa, haqiqiy futbolchi shunga mos usulni oladi:
    // ichki tomon (qarama-qarshi oyoq bilan, tanani to'liq burmasdan), tashqi tomon, tovon, oshirma, yuza bilan zarba, havodan zarba
    function kickStart(m, pr, now) {
      const v = m.P[pr.i].vw, b = m.b, T = pr.t, pas = pr.k === 'pas', c0 = oldin(b, T), r = -(c0.x - v.x - v.vx * T) * pr.y + (c0.y - v.y - v.vy * T) * pr.x;
      const rel = wrap(pr.a - v.th), ab = Math.abs(rel), lead = Math.min(0.1, T * 0.3), want = 1 - (T - lead) * 1.9; let q = 1, bc = 9, u = 'ichki';
      for (const k of [-1, 1]) {
        const e = Math.abs(fz(v, -k) - want); let c = Math.min(e, 1 - e) * 1.6 + (k === v.foot ? 0 : 0.18), w = pas ? 'ichki' : 'yuza';
        if (pr.lo) w = 'oshirma'; else if (pas && ab > 2.3) w = 'tovon'; else if (pas && rel * k > 0.55 && ab < 2) { w = 'tashqi'; c += pr.d > 8 ? 0.7 : 0.12; } else if (rel * k > 0.7) c += 0.5;
        if (!pas && !pr.lo && k === v.foot && rel * k > 0.3 && rel * k < 1.3) { w = 'trivela'; c -= 0.3; } // nishon kuchli oyoqning tashqi tomonida
        if (w !== 'tashqi' && w !== 'tovon' && k * r < -0.1) c += 0.35;
        if (c < bc) { bc = c; q = k; u = w; }
      }
      let nr = 9; for (const o of m.P) if (o.team !== m.P[pr.i].team && o.role !== 'dv') nr = Math.min(nr, hyp(o.x - b.x, o.y - b.y));
      if (!pas && u !== 'trivela') u = nr < 1.35 && 22 - m.P[pr.i].s * b.x < 11 ? 'uch' : pr.pw < 0.55 ? 'burama' : u; // siquvda oyoq uchi bilan tez zarba; // aniq joylashtirilgan zarba: oyoqning ichki tomoni bilan
      if (b.z > 0.35) u = pas ? 'ichki' : b.z > 0.6 ? 'yonhavo' : 'havodan'; else if (!pas && b.z > 0.1) u = 'yarimhavo';
      const lim = u === 'tovon' ? 9 : u === 'tashqi' ? 1.3 : u === 'trivela' ? 0.75 : pas ? 0.8 : 0.4;
      jump(v, -q, want);
      v.act = { k: 'tep', t: now, ti: now + T, T, a: pr.a, pw: pas ? (pr.lo ? 0.6 : 0.25) : 0.45 + 0.55 * pr.pw, pas: pas && !pr.lo, q, sd: false, pr, u, th: v.th, face: pr.a - clamp(rel, -lim, lim), rel };
    }

    // q oyoqning qadam fazasini f ga o'tkazadi; oyoqlar yangi yo'liga silliq o'tadi (g.jp)
    function jump(v, q, f) { const o = v.ph; v.ph = frac(f - li(q) * 0.5); v.po = wrap((v.po + o - v.ph) * TAU) / TAU; for (const g of v.legs) { g.jp = true; g.w = false; g.f = fz(v, g.q); g.wr = !g.st && g.f < 0.45; } }

    /* ---------- To'pga tegish ----------
       sim.js navbatdagi tegishni oldindan aytadi (rejaTeg): qachon, to'p qayerda bo'ladi va qayoqqa ketadi. Shu bo'lim uni oyoqqa aylantiradi:
       qaysi oyoq, uning qaysi joyi, kafti qayoqqa qaraydi. Tegish lahzasida butsaning o'sha nuqtasi to'p sirtida, zarb kelgan tomonda turadi.
       v.tl: yaqin tegishlar { tc: payti, C: to'p markazi, j: zarb yo'nalishi, vj: tegishdagi tezlik, q, u, k, ok: bo'lib o'tdi }, v.te: har oyoqning shu kadrdagi holati */
    function tanla(v, p, e, now) {
      const a = Math.atan2(e.j[1], e.j[0]), T = Math.max(0, e.tc - now), hx = v.x + v.vx * T, hy = v.y + v.vy * T, F = [Math.cos(v.th), Math.sin(v.th)], lat = -(e.C[0] - hx) * F[1] + (e.C[1] - hy) * F[0], old = (e.C[0] - hx) * F[0] + (e.C[1] - hy) * F[1], rel = Math.abs(wrap(a - v.th)), gait = v.sp > 0.7 ? tegOyoq(v, { x: e.C[0], y: e.C[1] }, T) : 0; let bc = 99;
      for (const q of [-1, 1]) {
        if (e.fq && q !== e.fq) continue;
        for (const u of e.fu ? [e.fu] : ['ichki', 'tashqi', 'yuza', 'tag']) {
          const J = JOY[u], f = q * wrap(a - q * J.b - v.th), ort = u === 'tag' ? 0 : Math.max(0, J.l[0] - f, f - J.l[1]); let c = ort * 1.6 + Math.max(0, -lat * q - 0.02) * 2.6 + (gait && q !== gait ? 0.42 * clamp(1.4 - T / 0.3, 0.3, 1) : 0) + (q === v.foot ? 0 : 0.07) + (q === v.rq ? -0.2 : 0) + (q === e.q && u === e.u ? -0.15 : 0);
          if (u === 'tag') c += rel > 1.9 && e.C[2] < 0.2 ? 0.25 - 0.3 * clamp(rel - 1.9, 0, 1) + (old < 0.1 ? 0.5 : 0) : 9; else if (u === 'yuza') c += v.sp > 4 && e.k === 'turt' ? 0 : 0.14; else if (u === 'ichki') c += e.k === 'qabul' ? -0.12 : 0.05;
          if (c < bc) { bc = c; e.q = q; e.u = u; }
        }
      }
    }
    function teglar(m, v, p, i, now) {
      const T = v.tl || (v.tl = []); for (let k = T.length - 1; k >= 0; k--) { const o = T[k]; if (!o.ok && now >= o.tc - 1e-4) { o.ok = true; o.B = o.C.slice(); } if (now > o.tc + 0.22) T.splice(k, 1); }
      let r = m.phase === 'play' && !p.sk && !(p.role === 'dv' && m.b.held) ? rejaTeg(m, p) : null; let e = T.find((o) => !o.ok);
      if (r && r.k === 'turt' && v.sp < 0.4 && hyp(p.dx, p.dy) < 0.1 && hyp(m.b.vx, m.b.vy) < 0.35 && hyp(r.vx, r.vy) < 0.5) r = null; // joyida, to'p oyog'i ostida: olib yurish tegishlari kerak emas, oyoq qimirlamaydi
      if (!r && v.act && v.act.k === 'hamla' && !v.act.ol && v.act.t + v.act.T > now + 0.01) { // tashlanish: natija hali noma'lum, oyoq mo'ljallangan joyga boradi
        const h = v.act, tc = h.t + h.T, c = oldin(m.b, Math.max(0, tc - m.t)), dx = c.x - h.p[0], dy = c.y - h.p[1], d = hyp(dx, dy), k = d > 0.3 ? 0.3 / d : 1; if (!e || e.k !== 'ol') { T.length = 0; e = { k: 'ol', t0: now, ok: false }; T.push(e); }
        const fa = clamp(wrap(h.a - v.th), -0.7, 0.7) + v.th; Object.assign(e, { tc, C: [h.p[0] + dx * k, h.p[1] + dy * k, TR + Math.min(c.z, 0.2)], j: [Math.cos(fa), Math.sin(fa)], vj: 3.5, q: h.q, u: 'uch', tan: '' }); return;
      }
      if (!r || r.k === 'taglik') { if (e) T.splice(T.indexOf(e), 1); return; }
      const tc = m.t + r.n * DT; if (tc - now > 0.36 || tc <= now) { if (e && Math.abs(e.tc - tc) > 0.1) T.splice(T.indexOf(e), 1); return; }
      const yangi = !(e && e.k === r.k && Math.abs(e.tc - tc) < 0.12); if (yangi) { if (e) T.splice(T.indexOf(e), 1); e = { k: r.k, t0: now, ok: false, q: 0, u: '' }; T.push(e); }
      const c = r.c, act = v.act; let jx = r.vx - c.vx, jy = r.vy - c.vy, l = hyp(jx, jy); if (l < 0.6) { jx = r.vx - v.vx * 0.9 + Math.cos(v.th) * 0.2; jy = r.vy - v.vy * 0.9 + Math.sin(v.th) * 0.2; l = hyp(jx, jy) || 1; }
      e.tc = tc; e.C = [c.x, c.y, c.z + TR]; e.j = [jx / l, jy / l]; e.vj = r.vx * e.j[0] + r.vy * e.j[1]; { const a = c.vx * e.j[0] + c.vy * e.j[1]; e.t0v = [c.vx - a * e.j[0], c.vy - a * e.j[1]]; e.t1v = [r.vx - e.vj * e.j[0], r.vy - e.vj * e.j[1]]; } e.xato = r.xato; e.zar = r.k === 'zarba' || r.k === 'pas';
      e.fq = r.q || 0; e.fu = r.u || ''; if (e.zar && act && act.k === 'tep') { e.fq = act.q; e.fu = ZJ[act.u] || 'ichki'; e.vj = 13; }
      if (r.k === 'chiq' && v.sr > 0.3) e.fq = v.sq; if (r.k === 'podkat') { e.fq = v.sS; e.fu = 'uch'; } if (r.k === 'ol' && act && (act.k === 'ol' || act.k === 'hamla')) { e.fq = act.q; e.fu = act.k === 'hamla' || act.u === 'uch' ? 'uch' : 'ichki'; }
      if (r.k === 'oshir') e.fu = 'oshir'; if (r.k === 'panna') e.fu = 'ichki'; if (r.k === 'toqnash') e.fu = 'ichki';
      e.tan = r.k === 'bosh' ? 'bosh' : c.z > 0.92 ? 'kokrak' : c.z > 0.62 && !e.zar ? 'son' : ''; // oyoq emas, tananing boshqa joyi
      if (yangi || tc - now > 0.1) tanla(v, p, e, now);
      if (yangi) {
        if (r.k === 'oshir' || r.k === 'panna') { const a = Math.atan2(r.vy, r.vx); v.act = { k: 'tep', t: now, ti: tc, T: Math.max(0.08, tc - now), a, pw: 0.35, pas: true, q: e.q, p: [c.x, c.y, 0], sd: true, pr: null, u: r.k === 'oshir' ? 'oshirma' : 'ichki', face: a - clamp(wrap(a - v.th), -0.8, 0.8) }; if (r.k === 'oshir') v.act.pas = false; }
        else if (r.k === 'bosh') { v.act = { k: 'bosh', t: tc - 0.1, a: Math.atan2(r.vy, r.vx) }; if (v.z < 0.05 && c.z > 1.6) v.vz = 1.9; }
      } else if (act && act.k === 'tep' && !act.pr && !e.zar) act.ti = tc;
      if (!e.tan && !e.lift && tc - now < 0.23) { e.lift = true; kotar(v, e.q); }
    }
    // Shu kadrda oyoq qayerda bo'lishi kerak: tegishgacha to'pga ortidan keladi, tegish lahzasida aniq sirtida, keyin zarb yo'nalishida biroz davom etadi.
    // ke: tana shu tegishga oldindan moslanadi (cho'kadi, cho'ziladi)
    function tegHolat(v, e, now, vis) {
      if (e.tan) return null; const t = now - e.tc, J = JOY[e.u], a = Math.atan2(e.j[1], e.j[0]), yo = clamp(e.tc - e.t0, 0.05, e.zar ? 0.07 : 0.18), k = t < 0 ? ss(1 + t / yo) : 1 - ss((t - (e.zar ? 0.01 : 0.03)) / (e.zar ? 0.05 : 0.09)), ke = t < 0 ? ss(1 + (t + 0.02) / clamp(e.tc - e.t0 - 0.02, 0.12, 0.26)) : 1 - ss((t - 0.02) / 0.16); if (k < 0.003 && ke < 0.003) return null;
      let yaw = a - e.q * J.b; const f = e.q * wrap(yaw - v.th); if (e.u === 'tag') yaw = v.th + e.q * 0.12; else yaw = v.th + e.q * clamp(f, J.l[0], J.l[1]);
      const n = yaw + e.q * J.b, ce = Math.cos(J.e) * TR, B = e.C, zp = -Math.sin(J.e) * TR; // n: butsaning shu joyi qaragan tomon
      const s = t < 0 ? -Math.min(e.zar ? 0.4 : 0.3, Math.max(1, e.vj) * 0.85 * -t) : e.vj > 0 ? e.vj * 0.8 * 0.045 * (1 - Math.exp(-t / 0.045)) : e.vj * t, xt = e.xato ? -0.1 : 0;
      // zarbga ko'ndalang yo'nalishda oyoq to'p bilan birga yuradi: to'p oyoqning ichidan yoki ustidan sirpanib o'tib ketmaydi
      const tv = e.zar ? null : t < 0 ? e.t0v : e.t1v, tt = !tv ? 0 : t < 0 ? Math.max(t, -0.09) : 0.07 * (1 - Math.exp(-t / 0.07)), tx = tv ? tv[0] * tt : 0, ty = tv ? tv[1] * tt : 0;
      const P = e.u === 'tag' ? [t < 0 ? B[0] : vis[0], t < 0 ? B[1] : vis[1], (t < 0 ? B[2] : vis[2] + TR) + TR + (t < 0 ? 0.1 * (1 - ss(1 + t / yo)) : 0)] : [B[0] - Math.cos(n) * ce + e.j[0] * (s + xt) + tx, B[1] - Math.sin(n) * ce + e.j[1] * (s + xt) + ty, B[2] + zp + (e.zar && t > 0 ? 0.6 * s : 0)];
      const o = kaft(v, e.q, e.u, P, yaw, J.pt, k); o.ke = ke; return o;
    }
    // Ikkala oyoqning shu kadrdagi tegish holati: [chap, o'ng]
    function oyoqTeg(v, now, vis) {
      const R = [null, null], qosh2 = (s, o) => { const a = R[s]; if (!a) { R[s] = o; return; } const w = o.k / (a.k + o.k || 1), m = (x, y) => M(x, y, w); R[s] = { k: Math.max(a.k, o.k, Math.min(1, a.k + o.k)), ke: Math.max(a.ke, o.ke), an: m(a.an, o.an), P: m(a.P, o.P), yaw: a.yaw + wrap(o.yaw - a.yaw) * w, pt: mix(a.pt, o.pt, w), Y: N(m(a.Y, o.Y)), U: N(m(a.U, o.U)) }; };
      for (const e of v.tl || []) { const o = tegHolat(v, e, now, vis); if (o) qosh2(li(e.q), o); }
      const ts = ss(Math.max(v.sb, v.sr)); if (ts > 0.004 && v.S < 0.01 && v.D < 0.01 && hyp(vis[0] - v.x, vis[1] - v.y) < 0.95 && vis[2] < 0.25) { const s = li(v.sq), o = kaft(v, v.sq, 'tag', [vis[0], vis[1], vis[2] + 2 * TR], v.th - v.sq * 0.18 * v.sr, JOY.tag.pt, ts * (R[s] ? 1 - R[s].k : 1)); o.ke = o.k; qosh2(s, o); }
      return R;
    }
    // tegish nuqtasidan to'piqqacha: { k: vazni, an: to'piq (yangi model), yaw, pt, P }
    function kaft(v, q, u, P, yaw, pt, k) {
      const o = JOY[u].o, S = v.h * 1.02, c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pt), sp = Math.sin(pt), Y = [c * cp, s * cp, sp], O = [-s * q, c * q, 0], U = [-c * sp, -s * sp, cp];
      const an = [0, 1, 2].map((i) => P[i] - (Y[i] * o[0] + O[i] * o[1] + U[i] * o[2]) * S); return { k, an, yaw, pt, P, Y, U };
    }

    /* ---------- Holat ---------- */

    function update(m, pos, al) {
      const w = m.vw || (m.vw = { now: m.t, own: -1, kb: null, ball: null, prep: null, iz: [], R: [1, 0, 0, 0, 1, 0, 0, 0, 1] }), b = m.b;
      const now = Math.max(w.now, m.t - DT + al * DT), dt = Math.min(0.1, now - w.now); w.now = now;
      w.vis = b.held && w.ball ? w.ball : [mix(b.px, b.x, al), mix(b.py, b.y, al), mix(b.pz, b.z, al)]; // to'pning shu kadrdagi joyi
      if (m.prep !== w.prep) { if (m.prep && m.P[m.prep.i].vw) { if (m.prep.k === 'otish') m.P[m.prep.i].vw.act = { k: 'otish', u: m.prep.qol, t: now, T: m.prep.t, L: m.prep.t + 0.8, a: m.prep.a, pr: m.prep }; else kickStart(m, m.prep, now); } w.prep = m.prep; }
      if (m.prep && m.P[m.prep.i].vw) { const a = m.P[m.prep.i].vw.act; if (a && a.pr === m.prep && a.k === 'tep') a.ti = m.t + (Math.ceil(m.prep.t / DT - 1e-6) - 1) * DT; }
      if (b.owner !== w.own) {
        const v = b.owner >= 0 && m.P[b.owner].vw;
        if (v && !(v.act && now - v.act.t < 0.25)) { v.act = { k: 'qabul', t: Math.max(now, m.t + m.P[b.owner].touchT - DT), q: v.rq || swingLeg(v, b) }; }
        w.own = b.owner;
      }
      let kes = false; if (m.phase === 'goal') bayram(m, w, pos, now, dt); else if (w.bay) { w.bay = null; kes = true; } // bayramda joylarni bayram() beradi (pos ham o'zgaradi)
      (w.bay ? w.bay.P.map((o) => o.p) : m.P).forEach((p, i) => {
        const x = pos[i][0], y = pos[i][1], v = p.vw || (p.vw = fresh(p, x, y)), gk = p.role === 'dv', bq = w.bay ? w.bay.P[i] : null;
        const ds = hyp(x - v.x, y - v.y);
        if (ds > 1.5 || kes) { v.vx = v.vy = v.ax = v.ay = v.z = v.vz = v.by = v.kg = 0; v.th = Math.atan2(p.fy, p.fx); v.legs = [leg(-1, x, y, v.th), leg(1, x, y, v.th)]; v.act = v.tch = null; }
        v.x = x; v.y = y; v.dt = dt;
        if (dt > 0) {
          const k = 1 - Math.exp(-dt * 20), ox = v.vx, oy = v.vy, ka = 1 - Math.exp(-dt * 10);
          v.vx += (p.vx - v.vx) * k; v.vy += (p.vy - v.vy) * k;
          v.ax += ((v.vx - ox) / dt - v.ax) * ka; v.ay += ((v.vy - oy) / dt - v.ay) * ka;
        }
        teglar(m, v, p, i, now);
        const sp = v.sp = hyp(v.vx, v.vy), bx = b.x - x, by = b.y - y, bd = hyp(bx, by) || 1, mine = b.owner === i;
        let act = v.act; const ta = act ? now - act.t : 9, tau = act && act.k === 'tep' ? now - act.ti : 9;
        if (act && (act.k === 'tep' ? tau > 0.45 : ta > (act.L || 0.75))) { act = v.act = null; for (const g of v.legs) g.jp = true; }

        /* qayoqqa qaraydi: yugurganda ketayotgan va bormoqchi bo'lgan tomoniga, himoyada to'pga yonboshlab */
        const goal = m.phase === 'goal', run = clamp((sp - 1) / 6, 0, 1);
        const ix = v.vx + (sp > 0.5 ? p.dx * 1.6 : p.dx * 2.5), iy = v.vy + (sp > 0.5 ? p.dy * 1.6 : p.dy * 2.5), im0 = hyp(ix, iy), im = im0 || 1; // im0 = 0: mutlaqo qimirlamay turibdi
        let rate = mix(10, 6.5, run), cap = mix(10, 5.5, run);
        if (p.sk) v.fk = Math.atan2(p.sk.ax.ny, p.sk.ax.nx); else v.fk = undefined;
        const face = gk ? (bd < 45 ? clamp((6 - sp) / 1.5, 0, 1) : 0.5) : p.team !== m.ctrl && !mine && bd < 18 ? mix(clamp((1.9 - sp) / 0.9, 0, 0.92), clamp((4.6 - sp) / 1.6, 0, 0.92), v.gd) : 0; // raqib uzoqda: yugurgan tomoniga qaraydi, to'pga faqat boshi buriladi; to'sayotganda butun tanasi to'pga qaraydi
        const kf = im0 < 0.7 ? 1 : face;
        let to = Math.atan2((iy / im) * (1 - kf) + (by / bd) * kf, (ix / im) * (1 - kf) + (bx / bd) * kf);
        if (!gk && !mine && v.gd > 0.3 && im > 0.7) to += 0.5 * v.gd * (wrap(Math.atan2(v.vy, v.vx) - to) > 0 ? 1 : -1) * clamp(sp / 2, 0, 1); // yonbosh turib chekinadi
        else if (!gk && !mine && v.gd > 0.3 && bd > 1.3 && bd < 4.5) to += 0.45 * v.gd * (y > 0 ? 1 : -1) * p.s; // turganda ham yonbosh: raqibni chiziq tomonga siqadi
        if (mine && (im0 < 0.7 || p.sb)) to = Math.atan2(p.fy, p.fx);
        if (dt > 0) { const k = act || v.dz0 === undefined ? 1 : 1 - Math.exp(-dt * (gk ? 16 : 11)); v.dz0 = (v.dz0 || 0) + (Math.cos(to) - (v.dz0 || 0)) * k; v.dz1 = (v.dz1 || 0) + (Math.sin(to) - (v.dz1 || 0)) * k; if (hyp(v.dz0, v.dz1) > 0.15) to = Math.atan2(v.dz1, v.dz0); } // mayda ikkilanishda tana titramaydi
        if (v.mm && kf === 0 && sp > 0.9) { const q = Math.min(1, 1.5 / (hyp(p.dx * (p.run ? 7 : 4.6) - v.vx, p.dy * (p.run ? 7 : 4.6) - v.vy) || 1)); to = Math.atan2(v.vy + (p.dy * (p.run ? 7 : 4.6) - v.vy) * q, v.vx + (p.dx * (p.run ? 7 : 4.6) - v.vx) * q); rate = 15; cap = 9; } // haqiqiy odamda tos yurish yo'nalishidan 0,1 s oldin buriladi (60 ta yozuvdan o'lchangan)
        if (v.fk !== undefined) to = v.fk;
        if (act && act.k === 'tep' && tau < 0.14) { to = act.face - (act.u === 'tovon' || act.u === 'tashqi' || act.u === 'trivela' || act.u === 'uch' ? 0 : act.q * (act.pas ? 0.12 : 0.3) * (1 - ss((tau + 0.06) / 0.12))); rate = 14; cap = 10; }
        else if (act && act.k === 'fint') { const tb = act.f === 'tortma' || act.f === 'kruyff'; to = tb ? act.th + (ta < 0.14 ? (act.f === 'kruyff' ? -0.15 : 0.15) : 2.9) * act.s : act.f === 'kroketa' ? act.th + 0.12 * act.s : act.th - (ta < 0.2 ? act.s * 0.22 : -act.s * 0.5); rate = 11; cap = tb ? 10 : 9; if (tb) to = v.th + (ta < 0.14 ? wrap(to - v.th) : act.s * Math.abs(wrap(to - v.th)));
          if (act.f === 'ruletka') { to = act.th + act.s * TAU * ss((ta - 0.02) / 0.72) * 1.0; rate = 30; cap = 15; } } // to'p ustida to'liq aylanish
        else if (act && act.k === 'podkat') { to = act.a; rate = 9; cap = 8; }
        else if (act && act.k === 'hamla') { to = act.a; rate = 13; cap = 9; }
        else if (act && act.a !== undefined && ta < (act.k === 'otish' ? act.T + 0.3 : 0.32)) { to = act.a; rate = 20; cap = 13; }
        const ay = bq && bq.ay && w.bay.u - bq.ay.t < 0.6 ? bq.ay : null; // sakrab, havoda orqasiga buriladi
        if (ay) { to = ay.a + ay.s * PI * ss((w.bay.u - ay.t) / 0.56); rate = 30; cap = 15; }
        else if (bq && !(act && ta < 0.32)) { to = bq.yz !== null ? bq.yz : sp > (bq.rol === 'afsus' ? 0.45 : 1) ? Math.atan2(v.vy, v.vx) : v.th; rate = 9; cap = bq.rol === 'afsus' ? 4.5 : 8; }
        { const e = wrap(to - v.th), al = ay || (act && act.k === 'fint') ? 420 : act ? 200 : gk ? 90 : v.mm ? 80 : 36, q = dt > 0 ? Math.sign(e) * Math.min((Math.abs(e) * (1 - Math.exp(-dt * rate))) / dt, cap, Math.sqrt(1.5 * al * Math.abs(e))) : 0; v.tv += clamp(q - v.tv, -al * dt, al * dt); v.th += v.tv * dt;
          pr2(v, 'ld', act || gk ? 0 : clamp(0.5 * e, -0.55, 0.55) * clamp(sp / 1.5, 0.35, 1), 13, dt); } // avval yelka buriladi, tos unga ergashadi

        /* qadam ritmi */
        const c = Math.cos(v.th), s = Math.sin(v.th), af = clamp(v.ax * c + v.ay * s, -9, 9), ar = clamp(v.ay * c - v.ax * s, -9, 9);
        v.mq = [p.dx * (p.run ? 7 : 4.6), p.dy * (p.run ? 7 : 4.6)]; v.tt = to; v.dvm = gk; v.mm = m.phase === 'play' && !gk && !act && b.owner !== i && !(v.te || []).some(Boolean) && !(v.tl || []).some((o) => !o.ok); // mm: to'psiz harakat, yozuvlar ichidan tanlanadi (mos.js)
        v.af = af; v.ar = ar; v.fw = sp > 0.3 ? (v.vx * c + v.vy * s) / sp : 1;
        ez(v, 'go', clamp(af / 5, 0, 1) * clamp(1.35 - sp / 5.5, 0, 1), 11, 9, dt); ez(v, 'brk', clamp(-af / 6, 0, 1), 14, 8, dt);
        const go = v.go, brk = v.brk, side = 1 - Math.max(0, v.fw);
        let cad = eg(VS, QADAM, sp) * v.u.rit, dd = eg(VS, TURISH, sp);
        cad = mix(cad, 3.7, go) + 0.6 * brk + 0.5 * side * clamp(sp / 2, 0, 1) + (mine ? 0.12 : 0); dd = mix(dd, 0.42, go * clamp((dd - 0.36) / 0.2, 0, 1)) + 0.07 * brk;
        let r = cad / 2;
        const nt = v.tl.find((o) => !o.ok && !o.tan && !o.zar) || null; // navbatdagi tegish
        const busy = act && ((act.k === 'tep' && tau < 0.24) || (act.k === 'fint' && ta < 0.34) || act.k === 'podkat');
        { // ko'cha usuli: to'p taglik ostida, bir tomondan ikkinchi tomonga surilganda oyoqlar almashadi
          const l = -bx * s + by * c, on = !!p.sb && mine && !b.held && b.z < 0.12 && !busy && !(act && !(act.k === 'qabul' && ta > 0.15)) && !v.rq; v.lb = l;
          if (on && v.sr < 0.05) v.sq = l < 0 ? -1 : 1; else if (on && l * v.sq < -0.09) { v.sq = -v.sq; jump(v, -v.sq, 0.74); }
          pr2(v, 'sr', on ? 1 : 0, on ? 17 : 22, dt); pr2(v, 'sqs', on ? v.sq : 0, 15, dt); v.tg = on;
        }
        if (act && act.k === 'fint' && ta > 0.27 && !act.sd) { act.sd = true; for (const g of v.legs) g.jp = true; }
        if (act && act.k === 'tep' && tau < 0.24) {
          // tayanch oyoq to'pga tegishdan sal oldin yonida yerga tushadi
          const g = v.legs[li(-act.q)], f = fz(v, -act.q), lead = Math.min(0.1, act.T * 0.3); dd = Math.min(dd, 0.36);
          if (!act.sd && g.st && f < 0.16) act.sd = true;
          r = act.sd ? 1.15 : clamp(frac(1.02 - f) / Math.max(act.ti - lead - now, 0.03), 0.8, 5.2);
        } else if (act && act.k === 'fint' && ta < 0.34) {
          const g = v.legs[li(-act.s)], f = fz(v, -act.s); dd = Math.min(dd, 0.42);
          if (!act.sd && g.st && f < 0.2 && ta > 0.1) act.sd = true;
          if (!act.sd) r = clamp(frac(1.02 - f) / Math.max(0.2 - ta, 0.03), 0.8, 5);
        } else if (act && act.k === 'ol' && ta < 0.24) { // to'p olish: ikkinchi oyoq yerda tirab turadi, tepgani undan keyin tushadi
          const g = v.legs[li(act.q)]; if (ta > 0.1 && !g.st && !v.legs[li(-act.q)].st && fz(v, act.q) > 0.5) { jump(v, act.q, 0.01); g.wr = false; g.pk = 0; } // tayanch uzilgan bo'lsa, to'pga tekkan oyoq shu yerning o'ziga bosiladi
          const f = fz(v, act.q); dd = Math.max(dd, 0.52); if (f > 0.4) r = clamp((1 - f) / Math.max((act.hv ? 0.15 : 0.22) - ta, 0.04), 0.7, 4);
        } else if (act && act.k === 'hamla') {
          if (!act.sd && ta > 0.22 * act.T) { act.sd = true; if (v.legs[li(act.q)].st) jump(v, act.q, 0.64); } const f = fz(v, act.q);
          if (act.sd) { dd = Math.max(dd, 0.52); if (f > 0.4) r = clamp((1.02 - f) / Math.max(act.T + 0.05 - ta, 0.05), 0.5, 4); } else r = Math.min(r, 1.1);
        } else if (v.tg && sp >= 0.3) { r = clamp(1.7 + 0.85 * sp, 1.9, 3.1); dd = 0.56; // tayanch oyoqda mayda sakrab siljiydi
        } else if (!b.held && sp > 1.2 && ((nt && nt.tc - now > 0.03) || (mine && p.touchT > 0.03 && p.touchT < 0.6))) {
          // qadamlarini to'pga moslaydi: navbatdagi teginishda oyoq havoda, oldinda bo'ladi
          let br = r, bc = 9; const T = nt ? nt.tc - now : p.touchT;
          for (const q of [-1, 1]) for (const n of [0, 1]) { if (nt && q !== nt.q) continue; const k = (frac(0.92 - fz(v, q)) + n) / T; if (Math.abs(k - r) < bc) { bc = Math.abs(k - r); br = k; } }
          r = clamp(br, r * (nt && T < 0.2 ? 0.62 : 0.8), r * (nt && T < 0.2 ? 1.6 : 1.28));
        }
        if (sp < 0.3 && !busy) {
          // turganda: tanasi burilsa yoki siljisa, oyog'ini qayta qo'yadi
          let need = 0; dd = 0.72;
          for (const g of v.legs) { if ((v.sb > 0.25 || v.tg) && g.q === v.sq) continue; const hm = home(v, g.q, c, s); const o = hyp(g.x - hm[0], g.y - hm[1]); if (!g.st || o > 0.17 || Math.abs(wrap(g.yaw - v.th - g.q * 0.14)) > 0.6) need = Math.max(need, 1, 1 + 5 * (o - 0.2)); }
          r = need && v.z <= 0 && v.D < 0.05 ? 1.45 * Math.min(need, 2.2) : 0; // to'xtagach keng qolgan oyoqlar tez yig'iladi
        }
        if (v.rate === 0 && r > 0 && !busy && v.z <= 0) { // joyidan: orqada qolgan oyoq birinchi qadam tashlaydi
          const e = v.legs.map((g) => { const hm = home(v, g.q, c, s); return sp >= 0.3 ? -((g.x - x) * v.vx + (g.y - y) * v.vy) : hyp(g.x - hm[0], g.y - hm[1]) + 0.15 * Math.abs(wrap(g.yaw - v.th - g.q * 0.14)); });
          jump(v, v.tg ? -v.sq : e[1] > e[0] ? 1 : -1, sp >= 0.3 ? Math.max(v.d, dd) - 0.02 : 0.7);
        }
        { let z = 0; for (const g of v.legs) { const f = fz(v, g.q); if (g.st && f < v.d && f > 0.25 * v.d) z = Math.max(z, ((g.zr || 0) - 0.7) / 0.4); } pr2(v, 'tz', busy ? 0 : clamp(z, 0, 1) * ss((v.d - 0.44) / 0.08), 30, dt); r *= 1 + 0.9 * v.tz; } // tana oyoqdan o'tib ketsa, keyingi qadam tezroq qo'yiladi
        if (v.mf >= 0 && r > 0 && !busy) { let e = v.mf - frac(v.ph); e -= Math.round(e); r *= clamp(1 + 4 * e, 0.6, 1.6); } // qadam yozuvdagi odamniki bilan bir xil bo'lib turadi: to'pga yaqinlashganda oyoqlar almashib qolmaydi
        ez(v, 'd', dd, 14, 14, dt); v.rate = r; v.ph = frac(v.ph + r * dt);

        /* bosh, sakrash, darvozabon, umumiy holatlar */
        const scan = i === m.u && now - m.scanT < 0.75, gl = !mine && bd > 7 && frac(now * 0.23 + i * 0.31) < 0.13 ? (i % 2 ? 0.9 : -0.9) : 0; // uzoqda bo'lsa vaqti-vaqti bilan atrofga qaraydi
        const wat = act && act.k === 'tep' && act.u === 'tovon' && tau < 0.25 ? clamp(act.rel, -1.35, 1.35) : 0; // tovon bilan pasda yelkasi osha qaraydi
        const ba = wrap(Math.atan2(by, bx) - v.th), orq = !mine && !gk && !act && sp > 2.6 && Math.abs(ba) > 1.15, ol = orq && frac(now * 0.62 + i * 0.37) < 0.42 ? 1 : 0;
        ez(v, 'hd', bq ? bq.hd : wat ? wat : scan ? Math.sin((now - m.scanT) * TAU / 0.75) * 1.5 : (1 - ol) * clamp(ba * (1 - 0.6 * Math.abs(gl)) + gl, -1.2, 1.2) + 0.12 * ol * Math.sign(ba), scan ? 30 : 7, scan ? 30 : 7, dt);
        pr2(v, 'tb', orq && !ol ? Math.sign(ba) * clamp((Math.abs(ba) - 1) / 1.2, 0, 1) : 0, 8, dt);
        const cv = -(bx * (b.vx - v.vx) + by * (b.vy - v.vy)) / bd, tb = cv > 0.5 ? Math.max(0, bd - 0.5) / cv : 9, zb = b.z + b.vz * tb - 4.9 * tb * tb; // to'p boshga yetishiga 0,25 soniya qolganda sakraydi: eng baland nuqtada tegadi
        if (v.z <= 0 && b.owner < 0 && tb < 0.25 && zb > 1.4 && zb < 2.35 && now - v.jt > 1.2 && !gk && ((b.kicker >= 0 && m.P[b.kicker].team !== p.team) || p.s * x > 13 || (i === m.u && m.buf))) { v.vz = 2.7; v.jt = now; }
        pr2(v, 'by', bq && bq.yer ? 1 : 0, 14, dt); pr2(v, 'kg', bq ? bq.kg || 0 : 0, 14, dt); { const u = now - v.afT, k = !goal && !mine && sp < 3.6 && !act && !(bd < 2.6 && b.owner < 0); pr2(v, 'afs', u > 0.2 && u < 1.9 && k ? 1 : 0, 8, dt); if (u > 0.6 && !k) v.afT = -9; }
        if (v.vz || v.z > 0) { v.z += v.vz * dt; v.vz -= G * dt; if (v.z <= 0) { v.z = 0; v.vz = 0; } }
        if (gk && m.prep && m.prep !== v.kp && m.prep.k === 'zarba' && m.P[m.prep.i].team !== p.team && bd < 20) { v.kp = m.prep; if (v.z <= 0 && v.D < 0.02 && sp < 2.5) v.vz = 1; }
        // darvozabon sakrashi: vaqt sim.js dagi p.sk dan, poza sakrash() dan
        const sk = p.sk, dive = !!sk && sk.k === 'sak', st = sk ? Math.max(0, sk.t - (m.t - now)) : 0;
        if (dive && v.sk !== sk) { v.sk = sk; v.kf = v.legs.map((g) => (g.an ? g.an.slice() : [g.x, g.y, FZ * v.h])); if (sk.yiq) act = v.act = null; v.kh = null; v.kz = v.pose ? v.pose.P[2] / v.h : 0.86; v.ks = null; }
        v.skt = st; v.D = dive ? ss(st / 0.1) * (1 - ss((st - sk.E + 0.22) / 0.22)) : 0; if (!dive) v.sk = null;
        const loose = b.owner < 0 && b.kicker !== i;
        v.kut = null; if (gk && loose && !goal && !b.held) { const vis = w.vis; // to'p qo'liga qachon va qanday balandlikda keladi
          const ex = x - vis[0], ey = y - vis[1], vt = (b.vx * ex + b.vy * ey) / (bd || 1), t = clamp((bd - 0.36) / Math.max(vt, 1.5), 0, 1), px = vis[0] + b.vx * t, py = vis[1] + b.vy * t, lt = -(px - x) * s + (py - y) * c; let z = vis[2] + b.vz * t - 4.9 * t * t; if (z < 0.12) z = 0.12;
          if (vt > 2.5 && t < 0.5 && Math.abs(lt) < 0.95) v.kut = { t, z, p: [px, py] };
          if (v.kut && !dive && z > 1.86 && z < 2.5 && Math.abs(lt) < 0.6 && t < 0.24 && t > 0.06 && v.z <= 0 && now - (v.dk || -9) > 1) { v.vz = clamp(1.7 + 2.2 * (z - 1.86), 1.7, 2.8); v.dk = now; }
        }
        ez(v, 'reach', gk && loose && (bd < 2.6 || (v.kut && v.kut.t < 0.36)) && !goal ? 1 : 0, 18, 6, dt); ez(v, 'hold', mine && b.held ? 1 : 0, 9, 12, dt);
        const o = b.owner >= 0 ? m.P[b.owner] : null, near = o && o.team !== p.team ? bd : 99;
        // to'sish holati faqat raqibning yonida: to'pli raqibga 2,6 metr qolganda yoki siz oq aylana (radiusi 2,2) ichiga kirganingizda. Undan uzoqda oddiy yugurish. Chiqishda chegara 0,6 metr kengroq: holat titramaydi
        const zo = m.zone, ke = v.yq0 ? 0.6 : 0, tosar = near < 2.6 + ke || (i === m.u && m.ctrl === 1 && zo && zo.kind === 'ushla' && bd < 12 && hyp(zo.x - x, zo.y - y) < 2.2 + ke * 0.5); v.yq0 = !gk && tosar;
        ez(v, 'gd', gk ? (bd < 32 && !b.held && m.ctrl !== p.team && !goal ? 0.9 : 0) : tosar && sp < 4.8 ? 1 : 0, 6, 5, dt);
        { // yelkama-yelka: raqib yonida, ikkalasi bir tomonga yugurayapti
          let w = 0; if (!gk && sp > 1.8 && !busy) for (const r of m.P) { if (r.team === p.team || r.role === 'dv' || !(mine || b.owner === r.i || (b.owner < 0 && bd < 4))) continue; const ex = r.x - p.x, ey = r.y - p.y, d = hyp(ex, ey) || 1, l = (-ex * s + ey * c) / d, k = (r.vx * v.vx + r.vy * v.vy) / (sp * (hyp(r.vx, r.vy) || 1)); if (d < 1.1 && Math.abs(l) > 0.5 && k > 0.6) w = Math.sign(l) * clamp((1.12 - d) / 0.25, 0, 1); }
          pr2(v, 'yk', w, 11, dt);
        }
        { const w = mine && !p.sb && !b.held && !gk && !busy && sp < 0.7 && m.phase === 'play' && b.z < 0.05 && !(m.prep && m.prep.i === i) && !v.rq; if (w && v.sb < 0.05) v.sq = -(b.x - x) * s + (b.y - y) * c < 0 ? -1 : 1; pr2(v, 'sb', w ? 1 : 0, w ? 13 : 24, dt); }
        pr2(v, 'S', act && act.k === 'podkat' ? (ta < 0.74 ? 1 : 0) : 0, ta < 0.74 ? 8.5 : 8, dt); // tos erkin tushish tezligidan tez pasaymaydi
        pr2(v, 'call', !gk && p.team === m.ctrl && !mine && b.owner >= 0 && i !== m.u && sp < 4.6 && bd > 5 && (Math.floor(now / 1.3) * 7 + i * 3) % 11 === 0 ? 1 : 0, 10, dt); // ochiq sherik qo'lini ko'tarib to'p so'raydi
        ez(v, 'sh', p.shield ? 1 : 0, 8, 6, dt); ez(v, 'st', p.stun > 0 && !(act && act.k === 'ol' && ta < 0.3) ? 1 : 0, 14, 5, dt); ez(v, 'fl', p.fool ? 1 : 0, 14, 5, dt);
        pr2(v, 'og', p.ox || p.oy ? clamp(-p.ox * s + p.oy * c, -1, 1) : 0, 15, dt); pr2(v, 'fo', p.fool ? clamp(-p.fool.x * s + p.fool.y * c, -1, 1) : 0, p.fool ? 15 : 7, dt); // og: og'irligi qaysi oyoqda, fo: aldanib ketgan tomoni
        pr2(v, 'pn', act && act.k === 'panna' && ta < act.T + 0.1 ? 1 : 0, 20, dt);
        ez(v, 'hol', p.N < 32 && sp < 0.5 && bd > 5 && m.phase === 'play' && !gk ? 1 : 0, 2, 5, dt);
        { // kutib turish: to'p yaqin bo'lsa tizzasi bukik, oyoq uchida tayyor; uzoqda bo'lsa og'irligi bir oyoqda, ba'zan qo'li belida
          const tn = sp < 0.5 && !act && !mine && v.z <= 0 && v.hol < 0.1 && m.phase !== 'goal' && (!gk || (v.gd < 0.15 && !sk)), yq = !gk && bd < 15 && m.phase === 'play' && !b.held, sl = Math.floor(now / (3.4 + (i % 4) * 0.6) + i * 0.37), rr = frac(Math.sin((sl * 7 + i * 13) * 12.9898) * 43758.5453);
          if (sl !== v.sl) { v.sl = sl; v.isd = rr > 0.5 ? 1 : -1; }
          pr2(v, 'tay', tn && yq ? 1 : 0, tn ? 7 : 14, dt); pr2(v, 'bo', tn && !yq ? v.isd : 0, tn ? 4.5 : 14, dt); pr2(v, 'bel', tn && !yq && frac(rr * 7.31) < 0.4 ? 1 : 0, tn ? 6 : 16, dt);
        }
        ez(v, 'up', p.team === 0 && i === m.u && ((m.req && now - m.req.t < 1) || (p.say && now - p.sayT < 0.8)) ? 1 : 0, 10, 5, dt);
        { // zarbani to'sish: zarba yo'lida turgan himoyachi oyog'ini qo'yadi, qo'llarini orqasiga oladi
          const pr = m.prep, z = pr && pr.k === 'zarba' && m.P[pr.i].team !== p.team;
          if (z && !gk && !act && sp < 5.2 && bd > 0.75 && bd < 4) { const l = Math.cos(pr.a), k = Math.sin(pr.a), al = (-bx * l - by * k) / bd, of = bx * k - by * l; if (al > 0.8) { v.blT = now; if (v.bl < 0.05) { const e = -bx * l - by * k, tx = b.x + l * e - x, ty = b.y + k * e - y; v.bq = Math.abs(of) < 0.08 ? v.foot : -tx * s + ty * c < 0 ? -1 : 1; } } }
          pr2(v, 'bl', now - v.blT < 0.3 && !act ? 1 : 0, now - v.blT < 0.3 ? 21 : 9, dt);
          // yaqin va past zarbada darvozabon yoyilib turadi: bir tizzasi yerda, oyog'i va qo'llari yonga
          if (sk && sk.k === 'yoy' && st < sk.U) { if (v.yo < 0.05) v.yq = sk.side * Math.cos(v.th) < 0 ? -1 : 1; v.yk0 = sk; }
          pr2(v, 'yo', sk && sk.k === 'yoy' && st < sk.U ? 1 : 0, sk && st < sk.U ? 26 : 8, dt);
          // orqadan ushlaganda qo'li raqibning belida: masofani his qiladi
          let t = null; if (!gk && !act && Math.abs(v.yk) < 0.2 && sp < 5) for (const o of m.P) { if (o.team === p.team || o.role === 'dv' || !o.vw || !(b.owner === o.i || b.passTo === o.i || hyp(o.x - b.x, o.y - b.y) < 9)) continue; const ex = o.x - x, ey = o.y - y, d = hyp(ex, ey) || 1; if (d < 1.15 && d > 0.45 && (ex * c + ey * s) / d > 0.6 && Math.cos(o.vw.th - v.th) > 0.45) { t = o.vw; if (v.qt < 0.05) v.qq = -ex * s + ey * c < 0 ? -1 : 1; break; } }
          if (t) v.qp = t; pr2(v, 'qt', t ? 1 : 0, t ? 11 : 13, dt);
        }
        v.ch = i === m.u && mine && m.charge > 0 ? m.charge : 0;
        // to'p kelayapti: qabul usulini tanlaydi va oyoqni oldindan tayyorlaydi. yon: to'p yonidan qancha narida o'tadi (darvozabon uzoqdagisiga tizzalamaydi)
        const cl = b.owner < 0 && b.z < 2 && b.kicker !== i && !goal ? -((b.vx - p.vx) * bx + (b.vy - p.vy) * by) / bd : 0, yon = Math.abs(bx * (b.vy - p.vy) - by * (b.vx - p.vx)) / (hyp(b.vx - p.vx, b.vy - p.vy) || 1), eta = cl > 2 && bd < 5 && (b.passTo === i || bd < 1.6 || (gk && cl > 5)) && !(gk && yon > 0.55) ? (bd - 0.55) / cl : 9, za = eta < 1 ? b.z + b.vz * eta - 4.9 * eta * eta : 9;
        const rc = v.act && v.act.k === 'qabul' ? 1 - ss((now - v.act.t - 0.1) / 0.2) : eta < (gk ? 0.36 : 0.24) && za < (gk ? 1.9 : 1.35) && !(act && act.k !== 'ol') && !p.sk ? 1 : 0;
        if (rc && !v.rq) {
          const z = b.owner === i ? b.z : Math.max(0, za), want = hyp(p.dx, p.dy) > 0.3 ? wrap(Math.atan2(p.dy, p.dx) - v.th) : 0;
          v.rq = v.act && v.act.k === 'qabul' ? v.act.q : tegOyoq(v, b, Math.min(eta, 0.3));
          const foe = b.owner < 0 && b.kicker >= 0 && m.P[b.kicker].team !== p.team, lt = eta < 1 ? -(bx + (b.vx - p.vx) * eta) * s + (by + (b.vy - p.vy) * eta) * c : 0;
          if (foe && !gk && z < 0.35 && Math.abs(lt) > 0.38) v.rq = lt < 0 ? -1 : 1; // raqib pasini kesish: to'p tomondagi oyoq cho'ziladi
          if (!gk) kotar(v, v.rq); else v.rg = true;
          v.rk = gk ? (z < 0.7 && now - (v.dk || -9) > 1 ? 'yig' : 'ushla') : foe && z < 0.35 && Math.abs(lt) > 0.38 ? 'kesish' : z > 0.82 ? 'kokrak' : z > 0.6 ? 'son' : sp < 1.2 && hyp(p.dx, p.dy) < 0.5 ? 'tag' : want * v.rq > 0.5 ? 'tashqi' : 'ichki';
        }
        { const e = v.tl.find((o) => o.k === 'qabul'); if (e && v.rq && !gk) { v.rq = e.q; if (e.tan) v.rk = e.tan; else if (v.rk !== 'kesish') v.rk = e.u === 'tag' ? 'tag' : e.u === 'tashqi' ? 'tashqi' : 'ichki'; } }
        pr2(v, 'rw', rc, 30, dt); if (!rc && v.rw < 0.02) { v.rq = 0; v.rk = ''; }
        { const e = v.tl.find((o) => o.k === 'turt' && now - o.tc < 0.16 && o.tc - now < 0.16); v.tq = e ? e.q : 0; if (e) v.ta = wrap(Math.atan2(e.j[1], e.j[0]) - (sp > 1.2 ? Math.atan2(v.vy, v.vx) : v.th)); }
        v.te = oyoqTeg(v, now, w.vis);
        v.pose = pose(m, p, v, now, gk);
      });
      return w;
    }
    // turgan holatda oyoqning o'z joyi
    const home = (v, q, c, s) => { const w = 0.118 + 0.17 * v.kg + 0.15 * v.pn + 0.05 * v.sr + 0.06 * v.tay + 0.1 * v.gd + 0.13 * v.sh + 0.1 * v.hol, f = q * (0.035 + 0.08 * v.gd + 0.03 * v.tay) * (v.foot > 0 ? 1 : -1) + (q * v.bo < 0 ? 0.09 * Math.abs(v.bo) : 0); return [v.x - s * q * w + c * f, v.y + c * q * w + s * f]; };

    /* ---------- Gol bayrami ----------
       Faqat ko'rinish: gol urilgach o'yin to'xtaydi, shu payt kim qayerga borishi va nima qilishini shu bo'lim hal qiladi. sim.js dagi joylar
       o'zgarmaydi, o'yin baribir markazdan qayta boshlanadi. Urgan odam oxirgi to'rt bayramdan boshqasini tanlaydi, sheriklari unga yugurib boradi,
       yutqazganlar har xil afsuslanadi. o.ish: holatlar ro'yxati { n: nomi, a, b: boshlanish va tugash vaqti }, biri ikkinchisiga silliq almashadi. */
    const USUL = { tizza: 'bt', samolyot: 'it', musht: 'tib', burilish: 'bt', quloq: 't', osmon: 'ib', sovuq: 't', vertolyot: 'it', gerb: 'tb', niqob: 'tb', sajda: 'bi' }; // qayerga yuguradi: b burchakka, t tribunaga, i maydon ichiga
    const YUGUR = { tizza: 6.4, samolyot: 5.6, musht: 6, burilish: 6, quloq: 5.8, osmon: 4.6, sovuq: 2, vertolyot: 5.6, gerb: 5.4, ishora: 5.4, niqob: 5.4, sajda: 4.8 }, UZOQ = { samolyot: 10.5, vertolyot: 10, sovuq: 4, osmon: 6, musht: 5.6, burilish: 6.4, niqob: 6, sajda: 3.6 };
    const TRIB = { quloq: 1, gerb: 1, sovuq: 1, niqob: 1 }, UYI = { dv: [-20, 0], orqa: [-12, 0], chap: [-6, -8], ong: [-6, 8], old: [-2, 0] }, oxir = [];
    // holatda tana: [oldinga egilish, cho'kish, yonga egilish (o.q tomonga), bosh pastga]
    const TANA = { gol: [-0.05, 0, 0, -0.25], bitta: [0, 0, 0, -0.1], qanot: [0.05, 0, 0, 0], mushtlar: [0.17, 0.34, 0, -0.06], musht: [-0.06, 0, 0, -0.35], aylan: [0, 0.1, 0, 0], yelkan: [-0.08, 0.36, 0, -0.12], osmon: [-0.13, 0, 0, -0.68], keng: [0, 0, 0, -0.3], quloq: [0.16, 0.1, 0.1, 0.05], gerb: [0.02, 0, 0, -0.1], olqish: [-0.02, 0, 0, -0.15], sovuq: [-0.07, 0, 0, -0.14], vertolyot: [0.02, 0, 0, -0.1], ishora: [0.04, 0, 0, 0], quchoq: [0.09, 0.03, 0, 0.12], silash: [0.08, 0.03, 0, 0.12], niqob: [-0.03, 0, 0, -0.02], sajda: [0, 0, 0, 0.35], suya: [0.06, 0, 0, 0.4], sakra: [0, 0, 0, -0.1], qarsak: [0.05, 0.05, 0, 0], tepaqarsak: [-0.04, 0, 0, -0.3],
      bosh: [-0.04, 0.05, 0, 0.12], bel: [0.12, 0, 0, 0.6], yuz: [0.2, 0.1, 0, 0.5], osilgan: [0.1, 0, 0, 0.65], dalda: [0.04, 0, 0, -0.02], tizqol: [0, 0, 0, 0.65], chokqol: [0, 0, 0, 0.55], yerur: [0.1, 0, 0, 0.6] };
    const KAFT = { niqob: 0.2, quchoq: -0.1, silash: -0.1, bosh: -0.2, yuz: -0.25, sajda: -0.35, mushtlar: 1.15, musht: 1.2, gerb: 1.1, vertolyot: 1, osmon: 0.75, bitta: 0.7, ishora: 0.6, sovuq: 0.5, aylan: 0.8, yerur: 1.1, sakra: 0.9, keng: -0.35, yelkan: -0.35, qarsak: -0.3, tepaqarsak: -0.3, gol: -0.2 }; // panja: 1 musht, manfiy ochiq kaft
    const vaz = (g, u) => ss((u - g.a) / 0.2) * (1 - ss((u - g.b) / 0.2)), qosh = (o, n, a, b) => { o.ish.push({ n, a, b: b === undefined ? 99 : b }); };
    const almash = (o, n, u) => { for (const g of o.ish) if (g.b > u) g.b = u; qosh(o, n, u); };

    /* Sajda: har doim bitta tomonga (QIBLA: maydonning o'zgarmas yo'nalishi). Oldidagi yo'lakda (uzunligi OLD, yarim eni YEN metr) hech kim turmaydi:
       joy shunga qarab tanlanadi, u yerdagilar chetga chiqadi, sheriklar yonida va orqasida turadi, kamera yon tomondan ko'radi */
    const QIBLA = 2.09, QX = Math.cos(QIBLA), QY = Math.sin(QIBLA), OLD = 5.5, YEN = 1.35;
    const oldida = (cx, cy, x, y) => { const f = (x - cx) * QX + (y - cy) * QY, l = -(x - cx) * QY + (y - cy) * QX; return f > -0.15 && f < OLD && Math.abs(l) < YEN + 0.12 * Math.max(0, f - 1) ? (l < 0 ? -1 : 1) : 0; }; // 0: yo'q, -1/1: qaysi chetga yaqin
    function sajdaJoyi(m, B, x0, y0, k) {
      const S = m.P[B.sc], v0 = hyp(S.vx, S.vy); let best = 1e9, E = [x0, y0];
      for (let i = 0; i < 24; i++) for (const l of [1.5, 2.4, 3.4, 4.8]) {
        const a = (i * TAU) / 24, x = x0 + Math.cos(a) * l * k, y = y0 + Math.sin(a) * l * k, fx = x + QX * 3.4, fy = y + QY * 3.4;
        if (Math.abs(x) > 17 || Math.abs(y) > 10.4 || Math.abs(fx) > 19 || Math.abs(fy) > 11.4) continue;
        let n = 0.3 * Math.abs(l - 2.4) + 0.4 * Math.abs(wrap(a - QIBLA)) + (v0 > 1.5 ? 0.09 * Math.min(v0, 6) * Math.abs(wrap(a - Math.atan2(S.vy, S.vx))) : 0); // shu tomonga yugurib kelsa, burilishga vaqt ketmaydi
        for (const o of B.P) { if (o.i === B.sc) continue; const qim = o.sk || o.rol === 'uzoq', j = o.sk ? 0.45 : 0; if (oldida(x, y, o.x, o.y) || (j && oldida(x, y, o.x + o.vx * j, o.y + o.vy * j))) n += qim ? 9 : o.rol === 'sherik' ? 0.5 : 1.6; if (o.rol !== 'sherik') n += (qim ? 2 : 1) * Math.max(0, 1.7 - hyp(o.x - x, o.y - y)); }
        if (n < best) { best = n; E = [x, y]; }
      }
      return E;
    }
    function bayramBoshi(m, w, pos) {
      let z = m.clock * 0.7311 + m.score[0] * 3.17 + m.score[1] * 5.71 + (m.o.seed % 1009) * 0.0137;
      const r = () => frac(Math.sin((z += 1.618) * 12.9898) * 43758.5453), win = 1 - m.koTeam, k = m.goalT / 3.4, dq = (i) => hyp(pos[i][0] - m.b.x, pos[i][1] - m.b.y);
      let sc = m.scorer; if (sc < 0) for (const p of m.P) if (p.team === win && p.role !== 'dv' && (sc < 0 || dq(p.i) < dq(sc))) sc = p.i; // tegib kirgan to'p: eng yaqin hujumchi quvonadi
      const s = m.P[sc].s, [x0, y0] = pos[sc], yon = (Math.abs(y0) > 2.5 || r() < 0.6 ? 1 : -1) * (Math.sign(y0) || 1);
      let tur = '', best = -1; Object.keys(USUL).forEach((n, j) => { const e = r() * ((j + sc * 2) % 3 === 0 ? 1.5 : 1) * (n === 'niqob' || n === 'burilish' || n === 'sajda' ? 1.45 : 1); if (!oxir.includes(n) && e > best) { best = e; tur = n; } }); // har kimning uchta sevimlisi bor
      const pc = w.pasci === undefined ? -1 : w.pasci, pd = pc >= 0 && pc !== sc && m.P[pc].team === win && m.P[pc].role !== 'dv' ? hyp(pos[pc][0] - x0, pos[pc][1] - y0) : 0;
      if (pd > 4 && pd < 16 && !oxir.includes('ishora') && r() < 0.4) tur = 'ishora'; // golli pas bergan sherigiga yuguradi
      if (m.o.bayram && (m.o.bayram !== 'ishora' || pd > 2)) tur = m.o.bayram;
      oxir.push(tur); if (oxir.length > 4) oxir.shift();
      const J = { b: [s * 16.2, yon * 9.6], t: [s > 0 ? 14 : -10, yon * 10.9], i: [x0 - s * 8, y0 * 0.4 + yon * 2.5], p: pd ? pos[pc] : [0, 0] }, uz = (c) => hyp(J[c][0] - x0, J[c][1] - y0);
      let nom = [...(tur === 'ishora' ? 'p' : USUL[tur])]; if (nom.length > 1 && r() < 0.35) nom.push(nom.shift()); const jn = nom.find((c) => uz(c) > 4.4) || (TRIB[tur] ? 't' : 'i'), T = J[jn], d = uz(jn) || 1, l = Math.min(d * (jn === 'p' ? 0.5 : 1), (UZOQ[tur] || 8) * k);
      const a = Math.atan2(T[1] - y0, T[0] - x0), E = [clamp(x0 + Math.cos(a) * l, -18.6, 18.6), clamp(y0 + Math.sin(a) * l, -10.9, 10.9)], yuz = tur === 'burilish' ? wrap(a + PI) : TRIB[tur] && jn === 't' ? (PI / 2) * yon : a; // burilishda kameraga orqasi bilan yugurib, sakrab unga yuzlanadi
      const B = { sc, win, tur, E, a, yuz, k, s, pc: pd ? pc : -1, u: 0, tp: 0, kx: 0, ky: 0, kr: r(), kh: tur === 'tizza' ? 1 : 1.3 + 0.6 * r(), joy: 0, P: [] };
      const yq = ['bosh', 'bel', 'chokqol', 'boshbel', 'yuz', 'dalda', 'osilgan'], y0q = Math.floor(r() * 7), sh = ['quchoq', 'sakra', 'silash', 'tepaqarsak'], sh0 = Math.floor(r() * 4); let ny = 0, nh = 0;
      for (const p of m.P) {
        const o = { i: p.i, x: pos[p.i][0], y: pos[p.i][1], vx: p.vx, vy: p.vy, r: r(), q: r() < 0.5 ? -1 : 1, ish: [], yz: null, hd: 0, v: 0, t0: 0, tx: 0, ty: 0, yer: '', p: Object.create(p) };
        if (p.i === sc) { o.rol = 'gol'; o.t0 = 0.12; }
        else if (p.team === win) { o.rol = p.role === 'dv' ? 'uzoq' : 'sherik'; o.t0 = 0.12 + 0.35 * o.r; qosh(o, ['gol', 'bitta', 'mushtlar'][Math.floor(r() * 3)], 0.08 + 0.2 * o.r, o.rol === 'uzoq' ? 1.1 : 0.55 + 0.5 * r()); if (o.rol === 'sherik') { o.n = sh[(sh0 + nh++) % 4]; o.v = 5.8 + 0.9 * o.r; } }
        else {
          o.rol = 'afsus'; o.t0 = (0.35 + 0.7 * o.r) * k; const u = UYI[p.role]; o.tx = u[0] * p.s; o.ty = u[1]; const v = p.vw; o.n = yq[(y0q + ny++ * 2) % 7];
          if (p.role === 'dv') { o.n = ['tizqol', 'bosh', 'boshbel', 'bel', 'yerur'][Math.floor(r() * 5)]; o.v = 0; if (v && v.sk && v.sk === p.sk) { const e = Object.create(p.sk); e.t = p.sk.t; v.sk = o.p.sk = o.sk = e; o.st = p.sk.t; o.n = r() < 0.5 ? 'bel' : 'bosh'; } } // yiqilgan darvozabon darhol turmaydi
          else o.v = o.n === 'chokqol' ? 0 : 0.9 + 0.7 * r();
        }
        B.P.push(o);
      }
      if (tur === 'sajda') { B.E = sajdaJoyi(m, B, x0, y0, k); B.a = Math.atan2(B.E[1] - y0, B.E[0] - x0); B.yuz = QIBLA; for (const o of B.P) if (o.rol === 'afsus' && !o.sk && /chokqol|tizqol|yerur/.test(o.n) && (o.x - B.E[0]) * QX + (o.y - B.E[1]) * QY > -1) { o.n = 'bel'; o.v = 1.2; } }
      return B;
    }

    // Kamera va sheriklarning joyi yugurish boshlangach tanlanadi. Kamera urgan odamning oldida, iloji bo'lsa maydon ichi tomonida turadi
    // (ortidan darvoza va tribuna ko'rinadi) va orada odam bo'lmasligi kerak. Sheriklar yon va orqadan joy oladi: kamera tomoni ochiq qoladi
    function bayramJoy(B) {
      const { tur, s } = B, S = B.P[B.sc], pc = tur === 'ishora' ? B.P[B.pc] : null, E = pc ? [(S.x + pc.x) / 2, (S.y + pc.y) / 2] : B.E, yuz = pc ? Math.atan2(pc.y - S.y, pc.x - S.x) : B.yuz;
      const sg = Math.cos(yuz + 0.7) * s < Math.cos(yuz - 0.7) * s ? 1 : -1, kd = tur === 'tizza' ? 4.4 : pc ? 5.4 : tur === 'sajda' ? 4.7 : 5, kb = tur === 'sajda' ? 1.5 : pc ? 1.35 : tur === 'burilish' ? 0.42 : tur === 'niqob' ? 0.55 : TRIB[tur] ? 0.9 : 0.3 + 0.35 * B.kr;
      const yop = (c, x, y) => { let n = 0; for (const o of B.P) { if (o === S || o.rol === 'sherik') continue; const dx = c[0] - x, dy = c[1] - y, px = o.x + o.vx * 0.4 - x, py = o.y + o.vy * 0.4 - y, t = clamp((px * dx + py * dy) / (dx * dx + dy * dy || 1), 0.1, 1.3); n += Math.max(0, 1.4 - hyp(px - dx * t, py - dy * t)); } return n; };
      let best = 1e9, ka = 0;
      for (const e of tur === 'sajda' ? [1.5, -1.5, 1.8, -1.8, 1.65, -1.65] : [sg * kb, sg * (kb + 0.45), -sg * kb, sg * (kb + 0.9), -sg * (kb + 0.45), sg * Math.max(0.1, kb - 0.35)]) {
        const c = [clamp(E[0] + Math.cos(yuz + e) * kd, -21, 21), clamp(E[1] + Math.sin(yuz + e) * kd, -13, 13)]; let n = 1.6 * yop(c, E[0], E[1]) + 0.7 * yop(c, S.x, S.y) + 0.12 * Math.abs(e - sg * kb) + 1.5 * Math.max(0, 4.1 - hyp(c[0] - E[0], c[1] - E[1]));
        for (const o of B.P) if (o.rol === 'sherik' && o !== pc) n += 0.9 * Math.max(0, 1 - Math.abs(wrap(Math.atan2(o.y - E[1], o.x - E[0]) - yuz - e)) / 0.9);
        if (n < best) { best = n; ka = yuz + e; [B.kx, B.ky] = c; }
      }
      if (tur === 'quloq' || tur === 'gerb') S.q = wrap(ka - yuz) > 0 ? -1 : 1; S.nq = 1; // ko'targan qo'li yuzini to'smaydi
      const K = B.P.filter((o) => o.rol === 'sherik' && o !== pc).sort((c, e) => hyp(c.x - E[0], c.y - E[1]) - hyp(e.x - E[0], e.y - E[1]));
      if (tur === 'sajda') { // joylar: narigi yonida, narigi orqasida, orqasida. Eng kam yuriladigan taqsimot, birinchisi yoniga tiz cho'kadi
        const q = wrap(ka - yuz) > 0 ? 1 : -1, J = [-q * 1.75, -q * 2.5, q * 2.75], R = [0.86, 1.1, 1.15], F = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]; let bn = 1e9, bf = F[0];
        for (const f of F) { let n = 0; K.forEach((o, i) => { const e = yuz + J[f[i % 3]], r = R[f[i % 3]]; n += hyp(E[0] + Math.cos(e) * r - o.x, E[1] + Math.sin(e) * r - o.y); }); if (n < bn) { bn = n; bf = f; } }
        K.forEach((o, i) => { const j = bf[i % 3]; o.jb = J[j]; o.jr = R[j]; o.n = j === 0 ? 'quchoq' : j === 1 ? 'qarsak' : 'tepaqarsak'; o.bk = wrap(o.jb + yuz - ka); o.bur = o.jb; });
      } else K.forEach((o, n) => {
        let e = wrap(Math.atan2(o.y - E[1], o.x - E[0]) - ka); const q = e < 0 ? -1 : 1;
        if (pc) { e = q * 2.3; if (n && K[n - 1].bk === e) e = -e; } // quchoqlashgan juftning orqasidan
        else { if (Math.abs(e) < 1.15) e = q * 1.15; for (let j = 0; j < 6; j++) for (let c = 0; c < n; c++) { const f = wrap(e - K[c].bk), g = f < 0 ? -1 : 1; if (Math.abs(f) < 1) { e = wrap(K[c].bk + g); if (Math.abs(e) < 1.1) e = wrap(K[c].bk - g); } } }
        o.bk = e; o.bur = wrap(e + ka - yuz);
      });
      // yutqazganlar kamera bilan urgan odam orasidan o'tmaydi: yo'li kesib o'tsa, teskari tomonga ketadi
      for (const o of B.P) if (o.rol === 'afsus' && !o.sk) for (const [gx, gy] of [[S.x, S.y], E]) {
        const dx = gx - B.kx, dy = gy - B.ky, d = hyp(dx, dy) || 1, nx = -dy / d, ny = dx / d, f = (x, y) => (x - B.kx) * nx + (y - B.ky) * ny, l = (x, y) => ((x - B.kx) * dx + (y - B.ky) * dy) / d, a = f(o.x, o.y), b = f(o.tx, o.ty), q = a < 0 ? -1 : 1, t = clamp(a / (a - b || 1), 0, 1), e = l(o.x + (o.tx - o.x) * t, o.y + (o.ty - o.y) * t);
        const ichida = Math.abs(a) < 1.3 && l(o.x, o.y) > -1.5 && l(o.x, o.y) < d; if (!ichida && (a * b > 0 || e < -1.5 || e > d + 0.5)) continue;
        o.tx = clamp(o.x + nx * q * 6, -19, 19); o.ty = clamp(o.y + ny * q * 6, -11.5, 11.5); if (ichida) { o.v = Math.max(o.v, 1.7); o.t0 = Math.min(o.t0, B.u); if (o.n === 'chokqol') o.n = 'bel'; }
      }
      B.joy = 1;
    }

    // Harakat: maqsadga odam tezlanishi bilan boradi, yo'lidagi odamni chetlab o'tadi
    function bayramYur(B, o, tx, ty, vm, ac, dt) {
      let dx = tx - o.x, dy = ty - o.y; const d = hyp(dx, dy), v = d < 0.03 ? 0 : Math.min(vm, Math.sqrt(7.4 * d)); if (d > 1e-6) { dx /= d; dy /= d; }
      let b = 0; if (d > 1.2) for (const e of B.P) { if (e === o) continue; const ex = e.x - o.x, ey = e.y - o.y, f = ex * dx + ey * dy, l = ey * dx - ex * dy; if (f > 0 && f < Math.min(2.2, d - 0.5) && Math.abs(l) < 0.85) b += (l > 0 ? -1 : 1) * (1 - f / 2.2) * (1.1 - Math.abs(l)); }
      if (b) { b = clamp(b, -0.9, 0.9); const c = Math.cos(b), s = Math.sin(b); [dx, dy] = [dx * c - dy * s, dx * s + dy * c]; }
      const ex = dx * v - o.vx, ey = dy * v - o.vy, e = hyp(ex, ey), k = e > ac * dt ? (ac * dt) / e : 1; o.vx += ex * k; o.vy += ey * k; return d;
    }

    const continue_ = (o, dt) => { if (!o.sk && !(o.p.sk && o.p.sk.k === 'yoy')) { o.x += o.vx * dt; o.y += o.vy * dt; } };
    // Yuzma-yuz quchoq: ko'krak ko'krakka, har biri sal o'z chapiga suriladi, boshlari yonma-yon turadi
    function quchJoy(B, o, e, dt) { const a = B.mx[2] + e, c = Math.cos(a), s = Math.sin(a); bayramYur(B, o, B.mx[0] - c * 0.165 + s * 0.075, B.mx[1] - s * 0.165 - c * 0.075, 1.8, 7, dt); o.yz = a; }
    // sajda qilayotgan sherigining oldini kesib o'tmaydi: o'z tomonidan, kerak bo'lsa orqasidan aylanib boradi. [x, y, joyigacha masofa]
    function sajdaYol(B, o, S) {
      const c = B.tp ? [S.x, S.y] : B.E, X = c[0] + Math.cos(QIBLA + o.jb) * o.jr, Y = c[1] + Math.sin(QIBLA + o.jb) * o.jr, d = hyp(X - o.x, Y - o.y), f = wrap(Math.atan2(o.y - c[1], o.x - c[0]) - QIBLA), bir = f * o.jb > 0, D = bir ? Math.abs(o.jb - f) : TAU - Math.abs(f) - Math.abs(o.jb), y = bir ? Math.sign(o.jb - f) : f < 0 ? -1 : 1;
      if (D < 0.55 || d < 0.5) return [X, Y, d]; const a = QIBLA + f + y * Math.min(D, 0.85), e = hyp(o.x - c[0], o.y - c[1]), r = Math.abs(f) < 1 ? Math.max(e, 1.6) : clamp(e, 1.5, 2.4); return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, d];
    }
    function bayram(m, w, pos, now, dt) {
      const B = w.bay || (w.bay = bayramBoshi(m, w, pos)), u = (B.u = m.goalT - m.phaseT - (m.t - now)), k = B.k, S = B.P[B.sc], T = B.tur; if (!B.joy && u > 0.6 * k) bayramJoy(B);
      for (const o of B.P) {
        const v = m.P[o.i].vw, tor = (a) => { const e = hyp(o.vx, o.vy), f = e > a * dt ? 1 - (a * dt) / e : 0; o.vx *= f; o.vy *= f; }; if (!v) continue;
        const havo = v.z > 0.01; o.yz = null;
        if (o.rol === 'gol') {
          const d = hyp(B.E[0] - o.x, B.E[1] - o.y);
          if (!B.tp) {
            if (!o.bor) { o.bor = 1; const n = o.r < 0.35 ? 'gol' : o.r < 0.7 && T !== 'quloq' && T !== 'gerb' ? 'bitta' : 'mushtlar'; if (T === 'samolyot') { qosh(o, n, 0.05, 0.4); qosh(o, 'qanot', 0.4); } else if (T === 'vertolyot') qosh(o, 'vertolyot', 0.25); else if (T === 'gerb') { qosh(o, n, 0.05, 0.45); qosh(o, 'gerb', 0.45); } else if (T === 'sovuq') qosh(o, 'sovuq', 0.75); else if (T === 'ishora') qosh(o, 'ishora', 0.15); else qosh(o, n, 0.05, 0.75 * k); }
            const uzun = T === 'samolyot' || T === 'vertolyot'; let tx = B.E[0], ty = B.E[1];
            if (T === 'samolyot') { const e = Math.atan2(ty - o.y, tx - o.x) + 0.34 * Math.sin((TAU * (u - 0.3)) / 1.6) * clamp(d / 3, 0, 1); tx = o.x + Math.cos(e) * d; ty = o.y + Math.sin(e) * d; }
            if (T === 'ishora') { const e = B.P[B.pc] || S; tx = (o.x + e.x) / 2; ty = (o.y + e.y) / 2; B.E = [tx, ty]; }
            if (T === 'sajda' && d < 1.1 && u > 0.5) o.yz = B.yuz;
            const sek = T === 'musht' || T === 'burilish' ? Math.min(clamp((1.65 * k - u) / 0.3, 0, 1), clamp((d - 1.1) / 1.5, 0, 1)) : 1; // sakrashdan oldin qadamini qisqartiradi
            if (u > o.t0) bayramYur(B, o, tx, ty, mix(2.6, YUGUR[T], sek), T === 'sovuq' ? 5 : 8, dt); else tor(3);
            const dd = T === 'ishora' ? hyp((B.P[B.pc] || S).x - o.x, (B.P[B.pc] || S).y - o.y) : d;
            if (T === 'tizza' ? u > 0.9 * k && ((d < 3 && hyp(o.vx, o.vy) > 3.4) || u > 1.65 * k) : T === 'ishora' ? dd < 0.75 || u > 2.6 * k : d < (T === 'burilish' || T === 'musht' ? 0.8 : T === 'sajda' ? 0.7 : 0.5) || u > (uzun ? 2.5 : T === 'sajda' ? 1.5 : T === 'burilish' || T === 'musht' ? 1.85 : 1.95) * k) {
              B.tp = Math.max(u, 0.01); o.kg = T === 'burilish' ? 1 : T === 'ishora' ? 0.1 : 0.45;
              if (T === 'tizza') { o.yer = 'tizza'; o.yt = u; for (const g of o.ish) g.b = Math.min(g.b, u - 0.1); qosh(o, o.r < 0.5 ? 'keng' : 'mushtlar', u - 0.05, u + 1); qosh(o, o.r < 0.5 ? 'mushtlar' : 'gol', u + 1); }
              else if (T === 'sajda') { for (const g of o.ish) g.b = Math.min(g.b, u - 0.1); qosh(o, 'keng', u - 0.1); o.yat = u + 0.12; }
              else if (T === 'musht') { v.vz = 2.9; o.sak = 1; almash(o, 'musht', u - 0.05); o.ish[o.ish.length - 1].b = u + 0.6; qosh(o, 'mushtlar', u + 0.6); }
              else if (T === 'burilish') { v.vz = 2.8; o.ay = { t: u, a: v.th, s: o.q }; almash(o, 'aylan', u - 0.05); o.ish[o.ish.length - 1].b = u + 0.36; qosh(o, 'yelkan', u + 0.36); }
              else if (T === 'samolyot') almash(o, 'mushtlar', u); else if (T === 'vertolyot') almash(o, 'gol', u); else if (T === 'gerb') { o.ish[o.ish.length - 1].b = u + 0.55; qosh(o, 'olqish', u + 0.55); } else if (T === 'ishora') { almash(o, 'quchoq', u + 0.12); const e = B.P[B.pc] || S; B.mx = [(o.x + e.x) / 2, (o.y + e.y) / 2, Math.atan2(e.y - o.y, e.x - o.x)]; } else if (T !== 'sovuq') almash(o, T, u - 0.1);
            }
          } else if (T === 'tizza') { const e = hyp(o.vx, o.vy); tor(e > 1.5 ? 4.6 : 6); o.yz = B.a; if (e > 1.4 && dt > 0) w.iz.push({ x: o.x + (Math.random() - 0.5) * 0.3, y: o.y + (Math.random() - 0.5) * 0.3, a: 1, vx: o.vx * 0.25, vy: o.vy * 0.25 }); }
          else if (T === 'ishora' && B.mx) { quchJoy(B, o, 0, dt); }
          else { if (!havo) tor(T === 'burilish' ? 9 : 6.5); o.yz = B.yuz; if (o.yat && u > o.yat && !o.yer && (u > 2.15 * k || Math.abs(wrap(v.th - B.yuz)) < 0.2) && !B.P.some((e) => e !== o && oldida(o.x, o.y, e.x, e.y))) { o.yer = 'sajda'; o.yt = u; almash(o, 'sajda', u + 0.2); } }
          if (T === 'sovuq' && u > 1.1) { o.yz = B.yuz; o.kg = 0.45; }
          o.hd = B.tp && T === 'quloq' ? -0.6 * o.q : 0;
        } else if (o.rol === 'sherik') {
          const pasci = T === 'ishora' && o.i === B.pc, jf = T === 'ishora' && !pasci && B.P[B.pc], cx = jf ? (S.x + jf.x) / 2 : S.x, cy = jf ? (S.y + jf.y) / 2 : S.y, past = T === 'tizza' || T === 'sajda', orq = o.n === 'quchoq' && !jf && !pasci && !past && B.tp > 0 && B.joy, r = pasci ? 0.5 : jf ? 0.62 : past ? (o.n === 'quchoq' ? 0.52 : 0.72) : orq ? 0.37 : o.n === 'quchoq' || o.n === 'silash' ? 0.5 : 0.8, e = !B.joy ? Math.atan2(o.y - S.y, o.x - S.x) : orq ? m.P[S.i].vw.th + PI * (o.bk < 0 ? 0.94 : -0.94) : B.tp || jf ? Math.atan2(B.ky - cy, B.kx - cx) + o.bk : Math.atan2(S.vy, S.vx) + o.bur, J = T === 'sajda' && B.joy ? sajdaYol(B, o, S) : null, tx = J ? J[0] : pasci ? S.x : cx + Math.cos(e) * r, ty = J ? J[1] : pasci ? S.y : cy + Math.sin(e) * r, d = J ? J[2] : hyp(tx - o.x, ty - o.y), f = Math.atan2(S.y - o.y, S.x - o.x);
          if (pasci && B.mx) { quchJoy(B, o, PI, dt); if (!o.kel) { o.kel = u; almash(o, 'quchoq', u + 0.05); } o.hd = 0; continue_(o, dt); continue; }
          if (o.kel) { // yetib keldi: yonida turadi, urgan odam siljisa ergashadi
            if (!havo) { if (d < 0.06) tor(7); else bayramYur(B, o, tx, ty, 2, 6, dt); } o.yz = f;
            if (past && S.yer && !o.yer && (o.n === 'quchoq' || o.n === 'silash') && u > S.yt + 0.35 + 0.3 * o.r) { o.yer = 'chok'; o.yt = u; o.n = T === 'sajda' ? 'suya' : o.n; almash(o, o.n, u + 0.15); } // u yerga tushgach yoniga cho'nqayadi
            if (o.n === 'sakra' && !pasci && !havo && v.vz === 0 && u < 3.25 * k && hyp(o.vx, o.vy) < 0.4 && u > o.kel + 0.3 && frac(u * 1.5 + o.r) < 0.35) v.vz = 1.9 + 0.5 * o.r;
          } else if (u < o.t0) tor(3);
          else if (!havo) { bayramYur(B, o, tx, ty, o.v, 6.2, dt); if (!pasci && (d < 0.3 || (B.tp && d < 0.6))) { o.kel = u; almash(o, past && !S.yer && o.n === 'quchoq' ? 'qarsak' : o.n, u - 0.05); } }
          o.hd = clamp(wrap(f - v.th), -1, 1);
        } else if (o.rol === 'uzoq') { // sherik darvozabon o'z tomonida quvonadi
          if (!o.kel) { const s = m.P[o.i].s; if (u > o.t0) bayramYur(B, o, o.x + s * 2, o.y, u < 1.2 ? 3.6 : 0.6, 5, dt); if (u > (1 + 0.4 * o.r) * k) { o.kel = u; if (o.r < 0.4) { v.vz = 2.5; o.sak = 1; almash(o, 'musht', u - 0.05); o.ish[o.ish.length - 1].b = u + 0.6; qosh(o, 'tepaqarsak', u + 0.7); } else almash(o, o.r < 0.7 ? 'tepaqarsak' : 'mushtlar', u); } } else if (!havo) tor(4);
          if (o.kel) o.yz = Math.atan2(S.y - o.y, S.x - o.x);
        } else { // afsus: to'xtaydi, keyin har kim o'zicha
          if (o.sk) { // yerda yotgan darvozabon: 1,2-1,6 soniya qimirlamaydi, keyin sekin turadi
            o.st += dt * (o.st < o.sk.U - 0.02 ? 1 : u < (1.15 + 0.4 * o.r) * k ? 0 : 0.85); o.sk.t = o.st + (m.t - now); o.x = pos[o.i][0]; o.y = pos[o.i][1]; o.vx = m.P[o.i].vx; o.vy = m.P[o.i].vy;
            if (o.st > o.sk.E) { o.p.sk = null; o.sk = null; o.vx = o.vy = 0; } else if (o.st > o.sk.E - 0.25 && !o.kel) { o.kel = u; qosh(o, o.n, u); }
          } else {
            if (!o.kel && u > o.t0) { o.kel = u; if (o.n === 'chokqol' || o.n === 'tizqol' || o.n === 'yerur') { o.yer = o.n === 'chokqol' ? 'chok' : 'tizlab'; o.yt = u; qosh(o, o.n, u); } else if (o.n === 'boshbel') { qosh(o, 'bosh', u, u + 1.25); qosh(o, 'bel', u + 1.25); } else if (o.n === 'yuz') { qosh(o, 'yuz', u, u + 1.3); qosh(o, 'osilgan', u + 1.3); } else if (o.n === 'dalda') { qosh(o, 'osilgan', u, u + 0.5); qosh(o, 'qarsak', u + 0.5, u + 1.6); qosh(o, 'dalda', u + 1.6); } else qosh(o, o.n, u); }
            if (o.kel && o.v && u > o.kel + 0.35) bayramYur(B, o, o.tx, o.ty, o.v, 3, dt); else tor(o.kel ? 5 : 3.2);
            o.hd = 0.22 * Math.sin(u * 2.1 + o.r * 9) * (o.n === 'dalda' ? 0 : 1);
          }
        }
        if (T === 'sajda' && u > 0.25 && o !== S && !o.sk && !o.yer && !havo) { const c = B.tp ? [S.x, S.y] : B.E, q = oldida(c[0], c[1], o.x, o.y); if (q) { bayramYur(B, o, o.x - QY * q * 3, o.y + QX * q * 3, 3.2, 9, dt); o.yz = null; if (o.rol === 'afsus') { o.tx = clamp(o.x - QY * q * 4, -19, 19); o.ty = clamp(o.y + QX * q * 4, -11.5, 11.5); } } }
        continue_(o, dt);
      }
      for (const a of B.P) for (const b of B.P) { if (b.i <= a.i || a.sk || b.sk) continue; const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 1e-3, yq = B.mx && (a.i === B.sc || a.i === B.pc) && (b.i === B.sc || b.i === B.pc), mn = yq ? 0.3 : (a.i === B.sc && b.n === 'quchoq' && b.kel) || (b.i === B.sc && a.n === 'quchoq' && a.kel) ? 0.34 : 0.44; if (d < mn) { const e = ((mn - d) / d) * 0.5 * Math.min(1, dt * 14), f = a.i === B.sc ? 0 : b.i === B.sc ? 2 : 1; a.x -= dx * e * f; a.y -= dy * e * f; b.x += dx * e * (2 - f); b.y += dy * e * (2 - f); } } // bir-birining ichiga kirib ketmaydi
      for (const o of B.P) { o.x = clamp(o.x, 0.45 - ML, ML - 0.45); o.y = clamp(o.y, 0.45 - MW, MW - 0.45); Object.assign(o.p, { x: o.x, y: o.y, vx: o.vx, vy: o.vy, dx: 0, dy: 0 }); pos[o.i][0] = o.x; pos[o.i][1] = o.y; }
      return B;
    }

    // Yerga tushgan holatlar: tizzada sirg'anish, tizzalab qolish, cho'nqayish. sakrash() bilan bir xil ko'rinishda qaytaradi
    function yerda(v, n, t, F, R) {
      if (n === 'sajda') return sajda(v, t, F, R);
      const h = v.h, e = n === 'tizza' ? eg([0, 0.25, 0.8, 1.4], [0.05, -0.4, -0.32, 0.02], t) : n === 'tizlab' ? eg([0, 0.4, 1.1], [0.05, 0.28, 0.4], t) : eg([0, 0.4, 1], [0.1, 0.46, 0.52], t), Z = [0, 0, 1], U = N([F[0] * Math.sin(e), F[1] * Math.sin(e), Math.cos(e)]), Fb = X(R, U), G = (f, r, z) => [v.x + F[0] * f + R[0] * r, v.y + F[1] * f + R[1] * r, z];
      const o = n === 'tizza' ? { P: [0, 0.47], K: [0.13, 0.16, 0.06], A: [-0.27, 0.19, 0.1], pt: -2.35 } : n === 'tizlab' ? { P: [-0.14, 0.36], K: [0.2, 0.15, 0.06], A: [-0.2, 0.13, 0.1], pt: -2.35 } : { P: [-0.06, 0.4], K: [0.3, 0.24, 0.45], A: [0.08, 0.17, 0.12], pt: -0.42 };
      const P = G(o.P[0], 0, o.P[1] * h), an = [], kn = [], pt = []; for (const q of [-1, 1]) { const j = li(q), A = G(o.A[0], q * o.A[1], o.A[2]), H = G(o.P[0], q * 0.09, o.P[1] * h - 0.02), K = G(o.K[0], q * o.K[1], o.K[2]); an[j] = A; pt[j] = o.pt; kn[j] = N(V(K, M(H, A, 0.5), -1)); }
      return { U, Rb: R, Fb, P, an, kn, pt };
    }

    // Sajda: avval tiz cho'kadi, keyin qo'llariga tayanib peshonasini yerga qo'yadi
    function sajda(v, t, F, R) {
      const h = v.h, a = ss(t / 0.5), b = ss((t - 0.42) / 0.62), Z = [0, 0, 1], G = (f, r, z) => [v.x + F[0] * f + R[0] * r, v.y + F[1] * f + R[1] * r, z], e = 0.12 * a + 1.93 * b;
      const U = N([F[0] * Math.sin(e), F[1] * Math.sin(e), Math.cos(e)]), Fb = X(R, U), pf = mix(-0.02, -0.2, b), pz = mix(0.47, 0.41, b) * h, P = G(pf, 0, pz), an = [], kn = [], pt = [];
      for (const q of [-1, 1]) { const j = li(q), A = G(-0.36, q * 0.13, 0.1), H = G(pf, q * 0.09, pz - 0.02), K = G(0.06, q * 0.14, 0.06); an[j] = A; pt[j] = -2.2; kn[j] = N(V(K, M(H, A, 0.5), -1)); }
      return { U, Rb: R, Fb, P, an, kn, pt, bu: b };
    }

    // Bayram paytidagi qo'llar. Burchak: [oldinga, tirsak, yonga, ichkariga]; nuqta: { T: qo'l boradigan joy, H: tirsak tomoni }
    const QOL = {
      gol: (q, t) => [2.42 + 0.1 * Math.sin(t * 7 + q), 0.42, 0.52, 0], bitta: (q, t, o) => (q === o.q ? [2.6 + 0.09 * Math.sin(t * 8), 0.35, 0.3, 0] : null), qanot: () => [0.04, 0.1, 1.45, 0],
      mushtlar: (q, t) => [0.42 + 0.2 * Math.sin(t * 12.5), 1.95 - 0.15 * Math.sin(t * 12.5), 0.4, 0.3], musht: (q, t) => (q > 0 ? [eg([0, 0.12, 0.3, 0.6], [0.1, 0.9, 2.9, 2.8], t), eg([0, 0.12, 0.3, 0.6], [1.7, 2.2, 0.12, 0.25], t), 0.14, 0] : [-0.4, 1.35, 0.35, 0]),
      aylan: () => [1.1, 1.9, 0.25, 0.8], yelkan: (q, t) => [eg([0, 0.16, 0.35], [1, -0.05, -0.32], t), eg([0, 0.16], [1.2, 0.05], t), eg([0, 0.2], [0.3, 0.62], t), 0], osmon: (q, t) => [2.72 + 0.03 * Math.sin(t * 2 + q), 0.34, 0.34, 0], keng: (q, t) => [0.3 + 0.08 * Math.sin(t * 5), 0.3, 1.18, 0],
      olqish: (q, t, o) => (q === o.q ? null : [0.35, 1.9, 0.3, 0.3]), sakra: (q, t, o) => (q === o.q ? [2.7 + 0.15 * Math.sin(t * 10), 0.3, 0.25, 0] : [0.5, 1.7, 0.4, 0.2]), osilgan: () => [0.03, 0.12, 0.09, 0],
      dalda: (q, t, o) => (q === o.q ? [1.5 + 0.45 * Math.sin(t * 6.5), 0.7 - 0.45 * Math.sin(t * 6.5), 0.25, 0] : [0.1, 0.4, 0.2, 0]),
    };
    function qolJoyi(n, q, t, o, c) { // c: { m, B, v, P, Q, U, Ft, Rt, H, lk, legs, sho }
      const Z = [0, 0, 1], G = (f, r, u) => V(V(V(c.Q, c.Ft, f), c.Rt, r), c.U, u), S = c.B.P[n === 'quchoq' && o.i === c.B.sc ? c.B.pc : c.B.sc], sp = S && c.m.P[S.i].vw.pose, out = [c.Rt[0] * q, c.Rt[1] * q, -0.45];
      if (n === 'quloq') return q === o.q ? { b: [q * 0.15, -0.085, -0.015], H: [c.Rt[0] * q, c.Rt[1] * q, -0.15], d: [-q * 0.12, 0.96, 0.22], m: [-q * 0.35, 0.1, 0.93] } : { T: V(V(V(c.P, c.Rt, q * 0.17), c.Ft, 0.03), Z, 0.1), H: [c.Rt[0] * q - c.Ft[0] * 0.5, c.Rt[1] * q - c.Ft[1] * 0.5, 0.1] };
      if (n === 'gerb') return q > 0 ? { T: G(0.16 + 0.12 * Math.max(0, Math.sin(t * 17)), -0.07, -0.15), H: out } : null;
      if (n === 'olqish') { const e = c.B.yuz + q * 0.12; return { T: V(c.sho, N([Math.cos(e), Math.sin(e), 0.75 + 0.08 * Math.sin(t * 7)]), 0.52), H: [0, 0, -1] }; } // tribunani ko'rsatadi
      if (n === 'sovuq') return { T: G(0.2 + 0.025 * q, -q * 0.12, -0.2 + 0.03 * q), H: out };
      if (n === 'bosh') return { bosh: 1 };
      if (n === 'yuz') return { b: [q * 0.062, 0.0, 0.135], H: out, d: [-q * 0.12, 0.98, -0.1], m: [q * 0.1, 0, -1] };
      if (n === 'niqob') return q === o.nq ? { b: [q * 0.115, -0.015, 0.125], H: [c.Rt[0] * q + c.Ft[0] * 0.2, c.Rt[1] * q + c.Ft[1] * 0.2, -0.35], d: [-q * 0.93, 0.32, 0.05], m: [0, 0.05, -1] } : null; // bosh va ko'rsatkich barmoq yuzning quyi qismini yopadi
      if (n === 'bel') return { T: V(V(V(c.P, c.Rt, q * 0.17), c.Ft, 0.03), Z, 0.1), H: [c.Rt[0] * q - c.Ft[0] * 0.55, c.Rt[1] * q - c.Ft[1] * 0.55, 0.1] };
      if (n === 'qarsak') return { T: G(0.31, q * (0.045 + 0.12 * Math.abs(Math.sin(t * 8))), -0.13), H: out, d: [c.Ft[0] - c.Rt[0] * q * 0.25, c.Ft[1] - c.Rt[1] * q * 0.25, 0.75], m: [-c.Rt[0] * q, -c.Rt[1] * q, 0] };
      if (n === 'tepaqarsak') { const e = Math.abs(Math.sin(t * 7)); return { T: G(0.16, q * (0.045 + 0.15 * e), 0.42), H: [c.Rt[0] * q, c.Rt[1] * q, 0.1], d: [c.Ft[0] * 0.25, c.Ft[1] * 0.25, 1], m: [-c.Rt[0] * q, -c.Rt[1] * q, 0] }; }
      if (n === 'vertolyot') return q > 0 ? { T: V(V(V(c.sho, Z, 0.44), c.Ft, 0.17 * Math.cos(t * 15)), c.Rt, 0.17 * Math.sin(t * 15)), H: [c.Rt[0], c.Rt[1], 0.3] } : null;
      if (n === 'tizqol') { const l = c.legs[li(q)]; return { T: V(M(l.hip, l.kn, 0.72), Z, 0.075), H: out }; }
      if (n === 'chokqol') { const l = c.legs[li(q)]; return { T: V(V(l.kn, c.Ft, 0.12), c.Rt, -q * 0.1), H: out }; }
      if (n === 'sajda') return { T: [c.H[0] + c.Rt[0] * q * 0.2 - c.Ft0[0] * 0.02, c.H[1] + c.Rt[1] * q * 0.2 - c.Ft0[1] * 0.02, 0.06], H: [c.Rt[0] * q - c.Ft0[0] * 0.6, c.Rt[1] * q - c.Ft0[1] * 0.6, 0.5], d: [c.Ft0[0], c.Ft0[1], -0.05], m: [0, 0, -1] };
      if (n === 'yerur') { const l = c.legs[li(q)]; return q > 0 ? { T: [c.P[0] + c.Ft[0] * 0.52 + c.Rt[0] * 0.16, c.P[1] + c.Ft[1] * 0.52 + c.Rt[1] * 0.16, 0.06 + 0.42 * Math.max(0, Math.sin(t * 7))], H: out } : { T: V(M(l.hip, l.kn, 0.72), Z, 0.075), H: out }; }
      if (n === 'ishora') { if (q !== o.q || !c.B.P[c.B.pc]) return null; const e = c.B.P[c.B.pc], d = hyp(e.x - o.x, e.y - o.y) || 1; return { T: V(c.sho, [(e.x - o.x) / d, (e.y - o.y) / d, 0.08], 0.51), H: [0, 0, -1] }; }
      if (!sp || S === o) return null;
      // sherigining gavdasidagi nuqta: f oldinga, r o'ngga, u bo'ynidan pastga (m)
      const TN = (sp, f, r, u) => { const a = N(V(sp.Q, sp.P, -1)); return V(V(V(sp.Q, sp.F, f), sp.R, r), a, -u); };
      if (n === 'quchoq') {
        const sF = sp.F, sR = sp.R, dx = o.x - S.x, dy = o.y - S.y, old = dx * sF[0] + dy * sF[1], yon = dx * sR[0] + dy * sR[1], a = yon < 0 ? -1 : 1, me = c.Rt[0] * sR[0] + c.Rt[1] * sR[1] < 0 ? -1 : 1; // me: qarama-qarshi turgan bo'lsa -1
        if (c.B.tur === 'ishora' && (o.i === c.B.sc || o.i === c.B.pc)) return q > 0 // yuzma-yuz quchoq: o'ng qo'l yelka oshib kuragiga, chap qo'l qo'ltiq ostidan beliga
          ? { T: TN(sp, -0.115, -0.045, 0.17 + 0.05 * Math.abs(Math.sin(t * 6)) * ss((t - 0.5) / 0.3)), H: [c.Rt[0] * 0.55, c.Rt[1] * 0.55, 0.9], d: [sR[0] * 0.75, sR[1] * 0.75, -0.62], m: sF }
          : { T: TN(sp, -0.085, 0.125, 0.33), H: [-c.Rt[0], -c.Rt[1], -0.35], d: [-sR[0], -sR[1], 0.12], m: [sF[0] * 0.9 - sR[0] * 0.2, sF[1] * 0.9 - sR[1] * 0.2, 0] };
        if (old < -0.2) return { T: TN(sp, 0.135, q * me * 0.06, q > 0 ? 0.2 : 0.27), H: [c.Rt[0] * q, c.Rt[1] * q, 0.35], d: [-sR[0] * q * me, -sR[1] * q * me, -0.28], m: [-sF[0], -sF[1], 0] }; // orqadan: qo'llari yelkasi osha ko'kragida
        const orqa = (c.Rt[0] * q) * sF[0] + (c.Rt[1] * q) * sF[1] < 0; // yonidan: orqadagi qo'l narigi yelkasida, oldingisi ko'kragida
        return orqa ? { T: TN(sp, -0.1, -a * 0.1, 0.06), H: [c.Rt[0] * q * 0.4, c.Rt[1] * q * 0.4, 0.8], d: [-sR[0] * a, -sR[1] * a, -0.12], m: [sF[0] * 0.7, sF[1] * 0.7, -0.6] } : { T: TN(sp, 0.135, a * 0.06, 0.22), H: out, d: [-sR[0] * a, -sR[1] * a, 0.35], m: [-sF[0], -sF[1], 0] };
      }
      if (n === 'suya') return q === o.q ? { T: V(TN(sp, -0.1, 0, 0.22), Z, 0.05 + 0.05 * Math.max(0, Math.sin(t * 9))), H: [c.Rt[0] * q, c.Rt[1] * q, 0.4], d: [c.Ft[0], c.Ft[1], -0.1], m: [0, 0, -1] } : null; // sajdadagi sherigining yelkasiga qoqadi
      if (n === 'silash') { const dx = S.x - o.x, dy = S.y - o.y, d = hyp(dx, dy) || 1; return q === o.q ? { T: V(V(V(sp.H, [dx / d, dy / d, 0], -0.08), Z, 0.12 + 0.012 * Math.sin(t * 14)), [-dy / d, dx / d, 0], 0.03 * Math.sin(t * 14)), H: [c.Rt[0] * q, c.Rt[1] * q, -0.55], d: [dx / d, dy / d, 0.12], m: [0, 0, -1] } : { T: V(V(sp.Q, [dx / d, dy / d, 0], -0.17), Z, 0.0), H: out, d: [dx / d, dy / d, 0.1], m: [0, 0, -1] }; }
      return null;
    }

    // Gol kamerasi: urgan odam yugurib keladigan tomonda turadi, uni kuzatib buriladi
    function kamera(m) {
      const B = m.vw && m.vw.bay; if (!B || !B.joy || B.u < 0.75 * B.k) return null; const o = m.P[B.sc].vw.pose, k = B.km, T = [o.P[0], o.P[1], mix(o.P[2], o.H[2], 0.4)], dt = m.P[B.sc].vw.dt; if (!k) B.km = T; else { const e = 1 - Math.exp(-dt * 7); for (let j = 0; j < 3; j++) k[j] += (T[j] - k[j]) * e; }
      const t = B.km; let dx = t[0] - B.kx, dy = t[1] - B.ky, d = hyp(dx, dy) || 1;
      if (d < 3.6) { const q = ((3.6 - d) / d) * (k ? 1 - Math.exp(-dt * 5) : 1); B.kx = clamp(B.kx - dx * q, -21.2, 21.2); B.ky = clamp(B.ky - dy * q, -13.2, 13.2); dx = t[0] - B.kx; dy = t[1] - B.ky; d = Math.max(1.2, hyp(dx, dy)); } // juda yaqin kelsa orqaga chekinadi
      return { x: B.kx, y: B.ky, h: B.kh, pitch: Math.atan2(B.kh - t[2], d), yaw: -Math.atan2(dy, dx), f: clamp(0.31 * d, 0.85, 2.7), fx: t[0], fy: t[1] };
    }

    /* ---------- Darvozabonning sakrashi ----------
       To'p tomondagi oyoq bilan itariladi, tana yonboshlab uchadi (ko'krak maydonga qaragan), ikkala qo'l to'pga boradi.
       Yonboshiga tushadi, tizzalarini yig'adi, qo'liga tayanib tizzasiga ko'tariladi va turadi. Bir joydan bir joyga sakramaydi. */
    function sakrash(v, k, t, vis, mine, F, R, b) {
      const h = v.h, q1 = (R[0] * k.ax.lx + R[1] * k.ax.ly) * k.side > 0 ? 1 : -1, W = [R[0] * q1, R[1] * q1, 0], Z = [0, 0, 1], T = k.T, L = k.L, r = clamp((t - k.U) / (k.E - k.U), 0, 1), RK = [0, 0.3, 0.55, 0.8, 1];
      const alT = Math.min(k.z < 1.2 ? mix(1.42, 1.2, clamp((k.z - 0.5) / 0.7, 0, 1)) : mix(1.2, 0.78, clamp((k.z - 1.2) / 0.7, 0, 1)), 0.25 + 6 * Math.max(0.05, T - 0.03));
      const holat = (t, x, y) => {
        const al = t < k.U ? eg([0, T * 0.4, T, L, L + 0.08], [0.08, alT * 0.4, alT, 1.44, 1.5], t) : eg(RK, [1.5, 1, 0.45, 0.14, 0.02], r);
        const fl = t < k.U ? eg([0, T, L], [0.26, 0.1, 0.04], t) : eg(RK, [0.04, 0.34, 0.62, 0.44, 0.26], r);
        let z = t < T ? eg([0, T * 0.35, T], [v.kz, Math.min(v.kz, Math.max(k.zp, v.kz - 0.08)) - 0.02, k.zp], t) : t < L ? k.zp - (k.zp - 0.17) * ((t - T) / (L - T)) ** 2 : 0.17 + 0.03 * Math.sin(PI * clamp((t - L) / 0.15, 0, 1));
        if (t > k.U) z = eg(RK, [0.17, 0.26, 0.53, 0.73, 0.86], r);
        const U = N([W[0] * Math.sin(al) + F[0] * fl, W[1] * Math.sin(al) + F[1] * fl, Math.cos(al)]), Rb = N(X(U, F)), Fb = X(Rb, U);
        return { U, Rb, Fb, P: [x, y, z * h] };
      };
      const C = [k.cx, k.cy, Math.max(0.12, k.z)];
      if (!v.ks) { // to'pga yetish uchun yelka qancha surilishi kerakligi bir marta hisoblanadi
        const o = holat(T, v.x + k.ax.lx * k.side * Math.max(0, k.v * T - (k.v * k.v) / 46), v.y + k.ax.ly * k.side * Math.max(0, k.v * T - (k.v * k.v) / 46)), a = V(V(o.P, o.U, SPINE * h), o.Rb, q1 * 0.1), g = [C[0] - a[0], C[1] - a[1], C[2] - a[2]], d = Math.hypot(g[0], g[1], g[2]) || 1, e = k.ok ? clamp(d - 0.55 * h, 0, 0.34) : 0;
        v.ks = [(g[0] / d) * e, (g[1] / d) * e, (g[2] / d) * e * 0.6];
      }
      const o = holat(t, v.x, v.y), { U, Rb, Fb } = o, P = V(o.P, v.ks, ss(t / T) * (1 - ss((t - T - 0.03) / Math.max(0.12, L - T)))), up = [-Rb[0] * q1, -Rb[1] * q1, -Rb[2] * q1];
      const dt = v.dt, an = [], kn = [], pt = [];
      for (const q of [-1, 1]) {
        const near = q === q1, j = li(q), f0 = v.kf[j], hip = V(P, Rb, q * 0.09 * h), tr = near ? V(V(hip, U, -0.79 * h), Fb, -0.05) : V(V(V(hip, U, -0.46 * h), Fb, 0.36), up, 0.02), ly = near ? V(V(hip, U, -0.7 * h), Fb, 0.16) : V(V(hip, U, -0.5 * h), Fb, 0.36);
        const off = near ? Math.min(0.14, T * 0.55) : 0.05, a = ss((t - off) / 0.13); let e = M(near ? V(f0, W, 0) : f0, tr, a); e = M(e, ly, ss((t - T) / Math.max(0.1, L - T + 0.05)));
        if (r > 0) {
          const hm = home(v, q, F[0], F[1]), G = (w, f, z) => [P[0] + W[0] * w + F[0] * f, P[1] + W[1] * w + F[1] * f, z];
          const A = near ? [G(-0.34, -0.06, 0.09), G(-0.02, -0.36, 0.1), G(0.03, -0.12, 0.13)] : [G(-0.42, 0.22, 0.08), G(-0.2, 0.24, FZ * h), G(-0.16, 0.18, FZ * h)], H2 = [e, ...A, [hm[0], hm[1], FZ * h]];
          e = [0, 1, 2].map((n) => eg(RK, H2.map((w) => w[n]), r));
        }
        e[2] = Math.max(e[2], 0.075); an[j] = e;
        kn[j] = near ? V(Fb, Z, r > 0.3 ? -0.15 : 0.1) : V(V([0, 0, 0], Fb, 1), up, 0.35 * (1 - r));
        pt[j] = near ? (r > 0 ? eg(RK, [-0.8, -0.8, -0.75, -0.4, 0], r) : mix(-0.5, -0.9, a)) : r > 0 ? eg(RK, [-0.5, -0.2, 0, 0, 0], r) : -0.6 * a;
      }
      const el = (q) => (mine && (v.kw || 0) > 0.3 ? V(V(V([0, 0, 0], U, -0.75), Rb, q * 0.62), Fb, 0.1) : r > 0.2 ? V([0, 0, 0.2], Rb, q * 0.8) : V(V([0, 0, 0], Fb, -0.25), Rb, q * 0.7));
      // qo'llar: to'pga, ushlasa bag'riga, ushlamasa yerga tushib tayanadi
      const hand = (q, Q, sho) => {
        const near = q === q1, c0 = k.ok ? C : V(V(C, W, -0.24), Z, C[2] > 0.5 ? -0.12 : 0.05), aim = k.ok ? M(c0, vis, ss((t - T + 0.07) / 0.07) * (t < T + 0.05 ? 1 : 0)) : c0, g = V(V(aim, Rb, q * 0.085), F, -0.05), ex = V(V(V(Q, U, 0.5), Rb, q * 0.12), Fb, 0.12), gd = V(V(V(Q, U, -0.18), Fb, 0.36), Rb, q * 0.22);
        let e = M(gd, g, ss(t / Math.max(0.1, T * 0.8)));
        if (mine) e = M(e, V(V(V(Q, U, -0.23), Fb, 0.245), Rb, q * 0.11), v.kw || 0); // to'pni ko'kragiga bosib oladi
        else {
          e = M(e, ex, ss((t - T - 0.02) / 0.1));
          e = M(e, near ? V(V(Q, U, 0.42), Fb, 0.2) : V(V(Q, Fb, 0.4), U, 0.02), ss((t - L + 0.06) / 0.16));
          if (r > 0) { const o = v.kf[li(-q1)], kne = V(V(P, F, 0.3), Rb, q * 0.14), A = near ? [e, [P[0] + W[0] * 0.5 + F[0] * 0.24, P[1] + W[1] * 0.5 + F[1] * 0.24, 0.05], [P[0] + W[0] * 0.42 + F[0] * 0.36, P[1] + W[1] * 0.42 + F[1] * 0.36, 0.09], V(gd, U, 0), gd] : [e, V(V(Q, Fb, 0.4), U, -0.1), kne, kne, gd]; e = [0, 1, 2].map((n) => eg(RK, A.map((w) => w[n]), r)); }
        }
        e[2] = Math.max(e[2], 0.045);
        // qo'l tezligi cheklangan, yelkaga nisbatan silliq boradi
        const H0 = v.kh || (v.kh = [null, null]), j = li(q), rel = V(e, sho, -1); if (!H0[j]) { const a = v.pose && v.pose.arms[j]; H0[j] = a ? V(a.ha, sho, -1) : rel; }
        H0[j] = M(H0[j], rel, 1 - Math.exp(-dt * mix(12, 34, ss(t / 0.08)))); return V(sho, H0[j], 1);
      };
      v.kw = mine ? clamp((v.kw || 0) + dt * 5, 0, 1) : 0;
      return { U, Rb, Fb, P, an, kn, pt, el, hand };
    }

    /* ---------- Poza: barcha bo'g'imlarning maydondagi o'rni ---------- */

    function pose(m, p, v, now, gk) {
      const { x, y, h, sp, dt, af, ar } = v, c = Math.cos(v.th), s = Math.sin(v.th), F = [c, s, 0], R = [-s, c, 0], Z = [0, 0, 1], i = p.i;
      const bay = m.vw.bay, bq = bay ? bay.P[i] : null, act = v.act, ta = act ? now - act.t : 9, vis = m.vw.vis, mine = m.b.owner === i;
      const sq = v.sm += (sp - v.sm) * (1 - Math.exp(-dt * 13)), amp = ss(sp / 0.9), gw = Math.max(ss((sq - 1.6) / 1.1), v.go), gs = Math.max(ss((sq - 3.5) / 3.6), 0.55 * v.go), d = v.d; // sq: silliqlangan tezlik
      const idle = (1 - amp) * Math.sin(now * (0.9 + (i % 4) * 0.13) + i * 1.3), tired = 1 - clamp(p.N / 100, 0, 1), br = Math.sin(now * (1.9 + 2.6 * tired) + i) * (0.0045 + 0.008 * tired);

      const pu0 = v.ph + v.po, ov = Math.cos(TAU * (pu0 - d / 2)); // ov: qaysi oyoq tayanchda (-1...1), tana shu tomonga sal og'adi
      /* tana og'ishi: tezlanish kuchi oyoqdan og'irlik markaziga o'tishi uchun tana shu tomonga yotadi */
      const tik = 1 - 0.45 * ss((sq - 2) / 2.6); // tez yugurganda tana tikroq turadi
      let low = (0.45 * v.gd + 0.75 * v.sh) * tik + 0.45 * v.st + 0.2 * v.ch + 0.45 * v.fl + 0.6 * v.brk + (gk ? 0.2 * v.gd : 0) + 0.5 * v.hol;
      let lf = 0.02 + 0.07 * gw * v.fw + 0.07 * gs + (af > 0 ? 0.082 : 0.03) * af + 0.24 * v.gd + 0.16 * v.sh + (0.4 + 0.12 * Math.sin(now * 17 + i)) * v.st * (act && act.k === 'adash' ? 0.25 : 1) + 0.92 * v.hol, ll = 0.052 * ar + 0.03 * idle - 0.03 * v.u.yon * amp * ov;
      low += 0.03 * Math.abs(ar) * gw; lf += v.u.og * gw + 0.022 * gw * Math.cos(TAU * (frac(2 * pu0) - d));
      let py = 0.12 * v.ld, ty = -0.75 * v.ld - 0.42 * v.tb, arm = 0, armP = 0, tau = 9, kw = 0;

      if (v.rw > 0.01) { // to'pni yumshatib oladi: ko'krakda orqaga yoysimon egiladi, oyoqda tizzasini bukadi
        const w = v.rw, u = v.rk; if (u === 'kokrak') { lf -= 0.36 * w; low += 0.35 * w; armP = 0.85 * w; } else if (u === 'kesish') { low += 0.7 * w; ll -= v.rq * 0.2 * w; lf += 0.12 * w; armP = 0.85 * w; } else if (u === 'yig') { low += 0.85 * w; lf += 0.8 * w; } else if (u === 'ushla') { low += 0.25 * w; lf += 0.12 * w; } else if (u === 'son') { lf -= 0.1 * w; low += 0.1 * w; armP = 0.65 * w; } else { low += (u === 'tag' ? 0.12 : 0.34) * w; armP = 0.42 * w; lf += (u === 'tag' ? 0 : 0.05) * w; }
      }
      pr2(v, 'kb', mine && Math.abs(v.ta) > 0.5 && v.tq ? 1 : 0, 18, dt);
      if (v.kb > 0.01) { low += 0.42 * v.kb * tik; armP = Math.max(armP, 0.5 * v.kb); if (Math.abs(v.ta) > 2) lf -= 0.1 * v.kb; } // to'p bilan burilish: past turadi, qo'llari muvozanat uchun ochiladi
      pr2(v, 'db', mine && !m.b.held && !gk && sp > 0.7 && !act ? 1 : 0, 9, dt); low += 0.2 * v.db * tik; lf += 0.13 * v.db;
      if (v.sb > 0.01) low += 0.12 * v.sb;
      if (v.sr > 0.01) { const k = clamp(v.lb / 0.45, -1, 1); low += 0.46 * v.sr; lf += 0.17 * v.sr; ll += 0.15 * k * v.sr; ty -= 0.3 * k * v.sr; } // past turib, yelkasi bilan ham o'sha tomonga aldaydi
      if (Math.abs(v.og) > 0.01) { ll += 0.24 * v.og; low += 0.2 * Math.abs(v.og); ty -= 0.18 * v.og; }
      if (Math.abs(v.fo) > 0.01) { ll += 0.36 * v.fo; low += 0.25 * Math.abs(v.fo); ty -= 0.4 * v.fo; }
      if (v.pn > 0.01) { low += 0.4 * v.pn; lf += 0.12 * v.pn; }
      if (v.bl > 0.01) { low = mix(low, 0.32, v.bl); lf = mix(lf, 0.1, v.bl); ty += 0.35 * v.bq * v.bl; ll -= 0.1 * v.bq * v.bl; }
      if (v.yo > 0.01) { const z = v.yk0 ? v.yk0.z : 0, a = v.yk0 ? clamp(Math.abs(v.yk0.dy), 0.3, 1.05) : 0.5; low += (z < 0.6 ? 0.8 : 0.35) * v.yo; lf += 0.16 * v.yo; ll += (z < 0.6 ? 0.14 : 0.5 * a) * v.yq * v.yo; }
      { const w = Math.abs(v.yk); if (w > 0.01) { ll += 0.17 * v.yk; low += 0.28 * w * tik; lf += 0.05 * w; } } // yelka bilan tiraladi
      if (v.tay > 0.01) { low += 0.34 * v.tay; lf += 0.17 * v.tay; }
      if (v.bo) ll -= 0.045 * v.bo;
      let bdn = 0; const ish = []; if (bq) for (const g of bq.ish) { const k = vaz(g, bay.u), o = TANA[g.n]; if (k < 0.004) continue; ish.push([g.n, k, bay.u - g.a, g]); lf += k * o[0]; low += k * o[1]; ll += k * o[2] * bq.q; bdn += k * o[3]; } // bayram holatlari
      if (v.afs > 0.01) lf += eg([0.2, 0.55, 1.1, 1.9], [-0.1, -0.08, 0.1, 0.06], now - v.afT) * v.afs; // avval orqaga egiladi, keyin boshini quyi soladi
      if (act) {
        if (act.k === 'tep') {
          tau = now - act.ti; const e = tau < 0 ? tau * clamp(0.24 / act.T, 1, 1.7) : tau, pw = act.pas ? 0.35 : act.pw, q = act.q; act.e = e;
          kw = ss((tau + act.T) / (act.u === 'tashqi' || act.u === 'tovon' ? Math.max(0.11, Math.min(0.2, act.T * 0.92)) : Math.min(0.11, act.T * 0.62))) * (1 - ss((tau - 0.17) / 0.17)); arm = kw;
          const us = act.u === 'tovon' ? 0.15 : act.u === 'tashqi' || act.u === 'uch' ? 0.4 : act.u === 'trivela' ? 0.8 : 1, lo = act.u === 'oshirma' ? 1 : 0;
          py += us * q * (0.35 + 0.65 * pw) * eg(BT, [-0.12, -0.62, 0.05, 0.6, 0.34, 0], e); ty += us * q * (0.3 + 0.7 * pw) * eg(BT, [0.18, 0.55, 0.05, -0.55, -0.38, 0], e);
          ll -= (us + (act.u === 'havodan' ? 1 : act.u === 'yonhavo' ? 1.7 : 0)) * q * (0.45 + 0.55 * pw) * eg(BT, [0.05, 0.2, 0.27, 0.2, 0.08, 0], e); lf += eg(BT, act.pas ? [0, 0.04, 0.1, 0.12, 0.06, 0] : [0.05, -0.16, -0.12, 0.16, 0.24, 0.06], e) * (act.pas ? 1 : pw) - lo * eg(BT, [0, 0.1, 0.24, 0.12, 0, 0], e); low += (act.u === 'tovon' ? 0.3 : 1) * eg(BT, [0.08, 0.3, 0.3, -0.1, -0.2 - 0.25 * pw, 0], e); if (act.u === 'yarimhavo' || act.u === 'uch') { const k = eg(BT, [0, 0.7, 1, 0.5, 0, 0], e); low += 0.35 * k; lf += (act.u === 'uch' ? 0.1 : 0.16) * k; } // kuchli zarbadan keyin oyoq uchiga ko'tariladi
        } else if (act.k === 'fint' && act.f === 'kroketa') { low += 0.3 * eg([0, 0.08, 0.2, 0.36], [0, 1, 0.7, 0], ta); ll += act.s * eg([0, 0.08, 0.18, 0.36], [0, -0.1, 0.16, 0], ta); armP = 0.5 * (1 - ss((ta - 0.2) / 0.2)); lf += 0.08;
        } else if (act.k === 'fint' && act.f === 'tortma') { const a = eg([0, 0.1, 0.24, 0.45], [0, 0.9, 1, 0], ta); low += 0.45 * a; lf -= 0.1 * a; armP = 0.55 * a; ty += act.s * 0.3 * eg([0, 0.12, 0.28, 0.45], [0, -0.6, 1, 0], ta);
        } else if (act.k === 'fint' && act.f === 'soxta') { const q = -act.s; ty += q * 0.4 * eg([0, 0.12, 0.2, 0.4], [0, 1, -0.4, 0], ta); lf += eg([0, 0.12, 0.22, 0.4], [0, -0.1, 0.14, 0], ta); low += 0.45 * eg([0, 0.1, 0.22, 0.4], [0, 0.5, 1, 0], ta); arm = ss(ta / 0.06) * (1 - ss((ta - 0.16) / 0.14)); act.e = Math.min(-0.08, -0.24 + ta * 1.2);
        } else if (act.k === 'fint' && (act.f === 'elastiko' || act.f === 'mettyus')) { const L = act.f === 'mettyus' ? 1 : 0.7; ll += act.s * L * eg([0, 0.09, 0.2, 0.4], [0, -0.3, 0.24, 0], ta); ty += act.s * L * eg([0, 0.09, 0.2, 0.42], [0, -0.35, 0.3, 0], ta); low += 0.55 * eg([0, 0.09, 0.2, 0.42], [0, 0.8, 1, 0], ta); lf += 0.1 * (1 - ss((ta - 0.2) / 0.2)); armP = 0.6 * (1 - ss((ta - 0.25) / 0.2));
        } else if (act.k === 'fint' && act.f === 'vkesim') { low += 0.5 * eg([0, 0.1, 0.22, 0.4], [0, 1, 0.7, 0], ta); lf += eg([0, 0.1, 0.22, 0.4], [0, -0.1, 0.16, 0], ta); ll += act.s * 0.15 * eg([0, 0.12, 0.24, 0.4], [0, -0.6, 1, 0], ta); armP = 0.5 * (1 - ss((ta - 0.2) / 0.2));
        } else if (act.k === 'fint' && act.f === 'kruyff') { const a = eg([0, 0.1, 0.24, 0.45], [0, 0.6, 1, 0], ta); low += 0.55 * a; lf += 0.12 * a; ll += act.s * 0.16 * a; ty += act.s * eg([0, 0.08, 0.2, 0.42], [0, -0.4, 0.45, 0], ta); arm = ss(ta / 0.06) * (1 - ss((ta - 0.12) / 0.12)); act.e = Math.min(-0.08, -0.24 + ta * 1.3); armP = 0.5 * ss((ta - 0.12) / 0.1) * (1 - ss((ta - 0.3) / 0.15));
        } else if (act.k === 'fint' && act.f === 'ruletka') { const a = ss(ta / 0.12) * (1 - ss((ta - 0.55) / 0.2)); low += 0.5 * a; lf -= 0.04 * a; ll += act.s * 0.12 * a; armP = 0.62 * a; ty += act.s * 0.25 * a;
        } else if (act.k === 'fint') {
          const L = act.f === 'gavda' ? 1 : 0.8; ll -= act.s * L * eg([0, 0.09, 0.18, 0.27, 0.42], [0, 0.26, 0.4, 0.08, 0], ta); ty -= act.s * L * eg([0, 0.1, 0.2, 0.32, 0.45], [0, 0.35, 0.5, 0.05, 0], ta);
          low += 0.55 * eg([0, 0.1, 0.2, 0.3, 0.45], [0, 0.4, 1, 0.6, 0], ta); lf += 0.12 * (1 - ss((ta - 0.2) / 0.2)); armP = 0.55 * (1 - ss((ta - 0.25) / 0.2));
        } else if (act.k === 'ol') { const a = ta < 0.09 ? ta / 0.09 : 1 - ss((ta - 0.24) / 0.3), u = act.u; low += (u === 'blok' ? 0.55 : 0.8) * a; lf += (u === 'uch' ? 0.24 : u === 'blok' ? 0.26 : 0.08) * a; armP = 0.8 * a; ll -= act.q * (u === 'ilmoq' ? 0.26 : u === 'blok' ? 0.04 : 0.12) * a; ty -= act.q * (u === 'ilmoq' ? 0.35 : 0.15) * a; }
        else if (act.k === 'hamla') { const u = ta / act.T, a = eg([0, 0.3, 0.7, 1, 1.25], [0, 0.85, 1, 0.9, 0], u); low += 0.62 * a; lf += eg([0, 0.3, 0.75, 1, 1.25], [0, 0.2, 0.1, 0.24, 0], u); armP = 0.8 * a; ty -= act.q * 0.3 * eg([0, 0.3, 0.9, 1.25], [0, -0.5, 1, 0], u); ll -= act.q * 0.07 * a; }
        else if (act.k === 'adash') { const a = eg([0, 0.12, 0.34, 0.6], [0.7, 1, 0.55, 0], ta); low += 0.5 * a; lf += 0.34 * a; ll += act.q * 0.16 * a; ty += act.q * 0.35 * a; armP = 0.85 * a; }
        else if (act.k === 'chiq') { const a = eg([0, 0.08, 0.2, 0.34], [0, 1, 0.7, 0], ta); low += 0.4 * a; lf += 0.16 * a; armP = 0.35 * a; }
        else if (act.k === 'panna') { const a = ss((ta - act.T) / 0.1) * (1 - ss((ta - act.T - 0.22) / 0.26)); lf += 0.42 * a; low += 0.25 * a; armP = 0.5 * Math.max(a, 0.6 * v.pn); }
        else if (act.k === 'yelka') { const a = eg([0, 0.07, 0.18, 0.42], [0, 1, 0.8, 0], ta); ll += act.s * 0.3 * a; low += 0.3 * a; ty -= act.s * 0.35 * a; }
        else if (act.k === 'turtki') { const a = eg([0, 0.09, 0.24, 0.5], [0, 1, 0.6, 0], ta); ll -= act.s * 0.3 * a; low += 0.28 * a; armP = 0.75 * a; }
        else if (act.k === 'bosh') { lf += eg([0, 0.05, 0.13, 0.35], [-0.12, -0.28, 0.42, 0], ta); armP = 0.8 * (1 - ss((ta - 0.2) / 0.25)); }
        else if (act.k === 'otish' && act.u === 'yumalat') { const e = ta - act.T, a = ss((e + 0.38) / 0.3) * (1 - ss((e - 0.2) / 0.42)); low += 1.45 * a; lf += 0.95 * a; ty += eg([-0.46, -0.2, 0.02, 0.16, 0.5], [0, 0.5, -0.05, -0.4, 0], e); py += eg([-0.46, -0.2, 0.02, 0.2, 0.5], [0, 0.22, 0, -0.18, 0], e); }
        else if (act.k === 'otish') { const e = ta - act.T, X0 = [-0.54, -0.26, -0.1, 0.02, 0.18, 0.6]; ty += eg(X0, [0, 0.95, 0.62, -0.1, -0.7, 0], e); py += eg(X0, [0, 0.55, 0.2, -0.1, -0.3, 0], e); lf += eg(X0, [0, -0.2, -0.06, 0.2, 0.46, 0], e); ll += eg(X0, [0, 0.16, 0.02, -0.16, -0.1, 0], e); low += eg(X0, [0, 0.35, 0.3, 0.25, 0.45, 0], e); } // yelka orqaga ochiladi, tana chapga og'ib, qo'l tepadan to'g'ri o'tadi
      }
      ez(v, 'za', v.z > 0.02 && !bq ? 0.6 : 0, 14, 9, dt); armP = Math.max(armP, v.za);
      const kl = 1 - Math.exp(-dt * 26); lf = v.lf += (clamp(lf, -0.4, 1) - v.lf) * kl; ll = v.ll += (clamp(ll, -0.55, 0.55) - v.ll) * kl; low = Math.min(low, act && act.k === 'otish' && act.u === 'yumalat' ? 1.45 : 0.85); low = v.low += (low - v.low) * (1 - Math.exp(-dt * 18));
      py = v.py += (py - v.py) * (1 - Math.exp(-dt * 40)); ty = v.ty += (ty - v.ty) * (1 - Math.exp(-dt * 40));

      // tosning tepa-past harakati: yerda prujinadek cho'kadi, havoda erkin tushish
      v.po *= Math.exp(-dt * 11); const pu = v.ph + v.po, s1 = Math.cos(TAU * (pu - 0.9)), rt = v.rs += (Math.max(0.9, v.rate) - v.rs) * (1 - Math.exp(-dt * 14)), tc = d / rt, u = frac(2 * pu), d2 = 2 * d; // pu: tananing yuqori qismi uchun faza
      let bob = 0; const wr = ss((0.5 - d) / 0.09);
      if (d < 0.5) { const tf = (0.5 - d) / rt, v0 = (G * tf) / 2; bob = u < d2 ? -((v0 * tc) / PI) * Math.sin((PI * u) / d2) : ((G * tf * tf) / 2) * (1 - (u - d2) / (1 - d2)) * ((u - d2) / (1 - d2)); bob *= wr; }
      bob = (bob + 0.02 * (1 - wr) * Math.cos(TAU * (u - 0.62))) * amp + (0.011 * v.gd * Math.sin(now * 12.5 + i) + 0.009 * v.tay * Math.sin(now * 7.5 + i * 2)) * (1 - amp); // himoyada oyoq uchida yengil sakrab turadi
      const base = mix(mix(0.946, 0.906, amp), mix(0.91, 0.893, gs), gw * amp);

      let U = N([F[0] * lf + R[0] * ll, F[1] * lf + R[1] * ll, 1]);
      // tos yugurganda oyoq bilan birga buriladi, yelka unga qarshi: burilish kuchi bir-birini yeydi
      const yP = py - s1 * amp * mix(mix(0.07, 0.14, gw), 0.2, gs), yT = ty + s1 * amp * mix(mix(0.08, 0.17, gw), 0.26, gs) + 0.25 * v.sh;
      const Fp = [c * Math.cos(yP) - R[0] * Math.sin(yP), s * Math.cos(yP) - R[1] * Math.sin(yP), 0], Rp = V([R[0] * Math.cos(yP), R[1] * Math.cos(yP), 0], F, Math.sin(yP));
      let Rt = V([R[0] * Math.cos(yT), R[1] * Math.cos(yT), 0], F, Math.sin(yT)), Ft = [F[0] * Math.cos(yT) - R[0] * Math.sin(yT), F[1] * Math.cos(yT) - R[1] * Math.sin(yT), 0]; Rt[2] = (0.075 * v.u.yon * ov + 0.05 * s1) * amp - 0.07 * v.bo; // tayanch tomondagi yelka pastroq
      const obl = 0.09 * amp * mix(0.05, 0.085, gw) * Math.cos(TAU * (pu - d / 2)) - 0.032 * v.bo; // havodagi oyoq tomonda tos sal tushadi

      const lk = -0.054 * (af < 0 ? clamp(sp / 3.5, 0, 1) : 1), lx = F[0] * af * lk - R[0] * ar * 0.049, ly = F[1] * af * lk - R[1] * ar * 0.049; // oyoqlar tezlanishga teskari tomonda turadi
      let hz = (base - 0.2 * Math.min(1.5, low) - (v.yk0 && v.yk0.z > 0.6 ? 0.05 : 0.2) * v.yo - (v.rk === 'yig' ? 0.24 * v.rw * (1 - v.yo) : 0)) * h + bob, ys = 0.02 * idle + 0.055 * v.bo + 0.08 * v.og - 0.05 * v.sqs - 0.016 * amp * (2 - gw) * ov, xs = 0.07 * v.db, P = [x + R[0] * ys + F[0] * xs, y + R[1] * ys + F[1] * xs, hz];
      if (act && act.k === 'otish' && act.T > 0.2) { const e = ta - act.T, r = act.u === 'yumalat', k = r ? eg([-0.46, -0.28, -0.04, 0.12, 0.62], [0, -0.03, 0.3, 0.34, 0], e) : eg([-0.54, -0.28, 0, 0.16, 0.66], [0, -0.07, 0.26, 0.34, 0], e); P[0] += F[0] * k; P[1] += F[1] * k; } // og'irlik orqadagi oyoqdan oldingisiga o'tadi
      if (v.yo > 0.01 && v.yk0) { const e = v.yq * 0.3 * clamp((Math.abs(v.yk0.dy) - 0.3) / 0.6, 0, 1) * ss(v.yo); P[0] += R[0] * e; P[1] += R[1] * e; }
      { // bosh bilan o'ynashda tana havoda to'p tomonga suriladi: peshona to'pga tegadi
        const ox = vis[0] - x - F[0] * 0.24, oy = vis[1] - y - F[1] * 0.24, on = p.role !== 'dv' && now - v.jt < 0.7 && v.z > 0.02 && m.b.owner < 0 && hyp(ox, oy) < 1.3 && !(act && act.k === 'bosh'), k = on ? Math.min(1, 0.42 / (hyp(ox, oy) || 1)) : 0, ol = act && act.k === 'ol' && ta < 0.2 ? clamp(hyp(act.p[0] - x, act.p[1] - y) - 0.8, 0, 0.34) : 0; // ol: to'p olishda tana to'p tomonga cho'ziladi
        const tn = v.tl && v.tl.find((e) => e.tan && now - e.tc < 0.18 && e.tc - now < 0.18); v.tnw = 0;
        if (tn && tn.tan !== 'son') { // ko'krak yoki peshona to'p sirtiga yetadi
          const T = Math.max(0, tn.tc - now), k = now < tn.tc ? ss(1 - (T - 0.02) / 0.15) : 1 - ss((now - tn.tc - 0.02) / 0.15), z = tn.tan === 'bosh' ? 0.8 * h : clamp(tn.C[2] - P[2], 0.2 * h, 0.42 * h), ex = tn.C[0] - v.vx * T - P[0] - U[0] * z, ey = tn.C[1] - v.vy * T - P[1] - U[1] * z, e = hyp(ex, ey) || 1, d = clamp(e - TR - (tn.tan === 'bosh' ? 0.1 : 0.12), -0.16, 0.42) * k; P[0] += (ex / e) * d; P[1] += (ey / e) * d; v.tnw = k;
        }
        pr2(v, 'hx', ol ? Math.cos(act.a) * ol : ox * k, ol ? 26 : on ? 20 : 9, dt); pr2(v, 'hy', ol ? Math.sin(act.a) * ol : oy * k, ol ? 26 : on ? 20 : 9, dt); P[0] += v.hx; P[1] += v.hy;
      }
      const D = ss(Math.max(v.D, v.by)), S = ss(v.S), DS = Math.max(D, S), hold = v.hold, air = v.z > 0.02 || D > 0.02 || S > 0.02;

      // tos ikkala tayanch oyoq yetadigan balandlikkacha tushadi
      let need = 0;
      if (!air) for (const g of v.legs) {
        if (!g.st) continue; const ex = g.x - P[0] - Rp[0] * g.q * 0.09 * h, ey = g.y - P[1] - Rp[1] * g.q * 0.09 * h, bal = (a, b, z) => z * h + Math.sqrt(Math.max(0.09, (0.985 * LEG * h) ** 2 - a * a - b * b)) + 0.02;
        const orq = ss((-ex * F[0] - ey * F[1] - 0.04) / 0.2), top = mix(bal(ex, ey, FZ), bal(ex + Math.cos(g.yaw) * 0.155 * h, ey + Math.sin(g.yaw) * 0.155 * h, 0.167), orq); // orqadagi oyoq tovonini ko'targan holda hisoblanadi
        need = Math.max(need, hz - top);
      }
      pr2(v, 'dr', clamp(need, 0, clamp(hz - 0.68 * h, 0, 0.32)), 24, dt); hz += v.z - v.dr; P[2] = hz;
      const Up = N(M(Z, U, 0.5)); Up[0] += F[0] * 0.05 * gw; Up[1] += F[1] * 0.05 * gw;
      const K = D > 0.001 && v.sk ? sakrash(v, v.sk, v.skt, vis, mine, F, R, m.b) : v.by > 0.001 && bq && bq.yer ? yerda(v, bq.yer, bay.u - bq.yt, F, R) : null;
      if (K) { U = N(M(U, K.U, D)); P = M(P, K.P, D); Rt = N(M(Rt, K.Rb, D)); Ft = N(M(Ft, K.Fb, D)); }
      if (S > 0.001) { // podkat: tos yerga yaqin, tana orqaga va yonga yotgan, bir qo'li yerda
        U = N(M(U, [-F[0] * 0.7 - R[0] * v.sS * 0.28, -F[1] * 0.7 - R[1] * v.sS * 0.28, 0.66], S));
        P = [P[0] - F[0] * 0.18 * S, P[1] - F[1] * 0.18 * S, mix(P[2], 0.2 * h, S)];
      }
      if (DS > 0.001) { const e = N(M(Up, U, DS)); Up[0] = e[0]; Up[1] = e[1]; Up[2] = e[2]; }
      const bend = N(M(N(M(Up, U, 0.62)), U, DS)), Q = V(P, bend, SPINE * h); Q[2] += br;

      /* oyoqlar */
      const uS = sp > 0.15 ? [v.vx / sp, v.vy / sp, 0] : F, wf = ss((v.fw - 0.15) / 0.6), run = Math.max(gw, gs);
      const sd = sp * tc, ahead = Math.min(mix(0.33, 0.3, gs), sd * mix(mix(0.44, 0.36, gw), 0.31, gs)), wd = mix(0.092, 0.058, gw * wf) + 0.16 * v.pn + 0.1 * v.gd * (gk ? 1.3 : 0.8) + 0.12 * v.sh;
      const strike = mix(mix(0.3, 0.12, gw), -0.1, gs) * wf, rise = mix(mix(0.8, 1, gw), 1.08, gs) * (0.35 + 0.65 * wf), kh = mix(mix(0.56, 0.45, gw), 0.28, gs), legs = [];
      const uM = N(V([uS[0] * wf, uS[1] * wf, 0], F, 1 - wf + 0.01));
      const tL = act && act.k === 'tep' ? act.ti - now : 9;
      if (act && act.k === 'tep') { const t = Math.max(0, tL), B = act.p || [vis[0] + m.b.vx * t, vis[1] + m.b.vy * t, vis[2] > 0.2 ? Math.max(0, vis[2] + m.b.vz * t - 4.9 * t * t) : 0]; act.B = act.B ? M(act.B, B, 1 - Math.exp(-dt * (tL < 0.05 ? 60 : 22))) : B; }
      for (const q of [-1, 1]) {
        let P0; const g = v.legs[li(q)]; let f = fz(v, q); const hip = V(V(P, Rp, q * 0.09 * h), Z, -0.02 - q * obl); if (DS > 0.001) { const e = V(V(P, K ? K.Rb : R, q * 0.09 * h), U, -0.02); hip[0] = mix(hip[0], e[0], DS); hip[1] = mix(hip[1], e[1], DS); hip[2] = mix(hip[2], e[2], DS); }
        if (act && act.k === 'tep' && q === act.q && tau > 0.18 && f < g.f - 0.5) act.dn = true; // tepgan oyoq keyingi qadam bo'lib yerga tushadi
        const kick = act && act.k === 'tep' && q === act.q && tau < 0.36 && !act.dn, sup = act && act.k === 'tep' && q !== act.q && tau < 0.12, step = act && act.k === 'fint' && q === -act.s && !act.sd;
        let an, pt, yaw = g.yaw, ky = 0, ko = 0.06 * q, set = false, put1 = false, uzoq = false; // uzoq: tovon to'liq ko'tarilsa ham oyoq yetmaydi
        if (f < g.f - 0.5) { g.w = false; if (!g.st) g.wr = true; } // wr: qo'nish kechikkan, oyoq hali havoda
        g.f = f;
        if (air !== g.air) { g.jp = true; g.air = air; }
        if (air) { const e = home(v, q, c, s); g.st = true; g.w = false; g.x = e[0]; g.y = e[1]; g.yaw = v.th + q * 0.14; g.ph = 0; }
        else if (!g.st && !g.w && !kick && !(v.tg && q === v.sq) && (f < Math.min(d, 0.45) || (g.wr && f < 0.72)) && !(g.pk > 0.45 && f < 0.22) && !(g.wr && f < 0.3 && g.an && g.an[2] > 0.14 * h)) { g.st = true; put1 = true; g.qs = false; g.ph = 0; v.tw[li(q)] = 0; v.tw[li(q) + '_'] = 0; if (g.an) { g.x = g.an[0]; g.y = g.an[1]; const a = hyp(af, ar); if (a > 5.5 && sp > 2.5) m.vw.iz.push({ x: g.x, y: g.y, a, vx: v.vx * 0.25, vy: v.vy * 0.25 }); } }
        // tananing og'irligi oyoqdan o'tib ketsa, tovon ko'tariladi, undan ham uzoqlashsa oyoq yerdan uziladi
        // e < 0: oyoq tovoni bilan tushgan, uchi ko'tarilgan. Ikkala holda ham yerga tegib turgan nuqta qimirlamaydi
        const roll = (e) => { const cs = Math.cos(e), sn = Math.sin(e), a = e < 0 ? -HT : PV, k = (a * (1 - cs) + FZ * sn) * h; return [g.x + Math.cos(g.yaw) * k, g.y + Math.sin(g.yaw) * k, (FZ * cs + a * sn) * h + v.z * (0.9 + 0.35 * (q > 0 ? 1 : 0.5))]; };
        let off = false;
        if (g.st && !air) { // tana burilsa, yerdagi oyoq uchida aylanadi (tovon siljiydi)
          const e = wrap(g.yaw - v.th), o = e - clamp(e, -0.9, 0.9);
          if (o) { const bx = g.x + Math.cos(g.yaw) * PV * h, by = g.y + Math.sin(g.yaw) * PV * h; g.yaw = wrap(g.yaw - clamp(o, -14 * dt, 14 * dt)); g.x = bx - Math.cos(g.yaw) * PV * h; g.y = by - Math.sin(g.yaw) * PV * h; yaw = g.yaw; }
        }
        if (g.st) {
          const k = clamp(f / d, 0, 1) * ss((sp - 0.1) / 0.4); let e = rise * Math.pow(clamp((k - kh) / (1 - kh), 0, 1), 1.35) * amp;
          if (k < 0.16) e = -strike * (1 - k / 0.16) * amp; if (!air && DS < 0.01) e = Math.max(e, Math.min(0.6, -(g.bt || 0) - 0.72)); // tizza oldinga ko'p chiqsa tovon ko'tariladi: to'piq bundan ortiq bukilmaydi
          if (put1) { g.ph = clamp(-(g.op || 0), -0.35, 0.9); const o = roll(g.ph); g.x += g.x - o[0]; g.y += g.y - o[1]; } // oyoq qayerga tushsa, o'sha yerda qoladi
          // oyoq yetmay qolsa, tovon aynan yetadigan burchakkacha ko'tariladi: kechiksa oyoq uchi yerda sudralib qolardi
          const lim = 0.985 * LEG * h; let zr = 0;
          if (!air && dist(hip, roll(0)) > lim) { let lo = 0, hi = 0; while (hi < 1.25 && dist(hip, roll(hi)) > lim) { lo = hi; hi += 0.15625; } if (dist(hip, roll(hi)) > lim) { uzoq = true; zr = (g.x - hip[0]) * uM[0] + (g.y - hip[1]) * uM[1] > 0 ? 0 : 1.25; } else { for (let j = 0; j < 5; j++) { const o = (lo + hi) / 2; if (dist(hip, roll(o)) > lim) lo = o; else hi = o; } zr = hi; } }
          if (!put1) g.ph += clamp((e - g.ph) * (1 - Math.exp(-dt * 45)), -26 * dt, 26 * dt); if (zr > g.ph) { g.ph = zr; if (put1) { const o = roll(zr); g.x += g.an[0] - o[0]; g.y += g.an[1] - o[1]; } } g.zr = zr; an = roll(g.ph); pt = -g.ph - (v.z > 0.03 ? 0.5 : 0);
          off = !air && ((f >= d && (sp >= 0.3 || f >= 0.72)) || kick || (v.tg && q === v.sq) || (uzoq && !sup && d < 0.52 && k > 0.5) || (!act && v.brk > 0.3 && sp > 1.5 && k > 0.45 && (hip[0] - an[0]) * uM[0] + (hip[1] - an[1]) * uM[1] > 0.24 && v.legs[li(-q)].f > 0.75) || (step && ta > 0.01 && ta < 0.13 && !put1));
          if (!off && !air && dist(hip, an) > 1.045 * LEG * h) {
            if (v.legs[li(-q)].st || (act && (act.k === 'tep' || act.k === 'fint'))) { off = true; if (f < d && !act) { jump(v, q, d); f = fz(v, q); } }
            else { const k = 1 - (1.04 * LEG * h) / dist(hip, an); g.x += (hip[0] - an[0]) * k; g.y += (hip[1] - an[1]) * k; } // ikkinchisi havoda: oyoq yerdan sudraladi
          }
        }
        // havodagi oyoq son va tizza burchaklari bilan yuradi: [son, tizza, yonga siljish]
        const bur = (k) => [mix(mix(eg(KS, SON[0], k), eg(KS, SON[1], k), gw), eg(KS, SON[2], k), gs) * GR * (1 + (v.u.tiz - 1) * gw), mix(mix(eg(KS, TIZ[0], k), eg(KS, TIZ[1], k), gw), eg(KS, TIZ[2], k), gs) * GR];
        const joy = (a, b, l) => { const f = (TH * Math.sin(a) + SH * Math.sin(a - b)) * h; return [hip[0] + uM[0] * f - uM[1] * l, hip[1] + uM[1] * f + uM[0] * l, hip[2] - (TH * Math.cos(a) + SH * Math.cos(a - b)) * h]; };
        const tes = (T) => { const ex = T[0] - hip[0], ey = T[1] - hip[1], f = ex * uM[0] + ey * uM[1], z = hip[2] - T[2], r = clamp(hyp(f, z) / h, 0.3, LEG * 0.997); return [Math.atan2(f, z) + Math.acos(clamp((TH * TH + r * r - SH * SH) / (2 * TH * r), -1, 1)), PI - Math.acos(clamp((TH * TH + SH * SH - r * r) / (2 * TH * SH), -1, 1)), ey * uM[0] - ex * uM[1]]; };
        const shank = (kn, e) => Math.atan2((e[0] - kn[0]) * F[0] + (e[1] - kn[1]) * F[1], kn[2] - e[2]);
        if (off) {
          const o = bur(0), o1 = tes(an); g.st = false; g.wr = f > 0.85; g.w = f < 0.72; g.f0 = f; g.df = [clamp(o1[0] - o[0], -1.3, 1.3), clamp(o1[1] - o[1], -1.3, 1.3), o1[2]]; g.rb = [an[0] - x, an[1] - y, an[2]]; g.k = 0; g.al = clamp(pt - (g.sh || 0), -0.9, 0.4); g.ph = 0;
        }
        if (!g.st) {
          const k = g.wr || (!kick && g.pk > 0.45 && f < 0.22) ? 1 : clamp((f - g.f0) / Math.max(0.05, 1 - g.f0), 0, 1), left = (1 - k) * (1 - g.f0) / rt;
          let LT = [x + uS[0] * ahead + R[0] * q * wd + lx, y + uS[1] * ahead + R[1] * q * wd + ly, FZ * h];
          if (sp < 0.7) LT = M([...home(v, q, c, s), FZ * h], LT, ss((sp - 0.15) / 0.5));
          const back = Math.min(0.2, 0.5 * sp * left) * wf; LT[0] += uS[0] * back; LT[1] += uS[1] * back; // yerga tushishdan oldin oyoq orqaga tortiladi
          if (sup && !act.sd) { // tayanch oyoq to'pning yoniga tushadi
            const ta_ = act.u === 'tashqi' ? act.face : act.a, ca = Math.cos(ta_), sa = Math.sin(ta_), B = act.B, tv = act.u === 'tovon', ddx = tv ? c * 0.12 + s * act.q * 0.13 : B[0] - ca * 0.07 + sa * act.q * 0.27 - x, ddy = tv ? s * 0.12 - c * act.q * 0.13 : B[1] - sa * 0.07 - ca * act.q * 0.27 - y, dl = hyp(ddx, ddy), mx = act.u === 'yuza' ? 0.5 : 0.43, kk = dl > mx ? mx / dl : 1; LT = [x + ddx * kk, y + ddy * kk, FZ * h];
          }
          chekU(LT, 0.13, v.th + q * 0.1);
          { const ex = LT[0] - hip[0], ey = LT[1] - hip[1], e = hyp(ex, ey), mx = Math.sqrt(Math.max(0.01, (0.98 * LEG * h) ** 2 - (hip[2] - LT[2]) ** 2)); if (e > mx) { LT[0] = hip[0] + (ex / e) * mx; LT[1] = hip[1] + (ey / e) * mx; } } // qadam faqat oyoq yetadigan joyga tushadi
          const e = ss(k), A0 = bur(k), A1 = bur(1), A2 = tes(LT), w0 = 1 - ss(k / 0.42), w2 = 1 - ss(k / 0.26), w1 = ss((k - 0.52) / 0.48), an1 = joy(A0[0] + g.df[0] * w0 + (A2[0] - A1[0]) * w1, Math.max(0.05, A0[1] + g.df[1] * w2 + (A2[1] - A1[1]) * w1), mix(g.df[2], A2[2], e)), lin = [x + mix(g.rb[0], LT[0] - x, e), y + mix(g.rb[1], LT[1] - y, e), mix(g.rb[2], LT[2], e) + (0.07 + 0.03 * Math.min(3, sp)) * (1 - 0.45 * v.sr) * Math.sin(PI * k) * (g.f0 > 0.8 ? 0.6 : 1)];
          const full = ss((0.9 - g.f0) / 0.35) * (g.qs ? 0.3 : 1); an = M(lin, an1, wf * amp * full); // qisqa tuzatish qadamida tizza baland ko'tarilmaydi
          if (step) { // aldab o'tish: oyoq to'pning oldidan aylanib, yon tomonga keng tushadi
            const hx = Math.cos(act.th), hy = Math.sin(act.th), o = -act.s, wide = act.f === 'gavda' ? 0.46 : 0.42; LT = [x + hx * 0.16 - hy * o * wide, y + hy * 0.16 + hx * o * wide, FZ * h];
            if (act.f !== 'gavda') { const u = clamp(ta / 0.2, 0, 1), e2 = Math.sin(PI * Math.min(1, u * 1.08)); an = M(an, [vis[0] + hx * 0.24 - hy * o * (0.36 * u - 0.12), vis[1] + hy * 0.24 + hx * o * (0.36 * u - 0.12), 0.23], ss(e2 * 1.15)); }
          }
          if (step) an = M(an, LT, ss((ta / 0.2 - 0.5) / 0.5)); an[2] = Math.max(an[2], FZ * h * 0.97);
          const k0 = ss(Math.min(g.k || 0, k) / 0.8), dy = wrap((sup ? act.face + clamp(wrap(act.a - act.face), -0.5, 0.5) * (act.u === 'tovon' ? 0 : 1) : v.th) + q * (sup ? 0.05 : 0.1) - g.yaw) * (k0 > 0.999 ? 1 : (ss(k / 0.8) - k0) / (1 - k0)); yaw = g.yaw = wrap(g.yaw + clamp(dy, -18 * dt, 18 * dt)); g.k = k; set = true;
        }

        /* to'pga tegadigan harakatlar */
        let pk = 0, ptA = 0, yk = 0, ptR = null; // ptR: kaft burchagi boldirga nisbatan
        const grabF = (T, k, tp, yw) => { const ex = T[0] - hip[0], ey = T[1] - hip[1], e = hyp(ex, ey), mx = 0.74 * h, cut = clamp((1.02 - e) / 0.22, 0, 1); k *= cut; if (e > mx) { T = [hip[0] + (ex / e) * mx, hip[1] + (ey / e) * mx, T[2]]; } an = M(an, T, k); pk = k; ptA = tp; yk = v.th + clamp(wrap(yw - v.th), -1.3, 1.3); };
        if (bq && bq.sak && q === bq.q && v.z > 0.01) grabF([hip[0] + F[0] * 0.24, hip[1] + F[1] * 0.24, hip[2] - 0.4 * h], ss(v.z / 0.14), -0.45, v.th); // sakrashda bir tizza ko'tariladi
        else if (kick && (act.u === 'uch' || act.u === 'trivela')) {
          // oyoq uchi: kalta siltanish, to'pga barmoq uchi tegadi. Trivela: oyoq ichkariga burilgan, tashqi tomoni bilan to'liq kuchda
          const tr = act.u === 'trivela', e = act.e, ca = Math.cos(act.a), sa = Math.sin(act.a), B = act.B, pw = act.pw, X0 = [-0.2, -0.085, 0, 0.07, 0.17, 0.3];
          const o = tr ? eg(X0, [-0.3, -0.62, -0.17, 0.4, 0.42 + 0.1 * pw, 0.25], e) : eg(X0, [-0.36, -0.56, -0.31, 0.04, 0.16, 0.1], e), z = tr ? eg(X0, [0.2, 0.42, 0.12, 0.36, 0.5 + 0.15 * pw, 0.25], e) : eg(X0, [0.14, 0.2, 0.1, 0.2, 0.3, 0.2], e), l = tr ? q * eg(X0, [0.02, 0.05, -0.05, 0.04, -0.12, -0.1], e) : 0;
          let T = [B[0] + ca * o - sa * l, B[1] + sa * o + ca * l, z + B[2]]; const ex = T[0] - hip[0], ey = T[1] - hip[1], ed = hyp(ex, ey), mx = 0.72 * h; if (ed > mx) { T[0] = hip[0] + (ex / ed) * mx; T[1] = hip[1] + (ey / ed) * mx; }
          an = M(an, T, kw); pk = kw; ptA = tr ? eg(X0, [-0.6, -1, -0.45, -0.3, -0.1, 0], e) : eg(X0, [-0.2, -0.45, 0.05, 0.15, 0.25, 0], e); yk = act.a - (tr ? q * 0.5 : 0);
        } else if (kick && (act.u === 'tovon' || act.u === 'tashqi')) {
          // tovon: oyoq to'pning oldiga o'tib, orqaga uradi. Tashqi tomon: oyoq ichkaridan tashqariga qisqa siltanadi
          const tv = act.u === 'tovon', e = act.e, ca = Math.cos(act.a), sa = Math.sin(act.a), B = act.B;
          const o = tv ? eg([-0.2, -0.09, 0, 0.07, 0.2], [-0.2, -0.5, -0.15, 0.16, 0.1], e) : eg([-0.2, -0.07, 0, 0.08, 0.2], [-0.16, -0.36, -0.15, 0.3, 0.26], e), z = tv ? eg([-0.2, -0.09, 0, 0.07, 0.2], [0.13, 0.22, 0.12, 0.27, 0.2], e) : eg([-0.2, -0.07, 0, 0.08, 0.2], [0.12, 0.17, 0.115, 0.22, 0.2], e);
          let T = [B[0] + ca * o - (tv ? 0 : c * 0.05), B[1] + sa * o - (tv ? 0 : s * 0.05), z + B[2]]; const ex = T[0] - hip[0], ey = T[1] - hip[1], ed = hyp(ex, ey), mx = 0.72 * h; if (ed > mx) { T[0] = hip[0] + (ex / ed) * mx; T[1] = hip[1] + (ey / ed) * mx; }
          an = M(an, T, kw); pk = kw; ptA = tv ? 0.25 : -0.4; yk = v.th - (tv ? 0 : q * 0.35);
        } else if (kick) {
          const bur = act.u === 'burama', pas = act.pas || bur, pw = act.pw, ca = Math.cos(act.a), sa = Math.sin(act.a), e = act.e, big = 0.72 + 0.28 * pw;
          const a = (pas ? eg(PT, PS, e * (bur ? 0.75 : 0.9)) * (bur ? 1.3 : 1) : eg(ZT, ZS, e) * (e > 0 ? 0.55 + 0.45 * pw : big)) * GR, b = (pas ? eg(PT, PK, e * (bur ? 0.75 : 0.9)) : eg(ZT, ZK, e) * (e < 0 ? big : 1)) * GR;
          let T = [hip[0] + ca * (TH * Math.sin(a) + SH * Math.sin(a - b)) * h, hip[1] + sa * (TH * Math.sin(a) + SH * Math.sin(a - b)) * h, hip[2] - (TH * Math.cos(a) + SH * Math.cos(a - b)) * h];
          const B = act.B, hit = pas ? [B[0] - ca * 0.16 + sa * act.q * 0.06, B[1] - sa * 0.16 - ca * act.q * 0.06, B[2] + 0.115] : [B[0] - ca * 0.18, B[1] - sa * 0.18, B[2] + (act.u === 'havodan' || act.u === 'yonhavo' ? 0.06 : act.u === 'yarimhavo' ? 0.17 : act.u === 'oshirma' ? 0.15 : 0.215)];
          if (act.u === 'yonhavo') { const u = Math.exp(-(((e + 0.05) / 0.12) ** 2)); T[0] -= sa * q * 0.26 * u; T[1] += ca * q * 0.26 * u; T[2] = mix(T[2], Math.max(T[2], B[2] + 0.1), u); } // oyoq yon tomondan aylanib keladi
          // tana to'pgacha yetmagan bo'lsa, farq zarba atrofida silliq yopiladi
          const far = 9 * clamp(tau, 0, 0.06); hit[0] += ca * far; hit[1] += sa * far; hit[2] += 0.5 * far * pw;
          const wh = Math.exp(-((tau / 0.055) ** 2)), ex = hit[0] - hip[0], ey = hit[1] - hip[1], ed = hyp(ex, ey), mx = 0.72 * h; if (ed > mx) { hit[0] = hip[0] + (ex / ed) * mx; hit[1] = hip[1] + (ey / ed) * mx; }
          T = M(T, hit, wh); T[2] = Math.max(T[2], pas ? 0.1 : 0.13);
          an = M(an, T, kw); pk = kw; ptR = pas ? 0.1 : -mix(0.55, 0.85, wh); yk = act.a + q * (pas ? (bur ? 0.85 : 1.25) * ss((e + 0.16) / 0.1) * (1 - ss((e - 0.1) / 0.14)) : -0.12); ky = pas ? 0.7 * q * kw : 0;
        } else if (act && act.k === 'ol' && q === act.q) { if (!g.st) {
          const u = act.u, k = ta < 0.08 ? ta / 0.08 : 1 - ss((ta - (act.hv ? 0.09 : u === 'blok' ? 0.2 : 0.14)) / 0.16), ca = Math.cos(act.a), sa = Math.sin(act.a), B = act.p;
          if (ta < act.T + 0.02) grabF([B[0] - ca * 0.3, B[1] - sa * 0.3, 0.12], 0.6 * k, 0.05, act.a + (u === 'uch' ? 0 : q * 0.9)); // oyoq to'p tomonga chiqadi, aniq tegishni v.te beradi
        } }
        else if (act && act.k === 'hamla' && q === act.q) { if (!g.st) { // oyoq uchi to'p bo'ladigan joyga cho'ziladi
          const u = clamp((ta - 0.24 * act.T) / (0.74 * act.T), 0, 1), ca = Math.cos(act.a), sa = Math.sin(act.a), l = Math.min(0.74 * h, (act.p[0] - hip[0]) * ca + (act.p[1] - hip[1]) * sa - 0.12), o = -(act.p[0] - hip[0]) * sa + (act.p[1] - hip[1]) * ca;
          const f0 = mix(0, Math.max(l, 0.25), ss(u)); grabF([hip[0] + ca * f0 - sa * o * ss(u), hip[1] + sa * f0 + ca * o * ss(u), 0.1 + 0.1 * Math.sin(PI * u)], ss(u * 3) * (1 - ss((ta - act.T - 0.03) / 0.1)), 0.18, act.a + q * 0.5); } }
        else if (act && act.k === 'otish' && act.T > 0.2) { // qarama-qarshi (chap) oyoq nishon tomonga qadam tashlaydi, o'ng oyoq uchida qoladi
          const e = ta - act.T, r = act.u === 'yumalat', l = r ? 0.6 : 0.5, w = ss(ta / 0.08) * (1 - ss((e - 0.34) / 0.34));
          if (q < 0) { const u = clamp((ta - 0.06) / (act.T - 0.16), 0, 1), f = mix(0.02, l, ss(u)) * (1 - 0.7 * ss((e - 0.3) / 0.36)); grabF([x + F[0] * f - R[0] * 0.1, y + F[1] * f - R[1] * 0.1, FZ * h + 0.13 * Math.sin(PI * u) + 0.06 * Math.sin(PI * clamp((e - 0.3) / 0.36, 0, 1))], 0.98 * w, 0.22 * Math.sin(PI * u), v.th - 0.08); }
          else { const u = ss((e + 0.16) / 0.26), b = r ? 0.3 : 0.14; grabF([x - F[0] * b * u + R[0] * 0.13, y - F[1] * b * u + R[1] * 0.13, FZ * h + (r ? 0.07 : 0.08) * u], 0.97 * w, -0.85 * u, v.th + 0.75 * (1 - u) + 0.15); }
        }
        else if (gk && now - (v.dk || -9) < 0.7 && v.z > 0.01 && q === 1) grabF([hip[0] + F[0] * 0.26, hip[1] + F[1] * 0.26, hip[2] - 0.36 * h], ss(v.z / 0.12), -0.4, v.th); // baland to'pga sakrashda bir tizza ko'tariladi
        else if (v.bl > 0.01 && q === v.bq) { grabF([x + F[0] * 0.24 + R[0] * q * 0.46, y + F[1] * 0.24 + R[1] * q * 0.46, 0.2], 0.97 * ss(v.bl), 0.1, v.th + q * 1.15); }
        else if (v.yo > 0.01) { // to'p tomondagi oyoq to'p yo'liga cho'ziladi, ikkinchisining tizzasi bukiladi
          const o = q === v.yq, K0 = v.yk0 || { dy: 0.6, z: 0.1 }, w = K0.z < 0.6 ? clamp(Math.abs(K0.dy) + 0.04, 0.4, 1.02) : 0.5, zz = K0.z < 0.6 ? clamp(K0.z, 0.09, 0.4) : 0.09;
          grabF(o ? [x + R[0] * q * w + F[0] * 0.16, y + R[1] * q * w + F[1] * 0.16, zz] : [x - F[0] * 0.3 + R[0] * q * 0.16, y - F[1] * 0.3 + R[1] * q * 0.16, 0.12], 0.97 * ss(v.yo), o ? 0.15 : -1, v.th + q * (o ? 0.9 : 0.3)); }
        else if (act && act.k === 'fint' && act.f !== 'soxta' && act.f !== 'kruyff') { // to'pga tegishlarni v.te beradi
        } else if (act && act.k === 'fint' && act.f === 'soxta' && q === -act.s && ta < 0.3) { // zarbadek siltanib, to'pni ichki tomon bilan yonga oladi
          const a = eg(ZT, ZS, act.e) * GR, b = eg(ZT, ZK, act.e) * GR, hx = Math.cos(act.th), hy = Math.sin(act.th), o = act.s, u = ss((ta - 0.13) / 0.08);
          const W = [hip[0] + hx * (TH * Math.sin(a) + SH * Math.sin(a - b)) * h, hip[1] + hy * (TH * Math.sin(a) + SH * Math.sin(a - b)) * h, hip[2] - (TH * Math.cos(a) + SH * Math.cos(a - b)) * h];
          grabF(W, ss(ta / 0.06) * (1 - u), a - b - 0.4, act.th);
        } else if (act && act.k === 'fint' && act.f === 'kruyff' && q === -act.s && ta < 0.42) { // pasdek siltanib, to'pni tayanch oyoq orqasiga tortadi
          const a = eg(PT, PS, act.e) * GR, b = eg(PT, PK, act.e) * GR, hx = Math.cos(act.th), hy = Math.sin(act.th), u = ss((ta - 0.08) / 0.08);
          const W = [hip[0] + hx * (TH * Math.sin(a) + SH * Math.sin(a - b)) * h, hip[1] + hy * (TH * Math.sin(a) + SH * Math.sin(a - b)) * h, hip[2] - (TH * Math.cos(a) + SH * Math.cos(a - b)) * h];
          grabF(W, ss(ta / 0.06) * (1 - u), a - b - 0.2, act.th);
        }
        else if (q === v.rq && v.rw > 0.01 && v.rk !== 'kokrak' && v.rk !== 'ushla') { if (!g.st || gk) {
          const k = v.rw, dx = vis[0] - x, dy = vis[1] - y, e = hyp(dx, dy) || 1, a = Math.atan2(dy, dx), u = v.rk;
          if (u === 'yig') grabF([x - F[0] * 0.26 + R[0] * q * 0.1, y - F[1] * 0.26 + R[1] * q * 0.1, 0.13], 0.96 * k, -0.9, v.th + q * 0.2); // bir tizzasini yerga qo'yib, to'pni bag'riga oladi
          else if (u === 'son') { // son: tizza to'p ostiga ko'tariladi, to'p songa tushadi
            const n = v.tl.find((o) => o.tan === 'son'), T = n ? Math.max(0, n.tc - now) : 0, C = n ? n.C : [hip[0] + F[0] * 0.3, hip[1] + F[1] * 0.3, 1], ex = C[0] - v.vx * T - hip[0], ey = C[1] - v.vy * T - hip[1], l = hyp(ex, ey) || 1, r = clamp(l + 0.12, 0.3, 0.42); grabF([hip[0] + (ex / l) * (r - 0.06), hip[1] + (ey / l) * (r - 0.06), clamp(C[2] - TR - 0.09, hip[2] - 0.33, hip[2] + 0.08) - SH * h * 0.97], k, -0.45, v.th);
          }
        } }
        { // rejalangan tegish: oyoq to'pga aynan shu lahzada, shu joyi bilan yetadi
          const e = v.te[li(q)]; if (e && e.k > 0.004 && !K) { const w = e.k, A = [0, 1, 2].map((k) => e.an[k] - (e.Y[k] * 0.0092 + e.U[k] * 0.0296) * h); an = M(an, A, w); if (pk < 0.01) { yk = e.yaw; ptA = e.pt; ptR = null; } else { yk = yk + wrap(e.yaw - yk) * w; if (ptR === null) ptA = mix(ptA, e.pt, w); } pk = Math.max(pk, w); }
        }
        g.pk = kick ? 0 : pk;
        if (pk > 0.02 && g.st && !kick) { g.x = mix(g.x, an[0], pk * 0.3); g.y = mix(g.y, an[1], pk * 0.3); }
        if (K) an = M(an, K.an[li(q)], D);
        if (S > 0.001) an = M(an, q === v.sS ? [P[0] + F[0] * 0.8 * h, P[1] + F[1] * 0.8 * h, 0.13] : [P[0] + F[0] * 0.16 * h + R[0] * q * 0.3, P[1] + F[1] * 0.16 * h + R[1] * q * 0.3, 0.09], S);

        chek(an, 0.12);
        // oyoq holati almashganda (yerga tushish, uzilish, yangi harakat) eski yo'lidan yangisiga 0,1 soniyada silliq o'tadi
        if (g.an && (put1 || off || g.jp)) { const o = g.st ? g.an : [g.an[0] - g.px + x, g.an[1] - g.py + y, g.an[2]]; g.re = [o[0] - an[0], o[1] - an[1], o[2] - an[2]]; g.rt = now; g.rd = act && act.k === 'tep' ? 0.1 : clamp(Math.hypot(...g.re) / 5.5, 0.1, 0.19); }
        const px0 = g.px, py0 = g.py; g.jp = false; g.px = x; g.py = y; const rk = 1 - ss((now - g.rt) / (g.rd || 0.1)); if (rk > 0) { an = V(an, g.re, rk); an[2] = Math.max(an[2], FZ * h * 0.97); }
        if (!g.st && g.an && DS < 0.01) { const o = [g.an[0] - px0 + x, g.an[1] - py0 + y, g.an[2]], e = dist(o, an), mx = (kick ? 24 : 7.5 + 1.4 * sp + 8 * (g.pk || 0)) * Math.min(dt, 0.05); if (e > mx) an = M(o, an, mx / e); } // havodagi oyoq tezligi odamnikidan oshmaydi
        if (g.st) chek(an, 0.12); else chekU(an, 0.12, g.oy === undefined ? yaw : g.oy); if (g.st) chek(P0 = [g.x, g.y, 0], 0.12), g.x = P0[0], g.y = P0[1];

        // tizza oyoq tekisligida bukiladi, tekislik son va oyoq uchining yo'nalishi o'rtasida
        const kd = v.th + wrap(yaw - v.th) * 0.45 + ko + ky, Rk = [-Math.sin(kd), Math.cos(kd), 0], e = N([an[0] - hip[0], an[1] - hip[1], an[2] - hip[2]]);
        const nk0 = X(e, Rk), nl = Math.hypot(nk0[0], nk0[1], nk0[2]), hn = V(nk0, F, 0.1 + 0.7 * (1 - Math.min(1, nl / 0.6))); // oyoq yonga juda cho'zilganda ham tizza oldinga bukiladi
        // tizza yo'nalishi oyoq o'qi atrofida cheklangan tezlikda buriladi: bir kadrda ag'darilib ketmaydi
        const perp = (a) => { const o = a[0] * e[0] + a[1] * e[1] + a[2] * e[2]; return N([a[0] - e[0] * o, a[1] - e[1] * o, a[2] - e[2] * o]); };
        const hF = K ? M(hn, K.kn[li(q)], D) : S > 0.001 ? M(hn, q === v.sS ? [0, 0, 1] : [F[0] * 0.8 + R[0] * q * 0.7, F[1] * 0.8 + R[1] * q * 0.7, 0.12], S) : hn, [kn, a2] = ik(hip, an, TH * h, SH * h, tizza(g, perp(hF), perp, e, dt)); an = a2; if (K && kn[2] < 0.055) kn[2] = mix(kn[2], 0.055, D); g.sh = shank(kn, an);
        if (set) { const k = g.k, al = mix(g.al, 0.12, ss(k / 0.4)); pt = mix(mix(-0.25 * Math.sin(PI * k), g.sh + al, wf * amp), strike, ss((k - 0.6) / 0.4)); }
        if (pk) yaw = yaw + wrap(yk - yaw) * pk; if (g.oy !== undefined) yaw = g.oy + clamp(wrap(yaw - g.oy), -24 * dt, 24 * dt); g.oy = wrap(yaw);
        // to'piq chegarasi: kaft va boldir orasi havoda 62..150 daraja. g.bt: boldirning kaft yo'nalishidagi qiyaligi
        g.bt = Math.atan2((an[0] - kn[0]) * Math.cos(yaw) + (an[1] - kn[1]) * Math.sin(yaw), kn[2] - an[2]); if (pk) pt = mix(pt, ptR === null ? ptA : g.bt + ptR, pk); if (!g.st) pt = clamp(pt, g.bt - 1.05, g.bt + 0.49);
        if (g.op !== undefined) pt = g.op + clamp(pt - g.op, -26 * dt, 26 * dt); g.op = pt;
        if (K) pt = mix(pt, K.pt[li(q)], D); if (S > 0.001) pt = mix(pt, q === v.sS ? 0.55 : -1, S);
        g.an = an;
        const Y = [Math.cos(yaw), Math.sin(yaw), 0], cp = Math.cos(pt), sn = Math.sin(pt), O = [-Y[1], Y[0], 0];
        const toe = [an[0] + Y[0] * (0.17 * cp + 0.035 * sn) + O[0] * q * 0.025, an[1] + Y[1] * (0.17 * cp + 0.035 * sn) + O[1] * q * 0.025, an[2] + 0.17 * sn - 0.035 * cp], heel = [an[0] - Y[0] * (0.035 * cp - 0.03 * sn), an[1] - Y[1] * (0.035 * cp - 0.03 * sn), an[2] - 0.035 * sn - 0.03 * cp];
        if (toe[2] < 0.024) toe[2] = 0.024;
        legs.push({ q, hip, kn, an, toe, heel, ax: N(M(D > 0.3 && K ? K.Rb : Rp, X(X(e, Rk), e), 0.8)) });
      }

      /* qo'llar: qarama-qarshi oyoq bilan birga siltanadi, tirsak yugurganda 90 darajada */
      const arms = []; let hands = null, bir = 0; // bir: to'p bitta kaftda (otish)
      const sw0 = amp * v.u.qol * (mix(mix(0.32, 0.6, gw), 1, gs) + 0.3 * v.go), el0 = Math.max(mix(mix(0.3, 1.45, ss((sp - 1.5) / 1.3)), 1.6, gs), 1.4 * ss(v.go * 1.6));
      for (const q of [-1, 1]) {
        const sA = Math.cos(TAU * (pu + v.rate * 0.044 + (q > 0 ? 0 : 0.5) - 0.88));
        let A = (sA > 0 ? 0.82 : 1) * sA * sw0 + mix(0.05, -0.16, gw) + 0.04 * idle, fl = el0 + amp * (0.12 * sA + gw * 0.42 * (sA * sA - 0.5)), out = 0.12 + (0.3 + v.u.keng) * gw + 0.04 * gs + (mine ? 0.13 * gw : 0) + (v.ll * q < 0 ? 0.75 : 0.3) * Math.abs(v.ll) + 0.32 * v.brk, inn = (0.42 + 0.5 * sA) * gw;
        let ust = 0, ush = 0; const put = (k, a1, f1, o1, i1) => { ust = 1 - (1 - ust) * (1 - clamp(k, 0, 1)); A = mix(A, a1, k); fl = mix(fl, f1, k); out = mix(out, o1, k); inn = mix(inn, i1, k); };
        if (v.gd > 0.01) put(v.gd * 0.72, gk ? 0.55 : 0.22, gk ? 1 : 0.85, gk ? 0.6 : 0.68, 0.1);
        if (v.tay > 0.01) put(v.tay * 0.75, 0.12 + 0.05 * Math.sin(now * 1.9 + i + q), 0.95, 0.42, 0.3);
        if (v.sh > 0.01) put(v.sh * 0.85, q > 0 ? -0.5 : 0.1, 0.9, 0.95, 0.1);
        if (v.sr > 0.01) put(v.sr * 0.8, 0.18 - 0.1 * q * clamp(v.lb / 0.45, -1, 1), 0.85, 0.78, 0.05);
        if (v.fl > 0.01) put(v.fl * 0.7, 0.2, 0.7, 0.95, 0);
        if (v.ch > 0) put(v.ch * 0.6, q === v.foot ? 0.35 : -0.5, 0.6, 0.7, 0);
        if (v.st > 0.01) put(v.st * 0.8, 0.75 + 0.35 * Math.sin(now * 15 + q), 0.5, 0.6, 0);
        if (armP > 0.01) put(armP, -0.1, 0.95, 1.05, 0.1);
        if (arm > 0.01) { // zarba: qarama-qarshi qo'l orqaga ochilib, keyin oldinga keladi
          const e = act.e, k = act.pas ? 0.5 : 0.6 + 0.4 * act.pw;
          if (q !== act.q) put(arm * k, eg(BT, [0.1, -0.95, -0.25, 0.95, 0.7, 0.1], e), eg(BT, [0.6, 0.35, 0.45, 0.9, 0.8, 0.6], e), eg(BT, [0.35, 1.32, 1.28, 0.7, 0.45, 0.15], e), 0.1);
          else put(arm * k, eg(BT, [0.1, 0.55, 0.05, -0.95, -0.75, 0], e), 0.8, eg(BT, [0.2, 0.6, 0.75, 0.8, 0.55, 0.15], e), 0);
        }
        if (act && act.k === 'otish' && act.u === 'yumalat') { const e = ta - act.T + 0.035; if (q === 1) put(ss(ta / 0.1) * (1 - ss((e - 0.3) / 0.28)), eg([-0.46, -0.26, -0.13, 0, 0.12, 0.24, 0.4], [0.55, -0.75, -0.6, 0.78, 1.75, 2.0, 1.2], e), eg([-0.46, -0.3, 0, 0.12, 0.3], [0.9, 0.15, 0.06, 0.12, 0.5], e), 0.1, 0); else put(ss(ta / 0.14) * (1 - ss((e - 0.14) / 0.25)), 0.75, 0.5, 0.4, 0); }
        else if (act && act.k === 'otish') { // to'g'ri qo'l pastdan orqaga, keyin tepadan aylanib o'tadi: to'p boshidan yuqorida qo'ldan chiqadi
          const e = ta - act.T + 0.04, au = e > 0.16; if (q === 1 && au && !act.ayl) { act.ayl = 1; const a = v.arm[li(1)]; if (a.p) a.p[0] += TAU; }
          if (q === 1) put(ss(ta / 0.12) * (1 - ss((e - 0.3) / 0.3)), eg([-0.54, -0.38, -0.26, -0.14, -0.05, 0, 0.07, 0.16, 0.3, 0.45], [0.7, -0.35, -1.35, -2.3, -2.95, -3.35, -4.05, -4.95, -5.7, -6.0], e) + (au ? TAU : 0), eg([-0.54, -0.4, -0.26, 0, 0.16, 0.4], [1.3, 0.5, 0.14, 0.06, 0.15, 0.5], e), eg([-0.54, -0.3, 0, 0.16], [0.15, 0.3, 0.12, 0.05], e), eg([0, 0.2, 0.4], [0, 0.5, 0.2], e));
          else put(ss(ta / 0.14) * (1 - ss((e - 0.22) / 0.25)), eg([-0.54, -0.3, -0.12, 0.04, 0.2], [0.7, 1.75, 1.6, 0.2, -0.5], e), eg([-0.54, -0.3, -0.1, 0.1], [0.9, 0.15, 0.3, 1.2], e), 0.22, 0); }
        { const w = Math.abs(v.yk); if (w > 0.01) { if (q * v.yk > 0) put(w * 0.8, -0.3, 1.5, 0.5, 0.5); else put(w * 0.6, 0.15, 0.9, 1, 0); } } // raqib tomondagi bilagi bilan tiraladi
        if (v.yo > 0.01) put(ss(v.yo), 0.35, 0.3, q === v.yq ? 1.05 : 0.8, 0);
        if (v.call > 0.01 && q === (i % 2 ? 1 : -1)) put(v.call, 2.6, 0.25, 0.2, 0);
        if (S > 0.01 && q === v.sS) put(S, 0.5, 0.5, 1.1, 0);
        let cu; for (const [n, k, t] of ish) { const a = QOL[n] && QOL[n](q, t, bq); if (a) put(k, a[0], a[1], a[2], a[3]); if (KAFT[n] !== undefined && k > 0.4) cu = KAFT[n]; }
        if (v.up > 0.01 && q === 1) put(v.up, 2.8 + 0.12 * Math.sin(now * 14), 0.15, 0.12, 0);
        { // qo'l og'irligi bor: burchaklar yangi holatga sakramaydi
          const a = v.arm[li(q)], n = [A, fl, out, inn]; if (!a.p) { a.p = n; a.v = [0, 0, 0, 0]; }
          const e = Math.exp(-45 * dt); for (let k = 0; k < 4; k++) { const d0 = a.p[k] - n[k], w0 = (a.v[k] + 45 * d0) * dt; a.p[k] = n[k] + (d0 + w0) * e; a.v[k] = (a.v[k] - 45 * w0) * e; }
          [A, fl, out, inn] = a.p;
        }
        const sho = V(V(V(Q, Rt, q * 0.185 * h), U, -0.03), Z, br * 1.4);
        const dirOf = (an, o) => N([0, 1, 2].map((k) => -U[k] * Math.cos(an) * Math.cos(o) + Ft[k] * Math.sin(an) * Math.cos(o) + Rt[k] * q * Math.sin(o)));
        let el = V(sho, dirOf(A, out), UA * h);
        const fd = dirOf(A + fl, out * 0.6), fd2 = N([0, 1, 2].map((k) => fd[k] - Rt[k] * q * inn * 0.6));
        let ha = V(el, fd2, FA * h);
        let bo = null, kf = null; // bo: qo'lning boshga nisbatan joyi, kf: kaftning yo'nalishi (odam.js aniq qo'yadi)
        const grab = (T, k, hi) => { ush = 1 - (1 - ush) * (1 - clamp(k, 0, 1)); const r = ik(sho, T, UA * h, FA * h, hi); el = M(el, r[0], k); ha = M(ha, r[1], k); };
        const boshga = (x, y, z, k, hi, d, m0, sh) => { const B = v.pose ? v.pose.H : V(Q, U, 0.235 * h), l = v.pose ? v.pose.look : [c, s]; grab(V(V(V(B, [-l[1], l[0], 0], x), Z, y - 0.09), [l[0], l[1], 0], z), k, hi); if (!bo || k > bo.k) { bo = { k, o: [x, y, z] }; kf = d ? { k, d, m: m0, b: 1 } : null; } };
        const boshda = (q, k) => boshga(q * 0.108, 0.152, 0.0, k, [R[0] * q + F[0] * 0.25, R[1] * q + F[1] * 0.25, -0.1], [-q * 0.72, 0.62, -0.3], [-q * 0.6, -0.8, 0]); // kaftlari tepada, tirsaklari yonda
        if (v.hol > 0.01) { const l = legs[li(q)]; grab(V(V(M(l.kn, l.hip, 0.14), F, 0.075), R, q * 0.025), v.hol, [R[0] * q - F[0] * 0.3, R[1] * q - F[1] * 0.3, 0]); } // charchaganda qo'lini tizzasiga tiraydi
        if (act && act.k === 'otish' && act.u === 'yumalat' && act.T > 0.2 && q < 0) { const l = legs[0], e = ta - act.T; grab(V(V(M(l.kn, l.hip, 0.2), F, 0.06), Z, 0.06), 0.95 * ss((e + 0.34) / 0.2) * (1 - ss((e - 0.2) / 0.3)), [-R[0] - F[0] * 0.3, -R[1] - F[1] * 0.3, 0.1]); } // bo'sh qo'li oldingi sonida
        if (v.bel > 0.01) grab(V(V(V(P, Rp, q * 0.165 * h), F, 0.03), Z, 0.1 * h), ss(v.bel), [R[0] * q - F[0] * 0.55, R[1] * q - F[1] * 0.55, 0.1]); // qo'llari belida
        if (v.bl > 0.01) grab(V(V(V(P, F, -0.17), R, q * 0.05), Z, 0.08), ss(v.bl), [R[0] * q - F[0] * 0.6, R[1] * q - F[1] * 0.6, 0]);
        if (v.qt > 0.01 && v.qp && q === v.qq) { const n = [v.qp.x - Math.cos(v.qp.th) * 0.15 - x, v.qp.y - Math.sin(v.qp.th) * 0.15 - y], l = hyp(n[0], n[1]), e = l > 0.8 ? 0.8 / l : 1; if (!v.qd || v.qt < 0.03) v.qd = { x: n[0] * e, y: n[1] * e }; else { pr2(v.qd, 'x', n[0] * e, 26, dt); pr2(v.qd, 'y', n[1] * e, 26, dt); } }
        if (v.qt > 0.01 && v.qd && q === v.qq) grab([x + v.qd.x, y + v.qd.y, 1.12 * h], ss(v.qt), [R[0] * q, R[1] * q, -0.7]);
        if (hold > 0.01 && !(bir && q > 0) && !(act && act.k === 'otish')) grab(M([x + F[0] * 0.3 + R[0] * q * 0.12, y + F[1] * 0.3 + R[1] * q * 0.12, P[2] + 0.24], V(V(V(Q, U, -0.12), Ft, 0.3), Rt, q * 0.12), D), hold * (1 - D), [R[0] * q - F[0] * 0.3, R[1] * q - F[1] * 0.3, -0.8]);
        if (v.reach > 0.01 && v.D < 0.35) { // qo'llar to'pni kuzatadi, lekin qo'l tezligidan tez emas
          const kt = v.kut && v.kut.t < 0.36 ? ss(v.kut.t / 0.08) : 0, T = [mix(vis[0], kt ? v.kut.p[0] : 0, kt) - x, mix(vis[1], kt ? v.kut.p[1] : 0, kt) - y, Math.max(0.12, mix(vis[2], kt ? v.kut.z : 0, kt))], o = v.rt || (v.rt = [0, 0, 1]); if (q < 0) { const l = Math.hypot(T[0] - Q[0] + x, T[1] - Q[1] + y, T[2] - Q[2]), k = l > 0.75 ? 0.75 / l : 1; for (const [j, b0] of [[0, Q[0] - x], [1, Q[1] - y], [2, Q[2]]]) pr2(o, j, b0 + (T[j] - b0) * k, 34, dt); }
          grab([x + o[0] + R[0] * q * 0.1, y + o[1] + R[1] * q * 0.1, o[2]], v.reach * 0.96 * (1 - ss(v.D / 0.35)), [R[0] * q, R[1] * q, -0.6]);
          const zq = o[2] - v.z, up = ss((zq - 1.0) / 0.35), dn = 1 - ss((zq - 0.4) / 0.35); kf = { k: v.reach * (1 - ss(v.D / 0.35)), d: [F[0] * (1 - up) * 0.8 - R[0] * q * 0.28 * up, F[1] * (1 - up) * 0.8 - R[1] * q * 0.28 * up, up - dn * 0.9 - 0.12], m: N([F[0] * (0.15 + 0.85 * up + 0.5 * dn) - R[0] * q * 0.25, F[1] * (0.15 + 0.85 * up + 0.5 * dn) - R[1] * q * 0.25, 1 - up]) }; } // baland to'pga barmoqlar tepaga (W), pastga barmoqlar yerga, o'rtada kaftlar tepaga else if (q < 0) v.rt = null;
        if (K && K.hand) { const o = V(Q, K.Rb, q * 0.185 * h); grab(K.hand(q, Q, o), D, K.el(q)); }
        for (const [n, k, t] of ish) if (!QOL[n] || !QOL[n](q, t, bq)) { const o = qolJoyi(n, q, t, bq, { m, B: bay, v, P, Q, U, Ft, Rt, Ft0: F, H: v.pose ? v.pose.H : V(Q, U, 0.235 * h), lk: v.pose ? v.pose.look : [c, s], legs, sho }); if (!o) continue; if (o.bosh) boshda(q, k); else if (o.b) boshga(...o.b, k, o.H, o.d, o.m); else { grab(o.T, k, o.H); if (o.d && (!kf || k > kf.k)) kf = { k: o.kk === undefined ? k : k * o.kk, d: o.d, m: o.m }; } }
        if (S > 0.01 && q !== v.sS) grab([P[0] - F[0] * 0.42 + R[0] * q * 0.36, P[1] - F[1] * 0.42 + R[1] * q * 0.36, 0.05], S, [-F[0], -F[1], 0.3]);
        if (v.afs > 0.01) boshda(q, ss(v.afs)); // boy berilgan imkoniyat: ikki qo'li bilan boshini ushlaydi
        chek(el, 0.05); chek(ha, 0.05); arms.push({ q, sho, el, ha, cu: v.afs > 0.3 ? -0.2 : cu, ov: 1 - (1 - ust) * (1 - ush), gr: ush, bo, kf }); // ov: qo'lning alohida vazifasi bor, gr: panja aniq joyga yetishi kerak
        hands = hands ? M(hands, act && act.k === 'otish' && act.pr ? V(ha, N([ha[0] - el[0], ha[1] - el[1], ha[2] - el[2]]), 0.13) : ha, act && act.k === 'otish' && act.pr ? mix(0.5, 1, ss((ta - 0.04) / 0.14)) : 0.5) : ha; if (act && act.k === 'otish' && act.pr && q > 0) bir = ss((ta - 0.04) / 0.14);
      }
      // bosh tik turishga intiladi: tana og'sa ham ko'z gorizontal qoladi
      const ht = v.th + v.hd * (1 - 0.4 * D), look = [Math.cos(ht), Math.sin(ht)], nk = N(M(N(M(Z, U, 0.62 - 0.35 * S)), N(V(U, Z, 0.3)), D));
      const H = V(V(Q, nk, 0.235 * h), [look[0], look[1], 0], 0.02 + 0.05 * clamp(bdn, 0, 1));
      const bd = hyp(vis[0] - x, vis[1] - y);
      ez(v, 'dn', bq ? clamp(bdn, -0.75, 0.75) : v.afs > 0.3 ? 0.42 * ss((now - v.afT - 0.6) / 0.5) - 0.08 : act && act.k === 'panna' && ta > act.T - 0.05 ? 0.75 : p.sb ? 0.12 : clamp(Math.atan2(H[2] - vis[2], Math.max(0.6, bd)), -0.5, 0.75) * (mine && !act && !v.tq && p.touchT > 0.12 && frac(now * 0.7 + i * 0.31) < 0.45 ? 0.2 : 1), 6, 6, dt); // to'p bilan yurganda ham maydonga qarab oladi
      return { F, R, U, Up, P, Q, H, look, dn: v.dn, bu: K && K.bu ? K.bu * D : 0, legs, arms, hands, hb: V(hands, M([0, 0, -0.12], K ? V([0, 0, 0], K.Fb, 0.08) : [0, 0, -0.12], D), 1 - bir) };
    }

    /* ---------- To'p: oyoq yoki qo'ldan chiqadi ---------- */

    function ball(m, x, y, z, dt) {
      const w = m.vw, b = m.b, now = w.now;
      let q = [x, y, z];
      // qo'ldan chiqqanda kaftdan o'z yo'liga silliq o'tadi; qolgan paytda to'p aynan sim.js dagi yo'lida
      if (w.hq >= 0 && !b.held && w.ball) { w.qo = [w.ball[0] - q[0], w.ball[1] - q[1], w.ball[2] - q[2]]; w.qt = now; if (Math.hypot(...w.qo) > 1.2) w.qo = null; }
      if (w.qo) { const k = 1 - ss((now - w.qt) / 0.14); if (k > 0) q = V(q, w.qo, k); else w.qo = null; }
      { // darvozabon ushlaganda to'p teggan joyidan qo'liga silliq o'tadi
        const p = b.held && b.owner >= 0 ? m.P[b.owner] : null;
        if (p && p.vw.pose) { const e = p.vw.pose.hb; if (w.hq !== p.i) { w.hq = p.i; w.ho = w.ball ? V(w.ball, e, -1) : [0, 0, 0]; w.ht = now; } q = V(e, w.ho, 1 - ss((now - w.ht) / 0.16)); } else w.hq = -1;
      }
      // aylanish sim.js dagi haqiqiy aylanishdan: yumalaganda yo'lga teng, sirg'alganda sekinroq, havoda orqaga yoki yonga
      if (!b.held && dt !== 0) {
        const t = now - (w.bt === undefined ? now : w.bt), e = Math.min(1.1, (hyp(b.sx, b.sy) * t) / TR), l = hyp(b.sx, b.sy) || 1;
        const bur = (kx, ky, kz, an) => { const c = Math.cos(an), s = Math.sin(an), k = 1 - c, A = [k * kx * kx + c, k * kx * ky - s * kz, k * kx * kz + s * ky, k * kx * ky + s * kz, k * ky * ky + c, k * ky * kz - s * kx, k * kx * kz - s * ky, k * ky * kz + s * kx, k * kz * kz + c], B = w.R, n = []; for (let r = 0; r < 3; r++) for (let j = 0; j < 3; j++) n.push(A[r * 3] * B[j] + A[r * 3 + 1] * B[3 + j] + A[r * 3 + 2] * B[6 + j]); w.R = n; };
        if (e > 1e-4) bur(-b.sy / l, b.sx / l, 0, e); if (Math.abs(b.w) > 0.01) bur(0, 0, 1, clamp(b.w * 9 * t, -0.8, 0.8));
      }
      w.bt = now;
      w.ball = q;
      return q;
    }

    return { event, update, ball, kamera };
  };
})();
