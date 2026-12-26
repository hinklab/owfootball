/* OWFootball 5x5 3D: futbolchi tanasi. Tashqi model yo'q, hammasi shu yerda yasaladi.
   Tana bitta yaxlit to'r, 23 ta suyak uni bukadi. Suyaklar o'rnini harakat.js beradi.
   O'lchamlar docs/namuna/futbolchi-varaq.jpg dan olingan (bo'yi 1,84 m, 1 piksel = 3,4 mm).
   O'z o'qlari: [o'ng, tepa, oldinga], metrda. Forma naqshi shu nuqtaga qarab shaderda chiziladi. */
(function () {
  'use strict';
  const T = window.THREE, { clamp } = window.Sim, PI = Math.PI, TAU = PI * 2;
  const ss = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const mix = (a, b, k) => a + (b - a) * k;
  const gs = (v, s) => Math.exp(-(v / s) * (v / s));

  /* ---------- Suyaklar ---------- */

  // tartib: 0 tos, 1 bel, 2 ko'krak, 3 bo'yin, 4 bosh; keyin har tomonga 9 tadan
  const YB = 0, YE = 1, TB = 2, BI = 3, SB = 4, SO = 5, TZ = 6, BO = 7, OY = 8; // yelka, yelka-tirsak, tirsak, bilak, son bo'g'imi, son, tizza, boldir, oyoq
  const at = (s, k) => 5 + 9 * s + k, BR = (s) => 23 + s, NB = 25; // oxirgi ikkisi: barmoqlar
  const v3 = () => new T.Vector3(), qn = () => new T.Quaternion();

  // Boshlang'ich holat: tik turgan, qo'llari tanadan 32 daraja ochilgan
  const AN = (32 * PI) / 180, SA = Math.sin(AN), CA = Math.cos(AN), SX = 0.185, SY = 1.375;
  const BIND = (() => {
    const V = (r, u, f) => new T.Vector3(r, u, -f), legs = [], arms = [];
    for (const q of [-1, 1]) {
      legs.push({ hip: V(q * 0.09, 0.865, 0), kn: V(q * 0.09, 0.435, 0), an: V(q * 0.09, 0.005, 0), toe: V(q * 0.115, -0.03, 0.17), heel: V(q * 0.09, -0.025, -0.035) });
      arms.push({ sho: V(q * SX, SY, 0), el: V(q * (SX + 0.28 * SA), SY - 0.28 * CA, 0), ha: V(q * (SX + 0.53 * SA), SY - 0.53 * CA, 0) });
    }
    return { P: V(0, 0.885, 0), Q: V(0, 1.405, 0), H: V(0, 1.64, 0.02), U: V(0, 1, 0), look: V(0, 0, 1), dn: 0, legs, arms };
  })();

  const _t = v3(), _x = v3(), _y = v3(), _z = v3(), _m = new T.Matrix4(), UP = new T.Vector3(0, 1, 0), _a = v3(), _r = v3(), _q = qn(), _s = v3();
  function frame(y, xref, out) {
    _y.copy(y).normalize(); _x.copy(xref).addScaledVector(_y, -xref.dot(_y));
    if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0).addScaledVector(_y, -_y.x);
    _x.normalize(); _z.crossVectors(_x, _y); out.x.copy(_x); out.q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  }
  // Qo'l suyagi: yelkaning o'rta holatidan (yonga-oldinga) eng qisqa burilish. Qo'l yonga yoki boshdan baland ko'tarilganda ham o'z o'qi atrofida ag'darilmaydi
  const RF = [-1, 1].map((q) => new T.Vector3(q * 0.72, -0.34, -0.6).normalize()), RB = [-1, 1].map((q, s) => qn().setFromUnitVectors(new T.Vector3(q * SA, -CA, 0), RF[s])), _d = v3(), _w = qn(), _e = v3();
  function armQ(d, ch, s, out) { _d.copy(d).normalize().applyQuaternion(_w.copy(ch.q).invert()); out.up = _d.y; out.q.setFromUnitVectors(RF[s], _d).multiply(RB[s]).premultiply(ch.q); }
  const slots = () => Array.from({ length: NB }, () => ({ q: qn(), x: v3(), o: v3() }));
  // J dagi bo'g'imlardan har suyakning burilishi va o'rni; o'rtadagi (yarim) suyaklar keyin hisoblanadi
  function frames(J, B) {
    const pel = B[0], ch = B[2], hd = B[4], d = _a;
    d.subVectors(J.legs[1].hip, J.legs[0].hip); if (J.Up) _s.copy(J.Up); else _s.copy(J.U).lerp(UP, 0.35 * clamp(J.U.y, 0, 1) ** 2); frame(_s, d, pel); pel.o.copy(J.P);
    d.subVectors(J.arms[1].sho, J.arms[0].sho); frame(J.U, d, ch); ch.o.copy(J.Q);
    _r.crossVectors(J.look, UP).normalize(); _s.copy(J.U).lerp(UP, 0.45).normalize().applyQuaternion(_q.setFromAxisAngle(_r, -0.6 * J.dn)); frame(_s, _r, hd); hd.o.copy(J.H);
    B[1].o.copy(J.P).lerp(J.Q, 0.5); B[3].o.copy(J.Q).lerp(J.H, 0.4);
    for (let s = 0; s < 2; s++) {
      const a = J.arms[s], l = J.legs[s], b = (n) => B[at(s, n)];
      armQ(d.subVectors(a.el, a.sho), ch, s, b(YE)); b(YE).o.copy(a.sho);
      const ko = ss((b(YE).up + 0.35) / 1.2); b(YB).o.copy(a.sho).addScaledVector(J.U, 0.03 * ko).addScaledVector(ch.x, (s ? -1 : 1) * 0.018 * ko); // qo'l ko'tarilsa yelka ham ko'tariladi
      _e.copy(d).normalize(); d.subVectors(a.ha, a.el).normalize(); b(BI).q.setFromUnitVectors(_e, d).multiply(b(YE).q); b(BI).o.copy(a.el); b(TB).o.copy(a.el);
      frame(d.subVectors(l.kn, l.hip), l.ax || pel.x, b(SO)); b(SO).o.copy(l.hip); b(SB).o.copy(l.hip);
      frame(d.subVectors(l.an, l.kn), b(SO).x, b(BO)); b(BO).o.copy(l.kn); b(TZ).o.copy(l.kn);
      // tovon-uch chizig'i boldirga nisbatan 90 darajaga burilganda ham (ichki tomon bilan pas) tag pastga qarab qoladi
      _t.subVectors(l.kn, l.an).normalize(); d.subVectors(l.toe, l.heel).normalize(); _t.crossVectors(d, _t).addScaledVector(b(BO).x, 0.3); frame(d, _t, b(OY)); b(OY).o.copy(l.an);
    }
  }
  const B0 = slots(); frames(BIND, B0); for (const b of B0) b.q.invert(); for (const s of [0, 1]) B0[BR(s)].o.set((s ? 1 : -1) * (SX + 0.626 * SA - 0.004 * CA), SY - 0.626 * CA - 0.004 * SA, 0);
  const HALF = [[1, 0, 2], [3, 2, 4]]; for (const s of [0, 1]) HALF.push([at(s, YB), 2, at(s, YE)], [at(s, TB), at(s, YE), at(s, BI)], [at(s, SB), 0, at(s, SO)], [at(s, TZ), at(s, SO), at(s, BO)]);
  const BR0 = new Set([BR(0), BR(1)]), isHalf = new Set([...HALF.map((h) => h[0]), BR(0), BR(1)]), KNK = [-1, 1].map((q) => new T.Vector3(q * (SX + 0.626 * SA - 0.004 * CA), SY - 0.626 * CA - 0.004 * SA, 0)), ZA = new T.Vector3(0, 0, 1);
  const _sc = v3(), _p = v3();
  // Bo'g'imlardan teri matritsalari
  // old: oldingi kadrdagi burilishlar; lim: bir kadrda suyak buriladigan eng katta burchak (rad)
  function solve(J, h, B, out, old, lim) {
    frames(J, B);
    for (let i = 0; i < NB; i++) if (!isHalf.has(i)) B[i].q.multiply(B0[i].q);
    for (const [i, a, b] of HALF) B[i].q.slerpQuaternions(B[a].q, B[b].q, 0.5);
    if (old) for (let i = 0; i < NB; i++) if (!BR0.has(i)) { const a = old[i].angleTo(B[i].q); if (a > lim) B[i].q.copy(_w.copy(old[i]).slerp(B[i].q, lim / a)); old[i].copy(B[i].q); }
    _sc.set(h, h, h);
    for (let s = 0; s < 2; s++) { const f = B[BR(s)], b = B[at(s, BI)]; _p.copy(KNK[s]).sub(B0[at(s, BI)].o).multiplyScalar(h).applyQuaternion(b.q); f.o.copy(b.o).add(_p); f.q.copy(b.q).multiply(_w.setFromAxisAngle(ZA, (s ? -1 : 1) * (J.arms[s].cu || 0))); }
    for (let i = 0; i < NB; i++) { _p.copy(B0[i].o).multiplyScalar(-h).applyQuaternion(B[i].q).add(B[i].o); out[i].compose(_p, B[i].q, _sc); }
  }

  /* ---------- To'r yasash ---------- */

  // qismlar: shaderda har biri o'z naqshi bilan bo'yaladi
  const ZN = ['teri', 'futbolka', 'yeng', 'jiyak', 'shortik', 'paypoq', 'butsi', 'tag', 'soch', 'koz', 'qolqop', 'ich', 'bogich', 'tasma', 'kiprik', 'soqol'], Z = Object.fromEntries(ZN.map((n, i) => [n, i]));

  class Tor {
    constructor() { this.pos = []; this.nor = []; this.si = []; this.sw = []; this.zn = []; this.idx = []; this.zone = []; this.part = []; this.np = 0; this.hq = []; }
    vert(p, w, z, n, hq) {
      if (hq) this.hq.push(hq[0], hq[1]); else this.hq.push(0, 0);
      const k = this.pos.length / 3; this.pos.push(p[0], p[1], -p[2]); this.nor.push(n ? [n[0], n[1], -n[2]] : null); this.zn.push(Z[z]); this.part.push(this.np);
      let s = 0; for (const q of w) s += q[1]; for (let i = 0; i < 4; i++) { this.si.push(w[i] ? w[i][0] : 0); this.sw.push(w[i] ? w[i][1] / s : 0); }
      return k;
    }
    // f(i, j) -> { p, w, n } nuqtalar to'ri; aylanasi yopiq bo'lsa oxirgi ustun birinchisi bilan bir joyda
    grid(nu, nv, f, z, o = {}) {
      const i0 = this.idx.length, G = [], X = [], v0 = this.pos.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const r = f(i / nu, j / nv, i, j); G.push(this.vert(r.p, r.w || o.w, z, r.n, r.hq)); X.push(r.x); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = G[j * (nu + 1) + i], b = a + 1, c = a + nu + 1, d = c + 1, k = j * (nu + 1) + i, x = X[k + 1] && X[k + nu + 1]; if (!(x && X[k])) this.idx.push(a, b, c); if (!(x && X[k + nu + 2])) this.idx.push(b, d, c); }
      for (const [on, j] of [[o.cap0, 0], [o.cap1, nv]]) if (on) { const c = [0, 0, 0], w = G[j * (nu + 1)], P = this.pos; for (let i = 0; i < nu; i++) for (let k = 0; k < 3; k++) c[k] += P[(w + i) * 3 + k] / nu; const q = this.vert([c[0], c[1], -c[2]], Array.from({ length: 4 }, (_, k) => [this.si[w * 4 + k], this.sw[w * 4 + k]]), z); for (let i = 0; i < nu; i++) this.idx.push(...(j ? [q, w + i, w + i + 1] : [q, w + i + 1, w + i])); }
      this.orient(i0, v0, o); this.zone.push([i0, this.idx.length, z]); this.np++;
    }
    // tashqariga qaragan tomonini o'zi topadi: qator markazidan uzoqlashadigan tomon tashqi
    orient(i0, v0, o) {
      const P = this.pos, I = this.idx, a = v3(), b = v3(), c = v3(), n = v3(), m = v3(); let s = 0; const cen = v3(), nv = P.length / 3 - v0; for (let v = v0; v < v0 + nv; v++) cen.add(a.fromArray(P, v * 3)); cen.divideScalar(nv);
      for (let i = i0; i < I.length; i += 3) { a.fromArray(P, I[i] * 3); b.fromArray(P, I[i + 1] * 3); c.fromArray(P, I[i + 2] * 3); m.copy(a).add(b).add(c).divideScalar(3); n.crossVectors(b.sub(a), c.sub(a)); const g = this.nor[I[i]]; if (g) s += n.x * g[0] + n.y * g[1] + n.z * g[2]; else { const q = o.mid ? o.mid([m.x, m.y, -m.z]) : null; s += q ? n.x * (m.x - q[0]) + n.y * (m.y - q[1]) + n.z * (m.z + q[2]) : n.dot(m.sub(cen)); } }
      if (s < 0) for (let i = i0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
    }
    // halqalardan quvur: { c, rx, rf, rb, w, b(a) }; X va F halqa o'qlari
    loft(rs, n, z, o = {}) {
      const X0 = o.x || [1, 0, 0], F0 = o.f || [0, 0, 1], ax = rs.map((r) => r.c);
      this.grid(n, rs.length - 1, (u, v, i, j) => {
        const r = rs[j], a = u * TAU, c = Math.cos(a), s = Math.sin(a), e = 2 / (r.e || o.e || 2), X = r.x || X0, F = r.f || F0, k = 1 + (r.b ? r.b(a) : 0), cx = Math.sign(c) * Math.abs(c) ** e * (c < 0 && r.ri !== undefined ? r.ri : r.rx) * k, sf = Math.sign(s) * Math.abs(s) ** e * (s > 0 || r.rb === undefined ? r.rf : r.rb) * k;
        const p = [0, 1, 2].map((q) => r.c[q] + X[q] * cx + F[q] * sf); return { p, w: typeof r.w === 'function' ? r.w(p) : r.w };
      }, z, { ...o, mid: (p) => { let b = ax[0], d = 9; for (let i = 1; i < ax.length; i++) { const A = ax[i - 1], B = ax[i], ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1e-9, t = clamp(((p[0] - A[0]) * ab[0] + (p[1] - A[1]) * ab[1] + (p[2] - A[2]) * ab[2]) / l, 0, 1), q = [A[0] + ab[0] * t, A[1] + ab[1] * t, A[2] + ab[2] * t], e = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (e < d) { d = e; b = q; } } return b; } });
    }
    ball(c, r, z, w, n = 10) { this.grid(n, Math.ceil(n * 0.7), (u, v) => { const a = u * TAU, e = (v - 0.5) * PI; return { p: [c[0] + Math.cos(e) * Math.cos(a) * r[0], c[1] + Math.sin(e) * r[1], c[2] + Math.cos(e) * Math.sin(a) * r[2]], w }; }, z); }
    normals() {
      const P = this.pos, n = P.length / 3, N = new Float32Array(n * 3), key = new Map(), id = new Int32Array(n);
      for (let i = 0; i < n; i++) { const k = `${this.part[i]}|${Math.round(P[i * 3] * 2e4)}|${Math.round(P[i * 3 + 1] * 2e4)}|${Math.round(P[i * 3 + 2] * 2e4)}`; if (!key.has(k)) key.set(k, i); id[i] = key.get(k); }
      const a = v3(), b = v3(), c = v3(), I = this.idx, S = new Float32Array(n * 3);
      for (let i = 0; i < I.length; i += 3) { a.fromArray(P, I[i] * 3); b.fromArray(P, I[i + 1] * 3).sub(a); c.fromArray(P, I[i + 2] * 3).sub(a); b.cross(c); for (let k = 0; k < 3; k++) { const q = id[I[i + k]] * 3; S[q] += b.x; S[q + 1] += b.y; S[q + 2] += b.z; } }
      for (let i = 0; i < n; i++) { if (this.nor[i]) a.fromArray(this.nor[i]); else a.fromArray(S, id[i] * 3); a.normalize().toArray(N, i * 3); }
      return N;
    }
    geometry() {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(this.normals(), 3)); g.setAttribute('zn', new T.Float32BufferAttribute(this.zn, 1));
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4)); g.setAttribute('hq', new T.Float32BufferAttribute(this.hq, 2)); g.setIndex(this.idx); g.userData.ns = this.ns; return g;
    }
    // qotib turgan holat: tomoshabinlar uchun. zones: shu qismlargina olinadi
    bake(mats, zones) {
      const P = this.pos, N = this.normals(), I = [], pos = [], nor = [], map = new Map(), a = v3(), b = v3(), n3 = new T.Matrix3();
      const mk = (v) => { if (map.has(v)) return map.get(v); const p = v3(), n = v3(); for (let k = 0; k < 4; k++) { const w = this.sw[v * 4 + k]; if (!w) continue; const M = mats[this.si[v * 4 + k]]; p.addScaledVector(a.fromArray(P, v * 3).applyMatrix4(M), w); n.addScaledVector(b.fromArray(N, v * 3).applyMatrix3(n3.setFromMatrix4(M)), w); } n.normalize(); const i = pos.length / 3; pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); map.set(v, i); return i; };
      for (const [i0, i1, z] of this.zone) if (zones.includes(z)) for (let i = i0; i < i1; i++) I.push(mk(this.idx[i]));
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(I); return g;
    }
  }

  /* ---------- Hajmlar: sirt shu masofa funksiyalaridan topiladi, shuning uchun qismlar silliq qo'shiladi ---------- */

  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);
  const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = Math.hypot(a, b, d), k1 = Math.hypot(a / r[0], b / r[1], d / r[2]); return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; };
  const cap = (x, y, z, A, B, ra, rb) => { const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], t = clamp(((x - A[0]) * ux + (y - A[1]) * uy + (z - A[2]) * uz) / (ux * ux + uy * uy + uz * uz), 0, 1); return Math.hypot(x - A[0] - ux * t, y - A[1] - uy * t, z - A[2] - uz * t) - mix(ra, rb, t); };
  // jadvaldan silliq o'qish: birinchi ustun kalit
  const read = (tb, v) => { const n = tb.length; if (v <= tb[0][0]) return tb[0]; if (v >= tb[n - 1][0]) return tb[n - 1]; let i = 1; while (tb[i][0] < v) i++; const a = tb[i - 1], b = tb[i], A = tb[Math.max(0, i - 2)], B = tb[Math.min(n - 1, i + 1)], h = b[0] - a[0], t = (v - a[0]) / h, t2 = t * t, t3 = t2 * t; return a.map((p, k) => { const m0 = ((b[k] - A[k]) / (b[0] - A[0])) * h, m1 = ((B[k] - p) / (B[0] - a[0])) * h; return (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * m1; }); };
  const sup = (x, f, rx, rf, e) => (Math.abs(x / rx) ** e + Math.abs(f / rf) ** e) ** (1 / e);

  // futbolka: [balandlik, yarim en, old, orqa, markaz siljishi]
  const TOR = [[0.8, 0.189, 0.136, 0.145, 0], [0.83, 0.186, 0.133, 0.142, 0], [0.88, 0.18, 0.129, 0.137, 0], [0.95, 0.173, 0.123, 0.127, 0.002], [1.02, 0.171, 0.121, 0.117, 0.004], [1.1, 0.176, 0.125, 0.115, 0.004], [1.18, 0.184, 0.132, 0.12, 0.003], [1.25, 0.189, 0.134, 0.126, 0], [1.31, 0.19, 0.127, 0.128, -0.003], [1.355, 0.188, 0.113, 0.124, -0.007], [1.39, 0.182, 0.097, 0.114, -0.011], [1.415, 0.167, 0.085, 0.102, -0.014], [1.435, 0.146, 0.077, 0.092, -0.016], [1.452, 0.116, 0.069, 0.082, -0.017], [1.468, 0.089, 0.062, 0.073, -0.017], [1.485, 0.0695, 0.0555, 0.0645, -0.016], [1.51, 0.062, 0.051, 0.06, -0.015]];
  const YNG = [[-0.03, 0.05, 0.068], [0.02, 0.058, 0.07], [0.07, 0.061, 0.069], [0.13, 0.0605, 0.066], [0.19, 0.061, 0.066], [0.24, 0.062, 0.067]];
  const torF = (x, y, f) => { const [, rx, rf, rb, c] = read(TOR, y), g = f - c, e = 2.35 - 0.3 * ss((y - 1.36) / 0.08); return (sup(x, g, rx, g > 0 ? rf : rb, e) - 1) * Math.min(rx, rf); };
  const arm = (x, y) => { const a = Math.abs(x) - SX, b = y - SY; return [a * SA - b * CA, a * CA + b * SA]; }; // [qo'l bo'ylab, tashqariga]
  const yngF = (x, y, f) => { const [t, n] = arm(x, y), [, rn, rf] = read(YNG, t), o = t < -0.02 ? (t + 0.02) / 0.05 : 0; return (Math.hypot(n / rn, f / rf, o) - 1) * rn; };
  const shirtF = (x, y, f) => smin(torF(x, y, f), yngF(x, y, f), 0.055);
  // shortik
  const PEL = [[0.76, 0.03, 0.03, 0.04], [0.775, 0.085, 0.062, 0.075], [0.795, 0.13, 0.09, 0.108], [0.83, 0.153, 0.107, 0.128], [0.87, 0.159, 0.112, 0.131], [0.93, 0.155, 0.11, 0.12], [1, 0.148, 0.106, 0.106]];
  const SHL = [[0.545, 0.117, 0.095, 0.125, 0.126], [0.58, 0.115, 0.093, 0.123, 0.124], [0.65, 0.109, 0.09, 0.119, 0.122], [0.73, 0.098, 0.088, 0.114, 0.122], [0.8, 0.083, 0.086, 0.108, 0.12], [0.86, 0.07, 0.08, 0.099, 0.11], [0.9, 0.06, 0.07, 0.088, 0.098]];
  const legF = (x, y, f, q) => { const [, ro, ri, rf, rb] = read(SHL, y), g = (x - q * 0.094) * q; return (sup(g, f, g > 0 ? ro : ri, f > 0 ? rf : rb, 2.2) - 1) * 0.1; };
  const pelF = (x, y, f) => { const [, rx, rf, rb] = read(PEL, y); return (sup(x, f, rx, f > 0 ? rf : rb, 2.3) - 1) * Math.min(rx, rf); };
  const shortF = (x, y, f) => { const l = Math.min(legF(x, y, f, 1), legF(x, y, f, -1)); return y > 0.8 ? smin(l, pelF(x, y, f), 0.04) : y < 0.755 ? l : smin(l, pelF(x, y, f), 0.03); };
  const grad = (F, p) => { const h = 0.0025, n = [F(p[0] + h, p[1], p[2]) - F(p[0] - h, p[1], p[2]), F(p[0], p[1] + h, p[2]) - F(p[0], p[1] - h, p[2]), F(p[0], p[1], p[2] + h) - F(p[0], p[1], p[2] - h)], l = Math.hypot(...n) || 1; return n.map((v) => v / l); };
  // nuqtani umumiy sirtga suradi: o'q -> nuqta chizig'i bo'ylab, ko'pi bilan mx metr tashqariga
  function onto(F, o, p, mx) {
    const d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], l = Math.hypot(...d) || 1e-6, at = (s) => [o[0] + (d[0] / l) * s, o[1] + (d[1] / l) * s, o[2] + (d[2] / l) * s]; let a = l * 0.6, b = l + mx;
    if (F(...at(b)) < 0) return { p: at(l), in: true };
    for (let i = 0; i < 13; i++) { const c = (a + b) / 2; if (F(...at(c)) < 0) a = c; else b = c; }
    const r = at((a + b) / 2); return { p: r, n: grad(F, r) };
  }

  /* ---------- Bosh: namunadagi yuz o'lchamlari ---------- */

  const HC = [0, 1.627, 0.004], EX = 0.0317, EZ = 0.0772, ER = 0.0122; // bosh markazi ko'z balandligida; ko'z soqqasi
  function headF(x, y, z) {
    x = Math.abs(x);
    let d = ell(x, y, z, [0, 0.033, 0.008], [0.0745, 0.083, 0.09]);
    d = smin(d, ell(x, y, z, [0, -0.014, -0.03], [0.06, 0.06, 0.05]), 0.025); d = smin(d, ell(x, y, z, [0, -0.016, 0.018], [0.0685, 0.06, 0.05]), 0.022); // ensa va yon yuz
    d = smin(d, ell(x, y, z, [0, 0.012, 0.03], [0.0675, 0.07, 0.0685]), 0.02); // peshona va chakka
    d = smin(d, ell(x, y, z, [0, -0.048, 0.034], [0.0605, 0.062, 0.0575]), 0.025); // yuz o'rtasi
    d = smin(d, ell(x, y, z, [0, -0.1, -0.016], [0.0535, 0.12, 0.053]), 0.02); // bo'yin
    d = smin(d, cap(x, y, z, [0.0435, -0.067, 0.014], [0.0175, -0.1, 0.071], 0.0142, 0.0162), 0.03); // jag'
    d = smin(d, ell(x, y, z, [0, -0.1025, 0.0745], [0.0235, 0.0172, 0.0185]), 0.018); // iyak
    d = smin(d, ell(x, y, z, [0.0425, -0.022, 0.0615], [0.0185, 0.013, 0.02]), 0.026); // yonoq
    d = smin(d, cap(x, y, z, [0.006, 0.0185, 0.0905], [0.046, 0.0195, 0.0735], 0.0085, 0.0075), 0.014); // qosh usti
    d = smax(d, -ell(x, y, z, [EX, -0.0005, 0.1008], [0.0185, 0.0125, 0.0155]), 0.012); // ko'z chuqurchasi
    d = smin(d, ell(x, y, z, [0, -0.068, 0.0765], [0.0285, 0.021, 0.0195]), 0.016); // og'iz atrofi
    d = smin(d, cap(x, y, z, [0, 0.012, 0.0915], [0, -0.03, 0.1125], 0.0066, 0.0082), 0.016); // burun qirrasi
    d = smin(d, ell(x, y, z, [0, -0.0375, 0.1155], [0.0098, 0.009, 0.0102]), 0.009); d = smin(d, ell(x, y, z, [0.0108, -0.0408, 0.1], [0.0066, 0.0074, 0.0112]), 0.0145); // uchi va qanotlari
    d = smin(d, cap(x, y, z, [0, -0.0655, 0.0945], [0.0205, -0.0705, 0.0865], 0.0043, 0.0022), 0.0045); d = smin(d, cap(x, y, z, [0, -0.0768, 0.0932], [0.0175, -0.0725, 0.0865], 0.0052, 0.0025), 0.0045); // lablar
    d = smax(d, -cap(x, y, z, [0, -0.0712, 0.102], [0.024, -0.0714, 0.0915], 0.0016, 0.0012), 0.0025);
    return d;
  }
  // bo'yin: [balandlik, yon, old, orqa, markaz]; bosh bilan bitta silliq sirtga qo'shiladi
  const NEK = [[1.36, 0.15, 0.07, 0.09, -0.012], [1.41, 0.142, 0.072, 0.088, -0.015], [1.435, 0.122, 0.068, 0.083, -0.016], [1.452, 0.099, 0.063, 0.076, -0.017], [1.467, 0.077, 0.057, 0.0685, -0.017], [1.482, 0.0625, 0.051, 0.061, -0.015], [1.5, 0.057, 0.049, 0.0575, -0.012], [1.53, 0.0555, 0.049, 0.056, -0.008], [1.56, 0.055, 0.05, 0.055, -0.006], [1.585, 0.052, 0.048, 0.053, -0.005], [1.61, 0.042, 0.04, 0.046, -0.004]];
  const nekF = (x, y, z) => { const [, a, b, c, f] = read(NEK, y), g = z - f; return (Math.hypot(x / a, g / (g > 0 ? b : c)) - 1) * Math.min(a, b, c) + Math.max(0, y - 1.6); };
  const teriF = (x, y, z) => smin(headF(x, y, z), nekF(x, y + HC[1], z + HC[2]), 0.03);
  // iyak va jag' boshga, bo'yin ustuni bo'yinga, yoqa atrofi ko'krakka ergashadi
  const wBosh = ([x, y, z]) => { const r = Math.hypot(x, z + 0.012), ich = Math.max(ss((0.09 - r) / 0.042), ss((-0.135 - y) / 0.02)), k = Math.max(ss((-0.02 - y) / 0.1) * ss((0.034 - z) / 0.07), ss((-0.07 - y) / 0.08) * ich), c = ss((mix(-0.11, -0.074, ss((-0.002 - z) / 0.035)) - y) / 0.05) * ich; return [[4, (1 - k) * (1 - c)], [3, k * (1 - c)], [2, c]]; };
  const faceZ = (x, y) => { let b = 0.13; while (b > 0 && headF(x, y, b) > 0) b -= 0.002; let a = b + 0.002; for (let i = 0; i < 7; i++) { const c = (a + b) / 2; if (headF(x, y, c) > 0) a = c; else b = c; } return b; }; // yuz sirti oldidan
  const yonX = (y, z) => { let a = 0.03, b = 0.1; for (let i = 0; i < 10; i++) { const c = (a + b) / 2; if (headF(c, y, z) < 0) a = c; else b = c; } return a; }; // yon sirt
  const RAY = [0, -0.012, 0.012], cache = {};
  function skull(dx, dy, dz) { let a = 0.05, b = 0.165; const F = (s) => headF(RAY[0] + dx * s, RAY[1] + dy * s, RAY[2] + dz * s); while (b > 0.05) { a = Math.max(0.045, b - 0.006); if (F(a) <= 0) break; b = a; } for (let i = 0; i < 9; i++) { const c = (a + b) / 2; if (F(c) < 0) a = c; else b = c; } const s = (a + b) / 2; return [RAY[0] + dx * s, RAY[1] + dy * s, RAY[2] + dz * s]; }
  // yo'nalishlar yuz tomonda zichroq, burun va lablar uchun nuqta yetadi
  const dense = (t, k) => t * k + (1 - k) * t * t * t;
  const ELV = (() => { const n = 400, s = [0]; for (let i = 0; i < n; i++) { const e = -PI / 2 + (PI * (i + 0.5)) / n; s.push(s[i] + 0.55 + 1.9 * gs(e + 0.3, 0.42) + 1.1 * gs(e + 1.12, 0.17)); } return (v) => { const g = v * s[n]; let a = 0, b = n; while (b - a > 1) { const c = (a + b) >> 1; if (s[c] <= g) a = c; else b = c; } return -PI / 2 + (PI * (a + (g - s[a]) / (s[a + 1] - s[a]))) / n; }; })();
  // boshdan bo'yingacha bitta sirt: nur bosh sirtidan bo'yin sirtigacha davom etadi, yoqa ostida ichkariga kirib tugaydi
  const YOQ = -0.158;
  function pastga(d, p) {
    let s = Math.hypot(p[0] - RAY[0], p[1] - RAY[1], p[2] - RAY[2]); const at = (q) => [RAY[0] + d[0] * q, RAY[1] + d[1] * q, RAY[2] + d[2] * q], lim = d[1] < 0 ? (YOQ - 0.016 - RAY[1]) / d[1] : 9;
    if (teriF(...at(s)) < 0) { let b = s; while (b < lim && teriF(...at(b)) < 0) { s = b; b += 0.004; } if (b >= lim) s = lim; else for (let i = 0; i < 9; i++) { const c = (s + b) / 2; if (teriF(...at(c)) < 0) s = c; else b = c; } }
    s = Math.min(s, lim); const r = at(s), k = 1 - 0.07 * ss((YOQ + 0.012 - r[1]) / 0.02); return [r[0] * k, r[1], -0.016 + (r[2] + 0.016) * k];
  }
  function skin0(nu, nv, kf) {
    const key = `${nu}|${nv}|${kf}`; if (cache[key]) return cache[key]; const out = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const az = PI * dense((i / nu) * 2 - 1, kf), e = clamp(kf < 1 ? ELV(j / nv) : (j / nv - 0.5) * PI, -1.5706, 1.5706), c = Math.cos(e), d = [c * Math.sin(az), Math.sin(e), c * Math.cos(az)]; let p = skull(...d), n; if (nu > 10) { if (p[1] < -0.02) p = pastga(d, p); n = grad(teriF, p); } out.push({ az, d, p, n }); }
    return (cache[key] = out);
  }
  // soch turlari: old, yon va orqa chegarasi (ko'zdan balandligi), qalinligi, tepasi, jingalagi
  // c: tolalar chiqadigan nuqta (cho'qqi yoki peshona), lean: qanchalik yotgan, fd: yon tomoni qanchaga siyraklashadi
  const HAIR = [
    { f: 0.063, ch: 0.010, s: -0.012, o: 0.016, b: -0.055, t: 0.01, top: 0.007, c: [0.28, 0.86, -0.42], lean: 1.1 }, { f: 0.064, ch: 0.003, s: -0.006, o: 0.02, b: -0.04, t: 0.016, top: 0.012, curl: 0.0045, c: [0, 0.9, -0.4], lean: 0.25 }, { f: 0.066, s: 0.03, o: 0.034, b: 0.005, t: 0.0065, top: 0.017, quiff: 1, fade: 1, fd: 0.045, c: [0.1, -0.12, 1], lean: 0.9 },
    { f: 0.06, s: -0.03, o: -0.03, b: -0.115, t: 0.014, top: 0.006, vol: 0.012, c: [0.1, 0.94, -0.3], lean: 1.2 }, { f: 0.064, ch: 0.013, s: 0, o: 0.018, b: -0.04, t: 0.0036, top: 0.0012, fade: 0.6, fd: 0.02, c: [0, 0.84, -0.5], lean: 0.3 }, { f: 0.066, s: -0.004, o: 0.016, b: -0.05, t: 0.008, top: 0.004, bun: 1, c: [0, -0.72, 0.69], lean: 1.3 }, null,
  ];
  const lineY = (az, h) => { const a = Math.abs(az); return a < 1.3 ? mix(h.f + 0.004 * Math.cos(a * 3) + (h.ch === undefined ? 0.004 : h.ch) * gs(a - 0.5, 0.17) - 0.0025 * gs(a, 0.16) + 0.0012 * Math.sin(az * 17), h.s, ss((a - 0.55) / 0.68)) : a < 1.62 ? mix(h.s, h.o, ss((a - 1.36) / 0.16)) : mix(h.o, h.b, ss((a - 1.75) / 0.55)); };

  function head(G, o) {
    const W = [[4, 1]], lo = o.lo, hi = o.hi, add = (p) => [p[0] + HC[0], p[1] + HC[1], p[2] + HC[2]], jw = o.jag || 1, wide = (p) => [p[0] * (1 + (jw - 1) * ss((-0.01 - p[1]) / 0.06) * ss((p[2] + 0.015) / 0.03)), p[1], p[2]];
    const [nu, nv, kf] = lo ? [10, 8, 1] : hi ? [120, 104, 0.3] : [54, 46, 0.36], S = skin0(nu, nv, kf);
    const wNek = wBosh;
    G.grid(nu, nv, (u, v, i, j) => { const { p, n } = S[j * (nu + 1) + i]; return { p: add(wide(p)), n, w: lo ? W : wNek(p) }; }, 'teri');
    if (!lo) { const I = G.idx, z = G.zone[G.zone.length - 1], pb = (v) => { const y = G.pos[v * 3 + 1] - HC[1]; return y < -0.045 && y > -0.16; }; for (let i = z[0], e = z[1]; i < e; i += 3) if (pb(I[i]) && pb(I[i + 1]) && pb(I[i + 2])) I.push(I[i], I[i + 2], I[i + 1]); z[1] = I.length; } // jag' osti burmasi ichidan ham teri ko'rinadi
    const st = HAIR[o.soch];
    if (st && lo) {
      const R = skin0(10, 8, 1);
      G.grid(10, 8, (u, v, i, j) => { const { az, d, p } = R[j * 11 + i], y = p[1], e = (y - lineY(az, st)) / 0.03, t = mix(-0.0045, st.t + st.top * ss((y - 0.045) / 0.055) + (st.vol ? st.vol * ss((Math.abs(az) - 1.5) / 0.7) * ss((0.05 - y) / 0.05) : 0), ss(e)); return { p: add([p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t]), w: W, x: e < 0 }; }, 'soch');
      if (st.bun) G.ball(add([0, 0.09, -0.078]), [0.031, 0.028, 0.028], 'soch', W, 6);
    } else if (st) { // soch: bir necha qatlam, har birida tolalarning bir qismi qoladi
      const [a, b, NL] = hi ? [60, 42, 7] : [42, 30, 5], S0 = skin0(a, b, 1), cl = Math.hypot(...st.c), C = st.c.map((v) => v / cl);
      const qat = (l) => G.grid(a, b, (u, v, i, j) => {
        const { az, d, p } = S0[j * (a + 1) + i], y = p[1], q0 = Math.abs(az), ln = lineY(az, st), yon = ss((q0 - 1.0) / 0.35), lw = ln - (st.fd || 0) * yon, k = ss((y - ln) / (st.quiff ? mix(0.03, 0.05, ss((q0 - 0.5) / 0.6)) : 0.032)), up = ss((y - 0.045) / 0.055); let t = st.t + st.top * up;
        const D = clamp((y - lw + 0.004) / mix(0.017, 0.013 + (st.fd || 0) * 0.9, yon), -3, 3), ac = p[0] * 0.8 - p[2] * 0.6, al = p[0] * 0.6 + p[2] * 0.8;
        if (st.quiff) t += up * (0.014 * ss((p[2] - 0.005) / 0.07) + 0.0016 * Math.sin(ac * 190 + 2.2 * Math.sin(al * 38))); else if (st.curl) t += st.curl * (Math.sin(az * 11) * Math.sin(y * 140) + 0.6 * Math.sin(az * 19 + y * 170)); else t += 0.0006 * Math.sin(ac * 240 + 2 * Math.sin(al * 40)) * Math.min(1, st.t / 0.006);
        if (st.vol) t += st.vol * ss((q0 - 1.5) / 0.7) * ss((0.05 - y) / 0.05);
        t = mix(0.0018, t, k); const f = l / NL, tl = t * (0.5 + 0.5 * f), dc = d[0] * C[0] + d[1] * C[1] + d[2] * C[2], e = [d[0] * dc - C[0], d[1] * dc - C[1], d[2] * dc - C[2]], el = Math.hypot(...e) || 1, sl = st.lean * t * f * f * 0.5, q = wide(p);
        return { p: add([0, 1, 2].map((n) => q[n] + d[n] * tl + (e[n] / el) * sl)), w: W, x: y < lw - 0.004, hq: [D, f] };
      }, 'soch');
      qat(0); G.keyin = () => { for (let l = 1; l <= NL; l++) qat(l); };
      if (st.bun) for (let l = 0; l < 3; l++) { const n = 14, r = 1 + l * 0.05, c = add([0, 0.09, -0.078]); G.grid(n, 10, (u, v) => { const an = u * TAU, e = (v - 0.5) * PI; return { p: [c[0] + Math.cos(e) * Math.cos(an) * 0.031 * r, c[1] + Math.sin(e) * 0.028 * r, c[2] + Math.cos(e) * Math.sin(an) * 0.028 * r], w: W, hq: [1, l / 3] }; }, 'soch'); }
      if (st.bun) G.ball(add([0, 0.08, -0.068]), [0.021, 0.012, 0.018], 'jiyak', W, 10);
    }
    if (lo) return;
    if (o.soqol) { // soqol: jag' bo'ylab kalta tolalar, og'iz atrofi ochiq
      const a = hi ? 60 : 44, b = hi ? 40 : 30, S1 = skin0(a, b, 0.7), NQ = 4;
      const qat = (l) => G.grid(a, b, (u, v, i, j) => { const { az, d, p } = S1[j * (a + 1) + i], q = Math.abs(az), y = p[1], yb = q < 0.3 ? -0.05 : mix(-0.05, 0.006, ss((q - 0.3) / 1.05)), og = Math.hypot(p[0] / 0.0235, (y + 0.0712) / 0.0098), D = ss((yb - y + 0.004) / 0.018) * ss((og - 0.85) / 0.45) * ss((1.52 - q) / 0.16) * ss((y + 0.122) / 0.03), k = ss((yb - y) / 0.03) * ss((og - 0.85) / 0.9), f = l / NQ, t = mix(0.0013, o.soqol * (1 + 0.45 * gs(p[0], 0.03) * ss((-0.085 - y) / 0.02)), k), tl = t * (0.46 + 0.54 * f), w = wide(p); return { p: add([w[0] + d[0] * tl, w[1] + d[1] * tl - 0.5 * t * f * f, w[2] + d[2] * tl]), w: wNek(p), x: D <= 0, hq: [D, f] }; }, 'soqol');
      qat(0); const old = G.keyin; G.keyin = () => { if (old) old(); for (let l = 1; l <= NQ; l++) qat(l); };
    }
    for (const q of [-1, 1]) {
      const n = hi ? 20 : 12; G.ball(add([q * EX, 0, EZ]), [ER, ER, ER], 'koz', W, n);
      for (const s of [1, -1]) { // qovoqlar: bodom shaklidagi ochiqlik
        const edge = (a) => { const c = Math.cos(a), h = Math.sin(a) ** 0.75; return [c * 0.0152, (s > 0 ? 0.0046 : -0.0038) * h + 0.0009 * c]; }, sz = (dx, dy) => EZ + 0.0138 * Math.sqrt(Math.max(0, 1 - (dx / 0.0182) ** 2 - (dy / 0.0178) ** 2)), zl = (dx, dy) => Math.max(sz(dx, dy), faceZ(EX + dx, dy) + 0.0005);
        // qovoq ko'z chetidan boshlanib yuz terisiga silliq ulanadi
        G.grid(hi ? 24 : 12, 5, (u, v) => { const [dx, y0] = edge(u * PI), x1 = dx * 1.28, y1 = y0 + s * (s > 0 ? 0.0092 : 0.0112), x = mix(dx, x1, v), y = mix(y0, y1, v), z = mix(zl(dx, y0), faceZ(EX + x1, y1) - 0.0003, v) + (s > 0 ? 0.0011 : 0.0002) * Math.sin(v * PI); const p = [q * (EX + x), y, Math.max(z, v < 1 ? faceZ(EX + x, y) + 0.0002 : 0)], g = grad(headF, p), m = new T.Vector3(q * x * 26, y * 34, 1).normalize(), k = ss(v * 1.5); return { p: add(p), n: [mix(m.x, g[0], k), mix(m.y, g[1], k), mix(m.z, g[2], k)], w: W }; }, 'teri');
        if (s > 0) G.loft(Array.from({ length: 9 }, (_, i) => { const a = mix(0.12, PI - 0.05, i / 8), [dx, y] = edge(a), c = add([q * (EX + dx), y, zl(dx, y) + 0.0006]); return { c, rx: 0.0009, rf: 0.0009, w: W }; }), 5, 'kiprik', { x: [0, 1, 0] });
      }
      // quloq: chig'anoqsimon, ichi botiq
      const EH = [[0, -0.001], [0.3, 0.0005], [0.5, 0.0062], [0.66, 0.0052], [0.8, 0.0088], [0.92, 0.0105], [1, 0.0075], [1.02, 0.001], [0.8, -0.006]];
      G.grid(hi ? 26 : 14, EH.length - 1, (u, v, i, j) => { const a = u * TAU, [r, h] = EH[j], c = Math.cos(a), s = Math.sin(a), lob = ss((-s - 0.45) / 0.5), rf = (0.0148 + 0.003 * s) * r, ru = (s > 0 ? 0.0275 : 0.029) * r, f = -0.004 + c * rf - 0.004 * s, y = -0.019 + s * ru, hh = mix(h, Math.min(h, 0.005), lob) * (c > 0.55 ? 0.62 : 1); const x0 = 0.0675 * (1 + (jw - 1) * 0.3) + 0.0035 * s + hh - f * 0.3; return { p: add([q * (j < 7 ? Math.max(x0, wide([yonX(y, f), y, f])[0] + 0.001 + Math.max(0, hh) * 0.75) : x0), y, f]), w: W }; }, 'teri', { mid: () => add([q * 0.055, -0.019, -0.004]) });
    }
  }

  /* ---------- Tana ---------- */

  function body(o) {
    const G = new Tor(), lo = !!o.lo, hi = !!o.hi, n = lo ? 6 : hi ? 24 : 16, nT = lo ? 8 : hi ? 44 : 30;
    // bo'g'im yaqinida og'irlik ikki suyak va o'rtadagi yarim suyak orasida bo'linadi
    const near = (d, r, a, h, b) => (d <= -r ? [[a, 1]] : d >= r ? [[b, 1]] : d < 0 ? [[a, -d / r], [h, 1 + d / r]] : [[b, d / r], [h, 1 - d / r]]);
    const spine = (y) => (y < 1.03 ? near(y - 0.94, 0.09, 0, 0, 1) : near(y - 1.15, 0.1, 1, 1, 2));
    // og'irlik faqat nuqtaning o'rniga bog'liq: ustma-ust tushgan sirtlar bukilganda ham birga yuradi
    const wShirt = ([x, y, f]) => {
      const s = x > 0 ? 1 : 0, [t, m] = arm(x, y), yn = ss((torF(x, y, f) - 0.012) / 0.026) * ss((t - 0.05) / 0.09), a = t + mix(1.6, 0.45, yn) * Math.min(0, m + 0.01); // yn: tanadan ajralgan yeng cheti qo'l bilan yuradi
      if (a > 0.025 && y > 1.03) { const w = near(a - 0.08, 0.055, 2, at(s, YB), at(s, YE)); if (y < 1.25 && w[0][0] === 2) return [...spine(y).map(([i, k]) => [i, k * w[0][1]]), ...w.slice(1)].slice(0, 4); return w; }
      const k = ss((0.95 - y) / 0.1) * ss(Math.abs(x) / 0.15); return k > 0 ? [[0, 1 - k], [at(s, SB), k]] : spine(y); // etak yon tomoni oyoqqa ergashadi
    };
    // pocha chotdan pastda faqat o'z oyog'iga ergashadi (s: qaysi oyoq)
    const wShort = ([x, y], s) => { const w = near(0.865 - y, 0.12, 'P', 'H', 'S'), g = { P: 0, H: 0, S: 0 }; for (const [k, v] of w) g[k] += v; const k = s === undefined ? 1 : ss((y - 0.69) / 0.08), c = mix(1, ss(Math.abs(x) / 0.045), k), r = mix(s || 0, ss((x + 0.03) / 0.06), k); g.H += g.S * (1 - c); g.S *= c; return [[0, g.P], [at(0, SB), g.H * (1 - r)], [at(1, SB), g.H * r], [at(s === undefined ? (x > 0 ? 1 : 0) : s, SO), g.S]]; };

    /* futbolka: tana va yenglar bitta umumiy sirtda */
    const cy = (a) => { const s = Math.sin(a); return s > 0 ? 1.483 - 0.042 * s ** 2.2 : 1.483 + 0.012 * s * s; }; // yoqa chizig'i: oldi past, orqasi baland
    const torP = (a, y) => { const [, rx, rf, rb, c] = read(TOR, y), e = 2 / (2.35 - 0.3 * ss((y - 1.36) / 0.08)), ca = Math.cos(a), sa = Math.sin(a); return [Math.sign(ca) * Math.abs(ca) ** e * rx, y, c + Math.sign(sa) * Math.abs(sa) ** e * (sa > 0 ? rf : rb)]; };
    const YT = lo ? [0.828, 0.95, 1.1, 1.25, 1.36, 1.43, 1.483] : [0.828, 0.85, 0.89, 0.94, 1, 1.06, 1.12, 1.17, 1.22, 1.26, 1.295, 1.325, 1.35, 1.372, 1.392, 1.41, 1.427, 1.443, 1.457, 1.47, 1.483];
    const tor1 = (a, y0) => { const y = y0 + (cy(a) - 1.483) * ss((y0 - 1.36) / 0.123), p = torP(a, y); if (y < 1.12) return { p, n: grad(torF, p) }; const c = read(TOR, y)[4], r = onto(shirtF, [0, y, c], p, 0.035); if (r.in) { r.p = p; r.n = grad(shirtF, p); } return r; };
    G.grid(nT, YT.length, (u, v, i, j) => { const a = u * TAU, r = j ? tor1(a, YT[j - 1]) : { p: torP(a, 0.86).map((q, k) => (k === 1 ? q : q * 0.93)) }; return { p: r.p, n: j ? r.n : grad(torF, torP(a, 0.85)).map((q) => -q), w: wShirt(r.p) }; }, 'futbolka');
    if (!lo) { // yoqa: chiziq bo'ylab yassi quvur
      const m = hi ? 64 : 36; G.grid(m, 8, (u, v) => { const a = u * TAU, y = cy(a), p = torP(a, y - 0.004), nn = grad(torF, p), up0 = [0, 1, 0], d = nn[1], up = [up0[0] - nn[0] * d, 1 - nn[1] * d, -nn[2] * d], l = Math.hypot(...up), b = v * TAU, k = Math.cos(b) * 0.0105, g = Math.sin(b) * 0.0042 + 0.0012; return { p: [0, 1, 2].map((i) => p[i] + (up[i] / l) * k + nn[i] * g), w: [[2, 1]] }; }, 'jiyak', { mid: (p) => { const a = Math.atan2(p[2] + 0.017, p[0]); let b = null, e = 9; for (let i = -3; i <= 3; i++) { const q = torP(a + i * 0.08, cy(a + i * 0.08) - 0.004), h = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (h < e) { e = h; b = q; } } return b; } });
    }
    if (!lo) G.grid(24, 2, (u, v) => { const a = u * TAU, y = cy(a) + 0.002 - v * 0.05, p = torP(a, y), g = grad(torF, p); return { p: p.map((x, k) => x - g[k] * 0.0015), n: g.map((x) => -x), w: wShirt(p) }; }, 'jiyak');
    const nek = (y) => (a) => 0.055 * gs(((a > PI ? 9 : Math.abs(a - PI / 2)) - mix(0.25, 1.25, ss((y - 1.44) / 0.1))), 0.2) * ss((y - 1.42) / 0.03); // bo'yin mushaklari
if (lo) G.loft(NEK.map(([y, a, b, c, f], i) => ({ c: [0, y, f], rx: a, rf: b, rb: c, w: [[i > 7 ? 4 : i > 5 ? 3 : 2, 1]] })), n, 'teri');
    else { const YK = [1.405, 1.425, 1.44, 1.452, 1.462, 1.471, 1.48, 1.489, 1.508, 1.53, 1.553], F = (x, y, z) => teriF(x, y - HC[1], z - HC[2]); G.grid(hi ? 40 : 28, YK.length - 1, (u, v, i, j) => { const a = u * TAU, y = YK[j], [, rx, rf, rb, f] = read(NEK, y), k = 1 + nek(y)(a), sa = Math.sin(a), kk = k * (1 - 0.1 * ss((1.447 - y) / 0.035)), p = [Math.cos(a) * rx * kk, y, f + sa * (sa > 0 ? rf : rb) * kk]; if (y < 1.44) return { p, n: grad((x, h, z) => nekF(x, h, z), p), w: [[2, 1]] }; const r = onto(F, [0, y, f], p, 0.012), ich = 1 - 0.05 * ss((y - 1.468) / 0.018) - 0.09 * ss((y - 1.489) / 0.03); return { p: [r.p[0] * ich, y, f + (r.p[2] - f) * ich], n: grad(F, r.p), w: wBosh([r.p[0], r.p[1] - HC[1], r.p[2] - HC[2]]) }; }, 'teri'); }
    head(G, o);

    /* shortik: tos va ikki pocha bitta umumiy sirtda */
    const YP = lo ? [0.785, 0.83, 0.88] : [0.764, 0.776, 0.79, 0.808, 0.826, 0.845, 0.868, 0.9], tor = (p, y, cx) => { const k = 1 - 0.13 * ss((y - 0.835) / 0.035); return [cx + (p[0] - cx) * k, p[1], p[2] * k]; };
    G.grid(nT, YP.length - 1, (u, v, i, j) => { const a = u * TAU, y = YP[j], [, rx, rf, rb] = read(PEL, y), e = 2 / 2.3, c = Math.cos(a), s = Math.sin(a), p = [Math.sign(c) * Math.abs(c) ** e * rx, y, Math.sign(s) * Math.abs(s) ** e * (s > 0 ? rf : rb)], r = onto(shortF, [0, y, 0], p, 0.03); if (r.in) r.n = grad(pelF, p); return { p: tor(r.p, y, 0), n: r.n, w: wShort(r.p) }; }, 'shortik');
    for (let s = 0; s < 2; s++) {
      const q = s ? 1 : -1, id = (k) => at(s, k), X = [q, 0, 0]; // X: tashqi tomon
      const leg = (y) => (y > 0.65 ? near(0.865 - y, 0.12, 0, id(SB), id(SO)) : y > 0.22 ? near(0.435 - y, 0.08, id(SO), id(TZ), id(BO)) : near(0.005 - y, 0.05, id(BO), id(BO), id(OY)));
      const YL = lo ? [0.85, 0.79, 0.68, 0.56] : [0.862, 0.845, 0.82, 0.785, 0.75, 0.71, 0.66, 0.61, 0.57, 0.55];
      G.grid(n, YL.length + (lo ? 0 : 1), (u, v, i, j) => { const a = u * TAU, k = Math.min(j, YL.length - 1), y = j > YL.length - 1 ? (j === YL.length ? 0.552 : 0.6) : YL[k], [, ro, ri, rf, rb] = read(SHL, y), e = 2 / 2.2, c = Math.cos(a), sn = Math.sin(a), sh = j > YL.length - 1 ? 0.955 : 1, p = [q * 0.094 + q * Math.sign(c) * Math.abs(c) ** e * (c > 0 ? ro : ri) * sh, y, Math.sign(sn) * Math.abs(sn) ** e * (sn > 0 ? rf : rb) * sh]; let r = { p }; if (sh === 1) { r = y > 0.74 ? onto(shortF, [q * 0.094, y, 0], p, 0.02) : { p, n: grad((x, h, f) => legF(x, h, f, q), p) }; if (r.in) r.n = grad((x, h, f) => legF(x, h, f, q), p); } return { p: tor(r.p, y, q * 0.05), n: r.n, w: wShort(r.p, s) }; }, 'shortik', { mid: (p) => [q * 0.094, p[1], 0] });
      const lg = (rows, z, o2) => G.loft(rows.map(([y, ro, ri, rf, rb, b]) => ({ c: [q * 0.09, y, 0], rx: ro, ri, rf, rb, b, w: leg(y) })), n, z, { x: X, ...o2 });
      if (!lo) lg([[0.64, 0.1, 0.082, 0.108, 0.108], [0.72, 0.05, 0.05, 0.05, 0.05]], 'ich', { cap1: 1 });
      // tizza qopqog'i va son mushagi
      const tz = (y) => (a) => 0.1 * gs(a - PI / 2, 0.5) * gs(y - 0.452, 0.03) + 0.05 * gs(a - PI * 0.72, 0.4) * gs(y - 0.53, 0.05) - 0.05 * gs(a - PI * 1.5, 0.5) * gs(y - 0.435, 0.05);
      lg([[0.77, 0.064, 0.064, 0.08, 0.08], [0.72, 0.077, 0.072, 0.09, 0.086], [0.66, 0.079, 0.073, 0.089, 0.082], [0.6, 0.074, 0.07, 0.082, 0.075], [0.55, 0.0685, 0.0655, 0.075, 0.068], [0.51, 0.0635, 0.061, 0.068, 0.062], [0.48, 0.06, 0.0575, 0.062, 0.057], [0.455, 0.0585, 0.056, 0.059, 0.054], [0.43, 0.0565, 0.0545, 0.056, 0.053], [0.405, 0.0545, 0.0525, 0.053, 0.055], [0.38, 0.053, 0.051, 0.05, 0.058], [0.35, 0.052, 0.05, 0.048, 0.06]].map((r) => [...r, lo ? null : tz(r[0])]), lo ? 'paypoq' : 'teri');
      const qal = (y) => (a) => 0.045 * gs(a - PI / 2, 0.7) * ss((y - 0.11) / 0.04) * ss((0.35 - y) / 0.03) + 0.035 * gs(Math.abs(a - PI * 1.5) - 0.45, 0.35) * gs(y - 0.29, 0.06); // qalqon va boldir
      lg([[0.4, 0.053, 0.051, 0.052, 0.056], [0.409, 0.0585, 0.0565, 0.0575, 0.061], [0.4, 0.0615, 0.0595, 0.0605, 0.0645], [0.375, 0.0615, 0.0595, 0.0605, 0.067], [0.366, 0.0605, 0.0585, 0.0595, 0.067], [0.335, 0.0625, 0.06, 0.059, 0.0745], [0.3, 0.0635, 0.0605, 0.058, 0.0785], [0.265, 0.0615, 0.0585, 0.0565, 0.076], [0.22, 0.0555, 0.053, 0.0535, 0.067], [0.17, 0.048, 0.046, 0.0495, 0.056], [0.12, 0.0415, 0.04, 0.0455, 0.047], [0.075, 0.038, 0.037, 0.0435, 0.0425], [0.035, 0.0385, 0.0375, 0.0455, 0.0425], [0, 0.038, 0.037, 0.05, 0.043], [-0.02, 0.034, 0.033, 0.05, 0.04]].map((r) => [...r, lo ? null : qal(r[0])]), 'paypoq');
      // butsi: [oldinga, yarim en, usti, tagi]; tag cho'pi va uch tishli poshnasi alohida
      const mx = (f) => q * (0.09 + (f + 0.05) * 0.13), F = (f, w, t, b) => ({ c: [mx(f), (t + b) / 2, f], rx: w, rf: (t - b) / 2, w: [[id(OY), 1]] });
      const sho = [[-0.0665, 0.011, -0.004, -0.044], [-0.061, 0.024, 0.02, -0.053], [-0.047, 0.032, 0.037, -0.058], [-0.022, 0.0365, 0.034, -0.06], [0.006, 0.0375, 0.031, -0.06], [0.03, 0.0385, 0.027, -0.06], [0.055, 0.0405, 0.012, -0.06], [0.085, 0.0435, -0.002, -0.06], [0.115, 0.046, -0.0105, -0.06], [0.143, 0.0465, -0.0165, -0.06], [0.168, 0.0435, -0.0215, -0.059], [0.187, 0.0365, -0.027, -0.0575], [0.199, 0.0255, -0.034, -0.055], [0.206, 0.0115, -0.0425, -0.051]];
      G.loft((lo ? sho.filter((_, i) => i % 3 === 0 || i === 13) : sho).map((r) => F(...r)), lo ? 6 : hi ? 26 : 16, 'butsi', { x: [q, 0, 0], f: [0, 1, 0], e: 2.35, cap0: 1, cap1: 1 });
      if (!lo) {
        G.loft([[-0.067, 0.014], [-0.055, 0.029], [-0.03, 0.0355], [0.005, 0.036], [0.04, 0.0365], [0.08, 0.0435], [0.12, 0.0475], [0.15, 0.0465], [0.175, 0.039], [0.195, 0.025], [0.205, 0.01]].map(([f, w]) => F(f, w, -0.0525, -0.0635)), 16, 'tag', { x: [q, 0, 0], f: [0, 1, 0], e: 3.4, cap0: 1, cap1: 1 });
        for (const [f, d] of [[-0.044, -0.019], [-0.044, 0.019], [-0.008, -0.021], [-0.008, 0.021], [0.07, -0.029], [0.07, 0.029], [0.115, -0.032], [0.112, 0.031], [0.158, -0.019], [0.158, 0.018]]) G.loft([[-0.062, 0.0085], [-0.0735, 0.0055]].map(([y, r]) => ({ c: [mx(f) + d, y, f], rx: r, rf: r, w: [[id(OY), 1]] })), hi ? 10 : 6, 'tag', { cap1: 1 });
        const top = (f) => { let i = 1; while (sho[i][0] < f) i++; const a = sho[i - 1], b = sho[i], k = (f - a[0]) / (b[0] - a[0]); return mix(a[2], b[2], k); };
        G.grid(hi ? 28 : 16, 6, (u, v) => { const a = u * TAU, b = v * TAU, ca = Math.cos(a), sa = Math.sin(a), f = sa * (sa > 0 ? 0.0475 : 0.0445), y = top(clamp(f, -0.05, 0.05)) + 0.0025 - 0.02 * Math.abs(ca) ** 1.5, k = 1 + (0.0042 * Math.cos(b)) / 0.042; return { p: [q * (0.09 + ca * 0.0385 * k), y + 0.0048 * Math.sin(b), f * k], w: [[id(OY), 1]] }; }, 'butsi', { mid: (p) => { const a = Math.atan2(p[2] / 0.046, (p[0] * q - 0.09) / 0.0385), sa = Math.sin(a), f = sa * (sa > 0 ? 0.0475 : 0.0445); return [q * (0.09 + Math.cos(a) * 0.0385), top(clamp(f, -0.05, 0.05)) + 0.0025 - 0.02 * Math.abs(Math.cos(a)) ** 1.5, f]; } });
        for (let k = 0; k < 5; k++) { const f = 0.036 + k * 0.0145, y = top(f) + 0.0012; G.loft([[-1, 0.0055], [-0.5, 0], [0.5, 0], [1, 0.0055]].map(([d, dn]) => ({ c: [mx(f) + d * 0.0155, y - dn, f + d * 0.002], rx: 0.0024, rf: 0.0032, w: [[id(OY), 1]] })), 6, 'kiprik', { x: [0, 1, 0], cap0: 1, cap1: 1 }); }
      }

      // qo'l: t yelkadan panjagacha, m tashqariga
      const ax = (t, m, f) => { if (t >= 0.02) return hp(t, m, f); const k = ss((0.02 - t) / 0.06), nx = mix(CA, 0.12, k), ny = mix(SA, 0.99, k), x = SX + 0.02 * SA + (t - 0.02) * mix(SA, 0.98, k), y = SY - 0.02 * CA - (t - 0.02) * mix(CA, 0.05, k); return [q * (x + m * nx), y + m * ny, f - 0.008 * k]; };
      const N = [q * CA, SA, 0], hp = (t, m, f) => [q * (SX + t * SA + m * CA), SY - t * CA + m * SA, f];
      const YN = o.uzun ? (lo ? [0, 0.08, 0.2, 0.3, 0.5] : [-0.075, -0.055, -0.035, -0.015, 0.005, 0.02, 0.045, 0.07, 0.1, 0.14, 0.19, 0.24, 0.29, 0.35, 0.42, 0.485, 0.505]) : [-0.075, -0.055, -0.035, -0.015, 0.005, 0.02, 0.04, 0.06, 0.08, 0.105, 0.13, 0.155, 0.18, 0.194];
      const YR = o.uzun ? [...YNG.slice(0, 4), [0.18, 0.06, 0.065], [0.26, 0.054, 0.058], [0.33, 0.053, 0.056], [0.42, 0.046, 0.048], [0.5, 0.04, 0.042], [0.53, 0.04, 0.042]] : YNG;
      const wArm = (t) => (t < 0.18 ? near(t - 0.08, 0.055, 2, id(YB), id(YE)) : near(t - 0.28, 0.07, id(YE), id(TB), id(BI)));
      G.grid(n, YN.length - 1 + (lo ? 0 : 1), (u, v, i, j) => {
        const a = u * TAU, out = j >= YN.length, t = out ? YN[YN.length - 1] - 0.03 : YN[j], [, rn, rf] = read(YR, t), k = out ? 0.94 : 1, p = ax(t, Math.cos(a) * rn * k, Math.sin(a) * rf * k); if (out || t > 0.2) return { p, w: wArm(t) };
        const r = onto(shirtF, ax(t, 0, 0), p, 0.045); if (r.in) r.n = grad(shirtF, r.p); if (t > 0.15 && !o.uzun) return { p, n: grad((x, y, f) => { const [tt, m] = arm(x, y), [, R1, R2] = read(YNG, tt); return Math.hypot(m / R1, f / R2); }, p), w: wShirt(p) }; const bt = 0.004 * ss((0.007 - torF(...r.p)) / 0.007); return { p: r.p.map((v, i) => v - r.n[i] * bt), n: r.n, w: wShirt(r.p) };
      }, 'yeng', { mid: (p) => { const [t] = arm(p[0], p[1]); return ax(clamp(t, -0.075, 0.6), 0, 0); } });
      const al = (rows, z, o2) => G.loft(rows.map(([t, a, b, c, bf, qo]) => ({ c: hp(t, 0, 0), rx: a, rf: b, rb: c === undefined ? b : c, b: bf, ...qo, w: t < 0.2 ? near(t - 0.08, 0.055, id(YB), id(YB), id(YE)) : wArm(t) })), n, z, { x: N, ...o2 });
      const gl = o.qolqop ? 1.28 : 1, hs = o.qolqop ? 'qolqop' : 'teri', hw = [[id(BI), 1]], hd = (t, f, k) => hp(t, -k, f);
      if (!o.uzun) {
        const mus = (t) => (a) => 0.07 * gs(a - PI / 2, 0.6) * gs(t - 0.17, 0.05) + 0.06 * gs(a - PI * 1.5, 0.6) * gs(t - 0.15, 0.05) + 0.06 * gs(a > PI ? a - TAU : a, 0.7) * gs(t - 0.325, 0.045); // biseps, triseps, bilak
        if (!lo) G.loft([[0.172, 0.0558, 0.0608], [0.162, 0.03, 0.03]].map(([t, a, b]) => ({ c: hp(t, 0, 0), rx: a, rf: b, w: t > 0.17 ? wShirt : [[id(YE), 1]] })), n, 'ich', { x: N, cap1: 1 });
        al([[0.148, 0.034, 0.037], [0.165, 0.043, 0.046], [0.185, 0.0455, 0.05, 0.048], [0.215, 0.043, 0.0465, 0.045], [0.25, 0.0395, 0.042, 0.041], [0.28, 0.0375, 0.039, 0.0405], [0.31, 0.0385, 0.041, 0.039], [0.345, 0.0385, 0.042, 0.0385], [0.385, 0.036, 0.0385, 0.0355], [0.43, 0.0315, 0.0335, 0.031], [0.47, 0.027, 0.0305, 0.028], [0.505, 0.0232, 0.0296, 0.0272], [0.528, 0.0212, 0.0288, 0.0265]].map((r) => [r[0], r[1], r[2], r[3] || r[2], lo ? null : mus(r[0])]).concat(lo ? [] : [[0.542, 0.0205, 0.0305, 0.001, 2.2], [0.558, 0.0198, 0.035, 0.0015, 2.35], [0.576, 0.0188, 0.0395, 0.002, 2.5], [0.594, 0.0175, 0.0425, 0.0028, 2.6], [0.61, 0.0155, 0.0435, 0.0036, 2.6, 0.12], [0.625, 0.013, 0.0427, 0.0044, 2.6, 0.32], [0.636, 0.0098, 0.0398, 0.005, 2.5, 0.48], [0.643, 0.005, 0.032, 0.0054, 2.3, 0.55]].map(([t, a, b, k, e, tl = 0]) => [t, a, b, b, (g) => 0.24 * gs(g - PI * 0.72, 0.42) * gs(t - 0.572, 0.024) + 0.13 * gs(g - PI * 1.3, 0.45) * gs(t - 0.572, 0.03) - 0.10 * gs(g - PI, 0.3) * gs(t - 0.6, 0.03), { c: hd(t, 0.002, k), e, w: hw, x: [q * (CA - tl * SA), SA + tl * CA, 0] }])), 'teri', lo ? undefined : { cap1: 1 });
        // bog'ich: qo'l atrofidagi halqa. Tanaga tegib turgan ichki tomoni ham qo'l bilan yuradi, aks holda qo'l ko'tarilganda cho'zilib qoladi
        if (o.bogich && s === 0) { const wB = (t, m) => near(t + 0.45 * Math.min(0, m + 0.01) - 0.08, 0.055, 2, id(YB), id(YE)), BT = [[0.112, -0.002], [0.1125, 0.0028], [0.135, 0.0034], [0.1575, 0.0026], [0.158, -0.002]]; G.grid(n + 8, 4, (u, v, i, j) => { const a = u * TAU, [t, h] = BT[j], c = onto(shirtF, hp(t, 0, 0), hp(t, Math.cos(a) * 0.0605, Math.sin(a) * 0.066), 0.02), g = c.n || [q * Math.cos(a) * CA, Math.cos(a) * SA, Math.sin(a)], [, rn, rf] = read(YNG, t), e = hp(t, Math.cos(a) * (rn + h + 0.001), Math.sin(a) * (rf + h + 0.001)), kt = ss((torF(...e) - 0.004) / 0.022), p = c.p.map((x, k) => mix(e[k], x + g[k] * h, kt)); return { p, w: wB(t, Math.cos(a) * rn) }; }, 'bogich', { mid: (p) => hp(arm(p[0], p[1])[0], 0, 0) }); }
        if (o.tasma) al([[0.468, 0.0265, 0.0295], [0.469, 0.0295, 0.033], [0.485, 0.0287, 0.0327], [0.502, 0.0272, 0.0322], [0.518, 0.0264, 0.0322], [0.519, 0.0235, 0.0295]], 'tasma');
      }
      // panja: kafti tanaga qaragan, barmoqlar bo'sh bukilgan
      if (o.qolqop) G.loft([[0.478, 0.038, 0.04], [0.482, 0.044, 0.046], [0.525, 0.041, 0.046], [0.55, 0.03, 0.036]].map(([t, a, b]) => ({ c: hp(t, 0, 0), rx: a, rf: b, w: wArm(t) })), n, hs, { x: N });
      if (lo || o.uzun) G.loft([[0.525, 0.021, 0.028, 0], [0.55, 0.0205, 0.034, 0.001], [0.58, 0.0195, 0.0405, 0.002], [0.608, 0.0175, 0.0435, 0.003], [0.63, 0.0145, 0.042, 0.004], [0.644, 0.009, 0.037, 0.005]].map(([t, a, b, k]) => ({ c: hd(t, 0.002, k), rx: a * gl, rf: b * gl, w: hw })), lo ? 6 : hi ? 20 : 12, hs, { x: N, e: 2.5, cap1: 1 });
      if (lo) { G.loft([[0.62, 0.013, 0.038, 0.004], [0.67, 0.012, 0.034, 0.014], [0.7, 0.008, 0.026, 0.03]].map(([t, a, b, k]) => ({ c: hd(t, 0, k), rx: a, rf: b, w: hw })), 6, hs, { x: N, cap1: 1 }); continue; }
      for (let j = 0; j < 4; j++) { // ko'rsatkichdan jimjiloqqacha
        const fw = [[BR(s), 1]], hf = (t) => (t < 0.01 ? hw : t < 0.03 ? [[id(BI), 0.45], [BR(s), 0.55]] : fw), f = [0.0325, 0.0112, -0.0102, -0.03][j] * gl, L = [0.93, 1, 0.94, 0.76][j] * gl, r = [0.0098, 0.0102, 0.0098, 0.0086][j] * gl, cu = 0.8 + 0.22 * j;
        G.loft([[-0.012, 0.002, 0.8], [0, 0.0042, 1.0], [0.012, 0.0052, 1.0], [0.022, 0.0065, 0.98], [0.034, 0.009, 1.04], [0.05, 0.0145, 0.93], [0.059, 0.019, 0.95], [0.073, 0.0275, 0.86], [0.08, 0.033, 0.68], [0.0835, 0.036, 0.35]].map(([t, k, m]) => ({ c: hd(0.618 + t * L, f * (1 - 0.25 * (t / 0.083)), 0.003 + (k - 0.0045) * cu * gl), rx: r * m * 0.94, rf: r * m, w: hf(t) })), hi ? 14 : 9, hs, { x: N, cap1: 1 });
      }
      G.loft([[0.532, 0.009, 0.003, 0.6, 0.6], [0.548, 0.0165, 0.006, 1.05, 1.0], [0.563, 0.0268, 0.009, 1.4, 1.34], [0.58, 0.038, 0.0125, 1.36, 1.32], [0.597, 0.0465, 0.016, 1.12, 1.14], [0.612, 0.052, 0.0195, 1.0, 1.03], [0.625, 0.0555, 0.0225, 0.96, 1.0], [0.637, 0.058, 0.025, 1.03, 1.08], [0.648, 0.0595, 0.0275, 0.93, 1.03], [0.657, 0.0605, 0.0295, 0.78, 0.92], [0.664, 0.061, 0.031, 0.52, 0.66], [0.6675, 0.0612, 0.0318, 0.24, 0.32]].map(([t, f, k, m, e]) => ({ c: hd(t, f * gl, k * gl), rx: 0.0103 * gl * m, rf: 0.0108 * gl * e, w: hw })), hi ? 14 : 10, hs, { x: N, cap1: 1 });
    }
    G.ns = G.idx.length; if (G.keyin) G.keyin(); // qatlamlar oxirida: uzoqdagi futbolchida chizilmaydi
    return G;
  }

  /* ---------- Yozuv va rasmlar: raqam, ism, gerb, yuz ---------- */

  const AW = 1536, AH = 1024, FONT = 'Bahnschrift, "DIN Alternate", "Arial Narrow", sans-serif';
  // gerb: qalqon, yo'llar va to'p. OW klubning o'z belgisi, haqiqiy klub yoki firma belgisi emas
  function gerb(g, x, y, h, a, b) {
    g.save(); g.translate(x, y); g.scale(h / 100, h / 100); const q = (k) => { g.beginPath(); g.moveTo(0, -50 * k); g.quadraticCurveTo(20 * k, -40 * k, 40 * k, -40 * k); g.lineTo(40 * k, 4 * k); g.quadraticCurveTo(38 * k, 34 * k, 0, 52 * k); g.quadraticCurveTo(-38 * k, 34 * k, -40 * k, 4 * k); g.lineTo(-40 * k, -40 * k); g.quadraticCurveTo(-20 * k, -40 * k, 0, -50 * k); g.closePath(); };
    q(1); g.fillStyle = b; g.fill(); q(0.93); g.fillStyle = a; g.fill(); q(0.84); g.fillStyle = b; g.fill(); g.save(); q(0.84); g.clip(); g.fillStyle = a; for (const x0 of [-30, -12, 6, 24]) g.fillRect(x0 - 1, -10, 9, 70); g.fillRect(-40, -13, 80, 3); g.restore();
    g.fillStyle = a; g.font = `700 23px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OW', 0, -25); g.beginPath(); g.arc(0, 14, 17, 0, 7); g.fillStyle = b; g.fill(); g.beginPath(); g.arc(0, 14, 14.5, 0, 7); g.fillStyle = a; g.fill(); g.fillStyle = b;
    for (let i = 0; i < 6; i++) { const c = i ? [Math.cos(-PI / 2 + (i * TAU) / 5) * 12, 14 + Math.sin(-PI / 2 + (i * TAU) / 5) * 12] : [0, 14]; g.beginPath(); for (let k = 0; k < 5; k++) { const t = -PI / 2 + (k * TAU) / 5 + (i ? PI : 0); g.lineTo(c[0] + Math.cos(t) * (i ? 4.4 : 5.6), c[1] + Math.sin(t) * (i ? 4.4 : 5.6)); } g.fill(); }
    g.restore();
  }
  // yangi model uchun: ko'krak (0..512), orqa (512..1024), shortik raqami va gerbi (1024..1280). Bir metr 1400 nuqta, shortikda 2560 (odam.js dagi QF bilan bir xil)
  function belgi(o) {
    const c = document.createElement('canvas'); c.width = 1280; c.height = 512; const g = c.getContext('2d'), Y = (y) => (1.43 - y) * 1400;
    const txt = (s, x, y, h, k, col) => { g.save(); g.translate(x, y); g.scale(k, 1); g.font = `700 ${h * 1.41}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(s, 0, h / 2); g.restore(); };
    const w = 1400 * 0.034, x = 256 - 0.088 * 1400, y = Y(1.375); txt(o.num, 256, Y(1.262), 0.112 * 1400, 0.88, o.ink); gerb(g, 256 + 0.088 * 1400, Y(1.372), 0.082 * 1400, o.ink, o.koyu); g.fillStyle = o.ink; g.beginPath(); g.moveTo(x - w * 0.3, y - w * 0.27); g.lineTo(x + w * 0.62, y - w * 0.27); g.lineTo(x + w * 0.3, y + w * 0.27); g.lineTo(x - w * 0.62, y + w * 0.27); g.fill();
    txt(o.name, 768, Y(1.388), 0.043 * 1400, Math.min(0.92, 5.6 / o.name.length), o.ink); txt(o.num, 768, Y(1.232), 0.205 * 1400, 0.86, o.ink); txt(o.num, 1152, 128, 210, 0.88, o.inkS); gerb(g, 1152, 384, 200, o.inkS, o.koyuS);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = 8; return t;
  }
  function atlas(o) {
    const c = document.createElement('canvas'); c.width = AW; c.height = AH; const g = c.getContext('2d'), rnd = ((a) => () => ((a = (a * 16807) % 2147483647) / 2147483647))(o.i * 911 + 7), M = 768 / 0.63;
    const clip = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(); g.restore(); };
    const txt = (s, x, y, h, k, col) => { g.save(); g.translate(x, y); g.scale(k, 1); g.font = `700 ${h * 1.41}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(s, 0, h / 2); g.restore(); };
    const para = (x, y, w, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - w * 0.3, y - w * 0.27); g.lineTo(x + w * 0.62, y - w * 0.27); g.lineTo(x + w * 0.3, y + w * 0.27); g.lineTo(x - w * 0.62, y + w * 0.27); g.fill(); };
    const Y = (y) => (1.46 - y) * M;
    clip(0, 0, 512, 768, () => { const X = (r) => 256 - r * M; txt(o.num, X(0), Y(1.2), 0.118 * M, 0.88, o.ink); gerb(g, X(-0.098), Y(1.318), 0.088 * M, o.ink, o.koyu); para(X(0.1), Y(1.325), 0.036 * M, o.ink); g.fillStyle = 'rgba(8,14,30,.55)'; g.fillRect(X(-0.128), Y(0.868), 0.03 * M, 0.014 * M); });
    clip(512, 0, 512, 768, () => { const X = (r) => 256 + r * M, w = o.name.length > 6 ? 5.4 / o.name.length : 0.92; txt(o.name, X(0), Y(1.335), 0.046 * M, Math.min(0.92, w), o.ink); txt(o.num, X(0), Y(1.178), 0.218 * M, 0.86, o.ink); if (o.num === '10') for (const r of [-0.058, 0.05]) gerb(g, X(r), Y(1.086), 0.016 * M, o.koyu, o.ink); });
    clip(1024, 512, 256, 256, () => { txt(o.num, 128, 100, 150, 0.9, o.inkS); para(128, 214, 52, o.inkS); });
    clip(1280, 512, 256, 256, () => gerb(g, 128, 128, 225, o.inkS, o.koyuS));
    clip(1024, 768, 256, 256, () => txt('C', 128, 128, 168, 1, '#0f2042'));
    // yuz: qosh, lab, soyalar
    clip(1024, 0, 512, 512, () => {
      const K = 512 / 0.21, X = (x) => 256 - x * K, V = (y) => (0.083 - y) * K, soft = (x, y, rx, ry, col) => { g.save(); g.translate(X(x), V(y)); g.scale(rx * K, ry * K); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
      soft(0, -0.03, 0.02, 0.03, 'rgba(190,80,50,.05)');
      for (const q of [-1, 1]) {
        soft(q * 0.046, -0.028, 0.024, 0.02, 'rgba(196,80,60,.05)'); soft(q * 0.0205, 0.004, 0.0135, 0.0135, 'rgba(92,34,20,.20)'); soft(q * 0.033, 0.0095, 0.021, 0.009, 'rgba(98,36,20,.13)'); soft(q * 0.0325, -0.0085, 0.017, 0.006, 'rgba(80,30,24,.12)'); soft(q * 0.015, -0.035, 0.006, 0.015, 'rgba(90,34,22,.18)');
        soft(q * 0.0072, -0.0492, 0.0045, 0.0026, 'rgba(38,10,8,.85)'); soft(q * 0.0072, -0.0492, 0.0045, 0.0026, 'rgba(38,10,8,.6)'); soft(q * 0.0262, -0.0708, 0.0045, 0.004, 'rgba(70,24,20,.35)');
        // qosh: tuklar ichkaridan tashqariga yotadi
        const top = (k) => [mix(0.0125, 0.0555, k), 0.0165 + 0.0068 * Math.sin(Math.min(1, k * 1.25) * PI * 0.62) - 0.0045 * ss((k - 0.62) / 0.38)], th = (k) => 0.0046 * (k < 0.12 ? 0.42 + k * 4.8 : 1) * (1 - 0.78 * ss((k - 0.45) / 0.55));
        g.fillStyle = o.hair; g.globalAlpha = 0.72; g.beginPath(); for (let k = 0; k <= 20; k++) { const [x, y] = top(k / 20); g.lineTo(X(q * x), V(y + th(k / 20))); } for (let k = 20; k >= 0; k--) { const [x, y] = top(k / 20); g.lineTo(X(q * x), V(y - th(k / 20))); } g.fill();
        g.globalAlpha = 0.8; g.strokeStyle = o.hair; g.lineWidth = 1.5; for (let i = 0; i < 90; i++) { const k = rnd(), [x, y] = top(k), h = th(k), y0 = y + (rnd() * 2 - 1.15) * h, d = mix(0.9, 0.12, ss(k * 1.6)); g.beginPath(); g.moveTo(X(q * x), V(y0)); g.lineTo(X(q * (x + 0.0055 * Math.cos(d))), V(y0 + 0.0052 * Math.sin(d) * (1 - k * 0.8))); g.stroke(); } g.globalAlpha = 1;
        g.strokeStyle = 'rgba(66,26,18,.42)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(X(q * 0.0185), V(0.0042)); g.quadraticCurveTo(X(q * 0.031), V(0.0125), X(q * 0.0475), V(0.0045)); g.stroke();
      }
      // lablar
      const lab = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.quadraticCurveTo(X(pts[i][2]), V(pts[i][3]), X(x), V(y)) : g.moveTo(X(x), V(y)))); g.fill(); }; g.save(); g.filter = 'blur(2.2px)';
      lab([[-0.0252, -0.0713], [-0.0042, -0.0632, -0.014, -0.0655], [0, -0.0645, -0.002, -0.0632], [0.0042, -0.0632, 0.002, -0.0632], [0.0252, -0.0713, 0.014, -0.0655], [-0.0252, -0.0713, 0, -0.0715]], 'rgba(158,72,62,.62)'); lab([[-0.0238, -0.0714], [0.0238, -0.0714, 0, -0.072], [0, -0.0812, 0.0145, -0.0808], [-0.0238, -0.0714, -0.0145, -0.0808]], 'rgba(178,88,76,.6)'); g.restore();
      g.strokeStyle = 'rgba(66,20,18,.8)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(X(-0.0245), V(-0.0708)); g.quadraticCurveTo(X(0), V(-0.0726), X(0.0245), V(-0.0708)); g.stroke(); soft(0, -0.0872, 0.014, 0.004, 'rgba(80,32,24,.26)');
    });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = 8; return t;
  }

  // R: tola balandligi (ildizdan uchigacha), G: kalta tuk nuqtalari, B: tola rangi
  let tolaT = null;
  function tolaTex() {
    if (tolaT) return tolaT; const s = 512, rnd = ((a) => () => ((a = (a * 16807) % 2147483647) / 2147483647))(97), D = new Uint8Array(s * s * 4), ch = (k, f, bg, op) => { const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = bg; g.fillRect(0, 0, s, s); g.globalCompositeOperation = op; f(g); const q = g.getImageData(0, 0, s, s).data; for (let i = 0; i < s * s; i++) D[i * 4 + k] = q[i * 4]; };
    const tol = (g, n, w0, w1, l0, l1, f) => { for (let i = 0; i < n; i++) { const x = rnd() * s, y = rnd() * s, l = l0 + rnd() * (l1 - l0), w = w0 + rnd() * (w1 - w0), sw = (rnd() - 0.5) * 16, v = f(); for (const ox of x < 20 ? [0, s] : x > s - 20 ? [0, -s] : [0]) for (const oy of y + l > s ? [0, -s] : [0]) { const q = g.createLinearGradient(0, y + oy, 0, y + oy + l); v.length ? (q.addColorStop(0, `rgb(${v[0]},0,0)`), q.addColorStop(0.82, `rgb(${v[1]},0,0)`), q.addColorStop(1, `rgb(${v[0] * 0.5 | 0},0,0)`)) : (q.addColorStop(0, `rgb(${v},0,0)`), q.addColorStop(1, `rgb(${v},0,0)`)); g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + sw, y + oy + l * 0.5, x + ox + sw * 0.4, y + oy + l); g.stroke(); } } };
    ch(0, (g) => tol(g, 1500, 1.6, 3.6, 120, 380, () => { const m = 90 + rnd() * 165; return [m * 0.3 | 0, m | 0]; }), '#200000', 'lighten');
    ch(1, (g) => { for (let i = 0; i < 9000; i++) { const x = rnd() * s, y = rnd() * s, r = 1.5 + rnd() * 1.6, v = 50 + rnd() * 205 | 0; for (const ox of [0, x < 5 ? s : -s]) { g.fillStyle = `rgb(${v},0,0)`; g.beginPath(); g.ellipse(x + (ox && (x < 5 || x > s - 5) ? ox : 0), y, r * 0.8, r * 1.5, 0, 0, 7); g.fill(); } } }, '#000', 'lighten');
    ch(2, (g) => tol(g, 900, 3, 9, 260, 511, () => 40 + rnd() * 215 | 0), '#800000', 'source-over'); for (let i = 0; i < s * s; i++) D[i * 4 + 3] = 255;
    const t = tolaT = new T.DataTexture(D, s, s); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
  }

  /* ---------- Material: forma naqshi, soch, ko'z va butsi shu shaderda ---------- */

  const f3 = (v) => v.toFixed(4), GL = `
    uniform sampler2D uN,uAt,uS;uniform vec4 uCr;varying vec2 vHq;varying vec3 vTl;float hB=.5;uniform vec2 uSeed;uniform vec3 uRim,uSun,uKey,uC[9];uniform vec4 uF;varying vec3 vBP;flat varying float vZ;
    float aa(float d,float w){return smoothstep(-w,w,d);}
    vec4 bosma(vec2 o,vec2 s,vec2 u,vec2 dx,vec2 dy){if(min(u.x,u.y)<0.||max(u.x,u.y)>1.)return vec4(0.);vec2 A=vec2(${AW}.,${AH}.);return textureGrad(uAt,vec2((o.x+u.x*s.x)/A.x,1.-(o.y+u.y*s.y)/A.y),dx/A,dy/A);}
    vec2 qol(vec3 P){vec2 d=vec2(abs(P.x)-${f3(SX)},P.y-${f3(SY)});return vec2(d.x*${f3(SA)}-d.y*${f3(CA)},d.x*${f3(CA)}+d.y*${f3(SA)});}
    // sirt balandligi: mato burmasi, soch tolasi, paypoq to'qimasi, butsi chiziqlari
    float relyef(vec3 P,int z){
      if(z==1||z==2||z==4){vec2 q=vec2(P.x+P.z*.8,P.y*.42);float k=texture2D(uN,q*1.15+uSeed).r*.017+texture2D(uN,q*2.9+uSeed.yx).r*.005;if(z==1){float v=(P.y-1.0)*7.+abs(P.x)*9.;k+=.0016*sin(v*5.+k*160.)*smoothstep(1.16,.98,P.y)*smoothstep(.02,.12,abs(P.x));}return k;}
      if(z==5)return .00035*sin(atan(P.z,abs(P.x)-.09)*46.)+texture2D(uN,P.xy*vec2(1.6,.8)+uSeed).r*.004;
      if(z==0){ // teri g'ovaklari, burushlari, kaft ustidagi paylar
        if(P.y>1.4&&abs(P.x)<.11){vec3 h=P-vec3(0.,${f3(HC[1])},${f3(HC[2])});vec2 cu=vec2(atan(h.x,h.z+.004)*.085,h.y);float pe=smoothstep(.030,.052,h.y)*smoothstep(.055,.03,abs(h.x))*step(.03,h.z);return texture2D(uN,cu*62.).g*.00010+texture2D(uN,cu*17.).b*.00014+pe*.000045*sin(h.y*820.+3.*sin(h.x*60.));}
        vec2 t=qol(P);float k=texture2D(uN,vec2(P.x+P.z,P.y)*30.).g*.00011+texture2D(uN,vec2(P.x-P.z,P.y)*6.).r*.0004;if(t.x>.54&&P.y<1.2&&P.y>.7&&abs(P.x)>.2){float ust=smoothstep(-.006,.004,t.y)*(1.-smoothstep(.036,.043,P.z));k+=ust*.0007*smoothstep(.555,.60,t.x)*smoothstep(.63,.612,t.x)*(.5+.5*cos((P.z-.0015)*300.));
          vec4 kb=vec4(P.z)-vec4(.0325,.0112,-.0102,-.030);kb=exp(-kb*kb/2.6e-5);float kt=(t.x-.619)/.0085;k+=ust*.0013*exp(-kt*kt)*(kb.x+kb.y+kb.z+kb.w);}return k;}
      if(z==6)return .0007*sin((P.z+abs(abs(P.x)-.09-(P.z+.05)*.13)*.9)*300.)*smoothstep(.085,.12,P.z);
      if(z==13)return .0006*sin((P.y*${f3(CA)}+abs(P.x)*${f3(SA)})*640.);
      return 0.;}
    vec3 forma(vec3 P,float ax,float w){
      float a=fract((P.y-ax*.95)*3.7+.12),b=fract((P.y+ax*.62)*2.6+.42),tone=.10+.62*a*a*smoothstep(0.,w*3.7+.004,1.-a)*step(.35,b)+.30*b*smoothstep(0.,w*2.6+.004,1.-b)+.22*smoothstep(1.12,.84,P.y);
      tone+=.10*sin((P.y+ax*.6)*1300.)*(1.-smoothstep(.0004,.0014,w));tone*=1.-smoothstep(.135,.168,ax)*smoothstep(1.15,1.22,P.y);
      vec3 c=mix(uC[1],uC[2],clamp(tone,0.,1.));
      float xe=mix(.098,.200,pow(clamp((P.y-.83)/.31,0.,1.),.8));c=mix(c,uC[3],aa(ax-xe,w)*step(P.y,1.17)*step(ax,.205));
      float el=P.y+.40*(ax-.06)-1.440,ch=aa(el,w)*aa(.196-.30*(P.y-1.40)-ax,w);c=mix(c,uC[3],ch*uF.w);
      return c;}
    vec3 terir(vec3 P,float w,out float rg){rg=.56;vec3 c=uC[0];
      rg=.47;if(P.y>1.4&&abs(P.x)<.11){vec3 h=P-vec3(0.,${f3(HC[1])},${f3(HC[2])});vec2 cu=vec2(atan(h.x,h.z+.004)*.085,h.y);float n1=.5*texture2D(uN,cu*vec2(31.,13.)).g+.5*texture2D(uN,cu*vec2(47.,29.)+.3).r;
        float yl=mix(-.052,.004,smoothstep(-.045,.0,h.z)),fd=smoothstep(yl-.006,yl+.040,h.y)*smoothstep(.0635,.0555,h.z+max(0.,.012-h.y)*1.25+max(0.,h.y-.03)*.12)*smoothstep(.028,.05,abs(h.x)+max(0.,.02-h.z)*2.);float dt=texture2D(uS,cu*vec2(11.,11.)).g;c=mix(c,uC[7]*1.1,min(1.,fd*uF.x*(.30+.75*dt)));c*=mix(vec3(1.03,.98,.965),vec3(.98,1.003,1.012),texture2D(uN,cu*8.5+.2).r);if(abs(h.x)>.0655&&h.y<.02&&h.y>-.056&&abs(h.z+.004)<.026){vec2 q=vec2((h.z+.004)/.0148,(h.y+.019)/.0282);float r=length(q);c*=1.-.42*smoothstep(.62,.30,length(q-vec2(.12,-.10)))-.24*smoothstep(.10,.0,abs(r-.74))*step(-.35,q.y)*step(-.75,q.x);}c=mix(c,c*vec3(1.10,.78,.72),.40*max(smoothstep(.062,.070,abs(h.x)),.6*smoothstep(.019,.0,length(vec2(h.x,h.y+.036)))*step(.09,h.z)));
        float so=smoothstep(-.040,-.062,h.y-.55*max(0.,.052-h.z)-.0*h.x)*smoothstep(-.02,.012,h.z)*(1.-.75*smoothstep(1.5,.8,length(vec2(h.x/.021,(h.y+.071)/.0085))));so*=smoothstep(-.175,-.115,h.y);so=max(so,.8*smoothstep(.0045,.0,abs(h.y+.0585)-.002)*smoothstep(.024,.016,abs(h.x))*step(.07,h.z));c=mix(c,mix(c,uC[7],.62),so*uF.y*(.22+1.15*dt));
        vec2 u=vec2(.5-h.x/.21,(.083-h.y)/.21);vec4 f=bosma(vec2(1024.,0.),vec2(512.),u,dFdx(P.xy)*2438.,dFdy(P.xy)*2438.);float m=smoothstep(.030,.052,h.z);c=c*(1.-f.a*m)+f.rgb*m;
        c*=1.-.34*smoothstep(1.462,1.515,P.y)*(1.-smoothstep(1.535,1.56,P.y))*(1.-smoothstep(.055,.078,P.z));rg=mix(.54,.38,max(smoothstep(.024,.004,abs(h.x))*step(.05,h.z),.7*smoothstep(.025,.05,h.y)*step(.02,h.z)));}
      else if(P.y<.66&&abs(P.x)<.21&&P.y>.3){c*=.62+.38*smoothstep(0.,.055,.553-P.y);c=mix(c,c*vec3(1.08,.82,.76),.5*smoothstep(.05,.0,length(vec2(abs(P.x)-.09,P.y-.452)))*step(0.,P.z));}
      else{vec2 t=qol(P);c*=.66+.34*smoothstep(.19,.235,t.x);c=mix(c,c*vec3(1.08,.82,.76),.45*smoothstep(.04,.0,abs(t.x-.285))*step(P.z,0.)+.3*smoothstep(.61,.70,t.x));
        if(t.x>.53&&abs(P.x)>.2){ // kaft tomoni ochroq va qizg'ish, chiziqlari bor
          float kf=smoothstep(.0,-.009,t.y+smoothstep(.62,.70,t.x)*.022)*smoothstep(.535,.56,t.x);c=mix(c,mix(c*vec3(1.08,.88,.82),vec3(.46,.25,.17),.5*(1.-smoothstep(.06,.34,c.g))),kf*.75);
          float cz=min(min(abs(length(vec2(P.z-.046,t.x-.562))-.040),abs(t.x-.592-.0075*sin(P.z*52.+.4))+.12*max(0.,.008-P.z)),abs(t.x-.6065-.016*smoothstep(-.024,.030,P.z))+.12*max(0.,P.z-.006));c*=1.-.17*kf*smoothstep(.0016,.0,cz)*step(t.x,.63)*(1.-smoothstep(.040,.045,P.z));}
        if(t.x>.60&&abs(P.x)>.2&&P.z>.0445){ // bosh barmoq: tirnog'i yon-oldinga qaragan
          vec2 v=vec2(t.y+.0285,P.z-.0600);float s=(atan(v.x,v.y)-.95)*.0105,tr=length(vec2((t.x-.6560)/.0080,s/.0064)),old=smoothstep(.013,.008,abs(s)),tir=smoothstep(1.08,.94,tr);
          c=mix(c,c*vec3(1.12,.98,.95)+vec3(.05,.035,.035),tir*.75);c*=1.-.30*smoothstep(.13,.0,abs(tr-1.04));rg=mix(rg,.24,tir);c*=1.-.22*old*(smoothstep(.0012,.0,abs(t.x-.6355))+smoothstep(.0011,.0,abs(t.x-.6395))+.6*smoothstep(.0011,.0,abs(t.x-.6325)));}
        else if(t.x>.60&&abs(P.x)>.2){ // tirnoq va bo'g'im chiziqlari
          float bf=99.,L=1.,cu=1.;for(int i=0;i<4;i++){float f0=i==0?.0325:i==1?.0112:i==2?-.0102:-.03,d=abs(P.z-f0*.78);if(d<abs(bf)){bf=P.z-f0*.78;L=i==0?.93:i==1?1.:i==2?.94:.76;cu=.8+.22*float(i);}}
          float a=(t.x-.618)/L,mc=-(.003+.0265*cu*smoothstep(.0,.078,a)*smoothstep(-.02,.078,a)),us=smoothstep(mc-.004,mc+.001,t.y),tr=length(vec2((a-.0755)/.0066,bf/.0060));
          float tir=smoothstep(1.10,.94,tr)*us;c=mix(c,c*vec3(1.12,.98,.95)+vec3(.05,.035,.035),tir*.75);c*=1.-.30*smoothstep(.14,.0,abs(tr-1.05))*us;rg=mix(rg,.24,tir);
          float bg=smoothstep(.0011,.0,abs(a-.0335))+smoothstep(.0011,.0,abs(a-.0362))+.7*smoothstep(.0010,.0,abs(a-.0388))+.9*smoothstep(.0010,.0,abs(a-.0600))+.6*smoothstep(.0010,.0,abs(a-.0622)),iz=smoothstep(.0012,.0,abs(a-.0345))+smoothstep(.0012,.0,abs(a-.0590))+smoothstep(.0014,.0,abs(a-.0150));
          c*=1.-.20*mix(iz,bg,us);c=mix(c,c*vec3(1.08,.84,.78),.38*us*(smoothstep(.007,.0,abs(a-.036))+smoothstep(.008,.0,abs(a-.002))));}}
      return c;}
    // soch va soqol tolalari: qatlam qancha yuqori bo'lsa, shuncha kam tola yetib boradi
    vec3 tola(vec3 P,int z,out float al){
      vec3 h=P-vec3(0.,${f3(HC[1])},${f3(HC[2])});vec2 q;
      if(z==8){vec3 d=normalize(h-vec3(0.,-.012,.012)),c=normalize(uCr.xyz),e1=normalize(cross(c,abs(c.y)>.8?vec3(0.,0.,1.):vec3(0.,1.,0.))),e2=cross(c,e1);float th=acos(clamp(dot(d,c),-1.,1.)),ph=atan(dot(d,e2),dot(d,e1));q=vec2((ph+th*.35)*.955,th*.95);if(uCr.w>1.5)q+=vec2(.055*sin(th*34.+3.*sin(ph*9.)),.03*sin(ph*31.+2.*sin(th*17.)));else q.x+=.012*sin(th*9.+ph*5.);if(uCr.w>.5&&uCr.w<1.5)q*=2.2;}
      else{float az=atan(h.x,h.z);q=vec2(az*1.25+h.y*2.*sign(h.x),-h.y*8.5);q.x+=.02*sin(h.y*90.+az*7.);}
      vec4 s=texture2D(uS,q);float g2=texture2D(uS,q*1.7+.31).g,D=z==8?smoothstep(0.,1.,vHq.x):vHq.x,L=vHq.y;hB=s.b;
      float w=max(fwidth(s.r),.10);al=clamp((s.r-L*.80)/w+.5,0.,1.);if(L<.01)al=1.;al*=clamp((D*1.4-.08-(g2*.45+(1.-s.r)*.75)*.95)/.25+.35,0.,1.)*step(.02,D);
      return (z==15?mix(uC[7],vec3(.060,.040,.029),.38)*1.25:uC[7])*(L<.01?.34+.75*s.r:.50+.72*L)*(.62+.80*s.b);}
    vec3 rang(vec3 P,int z,float w,out float rg){float ax=abs(P.x);vec3 c=vec3(.5);rg=.85;
      if(z==0)c=terir(P,w,rg);
      else if(z==1||z==2){c=forma(P,ax,w);vec2 q=qol(P);bool ye=z==2&&q.x>.1;bool old=P.z>-.005;vec2 u=vec2(.5+(old?-1.:1.)*P.x/.42,(1.46-P.y)/.63);vec4 f=bosma(vec2(old?0.:512.,0.),vec2(512.,768.),u,dFdx(P.xy)*1219.,dFdy(P.xy)*1219.);c=c*(1.-f.a)+f.rgb;if(!old)c=mix(c,vec3(0.,.64,.55),aa(.0165-ax,w)*aa(P.y-1.442,w)*uF.w);if(ye){c=mix(c,uC[3],aa(q.x-.170,w));c*=1.-.28*aa(.0011-abs(q.x-.169),w);}else c*=1.-.3*aa(.0012-abs(P.y-.8385),w);}
      else if(z==3){c=uC[3];}
      else if(z==4){c=uC[4];float q=sign(P.x),o=(P.x-q*.094)*q;c=mix(c,uC[5],aa(.0255-abs(P.z+.004),w)*step(.03,o)*uF.z);c*=1.-.25*aa(.0011-abs(P.y-.562),w);
        if(P.z>0.){float X=P.x<0.?-.142:.142;vec2 d=vec2(-(P.x-X),-(P.y-(P.x<0.?.640:.628)))/(P.x<0.?.125:.088);vec4 f=bosma(vec2(P.x<0.?1024.:1280.,512.),vec2(256.),d+.5,dFdx(P.xy)*2400.,dFdy(P.xy)*2400.);c=c*(1.-f.a)+f.rgb;}
        c*=.60+.40*smoothstep(-.004,.06,.828-P.y);c*=1.-.28*smoothstep(.045,.0,ax)*smoothstep(.84,.78,P.y);}
      else if(z==5){rg=.92;c=uC[6];float o=abs(abs(P.x)-.09);c*=1.-.32*aa(.0016-abs(P.y-.3665),w);c*=1.-.10*smoothstep(.36,.05,P.y);vec2 d=vec2((P.x-sign(P.x)*.09)*sign(P.x),P.y-.262);float pr=max(abs(d.y)-.0085,abs(d.x-d.y*.55)-.0165);c=mix(c,uC[5],aa(-pr,w)*step(.02,P.z));c*=.72+.28*smoothstep(.02,.09,P.y);}
      else if(z==6){rg=.36;float q=sign(P.x),xl=(P.x-q*(.09+(P.z+.05)*.13))*q,o=abs(xl);c=uC[8]*(.80+.45*smoothstep(.02,.17,P.z));float l=P.z-(P.y+.03)*.62;for(int i=0;i<2;i++){float s=l-.038-.0235*float(i);c=mix(c,uC[5],aa(.0068-abs(s),w)*aa(P.y+.045,w)*aa(-.002-P.y+.25*(P.z-.03)*-1.,w)*step(.018,o));}
        float ar=P.y-(.020-1.05*(P.z+.060)+3.2*(P.z+.060)*(P.z+.060));c=mix(c,vec3(0.,.55,.5),aa(.0017-abs(ar),w)*step(P.z,.03)*step(P.z,.03));
        float ton=aa(.0150-o,w)*aa(P.z-.022,w)*aa(.104-P.z,w)*step(-.02+(.05-P.z)*.5,P.y);c*=1.-.45*ton;c*=1.-.35*smoothstep(.022,.036,P.y)*step(P.z,.03);c*=.62+.38*smoothstep(-.058,-.040,P.y);}
      else if(z==7){rg=.3;c=mix(uC[8]*.75,vec3(.62,.68,.74),smoothstep(-.0625,-.066,P.y));}
      else if(z==8||z==15){rg=.86;c=uC[7];}
      else if(z==9){rg=.09;vec3 h=P-vec3(sign(P.x)*${f3(EX)},${f3(HC[1])},${f3(HC[2] + EZ)});vec3 d=normalize(h);float r=length(d.xy),k=fwidth(r)+.02;c=vec3(.80,.77,.73)*(1.-.45*smoothstep(.55,1.,r));float an=atan(d.y,d.x);vec3 ir=mix(vec3(.17,.085,.04),vec3(.05,.022,.012),smoothstep(.30,.47,r)+.25*sin(an*17.)*.5);if(d.z>0.){c=mix(c,ir,aa(.475-r,k));c=mix(c,vec3(.006),aa(.205-r,k));c+=vec3(.9)*aa(.075-length(d.xy-vec2(-.16,.20)),k);}c*=.42+.58*smoothstep(.40,.02,d.y);}
      else if(z==10){rg=.6;c=vec3(.86,.88,.84);vec2 t=qol(P);c=mix(c,uC[1],aa(.505-t.x,w));c*=.8+.2*smoothstep(.6,.66,t.x);}
      else if(z==11){c=(P.y<.9?uC[4]*.3:uC[1]*.55);}
      else if(z==12){rg=.7;c=uC[3];vec2 t=qol(P);c*=1.-.35*(aa(.0011-abs(t.x-.1165),w)+aa(.0011-abs(t.x-.1525),w));vec4 f=bosma(vec2(1024.,768.),vec2(256.),vec2(.5-P.z/.04,.5+(t.x-.1345)/.04),vec2(length(dFdx(P)))*5100.,vec2(length(dFdy(P)))*5100.);if(t.y>0.)c=c*(1.-f.a)+f.rgb;}
      else if(z==13){rg=.95;c=vec3(.80,.78,.73);vec2 t=qol(P);c*=.86+.14*smoothstep(.0,.0016,abs(fract((t.x+P.z*.12)/.0125)-.5)*.0125);}
      else{rg=.7;c=vec3(.018,.014,.016);if(P.y<.2)c=uC[8]*.42;}
      return c;}
  `;
  function skinMat(o, noise, U) {
    const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, alphaToCoverage: true, side: T.DoubleSide, shadowSide: T.BackSide }), u = { uC: { value: [] }, uF: { value: new T.Vector4() }, uAt: { value: null }, uS: { value: tolaTex() }, uCr: { value: new T.Vector4(0, 1, 0, 0) }, uSeed: { value: new T.Vector2(Math.random(), Math.random()) }, uV: { value: 0 } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u, { uN: { value: noise }, uRim: U.rim, uSun: U.sun, uKey: U.key, uTm: U.t });
      s.vertexShader = 'attribute float zn;attribute vec2 hq;varying vec2 vHq;varying vec3 vTl;uniform vec4 uCr;uniform float uTm,uV;varying vec3 vBP;flat varying float vZ;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vBP=position;vZ=zn;vHq=hq;vTl=vec3(0.,1.,0.);
        if(zn==8.||zn==15.){vec3 cT=normalize(uCr.xyz*vec3(1.,1.,-1.)),dT=normalize(position-vec3(0.,${f3(HC[1] - 0.012)},${f3(-HC[2] - 0.012)}));vTl=zn==8.?normalize(dT*dot(dT,cT)-cT+1e-4):vec3(0.,-1.,0.);
          mat4 sM=skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y);vTl=normalMatrix*(mat3(sM)*vTl);}
        if(zn==1.||zn==2.||zn==4.||zn==11.){ // yugurganda etak va pocha hilpiraydi
          float hm=max(smoothstep(1.06,.84,position.y)*step(.79,position.y)*step(zn,3.),smoothstep(.72,.55,position.y));if(zn==11.)hm=max(hm,smoothstep(1.06,.84,position.y)*step(.79,position.y));
          float wv=sin(uTm*13.+position.x*23.-position.y*17.+position.z*9.)*.6+sin(uTm*21.+position.z*31.+position.y*11.)*.4;transformed+=objectNormal*hm*uV*(.004+.0085*wv)*(zn==11.?.9:1.);}`);
      s.fragmentShader = GL + s.fragmentShader
        .replace('#include <map_fragment>', 'vec3 bP=vec3(vBP.xy,-vBP.z);int bZ=int(vZ+.5);float bR,bW=max(length(fwidth(vBP))*.6,1e-5);diffuseColor.rgb=rang(bP,bZ,bW,bR);if(bZ==0)diffuseColor.rgb*=vec3(.78,.80,.84);if(bZ==8||bZ==15){float al;diffuseColor.rgb=tola(bP,bZ,al);if(al<.06)discard;diffuseColor.a=al;}if(bZ==1||bZ==2||bZ==4){float bur=relyef(bP,bZ)/.0215;diffuseColor.rgb*=.66+.62*smoothstep(.12,.88,bur);}')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=bR;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          float fd=smoothstep(26.,9.,vViewPosition.z)*(bZ==1||bZ==2||bZ==4?1.45:1.);
          fd*=1.-smoothstep(1.5,2.6,max(length(dFdx(vBP))/max(length(dFdx(vViewPosition)),1e-6),length(dFdy(vBP))/max(length(dFdy(vViewPosition)),1e-6))); // siqilgan burmada relyef yo'q
          if(fd>.01){vec3 qx=dFdx(bP),qy=dFdy(bP);float h=relyef(bP,bZ),hx=(relyef(bP+qx,bZ)-h)*fd,hy=(relyef(bP+qy,bZ)-h)*fd;
            vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2));}`)
        .replace('#include <opaque_fragment>', `vec3 vd=normalize(vViewPosition);vec3 sn=normalize(vNormal);float dn=dot(sn,vd),fr=pow(1.-min(1.,abs(dn)),3.2)*smoothstep(-.12,.10,dn);vec3 wn=inverseTransformDirection(sn,viewMatrix);
          // qolgan uch projektor: yon va orqadan tushadigan oq nur
          vec3 LQ=vec3(max(0.,dot(wn,vec3(.724,.436,.535))),max(0.,dot(wn,vec3(-.692,.417,-.590))),max(0.,dot(wn,vec3(.692,.417,-.590))));outgoingLight+=diffuseColor.rgb*vec3(1.,.95,.88)*dot(LQ,vec3(.24,.32,.32))*(bZ==0?.75:1.);
          float LS=pow(1.-min(1.,abs(dn)),2.4)*(LQ.y+LQ.z)*step(0.,dn);outgoingLight+=vec3(.95,.97,1.)*LS*(bZ==0?.18:.20)*(.35+.65*diffuseColor.rgb);
          if(bZ==8||bZ==15){ // tola bo'ylab cho'zilgan yaltirash
            vec3 tt=normalize(normalize(vTl)+sn*(hB-.5)*.40);
            vec3 K1=(viewMatrix*vec4(uKey,0.)).xyz,K2=(viewMatrix*vec4(.692,.417,-.590,0.)).xyz;float h1=dot(tt,normalize(K1+vd)),h2=dot(tt,normalize(K2+vd)),s1=sqrt(max(0.,1.-h1*h1)),s2=sqrt(max(0.,1.-h2*h2));
            outgoingLight+=(uC[7]*2.2+.10)*((pow(s1,120.)*.55+pow(s1,26.)*.20)*smoothstep(-.1,.5,dot(sn,K1))+pow(s2,60.)*.22*smoothstep(-.1,.5,dot(sn,K2)))*(.35+.65*max(vHq.y,.3))*mix(1.,.45,smoothstep(8.,18.,vViewPosition.z));}
          if(bZ==0){float lk=dot(wn,uKey);outgoingLight+=diffuseColor.rgb*vec3(.26,.06,.025)*smoothstep(-.5,.05,lk)*(1.-smoothstep(.05,.6,lk))+diffuseColor.rgb*vec3(.17,.055,.03)*(1.-smoothstep(-.35,.35,lk));} // teri ichidan o'tgan iliq nur
          if(bZ!=9)outgoingLight+=uRim*fr*(bZ==8||bZ==15?.35:1.)*mix(1.,.3,smoothstep(5.,20.,vViewPosition.z))*(.35+.65*smoothstep(-.4,.7,dot(wn,uSun)))*(.55+.45*diffuseColor.rgb);
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'tana6'; m.userData.u = u; return m;
  }

  /* ---------- Jamoalar ---------- */

  const TERI = ['#cf9a74', '#b67c55', '#ddae8c', '#8c5a3a', '#c28a64'], SOCH = ['#1b1512', '#2c1c13', '#14100f', '#5b3b22', '#1d1715', '#7d5a34'];
  const LOOKS = [ // soch turi, soqol, soch rangi, teri, butsi, jag'
    [4, 0.005, 0, 1, '#1b1d26', 1.05], [2, 0, 1, 0, '#e9e9e4', 1], [3, 0.006, 0, 4, '#c8452f', 0.98], [0, 0, 3, 2, '#d9a728', 1.02], [1, 0, 2, 3, '#1f8f8a', 1.03],
    [6, 0.008, 1, 1, '#1b1d26', 1.08], [0, 0.0045, 2, 4, '#c8452f', 1], [5, 0.005, 5, 0, '#e9e9e4', 0.97], [4, 0, 2, 3, '#d9a728', 1.04], [2, 0, 4, 2, '#1f8f8a', 1],
  ];
  const ISM = ['UMAROV', 'KARIMOV', 'TOSHEV', 'RAHIMOV', 'SOBIROV', 'YOQUBOV', 'NAZAROV', 'QODIROV', 'ERGASHEV', 'HAMIDOV'];
  // biznikilar namunadagi to'q ko'k va sariq formada, raqib oq va qizilda
  const FORMA = {
    biz: { shirt: '#12294f', naqsh: '#1f5178', zar: '#f4b400', shorts: '#13264c', yol: '#f4b400', sock: '#13264c', ink: '#f4b400', koyu: '#0f2042', inkS: '#f4b400', koyuS: '#0f2042', elka: 1 },
    ular: { shirt: '#e6e9ef', naqsh: '#c3cad8', zar: '#b81d35', shorts: '#b81d35', yol: '#eef0f4', sock: '#e6e9ef', ink: '#a81a30', koyu: '#f4f6fa', inkS: '#f4f6fa', koyuS: '#a81a30', elka: 1 },
    bizDv: { shirt: '#00897c', naqsh: '#00b3a3', zar: '#0f2042', shorts: '#07504d', yol: '#e9f5f2', sock: '#00897c', ink: '#f2fbf8', koyu: '#0f2042', inkS: '#f2fbf8', koyuS: '#0f2042', elka: 1 },
    ularDv: { shirt: '#5f3fa8', naqsh: '#7c5cc8', zar: '#e3d6ff', shorts: '#2b2342', yol: '#e3d6ff', sock: '#5f3fa8', ink: '#f4efff', koyu: '#2b2342', inkS: '#f4efff', koyuS: '#2b2342', elka: 1 },
  };
  // Ikki jamoa va ikki darvozabon bir-biridan ajralib turishi kerak: ranglar yaqin bo'lsa, raqib ikkinchi formasida, darvozabon boshqa rangda chiqadi
  const RGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), uzoq = (a, b) => { const p = RGB(a), q = RGB(b), m = (p[0] + q[0]) / 2; return Math.sqrt((2 + m) * (p[0] - q[0]) ** 2 + 4 * (p[1] - q[1]) ** 2 + (3 - m) * (p[2] - q[2]) ** 2); }; // ko'zga ko'rinadigan farq, 0..3
  const DV = [FORMA.bizDv, FORMA.ularDv, { ...FORMA.bizDv, shirt: '#e2661c', naqsh: '#c4520f', zar: '#1b1c22', shorts: '#1b1c22', sock: '#e2661c', yol: '#ffd9bd' }, { ...FORMA.bizDv, shirt: '#b7d334', naqsh: '#9dba22', zar: '#20301a', shorts: '#20301a', sock: '#b7d334', yol: '#eef7c4', ink: '#20301a', koyu: '#e6f2a8' }, { ...FORMA.bizDv, shirt: '#df5796', naqsh: '#c63f7e', zar: '#23232b', shorts: '#23232b', sock: '#df5796', yol: '#fbdbe8' }];
  function juftlik(b, f) {
    const B = { ...(b || FORMA.biz), elka: 1 }; let R = { ...(f || FORMA.ular), elka: 1 };
    const al = (sh, za, ink) => ({ ...R, shirt: sh, naqsh: sh, zar: za, shorts: za, sock: sh, yol: sh, ink, koyu: sh, inkS: sh, koyuS: ink }), V = [R, al(R.zar, R.shirt, R.shirt), al('#eceef2', R.shirt, uzoq(R.shirt, '#eceef2') > 0.8 ? R.shirt : '#23262f'), al('#23262f', R.shirt, '#f1f2f5')], U = V.map((q) => uzoq(B.shirt, q.shirt)), t = U.findIndex((u, i) => u > (i ? 0.95 : 0.75)); R = V[t < 0 ? U.indexOf(Math.max(...U)) : t];
    const ol = (taqiq) => DV.slice().sort((x, y) => Math.min(...taqiq.map((t) => uzoq(y.shirt, t))) - Math.min(...taqiq.map((t) => uzoq(x.shirt, t))))[0], yet = (d, q) => q.every((t) => uzoq(d.shirt, t) > 0.6);
    const BD = yet(DV[0], [B.shirt, R.shirt]) ? DV[0] : ol([B.shirt, R.shirt]), RD = yet(DV[1], [B.shirt, R.shirt, BD.shirt]) ? DV[1] : ol([B.shirt, R.shirt, BD.shirt]); return [B, R, BD, RD];
  }
  // sizning futbolchingiz: namunadagi yuz, soch, bog'ich va bilak bog'lami
  const SIZ = { num: '10', name: 'SIZ', soch: 2, soqol: 0, jag: 1, skin: '#d39d78', hair: '#34241a', boot: '#2b4a6c', butsiYol: '#f4b400', soya: 0.42, bogich: true, tasma: true, hi: true };
  // yangi modeldagi o'n futbolchi: L soch uzunligi [yon, tepa orqasi, tepa oldi, jingalak], yo tepa soch yo'nalishi, kal sochi olingan, sq soqol quyuqligi, sqL soqol uzunligi, gv gavda qalinligi, yuz o'lchamlar
  const YUZ = [
    { teri: '#b9845e', soch: '#1d1611', L: [0.0028, 0.0080, 0.0095, 0], yo: [3, 0.45, -0.8], sq: 0.8, sqL: 0.0045, gv: 0.0030, yuz: { b: [1.045, 0.995, 1.0], jag: [1.12, 1.03], burun: [1.16, 1.08], chayna: 0.004, qosh: -0.002 }, butsi: ['#1b1d26', '#e3d6ff'] },
    { teri: '#cd9671', soch: '#5c3f27', L: [0.0045, 0.0150, 0.0185, 0.15], yo: [-1, 0.3, -0.7], sq: 0.15, sqL: 0, gv: -0.0015, yuz: { b: [0.95, 1.03, 1.0], jag: [0.92, 1.08], burun: [0.86, 1.10], yonoq: -0.003, qosh: 0.003 }, butsi: ['#e4e4df', '#f4b400'] },
    { teri: '#a06b46', soch: '#15100d', L: [0.0014, 0.0110, 0.0130, 0.8], yo: [1.5, 0.9, -0.3], sq: 0.75, sqL: 0.0028, gv: 0.0005, yuz: { b: [1.01, 0.975, 1.0], jag: [1.05, 0.95], burun: [1.24, 0.97], qalin: 1.2, lab: 0.002 }, butsi: ['#b93a26', '#f2efe6'], tasma: true },
    { teri: '#c78f69', soch: '#33231a', L: [0.0050, 0.0140, 0.0170, 0.35], yo: [2, 0.5, -0.5], sq: 0.4, sqL: 0, gv: 0, yuz: { b: [0.98, 1.015, 1.0], jag: [0.95, 1.0], burun: [0.93, 1.16], qosh: 0.0015 }, butsi: ['#d9a728', '#12294f'] },
    { teri: '#754730', soch: '#0f0c0b', L: [0.0018, 0.0022, 0.0024, 0.4], sq: 0.45, sqL: 0, gv: 0.0025, kz: [0.4, 0.36, 0.36], yuz: { b: [1.015, 1.0, 1.01], jag: [1.04, 1.03], burun: [1.34, 0.95], yonoq: 0.003, qalin: 1.38, lab: 0.003 }, butsi: ['#1f8f8a', '#f2efe6'] },
    { teri: '#c08862', soch: '#2a1c14', L: [0.0010, 0.0010, 0.0010, 0], zich: 0.3, kal: 1, sq: 0.9, sqL: 0.0075, gv: 0.0040, yuz: { b: [1.055, 0.98, 1.01], jag: [1.14, 1.02], burun: [1.18, 1.12], chayna: 0.0045, qosh: -0.0025 }, butsi: ['#1b1d26', '#e3d6ff'] },
    { teri: '#b8815b', soch: '#191310', L: [0.0022, 0.0055, 0.0080, 0], yo: [2, 0.3, -1], sq: 0.7, sqL: 0, gv: 0.0010, yuz: { b: [1.0, 1.02, 1.0], jag: [1.06, 0.94], burun: [1.08, 1.18], yonoq: 0.0025 }, butsi: ['#c8452f', '#f2efe6'], tasma: true },
    { teri: '#d3a07c', soch: '#80603a', L: [0.0040, 0.0120, 0.0140, 0], yo: [2.5, 0.4, -0.9], sq: 0.6, sqL: 0.0040, echki: true, gv: -0.0005, kz: [0.62, 0.95, 1.6], yuz: { b: [0.97, 1.0, 1.0], jag: [0.96, 1.07], burun: [0.86, 1.05], qosh: 0.001 }, butsi: ['#e4e4df', '#b81d35'] },
    { teri: '#643b28', soch: '#0d0a09', L: [0.0060, 0.0140, 0.0140, 1], yo: [2.5, 1.0, 0.0], sq: 0.3, sqL: 0, gv: -0.0010, kz: [0.4, 0.36, 0.36], yuz: { b: [0.97, 1.005, 1.0], jag: [0.94, 0.98], burun: [1.38, 0.93], yonoq: 0.0035, qalin: 1.42, lab: 0.003 }, butsi: ['#d9a728', '#1b1d26'] },
    { teri: '#ca946f', soch: '#1a1512', L: [0.0020, 0.0160, 0.0190, 0], yo: [1.2, 0.45, 0.9], sq: 0.2, sqL: 0, gv: -0.0020, yuz: { b: [0.94, 1.03, 1.0], jag: [0.90, 1.03], burun: [0.82, 1.0], yonoq: -0.0025, qosh: 0.002 }, butsi: ['#1f8f8a', '#f2efe6'] },
  ];
  function kiyim(i, s) { // odam.js uchun ko'rinish
    const y = YUZ[i], c = (h) => new T.Color(h), t = c(y.teri), h = c(y.soch), V = (r, g, b) => new T.Vector3(r, g, b);
    return { ...y, C: [s.shirt, s.naqsh, s.zar, s.shorts, s.yol, s.sock, y.butsi[0], y.butsi[1], s.qol || '#e8ecf0'].map((x) => { const k = c(x); return V(k.r, k.g, k.b); }), tr: V(t.r / 0.633, t.g / 0.282, t.b / 0.174), so: [0.62, 0.32, 1].map((k) => V(h.r * k + 0.002, h.g * k + 0.0015, h.b * k + 0.0012)), kz: y.kz && V(...y.kz), dv: s.qolqop, at: belgi(s) };
  }
  function odamlar(scene, noise, U, camera) {
    const list = [];
    const kiy = (q, s) => { const u = q.mat.userData.u, h = HAIR[s.soch], col = (c) => new T.Color(c); if (u.uAt.value) u.uAt.value.dispose(); u.uAt.value = atlas(s); u.uC.value = [s.skin, s.shirt, s.naqsh, s.zar, s.shorts, s.yol, s.sock, s.hair, s.boot].map(col); u.uF.value.set(h ? h.fade || 0 : 0.35, s.soya, 1, s.elka); if (h) u.uCr.value.set(...h.c, h.curl ? 2 : h.t < 0.005 ? 1 : 0); };
    const haq = window.Odam ? window.Odam.odam(U) : null, yangi = [], kor = []; if (haq) { haq.mesh.visible = false; scene.add(haq.mesh); } // haq: siz boshqaradigan futbolchi (odam.js), yangi: qolganlar
    for (let i = 0; i < 10; i++) {
      const team = i < 5 ? 0 : 1, gk = i % 5 === 0, [soch, soqol, hc, tc, boot, jag] = LOOKS[i];
      const spec = { ...FORMA[(team ? 'ular' : 'biz') + (gk ? 'Dv' : '')], i, num: gk ? '1' : String([0, 4, 7, 11, 9][i % 5]), name: ISM[i], soch, soqol, jag, uzun: gk, qolqop: gk, tasma: i === 2 || i === 6, skin: TERI[tc], hair: SOCH[hc], boot, soya: soqol ? 0.9 : [0.12, 0.3, 0.5][i % 3] };
      if (haq) { const ko = kiyim(i, spec), o = window.Odam.odam(U, haq, ko); kor.push([ko, spec]); o.mesh.visible = false; scene.add(o.mesh); yangi.push(o); continue; }
      const mat = skinMat(spec, noise, U), geo = body(spec).geometry(), mesh = new T.SkinnedMesh(geo, mat), bones = Array.from({ length: NB }, () => { const b = new T.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
      const sk = new T.Skeleton(bones, bones.map(() => new T.Matrix4())); mesh.bind(sk, new T.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; scene.add(mesh);
      const q = { mesh, mat, spec, geo, B: slots(), mats: bones.map((b) => b.matrixWorld), J: { P: v3(), Q: v3(), H: v3(), U: v3(), look: v3(), dn: 0, legs: [0, 1].map(() => ({ hip: v3(), kn: v3(), an: v3(), toe: v3(), heel: v3(), ax: v3() })), arms: [0, 1].map(() => ({ sho: v3(), el: v3(), ha: v3() })) }, Up: v3() };
      kiy(q, spec); list.push(q);
    }
    const to = (v, a) => v.set(a[1], a[2], -a[0]); // o'yin o'qlaridan sahna o'qlariga
    // Karyera formalari: f raqibniki, b sizning klubingizniki (null: odatdagi). Tekstura qayta yasalmaydi, faqat ranglar va raqam rasmi almashadi
    let hozir = null;
    function formalar(f, b, ism) {
      if (!haq) return; const [B, R, BD, RD] = juftlik(b, f), kalit = [B, R, BD, RD, ism].map((q) => (q && q.shirt ? q.shirt + q.zar : q)).join(); if (kalit === hozir) return; hozir = kalit;
      for (let i = 0; i < 10; i++) { const [k, spec] = kor[i], y = kiyim(i, { ...spec, ...(i === 0 ? BD : i === 5 ? RD : i < 5 ? B : R) }), u = k.u; u.uC.value = y.C; u.uAt.value.dispose(); u.uAt.value = y.at; }
      const S = { ...SIZ, ...B, name: (ism || SIZ.name).toUpperCase().slice(0, 12) }, y = b ? kiyim(3, S) : null; if (y) { const c = [SIZ.boot, SIZ.butsiYol].map((h) => new T.Color(h)); y.C[6].set(c[0].r, c[0].g, c[0].b); y.C[7].set(c[1].r, c[1].g, c[1].b); } haq.O.kiyin(y);
    }
    let user = -1, own = null;
    function siz(u) { // tanlangan futbolchi sizning ko'rinishingizni oladi, oldingisi o'zinikiga qaytadi
      if (u === user) return; if (user >= 0) { const q = list[user]; q.mesh.geometry = q.geo; kiy(q, q.spec); } user = u; if (u < 0) return;
      const q = list[u], s = { ...q.spec, ...SIZ, uzun: false, qolqop: false }; own = own || body(s).geometry(); q.mesh.geometry = own; kiy(q, s);
    }
    function update(m) {
      if (haq) { // hamma haqiqiy odam modelida
        if (!haq.tayyor) return; const u = m.u >= 0 ? m.u : 3; haq.mesh.visible = true;
        for (const p of m.P) { const o = p.i === u ? haq : yangi[p.i]; if (p.i === u) yangi[p.i].mesh.visible = false; else o.mesh.visible = true; o.update(p.vw, m.vw.now, { vis: m.vw.ball, qolda: m.b.held, quvonch: m.phase === 'goal' && !!m.vw.bay }); }
        return;
      }
      siz(m.u >= 0 ? m.u : 3);
      for (const p of m.P) {
        const q = list[p.i], o = p.vw.pose, J = q.J, ge = q.mesh.geometry, uz = Math.hypot(camera.position.x - o.H[1], camera.position.y - o.H[2], camera.position.z + o.H[0]) > 15; ge.setDrawRange(0, uz ? ge.userData.ns : Infinity); to(J.P, o.P); to(J.Q, o.Q); to(J.H, o.H); to(J.U, o.U); J.look.set(o.look[1], 0, -o.look[0]); J.dn = o.dn; if (o.Up) to(J.Up = q.Up, o.Up); else J.Up = null;
        for (const s of [0, 1]) { const l = o.legs[s], a = o.arms[s]; for (const k of ['hip', 'kn', 'an', 'toe', 'heel', 'ax']) to(J.legs[s][k], l[k]); for (const k of ['sho', 'el', 'ha']) to(J.arms[s][k], a[k]); }
        for (const s of [0, 1]) { const a = J.arms[s], up = clamp((a.ha.y - a.sho.y) / 0.4, 0, 1), sp = clamp((p.vw.sp || 0) / 6, 0, 1), cu = o.arms[s].cu !== undefined ? o.arms[s].cu : p.role === 'dv' ? -0.3 + 0.35 * sp : mix(0.1 + 0.95 * sp, -0.42, up); a.cu = (a.cu || 0) + (cu - (a.cu || 0)) * 0.15; }
        const uz2 = !q.old || Math.hypot(J.P.x - q.ox, J.P.z - q.oz) > 1; if (!q.old) q.old = q.B.map(() => qn()); q.ox = J.P.x; q.oz = J.P.z; // boshqa joyga ko'chirilganda cheklanmaydi
        solve(J, p.vw.h, q.B, q.mats, q.old, uz2 ? 9 : 0.12 + 44 * Math.min(0.05, p.vw.dt)); q.mat.userData.u.uV.value += (clamp((p.vw.sp || 0) / 5, 0.08, 1.15) - q.mat.userData.u.uV.value) * 0.12;
      }
    }
    return { list, yangi, update, haq, formalar };
  }

  /* ---------- Tomoshabin holatlari ---------- */

  // joylar: qotgan holat uchun bo'g'imlar; [o'ng, tepa, oldinga]
  function pose(kind) {
    const V = (r, u, f) => new T.Vector3(r, u, -f), sit = kind !== 'tik', Py = sit ? 0.12 : 0.88, lean = kind === 'egik' ? 0.34 : kind === 'otir' ? 0.06 : 0, U = V(0, Math.cos(lean), Math.sin(lean)), P = V(0, Py, 0), Q = P.clone().addScaledVector(U, 0.52), arms = [], legs = [];
    for (const q of [-1, 1]) {
      const hip = P.clone().add(V(q * 0.09, -0.02, 0)), kn = sit ? hip.clone().add(V(q * 0.05, 0.02, 0.427)) : V(q * 0.11, 0.45, 0.04), an = sit ? kn.clone().add(V(0, -0.42, q * 0.05)) : V(q * 0.13, 0.03, -0.02);
      legs.push({ hip, kn, an, toe: an.clone().add(V(q * 0.03, -0.035, 0.17)), heel: an.clone().add(V(0, -0.03, -0.035)) });
      const sho = Q.clone().add(V(q * 0.185, -0.03, 0)); let el, ha;
      if (kind === 'egik') { el = sho.clone().add(V(q * 0.03, -0.24, 0.14)); ha = el.clone().add(V(-q * 0.12, 0.06, 0.2)); } else if (kind === 'otir') { el = sho.clone().add(V(q * 0.08, -0.26, 0.06)); ha = el.clone().add(V(-q * 0.05, -0.1, 0.22)); } else { el = sho.clone().add(V(q * 0.12, 0.2, 0.14)); ha = el.clone().add(V(-q * 0.02, 0.24, 0.05)); }
      arms.push({ sho, el, ha });
    }
    return { P, Q, H: Q.clone().addScaledVector(U, 0.235).add(V(0, 0, 0.02)), U, look: V(0, 0, 1), dn: kind === 'tik' ? 0 : 0.2, legs, arms };
  }
  function crowdGeo(kind, soch) {
    const G = body({ soch, uzun: true, lo: true }), mats = Array.from({ length: NB }, () => new T.Matrix4()); solve(pose(kind), 1, slots(), mats);
    return { bosh: pose(kind).H, ust: G.bake(mats, ['futbolka', 'yeng', 'jiyak']), past: G.bake(mats, ['shortik', 'paypoq']), teri: G.bake(mats, ['teri']), soch: G.bake(mats, ['soch', 'butsi']) };
  }

  window.Tana = { juftlik, uzoq, odamlar, crowdGeo };
})();
