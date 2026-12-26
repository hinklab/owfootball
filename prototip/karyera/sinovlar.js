/* Karyera mashg'uloti: beshta qisqa sinov. Match dvijogining o'zida ketadi (sim.js, o.sinov), faqat qoidasi boshqa.
   boshla(m, I) maydonni tayyorlaydi, qadam(m, inp, dt, I) har qadamda chaqiriladi. I: sim.js ning ichki funksiyalari.
   m.mg: { tur, t, T, ochko, par, soni, ball (0..1, oxirida), n (nishon), ... }. Ko'rinishi view.js da chiziladi */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Sinovlar = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TASH = new Set(['goal', 'rate', 'uslub', 'bank', 'kuydi', 'turn']);
  const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), KUT = 2.4;
  /* par: shuncha ochko to'liq ball. Odamga o'xshab o'ynaydigan sinov o'yinchisida o'lchangan */
  const TUR = {
    zarba: { nom: 'Nishonga zarba', T: 45, par: 26, konik: ['zarba'] },
    pas: { nom: 'Pas darvozachalari', T: 45, par: 26, konik: ['pas'] },
    dribling: { nom: 'Konuslar orasidan dribling', T: 45, par: 26, konik: ['dribling'] },
    himoya: { nom: '1×1 himoya', T: 50, par: 5, konik: ['himoya'] },
    sprint: { nom: 'Sprint va burilish', T: 40, par: 19, konik: ['tezlik', 'chidam'] },
  };
  const HALQA = 0.55, UZOQ = 5, KENG = 0.95; // nishon halqasi, darvozachagacha eng kam masofa, darvozachaning yarim eni
  // sprint nuqtalari: har safar bir xil, natijalarni solishtirsa bo'ladi
  const YOL = [[6, 5], [-2, -4], [7, -6], [9, 4], [-1, 6], [3, -7], [10, 0], [0, 1], [5, 7], [8, -5], [-3, -2], [6, 2]];

  const qoy = (p, x, y, fx, fy) => { p.x = p.px = p.tx = x; p.y = p.py = p.ty = y; p.vx = p.vy = p.dx = p.dy = 0; p.fx = fx; p.fy = fy || 0; p.stun = p.noT = p.tackT = 0; p.sb = p.hm = p.reja = p.fool = p.fint = p.ayl = p.tr = p.qab = null; };
  const xabar = (m, ok, matn) => m.ev.push({ k: 'sinov', ok, matn });

  function boshla(m, I) {
    const tur = m.o.tur, q = TUR[tur], u = m.P[m.u];
    // qolganlar chiziq yonida qarab turadi
    m.P.forEach((p) => { if (p !== u) { const n = p.i % 5; qoy(p, -9 + n * 1.3 + (p.team ? 7.5 : 0), p.team ? 13.1 : -13.1, 0, p.team ? -1 : 1); } });
    const G = (m.mg = { tur, nom: q.nom, t: -KUT, T: q.T, par: q.par, ochko: 0, soni: 0, ball: 0, faol: [], kut: 0, n: null, xol: '' });
    m.kc.pot = 0; m.b.owner = -1; m.b.passTo = -1; m.b.vx = m.b.vy = m.b.vz = 0;
    const top = (x, y) => { Object.assign(m.b, { x, y, z: 0, px: x, py: y, pz: 0, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0, held: false, kicker: -1, passTo: -1, otsin: -1, kind: '', rolled: {}, owner: -1 }); };
    G.top = top;
    if (tur === 'zarba') { qoy(u, 10, 0, 1); qoy(m.P[1], 7, -8, 0.3, 1); qoy(m.P[2], 7, 8, 0.3, -1); G.faol = [1, 2]; G.navbat = 0; ber(m, I, 1); nishonZ(m); }
    else if (tur === 'pas') {
      qoy(u, 0, 0, 1); G.eshik = [[1, 8.5, -7], [2, 11.5, 4], [m.u === 4 ? 3 : 4, 2, 9.5]].map(([i, x, y]) => { const d = hyp(x, y), ux = x / d, uy = y / d; qoy(m.P[i], x, y, -ux, -uy); return { i, x: x - ux * 2.4, y: y - uy * 2.4, ux, uy }; });
      G.faol = G.eshik.map((e) => e.i); G.n = { e: 0 }; top(0.5, 0); I.own(m, u, true); m.b.held = false;
    } else if (tur === 'dribling') { G.konus = Array.from({ length: 7 }, (_, i) => ({ x: -6 + i * 3.1, y: 0 })); qoy(u, -10, -0.6, 1); G.i = 0; G.yon = 1; G.tomon = -1; top(-9.5, -0.6); I.own(m, u, true); m.b.held = false; }
    else if (tur === 'himoya') { G.chiziq = -9; G.navbat = 0; qoy(u, -5, 0, 1); hujum(m, I); }
    else { G.i = 0; qoy(u, 0, 0, 1); top(-20, -13.3); m.b.last = -1; G.n = { x: YOL[0][0], y: YOL[0][1] }; }
    m.zone = { x: u.x, y: u.y, kind: 'mashq' };
  }
  // Zarba: yon tomondagi sherik navbatdagi to'pni uzatadi
  function ber(m, I, i) { const p = m.P[i]; m.mg.top(p.x + 0.5, p.y + (p.y < 0 ? 0.3 : -0.3)); I.own(m, p, true); m.b.held = false; m.mg.beruvchi = i; m.mg.kut = 0.5; m.mg.hol = 'ber'; }
  const NZ = [[-1.35, 0.5], [1.35, 1.45], [1.35, 0.5], [-1.35, 1.45]];
  function nishonZ(m) { const G = m.mg, [y, z] = NZ[G.soni % 4]; G.n = { y, z, r: HALQA }; }
  function uzat(m, I, p, u) { const q = I.leadPoint(m, p, u); I.passTo(m, p, q.x, q.y, u.i, false); m.ev.push({ k: 'sizga' }); }

  // Himoya: raqib to'p bilan chiziqqa yuradi
  function hujum(m, I) {
    const G = m.mg, i = [9, 7, 8][G.navbat % 3], p = m.P[i], y = [2.5, -3, 0, 4, -4.5][G.navbat % 5];
    G.faol.forEach((j) => { if (j !== i) qoy(m.P[j], 6 + (j % 5) * 1.3, 13.1, 0, -1); });
    qoy(p, 7, y, -1); p.N = 100; p.fintT = 0.8; G.faol = [i]; G.kim = i; G.top(6.5, y); I.own(m, p, true); m.b.held = false; m.ctrl = 1; m.autoB = false; G.hol = 'yur'; G.w = 0; G.bosh = 0;
  }
  function hujumchi(m, I, p, dt) {
    const o = I.nearestOpp(m, p.x, p.y, p.team, true), G = m.mg; G.bosh += dt;
    if (p.reja) { I.rejaStep(m, p, dt); return; }
    // chiziqqa intiladi, qarshisida siz tursangiz ochiq tomonga og'adi
    const u = m.P[m.u], d = hyp(u.x - p.x, u.y - p.y); let ay = 0;
    if (d < 6 && u.x < p.x) ay = clamp((p.y - u.y >= 0 ? 1 : -1) * (1.5 - Math.abs(p.y - u.y) * 0.3), -1.2, 1.2);
    if (Math.abs(p.y) > 10) ay = -Math.sign(p.y) * 0.8;
    const n = hyp(1, ay); p.dx = -1 / n; p.dy = ay / n; p.run = d > 2.6 && G.bosh > 0.6; p.dir = Math.atan2(p.dy, p.dx);
    if (p.fintT <= 0 && !p.fint) I.aiKocha(m, p, o, dt);
  }

  function qadam(m, inp, dt, I) {
    const G = m.mg, u = m.P[m.u], b = m.b, q = TUR[G.tur]; G.t += dt;
    if (G.t < 0) inp = {}; // tayyorlanish: ko'rsatma o'qiladi
    if (G.gol) { I.ballPhys(b, dt); if (Math.abs(b.x) > 23.3) { b.x = Math.sign(b.x) * 23.3; b.vx *= -0.1; b.vy *= 0.3; } }
    if ((m.brainT -= dt) <= 0) { I.teamBrain(m); m.brainT = 0.1; }
    m.zone = { x: u.x, y: u.y, kind: 'mashq' };
    for (const p of m.P) {
      const ish = p === u || G.faol.includes(p.i);
      p.stun = Math.max(0, p.stun - dt); p.tackT = Math.max(0, p.tackT - dt); const kutadi = G.tur === 'pas' && p !== u && b.owner < 0 && b.kicker === m.u && G.hisob !== b.kickT; // to'p darvozachadan o'tguncha sherik joyida kutadi
      p.noT = ish && !kutadi ? Math.max(0, p.noT - dt) : Math.max(p.noT, 0.02); p.fintT = Math.max(0, p.fintT - dt); p.dx = p.dy = 0; p.run = false;
      if (p === u) I.userMove(m, p, inp);
      else if (ish && G.t >= 0) {
        if (b.owner === p.i && G.tur === 'himoya') hujumchi(m, I, p, dt);
        else if (!kutadi && b.owner < 0 && b.passTo === p.i && m.icpt[p.i]) I.goTo(p, m.icpt[p.i].x, m.icpt[p.i].y, true, 0.1);
        else if (G.tur === 'himoya' && p.i === G.kim && b.owner < 0) I.goTo(p, b.x, b.y, true, 0.1);
        else if (G.tur !== 'himoya') { const j = G.joy && G.joy[p.i]; if (j && hyp(j[0] - p.x, j[1] - p.y) > 0.3) I.goTo(p, j[0], j[1], false, 0.2); }
      }
      if (p.fint) I.feintStep(m, p, dt);
      I.kochaStep(m, p, dt); if (p.fool) { p.dx = p.fool.x; p.dy = p.fool.y; p.run = false; if ((p.fool.t -= dt) <= 0) p.fool = null; }
      I.integrate(m, p, dt);
    }
    I.ogirlik(m, dt); I.collide(m);
    if (!G.gol) I.ballStep(m, dt);
    if (m.phase === 'goal') { m.phase = 'play'; m.scorer = -1; G.gol = { x: b.x, y: b.y, z: b.z }; } // bayram va markazdan boshlash yo'q
    for (let i = m.ev.length - 1; i >= 0; i--) if (TASH.has(m.ev[i].k)) m.ev.splice(i, 1); // reyting va uslub ochkosi matchda beriladi
    if (G.t >= 0) QOIDA[G.tur](m, G, u, b, dt, I);
    G.ball = clamp((G.ochko + (G.qism || 0)) / G.par, 0, 1); // qism: oxirgi nuqtagacha bosib o'tilgan yo'l
    if (G.t >= G.T || G.tugadi) { m.phase = 'end'; }
  }

  const QOIDA = {
    zarba(m, G, u, b, dt, I) {
      if (!G.joy) G.joy = { 1: [7, -8], 2: [7, 8] };
      const keyin = (ochko, matn) => { G.ochko += ochko; G.soni++; if (matn) xabar(m, ochko > 0, matn); G.hol = 'kut'; G.kut = 0.9; };
      if (G.hol === 'ber') { if (b.owner === G.beruvchi && (G.kut -= dt) <= 0) { uzat(m, I, m.P[G.beruvchi], u); G.hol = 'oyin'; G.w = 0; } return; }
      if (G.hol === 'kut') { if ((G.kut -= dt) <= 0) { G.gol = null; nishonZ(m); ber(m, I, G.beruvchi === 1 ? 2 : 1); } return; }
      if (G.gol) { const o = G.gol, d = o.x > 0 ? hyp(o.y - G.n.y, Math.max(0.11, o.z) - G.n.z) : 9; keyin(d < HALQA ? 3 : o.x > 0 ? 1 : 0, d < HALQA ? 'Nishonga! +3' : 'Gol, lekin nishondan tashqarida. +1'); return; }
      if (b.owner !== m.u && b.kicker === m.u && (hyp(b.vx, b.vy) < 3 || b.x < u.x - 3 || (b.vx < 0 && b.x > 15))) { keyin(0, 'Xato ketdi'); return; }
      G.w = b.owner === m.u ? G.w + dt : G.w; if (b.owner < 0 && b.kicker !== m.u && (G.uz = (G.uz || 0) + dt) > 4) { G.uz = 0; keyin(0, ''); } else if (b.owner >= 0) G.uz = 0;
    },
    pas(m, G, u, b, dt, I) {
      const e = G.eshik[G.n.e]; if (!G.joy) { G.joy = {}; for (const x of G.eshik) G.joy[x.i] = [m.P[x.i].x, m.P[x.i].y]; }
      const keyingi = () => { G.n = { e: (G.n.e + 1 + (G.soni % 3 === 2 ? 1 : 0)) % 3 }; };
      // to'p shu qadamda darvozacha chizig'ini kesdimi
      if (b.kicker === m.u && b.kickT !== G.hisob) {
        const a0 = (b.px - e.x) * e.ux + (b.py - e.y) * e.uy, a1 = (b.x - e.x) * e.ux + (b.y - e.y) * e.uy;
        if (b.kickT !== G.tepildi) { G.tepildi = b.kickT; G.uzoq = hyp(u.x - e.x, u.y - e.y) > UZOQ; }
        if (a0 < 0 && a1 >= 0) { const y = -(b.x - e.x) * e.uy + (b.y - e.y) * e.ux; if (Math.abs(y) < 3) { G.hisob = b.kickT; const ok = Math.abs(y) < KENG && b.z < 1.2; G.soni++; if (ok && G.uzoq) { G.ochko += 2; xabar(m, true, 'Aniq pas! +2'); keyingi(); } else xabar(m, false, ok ? 'Uzoqroqdan bering' : "Darvozachadan o'tmadi"); } }
      }
      const o = b.owner; if (o >= 0 && o !== m.u) { if ((G.kut += dt) > 0.35) { G.kut = 0; uzat(m, I, m.P[o], u); } } else G.kut = 0;
      // to'p yo'qolsa, yangisi beriladi
      G.w = b.owner < 0 && b.passTo !== m.u && hyp(b.vx, b.vy) < 1.5 ? (G.w || 0) + dt : 0; if (G.w > 0.8 || (b.owner < 0 && (G.uz = (G.uz || 0) + dt) > 4)) { G.w = G.uz = 0; const p = m.P[G.eshik[0].i]; G.top(p.x + 0.4 * p.fx, p.y + 0.4 * p.fy); I.own(m, p, true); m.b.held = false; } else if (b.owner >= 0) G.uz = 0;
    },
    dribling(m, G, u, b) {
      const c = G.konus[G.i], s = G.yon; // yon: 1 oldinga, -1 orqaga
      for (const k of G.konus) if (!(k.t > 0) && hyp(b.x - k.x, b.y - k.y) < 0.24) { k.t = 1; G.tegdi = (G.tegdi || 0) + 1; G.ochko = Math.max(0, G.ochko - 1); xabar(m, false, 'Konusga tegdi. −1'); } else if (k.t > 0 && hyp(b.x - k.x, b.y - k.y) > 0.6) k.t = 0;
      if ((b.px - c.x) * s < 0 && (b.x - c.x) * s >= 0 && hyp(b.x - u.x, b.y - u.y) < 3) {
        const y = b.y - c.y, ok = y * G.tomon > 0.05 && Math.abs(y) < 2.2; G.soni++;
        if (ok) { G.ochko++; m.ev.push({ k: 'sinov', ok: true, matn: '' }); } else xabar(m, false, Math.abs(y) < 2.2 ? "Boshqa tomonidan o'ting" : 'Konusdan uzoqlashdingiz');
        G.tomon = -G.tomon; if (G.i + s < 0 || G.i + s > 6) { G.yon = -s; } else G.i += s;
      }
      G.n = { x: G.konus[G.i].x, y: G.konus[G.i].y + 0.9 * G.tomon, s: G.yon };
    },
    himoya(m, G, u, b, dt, I) {
      const p = m.P[G.kim], tugat = (ok, matn) => { G.soni++; if (ok) G.ochko++; xabar(m, ok, matn); G.hol = 'kut'; G.kut = 1.3; };
      if (G.hol === 'kut') { if ((G.kut -= dt) <= 0) { if (++G.navbat >= 5) { G.tugadi = true; return; } G.gol = null; hujum(m, I); } return; }
      G.w = b.owner !== p.i && b.owner !== m.u ? G.w + dt : 0;
      if (b.owner === m.u) tugat(true, "To'pni oldingiz! +1");
      else if (G.gol || (b.owner === p.i && Math.min(p.x, b.x) < G.chiziq)) tugat(false, "Raqib chiziqdan o'tdi");
      else if (G.w > 1.4 || (b.owner < 0 && hyp(b.x - p.x, b.y - p.y) > 4)) tugat(true, "To'pni urib chiqardingiz! +1");
      else if (G.bosh > 9) tugat(true, "Raqibni o'tkazmadingiz! +1");
    },
    sprint(m, G, u) {
      if (hyp(u.x - G.n.x, u.y - G.n.y) < 0.95) { G.ochko++; G.soni++; G.i = (G.i + 1) % YOL.length; G.n = { x: YOL[G.i][0], y: YOL[G.i][1] }; m.ev.push({ k: 'sinov', ok: true, matn: '' }); G.l = 0; }
      const d = hyp(u.x - G.n.x, u.y - G.n.y); G.l = Math.max(G.l || 0, d); G.qism = clamp(1 - d / G.l, 0, 0.95);
      const k = YOL[(G.i + 1) % YOL.length]; G.n.kx = k[0]; G.n.ky = k[1];
    },
  };
  return { TUR, boshla, qadam, YOL };
});
