/* OWFootball ovozlari. To'pga tegish, devor, qo'lqop va tribuna: haqiqiy yozuvlar (ovoz-data.js, uni ovoz-yig.py kesadi).
   Hushtak, ustun, to'r, sirpanish va menyu belgilari shu yerda hisoblab yasaladi, bo'lib-bo'lib (function*), o'yin qotib qolmaydi.
   Muxlislarda uzluksiz fon YO'Q: faqat biror narsa bo'lganda chiqadigan qisqa ovozlar, orasida jimlik. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./ovoz-data.js')); else root.Ovoz = factory(root.OvozData || {});
})(typeof self !== 'undefined' ? self : this, function (DATA) {
  'use strict';
  const SR = 32000, TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const tasod = (s) => { let a = (s | 0) % 2147483647 || 1; return () => (a = (a * 16807) % 2147483647) / 2147483647; };

  /* ---------- Hisoblash asboblari ---------- */
  // ikkinchi tartibli filtr. tur: 'p' pastini o'tkazadi, 'y' yuqorisini, 'o' faqat oraliqni
  function filtr(x, tur, f, Q, sr) {
    const w = (TAU * Math.min(f, sr * 0.45)) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * Q), a0 = 1 + al, a1 = (-2 * c) / a0, a2 = (1 - al) / a0; let b0, b1, b2;
    if (tur === 'p') { b1 = (1 - c) / a0; b0 = b2 = b1 / 2; } else if (tur === 'y') { b1 = -(1 + c) / a0; b0 = b2 = -b1 / 2; } else { b0 = al / a0; b1 = 0; b2 = -b0; }
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const y = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) { const v = x[i], q = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = q; y[i] = q; }
    return y;
  }
  const bosh = (s, sr) => new Float32Array(Math.round(s * (sr || SR)));
  const shovqin = (s, r, sr) => { const x = bosh(s, sr); for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1; return x; };
  // so'nadigan tebranish: f0 dan f1 ga siljiydi, d: so'nish vaqti
  function ton(x, f0, f1, d, v, t0) { let ph = 0; const n0 = Math.round((t0 || 0) * SR), n1 = Math.min(x.length, n0 + Math.ceil(d * 9 * SR)); for (let i = n0; i < n1; i++) { const t = (i - n0) / SR; ph += (TAU * (f1 + (f0 - f1) * Math.exp((-t * 2) / d))) / SR; x[i] += Math.sin(ph) * v * Math.exp(-t / d) * Math.min(1, t * 1500); } return x; }
  function qosh(x, y, v, n0) { for (let i = 0; i < y.length && i + (n0 || 0) < x.length; i++) x[i + (n0 || 0)] += y[i] * v; return x; }
  const sondir = (y, d, a) => { for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] *= Math.exp(-t / d) * Math.min(1, t / (a || 0.0008)); } return y; };
  // qisqa shovqin: f atrofida, d soniyada so'nadi
  const shuv = (s, r, f, Q, d, a) => sondir(filtr(shovqin(s, r), 'o', f, Q, SR), d, a);
  // eng baland joyi v bo'ladi, boshi va oxiri chertmaydi
  function tayyor(x, v, halqa) { let m = 1e-9, o = 0; for (const q of x) o += q; o /= x.length; for (let i = 0; i < x.length; i++) { x[i] -= o; m = Math.max(m, Math.abs(x[i])); } const n = Math.min(400, x.length >> 2); for (let i = 0; i < x.length; i++) x[i] *= (v / m) * (halqa ? 1 : Math.min(1, (x.length - 1 - i) / n, (i + 1) / 6)); return x; }
  const nota = (x, f, v, t0, d) => { ton(x, f, f, d || 0.16, v, t0); ton(x, f * 3.98, f * 3.98, (d || 0.16) * 0.28, v * 0.22, t0); return x; }; // yumshoq yog'och cholg'u

  /* ---------- Maydondagi tovushlar ---------- */
  const HUSHTAK = (s) => { const r = tasod(77), x = bosh(s + 0.06), h = filtr(shovqin(s + 0.06, r), 'o', 3000, 3, SR); let p1 = 0, p2 = 0; for (let i = 0; i < x.length; i++) { const t = i / SR, k = Math.min(1, t / 0.018, Math.max(0, (s + 0.05 - t) / 0.05)), tr = Math.sin(TAU * 33 * t), f = 2860 + 70 * tr + 60 * Math.min(1, t / 0.06); p1 += (TAU * f) / SR; p2 += (TAU * f * 1.187) / SR; x[i] = (Math.sin(p1) + 0.5 * Math.sin(p2)) * (0.72 + 0.28 * tr) * k + h[i] * 0.5 * k; } return x; };
  const SODDA = {
    ustun: [0.8, () => { const r = tasod(18), x = bosh(1.1); for (const [f, d, v] of [[412, 0.2, 0.7], [1093, 0.34, 0.55], [2017, 0.24, 0.35], [3240, 0.15, 0.2], [4710, 0.09, 0.12]]) { ton(x, f, f, d, v); ton(x, f * 1.006, f * 1.006, d, v * 0.5); } qosh(x, shuv(0.05, r, 2600, 0.6, 0.005), 1); return x; }],
    tor: [0.45, () => { const r = tasod(19), x = bosh(0.6); for (let i = 0; i < 26; i++) { const t = 0.36 * r() ** 1.6; qosh(x, shuv(0.09, r, 1700 + 3600 * r(), 1.4, 0.012 + 0.02 * r(), 0.002), 0.9 - t * 1.8, Math.round(t * SR)); } return x; }],
    podkat: [0.5, () => { const r = tasod(20), x = filtr(filtr(shovqin(0.62, r), 'o', 1150, 0.5, SR), 'y', 350, 0.7, SR); let g = 1; for (let i = 0; i < x.length; i++) { const t = i / SR; if (i % 220 === 0) g = 0.45 + 0.75 * r(); x[i] *= g * Math.min(1, t / 0.03) * Math.exp(-Math.max(0, t - 0.12) / 0.13); } return x; }],
    tana: [0.6, () => { const r = tasod(21), x = bosh(0.2); ton(x, 98, 58, 0.042, 1); qosh(x, shuv(0.12, r, 380, 0.7, 0.024, 0.003), 0.9); return x; }],
    oyoq: [0.3, () => { const r = tasod(22), x = filtr(shovqin(0.14, r), 'o', 1500, 0.7, SR); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] *= Math.min(1, t / 0.02) * Math.exp(-t / 0.035); } return x; }],
    hushtak: [0.5, () => HUSHTAK(0.26)], hushtakU: [0.5, () => HUSHTAK(0.85)],
    /* O'yin va menyu belgilari: hammasi bitta yumshoq cholg'uda */
    sizga: [0.4, () => nota(bosh(0.4), 740, 1, 0)],
    qadam: [0.4, () => nota(nota(bosh(0.5), 659, 1, 0), 880, 1, 0.08)],
    uslub: [0.4, () => nota(nota(nota(bosh(0.6), 659, 0.8, 0), 880, 0.9, 0.07), 1175, 1, 0.14)],
    xato: [0.4, () => nota(nota(bosh(0.5), 311, 1, 0), 247, 1, 0.11)],
    bos: [0.24, () => { const x = bosh(0.09); ton(x, 560, 420, 0.014, 1); qosh(x, shuv(0.03, tasod(24), 1800, 1, 0.004), 0.3); return x; }],
    varaq: [0.24, () => { const x = bosh(0.16); ton(x, 392, 392, 0.03, 1); ton(x, 523, 523, 0.035, 0.9, 0.045); return x; }],
    xabar: [0.42, () => nota(nota(bosh(0.7), 587, 0.8, 0, 0.2), 880, 1, 0.12, 0.24)],
    pul: [0.34, () => { const x = bosh(0.6), r = tasod(25); for (let i = 0; i < 5; i++) for (const f of [3120, 4710, 6630]) ton(x, f * (1 + 0.05 * r()), f, 0.03 + 0.05 * r(), 0.5 - 0.07 * i, 0.055 * i + 0.012 * r()); return x; }],
    yaxshi: [0.45, () => { const x = bosh(1); [523, 659, 784, 1047].forEach((f, i) => nota(x, f, 0.7 + 0.1 * i, 0.09 * i, 0.24)); return x; }],
    yomon: [0.42, () => { const x = bosh(0.9); [440, 370, 294].forEach((f, i) => nota(x, f, 0.9, 0.13 * i, 0.22)); return x; }],
    katta: [0.55, () => { const x = bosh(2.6); [[262, 0], [330, 0.13], [392, 0.26], [523, 0.39], [659, 0.62], [784, 0.62], [1047, 0.62]].forEach(([f, t], i) => nota(x, f, 0.75 + 0.04 * i, t, t > 0.5 ? 0.75 : 0.32)); return x; }],
  };

  /* ---------- Yozuvlar ---------- */
  // to'p tovushlari: har birining bir necha yozuvi bor, ketma-ket bir xili chalinmaydi
  const TOP = {}; for (const k of Object.keys(DATA)) { const q = /^(zarba|pas|osma|teg|sakra|kokrak|qolqop|devor)\d$/.exec(k); if (q) (TOP[q[1]] = TOP[q[1]] || []).push(k); }
  // tribuna: [mahalla maydoni, tuman stadioni, to'la tribuna]
  const YEY = ['yey0a', 'yey0b'], QARS = ['qarsA', 'qarsB'], HEY = ['hey1', 'hey2', 'hey3', 'hey4', 'hey5'];
  const XALQ = { gol: [['gol0a', 'gol0b'], ['gol1'], ['gol2']], uh: [['uh0a', 'uh0b', 'uh0c'], ['uh1'], ['uh2a', 'uh2b']], oh: [['oh0'], ['oh1'], ['oh2']], yey: [YEY, YEY, YEY], chapak: [['chapak0'], ['chapak1'], ['chapak2']], qars: [QARS, QARS, QARS], hey: [HEY, HEY, HEY] };
  function yasa(nom) { return { x: tayyor(SODDA[nom][1](), SODDA[nom][0]), sr: SR }; }
  const baytlar = (nom) => { const q = atob(DATA[nom].slice(DATA[nom].indexOf(',') + 1)), a = new Uint8Array(q.length); for (let i = 0; i < q.length; i++) a[i] = q.charCodeAt(i); return a.buffer; };

  /* ---------- Chalish ---------- */
  // baland(0..3): 0 o'chiq, 1 past, 2 o'rta, 3 baland
  const BALAND = [0, 0.3, 0.62, 1], OLOMON = [0.5, 0.62, 0.72], KECH = { gol: 0.16, uh: 0.1, oh: 0.32, yey: 0.25, chapak: 0.45, qars: 0.4, hey: 0 }; // KECH: odam ko'rib, keyin ovoz chiqaradi (soniya)
  function chalgich() {
    let ac = null, usta = null, xalq = null, q = null, daraja = 2, kor = -1, buf = {}, navbat = [], ishda = false, tez = 1, oxirgi = {}, turT = {}, jimlik = 7, oldin = 0, jamiT = -9;
    // navbatdagi tovush bo'sh vaqtda tayyorlanadi: har safar bittasi
    function yur() {
      const nom = navbat.shift(); if (!ac || !nom) { ishda = false; return; } const keyin = () => { if (navbat.length) setTimeout(yur, 4); else ishda = false; };
      if (SODDA[nom]) { const r = yasa(nom), b = ac.createBuffer(1, r.x.length, r.sr); b.copyToChannel(r.x, 0); buf[nom] = b; keyin(); return; }
      let p; try { p = ac.decodeAudioData(baytlar(nom)); } catch (e) { p = Promise.reject(e); } p.then((b) => { buf[nom] = b; }, () => { /* brauzer bu yozuvni ocholmadi: o'yin ovozsiz davom etadi */ }).then(keyin);
    }
    function sora(nom) { if (buf[nom] !== undefined || !(SODDA[nom] || DATA[nom])) return; buf[nom] = null; navbat.push(nom); if (!ishda) { ishda = true; setTimeout(yur, 0); } }
    const juda = (n) => { const g = ac.createGain(); g.gain.value = n; return g; };
    function boshla() {
      if (typeof window === 'undefined' || !(window.AudioContext || window.webkitAudioContext)) return;
      if (!ac) {
        try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; return; }
        usta = juda(BALAND[daraja]); q = ac.createDynamicsCompressor(); q.threshold.value = -14; q.knee.value = 12; q.ratio.value = 6; q.attack.value = 0.004; q.release.value = 0.2; xalq = juda(1); xalq.connect(q); q.connect(usta); usta.connect(ac.destination);
        for (const q of Object.values(TOP)) q.forEach(sora); for (const n of Object.keys(SODDA)) sora(n); if (kor >= 0) joy(kor);
      }
      if (ac.state === 'suspended') ac.resume();
    }
    // liga almashsa, o'sha maydon muxlislarining yozuvlari ochiladi. ORA: bir xil ovoz necha soniyadan tez takrorlanmaydi
    const ORA = { uh: 2.5, oh: 3, yey: 5, hey: 6, qars: 4, chapak: 5 };
    function joy(k) { kor = k; if (ac) for (const q of Object.values(XALQ)) q[k].forEach(sora); }
    const tanla = (tur, q) => { const w = q.filter((n) => buf[n] && (q.length < 2 || n !== oxirgi[tur])), n = w[Math.floor(Math.random() * w.length)]; if (n) oxirgi[tur] = n; return n; };
    // v: balandlik, p: tezlik (ohang), pan: -1..1, t: necha soniyadan keyin
    function chal(nom, v, o) {
      o = o || {}; if (!ac || !daraja || ac.state !== 'running' || v < 0.004) return false; const n = ac.currentTime, x = o.xalq, t = n + (o.t || 0), fayl = TOP[nom] ? tanla('f' + nom, TOP[nom]) : nom; if (!buf[fayl]) return false;
      if (!o.t && n - (oxirgi[nom] || -9) < (x ? 0.4 : 0.035)) return false; oxirgi[nom] = t;
      const s = ac.createBufferSource(), g = juda(Math.min(1.4, v)); s.buffer = buf[fayl]; s.playbackRate.value = (o.p || 1) * (o.menyu ? 1 : x ? 0.965 + 0.07 * Math.random() : 0.94 + 0.12 * Math.random()) * (x || o.menyu ? 1 : tez); if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.5; s.connect(f); f.connect(g); } else s.connect(g); if (o.pan) { const p = ac.createStereoPanner(); p.pan.value = clamp(o.pan, -0.9, 0.9); g.connect(p); p.connect(x ? xalq : q); } else g.connect(x ? xalq : q);
      s.start(t); return true;
    }
    // muxlislar ovozi. m: miqdori 0..1. Bir xil ovoz ORA soniyadan tez-tez takrorlanmaydi, yozuvi ham har safar almashadi
    function olomon(tur, m) {
      if (kor < 0 || !ac) return false; const n = ac.currentTime; if (n - (turT[tur] || -99) < (ORA[tur] || 0)) return false;
      if (!XALQ[tur]) return false; const nom = tanla(tur, XALQ[tur][kor]); if (!nom || !chal(nom, m * OLOMON[kor] * 1.5, { xalq: true, t: KECH[tur], pan: tur === 'hey' ? 1.6 * Math.random() - 0.8 : 0 })) return false; turT[tur] = jamiT = n; return true;
    }
    /* Har kadrda: h = { faol: match ketyapti, xavf: 0..1 (to'p darvozaga qanchalik yaqin), kayf: -1..1 (hisob uy jamoasi foydasigami), sekin: sekinlashtirilgan payt }.
       Doimiy fon yo'q. Hujum xavfli joyga yetganda yoki o'yin uzoq tinch ketganda ba'zan chetdan bitta qichqiriq keladi */
    function kadr(dt, h) {
      if (!ac) return; tez = h.sekin ? 0.8 : 1; if (!h.faol) { jimlik = Math.max(jimlik, 5); oldin = 0; return; } jimlik -= dt; const yaqin = ac.currentTime - jamiT < 5, r = Math.random();
      if (h.xavf > 0.72 && oldin <= 0.72 && !yaqin && r < 0.35) olomon('hey', 0.6);
      oldin = h.xavf; if (jimlik > 0) return; jimlik = 14 + 18 * Math.random(); if (!yaqin && h.xavf < 0.6) olomon('hey', 0.3 + 0.15 * r);
    }
    return {
      boshla, joy, chal, olomon, kadr, menyu: (nom, v) => { boshla(); return chal(nom, v === undefined ? 1 : v, { menyu: true }); },
      hushtak(n) { for (let i = 0; i < n; i++) chal(i === n - 1 && n > 1 ? 'hushtakU' : 'hushtak', 0.6, { t: i * 0.42 }); },
      get daraja() { return daraja; }, set daraja(v) { daraja = clamp(Math.round(v) || 0, 0, 3); if (ac) usta.gain.setTargetAtTime(BALAND[daraja], ac.currentTime, 0.03); },
      get tayyor() { return !!ac && !navbat.length; }, get ac() { return ac; }, usta: () => usta,
      toxta() { if (ac && ac.state === 'running') ac.suspend(); }, davom() { if (ac && ac.state === 'suspended') ac.resume(); },
    };
  }
  return { yasa, chalgich, SODDA: Object.keys(SODDA), TOP, XALQ, SR, BALAND, OLOMON };
});
