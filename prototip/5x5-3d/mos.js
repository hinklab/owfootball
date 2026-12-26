/* OWFootball 5x5 3D: harakat tanlash (motion matching). Ma'lumoti mos-data.js da: 60 ta haqiqiy odam yozuvi (burilish, to'xtash, joyidan ketish, yon qadam), CMU mocap.cs.cmu.edu.

   Har futbolchi uchun o'yin uni qayoqqa olib borayotganini biladi: hozirgi tezlik, yaqin 0,6 soniyadagi yo'l va qarash tomoni. Modul bazadagi hamma kadrlar ichidan
   shu yo'lga va oyoqlarning hozirgi holatiga eng yaqinini topadi va yozuvni o'sha joydan davom ettiradi. Yozuvdan yozuvga o'tganda farq silliq so'nadi (inersiya).
   Joy va tezlikni o'yin belgilaydi: bu modul faqat tana qanday turishini aytadi.
   Mahalliy o'qlar: o'ng = +x, tepa = +y, oldinga = -z, ildiz: silliqlangan tos yo'li. */
(function () {
  'use strict';
  window.Mos = (O) => {
    const X = window.MosData; if (!X) return null;
    const { clamp } = window.Sim, { bayt, i16, qm, qi, qn, nl, lrp, fk, NT, KL, olish, KOZ, ILOJ } = O, KPS = 30, HZ = [0.2, 0.4, 0.6], NF = 24;
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

    /* ---------- Baza: yozuvlar, ustiga tekis yugurish aylanmalari, hammasining ko'zgusi ---------- */
    const C = [], qa = i16(X.q), pa = i16(X.p), va = i16(X.v), ya = i16(X.y), fa = bayt(X.f), ka = bayt(X.k); let ofs = 0;
    for (const [nom, n, him] of X.nom) {
      const c = { nom, n, him, dav: 0, D: [], p: [], v: [], y: [], f: [], k: [] };
      for (let i = 0; i < n; i++) { const o = ofs + i, D = []; for (let b = 0; b < NT; b++) { const k = (o * NT + b) * 4; D.push(qn([qa[k], qa[k + 1], qa[k + 2], qa[k + 3]])); } c.D.push(D); c.p.push([pa[o * 3] / 10000, pa[o * 3 + 1] / 10000, pa[o * 3 + 2] / 10000]); c.v.push([va[o * 2] / 4000, va[o * 2 + 1] / 4000]); c.y.push(ya[o] / 4000); c.f.push(fa[o] === 255 ? -1 : fa[o] / 250); c.k.push(ka[o]); }
      ofs += n; C.push(c);
    }
    for (const nom of ILOJ) { // Rocketbox: bir tekis yurish va yugurish, uch aylanma ketma-ket, oxiri boshiga ulanadi
      const a = KL[nom], bir = Math.max(8, Math.round(a.T * KPS)), n = bir * 3, c = { nom, n, him: 0, dav: bir, D: [], p: [], v: [], y: [], f: [], k: [] };
      for (let i = 0; i < n; i++) { const f = (i % bir) / bir, o = olish(a, f * a.n, true), g = (f + 0.5) % 1; c.D.push(o.D); c.p.push(o.p); c.v.push([0, -a.v]); c.y.push(0); c.f.push(f); c.k.push((f < a.d ? 1 : 0) | (g < a.d ? 2 : 0)); } C.push(c);
    }
    const kozD = (D) => KOZ.map((i) => { const q = D[i]; return [q[0], -q[1], -q[2], q[3]]; });
    for (const c of C.slice()) C.push({ nom: c.nom + '*', n: c.n, him: c.him, dav: c.dav, D: c.D.map(kozD), p: c.p.map((p) => [-p[0], p[1], p[2]]), v: c.v.map((v) => [-v[0], v[1]]), y: c.y.map((y) => -y), f: c.f.map((f) => (f < 0 ? f : (f + 0.5) % 1)), k: c.k.map((k) => ((k & 1) << 1) | (k >> 1)) });

    /* ---------- Belgilar: tezlik 2, kelajak yo'l 6, qarash 3, oyoq o'rni 6, oyoq tezligi 6, himoya 1 ---------- */
    const OG = [2.25, 2.25, 9.8, 9.8, 6.7, 6.7, 4.3, 4.3, 1.3, 1.5, 1.5, 35, 15, 35, 35, 15, 35, 0.35, 0.15, 0.35, 0.35, 0.15, 0.35, 1.4].map(Math.sqrt);
    let N = 0; for (const c of C) { c.bosh = N; N += c.n; } const M = new Float32Array(N * NF), OX = new Uint8Array(N), KI = new Uint16Array(N);
    C.forEach((c, ci) => {
      const F = c.D.map((D, i) => { const P = fk(D, c.p[i], 1); return [P[16], P[20]]; }), at = (i) => (c.dav ? (i < 0 ? i + c.dav : i >= c.n ? i - c.dav * Math.ceil((i - c.n + 1) / c.dav) : i) : clamp(i, 0, c.n - 1)); c.F = F; c.w = c.y.map((_, i) => (c.dav ? 0 : (c.y[at(i + 1)] - c.y[at(i - 1)]) * KPS / Math.max(1, at(i + 1) - at(i - 1))));
      const a0 = c.a = c.v.map((_, i) => { if (c.dav) return [0, 0]; const i0 = at(i - 3), i1 = at(i + 3), t = (i1 - i0) / KPS, d = c.y[i1] - c.y[i], e = c.y[i0] - c.y[i], r = (v, q) => [v[0] * Math.cos(q) - v[1] * Math.sin(q), v[0] * Math.sin(q) + v[1] * Math.cos(q)], v1 = r(c.v[i1], d), v0 = r(c.v[i0], e); return [(v1[0] - v0[0]) / t, (v1[1] - v0[1]) / t]; }); // shu kadr o'qlarida
      // havodagi oyoq qadamining qaysi joyida: 0 uzildi, 1 tushdi (yerda turganda 0)
      c.hv = c.k.map((k, i) => [0, 1].map((s) => { const y = (j) => (c.k[at(j)] >> s) & 1; if (y(i)) return 0; let a = 1, b = 1; while (a < 15 && !y(i - a)) a++; while (b < 15 && !y(i + b)) b++; return a / (a + b); }));
      for (let i = 0; i < c.n; i++) {
        const o = (c.bosh + i) * NF, y0 = c.y[i]; let x = 0, z = 0, y = 0, h = 0; M[o] = c.v[i][0]; M[o + 1] = c.v[i][1];
        for (let s = 1; s <= 18; s++) { const j = i + s, u = at(j), over = !c.dav && j > c.n - 1 ? j - (c.n - 1) : 0; y = c.dav ? 0 : c.y[u] - y0 + (c.w[u] * over) / KPS; const v = c.v[u], cs = Math.cos(y), sn = Math.sin(y); x += (v[0] * cs - v[1] * sn) / KPS; z += (v[0] * sn + v[1] * cs) / KPS; if (s === 6 || s === 12 || s === 18) { M[o + 2 + h * 2] = x; M[o + 3 + h * 2] = z; M[o + 8 + h] = y; h++; } }
        for (let s = 0; s < 2; s++) { const f = F[i][s], a = F[at(i - 1)][s], b = F[at(i + 1)][s], dt = (c.dav || (i > 0 && i < c.n - 1) ? 2 : 1) / KPS; for (let k = 0; k < 3; k++) { M[o + 11 + s * 3 + k] = f[k]; M[o + 17 + s * 3 + k] = i === 0 && c.dav ? (b[k] - f[k]) * KPS : (b[k] - a[k]) / dt; } }
        M[o + 23] = c.him; for (let k = 0; k < NF; k++) M[o + k] *= OG[k];
        KI[c.bosh + i] = ci; OX[c.bosh + i] = c.dav ? (i < c.dav ? 1 : 0) : i < c.n - 6 ? 1 : 0; // oxiriga yaqin kadrga sakralmaydi
      }
    });
    const Q = new Float32Array(NF);
    const narx = (o) => { let s = 0; o *= NF; for (let k = 0; k < NF; k++) { const d = M[o + k] - Q[k]; s += d * d; } return s; };
    function izla(cheg, skip) { let b = -1; for (let i = 0; i < N; i++) { if (!OX[i] || (i > skip - 5 && i < skip + 5)) continue; let s = 0; const o = i * NF; for (let k = 0; k < NF; k++) { const d = M[o + k] - Q[k]; s += d * d; if (s >= cheg) break; } if (s < cheg) { cheg = s; b = i; } } return [b, cheg]; }

    /* ---------- Burilish farqining silliq so'nishi (inersiya) ---------- */
    const rv = (q) => { const s = q[3] < 0 ? -1 : 1, l = Math.hypot(q[0], q[1], q[2]), a = l < 1e-6 ? 2 : (2 * Math.atan2(l, s * q[3])) / l; return [q[0] * a * s, q[1] * a * s, q[2] * a * s]; }, vr = (r) => { const a = Math.hypot(r[0], r[1], r[2]), k = a < 1e-6 ? 0.5 : Math.sin(a / 2) / a; return [r[0] * k, r[1] * k, r[2] * k, Math.cos(a / 2)]; };
    const YU = 13; // so'nish tezligi, 1/s
    const son = (x, v, e, dt) => { for (let k = 0; k < 3; k++) { const w = (v[k] + YU * x[k]) * dt; x[k] = (x[k] + w) * e; v[k] = (v[k] - YU * w) * e; } };

    /* ---------- Bitta futbolchining o'ynatgichi ---------- */
    function yangi() { return { i: -1, t: 0, kut: 0, r: 1, of: null, D: null, p: null, sw: 0, kd: 0 }; }
    // q: { vx, vz: tezlik; yo'l: [[x,z]x3]; bur: [3]; him; sp; oy: [[x,y,z],[x,y,z]] oyoqlarning hozirgi o'rni (birinchi tanlashda) } hammasi mahalliy o'qlarda
    function qadam(z, q, dt) {
      Q[0] = q.vx; Q[1] = q.vz; for (let h = 0; h < 3; h++) { Q[2 + h * 2] = q.yol[h][0]; Q[3 + h * 2] = q.yol[h][1]; Q[8 + h] = clamp(q.bur[h], -2, 2); } Q[23] = q.him;
      const boshi = z.i < 0; let c = boshi ? null : C[z.c], almash = -1; z.kut -= dt; z.kd += dt;
      if (!boshi) { z.t += dt * KPS * z.r; if (c.dav) { while (z.t >= c.dav * 2) z.t -= c.dav; } else if (z.t > c.n - 1) z.t = c.n - 1; z.i = c.bosh + Math.min(c.n - 1, Math.floor(z.t)); }
      const oxir = !boshi && !c.dav && z.t > c.n - 3;
      if (boshi || z.kut <= 0 || oxir) {
        if (boshi) { for (let k = 11; k < 23; k++) Q[k] = 0; if (q.oy) for (let s = 0; s < 2; s++) for (let k = 0; k < 3; k++) { Q[11 + s * 3 + k] = q.oy[s][k]; Q[17 + s * 3 + k] = q.ov ? q.ov[s][k] : 0; } } for (let k = 0; k < NF; k++) if (boshi || k < 11 || k > 22) Q[k] *= OG[k]; if (!boshi) for (let k = 11; k < 23; k++) Q[k] = M[z.i * NF + k];
        const o = boshi ? 1e9 : oxir ? narx(z.i) * 1.6 + 0.6 : narx(z.i) * 0.4 - 2, [b, nx] = izla(Math.max(o, 0), boshi ? -99 : z.i); if (b >= 0) almash = b; z.nx = b >= 0 ? nx : o; z.kut = oxir ? 0.05 : 0.1;
      }
      if (almash >= 0) {
        const n = C[KI[almash]], t = almash - n.bosh, S = kadr(n, t); z.sw++; z.kd = 0;
        if (z.D) { const S2 = kadr(n, t + 1), ol = z.of; z.of = z.D.map((d, b) => { const x = rv(qm(d, qi(S.D[b]))), x1 = z.D1 ? rv(qm(d, qi(z.D1[b]))) : [0, 0, 0], y1 = rv(qm(S2.D[b], qi(S.D[b]))), v = [0, 1, 2].map((k) => clamp(x1[k] / (z.dt || 1 / 75) - y1[k] * KPS * z.r, -14, 14)); return { x, v }; }); z.op = { x: [0, 1, 2].map((k) => z.p[k] - S.p[k]), v: [0, 1, 2].map((k) => (z.p1 ? clamp((z.p[k] - z.p1[k]) / (z.dt || 1 / 75) - (S2.p[k] - S.p[k]) * KPS * z.r, -1.2, 1.2) : 0)) }; }
        z.c = KI[almash]; z.i = almash; z.t = t + dt * KPS * z.r; c = n;
      }
      const S = kadr(c, z.t), i = Math.min(c.n - 1, Math.floor(z.t)), cv = Math.hypot(c.v[i][0], c.v[i][1]), to = cv > 0.7 && q.sp > 0.5 ? clamp(q.sp / cv, 0.8, 1.28) : 1; z.r += (to - z.r) * (1 - Math.exp(-dt * 12));
      let D = S.D, p = S.p; if (z.of && dt > 0) { const e = Math.exp(-YU * dt); for (const o of z.of) son(o.x, o.v, e, dt); son(z.op.x, z.op.v, e, dt); }
      if (z.of) { D = S.D.map((d, b) => qm(vr(z.of[b].x), d)); p = [0, 1, 2].map((k) => S.p[k] + z.op.x[k]); }
      z.D1 = z.D; z.p1 = z.p; z.dt = dt || z.dt; z.D = D; z.p = p;
      return { D, p, v: c.v[i], a: c.a[i], k: c.k[i], hv: c.hv[i], f: c.f[i], cv, nom: c.nom, him: c.him };
    }
    function kadr(c, t) { let a = Math.floor(t), b; if (c.dav) { a = a % c.n; b = a + 1 >= c.n ? a + 1 - c.dav : a + 1; } else { a = clamp(a, 0, c.n - 1); b = Math.min(a + 1, c.n - 1); } const k = clamp(t - Math.floor(t), 0, 1); return k < 0.01 || a === b ? { D: c.D[a], p: c.p[a] } : { D: c.D[a].map((q, j) => nl(q, c.D[b][j], k)), p: lrp(c.p[a], c.p[b], k) }; }

    return { yangi, qadam, C, N, M, NF, HZ, wrap, KPS };
  };
})();
